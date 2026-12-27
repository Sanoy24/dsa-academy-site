---
title: "Tree DP"
description: "Dynamic programming on trees: tuples per node, what to return vs what to record, tree diameter and rerooting in Python. 6 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/tree-dp/
chapter: 75
part: "Dynamic Programming"
label: Essential
prerequisites: ["dp-states","tree-traversals"]
updated: 2026-12-24
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Tree DP

Combining child answers: diameter, house robber III, path sums.

Chapter 75 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Explain why **post-order** is the natural evaluation order for a DP on a rooted tree: children before parents is a topological order of the dependency graph, so every subtree answer exists when its parent needs it.
- Design a node state as a **tuple** (for example "best if this node is taken / best if it is not"), write the combine step, and show with a counterexample why a single number per node is not enough (house robber III).
- Separate the value a node **returns** to its parent from the answer it **records** globally (diameter, maximum path sum), and give the counterexample where returning the recorded value builds a path that does not exist.
- Solve covering problems with three states per node (binary tree cameras, minimum vertex cover) and argue that the states are exhaustive and the transitions correct.
- Root a general tree given as an edge list, and evaluate any tree DP **iteratively** (reverse BFS order) so a 10⁵-node path does not hit Python's recursion limit.
- Compute an answer **for every root** in `O(n)` with **rerooting**: prove the sum-of-distances update `ans(c) = ans(p) − size(c) + (n − size(c))` and handle "max" answers with the top-two trick [Advanced].
- [Advanced] Merge child tables in a **tree knapsack** and prove the `O(n²)` total bound (every pair of nodes is combined once, at their lowest common ancestor).

**Builds on:**

- [Designing States and Transitions](https://sanoy24.github.io/dsa-academy-site/dp-states/index.md): A state is a summary of a partial solution that passes the **future test** (two partial solutions with the same state have the same best completion); a distinguishing pair proves a state too small; cost = states × transition. Here the partial solution is a subtree and the "future" is everything outside it, which touches the subtree only through its root.
- [Tree Traversals](https://sanoy24.github.io/dsa-academy-site/tree-traversals/index.md): Postorder (left, right, root) when a node needs its children's results; iterative traversals with an explicit stack; and **return versus record** from maximum path sum (the function returns the best one-branch path and records the best bent path). This chapter generalizes that idea; it does not re-solve that problem. Through [Trees](https://sanoy24.github.io/dsa-academy-site/trees/index.md): height in **edges** (leaf 0, empty tree −1), `n` nodes and `n − 1` edges, and the diameter problem.

## Introduction

A company wants to throw a party. Its org chart is a tree: everyone except the CEO has one boss. Each person has a "fun" score, and nobody enjoys a party where their direct boss is also present. Whom do you invite? Try it on paper and you will notice that the decision for a manager depends on two facts about each of their teams: the best party for that team if its head is invited, and the best if the head stays home. Nothing else about the team matters. Collect those two numbers bottom-up, from the interns to the CEO, and every manager decides in one line.

That is **tree DP**: each node summarizes its subtree in a small tuple of numbers, computed from its children's tuples in post-order. Trees are kind to DP because subtrees never overlap: a node's subtree is joined to the rest of the tree by a single edge, so the "state" at that edge can be tiny. This chapter builds the technique (tuples, return vs record, covering states, iterative order) and then the trick that answers the question **for every node as root** in linear time: rerooting.

**Predict:** A binary tree: root 2 with children 1 and 3; node 1 has a right child 4. You may take values of nodes, but never a node and its parent. Taking every other **level** gives `max(2 + 4, 1 + 3) = 6`. What is the true maximum?

**Answer:** 7. **7**: take 3 and 4. They are on different levels yet not adjacent (4 is the child of 1, not of 3). Level-alternation is a guess, not a DP; the tree DP considers each node independently with the two states "taken" / "not taken" (chapter listing 1).

## Subtrees as subproblems, post-order as the order

Root the tree. For a node `u`, let `T(u)` be the subtree hanging from `u`: `u` and all its descendants. A **tree DP** defines one state (or a few) per node, `f(u)` = some best value over `T(u)`, and computes it from the children's values: `f(u) = combine(u, f(c₁), …, f(cₖ))`. Three facts make this work.

- **Subtrees are disjoint.** The children's subtrees `T(c₁), …, T(cₖ)` share no node, so decisions inside one cannot conflict with decisions inside another. Conflicts can only happen across the edges `u – cᵢ`, and those involve only `u` and the child roots. That is why a few numbers per child suffice: they describe what the child root "looks like" from the edge.
- **There are exactly `n` subproblems**, one per node, and no subproblem is reached twice from above (each node has one parent). So plain recursion already visits each state once; no memo table is needed, unlike DP over sequences.
- **Evaluation order = post-order.** `f(u)` reads `f` of the children, so children must be computed first. Any order in which every node comes after all its children works: post-order DFS, or the reverse of a BFS (level) order. Both are topological orders of the dependency graph whose edges point from child to parent ([Memoization and Tabulation](https://sanoy24.github.io/dsa-academy-site/memoization-and-tabulation/index.md): the bottom-up order is a topological order of the state DAG).

**Cost.** If combining at `u` costs `O(deg(u) · t)` for a state of size `t`, the total is `O(t · Σ deg) = O(t · n)`, because a tree has `n − 1` edges. Most tree DPs are therefore **linear**. The exceptions merge whole tables at each node (tree knapsack, below), where the merge cost needs its own argument.

> **The future test on a tree**
>
> [Choosing the State](https://sanoy24.github.io/dsa-academy-site/dp-states/index.md) asks: do two partial solutions with the same state have the same best completion? A partial solution here is a choice inside `T(u)`; its completion is a choice for the rest of the tree. The rest touches `T(u)` only through the edge from `u` to its parent, so the state needs only what that edge can "see": usually facts about `u` itself (taken or not, has a camera or not, length of the longest path ending at `u`).

## A tuple per node: house robber III

**Problem.** Each node of a binary tree holds a non-negative amount. Choose nodes with maximum total such that no chosen node is the parent of another chosen node (a maximum-weight **independent set**). [State-Machine DP](https://sanoy24.github.io/dsa-academy-site/dp-state-machine/index.md) solved the same rule on a line of houses with two modes, "robbed" and "skipped"; on a tree each node gets the same two modes.

- **State.** For each node `u`: `take(u)` = best total in `T(u)` with `u` chosen; `skip(u)` = best total in `T(u)` with `u` not chosen. For an empty child: `(0, 0)`.
- **Transition.** If `u` is chosen, its children are not: `take(u) = val(u) + Σ skip(c)`. If `u` is not chosen, each child is free: `skip(u) = Σ max(take(c), skip(c))`.
- **Answer.** `max(take(root), skip(root))`. **Order:** post-order. `O(n)` time, `O(h)` stack.

> **Why two numbers suffice**
>
> Take any valid choice `S` inside `T(u)`. Restricted to a child's subtree `T(c)`, it is a valid choice there (the rule is local to edges). The only constraint linking `T(c)` to the rest is the edge `u – c`, which forbids "both `u` and `c`". So if `u ∈ S`, each restriction must avoid `c` and is worth at most `skip(c)`; if `u ∉ S`, each restriction is unrestricted and worth at most `max(take(c), skip(c))`. Conversely, gluing optimal child choices of those kinds to `u` (taken or not) gives a valid choice, because the subtrees are disjoint and the only new edges are `u – cᵢ`, which the case split respects. So the formulas are exact; induction on subtree height finishes the proof.

```text
tree, children indented under their parent:
3
  4
    1
    3
  5
    (empty)
    1
```

Values 3; 4, 5; 1, 3, ·, 1. Leaves give (take, skip) = (1, 0), (3, 0), (1, 0). Node 4: take 4 + 0 + 0 = 4, skip 1 + 3 = 4 → (4, 4). Node 5: (5 + 0, 1) = (5, 1). Root: take 3 + 4 + 1 = 8, skip 4 + 5 = 9. Answer 9 (4 and 5).

> **One number per node is not enough (or is exponential)**
>
> Store only `best(u)` = best total in `T(u)`. The parent cannot tell whether that best uses `u`, so it cannot add its own value safely. The classic patch is "take `u` plus the best of the **grandchildren**", `best(u) = max(val(u) + Σ best(grandchildren), Σ best(children))`, which is correct but, without a memo, recomputes subtrees: measured **7,049,153 calls** on a 30-node path (1.4 s) against **61** for the pair version, and 14,463,795 calls on a perfect tree of 16,383 nodes (2.8 s) against 32,767. Returning the pair makes each node's work `O(1)` and the whole thing linear. Guessing structure (alternate levels) is simply wrong: 6 instead of 7 in the predict question above.

## What a node returns vs what it records

Some answers are not of the form "best over `T(root)` built from the children's answers". The **diameter** (longest path, in edges) of a binary tree may bend at any node; [Trees](https://sanoy24.github.io/dsa-academy-site/trees/index.md) computed it with the height function. The **maximum path sum** ([Tree Traversals](https://sanoy24.github.io/dsa-academy-site/tree-traversals/index.md)) is the same shape. What the parent can **extend** is a path that goes **down** from the child in one branch; what the answer **counts** is any path, including those that bend. So the function returns one quantity and records another:

- **Returned** to the parent: the best downward path starting at `u`, `down(u) = 1 + max(down(left), down(right))` (edges; `down(∅) = −1`). A parent can glue it to the edge above `u`.
- **Recorded** in a global (or a second returned value): the best path whose **highest** node is `u`, `down(left) + down(right) + 2`. Every path has exactly one highest node, so the maximum over all `u` is the diameter.

> **Returning the recorded value builds a fork**
>
> Tree: root 1, its left child 2, whose children are 3 and 4. The bent path 3 – 2 – 4 has 2 edges and sum 9. If node 2 **returns** that bent path, the root extends it: the "path" 1 – 2 – {3, 4} has node 2 with three path neighbours, which is not a path. Measured with the wrong return: diameter **3** instead of 2, maximum path sum **10** instead of 9. A bent path is closed at its top node; only a one-branch path can be continued upward.

```text
tree, children indented under their parent:
1
  2
    3
    4
  (empty)
```

The bent path 3 – 2 – 4 is recorded at node 2 (sum 9). Node 2 returns only its best branch, 2 + 4 = 6, so the root's best path is 1 + 6 = 7 through one branch, and the answer stays 9.

**General recipe.** Write two definitions: "what can my parent use?" (a path, a set, a structure that is still **open** at the top) and "what is a complete answer whose top is here?" (closed). Return the first, record the second, and take the best recorded value at the end. The same shape solves longest univalue path (coding exercise 2), longest path with different adjacent characters (practice problem 3) and maximum sum BST (problem 4, where the "open" value is a tuple describing whether the subtree can still be extended into a larger BST).

```text
tree, children indented under their parent:
1
  2 *
    3
      5
      (empty)
    4
      6
      (empty)
  (empty)
* = highlighted
```

The diameter need not pass through the root: here the path 5 – 3 – 2 – 4 – 6 (4 edges) has its top at node 2 (ringed), while the longest path through the root, 1 – 2 – 3 – 5, has 3 edges.

## Three states: covering a tree

**Minimum vertex cover.** Choose the fewest nodes so that every edge has at least one chosen end. Per node: `in(u)` = smallest cover of `T(u)` containing `u`; `out(u)` = smallest containing no `u`. If `u` is in, each child edge is already covered: `in(u) = 1 + Σ min(in(c), out(c))`. If `u` is out, every child must be in to cover the edge `u – c`: `out(u) = Σ in(c)`. Answer `min(in(root), out(root))`. (Trees are bipartite, so by König's theorem this also equals the size of a maximum matching.)

**Binary tree cameras** (practice problem 5) is harder because a camera covers its node, its parent **and** its children: coverage can arrive from above. Two states are not enough, since "no camera at `u`" splits into "covered by a child" and "not covered yet, my parent must fix it". Three states, for the best cost inside `T(u)` given that everything below `u` is covered:

| state | meaning | cost |
| --- | --- | --- |
| `cam(u)` | camera at `u` | `1 + Σ min(cam(c), covered(c), open(c))`: the camera covers each child, so a child may even be open |
| `covered(u)` | no camera, but some child has one | `Σ min(cam(c), covered(c))`, with at least one child forced to `cam` (add the cheapest `cam(c) − min(cam(c), covered(c))`) |
| `open(u)` | no camera, not covered: the parent must have one | `Σ covered(c)`: children have no camera (else `u` would be covered) and are not open (nobody else can cover them) |

An empty child is "covered, costs 0, cannot hold a camera": `(cam, covered, open) = (∞, 0, ∞)`. The root has no parent, so the answer is `min(cam(root), covered(root))`. The three states are **exhaustive** (a node either has a camera, or it does not and is or is not covered from below) and **disjoint**, which is what the proof needs.

> **A greedy also works here, but needs a proof**
>
> Processing bottom-up and placing a camera at the **parent** of every uncovered leaf is optimal for cameras (exchange argument: some camera must cover that leaf; moving it to the parent covers a superset of what it covered at the leaf). Greedy arguments like this are fragile under small changes (weights on nodes break it immediately), while the DP adapts by changing a cost: in an interview, present the DP and mention the greedy.

## General trees, edge lists and the recursion limit

Interview trees often arrive as `n` and an edge list `[[u, v], ...]` (undirected, `n − 1` edges, connected) or as a parent array. **Rooting** them: pick node 0 as the root and run BFS (or DFS) from it; the node from which `v` is discovered is its `parent[v]`, and the others in `adj[v]` are its children. Inside the DP, "the children of `u`" means `adj[u]` minus `parent[u]`.

**The recursion limit.** A recursive post-order on a path of `n` nodes is `n` frames deep. Measured in CPython 3.13.5 with the default limit of 1000: a 997-node chain works, a 998-node chain raises `RecursionError` (one extra frame for the empty child, plus the caller). Trees with `n = 10⁵` are routine in constraints, and a path is a tree. `sys.setrecursionlimit(10**6)` made a `10⁵`-node chain work here (0.16 s), but whether deep recursion survives depends on the Python version and platform (older versions overflow the C stack and crash the interpreter instead of raising), so do not rely on it.

> **Reverse BFS order is a valid post-order for DP**
>
> BFS from the root appends each node after its parent (a node is discovered while its parent is being processed, and the parent was appended earlier). Reversing the list puts every node **before** its parent, i.e. after all its children. That is all the DP needs: when `u` is processed, every child has its final value. It is not the DFS post-order sequence, and it does not have to be. Listing 3 uses this order for vertex cover with no recursion at all.

**Adjacency structure.** A tree with `n` nodes has `n − 1` edges, so adjacency lists have `2(n − 1)` entries and every pass is `O(n)`. Avoid sets of children or repeated `list.remove`; store `parent` and skip it.

## Rerooting: the answer for every root

**Problem.** For every node `v` of an unweighted tree, compute `ans(v)` = the sum of distances from `v` to all other nodes. Running a BFS from each node costs `O(n²)`: measured 0.36 / 1.42 / 5.65 s for `n` = 1000 / 2000 / 4000. Rerooting does it in two `O(n)` passes (0.0012 / 0.002 / 0.0043 s on the same trees; `10⁵` nodes in 0.19 s).

1. **Down pass** (post-order, rooted at 0). `size(u)` = number of nodes in `T(u)`; `down(u)` = sum of distances from `u` to the nodes of `T(u)`. Each node of `T(c)` is one edge farther from `u` than from `c`, so `down(u) = Σ (down(c) + size(c))` over children.
2. **Root answer.** `ans(0) = down(0)`, since `T(0)` is the whole tree.
3. **Up pass** (pre-order: parents before children). For a child `c` of `p`: `ans(c) = ans(p) − size(c) + (n − size(c))`.

> **Why moving the root across one edge changes the sum by n − 2 · size(c)**
>
> Remove the edge `p – c`: the tree splits into `T(c)` (with `size(c)` nodes, measured with root 0) and the rest (`n − size(c)` nodes). For a node `x` in `T(c)`, the path from `p` to `x` goes through `c`, so `dist(c, x) = dist(p, x) − 1`. For a node `x` outside `T(c)`, the path from `c` to `x` goes through `p`, so `dist(c, x) = dist(p, x) + 1`. Summing over all `x`: `ans(c) = ans(p) − size(c) + (n − size(c))`. Every term uses `size(c)` from the **original** rooting, which is fine: the split along the edge `p – c` is the same whichever root you start from. Pre-order guarantees `ans(p)` is known before `ans(c)`; induction along the path from 0 gives every `ans(v)`.

```text
tree, children indented under their parent:
0
  1
  2
    3
    4
    5
```

n = 6, rooted at 0. Sizes: T(2) = 4, T(1) = 1. down(0) = 8 = ans(0). ans(2) = 8 − 4 + 2 = 6, ans(1) = 8 − 1 + 5 = 12, ans(3) = ans(4) = ans(5) = 6 − 1 + 5 = 10.

**The general pattern.** Rerooting works whenever (a) a node's answer is a combination of "what each neighbour's side contributes", and (b) you can compute the contribution of the **parent's side** of `c`, written `up(c)`, from `p`'s information without `c`'s own contribution. For sums this is subtraction. For **max** (the height of the tree when rooted at each node, used by minimum height trees, practice problem 6), you cannot subtract a maximum, so store the **top two** child values at each node: if `c` provided the largest, use the second largest. That is the [Advanced] part of the technique; the mastery challenge applies the sum version to directed edges.

## Merging child tables: tree knapsack and the O(n²) bound

*Advanced/Optional*

Sometimes the state needs a **count**: "the best total using exactly `j` nodes of `T(u)`". Example: choose exactly `k` nodes, closed under parent (a chosen node's parent is chosen, so the choice is a connected piece containing the root), maximizing total value. `dp(u)[j]` = best with `j` chosen nodes in `T(u)`, `u` chosen when `j ≥ 1`. Children are merged one at a time like a [knapsack](https://sanoy24.github.io/dsa-academy-site/knapsack/index.md) over groups: `new[a + b] = max(cur[a] + dp(c)[b])`, where `a ≥ 1` (the child can only be used if `u` is chosen).

> **Total merge cost is O(n²), not O(n³)**
>
> Bound each table by the actual size of what it covers: `cur` has length (nodes merged so far into `u`) + 1, and `dp(c)` has length `size(c) + 1`. A merge then costs `O(s₁ · s₂)` for the two parts' sizes. Charge it to the pairs `(x, y)` with `x` in the already-merged part and `y` in `T(c)`: there are `s₁ · s₂` of them, and `u` is their lowest common ancestor. Each pair of nodes has exactly one lowest common ancestor and is charged at one merge only, so the total is at most `n²` pairs: `O(n²)`. With the length capped at `k + 1` the same argument gives `O(n · k)`. Measured on random trees: 0.09 / 0.37 / 1.22 s for `n` = 1000 / 2000 / 4000 with `k = n` (about ×4 per doubling).

```python
def tree_knapsack(n, parent, value, k):
    """Max total value of exactly k nodes closed under parent (root 0); None if k > n."""
    children = [[] for _ in range(n)]
    for v in range(1, n):
        children[parent[v]].append(v)
    order = [0]
    for u in order:
        order.extend(children[u])              # BFS order: parents first
    NEG = float('-inf')
    dp = [None] * n
    for u in reversed(order):                  # children first
        cur = [0, value[u]]                    # cur[j]: j nodes chosen, u chosen if j >= 1
        for c in children[u]:
            child = dp[c]
            new = cur + [NEG] * (len(child) - 1)
            for a in range(1, len(cur)):
                for b in range(1, len(child)):
                    if a + b > k:
                        break
                    new[a + b] = max(new[a + b], cur[a] + child[b])
            cur = new[:k + 1]
        dp[u] = cur
    return dp[0][k] if k < len(dp[0]) else None

print(tree_knapsack(5, [-1, 0, 0, 1, 1], [1, 2, 3, 10, 4], 3))
print(tree_knapsack(5, [-1, 0, 0, 1, 1], [1, 2, 3, 10, 4], 2))
# 13
# 4
```

Root 0 with children 1 and 2; node 1 has children 3 (value 10) and 4. k = 3: {0, 1, 3} = 13. k = 2: {0, 2} = 4 beats {0, 1} = 3. Checked against all k-subsets on 3,000 random trees.

## See it

```text
tree, children indented under their parent:
3
  4
    1
    3
  5
    (empty)
    1
```

House robber III on 3; 4, 5; 1, 3, ·, 1. Each node returns (take, skip): leaves (1, 0), (3, 0), (1, 0); node 4 → (4, 4); node 5 → (5, 1); root → (8, 9). Answer 9.

```text
tree, children indented under their parent:
1
  2
    3
    4
  (empty)
```

Return vs record: node 2 records the bent path 3 – 2 – 4 but returns only one branch to its parent.

```text
tree, children indented under their parent:
0
  1
  2
    3
    4
    5
```

Rerooting sums of distances: one post-order for sizes and down(0) = 8, then ans(child) = ans(parent) − size + (n − size) top-down: [8, 12, 6, 10, 10, 10].

## The code

### Listing 1: House robber III: return a pair per node

```python
class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val, self.left, self.right = val, left, right

def rob(root):
    def go(node):
        if node is None:
            return 0, 0                          # (take, skip) of an empty tree
        lt, ls = go(node.left)
        rt, rs = go(node.right)
        take = node.val + ls + rs                # children must be skipped
        skip = max(lt, ls) + max(rt, rs)         # children are free
        return take, skip
    return max(go(root))

t1 = TreeNode(3, TreeNode(2, None, TreeNode(3)), TreeNode(3, None, TreeNode(1)))
t2 = TreeNode(3, TreeNode(4, TreeNode(1), TreeNode(3)), TreeNode(5, None, TreeNode(1)))
t3 = TreeNode(2, TreeNode(1, None, TreeNode(4)), TreeNode(3))
print(rob(t1), rob(t2), rob(t3))
# 7 9 7
```

- Lines 6–8: Post-order helper. The empty tree contributes nothing in either state, so `(0, 0)` makes leaves need no special case.
- Lines 9–10: Children first: their pairs are complete before the node uses them.
- Lines 11–12: The two transitions. Taking the node forbids taking either child (use their `skip`); skipping it leaves each child free (use the better of its two values).
- Line 14: The root may be taken or not.
- Lines 16–20: Tree `t3` is the predict question: alternating levels give 6, the DP finds 3 + 4 = 7.

### Listing 2: Diameter and maximum path sum: return one thing, record another

```python
class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val, self.left, self.right = val, left, right

def diameter(root):
    best = 0
    def down(node):                              # longest downward path, in edges
        nonlocal best
        if node is None:
            return -1
        a, b = down(node.left), down(node.right)
        best = max(best, a + b + 2)              # record: path whose top is node
        return 1 + max(a, b)                     # return: one branch only
    down(root)
    return best

def max_path_sum(root):
    best = float('-inf')
    def gain(node):                              # best downward sum starting at node
        nonlocal best
        if node is None:
            return 0
        a = max(gain(node.left), 0)              # a negative branch is dropped
        b = max(gain(node.right), 0)
        best = max(best, node.val + a + b)       # record the bent path
        return node.val + max(a, b)              # return a straight one
    gain(root)
    return best

def diameter_wrong(root):                        # returns the recorded value
    def go(node):
        if node is None:
            return -1
        a, b = go(node.left), go(node.right)
        return max(a + b + 2, 1 + max(a, b))
    return go(root)

t = TreeNode(1, TreeNode(2, TreeNode(3), TreeNode(4)))
print(diameter(t), diameter_wrong(t), max_path_sum(t))
# 2 3 9
```

- Lines 7–13: Height in edges: an empty child is −1, so a leaf returns 0 and records `−1 + −1 + 2 = 0`. The path whose highest node is `node` uses both branches: `a + b + 2` edges.
- Lines 19–26: Same shape with sums. A branch with negative gain is replaced by 0 (do not extend into it). The record uses both branches, the return only the better one.
- Lines 30–35: The bug: returning "the best path in my subtree", which may be bent, lets the parent add an edge to a node that already has two path neighbours.
- Lines 38–40: Root 1, child 2 with children 3 and 4: the true diameter is 2 (3 – 2 – 4 or 3 – 2 – 1), the wrong version returns 3.

### Listing 3: Minimum vertex cover of a general tree, without recursion

```python
from collections import deque

def min_vertex_cover(n, edges):
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)
    parent = [-1] * n
    order, seen = [0], [False] * n
    seen[0] = True
    queue = deque([0])
    while queue:                                 # BFS: every node after its parent
        u = queue.popleft()
        for v in adj[u]:
            if not seen[v]:
                seen[v] = True
                parent[v] = u
                order.append(v)
                queue.append(v)
    take = [1] * n                               # u in the cover
    skip = [0] * n                               # u not in the cover
    for u in reversed(order):                    # every node before its parent
        p = parent[u]
        if p >= 0:
            take[p] += min(take[u], skip[u])
            skip[p] += take[u]                   # edge p-u needs u
    return min(take[0], skip[0])

print(min_vertex_cover(5, [[0, 1], [0, 2], [0, 3], [3, 4]]))
print(min_vertex_cover(100_000, [[i, i + 1] for i in range(99_999)]))
# 2
# 50000
```

- Lines 8–19: Root the tree at 0 by BFS. `order` lists parents before children; `parent` lets each node find the one neighbour that is not its child.
- Lines 20–21: Start each node with its own contribution (1 if taken, 0 if not); children add to these as they finish.
- Lines 22–26: Reverse BFS order: when `u` is reached, all its children have already pushed their values into it, so `take[u]` and `skip[u]` are final, and `u` pushes into its parent. This is the "push" form of the same recurrence.
- Lines 29–32: A star with a tail needs {0, 3}. A path of `10⁵` nodes needs every second node: 50,000, with no recursion depth issue.

### Listing 4: Rerooting: sum of distances from every node

```python
def sum_of_distances(n, edges):
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)
    parent, order = [-1] * n, [0]
    seen = [False] * n
    seen[0] = True
    for u in order:                              # BFS order (the list grows as we go)
        for v in adj[u]:
            if not seen[v]:
                seen[v] = True
                parent[v] = u
                order.append(v)
    size, down = [1] * n, [0] * n
    for u in reversed(order):                    # pass 1: children before parents
        p = parent[u]
        if p >= 0:
            size[p] += size[u]
            down[p] += down[u] + size[u]         # every node of T(u) is 1 farther from p
    ans = [0] * n
    ans[0] = down[0]
    for u in order[1:]:                          # pass 2: parents before children
        ans[u] = ans[parent[u]] - size[u] + (n - size[u])
    return ans

print(sum_of_distances(6, [[0, 1], [0, 2], [2, 3], [2, 4], [2, 5]]))
# [8, 12, 6, 10, 10, 10]
```

- Lines 6–14: Root at 0. Iterating over `order` while appending to it is a BFS without a deque: each node is read once, after its parent.
- Lines 15–20: Pass 1 (post-order): subtree sizes and `down(u)`, the sum of distances from `u` into its own subtree. `down(p) = Σ (down(c) + size(c))`.
- Lines 21–24: Pass 2 (pre-order): moving the root from `p` to `c` brings the `size(c)` nodes of `T(c)` one step closer and pushes the other `n − size(c)` one step farther.

## What it costs

| Operation | Worst | Space | Why |
| --- | --- | --- | --- |
| tree DP with an O(1)-size state | `Θ(n)` | `O(h)` recursive, `O(n)` iterative | One combine per node, costing `O(deg(u))`; `Σ deg = 2(n − 1)`. The recursion holds one frame per level; the iterative version stores the order list. |
| state of size t per node | `Θ(n · t)` (or `n · t²` if each transition scans all states) | `O(n · t)` | Each edge combines two `t`-tuples. |
| house robber III, naive grandchildren recursion | exponential on a path | `O(h)` | Each node is recomputed from its parent and its grandparent: Fibonacci-like growth. Measured 7,049,153 calls on a 30-node path vs 61 with the pair. |
| answer for every root, BFS from each node | `Θ(n²)` | `O(n)` | `n` traversals of `O(n)`. Measured 0.36 / 1.42 / 5.65 s for `n` = 1000 / 2000 / 4000. |
| rerooting (two passes) | `Θ(n)` | `O(n)` | One post-order and one pre-order, `O(1)` per edge each. Measured 0.0012 / 0.002 / 0.0043 s on the same trees, 0.19 s at `n = 10⁵`. |
| tree knapsack (merge child tables) [Advanced] | `O(n²)`, or `O(n · k)` with a cap `k` | `O(n · k)` | Each merge costs (merged size) × (child size); each pair of nodes is charged once, at its LCA. Measured ×4 per doubling of `n`. |

**Best and worst case coincide** for these DPs: every node is visited once whatever the shape. What depends on the shape is the **stack depth** `h`: `O(log n)` for balanced trees, `n − 1` for a path. Recursive code is therefore `O(n)` in time but can fail on depth alone (998-node chain in CPython's default limit), which is why the general-tree listings are iterative.

**Theory against practice.** Rerooting and the brute force differ by a factor of `n` in theory; the measurement shows a factor of about 1,300 at `n = 4000`, close to `n/3`, because each BFS step does more Python work than each rerooting step.

## Worked examples

### House robber III, node by node

Tree 3; 4, 5; 1, 3, ·, 1 (level order). Compute (take, skip) for every node and the answer.

**Step 1.** Leaves 1, 3 and 1 (under 5): take = their value, skip = 0 → (1, 0), (3, 0), (1, 0).

```text
tree, children indented under their parent:
3
  4
    1 *
    3 *
  5
    (empty)
    1 *
* = highlighted
```

**Step 2.** Node 4: take = 4 + skip(1) + skip(3) = 4; skip = max(1, 0) + max(3, 0) = 4 → (4, 4). Node 5 (one child): take = 5 + 0 = 5; skip = max(1, 0) = 1 → (5, 1).

```text
tree, children indented under their parent:
3
  4 *
    1
    3
  5 *
    (empty)
    1
* = highlighted
```

**Step 3.** Root 3: take = 3 + skip(4) + skip(5) = 3 + 4 + 1 = 8; skip = max(4, 4) + max(5, 1) = 9.

```text
tree, children indented under their parent:
3 *
  4
    1
    3
  5
    (empty)
    1
* = highlighted
```

**Step 4.** Answer max(8, 9) = 9: nodes 4 and 5. Note node 4 is a tie: (4, 4) means "taking 4 alone" and "taking its two children" are equally good below it.

**Takeaway:** Each node needs only two facts from each child: the best with the child taken and the best without.

### Return vs record on the fork

Tree: root 1, left child 2, and 2 has children 3 and 4. Trace `max_path_sum` (listing 2) and the wrong version that returns the recorded value.

**Step 1.** Leaves 3 and 4: gains 0 from empty children. Record 3 and 4; return 3 and 4.

```text
tree, children indented under their parent:
1
  2
    3 *
    4 *
  (empty)
* = highlighted
```

**Step 2.** Node 2: a = 3, b = 4. Record 2 + 3 + 4 = 9 (bent path 3 – 2 – 4). Return 2 + max(3, 4) = 6 (path 2 – 4, still open upward).

```text
tree, children indented under their parent:
1
  2 *
    3
    4
  (empty)
* = highlighted
```

**Step 3.** Root 1: a = 6, b = 0. Record 1 + 6 = 7. Best recorded overall: **9**.

**Step 4.** Wrong version: node 2 returns 9, the root records 1 + 9 = **10**, which would need node 2 to have three path neighbours (1, 3, 4). Not a path.

**Takeaway:** Return what the parent can extend (open at the top); record what is complete (closed at the top).

### Cameras with three states

Binary tree: a path of four nodes going left, A → B → C → D (D is a leaf). Find the fewest cameras with the (cam, covered, open) DP.

**Step 1.** Empty child: (∞, 0, ∞). Leaf D: cam = 1 + 0 + 0 = 1; covered needs some child with a camera: impossible, ∞; open = covered(∅) + covered(∅) = 0 → (1, ∞, 0).

**Step 2.** C: cam = 1 + min(1, ∞, 0) + 0 = 1; covered = min(cam(D), covered(D)) with D forced to cam = 1; open = covered(D) = ∞ → (1, 1, ∞).

**Step 3.** B: cam = 1 + min(1, 1, ∞) = 2; covered: its only child C must hold the camera, cam(C) = 1 → 1; open = covered(C) = 1 → (2, 1, 1).

**Step 4.** A (root): cam = 1 + min(2, 1, 1) = 2; covered = cam(B) = 2; open = covered(B) = 1, but the root has no parent, so open is not allowed. Answer min(2, 2) = **2** (for example cameras at C and A).

**Takeaway:** The "open" state is a promise that the parent will place a camera; the root cannot make that promise.

### Rerooting the sum of distances

n = 6, edges 0–1, 0–2, 2–3, 2–4, 2–5. Compute the sum of distances from every node in two passes.

**Step 1.** Root at 0. Pass 1: leaves 1, 3, 4, 5 have size 1, down 0. Node 2: size 4, down = 3 × (0 + 1) = 3. Node 0: size 6, down = (0 + 1) + (3 + 4) = 8.

```text
tree, children indented under their parent:
0
  1
  2
    3
    4
    5
```

**Step 2.** `ans(0) = 8`: distances 1, 1, 2, 2, 2 to nodes 1…5.

**Step 3.** Pass 2: `ans(1) = 8 − 1 + 5 = 12`; `ans(2) = 8 − 4 + 2 = 6`.

**Step 4.** `ans(3) = ans(2) − 1 + 5 = 10`, the same for 4 and 5. Result `[8, 12, 6, 10, 10, 10]`. Check node 3 directly: 1 (to 2) + 2 (to 0) + 3 (to 1) + 2 + 2 (to 4, 5) = 10.

**Takeaway:** Compute everything for one root, then move the root across one edge at a time, fixing only what that move changes.

## Mistakes and edge cases

### Returning the globally recorded value

A bent path cannot be extended upward. Returning it gave diameter 3 instead of 2 and path sum 10 instead of 9 on root 1 → 2 → {3, 4}. Write down separately what the parent can use and what counts as an answer.

### One number per node, patched with grandchildren

"Take me plus my grandchildren's best" is correct but recomputes subtrees without a memo (7,049,153 calls on a 30-node path). Return a tuple instead; the DP becomes linear.

### Empty child, single node, negative values

Choose the empty-tree value so that leaves need no special case: (0, 0) for robbing, −1 for height in edges, 0 for path gains, (∞, 0, ∞) for cameras. For maximum path sum the answer must be initialized to `−∞`, not 0: a single node −3 has answer −3, and a path must contain at least one node.

### Deep trees and the recursion limit

A path is a tree. Recursive post-order failed on a 998-node chain with the default limit. For `n` up to `10⁵` use an explicit order (reverse BFS) or an explicit stack; raising the limit is version- and platform-dependent.

### Treating the parent as a child in an undirected tree

In an edge-list tree, `adj[u]` contains the parent. Forgetting to skip it makes the recursion bounce between two nodes forever (or double-counts in the iterative version). Store `parent[u]` and skip it, or use a `seen` array.

### "The diameter passes through the root"

Tree 1 → 2, 2 → {3, 4}, 3 → 5, 4 → 6: the longest path through the root has 3 edges, the diameter (5 – 3 – 2 – 4 – 6) has 4. Record the best bent path at **every** node.

### Rerooting with stale or wrong-direction sizes

The update `ans(c) = ans(p) − size(c) + (n − size(c))` needs `ans(p)` **already rerooted**, so the second pass must go parents before children (BFS order, not reversed). For max-type answers, subtracting is impossible: keep the top two child values.

### Not saying the state out loud

Before coding, state per node: "I return (best with this node taken, best without)" or "I return the longest downward path and record the longest bent one". Interviewers grade the state; the code follows from it in a few lines.

## Summary

- **Tree DP:** one small state per node over its subtree, combined from the children in **post-order** (children before parents = a topological order). Subtrees are disjoint and joined by one edge, so the state only needs what that edge sees. `n` states, `O(Σ deg) = O(n)` work.
- **Tuples:** house robber III returns (take, skip): `take = val + Σ skip(c)`, `skip = Σ max(take(c), skip(c))`. One number + grandchildren recursion: 7,049,153 calls vs 61 on a 30-node path. Alternating levels is wrong (6 vs 7).
- **Return vs record:** return what the parent can extend (a one-branch, open path); record what is complete (bent at this node). Returning the recorded value: diameter 3 instead of 2, path sum 10 instead of 9 on 1 → 2 → {3, 4}. The diameter need not pass through the root.
- **Covering:** vertex cover `in = 1 + Σ min(in, out)`, `out = Σ in`. Cameras: (cam, covered, open), empty child (∞, 0, ∞), root may not be open.
- **General trees:** root at 0 by BFS, skip the parent; process `reversed(order)` for post-order. Recursion fails on a 998-node chain at the default limit; raising it is not portable.
- **Rerooting:** pass 1 sizes and `down`; pass 2 (parents first) `ans(c) = ans(p) − size(c) + (n − size(c))`. `O(n)` vs `O(n²)` BFS-from-each (0.0043 s vs 5.65 s at `n = 4000`). For a maximum keep the top two child values [Advanced].
- [Advanced] **Tree knapsack:** merge child tables bounded by actual sizes; each pair of nodes is merged once at its LCA, so `O(n²)` (or `O(n · k)`).

### Templates

#### Binary tree: return a tuple per node

```python
def solve(root):
    def go(node):
        if node is None:
            return 0, 0                      # state of the empty tree
        lt, ls = go(node.left)
        rt, rs = go(node.right)
        take = node.val + ls + rs
        skip = max(lt, ls) + max(rt, rs)
        return take, skip
    return max(go(root))
```

#### General tree: root by BFS, then children-first loop

```python
def tree_dp(n, edges):
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)
    parent, order = [-1] * n, [0]
    seen = [False] * n
    seen[0] = True
    for u in order:                          # parents before children
        for v in adj[u]:
            if not seen[v]:
                seen[v] = True
                parent[v] = u
                order.append(v)
    size = [1] * n
    for u in reversed(order):                # children before parents
        if parent[u] >= 0:
            size[parent[u]] += size[u]
    return size

print(tree_dp(5, [[0, 1], [0, 2], [2, 3], [2, 4]]))
# [5, 1, 3, 1, 1]
```

#### Rerooting step (after computing size and ans[0])

```python
def reroot(n, order, parent, size, ans0):
    ans = [0] * n
    ans[0] = ans0
    for u in order[1:]:                      # parents before children
        ans[u] = ans[parent[u]] - size[u] + (n - size[u])
    return ans

print(reroot(3, [0, 1, 2], [-1, 0, 1], [3, 2, 1], 3))
# [3, 2, 3]
```

## Practice problems

### House robber III

- Level: beginner
- Patterns: Tree DP
- On the page: https://sanoy24.github.io/dsa-academy-site/tree-dp/#pr-tree-dp-house-robber-iii

Every node of a binary tree holds a non-negative amount. A thief may rob any set of nodes, except that robbing two nodes joined by an edge (a parent and its child) triggers the alarm. Return the maximum amount.

#### Examples

```text
root = [3, 2, 3, None, 3, None, 1]
=> 7

root = [3, 4, 5, 1, 3, None, 1]
=> 9
```

- 3 + 3 + 1.
- 4 + 5.

#### Constraints

- `1 ≤ n ≤ 10⁴`
- `0 ≤` `node.val` `≤ 10⁴`

#### Hints

1. For each node, what do you need to know about its children to decide?
2. Return two numbers: the best for the subtree if this node is robbed, and if it is not.
3. `take = val + skip(left) + skip(right)`, `skip = max(left pair) + max(right pair)`.

#### Brute force

One number per node: rob the node plus the best of its grandchildren, or the best of its children. Correct, but recomputes subtrees (exponential without a memo).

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

def rob(root):
    if root is None:
        return 0
    take = root.val
    if root.left:
        take += rob(root.left.left) + rob(root.left.right)
    if root.right:
        take += rob(root.right.left) + rob(root.right.right)
    return max(take, rob(root.left) + rob(root.right))
```

Time: exponential on a path (Fibonacci growth). Space: `O(h)`.

#### Optimized solution

Return (take, skip) per node in post-order.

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

def rob(root):
    def go(node):
        if node is None:
            return 0, 0
        lt, ls = go(node.left)
        rt, rs = go(node.right)
        return node.val + ls + rs, max(lt, ls) + max(rt, rs)
    return max(go(root))
```

Time: `O(n)`. Space: `O(h)`.

#### Why it works

The only constraint between a node's subtree and the rest is the edge to its parent, so a choice inside `T(u)` is characterized, for the outside, by whether `u` is taken. If `u` is taken, its children cannot be: the best is `val(u) + Σ skip(c)`; if not, each child subtree is independent: `Σ max(take(c), skip(c))`. Disjoint subtrees make the sums valid, and any combination of optimal child choices of the right kind is a valid choice (the deep dive proves both directions). Each node is computed once: `O(n)`.

### Distribute coins in a binary tree

- Level: easy
- Patterns: Tree DP
- On the page: https://sanoy24.github.io/dsa-academy-site/tree-dp/#pr-tree-dp-distribute-coins

A binary tree has `n` nodes and `n` coins in total; `node.val` is the number of coins at that node. In one move you may move one coin between two adjacent nodes (parent and child, either direction). Return the minimum number of moves so that every node has exactly one coin.

#### Examples

```text
root = [3, 0, 0]
=> 2

root = [0, 3, 0]
=> 3
```

- One coin to each child.
- Two coins go up from the left child; one of them continues to the right child.

#### Constraints

- `1 ≤ n ≤ 100`
- `0 ≤` `node.val` `≤ n`, `Σ` `node.val` `= n`

#### Hints

1. Look at one edge between a node `u` and its parent. How many coins **must** cross it?
2. The subtree `T(u)` has `size(u)` nodes and `coins(u)` coins. Its excess `coins(u) − size(u)` must cross the edge (up if positive, down if negative).
3. Return the excess from each child; add `|excess|` of every child to the answer.

#### Brute force

BFS over coin distributions: a state is the tuple of coin counts, a move shifts one coin along an edge. Exponential, only for tiny trees.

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

def distribute_coins(root):
    nodes, edges, index = [], [], {}
    stack = [root]
    while stack:
        node = stack.pop()
        index[id(node)] = len(nodes)
        nodes.append(node)
        for child in (node.left, node.right):
            if child:
                stack.append(child)
    for node in nodes:
        for child in (node.left, node.right):
            if child:
                edges.append((index[id(node)], index[id(child)]))
    start = tuple(node.val for node in nodes)
    goal = tuple([1] * len(nodes))
    dist = {start: 0}
    queue = deque([start])
    while queue:
        s = queue.popleft()
        if s == goal:
            return dist[s]
        for a, b in edges:
            for x, y in ((a, b), (b, a)):
                if s[x] > 0:
                    t = list(s)
                    t[x] -= 1
                    t[y] += 1
                    t = tuple(t)
                    if t not in dist:
                        dist[t] = dist[s] + 1
                        queue.append(t)
```

Time: exponential in `n`. Space: exponential.

#### Optimized solution

Post-order returns the excess of each subtree; each edge contributes |excess| moves.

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

def distribute_coins(root):
    moves = 0
    def excess(node):
        nonlocal moves
        if node is None:
            return 0
        a, b = excess(node.left), excess(node.right)
        moves += abs(a) + abs(b)                 # coins crossing the two child edges
        return node.val + a + b - 1
    excess(root)
    return moves
```

Time: `O(n)`. Space: `O(h)`.

#### Why it works

**Lower bound.** Cut the edge between `u` and its parent. At the end `T(u)` holds exactly `size(u)` coins; now it holds `coins(u)`. Each move changes the count inside `T(u)` by at most one, and only moves across this edge change it at all, so at least `|coins(u) − size(u)|` moves cross this edge. Different edges need different moves, so the answer is at least `Σ |excess|` over all non-root nodes. **Achievable.** Give every edge its required flow: `|excess|` coins in the direction of the excess. Then every node has (remaining outflow) − (remaining inflow) = coins − 1. While some flow remains, follow remaining edges backwards from any of them; the tree has no cycles, so this stops at a node `x` with remaining outflow but no remaining inflow. Its outflow equals coins − 1 > 0, so `x` has a coin: move one along an outgoing edge. The equation stays true at both ends, and the remaining flow drops by exactly 1. So exactly `Σ |excess|` moves suffice. The function returns `excess(u) = val(u) + excess(left) + excess(right) − 1`, which equals `coins(u) − size(u)` by induction.

### Longest path with different adjacent characters

- Level: medium
- Patterns: Tree DP
- On the page: https://sanoy24.github.io/dsa-academy-site/tree-dp/#pr-tree-dp-different-adjacent

A tree with `n` nodes is given as a parent array: `parent[0] = -1` (node 0 is the root) and `parent[i]` is the parent of `i`. Node `i` carries the character `s[i]`. Return the number of **nodes** on the longest path in which no two adjacent nodes carry the same character.

#### Examples

```text
parent = [-1, 0, 0, 1, 1, 2], s = "abacbe"
=> 3

parent = [-1, 0, 0, 0], s = "aabc"
=> 3
```

- For example 3 – 1 – 0 (c, b, a).
- 2 – 0 – 3.

#### Constraints

- `1 ≤ n ≤ 10⁵`
- `s` has lowercase letters
- the tree can be a path of length `10⁵`

#### Hints

1. This is the diameter with a filter: an edge may be used only if its two characters differ.
2. Return the longest valid downward chain starting at `u` (in nodes); record `1 +` the two longest valid child chains.
3. The tree can be `10⁵` deep: process nodes in reverse BFS order.

#### Brute force

From every node, walk the tree along valid edges and keep the longest walk (paths in a tree are unique).

```python
def longest_path(parent, s):
    n = len(parent)
    adj = [[] for _ in range(n)]
    for v in range(1, n):
        adj[v].append(parent[v])
        adj[parent[v]].append(v)
    best = 0
    for start in range(n):
        stack = [(start, -1, 1)]
        while stack:
            u, came, length = stack.pop()
            best = max(best, length)
            for v in adj[u]:
                if v != came and s[v] != s[u]:
                    stack.append((v, u, length + 1))
    return best
```

Time: `O(n²)`. Space: `O(n)`.

#### Optimized solution

Diameter-style tree DP: keep the top two valid child chains at each node, in reverse BFS order.

```python
def longest_path(parent, s):
    n = len(parent)
    children = [[] for _ in range(n)]
    for v in range(1, n):
        children[parent[v]].append(v)
    order = [0]
    for u in order:
        order.extend(children[u])
    chain = [1] * n                              # longest valid chain down from u, in nodes
    best = 1
    for u in reversed(order):
        top1 = top2 = 0
        for c in children[u]:
            if s[c] != s[u]:
                if chain[c] > top1:
                    top1, top2 = chain[c], top1
                elif chain[c] > top2:
                    top2 = chain[c]
        chain[u] = 1 + top1                      # return: one branch
        best = max(best, 1 + top1 + top2)        # record: bent at u
    return best
```

Time: `O(n)`. Space: `O(n)`.

#### Why it works

Every valid path has a unique highest node `u`; below `u` it consists of at most two downward chains into different children, each starting with a valid edge `u – c` (different characters). So the longest valid path with top `u` has `1 + top1 + top2` nodes, where `top1, top2` are the two largest values of `chain(c)` over children with `s[c] ≠ s[u]` (0 if missing). `chain(u) = 1 + top1` by the same argument for downward chains. Reverse BFS order computes every child before its parent. Each edge is examined once: `O(n)`.

### Maximum sum BST in a binary tree

- Level: medium
- Patterns: Tree DP, BST property
- On the page: https://sanoy24.github.io/dsa-academy-site/tree-dp/#pr-tree-dp-max-sum-bst

Given a binary tree (not necessarily a BST), return the maximum sum of keys of any **subtree** (a node and all its descendants) that is a binary search tree (left keys < node < right keys, strictly). The empty tree is a BST with sum 0, so the answer is at least 0.

#### Examples

```text
root = [1, 4, 3, 2, 4, 2, 5, None, None, None, None, None, None, 4, 6]
=> 20

root = [-4, -2, -5]
=> 0
```

- The subtree at 3: 2, 3, 4, 5, 6.

#### Constraints

- `1 ≤ n ≤ 4 × 10⁴`
- `−4 × 10⁴ ≤` key `≤ 4 × 10⁴`

#### Hints

1. Checking each subtree separately costs `O(n)` per node: `O(n²)`.
2. To know whether `T(u)` is a BST you need, from each child: is it a BST, its minimum, its maximum.
3. Return (is_bst, lo, hi, total); record the total whenever the subtree is a BST. Use `lo = +∞`, `hi = −∞` for the empty tree.

#### Brute force

For every node, collect the inorder keys of its subtree; it is a BST iff they are strictly increasing.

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

def max_sum_bst(root):
    best = 0
    stack = [root] if root else []
    while stack:
        node = stack.pop()
        keys = keys_inorder(node)
        if all(a < b for a, b in zip(keys, keys[1:])):
            best = max(best, sum(keys))
        for child in (node.left, node.right):
            if child:
                stack.append(child)
    return best
```

Time: `O(n²)`. Space: `O(n)`.

#### Optimized solution

Post-order returning (is_bst, min, max, sum); record the sum of every BST subtree.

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

def max_sum_bst(root):
    best = 0
    INF = float('inf')
    def go(node):
        nonlocal best
        if node is None:
            return True, INF, -INF, 0
        lb, llo, lhi, ls = go(node.left)
        rb, rlo, rhi, rs = go(node.right)
        if lb and rb and lhi < node.val < rlo:
            total = ls + rs + node.val
            best = max(best, total)
            return True, min(llo, node.val), max(rhi, node.val), total
        return False, 0, 0, 0                    # values unused once not a BST
    go(root)
    return best
```

Time: `O(n)`. Space: `O(h)`.

#### Why it works

`T(u)` is a BST iff both child subtrees are BSTs, every key on the left is `< val(u)` (i.e. the left maximum is), and every key on the right is `> val(u)` (the right minimum is). So the tuple (is_bst, min, max, sum) of each child is exactly what the parent needs: it passes the future test, because a parent never needs any other fact about a child subtree. The empty-tree values `min = +∞`, `max = −∞` make the comparisons succeed automatically. Once a subtree is not a BST, no ancestor's subtree can be one (it contains this subtree), so the other fields are irrelevant. The answer is the best recorded sum, at least 0 for the empty tree.

### Binary tree cameras

- Level: hard
- Patterns: Tree DP
- On the page: https://sanoy24.github.io/dsa-academy-site/tree-dp/#pr-tree-dp-cameras

You install cameras on nodes of a binary tree. A camera monitors its own node, its parent and its children. Return the minimum number of cameras needed to monitor every node.

#### Examples

```text
root = [0, 0, None, 0, 0]
=> 1

root = [0, 0, None, 0, None, 0, None, None, 0]
=> 2
```

- One camera on the middle node.

#### Constraints

- `1 ≤ n ≤ 1000`
- values are all 0

#### Hints

1. Two states (camera / no camera) are not enough: a node without a camera may still need its parent to cover it.
2. States: camera here; no camera but covered by a child; no camera and not covered (the parent must have one).
3. Empty child = (∞, 0, ∞). Answer = min(cam(root), covered(root)): the root has no parent to rely on.

#### Brute force

Try camera sets in increasing size; return the first size whose set monitors every node.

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

from itertools import combinations

def min_camera_cover(root):
    nodes, nbrs = [], {}
    stack = [(root, None)]
    while stack:
        node, par = stack.pop()
        nodes.append(node)
        nbrs[id(node)] = [x for x in (par, node.left, node.right) if x]
        for child in (node.left, node.right):
            if child:
                stack.append((child, node))
    for k in range(1, len(nodes) + 1):
        for cams in combinations(nodes, k):
            seen = set()
            for c in cams:
                seen.add(id(c))
                seen.update(id(x) for x in nbrs[id(c)])
            if len(seen) == len(nodes):
                return k
```

Time: `O(2ⁿ · n)`. Space: `O(n)`.

#### Optimized solution

Three states per node in post-order: (camera, covered without camera, open).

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

def min_camera_cover(root):
    INF = float('inf')
    def go(node):
        if node is None:
            return INF, 0, INF                   # no camera possible, already fine
        lc, lv, lo = go(node.left)
        rc, rv, ro = go(node.right)
        cam = 1 + min(lc, lv, lo) + min(rc, rv, ro)
        lbest, rbest = min(lc, lv), min(rc, rv)
        covered = lbest + rbest + min(lc - lbest, rc - rbest)   # force one child camera
        open_ = lv + rv
        return cam, covered, open_
    cam, covered, _ = go(root)
    return min(cam, covered)
```

Time: `O(n)`. Space: `O(h)`.

#### Why it works

Consider any placement in which every node of `T(u)` except possibly `u` is monitored. Exactly one case holds: `u` has a camera; `u` has none but some child has one; `u` has none and no child has one (then `u` is unmonitored inside `T(u)` and needs its parent). **cam:** the camera monitors both children, so each child subtree may be in any of its three states. **covered:** no camera at `u`, so a child in the open state would stay unmonitored (its other neighbours are inside its own subtree and have no camera covering it, by definition of open): each child is cam or covered, at least one cam; the cheapest way is each child's best of the two plus the smallest extra cost to switch one child to cam. **open:** no child has a camera, and the children cannot rely on `u`, so both are covered. An empty child behaves like "covered at cost 0, no camera possible". At the root, open is forbidden. The minimum over allowed states is optimal by induction.

### Minimum height trees (rerooting with a maximum)

- Level: interview
- Patterns: Tree DP, Graph BFS
- On the page: https://sanoy24.github.io/dsa-academy-site/tree-dp/#pr-tree-dp-min-height-trees

A tree with `n` nodes is given by `edges`. Rooting it at node `r` gives a tree of some height (in edges). Return all roots that give the minimum height, in increasing order.

Solve it with rerooting: compute, for every node, its height as a root (its eccentricity) in `O(n)`, and explain why subtraction does not work for a maximum.

#### Examples

```text
n = 4, edges = [[1, 0], [1, 2], [1, 3]]
=> [1]

n = 6, edges = [[3, 0], [3, 1], [3, 2], [3, 4], [5, 4]]
=> [3, 4]
```

#### Constraints

- `1 ≤ n ≤ 2 × 10⁴`
- the edges form a tree

#### Hints

1. A BFS from every node gives each height in `O(n)`: `O(n²)` total.
2. Root at 0. `down(u)` = height of `T(u)`. The height with root `v` is the max of `down` over `v`'s children and `up(v)`, the longest path that leaves `v` through its parent.
3. `up(c) = 1 + max(up(p), 1 + down of `p`'s best other child)`: keep the top two `1 + down(c)` values at each node.

#### Brute force

BFS from every node; its height is the largest distance.

```python
from collections import deque

def find_min_height_trees(n, edges):
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)
    heights = []
    for s in range(n):
        dist = [-1] * n
        dist[s] = 0
        queue = deque([s])
        while queue:
            u = queue.popleft()
            for v in adj[u]:
                if dist[v] < 0:
                    dist[v] = dist[u] + 1
                    queue.append(v)
        heights.append(max(dist))
    low = min(heights)
    return [v for v in range(n) if heights[v] == low]
```

Time: `O(n²)`. Space: `O(n)`.

#### Optimized solution

Rerooting with the top two child heights: one post-order for `down`, one pre-order for `up`.

```python
def find_min_height_trees(n, edges):
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)
    parent, order = [-1] * n, [0]
    seen = [False] * n
    seen[0] = True
    for u in order:
        for v in adj[u]:
            if not seen[v]:
                seen[v] = True
                parent[v] = u
                order.append(v)
    best1 = [0] * n                              # largest 1 + down(child), 0 if leaf
    best2 = [0] * n                              # second largest
    via = [-1] * n                               # the child giving best1
    for u in reversed(order):
        p = parent[u]
        if p >= 0:
            d = 1 + best1[u]                     # down(u) = best1[u]
            if d > best1[p]:
                best1[p], best2[p], via[p] = d, best1[p], u
            elif d > best2[p]:
                best2[p] = d
    up = [0] * n                                 # longest path leaving u via its parent
    for u in order[1:]:
        p = parent[u]
        other = best2[p] if via[p] == u else best1[p]
        up[u] = 1 + max(up[p], other)
    height = [max(best1[u], up[u]) for u in range(n)]
    low = min(height)
    return [v for v in range(n) if height[v] == low]
```

Time: `O(n)`. Space: `O(n)`.

#### Why it works

With root `v`, the height is the longest path starting at `v`. Its first edge goes either to a child `c` (length `1 + down(c)`, the best is `best1(v)`) or to the parent `p` (length `up(v)`). **Up values.** A path leaving `c` through `p` takes the edge `c – p` and then either continues through `p`'s parent (`up(p)`) or descends into a child of `p` **other than `c`**: `up(c) = 1 + max(up(p), max over c′ ≠ c of 1 + down(c′))`, and `up(root) = 0`. **Why top two.** A sum can remove `c`'s share by subtraction, a maximum cannot: if `c` is the child giving `best1(p)`, the max without it is `best2(p)`; otherwise it is `best1(p)`. Both are kept in the post-order pass. Pre-order computes `up(p)` before `up(c)`. Every node is handled `O(1)` times per incident edge: `O(n)`. (The known alternative peels leaves layer by layer; the centres of the tree remain.)

Next chapter: [Floyd-Warshall: All-Pairs Shortest Paths](https://sanoy24.github.io/dsa-academy-site/floyd-warshall/index.md)
