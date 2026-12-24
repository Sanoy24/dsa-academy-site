// Chapter 75 · Tree DP. Data only (schema v1).
// Post-order as the evaluation order (children before parents = a topological order of the subtree
// DAG), a tuple of states per node (house robber III: naive grandchildren recursion 7,049,153 calls on a
// 30-node chain vs 61), return vs record (diameter / max path sum; counterexample [1, 2, None, 3, 4]:
// 3 vs 2 and 10 vs 9), three-state DP (cameras, vertex cover), general trees from edge lists with an
// iterative order (recursion fails on a 998-node chain), rerooting with proof (sum of distances:
// BFS from every node 0.36 / 1.42 / 5.65 s for n = 1000 / 2000 / 4000 vs 0.0012 / 0.002 / 0.0043 s),
// top-two rerooting for max [Advanced], tree knapsack with the O(n²) merge bound [Advanced].
// Static diagrams only; height in edges (leaf 0, empty −1) as in Trees. CPython 3.13.5.
import { TREE } from '../snippets.js';

// Binary tree figure from nested arrays [label, left, right]; ids are n0, n1, … in preorder.
const BT = (spec, highlight = []) => {
  const nodes = [];
  let k = 0;
  const go = (s) => {
    if (s === null || s === undefined) return null;
    const [label, l, r] = Array.isArray(s) ? s : [s];
    const id = 'n' + k++;
    const node = { id, label: String(label) };
    nodes.push(node);
    const lc = go(l), rc = go(r);
    if (lc || rc) node.children = [lc, rc];
    return id;
  };
  const root = go(spec);
  return { kind: 'tree', nodes, root, highlight: highlight.map((i) => 'n' + i) };
};
// General rooted tree from a children map { label: [child labels] }.
const GT = (root, kids, highlight = []) => ({
  kind: 'tree', root: 'v' + root, highlight: highlight.map((x) => 'v' + x),
  nodes: Object.keys(kids).map((u) => ({ id: 'v' + u, label: String(u), ...(kids[u].length ? { children: kids[u].map((c) => 'v' + c) } : {}) })),
});

const ROB = BT([3, [4, 1, 3], [5, null, 1]]);
const BENT = BT([1, [2, 3, 4]]);
const DEEP = BT([1, [2, [3, 5], [4, 6]]], [1]);
const SOD = GT(0, { 0: [1, 2], 1: [], 2: [3, 4, 5], 3: [], 4: [], 5: [] });

export default {
  schemaVersion: 1,
  id: 'tree-dp',

  // A — objectives
  objectives: [
    'Explain why **post-order** is the natural evaluation order for a DP on a rooted tree: children before parents is a topological order of the dependency graph, so every subtree answer exists when its parent needs it.',
    'Design a node state as a **tuple** (for example "best if this node is taken / best if it is not"), write the combine step, and show with a counterexample why a single number per node is not enough (house robber III).',
    'Separate the value a node **returns** to its parent from the answer it **records** globally (diameter, maximum path sum), and give the counterexample where returning the recorded value builds a path that does not exist.',
    'Solve covering problems with three states per node (binary tree cameras, minimum vertex cover) and argue that the states are exhaustive and the transitions correct.',
    'Root a general tree given as an edge list, and evaluate any tree DP **iteratively** (reverse BFS order) so a 10⁵-node path does not hit Python\'s recursion limit.',
    'Compute an answer **for every root** in $O(n)$ with **rerooting**: prove the sum-of-distances update $ans(c) = ans(p) − size(c) + (n − size(c))$ and handle "max" answers with the top-two trick [Advanced].',
    '[Advanced] Merge child tables in a **tree knapsack** and prove the $O(n²)$ total bound (every pair of nodes is combined once, at their lowest common ancestor).',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'dp-states': 'A state is a summary of a partial solution that passes the **future test** (two partial solutions with the same state have the same best completion); a distinguishing pair proves a state too small; cost = states × transition. Here the partial solution is a subtree and the "future" is everything outside it, which touches the subtree only through its root.',
    'tree-traversals': 'Postorder (left, right, root) when a node needs its children\'s results; iterative traversals with an explicit stack; and **return versus record** from maximum path sum (the function returns the best one-branch path and records the best bent path). This chapter generalizes that idea; it does not re-solve that problem. Through [Trees](#trees): height in **edges** (leaf 0, empty tree −1), $n$ nodes and $n − 1$ edges, and the diameter problem.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'A company wants to throw a party. Its org chart is a tree: everyone except the CEO has one boss. Each person has a "fun" score, and nobody enjoys a party where their direct boss is also present. Whom do you invite? Try it on paper and you will notice that the decision for a manager depends on two facts about each of their teams: the best party for that team if its head is invited, and the best if the head stays home. Nothing else about the team matters. Collect those two numbers bottom-up, from the interns to the CEO, and every manager decides in one line.' },
    { t: 'p', text: 'That is **tree DP**: each node summarizes its subtree in a small tuple of numbers, computed from its children\'s tuples in post-order. Trees are kind to DP because subtrees never overlap: a node\'s subtree is joined to the rest of the tree by a single edge, so the "state" at that edge can be tiny. This chapter builds the technique (tuples, return vs record, covering states, iterative order) and then the trick that answers the question **for every node as root** in linear time: rerooting.' },
    { t: 'predict', prompt: 'A binary tree: root 2 with children 1 and 3; node 1 has a right child 4. You may take values of nodes, but never a node and its parent. Taking every other **level** gives $max(2 + 4, 1 + 3) = 6$. What is the true maximum?', accept: ['7'], numeric: true, placeholder: 'a number', explain: '**7**: take 3 and 4. They are on different levels yet not adjacent (4 is the child of 1, not of 3). Level-alternation is a guess, not a DP; the tree DP considers each node independently with the two states "taken" / "not taken" (chapter listing 1).' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'post-order', title: 'Subtrees as subproblems, post-order as the order', label: 'essential',
      blocks: [
        { t: 'p', text: 'Root the tree. For a node $u$, let $T(u)$ be the subtree hanging from $u$: $u$ and all its descendants. A **tree DP** defines one state (or a few) per node, $f(u)$ = some best value over $T(u)$, and computes it from the children\'s values: $f(u) = combine(u, f(c₁), …, f(cₖ))$. Three facts make this work.' },
        { t: 'list', items: [
          '**Subtrees are disjoint.** The children\'s subtrees $T(c₁), …, T(cₖ)$ share no node, so decisions inside one cannot conflict with decisions inside another. Conflicts can only happen across the edges $u – cᵢ$, and those involve only $u$ and the child roots. That is why a few numbers per child suffice: they describe what the child root "looks like" from the edge.',
          '**There are exactly $n$ subproblems**, one per node, and no subproblem is reached twice from above (each node has one parent). So plain recursion already visits each state once; no memo table is needed, unlike DP over sequences.',
          '**Evaluation order = post-order.** $f(u)$ reads $f$ of the children, so children must be computed first. Any order in which every node comes after all its children works: post-order DFS, or the reverse of a BFS (level) order. Both are topological orders of the dependency graph whose edges point from child to parent ([Memoization and Tabulation](#memoization-and-tabulation): the bottom-up order is a topological order of the state DAG).',
        ] },
        { t: 'p', text: '**Cost.** If combining at $u$ costs $O(deg(u) · t)$ for a state of size $t$, the total is $O(t · Σ deg) = O(t · n)$, because a tree has $n − 1$ edges. Most tree DPs are therefore **linear**. The exceptions merge whole tables at each node (tree knapsack, below), where the merge cost needs its own argument.' },
        { t: 'callout', tone: 'note', title: 'The future test on a tree', blocks: [
          { t: 'p', text: '[Choosing the State](#dp-states) asks: do two partial solutions with the same state have the same best completion? A partial solution here is a choice inside $T(u)$; its completion is a choice for the rest of the tree. The rest touches $T(u)$ only through the edge from $u$ to its parent, so the state needs only what that edge can "see": usually facts about $u$ itself (taken or not, has a camera or not, length of the longest path ending at $u$).' },
        ] },
      ],
    },
    {
      id: 'tuples', title: 'A tuple per node: house robber III', label: 'essential',
      blocks: [
        { t: 'p', text: '**Problem.** Each node of a binary tree holds a non-negative amount. Choose nodes with maximum total such that no chosen node is the parent of another chosen node (a maximum-weight **independent set**). [State-Machine DP](#dp-state-machine) solved the same rule on a line of houses with two modes, "robbed" and "skipped"; on a tree each node gets the same two modes.' },
        { t: 'list', items: [
          '**State.** For each node $u$: $take(u)$ = best total in $T(u)$ with $u$ chosen; $skip(u)$ = best total in $T(u)$ with $u$ not chosen. For an empty child: $(0, 0)$.',
          '**Transition.** If $u$ is chosen, its children are not: $take(u) = val(u) + Σ skip(c)$. If $u$ is not chosen, each child is free: $skip(u) = Σ max(take(c), skip(c))$.',
          '**Answer.** $max(take(root), skip(root))$. **Order:** post-order. $O(n)$ time, $O(h)$ stack.',
        ] },
        { t: 'callout', tone: 'proof', title: 'Why two numbers suffice', blocks: [
          { t: 'p', text: 'Take any valid choice $S$ inside $T(u)$. Restricted to a child\'s subtree $T(c)$, it is a valid choice there (the rule is local to edges). The only constraint linking $T(c)$ to the rest is the edge $u – c$, which forbids "both $u$ and $c$". So if $u ∈ S$, each restriction must avoid $c$ and is worth at most $skip(c)$; if $u ∉ S$, each restriction is unrestricted and worth at most $max(take(c), skip(c))$. Conversely, gluing optimal child choices of those kinds to $u$ (taken or not) gives a valid choice, because the subtrees are disjoint and the only new edges are $u – cᵢ$, which the case split respects. So the formulas are exact; induction on subtree height finishes the proof.' },
        ] },
        { t: 'figure', diagram: ROB, caption: 'Values 3; 4, 5; 1, 3, ·, 1. Leaves give (take, skip) = (1, 0), (3, 0), (1, 0). Node 4: take 4 + 0 + 0 = 4, skip 1 + 3 = 4 → (4, 4). Node 5: (5 + 0, 1) = (5, 1). Root: take 3 + 4 + 1 = 8, skip 4 + 5 = 9. Answer 9 (4 and 5).' },
        { t: 'callout', tone: 'counterexample', title: 'One number per node is not enough (or is exponential)', blocks: [
          { t: 'p', text: 'Store only $best(u)$ = best total in $T(u)$. The parent cannot tell whether that best uses $u$, so it cannot add its own value safely. The classic patch is "take $u$ plus the best of the **grandchildren**", $best(u) = max(val(u) + Σ best(grandchildren), Σ best(children))$, which is correct but, without a memo, recomputes subtrees: measured **7,049,153 calls** on a 30-node path (1.4 s) against **61** for the pair version, and 14,463,795 calls on a perfect tree of 16,383 nodes (2.8 s) against 32,767. Returning the pair makes each node\'s work $O(1)$ and the whole thing linear. Guessing structure (alternate levels) is simply wrong: 6 instead of 7 in the predict question above.' },
        ] },
      ],
    },
    {
      id: 'return-record', title: 'What a node returns vs what it records', label: 'essential',
      blocks: [
        { t: 'p', text: 'Some answers are not of the form "best over $T(root)$ built from the children\'s answers". The **diameter** (longest path, in edges) of a binary tree may bend at any node; [Trees](#trees) computed it with the height function. The **maximum path sum** ([Tree Traversals](#tree-traversals)) is the same shape. What the parent can **extend** is a path that goes **down** from the child in one branch; what the answer **counts** is any path, including those that bend. So the function returns one quantity and records another:' },
        { t: 'list', items: [
          '**Returned** to the parent: the best downward path starting at $u$, $down(u) = 1 + max(down(left), down(right))$ (edges; $down(∅) = −1$). A parent can glue it to the edge above $u$.',
          '**Recorded** in a global (or a second returned value): the best path whose **highest** node is $u$, $down(left) + down(right) + 2$. Every path has exactly one highest node, so the maximum over all $u$ is the diameter.',
        ] },
        { t: 'callout', tone: 'counterexample', title: 'Returning the recorded value builds a fork', blocks: [
          { t: 'p', text: 'Tree: root 1, its left child 2, whose children are 3 and 4. The bent path 3 – 2 – 4 has 2 edges and sum 9. If node 2 **returns** that bent path, the root extends it: the "path" 1 – 2 – {3, 4} has node 2 with three path neighbours, which is not a path. Measured with the wrong return: diameter **3** instead of 2, maximum path sum **10** instead of 9. A bent path is closed at its top node; only a one-branch path can be continued upward.' },
        ] },
        { t: 'figure', diagram: BENT, caption: 'The bent path 3 – 2 – 4 is recorded at node 2 (sum 9). Node 2 returns only its best branch, 2 + 4 = 6, so the root\'s best path is 1 + 6 = 7 through one branch, and the answer stays 9.' },
        { t: 'p', text: '**General recipe.** Write two definitions: "what can my parent use?" (a path, a set, a structure that is still **open** at the top) and "what is a complete answer whose top is here?" (closed). Return the first, record the second, and take the best recorded value at the end. The same shape solves longest univalue path (coding exercise 2), longest path with different adjacent characters (practice problem 3) and maximum sum BST (problem 4, where the "open" value is a tuple describing whether the subtree can still be extended into a larger BST).' },
        { t: 'figure', diagram: DEEP, caption: 'The diameter need not pass through the root: here the path 5 – 3 – 2 – 4 – 6 (4 edges) has its top at node 2 (ringed), while the longest path through the root, 1 – 2 – 3 – 5, has 3 edges.' },
      ],
    },
    {
      id: 'covering', title: 'Three states: covering a tree', label: 'essential',
      blocks: [
        { t: 'p', text: '**Minimum vertex cover.** Choose the fewest nodes so that every edge has at least one chosen end. Per node: $in(u)$ = smallest cover of $T(u)$ containing $u$; $out(u)$ = smallest containing no $u$. If $u$ is in, each child edge is already covered: $in(u) = 1 + Σ min(in(c), out(c))$. If $u$ is out, every child must be in to cover the edge $u – c$: $out(u) = Σ in(c)$. Answer $min(in(root), out(root))$. (Trees are bipartite, so by König\'s theorem this also equals the size of a maximum matching.)' },
        { t: 'p', text: '**Binary tree cameras** (practice problem 5) is harder because a camera covers its node, its parent **and** its children: coverage can arrive from above. Two states are not enough, since "no camera at $u$" splits into "covered by a child" and "not covered yet, my parent must fix it". Three states, for the best cost inside $T(u)$ given that everything below $u$ is covered:' },
        { t: 'table', head: ['state', 'meaning', 'cost'], rows: [
          ['$cam(u)$', 'camera at $u$', '$1 + Σ min(cam(c), covered(c), open(c))$: the camera covers each child, so a child may even be open'],
          ['$covered(u)$', 'no camera, but some child has one', '$Σ min(cam(c), covered(c))$, with at least one child forced to $cam$ (add the cheapest $cam(c) − min(cam(c), covered(c))$)'],
          ['$open(u)$', 'no camera, not covered: the parent must have one', '$Σ covered(c)$: children have no camera (else $u$ would be covered) and are not open (nobody else can cover them)'],
        ] },
        { t: 'p', text: 'An empty child is "covered, costs 0, cannot hold a camera": $(cam, covered, open) = (∞, 0, ∞)$. The root has no parent, so the answer is $min(cam(root), covered(root))$. The three states are **exhaustive** (a node either has a camera, or it does not and is or is not covered from below) and **disjoint**, which is what the proof needs.' },
        { t: 'callout', tone: 'tip', title: 'A greedy also works here, but needs a proof', blocks: [
          { t: 'p', text: 'Processing bottom-up and placing a camera at the **parent** of every uncovered leaf is optimal for cameras (exchange argument: some camera must cover that leaf; moving it to the parent covers a superset of what it covered at the leaf). Greedy arguments like this are fragile under small changes (weights on nodes break it immediately), while the DP adapts by changing a cost: in an interview, present the DP and mention the greedy.' },
        ] },
      ],
    },
    {
      id: 'general-trees', title: 'General trees, edge lists and the recursion limit', label: 'essential',
      blocks: [
        { t: 'p', text: 'Interview trees often arrive as `n` and an edge list `[[u, v], ...]` (undirected, $n − 1$ edges, connected) or as a parent array. **Rooting** them: pick node 0 as the root and run BFS (or DFS) from it; the node from which $v$ is discovered is its `parent[v]`, and the others in `adj[v]` are its children. Inside the DP, "the children of $u$" means `adj[u]` minus `parent[u]`.' },
        { t: 'p', text: '**The recursion limit.** A recursive post-order on a path of $n$ nodes is $n$ frames deep. Measured in CPython 3.13.5 with the default limit of 1000: a 997-node chain works, a 998-node chain raises `RecursionError` (one extra frame for the empty child, plus the caller). Trees with $n = 10⁵$ are routine in constraints, and a path is a tree. `sys.setrecursionlimit(10**6)` made a $10⁵$-node chain work here (0.16 s), but whether deep recursion survives depends on the Python version and platform (older versions overflow the C stack and crash the interpreter instead of raising), so do not rely on it.' },
        { t: 'callout', tone: 'proof', title: 'Reverse BFS order is a valid post-order for DP', blocks: [
          { t: 'p', text: 'BFS from the root appends each node after its parent (a node is discovered while its parent is being processed, and the parent was appended earlier). Reversing the list puts every node **before** its parent, i.e. after all its children. That is all the DP needs: when $u$ is processed, every child has its final value. It is not the DFS post-order sequence, and it does not have to be. Listing 3 uses this order for vertex cover with no recursion at all.' },
        ] },
        { t: 'p', text: '**Adjacency structure.** A tree with $n$ nodes has $n − 1$ edges, so adjacency lists have $2(n − 1)$ entries and every pass is $O(n)$. Avoid sets of children or repeated `list.remove`; store `parent` and skip it.' },
      ],
    },
    {
      id: 'rerooting', title: 'Rerooting: the answer for every root', label: 'essential',
      blocks: [
        { t: 'p', text: '**Problem.** For every node $v$ of an unweighted tree, compute $ans(v)$ = the sum of distances from $v$ to all other nodes. Running a BFS from each node costs $O(n²)$: measured 0.36 / 1.42 / 5.65 s for $n$ = 1000 / 2000 / 4000. Rerooting does it in two $O(n)$ passes (0.0012 / 0.002 / 0.0043 s on the same trees; $10⁵$ nodes in 0.19 s).' },
        { t: 'list', ordered: true, items: [
          '**Down pass** (post-order, rooted at 0). $size(u)$ = number of nodes in $T(u)$; $down(u)$ = sum of distances from $u$ to the nodes of $T(u)$. Each node of $T(c)$ is one edge farther from $u$ than from $c$, so $down(u) = Σ (down(c) + size(c))$ over children.',
          '**Root answer.** $ans(0) = down(0)$, since $T(0)$ is the whole tree.',
          '**Up pass** (pre-order: parents before children). For a child $c$ of $p$: $ans(c) = ans(p) − size(c) + (n − size(c))$.',
        ] },
        { t: 'callout', tone: 'proof', title: 'Why moving the root across one edge changes the sum by n − 2 · size(c)', blocks: [
          { t: 'p', text: 'Remove the edge $p – c$: the tree splits into $T(c)$ (with $size(c)$ nodes, measured with root 0) and the rest ($n − size(c)$ nodes). For a node $x$ in $T(c)$, the path from $p$ to $x$ goes through $c$, so $dist(c, x) = dist(p, x) − 1$. For a node $x$ outside $T(c)$, the path from $c$ to $x$ goes through $p$, so $dist(c, x) = dist(p, x) + 1$. Summing over all $x$: $ans(c) = ans(p) − size(c) + (n − size(c))$. Every term uses $size(c)$ from the **original** rooting, which is fine: the split along the edge $p – c$ is the same whichever root you start from. Pre-order guarantees $ans(p)$ is known before $ans(c)$; induction along the path from 0 gives every $ans(v)$.' },
        ] },
        { t: 'figure', diagram: SOD, caption: 'n = 6, rooted at 0. Sizes: T(2) = 4, T(1) = 1. down(0) = 8 = ans(0). ans(2) = 8 − 4 + 2 = 6, ans(1) = 8 − 1 + 5 = 12, ans(3) = ans(4) = ans(5) = 6 − 1 + 5 = 10.' },
        { t: 'p', text: '**The general pattern.** Rerooting works whenever (a) a node\'s answer is a combination of "what each neighbour\'s side contributes", and (b) you can compute the contribution of the **parent\'s side** of $c$, written $up(c)$, from $p$\'s information without $c$\'s own contribution. For sums this is subtraction. For **max** (the height of the tree when rooted at each node, used by minimum height trees, practice problem 6), you cannot subtract a maximum, so store the **top two** child values at each node: if $c$ provided the largest, use the second largest. That is the [Advanced] part of the technique; the mastery challenge applies the sum version to directed edges.' },
      ],
    },
    {
      id: 'tree-knapsack', title: 'Merging child tables: tree knapsack and the O(n²) bound', label: 'advanced',
      blocks: [
        { t: 'p', text: 'Sometimes the state needs a **count**: "the best total using exactly $j$ nodes of $T(u)$". Example: choose exactly $k$ nodes, closed under parent (a chosen node\'s parent is chosen, so the choice is a connected piece containing the root), maximizing total value. $dp(u)[j]$ = best with $j$ chosen nodes in $T(u)$, $u$ chosen when $j ≥ 1$. Children are merged one at a time like a [knapsack](#knapsack) over groups: $new[a + b] = max(cur[a] + dp(c)[b])$, where $a ≥ 1$ (the child can only be used if $u$ is chosen).' },
        { t: 'callout', tone: 'proof', title: 'Total merge cost is O(n²), not O(n³)', blocks: [
          { t: 'p', text: 'Bound each table by the actual size of what it covers: `cur` has length (nodes merged so far into $u$) + 1, and $dp(c)$ has length $size(c) + 1$. A merge then costs $O(s₁ · s₂)$ for the two parts\' sizes. Charge it to the pairs $(x, y)$ with $x$ in the already-merged part and $y$ in $T(c)$: there are $s₁ · s₂$ of them, and $u$ is their lowest common ancestor. Each pair of nodes has exactly one lowest common ancestor and is charged at one merge only, so the total is at most $n²$ pairs: $O(n²)$. With the length capped at $k + 1$ the same argument gives $O(n · k)$. Measured on random trees: 0.09 / 0.37 / 1.22 s for $n$ = 1000 / 2000 / 4000 with $k = n$ (about ×4 per doubling).' },
        ] },
        { t: 'code', lang: 'python', code: `def tree_knapsack(n, parent, value, k):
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
# 4`, caption: 'Root 0 with children 1 and 2; node 1 has children 3 (value 10) and 4. k = 3: {0, 1, 3} = 13. k = 2: {0, 2} = 4 beats {0, 1} = 3. Checked against all k-subsets on 3,000 random trees.' },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { diagram: ROB, caption: 'House robber III on 3; 4, 5; 1, 3, ·, 1. Each node returns (take, skip): leaves (1, 0), (3, 0), (1, 0); node 4 → (4, 4); node 5 → (5, 1); root → (8, 9). Answer 9. The dp-table visualizer (Stage 4) does not cover trees; these figures are static.' },
    { diagram: BENT, caption: 'Return vs record: node 2 records the bent path 3 – 2 – 4 but returns only one branch to its parent.' },
    { diagram: SOD, caption: 'Rerooting sums of distances: one post-order for sizes and down(0) = 8, then ans(child) = ans(parent) − size + (n − size) top-down: [8, 12, 6, 10, 10, 10].' },
  ],

  // F — code
  code: [
    {
      id: 'rob-pair', title: 'House robber III: return a pair per node',
      code: `class TreeNode:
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
# 7 9 7`,
      walkthrough: [
        { lines: [6, 8], text: 'Post-order helper. The empty tree contributes nothing in either state, so `(0, 0)` makes leaves need no special case.' },
        { lines: [9, 10], text: 'Children first: their pairs are complete before the node uses them.' },
        { lines: [11, 12], text: 'The two transitions. Taking the node forbids taking either child (use their `skip`); skipping it leaves each child free (use the better of its two values).' },
        { lines: [14, 14], text: 'The root may be taken or not.' },
        { lines: [16, 20], text: 'Tree `t3` is the predict question: alternating levels give 6, the DP finds 3 + 4 = 7.' },
      ],
      tests: [
        { input: 'rob(None)', expected: '0' },
        { input: 'rob(TreeNode(5))', expected: '5' },
        { input: 'rob(TreeNode(1, TreeNode(10), TreeNode(10)))', expected: '20' },
      ],
    },
    {
      id: 'return-record', title: 'Diameter and maximum path sum: return one thing, record another',
      code: `class TreeNode:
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
# 2 3 9`,
      walkthrough: [
        { lines: [7, 13], text: 'Height in edges: an empty child is −1, so a leaf returns 0 and records $−1 + −1 + 2 = 0$. The path whose highest node is `node` uses both branches: $a + b + 2$ edges.' },
        { lines: [19, 26], text: 'Same shape with sums. A branch with negative gain is replaced by 0 (do not extend into it). The record uses both branches, the return only the better one.' },
        { lines: [30, 35], text: 'The bug: returning "the best path in my subtree", which may be bent, lets the parent add an edge to a node that already has two path neighbours.' },
        { lines: [38, 40], text: 'Root 1, child 2 with children 3 and 4: the true diameter is 2 (3 – 2 – 4 or 3 – 2 – 1), the wrong version returns 3.' },
      ],
      tests: [
        { input: 'diameter(None), diameter(TreeNode(7))', expected: '(0, 0)' },
        { input: 'max_path_sum(TreeNode(-3))', expected: '-3' },
        { input: 'max_path_sum(TreeNode(-10, TreeNode(9), TreeNode(20, TreeNode(15), TreeNode(7))))', expected: '42' },
        { input: 'diameter(TreeNode(1, TreeNode(2, TreeNode(3, TreeNode(5)), TreeNode(4, TreeNode(6)))))', expected: '4' },
      ],
    },
    {
      id: 'cover-iterative', title: 'Minimum vertex cover of a general tree, without recursion',
      code: `from collections import deque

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
# 50000`,
      walkthrough: [
        { lines: [8, 19], text: 'Root the tree at 0 by BFS. `order` lists parents before children; `parent` lets each node find the one neighbour that is not its child.' },
        { lines: [20, 21], text: 'Start each node with its own contribution (1 if taken, 0 if not); children add to these as they finish.' },
        { lines: [22, 26], text: 'Reverse BFS order: when `u` is reached, all its children have already pushed their values into it, so `take[u]` and `skip[u]` are final, and `u` pushes into its parent. This is the "push" form of the same recurrence.' },
        { lines: [29, 32], text: 'A star with a tail needs {0, 3}. A path of $10⁵$ nodes needs every second node: 50,000, with no recursion depth issue.' },
      ],
      tests: [
        { input: 'min_vertex_cover(1, [])', expected: '0' },
        { input: 'min_vertex_cover(2, [[0, 1]])', expected: '1' },
        { input: 'min_vertex_cover(7, [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [2, 6]])', expected: '2' },
      ],
    },
    {
      id: 'reroot', title: 'Rerooting: sum of distances from every node',
      code: `def sum_of_distances(n, edges):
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
# [8, 12, 6, 10, 10, 10]`,
      walkthrough: [
        { lines: [6, 14], text: 'Root at 0. Iterating over `order` while appending to it is a BFS without a deque: each node is read once, after its parent.' },
        { lines: [15, 20], text: 'Pass 1 (post-order): subtree sizes and $down(u)$, the sum of distances from $u$ into its own subtree. $down(p) = Σ (down(c) + size(c))$.' },
        { lines: [21, 24], text: 'Pass 2 (pre-order): moving the root from $p$ to $c$ brings the $size(c)$ nodes of $T(c)$ one step closer and pushes the other $n − size(c)$ one step farther.' },
      ],
      tests: [
        { input: 'sum_of_distances(1, [])', expected: '[0]' },
        { input: 'sum_of_distances(2, [[1, 0]])', expected: '[1, 1]' },
        { input: 'sum_of_distances(4, [[0, 1], [1, 2], [2, 3]])', expected: '[6, 4, 4, 6]' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'tree DP with an O(1)-size state', worst: '$Θ(n)$', space: '$O(h)$ recursive, $O(n)$ iterative', why: 'One combine per node, costing $O(deg(u))$; $Σ deg = 2(n − 1)$. The recursion holds one frame per level; the iterative version stores the order list.' },
      { operation: 'state of size t per node', worst: '$Θ(n · t)$ (or $n · t²$ if each transition scans all states)', space: '$O(n · t)$', why: 'Each edge combines two $t$-tuples.' },
      { operation: 'house robber III, naive grandchildren recursion', worst: 'exponential on a path', space: '$O(h)$', why: 'Each node is recomputed from its parent and its grandparent: Fibonacci-like growth. Measured 7,049,153 calls on a 30-node path vs 61 with the pair.' },
      { operation: 'answer for every root, BFS from each node', worst: '$Θ(n²)$', space: '$O(n)$', why: '$n$ traversals of $O(n)$. Measured 0.36 / 1.42 / 5.65 s for $n$ = 1000 / 2000 / 4000.' },
      { operation: 'rerooting (two passes)', worst: '$Θ(n)$', space: '$O(n)$', why: 'One post-order and one pre-order, $O(1)$ per edge each. Measured 0.0012 / 0.002 / 0.0043 s on the same trees, 0.19 s at $n = 10⁵$.' },
      { operation: 'tree knapsack (merge child tables) [Advanced]', worst: '$O(n²)$, or $O(n · k)$ with a cap $k$', space: '$O(n · k)$', why: 'Each merge costs (merged size) × (child size); each pair of nodes is charged once, at its LCA. Measured ×4 per doubling of $n$.' },
    ],
    notes: [
      { t: 'p', text: '**Best and worst case coincide** for these DPs: every node is visited once whatever the shape. What depends on the shape is the **stack depth** $h$: $O(log n)$ for balanced trees, $n − 1$ for a path. Recursive code is therefore $O(n)$ in time but can fail on depth alone (998-node chain in CPython\'s default limit), which is why the general-tree listings are iterative.' },
      { t: 'p', text: '**Theory against practice.** Rerooting and the brute force differ by a factor of $n$ in theory; the measurement shows a factor of about 1,300 at $n = 4000$, close to $n/3$, because each BFS step does more Python work than each rerooting step.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'House robber III, node by node', level: 'beginner',
      problem: [{ t: 'p', text: 'Tree 3; 4, 5; 1, 3, ·, 1 (level order). Compute (take, skip) for every node and the answer.' }],
      steps: [
        { text: 'Leaves 1, 3 and 1 (under 5): take = their value, skip = 0 → (1, 0), (3, 0), (1, 0).', state: BT([3, [4, 1, 3], [5, null, 1]], [2, 3, 5]) },
        { text: 'Node 4: take = 4 + skip(1) + skip(3) = 4; skip = max(1, 0) + max(3, 0) = 4 → (4, 4). Node 5 (one child): take = 5 + 0 = 5; skip = max(1, 0) = 1 → (5, 1).', state: BT([3, [4, 1, 3], [5, null, 1]], [1, 4]) },
        { text: 'Root 3: take = 3 + skip(4) + skip(5) = 3 + 4 + 1 = 8; skip = max(4, 4) + max(5, 1) = 9.', state: BT([3, [4, 1, 3], [5, null, 1]], [0]) },
        { text: 'Answer max(8, 9) = 9: nodes 4 and 5. Note node 4 is a tie: (4, 4) means "taking 4 alone" and "taking its two children" are equally good below it.' },
      ],
      takeaway: 'Each node needs only two facts from each child: the best with the child taken and the best without.',
    },
    {
      title: 'Return vs record on the fork', level: 'easy',
      problem: [{ t: 'p', text: 'Tree: root 1, left child 2, and 2 has children 3 and 4. Trace `max_path_sum` (listing 2) and the wrong version that returns the recorded value.' }],
      steps: [
        { text: 'Leaves 3 and 4: gains 0 from empty children. Record 3 and 4; return 3 and 4.', state: BT([1, [2, 3, 4]], [2, 3]) },
        { text: 'Node 2: a = 3, b = 4. Record 2 + 3 + 4 = 9 (bent path 3 – 2 – 4). Return 2 + max(3, 4) = 6 (path 2 – 4, still open upward).', state: BT([1, [2, 3, 4]], [1]) },
        { text: 'Root 1: a = 6, b = 0. Record 1 + 6 = 7. Best recorded overall: **9**.' },
        { text: 'Wrong version: node 2 returns 9, the root records 1 + 9 = **10**, which would need node 2 to have three path neighbours (1, 3, 4). Not a path.' },
      ],
      takeaway: 'Return what the parent can extend (open at the top); record what is complete (closed at the top).',
    },
    {
      title: 'Cameras with three states', level: 'medium',
      problem: [{ t: 'p', text: 'Binary tree: a path of four nodes going left, A → B → C → D (D is a leaf). Find the fewest cameras with the (cam, covered, open) DP.' }],
      steps: [
        { text: 'Empty child: (∞, 0, ∞). Leaf D: cam = 1 + 0 + 0 = 1; covered needs some child with a camera: impossible, ∞; open = covered(∅) + covered(∅) = 0 → (1, ∞, 0).' },
        { text: 'C: cam = 1 + min(1, ∞, 0) + 0 = 1; covered = min(cam(D), covered(D)) with D forced to cam = 1; open = covered(D) = ∞ → (1, 1, ∞).' },
        { text: 'B: cam = 1 + min(1, 1, ∞) = 2; covered: its only child C must hold the camera, cam(C) = 1 → 1; open = covered(C) = 1 → (2, 1, 1).' },
        { text: 'A (root): cam = 1 + min(2, 1, 1) = 2; covered = cam(B) = 2; open = covered(B) = 1, but the root has no parent, so open is not allowed. Answer min(2, 2) = **2** (for example cameras at C and A).' },
      ],
      takeaway: 'The "open" state is a promise that the parent will place a camera; the root cannot make that promise.',
    },
    {
      title: 'Rerooting the sum of distances', level: 'hard',
      problem: [{ t: 'p', text: 'n = 6, edges 0–1, 0–2, 2–3, 2–4, 2–5. Compute the sum of distances from every node in two passes.' }],
      steps: [
        { text: 'Root at 0. Pass 1: leaves 1, 3, 4, 5 have size 1, down 0. Node 2: size 4, down = 3 × (0 + 1) = 3. Node 0: size 6, down = (0 + 1) + (3 + 4) = 8.', state: SOD },
        { text: '$ans(0) = 8$: distances 1, 1, 2, 2, 2 to nodes 1…5.' },
        { text: 'Pass 2: $ans(1) = 8 − 1 + 5 = 12$; $ans(2) = 8 − 4 + 2 = 6$.' },
        { text: '$ans(3) = ans(2) − 1 + 5 = 10$, the same for 4 and 5. Result `[8, 12, 6, 10, 10, 10]`. Check node 3 directly: 1 (to 2) + 2 (to 0) + 3 (to 1) + 2 + 2 (to 4, 5) = 10.' },
      ],
      takeaway: 'Compute everything for one root, then move the root across one edge at a time, fixing only what that move changes.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Returning the globally recorded value', blocks: [
      { t: 'p', text: 'A bent path cannot be extended upward. Returning it gave diameter 3 instead of 2 and path sum 10 instead of 9 on root 1 → 2 → {3, 4}. Write down separately what the parent can use and what counts as an answer.' },
    ] },
    { kind: 'mistake', title: 'One number per node, patched with grandchildren', blocks: [
      { t: 'p', text: '"Take me plus my grandchildren\'s best" is correct but recomputes subtrees without a memo (7,049,153 calls on a 30-node path). Return a tuple instead; the DP becomes linear.' },
    ] },
    { kind: 'edge-case', title: 'Empty child, single node, negative values', blocks: [
      { t: 'p', text: 'Choose the empty-tree value so that leaves need no special case: (0, 0) for robbing, −1 for height in edges, 0 for path gains, (∞, 0, ∞) for cameras. For maximum path sum the answer must be initialized to $−∞$, not 0: a single node −3 has answer −3, and a path must contain at least one node.' },
    ] },
    { kind: 'edge-case', title: 'Deep trees and the recursion limit', blocks: [
      { t: 'p', text: 'A path is a tree. Recursive post-order failed on a 998-node chain with the default limit. For $n$ up to $10⁵$ use an explicit order (reverse BFS) or an explicit stack; raising the limit is version- and platform-dependent.' },
    ] },
    { kind: 'mistake', title: 'Treating the parent as a child in an undirected tree', blocks: [
      { t: 'p', text: 'In an edge-list tree, `adj[u]` contains the parent. Forgetting to skip it makes the recursion bounce between two nodes forever (or double-counts in the iterative version). Store `parent[u]` and skip it, or use a `seen` array.' },
    ] },
    { kind: 'misconception', title: '"The diameter passes through the root"', blocks: [
      { t: 'p', text: 'Tree 1 → 2, 2 → {3, 4}, 3 → 5, 4 → 6: the longest path through the root has 3 edges, the diameter (5 – 3 – 2 – 4 – 6) has 4. Record the best bent path at **every** node.' },
    ] },
    { kind: 'mistake', title: 'Rerooting with stale or wrong-direction sizes', blocks: [
      { t: 'p', text: 'The update $ans(c) = ans(p) − size(c) + (n − size(c))$ needs $ans(p)$ **already rerooted**, so the second pass must go parents before children (BFS order, not reversed). For max-type answers, subtracting is impossible: keep the top two child values.' },
    ] },
    { kind: 'interview-pitfall', title: 'Not saying the state out loud', blocks: [
      { t: 'p', text: 'Before coding, state per node: "I return (best with this node taken, best without)" or "I return the longest downward path and record the longest bent one". Interviewers grade the state; the code follows from it in a few lines.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'dp-tree', note: 'One small tuple per node, computed in post-order from the children; return the open value, record the closed one; reroot for "every node as root".' },
    { pattern: 'tree-traversal', note: 'Post-order is the evaluation order; reverse BFS order is an iterative substitute; the up pass of rerooting is a pre-order.' },
    { pattern: 'dp-state-machine', note: 'House robber III keeps the two modes (taken / skipped) of the linear robber at every node; cameras add a third mode.' },
    { pattern: 'knapsack', note: 'Tree knapsack merges child tables like group knapsack, with the $O(n²)$ pair-charging bound.' },
    { pattern: 'bfs', note: 'Rooting an edge-list tree and obtaining a parents-first order is one BFS.' },
  ],

  // K — problems
  problems: [
    {
      id: 'tree-dp/house-robber-iii', title: 'House robber III', level: 'beginner', patterns: ['dp-tree'],
      statement: [{ t: 'p', text: 'Every node of a binary tree holds a non-negative amount. A thief may rob any set of nodes, except that robbing two nodes joined by an edge (a parent and its child) triggers the alarm. Return the maximum amount.' }],
      examples: [
        { input: 'root = [3, 2, 3, None, 3, None, 1]', output: '7', explanation: '3 + 3 + 1.' },
        { input: 'root = [3, 4, 5, 1, 3, None, 1]', output: '9', explanation: '4 + 5.' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁴$', '$0 ≤$ `node.val` $≤ 10⁴$'],
      hints: [
        'For each node, what do you need to know about its children to decide?',
        'Return two numbers: the best for the subtree if this node is robbed, and if it is not.',
        '$take = val + skip(left) + skip(right)$, $skip = max(left pair) + max(right pair)$.',
      ],
      bruteForce: {
        idea: 'One number per node: rob the node plus the best of its grandchildren, or the best of its children. Correct, but recomputes subtrees (exponential without a memo).',
        code: `${TREE}
def rob(root):
    if root is None:
        return 0
    take = root.val
    if root.left:
        take += rob(root.left.left) + rob(root.left.right)
    if root.right:
        take += rob(root.right.left) + rob(root.right.right)
    return max(take, rob(root.left) + rob(root.right))`,
        time: 'exponential on a path (Fibonacci growth)', space: '$O(h)$',
      },
      optimized: {
        idea: 'Return (take, skip) per node in post-order.',
        code: `${TREE}
def rob(root):
    def go(node):
        if node is None:
            return 0, 0
        lt, ls = go(node.left)
        rt, rs = go(node.right)
        return node.val + ls + rs, max(lt, ls) + max(rt, rs)
    return max(go(root))`,
        time: '$O(n)$', space: '$O(h)$',
      },
      whyItWorks: [
        { t: 'p', text: 'The only constraint between a node\'s subtree and the rest is the edge to its parent, so a choice inside $T(u)$ is characterized, for the outside, by whether $u$ is taken. If $u$ is taken, its children cannot be: the best is $val(u) + Σ skip(c)$; if not, each child subtree is independent: $Σ max(take(c), skip(c))$. Disjoint subtrees make the sums valid, and any combination of optimal child choices of the right kind is a valid choice (the deep dive proves both directions). Each node is computed once: $O(n)$.' },
      ],
      tests: [
        { input: 'rob(build([3, 2, 3, None, 3, None, 1]))', expected: '7' },
        { input: 'rob(build([3, 4, 5, 1, 3, None, 1]))', expected: '9' },
        { input: 'rob(build([2, 1, 3, None, 4]))', expected: '7' },
        { input: 'rob(build([0]))', expected: '0' },
        { input: 'rob(build([4, 1, None, 2, None, 3]))', expected: '7' },
      ],
    },
    {
      id: 'tree-dp/distribute-coins', title: 'Distribute coins in a binary tree', level: 'easy', patterns: ['dp-tree'],
      statement: [{ t: 'p', text: 'A binary tree has $n$ nodes and $n$ coins in total; `node.val` is the number of coins at that node. In one move you may move one coin between two adjacent nodes (parent and child, either direction). Return the minimum number of moves so that every node has exactly one coin.' }],
      examples: [
        { input: 'root = [3, 0, 0]', output: '2', explanation: 'One coin to each child.' },
        { input: 'root = [0, 3, 0]', output: '3', explanation: 'Two coins go up from the left child; one of them continues to the right child.' },
      ],
      constraints: ['$1 ≤ n ≤ 100$', '$0 ≤$ `node.val` $≤ n$, $Σ$ `node.val` $= n$'],
      hints: [
        'Look at one edge between a node $u$ and its parent. How many coins **must** cross it?',
        'The subtree $T(u)$ has $size(u)$ nodes and $coins(u)$ coins. Its excess $coins(u) − size(u)$ must cross the edge (up if positive, down if negative).',
        'Return the excess from each child; add $|excess|$ of every child to the answer.',
      ],
      bruteForce: {
        idea: 'BFS over coin distributions: a state is the tuple of coin counts, a move shifts one coin along an edge. Exponential, only for tiny trees.',
        code: `${TREE}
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
                        queue.append(t)`,
        time: 'exponential in $n$', space: 'exponential',
      },
      optimized: {
        idea: 'Post-order returns the excess of each subtree; each edge contributes |excess| moves.',
        code: `${TREE}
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
    return moves`,
        time: '$O(n)$', space: '$O(h)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Lower bound.** Cut the edge between $u$ and its parent. At the end $T(u)$ holds exactly $size(u)$ coins; now it holds $coins(u)$. Each move changes the count inside $T(u)$ by at most one, and only moves across this edge change it at all, so at least $|coins(u) − size(u)|$ moves cross this edge. Different edges need different moves, so the answer is at least $Σ |excess|$ over all non-root nodes. **Achievable.** Give every edge its required flow: $|excess|$ coins in the direction of the excess. Then every node has (remaining outflow) − (remaining inflow) = coins − 1. While some flow remains, follow remaining edges backwards from any of them; the tree has no cycles, so this stops at a node $x$ with remaining outflow but no remaining inflow. Its outflow equals coins − 1 > 0, so $x$ has a coin: move one along an outgoing edge. The equation stays true at both ends, and the remaining flow drops by exactly 1. So exactly $Σ |excess|$ moves suffice. The function returns $excess(u) = val(u) + excess(left) + excess(right) − 1$, which equals $coins(u) − size(u)$ by induction.' },
      ],
      tests: [
        { input: 'distribute_coins(build([3, 0, 0]))', expected: '2' },
        { input: 'distribute_coins(build([0, 3, 0]))', expected: '3' },
        { input: 'distribute_coins(build([1]))', expected: '0' },
        { input: 'distribute_coins(build([1, 0, 2]))', expected: '2' },
        { input: 'distribute_coins(build([0, 0, None, 3]))', expected: '3' },
      ],
    },
    {
      id: 'tree-dp/different-adjacent', title: 'Longest path with different adjacent characters', level: 'medium', patterns: ['dp-tree'],
      statement: [{ t: 'p', text: 'A tree with $n$ nodes is given as a parent array: `parent[0] = -1` (node 0 is the root) and `parent[i]` is the parent of $i$. Node $i$ carries the character `s[i]`. Return the number of **nodes** on the longest path in which no two adjacent nodes carry the same character.' }],
      examples: [
        { input: 'parent = [-1, 0, 0, 1, 1, 2], s = "abacbe"', output: '3', explanation: 'For example 3 – 1 – 0 (c, b, a).' },
        { input: 'parent = [-1, 0, 0, 0], s = "aabc"', output: '3', explanation: '2 – 0 – 3.' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁵$', '`s` has lowercase letters', 'the tree can be a path of length $10⁵$'],
      hints: [
        'This is the diameter with a filter: an edge may be used only if its two characters differ.',
        'Return the longest valid downward chain starting at $u$ (in nodes); record $1 +$ the two longest valid child chains.',
        'The tree can be $10⁵$ deep: process nodes in reverse BFS order.',
      ],
      bruteForce: {
        idea: 'From every node, walk the tree along valid edges and keep the longest walk (paths in a tree are unique).',
        code: `def longest_path(parent, s):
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
    return best`,
        time: '$O(n²)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Diameter-style tree DP: keep the top two valid child chains at each node, in reverse BFS order.',
        code: `def longest_path(parent, s):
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
    return best`,
        time: '$O(n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Every valid path has a unique highest node $u$; below $u$ it consists of at most two downward chains into different children, each starting with a valid edge $u – c$ (different characters). So the longest valid path with top $u$ has $1 + top1 + top2$ nodes, where $top1, top2$ are the two largest values of $chain(c)$ over children with $s[c] ≠ s[u]$ (0 if missing). $chain(u) = 1 + top1$ by the same argument for downward chains. Reverse BFS order computes every child before its parent. Each edge is examined once: $O(n)$.' },
      ],
      tests: [
        { input: 'longest_path([-1, 0, 0, 1, 1, 2], "abacbe")', expected: '3' },
        { input: 'longest_path([-1, 0, 0, 0], "aabc")', expected: '3' },
        { input: 'longest_path([-1], "z")', expected: '1' },
        { input: 'longest_path([-1, 0, 1, 2], "aaaa")', expected: '1' },
        { input: 'longest_path([-1, 0, 1, 2], "abab")', expected: '4' },
      ],
    },
    {
      id: 'tree-dp/max-sum-bst', title: 'Maximum sum BST in a binary tree', level: 'medium', patterns: ['dp-tree', 'bst'],
      statement: [{ t: 'p', text: 'Given a binary tree (not necessarily a BST), return the maximum sum of keys of any **subtree** (a node and all its descendants) that is a binary search tree (left keys < node < right keys, strictly). The empty tree is a BST with sum 0, so the answer is at least 0.' }],
      examples: [
        { input: 'root = [1, 4, 3, 2, 4, 2, 5, None, None, None, None, None, None, 4, 6]', output: '20', explanation: 'The subtree at 3: 2, 3, 4, 5, 6.' },
        { input: 'root = [-4, -2, -5]', output: '0' },
      ],
      constraints: ['$1 ≤ n ≤ 4 × 10⁴$', '$−4 × 10⁴ ≤$ key $≤ 4 × 10⁴$'],
      hints: [
        'Checking each subtree separately costs $O(n)$ per node: $O(n²)$.',
        'To know whether $T(u)$ is a BST you need, from each child: is it a BST, its minimum, its maximum.',
        'Return (is_bst, lo, hi, total); record the total whenever the subtree is a BST. Use $lo = +∞$, $hi = −∞$ for the empty tree.',
      ],
      bruteForce: {
        idea: 'For every node, collect the inorder keys of its subtree; it is a BST iff they are strictly increasing.',
        code: `${TREE}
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
    return best`,
        time: '$O(n²)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Post-order returning (is_bst, min, max, sum); record the sum of every BST subtree.',
        code: `${TREE}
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
    return best`,
        time: '$O(n)$', space: '$O(h)$',
      },
      whyItWorks: [
        { t: 'p', text: '$T(u)$ is a BST iff both child subtrees are BSTs, every key on the left is $< val(u)$ (i.e. the left maximum is), and every key on the right is $> val(u)$ (the right minimum is). So the tuple (is_bst, min, max, sum) of each child is exactly what the parent needs: it passes the future test, because a parent never needs any other fact about a child subtree. The empty-tree values $min = +∞$, $max = −∞$ make the comparisons succeed automatically. Once a subtree is not a BST, no ancestor\'s subtree can be one (it contains this subtree), so the other fields are irrelevant. The answer is the best recorded sum, at least 0 for the empty tree.' },
      ],
      tests: [
        { input: 'max_sum_bst(build([1, 4, 3, 2, 4, 2, 5, None, None, None, None, None, None, 4, 6]))', expected: '20' },
        { input: 'max_sum_bst(build([4, 3, None, 1, 2]))', expected: '2' },
        { input: 'max_sum_bst(build([-4, -2, -5]))', expected: '0' },
        { input: 'max_sum_bst(build([2, 1, 3]))', expected: '6' },
        { input: 'max_sum_bst(build([5, 4, 8, 3, None, 6, 3]))', expected: '7' },
      ],
    },
    {
      id: 'tree-dp/cameras', title: 'Binary tree cameras', level: 'hard', patterns: ['dp-tree'],
      statement: [{ t: 'p', text: 'You install cameras on nodes of a binary tree. A camera monitors its own node, its parent and its children. Return the minimum number of cameras needed to monitor every node.' }],
      examples: [
        { input: 'root = [0, 0, None, 0, 0]', output: '1', explanation: 'One camera on the middle node.' },
        { input: 'root = [0, 0, None, 0, None, 0, None, None, 0]', output: '2' },
      ],
      constraints: ['$1 ≤ n ≤ 1000$', 'values are all 0'],
      hints: [
        'Two states (camera / no camera) are not enough: a node without a camera may still need its parent to cover it.',
        'States: camera here; no camera but covered by a child; no camera and not covered (the parent must have one).',
        'Empty child = (∞, 0, ∞). Answer = min(cam(root), covered(root)): the root has no parent to rely on.',
      ],
      bruteForce: {
        idea: 'Try camera sets in increasing size; return the first size whose set monitors every node.',
        code: `${TREE}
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
                return k`,
        time: '$O(2ⁿ · n)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Three states per node in post-order: (camera, covered without camera, open).',
        code: `${TREE}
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
    return min(cam, covered)`,
        time: '$O(n)$', space: '$O(h)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Consider any placement in which every node of $T(u)$ except possibly $u$ is monitored. Exactly one case holds: $u$ has a camera; $u$ has none but some child has one; $u$ has none and no child has one (then $u$ is unmonitored inside $T(u)$ and needs its parent). **cam:** the camera monitors both children, so each child subtree may be in any of its three states. **covered:** no camera at $u$, so a child in the open state would stay unmonitored (its other neighbours are inside its own subtree and have no camera covering it, by definition of open): each child is cam or covered, at least one cam; the cheapest way is each child\'s best of the two plus the smallest extra cost to switch one child to cam. **open:** no child has a camera, and the children cannot rely on $u$, so both are covered. An empty child behaves like "covered at cost 0, no camera possible". At the root, open is forbidden. The minimum over allowed states is optimal by induction.' },
      ],
      tests: [
        { input: 'min_camera_cover(build([0, 0, None, 0, 0]))', expected: '1' },
        { input: 'min_camera_cover(build([0, 0, None, 0, None, 0, None, None, 0]))', expected: '2' },
        { input: 'min_camera_cover(build([0]))', expected: '1' },
        { input: 'min_camera_cover(build([0, 0, 0]))', expected: '1' },
        { input: 'min_camera_cover(build([0, 0, 0, 0, 0, 0, 0]))', expected: '2' },
      ],
    },
    {
      id: 'tree-dp/min-height-trees', title: 'Minimum height trees (rerooting with a maximum)', level: 'interview', patterns: ['dp-tree', 'bfs'],
      statement: [
        { t: 'p', text: 'A tree with $n$ nodes is given by `edges`. Rooting it at node $r$ gives a tree of some height (in edges). Return all roots that give the minimum height, in increasing order.' },
        { t: 'p', text: 'Solve it with rerooting: compute, for every node, its height as a root (its eccentricity) in $O(n)$, and explain why subtraction does not work for a maximum.' },
      ],
      examples: [
        { input: 'n = 4, edges = [[1, 0], [1, 2], [1, 3]]', output: '[1]' },
        { input: 'n = 6, edges = [[3, 0], [3, 1], [3, 2], [3, 4], [5, 4]]', output: '[3, 4]' },
      ],
      constraints: ['$1 ≤ n ≤ 2 × 10⁴$', 'the edges form a tree'],
      hints: [
        'A BFS from every node gives each height in $O(n)$: $O(n²)$ total.',
        'Root at 0. $down(u)$ = height of $T(u)$. The height with root $v$ is the max of $down$ over $v$\'s children and $up(v)$, the longest path that leaves $v$ through its parent.',
        '$up(c) = 1 + max(up(p), 1 + down of $p$\'s best other child)$: keep the top two $1 + down(c)$ values at each node.',
      ],
      bruteForce: {
        idea: 'BFS from every node; its height is the largest distance.',
        code: `from collections import deque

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
    return [v for v in range(n) if heights[v] == low]`,
        time: '$O(n²)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Rerooting with the top two child heights: one post-order for $down$, one pre-order for $up$.',
        code: `def find_min_height_trees(n, edges):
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
    return [v for v in range(n) if height[v] == low]`,
        time: '$O(n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'With root $v$, the height is the longest path starting at $v$. Its first edge goes either to a child $c$ (length $1 + down(c)$, the best is $best1(v)$) or to the parent $p$ (length $up(v)$). **Up values.** A path leaving $c$ through $p$ takes the edge $c – p$ and then either continues through $p$\'s parent ($up(p)$) or descends into a child of $p$ **other than $c$**: $up(c) = 1 + max(up(p), max over c′ ≠ c of 1 + down(c′))$, and $up(root) = 0$. **Why top two.** A sum can remove $c$\'s share by subtraction, a maximum cannot: if $c$ is the child giving $best1(p)$, the max without it is $best2(p)$; otherwise it is $best1(p)$. Both are kept in the post-order pass. Pre-order computes $up(p)$ before $up(c)$. Every node is handled $O(1)$ times per incident edge: $O(n)$. (The known alternative peels leaves layer by layer; the centres of the tree remain.)' },
      ],
      tests: [
        { input: 'find_min_height_trees(4, [[1, 0], [1, 2], [1, 3]])', expected: '[1]' },
        { input: 'find_min_height_trees(6, [[3, 0], [3, 1], [3, 2], [3, 4], [5, 4]])', expected: '[3, 4]' },
        { input: 'find_min_height_trees(1, [])', expected: '[0]' },
        { input: 'find_min_height_trees(2, [[0, 1]])', expected: '[0, 1]' },
        { input: 'find_min_height_trees(5, [[0, 1], [1, 2], [2, 3], [3, 4]])', expected: '[2]' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'mcq', id: 'kc-order', prompt: [{ t: 'p', text: 'Why is post-order the evaluation order of a tree DP?' }], options: [
        { text: 'Each node\'s value is computed from its children\'s values, so children must be finished first', correct: true, why: 'Post-order (or reverse BFS order) is a topological order of the child → parent dependencies.' },
        { text: 'Post-order uses less memory than preorder', correct: false, why: 'Both use $O(h)$ stack recursively; memory is not the reason.' },
        { text: 'It visits nodes in sorted order', correct: false, why: 'That is inorder on a BST.' },
        { text: 'Any order works because subtrees are disjoint', correct: false, why: 'Disjointness makes sums valid, but a parent still needs its children\'s finished values.' },
      ] },
      { type: 'short', id: 'kc-pair', prompt: [{ t: 'p', text: 'House robber III: the two children of a node return (take, skip) = (6, 5) and (2, 7). The node\'s value is 10. What is its `skip` value?' }], accept: ['13'], why: '$skip = max(6, 5) + max(2, 7) = 6 + 7 = 13$. (Its take would be $10 + 5 + 7 = 22$.)' },
      { type: 'truefalse', id: 'kc-return', prompt: [{ t: 'p', text: 'In the diameter DP, each node should return the longest path found anywhere in its subtree.' }], answer: false, why: 'That path may bend at a lower node, and the parent cannot extend a bent path. Return the longest downward path; record bent paths separately (counterexample: 3 instead of 2).' },
      { type: 'short', id: 'kc-reroot', prompt: [{ t: 'p', text: 'A tree has $n = 10$ nodes. With node $p$ as root the sum of distances is 25; the child $c$ of $p$ has a subtree of 3 nodes (rooted at 0). What is the sum of distances from $c$?' }], accept: ['29'], why: '$ans(c) = 25 − 3 + (10 − 3) = 29$: three nodes get closer, seven get farther.' },
    ],
    mcqs: [
      { type: 'mcq', id: 'mcq-levels', prompt: [{ t: 'p', text: 'For house robber III, a candidate solution sums the values on each level and takes the better of "even levels" and "odd levels". On root 2, children 1 and 3, and 4 as the right child of 1, what happens?' }], options: [
        { text: 'It returns 6, but 3 + 4 = 7 is valid', correct: true, why: 'Non-adjacent nodes can be on consecutive levels when they are in different branches.' },
        { text: 'It returns the correct 7', correct: false, why: 'Even levels give 2 + 4 = 6, odd levels 1 + 3 = 4.' },
        { text: 'It returns 10', correct: false, why: 'It never takes all nodes.' },
        { text: 'It is correct on every tree but slow', correct: false, why: 'It is fast and wrong.' },
      ] },
      { type: 'mcq', id: 'mcq-camera-states', prompt: [{ t: 'p', text: 'Why does binary tree cameras need three states rather than two (camera / no camera)?' }], options: [
        { text: '"No camera" splits into "covered by a child" and "not covered, the parent must place one", and these constrain the parent differently', correct: true, why: 'An open child forces its parent to take a camera; a covered child does not.' },
        { text: 'Because each node has up to two children', correct: false, why: 'The number of states is about what the parent must know, not the number of children.' },
        { text: 'To count leaves separately', correct: false, why: 'Leaves are handled by the empty-child values.' },
        { text: 'Two states suffice; the third is an optimization', correct: false, why: 'With two states the parent cannot tell whether it must cover a child.' },
      ] },
      { type: 'complexity', id: 'cx-reroot', prompt: [{ t: 'p', text: 'Sum of distances from every node of an $n$-node tree with rerooting. Time?' }], options: [
        { text: '$O(n)$', correct: true, why: 'One post-order for sizes and the root\'s sum, one pre-order applying $ans(c) = ans(p) − size(c) + n − size(c)$.' },
        { text: '$O(n log n)$', correct: false, why: 'No sorting or halving is involved.' },
        { text: '$O(n²)$', correct: false, why: 'That is a BFS from every node (measured 5.65 s at $n = 4000$ vs 0.0043 s).' },
        { text: '$O(n · h)$', correct: false, why: 'Each node is updated once from its parent, not by walking to the root.' },
      ] },
      { type: 'trace', id: 'trace-pair', prompt: [{ t: 'p', text: 'What does this print?' }], code: `def go(t):
    if t is None:
        return 0, 0
    val, left, right = t
    lt, ls = go(left)
    rt, rs = go(right)
    return val + ls + rs, max(lt, ls) + max(rt, rs)

tree = (1, (5, (2, None, None), None), (1, None, (6, None, None)))
print(go(tree))`, answer: '(9, 11)', why: 'Leaf 2 → (2, 0); node 5 → (5, 2); leaf 6 → (6, 0); right node 1 → (1, 6). Root: take = 1 + 2 + 6 = 9, skip = max(5, 2) + max(1, 6) = 11.' },
      { type: 'mcq', id: 'mcq-deep', prompt: [{ t: 'p', text: 'A recursive tree DP passes all tests but crashes with `RecursionError` on a hidden test with $n = 10⁵$. The most robust fix?' }], options: [
        { text: 'Process nodes in reverse BFS order (or with an explicit stack) instead of recursing', correct: true, why: 'Children come before parents, no call stack; works for any shape.' },
        { text: '`sys.setrecursionlimit(10**9)`', correct: false, why: 'May work on some interpreters, crash others (C stack); not portable.' },
        { text: 'Add `functools.cache`', correct: false, why: 'Memoization does not reduce depth; the tree DP has no repeated states anyway.' },
        { text: 'Use BFS order without reversing', correct: false, why: 'Then parents are processed before their children\'s values exist.' },
      ] },
      { type: 'truefalse', id: 'tf-max-reroot', prompt: [{ t: 'p', text: 'To reroot a "maximum distance" answer, you can subtract the child\'s contribution from the parent\'s maximum, as for sums.' }], answer: false, why: 'A maximum has no inverse. Keep the largest and second-largest child values; if the child produced the largest, use the second.' },
    ],
    conceptual: [
      { id: 'con-state', question: 'Using house robber III, explain what makes a good tree-DP state, why two numbers suffice, and why a single "best of the subtree" number does not.',
        modelAnswer: [
          { t: 'p', text: 'A subtree is attached to the rest of the tree by one edge, so a state must capture exactly what that edge can see. In house robber III the only rule crossing the edge is "not both endpoints", so the outside only needs to know whether the subtree root is taken: (take, skip) passes the future test. A single best value does not say whether it uses the root, so the parent cannot know whether adding itself is allowed; the grandchildren patch fixes correctness but recomputes subtrees exponentially (7,049,153 calls on a 30-node path vs 61).' },
        ],
        rubric: ['One edge separates a subtree from the rest', 'The state captures what that edge constrains', 'Both transitions written', 'Why one number fails (or explodes)'] },
      { id: 'con-return-record', question: 'Explain return vs record for the diameter, give the counterexample when a node returns its recorded value, and state the general rule.',
        modelAnswer: [
          { t: 'p', text: 'A path has one highest node. The parent can extend only a path that goes straight down from the child; a bent path is closed at its top. So each node returns its longest downward path and records the longest path whose top it is ($a + b + 2$). Returning the recorded value lets the parent attach an edge to a node that already has two path neighbours: on root 1 → 2 → {3, 4} the wrong version reports 3 instead of 2 (path sum 10 instead of 9). Rule: return what is still open at the top, record what is complete.' },
        ],
        rubric: ['Unique highest node of a path', 'Return = open (one branch), record = closed (two branches)', 'Counterexample with numbers', 'General rule'] },
      { id: 'con-reroot', question: 'Prove the rerooting update for the sum of distances and explain why the second pass must go from parents to children.',
        modelAnswer: [
          { t: 'p', text: 'Removing edge $p – c$ separates $T(c)$ ($size(c)$ nodes) from the rest. Paths from $p$ into $T(c)$ pass through $c$, so those nodes are one closer to $c$; paths from $c$ to the rest pass through $p$, so those $n − size(c)$ nodes are one farther. Hence $ans(c) = ans(p) − size(c) + n − size(c)$. The sizes come from one rooting, which is fine because the split along an edge does not depend on the root. The formula needs the final $ans(p)$, so parents must be computed first (pre-order / BFS order), starting from $ans(root) = down(root)$.' },
        ],
        rubric: ['Edge split into two parts', 'Closer / farther counts', 'Sizes from one rooting are valid', 'Pre-order needed for ans(p)'] },
    ],
    codingExercises: [
      { id: 'ex-cover', prompt: [{ t: 'p', text: 'Write `max_independent_set(n, edges, w)`: the maximum total weight of a set of nodes of a tree with no two adjacent (weights `w[i] ≥ 0`). The tree can be a path of $10⁵$ nodes: no recursion.' }],
        starterCode: `def max_independent_set(n, edges, w):
    # your code here
    pass`,
        solution: `def max_independent_set(n, edges, w):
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
    take, skip = w[:], [0] * n
    for u in reversed(order):
        p = parent[u]
        if p >= 0:
            take[p] += skip[u]
            skip[p] += max(take[u], skip[u])
    return max(take[0], skip[0])`,
        tests: [
          { input: 'max_independent_set(1, [], [5])', expected: '5' },
          { input: 'max_independent_set(4, [[0, 1], [0, 2], [0, 3]], [5, 2, 2, 2])', expected: '6' },
          { input: 'max_independent_set(5, [[0, 1], [1, 2], [2, 3], [3, 4]], [1, 10, 1, 1, 10])', expected: '20' },
          { input: 'max_independent_set(100000, [[i, i + 1] for i in range(99999)], [1] * 100000)', expected: '50000' },
        ] },
      { id: 'ex-univalue', prompt: [{ t: 'p', text: 'Write `longest_univalue_path(root)` for a binary tree (`TreeNode` with `val`, `left`, `right`): the number of **edges** on the longest path whose nodes all have the same value. Return one quantity, record another.' }],
        starterCode: `def longest_univalue_path(root):
    # your code here
    pass`,
        solution: `class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val, self.left, self.right = val, left, right

def longest_univalue_path(root):
    best = 0
    def arm(node):                           # longest same-value downward path, in edges
        nonlocal best
        if node is None:
            return 0
        a, b = arm(node.left), arm(node.right)
        a = a + 1 if node.left and node.left.val == node.val else 0
        b = b + 1 if node.right and node.right.val == node.val else 0
        best = max(best, a + b)
        return max(a, b)
    arm(root)
    return best`,
        tests: [
          { input: 'longest_univalue_path(TreeNode(5, TreeNode(4, TreeNode(1), TreeNode(1)), TreeNode(5, None, TreeNode(5))))', expected: '2' },
          { input: 'longest_univalue_path(TreeNode(1, TreeNode(4, TreeNode(4), TreeNode(4)), TreeNode(5, None, TreeNode(5))))', expected: '2' },
          { input: 'longest_univalue_path(None)', expected: '0' },
          { input: 'longest_univalue_path(TreeNode(1, TreeNode(1, TreeNode(1)), TreeNode(1)))', expected: '3' },
        ] },
      { id: 'ex-split', prompt: [{ t: 'p', text: 'Write `max_product(root)`: remove one edge of a binary tree to split it into two trees; maximize the product of their sums. Return the maximum product modulo $10⁹ + 7$ (maximize first, then take the remainder).' }],
        starterCode: `def max_product(root):
    # your code here
    pass`,
        solution: `class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val, self.left, self.right = val, left, right

def max_product(root):
    sums = []
    def total(node):                         # post-order subtree sums
        if node is None:
            return 0
        s = node.val + total(node.left) + total(node.right)
        sums.append(s)
        return s
    whole = total(root)
    best = max(s * (whole - s) for s in sums)   # cutting above a subtree with sum s
    return best % (10**9 + 7)`,
        tests: [
          { input: 'max_product(TreeNode(1, TreeNode(2, TreeNode(4), TreeNode(5)), TreeNode(3, TreeNode(6))))', expected: '110' },
          { input: 'max_product(TreeNode(1, None, TreeNode(2, TreeNode(3), TreeNode(4, TreeNode(5), TreeNode(6)))))', expected: '90' },
          { input: 'max_product(TreeNode(2, TreeNode(3)))', expected: '6' },
        ] },
    ],
    masteryChallenge: {
      id: 'tree-dp/min-edge-reversals', title: 'Minimum edge reversals from every node', level: 'hard', patterns: ['dp-tree', 'bfs'],
      statement: [
        { t: 'p', text: 'A directed graph on $n$ nodes has $n − 1$ edges `[u, v]` (meaning $u → v$); ignoring directions, it is a tree. For every node $i$, return the minimum number of edges that must be reversed so that every node is reachable from $i$ along directed edges. Return the list of $n$ answers.' },
        { t: 'p', text: 'Use rerooting and prove the update across one edge.' },
      ],
      examples: [
        { input: 'n = 4, edges = [[2, 0], [2, 1], [1, 3]]', output: '[1, 1, 0, 2]' },
        { input: 'n = 3, edges = [[1, 2], [2, 0]]', output: '[2, 0, 1]' },
      ],
      constraints: ['$2 ≤ n ≤ 10⁵$', 'the underlying undirected graph is a tree', 'the tree can be a path'],
      hints: [
        'For a fixed root $r$, which edges must be reversed? Think about the unique path from $r$ to each node.',
        'Exactly the edges that point **toward** $r$ (from child to parent, when rooted at $r$). Count them for root 0 with one traversal.',
        'Moving the root from $p$ to a neighbour $c$ changes only the edge $p – c$: if it was $p → c$ it must now be reversed (+1); if it was $c → p$ it no longer must (−1).',
      ],
      bruteForce: {
        idea: 'For every root, BFS over the undirected tree and count edges that point toward the root.',
        code: `from collections import deque

def min_edge_reversals(n, edges):
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append((v, 0))                    # forward: no reversal when walking u -> v
        adj[v].append((u, 1))                    # walking v -> u needs this edge reversed
    out = []
    for r in range(n):
        seen = [False] * n
        seen[r] = True
        queue, cost = deque([r]), 0
        while queue:
            u = queue.popleft()
            for v, w in adj[u]:
                if not seen[v]:
                    seen[v] = True
                    cost += w
                    queue.append(v)
        out.append(cost)
    return out`,
        time: '$O(n²)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Count the reversals for root 0, then reroot: crossing an edge in its own direction costs +1, against it −1.',
        code: `def min_edge_reversals(n, edges):
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append((v, 0))
        adj[v].append((u, 1))
    ans = [0] * n
    parent, via = [-1] * n, [0] * n              # via[v]: cost of walking parent -> v
    seen = [False] * n
    seen[0] = True
    order = [0]
    for u in order:                              # BFS from 0, parents first
        for v, w in adj[u]:
            if not seen[v]:
                seen[v] = True
                parent[v], via[v] = u, w
                ans[0] += w                      # edge points toward root 0
                order.append(v)
    for u in order[1:]:
        ans[u] = ans[parent[u]] + (1 if via[u] == 0 else -1)
    return ans`,
        time: '$O(n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Fixed root.** Every node is reachable from $r$ iff every edge on every root-to-node path points away from $r$, i.e. iff every edge points from parent to child in the tree rooted at $r$ (each edge lies on the path from $r$ to its lower endpoint). An edge pointing from child to parent must be reversed, and reversing exactly those suffices, so the answer for $r$ is the number of edges pointing toward $r$. For $r = 0$ the BFS counts them: walking parent → child against the edge costs 1.' },
        { t: 'p', text: '**Rerooting.** Compare roots $p$ and a neighbour $c$. For any edge other than $p – c$, the side containing $p$ and the side containing $c$ are the same (both lie on one side of that edge), so "points toward the root" has the same truth value for both roots. Only the edge $p – c$ changes: if it is $p → c$, it points away from $p$ but toward $c$ (+1); if it is $c → p$, the opposite (−1). `via[c] = 0` means the edge is $p → c$. Processing in BFS order computes $ans(p)$ before $ans(c)$. Two $O(n)$ passes in total, no recursion.' },
      ],
      tests: [
        { input: 'min_edge_reversals(4, [[2, 0], [2, 1], [1, 3]])', expected: '[1, 1, 0, 2]' },
        { input: 'min_edge_reversals(3, [[1, 2], [2, 0]])', expected: '[2, 0, 1]' },
        { input: 'min_edge_reversals(2, [[0, 1]])', expected: '[0, 1]' },
        { input: 'min_edge_reversals(5, [[0, 1], [2, 1], [2, 3], [4, 3]])', expected: '[2, 3, 2, 3, 2]' },
        { input: 'min_edge_reversals(100000, [[i, i + 1] for i in range(99999)])[-1]', expected: '99999' },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      '**Tree DP:** one small state per node over its subtree, combined from the children in **post-order** (children before parents = a topological order). Subtrees are disjoint and joined by one edge, so the state only needs what that edge sees. $n$ states, $O(Σ deg) = O(n)$ work.',
      '**Tuples:** house robber III returns (take, skip): $take = val + Σ skip(c)$, $skip = Σ max(take(c), skip(c))$. One number + grandchildren recursion: 7,049,153 calls vs 61 on a 30-node path. Alternating levels is wrong (6 vs 7).',
      '**Return vs record:** return what the parent can extend (a one-branch, open path); record what is complete (bent at this node). Returning the recorded value: diameter 3 instead of 2, path sum 10 instead of 9 on 1 → 2 → {3, 4}. The diameter need not pass through the root.',
      '**Covering:** vertex cover $in = 1 + Σ min(in, out)$, $out = Σ in$. Cameras: (cam, covered, open), empty child (∞, 0, ∞), root may not be open.',
      '**General trees:** root at 0 by BFS, skip the parent; process `reversed(order)` for post-order. Recursion fails on a 998-node chain at the default limit; raising it is not portable.',
      '**Rerooting:** pass 1 sizes and $down$; pass 2 (parents first) $ans(c) = ans(p) − size(c) + (n − size(c))$. $O(n)$ vs $O(n²)$ BFS-from-each (0.0043 s vs 5.65 s at $n = 4000$). For a maximum keep the top two child values [Advanced].',
      '[Advanced] **Tree knapsack:** merge child tables bounded by actual sizes; each pair of nodes is merged once at its LCA, so $O(n²)$ (or $O(n · k)$).',
    ],
    complexity: [
      { operation: 'tree DP, O(1) state', worst: '$Θ(n)$', space: '$O(h)$ or $O(n)$', why: 'One combine per node, $O(deg)$ each.' },
      { operation: 'rerooting', worst: '$Θ(n)$', space: '$O(n)$', why: 'Two passes; the edge update is $O(1)$.' },
      { operation: 'tree knapsack', worst: '$O(n²)$ / $O(n · k)$', space: '$O(n · k)$', why: 'Pair-charging at the LCA.' },
    ],
    templates: [
      { id: 'tpl-pair', title: 'Binary tree: return a tuple per node', code: `def solve(root):
    def go(node):
        if node is None:
            return 0, 0                      # state of the empty tree
        lt, ls = go(node.left)
        rt, rs = go(node.right)
        take = node.val + ls + rs
        skip = max(lt, ls) + max(rt, rs)
        return take, skip
    return max(go(root))` },
      { id: 'tpl-order', title: 'General tree: root by BFS, then children-first loop', code: `def tree_dp(n, edges):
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
# [5, 1, 3, 1, 1]` },
      { id: 'tpl-reroot', title: 'Rerooting step (after computing size and ans[0])', code: `def reroot(n, order, parent, size, ans0):
    ans = [0] * n
    ans[0] = ans0
    for u in order[1:]:                      # parents before children
        ans[u] = ans[parent[u]] - size[u] + (n - size[u])
    return ans

print(reroot(3, [0, 1, 2], [-1, 0, 1], [3, 2, 1], 3))
# [3, 2, 3]` },
    ],
  },

  flashcards: [
    { id: 'fc-order', front: 'Evaluation order of a tree DP?', back: 'Post-order (children before parents), or reverse BFS order without recursion.' },
    { id: 'fc-rob', front: 'House robber III state and transitions?', back: '(take, skip): take = val + Σ skip(c); skip = Σ max(take(c), skip(c)).' },
    { id: 'fc-one-number', front: 'Why not one number per node in house robber III?', back: 'The parent cannot tell if the child root is used; the grandchildren patch is exponential without a memo (7,049,153 vs 61 calls).' },
    { id: 'fc-return', front: 'Return vs record?', back: 'Return the open value the parent can extend (one branch); record the closed answer bent at this node.' },
    { id: 'fc-counter', front: 'Counterexample for returning the bent path?', back: '1 → 2 → {3, 4}: diameter 3 instead of 2, path sum 10 instead of 9.' },
    { id: 'fc-cover', front: 'Tree vertex cover DP?', back: 'in = 1 + Σ min(in, out); out = Σ in(c).' },
    { id: 'fc-cameras', front: 'Camera DP states?', back: 'cam, covered (by a child), open (parent must cover). Empty child (∞, 0, ∞); root not open.' },
    { id: 'fc-deep', front: 'Recursive tree DP on a path of 10⁵ nodes?', back: 'RecursionError (default limit fails at 998); use reversed BFS order.' },
    { id: 'fc-reroot', front: 'Sum-of-distances rerooting formula?', back: 'ans(c) = ans(p) − size(c) + (n − size(c)), computed parents first.' },
    { id: 'fc-top2', front: 'Rerooting a maximum?', back: 'Keep the top two child values; if the child gave the max, use the second.' },
    { id: 'fc-knap', front: 'Why is tree knapsack O(n²)?', back: 'Each merge costs (merged size) × (child size): every pair of nodes is charged once, at its LCA.' },
  ],
};
