---
title: "Balanced Trees and AVL Rotations"
description: "Why balance matters, the four AVL insertion cases, rotations, deletion and the height bound, with diagrams and Python. 5 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/avl-trees/
chapter: 24
part: "Data Structures"
label: Advanced/Optional
prerequisites: ["binary-search-trees","analyzing-recursion"]
updated: 2026-12-24
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Balanced Trees and AVL Rotations

Why height matters and how rotations restore balance.

Chapter 24 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Explain why a binary search tree is only as fast as it is short, and what it means for a family of trees to be **balanced** (height `O(log n)` in the worst case).
- State the AVL invariant (at every node the two subtree heights differ by at most 1) and prove that it forces height below `1.441 log₂(n + 1)`, using the Fibonacci-like recurrence for the sparsest AVL tree.
- Perform left and right rotations, prove that a rotation preserves the inorder sequence (so the BST invariant), and state exactly which heights it changes.
- Recognise the four imbalance cases (LL, RR, LR, RL), fix each with one single or double rotation, and prove that after an insertion one fix restores the whole tree.
- Delete from an AVL tree, explain why deletion may need a rotation at every level, and handle the balance-factor-0 case that insertion never produces.
- Compare AVL trees with red-black trees, B-trees, treaps and Python's practical options, and decide when writing a balanced tree is worth it.

**Builds on:**

- [Binary Search Trees](https://sanoy24.github.io/dsa-academy-site/binary-search-trees/index.md): You need the BST invariant and its inorder characterisation, search, insert and the three deletion cases (with the inorder successor), and the fact that every operation costs `O(h)` while `h` can reach `n − 1` for sorted input.
- [Analyzing Recursion: Recurrences and the Master Theorem](https://sanoy24.github.io/dsa-academy-site/analyzing-recursion/index.md): You need to set up and solve a recurrence by unrolling and induction. The height bound comes from `N(h) = N(h − 1) + N(h − 2) + 1`, a Fibonacci-like recurrence whose solution grows like `φʰ` with `φ ≈ 1.618`.

## Introduction

The last chapter ended with a warning: a plain BST built from sorted keys is a linked list. Inserting 20,000 increasing keys into one took **12.7 seconds** on CPython 3.13 and produced a tree of height 19,999, so every later search walked the whole list. Sorted input is not rare. Timestamps, auto-increment IDs, log lines and sorted files all arrive in order.

Think of a bookshelf where you always add each new book at the right end of the shelf that it belongs after. If books arrive in alphabetical order, one shelf grows forever and the rest stay empty. A careful librarian notices when one side gets too long and **shifts a few books** between neighbouring shelves. That costs a little on each arrival but keeps every shelf short.

A **self-balancing** BST does the same. After every insert or delete it checks a cheap local rule about shape and, when the rule is broken, repairs it with a **rotation**: a constant-time rearrangement of two or three nodes that keeps the keys in order. The AVL tree (Adelson-Velsky and Landis, 1962, the first such scheme) uses the rule "the two subtrees of every node differ in height by at most one". The same 20,000 sorted keys go into an AVL tree in about a quarter of a second, with height 14, the minimum possible.

**Predict:** An AVL tree may be lopsided by one level at every node. With that freedom, can its height still grow like `n`, or is it always `O(log n)`? Guess the largest possible height (in edges) of an AVL tree with 12 nodes.

**Answer:** 4. **4.** A perfectly balanced tree on 12 nodes has height 3. The sparsest AVL tree of height 4 needs exactly 12 nodes (it is drawn in the deep dive), and height 5 needs 20. Being "off by at most one" at every node only stretches the height by a constant factor, about 1.44, never to linear.

## Why balance, and what "balanced" means

Every BST operation (search, insert, delete, floor, successor) walks one root-to-leaf path, so it costs `Θ(h)` where `h` is the height. The height of `n` keys lies between `⌊log₂ n⌋` (as full as possible) and `n − 1` (a chain), and a plain BST lets the insertion order choose. The goal of balancing is to take that choice away.

A family of trees is **balanced** if every tree in it with `n` nodes has height `O(log n)`, that is, at most `c · log₂ n` for a fixed constant `c`. Being perfectly full (`c = 1`) is too expensive to maintain: keeping the minimum height after every insertion can force rebuilding large parts of the tree. Every practical scheme accepts a constant `c > 1` in exchange for cheap repairs.

All of these are binary search trees (or a generalisation) with an extra rule about shape. Search, floor, ceiling, range queries and inorder traversal are exactly the BST algorithms; only insert and delete change.

| Scheme | Shape rule | Height bound | Repair |
| --- | --- | --- | --- |
| **AVL tree** (this chapter) | subtree heights differ by ≤ 1 at every node | `< 1.441 log₂(n + 1)` | rotations on the path from the change to the root |
| **Red-black tree** ([next chapter](https://sanoy24.github.io/dsa-academy-site/red-black-trees/index.md)) | colour rules; no path more than twice as long as another | `≤ 2 log₂(n + 1)` | recolouring plus at most 2 (insert) or 3 (delete) rotations |
| **B-tree** (databases, file systems) | many keys per node, all leaves at the same depth | `O(log_b n)` for node size `b` | split or merge nodes |
| **Treap**, **skip list** | random priorities or random levels | `O(log n)` **expected** | rotations or pointer updates |
| **Scapegoat tree** | height within a constant of `log n` | `O(log n)` | occasionally rebuild a whole subtree; `O(log n)` amortized |

Because a balanced tree **is** a BST, everything from [Binary Search Trees](https://sanoy24.github.io/dsa-academy-site/binary-search-trees/index.md) carries over: the invariant, the inorder characterisation, search, the ordered queries and their proofs. This chapter adds one tool (the rotation) and one rule (the AVL condition), and shows that together they keep `h = O(log n)` in the worst case, not just on average.

## Rotations: rearranging without breaking order

A **right rotation** at a node `y` with left child `x` lifts `x` into `y`'s place. `y` becomes `x`'s right child, and `x`'s old right subtree `T2` becomes `y`'s new left subtree. A **left rotation** at `x` is the exact inverse. Three pointers change; nothing else in the tree is touched.

```text
tree, children indented under their parent:
y *
  x *
    T1
    T2
  T3
* = highlighted
```

Before a right rotation at y. T1, T2 and T3 are whole subtrees (possibly empty). Inorder: T1, x, T2, y, T3.

```text
tree, children indented under their parent:
x *
  T1
  y *
    T2
    T3
* = highlighted
```

After it: x is the subtree root. Inorder is still T1, x, T2, y, T3. A left rotation at x turns this picture back into the previous one.

> **A rotation preserves the BST invariant**
>
> Before the rotation the inorder of the subtree is `T1, x, T2, y, T3`: `x` is `y`'s left child, so `x`'s subtree comes before `y`, and inside it `T1` comes before `x` and `T2` after. After the rotation, `x` is the root with left subtree `T1` and right subtree `y(T2, T3)`, whose inorder is `T2, y, T3`. So the whole inorder is again `T1, x, T2, y, T3`, the same sequence. A binary tree is a BST exactly when its inorder is strictly increasing ([Binary Search Trees](https://sanoy24.github.io/dsa-academy-site/binary-search-trees/index.md)), so the rotated subtree is a BST. Its set of keys is unchanged, so its position under its parent remains correct. ∎

**What a rotation does to heights.** Only `x` and `y` change children, so only their heights can change, and nodes inside `T1`, `T2`, `T3` keep theirs. After a right rotation, `T1` moves **up** one level, `T3` moves **down** one level, and `T2` stays at the same depth (it moved from under `x` to under `y`, both one level below the subtree root). That is the whole trick: a rotation transfers one level of height from one side to the other.

In code, `y`'s height must be recomputed **before** `x`'s, because after the rotation `y` is `x`'s child and `x`'s height depends on it. Each rotation is `O(1)` time and `O(1)` space.

## The AVL invariant and the height bound

*Advanced/Optional*

Heights in this course are counted in **edges**: a leaf has height 0 and the empty tree `−1`. The **balance factor** of a node is `bf = height(left) − height(right)`. An **AVL tree** is a BST in which every node has `bf ∈ {−1, 0, +1}`. Each node stores its height (an integer), so a balance factor is computed in `O(1)`.

> **AVL does not mean complete or perfect**
>
> The rule is local: the two subtrees of each node may differ by one level. Leaves can therefore sit at many different depths. In the tree below, the shallowest leaf (12) is at depth 2 and the deepest (1) at depth 4, yet every node satisfies the rule.

```text
tree, children indented under their parent:
8
  5
    3
      2
        1
        (empty)
      4
    7
      6
      (empty)
  11
    10
      9
      (empty)
    12
```

A Fibonacci tree: the sparsest AVL tree of height 4. Each node's left subtree is the sparsest tree of height one less, and its right subtree the sparsest of height two less. Its 12 nodes are the fewest any AVL tree of height 4 can have.

**How tall can an AVL tree be?** Turn the question around: what is the **fewest** nodes `N(h)` an AVL tree of height `h` can have? `N(−1) = 0` and `N(0) = 1`. For `h ≥ 1` the root has a subtree of height `h − 1` (otherwise the height would not be `h`), and the other subtree must have height at least `h − 2` by the AVL rule. To use as few nodes as possible, take height exactly `h − 2` on the other side, and make both subtrees as sparse as possible. So

```text
N(h) = N(h − 1) + N(h − 2) + 1,   N(−1) = 0,  N(0) = 1
```

Values: 1, 2, 4, 7, 12, 20, 33, 54 for h = 0 … 7.

Compare with the Fibonacci numbers `F(1) = F(2) = 1`, `F(k) = F(k − 1) + F(k − 2)`: 1, 1, 2, 3, 5, 8, 13, 21, 34, 55. Adding 1 to both sides, `N(h) + 1 = (N(h − 1) + 1) + (N(h − 2) + 1)`, so `N(h) + 1` obeys the Fibonacci recurrence with `N(−1) + 1 = 1 = F(2)` and `N(0) + 1 = 2 = F(3)`. Hence `N(h) = F(h + 3) − 1` (check: `N(4) = F(7) − 1 = 12`).

> **An AVL tree with n nodes has height below 1.441 log₂(n + 1)**
>
> **Step 1: `F(k) ≥ φᵏ⁻²` for `k ≥ 1`**, where `φ = (1 + √5)/2 ≈ 1.618` satisfies `φ² = φ + 1`. Base cases: `F(1) = 1 ≥ φ⁻¹ ≈ 0.618` and `F(2) = 1 ≥ φ⁰ = 1`. Step: `F(k) = F(k − 1) + F(k − 2) ≥ φᵏ⁻³ + φᵏ⁻⁴ = φᵏ⁻⁴(φ + 1) = φᵏ⁻⁴ · φ² = φᵏ⁻²`.
>
> **Step 2.** An AVL tree of height `h` with `n` nodes has `n ≥ N(h) = F(h + 3) − 1 ≥ φʰ⁺¹ − 1`. So `φʰ⁺¹ ≤ n + 1`, and taking logarithms base `φ`:
>
> ```text
> h ≤ log_φ(n + 1) − 1 = log₂(n + 1) / log₂ φ − 1 ≈ 1.4404 · log₂(n + 1) − 1
> ```
>
> So `h = O(log n)`, and every BST operation on an AVL tree costs `O(log n)` in the **worst** case. The constant 1.44 means an AVL tree is at most about 44% taller than the best possible tree on the same keys. ∎

**Measured** (CPython 3.13, listing 2): inserting `10³, 10⁴, 10⁵, 10⁶` keys in **sorted** order gave heights 9, 13, 16, 19, which equal the minimum `⌊log₂ n⌋`. Inserting them in **random** order gave 11, 15, 19, 23, against the worst-case bound 13.4, 18.1, 22.9, 27.7. In practice AVL trees sit much closer to the minimum than the bound allows.

## Insertion: four cases, one fix

*Advanced/Optional*

Insert exactly as in a plain BST: walk down and attach a new leaf. Only the heights of nodes on the path from the new leaf back up to the root can change, so only those nodes can become unbalanced. The recursive insert returns along exactly that path, so at each node on the way back it (1) recomputes the node's height from its children and (2) if `|bf| = 2`, repairs the node with rotations.

Let `z` be the **lowest** node that is now unbalanced, and suppose its left side is too tall (`bf(z) = +2`; the right side is the mirror image). Let `x` be `z`'s left child. The new key went into `x`'s subtree, either into `x`'s left subtree or its right subtree. That gives the four cases, named by the two steps from `z` toward the new key:

A rotation on a straight line moves the middle node to the top. A bend must be straightened first, because a single rotation on a bend just produces the mirror-image bend.

| Case | Shape at z | Fix |
| --- | --- | --- |
| **LL** | `bf(z) = +2`, `bf(x) = +1`: a straight line leaning left | one **right** rotation at `z` |
| **LR** | `bf(z) = +2`, `bf(x) = −1`: a bend (left, then right) | left rotation at `x` (turns it into LL), then right rotation at `z` |
| **RR** | `bf(z) = −2`, `bf(x) = −1` where `x` is the right child | one **left** rotation at `z` |
| **RL** | `bf(z) = −2`, `bf(x) = +1` | right rotation at `x`, then left rotation at `z` |

```text
tree, children indented under their parent:
3 *
  1 *
    (empty)
    2 *
  (empty)
* = highlighted
```

The LR case: insert 3, 1, 2. Node 3 has `bf = +2` and its left child 1 has `bf = −1`. A right rotation at 3 alone would give 1(·, 3(2, ·)), still unbalanced. First rotate left at 1, giving 3(2(1, ·), ·), then right at 3, giving 2(1, 3).

> **After an insertion, one fix at the lowest unbalanced node repairs the whole tree**
>
> **LL.** Before the insertion `z` was balanced and the insertion raised `x`'s height by one, making `bf(z) = +2`. So before the insertion, for some `h`: `x` had height `h + 1`, `z`'s right subtree `C` had height `h`, and `z` had height `h + 2`. The new key went into `x`'s left subtree `A`, which now has height `h + 1`, while `x`'s right subtree `B` has height `h` (if `B` also had height `h + 1`, `x`'s height would not have grown; and `bf(x) = +1` in this case). After the right rotation at `z`: `z` has children `B` and `C`, both of height `h`, so `z` has height `h + 1` and `bf = 0`; `x` has children `A` (height `h + 1`) and `z` (height `h + 1`), so `x` has height `h + 2` and `bf = 0`.
>
> **LR.** Now the new key went into `x`'s right subtree, rooted at `w`, which now has height `h + 1`, while `x`'s left subtree `A` has height `h`. `w`'s two subtrees `B` and `B′` have heights `h` and `h − 1` in some order (or `w` is the new leaf itself, when `h = −1`). After the double rotation, `w` is the root with children `x(A, B)` and `z(B′, C)`. Both children have height `h + 1`, because each has one subtree of height `h` (`A`, respectively `C`) and one of height `h` or `h − 1`; so `w` has height `h + 2` and every one of the three nodes is balanced.
>
> **Conclusion.** In both cases the repaired subtree has height `h + 2`, **exactly its height before the insertion**. Every ancestor of `z` therefore sees the same child heights it saw before the insertion, and it was balanced then, so it is balanced now. The mirror cases are symmetric. So an insertion needs at most **one** single or double rotation, `O(1)` work, on top of the `O(log n)` walk. ∎

The recursive code does not need to know which node is "lowest": it simply calls `rebalance` at every node on the way up. Below `z` nothing is unbalanced, and above `z` the heights are back to normal, so `rebalance` only rotates once. Recomputing heights on the way up is still `O(log n)` in total.

> **Why the child's balance factor is never 0 here**
>
> If `z` became unbalanced, `x`'s height grew, which means the insertion made one of `x`'s subtrees strictly taller than the other: `bf(x) = ±1`, never 0. Deletion is different (next section), and the code must treat `bf(x) = 0` as the **single** rotation case.

## Deletion: the fix can cascade

*Advanced/Optional*

Delete as in a plain BST: a leaf is removed, a node with one child is spliced out, and a node with two children receives its inorder successor's key, after which the successor is removed from the right subtree. Then, exactly as for insertion, walk back up the path to the root, recomputing heights and calling `rebalance` at every node.

Removing a node from `z`'s right subtree can make `bf(z) = +2`. Let `x` be `z`'s left child, the taller side. There are now **three** possibilities for `bf(x)`, because the deletion happened on the other side and `x` can be perfectly balanced:

- `bf(x) = +1`: right rotation at `z` (LL). The subtree's height **drops by one**.
- `bf(x) = −1`: double rotation (LR). The height **drops by one**.
- `bf(x) = 0`: **single** right rotation at `z`. The subtree keeps its height, and `x` ends with `bf = −1`. Choosing the double rotation here would be wrong: it can leave a node with `|bf| = 2`.

When the repaired subtree is one level shorter than it was before the deletion, its parent may now be unbalanced too. So deletion cannot stop after one fix: in the worst case there is a rotation at every level, `Θ(log n)` rotations. Each is `O(1)`, so the total is still `O(log n)`.

```text
tree, children indented under their parent:
8 *
  5
    3
      2
        1
        (empty)
      4
    7
      6
      (empty)
  11 *
    10
      9
      (empty)
    12 *
* = highlighted
```

Deleting 12 from the Fibonacci tree: 11 becomes unbalanced (bf +2), a right rotation there makes its subtree one level shorter, which in turn unbalances the root 8. Worked example 4 traces it.

**Measured:** deleting all `10⁵` keys of a random AVL tree in random order performed 37,656 single-rotation steps in total, about 0.38 per deletion (a double rotation counts as two). Insertions in random order performed about 0.70 rotation steps each. The cascades are real but rare.

## AVL or something else?

*Advanced/Optional*

|  | AVL tree | Red-black tree | Sorted list + `bisect` (Python) |
| --- | --- | --- | --- |
| worst-case height | `< 1.441 log₂(n + 1)` | `≤ 2 log₂(n + 1)` | n/a (binary search: `⌈log₂(n + 1)⌉` probes) |
| search | `O(log n)`, the shortest of the trees | `O(log n)` | `O(log n)`, cache-friendly |
| insert / delete | `O(log n)`; ≤ 1 fix per insert, up to `O(log n)` rotations per delete | `O(log n)`; ≤ 2 rotations per insert, ≤ 3 per delete | `O(n)` shifting (a fast `memmove`) |
| extra memory per node | one small integer (height, or a 2-bit balance factor) | one bit (colour) | none |
| typical use | read-heavy ordered data, in-memory indexes | library maps: C++ `std::map`, Java `TreeMap`, Linux kernel | Python code up to roughly `10⁵` keys |

AVL trees are stricter, so they are shorter and searches are slightly faster; red-black trees tolerate more imbalance, so updates do fewer rotations and the bound on rotations per update is constant. Both give `O(log n)` for everything. The next chapter covers red-black trees.

**In Python practice** the constant factors dominate. Searching `10⁵` keys in an AVL tree of `10⁶` keys took 0.67 s; `bisect` on a sorted list of the same keys took 0.17 s. But inserting with `bisect.insort` costs `O(n)` each: `10⁵` random insertions took 0.77 s, and `10⁶` took **188 s**, while `10⁶` AVL insertions took about 10–20 s. The third-party `sortedcontainers.SortedList` (a list of sorted lists) is the usual answer for large dynamic ordered data in Python. In interviews, say "a balanced BST such as a red-black tree (Java `TreeMap`, C++ `std::map`) gives `O(log n)`" and write one only if asked.

> **What interviewers expect**
>
> Knowing that self-balancing trees exist, that they guarantee `O(log n)` worst case, and what a rotation is: **essential**. Drawing a rotation and naming the four cases: common at senior levels. Writing full AVL delete from memory: rare. "Balanced Binary Tree" (check the AVL condition) and "Balance a BST" are the standard coding questions, both in the practice set.

## Augmented AVL trees: order statistics in O(log n)

*Advanced/Optional*

The previous chapter stored subtree **sizes** in BST nodes to answer "k-th smallest" and "how many keys are less than x" in `O(h)`. In an AVL tree `h = O(log n)`, so both become `O(log n)` worst case. The one new obligation: a rotation changes the subtrees of `x` and `y`, so it must recompute their sizes too, in the same order as heights (`y` first, then `x`). Any field computed from a node's own data and its children's fields (size, height, sum of keys, maximum endpoint in an interval tree) can be maintained this way.

The interview problem "count of smaller numbers after self" uses exactly this: insert the numbers from right to left into a size-augmented AVL tree and, before each insertion, ask for the rank of the number. That gives `O(n log n)` in the worst case, where a plain BST degrades to `O(n²)` on sorted input.

## See it

```text
tree, children indented under their parent:
y *
  x *
    T1
    T2
  T3
* = highlighted
```

Right rotation, before: y with left child x.

```text
tree, children indented under their parent:
x *
  T1
  y *
    T2
    T3
* = highlighted
```

Right rotation, after: x on top. T1 rose a level, T3 sank a level, T2 changed parent but not depth. Inorder unchanged.

```text
tree, children indented under their parent:
30
  20
    10
    25
  40
    (empty)
    50
```

Inserting 10, 20, 30, 40, 50, 25 into an empty AVL tree ends here (worked example 3): two single rotations and one double rotation along the way, height 2.

```text
tree, children indented under their parent:
8
  5
    3
      2
        1
        (empty)
      4
    7
      6
      (empty)
  11
    10
      9
      (empty)
    12
```

The sparsest AVL tree of height 4: `N(4) = 12` nodes. The counts 1, 2, 4, 7, 12, 20, … are Fibonacci numbers minus one, which is where the `1.44 log₂ n` bound comes from.

## The code

### Listing 1: Heights, balance factors and rotations

```python
class Node:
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
print(inorder(root), root.key, root.height)  # [1, 2, 3] 2 1
```

- Lines 1–6: Each node stores its own **height** so that balance factors cost `O(1)`. A new node is a leaf, height 0.
- Lines 8–15: `height` maps the empty tree to `−1`, so a leaf's height is `1 + max(−1, −1) = 0`. `update` recomputes a node from its children (which must already be correct). `balance` is left height minus right height.
- Lines 17–24: **Right rotation.** `x` is lifted; its right subtree (T2) is handed to `y` as `y`'s new left subtree; `y` becomes `x`'s right child. Three pointer assignments, then heights: `y` first because it is now `x`'s child.
- Lines 26–33: **Left rotation** is the mirror image: swap every `left` and `right`. Rotating left at `x` undoes a right rotation that produced `x`.
- Lines 35–36: Inorder as a list, to check that a rotation keeps the order.
- Lines 38–44: The chain 1 → 2 → 3 has height 2 and balance `−2` at the root (an RR shape). One left rotation at 1 makes 2 the root with children 1 and 3: height 1, inorder still `[1, 2, 3]`. The caller must use the returned node as the new root.

### Listing 2: AVL insertion with rebalancing

```python
class Node:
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
    return y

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
print(shape(root), root.height)   # (4, (2, 1, 3), (6, 5, 7)) 2
```

- Lines 1–29: The node, `height`, `update`, `balance` and the two rotations from listing 1 (repeated so this listing runs on its own).
- Lines 31–35: `rebalance` first refreshes the node's height from its children, which the recursive calls below have already fixed.
- Lines 36–39: **Left too tall** (`bf = +2`). If the left child leans right (`bf < 0`) it is a bend (LR): rotate left at the child, which turns it into a straight LL line, and **reattach** the result as `node.left`. Then one right rotation at `node` puts the middle key on top.
- Lines 40–44: **Right too tall**: the mirror image (RL, then RR). Note the strict comparisons `< 0` and `> 0`: a child with `bf = 0` (possible only after deletion) must get the **single** rotation.
- Lines 46–55: Plain BST insertion, then `rebalance` on the way back up. Every node on the path is refreshed, so stored heights stay correct, and the first unbalanced node met (the lowest) is repaired. Duplicates return early: nothing changed below, so nothing needs fixing.
- Lines 57–63: A compact picture of the shape for printing and tests.
- Lines 65–68: Inserting 1 … 7 in sorted order, the worst case for a plain BST, gives the **perfect** tree of height 2. Rotations happen at 3 (left at 1), 5 (left at 3), 6 (left at 2) and 7 (left at 5).

### Listing 3: AVL deletion

```python
class Node:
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
print(root.key, root.height, keys(root) == list(range(1, 12)))   # 5 3 True
```

- Lines 1–53: Node, rotations, `rebalance` and `insert` as in listing 2.
- Lines 55–62: Walk down as in BST search. A missing key reaches `None` and nothing changes; the `rebalance` calls on the way back are then harmless.
- Lines 63–67: **Zero or one child:** return the other child (possibly `None`) so the parent links past this node. The returned subtree was already a valid AVL tree.
- Lines 68–72: **Two children:** copy in the inorder successor's key (the minimum of the right subtree) and delete that key from the right subtree. The recursive call rebalances every node on the path down to the successor.
- Line 73: Rebalance on the way up. Unlike insertion, more than one node on the path may need a rotation, and the `bf = 0` child case is handled by the strict comparisons inside `rebalance`.
- Lines 78–83: Inserting the keys of the Fibonacci tree in level order reproduces it exactly (no rotations are needed). Deleting 12 rotates at 11 and then at 8; the root becomes 5 and the height drops from 4 to 3.

### Listing 4: Checking an AVL tree, and the sparsest trees

```python
class Node:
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
print(avl_height(Node(2, Node(1, Node(0)))))     # None: 2 has bf +2
```

- Lines 1–3: A plain node without a stored height: the checker computes heights itself, so it can also check trees that came from elsewhere.
- Lines 5–15: One postorder pass checks all three things: the BST bounds passed down from the ancestors (as in the BST validator), the balance at every node, and the height, which is passed up. `None` means "invalid somewhere below" and propagates to the root. `O(n)` time, `O(h)` stack.
- Lines 17–24: The recurrence `N(h) = N(h − 1) + N(h − 2) + 1` evaluated bottom-up in `O(h)`, like Fibonacci. The naive recursive version would recompute subproblems exponentially often.
- Lines 26–35: Building the sparsest tree follows the recurrence directly: left subtree of height `h − 1`, the root key, right subtree of height `h − 2`. Assigning keys in inorder order (left first, then the root, then right) makes it a BST.
- Lines 37–40: The Fibonacci tree of height 4 has 12 nodes and root 8, the tree drawn in the deep dive. The chain 2 → 1 → 0 is a BST but not AVL.

## What it costs

| Operation | Best | Average | Worst | Space | Why |
| --- | --- | --- | --- | --- | --- |
| search, min, max, floor, ceiling, successor | `O(1)` | `O(log n)` | `O(log n)` | `O(1)` iterative | The BST algorithms unchanged; they walk one path, and the AVL height is `< 1.441 log₂(n + 1)`. |
| insert | – | – | `O(log n)` | `O(log n)` recursion | An `O(log n)` walk down, then `O(1)` height updates per level on the way up, plus at most one single or double rotation (proved in the insertion section). |
| delete | – | – | `O(log n)`; up to `Θ(log n)` rotations | `O(log n)` recursion | Same walk; a fix can shorten a subtree and unbalance its parent, so there may be one rotation per level, each `O(1)`. Measured on random data: ≈ 0.38 rotation steps per delete. |
| one rotation | – | – | `O(1)` | `O(1)` | Three pointer changes and two height recomputations. |
| build by `n` insertions | – | – | `O(n log n)` | `O(n)` | `n` insertions of `O(log n)` each, **whatever the order**: sorted input is no longer a worst case. From already sorted keys, the middle-first build is `Θ(n)` and also satisfies AVL. |
| inorder, validate (check_avl) | – | – | `Θ(n)` | `O(log n)` | Visit every node once; the stack depth is the height. |
| rank / select with subtree sizes | – | – | `O(log n)` | `O(1)` extra per node | One path, deciding by the left subtree's size; rotations also refresh sizes in `O(1)`. |

**Theory against practice.** All the `O(log n)` bounds are worst case, a real improvement over a plain BST. Python constant factors are still large: a search in an AVL tree of `10⁶` keys is about 4× slower than `bisect` on a sorted list, and the extra work on insertion (height updates, function calls on the way up) makes AVL insertion slower than plain BST insertion on random data (`10⁵` random keys: 1.5 s against 0.27 s). The win is the guarantee: `10⁵` sorted keys go into an AVL tree in about 1.2 s with height 16, while a plain BST needed 12.7 s for just `2 × 10⁴` sorted keys.

## Worked examples

### Sorted input meets a rotation (RR)

Insert 1, 2, 3 into an empty AVL tree. Show the heights and balance factors after each step and the rotation that fixes the tree.

**Step 1.** **Insert 1.** A single leaf: height 0, `bf = 0`.

**Step 2.** **Insert 2.** It goes right of 1. Heights: 2 is 0, 1 is 1. `bf(1) = −1 − 0 = −1`: allowed.

**Step 3.** **Insert 3.** It goes right of 1, then right of 2. On the way back: 3 has height 0; 2 has height 1 and `bf = −1`; 1 has height 2 and `bf = −1 − 1 = −2`. Node 1 is unbalanced.

```text
tree, children indented under their parent:
1 *
  (empty)
  2
    (empty)
    3
* = highlighted
```

**Step 4.** **Which case?** The right side is too tall (`bf = −2`), and the right child 2 also leans right (`bf = −1`): a straight line, **RR**. Fix: one left rotation at 1.

**Step 5.** **Rotate left at 1.** 2 rises to the top, 1 becomes its left child, and 2's old left subtree (empty) becomes 1's right subtree. Heights: 1 and 3 are 0, 2 is 1. Every balance factor is 0. Inorder is still 1, 2, 3.

```text
tree, children indented under their parent:
2 *
  1
  3
* = highlighted
```

**Takeaway:** On a straight line of three nodes, one rotation lifts the middle key to the top. The height went from 2 back to 1, exactly its height before 3 was inserted.

### A bend needs two rotations (LR)

Insert 3, 1, 2 into an empty AVL tree. Why does a single rotation fail, and what does the double rotation do?

**Step 1.** **After inserting 3 and 1:** 1 is 3's left child. **Insert 2:** 2 < 3 go left; 2 > 1 go right. Heights on the way up: 2 is 0; 1 is 1 with `bf = −1 − 0 = −1`; 3 is 2 with `bf = 1 − (−1) = +2`. Node 3 is unbalanced.

```text
tree, children indented under their parent:
3 *
  1
    (empty)
    2
  (empty)
* = highlighted
```

**Step 2.** **Which case?** Left too tall at 3, but the left child 1 leans **right**: a bend, **LR**.

**Step 3.** **Why a single right rotation at 3 fails.** It lifts 1, makes 3 its right child, and hands 1's right subtree (the node 2) to 3 as its left child: 1(·, 3(2, ·)). Now 1 has `bf = −2`: the mirror-image bend. Nothing improved.

**Step 4.** **Step 1: rotate left at 1** (the child). 2 rises above 1: the subtree becomes 2(1, ·), and 3 now has left child 2. The shape is a straight LL line 3 → 2 → 1.

```text
tree, children indented under their parent:
3
  2 *
    1
    (empty)
  (empty)
* = highlighted
```

**Step 5.** **Step 2: rotate right at 3.** 2 rises to the top with children 1 and 3. All balance factors are 0, height 1, inorder 1, 2, 3.

```text
tree, children indented under their parent:
2 *
  1
  3
* = highlighted
```

**Takeaway:** A double rotation brings the **grandchild** (the middle key of the three) to the top. The first rotation straightens the bend; the second is the ordinary single-rotation fix.

### A longer insertion sequence

Insert 10, 20, 30, 40, 50, 25 into an empty AVL tree. Identify every rotation and its case, and give the final tree.

**Step 1.** **10, 20, 30.** 30 makes 10 have `bf = −2` with right child 20 at `bf = −1`: RR, rotate left at 10. Tree: 20(10, 30).

**Step 2.** **40.** Goes right of 20, right of 30. Balance factors: 30 is `−1`, 20 is `0 − 1 = −1`. No rotation. Tree: 20(10, 30(·, 40)).

**Step 3.** **50.** Goes right of 20, 30, 40. Going up: 40 has `bf = −1`; 30 has `bf = −1 − 1 = −2`, and its right child 40 leans right: RR at 30. Rotate left at 30: 40(30, 50). The subtree height is back to 1, so 20 sees no change (`bf = 0 − 1 = −1`). Tree: 20(10, 40(30, 50)).

```text
tree, children indented under their parent:
20
  10
  40 *
    30
    50
* = highlighted
```

**Step 4.** **25.** 25 > 20 go right; 25 < 40 go left; 25 < 30 go left: 25 becomes 30's left child. Going up: 30 has height 1 (`bf = +1`), 40 has height 2 (`bf = 1 − 0 = +1`), 20 has `bf = 0 − 2 = −2`. Unbalanced at 20.

```text
tree, children indented under their parent:
20 *
  10
  40
    30
      25
      (empty)
    50
* = highlighted
```

**Step 5.** **Which case?** Right too tall at 20, and the right child 40 leans **left** (`bf = +1`): RL. **Step 1:** rotate right at 40, lifting 30: 30(25, 40(·, 50)). **Step 2:** rotate left at 20, lifting 30 to the root. 20 keeps its left child 10 and receives 30's old left subtree 25 as its right child.

**Step 6.** **Final tree:** 30(20(10, 25), 40(·, 50)). Balance factors: 20 is 0, 40 is `−1`, 30 is `1 − 1 = 0`. Height 2. Inorder 10, 20, 25, 30, 40, 50.

```text
tree, children indented under their parent:
30 *
  20
    10
    25
  40
    (empty)
    50
* = highlighted
```

**Takeaway:** Always classify by two balance factors: the unbalanced node's (which side is too tall) and its taller child's (straight line or bend). Each insertion caused at most one fix, and after each fix the subtree was back to its old height.

### Deletion: a rotation that cascades

In the Fibonacci tree of height 4, 8(5(3(2(1, ·), 4), 7(6, ·)), 11(10(9, ·), 12)), delete 12. Trace the rebalancing all the way to the root.

**Step 1.** **Remove 12.** It is a leaf: 11's right child becomes empty.

```text
tree, children indented under their parent:
8
  5
    3
      2
        1
        (empty)
      4
    7
      6
      (empty)
  11
    10
      9
      (empty)
    12 *
* = highlighted
```

**Step 2.** **At 11.** Left child 10 has height 1, right side is empty (`−1`): `bf(11) = +2`. Its left child 10 has `bf = 0 − (−1) = +1`: LL. Rotate right at 11: 10(9, 11). This subtree now has height 1, but it had height 2 before the deletion: **it got shorter**.

```text
tree, children indented under their parent:
8
  5
    3
      2
        1
        (empty)
      4
    7
      6
      (empty)
  10 *
    9
    11
* = highlighted
```

**Step 3.** **At 8.** Its left subtree (rooted at 5) has height 3; its right subtree now has height 1. `bf(8) = +2`: unbalanced, because of the shrink one level below. The left child 5 has `bf = h(3) − h(7) = 2 − 1 = +1`: LL again.

**Step 4.** **Rotate right at 8.** 5 becomes the root; 8 becomes 5's right child and takes 5's old right subtree 7(6, ·) as its left child. 8 now has children 7 (height 1) and 10 (height 1): height 2, `bf = 0`. 5 has children 3 (height 2) and 8 (height 2): height 3, `bf = 0`.

```text
tree, children indented under their parent:
5 *
  3
    2
      1
      (empty)
    4
  8 *
    7
      6
      (empty)
    10
      9
      11
* = highlighted
```

**Step 5.** **Why two rotations.** In a Fibonacci tree every node leans left as far as AVL allows. Shrinking a right subtree unbalances its parent; the fix shortens that parent's subtree, which unbalances the grandparent, and so on. In the Fibonacci tree of height `h`, deleting the right-most leaf rotates at about every other level up the right spine: `Θ(h) = Θ(log n)` rotations.

**Step 6.** **Check.** Inorder 1, 2, …, 11; every balance factor is `−1`, 0 or `+1`; height 3. Listing 3 reproduces this trace (`delete(root, 12)` gives root 5, height 3).

**Takeaway:** After a deletion, a fix may make the subtree shorter, so the walk up must continue and may rotate again. Insertion fixes restore the old height and stop; deletion fixes do not.

## Mistakes and edge cases

### Updating heights in the wrong order

In `rotate_right(y)` the old child `x` becomes the parent, so `update(y)` must run before `update(x)`. Reversing them computes `x`'s height from `y`'s **old** height; the stored heights drift and later balance factors are wrong. The checker `check_avl` (in the AVL practice problems) catches stale heights.

### Not reattaching the rotated subtree

A rotation returns the new subtree root. `rotate_left(node.left)` without `node.left = …` leaves `node` pointing at the old child, now somewhere below, and part of the tree is lost. The same applies to `insert` and `delete`: always assign their result.

### Double-rotating when the child is balanced

Writing `if balance(node.left) <= 0` (instead of `< 0`) for the LR test is invisible during insertion, where the child is never balanced, but breaks deletion. Counterexample: delete 9 from 7(3(2(1, ·), 4(·, 5)), 8(·, 9)). Node 7 now has `bf = +2` and its left child 3 has `bf = 0`. The double rotation produces 4(3(2(1, ·), ·), 7(5, 8)), in which 3 has `bf = +2`. The single right rotation at 7 gives 3(2(1, ·), 7(4(·, 5), 8)), a valid AVL tree of the same height.

### Stopping after the first fix in deletion

For insertion one fix suffices because it restores the subtree's old height. A deletion fix can leave the subtree one level shorter (worked example 4), so the rebalancing must continue to the root. The recursive version does this automatically; an iterative version with parent pointers must not `break` early.

### "AVL trees are perfectly balanced"

Only the two subtrees of each node are within one level of each other. Leaf depths can differ a lot (from 2 to 4 in the 12-node Fibonacci tree) and the height can be 44% above the minimum. The guarantee is `O(log n)`, not `⌊log₂ n⌋`.

### Height conventions

Some books count height in nodes (a leaf has height 1, the empty tree 0). The balance factor is a difference, so it is the same under both conventions, but formulas such as `N(h) = F(h + 3) − 1` shift by one. Fix one convention (here: edges, empty `= −1`) and use it in `height`, `update` and every proof.

### Duplicates and missing keys

Inserting an existing key must return before `rebalance` changes anything (harmless either way, since no height changed). Deleting a missing key walks to `None` and returns: the tree is unchanged and the rebalance calls on the way up do nothing. For multisets, store a count in each node rather than inserting equal keys on one side, which would break the strict ordering the checker expects.

### Writing an AVL tree when the question did not ask for one

If a problem needs an ordered set with `O(log n)` operations, say so and name the tool (`TreeMap`, `std::set`, `SortedList`). Spending 30 minutes on rotations instead of the actual problem is a common way to fail the round. Write rotations when the question is about balancing itself, or when the interviewer asks.

## Summary

- **Balanced** means height `O(log n)` in the worst case. A plain BST cannot promise it; sorted input makes a chain.
- **Rotation:** three pointer changes that lift a child above its parent. It preserves inorder (so the BST invariant), changes only the two moved nodes' heights, and costs `O(1)`. Update the lower node first.
- **AVL invariant:** at every node, `|height(left) − height(right)| ≤ 1`. Store the height in each node.
- **Height bound:** the sparsest AVL tree of height `h` has `N(h) = F(h + 3) − 1` nodes (Fibonacci trees), so `h < 1.441 log₂(n + 1)`.
- **Four cases** at the lowest unbalanced node: LL → right rotation; RR → left rotation; LR → left at the child, then right; RL → right at the child, then left. Straight line: one rotation; bend: two.
- **Insertion:** at most one fix, because it restores the subtree's pre-insertion height. **Deletion:** a fix can shorten the subtree, so rebalancing may continue to the root (`Θ(log n)` rotations worst case); a balanced taller child gets the single rotation.
- Recursive insert and delete simply call `rebalance` on every node on the way up: heights stay correct and the cases take care of themselves.
- **Compared:** AVL is shorter than red-black (faster search), red-black does fewer rotations per update. In Python, `bisect` or `SortedList` usually beat a hand-written tree; in interviews, name the balanced tree rather than writing it.
- Augment nodes with sizes (updated in rotations too) for rank and select in `O(log n)` worst case. [Advanced]

### Templates

#### Rotate right (left is the mirror)

```python
def rotate_right(y):
    x = y.left
    y.left, x.right = x.right, y
    update(y)                 # child first
    update(x)
    return x
```

#### Rebalance: all four cases

```python
def rebalance(node):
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
    return node
```

#### Insert = BST insert + rebalance on the way up

```python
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
```

## Practice problems

### Balanced binary tree

- Level: beginner
- Patterns: Tree DFS/BFS
- On the page: https://sanoy24.github.io/dsa-academy-site/avl-trees/#pr-avl-trees-balanced

Given the root of a binary tree, return `True` if it is **height-balanced**: at every node, the heights of the two subtrees differ by at most one (the AVL condition, ignoring key order). The empty tree is balanced.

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
- node values are arbitrary integers

#### Hints

1. The condition must hold at **every** node, not only at the root. [1, 2, 2, 3, None, None, 3, 4, None, None, 4] has equal heights at the root but is unbalanced lower down.
2. Computing the height separately at every node recomputes the same subtrees many times. Can one traversal compute heights and check balance together?
3. Postorder: get both children's heights, check them, return your own height. Use a sentinel (say `−2`, or `None`) to report "unbalanced below" upward.

#### Brute force

For every node, compute both subtree heights from scratch and compare them, then recurse into both children.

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
    if root is None:
        return True
    if abs(tree_height(root.left) - tree_height(root.right)) > 1:
        return False
    return is_balanced(root.left) and is_balanced(root.right)
```

Time: `O(n²)` worst case (a chain-like tree recomputes long heights at each level); `O(n log n)` on a balanced tree. Space: `O(h)`.

#### Optimized solution

One postorder pass that returns the height of a balanced subtree, or `−2` as soon as any subtree is unbalanced.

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

    return check(root) != UNBALANCED
```

Time: `O(n)`. Space: `O(h)`.

#### Why it works

By induction on the subtree: `check(node)` returns the height of `node`'s subtree if every node in it satisfies the balance condition, and `−2` otherwise. For `None` it returns `−1`, correct. Otherwise the condition holds in the whole subtree exactly when it holds in both child subtrees (the recursive results are not `−2`) **and** at `node` itself (`abs(hl - hr) <= 1`); in that case the height is `1 + max(hl, hr)`. Heights are never below `−1`, so `−2` cannot be confused with a height. Each node is visited once: `O(n)`.

### Fewest nodes in an AVL tree of height h

- Level: easy
- Patterns: Math / number theory
- On the page: https://sanoy24.github.io/dsa-academy-site/avl-trees/#pr-avl-trees-min-nodes

Write `min_nodes(h)`: the smallest number of nodes an AVL tree of height `h` can have (height in edges, the empty tree has height `−1`). Then write `max_height(n)`: the largest height an AVL tree with `n ≥ 1` nodes can have.

#### Examples

```text
min_nodes(0), min_nodes(2), min_nodes(4)
=> 1, 4, 12

max_height(7), max_height(11), max_height(12)
=> 3, 3, 4
```

- Height 4 needs 12 nodes, so 11 nodes allow at most height 3.

#### Constraints

- `−1 ≤ h ≤ 90`
- `1 ≤ n ≤ 10¹⁸`

#### Hints

1. An AVL tree of height `h` has one subtree of height `h − 1`. How short can the other one be?
2. `N(h) = N(h − 1) + N(h − 2) + 1` with `N(−1) = 0`, `N(0) = 1`. The plain recursion recomputes values exponentially often.
3. Compute it bottom-up, keeping only the last two values. For `max_height`, increase `h` while `min_nodes(h + 1) <= n`.

#### Brute force

Evaluate the recurrence directly with recursion, and search `h` upward for `max_height`.

```python
def min_nodes(h):
    if h < 0:
        return 0
    if h == 0:
        return 1
    return 1 + min_nodes(h - 1) + min_nodes(h - 2)

def max_height(n):
    h = 0
    while min_nodes(h + 1) <= n:
        h += 1
    return h
```

Time: `Θ(φʰ)` for `min_nodes`: the call tree has about as many nodes as `N(h)` itself. Space: `O(h)`.

#### Optimized solution

Bottom-up evaluation with two variables; `max_height` walks the same sequence until it passes `n`.

```python
def min_nodes(h):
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
    return h
```

Time: `O(h)`, and `O(log n)` for `max_height` because `N(h)` grows like `φʰ`. Space: `O(1)`.

#### Why it works

**The recurrence.** A tree of height `h ≥ 1` has a root plus one subtree of height exactly `h − 1` and another of height `h − 1` or `h − 2` (the AVL rule). Both subtrees must themselves be AVL trees, so each has at least `N` of its height nodes; choosing heights `h − 1` and `h − 2` and the sparsest subtrees gives `1 + N(h − 1) + N(h − 2)`, and this is achieved by the Fibonacci tree. Since `N` is increasing, height `h − 2` on the short side is never worse.

**max_height.** `N` is strictly increasing, so the heights possible with `n` nodes are exactly those `h` with `N(h) ≤ n` (a sparsest tree of height `h` can be padded with extra nodes up to any `n` between `N(h)` and `2ʰ⁺¹ − 1`). The loop keeps the invariant `cur == N(h + 1)` and stops at the first `h` with `N(h + 1) > n`.

### Balance a binary search tree

- Level: medium
- Patterns: BST property, Divide and conquer
- On the page: https://sanoy24.github.io/dsa-academy-site/avl-trees/#pr-avl-trees-balance-bst

Given the root of a BST (possibly very unbalanced), return a BST with the same keys whose height is as small as possible, `⌊log₂ n⌋`. Any such tree is accepted. Reusing the existing nodes is allowed.

#### Examples

```text
root = [1, None, 2, None, 3, None, 4]
=> [2, 1, 3, None, None, None, 4] (or another tree of height 2)

root = [2, 1, 3]
=> [2, 1, 3]
```

#### Constraints

- `1 ≤ n ≤ 10⁴`
- keys are distinct

#### Hints

1. Which traversal of a BST lists its keys in sorted order?
2. Given the sorted keys, which key should be the root so that both sides are as small as possible?
3. Middle as root, then recurse on the left half and the right half (the previous chapter's listing 5).

#### Brute force

Insert every key into an empty AVL tree. Correct and `O(n log n)`. AVL height can exceed the minimum for general insertion orders, but this feeds the keys in sorted order, which gives the minimum height (checked for every `n ≤ 2000`; not proved here).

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
    return new
```

Time: `O(n log n)`. Space: `O(n)`.

#### Optimized solution

Collect the sorted keys with an inorder traversal, then build middle-first.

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

    return build_range(0, len(vals) - 1)
```

Time: `O(n)`. Space: `O(n)` for the list, `O(log n)` recursion.

#### Why it works

**Order.** The inorder of a BST is its sorted key list. `build_range` puts `vals[mid]` at the root with all smaller keys (indices below `mid`) on the left and all larger ones on the right, recursively, so the result is a BST on the same keys.

**Height.** A range of `m` keys is split into halves of sizes `⌊(m − 1)/2⌋` and `⌈(m − 1)/2⌉`. By induction, a range of `m` keys produces height `⌊log₂ m⌋`: for `2ᵏ ≤ m < 2ᵏ⁺¹`, both halves have fewer than `2ᵏ` keys, so height at most `k − 1`, and the root adds one. No binary tree on `n` nodes is shorter, since height `h` holds at most `2ʰ⁺¹ − 1` nodes.

Note that the result also satisfies the AVL condition, but an AVL tree need not have minimum height, which is why the brute force relies on sorted insertion order.

### Implement AVL insertion

- Level: hard
- Patterns: BST property
- On the page: https://sanoy24.github.io/dsa-academy-site/avl-trees/#pr-avl-trees-avl-insert

Using the given `Node` class (with a stored `height`, leaf `= 0`) and `height` helper, write `insert(root, key)` that inserts `key` (ignored if present) and returns the new root, keeping the tree an AVL tree with correct stored heights. Every operation must be `O(log n)` in the worst case.

The tests use `avl_from(keys)` (insert each key in turn) and `check_avl(root)`, which returns the height and fails if the order, the balance or any stored height is wrong.

#### Examples

```text
keys = [1, 2, 3, 4, 5, 6, 7]
=> height 2: the perfect tree with root 4

keys = [10, 20, 30, 40, 50, 25]
=> root 30, height 2
```

#### Constraints

- `0 ≤ n ≤ 10⁵`
- keys are comparable and distinct after removing repeats

#### Hints

1. Insert as in a plain BST, recursively. On the way back up, every node on the path needs its height recomputed.
2. At a node with balance factor `+2`, look at the left child: leaning left is a straight line (one rotation), leaning right is a bend (two rotations).
3. Write `rotate_left` / `rotate_right` that update `y` before `x` and return the new subtree root; then one `rebalance(node)` covers all four cases.

#### Brute force

Insert as in a plain BST and, whenever the tree is no longer AVL, rebuild it completely from its sorted keys (middle first). Correct, but `O(n)` per insertion.

```python
# ---- AVL node and test helpers (the same in every AVL problem) ----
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
    return root
```

Time: `O(n)` per insertion (the check alone visits every node). Space: `O(n)`.

#### Optimized solution

Recursive BST insertion, then `rebalance` at every node on the way up: refresh the height and apply the LL / LR / RR / RL fix when `|bf| = 2`.

```python
# ---- AVL node and test helpers (the same in every AVL problem) ----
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
```

Time: `O(log n)` per insertion. Space: `O(log n)` recursion.

#### Why it works

Only nodes on the insertion path change height, and the recursion revisits exactly those nodes bottom-up, so every stored height is refreshed after its children are final. Rotations preserve the inorder sequence (hence the BST order) and fix the stored heights of the two nodes they move.

At the lowest unbalanced node, the four-case analysis (deep dive) shows that one single or double rotation balances all moved nodes and restores the subtree's pre-insertion height; nodes above then see unchanged heights. The recursion depth is the height, `< 1.441 log₂(n + 1)`, so each insertion is `O(log n)` and sorted input is no longer a worst case.

### Count of smaller numbers after self

- Level: interview
- Patterns: BST property, Data-structure design
- On the page: https://sanoy24.github.io/dsa-academy-site/avl-trees/#pr-avl-trees-count-smaller

Given a list `nums`, return a list `counts` where `counts[i]` is the number of elements to the **right** of index `i` that are strictly smaller than `nums[i]`. Values may repeat. Aim for `O(n log n)` in the worst case, including sorted input.

#### Examples

```text
nums = [5, 2, 6, 1]
=> [2, 1, 1, 0]

nums = [-1, -1]
=> [0, 0]
```

- Right of 5 are 2 and 1 (smaller); right of 2 is 1; right of 6 is 1; nothing right of 1.

#### Constraints

- `1 ≤ n ≤ 10⁵`
- `−10⁴ ≤ nums[i] ≤ 10⁴`

#### Hints

1. Process the list from right to left. When you reach index `i`, the elements to its right are exactly the ones you have already seen.
2. You need a set that supports "insert `x`" and "how many stored values are `< x`?" Which augmented tree from the BST chapter does that?
3. A BST with subtree sizes gives rank in `O(h)`, but sorted input makes it a chain. Keep it AVL: rotations must update sizes as well as heights. Store a count per node for repeated values.

#### Brute force

For each `i`, scan everything to its right.

```python
def count_smaller(nums):
    n = len(nums)
    return [sum(1 for j in range(i + 1, n) if nums[j] < nums[i]) for i in range(n)]
```

Time: `Θ(n²)`. Space: `O(1)` beyond the output.

#### Optimized solution

Insert from the right into an AVL tree whose nodes store a multiplicity `cnt` and the total `size` of their subtree; query `rank(x)` (values `< x`) before inserting `x`.

```python
class Node:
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
    return out[::-1]
```

Time: `O(n log n)` worst case. Space: `O(n)`.

#### Why it works

**Right to left.** When index `i` is processed, the tree holds exactly `nums[i+1:]`, so `rank(root, nums[i])` is the answer for `i`.

**rank is correct.** Walking down, whenever `key > n.key`, every value in `n`'s left subtree and the `cnt` copies of `n.key` are smaller than `key`, and they are not in the subtree we move into: add them. When `key <= n.key`, nothing at `n` or to its right is smaller, so move left without adding. Every value smaller than `key` is counted exactly once: at the node where the walk last turned right above it, or at its own node.

**Sizes stay correct.** `update` recomputes `size` from the children, and rotations call it on `y` then `x`, so after any rotation both moved nodes have correct sizes (their subtrees changed, but the union of values did not). A repeated value only increments `cnt`, and `rebalance` on the way up refreshes every size on the path. The AVL invariant keeps the height `O(log n)`, so each `rank` and `insert` is `O(log n)`, even for sorted `nums`, where a plain BST would take `Θ(n²)`. (Alternatives with the same bound: merge sort counting inversions, or a Fenwick tree over compressed values.)

Next chapter: [Red-Black Trees](https://sanoy24.github.io/dsa-academy-site/red-black-trees/index.md)
