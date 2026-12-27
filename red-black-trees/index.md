---
title: "Red-Black Trees"
description: "The five red-black tree rules and why they work, 2-3-4 trees, black height, and the insertion fixup cases in Python. 5 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/red-black-trees/
chapter: 25
part: "Data Structures"
label: Advanced/Optional
prerequisites: ["avl-trees"]
updated: 2026-12-24
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Red-Black Trees

The balancing scheme behind most library ordered maps.

Chapter 25 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- State the red-black rules precisely (colours, black root and NIL leaves, no red node with a red child, equal black height on every path) and check them on a tree.
- Prove that a red-black tree with `n` keys has height at most `2 log₂(n + 1) − 1`, through the black-height lemma.
- Read a red-black tree as a 2-3-4 tree (a black node plus its red children is one multi-key node), and use that view to explain why the rules are what they are.
- Insert into a red-black tree: add a red leaf and repair a red-red violation with the three fixup cases (recolour, or one or two rotations), proving that the rules hold afterwards and that at most two rotations happen.
- Implement the left-leaning variant (LLRB) in a dozen lines, and follow the four deletion cases of the classic tree.
- Compare red-black and AVL trees in theory and by measurement, and name where red-black trees are used in practice.

**Builds on:**

- [Balanced Trees and AVL Rotations](https://sanoy24.github.io/dsa-academy-site/avl-trees/index.md): You need rotations (left and right, why they preserve inorder, which heights they change), the idea of repairing a local invariant on the way up after an insertion or deletion, and the notion of a balanced family of trees. The BST deletion cases (with the inorder successor) come from [Binary Search Trees](https://sanoy24.github.io/dsa-academy-site/binary-search-trees/index.md).

## Introduction

When you write `TreeMap` in Java, `std::map` in C++ or use the Linux kernel's process scheduler and timers, the ordered structure underneath is a **red-black tree**. It is the most widely deployed balanced search tree, and it got there not by being the shortest (AVL trees are shorter) but by doing very little work per update: an insertion needs at most two rotations and a deletion at most three, plus some recolouring.

The idea is easiest to see in a different kind of tree. Imagine a search tree in which a node may hold one, two or three keys, and **all leaves are at exactly the same depth**. Such a tree is perfectly balanced by construction. A red-black tree is that tree written with binary nodes: a node holding several keys is drawn as a black node with one or two **red** children glued to it. The red-black rules are simply the conditions that make this translation work.

This chapter states the rules, proves the height bound they give, implements insertion (and the simpler left-leaning variant), walks through deletion, and measures how red-black trees compare with AVL trees.

**Predict:** A red-black tree allows one path from the root to be up to twice as long as another. For `10⁶` keys inserted in sorted order, the minimum possible height is 19. Guess the height of the classic red-black tree that results (in edges).

**Answer:** 36. **36** (measured with listing 2). The bound is `2 log₂(n + 1) − 1 ≈ 38.9`. Sorted insertion pushes a red-black tree close to its worst case, while an AVL tree on the same input reaches the minimum, 19. On random input the two are close (24 against 23). Both are `O(log n)`; red-black trades some height for cheaper updates.

## What a red-black tree is, and what to remember

A red-black tree is a BST in which every node carries one extra bit, its **colour** (red or black), and the colours obey a few rules that keep the tree balanced. Search, minimum, floor, successor and range queries are the plain BST algorithms and ignore colours. Insert and delete do the BST operation and then repair the colours with recolourings and rotations.

- **Guarantee:** height at most `2 log₂(n + 1)`, so every operation is `O(log n)` in the worst case.
- **Cheap updates:** at most 2 rotations per insertion and 3 per deletion (recolourings can go further up, but cost `O(1)` each).
- **Where:** Java `TreeMap`/`TreeSet`, C++ `std::map`/`std::set` (libstdc++ and libc++), the Linux kernel's `rbtree` (timers, `epoll`, the CFS and EEVDF schedulers), and Java 8+ `HashMap` buckets that grow past 8 entries.
- **Python:** no red-black tree in the standard library; `sortedcontainers.SortedList` is the usual ordered container.

> **What interviewers expect**
>
> **Essential:** knowing that red-black trees are balanced BSTs with `O(log n)` worst-case operations and that language libraries use them, so "use a `TreeMap`" is a legitimate `O(log n)` answer. **Rare:** writing red-black insertion from memory. Being able to state the rules and explain why they bound the height is a strong senior-level answer.

## The five rules and black height

*Advanced/Optional*

Treat every missing child as a special **NIL leaf** (in code, one shared sentinel node). A **red-black tree** is a BST whose nodes are coloured so that:

1. every node is red or black;
2. the root is black;
3. every NIL leaf is black;
4. a red node has **two black children** (no red node has a red child: "no red-red");
5. for every node `x`, all paths from `x` down to a NIL leaf contain the **same number of black nodes**.

The common number in rule 5 is the **black height** `bh(x)`. In this chapter it counts the black nodes on a path from `x` down to a NIL, including `x` if it is black and **not** counting the NIL. So `bh(NIL) = 0`, and a black leaf has `bh = 1`. (Some books also count the NIL; every proof shifts by one.)

```text
tree, children indented under their parent:
4 (black)
  2 (red)
    1 (black)
    3 (black)
  6 (red)
    5 (black)
    7 (black)
      (empty)
      8 (red)
```

A red-black tree (red nodes and the links into them drawn in red). Every path from the root to a NIL meets exactly 2 black nodes: for example 4 → 2 → 1 → NIL (4, 1) and 4 → 6 → 7 → 8 → NIL (4, 7). Its black height is 2.

> **Two trees that break the rules**
>
> **2B(1B, ·)**: the path 2 → 1 → NIL meets two black nodes, the path 2 → NIL (right) only one. Rule 5 fails. In fact no colouring of this shape works except making 1 red.
>
> **3B(2R(1R, ·), ·)**: 2 is red with a red child. Rule 4 fails. A chain of three nodes cannot be a red-black tree under any colouring: rule 5 at the root forces equal black counts on the 0-node and 2-node sides.

**Consequence for path lengths.** On any path from the root to a NIL, red nodes cannot be adjacent (rule 4) and the root is black, so there are at most as many red nodes as black ones. Every path has exactly `bh(root)` black nodes, so every path has between `bh` and `2 · bh` nodes: **no path is more than twice as long as any other**. That is the sense in which a red-black tree is balanced.

## The height bound

*Advanced/Optional*

> **Lemma: the subtree rooted at x has at least 2^bh(x) − 1 keys**
>
> By induction on the height of `x`. If `x` is a NIL, `bh(x) = 0` and the subtree has `0 = 2⁰ − 1` keys. Otherwise, a path from `x` down through a child `c` meets `bh(c)` black nodes from `c` downward, plus one more if `x` itself is black. So `bh(x) = bh(c) + 1` when `x` is black and `bh(x) = bh(c)` when `x` is red; either way `bh(c) ≥ bh(x) − 1`. By the induction hypothesis each child's subtree has at least `2^(bh(x) − 1) − 1` keys, so `x`'s subtree has at least `1 + 2 · (2^(bh(x) − 1) − 1) = 2^bh(x) − 1`. ∎

> **Theorem: a red-black tree with n keys has height h ≤ 2 log₂(n + 1) − 1**
>
> Take a longest path from the root down to a NIL. It has `h + 1` real nodes (`h` is the height in edges). The root is black and no two reds are adjacent, so at least `⌈(h + 1)/2⌉` of them are black: `bh(root) ≥ (h + 1)/2`. By the lemma,
>
> ```text
> n ≥ 2^bh(root) − 1 ≥ 2^((h + 1)/2) − 1,   so   h + 1 ≤ 2 log₂(n + 1)
> ```
>
> Hence `h ≤ 2 log₂(n + 1) − 1 = O(log n)`. ∎ Compare AVL: `h < 1.441 log₂(n + 1)`. The red-black bound is looser by a constant factor, which is the price of its cheaper updates.

**Measured** with listing 2 (CPython 3.13): inserting `10³, 10⁴, 10⁵, 10⁶` keys in **sorted** order gave heights 16, 23, 30, 36 (bound 18.9, 25.6, 32.2, 38.9; AVL gets 9, 13, 16, 19). In **random** order: 12, 15, 19, 24 (AVL: 11, 15, 19, 23). Sorted input is close to the red-black worst case; random input makes the two trees almost equally tall.

## Why these rules: red-black trees are 2-3-4 trees

*Advanced/Optional*

A **2-3-4 tree** is a search tree whose nodes hold 1, 2 or 3 keys (and then have 2, 3 or 4 children), with **all leaves at the same depth**. A node with keys `a < b` has three children: keys below `a`, keys between `a` and `b`, and keys above `b`. Because every leaf is at the same depth `d` and every node has at least 2 children, the tree has at least `2^(d+1) − 1` keys, so `d ≤ log₂(n + 1) − 1`: perfectly balanced.

**Translation.** Write each 2-3-4 node as a small binary tree: its middle key (or one of its two keys) as a **black** node, and the other keys as **red** children of it. A 1-key node is a lone black node; a 2-key node is a black node with one red child; a 3-key node is a black node with two red children. The red links are "glue" inside one 2-3-4 node; black links connect different 2-3-4 nodes.

```text
tree, children indented under their parent:
4 (black)
  2 (red)
    1 (black)
    3 (black)
  6 (red)
    5 (black)
    7 (black)
      (empty)
      8 (red)
```

The tree from the rules section read as a 2-3-4 tree: the root is the 3-key node [2 4 6], with children [1], [3], [5] and the 2-key node [7 8]. All four 2-3-4 leaves are at the same depth, which is exactly rule 5.

- **Rule 4 (no red-red)** says glue never chains: a 2-3-4 node has at most 3 keys.
- **Rule 5 (equal black height)** says every 2-3-4 leaf is at the same depth: black nodes are exactly the 2-3-4 nodes on a path.
- **Height:** the red-black height is at most twice the 2-3-4 height (each 2-3-4 level contributes one black node and at most one red), the factor 2 in the bound.

The insertion cases have 2-3-4 meanings too. Adding a red node is adding a key to an existing 2-3-4 node. If that node already had 3 keys (a black node with two red children), it overflows and must be **split**: the middle key moves up into the parent. In red-black terms, that split is the recolouring of case 1. A rotation (cases 2 and 3) just rearranges which key of a 2-3-4 node is drawn as the black one.

## Insertion: a red leaf and three fixup cases

*Advanced/Optional*

Insert the key as in a plain BST and colour the new node `z` **red**. Why red? A red leaf adds no black node to any path, so rule 5 still holds. The only rules that can now fail are rule 2 (if `z` is the root) and rule 4 (if `z`'s parent is red). The fixup removes that one red-red violation, moving it up the tree when necessary.

While `z`'s parent `p` is red: `p` is not the root (the root is black), so the grandparent `g` exists, and `g` is black (rule 4 held before). Let the **uncle** `u` be `g`'s other child. Suppose `p` is `g`'s left child (the other side is the mirror image):

After the loop, colour the root black (this fixes rule 2 if case 1 pushed red all the way up).

| Case | Situation | Action | Then |
| --- | --- | --- | --- |
| **1** | uncle `u` is **red** | colour `p` and `u` black, `g` red | set `z = g` and repeat: `g`'s parent may be red |
| **2** | `u` is black and `z` is an **inner** grandchild (`z` is `p`'s right child) | rotate left at `p` and set `z` to the old `p` | now `z` is an outer grandchild: case 3 |
| **3** | `u` is black and `z` is an **outer** grandchild (`z` is `p`'s left child) | colour `p` black, `g` red, rotate right at `g` | done: `p` is the black top of the subtree |

```text
tree, children indented under their parent:
20 (black)
  10 (red)
    5 (black)
      1 (red)
      (empty)
    15 (black)
  28 (black) *
    25 (red)
    30 (red)
* = highlighted
```

The result of inserting 28 into 20B(10R(5B(1R, ·), 15B), 30B(25R, ·)). 28 first went right of 25, its parent 25 is red and the uncle (30's right NIL) is black, and 28 is an inner grandchild. Case 2 rotates left at 25, case 3 recolours and rotates right at 30. Worked example 3 traces it.

> **Why the fixup is correct**
>
> **Loop invariant:** at the start of each iteration, `z` is red, the tree satisfies rules 1, 3 and 5, and the only possible violations are rule 2 (`z` is the red root) or rule 4 between `z` and its parent. It holds initially, as argued above.
>
> **Case 1.** `g` was black with two red children `p` and `u`. Making `p` and `u` black and `g` red keeps the number of black nodes on every path through `g`: each such path loses `g`'s black and gains `p`'s or `u`'s. So rule 5 holds. `z` and `p` are no longer both red, and the only possible new violation is between `g` (now red) and its parent: the invariant holds with `z = g`, two levels higher.
>
> **Case 2** is a rotation between two red nodes (`z` and `p`). Rotations do not change colours, and both nodes are red, so the black counts on all paths are unchanged: rule 5 holds, and the red-red pair is now in the outer position.
>
> **Case 3.** Before: `g` black, `p` red, `z` red (outer), `u` black. After recolouring `p` black and `g` red and rotating right at `g`: `p` is the black subtree root with red children `z` and `g`. Every path into the subtree still passes exactly one of `g`, `p` as a black node at this level, and the subtrees below (`z`'s children, `p`'s old right subtree, `u`) are all black-rooted or NIL, so rule 5 holds and no red node has a red child. The subtree root is black, so there is no violation with the node above: the loop ends.
>
> **Termination and cost.** Case 1 moves `z` up two levels; cases 2 and 3 end the loop. So there are `O(log n)` iterations, and **at most two rotations** in total (case 2 then case 3, once). Finally the root is coloured black, which cannot break rule 5 (it adds one black to every path) and fixes rule 2. ∎

**Measured:** classic red-black insertion did 0.58 rotations per insertion on random keys and 1.00 on sorted keys (AVL: about 0.70 rotation steps per random insertion). Recolouring chains in case 1 are `O(log n)` in the worst case but `O(1)` amortized over a sequence of operations (a known result about red-black trees; not proved here).

## Left-leaning red-black trees: the short version

*Advanced/Optional*

Sedgewick's **left-leaning red-black tree** (LLRB, 2008) adds one restriction: **red links lean left** (a red node is always a left child). Then a black node has at most one red child, so the tree corresponds to a **2-3 tree** (nodes with 1 or 2 keys) instead of a 2-3-4 tree, one-to-one. Insertion becomes a recursive BST insert followed by three local rules applied on the way back up:

1. right child red and left child black: **rotate left** (make the red link lean left);
2. left child red and its left child red: **rotate right** (two reds in a row become a node with two red children);
3. both children red: **flip colours** (children black, node red: splitting a temporary 3-key node and passing the middle key up).

Each LLRB rotation also transfers the colour: the node that rises takes the old top's colour, and the old top becomes red. Listing 4 is the whole insertion in about a dozen lines. The price is a few more rotations than the classic algorithm (LLRB insertion can rotate `O(log n)` times) and a deletion that is notoriously fiddly, which is why libraries keep the classic version. The bounds are the same: `O(log n)` height and time.

```text
tree, children indented under their parent:
M (black)
  E (black)
    C (black)
      A (red)
      (empty)
    L (black)
      H (red)
      (empty)
  R (black)
    P (black)
    X (black)
      S (red)
      (empty)
```

LLRB built from the keys S E A R C H X M P L. Every red link leans left. As a 2-3 tree: root [M]; below it [E] and [R]; leaves [A C], [H L], [P], [S X], all at the same depth.

**Sorted input.** Inserting 1, 2, …, n into an LLRB gives heights 9, 13, 16 for `n = 10³, 10⁴, 10⁵`: the minimum, like AVL, and much better than the classic algorithm's 16, 23, 30 on the same input. Random input gives 13, 17, 22.

## Deletion: the double-black fix

*Advanced/Optional*

Classic deletion first does BST deletion, with one change: instead of copying keys, it **moves nodes** (the `transplant` helper replaces one subtree by another). Let `y` be the node that is physically removed from its position: `z` itself if it has at most one child, otherwise `z`'s successor, which moves into `z`'s place and takes `z`'s colour. Let `x` be the node that moves into `y`'s old position (possibly the NIL sentinel).

- If `y` was **red**, nothing breaks: removing a red node changes no black count, cannot create a red-red pair, and `y` was not the root.
- If `y` was **black**, every path that went through `y` now has one black node too few. Think of `x` as carrying an **extra black** ("double black" if `x` is black, "red-and-black" if `x` is red). If `x` is red, colour it black: done. Otherwise run the fixup.

The fixup moves the extra black up, or gets rid of it by rotating. Let `x` be a left child (mirror otherwise) and `w` its **sibling**. Because `x` carries an extra black, `w`'s subtree has black height at least 1, so `w` is a real node.

| Case | Situation | Action |
| --- | --- | --- |
| **1** | `w` is red | colour `w` black and the parent red, rotate left at the parent. The new sibling is black: go to case 2, 3 or 4. |
| **2** | `w` black, both of `w`'s children black | colour `w` red (removing one black from `w`'s side as well) and move the extra black up: `x` = parent. If the parent is red, the loop ends and it is coloured black. |
| **3** | `w` black, `w`'s near (left) child red, far (right) child black | colour the near child black and `w` red, rotate right at `w`. Now the far child of the new sibling is red: case 4. |
| **4** | `w` black, `w`'s far (right) child red | `w` takes the parent's colour, the parent and the far child become black, rotate left at the parent. The extra black is absorbed: done. |

Case 2 is the only one that repeats, moving up one level without rotating. Cases 1, 3 and 4 rotate, and after case 4 the loop ends; case 1 leads to 2 (which then ends because the parent is red), 3 or 4. So a deletion performs **at most three rotations** (`1 → 3 → 4`). In 2-3-4 terms, case 2 is a **merge** of two nodes (pulling a key down from the parent) and cases 3–4 are **borrowing** a key from a sibling. Listing 3 implements it; worked example 5 traces a case 1 followed by case 2.

**Measured:** deleting all keys of a random `10⁵`-key tree in random order did 0.38 rotations per deletion (AVL: also about 0.38).

## Red-black or AVL?

*Advanced/Optional*

|  | AVL | Red-black (classic) | LLRB |
| --- | --- | --- | --- |
| worst-case height | `< 1.441 log₂(n + 1)` | `≤ 2 log₂(n + 1) − 1` | `≤ 2 log₂(n + 1) − 1` |
| height, `10⁶` sorted / random keys | 19 / 23 | 36 / 24 | minimum on sorted input |
| rotations per insert | ≤ 2 | ≤ 2 | `O(log n)` |
| rotations per delete | `O(log n)` | ≤ 3 | `O(log n)` |
| extra data per node | height (or 2 bits) | 1 bit | 1 bit |
| code size | medium | large (many cases, parent pointers) | small for insert, fiddly delete |

Both families are `O(log n)` for everything. AVL's stricter shape helps lookup-heavy workloads; red-black's bounded rotations help update-heavy workloads and make it easy to keep extra per-node data up to date (every rotation must refresh such data, and red-black does few). In practice the differences are small constant factors, and memory layout and cache behaviour matter as much. For data on disk, **B-trees** win by far: one node holds hundreds of keys, so a lookup touches `log_b n` disk pages instead of `log₂ n`.

## See it

```text
tree, children indented under their parent:
4 (black)
  2 (red)
    1 (black)
    3 (black)
  6 (red)
    5 (black)
    7 (black)
      (empty)
      8 (red)
```

A red-black tree of black height 2 (red nodes and links in red, black nodes solid). As a 2-3-4 tree: [2 4 6] above [1], [3], [5], [7 8].

```text
tree, children indented under their parent:
2 (black)
  1 (black)
  4 (black)
    3 (red)
    5 (red)
```

After inserting 1 … 5 with the classic algorithm. The 2-3-4 node [3 4 5] is "full": inserting 6 below it triggers case 1 (a split), recolouring 4 red.

```text
tree, children indented under their parent:
4 (black)
  2 (black)
    1 (black)
    3 (black)
  8 (black)
    6 (red)
      5 (black)
      7 (black)
    10 (black)
      9 (red)
      (empty)
```

LLRB after inserting 1 … 10 in order. The 2-3 tree it encodes: [4] over [2] and [6 8], with leaves [1], [3], [5], [7], [9 10], all at depth 2.

## The code

### Listing 1: Checking the rules

```python
RED, BLACK = "R", "B"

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

good = (4, "B", (2, "R", (1, "B", None, None), (3, "B", None, None)),
        (6, "R", (5, "B", None, None), (7, "B", None, (8, "R", None, None))))
print(check(good), is_red_black(good))            # 2 True
bad = (2, "B", (1, "B", None, None), None)        # 2 blacks on the left, 1 on the right
print(is_red_black(bad))                          # False
```

- Line 1: Colours as one-letter strings. A tree is a nested tuple `(key, color, left, right)`; `None` is a NIL leaf, which is black by rule 3.
- Lines 3–8: The function returns the **black height** of the subtree, counting the subtree's root if it is black but not the NIL, so a NIL returns 0.
- Lines 9–11: BST order, with bounds passed down from the ancestors exactly as in the BST validator.
- Lines 12–15: **Rule 4:** a red node may not have a red child. NIL children are black, so only real children need checking.
- Lines 16–20: **Rule 5**, bottom-up: the black counts of the two sides must agree; then this node adds 1 if it is black. If both sides agree at every node, every path from every node has the same count, by induction.
- Lines 22–29: Rule 2 (black root) is checked once at the top; rules 4 and 5 by `check`. Rules 1 and 3 hold by construction. `O(n)` time, `O(h)` stack.
- Lines 31–35: The tree from the rules section has black height 2. The second tree has two black nodes on its left path and one on its right path.

### Listing 2: Classic red-black insertion

```python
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
    T.root.color = BLACK

def show(T):
    """Compact picture: key + colour, children in parentheses, · for NIL."""
    def go(n):
        if n is T.nil:
            return "·"
        s = f"{n.key}{n.color}"
        if n.left is T.nil and n.right is T.nil:
            return s
        return f"{s}({go(n.left)}, {go(n.right)})"
    return go(T.root)

T = RBTree()
for k in range(1, 9):
    insert(T, k)
print(show(T))   # 4B(2R(1B, 3B), 6R(5B, 7B(·, 8R)))
```

- Lines 1–6: A node stores key, colour and three links. Every missing child (and the root's parent) is the shared sentinel `T.nil`, so code can read `node.left.color` without checking for `None`: the sentinel is black, as rule 3 requires.
- Lines 8–12: The tree owns its sentinel and its root. An empty tree has `root = nil`.
- Lines 14–27: **Left rotation with parent pointers.** The same three-pointer change as in the AVL chapter, plus fixing three parent links: `y`'s old left subtree now hangs from `x`; `y` takes `x`'s place under `x`'s old parent (or becomes the root); `x` hangs from `y`. Colours are not touched.
- Lines 29–42: The right rotation is the mirror image (swap `left` and `right`).
- Lines 44–59: **Insert:** an ordinary BST descent remembering the parent, then a new **red** node attached there. Red adds no black node to any path, so only "red root" or "red parent" can be wrong.
- Lines 61–63: The fixup loop runs while the parent is red. The grandparent `g` exists because a red parent is never the root.
- Lines 64–70: **Case 1** (red uncle): recolour the parent and uncle black and the grandparent red. Black counts are unchanged; the red-red problem may have moved up to `g`, so continue from there.
- Lines 71–74: **Case 2** (black uncle, inner grandchild): rotate at the parent so that the red pair forms a straight line. Both rotated nodes are red, so no black count changes.
- Lines 75–77: **Case 3** (black uncle, outer grandchild): the parent becomes the black top of the subtree, the grandparent a red child. One rotation, and the loop ends because the new subtree root is black.
- Lines 78–91: The mirror image for a parent that is a right child.
- Line 92: Case 1 may colour the root red; making it black adds one black to every path, keeping rule 5.
- Lines 94–108: A printing helper. Keys 1 … 8 in sorted order give the tree drawn in the rules section.

### Listing 3: Classic red-black deletion

```python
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
    T.root.color = BLACK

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

def show(T):
    """Compact picture: key + colour, children in parentheses, · for NIL."""
    def go(n):
        if n is T.nil:
            return "·"
        s = f"{n.key}{n.color}"
        if n.left is T.nil and n.right is T.nil:
            return s
        return f"{s}({go(n.left)}, {go(n.right)})"
    return go(T.root)

T = RBTree()
for k in [10, 5, 20, 15, 30, 25, 35, 1]:
    insert(T, k)
delete(T, 1)
print(show(T))   # 10B(5B, 20R(15B, 30B(25R, 35R)))
delete(T, 5)     # case 1, then case 2
print(show(T))   # 20B(10B(·, 15R), 30B(25R, 35R))
```

- Lines 1–92: The node, tree, rotations and insertion of listing 2.
- Lines 94–102: `transplant` hangs subtree `v` where `u` was. It sets `v.parent` even when `v` is the sentinel: the fixup starts at `x`, possibly the sentinel, and needs `x.parent`.
- Lines 104–110: Find the node `z` holding the key. `y` is the node that leaves its position; `y_color` is the colour that disappears from there.
- Lines 111–116: **At most one child:** `z` itself leaves; its only child (or the sentinel) `x` moves up into its place.
- Lines 117–132: **Two children:** the successor `y` (no left child) leaves its position; its right child `x` moves up there. `y` then replaces `z`, taking `z`'s children and **`z`'s colour**, so nothing changes at `z`'s position. What disappears is `y`'s **original** colour from `y`'s original position.
- Lines 133–134: If a red node left, no rule broke. If a black node left, the paths through `x` are one black short: `x` carries an extra black.
- Lines 136–137: Loop while `x` is "double black" and not the root. (A red `x`, or the root, simply becomes black at the end.)
- Lines 138–144: **Case 1:** a red sibling is rotated above the parent, so that `x` gets a black sibling, with colours swapped so black counts are unchanged.
- Lines 145–147: **Case 2:** black sibling with two black children. Colour the sibling red, removing one black from its side too, and move the extra black up to the parent.
- Lines 148–153: **Case 3:** the sibling's near child is red and the far child black. Rotate at the sibling to make the far child red (case 4).
- Lines 154–158: **Case 4:** the far child is red. One rotation at the parent and three recolourings give `x`'s side one more black node, absorbing the extra black. Setting `x` to the root ends the loop.
- Lines 159–179: Mirror image when `x` is a right child.
- Line 180: Whatever `x` ended as (a red node, or the root), colour it black.
- Lines 193–199: Deleting the red leaf 1 needs no fixup. Deleting the black leaf 5 leaves a double-black NIL whose sibling 20 is red: case 1 rotates, then case 2 recolours 15 and pushes the extra black to 10, which is red and absorbs it.

### Listing 4: Left-leaning red-black insertion, and the 2-3 tree it encodes

```python
class Node:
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
# ((4,), [((2,), [((1,), []), ((3,), [])]), ((6, 8), [((5,), []), ((7,), []), ((9, 10), [])])])
```

- Lines 1–9: The colour is stored in the child and describes the link from its parent. New nodes are red: a new key joins an existing 2-3 node.
- Lines 11–25: LLRB rotations also move the colour: the rising node `x` takes over `h`'s colour (it now owns the link from above), and `h` hangs from `x` by a red link. So a rotation never changes which keys form one 2-3 node.
- Lines 27–30: `flip_colors` turns a node with two red children (a temporary 3-key node) into three 2-nodes, sending the middle key up by making the link above it red.
- Lines 32–38: An ordinary recursive BST insert. The three rules below run at every node on the way back up, bottom to top.
- Lines 39–40: **Rule 1:** a right-leaning red link is rotated to lean left.
- Lines 41–42: **Rule 2:** two left reds in a row are rotated so that the middle one is on top with two red children.
- Lines 43–44: **Rule 3:** two red children are split by a colour flip. The order matters: rule 1 can create the situation of rule 2, and rule 2 creates that of rule 3.
- Lines 47–50: A flip at the root makes the root red; colouring it black corresponds to the 2-3 tree growing one level taller, the only way its height ever increases.
- Lines 52–62: Reading the 2-3 tree back: a node with a red left child is one 2-key node whose three children are the red child's two subtrees and the node's right subtree.
- Lines 64–68: Sorted keys 1 … 10: every 2-3 leaf is at depth 2.

## What it costs

| Operation | Best | Average | Worst | Space | Why |
| --- | --- | --- | --- | --- | --- |
| search, min, max, floor, ceiling, successor | `O(1)` | `O(log n)` | `O(log n)` | `O(1)` | Plain BST walks; colours are ignored. Height `≤ 2 log₂(n + 1) − 1`. |
| insert (classic) | – | – | `O(log n)`; ≤ 2 rotations | `O(1)` (iterative, parent pointers) | BST descent `O(log n)`; the fixup loop moves up two levels per case-1 recolouring and ends after case 2/3, which rotate at most twice in total. |
| delete (classic) | – | – | `O(log n)`; ≤ 3 rotations | `O(1)` | BST deletion `O(log n)`; only case 2 repeats (moving up, no rotation); the cases 1 → 3 → 4 end the loop after at most three rotations. |
| insert (LLRB) | – | – | `O(log n)`; `O(log n)` rotations | `O(log n)` recursion | The three local rules run once per level on the way up. |
| check all rules | – | – | `Θ(n)` | `O(log n)` | Every node must be visited; black heights are computed bottom-up. |
| build by `n` insertions | – | – | `O(n log n)` | `O(n)` | `n` insertions of `O(log n)`, whatever the order. |

**Theory against practice.** Recolouring chains are `O(log n)` in the worst case but `O(1)` amortized. Measured rotation counts (CPython 3.13): 0.58 per random insertion, 1.00 per sorted insertion, 0.38 per random deletion. In Python, inserting `10⁶` keys took about 7 s sorted and 13 s random: the cost is dominated by Python object and attribute access, not by the rebalancing.

## Worked examples

### Checking the rules and the black height

Is 4B(2R(1B, 3B), 6R(5B, 7B(·, 8R))) a red-black tree? What is its black height, and what are its shortest and longest root-to-NIL paths?

**Step 1.** **Rules 1–3.** Every node has a colour, the root 4 is black, NIL leaves are black by convention.

```text
tree, children indented under their parent:
4 (black)
  2 (red)
    1 (black)
    3 (black)
  6 (red)
    5 (black)
    7 (black)
      (empty)
      8 (red)
```

**Step 2.** **Rule 4.** The red nodes are 2, 6 and 8. 2's children 1 and 3 are black; 6's children 5 and 7 are black; 8's children are NILs. No red-red pair.

**Step 3.** **Rule 5, bottom-up.** 1, 3, 5: one black node to every NIL below them (themselves). 8 (red): 0. 7: left NIL gives 0 + 1, right through 8 gives 0 + 1: equal, `bh(7) = 1`. 2 (red): both sides 1, so `bh(2) = 1`. 6 (red): sides `bh(5) = 1`, `bh(7) = 1`, so 1. 4: both sides 1, plus itself: `bh(4) = 2`.

**Step 4.** **Paths.** Shortest: 4 → 2 → 1 → NIL, 3 nodes. Longest: 4 → 6 → 7 → 8 → NIL, 4 nodes. Every path has exactly 2 black nodes, and between 2 and 4 nodes in total (`bh` to `2 · bh`).

**Takeaway:** Check rule 5 bottom-up: compute the black height of each subtree once and compare the two sides at every node. That is `O(n)`, while checking every path separately would be much slower.

### Insertion, case 3: one rotation

Insert 10, 20, 30 in order into an empty classic red-black tree.

**Step 1.** **Insert 10.** It becomes the red root; the fixup loop does not run (its parent is the sentinel, which is black) and the final line colours it black.

**Step 2.** **Insert 20.** Red, right child of 10. Its parent is black: no violation.

```text
tree, children indented under their parent:
10 (black)
  (empty)
  20 (red)
```

**Step 3.** **Insert 30.** Red, right child of 20, whose colour is red: violation. Grandparent `g` = 10, uncle = 10's left child, the NIL, which is **black**. 30 is the right child of a right child: an **outer** grandchild, case 3 (mirror side).

```text
tree, children indented under their parent:
10 (black)
  (empty)
  20 (red)
    (empty)
    30 (red) *
* = highlighted
```

**Step 4.** **Case 3.** Colour the parent 20 black and the grandparent 10 red, then rotate left at 10. Result: 20B(10R, 30R). The subtree root is black, so the loop ends.

```text
tree, children indented under their parent:
20 (black)
  10 (red)
  30 (red)
```

**Step 5.** **2-3-4 view.** The three keys formed one 3-key node [10 20 30]; the rotation just made the middle key the black one.

**Takeaway:** With a black uncle and an outer grandchild, one recolouring plus one rotation at the grandparent fixes everything locally.

### Insertion, case 2 then case 3: an inner grandchild

Insert 28 into 20B(10R(5B(1R, ·), 15B), 30B(25R, ·)).

**Step 1.** **BST insert.** 28 > 20 go right; 28 < 30 go left to 25; 28 > 25: 28 becomes 25's right child, red. Its parent 25 is red: violation.

```text
tree, children indented under their parent:
20 (black)
  10 (red)
    5 (black)
      1 (red)
      (empty)
    15 (black)
  30 (black)
    25 (red)
      (empty)
      28 (red) *
    (empty)
* = highlighted
```

**Step 2.** **Classify.** Parent 25 is the **left** child of `g` = 30. Uncle = 30's right child, a NIL: black. 28 is the **right** child of a left child: an inner grandchild, **case 2**.

**Step 3.** **Case 2.** Set `z` = 25 and rotate left at 25. Now 28 is 30's left child and 25 is 28's left child: a straight red line 30 → 28 → 25, `z` = 25 an outer grandchild. No colours changed.

```text
tree, children indented under their parent:
20 (black)
  10 (red)
    5 (black)
      1 (red)
      (empty)
    15 (black)
  30 (black)
    28 (red)
      25 (red) *
      (empty)
    (empty)
* = highlighted
```

**Step 4.** **Case 3.** Colour `z`'s parent 28 black, `g` = 30 red, rotate right at 30. 28 is now the black root of that subtree with red children 25 and 30.

```text
tree, children indented under their parent:
20 (black)
  10 (red)
    5 (black)
      1 (red)
      (empty)
    15 (black)
  28 (black) *
    25 (red)
    30 (red)
* = highlighted
```

**Step 5.** **Check.** Black height 2 on every path (for example 20 → 28 → 30 → NIL and 20 → 10 → 5 → 1 → NIL). Two rotations, the maximum for an insertion.

**Takeaway:** A bend (inner grandchild) is first straightened by a rotation between the two red nodes, which changes no black counts, and then fixed as case 3.

### Insertion with a recolouring that moves up

The tree 2B(1B, 4R(3B, 6B(5R, 7R))) holds 1 … 7. Insert 8.

**Step 1.** **BST insert.** 8 goes right of 2, 4, 6, 7. It is red with a red parent 7.

```text
tree, children indented under their parent:
2 (black)
  1 (black)
  4 (red)
    3 (black)
    6 (black)
      5 (red)
      7 (red)
        (empty)
        8 (red) *
* = highlighted
```

**Step 2.** **First iteration: case 1.** Parent 7, grandparent 6, uncle 5 is **red**. Colour 5 and 7 black and 6 red. In 2-3-4 terms the full node [5 6 7] splits and 6 moves up. Now `z` = 6.

```text
tree, children indented under their parent:
2 (black)
  1 (black)
  4 (red)
    3 (black)
    6 (red) *
      5 (black)
      7 (black)
        (empty)
        8 (red)
* = highlighted
```

**Step 3.** **Second iteration.** `z` = 6 is red with red parent 4: still a violation, two levels higher. Grandparent 2, uncle 1 is **black**. 6 is the right child of 4, which is the right child of 2: outer, **case 3**.

**Step 4.** **Case 3.** Colour 4 black and 2 red, rotate left at 2. 4 becomes the root with red children 2 and 6.

```text
tree, children indented under their parent:
4 (black) *
  2 (red)
    1 (black)
    3 (black)
  6 (red)
    5 (black)
    7 (black)
      (empty)
      8 (red)
* = highlighted
```

**Step 5.** **Done.** The subtree root 4 is black, the loop ends, the root stays black. One recolouring step and one rotation; black height 2 everywhere. This is exactly the tree listing 2 prints.

**Takeaway:** Case 1 never rotates; it pushes the problem two levels up. The loop ends with case 2/3 (at most two rotations) or when it reaches a black parent or the root.

### Deletion: case 1, then case 2

In 10B(5B, 20R(15B, 30B(25R, 35R))), delete 5.

**Step 1.** **Remove 5.** It has no children, so `x` is its right child, the sentinel NIL, which moves into its place as 10's left child. 5 was **black**: every path through 10's left side is one black short. `x` carries an extra black.

```text
tree, children indented under their parent:
10 (black) *
  (empty)
  20 (red)
    15 (black)
    30 (black)
      25 (red)
      35 (red)
* = highlighted
```

**Step 2.** **Case 1.** `x` is a left child; its sibling `w` = 20 is **red**. Colour 20 black, 10 red, rotate left at 10. 10's new right child (the new sibling) is 15, black.

```text
tree, children indented under their parent:
20 (black)
  10 (red) *
    (empty)
    15 (black)
  30 (black)
    25 (red)
    35 (red)
* = highlighted
```

**Step 3.** **Case 2.** `w` = 15 is black with two black (NIL) children. Colour 15 red and move the extra black up: `x` = 10.

**Step 4.** **End.** `x` = 10 is **red**, so the loop stops and the last line colours it black: the red node absorbs the extra black. Result: 20B(10B(·, 15R), 30B(25R, 35R)), black height 2 on every path.

```text
tree, children indented under their parent:
20 (black)
  10 (black)
    (empty)
    15 (red)
  30 (black)
    25 (red)
    35 (red)
```

**Step 5.** **2-3-4 view.** Deleting 5 emptied a leaf node. Case 1 only re-drew [10 20] with 20 as the black key; case 2 then merged 10 down with its sibling [15], giving the leaf [10 15].

**Takeaway:** Deleting a black node leaves an "extra black" to place. A red sibling is first rotated away (case 1); a black sibling with black children takes a red (case 2), moving the problem up, and a red parent absorbs it.

## Mistakes and edge cases

### Colouring new nodes black

A black leaf adds one black node to the paths through it, breaking rule 5 everywhere above it, which is far harder to repair than a single red-red pair. New nodes are always red (in both the classic and LLRB versions).

### Forgetting parent pointers in rotations

The classic algorithm walks up through `parent`. A rotation that updates `left`/`right` but not the three affected `parent` links (and `T.root` when the root moves) corrupts the tree silently; the next fixup climbs to the wrong node. The checker in the practice problems verifies every parent pointer.

### Rotating in case 1, or recolouring wrongly in case 3

With a red uncle, only recolour; rotating there leaves black heights unequal. In case 3, the **parent** becomes black and the **grandparent** red before the rotation; swapping these leaves a red root of the subtree over a red child.

### Ignoring the sentinel's parent in deletion

When the moved-up `x` is the NIL sentinel, the fixup still reads `x.parent`. `transplant` must set `v.parent` even for the sentinel (and the case `y.parent is z` must set `x.parent = y`). Using `None` for missing children instead of a sentinel makes this case need special code.

### "Red-black trees are about as tall as AVL trees"

On random input, yes (24 against 23 for `10⁶` keys). On sorted input, no: 36 against 19. The guarantee is `2 log₂(n + 1)`, not `1.44 log₂ n`.

### "The colours mean something about the keys"

Colours carry no information about the data. They only encode the shape of the underlying 2-3-4 (or 2-3) tree: which binary nodes belong to the same multi-key node.

### Root, empty tree, duplicates

The first insertion makes a red root that the final line turns black. Deleting the last key leaves `root = nil`. Duplicates must be rejected (or counted) before a new node is created; inserting an equal key on one side breaks the strict order the algorithms rely on.

### Implementing a red-black tree in an interview

Almost never expected. Know the rules, the height bound and the use in libraries; use `TreeMap`, `std::map` or `SortedList` in solutions and state the `O(log n)` cost. If asked to write a balanced tree, offer the LLRB or an AVL insertion: both fit on a whiteboard.

## Summary

- **Red-black tree:** a BST with a colour bit per node. Rules: root black; NIL leaves black; no red node has a red child; every path from a node down to a NIL has the same number of black nodes (its black height).
- **Height:** a subtree of black height `b` has at least `2ᵇ − 1` keys and at least half of every path is black, so `h ≤ 2 log₂(n + 1) − 1`. No path is more than twice as long as another.
- **2-3-4 view:** a black node plus its red children is one node with 1–3 keys; equal black height means all 2-3-4 leaves at one depth. LLRB (red links lean left) is the same idea for 2-3 trees.
- **Insert:** BST insert a red node; while its parent is red: red uncle → recolour and move up (a split); black uncle → rotate an inner grandchild outward, then recolour and rotate at the grandparent. Root black at the end. ≤ 2 rotations.
- **Delete:** BST delete by moving nodes; if a black node left its position, fix the "extra black" by the sibling: red sibling (rotate), black sibling with black children (recolour, move up), near child red (rotate at sibling), far child red (rotate at parent, done). ≤ 3 rotations.
- **LLRB insert** is three local rules on the way up: rotate a right red left; rotate two left reds right; flip two red children.
- **Compared with AVL:** taller in the worst case (`2` vs `1.44` times `log₂ n`; 36 vs 19 for `10⁶` sorted keys), but `O(1)` rotations per update. Used by Java `TreeMap`, C++ `std::map`, the Linux kernel.
- In interviews: know the rules, the bound and the library uses; use the library map rather than implementing one.

### Templates

#### LLRB insert

```python
def insert(h, key):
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
    return h                                 # caller colours the root black
```

#### Classic insert fixup (parent is a left child)

```python
while z.parent.color == RED:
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
T.root.color = BLACK
```

#### Black height check

```python
def bh(node):
    if node is None:
        return 0
    l, r = bh(node.left), bh(node.right)
    assert l == r
    return l + (not node.red)
```

## Practice problems

### Black height of a red-black tree

- Level: beginner
- Patterns: BST property
- On the page: https://sanoy24.github.io/dsa-academy-site/red-black-trees/#pr-red-black-trees-black-height

A valid red-black tree is given as nested tuples `(key, color, left, right)`, with `color` either `"R"` or `"B"` and `None` for a NIL leaf. Return its black height: the number of black nodes on a path from the root down to a NIL (counting the root, not the NIL). Return 0 for the empty tree.

#### Examples

```text
t = (4, "B", (2, "R", (1, "B", None, None), (3, "B", None, None)),
        (6, "R", (5, "B", None, None), (7, "B", None, (8, "R", None, None))))
=> 2

t = (5, "B", None, None)
=> 1

t = None
=> 0
```

#### Constraints

- the tree satisfies all red-black rules
- `0 ≤ n ≤ 10⁵`

#### Hints

1. Rule 5 says every root-to-NIL path has the same number of black nodes. Do you need to look at more than one path?
2. Follow any single path, for example always going left.

#### Brute force

Compute the black count of every root-to-NIL path and return the common value.

```python
def black_height(t):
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
    return counts[0]
```

Time: `O(n)`. Space: `O(n)` for the list of path counts.

#### Optimized solution

Rule 5 makes all paths agree, so walk down the left spine counting black nodes.

```python
def black_height(t):
    bh = 0
    while t is not None:
        key, color, left, right = t
        if color == "B":
            bh += 1
        t = left
    return bh
```

Time: `O(log n)`: the left spine has at most `2 log₂(n + 1)` nodes. Space: `O(1)`.

#### Why it works

Rule 5 at the root says every path from the root to a NIL contains the same number of black nodes, so the left spine (one particular such path) has exactly the black height. The spine is no longer than the height, which is at most `2 log₂(n + 1) − 1`.

### Shortest and longest paths

- Level: easy
- Patterns: Tree DFS/BFS
- On the page: https://sanoy24.github.io/dsa-academy-site/red-black-trees/#pr-red-black-trees-path-lengths

For a valid red-black tree in the tuple format, return `(shortest, longest)`: the fewest and the most **nodes** on a path from the root down to a NIL. For the empty tree return `(0, 0)`. (The rules guarantee `longest <= 2 * shortest`; your tests can confirm it.)

#### Examples

```text
t = (4, "B", (2, "R", (1, "B", None, None), (3, "B", None, None)),
        (6, "R", (5, "B", None, None), (7, "B", None, (8, "R", None, None))))
=> (3, 4)

t = (5, "B", None, None)
=> (1, 1)
```

#### Constraints

- `0 ≤ n ≤ 10⁴`

#### Hints

1. A path ends when it steps onto `None`. A node with one missing child already has a path of its own length.
2. Return both values from each subtree: `(min, max)` over its paths; combine the children and add 1.

#### Brute force

List the length of every root-to-NIL path, then take the minimum and maximum.

```python
def path_lengths(t):
    lengths = []
    def go(node, depth):
        if node is None:
            lengths.append(depth)
            return
        go(node[2], depth + 1)
        go(node[3], depth + 1)
    go(t, 0)
    return (min(lengths), max(lengths))
```

Time: `O(n)`. Space: `O(n)` (one entry per NIL: `n + 1` of them).

#### Optimized solution

Postorder returning `(shortest, longest)` for each subtree.

```python
def path_lengths(t):
    if t is None:
        return (0, 0)
    ls, ll = path_lengths(t[2])
    rs, rl = path_lengths(t[3])
    return (1 + min(ls, rs), 1 + max(ll, rl))
```

Time: `O(n)`. Space: `O(h) = O(log n)`.

#### Why it works

Every path from a node to a NIL goes through exactly one child (or ends immediately at a NIL child), so the shortest path from the node is one more than the shorter of its children's shortest paths, and likewise for the longest. The empty subtree contributes a path of 0 nodes. By induction the root gets the true minimum and maximum.

**Why `longest <= 2 * shortest`:** every path has exactly `bh` black nodes and at most `bh` red ones (no two reds adjacent, root black), so its length is between `bh` and `2 · bh`.

### Implement LLRB insertion

- Level: medium
- Patterns: BST property
- On the page: https://sanoy24.github.io/dsa-academy-site/red-black-trees/#pr-red-black-trees-llrb-insert

Using the given `Node` (with a boolean `red`, new nodes red) and `is_red`, write `put(root, key)` for a **left-leaning** red-black tree: insert `key` (ignore duplicates), keep the root black, and return the new root. Every red node must be a left child, no red node may have a red left child, and all root-to-NIL paths must have the same number of black nodes.

The tests build trees with `llrb_from(keys)` and call `check_llrb(root)` (which returns the black height or fails) and `llrb_keys(root)`.

#### Examples

```text
keys = [3, 1, 2]
=> root 2 (black) with black children 1 and 3

keys = 1 … 10
=> a valid LLRB of black height 3
```

#### Constraints

- `0 ≤ n ≤ 10⁵`
- `O(log n)` per insertion

#### Hints

1. Insert recursively as in a plain BST, with the new node red. Then fix things on the way back up.
2. Three situations to repair at each node, in this order: a red right child with a black left child; a red left child with a red left grandchild; two red children.
3. Rotations must hand the colour over: the rising node takes the old top's colour, the old top becomes red. A colour flip makes the node red and its children black.

#### Brute force

Rebuild the whole tree from the sorted keys on every insertion: pick the largest black height `b` with `2ᵇ − 1 ≤ n`, then build top-down, making each 2-3 node a 2-node when the keys fit below it and a 3-node (a black node with a red left child) otherwise.

```python
# ---- LLRB node and test helpers (the same in every LLRB problem) ----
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
    return build(0, len(keys) - 1, bh)
```

Time: `O(n)` per insertion (rebuild everything). Space: `O(n)`.

#### Optimized solution

Recursive BST insertion of a red node, then the three local LLRB rules at every node on the way up; colour the root black.

```python
# ---- LLRB node and test helpers (the same in every LLRB problem) ----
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
    return root
```

Time: `O(log n)`. Space: `O(log n)` recursion.

#### Why it works

**2-3 tree view.** A black node with a red left child is a 2-key node. Inserting a red leaf adds a key to the bottom 2-3 node. If that node had 1 key, the result is a 2-key node (rule 1 makes the red link lean left if needed). If it had 2 keys, it now has 3, drawn as two reds in a row (rule 2 rotates them into a node with two red children) and split by the colour flip (rule 3), which sends the middle key up as a red link into the parent node. The parent is then fixed the same way one level up.

**Invariants.** Rotations preserve BST order and, because they hand the colour over, preserve black counts; a flip moves one black from a node to both of its children, so paths through either child keep their count. Rules 1–3, applied bottom-up, leave no right-leaning red and no two reds in a row at each node after it is processed. Colouring the root black adds one black to every path. So the result is a valid LLRB, hence height `≤ 2 log₂(n + 1)` and `O(log n)` per insertion.

### Implement classic red-black insertion

- Level: hard
- Patterns: BST property
- On the page: https://sanoy24.github.io/dsa-academy-site/red-black-trees/#pr-red-black-trees-rb-insert

You are given `RBNode`, `RBTree` (with the black sentinel `T.nil` for every missing child and for the root's parent), `RED`, `BLACK`, and working `rotate_left(T, x)` / `rotate_right(T, y)` that maintain parent pointers. Write `insert(T, key)`: insert the key (ignore duplicates) and restore all red-black rules. At most two rotations per insertion.

The tests build trees with `rb_from(keys)` and call `check_rb(T)` (order, colours, black heights and every parent pointer) and `rb_keys(T)`.

#### Examples

```text
keys = [10, 20, 30]
=> a valid tree on 10, 20, 30 (root 20, black)

keys = 1 … 8
=> a valid tree of black height 2
```

#### Constraints

- `0 ≤ n ≤ 10⁵`
- `O(log n)` per insertion

#### Hints

1. Attach a **red** node where an ordinary BST insert would, with its `parent`, `left`, `right` set (children are `T.nil`).
2. Loop while the parent is red. Look at the uncle: red means recolour and move up two levels; black means one or two rotations and stop.
3. Distinguish inner and outer grandchildren, handle both mirror sides, and colour the root black at the end.

#### Brute force

Rebuild the whole tree on every insertion: a middle-first BST of the sorted keys, with all nodes black except those on the deepest level, which are red (unless that level is the root). Every NIL of a middle-first tree is at depth `d` or `d + 1` for `d = ⌊log₂ n⌋`, so this colouring gives equal black counts.

```python
# ---- Red-black tree (sentinel NIL, parent pointers) and test helpers ----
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

    T.root = build(0, len(keys) - 1, T.nil, 0)
```

Time: `O(n)` per insertion. Space: `O(n)`.

#### Optimized solution

BST insert of a red node, then the three-case fixup loop (recolour with a red uncle; otherwise rotate an inner grandchild outward, then recolour and rotate at the grandparent).

```python
# ---- Red-black tree (sentinel NIL, parent pointers) and test helpers ----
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

# ---- Red-black insert (given) ----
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
```

Time: `O(log n)`; at most 2 rotations. Space: `O(1)`.

#### Why it works

The new red node keeps every black count (rule 5); only rule 2 or rule 4 can fail, at the new node. The fixup maintains the invariant "the only violation is a red `z` with a red parent (or a red root)": case 1 moves it up two levels without changing black counts, case 2 rotates two red nodes (no black count changes) into the outer position, and case 3 recolours and rotates so the subtree has a black root with two red children, removing the violation. Rotations preserve BST order and the given rotation functions keep parent pointers consistent. The final root colouring fixes rule 2. Full proof: the insertion section.

**The brute force is correct too.** In a middle-first tree with `n` keys, all NILs lie at depth `d` or `d + 1`, with `d = ⌊log₂ n⌋` (the two halves of every range differ in size by at most one). Colouring depth-`d` nodes red and the rest black gives exactly `d` black nodes on every root-to-NIL path, and red nodes (depth `d`) only have NIL children. It just costs `O(n)` per insertion.

### My Calendar: bookings without overlap

- Level: interview
- Patterns: BST property, Intervals / sweep line, Data-structure design
- On the page: https://sanoy24.github.io/dsa-academy-site/red-black-trees/#pr-red-black-trees-my-calendar

Implement `MyCalendar` with `book(start, end)`: add the half-open interval `[start, end)` and return `True` if it does not overlap any booked interval; otherwise do not add it and return `False`. Two intervals `[a, b)` and `[c, d)` overlap when `a < d` and `c < b`. Each `book` must be `O(log n)` in the worst case, where `n` is the number of bookings so far.

#### Examples

```text
book(10, 20), book(15, 25), book(20, 30)
=> True, False, True
```

- [15, 25) overlaps [10, 20). [20, 30) touches [10, 20) only at 20, which [10, 20) excludes.

#### Constraints

- `0 ≤ start < end ≤ 10⁹`
- up to `10⁵` calls

#### Hints

1. Accepted intervals never overlap, so ordering them by start also orders them by end.
2. A new interval can only collide with its two neighbours in that order: the booking with the largest start `≤` `start`, and the one with the smallest start `≥` `start`. Which BST queries are those?
3. Floor and ceiling on a balanced BST keyed by start, storing the end as the value. Sorted input (bookings in time order) is common, so the tree must stay balanced: an LLRB insert is short enough to write.

#### Brute force

Keep a list of bookings and compare the new interval with every one.

```python
class MyCalendar:
    def __init__(self):
        self.booked = []

    def book(self, start, end):
        for s, e in self.booked:
            if start < e and s < end:
                return False
        self.booked.append((start, end))
        return True
```

Time: `O(n)` per call, `O(n²)` for `n` calls. Space: `O(n)`.

#### Optimized solution

A left-leaning red-black tree keyed by start (value: end). Check the floor's end and the ceiling's start; insert if both are clear.

```python
class Node:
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
        return True
```

Time: `O(log n)` per call. Space: `O(n)`.

#### Why it works

**Only the neighbours matter.** The accepted intervals are pairwise disjoint, so sorted by start they are also sorted by end. Let `P` be the accepted interval with the largest start `< start` and `N` the one with the smallest start `> start`. Any interval that starts before `P` ends no later than `P` starts (they are disjoint), so it ends before `start` and cannot overlap. Any interval that starts after `N` starts after `N.start`; if `N` does not overlap then `N.start ≥ end`, so neither does it. So if neither `P` nor `N` overlaps, nothing does. `P` overlaps exactly when `P.end > start`; `N` overlaps exactly when `N.start < end`. An equal start always overlaps (both intervals are non-empty).

**The walk finds them.** Going down from the root, every node with key `< start` is a floor candidate and we go right; every node with key `> start` is a ceiling candidate and we go left. The last candidates seen are the true floor and ceiling (the floor argument of [Binary Search Trees](https://sanoy24.github.io/dsa-academy-site/binary-search-trees/index.md)). The LLRB keeps the height `O(log n)` even when bookings arrive in time order, so each call is `O(log n)`. In Python, `SortedList` from `sortedcontainers` with `bisect` gives the same bounds without writing a tree.

Next chapter: [Heaps and Priority Queues](https://sanoy24.github.io/dsa-academy-site/heaps/index.md)
