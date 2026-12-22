// Chapter 22 · Tree Traversals. Data only (schema v1): no functions, no markup.
import { TREE } from '../snippets.js';

// The running example (its inorder is alphabetical): F(B, G), B(A, D), D(C, E), G(·, I), I(H, ·).
const F = (highlight) => ({ kind: 'tree', root: 'F', highlight, nodes: [
  { id: 'F', label: 'F', children: ['B', 'G'] },
  { id: 'B', label: 'B', children: ['A', 'D'] },
  { id: 'A', label: 'A' },
  { id: 'D', label: 'D', children: ['C', 'E'] },
  { id: 'C', label: 'C' },
  { id: 'E', label: 'E' },
  { id: 'G', label: 'G', children: [null, 'I'] },
  { id: 'I', label: 'I', children: ['H', null] },
  { id: 'H', label: 'H' },
] });

// The running example as a level-order list for build(); and as nested TreeNode calls.
const F_NODES = `T = TreeNode
root = T("F", T("B", T("A"), T("D", T("C"), T("E"))),
              T("G", None, T("I", T("H"))))`;

export default {
  schemaVersion: 1,
  id: 'tree-traversals',

  // A — objectives
  objectives: [
    'Define preorder, inorder, postorder and level-order traversal, and produce each order for a given tree by hand.',
    'Choose the order a problem needs: preorder to copy or serialize, inorder for sorted output from a search tree, postorder when a node needs its children\'s results, level order for anything about depths or levels.',
    'Write each depth-first traversal iteratively with an explicit stack, and argue why the iterative inorder visits nodes in the right order.',
    'Write level-order traversal with a queue, group nodes by level, and explain why it uses $O(w)$ memory where depth-first uses $O(h)$.',
    'Pass information down (parameters: depth, running sums, the current path) or up (return values), and recognise which a problem needs.',
    'Rebuild a tree from its preorder and inorder sequences in $O(n)$, show that preorder plus postorder is not enough, and serialize any tree with null markers.',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    trees: 'You need the vocabulary (root, child, leaf, depth, height, level), the `TreeNode` class with the `build` helper, the recursive "combine the subtree answers" template, and the $O(n)$ time, $O(h)$ space analysis of tree recursion.',
    stacks: 'Iterative depth-first traversal replaces the call stack with an explicit one, following the recipe from Stacks: pop a task, do it, push its subtasks, reversed if order matters.',
    'queues-and-deques': 'Level-order traversal is breadth-first: a `collections.deque` used as a FIFO queue, with `append` and `popleft` in $O(1)$. Chapter 18\'s BFS preview is the same loop on a graph.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'A list has one natural order: front to back. A tree does not. Standing at the root of a family tree, you could read out the whole family generation by generation; or follow the eldest branch all the way down before coming back for the next; or describe each person only after describing all of their descendants. Each is a complete, systematic tour that visits everyone exactly once, and each is right for a different job.' },
    { t: 'p', text: 'These tours are **traversals**. There are four that matter: three depth-first orders (**preorder**, **inorder**, **postorder**) that differ only in *when* a node is visited relative to its subtrees, and one breadth-first order (**level order**) that sweeps the tree level by level. Nearly every binary-tree interview problem is one of these four tours with a little extra work at each node.' },
    { t: 'p', text: 'This chapter defines them, shows which jobs each one fits, writes each one both recursively and with an explicit stack or queue (so deep trees do not hit Python\'s recursion limit), and uses them to rebuild and serialize trees.' },
    { t: 'predict', prompt: 'The tree is 1 with children 2 and 3, and 2 has children 4 and 5. Visit each node **after** both of its subtrees (children before parent, left before right). Which node is visited first?', accept: ['4'], numeric: true, placeholder: 'a node value', explain: '**4.** Postorder must finish the left subtree of 1, which is the subtree of 2, before anything else; inside it, the left subtree {4} comes first, and 4 has no children, so it is visited immediately. The full order is 4 5 2 3 1, and the root is always last.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'orders', title: 'The three depth-first orders', label: 'essential',
      blocks: [
        { t: 'p', text: 'A **depth-first** traversal goes as deep as possible down one subtree before backing up. Recursively, it handles a non-empty tree in three steps: visit the root, traverse the left subtree, traverse the right subtree. The three orders are the three positions of "visit the root":' },
        { t: 'table', head: ['Order', 'Rule', 'On the running example'], rows: [
          ['**preorder**', 'root, left, right', 'F B A D C E G I H'],
          ['**inorder**', 'left, root, right', 'A B C D E F G H I'],
          ['**postorder**', 'left, right, root', 'A C E D B H I G F'],
        ], caption: 'Left always comes before right. Only the moment the root is visited changes.' },
        { t: 'figure', diagram: F(), caption: 'The running example. Its inorder is alphabetical because it is a binary search tree (every node is greater than everything on its left and smaller than everything on its right), which [Binary Search Trees](#binary-search-trees) builds on.' },
        { t: 'p', text: '**A way to read them off by hand.** Walk around the outside of the tree, starting left of the root and keeping the tree on your right hand side, like tracing its outline with a pen. You pass every node three times: on its left side (on the way down), underneath it (between its two subtrees), and on its right side (on the way back up). Preorder lists each node the first time you pass it, inorder the second time, postorder the third. For a missing child, imagine a stub: C, with no children, is passed three times in a row.' },
        { t: 'p', text: '**Expression trees** make the three orders familiar. For the tree of `(3 + 4) × 2` (× at the root, + on its left with leaves 3 and 4, and leaf 2 on its right), preorder gives `× + 3 4 2` (prefix notation), inorder gives `3 + 4 × 2` (infix, which needs the parentheses back to be unambiguous), and postorder gives `3 4 + 2 ×`: the postfix notation that [Stacks](#stacks) evaluated with a stack.' },
        { t: 'callout', tone: 'note', title: 'Inorder is a binary-tree idea', blocks: [
          { t: 'p', text: 'Preorder and postorder make sense for any tree: a node before, or after, all of its children. Inorder needs a single "between" position, which exists only when each node has a left side and a right side. For general trees, "inorder" is not defined.' },
        ] },
      ],
    },
    {
      id: 'which', title: 'Which order for which job', label: 'essential',
      blocks: [
        { t: 'table', head: ['Order', 'A node is visited…', 'Typical jobs'], rows: [
          ['preorder', 'before its descendants', 'copy a tree; serialize it so it can be rebuilt top-down; print a folder listing; pass information down (depth, path so far)'],
          ['inorder', 'between its left and right subtrees', 'list a binary search tree\'s keys in sorted order; validate a BST; the k-th smallest key'],
          ['postorder', 'after its descendants', 'anything that needs the children\'s results first: size, height, balance, diameter; delete or free a tree; evaluate an expression tree'],
          ['level order', 'after every node on shallower levels', 'minimum depth; one value per level (averages, rightmost node); connect nodes on the same level; shortest number of steps'],
        ] },
        { t: 'p', text: 'Every recursive function in [Trees and Binary Trees](#trees) that combined subtree answers (size, height, balance) was a **postorder** traversal: it could only finish a node after both children had returned. Recognising that is useful: "this node depends on its children" means postorder, and "this node needs something from its ancestors" means preorder with a parameter.' },
        { t: 'h', text: 'Top-down and bottom-up' },
        { t: 'p', text: 'Information can flow through a traversal in two directions:' },
        { t: 'list', items: [
          '**Top-down** (preorder): pass values *into* the recursive call as parameters. Each node receives what its ancestors know: its depth, the sum of the path above it, the allowed range of values. Example: "does any root-to-leaf path sum to $k$?" passes the remaining target down.',
          '**Bottom-up** (postorder): get values *out of* the recursive calls as return values. Each node learns what its descendants know: subtree size, height, the best path below it.',
        ] },
        { t: 'code', code: `def has_path_sum(node, target):        # top-down: the remaining target flows down
    if node is None:
        return False
    target -= node.val
    if node.left is None and node.right is None:
        return target == 0               # a leaf: does the path end exactly at 0?
    return has_path_sum(node.left, target) or has_path_sum(node.right, target)`, caption: 'Each call receives the target minus the values of its ancestors. Nothing is returned upward except the yes/no answer.' },
        { t: 'p', text: 'Many problems use both: a parameter going down and a return value coming up. Maximum path sum (the mastery challenge) returns the best downward path and records the best path through each node.' },
      ],
    },
    {
      id: 'iterative', title: 'Depth-first traversal with an explicit stack', label: 'essential',
      blocks: [
        { t: 'p', text: 'The recursive versions are short and correct, but the recursion depth equals the tree\'s height. A degenerate tree of 5,000 nodes exceeds CPython\'s default limit of 1,000 frames and raises `RecursionError`. The fix from [Stacks](#stacks): keep the pending work on an explicit stack. Each order needs its own small twist.' },
        { t: 'h', text: 'Preorder: pop, visit, push the children' },
        { t: 'p', text: 'Start with the root on the stack. Pop a node, visit it, and push its **right** child and then its **left** child. The left child is now on top, so it is popped next: the left subtree is finished before the right child comes off. Order of pushes is reversed because a stack reverses order.' },
        { t: 'h', text: 'Inorder: go left as far as possible' },
        { t: 'p', text: 'A node must wait until its whole left subtree is done. So: from the current node, walk left, pushing every node passed. When there is no further left child, pop the top node, visit it, and move to its right child, then repeat (walk left from there, pushing).' },
        { t: 'callout', tone: 'proof', title: 'Why the iterative inorder is correct', blocks: [
          { t: 'p', text: '**Invariant:** at the top of the loop, the visited list is the inorder of everything already finished; the stack holds, from bottom to top, the ancestors whose left subtree is being processed and which have not been visited yet; and the current node (possibly `None`) is the root of the next subtree to traverse completely before the node on top of the stack.' },
          { t: 'p', text: 'Walking left pushes each node before its left subtree, so a node comes off the stack only after its entire left subtree has been visited (that subtree was pushed above it and popped first). When it is popped it is visited, and then its right subtree becomes the current subtree, to be finished before the next node down the stack, which is the nearest ancestor whose left subtree contains it. That is exactly "left, root, right" at every node. Every node is pushed once and popped once, so the loop runs in $O(n)$ and the stack never holds more than $h + 1$ nodes. ∎' },
        ] },
        { t: 'h', text: 'Postorder: two ways' },
        { t: 'list', items: [
          '**Reverse a mirrored preorder.** Postorder is left, right, root. Its reverse is root, right, left: a preorder that pushes the left child before the right. Run that, collect the nodes, and reverse the list at the end. Simple, but it stores all $n$ nodes before producing anything.',
          '**Mark each node.** Push `(node, False)`. When a pair is popped with `False`, push `(node, True)` back, then the right and left children with `False`. When a pair is popped with `True`, its children have finished, so visit it. This is the general method for turning any recursion into a loop: a frame that must do work *after* its children is pushed twice, once to expand and once to finish ([Stacks](#stacks)).',
        ] },
        { t: 'p', text: '**Theory and practice.** All three iterative versions are $O(n)$ time and $O(h)$ extra space, the same as recursion. Measured on CPython 3.13 over a perfect tree of about $10⁶$ nodes, recursive inorder took 0.41 s and the iterative version 0.39 s: choose the iterative form for depth safety, not speed.' },
      ],
    },
    {
      id: 'level-order', title: 'Level order: breadth-first with a queue', label: 'essential',
      blocks: [
        { t: 'p', text: '**Level order** visits the root, then all nodes at depth 1 from left to right, then depth 2, and so on. On the running example: F B G A D I C E H. A stack cannot do this, but a **queue** can: dequeue a node, visit it, and enqueue its children. Children join the back of the line, behind everything already waiting, which is everything on the current level and the earlier part of the next one.' },
        { t: 'callout', tone: 'proof', title: 'Why a queue gives level order', blocks: [
          { t: 'p', text: '**Invariant:** the queue always holds some nodes of one depth $d$ followed by some nodes of depth $d + 1$, each group in left-to-right order. It starts as just the root. Dequeuing a depth-$d$ node and enqueuing its children (depth $d + 1$, left before right) keeps the shape, because children are added at the back, after the existing depth-$(d + 1)$ nodes, and those were enqueued by parents further left. When the last depth-$d$ node leaves, the queue holds only depth $d + 1$, in order. So nodes leave in increasing depth, left to right within a depth. ∎' },
        ] },
        { t: 'p', text: '**Grouping by level.** Many problems want one list per level. At the start of each round, the queue holds exactly one whole level (by the invariant), so record `len(queue)` and dequeue exactly that many nodes: those form the level, and the nodes they enqueue form the next one.' },
        { t: 'figure', diagram: { kind: 'queue', values: ['A', 'D', 'I'] }, caption: 'The running example after level 1 (B and G) has been processed: the queue holds exactly level 2. Snapshotting its length (3) before dequeuing separates level 2 from level 3, whose nodes C, E, H will be enqueued behind it.' },
        { t: 'h', text: 'Memory: depth-first uses O(h), breadth-first uses O(w)' },
        { t: 'p', text: 'The queue holds at most about two levels, so breadth-first traversal needs $O(w)$ extra space, where $w$ is the **width**, the largest number of nodes on one level. Depth-first needs $O(h)$. Which is larger depends on the shape:' },
        { t: 'table', head: ['Shape ($n$ nodes)', 'height $h$', 'width $w$', 'DFS stack', 'BFS queue'], rows: [
          ['perfect tree', '$log₂(n + 1) − 1$', '$(n + 1)/2$ (the last level)', '$O(log n)$', '$O(n)$'],
          ['degenerate chain', '$n − 1$', '1', '$O(n)$', '$O(1)$'],
          ['"broom": a chain of $n/2$ ending in a perfect tree of $n/2$', '≈ $n/2$', '≈ $n/4$', '$O(n)$', '$O(n)$'],
        ], caption: 'For a balanced tree, depth-first is the memory-friendly choice; for a long thin tree, breadth-first is. Neither ever exceeds $O(n)$.' },
        { t: 'p', text: 'Breadth-first on a tree is the same algorithm as breadth-first search on a graph ([Breadth-First Search](#bfs)), minus the `visited` set: a tree has no cycles and each node has one parent, so no node can be reached twice.' },
      ],
    },
    {
      id: 'rebuild', title: 'Rebuilding a tree from its traversals, and serializing it', label: 'essential',
      blocks: [
        { t: 'p', text: 'A traversal turns a tree into a sequence. Can the sequence be turned back into the tree? One order alone cannot do it: the trees 1(2, ·) and 1(·, 2) both have preorder `1 2`. But two orders together can, provided the values are **distinct**.' },
        { t: 'h', text: 'Preorder plus inorder determines the tree' },
        { t: 'p', text: 'The first value of the preorder is the root. Find it in the inorder: everything to its left is the left subtree, everything to its right is the right subtree. If the left part has $k$ values, then the next $k$ values of the preorder are the left subtree\'s preorder and the rest are the right subtree\'s. Recurse on both halves. Worked example 4 traces it, and listing 5 does it in $O(n)$ by looking roots up in a dictionary instead of searching the inorder list.' },
        { t: 'callout', tone: 'proof', title: 'Why the reconstruction is unique', blocks: [
          { t: 'p', text: 'By induction on $n$. For $n = 0$ the tree is empty. Otherwise, any tree with this preorder has the first value $r$ as its root (preorder visits the root first). Its inorder is (left subtree\'s inorder) $r$ (right subtree\'s inorder), and because the values are distinct, $r$ appears exactly once, so the split of the inorder into left and right parts is forced. That fixes the size $k$ of the left subtree, hence the left subtree\'s preorder (the next $k$ values) and the right subtree\'s. By the inductive hypothesis each subtree is uniquely determined. ∎ Postorder plus inorder works the same way, with the root taken from the **end** of the postorder.' },
        ] },
        { t: 'callout', tone: 'counterexample', title: 'Preorder plus postorder is not enough', blocks: [
          { t: 'p', text: 'The trees 1(2, ·) and 1(·, 2) have the same preorder `1 2` **and** the same postorder `2 1`. When a node has a single child, preorder and postorder cannot tell which side it is on. (If the tree is **full**, every node having 0 or 2 children, the pair does determine it.)' },
          { t: 'p', text: 'Duplicates break the inorder method too: with values `[1, 1]` in both preorder and inorder, the tree could be 1(1, ·) or 1(·, 1).' },
        ] },
        { t: 'h', text: 'Serialization: one order plus null markers' },
        { t: 'p', text: 'To store or transmit a tree (on disk, over a network, in a test case), write a preorder in which every **empty** child is written as a marker such as `#`. The tree 1(2, 3(4, 5)) becomes `1 2 # # 3 4 # # 5 # #`. Now one order suffices, even with duplicate values, because the markers say exactly where each subtree ends: reading the sequence back, each value starts a node whose left and right subtrees are read recursively, and each `#` is an empty subtree. A tree with $n$ nodes produces $n$ values and $n + 1$ markers (the empty slots from [Trees and Binary Trees](#trees)). The level-order lists used in this course\'s tests, such as `[1, None, 2]`, are the same idea in breadth-first order.' },
      ],
    },
    {
      id: 'morris', title: 'Morris traversal: inorder in O(1) extra space', label: 'advanced',
      blocks: [
        { t: 'p', text: 'Both recursion and an explicit stack use $O(h)$ extra memory to remember where to return. **Morris traversal** remembers it inside the tree itself, using the empty right pointers. The node visited just before $x$ in inorder (its **predecessor**) is the rightmost node of $x$\'s left subtree, and that node\'s right pointer is empty. Temporarily point it back at $x$ (a **thread**), and the walk can return to $x$ without a stack.' },
        { t: 'list', ordered: true, items: [
          'If the current node has no left child, visit it and go right.',
          'Otherwise find its predecessor (go left once, then right as far as possible, stopping at the current node if a thread is found).',
          'If the predecessor\'s right pointer is empty, set it to the current node (create the thread) and go left.',
          'If it already points to the current node, the left subtree is finished: remove the thread, visit the current node, and go right.',
        ] },
        { t: 'p', text: '**Cost.** Each edge of the tree is walked a constant number of times by the predecessor searches (once to create a thread, once to find and remove it), so the total time is $O(n)$, and the extra space is $O(1)$. The tree is modified during the walk and restored by the end, so Morris traversal is unsafe if another thread of execution reads the tree at the same time, or if the loop is stopped early. In practice it is slower than the stack version (0.54 s against 0.39 s for $10⁶$ nodes on CPython 3.13); it matters when memory is the constraint, and it is a favourite follow-up question.' },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { diagram: F(['F', 'B', 'A']), caption: '**Preorder** F B A D C E G I H: each node before its subtrees. The first three visits go straight down the left edge. The interactive tree visualizer arrives with the other visualizers; these figures are static.' },
    { diagram: F(['A', 'B', 'C']), caption: '**Inorder** A B C D E F G H I: left subtree, node, right subtree. For a binary search tree this is sorted order.' },
    { diagram: F(['A', 'C', 'E']), caption: '**Postorder** A C E D B H I G F: each node after its subtrees, so leaves come early and the root is last.' },
    { diagram: F(['B', 'G']), caption: '**Level order** F | B G | A D I | C E H: one level at a time, left to right, using a queue.' },
  ],

  // F — code
  code: [
    {
      id: 'recursive-orders', title: 'The four traversals, recursively (and level order with a queue)',
      code: `from collections import deque

class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val, self.left, self.right = val, left, right

def preorder(root):
    out = []
    def go(node):
        if node is None:
            return
        out.append(node.val)       # root
        go(node.left)              # left
        go(node.right)             # right
    go(root)
    return out

def inorder(root):
    out = []
    def go(node):
        if node is None:
            return
        go(node.left)
        out.append(node.val)       # between the two subtrees
        go(node.right)
    go(root)
    return out

def postorder(root):
    out = []
    def go(node):
        if node is None:
            return
        go(node.left)
        go(node.right)
        out.append(node.val)       # after both subtrees
    go(root)
    return out

def level_order(root):
    out, queue = [], deque([root] if root else [])
    while queue:
        node = queue.popleft()
        out.append(node.val)
        if node.left:
            queue.append(node.left)
        if node.right:
            queue.append(node.right)
    return out

${F_NODES}
for f in (preorder, inorder, postorder, level_order):
    print(f.__name__, "".join(f(root)))`,
      walkthrough: [
        { lines: [7, 16], text: '**Preorder.** One shared output list, filled by an inner function. The visit (line 12) comes before both recursive calls. Appending to one list is $O(1)$ per node; returning `[node.val] + go(left) + go(right)` instead would copy lists at every level (pitfall 2).' },
        { lines: [18, 38], text: '**Inorder** and **postorder** are the same function with the `append` moved: between the calls, or after both. The base case is identical in all three: an empty subtree contributes nothing.' },
        { lines: [40, 49], text: '**Level order.** Start with the root in a deque (or nothing, for an empty tree). Each round removes the oldest node and adds its children at the back. `popleft` is $O(1)$; `list.pop(0)` would be $O(n)$ ([Queues and Deques](#queues-and-deques)).' },
        { lines: [51, 55], text: 'The running example, built by nesting constructors. The output is `preorder FBADCEGIH`, `inorder ABCDEFGHI`, `postorder ACEDBHIGF`, `level_order FBGADICEH`.' },
      ],
      tests: [
        { input: '"".join(preorder(root))', expected: "'FBADCEGIH'" },
        { input: '"".join(inorder(root))', expected: "'ABCDEFGHI'" },
        { input: '"".join(postorder(root))', expected: "'ACEDBHIGF'" },
        { input: '"".join(level_order(root))', expected: "'FBGADICEH'" },
        { input: 'preorder(None), level_order(None)', expected: '([], [])' },
      ],
    },
    {
      id: 'iterative-pre-in', title: 'Iterative preorder and inorder with an explicit stack',
      code: `class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val, self.left, self.right = val, left, right

def preorder_iter(root):
    out, stack = [], [root] if root else []
    while stack:
        node = stack.pop()
        out.append(node.val)
        if node.right:                 # pushed first, so popped later
            stack.append(node.right)
        if node.left:                  # on top: the left subtree goes next
            stack.append(node.left)
    return out

def inorder_iter(root):
    out, stack = [], []
    node = root
    while node or stack:
        while node:                    # walk left, saving each node to return to
            stack.append(node)
            node = node.left
        node = stack.pop()             # its left subtree is finished
        out.append(node.val)
        node = node.right              # now traverse its right subtree
    return out

${F_NODES}
print("".join(preorder_iter(root)), "".join(inorder_iter(root)))   # FBADCEGIH ABCDEFGHI

deep = None
for i in range(10_000):                # a chain 10,000 deep: recursion would fail
    deep = TreeNode(i, deep)
print(len(inorder_iter(deep)), inorder_iter(deep)[:3])            # 10000 [0, 1, 2]`,
      walkthrough: [
        { lines: [5, 14], text: '**Preorder.** Pop a node and visit it immediately: that is "root first". Push the right child before the left, because the stack reverses order and the left subtree must be traversed first. Each node is pushed and popped once.' },
        { lines: [16, 22], text: '**Inorder.** `node` is the root of a subtree still to be traversed. The inner loop walks down its left edge, pushing every node: each must wait until its left subtree is done.' },
        { lines: [23, 25], text: 'When the walk runs out of left children, the top of the stack has a finished (possibly empty) left subtree: visit it, then make its right child the next subtree to traverse. If the right child is `None`, the next round skips the inner loop and pops the nearest waiting ancestor.' },
        { lines: [19, 19], text: 'The loop continues while there is a subtree to start (`node`) **or** an ancestor waiting (`stack`). Using only `while stack` would stop too early, because the stack is empty at the very start and whenever the root has just been visited.' },
        { lines: [33, 36], text: 'A left-going chain of 10,000 nodes. The stack grows to 10,000 entries, which is fine for a Python list; the recursive version raises `RecursionError` at depth 1,000.' },
      ],
      tests: [
        { input: '"".join(preorder_iter(root)), "".join(inorder_iter(root))', expected: "('FBADCEGIH', 'ABCDEFGHI')" },
        { input: 'preorder_iter(None), inorder_iter(None)', expected: '([], [])' },
        { input: 'inorder_iter(TreeNode(2, TreeNode(1), TreeNode(3)))', expected: '[1, 2, 3]' },
        { input: 'len(inorder_iter(deep))', expected: '10000' },
      ],
    },
    {
      id: 'iterative-post', title: 'Iterative postorder, two ways',
      code: `class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val, self.left, self.right = val, left, right

def postorder_reverse(root):
    """Root-right-left preorder, reversed, is left-right-root."""
    out, stack = [], [root] if root else []
    while stack:
        node = stack.pop()
        out.append(node.val)
        if node.left:
            stack.append(node.left)    # left pushed first, so right comes off first
        if node.right:
            stack.append(node.right)
    return out[::-1]

def postorder_flag(root):
    """Each node is pushed twice: once to expand it, once to visit it."""
    out, stack = [], [(root, False)] if root else []
    while stack:
        node, children_done = stack.pop()
        if children_done:
            out.append(node.val)
        else:
            stack.append((node, True))             # finish after the children
            if node.right:
                stack.append((node.right, False))
            if node.left:
                stack.append((node.left, False))   # on top: done first
    return out

${F_NODES}
print("".join(postorder_reverse(root)), "".join(postorder_flag(root)))   # ACEDBHIGF ACEDBHIGF`,
      walkthrough: [
        { lines: [5, 15], text: '**Reversal trick.** This is preorder with the pushes swapped, so it produces root, right, left. Reversing that sequence gives left, right, root: postorder. It is the shortest version, but it builds the whole output before any node is "visited", so it cannot be used when the work at a node must happen in postorder as the walk proceeds (for example, freeing nodes).' },
        { lines: [17, 30], text: '**Flag method.** A pair `(node, False)` means "expand this node": push it back as `(node, True)`, then its children. Because the children are above it on the stack, they are completely finished before `(node, True)` is popped and the node is visited. This is the general recipe for any recursion that does work after its recursive calls.' },
        { lines: [26, 29], text: 'Right is pushed before left so that left is on top and processed first, keeping left-to-right order.' },
        { lines: [32, 35], text: 'Both print `ACEDBHIGF`. Each node is pushed at most twice and popped at most twice: $O(n)$ time, $O(h)$ stack for the flag method (the reversal method keeps $O(n)$ output, which it needs anyway).' },
      ],
      tests: [
        { input: '"".join(postorder_reverse(root)), "".join(postorder_flag(root))', expected: "('ACEDBHIGF', 'ACEDBHIGF')" },
        { input: 'postorder_flag(None), postorder_reverse(None)', expected: '([], [])' },
        { input: 'postorder_flag(TreeNode(1, None, TreeNode(2, TreeNode(3))))', expected: '[3, 2, 1]' },
      ],
    },
    {
      id: 'levels', title: 'Level order, one list per level',
      code: `from collections import deque

class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val, self.left, self.right = val, left, right

def levels(root):
    if root is None:
        return []
    result, queue = [], deque([root])
    while queue:
        level = []
        for _ in range(len(queue)):    # exactly the nodes of one level
            node = queue.popleft()
            level.append(node.val)
            if node.left:
                queue.append(node.left)
            if node.right:
                queue.append(node.right)
        result.append(level)
    return result

${F_NODES}
print(levels(root))   # [['F'], ['B', 'G'], ['A', 'D', 'I'], ['C', 'E', 'H']]`,
      walkthrough: [
        { lines: [7, 10], text: 'An empty tree has no levels. Otherwise the queue starts as level 0: just the root.' },
        { lines: [11, 13], text: '`range(len(queue))` is evaluated **once**, at the start of the round, when the queue holds exactly one whole level. Children appended during the round do not change the count, so they wait for the next round.' },
        { lines: [14, 19], text: 'Each node is recorded in this level\'s list and its children join the back of the queue, in left-to-right order.' },
        { lines: [20, 21], text: 'One list per level, top to bottom. From here many problems are one line away: the last element of each level is the right-side view; `sum(level) / len(level)` gives level averages; reversing every other level gives the zigzag order.' },
      ],
      tests: [
        { input: 'levels(root)', expected: "[['F'], ['B', 'G'], ['A', 'D', 'I'], ['C', 'E', 'H']]" },
        { input: 'levels(None)', expected: '[]' },
        { input: 'levels(TreeNode(1, None, TreeNode(2, None, TreeNode(3))))', expected: '[[1], [2], [3]]' },
      ],
    },
    {
      id: 'rebuild-serialize', title: 'Rebuild from preorder and inorder; serialize with null markers',
      code: `class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val, self.left, self.right = val, left, right

def build_pre_in(preorder, inorder):
    """Values must be distinct. O(n) time."""
    where = {v: i for i, v in enumerate(inorder)}   # value -> inorder index
    nxt = 0                                         # next unused preorder index

    def make(lo, hi):                  # build the subtree whose inorder is inorder[lo:hi]
        nonlocal nxt
        if lo == hi:
            return None
        root_val = preorder[nxt]       # preorder lists each subtree's root first
        nxt += 1
        mid = where[root_val]
        left = make(lo, mid)           # consumes exactly the left subtree's values
        right = make(mid + 1, hi)
        return TreeNode(root_val, left, right)

    return make(0, len(inorder))

def serialize(root):
    out = []
    def go(node):
        if node is None:
            out.append("#")            # marks an empty subtree
            return
        out.append(str(node.val))
        go(node.left)
        go(node.right)
    go(root)
    return " ".join(out)

def deserialize(data):
    tokens = iter(data.split())
    def go():
        t = next(tokens)
        if t == "#":
            return None
        node = TreeNode(int(t))
        node.left = go()               # the left subtree's tokens come first
        node.right = go()
        return node
    return go()

t = build_pre_in([3, 9, 20, 15, 7], [9, 3, 15, 20, 7])
s = serialize(t)
print(s)                               # 3 9 # # 20 15 # # 7 # #
print(serialize(deserialize(s)) == s)  # True`,
      walkthrough: [
        { lines: [5, 8], text: 'A dictionary from value to inorder position replaces `inorder.index(v)`, which would cost $O(n)$ per lookup and $O(n²)$ overall. `nxt` walks through the preorder once.' },
        { lines: [10, 13], text: '`make(lo, hi)` builds the subtree whose values are `inorder[lo:hi]`. An empty range is an empty subtree. Passing indices instead of slicing avoids copying lists at every level.' },
        { lines: [14, 16], text: 'The next unused preorder value is this subtree\'s root: preorder visits a root before anything in its subtrees, and the subtrees to the left of this one have already consumed their values. Its inorder position splits the range into left and right parts.' },
        { lines: [17, 19], text: 'Build the left subtree **first**: in preorder, the left subtree\'s values come immediately after the root, so `make(lo, mid)` consumes exactly them and leaves `nxt` at the right subtree\'s root.' },
        { lines: [23, 33], text: '**Serialize** in preorder, writing `#` for every empty child. A tree with $n$ nodes produces $2n + 1$ tokens.' },
        { lines: [35, 45], text: '**Deserialize** reads the tokens in the same order: a value creates a node, then its left subtree is read recursively (it ends exactly when its markers say so), then its right. An iterator shares the reading position across the recursive calls.' },
      ],
      tests: [
        { input: 'serialize(build_pre_in([3, 9, 20, 15, 7], [9, 3, 15, 20, 7]))', expected: "'3 9 # # 20 15 # # 7 # #'" },
        { input: 'serialize(build_pre_in([], []))', expected: "'#'" },
        { input: 'serialize(build_pre_in([1, 2], [1, 2]))', expected: "'1 # 2 # #'" },
        { input: 'serialize(deserialize("1 1 # # #"))', expected: "'1 1 # # #'" },
        { input: 'deserialize("#") is None', expected: 'True' },
      ],
    },
    {
      id: 'morris', title: 'Morris inorder traversal: O(1) extra space [Advanced]',
      code: `class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val, self.left, self.right = val, left, right

def morris_inorder(root):
    out, cur = [], root
    while cur:
        if cur.left is None:
            out.append(cur.val)        # nothing on the left: visit, go right
            cur = cur.right
            continue
        pred = cur.left                # find the inorder predecessor of cur
        while pred.right and pred.right is not cur:
            pred = pred.right
        if pred.right is None:
            pred.right = cur           # thread: the way back to cur
            cur = cur.left
        else:
            pred.right = None          # second arrival: remove the thread
            out.append(cur.val)
            cur = cur.right
    return out

${F_NODES}
print("".join(morris_inorder(root)))      # ABCDEFGHI
print("".join(morris_inorder(root)))      # ABCDEFGHI again: the tree was restored`,
      walkthrough: [
        { lines: [8, 11], text: 'With no left subtree, the node is next in inorder. Its right pointer leads either to its right subtree or, if it is a thread, back up to the ancestor to visit next.' },
        { lines: [12, 14], text: 'The predecessor is the rightmost node of the left subtree. The search stops early if it meets a thread pointing back to `cur`, which means this is the second time `cur` is reached.' },
        { lines: [15, 17], text: 'First arrival: create the thread and descend into the left subtree. When that subtree is finished, the thread brings the walk back to `cur`.' },
        { lines: [18, 21], text: 'Second arrival: the left subtree is done. Remove the thread (restoring the tree), visit `cur`, and continue right.' },
        { lines: [24, 28], text: 'Running it twice gives the same answer, which shows every thread was removed. Interrupting the loop halfway would leave threads in the tree.' },
      ],
      tests: [
        { input: '"".join(morris_inorder(root))', expected: "'ABCDEFGHI'" },
        { input: 'morris_inorder(None)', expected: '[]' },
        { input: 'morris_inorder(TreeNode(2, TreeNode(1, None, TreeNode(1.5)), TreeNode(3)))', expected: '[1, 1.5, 2, 3]' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'pre/in/postorder, recursive', worst: '$Θ(n)$', space: '$O(h)$ call stack', why: 'One call per node and per empty slot ($2n + 1$), $O(1)$ each; the active calls form one root-to-node path.' },
      { operation: 'pre/in/postorder with an explicit stack', worst: '$Θ(n)$', space: '$O(h)$', why: 'Each node is pushed and popped once (twice with the flag method). The stack holds a path plus, for preorder, at most one waiting right child per level, so $O(h)$.' },
      { operation: 'level order with a queue', worst: '$Θ(n)$', space: '$O(w)$, up to $(n + 1)/2$', why: 'Each node is enqueued and dequeued once. The queue holds at most one level plus part of the next; a perfect tree\'s last level has $(n + 1)/2$ nodes.' },
      { operation: 'Morris inorder', worst: '$Θ(n)$', space: '$O(1)$', why: 'Each edge is walked a constant number of times by predecessor searches; threads reuse empty pointers instead of a stack.' },
      { operation: 'rebuild from preorder + inorder', best: '$Θ(n)$ with a dictionary', worst: '$Θ(n²)$ with `inorder.index` and slicing', space: '$O(n)$', why: 'Each node is created once; the dictionary makes each root lookup $O(1)$. Linear search and slices cost up to $O(n)$ per node on a chain.' },
      { operation: 'serialize / deserialize with markers', worst: '$Θ(n)$', space: '$O(n)$ output, $O(h)$ stack', why: '$2n + 1$ tokens, each written or read once.' },
      { operation: 'preorder by list concatenation `[v] + go(L) + go(R)`', worst: '$Θ(n²)$ on a chain, $Θ(n log n)$ balanced', space: '$O(n)$', why: 'Each node\'s value is copied once for every ancestor. Measured: chains of 5k/10k/20k nodes took 0.13/0.37/1.62 s against 0.003–0.006 s by appending.' },
    ],
    notes: [
      { t: 'p', text: '$n$ is the number of nodes, $h$ the height, $w$ the maximum width. Output lists are not counted as auxiliary space. **Best, average and worst** are the same for a full traversal, $Θ(n)$, because every node must be visited; only the memory depends on the shape.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Reading off all four orders', level: 'beginner',
      problem: [
        { t: 'p', text: 'Write the preorder, inorder, postorder and level order of the running example F(B(A, D(C, E)), G(·, I(H, ·))).' },
      ],
      steps: [
        { text: '**Preorder (root, left, right).** F, then the whole left subtree in preorder: B, A, then D\'s subtree D, C, E. Then the right subtree: G, I, H. Result: **F B A D C E G I H**.', state: F(['F', 'B', 'A']) },
        { text: '**Inorder (left, root, right).** Start with F\'s left subtree: its left subtree A, then B, then D\'s subtree in inorder (C, D, E). Then F. Then G\'s subtree: G has no left child, so G, then I\'s subtree (H, I). Result: **A B C D E F G H I**.', state: F(['A', 'B', 'C', 'D', 'E']) },
        { text: '**Postorder (left, right, root).** A, then D\'s subtree (C, E, D), then B; then the right subtree: H, I, G; finally F. Result: **A C E D B H I G F**.', state: F(['A', 'C', 'E', 'D', 'B']) },
        { text: '**Level order.** Depth 0: F. Depth 1: B, G. Depth 2: A, D, I. Depth 3: C, E, H. Result: **F B G A D I C E H**.', state: F(['A', 'D', 'I']) },
        { text: '**Checks.** Preorder starts with the root; postorder ends with it; in inorder the root separates its left-subtree values from its right-subtree values (A–E | F | G–I). These three facts are how traversals are used to rebuild trees (worked example 4).' },
      ],
      takeaway: 'The three depth-first orders differ only in when the root is listed relative to its two subtrees. Do the subtrees recursively, as blocks, rather than node by node.',
    },
    {
      title: 'Tracing the iterative inorder', level: 'easy',
      problem: [
        { t: 'p', text: 'Trace `inorder_iter` from listing 2 on the tree 4(2(1, 3), 5): show the stack and the output after each pop.' },
      ],
      steps: [
        { text: '**Walk left from 4:** push 4, push 2, push 1; 1 has no left child. Stack (bottom to top): 4 2 1.', state: { kind: 'stack', values: [4, 2, 1] } },
        { text: '**Pop 1**, output `[1]`. Its right child is `None`, so the next round skips the inner loop.', state: { kind: 'stack', values: [4, 2] } },
        { text: '**Pop 2**, output `[1, 2]`. Move to its right child 3 and walk left: push 3.', state: { kind: 'stack', values: [4, 3] } },
        { text: '**Pop 3**, output `[1, 2, 3]`; right is `None`. **Pop 4**, output `[1, 2, 3, 4]`; move to 5 and push it.', state: { kind: 'stack', values: [5] } },
        { text: '**Pop 5**, output `[1, 2, 3, 4, 5]`. Its right is `None` and the stack is empty, so the loop ends. Each node was pushed once and popped once; the stack never held more than 3 nodes, the height plus one.', state: { kind: 'stack', values: [] } },
        { text: '**What the stack means.** At every moment it holds the ancestors still waiting to be visited, deepest on top. A node is popped exactly when its left subtree is finished, which is the inorder rule.' },
      ],
      takeaway: 'Iterative inorder: walk left pushing; pop and visit; go right. The stack is the list of ancestors whose left subtree is in progress.',
    },
    {
      title: 'Level by level, and what it costs in memory', level: 'medium',
      problem: [
        { t: 'p', text: 'Trace `levels` from listing 4 on the running example, showing the queue at the start of each round. Then compare the peak memory of breadth-first and depth-first traversal on a perfect tree with $2²⁰ − 1$ nodes and on a chain of the same size.' },
      ],
      steps: [
        { text: '**Round 1:** queue `F`, length 1. Dequeue F, enqueue B and G. Level `[F]`.', state: { kind: 'queue', values: ['F'] } },
        { text: '**Round 2:** queue `B G`, length 2. B adds A and D; G adds I. Level `[B, G]`.', state: { kind: 'queue', values: ['B', 'G'] } },
        { text: '**Round 3:** queue `A D I`, length 3. A adds nothing; D adds C and E; I adds H. Level `[A, D, I]`.', state: { kind: 'queue', values: ['A', 'D', 'I'] } },
        { text: '**Round 4:** queue `C E H`, length 3; none has children. Level `[C, E, H]`. The queue is empty: done. The length snapshot at the start of each round is what separates the levels.', state: { kind: 'queue', values: ['C', 'E', 'H'] } },
        { text: '**Perfect tree, $n = 2²⁰ − 1$.** The last level has $2¹⁹ = 524,288$ nodes, and while the second-to-last level is being processed the queue grows to hold all of them: BFS peaks at about half a million entries. A depth-first stack holds one path: about 20 entries.' },
        { text: '**Chain of the same size.** Every level has one node, so the BFS queue never holds more than 1 entry, while a depth-first stack (or the recursion) holds all $10⁶$. Neither traversal is always lighter: DFS costs $O(h)$, BFS costs $O(w)$.' },
      ],
      takeaway: 'Snapshot `len(queue)` to process one level per round. Breadth-first memory is the tree\'s width; depth-first memory is its height.',
    },
    {
      title: 'Rebuilding a tree from preorder and inorder', level: 'hard',
      problem: [
        { t: 'p', text: 'Rebuild the tree with preorder `3 9 20 15 7` and inorder `9 3 15 20 7`. Then show that preorder `1 2` and postorder `2 1` do not determine a tree.' },
      ],
      steps: [
        { text: '**Root.** Preorder starts with the root: 3. In the inorder, 3 is at position 1, so the left subtree has inorder `9` (one value) and the right subtree has inorder `15 20 7` (three values).', state: { kind: 'array', values: [9, 3, 15, 20, 7], pointers: { root: 1 }, highlight: [1] } },
        { text: '**Split the preorder.** After the root, the next 1 value (`9`) is the left subtree\'s preorder and the remaining 3 (`20 15 7`) are the right subtree\'s.', state: { kind: 'array', values: [3, 9, 20, 15, 7], highlight: [1] } },
        { text: '**Left subtree:** preorder `9`, inorder `9`: the single node 9.' },
        { text: '**Right subtree:** preorder `20 15 7`, so its root is 20. In its inorder `15 20 7`, 20 splits off `15` on the left and `7` on the right. Each is a single node.', state: { kind: 'tree', root: 'a', highlight: ['c'], nodes: [
          { id: 'a', label: '3', children: ['b', 'c'] },
          { id: 'b', label: '9' },
          { id: 'c', label: '20', children: ['d', 'e'] },
          { id: 'd', label: '15' },
          { id: 'e', label: '7' },
        ] } },
        { text: '**Cost.** Done naively (search the inorder with `index`, slice both lists) each step costs time proportional to the subtree, $O(n²)$ on a chain. Listing 5 keeps one index into the preorder and looks positions up in a dictionary: $O(n)$.' },
        { text: '**The ambiguity.** Preorder `1 2` and postorder `2 1` fit both 1(2, ·) and 1(·, 2): a single child could be on either side, and neither order records which. Inorder settles it: `2 1` puts 2 on the left, `1 2` on the right.', state: { kind: 'tree', root: 'a', nodes: [
          { id: 'a', label: '1', children: [null, 'b'] },
          { id: 'b', label: '2' },
        ] } },
      ],
      takeaway: 'Preorder (or postorder) gives the root; inorder splits the rest into left and right. Without inorder, or without distinct values, the tree is not determined; with null markers, one order is enough.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Pushing the left child first in iterative preorder', blocks: [
      { t: 'p', text: 'A stack reverses order. Push left then right and the right subtree is popped first: you get root, right, left. Push **right first**, so left is on top.' },
    ] },
    { kind: 'mistake', title: 'Building results by list concatenation', blocks: [
      { t: 'p', text: '`return [node.val] + go(node.left) + go(node.right)` reads nicely but copies each value once per ancestor: $Θ(n²)$ on a chain (measured 1.62 s for 20,000 nodes, against 0.006 s when appending to one shared list). Append to one list, or `yield` from a generator.' },
    ] },
    { kind: 'mistake', title: '`while stack:` in iterative inorder', blocks: [
      { t: 'p', text: 'The stack starts empty, and it is also empty right after the root is visited while its right subtree is still unvisited. The condition must be `while node or stack`.' },
    ] },
    { kind: 'mistake', title: 'Using `len(queue)` inside the level loop', blocks: [
      { t: 'p', text: '`for _ in range(len(queue))` evaluates the length once. A `while` loop that re-checks `len(queue)`, or a counter compared against the changing length, mixes the next level into the current one. Take the snapshot before dequeuing.' },
    ] },
    { kind: 'mistake', title: '`list.pop(0)` as a queue', blocks: [
      { t: 'p', text: 'Breadth-first traversal with a list and `pop(0)` is correct but $O(n)$ per dequeue, so $O(n²)$ overall for wide trees. Use `collections.deque` and `popleft()`.' },
    ] },
    { kind: 'misconception', title: '"Any two traversals determine the tree"', blocks: [
      { t: 'p', text: 'Preorder and postorder together do not, when a node has one child (1(2, ·) and 1(·, 2) share both). Inorder plus one of the others does, but only for distinct values. One order with null markers always does.' },
    ] },
    { kind: 'edge-case', title: 'Empty trees and single nodes', blocks: [
      { t: 'p', text: 'Initialise the stack or queue with `[root] if root else []`. Starting with `[None]` makes the first pop return `None` and the next line crash on `None.val`. Test every traversal on `None` and on a single node.' },
    ] },
    { kind: 'interview-pitfall', title: 'Recursion depth on skewed trees', blocks: [
      { t: 'p', text: 'Interviewers often accept recursive traversals but ask "what if the tree is a million nodes deep?". The answer: the recursion uses $O(h)$ stack, CPython stops at about 1,000 frames, so switch to the explicit-stack version (or Morris for $O(1)$ space). Have the iterative inorder ready from memory.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'tree-traversal', note: 'This chapter is the pattern: choose the order (pre, in, post or level), decide what flows down as parameters and what flows up as return values, and do $O(1)$ work per node.' },
    { pattern: 'bfs', note: 'Level order is breadth-first search on a tree. The level-snapshot loop is the same one used for "minimum number of steps" on graphs and grids ([Breadth-First Search](#bfs)).' },
    { pattern: 'dfs', note: 'Preorder with an explicit stack is depth-first search; on a graph it needs a `visited` set because nodes can be reached more than once ([Depth-First Search](#dfs)).' },
    { pattern: 'bst', note: 'Inorder of a binary search tree is sorted, which turns validation, k-th smallest and range queries into inorder walks ([Binary Search Trees](#binary-search-trees)).' },
    { pattern: 'backtracking', note: 'Collecting root-to-leaf paths appends a node on the way down and pops it on the way back up: the smallest example of backtracking ([Backtracking](#backtracking)).' },
    { pattern: 'dp-tree', note: 'Postorder that returns one quantity and records another (maximum path sum, diameter) is tree DP ([Tree DP](#tree-dp)).' },
    { pattern: 'stack', note: 'Every iterative depth-first traversal is the "recursion as an explicit stack" recipe from [Stacks](#stacks).' },
  ],

  // K — problems
  problems: [
    {
      id: 'tree-traversals/preorder', title: 'Binary tree preorder traversal', level: 'beginner', patterns: ['tree-traversal', 'stack'],
      statement: [{ t: 'p', text: 'Return the values of a binary tree in preorder (root, left, right) as a list.' }],
      examples: [
        { input: 'root = [1, None, 2, 3]', output: '[1, 2, 3]', explanation: '1 has right child 2, and 2 has left child 3.' },
        { input: 'root = []', output: '[]' },
        { input: 'root = [1, 2, 3, 4, 5]', output: '[1, 2, 4, 5, 3]' },
      ],
      constraints: ['$0 ≤ n ≤ 10⁴$', 'the tree may be a chain $10⁴$ deep'],
      hints: [
        'Preorder visits a node before either subtree. Write the recursive definition first.',
        'Returning `[val] + left_list + right_list` copies lists at every level. How can every call add to one shared list instead?',
        'The tree may be $10⁴$ deep. Replace the recursion with a stack: pop, visit, push right, push left.',
      ],
      bruteForce: {
        idea: 'Recursive definition with list concatenation at every node.',
        code: `${TREE}
import sys
sys.setrecursionlimit(20_000)          # needed for a chain 10**4 deep

def preorder(root):
    if root is None:
        return []
    return [root.val] + preorder(root.left) + preorder(root.right)`,
        time: '$Θ(n²)$ on a chain, $Θ(n log n)$ on a balanced tree', space: '$O(n)$ plus $O(h)$ recursion',
      },
      optimized: {
        idea: 'Explicit stack: pop a node, append its value, push its right child then its left child.',
        code: `${TREE}
def preorder(root):
    out, stack = [], [root] if root else []
    while stack:
        node = stack.pop()
        out.append(node.val)
        if node.right:
            stack.append(node.right)
        if node.left:
            stack.append(node.left)
    return out`,
        time: '$Θ(n)$', space: '$O(h)$ stack',
      },
      whyItWorks: [
        { t: 'p', text: 'A node is appended the moment it is popped, before any of its descendants (they are only pushed at that moment). The left child is pushed last, so it is on top: the entire left subtree is pushed and popped above the right child, and is finished before the right child is popped. So at every node the order is root, left subtree, right subtree. Each node is pushed and popped once: $Θ(n)$. The stack holds, for each level of the current path, at most one waiting right child: $O(h)$.' },
        { t: 'p', text: 'The concatenation version is correct but copies every value once for each of its ancestors, which is $Θ(n²)$ on a chain.' },
      ],
      tests: [
        { input: 'preorder(build([1, None, 2, 3]))', expected: '[1, 2, 3]' },
        { input: 'preorder(build([]))', expected: '[]' },
        { input: 'preorder(build([1, 2, 3, 4, 5]))', expected: '[1, 2, 4, 5, 3]' },
        { input: 'len(preorder(build([0] + [None, 0] * 9999)))', expected: '10000' },
      ],
    },
    {
      id: 'tree-traversals/inorder-iterative', title: 'Inorder traversal without recursion', level: 'easy', patterns: ['tree-traversal', 'stack'],
      statement: [{ t: 'p', text: 'Return the inorder traversal (left, root, right) of a binary tree **without recursion**. The tree can be $10⁴$ levels deep.' }],
      examples: [
        { input: 'root = [1, None, 2, 3]', output: '[1, 3, 2]' },
        { input: 'root = [4, 2, 6, 1, 3, 5, 7]', output: '[1, 2, 3, 4, 5, 6, 7]' },
        { input: 'root = []', output: '[]' },
      ],
      constraints: ['$0 ≤ n ≤ 10⁴$'],
      hints: [
        'Which node is visited first in inorder? How do you get there from the root?',
        'Walk left from the current node, pushing each node: each must wait for its left subtree.',
        'Pop, visit, then make the popped node\'s right child the current node. Loop while there is a current node or a non-empty stack.',
      ],
      bruteForce: {
        idea: 'Flatten with the flag method: push (node, False), expand into right, (node, True), left; visit nodes popped with True.',
        code: `${TREE}
def inorder(root):
    out, stack = [], [(root, False)] if root else []
    while stack:
        node, ready = stack.pop()
        if ready:
            out.append(node.val)
            continue
        if node.right:
            stack.append((node.right, False))
        stack.append((node, True))        # between the two subtrees
        if node.left:
            stack.append((node.left, False))
    return out`,
        time: '$Θ(n)$', space: '$O(h)$, with each node pushed twice',
      },
      optimized: {
        idea: 'Walk left pushing nodes; pop, visit, go right.',
        code: `${TREE}
def inorder(root):
    out, stack, node = [], [], root
    while node or stack:
        while node:
            stack.append(node)
            node = node.left
        node = stack.pop()
        out.append(node.val)
        node = node.right
    return out`,
        time: '$Θ(n)$', space: '$O(h)$, each node pushed once',
      },
      whyItWorks: [
        { t: 'p', text: 'The stack always holds the ancestors of the current subtree whose left subtree is in progress, deepest on top (section D proves the invariant). A node is popped only after everything pushed above it, which is its whole left subtree, has been visited; it is visited at that moment, and then its right subtree is traversed before the next ancestor is popped. That is left, root, right at every node. Both versions are linear; the flag version is the general recipe and handles any order by changing the push order, while the walk-left version is the one interviewers expect for inorder.' },
      ],
      tests: [
        { input: 'inorder(build([1, None, 2, 3]))', expected: '[1, 3, 2]' },
        { input: 'inorder(build([4, 2, 6, 1, 3, 5, 7]))', expected: '[1, 2, 3, 4, 5, 6, 7]' },
        { input: 'inorder(build([]))', expected: '[]' },
        { input: 'inorder(build([5, 4, None, 3, None, 2, None, 1]))', expected: '[1, 2, 3, 4, 5]' },
        { input: 'len(inorder(build([0] + [0, None] * 9999)))', expected: '10000' },
      ],
    },
    {
      id: 'tree-traversals/level-order', title: 'Level order traversal by levels', level: 'easy', patterns: ['tree-traversal', 'bfs'],
      statement: [{ t: 'p', text: 'Return the values level by level: a list of lists, one inner list per depth, left to right.' }],
      examples: [
        { input: 'root = [3, 9, 20, None, None, 15, 7]', output: '[[3], [9, 20], [15, 7]]' },
        { input: 'root = [1]', output: '[[1]]' },
        { input: 'root = []', output: '[]' },
      ],
      constraints: ['$0 ≤ n ≤ 2000$'],
      hints: [
        'A depth-first walk can also do it: pass the depth down, and append each value to the list for its depth.',
        'Breadth-first is more direct: a queue hands you nodes in level order.',
        'At the start of each round the queue holds exactly one level. Snapshot its length.',
      ],
      bruteForce: {
        idea: 'For each depth d from 0 to the height, walk the whole tree and collect the nodes at depth d.',
        code: `${TREE}
def level_order(root):
    def height(node):
        return -1 if node is None else 1 + max(height(node.left), height(node.right))

    def collect(node, d, out):
        if node is None:
            return
        if d == 0:
            out.append(node.val)
            return
        collect(node.left, d - 1, out)
        collect(node.right, d - 1, out)

    result = []
    for d in range(height(root) + 1):
        level = []
        collect(root, d, level)
        result.append(level)
    return result`,
        time: '$O(n · h)$: one partial walk per level ($Θ(n²)$ on a chain)', space: '$O(h)$',
      },
      optimized: {
        idea: 'Breadth-first with a deque; process len(queue) nodes per round.',
        code: `${TREE}
def level_order(root):
    if root is None:
        return []
    result, queue = [], deque([root])
    while queue:
        level = []
        for _ in range(len(queue)):
            node = queue.popleft()
            level.append(node.val)
            if node.left:
                queue.append(node.left)
            if node.right:
                queue.append(node.right)
        result.append(level)
    return result`,
        time: '$Θ(n)$', space: '$O(w)$ queue',
      },
      whyItWorks: [
        { t: 'p', text: 'By the queue invariant (section D), nodes leave the queue in order of depth, left to right within a depth, and at the start of a round the queue holds exactly the next level. Dequeuing exactly `len(queue)` nodes therefore takes one complete level, and everything they enqueue is the following level. Each node is enqueued and dequeued once: $Θ(n)$. The brute force is correct, since `collect` with depth $d$ reaches exactly the nodes at depth $d$, in left-to-right order, but re-walks the upper levels for every $d$.' },
      ],
      tests: [
        { input: 'level_order(build([3, 9, 20, None, None, 15, 7]))', expected: '[[3], [9, 20], [15, 7]]' },
        { input: 'level_order(build([1]))', expected: '[[1]]' },
        { input: 'level_order(build([]))', expected: '[]' },
        { input: 'level_order(build([1, 2, 3, 4, None, None, 5]))', expected: '[[1], [2, 3], [4, 5]]' },
      ],
    },
    {
      id: 'tree-traversals/right-side-view', title: 'Binary tree right side view', level: 'medium', patterns: ['tree-traversal', 'bfs'],
      statement: [{ t: 'p', text: 'Imagine standing to the right of the tree. Return the values you can see, top to bottom: the **rightmost** node of each level. A node hidden on the right can be revealed by a deeper node on the left.' }],
      examples: [
        { input: 'root = [1, 2, 3, None, 5, None, 4]', output: '[1, 3, 4]' },
        { input: 'root = [1, 2, 3, 4]', output: '[1, 3, 4]', explanation: 'Level 2 contains only 4, which is on the left side, but it is still the rightmost node of its level.' },
        { input: 'root = []', output: '[]' },
      ],
      constraints: ['$0 ≤ n ≤ 100$'],
      hints: [
        'The answer has one value per level. Which traversal groups nodes by level?',
        'Take the last value of each level from the level-order lists.',
        'Without storing levels: do a depth-first walk that visits the **right** child first, passing the depth down. The first node you meet at each new depth is the rightmost one.',
      ],
      bruteForce: {
        idea: 'Build the full list of levels with BFS and take the last element of each.',
        code: `${TREE}
def right_side_view(root):
    levels, queue = [], deque([root] if root else [])
    while queue:
        level = []
        for _ in range(len(queue)):
            node = queue.popleft()
            level.append(node.val)
            if node.left:
                queue.append(node.left)
            if node.right:
                queue.append(node.right)
        levels.append(level)
    return [level[-1] for level in levels]`,
        time: '$Θ(n)$', space: '$O(n)$ for all the level lists',
      },
      optimized: {
        idea: 'Depth-first, right child first, passing the depth; record a node when its depth equals the number of values recorded so far.',
        code: `${TREE}
def right_side_view(root):
    view = []

    def go(node, depth):
        if node is None:
            return
        if depth == len(view):         # first node seen at this depth
            view.append(node.val)
        go(node.right, depth + 1)      # right first
        go(node.left, depth + 1)

    go(root, 0)
    return view`,
        time: '$Θ(n)$', space: '$O(h)$ stack (plus the output)',
      },
      whyItWorks: [
        { t: 'p', text: 'The DFS visits nodes in root, right, left order. Within any level, that order meets nodes from right to left: for two nodes at the same depth, their lowest common ancestor sends the walk into its right subtree (containing the right one) before its left. So the first node met at each depth is the rightmost node of that level. `depth == len(view)` is true exactly on the first visit to a new depth, because depths are first reached in increasing order (a node at depth $d$ is reached only through nodes at depths $0 … d − 1$). Each node is visited once.' },
      ],
      tests: [
        { input: 'right_side_view(build([1, 2, 3, None, 5, None, 4]))', expected: '[1, 3, 4]' },
        { input: 'right_side_view(build([1, 2, 3, 4]))', expected: '[1, 3, 4]' },
        { input: 'right_side_view(build([]))', expected: '[]' },
        { input: 'right_side_view(build([1, 2, 3, None, 5, None, None, 6]))', expected: '[1, 3, 5, 6]' },
      ],
    },
    {
      id: 'tree-traversals/path-sum-paths', title: 'All root-to-leaf paths with a given sum', level: 'medium', patterns: ['tree-traversal', 'backtracking'],
      statement: [{ t: 'p', text: 'Return every root-to-**leaf** path whose values add up to `target`, each as a list of values, in left-to-right order of their leaves. Values can be negative, so you cannot stop early when a partial sum passes the target.' }],
      examples: [
        { input: 'root = [5, 4, 8, 11, None, 13, 4, 7, 2, None, None, 5, 1], target = 22', output: '[[5, 4, 11, 2], [5, 8, 4, 5]]' },
        { input: 'root = [1, 2, 3], target = 5', output: '[]' },
        { input: 'root = [1, 2], target = 1', output: '[]', explanation: 'Node 1 is not a leaf, so the path [1] does not count.' },
      ],
      constraints: ['$0 ≤ n ≤ 5000$', '$−1000 ≤$ values, target $≤ 1000$'],
      hints: [
        'Pass two things down: the path so far and the remaining target.',
        'Copying the path at every node costs $O(h)$ per node. Keep **one** list: append on the way down, pop on the way back up.',
        'Copy the path only when you reach a leaf whose remaining target is exactly 0.',
      ],
      bruteForce: {
        idea: 'Top-down recursion that passes a fresh copy of the path to each child.',
        code: `${TREE}
def path_sum(root, target):
    result = []

    def go(node, path, remaining):
        if node is None:
            return
        path = path + [node.val]           # a new list at every node
        remaining -= node.val
        if node.left is None and node.right is None and remaining == 0:
            result.append(path)
        go(node.left, path, remaining)
        go(node.right, path, remaining)

    go(root, [], target)
    return result`,
        time: '$O(n · h)$', space: '$O(h²)$ for the live copies, plus the output',
      },
      optimized: {
        idea: 'One shared path list: append before recursing, pop after (backtracking); copy only at a matching leaf.',
        code: `${TREE}
def path_sum(root, target):
    result, path = [], []

    def go(node, remaining):
        if node is None:
            return
        path.append(node.val)
        remaining -= node.val
        if node.left is None and node.right is None:
            if remaining == 0:
                result.append(path[:])     # copy: path keeps changing
        else:
            go(node.left, remaining)
            go(node.right, remaining)
        path.pop()                         # undo before returning to the parent

    go(root, target)
    return result`,
        time: '$O(n)$ plus $O(h)$ per path found', space: '$O(h)$ besides the output',
      },
      whyItWorks: [
        { t: 'p', text: '**Invariant:** when `go(node, remaining)` starts, `path` holds exactly the values from the root down to `node`\'s parent, and `remaining` is the target minus their sum. Appending `node.val` extends it to `node`; each child call preserves the invariant and, by its final `pop`, restores `path` to what it was when it started. So at a leaf, `path` is exactly the root-to-leaf path and `remaining == 0` exactly when its sum is the target. The copy `path[:]` is needed because the same list is modified afterwards. Leaves are reached left to right, so the paths come out in the required order.' },
      ],
      tests: [
        { input: 'path_sum(build([5, 4, 8, 11, None, 13, 4, 7, 2, None, None, 5, 1]), 22)', expected: '[[5, 4, 11, 2], [5, 8, 4, 5]]' },
        { input: 'path_sum(build([1, 2, 3]), 5)', expected: '[]' },
        { input: 'path_sum(build([1, 2]), 1)', expected: '[]' },
        { input: 'path_sum(build([]), 0)', expected: '[]' },
        { input: 'path_sum(build([-2, None, -3]), -5)', expected: '[[-2, -3]]' },
      ],
    },
    {
      id: 'tree-traversals/serialize', title: 'Serialize and deserialize a binary tree', level: 'hard', patterns: ['tree-traversal', 'design'],
      statement: [
        { t: 'p', text: 'Write `serialize(root)`, which turns a binary tree into a string, and `deserialize(data)`, which turns such a string back into an identical tree. Values are integers and **may repeat**. Any format is allowed, as long as `deserialize(serialize(t))` has the same shape and values as `t`. Both should be $O(n)$.' },
      ],
      examples: [
        { input: 'root = [1, 2, 3, None, None, 4, 5]', output: 'to_list(deserialize(serialize(root))) == [1, 2, 3, None, None, 4, 5]' },
        { input: 'root = []', output: 'the empty tree round-trips' },
        { input: 'root = [1, 1, None, 1]', output: 'round-trips: repeated values are fine' },
      ],
      constraints: ['$0 ≤ n ≤ 10⁴$', '$−1000 ≤$ values $≤ 1000$'],
      hints: [
        'One traversal order alone cannot be decoded: 1(2, ·) and 1(·, 2) have the same preorder. What extra information is missing?',
        'Preorder plus inorder works for distinct values. Values here may repeat, so find a format that does not depend on that.',
        'Write a marker such as `#` for every empty child. Then a preorder can be read back recursively: a value starts a node, followed by its left subtree and its right subtree.',
      ],
      bruteForce: {
        idea: 'Store preorder and inorder, and rebuild with linear searches and slices. Correct only for distinct values, and O(n²).',
        code: `${TREE}
def serialize(root):
    pre, ino = [], []
    def go(node):
        if node:
            pre.append(str(node.val))
            go(node.left)
            ino.append(str(node.val))
            go(node.right)
    go(root)
    return " ".join(pre) + "|" + " ".join(ino)

def deserialize(data):
    a, b = data.split("|")
    pre, ino = [int(x) for x in a.split()], [int(x) for x in b.split()]
    def make(pre, ino):
        if not pre:
            return None
        k = ino.index(pre[0])              # wrong if pre[0] appears twice
        return TreeNode(pre[0], make(pre[1:k + 1], ino[:k]), make(pre[k + 1:], ino[k + 1:]))
    return make(pre, ino)`,
        time: '$O(n²)$', space: '$O(n²)$ for the slices on a chain',
      },
      optimized: {
        idea: 'Preorder with "#" for every empty child; read it back recursively with a shared iterator.',
        code: `${TREE}
def serialize(root):
    out = []
    def go(node):
        if node is None:
            out.append("#")
            return
        out.append(str(node.val))
        go(node.left)
        go(node.right)
    go(root)
    return ",".join(out)

def deserialize(data):
    tokens = iter(data.split(","))
    def go():
        t = next(tokens)
        if t == "#":
            return None
        node = TreeNode(int(t))
        node.left = go()
        node.right = go()
        return node
    return go()`,
        time: '$Θ(n)$', space: '$O(n)$ string, $O(h)$ recursion',
      },
      whyItWorks: [
        { t: 'p', text: '**Decoding is unambiguous.** Claim: reading from any position, `go()` consumes exactly the tokens that `serialize` wrote for one subtree and rebuilds that subtree. By induction on the subtree\'s size: an empty subtree was written as `#`, and `go()` reads one `#` and returns `None`. A non-empty subtree was written as its value, then its left subtree\'s tokens, then its right\'s; `go()` reads the value, and by the hypothesis the first recursive call consumes exactly the left subtree\'s tokens and rebuilds it, leaving the reader at the right subtree\'s tokens. ∎ Nothing depends on values being distinct: the markers, not the values, say where each subtree ends.' },
        { t: 'p', text: '**Cost.** $n$ values and $n + 1$ markers, each written and read once: $Θ(n)$. The brute force fails on duplicates (`ino.index` finds the first copy, which may be in the wrong subtree) and slices lists at every level.' },
      ],
      tests: [
        { input: 'to_list(deserialize(serialize(build([1, 2, 3, None, None, 4, 5]))))', expected: '[1, 2, 3, None, None, 4, 5]' },
        { input: 'to_list(deserialize(serialize(build([]))))', expected: '[]' },
        { input: 'to_list(deserialize(serialize(build([1, 2, 3]))))', expected: '[1, 2, 3]' },
        { input: 'to_list(deserialize(serialize(build([-7, None, 8, 9]))))', expected: '[-7, None, 8, 9]' },
      ],
    },
    {
      id: 'tree-traversals/build-pre-in', title: 'Construct a binary tree from preorder and inorder', level: 'interview', patterns: ['tree-traversal', 'divide-and-conquer', 'hash-counting'],
      statement: [{ t: 'p', text: 'Given the `preorder` and `inorder` traversals of a binary tree with **distinct** values, build and return the tree. Aim for $O(n)$.' }],
      examples: [
        { input: 'preorder = [3, 9, 20, 15, 7], inorder = [9, 3, 15, 20, 7]', output: '[3, 9, 20, None, None, 15, 7]' },
        { input: 'preorder = [-1], inorder = [-1]', output: '[-1]' },
        { input: 'preorder = [1, 2], inorder = [1, 2]', output: '[1, None, 2]' },
      ],
      constraints: ['$1 ≤ n ≤ 3000$', 'values are distinct', 'the two lists come from the same tree'],
      hints: [
        'Which value in the preorder is the root? Where does it appear in the inorder, and what does that split tell you?',
        'The size of the left part of the inorder tells you how many of the following preorder values belong to the left subtree.',
        'Slicing and `inorder.index` cost $O(n)$ per node. Use a dictionary from value to inorder index, and pass index ranges instead of slices.',
        'Build the left subtree before the right one and you can walk through the preorder with a single shared index.',
      ],
      bruteForce: {
        idea: 'Recursive split using inorder.index and list slices.',
        code: `${TREE}
def build_tree(preorder, inorder):
    if not preorder:
        return None
    root_val = preorder[0]
    k = inorder.index(root_val)            # size of the left subtree
    return TreeNode(root_val,
                    build_tree(preorder[1:k + 1], inorder[:k]),
                    build_tree(preorder[k + 1:], inorder[k + 1:]))`,
        time: '$O(n²)$ on a chain (searches and slices)', space: '$O(n²)$ for slices on a chain',
      },
      optimized: {
        idea: 'Dictionary of inorder positions, one shared preorder index, and index ranges into the inorder.',
        code: `${TREE}
def build_tree(preorder, inorder):
    where = {v: i for i, v in enumerate(inorder)}
    nxt = 0

    def make(lo, hi):                      # subtree with inorder values inorder[lo:hi]
        nonlocal nxt
        if lo == hi:
            return None
        root_val = preorder[nxt]
        nxt += 1
        mid = where[root_val]
        node = TreeNode(root_val)
        node.left = make(lo, mid)          # left first: its values come next in preorder
        node.right = make(mid + 1, hi)
        return node

    return make(0, len(inorder))`,
        time: '$Θ(n)$', space: '$O(n)$ dictionary, $O(h)$ recursion',
      },
      whyItWorks: [
        { t: 'p', text: '**Uniqueness** is proved in section D: the first preorder value is the root, and with distinct values its single position in the inorder forces the split.' },
        { t: 'p', text: '**The shared index.** Claim: when `make(lo, hi)` is called, `preorder[nxt]` is the first preorder value of the subtree whose inorder is `inorder[lo:hi]`, and the call advances `nxt` past exactly that subtree\'s $hi − lo$ values. By induction on $hi − lo$: an empty range consumes nothing. Otherwise the subtree\'s preorder starts with its root, which is consumed; the left subtree\'s preorder follows immediately, so by the hypothesis `make(lo, mid)` consumes exactly it, after which `nxt` is at the right subtree\'s root, and `make(mid + 1, hi)` consumes the rest. ∎' },
        { t: 'p', text: '**Cost.** Each value is consumed once and each lookup is $O(1)$: $Θ(n)$, against $O(n²)$ for the version with `index` and slices on a chain-shaped tree.' },
      ],
      tests: [
        { input: 'to_list(build_tree([3, 9, 20, 15, 7], [9, 3, 15, 20, 7]))', expected: '[3, 9, 20, None, None, 15, 7]' },
        { input: 'to_list(build_tree([-1], [-1]))', expected: '[-1]' },
        { input: 'to_list(build_tree([1, 2], [1, 2]))', expected: '[1, None, 2]' },
        { input: 'to_list(build_tree([1, 2, 4, 5, 3, 6], [4, 2, 5, 1, 6, 3]))', expected: '[1, 2, 3, 4, 5, 6]' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'short', id: 'kc-inorder', prompt: [{ t: 'p', text: 'Give the inorder traversal of the tree 1(2(4, 5), 3), as values separated by spaces.' }], accept: ['4 2 5 1 3', '4,2,5,1,3', '4 2 5 1 3 ', '[4, 2, 5, 1, 3]'],
        why: 'Left subtree in inorder (4, 2, 5), then the root 1, then the right subtree (3).' },
      { type: 'mcq', id: 'kc-which-order', prompt: [{ t: 'p', text: 'To compute every node\'s subtree size, a node must know its children\'s sizes first. Which traversal order does that?' }], options: [
        { text: 'Postorder', correct: true, why: 'A node is processed after both its subtrees, so their results are available.' },
        { text: 'Preorder', correct: false, why: 'A node is processed before its subtrees, so their sizes are not known yet.' },
        { text: 'Inorder', correct: false, why: 'Only the left subtree is finished when the node is visited.' },
        { text: 'Level order', correct: false, why: 'Parents come before children, the opposite of what is needed.' },
      ] },
      { type: 'truefalse', id: 'kc-pre-post', prompt: [{ t: 'p', text: 'If all values are distinct, the preorder and postorder traversals together always determine a binary tree.' }], answer: false,
        why: '1(2, ·) and 1(·, 2) both have preorder `1 2` and postorder `2 1`. A lone child\'s side is not recorded. Inorder (with either of the others) does determine it.' },
    ],
    mcqs: [
      { type: 'trace', id: 'trace-preorder-stack', prompt: [{ t: 'p', text: 'This iterative preorder has its pushes in the wrong order. What does it print?' }], code: `class N:
    def __init__(self, v, l=None, r=None):
        self.v, self.l, self.r = v, l, r

def pre(root):
    out, st = [], [root]
    while st:
        n = st.pop()
        out.append(n.v)
        if n.l: st.append(n.l)
        if n.r: st.append(n.r)
    return out

print(pre(N(1, N(2, N(4)), N(3))))`, answer: '[1, 3, 2, 4]',
        why: 'With left pushed first, the right child is on top and comes off first: root, right, left. That is a mirrored preorder (and reversing it gives postorder).' },
      { type: 'complexity', id: 'cx-bfs-space', prompt: [{ t: 'p', text: 'What is the peak size of the queue in a level-order traversal of a perfect binary tree with $n$ nodes?' }], options: [
        { text: 'About $n/2$: the whole last level is in the queue at once.', correct: true, why: 'A perfect tree\'s last level holds $(n + 1)/2$ nodes, and they are all enqueued before any of them is dequeued.' },
        { text: '$O(log n)$', correct: false, why: 'That is the depth-first stack for a balanced tree. Breadth-first memory follows the width, not the height.' },
        { text: '$O(1)$', correct: false, why: 'Only for a chain, where every level has one node.' },
        { text: '$n$', correct: false, why: 'Nodes are dequeued as their children arrive, so the queue never holds the whole tree at once.' },
      ] },
      { type: 'mcq', id: 'mcq-inorder-loop', prompt: [{ t: 'p', text: 'Why does the iterative inorder loop use `while node or stack` rather than `while stack`?' }], options: [
        { text: 'The stack is empty at the start and right after the root is visited, while subtrees remain to be traversed.', correct: true, why: 'At those moments `node` (the next subtree to start) is not `None`, and the loop must continue.' },
        { text: 'To avoid popping from an empty stack.', correct: false, why: 'That is what the condition prevents only as a side effect; `while stack` would end the loop too early instead.' },
        { text: '`node` holds the output so far.', correct: false, why: '`node` is the root of the next subtree to traverse, not the output.' },
        { text: 'It makes the loop $O(n log n)$ instead of $O(n²)$.', correct: false, why: 'Both conditions give linear loops when they terminate correctly; the issue is correctness.' },
      ] },
      { type: 'trace', id: 'trace-levels', prompt: [{ t: 'p', text: 'What does this print?' }], code: `from collections import deque

class N:
    def __init__(self, v, l=None, r=None):
        self.v, self.l, self.r = v, l, r

root = N(1, N(2, None, N(4)), N(3, N(5), N(6)))
q, out = deque([root]), []
while q:
    size = len(q)
    out.append(sum(q[i].v for i in range(size)))
    for _ in range(size):
        n = q.popleft()
        for c in (n.l, n.r):
            if c:
                q.append(c)
print(out)`, answer: '[1, 5, 15]',
        why: 'Level sums: 1; 2 + 3 = 5; 4 + 5 + 6 = 15. The length snapshot at the start of each round fixes exactly which nodes belong to the level.' },
      { type: 'mcq', id: 'mcq-rebuild', prompt: [{ t: 'p', text: 'Preorder is `A B D E C`, inorder is `D B E A C`. What is the root\'s left subtree?' }], options: [
        { text: 'B with children D (left) and E (right).', correct: true, why: 'A is the root; in the inorder, `D B E` is on its left. The next preorder value after A is B, the left subtree\'s root, splitting `D B E` into D and E.' },
        { text: 'D with right child B.', correct: false, why: 'The left subtree\'s root is the first of its values in preorder, which is B, not D.' },
        { text: 'B with left child D only.', correct: false, why: 'E is between B and A in the inorder, so it is in B\'s right subtree.' },
        { text: 'C', correct: false, why: 'C is after A in the inorder, so it is the right subtree.' },
      ] },
      { type: 'complexity', id: 'cx-concat', prompt: [{ t: 'p', text: 'What is the time of `def pre(n): return [] if n is None else [n.val] + pre(n.left) + pre(n.right)` on a chain of $n$ nodes?' }], options: [
        { text: '$Θ(n²)$', correct: true, why: 'The call at depth $d$ concatenates a list of $n − d$ values: $Σ (n − d) = Θ(n²)$. Measured: 0.13, 0.37, 1.62 s for 5k, 10k, 20k nodes.' },
        { text: '$Θ(n)$', correct: false, why: 'There are $n$ calls, but each copies the whole list below it, which is not $O(1)$.' },
        { text: '$Θ(n log n)$', correct: false, why: 'That is its cost on a balanced tree, where each value is copied $O(log n)$ times.' },
        { text: '$Θ(2ⁿ)$', correct: false, why: 'Each node is still visited once; only the copying is extra.' },
      ] },
      { type: 'mcq', id: 'mcq-serialize', prompt: [{ t: 'p', text: 'Why does a preorder **with null markers** determine the tree, even with duplicate values, when a plain preorder does not?' }], options: [
        { text: 'The markers record where every subtree ends, so the reader always knows whether the next value is a left child, a right child or belongs higher up.', correct: true, why: 'Each `#` closes an empty subtree; decoding by induction consumes exactly one subtree\'s tokens per call.' },
        { text: 'Markers make all values distinct.', correct: false, why: 'Values stay as they are; only structure is added.' },
        { text: 'It is really storing preorder and inorder together.', correct: false, why: 'There is a single sequence; the inorder is never written.' },
        { text: 'It does not: duplicates still make it ambiguous.', correct: false, why: '`1 1 # # #` and `1 # 1 # #` are different strings for the two different trees.' },
      ] },
      { type: 'mcq', id: 'mcq-top-down', prompt: [{ t: 'p', text: 'You must report, for every node, its depth. What is the most natural approach?' }], options: [
        { text: 'Pass `depth` down as a parameter (top-down) and add 1 for each child call.', correct: true, why: 'Depth is information from the ancestors; preorder with a parameter gives each node its depth when it is visited.' },
        { text: 'Return heights from children (bottom-up).', correct: false, why: 'Heights are measured from below; depth comes from above.' },
        { text: 'Inorder traversal with a global counter.', correct: false, why: 'Inorder position is not depth.' },
        { text: 'Compute it separately for every node by searching from the root.', correct: false, why: 'Correct but $O(n · h)$; passing the depth down is $O(n)$.' },
      ] },
      { type: 'mcq', id: 'mcq-morris', prompt: [{ t: 'p', text: '[Advanced] What does Morris traversal use instead of a stack to return to an ancestor?' }], options: [
        { text: 'A temporary pointer from the inorder predecessor\'s empty right child back to the ancestor.', correct: true, why: 'The predecessor is the rightmost node of the left subtree; its right pointer is free, so it can hold the way back. It is removed on the second arrival.' },
        { text: 'Parent pointers stored in every node.', correct: false, why: 'Morris works on plain nodes with only `left` and `right`.' },
        { text: 'A queue of the nodes on the current level.', correct: false, why: 'That is level order, which uses $O(w)$ memory.' },
        { text: 'Recursion with tail calls.', correct: false, why: 'Python does not eliminate tail calls, and inorder is not tail-recursive anyway.' },
      ] },
    ],
    conceptual: [
      { id: 'con-dfs-bfs', question: 'Compare depth-first (pre/in/post) and breadth-first (level order) traversal of a binary tree: the data structure each uses, the order of visits, and the memory each needs. Give a tree shape for which each one is the more memory-efficient, and a problem for which each is the natural fit.',
        modelAnswer: [{ t: 'p', text: 'Depth-first follows one path as deep as possible before backing up; it uses a stack (the call stack in the recursive version, an explicit list in the iterative one). Breadth-first visits nodes in order of depth, left to right within a level; it uses a FIFO queue. Both take $Θ(n)$ time. Depth-first memory is $O(h)$, the height, because the stack holds one root-to-node path (plus waiting siblings); breadth-first memory is $O(w)$, the width, because the queue holds about one level. On a perfect tree, $h ≈ log₂ n$ while $w ≈ n/2$, so depth-first is far lighter; on a chain, $h = n − 1$ while $w = 1$, so breadth-first is lighter. Natural fits: depth-first for anything that combines subtree results (height, balance, path sums) or needs sorted order from a BST (inorder); breadth-first for anything defined by levels or for the shallowest node (minimum depth, right-side view, level averages), because it reaches shallow nodes before deep ones and can stop early.' }],
        rubric: ['Names the stack and the queue and the visit orders.', 'Gives $O(h)$ and $O(w)$ with reasons.', 'Gives shapes where each wins (perfect tree, chain).', 'Gives a fitting problem for each.'] },
      { id: 'con-rebuild', question: 'Prove that a binary tree with distinct values is determined by its preorder and inorder traversals, and show by example that preorder and postorder do not determine it. What changes if values may repeat, and how does serialization with null markers avoid the problem?',
        modelAnswer: [{ t: 'p', text: 'Induction on $n$. An empty tree has empty traversals. Otherwise the first preorder value $r$ is the root. The inorder is (left subtree\'s inorder) $r$ (right subtree\'s inorder); since values are distinct, $r$ occurs once, so its position fixes the left subtree\'s value set and size $k$. The preorder is $r$, then the left subtree\'s preorder ($k$ values), then the right\'s. So both subtrees\' traversal pairs are fixed and, by hypothesis, so are the subtrees. Counterexample for preorder plus postorder: 1(2, ·) and 1(·, 2) both give `1 2` and `2 1`, because neither order records which side a single child is on. With repeated values the inorder split is not forced: `[1, 1]` and `[1, 1]` fit both 1(1, ·) and 1(·, 1). Null markers fix this because they encode the structure directly: in a preorder with `#` for each empty child, the reader knows exactly when each subtree ends, so one sequence decodes uniquely whatever the values are.' }],
        rubric: ['Gives the inductive proof using the root from preorder and the split from inorder.', 'Uses distinctness explicitly.', 'Gives the single-child counterexample for preorder plus postorder.', 'Explains duplicates and why null markers solve both issues.'] },
    ],
    codingExercises: [
      { id: 'ex-postorder-iter',
        prompt: [{ t: 'p', text: 'Write `postorder(root)` without recursion, using one stack of `(node, children_done)` pairs, so that each node is visited only after both of its subtrees.' }],
        starterCode: `${TREE}
def postorder(root):
    pass`,
        solution: `${TREE}
def postorder(root):
    out, stack = [], [(root, False)] if root else []
    while stack:
        node, done = stack.pop()
        if done:
            out.append(node.val)
        else:
            stack.append((node, True))
            if node.right:
                stack.append((node.right, False))
            if node.left:
                stack.append((node.left, False))
    return out`,
        tests: [
          { input: 'postorder(build([1, None, 2, 3]))', expected: '[3, 2, 1]' },
          { input: 'postorder(build([1, 2, 3, 4, 5, 6, 7]))', expected: '[4, 5, 2, 6, 7, 3, 1]' },
          { input: 'postorder(build([]))', expected: '[]' },
        ] },
      { id: 'ex-level-averages',
        prompt: [{ t: 'p', text: 'Write `level_averages(root)`: the average value of the nodes on each level, top to bottom, as floats.' }],
        starterCode: `${TREE}
def level_averages(root):
    pass`,
        solution: `${TREE}
def level_averages(root):
    result, queue = [], deque([root] if root else [])
    while queue:
        size, total = len(queue), 0
        for _ in range(size):
            node = queue.popleft()
            total += node.val
            if node.left:
                queue.append(node.left)
            if node.right:
                queue.append(node.right)
        result.append(total / size)
    return result`,
        tests: [
          { input: 'level_averages(build([3, 9, 20, None, None, 15, 7]))', expected: '[3.0, 14.5, 11.0]' },
          { input: 'level_averages(build([1]))', expected: '[1.0]' },
          { input: 'level_averages(build([]))', expected: '[]' },
        ] },
      { id: 'ex-zigzag',
        prompt: [{ t: 'p', text: 'Write `zigzag(root)`: the level-order values with the direction alternating, left to right on level 0, right to left on level 1, and so on.' }],
        starterCode: `${TREE}
def zigzag(root):
    pass`,
        solution: `${TREE}
def zigzag(root):
    result, queue = [], deque([root] if root else [])
    left_to_right = True
    while queue:
        level = []
        for _ in range(len(queue)):
            node = queue.popleft()
            level.append(node.val)
            if node.left:
                queue.append(node.left)
            if node.right:
                queue.append(node.right)
        result.append(level if left_to_right else level[::-1])
        left_to_right = not left_to_right
    return result`,
        tests: [
          { input: 'zigzag(build([3, 9, 20, None, None, 15, 7]))', expected: '[[3], [20, 9], [15, 7]]' },
          { input: 'zigzag(build([1, 2, 3, 4, None, None, 5]))', expected: '[[1], [3, 2], [4, 5]]' },
          { input: 'zigzag(build([]))', expected: '[]' },
        ] },
    ],
    masteryChallenge: {
      id: 'tree-traversals/max-path-sum', title: 'Binary tree maximum path sum', level: 'interview', patterns: ['tree-traversal', 'dp-tree'],
      statement: [
        { t: 'p', text: 'A **path** is a sequence of nodes in which each adjacent pair is joined by an edge; no node appears twice, and the path need not pass through the root or end at a leaf. It contains at least one node. Return the largest possible **sum of values** along a path. Values may be negative.' },
        { t: 'p', text: 'Solve it in $O(n)$ with a single traversal, and explain exactly what your recursive function returns and why that is different from what it records.' },
      ],
      examples: [
        { input: 'root = [1, 2, 3]', output: '6', explanation: 'The path 2 → 1 → 3.' },
        { input: 'root = [-10, 9, 20, None, None, 15, 7]', output: '42', explanation: 'The path 15 → 20 → 7 avoids the root.' },
        { input: 'root = [-3]', output: '-3', explanation: 'A path has at least one node, even if every value is negative.' },
      ],
      constraints: ['$1 ≤ n ≤ 3 × 10⁴$', '$−1000 ≤$ values $≤ 1000$', 'height ≤ 900'],
      hints: [
        'Every path has one highest node. For a fixed highest node $v$, the best path goes down into the left subtree some distance and down into the right subtree some distance.',
        'Define `down(v)`: the best sum of a path that **starts at $v$ and goes down** (one branch only). How is it computed from `down(left)` and `down(right)`?',
        'A branch with a negative best sum should be dropped: use `max(0, down(child))`.',
        'The best path with top $v$ is `v.val + max(0, down(L)) + max(0, down(R))`. Record the maximum of that over all nodes, but **return** only `v.val + max(0, down(L), down(R))`, since a parent can extend only one branch.',
      ],
      bruteForce: {
        idea: 'For every node as the highest point, compute the best downward sums of its children from scratch, and take the maximum over all nodes.',
        code: `${TREE}
def max_path_sum(root):
    def down(node):                        # best path starting at node, going down
        if node is None:
            return 0
        return node.val + max(0, down(node.left), down(node.right))

    best = float("-inf")
    stack = [root]
    while stack:                           # try every node as the top of the path
        v = stack.pop()
        best = max(best, v.val + max(0, down(v.left)) + max(0, down(v.right)))
        for c in (v.left, v.right):
            if c:
                stack.append(c)
    return best`,
        time: '$O(n²)$ worst ($Θ(n²)$ on a chain), $Θ(n log n)$ balanced', space: '$O(h)$',
      },
      optimized: {
        idea: 'One postorder pass: return the best downward sum from each node, and record the best path whose top is that node.',
        code: `${TREE}
def max_path_sum(root):
    best = float("-inf")

    def down(node):
        nonlocal best
        if node is None:
            return 0
        left = max(0, down(node.left))     # drop a branch that would lower the sum
        right = max(0, down(node.right))
        best = max(best, node.val + left + right)   # best path with top = node
        return node.val + max(left, right)          # a parent can use one branch

    down(root)
    return best`,
        time: '$Θ(n)$', space: '$O(h)$ stack',
      },
      whyItWorks: [
        { t: 'p', text: '**What `down` returns.** Claim: `down(v)` is the largest sum of a path that starts at $v$ and continues downward through at most one child at each step, i.e. $v$ alone or $v$ followed by such a path from one of its children. By induction: for a leaf it is $v.val + max(0, 0) = v.val$. For an internal node, the best such path is $v$ alone, or $v$ plus the best downward path of one child; with `left` and `right` clamped at 0, `node.val + max(left, right)` is exactly the larger of those options. (The empty tree returns 0, the neutral choice "do not extend".)' },
        { t: 'p', text: '**What is recorded.** Every path has a unique highest node $v$ (it cannot go up twice, as each node has one parent). Below $v$ it consists of a downward path into the left subtree, a downward path into the right subtree, or both, or neither. The best such combination is $v.val$ plus each side\'s best downward sum if that is positive, which is the value recorded at $v$. Every node is visited, so `best` is the maximum over all possible highest nodes: the answer. ∎' },
        { t: 'p', text: '**Why return and record differ.** The recorded path may bend at $v$ (left branch, $v$, right branch), but a parent that extends a path through $v$ arrives from above and can continue down only one side, or the path would use $v$ with three neighbours. So `down` must return a single-branch value. Initialising `best` to $−∞$ (not 0) handles all-negative trees, where the answer is the largest single value. **Cost:** each node does $O(1)$ work once: $Θ(n)$ time, $O(h)$ stack.' },
      ],
      tests: [
        { input: 'max_path_sum(build([1, 2, 3]))', expected: '6' },
        { input: 'max_path_sum(build([-10, 9, 20, None, None, 15, 7]))', expected: '42' },
        { input: 'max_path_sum(build([-3]))', expected: '-3' },
        { input: 'max_path_sum(build([2, -1]))', expected: '2' },
        { input: 'max_path_sum(build([-2, -1, -3]))', expected: '-1' },
        { input: 'max_path_sum(build([5, 4, 8, 11, None, 13, 4, 7, 2, None, None, None, 1]))', expected: '48' },
      ],
    },
  },

  // M — summary sheet
  summary: {
    keyIdeas: [
      '**Preorder** (root, left, right), **inorder** (left, root, right), **postorder** (left, right, root): the three depth-first orders differ only in when the root is visited. Left is always before right.',
      '**Level order** visits by depth with a FIFO queue. Snapshot `len(queue)` at the start of a round to process exactly one level.',
      '**Choose the order by the dependency:** a node needs its children\'s results → postorder; needs its ancestors\' information → preorder with a parameter; needs sorted BST keys → inorder; anything per level or shallowest-first → level order.',
      '**Iterative DFS:** preorder pushes right then left; inorder walks left pushing, pops, visits, goes right (`while node or stack`); postorder reverses a root-right-left preorder or pushes each node twice with a flag.',
      'All traversals are $Θ(n)$ time. Memory: depth-first $O(h)$, breadth-first $O(w)$. A perfect tree favours DFS, a chain favours BFS.',
      'Build output by appending to one list, not by concatenating lists ($Θ(n²)$ on a chain).',
      '**Rebuilding:** preorder or postorder gives the root, inorder splits left from right; needs distinct values. Preorder plus postorder is ambiguous for single children. A dictionary of inorder positions makes it $O(n)$.',
      '**Serialization:** one preorder with a marker for each empty child ($2n + 1$ tokens) decodes uniquely, duplicates included.',
      '**Return versus record:** maximum path sum returns the best one-branch path and records the best bent path at each node.',
      'Morris traversal threads empty right pointers to do inorder in $O(1)$ extra space, modifying the tree temporarily. [Advanced]',
    ],
    complexity: [
      { operation: 'Any full traversal', worst: '$Θ(n)$', space: 'DFS $O(h)$ · BFS $O(w)$', why: 'Each node visited once.' },
      { operation: 'Morris inorder', worst: '$Θ(n)$', space: '$O(1)$', why: 'Threads instead of a stack.' },
      { operation: 'Rebuild from pre + in', worst: '$Θ(n)$', space: '$O(n)$', why: 'Dictionary lookups, shared index.' },
      { operation: 'Serialize / deserialize', worst: '$Θ(n)$', space: '$O(n)$', why: '$2n + 1$ tokens.' },
    ],
    templates: [
      { id: 'tpl-inorder-iter', title: 'Iterative inorder', code: `out, stack, node = [], [], root
while node or stack:
    while node:
        stack.append(node)
        node = node.left
    node = stack.pop()
    out.append(node.val)          # visit
    node = node.right` },
      { id: 'tpl-preorder-iter', title: 'Iterative preorder', code: `out, stack = [], [root] if root else []
while stack:
    node = stack.pop()
    out.append(node.val)          # visit
    if node.right:
        stack.append(node.right)
    if node.left:
        stack.append(node.left)` },
      { id: 'tpl-levels', title: 'Level order by levels', code: `queue = deque([root] if root else [])
while queue:
    level = []
    for _ in range(len(queue)):   # snapshot: one level
        node = queue.popleft()
        level.append(node.val)
        if node.left:
            queue.append(node.left)
        if node.right:
            queue.append(node.right)
    handle(level)` },
      { id: 'tpl-backtrack-path', title: 'Root-to-leaf paths (top-down with backtracking)', code: `path = []
def go(node):
    if node is None:
        return
    path.append(node.val)
    if node.left is None and node.right is None:
        report(path[:])           # copy at a leaf
    go(node.left)
    go(node.right)
    path.pop()                    # undo on the way up` },
    ],
  },

  flashcards: [
    { id: 'fc-three', front: 'Preorder, inorder, postorder rules?', back: 'Root-left-right; left-root-right; left-right-root.' },
    { id: 'fc-euler', front: 'Reading the orders off a drawing?', back: 'Trace the outline: list a node on its left side (pre), underneath (in), or on its right side (post).' },
    { id: 'fc-post-use', front: 'When is postorder needed?', back: 'When a node needs its children\'s results: sizes, heights, balance, deleting a tree, evaluating an expression.' },
    { id: 'fc-in-use', front: 'What does inorder give for a BST?', back: 'The keys in sorted order.' },
    { id: 'fc-pre-iter', front: 'Iterative preorder push order?', back: 'Push right, then left, so left is on top.' },
    { id: 'fc-in-iter', front: 'Iterative inorder loop?', back: 'Walk left pushing; pop and visit; go right. `while node or stack`.' },
    { id: 'fc-post-iter', front: 'Two iterative postorders?', back: 'Reverse a root-right-left preorder; or push `(node, False)`, expand to `(node, True)` + children.' },
    { id: 'fc-levels', front: 'How to separate levels in BFS?', back: 'Snapshot `len(queue)` at the start of each round and dequeue exactly that many.' },
    { id: 'fc-space', front: 'Memory of DFS vs BFS on a tree?', back: 'DFS $O(h)$; BFS $O(w)$ (up to $n/2$ on a perfect tree).' },
    { id: 'fc-rebuild', front: 'Which traversal pairs determine a tree?', back: 'Inorder with preorder or postorder (distinct values). Not preorder with postorder.' },
    { id: 'fc-serialize', front: 'Simplest unambiguous serialization?', back: 'Preorder with `#` for each empty child: $2n + 1$ tokens.' },
    { id: 'fc-concat', front: 'Cost of `[v] + pre(L) + pre(R)`?', back: '$Θ(n²)$ on a chain: each value is copied once per ancestor. Append to one list.' },
    { id: 'fc-maxpath', front: 'Max path sum: return vs record?', back: 'Return `val + max(0, L, R)` (one branch); record `val + max(0, L) + max(0, R)`.' },
    { id: 'fc-morris', front: 'Morris traversal in one line?', back: 'Inorder in $O(1)$ space by threading each node\'s predecessor back to it, then removing the thread.' },
  ],
};
