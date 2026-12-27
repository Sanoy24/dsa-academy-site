---
title: "Binary Search Trees"
description: "The BST ordering invariant, search, insert and the three delete cases, plus ordered queries a hash table cannot answer. 6 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/binary-search-trees/
chapter: 23
part: "Data Structures"
label: Essential
prerequisites: ["tree-traversals"]
updated: 2026-12-24
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Binary Search Trees

The ordering invariant and search, insert and delete.

Chapter 23 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- State the binary-search-tree invariant precisely (every key in the left subtree is smaller, every key in the right subtree is larger) and prove that it holds exactly when the inorder traversal is strictly increasing.
- Implement search, insert and delete, including the two-children case of deletion, and prove that each operation preserves the invariant.
- Answer ordered queries that a hash table cannot: minimum and maximum, floor and ceiling, successor, range queries and the k-th smallest key.
- Explain why every operation costs `O(h)`, why `h` is `O(log n)` on average for random insertion orders but `n − 1` for sorted ones, and what that means for choosing a structure.
- Validate a BST correctly with value bounds (and show why comparing each node only with its children fails), and build a balanced BST from sorted data in `O(n)`.
- Compare a BST with a sorted array and a hash table, and know what Python offers instead of a built-in tree map.

**Builds on:**

- [Tree Traversals](https://sanoy24.github.io/dsa-academy-site/tree-traversals/index.md): You need inorder traversal (recursive and iterative, with an explicit stack), the idea of passing information down as parameters (here: the allowed range of keys) or up as return values, and the `TreeNode` / `build` / `to_list` helpers.

## Introduction

A sorted array answers "is 42 here?" in `O(log n)` by binary search, but inserting 42 costs `O(n)`, because everything after it shifts. A hash table inserts in `O(1)` on average, but cannot say what the smallest key is, or which keys lie between 40 and 50, without looking at all of them. Many programs need both: a leaderboard, a calendar of bookings, an order book of prices, a database index.

A **binary search tree** (BST) keeps keys in order the way a sorted array does, but stores them in linked nodes so that inserting and deleting do not shift anything. Each node splits the remaining keys into "smaller" (to the left) and "larger" (to the right), so a search follows one path from the root, discarding a whole subtree at every step, exactly like binary search discards half of an array.

The catch is the shape. A BST is only as fast as it is short, and the shape depends on the order the keys arrived in. This chapter builds the operations, proves them correct, and measures exactly how the shape can go wrong, which motivates [Balanced Trees and AVL Rotations](https://sanoy24.github.io/dsa-academy-site/avl-trees/index.md).

**Predict:** Insert 1, 2, 3, 4, 5 in that order into an empty BST (each new key goes left if smaller, right if larger, starting from the root). What is the height of the result, in edges?

**Answer:** 4. **4.** Every new key is larger than everything before it, so it always goes right: the tree is a chain 1 → 2 → 3 → 4 → 5 with height `n − 1 = 4`. Searching it is a linear scan. Inserting the same keys in the order 3, 1, 4, 2, 5 gives height 2.

## The ordering invariant

A **binary search tree** is a binary tree whose nodes hold keys from an ordered set (numbers, strings, anything that supports `<`) such that, **for every node** `x`:

- every key in `x`'s **left subtree** is **less than** `x`'s key, and
- every key in `x`'s **right subtree** is **greater than** `x`'s key.

```text
tree, children indented under their parent:
8
  3
    1
    6
      4
      7
  10
    (empty)
    14
      13
      (empty)
```

The running example. Every key left of 8 (1, 3, 4, 6, 7) is smaller than 8; every key to its right (10, 13, 14) is larger. The same holds at every node: left of 6 is 4, right of 6 is 7.

> **The whole subtree, not just the child**
>
> The rule is about **all** descendants on each side. The tree 5(4, 6(3, 7)) satisfies "left child < node < right child" at every node, yet it is not a BST: 3 is in 5's right subtree but smaller than 5. A search for 3 compares it with 5, goes left to 4, and reports 3 missing although it is in the tree. Worked example 3 shows the correct validator.

**Duplicates.** This chapter keeps keys **distinct**: inserting an existing key does nothing (a set), or updates its value (a map). If duplicates must be kept, either store a count in the node, or fix a convention such as "equal keys go right" (left `<`, right `≥`) and apply it everywhere, including in search and validation.

> **A binary tree is a BST exactly when its inorder is strictly increasing**
>
> **BST ⟹ sorted inorder**, by structural induction. The inorder of a tree with root `x` is (inorder of the left subtree) `x` (inorder of the right subtree). By the hypothesis both parts are increasing; every key in the first part is less than `x`, and every key in the last part is greater than `x`, so the whole sequence is increasing.
>
> **Sorted inorder ⟹ BST.** The keys of `x`'s left subtree appear in the inorder exactly in the block right before `x`, and the keys of its right subtree in the block right after it. If the whole sequence is increasing, everything before `x` is less than `x` and everything after is greater, so the invariant holds at `x`, and `x` was arbitrary. ∎
>
> Two consequences: an inorder traversal of a BST lists its keys **in sorted order** in `O(n)`, and checking that the inorder is increasing is a correct way to validate a BST.

**How many BSTs hold the keys 1 … n?** The root can be any key `k`; then the left subtree is a BST on `1 … k − 1` and the right one on `k + 1 … n`, chosen independently. That is the same recurrence as the number of binary-tree shapes: the Catalan numbers 1, 1, 2, 5, 14, 42 ([Trees and Binary Trees](https://sanoy24.github.io/dsa-academy-site/trees/index.md)). In fact each shape can be labelled with `1 … n` as a BST in exactly one way: by inorder.

## Search: one path from the root

To find key `k`: start at the root. If the node's key equals `k`, done. If `k` is smaller, the invariant says `k` can only be in the left subtree, so go left; if larger, go right. If you step onto `None`, `k` is not in the tree.

> **Search is correct**
>
> **Invariant:** if `k` is anywhere in the tree, it is in the subtree rooted at the current node. It holds at the root. If `k` is less than the current key, every key in the right subtree is greater than the current key, hence greater than `k`, so `k` is not there (nor at the current node); if `k` is in the tree, it is in the left subtree. The other direction is symmetric. Each step moves one level down, so the loop ends after at most `h + 1` steps, either at `k` or at an empty subtree, which by the invariant means `k` is absent. ∎

The search visits one node per level: `O(h)` time. The iterative version needs `O(1)` extra space; the recursive version needs `O(h)` stack, for no benefit, so search is usually written as a loop.

```text
tree, children indented under their parent:
8 *
  3 *
    1
    6 *
      4 *
      7
  10
    (empty)
    14
      13
      (empty)
* = highlighted
```

Searching for 4: 4 < 8 go left; 4 > 3 go right; 4 < 6 go left; found. Four comparisons, and the subtrees at 10, 1 and 7 were never touched.

## Insert: search, then attach

To insert `k`, search for it. If it is found, the key is already present (do nothing, or update the stored value). Otherwise the search ends at an empty child slot, and that is exactly where `k` belongs: attach a new leaf there.

> **Insert preserves the invariant**
>
> The new leaf is placed under the path the search followed. At every node `a` on that path, the search went left if `k < a` and right if `k > a`, so `k` ends up in `a`'s left subtree exactly when it is smaller than `a`: the invariant holds at every ancestor. Nodes off the path have unchanged subtrees, and a leaf has no subtrees to check. ∎

Insertion never moves existing nodes, so the **shape depends on the insertion order**. The first key becomes the root forever. Inserting 8, 3, 10, 1, 6, 14, 4, 7, 13 gives the running example (height 3). Inserting the same nine keys in sorted order gives a chain of height 8.

```text
tree, children indented under their parent:
1
  (empty)
  3
    (empty)
    4
      (empty)
      6
        (empty)
        7
```

Inserting 1, 3, 4, 6, 7 in increasing order: every key goes right of every earlier key. A valid BST, and a linked list in disguise.

## Delete: three cases

Deletion is the subtle operation. Find the node `z` holding the key, then:

1. **`z` is a leaf:** remove it (its parent's pointer becomes `None`).
2. **`z` has one child:** splice it out: its parent points directly at `z`'s only child.
3. **`z` has two children:** find its **inorder successor** `s`, the smallest key in `z`'s right subtree (go right once, then left as far as possible). Copy `s`'s key into `z`, then delete `s` from the right subtree. `s` has no left child (otherwise that child would be smaller and still in the right subtree), so deleting it is case 1 or case 2.

```text
tree, children indented under their parent:
8
  4 *
    1
    6
      (empty)
      7
  10
    (empty)
    14
      13
      (empty)
* = highlighted
```

Deleting 3 from the running example: it has two children, so its successor 4 (the smallest key right of 3) replaces it, and the old node 4, a leaf, is removed.

> **Deletion preserves the invariant**
>
> **Cases 1 and 2.** Removing a leaf removes a key from some subtrees and changes no comparisons. Splicing out `z` moves `z`'s child subtree `C` up one level, into the position `z` held. For any ancestor `a`, `C` was inside `a`'s left (or right) subtree before and still is, so all its keys are still on the correct side of `a`. Inside `C` nothing changes.
>
> **Case 3.** Let `s` be the minimum of `z`'s right subtree `R`. After the copy, `z` holds `s`'s key. **Left side:** every key in `z`'s left subtree is less than `z`'s old key, which is less than `s` (since `s` is in `R`): so it is less than the new key. **Right side:** every remaining key in `R` is greater than `s`, because `s` was the minimum of `R` and keys are distinct. **Ancestors:** `s` was in the same subtree of every ancestor of `z` as `z` was (`R` lies inside `z`'s subtree), so moving its key to `z`'s position keeps it on the correct side of each ancestor. Finally removing `s` from `R` is case 1 or 2, already shown safe. ∎

> **Copying keys versus moving nodes**
>
> Copying the successor's key (and value) into `z` is the simplest implementation and is what interview solutions do. If other code holds references to particular nodes, or nodes carry large satellite data, it is better to relink the successor **node** into `z`'s place instead, so that no surviving node changes its contents. Using the inorder **predecessor** (the maximum of the left subtree) is equally correct.

Every case walks one path (to `z`, then to `s`) and changes `O(1)` pointers: `O(h)` time.

## Ordered queries: what a hash table cannot do

Because the keys are ordered along the tree, questions about order also cost `O(h)` instead of `O(n)`:

| Query | How | Cost |
| --- | --- | --- |
| minimum / maximum | go left (right) until there is no further child | `O(h)` |
| **floor**(x): largest key ≤ x | walk down; whenever a key ≤ x, remember it and go right (a larger candidate may exist); otherwise go left | `O(h)` |
| **ceiling**(x): smallest key ≥ x | the mirror image of floor | `O(h)` |
| **successor** of a key in the tree | if it has a right subtree: that subtree's minimum; otherwise the nearest ancestor of which it is in the **left** subtree (the last place the search went left) | `O(h)` |
| all keys in `[lo, hi]` | inorder traversal that skips a left subtree when the key is `< lo` and a right subtree when the key is `> hi` | `O(h + k)` for `k` results |
| `k`-th smallest | iterative inorder, stopping after `k` visits; or store subtree sizes in the nodes ([Advanced] section below) | `O(h + k)`, or `O(h)` with sizes |

> **Why floor walks right after a hit**
>
> **Invariant:** the answer is either the best candidate remembered so far or a key in the current subtree. If the current key `c ≤ x`, then `c` is a candidate, and everything in the left subtree is smaller than `c`, so it cannot beat `c`: only the right subtree can hold a better (larger, still ≤ x) key. If `c > x`, then `c` and its entire right subtree exceed `x`: only the left subtree can hold candidates. When the walk reaches `None`, the remembered candidate is the answer (or there is none). ∎

This is the reason to choose a BST over a hash table: "the nearest booking after 14:00", "all prices between 100 and 120", "the 10th-best score" are all `O(log n)`-ish in a balanced BST and `O(n)` in a hash table.

## Everything is O(h): how tall does a BST get?

Search, insert, delete, min, max, floor, ceiling and successor all walk one root-to-leaf path, so they all cost `Θ(h)` in the worst case for that tree. Everything therefore depends on the height, and the height depends on the insertion order:

| Insertion order (`n` keys) | Height | Search cost |
| --- | --- | --- |
| sorted (or reverse sorted) | `n − 1`: a chain | `Θ(n)` |
| "middle first", recursively (listing 5) | `⌊log₂ n⌋`: the minimum | `Θ(log n)` |
| uniformly random order | `O(log n)` expected; average node depth ≈ `2 ln n ≈ 1.39 log₂ n` | `O(log n)` expected |

**Why random order gives logarithmic depth (sketch).** The root is equally likely to be any of the `n` keys, so on average it splits them into two parts of comparable size, just as a random pivot splits an array in quicksort. In fact a BST built by random insertions makes exactly the comparisons quicksort makes with the same keys as pivots, so the total depth of all nodes equals quicksort's comparison count: about `2n ln n`, giving an average depth of about `2 ln n`. The expected **height** is also `O(log n)` (asymptotically about `4.31 ln n`), a deeper result.

**Measured** on CPython 3.13 with distinct random keys: average depth 10.6, 15.8, 20.3 and 24.5 for `n = 10³, 10⁴, 10⁵, 10⁶` (theory: `2 ln n − 2.85` gives 11.0, 15.6, 20.2, 24.8), and height 21, 29, 41 and 51 (the minimum possible for `10⁶` keys is 19). Inserting 5,000 keys in sorted order took **1.54 s** and produced height 4,999; the same keys shuffled took **0.012 s**, height 26.

> **Real input is rarely random**
>
> Timestamps, auto-increment IDs and sorted files all arrive in order, which is exactly the worst case. A plain BST is therefore not used in production. **Self-balancing** BSTs (AVL trees, red-black trees) do a little extra work on each insert and delete to keep the height `O(log n)` in the **worst** case ([Balanced Trees and AVL Rotations](https://sanoy24.github.io/dsa-academy-site/avl-trees/index.md), [Red-Black Trees](https://sanoy24.github.io/dsa-academy-site/red-black-trees/index.md)). Everything in this chapter still applies to them: they are BSTs with an extra rule about shape.

## BST, sorted array or hash table?

Pick a hash table when you only need lookup by exact key; a sorted array when the data rarely changes; a balanced BST when keys change often **and** you need order.

| Operation | Sorted array | Hash table | Balanced BST | Plain BST (worst) |
| --- | --- | --- | --- | --- |
| search | `O(log n)` | `O(1)` average | `O(log n)` | `O(n)` |
| insert / delete | `O(n)` (shifting) | `O(1)` average | `O(log n)` | `O(n)` |
| min / max | `O(1)` | `O(n)` | `O(log n)` | `O(n)` |
| floor, ceiling, successor | `O(log n)` | `O(n)` | `O(log n)` | `O(n)` |
| all keys in sorted order | `O(n)` | `O(n log n)` (sort first) | `O(n)` | `O(n)` |
| keys in `[lo, hi]` | `O(log n + k)` | `O(n)` | `O(log n + k)` | `O(n)` |
| memory per key | one slot | a slot plus spare capacity | a node (≈ 56 bytes in Python) | a node |

**Python has no built-in tree map.** `dict` and `set` are hash tables. For ordered data, the usual tools are `bisect` on a sorted list (fast lookups, `O(n)` inserts, but the shifting is a fast memory move, so it is practical up to around `10⁵`–`10⁶` keys) and the third-party `sortedcontainers.SortedList` (a list of sorted lists, `O(log n)`-ish in practice). Interview code usually writes its own `TreeNode`. For scale, `10⁵` lookups among `10⁶` random keys took 1.47 s in a Python BST, 0.40 s with `bisect` on a sorted list, and 0.056 s in a `set`: pointer chasing through Python objects is slow, and that is a constant factor the `O(log n)` hides.

## Augmenting nodes: rank and select in O(h)

*Advanced/Optional*

Store in every node the **size** of its subtree. Insert and delete already walk the path to the changed node; updating the size of each node on that path keeps the field correct at `O(1)` extra cost per step. Then:

- **select(k)**, the `k`-th smallest key (1-based): let `L` be the size of the left subtree. If `k ≤ L`, recurse left; if `k = L + 1`, it is this node; otherwise look for the `(k − L − 1)`-th smallest on the right.
- **rank(x)**, the number of keys less than `x`: walk down as in search, adding `L + 1` every time you go right.

Both are `O(h)`, so `O(log n)` in a balanced tree. This **augmentation** idea (store a summary of the subtree, maintain it along the modified path) also gives interval trees and the order-statistic trees behind "count of smaller numbers after self". Listing 6 implements size-augmented insert and select.

## See it

*Interactive figure on the page: Search, insert, delete and inorder on a tree you build yourself. Before each step, predict which way the walk goes. In *Delete*, try the root (two children), and enter keys in sorted order to see the tree turn into a chain.*

```text
tree, children indented under their parent:
8
  3
    1
    6
      4
      7
  10
    (empty)
    14
      13
      (empty)
```

The running example, built by inserting 8, 3, 10, 1, 6, 14, 4, 7, 13. Its inorder 1 3 4 6 7 8 10 13 14 is sorted.

```text
tree, children indented under their parent:
8 *
  3
    1
    6
      4
      7
  10 *
    (empty)
    14 *
      13 *
      (empty)
* = highlighted
```

Searching for 13 (or inserting 12, which would become the left child of 13): every step discards one subtree. The path is the whole cost: `O(h)`.

```text
tree, children indented under their parent:
8
  3
    1
    6 *
      (empty)
      7
  10
    (empty)
    14
      13
      (empty)
* = highlighted
```

After deleting 4 (a leaf), 6 has only a right child, 7. Deleting 6 next would splice 7 into 6's place as 3's right child.

```text
tree, children indented under their parent:
4
  2
    1
    3
  6
    5
    7
```

The keys 1 to 7 built "middle first" from a sorted array (listing 5): height 2, the minimum. The same keys inserted in sorted order give height 6.

## The code

### Listing 1: Search and insert

```python
class TreeNode:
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

root = None
for k in [8, 3, 10, 1, 6, 14, 4, 7, 13]:
    root = insert(root, k)
print(search(root, 6).val, search(root, 5))                  # 6 None
print(search(root, 13) is search(insert_iter(root, 13), 13))  # True: no duplicate
```

- Lines 5–10: **Search.** The loop stops at the key or at `None`. At each node the invariant says the key can only be on one side, so one comparison decides the direction. No recursion is needed, so the extra space is `O(1)`.
- Lines 12–15: **Recursive insert** returns the root of the subtree after insertion. An empty subtree becomes a new leaf: that is how the new node gets attached, through the assignment in the caller.
- Lines 16–20: Smaller keys go into the left subtree and larger into the right; the assignment `root.left = insert(root.left, key)` reconnects the (possibly new) subtree. An equal key falls through: the tree is a set, so nothing changes.
- Lines 22–38: **Iterative insert** walks down with the same comparisons and attaches the new node at the first empty slot on the side it needs. It avoids recursion depth limits on tall trees. The caller must still use the returned root, because an empty tree gets a new one.
- Lines 41–45: Inserting 8, 3, 10, 1, 6, 14, 4, 7, 13 builds the running example. `search(root, 5)` walks 8 → 3 → 6 → 4 and steps off the tree to the right of 4: `None`.

### Listing 2: Delete, with the two-children case

```python
class TreeNode:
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

root = None
for k in [8, 3, 10, 1, 6, 14, 4, 7, 13]:
    root = insert(root, k)
for k in [13, 14, 3, 8, 99]:
    root = delete(root, k)
    print(k, inorder(root), "root", root.val)
```

- Lines 14–15: A compact inorder for printing small trees. (Its list concatenation is fine for a demo; [Tree Traversals](https://sanoy24.github.io/dsa-academy-site/tree-traversals/index.md) explains why it is quadratic on chains.)
- Lines 17–24: First search for the key, recursively, so that each call can return the new root of its subtree and the parent reconnects it with `root.left = …` or `root.right = …`. A missing key reaches `None` and changes nothing.
- Lines 25–29: **Cases 1 and 2.** With no left child, the right child (possibly `None`, for a leaf) takes this node's place; with no right child, the left child does. Returning it makes the parent point past the deleted node.
- Lines 30–32: **Case 3: two children.** The successor is the leftmost node of the right subtree. It exists (the right subtree is non-empty) and has no left child.
- Lines 33–34: Copy the successor's key into this node, then delete that key from the right subtree. That recursive call finds the successor and removes it through case 1 or 2, so the recursion goes only one path deeper.
- Lines 37–42: Deleting 13 (a leaf), 14 (one child left after 13 is gone, so a leaf too), 3 (two children: successor 4), 8 (the root, two children: successor 10), and 99 (absent). The inorder stays sorted after every step: `[1, 4, 6, 7, 10]` at the end, with root 10.

### Listing 3: Validating a BST: bounds, and inorder

```python
class TreeNode:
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
print(is_bst_wrong(t), is_bst(t), is_bst_inorder(t))    # True False False
```

- Lines 5–13: The tempting check compares each node with its own children only. It accepts the tree on line 37, where 3 sits in 5's right subtree.
- Lines 15–18: **Bounds.** Each node is passed the open interval its key must lie in. The root may be anything (`−∞` to `+∞`).
- Lines 19–22: Going left, the upper bound tightens to the current key (everything there must be smaller); going right, the lower bound rises to it. A node therefore inherits the constraints of **all** its ancestors, not just its parent: in the test, 3 gets the interval `(5, 6)` and fails.
- Lines 24–35: **Inorder.** By the theorem in section D, a binary tree is a BST exactly when its inorder is strictly increasing, so walk it iteratively and compare each key with the previous one. `prev is not None` (not `if prev`) matters: a previous key of 0 is falsy.
- Lines 37–38: Prints `True False False`. Both correct versions are `O(n)` time; bounds uses `O(h)` stack, and the inorder version can stop at the first violation.

### Listing 4: Minimum, floor, ceiling, successor and range queries

```python
class TreeNode:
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

root = None
for k in [8, 3, 10, 1, 6, 14, 4, 7, 13]:
    root = insert(root, k)
print(minimum(root), floor(root, 5), ceiling(root, 11), successor(root, 8))   # 1 4 13 10
print(keys_between(root, 4, 10, []))                                          # [4, 6, 7, 8, 10]
```

- Lines 14–17: The minimum is the leftmost node: every step left goes to smaller keys, and a node with no left child has nothing smaller below it. (The maximum is the mirror image.)
- Lines 19–30: **Floor.** A key `≤ x` is remembered and the walk continues **right**, where larger keys that might still be `≤ x` live; a key `> x` sends the walk left. The proof is in section D. `floor(root, 5)` sees 8 (go left), 3 (candidate, go right), 6 (go left), 4 (candidate, go right), `None`: answer 4.
- Lines 32–43: **Ceiling** swaps the roles of left and right.
- Lines 45–54: **Successor** without parent pointers: it is the ceiling of `key + ε`, so remember every node where the walk turned left. If the key has a right subtree, the walk ends at that subtree's minimum, the last left turn; otherwise the answer is the nearest ancestor where the walk went left.
- Lines 56–66: **Range query.** An inorder traversal that skips subtrees that cannot contain keys in range: the left subtree only if `lo < root.val`, the right only if `root.val < hi`. It visits the `k` answers plus at most two root-to-leaf boundary paths: `O(h + k)`.
- Lines 68–72: On the running example: minimum 1; floor(5) = 4; ceiling(11) = 13; successor(8) = 10; keys in `[4, 10]` are 4, 6, 7, 8, 10.

### Listing 5: A balanced BST from a sorted list in O(n)

```python
class TreeNode:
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
print(height(big), inorder(big) == list(range(1000)))   # 9 True
```

- Lines 5–12: The middle key splits the rest into two halves of sizes differing by at most one, which become the left and right subtrees. Indices instead of slices keep it `O(n)`: each key becomes one node with `O(1)` work.
- Lines 7–11: It is a BST: everything in `keys[lo:mid]` is smaller than `keys[mid]` and everything in `keys[mid+1:hi]` larger, because the list is sorted. Its height is `⌊log₂ n⌋` because a range of size `m` splits into parts of size at most `⌊m/2⌋`, so after `d` levels the ranges have size at most `⌊n/2ᵈ⌋`.
- Lines 20–23: Seven keys give the perfect tree 4(2(1, 3), 6(5, 7)); 1,000 keys give height 9, the minimum `⌊log₂ 1000⌋`. Use this to rebuild a degenerate BST: inorder to a sorted list (`O(n)`), then `from_sorted` (`O(n)`).

### Listing 6: Size-augmented BST: select and rank in O(h) [Advanced]

```python
class Node:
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
print(root.size, select(root, 1), select(root, 5), select(root, 9), rank(root, 7))   # 9 1 7 14 4
```

- Lines 1–8: Each node stores the number of nodes in its subtree. `size(None)` is 0, which keeps the formulas free of special cases.
- Lines 10–20: Insert recomputes `size` on the way back up the path, after the child has been updated. A duplicate returns early so the sizes are not changed. Delete would do the same along its path.
- Lines 22–33: **Select.** With `L` keys in the left subtree, this node is the `(L + 1)`-th smallest in its subtree. Go left for smaller `k`; go right for larger `k`, subtracting the `L + 1` keys skipped. One path: `O(h)`.
- Lines 35–44: **Rank** walks like a search for `x`; each right turn passes the node and its whole left subtree, all of which are less than `x`.
- Lines 46–49: Nine distinct keys (the second 6 is ignored). Sorted they are 1 3 4 6 7 8 10 13 14: the 1st is 1, the 5th is 7, the 9th is 14, and four keys (1, 3, 4, 6) are below 7.

## What it costs

| Operation | Best | Average | Worst | Space | Why |
| --- | --- | --- | --- | --- | --- |
| search, insert, delete | `O(1)` (key at the root) | `O(log n)` for random insertion orders | `Θ(n)` (a chain) | `O(1)` iterative, `O(h)` recursive | Each walks one root-to-leaf path, one comparison per level. Delete adds a second walk to the successor, still on one path. Average depth for random orders is about `2 ln n`. |
| min, max, floor, ceiling, successor | – | – | `O(h)` | `O(1)` | One downward walk; each step discards a subtree that cannot hold the answer. |
| inorder (sorted output) | – | – | `Θ(n)` | `O(h)` | A full traversal; the BST invariant makes its order sorted. |
| keys in `[lo, hi]` | – | – | `O(h + k)` | `O(h)` | Visits the `k` answers plus at most two boundary paths of length `h`. |
| `k`-th smallest | – | – | `O(h + k)`; `O(h)` with subtree sizes | `O(h)` | Stop the iterative inorder after `k` pops; with sizes, one path decides. |
| validate | – | – | `Θ(n)` | `O(h)` | Every node must be checked against its bounds (or its inorder neighbour). |
| build by `n` insertions | `Θ(n log n)` | `Θ(n log n)` for random orders | `Θ(n²)` for sorted input | `O(n)` | The `i`-th insert costs the depth it lands at. Sorted input: `0 + 1 + … + (n − 1)`. Measured: 5,000 sorted keys 1.54 s, shuffled 0.012 s. |
| build from a sorted list (middle first) | – | – | `Θ(n)` | `O(log n)` recursion | One node per key with `O(1)` work; height `⌊log₂ n⌋`. |

`n` is the number of keys, `h` the height, `k` the number of keys reported. `h` ranges from `⌊log₂ n⌋` to `n − 1`; only a self-balancing tree guarantees the low end. **Theory against practice:** even at equal height, a Python BST is several times slower than `bisect` on a sorted list (1.47 s against 0.40 s for `10⁵` lookups in `10⁶` keys), because each step follows a pointer to a separate object.

## Worked examples

### Searching: a hit and a miss

In the running example 8(3(1, 6(4, 7)), 10(·, 14(13, ·))), trace the search for 7 and for 11. How many comparisons does each make, and where would 11 be inserted?

**Step 1.** **Search 7.** At 8: 7 < 8, go left. At 3: 7 > 3, go right. At 6: 7 > 6, go right. At 7: found. Four nodes visited.

```text
tree, children indented under their parent:
8 *
  3 *
    1
    6 *
      4
      7 *
  10
    (empty)
    14
      13
      (empty)
* = highlighted
```

**Step 2.** **Why the right subtree of 8 was safe to skip:** every key there is greater than 8, so none can be 7. Each comparison removes a whole subtree from consideration.

**Step 3.** **Search 11.** At 8: go right. At 10: 11 > 10, go right. At 14: 11 < 14, go left. At 13: 11 < 13, go left: `None`. 11 is not in the tree. Four nodes visited.

```text
tree, children indented under their parent:
8 *
  3
    1
    6
      4
      7
  10 *
    (empty)
    14 *
      13 *
      (empty)
* = highlighted
```

**Step 4.** **Insert 11.** The search ended at the empty left slot of 13, so 11 becomes 13's left child. Check the invariant along the path: 11 is right of 8 (11 > 8), right of 10 (11 > 10), left of 14 (11 < 14) and left of 13 (11 < 13). All correct.

**Step 5.** **Cost.** Both searches visit at most `h + 1 = 4` nodes (the height is 3). In a chain of the same 9 keys, a search for 14 would visit all 9.

**Takeaway:** A BST search is a walk down one path, choosing a side by one comparison per node. A miss ends at the exact empty slot where an insert would attach the key.

### Same keys, different orders, different trees

Insert 1 … 7 in the orders (a) 4, 2, 6, 1, 3, 5, 7 and (b) 1, 2, 3, 4, 5, 6, 7 and (c) 4, 1, 2, 3, 6, 5, 7. Give each height and the total number of comparisons needed to build it.

**Step 1.** **(a) 4, 2, 6, 1, 3, 5, 7.** 4 is the root; 2 and 6 its children; the rest fill the third level. A perfect tree: height 2. Comparisons: each key costs its depth: `0 + 1 + 1 + 2 + 2 + 2 + 2 = 10`.

```text
tree, children indented under their parent:
4
  2
    1
    3
  6
    5
    7
```

**Step 2.** **(b) sorted.** Each key goes right of all earlier keys: a chain, height 6. Comparisons `0 + 1 + … + 6 = 21`. In general sorted input costs `n(n − 1)/2`: quadratic.

```text
tree, children indented under their parent:
1
  (empty)
  2
    (empty)
    3
      (empty)
      4
        (empty)
        5
          (empty)
          6
            (empty)
            7
```

**Step 3.** **(c) 4, 1, 2, 3, 6, 5, 7.** Root 4. 1 goes left; 2 right of 1; 3 right of 2: a zigzag of length 3 on the left. 6, 5, 7 make a balanced right side. Height 3; comparisons `0 + 1 + 2 + 3 + 1 + 2 + 2 = 11`.

```text
tree, children indented under their parent:
4
  1
    (empty)
    2
      (empty)
      3
  6
    5
    7
```

**Step 4.** **All three are valid BSTs** with the same inorder 1 2 3 4 5 6 7. The invariant fixes the order of keys, not the shape. Which shape you get is decided entirely by the first key (the root), then the first key on each side, and so on.

**Takeaway:** The insertion order decides the shape, and the shape decides the cost. Sorted input is the worst case: `Θ(n²)` to build, `Θ(n)` per search.

### Validating with bounds

Is 5(4, 6(3, 7)) a BST? Show why checking each node against its children says yes, and trace the bounds check from listing 3 to show it is not.

**Step 1.** **Parent-child pairs.** 4 < 5 < 6 at the root; 3 < 6 < 7 at node 6. Every pair is in order, so the local check returns `True`.

```text
tree, children indented under their parent:
5
  4
  6
    3 *
    7
* = highlighted
```

**Step 2.** **But** 3 is in 5's right subtree, and the invariant requires every key there to exceed 5. The inorder is 4 5 3 6 7, which is not increasing. A search for 3 compares with 5 and goes **left**, finds 4, goes left again, and reports "not found", even though 3 is in the tree.

**Step 3.** **Bounds trace.** `is_bst(5, −∞, ∞)`: 5 is in range. Left: `is_bst(4, −∞, 5)`: fine, and its children are `None`.

**Step 4.** **Right:** `is_bst(6, 5, ∞)`: fine. Its left child: `is_bst(3, 5, 6)`: 3 is not in `(5, 6)`, so return `False`, and `False` propagates to the root.

**Step 5.** **Why bounds work.** Claim: `is_bst(v, lo, hi)` returns `True` exactly when the subtree at `v` is a BST with all keys in `(lo, hi)`. By induction: a node passes when its key is in range, its left subtree is a BST within `(lo, v)` and its right within `(v, hi)`, which is precisely "BST at `v` with keys in `(lo, hi)`". Called with `(−∞, ∞)` at the root, it decides the whole question. Each node is checked once: `O(n)`.

**Takeaway:** A node is constrained by **all** of its ancestors. Pass the allowed interval down (or check that the inorder is increasing); never compare only with the children.

### Deleting a leaf, a one-child node and a two-children node

From the running example, delete 13, then 14, then 3, then the root 8. Show the tree after each deletion, name the case, and check the invariant at the nodes that changed.

**Step 1.** **Delete 13: a leaf (case 1).** The search goes 8 → 10 → 14 → 13. 13 has no children, so 14's left pointer becomes `None`. No comparisons change.

```text
tree, children indented under their parent:
8
  3
    1
    6
      4
      7
  10
    (empty)
    14 *
      (empty)
      (empty)
* = highlighted
```

**Step 2.** **Delete 14: now also a leaf.** 10's right pointer becomes `None`. (Had 13 still been there, 14 would have had one child and case 2 would splice 13 up to be 10's right child: 13 > 10, still valid.)

```text
tree, children indented under their parent:
8
  3
    1
    6
      4
      7
  10 *
    (empty)
    (empty)
* = highlighted
```

**Step 3.** **Delete 3: two children (case 3).** Its successor is the minimum of its right subtree 6(4, 7): go to 6, then left to 4, which has no left child. Copy 4 into the node that held 3, then delete the old 4 (a leaf) from the right subtree.

```text
tree, children indented under their parent:
8
  4 *
    1
    6
      (empty)
      7
  10
* = highlighted
```

**Step 4.** **Check at the changed node (now 4).** Left subtree {1}: all smaller than 4, because they were smaller than 3. Right subtree {6, 7}: all larger than 4, because 4 was the smallest key there and is now gone. Ancestor 8: 4 is still in its left subtree and 4 < 8. Valid.

**Step 5.** **Delete 8, the root: two children.** Successor: right once to 10, which has no left child, so 10 is the successor. Copy 10 into the root and delete the old 10 from the right subtree; it is a leaf, so the root's right pointer becomes `None`. The tree is 10(4(1, 6(·, 7)), ·), inorder 1 4 6 7 10.

```text
tree, children indented under their parent:
10 *
  4
    1
    6
      (empty)
      7
  (empty)
* = highlighted
```

**Step 6.** **Cost and a caution.** Each deletion walked at most two paths (to the node, then to its successor): `O(h)`. Notice that always using the successor removes keys from right subtrees and makes the tree lean left over many deletions; alternating between successor and predecessor, or using a balanced tree, avoids the drift.

**Takeaway:** Leaf: remove. One child: splice the child up. Two children: replace the key with its successor (the minimum on the right), then delete the successor, which has at most one child.

## Mistakes and edge cases

### Validating with parent-child comparisons only

5(4, 6(3, 7)) passes a local check but is not a BST. Pass bounds down, or check that the inorder is strictly increasing.

### Using `int` sentinels for the bounds

Starting the bounds at `-2**31` and `2**31 - 1` fails when a key equals one of them (a node holding `2³¹ − 1` is rejected by `lo < val < hi`). Use `float("-inf")` and `float("inf")`, or `None` for "no bound".

### Forgetting to reconnect the returned subtree

Recursive insert and delete return the new root of the subtree. Calling `insert(root.left, key)` without assigning the result to `root.left` loses the new node; calling `delete(root, key)` without `root = …` keeps a deleted root when the root itself was removed.

### Deleting a two-children node by promoting one child

Replacing the node with its left child leaves the left child with **three** subtrees to hold (its own two plus the deleted node's right subtree). Use the successor (or predecessor), which has at most one child.

### "BST operations are O(log n)"

They are `O(h)`. `h = O(log n)` on average for random insertion orders and always for self-balancing trees, but a plain BST built from sorted data has `h = n − 1`. Say "`O(h)`: `O(log n)` if balanced".

### Duplicates

Decide the policy before coding: ignore, count, or "equal goes right". The validator must use the same rule: with "equal goes right", the condition becomes `lo <= val < hi`. Inconsistent rules make searches miss keys that are present.

### Deleting the root, and the empty tree

The root can be deleted (the tree may become empty, so `delete` returns `None`), and every operation must accept `None`. Test: empty tree, single node, delete root with 0, 1 and 2 children.

### Ignoring the BST property

A generic binary-tree solution is correct on a BST but usually slower. The lowest common ancestor in a BST needs no recursion over both sides: walk down until `p` and `q` fall on different sides (`O(h)`, exercise 2). Range sums can skip whole subtrees. Always ask: "where does the ordering let me skip work?"

## Summary

- **Invariant:** for every node, all keys in the left subtree are smaller and all keys in the right subtree are larger. It is about whole subtrees, not just children.
- A binary tree is a BST **if and only if** its inorder is strictly increasing. Inorder lists a BST's keys in sorted order.
- **Search:** compare, go left or right, stop at the key or at `None`. **Insert:** search, attach a leaf at the empty slot where the search ended.
- **Delete:** leaf → remove; one child → splice it up; two children → copy in the successor (minimum of the right subtree, which has no left child) and delete it below.
- **Ordered queries** in `O(h)`: min/max, floor/ceiling (remember the candidate, keep walking), successor (last left turn), range in `O(h + k)`, `k`-th smallest in `O(h + k)` or `O(h)` with subtree sizes.
- **Everything is `O(h)`.** `h` is about `2 ln n` on average for random orders, but `n − 1` for sorted input (`Θ(n²)` to build). Real data is often sorted, hence self-balancing trees.
- **Validate** with bounds passed down from all ancestors (`±∞` at the root), or by checking that the inorder increases. Never compare only with the children.
- Build a balanced BST from sorted keys "middle first" in `O(n)`, height `⌊log₂ n⌋`.
- **Choose:** hash table for exact-key lookups only; sorted array for static ordered data; balanced BST for changing ordered data. Python: `bisect` on a list or `sortedcontainers`.
- Augment nodes with subtree sizes for rank and select in `O(h)`. [Advanced]

### Templates

#### Walk down one path

```python
node = root
while node and node.val != key:
    node = node.left if key < node.val else node.right
return node
```

#### Delete

```python
def delete(root, key):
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
    return root
```

#### Validate with bounds

```python
def ok(node, lo=float("-inf"), hi=float("inf")):
    if node is None:
        return True
    return (lo < node.val < hi
            and ok(node.left, lo, node.val)
            and ok(node.right, node.val, hi))
```

#### Floor (largest key ≤ x)

```python
best = None
while node:
    if node.val <= x:
        best = node.val
        node = node.right
    else:
        node = node.left
return best
```

## Practice problems

### Search in a BST

- Level: beginner
- Patterns: BST property
- On the page: https://sanoy24.github.io/dsa-academy-site/binary-search-trees/#pr-binary-search-trees-search

Given the root of a BST and a value, return the node holding that value (so the subtree rooted there), or `None` if it is absent. Use the ordering: do not visit the whole tree.

#### Examples

```text
root = [4, 2, 7, 1, 3], val = 2
=> [2, 1, 3]

root = [4, 2, 7, 1, 3], val = 5
=> []

root = [], val = 1
=> []
```

#### Constraints

- `0 ≤ n ≤ 5000`
- keys are distinct

#### Hints

1. Compare the value with the root. Which subtree could contain it?
2. Move to that subtree and repeat. When do you stop?
3. A loop with `node = node.left if val < node.val else node.right` is enough.

#### Brute force

Ignore the ordering: search the whole tree recursively, left and right.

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

def search_bst(root, val):
    if root is None or root.val == val:
        return root
    return search_bst(root.left, val) or search_bst(root.right, val)
```

Time: `O(n)`. Space: `O(h)`.

#### Optimized solution

Walk down one path, choosing the side by one comparison per node.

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

def search_bst(root, val):
    node = root
    while node is not None and node.val != val:
        node = node.left if val < node.val else node.right
    return node
```

Time: `O(h)`. Space: `O(1)`.

#### Why it works

Loop invariant: if `val` is in the tree, it is in the subtree rooted at `node`. When `val < node.val`, every key in the right subtree is larger than `node.val` and so larger than `val`; only the left subtree can contain it (and symmetrically). The loop ends at the value or at `None`, and in the second case the invariant shows the value is absent. One node per level: `O(h)`.

### Range sum of a BST

- Level: easy
- Patterns: BST property, Tree DFS/BFS
- On the page: https://sanoy24.github.io/dsa-academy-site/binary-search-trees/#pr-binary-search-trees-range-sum

Return the sum of all keys in the BST that lie in the inclusive range `[low, high]`. Skip subtrees that cannot contain keys in the range.

#### Examples

```text
root = [10, 5, 15, 3, 7, None, 18], low = 7, high = 15
=> 32

root = [10, 5, 15, 3, 7, 13, 18, 1, None, 6], low = 6, high = 10
=> 23

root = [5], low = 6, high = 9
=> 0
```

- 7 + 10 + 15.
- 6 + 7 + 10.

#### Constraints

- `1 ≤ n ≤ 2 × 10⁴`
- keys are distinct
- `low ≤ high`

#### Hints

1. Summing every node in range works for any binary tree. What does the BST property let you skip?
2. If a node's key is less than `low`, can anything in its left subtree be in range?
3. Recurse left only if `node.val > low`, and right only if `node.val < high`.

#### Brute force

Visit every node and add the keys that fall in the range.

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

def range_sum_bst(root, low, high):
    if root is None:
        return 0
    here = root.val if low <= root.val <= high else 0
    return here + range_sum_bst(root.left, low, high) + range_sum_bst(root.right, low, high)
```

Time: `Θ(n)`. Space: `O(h)`.

#### Optimized solution

The same traversal, pruned: skip the left subtree when the key is ≤ low and the right subtree when the key is ≥ high.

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
    return total
```

Time: `O(h + k)` for `k` keys in range. Space: `O(h)`.

#### Why it works

If `node.val ≤ low`, every key in the left subtree is less than `node.val`, hence less than `low`: none of them is in range, so skipping them loses nothing. Symmetrically for the right subtree when `node.val ≥ high`. Every other subtree is explored, so every key in range is added exactly once. The nodes visited are the `k` keys in range plus nodes on the two boundary paths (towards `low` and towards `high`), `O(h + k)`; the brute force always visits all `n`.

### Validate a binary search tree

- Level: medium
- Patterns: BST property, Tree DFS/BFS
- On the page: https://sanoy24.github.io/dsa-academy-site/binary-search-trees/#pr-binary-search-trees-validate

Return `True` if the binary tree is a valid BST: for every node, all keys in its left subtree are **strictly** less than its key and all keys in its right subtree are **strictly** greater.

#### Examples

```text
root = [2, 1, 3]
=> True

root = [5, 1, 4, None, None, 3, 6]
=> False

root = [5, 4, 6, None, None, 3, 7]
=> False
```

- 4 is in 5's right subtree but smaller than 5.
- Every parent-child pair is ordered, but 3 is in 5's right subtree.

#### Constraints

- `1 ≤ n ≤ 10⁴`
- `−2³¹ ≤` keys `≤ 2³¹ − 1`

#### Hints

1. Find a tree where every node is ordered correctly with its children but which is not a BST.
2. Each node must respect every ancestor, not just its parent. What range of keys is allowed at a node?
3. Pass `(lo, hi)` down: the left child gets `(lo, node.val)`, the right child `(node.val, hi)`. Or check that the inorder is strictly increasing.

#### Brute force

Apply the definition literally: at every node, compare its key with the max of the left subtree and the min of the right subtree, computed from scratch.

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
    return is_valid_bst(root.left) and is_valid_bst(root.right)
```

Time: `O(n²)` worst. Space: `O(n)`.

#### Optimized solution

Pass the open interval (lo, hi) that each key must lie in, tightening it at every step down.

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
    return True
```

Time: `Θ(n)`. Space: `O(h)`.

#### Why it works

The interval attached to a node is the intersection of the constraints from all its ancestors: going left from `a` adds "less than `a`", going right adds "greater than `a`". So a tree is a BST exactly when every node lies in its interval (worked example 3 gives the induction). The bounds start at `±∞` rather than at the extreme 32-bit values, so keys equal to `−2³¹` or `2³¹ − 1` are handled. Each node is checked once: `Θ(n)`. The brute force is the definition itself, but it rebuilds the key lists of every subtree: `O(n²)` on a chain.

### K-th smallest key in a BST

- Level: medium
- Patterns: BST property, Tree DFS/BFS
- On the page: https://sanoy24.github.io/dsa-academy-site/binary-search-trees/#pr-binary-search-trees-kth-smallest

Return the `k`-th smallest key (1-based) in a BST. Do it in `O(h + k)` time, stopping as soon as the answer is known.

#### Examples

```text
root = [3, 1, 4, None, 2], k = 1
=> 1

root = [5, 3, 6, 2, 4, None, None, 1], k = 3
=> 3

root = [1], k = 1
=> 1
```

#### Constraints

- `1 ≤ k ≤ n ≤ 10⁴`

#### Hints

1. Which traversal lists a BST's keys in increasing order?
2. You do not need the whole list: count visits during the traversal.
3. Use the iterative inorder and return at the `k`-th pop.

#### Brute force

Collect the full inorder list, then index it.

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

def kth_smallest(root, k):
    keys = []
    def go(node):
        if node:
            go(node.left)
            keys.append(node.val)
            go(node.right)
    go(root)
    return keys[k - 1]
```

Time: `Θ(n)`. Space: `O(n)`.

#### Optimized solution

Iterative inorder that stops at the k-th visited node.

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
        node = node.right
```

Time: `O(h + k)`. Space: `O(h)`.

#### Why it works

The inorder of a BST is its keys in increasing order (section D), and the iterative inorder pops nodes in exactly that order, so the `k`-th pop is the `k`-th smallest key. Before the first pop the walk descends one path (`O(h)`); after that, each further pop costs amortized `O(1)`, because every node is pushed once and popped once, and only nodes on the path to the answer or before it are touched: `O(h + k)`. **Follow-up** (asked often): if the tree changes and `k`-th queries are frequent, store subtree sizes in the nodes and answer in `O(h)` (listing 6).

### Delete a node from a BST

- Level: hard
- Patterns: BST property
- On the page: https://sanoy24.github.io/dsa-academy-site/binary-search-trees/#pr-binary-search-trees-delete-node

Delete the node with key `key` from the BST, if it exists, and return the (possibly new) root. The result must be a valid BST containing every other key. Aim for `O(h)`.

#### Examples

```text
root = [5, 3, 6, 2, 4, None, 7], key = 3
=> [5, 4, 6, 2, None, None, 7]

root = [5, 3, 6, 2, 4, None, 7], key = 0
=> [5, 3, 6, 2, 4, None, 7]

root = [], key = 0
=> []
```

- Replacing 3 with its successor 4. Any valid BST holding 2, 4, 5, 6, 7 is accepted; the tests check `keys_inorder(result)`, which is sorted exactly when the result is a BST.
- 0 is not in the tree.

#### Constraints

- `0 ≤ n ≤ 10⁴`
- keys are distinct

#### Hints

1. Find the node first. What are the possible numbers of children it can have?
2. Zero or one child: the child (or `None`) can take the node's place directly.
3. Two children: which key could replace the deleted one without breaking the invariant on either side? Where is it, and how many children can it have?
4. Write the function recursively so that each call returns the new root of its subtree, and assign the result back to `root.left` or `root.right`.

#### Brute force

Collect the inorder (sorted) keys, remove the key from the list, and rebuild a balanced BST from what remains.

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
    return make(0, len(keys))
```

Time: `Θ(n)`. Space: `O(n)` (every node is replaced).

#### Optimized solution

Search recursively; splice out a node with at most one child; for two children, copy in the successor and delete the successor from the right subtree.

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
    return root
```

Time: `O(h)`. Space: `O(h)` recursion.

#### Why it works

**Finding the node** is a BST search, so the recursion follows one path, and each call returns its subtree's new root, which the caller stores in the right pointer.

**At most one child.** Returning the other child (or `None`) moves that whole subtree up one level into the deleted node's position. It stays inside the same subtree of every ancestor, so every ancestor's invariant still holds, and the moved subtree itself is untouched.

**Two children.** The successor `s` (minimum of the right subtree) exists and has no left child. After copying, the node holds `s`: all left keys were smaller than the old key, which is smaller than `s`; all remaining right keys are larger than `s` (it was their minimum); and `s` was already in the same subtree of every ancestor. Deleting `s` from the right subtree is then a zero-or-one-child deletion. ∎

**Cost.** At most two walks down one path: `O(h)`. The brute force is correct (and even rebalances), but it rebuilds the whole tree for a single deletion and changes the identity of every node.

### BST iterator with O(h) memory

- Level: interview
- Patterns: BST property, Data-structure design, Stack simulation
- On the page: https://sanoy24.github.io/dsa-academy-site/binary-search-trees/#pr-binary-search-trees-bst-iterator

Design a class `BSTIterator(root)` that returns the keys of a BST in increasing order, one at a time: `next()` returns the next key and `has_next()` says whether one remains. Both should run in **amortized** `O(1)` time, and the iterator may use only `O(h)` memory, so it cannot copy all keys into a list.

#### Examples

```text
root = [7, 3, 15, None, None, 9, 20]; next, next, has_next, next, has_next, next, next, has_next
=> 3, 7, True, 9, True, 15, 20, False

root = [1]; has_next, next, has_next
=> True, 1, False
```

#### Constraints

- `1 ≤ n ≤ 10⁵`
- `next` is only called when `has_next()` is `True`

#### Hints

1. Flattening the tree into a sorted list makes `next` trivial. What does it cost in memory?
2. The iterative inorder traversal pauses naturally after each pop. What does its state consist of?
3. Keep the stack as the iterator's state. `next()` pops a node, then pushes the left spine of its right subtree.
4. Why is that amortized `O(1)` even though one `next` can push `h` nodes?

#### Brute force

Flatten the tree into a sorted list up front and walk an index through it.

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
        return self.i < len(self.keys)
```

Time: `Θ(n)` to construct, `O(1)` per call. Space: `Θ(n)`.

#### Optimized solution

The iterative inorder's stack is the iterator state: it holds the ancestors still to be visited, deepest (smallest) on top.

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
        return bool(self.stack)
```

Time: `O(1)` amortized per call, `O(h)` worst for one call. Space: `O(h)`.

#### Why it works

**Order.** This is listing 2 of [Tree Traversals](https://sanoy24.github.io/dsa-academy-site/tree-traversals/index.md)'s iterative inorder, cut into pieces: the constructor does the first walk left, and each `next` does one pop, one visit and one walk left from the right child. Its pops come in inorder, which for a BST is increasing order.

**Invariant:** the stack holds, from top to bottom, the unvisited nodes whose left subtrees have been fully returned, in increasing key order; the top is the smallest key not yet returned. The constructor establishes it (the left spine of the root, smallest at the top). `next` returns the top `x`; the next smallest key is either in `x`'s right subtree (its minimum, found by the left walk now pushed above everything) or, if that subtree is empty, the node below `x` on the stack. Either way the invariant holds again.

**Amortized cost.** Over a complete iteration every node is pushed exactly once and popped exactly once, so `n` calls to `next` do `O(n)` total work: `O(1)` amortized, although one call can push up to `h` nodes. **Memory:** the stack holds at most one node per level, `O(h)`, against `Θ(n)` for the flattened list.

Next chapter: [Balanced Trees and AVL Rotations](https://sanoy24.github.io/dsa-academy-site/avl-trees/index.md)
