---
title: "Tree Traversals"
description: "Every tree traversal, recursive and iterative, which order suits which job, and how to rebuild or serialize a tree. 7 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/tree-traversals/
chapter: 22
part: "Data Structures"
label: Essential
prerequisites: ["trees","stacks","queues-and-deques"]
updated: 2026-12-24
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Tree Traversals

Preorder, inorder, postorder and level order: recursive and iterative.

Chapter 22 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Define preorder, inorder, postorder and level-order traversal, and produce each order for a given tree by hand.
- Choose the order a problem needs: preorder to copy or serialize, inorder for sorted output from a search tree, postorder when a node needs its children's results, level order for anything about depths or levels.
- Write each depth-first traversal iteratively with an explicit stack, and argue why the iterative inorder visits nodes in the right order.
- Write level-order traversal with a queue, group nodes by level, and explain why it uses `O(w)` memory where depth-first uses `O(h)`.
- Pass information down (parameters: depth, running sums, the current path) or up (return values), and recognise which a problem needs.
- Rebuild a tree from its preorder and inorder sequences in `O(n)`, show that preorder plus postorder is not enough, and serialize any tree with null markers.

**Builds on:**

- [Trees and Binary Trees](https://sanoy24.github.io/dsa-academy-site/trees/index.md): You need the vocabulary (root, child, leaf, depth, height, level), the `TreeNode` class with the `build` helper, the recursive "combine the subtree answers" template, and the `O(n)` time, `O(h)` space analysis of tree recursion.
- [Stacks](https://sanoy24.github.io/dsa-academy-site/stacks/index.md): Iterative depth-first traversal replaces the call stack with an explicit one, following the recipe from Stacks: pop a task, do it, push its subtasks, reversed if order matters.
- [Queues and Deques](https://sanoy24.github.io/dsa-academy-site/queues-and-deques/index.md): Level-order traversal is breadth-first: a `collections.deque` used as a FIFO queue, with `append` and `popleft` in `O(1)`. Chapter 18's BFS preview is the same loop on a graph.

## Introduction

A list has one natural order: front to back. A tree does not. Standing at the root of a family tree, you could read out the whole family generation by generation; or follow the eldest branch all the way down before coming back for the next; or describe each person only after describing all of their descendants. Each is a complete, systematic tour that visits everyone exactly once, and each is right for a different job.

These tours are **traversals**. There are four that matter: three depth-first orders (**preorder**, **inorder**, **postorder**) that differ only in *when* a node is visited relative to its subtrees, and one breadth-first order (**level order**) that sweeps the tree level by level. Nearly every binary-tree interview problem is one of these four tours with a little extra work at each node.

This chapter defines them, shows which jobs each one fits, writes each one both recursively and with an explicit stack or queue (so deep trees do not hit Python's recursion limit), and uses them to rebuild and serialize trees.

**Predict:** The tree is 1 with children 2 and 3, and 2 has children 4 and 5. Visit each node **after** both of its subtrees (children before parent, left before right). Which node is visited first?

**Answer:** 4. **4.** Postorder must finish the left subtree of 1, which is the subtree of 2, before anything else; inside it, the left subtree {4} comes first, and 4 has no children, so it is visited immediately. The full order is 4 5 2 3 1, and the root is always last.

## The three depth-first orders

A **depth-first** traversal goes as deep as possible down one subtree before backing up. Recursively, it handles a non-empty tree in three steps: visit the root, traverse the left subtree, traverse the right subtree. The three orders are the three positions of "visit the root":

Left always comes before right. Only the moment the root is visited changes.

| Order | Rule | On the running example |
| --- | --- | --- |
| **preorder** | root, left, right | F B A D C E G I H |
| **inorder** | left, root, right | A B C D E F G H I |
| **postorder** | left, right, root | A C E D B H I G F |

```text
tree, children indented under their parent:
F
  B
    A
    D
      C
      E
  G
    (empty)
    I
      H
      (empty)
```

The running example. Its inorder is alphabetical because it is a binary search tree (every node is greater than everything on its left and smaller than everything on its right), which [Binary Search Trees](https://sanoy24.github.io/dsa-academy-site/binary-search-trees/index.md) builds on.

**A way to read them off by hand.** Walk around the outside of the tree, starting left of the root and keeping the tree on your right hand side, like tracing its outline with a pen. You pass every node three times: on its left side (on the way down), underneath it (between its two subtrees), and on its right side (on the way back up). Preorder lists each node the first time you pass it, inorder the second time, postorder the third. For a missing child, imagine a stub: C, with no children, is passed three times in a row.

**Expression trees** make the three orders familiar. For the tree of `(3 + 4) × 2` (× at the root, + on its left with leaves 3 and 4, and leaf 2 on its right), preorder gives `× + 3 4 2` (prefix notation), inorder gives `3 + 4 × 2` (infix, which needs the parentheses back to be unambiguous), and postorder gives `3 4 + 2 ×`: the postfix notation that [Stacks](https://sanoy24.github.io/dsa-academy-site/stacks/index.md) evaluated with a stack.

> **Inorder is a binary-tree idea**
>
> Preorder and postorder make sense for any tree: a node before, or after, all of its children. Inorder needs a single "between" position, which exists only when each node has a left side and a right side. For general trees, "inorder" is not defined.

## Which order for which job

| Order | A node is visited… | Typical jobs |
| --- | --- | --- |
| preorder | before its descendants | copy a tree; serialize it so it can be rebuilt top-down; print a folder listing; pass information down (depth, path so far) |
| inorder | between its left and right subtrees | list a binary search tree's keys in sorted order; validate a BST; the k-th smallest key |
| postorder | after its descendants | anything that needs the children's results first: size, height, balance, diameter; delete or free a tree; evaluate an expression tree |
| level order | after every node on shallower levels | minimum depth; one value per level (averages, rightmost node); connect nodes on the same level; shortest number of steps |

Every recursive function in [Trees and Binary Trees](https://sanoy24.github.io/dsa-academy-site/trees/index.md) that combined subtree answers (size, height, balance) was a **postorder** traversal: it could only finish a node after both children had returned. Recognising that is useful: "this node depends on its children" means postorder, and "this node needs something from its ancestors" means preorder with a parameter.

### Top-down and bottom-up

Information can flow through a traversal in two directions:

- **Top-down** (preorder): pass values *into* the recursive call as parameters. Each node receives what its ancestors know: its depth, the sum of the path above it, the allowed range of values. Example: "does any root-to-leaf path sum to `k`?" passes the remaining target down.
- **Bottom-up** (postorder): get values *out of* the recursive calls as return values. Each node learns what its descendants know: subtree size, height, the best path below it.

```python
def has_path_sum(node, target):        # top-down: the remaining target flows down
    if node is None:
        return False
    target -= node.val
    if node.left is None and node.right is None:
        return target == 0               # a leaf: does the path end exactly at 0?
    return has_path_sum(node.left, target) or has_path_sum(node.right, target)
```

Each call receives the target minus the values of its ancestors. Nothing is returned upward except the yes/no answer.

Many problems use both: a parameter going down and a return value coming up. Maximum path sum (the mastery challenge) returns the best downward path and records the best path through each node.

## Depth-first traversal with an explicit stack

The recursive versions are short and correct, but the recursion depth equals the tree's height. A degenerate tree of 5,000 nodes exceeds CPython's default limit of 1,000 frames and raises `RecursionError`. The fix from [Stacks](https://sanoy24.github.io/dsa-academy-site/stacks/index.md): keep the pending work on an explicit stack. Each order needs its own small twist.

### Preorder: pop, visit, push the children

Start with the root on the stack. Pop a node, visit it, and push its **right** child and then its **left** child. The left child is now on top, so it is popped next: the left subtree is finished before the right child comes off. Order of pushes is reversed because a stack reverses order.

### Inorder: go left as far as possible

A node must wait until its whole left subtree is done. So: from the current node, walk left, pushing every node passed. When there is no further left child, pop the top node, visit it, and move to its right child, then repeat (walk left from there, pushing).

> **Why the iterative inorder is correct**
>
> **Invariant:** at the top of the loop, the visited list is the inorder of everything already finished; the stack holds, from bottom to top, the ancestors whose left subtree is being processed and which have not been visited yet; and the current node (possibly `None`) is the root of the next subtree to traverse completely before the node on top of the stack.
>
> Walking left pushes each node before its left subtree, so a node comes off the stack only after its entire left subtree has been visited (that subtree was pushed above it and popped first). When it is popped it is visited, and then its right subtree becomes the current subtree, to be finished before the next node down the stack, which is the nearest ancestor whose left subtree contains it. That is exactly "left, root, right" at every node. Every node is pushed once and popped once, so the loop runs in `O(n)` and the stack never holds more than `h + 1` nodes. ∎

### Postorder: two ways

- **Reverse a mirrored preorder.** Postorder is left, right, root. Its reverse is root, right, left: a preorder that pushes the left child before the right. Run that, collect the nodes, and reverse the list at the end. Simple, but it stores all `n` nodes before producing anything.
- **Mark each node.** Push `(node, False)`. When a pair is popped with `False`, push `(node, True)` back, then the right and left children with `False`. When a pair is popped with `True`, its children have finished, so visit it. This is the general method for turning any recursion into a loop: a frame that must do work *after* its children is pushed twice, once to expand and once to finish ([Stacks](https://sanoy24.github.io/dsa-academy-site/stacks/index.md)).

**Theory and practice.** All three iterative versions are `O(n)` time and `O(h)` extra space, the same as recursion. Measured on CPython 3.13 over a perfect tree of about `10⁶` nodes, recursive inorder took 0.41 s and the iterative version 0.39 s: choose the iterative form for depth safety, not speed.

## Level order: breadth-first with a queue

**Level order** visits the root, then all nodes at depth 1 from left to right, then depth 2, and so on. On the running example: F B G A D I C E H. A stack cannot do this, but a **queue** can: dequeue a node, visit it, and enqueue its children. Children join the back of the line, behind everything already waiting, which is everything on the current level and the earlier part of the next one.

> **Why a queue gives level order**
>
> **Invariant:** the queue always holds some nodes of one depth `d` followed by some nodes of depth `d + 1`, each group in left-to-right order. It starts as just the root. Dequeuing a depth-`d` node and enqueuing its children (depth `d + 1`, left before right) keeps the shape, because children are added at the back, after the existing depth-`(d + 1)` nodes, and those were enqueued by parents further left. When the last depth-`d` node leaves, the queue holds only depth `d + 1`, in order. So nodes leave in increasing depth, left to right within a depth. ∎

**Grouping by level.** Many problems want one list per level. At the start of each round, the queue holds exactly one whole level (by the invariant), so record `len(queue)` and dequeue exactly that many nodes: those form the level, and the nodes they enqueue form the next one.

```text
queue, front to back: [A, D, I]
```

The running example after level 1 (B and G) has been processed: the queue holds exactly level 2. Snapshotting its length (3) before dequeuing separates level 2 from level 3, whose nodes C, E, H will be enqueued behind it.

### Memory: depth-first uses O(h), breadth-first uses O(w)

The queue holds at most about two levels, so breadth-first traversal needs `O(w)` extra space, where `w` is the **width**, the largest number of nodes on one level. Depth-first needs `O(h)`. Which is larger depends on the shape:

For a balanced tree, depth-first is the memory-friendly choice; for a long thin tree, breadth-first is. Neither ever exceeds `O(n)`.

| Shape (`n` nodes) | height `h` | width `w` | DFS stack | BFS queue |
| --- | --- | --- | --- | --- |
| perfect tree | `log₂(n + 1) − 1` | `(n + 1)/2` (the last level) | `O(log n)` | `O(n)` |
| degenerate chain | `n − 1` | 1 | `O(n)` | `O(1)` |
| "broom": a chain of `n/2` ending in a perfect tree of `n/2` | ≈ `n/2` | ≈ `n/4` | `O(n)` | `O(n)` |

Breadth-first on a tree is the same algorithm as breadth-first search on a graph ([Breadth-First Search](https://sanoy24.github.io/dsa-academy-site/bfs/index.md)), minus the `visited` set: a tree has no cycles and each node has one parent, so no node can be reached twice.

## Rebuilding a tree from its traversals, and serializing it

A traversal turns a tree into a sequence. Can the sequence be turned back into the tree? One order alone cannot do it: the trees 1(2, ·) and 1(·, 2) both have preorder `1 2`. But two orders together can, provided the values are **distinct**.

### Preorder plus inorder determines the tree

The first value of the preorder is the root. Find it in the inorder: everything to its left is the left subtree, everything to its right is the right subtree. If the left part has `k` values, then the next `k` values of the preorder are the left subtree's preorder and the rest are the right subtree's. Recurse on both halves. Worked example 4 traces it, and listing 5 does it in `O(n)` by looking roots up in a dictionary instead of searching the inorder list.

> **Why the reconstruction is unique**
>
> By induction on `n`. For `n = 0` the tree is empty. Otherwise, any tree with this preorder has the first value `r` as its root (preorder visits the root first). Its inorder is (left subtree's inorder) `r` (right subtree's inorder), and because the values are distinct, `r` appears exactly once, so the split of the inorder into left and right parts is forced. That fixes the size `k` of the left subtree, hence the left subtree's preorder (the next `k` values) and the right subtree's. By the inductive hypothesis each subtree is uniquely determined. ∎ Postorder plus inorder works the same way, with the root taken from the **end** of the postorder.

> **Preorder plus postorder is not enough**
>
> The trees 1(2, ·) and 1(·, 2) have the same preorder `1 2` **and** the same postorder `2 1`. When a node has a single child, preorder and postorder cannot tell which side it is on. (If the tree is **full**, every node having 0 or 2 children, the pair does determine it.)
>
> Duplicates break the inorder method too: with values `[1, 1]` in both preorder and inorder, the tree could be 1(1, ·) or 1(·, 1).

### Serialization: one order plus null markers

To store or transmit a tree (on disk, over a network, in a test case), write a preorder in which every **empty** child is written as a marker such as `#`. The tree 1(2, 3(4, 5)) becomes `1 2 # # 3 4 # # 5 # #`. Now one order suffices, even with duplicate values, because the markers say exactly where each subtree ends: reading the sequence back, each value starts a node whose left and right subtrees are read recursively, and each `#` is an empty subtree. A tree with `n` nodes produces `n` values and `n + 1` markers (the empty slots from [Trees and Binary Trees](https://sanoy24.github.io/dsa-academy-site/trees/index.md)). The level-order lists used in this course's tests, such as `[1, None, 2]`, are the same idea in breadth-first order.

## Morris traversal: inorder in O(1) extra space

*Advanced/Optional*

Both recursion and an explicit stack use `O(h)` extra memory to remember where to return. **Morris traversal** remembers it inside the tree itself, using the empty right pointers. The node visited just before `x` in inorder (its **predecessor**) is the rightmost node of `x`'s left subtree, and that node's right pointer is empty. Temporarily point it back at `x` (a **thread**), and the walk can return to `x` without a stack.

1. If the current node has no left child, visit it and go right.
2. Otherwise find its predecessor (go left once, then right as far as possible, stopping at the current node if a thread is found).
3. If the predecessor's right pointer is empty, set it to the current node (create the thread) and go left.
4. If it already points to the current node, the left subtree is finished: remove the thread, visit the current node, and go right.

**Cost.** Each edge of the tree is walked a constant number of times by the predecessor searches (once to create a thread, once to find and remove it), so the total time is `O(n)`, and the extra space is `O(1)`. The tree is modified during the walk and restored by the end, so Morris traversal is unsafe if another thread of execution reads the tree at the same time, or if the loop is stopped early. In practice it is slower than the stack version (0.54 s against 0.39 s for `10⁶` nodes on CPython 3.13); it matters when memory is the constraint, and it is a favourite follow-up question.

## See it

```text
tree, children indented under their parent:
F *
  B *
    A *
    D
      C
      E
  G
    (empty)
    I
      H
      (empty)
* = highlighted
```

**Preorder** F B A D C E G I H: each node before its subtrees. The first three visits go straight down the left edge.

```text
tree, children indented under their parent:
F
  B *
    A *
    D
      C *
      E
  G
    (empty)
    I
      H
      (empty)
* = highlighted
```

**Inorder** A B C D E F G H I: left subtree, node, right subtree. For a binary search tree this is sorted order.

```text
tree, children indented under their parent:
F
  B
    A *
    D
      C *
      E *
  G
    (empty)
    I
      H
      (empty)
* = highlighted
```

**Postorder** A C E D B H I G F: each node after its subtrees, so leaves come early and the root is last.

```text
tree, children indented under their parent:
F
  B *
    A
    D
      C
      E
  G *
    (empty)
    I
      H
      (empty)
* = highlighted
```

**Level order** F | B G | A D I | C E H: one level at a time, left to right, using a queue.

## The code

### Listing 1: The four traversals, recursively (and level order with a queue)

```python
from collections import deque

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

T = TreeNode
root = T("F", T("B", T("A"), T("D", T("C"), T("E"))),
              T("G", None, T("I", T("H"))))
for f in (preorder, inorder, postorder, level_order):
    print(f.__name__, "".join(f(root)))
```

- Lines 7–16: **Preorder.** One shared output list, filled by an inner function. The visit (line 12) comes before both recursive calls. Appending to one list is `O(1)` per node; returning `[node.val] + go(left) + go(right)` instead would copy lists at every level (pitfall 2).
- Lines 18–38: **Inorder** and **postorder** are the same function with the `append` moved: between the calls, or after both. The base case is identical in all three: an empty subtree contributes nothing.
- Lines 40–49: **Level order.** Start with the root in a deque (or nothing, for an empty tree). Each round removes the oldest node and adds its children at the back. `popleft` is `O(1)`; `list.pop(0)` would be `O(n)` ([Queues and Deques](https://sanoy24.github.io/dsa-academy-site/queues-and-deques/index.md)).
- Lines 51–55: The running example, built by nesting constructors. The output is `preorder FBADCEGIH`, `inorder ABCDEFGHI`, `postorder ACEDBHIGF`, `level_order FBGADICEH`.

### Listing 2: Iterative preorder and inorder with an explicit stack

```python
class TreeNode:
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

T = TreeNode
root = T("F", T("B", T("A"), T("D", T("C"), T("E"))),
              T("G", None, T("I", T("H"))))
print("".join(preorder_iter(root)), "".join(inorder_iter(root)))   # FBADCEGIH ABCDEFGHI

deep = None
for i in range(10_000):                # a chain 10,000 deep: recursion would fail
    deep = TreeNode(i, deep)
print(len(inorder_iter(deep)), inorder_iter(deep)[:3])            # 10000 [0, 1, 2]
```

- Lines 5–14: **Preorder.** Pop a node and visit it immediately: that is "root first". Push the right child before the left, because the stack reverses order and the left subtree must be traversed first. Each node is pushed and popped once.
- Lines 16–22: **Inorder.** `node` is the root of a subtree still to be traversed. The inner loop walks down its left edge, pushing every node: each must wait until its left subtree is done.
- Lines 23–25: When the walk runs out of left children, the top of the stack has a finished (possibly empty) left subtree: visit it, then make its right child the next subtree to traverse. If the right child is `None`, the next round skips the inner loop and pops the nearest waiting ancestor.
- Line 19: The loop continues while there is a subtree to start (`node`) **or** an ancestor waiting (`stack`). Using only `while stack` would stop too early, because the stack is empty at the very start and whenever the root has just been visited.
- Lines 33–36: A left-going chain of 10,000 nodes. The stack grows to 10,000 entries, which is fine for a Python list; the recursive version raises `RecursionError` at depth 1,000.

### Listing 3: Iterative postorder, two ways

```python
class TreeNode:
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

T = TreeNode
root = T("F", T("B", T("A"), T("D", T("C"), T("E"))),
              T("G", None, T("I", T("H"))))
print("".join(postorder_reverse(root)), "".join(postorder_flag(root)))   # ACEDBHIGF ACEDBHIGF
```

- Lines 5–15: **Reversal trick.** This is preorder with the pushes swapped, so it produces root, right, left. Reversing that sequence gives left, right, root: postorder. It is the shortest version, but it builds the whole output before any node is "visited", so it cannot be used when the work at a node must happen in postorder as the walk proceeds (for example, freeing nodes).
- Lines 17–30: **Flag method.** A pair `(node, False)` means "expand this node": push it back as `(node, True)`, then its children. Because the children are above it on the stack, they are completely finished before `(node, True)` is popped and the node is visited. This is the general recipe for any recursion that does work after its recursive calls.
- Lines 26–29: Right is pushed before left so that left is on top and processed first, keeping left-to-right order.
- Lines 32–35: Both print `ACEDBHIGF`. Each node is pushed at most twice and popped at most twice: `O(n)` time, `O(h)` stack for the flag method (the reversal method keeps `O(n)` output, which it needs anyway).

### Listing 4: Level order, one list per level

```python
from collections import deque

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

T = TreeNode
root = T("F", T("B", T("A"), T("D", T("C"), T("E"))),
              T("G", None, T("I", T("H"))))
print(levels(root))   # [['F'], ['B', 'G'], ['A', 'D', 'I'], ['C', 'E', 'H']]
```

- Lines 7–10: An empty tree has no levels. Otherwise the queue starts as level 0: just the root.
- Lines 11–13: `range(len(queue))` is evaluated **once**, at the start of the round, when the queue holds exactly one whole level. Children appended during the round do not change the count, so they wait for the next round.
- Lines 14–19: Each node is recorded in this level's list and its children join the back of the queue, in left-to-right order.
- Lines 20–21: One list per level, top to bottom. From here many problems are one line away: the last element of each level is the right-side view; `sum(level) / len(level)` gives level averages; reversing every other level gives the zigzag order.

### Listing 5: Rebuild from preorder and inorder; serialize with null markers

```python
class TreeNode:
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
print(serialize(deserialize(s)) == s)  # True
```

- Lines 5–8: A dictionary from value to inorder position replaces `inorder.index(v)`, which would cost `O(n)` per lookup and `O(n²)` overall. `nxt` walks through the preorder once.
- Lines 10–13: `make(lo, hi)` builds the subtree whose values are `inorder[lo:hi]`. An empty range is an empty subtree. Passing indices instead of slicing avoids copying lists at every level.
- Lines 14–16: The next unused preorder value is this subtree's root: preorder visits a root before anything in its subtrees, and the subtrees to the left of this one have already consumed their values. Its inorder position splits the range into left and right parts.
- Lines 17–19: Build the left subtree **first**: in preorder, the left subtree's values come immediately after the root, so `make(lo, mid)` consumes exactly them and leaves `nxt` at the right subtree's root.
- Lines 23–33: **Serialize** in preorder, writing `#` for every empty child. A tree with `n` nodes produces `2n + 1` tokens.
- Lines 35–45: **Deserialize** reads the tokens in the same order: a value creates a node, then its left subtree is read recursively (it ends exactly when its markers say so), then its right. An iterator shares the reading position across the recursive calls.

### Listing 6: Morris inorder traversal: O(1) extra space [Advanced]

```python
class TreeNode:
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

T = TreeNode
root = T("F", T("B", T("A"), T("D", T("C"), T("E"))),
              T("G", None, T("I", T("H"))))
print("".join(morris_inorder(root)))      # ABCDEFGHI
print("".join(morris_inorder(root)))      # ABCDEFGHI again: the tree was restored
```

- Lines 8–11: With no left subtree, the node is next in inorder. Its right pointer leads either to its right subtree or, if it is a thread, back up to the ancestor to visit next.
- Lines 12–14: The predecessor is the rightmost node of the left subtree. The search stops early if it meets a thread pointing back to `cur`, which means this is the second time `cur` is reached.
- Lines 15–17: First arrival: create the thread and descend into the left subtree. When that subtree is finished, the thread brings the walk back to `cur`.
- Lines 18–21: Second arrival: the left subtree is done. Remove the thread (restoring the tree), visit `cur`, and continue right.
- Lines 24–28: Running it twice gives the same answer, which shows every thread was removed. Interrupting the loop halfway would leave threads in the tree.

## What it costs

| Operation | Best | Worst | Space | Why |
| --- | --- | --- | --- | --- |
| pre/in/postorder, recursive | – | `Θ(n)` | `O(h)` call stack | One call per node and per empty slot (`2n + 1`), `O(1)` each; the active calls form one root-to-node path. |
| pre/in/postorder with an explicit stack | – | `Θ(n)` | `O(h)` | Each node is pushed and popped once (twice with the flag method). The stack holds a path plus, for preorder, at most one waiting right child per level, so `O(h)`. |
| level order with a queue | – | `Θ(n)` | `O(w)`, up to `(n + 1)/2` | Each node is enqueued and dequeued once. The queue holds at most one level plus part of the next; a perfect tree's last level has `(n + 1)/2` nodes. |
| Morris inorder | – | `Θ(n)` | `O(1)` | Each edge is walked a constant number of times by predecessor searches; threads reuse empty pointers instead of a stack. |
| rebuild from preorder + inorder | `Θ(n)` with a dictionary | `Θ(n²)` with `inorder.index` and slicing | `O(n)` | Each node is created once; the dictionary makes each root lookup `O(1)`. Linear search and slices cost up to `O(n)` per node on a chain. |
| serialize / deserialize with markers | – | `Θ(n)` | `O(n)` output, `O(h)` stack | `2n + 1` tokens, each written or read once. |
| preorder by list concatenation `[v] + go(L) + go(R)` | – | `Θ(n²)` on a chain, `Θ(n log n)` balanced | `O(n)` | Each node's value is copied once for every ancestor. Measured: chains of 5k/10k/20k nodes took 0.13/0.37/1.62 s against 0.003–0.006 s by appending. |

`n` is the number of nodes, `h` the height, `w` the maximum width. Output lists are not counted as auxiliary space. **Best, average and worst** are the same for a full traversal, `Θ(n)`, because every node must be visited; only the memory depends on the shape.

## Worked examples

### Reading off all four orders

Write the preorder, inorder, postorder and level order of the running example F(B(A, D(C, E)), G(·, I(H, ·))).

**Step 1.** **Preorder (root, left, right).** F, then the whole left subtree in preorder: B, A, then D's subtree D, C, E. Then the right subtree: G, I, H. Result: **F B A D C E G I H**.

```text
tree, children indented under their parent:
F *
  B *
    A *
    D
      C
      E
  G
    (empty)
    I
      H
      (empty)
* = highlighted
```

**Step 2.** **Inorder (left, root, right).** Start with F's left subtree: its left subtree A, then B, then D's subtree in inorder (C, D, E). Then F. Then G's subtree: G has no left child, so G, then I's subtree (H, I). Result: **A B C D E F G H I**.

```text
tree, children indented under their parent:
F
  B *
    A *
    D *
      C *
      E *
  G
    (empty)
    I
      H
      (empty)
* = highlighted
```

**Step 3.** **Postorder (left, right, root).** A, then D's subtree (C, E, D), then B; then the right subtree: H, I, G; finally F. Result: **A C E D B H I G F**.

```text
tree, children indented under their parent:
F
  B *
    A *
    D *
      C *
      E *
  G
    (empty)
    I
      H
      (empty)
* = highlighted
```

**Step 4.** **Level order.** Depth 0: F. Depth 1: B, G. Depth 2: A, D, I. Depth 3: C, E, H. Result: **F B G A D I C E H**.

```text
tree, children indented under their parent:
F
  B
    A *
    D *
      C
      E
  G
    (empty)
    I *
      H
      (empty)
* = highlighted
```

**Step 5.** **Checks.** Preorder starts with the root; postorder ends with it; in inorder the root separates its left-subtree values from its right-subtree values (A–E | F | G–I). These three facts are how traversals are used to rebuild trees (worked example 4).

**Takeaway:** The three depth-first orders differ only in when the root is listed relative to its two subtrees. Do the subtrees recursively, as blocks, rather than node by node.

### Tracing the iterative inorder

Trace `inorder_iter` from listing 2 on the tree 4(2(1, 3), 5): show the stack and the output after each pop.

**Step 1.** **Walk left from 4:** push 4, push 2, push 1; 1 has no left child. Stack (bottom to top): 4 2 1.

```text
stack, bottom to top: [4, 2, 1]
```

**Step 2.** **Pop 1**, output `[1]`. Its right child is `None`, so the next round skips the inner loop.

```text
stack, bottom to top: [4, 2]
```

**Step 3.** **Pop 2**, output `[1, 2]`. Move to its right child 3 and walk left: push 3.

```text
stack, bottom to top: [4, 3]
```

**Step 4.** **Pop 3**, output `[1, 2, 3]`; right is `None`. **Pop 4**, output `[1, 2, 3, 4]`; move to 5 and push it.

```text
stack, bottom to top: [5]
```

**Step 5.** **Pop 5**, output `[1, 2, 3, 4, 5]`. Its right is `None` and the stack is empty, so the loop ends. Each node was pushed once and popped once; the stack never held more than 3 nodes, the height plus one.

```text
stack, bottom to top: []
```

**Step 6.** **What the stack means.** At every moment it holds the ancestors still waiting to be visited, deepest on top. A node is popped exactly when its left subtree is finished, which is the inorder rule.

**Takeaway:** Iterative inorder: walk left pushing; pop and visit; go right. The stack is the list of ancestors whose left subtree is in progress.

### Level by level, and what it costs in memory

Trace `levels` from listing 4 on the running example, showing the queue at the start of each round. Then compare the peak memory of breadth-first and depth-first traversal on a perfect tree with `2²⁰ − 1` nodes and on a chain of the same size.

**Step 1.** **Round 1:** queue `F`, length 1. Dequeue F, enqueue B and G. Level `[F]`.

```text
queue, front to back: [F]
```

**Step 2.** **Round 2:** queue `B G`, length 2. B adds A and D; G adds I. Level `[B, G]`.

```text
queue, front to back: [B, G]
```

**Step 3.** **Round 3:** queue `A D I`, length 3. A adds nothing; D adds C and E; I adds H. Level `[A, D, I]`.

```text
queue, front to back: [A, D, I]
```

**Step 4.** **Round 4:** queue `C E H`, length 3; none has children. Level `[C, E, H]`. The queue is empty: done. The length snapshot at the start of each round is what separates the levels.

```text
queue, front to back: [C, E, H]
```

**Step 5.** **Perfect tree, `n = 2²⁰ − 1`.** The last level has `2¹⁹ = 524,288` nodes, and while the second-to-last level is being processed the queue grows to hold all of them: BFS peaks at about half a million entries. A depth-first stack holds one path: about 20 entries.

**Step 6.** **Chain of the same size.** Every level has one node, so the BFS queue never holds more than 1 entry, while a depth-first stack (or the recursion) holds all `10⁶`. Neither traversal is always lighter: DFS costs `O(h)`, BFS costs `O(w)`.

**Takeaway:** Snapshot `len(queue)` to process one level per round. Breadth-first memory is the tree's width; depth-first memory is its height.

### Rebuilding a tree from preorder and inorder

Rebuild the tree with preorder `3 9 20 15 7` and inorder `9 3 15 20 7`. Then show that preorder `1 2` and postorder `2 1` do not determine a tree.

**Step 1.** **Root.** Preorder starts with the root: 3. In the inorder, 3 is at position 1, so the left subtree has inorder `9` (one value) and the right subtree has inorder `15 20 7` (three values).

```text
array: [9, 3, 15, 20, 7]
root -> index 1
highlighted indexes: 1
```

**Step 2.** **Split the preorder.** After the root, the next 1 value (`9`) is the left subtree's preorder and the remaining 3 (`20 15 7`) are the right subtree's.

```text
array: [3, 9, 20, 15, 7]
highlighted indexes: 1
```

**Step 3.** **Left subtree:** preorder `9`, inorder `9`: the single node 9.

**Step 4.** **Right subtree:** preorder `20 15 7`, so its root is 20. In its inorder `15 20 7`, 20 splits off `15` on the left and `7` on the right. Each is a single node.

```text
tree, children indented under their parent:
3
  9
  20 *
    15
    7
* = highlighted
```

**Step 5.** **Cost.** Done naively (search the inorder with `index`, slice both lists) each step costs time proportional to the subtree, `O(n²)` on a chain. Listing 5 keeps one index into the preorder and looks positions up in a dictionary: `O(n)`.

**Step 6.** **The ambiguity.** Preorder `1 2` and postorder `2 1` fit both 1(2, ·) and 1(·, 2): a single child could be on either side, and neither order records which. Inorder settles it: `2 1` puts 2 on the left, `1 2` on the right.

```text
tree, children indented under their parent:
1
  (empty)
  2
```

**Takeaway:** Preorder (or postorder) gives the root; inorder splits the rest into left and right. Without inorder, or without distinct values, the tree is not determined; with null markers, one order is enough.

## Mistakes and edge cases

### Pushing the left child first in iterative preorder

A stack reverses order. Push left then right and the right subtree is popped first: you get root, right, left. Push **right first**, so left is on top.

### Building results by list concatenation

`return [node.val] + go(node.left) + go(node.right)` reads nicely but copies each value once per ancestor: `Θ(n²)` on a chain (measured 1.62 s for 20,000 nodes, against 0.006 s when appending to one shared list). Append to one list, or `yield` from a generator.

### `while stack:` in iterative inorder

The stack starts empty, and it is also empty right after the root is visited while its right subtree is still unvisited. The condition must be `while node or stack`.

### Using `len(queue)` inside the level loop

`for _ in range(len(queue))` evaluates the length once. A `while` loop that re-checks `len(queue)`, or a counter compared against the changing length, mixes the next level into the current one. Take the snapshot before dequeuing.

### `list.pop(0)` as a queue

Breadth-first traversal with a list and `pop(0)` is correct but `O(n)` per dequeue, so `O(n²)` overall for wide trees. Use `collections.deque` and `popleft()`.

### "Any two traversals determine the tree"

Preorder and postorder together do not, when a node has one child (1(2, ·) and 1(·, 2) share both). Inorder plus one of the others does, but only for distinct values. One order with null markers always does.

### Empty trees and single nodes

Initialise the stack or queue with `[root] if root else []`. Starting with `[None]` makes the first pop return `None` and the next line crash on `None.val`. Test every traversal on `None` and on a single node.

### Recursion depth on skewed trees

Interviewers often accept recursive traversals but ask "what if the tree is a million nodes deep?". The answer: the recursion uses `O(h)` stack, CPython stops at about 1,000 frames, so switch to the explicit-stack version (or Morris for `O(1)` space). Have the iterative inorder ready from memory.

## Summary

- **Preorder** (root, left, right), **inorder** (left, root, right), **postorder** (left, right, root): the three depth-first orders differ only in when the root is visited. Left is always before right.
- **Level order** visits by depth with a FIFO queue. Snapshot `len(queue)` at the start of a round to process exactly one level.
- **Choose the order by the dependency:** a node needs its children's results → postorder; needs its ancestors' information → preorder with a parameter; needs sorted BST keys → inorder; anything per level or shallowest-first → level order.
- **Iterative DFS:** preorder pushes right then left; inorder walks left pushing, pops, visits, goes right (`while node or stack`); postorder reverses a root-right-left preorder or pushes each node twice with a flag.
- All traversals are `Θ(n)` time. Memory: depth-first `O(h)`, breadth-first `O(w)`. A perfect tree favours DFS, a chain favours BFS.
- Build output by appending to one list, not by concatenating lists (`Θ(n²)` on a chain).
- **Rebuilding:** preorder or postorder gives the root, inorder splits left from right; needs distinct values. Preorder plus postorder is ambiguous for single children. A dictionary of inorder positions makes it `O(n)`.
- **Serialization:** one preorder with a marker for each empty child (`2n + 1` tokens) decodes uniquely, duplicates included.
- **Return versus record:** maximum path sum returns the best one-branch path and records the best bent path at each node.
- Morris traversal threads empty right pointers to do inorder in `O(1)` extra space, modifying the tree temporarily. [Advanced]

### Templates

#### Iterative inorder

```python
out, stack, node = [], [], root
while node or stack:
    while node:
        stack.append(node)
        node = node.left
    node = stack.pop()
    out.append(node.val)          # visit
    node = node.right
```

#### Iterative preorder

```python
out, stack = [], [root] if root else []
while stack:
    node = stack.pop()
    out.append(node.val)          # visit
    if node.right:
        stack.append(node.right)
    if node.left:
        stack.append(node.left)
```

#### Level order by levels

```python
queue = deque([root] if root else [])
while queue:
    level = []
    for _ in range(len(queue)):   # snapshot: one level
        node = queue.popleft()
        level.append(node.val)
        if node.left:
            queue.append(node.left)
        if node.right:
            queue.append(node.right)
    handle(level)
```

#### Root-to-leaf paths (top-down with backtracking)

```python
path = []
def go(node):
    if node is None:
        return
    path.append(node.val)
    if node.left is None and node.right is None:
        report(path[:])           # copy at a leaf
    go(node.left)
    go(node.right)
    path.pop()                    # undo on the way up
```

## Practice problems

### Binary tree preorder traversal

- Level: beginner
- Patterns: Tree DFS/BFS, Stack simulation
- On the page: https://sanoy24.github.io/dsa-academy-site/tree-traversals/#pr-tree-traversals-preorder

Return the values of a binary tree in preorder (root, left, right) as a list.

#### Examples

```text
root = [1, None, 2, 3]
=> [1, 2, 3]

root = []
=> []

root = [1, 2, 3, 4, 5]
=> [1, 2, 4, 5, 3]
```

- 1 has right child 2, and 2 has left child 3.

#### Constraints

- `0 ≤ n ≤ 10⁴`
- the tree may be a chain `10⁴` deep

#### Hints

1. Preorder visits a node before either subtree. Write the recursive definition first.
2. Returning `[val] + left_list + right_list` copies lists at every level. How can every call add to one shared list instead?
3. The tree may be `10⁴` deep. Replace the recursion with a stack: pop, visit, push right, push left.

#### Brute force

Recursive definition with list concatenation at every node.

```python
from collections import deque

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

import sys
sys.setrecursionlimit(20_000)          # needed for a chain 10**4 deep

def preorder(root):
    if root is None:
        return []
    return [root.val] + preorder(root.left) + preorder(root.right)
```

Time: `Θ(n²)` on a chain, `Θ(n log n)` on a balanced tree. Space: `O(n)` plus `O(h)` recursion.

#### Optimized solution

Explicit stack: pop a node, append its value, push its right child then its left child.

```python
from collections import deque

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

def preorder(root):
    out, stack = [], [root] if root else []
    while stack:
        node = stack.pop()
        out.append(node.val)
        if node.right:
            stack.append(node.right)
        if node.left:
            stack.append(node.left)
    return out
```

Time: `Θ(n)`. Space: `O(h)` stack.

#### Why it works

A node is appended the moment it is popped, before any of its descendants (they are only pushed at that moment). The left child is pushed last, so it is on top: the entire left subtree is pushed and popped above the right child, and is finished before the right child is popped. So at every node the order is root, left subtree, right subtree. Each node is pushed and popped once: `Θ(n)`. The stack holds, for each level of the current path, at most one waiting right child: `O(h)`.

The concatenation version is correct but copies every value once for each of its ancestors, which is `Θ(n²)` on a chain.

### Inorder traversal without recursion

- Level: easy
- Patterns: Tree DFS/BFS, Stack simulation
- On the page: https://sanoy24.github.io/dsa-academy-site/tree-traversals/#pr-tree-traversals-inorder-iterative

Return the inorder traversal (left, root, right) of a binary tree **without recursion**. The tree can be `10⁴` levels deep.

#### Examples

```text
root = [1, None, 2, 3]
=> [1, 3, 2]

root = [4, 2, 6, 1, 3, 5, 7]
=> [1, 2, 3, 4, 5, 6, 7]

root = []
=> []
```

#### Constraints

- `0 ≤ n ≤ 10⁴`

#### Hints

1. Which node is visited first in inorder? How do you get there from the root?
2. Walk left from the current node, pushing each node: each must wait for its left subtree.
3. Pop, visit, then make the popped node's right child the current node. Loop while there is a current node or a non-empty stack.

#### Brute force

Flatten with the flag method: push (node, False), expand into right, (node, True), left; visit nodes popped with True.

```python
from collections import deque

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
    return out
```

Time: `Θ(n)`. Space: `O(h)`, with each node pushed twice.

#### Optimized solution

Walk left pushing nodes; pop, visit, go right.

```python
from collections import deque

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

def inorder(root):
    out, stack, node = [], [], root
    while node or stack:
        while node:
            stack.append(node)
            node = node.left
        node = stack.pop()
        out.append(node.val)
        node = node.right
    return out
```

Time: `Θ(n)`. Space: `O(h)`, each node pushed once.

#### Why it works

The stack always holds the ancestors of the current subtree whose left subtree is in progress, deepest on top (section D proves the invariant). A node is popped only after everything pushed above it, which is its whole left subtree, has been visited; it is visited at that moment, and then its right subtree is traversed before the next ancestor is popped. That is left, root, right at every node. Both versions are linear; the flag version is the general recipe and handles any order by changing the push order, while the walk-left version is the one interviewers expect for inorder.

### Level order traversal by levels

- Level: easy
- Patterns: Tree DFS/BFS, Graph BFS
- On the page: https://sanoy24.github.io/dsa-academy-site/tree-traversals/#pr-tree-traversals-level-order

Return the values level by level: a list of lists, one inner list per depth, left to right.

#### Examples

```text
root = [3, 9, 20, None, None, 15, 7]
=> [[3], [9, 20], [15, 7]]

root = [1]
=> [[1]]

root = []
=> []
```

#### Constraints

- `0 ≤ n ≤ 2000`

#### Hints

1. A depth-first walk can also do it: pass the depth down, and append each value to the list for its depth.
2. Breadth-first is more direct: a queue hands you nodes in level order.
3. At the start of each round the queue holds exactly one level. Snapshot its length.

#### Brute force

For each depth d from 0 to the height, walk the whole tree and collect the nodes at depth d.

```python
from collections import deque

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
    return result
```

Time: `O(n · h)`: one partial walk per level (`Θ(n²)` on a chain). Space: `O(h)`.

#### Optimized solution

Breadth-first with a deque; process len(queue) nodes per round.

```python
from collections import deque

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
    return result
```

Time: `Θ(n)`. Space: `O(w)` queue.

#### Why it works

By the queue invariant (section D), nodes leave the queue in order of depth, left to right within a depth, and at the start of a round the queue holds exactly the next level. Dequeuing exactly `len(queue)` nodes therefore takes one complete level, and everything they enqueue is the following level. Each node is enqueued and dequeued once: `Θ(n)`. The brute force is correct, since `collect` with depth `d` reaches exactly the nodes at depth `d`, in left-to-right order, but re-walks the upper levels for every `d`.

### Binary tree right side view

- Level: medium
- Patterns: Tree DFS/BFS, Graph BFS
- On the page: https://sanoy24.github.io/dsa-academy-site/tree-traversals/#pr-tree-traversals-right-side-view

Imagine standing to the right of the tree. Return the values you can see, top to bottom: the **rightmost** node of each level. A node hidden on the right can be revealed by a deeper node on the left.

#### Examples

```text
root = [1, 2, 3, None, 5, None, 4]
=> [1, 3, 4]

root = [1, 2, 3, 4]
=> [1, 3, 4]

root = []
=> []
```

- Level 2 contains only 4, which is on the left side, but it is still the rightmost node of its level.

#### Constraints

- `0 ≤ n ≤ 100`

#### Hints

1. The answer has one value per level. Which traversal groups nodes by level?
2. Take the last value of each level from the level-order lists.
3. Without storing levels: do a depth-first walk that visits the **right** child first, passing the depth down. The first node you meet at each new depth is the rightmost one.

#### Brute force

Build the full list of levels with BFS and take the last element of each.

```python
from collections import deque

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
    return [level[-1] for level in levels]
```

Time: `Θ(n)`. Space: `O(n)` for all the level lists.

#### Optimized solution

Depth-first, right child first, passing the depth; record a node when its depth equals the number of values recorded so far.

```python
from collections import deque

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
    return view
```

Time: `Θ(n)`. Space: `O(h)` stack (plus the output).

#### Why it works

The DFS visits nodes in root, right, left order. Within any level, that order meets nodes from right to left: for two nodes at the same depth, their lowest common ancestor sends the walk into its right subtree (containing the right one) before its left. So the first node met at each depth is the rightmost node of that level. `depth == len(view)` is true exactly on the first visit to a new depth, because depths are first reached in increasing order (a node at depth `d` is reached only through nodes at depths `0 … d − 1`). Each node is visited once.

### All root-to-leaf paths with a given sum

- Level: medium
- Patterns: Tree DFS/BFS, Backtracking
- On the page: https://sanoy24.github.io/dsa-academy-site/tree-traversals/#pr-tree-traversals-path-sum-paths

Return every root-to-**leaf** path whose values add up to `target`, each as a list of values, in left-to-right order of their leaves. Values can be negative, so you cannot stop early when a partial sum passes the target.

#### Examples

```text
root = [5, 4, 8, 11, None, 13, 4, 7, 2, None, None, 5, 1], target = 22
=> [[5, 4, 11, 2], [5, 8, 4, 5]]

root = [1, 2, 3], target = 5
=> []

root = [1, 2], target = 1
=> []
```

- Node 1 is not a leaf, so the path [1] does not count.

#### Constraints

- `0 ≤ n ≤ 5000`
- `−1000 ≤` values, target `≤ 1000`

#### Hints

1. Pass two things down: the path so far and the remaining target.
2. Copying the path at every node costs `O(h)` per node. Keep **one** list: append on the way down, pop on the way back up.
3. Copy the path only when you reach a leaf whose remaining target is exactly 0.

#### Brute force

Top-down recursion that passes a fresh copy of the path to each child.

```python
from collections import deque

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
    return result
```

Time: `O(n · h)`. Space: `O(h²)` for the live copies, plus the output.

#### Optimized solution

One shared path list: append before recursing, pop after (backtracking); copy only at a matching leaf.

```python
from collections import deque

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
    return result
```

Time: `O(n)` plus `O(h)` per path found. Space: `O(h)` besides the output.

#### Why it works

**Invariant:** when `go(node, remaining)` starts, `path` holds exactly the values from the root down to `node`'s parent, and `remaining` is the target minus their sum. Appending `node.val` extends it to `node`; each child call preserves the invariant and, by its final `pop`, restores `path` to what it was when it started. So at a leaf, `path` is exactly the root-to-leaf path and `remaining == 0` exactly when its sum is the target. The copy `path[:]` is needed because the same list is modified afterwards. Leaves are reached left to right, so the paths come out in the required order.

### Serialize and deserialize a binary tree

- Level: hard
- Patterns: Tree DFS/BFS, Data-structure design
- On the page: https://sanoy24.github.io/dsa-academy-site/tree-traversals/#pr-tree-traversals-serialize

Write `serialize(root)`, which turns a binary tree into a string, and `deserialize(data)`, which turns such a string back into an identical tree. Values are integers and **may repeat**. Any format is allowed, as long as `deserialize(serialize(t))` has the same shape and values as `t`. Both should be `O(n)`.

#### Examples

```text
root = [1, 2, 3, None, None, 4, 5]
=> to_list(deserialize(serialize(root))) == [1, 2, 3, None, None, 4, 5]

root = []
=> the empty tree round-trips

root = [1, 1, None, 1]
=> round-trips: repeated values are fine
```

#### Constraints

- `0 ≤ n ≤ 10⁴`
- `−1000 ≤` values `≤ 1000`

#### Hints

1. One traversal order alone cannot be decoded: 1(2, ·) and 1(·, 2) have the same preorder. What extra information is missing?
2. Preorder plus inorder works for distinct values. Values here may repeat, so find a format that does not depend on that.
3. Write a marker such as `#` for every empty child. Then a preorder can be read back recursively: a value starts a node, followed by its left subtree and its right subtree.

#### Brute force

Store preorder and inorder, and rebuild with linear searches and slices. Correct only for distinct values, and O(n²).

```python
from collections import deque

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
    return make(pre, ino)
```

Time: `O(n²)`. Space: `O(n²)` for the slices on a chain.

#### Optimized solution

Preorder with "#" for every empty child; read it back recursively with a shared iterator.

```python
from collections import deque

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
    return go()
```

Time: `Θ(n)`. Space: `O(n)` string, `O(h)` recursion.

#### Why it works

**Decoding is unambiguous.** Claim: reading from any position, `go()` consumes exactly the tokens that `serialize` wrote for one subtree and rebuilds that subtree. By induction on the subtree's size: an empty subtree was written as `#`, and `go()` reads one `#` and returns `None`. A non-empty subtree was written as its value, then its left subtree's tokens, then its right's; `go()` reads the value, and by the hypothesis the first recursive call consumes exactly the left subtree's tokens and rebuilds it, leaving the reader at the right subtree's tokens. ∎ Nothing depends on values being distinct: the markers, not the values, say where each subtree ends.

**Cost.** `n` values and `n + 1` markers, each written and read once: `Θ(n)`. The brute force fails on duplicates (`ino.index` finds the first copy, which may be in the wrong subtree) and slices lists at every level.

### Construct a binary tree from preorder and inorder

- Level: interview
- Patterns: Tree DFS/BFS, Divide and conquer, Hash map counting / lookup
- On the page: https://sanoy24.github.io/dsa-academy-site/tree-traversals/#pr-tree-traversals-build-pre-in

Given the `preorder` and `inorder` traversals of a binary tree with **distinct** values, build and return the tree. Aim for `O(n)`.

#### Examples

```text
preorder = [3, 9, 20, 15, 7], inorder = [9, 3, 15, 20, 7]
=> [3, 9, 20, None, None, 15, 7]

preorder = [-1], inorder = [-1]
=> [-1]

preorder = [1, 2], inorder = [1, 2]
=> [1, None, 2]
```

#### Constraints

- `1 ≤ n ≤ 3000`
- values are distinct
- the two lists come from the same tree

#### Hints

1. Which value in the preorder is the root? Where does it appear in the inorder, and what does that split tell you?
2. The size of the left part of the inorder tells you how many of the following preorder values belong to the left subtree.
3. Slicing and `inorder.index` cost `O(n)` per node. Use a dictionary from value to inorder index, and pass index ranges instead of slices.
4. Build the left subtree before the right one and you can walk through the preorder with a single shared index.

#### Brute force

Recursive split using inorder.index and list slices.

```python
from collections import deque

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

def build_tree(preorder, inorder):
    if not preorder:
        return None
    root_val = preorder[0]
    k = inorder.index(root_val)            # size of the left subtree
    return TreeNode(root_val,
                    build_tree(preorder[1:k + 1], inorder[:k]),
                    build_tree(preorder[k + 1:], inorder[k + 1:]))
```

Time: `O(n²)` on a chain (searches and slices). Space: `O(n²)` for slices on a chain.

#### Optimized solution

Dictionary of inorder positions, one shared preorder index, and index ranges into the inorder.

```python
from collections import deque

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

    return make(0, len(inorder))
```

Time: `Θ(n)`. Space: `O(n)` dictionary, `O(h)` recursion.

#### Why it works

**Uniqueness** is proved in section D: the first preorder value is the root, and with distinct values its single position in the inorder forces the split.

**The shared index.** Claim: when `make(lo, hi)` is called, `preorder[nxt]` is the first preorder value of the subtree whose inorder is `inorder[lo:hi]`, and the call advances `nxt` past exactly that subtree's `hi − lo` values. By induction on `hi − lo`: an empty range consumes nothing. Otherwise the subtree's preorder starts with its root, which is consumed; the left subtree's preorder follows immediately, so by the hypothesis `make(lo, mid)` consumes exactly it, after which `nxt` is at the right subtree's root, and `make(mid + 1, hi)` consumes the rest. ∎

**Cost.** Each value is consumed once and each lookup is `O(1)`: `Θ(n)`, against `O(n²)` for the version with `index` and slices on a chain-shaped tree.

Next chapter: [Binary Search Trees](https://sanoy24.github.io/dsa-academy-site/binary-search-trees/index.md)
