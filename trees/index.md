---
title: "Trees and Binary Trees"
description: "Tree vocabulary, full vs perfect vs complete vs balanced trees, height bounds, and thinking recursively about trees in Python. 6 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/trees/
chapter: 21
part: "Data Structures"
label: Essential
prerequisites: ["recursion","linked-lists"]
updated: 2026-12-24
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Trees and Binary Trees

Terminology, shapes, heights and representations.

Chapter 21 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Use tree vocabulary precisely: root, parent, child, sibling, leaf, internal node, ancestor, descendant, subtree, edge, path, depth, level and height.
- Prove the basic counting facts: a tree with `n` nodes has `n − 1` edges, a binary tree with `n` nodes has `n + 1` empty child links, and a full binary tree has one more leaf than internal nodes.
- Tell full, complete, perfect, balanced and degenerate binary trees apart, and prove that a binary tree with `n` nodes has height between `⌊log₂ n⌋` and `n − 1`.
- Represent trees as linked nodes, as an array (for complete trees), and as nodes with a list of children, and say what each representation costs.
- Write recursive functions on binary trees (size, height, leaves, equality, mirror, balance) by combining the answers for the two subtrees, and argue their correctness by structural induction.
- Analyse tree recursion: `O(n)` time when each node does `O(1)` work, `O(h)` stack space, and why a degenerate tree breaks Python's recursion limit.

**Builds on:**

- [Recursion](https://sanoy24.github.io/dsa-academy-site/recursion/index.md): A tree is defined recursively (a root plus subtrees), so almost every tree function is recursive. You need base cases, "trust the recursive call", and the call stack picture of how recursive calls nest.
- [Linked Lists: Singly and Doubly](https://sanoy24.github.io/dsa-academy-site/linked-lists/index.md): A tree node is a linked-list node with two `next` pointers instead of one. You need nodes, references, `None` as "no node", and the habit of checking for `None` before following a reference.

## Introduction

Open your file manager. The disk has a top folder; inside it are folders such as `home` and `etc`; inside `home` are more folders, and so on, until you reach files that contain nothing further. Every folder except the top one sits inside exactly one other folder. Nobody has to explain this structure to you: it is a **tree**.

Arrays, linked lists, stacks and queues are **linear**: every element has at most one successor. A tree lets an element have several successors, which is exactly what a **hierarchy** needs: folders and files, a company's org chart, the sections of this book, the HTML elements of a web page, the structure of the expression `(3 + 4) × 2`. Trees also give us structures that are fast for reasons a list cannot match: a balanced tree with a million nodes is only about 20 levels deep, so anything that walks from the top to the bottom takes about 20 steps.

This chapter builds the vocabulary, the counting facts and the recursive way of thinking that every later tree chapter relies on: [Tree Traversals](https://sanoy24.github.io/dsa-academy-site/tree-traversals/index.md), [Binary Search Trees](https://sanoy24.github.io/dsa-academy-site/binary-search-trees/index.md), heaps, tries and tree DP.

**Predict:** Every folder except the top one is inside exactly one folder. A disk has 1,000 folders in total. How many "is directly inside" relationships are there?

**Answer:** 999. **999.** Each folder except the top one is directly inside exactly one folder, so it contributes exactly one relationship; the top folder contributes none. That is the first fact this chapter proves: a tree with `n` nodes has `n − 1` edges.

## What a tree is, and the words for its parts

A **rooted tree** is a set of **nodes** connected by **edges** such that one node is the **root**, and every other node has exactly one **parent**: the node directly above it. If `p` is the parent of `c`, then `c` is a **child** of `p`, and the edge `p → c` connects them. Following parents upwards from any node always ends at the root; there are no cycles.

```text
tree, children indented under their parent:
A
  B
    D
    E
      G
      (empty)
  C
    (empty)
    F
```

The running example. A is the root. B and C are A's children, so B and C are **siblings**. D, F and G are **leaves** (no children); A, B, C and E are **internal** nodes. C has only a right child and E only a left child.

Some books count a node as its own ancestor; this course does not, except where a problem says so (lowest common ancestor does).

| Term | Meaning | In the figure |
| --- | --- | --- |
| root | the one node with no parent | A |
| parent / child | the endpoints of one edge, upper and lower | B is the parent of D and E |
| siblings | nodes with the same parent | B and C; D and E |
| leaf | a node with no children (also called an external node) | D, F, G |
| internal node | a node with at least one child | A, B, C, E |
| ancestor / descendant | a node on the path up to the root / any node below | A, B and E are ancestors of G; G is a descendant of all three |
| subtree of `v` | `v` together with all its descendants | the subtree of B is {B, D, E, G} |
| path | a sequence of nodes, each joined to the next by an edge; its **length** is the number of edges | A → B → E → G has length 3 |
| degree of a node | the number of children it has | A: 2, C: 1, D: 0 |

### Depth, level and height

The **depth** of a node is the number of edges on the path from the root to it: the root has depth 0, A's children depth 1, and so on. All nodes of the same depth form a **level**. The **height** of a node is the number of edges on the longest path from it down to a leaf; a leaf has height 0. The **height of a tree** is the height of its root, which equals the largest depth of any node.

Depth is measured from the top, height from the bottom. The tree's height is 3: the root's height, and also G's depth.

| Node | A | B | C | D | E | F | G |
| --- | --- | --- | --- | --- | --- | --- | --- |
| depth | 0 | 1 | 1 | 2 | 2 | 2 | 3 |
| height | 3 | 2 | 1 | 0 | 1 | 0 | 0 |

> **Edges or nodes? Fix the convention first**
>
> This course measures height in **edges**, so a single node has height 0 and, for the formulas to work, the **empty tree has height −1**. Many problem statements, including LeetCode's "maximum depth", count **nodes** on the longest path instead, which is the height plus one. Both are fine; mixing them causes off-by-one errors. In an interview, say which one you mean.

## Counting facts every tree obeys

> **A tree with n nodes has exactly n − 1 edges**
>
> Assign each edge to its lower endpoint, the child. Every node except the root is the child end of **exactly one** edge (the edge to its unique parent), and the root is the child end of none. So the assignment is a one-to-one match between edges and non-root nodes, and there are `n − 1` of those. ∎

Two consequences. Tree algorithms that touch every node and every edge once are `O(n)`, because edges are not an extra term. And between any two nodes there is exactly **one** path that never repeats a node (go up from each to their lowest common ancestor and join the two halves), which is why "the path from the root to `x`" is well defined.

### Binary trees, defined recursively

A **binary tree** is either **empty**, or a root node together with two binary trees, its **left subtree** and its **right subtree**. Each node therefore has at most two children, and they are distinguished: a node with only a left child is a different binary tree from a node with only a right child. In code, the empty tree is `None`.

This recursive definition is the key to the whole chapter. Every binary tree is either `None` or "a node, a left binary tree, a right binary tree", so a function on binary trees needs exactly two cases, and the second may call itself on the two subtrees, which are smaller trees.

> **A binary tree with n nodes has n + 1 empty child links**
>
> Each node has two child slots (`left` and `right`): `2n` slots in total. A slot is filled exactly when it holds an edge, and there are `n − 1` edges. So `2n − (n − 1) = n + 1` slots hold `None`. ∎ In the running example, 7 nodes leave 8 empty slots: D, F and G have two each, C and E one each.

This matters for cost: a recursive function that is called on every child slot, including the empty ones, makes `n + (n + 1) = 2n + 1` calls on a tree of `n` nodes. Still `O(n)`, and the `None` calls are where the base case does its work.

## Shapes: full, perfect, complete, balanced, degenerate

The same number of nodes can be arranged in very different shapes, and the shape decides the height, which decides the cost of walking from the root to a leaf. These names come up constantly; they are not interchangeable.

| Shape | Definition | Why it matters |
| --- | --- | --- |
| **full** (or proper) | every node has 0 or 2 children, never 1 | expression trees, Huffman trees; leaves = internal + 1 |
| **perfect** | every internal node has 2 children and all leaves have the same depth | the most nodes for its height: `2^(h+1) − 1` |
| **complete** | every level is full except possibly the last, which is filled from the left with no gaps | stores in an array with no gaps: this is how heaps are kept |
| **height-balanced** | at every node, the heights of the two subtrees differ by at most 1 | height stays `O(log n)` (AVL trees keep this property) |
| **degenerate** (or skewed) | every node has at most one child | it is a linked list: height `n − 1` |

```text
tree, children indented under their parent:
1
  2
    4
    5
  3
    6
    (empty)
```

**Complete**, not perfect and not full: the last level is filled from the left (4, 5, 6) and node 3 has one child. It is also height-balanced.

```text
tree, children indented under their parent:
1
  2
    (empty)
    5
  3
    6
    7
```

**Not complete:** the last level has a gap at the far left (2 has no left child). It is still height-balanced: at node 2 the heights are −1 and 0.

> **In a full binary tree, leaves = internal nodes + 1**
>
> Let `I` be the number of internal nodes and `L` the number of leaves, so `n = I + L`. In a full tree every internal node has exactly two children, so there are `2I` edges. A tree has `n − 1` edges, so `2I = I + L − 1`, which gives `L = I + 1`. ∎ An expression such as `(3 + 4) × 2` has 3 numbers (leaves) and 2 operators (internal nodes).

> **"Balanced at the root" is not "balanced"**
>
> Give the root a left chain 2 → 3 → 4 and a right chain 5 → 6 → 7, each going straight down. The root's two subtrees both have height 2, so the root looks balanced. But node 2 has a left subtree of height 1 and an empty right subtree (height −1): a difference of 2. The definition says **every** node, and checking only the root misses this. Worked example 4 draws this tree and builds the correct check.

## How tall can a tree with n nodes be?

Tree operations that walk from the root down one path cost `O(h)`, where `h` is the height. So the question "how does `h` relate to `n`?" decides whether such an operation is fast. The answer has two ends.

> **Level d holds at most 2ᵈ nodes**
>
> By induction on `d`. Level 0 is just the root: `1 = 2⁰`. If level `d` has at most `2ᵈ` nodes, each has at most 2 children, and every node on level `d + 1` is a child of one on level `d`, so level `d + 1` has at most `2 · 2ᵈ = 2^(d+1)` nodes. ∎

Adding up levels `0` to `h`: a binary tree of height `h` has at most `1 + 2 + 4 + … + 2ʰ = 2^(h+1) − 1` nodes (the geometric sum from [Math You Need](https://sanoy24.github.io/dsa-academy-site/math-foundations/index.md)), and the perfect tree reaches it. Turning this around gives the **minimum height** for `n` nodes:

```text
n ≤ 2^(h+1) − 1   ⟹   h ≥ log₂(n + 1) − 1   ⟹   h ≥ ⌊log₂ n⌋
```

Height is an integer, so `h ≥ ⌈log₂(n + 1)⌉ − 1`, which equals `⌊log₂ n⌋` for every `n ≥ 1`. Check: `n = 7` gives 2 (a perfect tree), `n = 8` gives 3.

The **maximum height** is `n − 1`: a degenerate tree, one node per level. Both ends are reached, so for an arbitrary binary tree the honest statement is `⌊log₂ n⌋ ≤ h ≤ n − 1`. A complete tree has height exactly `⌊log₂ n⌋`: its first `h` levels are full (`2ʰ − 1` nodes) and the last level has at least one node, so `2ʰ ≤ n ≤ 2^(h+1) − 1`.

The gap between a bushy tree and a stick is the gap between 20 steps and a million steps. Keeping trees bushy is what balanced search trees are for ([Balanced Trees and AVL Rotations](https://sanoy24.github.io/dsa-academy-site/avl-trees/index.md)).

| `n` | minimum height `⌊log₂ n⌋` | maximum height `n − 1` |
| --- | --- | --- |
| 15 | 3 | 14 |
| 1,000 | 9 | 999 |
| 1,000,000 | 19 | 999,999 |
| 10⁹ | 29 | 999,999,999 |

> **Say O(h), then say what h is**
>
> For any operation that walks one root-to-leaf path, state the cost as `O(h)` and then qualify it: "`O(log n)` if the tree is balanced, `O(n)` in the worst case." Quoting `O(log n)` for an arbitrary binary tree is one of the most common mistakes in tree interviews.

## Representing trees in code

### Linked nodes (the default)

Each node is an object holding a value and references to its children. This is the representation interview problems use, and it is a direct extension of a linked-list node:

```python
class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left      # a TreeNode, or None for an empty left subtree
        self.right = right
```

A tree is identified with its root: "the tree `root`" means the root node and everything reachable from it.

Memory: one object per node. Measured on CPython 3.13 (64-bit), a three-field node takes **56 bytes with `__slots__`** and about **96 bytes without** (the per-instance attribute dictionary costs the difference), plus the value object itself. Inserting or removing a node only changes references, never shifts anything.

### An array, for complete trees

Number the nodes level by level, left to right, starting at 0. In a complete tree there are no gaps in this numbering, so the nodes fit exactly in an array of length `n`, and the links become arithmetic:

```text
left(i) = 2i + 1     right(i) = 2i + 2     parent(i) = ⌊(i − 1) / 2⌋
```

Why: level `d` starts at index `2ᵈ − 1`. The `k`-th node of level `d` (counting from 0) is at `i = 2ᵈ − 1 + k`; its left child is the `2k`-th node of level `d + 1`, at `2^(d+1) − 1 + 2k = 2i + 1`.

```text
array: [10, 20, 30, 40, 50, 60]
i -> index 1
2i+1 -> index 3
2i+2 -> index 4
```

The complete tree 10 → (20, 30), 20 → (40, 50), 30 → (60, ·) as an array. Node 20 is at index 1; its children are at 3 and 4. No references are stored at all.

This is how a heap is stored ([Heaps and Priority Queues](https://sanoy24.github.io/dsa-academy-site/heaps/index.md)): compact, cache-friendly and pointer-free. For a non-complete tree the gaps waste slots, and a degenerate tree of `n` nodes going right would need an array of length `2ⁿ − 1`, so the array layout is only for (nearly) complete trees.

### Parent pointers and general trees

Adding a `parent` field lets you walk **up** in `O(1)` per step (useful for "the next node in order" and for deleting nodes), at the cost of one more reference to keep correct during every change. A **general tree**, where a node can have any number of children (folders, the DOM, an org chart), stores a list of children per node: `self.children = []`. Recursion then loops over the list instead of making two calls.

| Representation | Space | Child access | Parent access | Best for |
| --- | --- | --- | --- | --- |
| linked nodes (`left`, `right`) | `O(n)`, one object per node | `O(1)` | not available (walk from the root) | almost everything; interview problems |
| linked nodes + `parent` | `O(n)`, one more field | `O(1)` | `O(1)` | successor queries, deletions, LCA by walking up |
| array (level order) | `n` slots if complete, up to `2ⁿ − 1` if not | `O(1)` by arithmetic | `O(1)` by arithmetic | heaps and other complete trees |
| list of children | `O(n)` | `O(1)` to the list | not available | general trees: files, DOM, org charts |

## Thinking recursively about trees

Because a binary tree is "empty, or a node with two subtrees", most questions about a tree reduce to the same question about its two subtrees. The template has two parts:

1. **Base case:** what is the answer for the empty tree (`None`)? Choose it so that the combining step works when a child is missing.
2. **Recursive case:** assume the function already returns the right answer for `root.left` and `root.right` (trust the recursive call), and combine those two answers with `root.val`.

The base value is the **identity** of the combining operation: 0 for +, −∞ for max. Height uses −1 so that a leaf gets `1 + max(−1, −1) = 0`.

| Question | Empty tree | Combine |
| --- | --- | --- |
| number of nodes | 0 | `1 + size(L) + size(R)` |
| height (edges) | −1 | `1 + max(height(L), height(R))` |
| sum of values | 0 | `root.val + total(L) + total(R)` |
| largest value | −∞ | `max(root.val, mx(L), mx(R))` |
| number of leaves | 0 | 1 if both children are `None`, else `leaves(L) + leaves(R)` |
| are two trees equal? | both empty: yes; one empty: no | equal roots and equal left subtrees and equal right subtrees |

> **Why these functions are correct: structural induction**
>
> Induction on the number of nodes ([Proving Code Correct](https://sanoy24.github.io/dsa-academy-site/correctness-and-invariants/index.md)), shaped like the definition. **Base:** the function is right on the empty tree, by inspection of the base case. **Step:** take a non-empty tree. Its two subtrees each have fewer nodes, so by the inductive hypothesis the recursive calls return the right answers for them. If the combining formula is right whenever its inputs are right (for size: the tree's nodes are the root plus the nodes of the two disjoint subtrees, so `1 + size(L) + size(R)`), the function is right on the whole tree. ∎ For every function in this chapter, the proof is this paragraph plus one sentence about why the combine step is right.

### Cost: O(n) time, O(h) space

**Time.** The function is called once per node and once per empty child slot: `2n + 1` calls (`n + 1` empty slots, from the counting facts). If each call does `O(1)` work outside its recursive calls, the total is `O(n)`. **Space.** The calls that are active at the same moment form one root-to-node path, so the call stack holds at most `h + 2` frames (the path plus one `None` call): `O(h)` auxiliary space, which is `O(log n)` for a balanced tree and `O(n)` for a degenerate one.

Measured on CPython 3.13: recursive `size` over a perfect tree of `2²⁰ − 1 ≈ 10⁶` nodes takes 0.20 s and never goes deeper than 21 frames. The same function on a degenerate tree of 5,000 nodes raises `RecursionError`, because CPython's default limit is 1,000 frames ([Stacks](https://sanoy24.github.io/dsa-academy-site/stacks/index.md)). `sys.setrecursionlimit(20_000)` makes it work; the robust fix is an explicit stack, which [Tree Traversals](https://sanoy24.github.io/dsa-academy-site/tree-traversals/index.md) builds.

> **Return what the parent needs**
>
> Sometimes the answer for a tree cannot be computed from the subtrees' answers alone. "Is the tree balanced?" needs the subtrees' **heights** too, and "how long is the longest path?" needs the longest path that goes **down** from each child. The fix is to make the recursive function return more than the final question asks for, such as a pair `(balanced, height)`. Worked example 4 and the diameter problem use this; it is the seed of [Tree DP](https://sanoy24.github.io/dsa-academy-site/tree-dp/index.md).

## Where trees appear, and when not to use one

| Use | What the tree models |
| --- | --- |
| file systems | folders contain folders and files (a general tree) |
| the DOM | each HTML element contains child elements |
| compilers and calculators | an expression `(3 + 4) × 2` as a full binary tree: operators inside, numbers at the leaves |
| databases and file indexes | B-trees: very wide balanced trees, so a lookup touches only 3 or 4 disk pages |
| ordered maps and sets | balanced binary search trees (Java `TreeMap`, C++ `std::map`) |
| priority queues | heaps: complete binary trees stored in arrays |
| autocomplete | tries: one level per character |
| decisions and games | decision trees in machine learning; game trees in chess engines |

**When not to use a tree.** If the data has no hierarchy and you only need lookup by key, a hash map is simpler and faster on average ([Hash Maps and Hash Sets](https://sanoy24.github.io/dsa-academy-site/hash-tables/index.md)). If elements can have **several** parents, or connections form cycles (road networks, friendships), the structure is a **graph**, of which trees are the special case with exactly one path between any two nodes ([Graphs](https://sanoy24.github.io/dsa-academy-site/graph-basics/index.md)).

## How many binary trees have n nodes?

*Advanced/Optional*

Count the different **shapes** of binary tree with `n` nodes, ignoring values. Call the count `Cₙ`. The empty tree is one shape, so `C₀ = 1`. A tree with `n ≥ 1` nodes is a root with a left subtree of some size `k` and a right subtree of size `n − 1 − k`, for `k = 0, 1, …, n − 1`, and the two subtrees can be chosen independently:

```text
Cₙ = Σₖ Cₖ · Cₙ₋₁₋ₖ   (k = 0 … n − 1)       C₀ … C₅ = 1, 1, 2, 5, 14, 42
```

These are the **Catalan numbers**, with closed form `Cₙ = (2n)! / ((n + 1)! · n!)`. They grow roughly like `4ⁿ / n^1.5`.

For `n = 3` the five shapes are: a perfect tree of 3; and four chains of length 2, choosing left or right at each of the two steps. The count matters in two places: "count the structurally different binary search trees on `1 … n`" is exactly `Cₙ` (the [Binary Search Trees](https://sanoy24.github.io/dsa-academy-site/binary-search-trees/index.md) problems), and it shows why "try every tree" is never a feasible brute force.

## See it

```text
tree, children indented under their parent:
A
  B
    D
    E
      G
      (empty)
  C
    (empty)
    F
```

The running example: root A, leaves D, F and G, height 3. Every node except A has exactly one parent, so 7 nodes have 6 edges.

```text
tree, children indented under their parent:
1
  2
    4
    5
  3
    6
    7
```

A **perfect** tree of height 2: `2³ − 1 = 7` nodes, the most a binary tree of height 2 can hold. Stored level by level in an array, node `i` has children `2i + 1` and `2i + 2`.

```text
tree, children indented under their parent:
1
  (empty)
  2
    (empty)
    3
      (empty)
      4
```

A **degenerate** tree: 4 nodes and height 3, the largest possible. It is a linked list wearing a tree's clothes, and every root-to-leaf walk costs `Θ(n)`.

```text
tree, children indented under their parent:
×
  +
    3
    4
  2
```

The expression `(3 + 4) × 2` as a **full** binary tree: operators are internal nodes, numbers are leaves, and there is one more leaf (3) than internal nodes (2). The parentheses are gone: the shape records them.

## The code

### Listing 1: A node class, and building trees from level-order lists

```python
from collections import deque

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
print(small.left.val, t.left.right.val, to_list(t))   # 2 4 [1, 2, 3, None, 4]
```

- Lines 3–9: A node holds a value and two references. `None` means "this subtree is empty". `__slots__` fixes the three fields, which saves about 40 bytes per node (56 instead of 96 on CPython 3.13) and catches typos such as `node.rigth = …`.
- Lines 11–12: Small trees are easiest to build by nesting constructor calls: the arguments are the subtrees.
- Lines 14–17: Problems describe trees as a **level-order list**: values level by level, left to right, with `None` for a missing child. `[1, None, 2]` is 1 with only a right child 2. An empty list or a leading `None` is the empty tree.
- Lines 18–21: The queue holds nodes in the order their children appear in the list. The list gives children for every **existing** node, in level order, two entries per node, so the next node to receive children is always the oldest one in the queue: first in, first out ([Queues and Deques](https://sanoy24.github.io/dsa-academy-site/queues-and-deques/index.md)).
- Lines 22–30: Each node consumes the next two entries: left, then right. A `None` entry consumes its position but creates nothing, and nothing is enqueued for it, because a missing node has no children to list. The `i < len(vals)` check on line 27 handles a list that ends after a left child.
- Lines 33–46: `to_list` reverses the process: walk level by level, writing `None` for every empty slot, then trim the `None`s at the end (they carry no information). [Tree Traversals](https://sanoy24.github.io/dsa-academy-site/tree-traversals/index.md) studies this level-order walk properly.
- Lines 48–49: `[1, 2, 3, None, 4]`: 1's children are 2 and 3; 2's children are `None` and 4. So `t.left.right` is the node 4.

### Listing 2: Size, height, leaves and maximum by recursion

```python
class TreeNode:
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
print(size(t), height(t), count_leaves(t), tree_max(t))   # 5 2 3 5
```

- Lines 5–8: **Size.** The empty tree has 0 nodes. A non-empty tree has its root plus the nodes of two subtrees that share no nodes, so the counts add. Trust the recursive calls: they are on smaller trees.
- Lines 10–14: **Height.** The longest downward path from the root goes to whichever child has the taller subtree, plus one edge. With −1 for the empty tree, a leaf gets `1 + max(−1, −1) = 0` and a node with one child still counts the edge to it.
- Lines 16–21: **Leaves** need a second base case: a node with no children is a leaf and counts 1. Without line 19–20, the function would return `0 + 0` for a leaf and count nothing.
- Lines 23–26: **Maximum.** Return −∞ for the empty tree, so it never wins a `max`. Returning 0 would be wrong for trees whose values are all negative.
- Lines 28–30: Five nodes; the longest path 1 → 2 → 4 has 2 edges; leaves 4, 5 and 3; largest value 5. Each function makes `2n + 1 = 11` calls on this tree.

### Listing 3: Comparing two trees, mirroring, and symmetry

```python
class TreeNode:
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
print(is_symmetric(s), is_symmetric(x))            # True False
```

- Lines 5–12: **Equality** must compare structure as well as values. Three cases: both empty (equal), exactly one empty (not equal), both present (equal values and equal subtrees on the same sides). `and` stops at the first mismatch, so unequal trees often finish early.
- Lines 14–18: **Mirror.** The tuple assignment evaluates both right-hand calls first, so each subtree is mirrored before it is moved to the other side. Writing `root.left = mirror(root.right)` and then `root.right = mirror(root.left)` on two lines would mirror the already-moved subtree a second time.
- Lines 20–27: **Symmetry** asks whether the left subtree is the mirror of the right one. `mirrored(a, b)` pairs the **outer** children (`a.left` with `b.right`) and the **inner** children (`a.right` with `b.left`). `a is b` is `True` exactly when both are `None`, given that at least one is.
- Lines 29–33: `mirror(y)` swaps 2 and 3, so it no longer equals `x`. In `s`, the left 2 has a left child 3 and the right 2 has a right child 3: mirror images.

### Listing 4: A complete tree stored in an array

```python
class TreeNode:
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
print(root.left.right.val, complete_height(len(a)))   # 50 2
```

- Lines 5–12: The three index formulas. `parent` uses floor division: both children `2i + 1` and `2i + 2` map back to `i` (for example 3 → 1 and 4 → 1). Index 0 is the root and has no parent.
- Lines 14–18: Converting to linked nodes follows the formulas recursively. An index past the end, or a `None` entry, is an empty subtree. Note that this is the **array** layout (child of `i` at `2i + 1`, gaps included), which is not the same as the compact level-order lists that `build` reads: those skip the children of missing nodes.
- Lines 20–22: `n.bit_length() − 1` is `⌊log₂ n⌋` computed exactly with integers (no floating-point rounding): 6 is `110` in binary, 3 bits, height 2.
- Lines 24–30: The loop prints `10 parent None children [20, 30]`, then `20 parent 10 children [40, 50]`, `30 parent 10 children [60]`, and the leaves with no children. Index 1 (20) has its right child at index 4 (50).

### Listing 5: General trees: any number of children

```python
class Node:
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
print(count(root), height(root))          # 7 2
```

- Lines 1–4: Each node keeps a list of children. The default is `None`, replaced by a fresh list: a default of `[]` would be created once and **shared by every node** built without children ([Memory, References and Mutability](https://sanoy24.github.io/dsa-academy-site/memory-and-references/index.md)).
- Lines 6–10: The same template, with a loop over the children instead of two calls. A node with no children: `sum` of nothing is 0, so `count` is 1; `max` of nothing would raise an error, so `default=-1` plays the role of the empty tree's height and a leaf gets `1 + (−1) = 0`.
- Lines 12–15: Printing each node, then its children one level deeper, gives the familiar indented listing of a file tree. Printing the node **before** its children is called preorder ([Tree Traversals](https://sanoy24.github.io/dsa-academy-site/tree-traversals/index.md)).
- Lines 17–23: Seven nodes; the deepest are `ana`, `ben` and `bin` at depth 2. Total work is `O(n)`: each node is visited once, and the loops over children add up to the number of edges, `n − 1`.

## What it costs

| Operation | Best | Average | Worst | Space | Why |
| --- | --- | --- | --- | --- | --- |
| size, height, sum, max, leaves (recursive) | `Θ(n)` | `Θ(n)` | `Θ(n)` | `O(h)` stack | One call per node plus one per empty slot (`2n + 1` calls), each `O(1)` outside its recursive calls; the active calls form one root-to-node path. |
| is_same(a, b) | `O(1)` (roots differ) | – | `O(min(n, m))` | `O(min(h_a, h_b))` | `and` stops at the first mismatch; it never goes deeper than the smaller tree. |
| mirror / is_symmetric | – | – | `Θ(n)` / `O(n)` | `O(h)` | Mirror visits every node; symmetry stops at the first mismatched pair. |
| walk one root-to-leaf path | `O(1)` | – | `O(h)` | `O(1)` iteratively | One step per level. `h` is `⌊log₂ n⌋` for a complete tree and `n − 1` for a degenerate one. |
| build from a level-order list | – | – | `Θ(n)` | `O(n)` queue | Each entry is read once; each node is enqueued and dequeued once. The queue can hold a whole level, up to about `n/2` nodes. |
| array layout: parent / child index | – | – | `O(1)` | `n` slots (complete), up to `2ⁿ − 1` (degenerate) | Arithmetic on the index; gaps in a non-complete tree waste slots. |
| balanced check, naive (height at every node) | `O(n)` | – | `O(n²)` bound; `Θ(n log n)` on balanced trees | `O(h)` | Each node's height is recomputed once for every ancestor that is checked; a balanced tree has `O(log n)` ancestors per node. |
| balanced check, one pass returning (balanced, height) | – | – | `Θ(n)` | `O(h)` | Each node is visited once and combines two pairs in `O(1)`. |

`n` is the number of nodes and `h` the height. Space is auxiliary: the tree itself is input. For a balanced tree `O(h) = O(log n)`; for a degenerate tree it is `O(n)`, and recursive code also runs into Python's limit of about 1,000 frames.

**Theory against practice:** every node visit is a pointer dereference to an object that may be anywhere in memory, so a linked tree is several times slower per element than a list scan of the same size, even though both are `O(n)`. The array layout avoids this, which is one reason heaps use it.

## Worked examples

### Reading a tree: terminology on the running example

For the tree A(B, C), B(D, E), C(·, F), E(G, ·), list the leaves and internal nodes, give the depth and height of B, the height of the tree, and the subtree of C. Check that the number of edges is `n − 1`.

**Step 1.** **Leaves** have no children: D, F and G. **Internal nodes** have at least one: A, B, C and E. Note that C and E have only one child each, so this tree is not full.

```text
tree, children indented under their parent:
A
  B
    D *
    E
      G *
      (empty)
  C
    (empty)
    F *
* = highlighted
```

**Step 2.** **B.** Depth: one edge from the root (A → B), so 1. Height: the longest downward path is B → E → G, 2 edges.

```text
tree, children indented under their parent:
A
  B *
    D
    E *
      G *
      (empty)
  C
    (empty)
    F
* = highlighted
```

**Step 3.** **The tree's height** is the root's height: A → B → E → G, 3 edges. Equivalently, the deepest node, G, has depth 3.

**Step 4.** **The subtree of C** is C and its descendants: {C, F}. It is itself a binary tree, with root C, an empty left subtree and a right subtree {F}.

```text
tree, children indented under their parent:
A
  B
    D
    E
      G
      (empty)
  C *
    (empty)
    F *
* = highlighted
```

**Step 5.** **Edges.** Each non-root node has exactly one parent edge: B, C, D, E, F, G give 6 edges, and `n − 1 = 7 − 1 = 6`. Empty child slots: `n + 1 = 8` (two each for D, F, G; one each for C, E).

**Takeaway:** Depth counts edges from the root down; height counts edges from a node down to its deepest leaf. Name every part before writing code: most tree bugs are misread definitions.

### Tracing the recursive height

Trace `height` from listing 2 on the tree 1(2(4, 5), 3). Show the order in which calls finish and what each returns, and count the calls.

**Step 1.** **`height(1)`** cannot answer yet: it calls `height(2)`, which calls `height(4)`, which calls `height(None)` for both children. Those return −1, so `height(4)` returns `1 + max(−1, −1) = 0`.

```text
tree, children indented under their parent:
1 *
  2 *
    4 *
    5
  3
* = highlighted
```

**Step 2.** **`height(5)`** returns 0 the same way. Now `height(2)` has both answers: `1 + max(0, 0) = 1`.

```text
tree, children indented under their parent:
1
  2 *
    4
    5 *
  3
* = highlighted
```

**Step 3.** **`height(3)`** is a leaf: 0. Finally `height(1)` returns `1 + max(1, 0) = 2`.

```text
tree, children indented under their parent:
1 *
  2
    4
    5
  3 *
* = highlighted
```

**Step 4.** **Order of completion:** 4, 5, 2, 3, 1. A node finishes only after both its subtrees have finished: children before parent. This "children first" order is called **postorder**, and it is forced whenever the answer at a node depends on the answers below it.

**Step 5.** **Count.** 5 nodes and 6 empty slots: 11 calls, `2n + 1`. At the deepest moment the stack holds `height(1)`, `height(2)`, `height(4)` and one `height(None)`: 4 frames, which is `h + 2` with `h = 2`.

**Takeaway:** Trust the recursive call: assume it returns the right height for each subtree, then combine. The −1 base case is chosen so that the combine step is right for leaves too.

### Proving the counting facts, then using them

An expression tree for an arithmetic expression with only binary operators has 20 numbers. How many operators, nodes and edges does it have? How many binary trees with 5 nodes have the largest possible height, and what is the smallest possible height of a binary tree with 100 nodes?

**Step 1.** **Full tree.** Every operator has exactly two operands and every number is a leaf, so the tree is full. With `L = I + 1`, 20 numbers mean `I = 19` operators.

**Step 2.** **Nodes and edges.** `n = 19 + 20 = 39` nodes and `n − 1 = 38` edges. Check with the full-tree count: each of the 19 operators has 2 child edges, `2 × 19 = 38`.

**Step 3.** **Tallest trees with 5 nodes.** Height `n − 1 = 4` means one node per level: a chain. Each of the 4 nodes below the root is either a left or a right child of the one above, independently: `2⁴ = 16` chains.

```text
tree, children indented under their parent:
•
  •
    (empty)
    •
      (empty)
      •
        •
        (empty)
  (empty)
```

**Step 4.** **Shortest tree with 100 nodes.** Height `h` holds at most `2^(h+1) − 1` nodes: height 5 holds 63, too few; height 6 holds 127. So the minimum is 6, matching `⌊log₂ 100⌋ = 6` (since `2⁶ = 64 ≤ 100 < 128`).

**Step 5.** **Why the bound is reached.** Fill levels 0 to 5 completely (63 nodes) and put the other 37 on level 6, left to right: a complete tree of height 6. A lower height is impossible by the level-size bound, so 6 is exact.

**Takeaway:** Three facts do most of the counting: `n − 1` edges, at most `2ᵈ` nodes on level `d`, and `L = I + 1` in full trees. Height is at least `⌊log₂ n⌋` and at most `n − 1`.

### Is the tree height-balanced? From a wrong check to one pass

A tree is height-balanced if at **every** node the heights of the two subtrees differ by at most 1. Show that checking only the root is wrong, write the naive correct check, find its cost, and improve it to `O(n)`.

**Step 1.** **Counterexample to the root-only check.** Root 1 with a left chain 2 → 3 → 4 and a right chain 5 → 6 → 7. Both subtrees have height 2, so the root passes. But at node 2 the left height is 1 and the right height is −1: a difference of 2. The tree is not balanced.

```text
tree, children indented under their parent:
1
  2 *
    3
      4
      (empty)
    (empty)
  5
    (empty)
    6
      (empty)
      7
* = highlighted
```

**Step 2.** **Naive but correct:** `balanced(r) = r is None or (abs(height(r.left) − height(r.right)) ≤ 1 and balanced(r.left) and balanced(r.right))`. It applies the definition at every node, so it is correct by structural induction.

**Step 3.** **Its cost.** At each node it calls `height` on both subtrees, which visits the whole subtree. Node `v` is therefore visited once by its own check and once more for every checked ancestor. On a balanced tree every node has `O(log n)` ancestors, so the total is `Θ(n log n)`; `O(n²)` is a safe upper bound in general, since each of the `n` checks costs `O(n)`.

**Step 4.** **The waste:** `height(r.left)` computed every height inside the left subtree and threw them away, and then `balanced(r.left)` asks for them again. Return both answers from one function instead: `check(r)` returns the pair `(is_balanced, height)`.

**Step 5.** **One pass.** `check(None) = (True, −1)`. For a node: get `(bl, hl) = check(left)` and `(br, hr) = check(right)`; the node is balanced if `bl and br and abs(hl − hr) ≤ 1`, and its height is `1 + max(hl, hr)`. Each node is visited once with `O(1)` work: `Θ(n)` time, `O(h)` stack. On the counterexample, node 3 returns `(True, 1)`, node 2 returns `(False, 2)`, and the root returns `(False, 3)`.

**Step 6.** **Correctness.** By structural induction, `check` returns the correct pair for every subtree: the base case is right, and if both children's pairs are right, the node's height is right (as in listing 2) and its balance flag is exactly the definition (both subtrees balanced everywhere, and this node's difference at most 1). ∎

**Takeaway:** When a node's answer needs more than its children's answers, return more from the recursion. A pair `(answer, height)` turns a quadratic-ish check into one `O(n)` pass.

## Mistakes and edge cases

### Forgetting the `None` base case

Every tree function receives `None` at the bottom (there are `n + 1` empty slots). `root.left` on `None` raises `AttributeError`. Start every recursive tree function with `if root is None:`.

### Calling a one-child node a leaf

A leaf has **no** children. Minimum depth is the classic trap: `1 + min(depth(L), depth(R))` returns 1 for a root whose only child is on the right, because the empty left side has depth 0. The shortest root-to-**leaf** path must ignore the missing side (exercise 2).

### Edges versus nodes in "height" and "depth"

This course counts edges (leaf height 0, empty tree −1). LeetCode's "maximum depth" counts nodes (a single node has depth 1). Both are consistent on their own. Check which one the problem wants before writing the base case, and say it out loud in an interview.

### "Tree operations are O(log n)"

Only for balanced trees. A path walk is `O(h)`, and an arbitrary binary tree can have `h = n − 1`. Insert sorted keys into a plain binary search tree and you get exactly that stick ([Binary Search Trees](https://sanoy24.github.io/dsa-academy-site/binary-search-trees/index.md)).

### Mirroring with two separate assignments

`root.left = mirror(root.right)` followed by `root.right = mirror(root.left)` mirrors the subtree that was just moved, a second time, and loses the original left subtree. Use one tuple assignment, or save `root.left` in a variable first.

### Deep trees and the recursion limit

Recursion depth equals the tree's height. A degenerate tree of 5,000 nodes raises `RecursionError` in CPython (limit 1,000). For interview problems with up to `10⁴` nodes, either call `sys.setrecursionlimit` (CPython 3.12+ handles deep Python recursion safely) or use the iterative traversals of [Tree Traversals](https://sanoy24.github.io/dsa-academy-site/tree-traversals/index.md). Mention it even if you write the recursive version.

### Comparing values instead of structure

Two trees with the same values in the same order can still differ: 1 with left child 2 is not 1 with right child 2. Equality must check `None`-ness on each side, not just the values that exist.

### Recomputing subtree answers

Calling `height` inside a function that is itself called at every node (balance, diameter) silently makes the solution `O(n log n)` to `O(n²)`. If the interviewer asks for `O(n)`, return the extra quantity from the same recursion.

## Summary

- A **rooted tree**: one root, every other node has exactly one parent. So `n` nodes have exactly `n − 1` edges, and there is one path between any two nodes.
- **Depth** counts edges from the root down; **height** counts edges from a node down to its deepest leaf. Leaf height 0, empty tree −1 (edge convention). "Maximum depth" problems often count nodes instead: say which.
- A **binary tree** is empty or a root with a left and a right binary subtree. Left and right are different. `n` nodes leave `n + 1` empty child slots.
- **Shapes:** full (0 or 2 children; `L = I + 1`), perfect (`2^(h+1) − 1` nodes), complete (levels filled left to right; array layout), height-balanced (difference ≤ 1 at **every** node), degenerate (a chain).
- **Height bounds:** `⌊log₂ n⌋ ≤ h ≤ n − 1`. Path operations are `O(h)`: `O(log n)` only when balanced.
- **Representations:** linked nodes (default), array with children at `2i + 1`, `2i + 2` and parent at `⌊(i − 1)/2⌋` (complete trees, heaps), parent pointers, lists of children (general trees).
- **Recursion template:** a base case for `None` (the identity of the combine step), then combine the two subtree answers with the root. Correct by structural induction; `O(n)` time, `O(h)` stack.
- **Return what the parent needs:** when a node's answer needs more than its children's answers, return a pair (balanced, height) or record a global best (diameter). One pass beats re-measuring subtrees.
- Deep (degenerate) trees exceed Python's ~1,000-frame recursion limit; use an explicit stack or raise the limit.
- Catalan numbers count binary-tree shapes: 1, 1, 2, 5, 14, 42. [Advanced]

### Templates

#### Combine the subtree answers

```python
def solve(root):
    if root is None:
        return BASE                       # identity of combine
    left = solve(root.left)
    right = solve(root.right)
    return combine(root.val, left, right)
```

#### Return extra information (postorder)

```python
def check(node):
    if node is None:
        return True, -1                   # (answer, height)
    ok_l, hl = check(node.left)
    ok_r, hr = check(node.right)
    return ok_l and ok_r and abs(hl - hr) <= 1, 1 + max(hl, hr)
```

#### Return one thing, record another

```python
def solve(root):
    best = 0
    def height(node):
        nonlocal best
        if node is None:
            return -1
        hl, hr = height(node.left), height(node.right)
        best = max(best, hl + hr + 2)     # the answer whose top is node
        return 1 + max(hl, hr)
    height(root)
    return best
```

#### Walk two trees together

```python
def same(a, b):
    if a is None or b is None:
        return a is b
    return a.val == b.val and same(a.left, b.left) and same(a.right, b.right)
```

## Practice problems

### Count the nodes

- Level: beginner
- Patterns: Tree DFS/BFS
- On the page: https://sanoy24.github.io/dsa-academy-site/trees/#pr-trees-count-nodes

Given the root of a binary tree, return the number of nodes. The empty tree (`None`) has 0.

#### Examples

```text
root = [1, 2, 3, None, 4]
=> 4

root = []
=> 0

root = [7]
=> 1
```

#### Constraints

- `0 ≤ n ≤ 10⁴`
- height ≤ 900, so plain recursion is safe in Python

#### Hints

1. What is the answer for `None`?
2. The nodes of a tree are its root plus the nodes of its left subtree plus the nodes of its right subtree.
3. Return `1 + count(root.left) + count(root.right)`.

#### Brute force

Collect every value into a list with a recursive walk, then take its length.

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

def count_nodes(root):
    values = []

    def collect(node):
        if node is not None:
            values.append(node.val)
            collect(node.left)
            collect(node.right)

    collect(root)
    return len(values)
```

Time: `O(n)`. Space: `O(n)` for the list, plus `O(h)` stack.

#### Optimized solution

Count directly: 0 for the empty tree, otherwise 1 plus the counts of the two subtrees.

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

def count_nodes(root):
    if root is None:
        return 0
    return 1 + count_nodes(root.left) + count_nodes(root.right)
```

Time: `O(n)`. Space: `O(h)` stack.

#### Why it works

Structural induction. The empty tree has 0 nodes. A non-empty tree consists of its root and the nodes of its two subtrees; the subtrees share no nodes, and by the inductive hypothesis the recursive calls count them correctly, so the sum is right. There are `2n + 1` calls, each `O(1)`. The brute force is also correct but stores `n` values only to count them.

### Maximum depth of a binary tree

- Level: easy
- Patterns: Tree DFS/BFS
- On the page: https://sanoy24.github.io/dsa-academy-site/trees/#pr-trees-max-depth

Return the **maximum depth** of a binary tree: the number of **nodes** on the longest path from the root down to a leaf. The empty tree has depth 0. (This counts nodes, so it is the height in edges plus one.)

#### Examples

```text
root = [3, 9, 20, None, None, 15, 7]
=> 3

root = [1, None, 2]
=> 2

root = []
=> 0
```

- The longest paths are 3 → 20 → 15 and 3 → 20 → 7.

#### Constraints

- `0 ≤ n ≤ 10⁴`
- height ≤ 900

#### Hints

1. What is the depth of the empty tree in this problem's convention?
2. The longest path from the root continues into whichever subtree is deeper.
3. Return `1 + max(depth(left), depth(right))`, with 0 for `None`.

#### Brute force

Generate every root-to-leaf path as a list of values and return the length of the longest.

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
    return max((len(p) for p in paths), default=0)
```

Time: `O(n · h)`: each node copies a path of length up to `h`. Space: `O(n · h)` for the stored paths.

#### Optimized solution

Recursive height in nodes: 0 for None, otherwise 1 plus the larger of the two subtree depths.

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

def max_depth(root):
    if root is None:
        return 0
    return 1 + max(max_depth(root.left), max_depth(root.right))
```

Time: `O(n)`. Space: `O(h)` stack.

#### Why it works

A longest root-to-leaf path starts at the root and continues as a longest path in one of the two subtrees (any other choice is no longer). By induction the calls return the subtree depths, and the root adds one node. With 0 for the empty tree, a leaf gets `1 + max(0, 0) = 1`, matching the node-counting convention. The brute force is correct but stores every path; the optimized version keeps only one number per active call.

### Invert a binary tree

- Level: easy
- Patterns: Tree DFS/BFS
- On the page: https://sanoy24.github.io/dsa-academy-site/trees/#pr-trees-invert

Invert a binary tree: swap the left and right children of **every** node, so the tree becomes its mirror image. Return the root. Modify the tree in place.

#### Examples

```text
root = [4, 2, 7, 1, 3, 6, 9]
=> [4, 7, 2, 9, 6, 3, 1]

root = [2, 1, 3]
=> [2, 3, 1]

root = []
=> []
```

#### Constraints

- `0 ≤ n ≤ 100`

#### Hints

1. Swapping only the root's two children is not enough: what about the nodes below?
2. Inverting a tree means: invert both subtrees, then swap them.
3. Use one tuple assignment so both subtrees are inverted before they are moved.

#### Brute force

Build a new mirrored copy of the tree (new nodes, right and left swapped), leaving the original untouched.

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

def invert_tree(root):
    if root is None:
        return None
    return TreeNode(root.val, invert_tree(root.right), invert_tree(root.left))
```

Time: `O(n)`. Space: `O(n)` new nodes, plus `O(h)` stack.

#### Optimized solution

In place: invert the two subtrees recursively and swap them with one tuple assignment.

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

def invert_tree(root):
    if root is not None:
        root.left, root.right = invert_tree(root.right), invert_tree(root.left)
    return root
```

Time: `O(n)`. Space: `O(h)` stack.

#### Why it works

The mirror of a tree with root `r` is `r` with the mirror of the **right** subtree on the left and the mirror of the **left** subtree on the right. The recursive calls produce those two mirrors (induction), and the tuple assignment evaluates both before assigning, so neither is lost or mirrored twice. Every node is visited once.

### Balanced binary tree

- Level: medium
- Patterns: Tree DFS/BFS, Tree DP
- On the page: https://sanoy24.github.io/dsa-academy-site/trees/#pr-trees-balanced

Return `True` if the binary tree is **height-balanced**: at every node, the heights of the left and right subtrees differ by at most 1. Aim for `O(n)`.

#### Examples

```text
root = [3, 9, 20, None, None, 15, 7]
=> True

root = [1, 2, 2, 3, 3, None, None, 4, 4]
=> False

root = []
=> True
```

- At the root, the left subtree has height 2 and the right subtree height 0.

#### Constraints

- `0 ≤ n ≤ 5000`
- height ≤ 900

#### Hints

1. Checking only the root is wrong: find a tree whose root is balanced but which is not.
2. The definition at a node needs the two subtrees' heights and whether each subtree is balanced.
3. Computing heights separately at every node repeats work. Return `(balanced, height)` from one recursive function.

#### Brute force

Apply the definition at every node, computing both subtree heights from scratch each time.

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

def height(node):
    if node is None:
        return -1
    return 1 + max(height(node.left), height(node.right))

def is_balanced(root):
    if root is None:
        return True
    return (abs(height(root.left) - height(root.right)) <= 1
            and is_balanced(root.left)
            and is_balanced(root.right))
```

Time: `Θ(n log n)` on balanced trees; `O(n²)` bound. Space: `O(h)`.

#### Optimized solution

One postorder pass that returns (balanced, height) for each subtree.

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

def is_balanced(root):
    def check(node):
        """(is the subtree balanced?, its height in edges)"""
        if node is None:
            return True, -1
        left_ok, hl = check(node.left)
        right_ok, hr = check(node.right)
        ok = left_ok and right_ok and abs(hl - hr) <= 1
        return ok, 1 + max(hl, hr)

    return check(root)[0]
```

Time: `Θ(n)`. Space: `O(h)` stack.

#### Why it works

By structural induction, `check` returns the correct pair for every subtree. The empty tree is balanced with height −1. For a node, if the children's pairs are correct, then `1 + max(hl, hr)` is its height, and `ok` is exactly the definition: both subtrees are balanced at all of their nodes, and this node's difference is at most 1. Each node is visited once and does `O(1)` work. (Worked example 4 traces it and shows why the root-only check fails.)

### Count the nodes of a complete tree in less than O(n)

- Level: hard
- Patterns: Divide and conquer, Binary search
- On the page: https://sanoy24.github.io/dsa-academy-site/trees/#pr-trees-count-complete

The tree is **complete**: every level is full except possibly the last, whose nodes are as far left as possible. Return the number of nodes in **less than** `O(n)` time.

#### Examples

```text
root = [1, 2, 3, 4, 5, 6]
=> 6

root = []
=> 0

root = [1]
=> 1
```

#### Constraints

- `0 ≤ n ≤ 5 × 10⁴`
- the tree is complete

#### Hints

1. If a complete tree is also **perfect** with `d` levels, how many nodes does it have, without visiting them?
2. You can tell whether a complete subtree is perfect by comparing the length of its leftmost path with the length of its rightmost path.
3. If the two lengths differ, recurse on both children. Show that one of the two children is always perfect, so one recursive call stops immediately.

#### Brute force

Ignore completeness and count every node recursively.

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

def count_nodes(root):
    if root is None:
        return 0
    return 1 + count_nodes(root.left) + count_nodes(root.right)
```

Time: `Θ(n)`. Space: `O(log n)` (a complete tree is shallow).

#### Optimized solution

Compare the leftmost and rightmost path lengths. Equal: the subtree is perfect, 2^d − 1 nodes. Different: 1 plus the counts of the two children, one of which is perfect.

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
    return 1 + count_nodes(root.left) + count_nodes(root.right)
```

Time: `O(log² n)`. Space: `O(log n)`.

#### Why it works

**Perfect test.** In a complete tree, the leftmost path reaches the last level (it is filled from the left), and the rightmost path reaches the last level only if the last level is full. So the two lengths are equal exactly when the tree is perfect, and a perfect tree with `d` levels has `2ᵈ − 1` nodes.

**One child is always perfect.** Both children of a complete tree are complete. If the last level ends in the left half, the right child is perfect (one level shorter); if it reaches into the right half, the left child is perfect. So of the two recursive calls, one returns after its two path walks, and only the other recurses further.

**Cost.** Each level of the recursion does `O(log n)` work (two path walks plus one call that stops immediately) and moves one level down, and there are `O(log n)` levels: `O(log² n)`. For `n = 5 × 10⁴` that is about `16² = 256` steps instead of 50,000.

### Diameter of a binary tree

- Level: interview
- Patterns: Tree DFS/BFS, Tree DP
- On the page: https://sanoy24.github.io/dsa-academy-site/trees/#pr-trees-diameter

The **diameter** of a binary tree is the number of **edges** on the longest path between any two nodes. The path may or may not pass through the root. Return the diameter in `O(n)`.

#### Examples

```text
root = [1, 2, 3, 4, 5]
=> 3

root = [1, 2]
=> 1

root = [1]
=> 0
```

- The path 4 → 2 → 1 → 3 (or 5 → 2 → 1 → 3) has 3 edges.

#### Constraints

- `1 ≤ n ≤ 10⁴`
- height ≤ 900

#### Hints

1. Every path has a single highest node. If you fix that highest node, what does the longest path through it look like?
2. It goes down into the left subtree as far as possible and down into the right subtree as far as possible: `height(L) + height(R) + 2` edges, with height −1 for an empty side.
3. Compute heights in one postorder pass and update a running best at each node, instead of calling `height` separately at every node.

#### Brute force

At every node, compute both subtree heights from scratch and form the longest path through that node; take the maximum over all nodes.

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

def height(node):
    if node is None:
        return -1
    return 1 + max(height(node.left), height(node.right))

def diameter(root):
    if root is None:
        return 0
    through_root = height(root.left) + height(root.right) + 2
    return max(through_root, diameter(root.left), diameter(root.right))
```

Time: `O(n²)` worst (a degenerate tree), `Θ(n log n)` balanced. Space: `O(h)`.

#### Optimized solution

One postorder pass: each call returns its height and updates the best path through the current node.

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
    return best
```

Time: `Θ(n)`. Space: `O(h)` stack.

#### Why it works

**Every path has a top.** Any path in a tree rises to one highest node `v` and then descends (it cannot go up twice, because each node has one parent). The part below `v` on each side is a downward path into one subtree, so the longest path with top `v` uses the longest downward path on each side: `(hl + 1) + (hr + 1)` edges, where an empty side contributes `−1 + 1 = 0`.

**One pass.** `height` returns correct heights by the usual induction, and it visits every node, so `best` is the maximum over all possible tops: exactly the diameter. Each node does `O(1)` work. The brute force is correct but calls `height` from every node, re-visiting each node once per ancestor: `Θ(n²)` on a stick.

**Interview note:** the function **returns** one quantity (height, which the parent needs) but **records** another (diameter, which the parent cannot use directly). Separating "what I return" from "what I record" is the core of [Tree DP](https://sanoy24.github.io/dsa-academy-site/tree-dp/index.md) and of the hard path-sum problems that follow.

Next chapter: [Tree Traversals](https://sanoy24.github.io/dsa-academy-site/tree-traversals/index.md)
