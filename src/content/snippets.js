// Shared code strings for chapter data files (data only: plain strings, no functions).
// Tree problems prepend TREE so every solution runs on its own, exactly as shown.

/** TreeNode plus the test helpers build (level-order list → tree), to_list (inverse) and find. */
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
# ---- end of helpers ----
`;
