// Shared code strings for chapter data files (data only: plain strings, no functions).
// Tree problems prepend TREE so every solution runs on its own, exactly as shown.

/** TreeNode plus the test helpers build (level-order list → tree), to_list (inverse), find, keys_inorder and tree_height. */
export const TREE = `from collections import deque

# ---- TreeNode and test helpers (the same in every tree problem) ----
class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right

def build(vals):
    """Level-order list -> tree; None marks a missing child."""
    if not vals or vals[0] is None:
        return None
    root = TreeNode(vals[0])
    queue = deque([root])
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
    """Tree -> level-order list with None for gaps (the inverse of build)."""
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
        out.pop()
    return out

def find(root, val):
    """The first node holding val (root first, then left, then right), or None."""
    if root is None or root.val == val:
        return root
    return find(root.left, val) or find(root.right, val)

def keys_inorder(root):
    """All keys in inorder: strictly increasing exactly when the tree is a BST."""
    out = []
    def go(node):
        if node:
            go(node.left)
            out.append(node.val)
            go(node.right)
    go(root)
    return out

def tree_height(root):
    """Height in edges: a leaf is 0, the empty tree -1."""
    if root is None:
        return -1
    return 1 + max(tree_height(root.left), tree_height(root.right))
# ---- end of helpers ----
`;

/** AVL node plus test helpers: check_avl (validates order, balance and stored heights), keys, avl_from. */
export const AVL = `# ---- AVL node and test helpers (the same in every AVL problem) ----
class Node:
    def __init__(self, key):
        self.key = key
        self.left = None
        self.right = None
        self.height = 0                  # leaf 0, empty tree -1

def height(node):
    return node.height if node else -1

def check_avl(node, lo=float("-inf"), hi=float("inf")):
    """Height of a valid AVL subtree; AssertionError if order, balance or a stored height is wrong."""
    if node is None:
        return -1
    assert lo < node.key < hi, f"BST order broken at {node.key}"
    hl = check_avl(node.left, lo, node.key)
    hr = check_avl(node.right, node.key, hi)
    assert abs(hl - hr) <= 1, f"unbalanced at {node.key}"
    assert node.height == 1 + max(hl, hr), f"stale height at {node.key}"
    return node.height

def keys(node):
    return keys(node.left) + [node.key] + keys(node.right) if node else []

def avl_from(seq):
    """Insert the keys in order with insert() (defined by the solution)."""
    root = None
    for k in seq:
        root = insert(root, k)
    return root
# ---- end of helpers ----
`;

/** A working AVL insert (rotations, rebalance), for problems that build on it. Prepend AVL first. */
export const AVL_INSERT = `# ---- AVL insert (given) ----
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
    return rebalance(node)
# ---- end of AVL insert ----
`;

/** Left-leaning red-black node plus test helpers: is_red, check_llrb (order, colours, black balance), llrb_keys, llrb_from (uses the solution's put). */
export const LLRB = `# ---- LLRB node and test helpers (the same in every LLRB problem) ----
class Node:
    def __init__(self, key):
        self.key = key
        self.left = None
        self.right = None
        self.red = True                  # new nodes are red

def is_red(node):
    return node is not None and node.red

def check_llrb(node, lo=float("-inf"), hi=float("inf"), root=True):
    """Black height of a valid LLRB; AssertionError otherwise."""
    if node is None:
        return 0
    assert not (root and node.red), "red root"
    assert lo < node.key < hi, f"BST order broken at {node.key}"
    assert not is_red(node.right), f"right-leaning red at {node.key}"
    assert not (node.red and is_red(node.left)), f"two reds in a row at {node.key}"
    bl = check_llrb(node.left, lo, node.key, False)
    br = check_llrb(node.right, node.key, hi, False)
    assert bl == br, f"black heights differ at {node.key}"
    return bl + (0 if node.red else 1)

def llrb_keys(node):
    return llrb_keys(node.left) + [node.key] + llrb_keys(node.right) if node else []

def llrb_from(seq):
    """Insert the keys in order with put() (defined by the solution)."""
    root = None
    for k in seq:
        root = put(root, k)
    return root
# ---- end of helpers ----
`;

/** Classic (CLRS) red-black tree with a sentinel NIL and parent pointers, rotations, and test helpers check_rb, rb_keys, rb_from (uses the solution's insert). */
export const RB = `# ---- Red-black tree (sentinel NIL, parent pointers) and test helpers ----
RED, BLACK = "R", "B"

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
    x.right = y.left
    if y.left is not T.nil:
        y.left.parent = x
    y.parent = x.parent
    if x.parent is T.nil:
        T.root = y
    elif x is x.parent.left:
        x.parent.left = y
    else:
        x.parent.right = y
    y.left = x
    x.parent = y

def rotate_right(T, y):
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

def check_rb(T):
    """Black height of a valid red-black tree; AssertionError otherwise."""
    assert T.nil.color == BLACK and T.root.color == BLACK, "root or NIL not black"
    assert T.root is T.nil or T.root.parent is T.nil, "root has a parent"
    def go(n, lo, hi):
        if n is T.nil:
            return 0
        assert lo < n.key < hi, f"BST order broken at {n.key}"
        for c in (n.left, n.right):
            assert c is T.nil or c.parent is n, f"bad parent pointer below {n.key}"
        if n.color == RED:
            assert n.left.color == BLACK and n.right.color == BLACK, f"red {n.key} has a red child"
        bl = go(n.left, lo, n.key)
        assert bl == go(n.right, n.key, hi), f"black heights differ at {n.key}"
        return bl + (n.color == BLACK)
    return go(T.root, float("-inf"), float("inf"))

def rb_keys(T):
    out = []
    def go(n):
        if n is not T.nil:
            go(n.left)
            out.append(n.key)
            go(n.right)
    go(T.root)
    return out

def rb_from(seq):
    """Insert the keys in order with insert() (defined by the solution)."""
    T = RBTree()
    for k in seq:
        insert(T, k)
    return T
# ---- end of helpers ----
`;

/** A working CLRS insert with fixup, for problems that build on it. Prepend RB first. */
export const RB_INSERT = `# ---- Red-black insert (given) ----
def insert(T, key):
    parent, node = T.nil, T.root
    while node is not T.nil:
        if key == node.key:
            return
        parent = node
        node = node.left if key < node.key else node.right
    z = RBNode(key, RED, T.nil)
    z.parent = parent
    if parent is T.nil:
        T.root = z
    elif key < parent.key:
        parent.left = z
    else:
        parent.right = z
    insert_fixup(T, z)

def insert_fixup(T, z):
    while z.parent.color == RED:
        g = z.parent.parent
        if z.parent is g.left:
            uncle = g.right
            if uncle.color == RED:
                z.parent.color = uncle.color = BLACK
                g.color = RED
                z = g
            else:
                if z is z.parent.right:
                    z = z.parent
                    rotate_left(T, z)
                z.parent.color = BLACK
                g.color = RED
                rotate_right(T, g)
        else:
            uncle = g.left
            if uncle.color == RED:
                z.parent.color = uncle.color = BLACK
                g.color = RED
                z = g
            else:
                if z is z.parent.left:
                    z = z.parent
                    rotate_right(T, z)
                z.parent.color = BLACK
                g.color = RED
                rotate_left(T, g)
    T.root.color = BLACK
# ---- end of red-black insert ----
`;
