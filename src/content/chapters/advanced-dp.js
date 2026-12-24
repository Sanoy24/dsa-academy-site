// Chapter 79 · Advanced DP [Advanced]. Data only (schema v1).
// DP on DAGs, monotonic-queue optimisation (bounded knapsack), convex hull trick and Li Chao tree,
// divide-and-conquer optimisation, Knuth's optimisation, matrix exponentiation, probability and
// expected value. Each technique comes with its exact condition and a computed counterexample where
// the condition fails: memo "0 while in progress" on a cycle (3 vs 2), deque with a retreating window
// (3 vs 2), hull pointer with negative values (11 vs 10), D&C with negative values (9 vs 5), Knuth's
// window on matrix chain (10 vs 9), Li Chao with parabolas (18 vs 16), frozen matrix for n! (3125 vs
// 120), one sweep on a random walk. Proved: DAG order, deque, hull, D&C monotonicity from the
// quadrangle inequality, Knuth's window from QI of f, telescoping. Stated only: Yao's lemma (QI of w
// implies QI of f).
// Problems used: coupon collector, strange coins (LC 1230), new 21 game (837), tromino tiling (790),
// quadratic climb, largest colour value (1857), mailboxes (1478), robots and factories (2463);
// exercises optimal BST, exactly-k-edge paths, soup servings (808).

const G = (cells, highlight = []) => ({ kind: 'grid', cells, highlight });

const DAG_FIG = {
  kind: 'graph', directed: true, nodes: ['a', 'b', 'c', 'd', 'e'],
  edges: [['a', 'b', 2], ['a', 'c', 5], ['b', 'c', 4], ['b', 'd', 1], ['c', 'e', 1], ['d', 'e', 3]],
  highlight: ['a', 'b', 'c', 'e'],
};

export default {
  schemaVersion: 1,
  id: 'advanced-dp',

  // A — objectives
  objectives: [
    'View every DP as a computation on a **DAG of states**, solve longest-path and counting problems directly on DAGs, and explain what breaks on a cycle.',
    'Use a **monotonic queue** when the choice ranges over a sliding window, and apply it to the bounded knapsack in $O(n · W)$.',
    'State the **quadrangle inequality**, prove that it makes optimal split points monotone, and use it for **divide-and-conquer** and **Knuth\'s** optimisation.',
    'Rewrite a transition as "minimum of lines at $x$" and solve it with the **convex hull trick** or a **Li Chao tree**.',
    'Compute the $n$-th term of a constant-coefficient linear recurrence in $O(k³ log n)$ with **matrix exponentiation**.',
    'Set up **probability and expected-value** DPs, including self-loops, and recognise when a system of equations is needed.',
    'For each technique, name the condition it needs and show an input where using it without the condition gives a wrong answer.',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'dp-states': 'Cost = states × transitions. This chapter mostly attacks the second factor: the states stay the same, the minimum over all choices is found faster.',
    'topological-sort': 'Kahn\'s algorithm, and the fact that a topological order exists exactly when the graph has no cycle.',
    'monotonic-queue': 'The deque of undominated candidates: pop dominated values from the back, expired ones from the front, read the best at the front.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'A delivery company plans rest stops along a road. For each stop it asks: "which previous stop should we come from?" The honest way is to try all previous stops, every time. After a while the planner notices patterns. Stops further back than one day\'s drive never matter. A stop that is both older and more expensive than another will never be chosen again. And as the destination moves forward, the best previous stop also moves forward, never back. Each observation removes work without changing any answer.' },
    { t: 'p', text: 'The first half of this chapter turns such observations into algorithms. The recurrence stays exactly the same; only the search for the best previous state gets faster, often from $O(n)$ per state to $O(1)$ or $O(log n)$. The danger is equally clear: if the pattern does not hold for your cost function, the fast program runs without errors and returns a wrong number. So every technique here has a **condition**, a reason why the condition is enough, and an example where it fails. The other half covers DPs whose shape is different: states in a general DAG, recurrences with astronomically many steps, and values that are probabilities.' },
  ],

  // D — deep explanation
  deep: [
    {
      id: 'dag', title: 'Every DP is a DAG; some DPs start from one', label: 'advanced',
      blocks: [
        { t: 'p', text: 'Draw a vertex for each state and an edge from each state to the states that read it. A recurrence can be evaluated exactly when this graph has no cycle, and a valid evaluation order is a topological order ([Memoization and Tabulation](#memoization-and-tabulation)). In grids and sequences the order is obvious from the indices. When the input **is** a DAG (tasks, prerequisites, versions), compute the order first with [Kahn\'s algorithm](#topological-sort), then run the DP along it.' },
        { t: 'formula', text: 'best(v) = weight(v) + max(0, max over edges u → v of best(u))', caption: 'Heaviest path ending at v. Replace max by + to count paths, by min for shortest paths.' },
        { t: 'figure', diagram: DAG_FIG, caption: 'Edge weights. The longest path from a to e is a → b → c → e with 2 + 4 + 1 = 7; the direct-looking a → c → e gives 6.' },
        { t: 'callout', tone: 'proof', title: 'Why topological order is enough', blocks: [
          { t: 'p', text: 'Every path ending at $v$ is either $v$ alone or a path ending at some predecessor $u$, extended by $u → v$. In a DAG the extension cannot revisit a vertex, because $v$ does not reach $u$. So the best path to $v$ is the best over its predecessors, and all of them come earlier in the order. Each edge is read once: $O(n + m)$.' },
        ] },
        { t: 'callout', tone: 'counterexample', title: 'With a cycle: a confident wrong answer', blocks: [
          { t: 'p', text: 'A common patch is a memoized DFS that returns 0 for a vertex still in progress. On the edges $0 → 1$, $1 → 0$, $2 → 0$ it reports a longest simple path of 3 edges. The true answer is 2 ($2 → 0 → 1$). The values: $L(1) = 1$ was computed while 0 was in progress, then reused in $L(0) = 2$ and $L(2) = 3$, a walk $2 → 0 → 1 → 0$ that visits 0 twice. The state "current vertex" fails the future test: what is still allowed depends on the visited set. Longest simple path in a general graph is NP-hard; with $n ≤ 20$ the visited set becomes part of the state ([Bitmask DP](#bitmask-dp)).' },
        ] },
        { t: 'p', text: '**What to do about cycles.** If only the best over shortest walks matters and weights are non-negative, use Dijkstra or BFS instead. If each strongly connected component can be treated as one vertex, condense it first ([Strongly Connected Components](#scc)). If values on the cycle are linked by equations (probabilities), solve the equations: see the last technique of this chapter.' },
      ],
    },
    {
      id: 'mono', title: 'Monotonic-queue optimisation', label: 'advanced',
      blocks: [
        { t: 'p', text: '**Form.** $f(i) = g(i) + max$ (or min) over $j$ in a window $[lo(i), hi(i)]$ of $key(j)$, where the key does **not** depend on $i$. **Condition:** both window ends are non-decreasing in $i$. Then the deque of [Monotonic Queue](#monotonic-queue) gives every window optimum in $O(1)$ amortized.' },
        { t: 'callout', tone: 'proof', title: 'Why the deque is right, and where the condition is used', blocks: [
          { t: 'p', text: 'Popping $j$ from the back when a newer $j\'$ has a key at least as good is safe if every later window that contains $j$ also contains $j\'$: true when $hi$ does not retreat and $j < j\'$. Popping $j$ from the front when $j < lo(i)$ is safe if no later window contains $j$: true when $lo$ never decreases. So the deque always contains an optimal member of the current window, at the front. Each index enters and leaves once.' },
        ] },
        { t: 'p', text: '**Bounded knapsack.** An item has value $v$, weight $w$ and at most $c$ copies. [Knapsack](#knapsack) split the copies into $log c$ bundles. Directly:' },
        { t: 'formula', text: 'new[cap] = max over 0 ≤ t ≤ c of old[cap − t·w] + t·v' },
        { t: 'p', text: 'The choice depends on $cap$ and $t$ together, but all capacities reached differ by multiples of $w$. Fix the residue $r = cap$ mod $w$ and write $cap = r + s·w$. Choosing $t$ copies means coming from position $q = s − t$ on the same residue line:' },
        { t: 'formula', text: 'new[r + s·w] = s·v + max over s − c ≤ q ≤ s of ( old[r + q·w] − q·v )' },
        { t: 'p', text: 'The key $old[r + q·w] − q·v$ depends on $q$ alone and the window has fixed length $c + 1$. One item costs $O(W)$ in total over all residues, whatever $c$ is. **Measured** with 20 items, 200 to 1000 copies each, $W = 5000$: 2.80 s for the plain loop over $t$, 0.020 s with the deque.' },
        { t: 'callout', tone: 'counterexample', title: 'A window that moves back', blocks: [
          { t: 'p', text: 'Jump game with a separate reach for each landing tile: $f(i) = a[i] + min f(j)$ for $i − k[i] ≤ j < i$. Take $a = [1, 1, 1, 1]$ and $k = [1, 1, 1, 3]$. Tiles 1 and 2 have window start 0 and 1, so index 0 is popped from the front at $i = 2$. But tile 3 may be reached from 0 ($3 − 3 = 0$). The deque returns 3, the true cost is $1 + 1 = 2$. When the left end can retreat, use a heap that keeps expired items, a segment tree or a sparse structure instead.' },
        ] },
      ],
    },
    {
      id: 'hull', title: 'The convex hull trick: previous states as lines', label: 'advanced',
      blocks: [
        { t: 'p', text: '**A running example for three sections.** Split the array $a$ into consecutive segments; a segment with sum $s$ costs $s² + C$. Minimise the total. With prefix sums $P$:' },
        { t: 'formula', text: 'f(i) = C + min over j < i of f(j) + (P[i] − P[j])²,   f(0) = 0' },
        { t: 'p', text: 'This is $O(n²)$. The window is not limited, and the key mixes $i$ and $j$, so the deque of the previous section does not apply. Expand the square:' },
        { t: 'formula', text: 'f(i) = C + P[i]² + min over j of ( −2·P[j] · P[i]  +  f(j) + P[j]² )' },
        { t: 'p', text: 'For a fixed $j$ the bracket is a **line** in the variable $x = P[i]$, with slope $m = −2·P[j]$ and intercept $b = f(j) + P[j]²$. So computing $f(i)$ means: among the lines seen so far, find the lowest at $x$. The lowest lines, taken over all $x$, form the **lower envelope**, a chain of segments with decreasing slopes from left to right. Lines never on the envelope can be thrown away.' },
        { t: 'callout', tone: 'proof', title: 'When is the middle of three lines useless?', blocks: [
          { t: 'p', text: 'Take slopes $m₁ > m₂ > m₃$. Line 2 is below line 1 only for $x$ greater than their crossing $x₁₂ = (b₂ − b₁)/(m₁ − m₂)$. Line 3 is below line 1 for $x$ greater than $x₁₃ = (b₃ − b₁)/(m₁ − m₃)$. If $x₁₃ ≤ x₁₂$, then left of $x₁₂$ line 1 is at least as low as line 2. At $x₁₂$ lines 1 and 2 are equal and line 3 is at least as low as line 1; from there on line 3 falls faster than line 2, so it stays at least as low. Line 2 is never strictly the best. Conversely, if $x₁₃ > x₁₂$, line 2 is strictly lowest just right of $x₁₂$. Multiplying out gives an integer test: remove line 2 iff $(b₃ − b₁)(m₁ − m₂) ≤ (b₂ − b₁)(m₁ − m₃)$.' },
        ] },
        { t: 'p', text: '**Condition for the simple deque.** Lines arrive in slope order, and queries $x$ are non-decreasing. Then a new line goes to the back (after removing useless ones), and the best line only moves forward, so lines passed at the front are never needed again. Amortized $O(1)$ per step, $O(n)$ in total. Here both follow from $a[i] ≥ 0$: $P$ is non-decreasing. **Measured:** $n = 5000$ takes 1.32 s with the double loop and 0.0033 s with the hull; $n = 2 · 10⁵$ takes about 0.2 s.' },
        { t: 'callout', tone: 'counterexample', title: 'Negative elements break the order', blocks: [
          { t: 'p', text: 'With $a = [−3, −3, 3]$ and $C = 1$, $P = [0, −3, −6, −3]$ goes down and then up. The deque version returns 11. One segment with sum −3 costs $9 + 1 = 10$. The formula with lines is still correct; the assumption "queries move right and slopes fall" is not.' },
        ] },
        { t: 'list', items: [
          '**Slopes sorted, queries in any order:** keep the hull as a list and binary search for the segment containing $x$: $O(log n)$ per query.',
          '**Neither sorted:** use a Li Chao tree, next.',
          '**Maximum instead of minimum:** negate the lines, or mirror every inequality. Do not mix the two.',
        ] },
      ],
    },
    {
      id: 'lichao', title: 'The Li Chao tree: lines in any order', label: 'advanced',
      blocks: [
        { t: 'p', text: 'A Li Chao tree answers "add a line" and "minimum at $x$" in $O(log U)$ each, over a known range of $U$ integer query points, with no assumption about order. Each node covers an interval of $x$ and stores **one** line. To add a line to a node, compare it with the stored one at the midpoint: the winner stays. The loser is worse at the midpoint, so it can still win on at most **one** side; push it down to that side only. A query walks from the root to the leaf of $x$ and takes the best line stored on the way.' },
        { t: 'callout', tone: 'proof', title: 'Why one side is enough', blocks: [
          { t: 'p', text: 'Two different lines cross at most once. The loser is not better at the midpoint. If it were strictly better somewhere on the left **and** somewhere on the right, the difference of the two lines would change sign twice, needing two crossings. With slopes: the loser with the larger slope can win only on the left, with the smaller slope only on the right (for minimum). By induction, for every $x$ the best line at $x$ is stored on the path to $x$: a line is discarded or moved away from the path of $x$ only when another line on that path is at least as good at $x$.' },
        ] },
        { t: 'callout', tone: 'counterexample', title: 'Curves that cross twice', blocks: [
          { t: 'p', text: 'The proof needs "any two functions cross at most once", nothing else. So the tree also works for families like $c + √(x − j)$, but not for arbitrary parabolas. On $x = 0 … 4$ insert $x²$ and then $2(x − 1)²$. At the midpoint 2 the values are 4 and 2, so the second stays and $x²$ is the loser. It is better at 0 **and** at 4 (16 against 18), but only one side receives it. The query at 4 returns 18; the minimum is 16.' },
        ] },
      ],
    },
    {
      id: 'dc', title: 'Divide-and-conquer optimisation', label: 'advanced',
      blocks: [
        { t: 'p', text: '**Form.** Layers: split a sequence into exactly $K$ groups, $w(j, i)$ being the cost of the group of elements $j … i − 1$.' },
        { t: 'formula', text: 'fₖ(i) = min over j < i of fₖ₋₁(j) + w(j, i)' },
        { t: 'p', text: 'Plain cost: $O(K n²)$. **Condition:** the best split moves forward, $opt(i) ≤ opt(i + 1)$, where $opt(i)$ is the smallest best $j$. **Algorithm:** within a layer, compute $f(mid)$ by scanning, which gives $opt(mid)$. Everything left of $mid$ has its split at most there, everything right of it at least there. Recurse on both halves with the narrowed ranges. At each of the $log n$ recursion levels the scanned ranges overlap only at their ends, so a level costs $O(n)$, a layer $O(n log n)$, and the whole DP $O(K n log n)$.' },
        { t: 'p', text: 'How do you know that $opt$ is monotone? Usually from the **quadrangle inequality** (QI) of the cost:' },
        { t: 'formula', text: 'w(a, c) + w(b, d) ≤ w(a, d) + w(b, c)   for all a ≤ b ≤ c ≤ d', caption: 'Two crossing intervals cost no more than the enclosing one plus the inner one.' },
        { t: 'callout', tone: 'proof', title: 'QI implies monotone splits', blocks: [
          { t: 'p', text: 'Let $p = opt(i)$ and take any $j < p$. Write $cand(j, i) = g(j) + w(j, i)$ with $g = fₖ₋₁$. QI with $a = j$, $b = p$, $c = i$, $d = i + 1$ says $w(j, i) + w(p, i + 1) ≤ w(j, i + 1) + w(p, i)$. Rearranged, and adding $g(p) − g(j)$ on both sides:' },
          { t: 'formula', text: 'cand(p, i+1) − cand(j, i+1) ≤ cand(p, i) − cand(j, i) < 0' },
          { t: 'p', text: 'The last step is strict because $p$ is the **smallest** best split for $i$ and $j < p$. So $j$ is not optimal for $i + 1$, and $opt(i + 1) ≥ p$. (Only finite candidates are compared; positions with no valid split come first and do no harm.)' },
        ] },
        { t: 'p', text: '**Squared sums satisfy QI when the elements are non-negative.** Let $x, y, z$ be the sums of the three pieces between $a, b, c, d$. Then $(x + y + z)² + y² − (x + y)² − (y + z)² = 2xz ≥ 0$. **Measured** for 10 groups: $n = 1000$ takes 0.44 s plain and 0.011 s optimised, $n = 2000$ 2.49 s and 0.047 s.' },
        { t: 'callout', tone: 'counterexample', title: 'The same cost with negative elements', blocks: [
          { t: 'p', text: 'Now $2xz$ can be negative. Split $[−1, −2, −2, 2]$ into 2 groups. The optimised version returns 9; the best is $[−1]$ and $[−2, −2, 2]$ with $1 + 4 = 5$. The scan for the middle position fixed a split that the right half was then not allowed to undercut.' },
        ] },
      ],
    },
    {
      id: 'knuth', title: 'Knuth\'s optimisation for interval DP', label: 'advanced',
      blocks: [
        { t: 'p', text: '**Form** ([Interval DP](#interval-dp)): $f(i, j) = w(i, j) + min$ over $i ≤ k < j$ of $f(i, k) + f(k + 1, j)$, with $f(i, i) = 0$ and a range cost that does not depend on $k$. **Conditions on $w$:**' },
        { t: 'list', items: [
          '**QI:** $w(a, c) + w(b, d) ≤ w(a, d) + w(b, c)$ for $a ≤ b ≤ c ≤ d$;',
          '**monotone under inclusion:** $w(b, c) ≤ w(a, d)$ whenever $[b, c]$ lies inside $[a, d]$.',
        ] },
        { t: 'p', text: '**Conclusion:** $opt(i, j − 1) ≤ opt(i, j) ≤ opt(i + 1, j)$, so only that window needs to be scanned. The argument has two steps.' },
        { t: 'p', text: '**Step 1 (stated here, not proved): Yao\'s lemma.** Under the two conditions, $f$ itself satisfies QI. The proof is an induction on the interval length with several cases (F. F. Yao, 1980).' },
        { t: 'callout', tone: 'proof', title: 'Step 2: QI of f gives the window', blocks: [
          { t: 'p', text: 'Let $p = opt(i, j − 1)$ be the smallest best split, and $k < p$. QI of $f$ on $k + 1 ≤ p + 1 ≤ j − 1 < j$ gives $f(k + 1, j − 1) + f(p + 1, j) ≤ f(k + 1, j) + f(p + 1, j − 1)$. Adding $f(i, p) − f(i, k)$ to both sides and rearranging: the advantage of $p$ over $k$ for the range ending at $j$ is at least its (strict) advantage for the range ending at $j − 1$. So $opt(i, j) ≥ p$. The upper bound is the mirror image.' },
          { t: 'p', text: '**Telescoping.** For a fixed length, the windows $[opt(i, j − 1), opt(i + 1, j)]$ for consecutive $i$ share only end points. Their total size is at most $n$ plus one per interval, so at most $2n$ per length and $2n²$ overall: $O(n²)$ instead of $O(n³)$.' },
        ] },
        { t: 'p', text: '**Measured** on merging 400 adjacent piles (range sums of positive numbers satisfy both conditions, QI with equality): 157,173 split evaluations instead of 10,666,600, and 0.078 s instead of 1.74 s. The original application is the optimal binary search tree (coding exercise 1).' },
        { t: 'callout', tone: 'counterexample', title: 'Matrix chain does not qualify', blocks: [
          { t: 'p', text: 'There the added cost $d[i] · d[k + 1] · d[j + 1]$ depends on $k$. Using the window anyway on dimensions $[1, 1, 2, 3, 1]$ returns 10; the optimum is 9. Compare with the plain cubic DP on random inputs before trusting a window.' },
        ] },
      ],
    },
    {
      id: 'matrix', title: 'Matrix exponentiation for linear recurrences', label: 'advanced',
      blocks: [
        { t: 'p', text: 'A rolling DP with $k$ numbers of memory whose step is **the same linear map every time** can jump. If the state vector satisfies $v(t + 1) = M · v(t)$ with a constant $k × k$ matrix $M$, then $v(n) = Mⁿ · v(0)$, and $Mⁿ$ needs only $O(log n)$ multiplications by repeated squaring ([Recursion](#recursion) used it for powers). Total: $O(k³ log n)$.' },
        { t: 'formula', text: 'f(n) = 2·f(n − 1) + f(n − 3)   ⇒   (f(n), f(n−1), f(n−2)) = M · (f(n−1), f(n−2), f(n−3)),   M = [[2, 0, 1], [1, 0, 0], [0, 1, 0]]' },
        { t: 'p', text: 'The first row holds the coefficients; the others shift. Constants are absorbed by a component that is always 1. The same tool counts walks: if $A$ is the adjacency matrix, $(Aⁿ)[u][v]$ is the number of walks with exactly $n$ edges from $u$ to $v$, because one more multiplication sums over the last intermediate vertex. Any [state machine](#dp-state-machine) with constant edges fits.' },
        { t: 'p', text: '**Other operations.** Repeated squaring needs only associativity, so it also works with (min, +) in place of (+, ×): then the $n$-th power gives the cheapest walk with exactly $n$ edges (coding exercise 2).' },
        { t: 'callout', tone: 'counterexample', title: 'When the step changes', blocks: [
          { t: 'p', text: '$f(n) = n · f(n − 1)$ is linear, but its coefficient depends on $n$. Freezing the matrix at $M = [5]$ gives $5⁵ = 3125$ instead of $5! = 120$. Non-linear steps such as $f(n) = f(n − 1)²$ or a max mixed with sums do not fit at all. If the coefficients are **periodic**, multiply the matrices of one period first and raise the product to a power.' },
        ] },
        { t: 'p', text: '**When not to use it.** For $n ≤ 10⁶$ and a small $k$ the plain loop is simpler. For a large $k$ (say 1000) $k³$ is worse than $k · n$ up to $n ≈ 10⁶$. Work modulo a prime or with exact integers: floating-point versions lose digits quickly.' },
      ],
    },
    {
      id: 'prob', title: 'Probability and expected value', label: 'advanced',
      blocks: [
        { t: 'p', text: '**Two directions.** For the **distribution** of a random process, push forward: $p(t, s)$ = probability of being in state $s$ after $t$ steps; each state sends its probability along its outgoing edges. For the **expected value** of what is still to come, pull backward from the end:' },
        { t: 'formula', text: 'E(s) = cost(s) + Σ over outcomes s → s\' of Pr(s → s\') · E(s\'),   E(end) = 0' },
        { t: 'callout', tone: 'proof', title: 'Why the backward equation holds', blocks: [
          { t: 'p', text: 'Let $T$ be the total future cost from $s$. Condition on the first outcome: by the law of total expectation $E[T]$ is the average, over outcomes, of $E[T | outcome]$. Given the outcome $s\'$, the future cost is $cost(s)$ plus the cost from $s\'$, which depends only on $s\'$. That is the future test in probabilistic form (the Markov property). Linearity of expectation separates the two terms, and independence of the terms is not needed.' },
        ] },
        { t: 'p', text: '**Decisions.** If the player chooses, take the best **after** averaging over chance: $E(s) = max$ over actions of (expected value of the action). A die you may re-roll once is worth the average of $max(face, 3.5)$, which is $(3.5 · 3 + 4 + 5 + 6)/6 = 4.25$. Exchanging the two operations gives $max(3.5, 3.5) = 3.5$, which ignores that you see the face before you decide. In general $E[max(X, c)] ≥ max(E[X], c)$.' },
        { t: 'p', text: '**Self-loops.** A state that may return to itself is not a DAG, but one unknown is easily solved. With probability $q$ of staying: $E = 1 + q E + (1 − q) E\'$, so $E = 1/(1 − q) + E\'$. This is the coupon collector (problem 1).' },
        { t: 'callout', tone: 'counterexample', title: 'Longer cycles need equations, not one sweep', blocks: [
          { t: 'p', text: 'A walker on positions 0 to 4 steps left or right with probability ½ and stops at 0 or 4. The expected number of steps satisfies $E(i) = 1 + (E(i − 1) + E(i + 1))/2$: each value needs both neighbours, so no order works. Sweeping once from left to right, with unknown values taken as 0, gives $E(1), E(2), E(3) = 1, 1.5, 1.75$. The solution of the equations is 3, 4, 3 (in general $i(n − i)$). Solve the linear system by elimination, or iterate the sweep until it converges.' },
        ] },
        { t: 'p', text: '**Numbers.** Compare floats with a tolerance ($10⁻⁵$ is typical in judges). Adding probabilities is stable; computing $1 − p$ for $p$ near 1 loses precision, so sum the small side directly when it matters. If the answer is required "modulo a prime", division becomes multiplication by a modular inverse ([Modular Arithmetic](#modular-arithmetic)).' },
      ],
    },
    {
      id: 'choose', title: 'Which optimisation fits?', label: 'advanced',
      blocks: [
        { t: 'p', text: 'Write the plain recurrence first and test it. Then look at how the choice $j$ and the state $i$ interact in the cost:' },
        { t: 'table', head: ['Transition', 'Condition', 'Tool', 'Cost'], rows: [
          ['$key(j)$ over a window', 'window ends never move back', 'monotonic queue', '$O(n)$'],
          ['$m(j) · x(i) + b(j)$', 'slopes and queries sorted', 'convex hull trick', '$O(n)$'],
          ['$m(j) · x(i) + b(j)$', 'none (lines)', 'Li Chao tree', '$O(n log U)$'],
          ['$fₖ₋₁(j) + w(j, i)$, $K$ layers', '$opt$ monotone (from QI)', 'divide and conquer', '$O(K n log n)$'],
          ['$f(i, k) + f(k + 1, j) + w(i, j)$', 'QI and inclusion-monotone $w$', 'Knuth', '$O(n²)$'],
          ['same linear step $n$ times', 'constant matrix, size $k$', 'matrix power', '$O(k³ log n)$'],
        ] },
        { t: 'p', text: '**Checking a condition in practice.** Prove it when you can (the squared-sum QI took one line). Otherwise test QI for all $a ≤ b ≤ c ≤ d$ on small random inputs, and compare the fast DP with the plain one on thousands of cases. QI on adjacent indices, $w(a, c) + w(a + 1, c + 1) ≤ w(a, c + 1) + w(a + 1, c)$, implies the general case by summation, so an $O(n²)$ check is enough.' },
        { t: 'p', text: '**In interviews**, the monotonic queue, DP on DAGs and expected value do appear. Hull tricks, Knuth and D&C optimisation belong to competitive programming; knowing what they need and what they save is enough. For large $n$ a correct $O(n²)$ solution with a clear statement "this can be reduced if the split is monotone" is worth more than a hull that is almost right.' },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { diagram: G([['s', '0', '1', '2', '3', '4'], ['cap', '0', '2', '4', '6', '8'], ['old', '0', '4', '5', '9', '9'], ['key', '0', '1', '−1', '0', '−3'], ['max', '0', '1', '1', '1', '0'], ['new', '0', '4', '7', '10', '12']], [[4, 4], [3, 2], [3, 3], [3, 4]]), caption: 'Bounded knapsack, one item (value 3, weight 2, 2 copies), residue 0. key = old − 3s; each max is over the last 3 keys; new = max + 3s. The window for s = 3 is ringed. Worked example 2 follows the deque.' },
    { diagram: G([['j', '1', '2', '3', '4'], ['h[j]', '1', '2', '3', '4'], ['f(j)', '0', '7', '10', '15'], ['slope', '−2', '−4', '−6', '−8'], ['icept', '1', '11', '19', '31'], ['at x=5', '−9', '−9', '−11', '−9']], [[5, 3]]), caption: 'Previous states as lines for the climbing problem (h = 1…5, C = 6). At x = 5 the line of j = 3 is lowest: f(5) = 25 + 6 − 11 = 20. Line 2 was removed when line 3 arrived: it is never strictly the lowest.' },
    { diagram: DAG_FIG, caption: 'A DAG with edge weights and its longest path from a to e (7). Process in topological order a, b, c, d, e. The interactive DP-table visualizer is planned for Stage 4.' },
  ],

  // F — code
  code: [
    {
      id: 'dag', title: 'Longest path in a DAG, and the memo that breaks on a cycle',
      code: `from collections import deque

def longest_path(n, edges):
    """Largest total weight of a path in a DAG (0 for a single vertex), or None on a cycle."""
    adj = [[] for _ in range(n)]
    indeg = [0] * n
    for u, v, w in edges:
        adj[u].append((v, w))
        indeg[v] += 1
    queue = deque(v for v in range(n) if indeg[v] == 0)
    best = [0] * n                            # best path ending at v
    done = 0
    while queue:
        u = queue.popleft()                   # best[u] is final: all predecessors are done
        done += 1
        for v, w in adj[u]:
            best[v] = max(best[v], best[u] + w)
            indeg[v] -= 1
            if indeg[v] == 0:
                queue.append(v)
    return max(best) if done == n else None

def longest_guess(n, edges):                  # wrong on cycles: "0 while in progress"
    adj = [[] for _ in range(n)]
    for u, v, w in edges:
        adj[u].append((v, w))
    memo = {}
    def go(u):
        if u not in memo:
            memo[u] = 0
            memo[u] = max((w + go(v) for v, w in adj[u]), default=0)
        return memo[u]
    return max(go(u) for u in range(n))

dag = [(0, 1, 2), (0, 2, 5), (1, 2, 4), (1, 3, 1), (2, 4, 1), (3, 4, 3)]
print(longest_path(5, dag), longest_guess(5, dag))
cycle = [(0, 1, 1), (1, 0, 1), (2, 0, 1)]
print(longest_path(3, cycle), longest_guess(3, cycle), 'true longest simple path: 2')
# 7 7
# None 3 true longest simple path: 2`,
      walkthrough: [
        { lines: [10, 12], text: 'Kahn\'s algorithm. `best[v]` starts at 0: the path consisting of $v$ alone.' },
        { lines: [14, 20], text: 'When $u$ leaves the queue all its predecessors have been processed, so `best[u]` is final and can be pushed along the outgoing edges.' },
        { lines: [21, 21], text: 'Fewer than $n$ processed vertices means a cycle. Report it instead of returning a number.' },
        { lines: [23, 33], text: 'The tempting shortcut is correct on DAGs and silently wrong on the 3-vertex cycle example.' },
      ],
      tests: [
        { input: 'longest_path(1, [])', expected: '0' },
        { input: 'longest_path(3, [(0, 1, 4), (1, 2, 5), (0, 2, 8)])', expected: '9' },
        { input: 'longest_path(2, [(0, 1, 1), (1, 0, 1)])', expected: 'None' },
      ],
    },
    {
      id: 'bounded', title: 'Bounded knapsack in O(n · W) with a monotonic queue',
      code: `from collections import deque

def bounded_knapsack(items, W):
    """items: (value, weight, copies). Best value with total weight at most W."""
    best = [0] * (W + 1)
    for v, w, c in items:
        old = best[:]
        for r in range(w):                    # capacities r, r + w, r + 2w, ...
            dq = deque()                      # (position q, key old[r + q*w] - q*v)
            for s, cap in enumerate(range(r, W + 1, w)):
                key = old[cap] - s * v
                while dq and dq[-1][1] <= key:
                    dq.pop()
                dq.append((s, key))
                if dq[0][0] < s - c:          # would need more than c copies
                    dq.popleft()
                best[cap] = dq[0][1] + s * v
    return best[W]

def min_cost_reach(a, k, use_deque):          # f(i) = a[i] + min f(j), i - k[i] <= j < i
    f, dq = [a[0]], deque([0])
    for i in range(1, len(a)):
        lo = max(0, i - k[i])
        if use_deque:                         # only valid if lo never decreases
            while dq[0] < lo:
                dq.popleft()
            f.append(a[i] + f[dq[0]])
            while dq and f[dq[-1]] >= f[i]:
                dq.pop()
            dq.append(i)
        else:
            f.append(a[i] + min(f[lo:i]))
    return f[-1]

print(bounded_knapsack([(4, 2, 1), (5, 3, 1), (3, 2, 2)], 8))
print(min_cost_reach([1, 1, 1, 1], [1, 1, 1, 3], True), min_cost_reach([1, 1, 1, 1], [1, 1, 1, 3], False))
# 12
# 3 2`,
      walkthrough: [
        { lines: [8, 10], text: 'Taking copies moves by multiples of $w$, so the capacities split into $w$ independent lines. Together they have $W + 1$ positions.' },
        { lines: [11, 14], text: 'The key removes the part of the value that depends on the target position. Dominated keys leave from the back.' },
        { lines: [15, 17], text: 'The window holds positions $s − c … s$. Add back $s · v$ to get the real value.' },
        { lines: [20, 33], text: 'The counterexample: the window starts are 0, 1, 0. The deque discarded index 0 at $i = 2$ and cannot get it back.' },
      ],
      tests: [
        { input: 'bounded_knapsack([(3, 2, 10)], 7)', expected: '9' },
        { input: 'bounded_knapsack([], 5)', expected: '0' },
        { input: 'bounded_knapsack([(10, 5, 2), (7, 4, 1)], 14)', expected: '27' },
      ],
    },
    {
      id: 'hull', title: 'Convex hull trick: segments with cost sum² + C',
      code: `from collections import deque

def split_plain(a, C):
    P = [0]
    for x in a:
        P.append(P[-1] + x)
    f = [0]
    for i in range(1, len(P)):
        f.append(C + min(f[j] + (P[i] - P[j]) ** 2 for j in range(i)))
    return f[-1]

def split_hull(a, C):                         # requires a[i] >= 0
    hull = deque([(0, 0)])                    # lines (slope, intercept), slopes decreasing
    x = f = 0                                 # x = prefix sum
    for value in a:
        x += value
        while len(hull) > 1 and hull[0][0] * x + hull[0][1] >= hull[1][0] * x + hull[1][1]:
            hull.popleft()                    # the next line is at least as good from x on
        m, b = hull[0]
        f = m * x + b + x * x + C
        m3, b3 = -2 * x, f + x * x            # the line of this state
        if hull[-1][0] == m3:                 # same slope: keep the lower one
            if hull[-1][1] <= b3:
                continue
            hull.pop()
        while len(hull) > 1:
            (m1, b1), (m2, b2) = hull[-2], hull[-1]
            if (b3 - b1) * (m1 - m2) <= (b2 - b1) * (m1 - m3):
                hull.pop()                    # line 2 is never strictly the lowest
            else:
                break
        hull.append((m3, b3))
    return f

print(split_hull([1, 2, 3, 4], 10), split_plain([1, 2, 3, 4], 10))
print(split_hull([-3, -3, 3], 1), split_plain([-3, -3, 3], 1))
# 64 64
# 11 10`,
      walkthrough: [
        { lines: [3, 10], text: 'The plain recurrence: the reference for every test.' },
        { lines: [17, 18], text: 'Queries only move right, and later lines have smaller slopes, so once the second line is at least as low as the first it stays so.' },
        { lines: [19, 20], text: 'Evaluate the best line, then add the terms that do not depend on $j$.' },
        { lines: [22, 25], text: 'Equal slopes happen when an element is 0. Division-free tests would otherwise compare parallel lines.' },
        { lines: [26, 32], text: 'The three-line test from the proof, in integers. Every line is added and removed at most once: $O(n)$.' },
      ],
      tests: [
        { input: 'split_hull([5], 0)', expected: '25' },
        { input: 'split_hull([1, 1, 1, 1], 1)', expected: '8' },
        { input: 'split_hull([0, 0, 3], 2)', expected: '11' },
      ],
    },
    {
      id: 'lichao', title: 'Li Chao tree: add a line, query the minimum',
      code: `class LiChao:
    """Minimum of lines y = m*x + b at integer x in [lo, hi]."""
    def __init__(self, lo, hi):
        self.lo, self.hi = lo, hi
        self.line = {}                        # node -> (m, b); children 2k and 2k + 1

    def add(self, m, b):
        k, lo, hi = 1, self.lo, self.hi
        while k in self.line:
            mid = (lo + hi) // 2
            M, B = self.line[k]
            if m * mid + b < M * mid + B:     # the new line wins at mid: swap
                self.line[k] = (m, b)
                m, b, M, B = M, B, m, b
            if lo == hi or m == M:
                return                        # the loser wins nowhere here
            if m > M:                         # a larger slope can only win on the left
                k, hi = 2 * k, mid
            else:
                k, lo = 2 * k + 1, mid + 1
        self.line[k] = (m, b)

    def query(self, x):
        best = float('inf')
        k, lo, hi = 1, self.lo, self.hi
        while k in self.line:
            m, b = self.line[k]
            best = min(best, m * x + b)
            if lo == hi:
                break
            mid = (lo + hi) // 2
            if x <= mid:
                k, hi = 2 * k, mid
            else:
                k, lo = 2 * k + 1, mid + 1
        return best

def split_any(a, C):                          # negative elements allowed
    P = [0]
    for x in a:
        P.append(P[-1] + x)
    tree = LiChao(min(P), max(P))
    tree.add(0, 0)
    for x in P[1:]:
        f = tree.query(x) + x * x + C
        tree.add(-2 * x, f + x * x)
    return f

print(split_any([-3, -3, 3], 1), split_any([1, 2, 3, 4], 10))
# 10 64`,
      walkthrough: [
        { lines: [9, 14], text: 'Keep the line that is lower at the midpoint; from here on `(m, b)` is the loser and `(M, B)` the winner.' },
        { lines: [15, 20], text: 'Send the loser to the only side where it can still win. One node per level: $O(log U)$.' },
        { lines: [23, 36], text: 'The best line for $x$ is stored somewhere on the path to $x$. If a node is missing, nothing was ever pushed below it.' },
        { lines: [38, 47], text: 'The splitting DP again, now correct for negative elements: the same lines, no assumption about their order.' },
      ],
      tests: [
        { input: 'split_any([5], 0)', expected: '25' },
        { input: 'split_any([-1, 1], 3)', expected: '3' },
        { input: 'split_any([2, -2, 2], 1)', expected: '5' },
      ],
    },
    {
      id: 'dc', title: 'Divide-and-conquer optimisation: K groups with squared sums',
      code: `def min_groups(a, K, fast=True):
    """Split a into exactly K non-empty groups, minimising the sum of squared group sums."""
    n = len(a)
    P = [0]
    for x in a:
        P.append(P[-1] + x)
    INF = float('inf')
    prev = [0] + [INF] * n                    # 0 groups

    def solve(lo, hi, opt_lo, opt_hi):        # fill cur[lo..hi]; splits lie in [opt_lo, opt_hi]
        if lo > hi:
            return
        mid = (lo + hi) // 2
        best, split = INF, opt_lo
        for j in range(opt_lo, min(mid - 1, opt_hi) + 1):
            c = prev[j] + (P[mid] - P[j]) ** 2
            if c < best:
                best, split = c, j
        cur[mid] = best
        solve(lo, mid - 1, opt_lo, split)
        solve(mid + 1, hi, split, opt_hi)

    for _ in range(K):
        cur = [INF] * (n + 1)
        if fast:
            solve(1, n, 0, n - 1)
        else:
            for i in range(1, n + 1):
                cur[i] = min(prev[j] + (P[i] - P[j]) ** 2 for j in range(i))
        prev = cur
    return prev[n]

print(min_groups([3, 1, 4, 1, 5], 3), min_groups([3, 1, 4, 1, 5], 3, fast=False))
print(min_groups([-1, -2, -2, 2], 2), min_groups([-1, -2, -2, 2], 2, fast=False))
# 66 66
# 9 5`,
      walkthrough: [
        { lines: [13, 19], text: 'Compute the middle position by scanning its allowed splits, and remember the smallest best one.' },
        { lines: [20, 21], text: 'Monotone splits: positions left of `mid` need no split beyond it, positions right of it none before it.' },
        { lines: [23, 31], text: 'One layer per group. The recursion depth is only $log₂ n$. The plain branch is the oracle.' },
      ],
      tests: [
        { input: 'min_groups([1, 2, 3], 1)', expected: '36' },
        { input: 'min_groups([1, 2, 3], 3)', expected: '14' },
        { input: 'min_groups([2, 2, 2, 2], 2)', expected: '32' },
      ],
    },
    {
      id: 'knuth', title: 'Knuth\'s window on stone merging, and where it fails',
      code: `def interval_dp(n, cost, knuth):
    """f(i, j) = min over k of f(i, k) + f(k+1, j) + cost(i, k, j). Returns (f(0, n-1), scans)."""
    f = [[0] * n for _ in range(n)]
    opt = [[i] * n for i in range(n)]         # opt[i][i] = i
    scans = 0
    for length in range(2, n + 1):
        for i in range(n - length + 1):
            j = i + length - 1
            lo, hi = i, j - 1
            if knuth:
                lo, hi = opt[i][j - 1], min(opt[i + 1][j], j - 1)
            best = float('inf')
            for k in range(lo, hi + 1):
                scans += 1
                c = f[i][k] + f[k + 1][j] + cost(i, k, j)
                if c < best:
                    best, opt[i][j] = c, k
            f[i][j] = best
    return f[0][n - 1], scans

def stones(piles, knuth):
    P = [0]
    for x in piles:
        P.append(P[-1] + x)
    return interval_dp(len(piles), lambda i, k, j: P[j + 1] - P[i], knuth)

def matrix_chain(d, knuth):
    return interval_dp(len(d) - 1, lambda i, k, j: d[i] * d[k + 1] * d[j + 1], knuth)

piles = [(i * i) % 97 + 1 for i in range(100)]
print(stones(piles, False), stones(piles, True))
print(matrix_chain([1, 1, 2, 3, 1], False)[0], matrix_chain([1, 1, 2, 3, 1], True)[0])
# (30375, 166650) (30375, 9087)
# 9 10`,
      walkthrough: [
        { lines: [9, 11], text: 'The only change: scan from the best split of the range without its last element to that of the range without its first.' },
        { lines: [12, 18], text: 'Strict `<` keeps the smallest best split, as in the proof.' },
        { lines: [31, 32], text: 'Stone merging: the same optimum with far fewer scans. Matrix chain: the window excludes the best split and the result is wrong.' },
      ],
      tests: [
        { input: 'stones([2, 2, 1, 2], True)[0]', expected: '14' },
        { input: 'stones([5], True)[0]', expected: '0' },
        { input: 'stones([1, 2, 3], True)[0]', expected: '9' },
      ],
    },
    {
      id: 'matrix', title: 'Matrix power: recurrences and walks',
      code: `def mat_mul(A, B, mod):
    cols = list(zip(*B))
    return [[sum(x * y for x, y in zip(row, col)) % mod for col in cols] for row in A]

def mat_pow(M, e, mod):
    size = len(M)
    R = [[int(i == j) for j in range(size)] for i in range(size)]    # identity
    while e:
        if e & 1:
            R = mat_mul(R, M, mod)
        M = mat_mul(M, M, mod)
        e >>= 1
    return R

def linear_recurrence(coef, first, n, mod=10**9 + 7):
    """f(n) = coef[0]*f(n-1) + coef[1]*f(n-2) + ...; first = [f(0), f(1), ...]."""
    k = len(coef)
    if n < k:
        return first[n] % mod
    M = [list(coef)] + [[int(j == i) for j in range(k)] for i in range(k - 1)]
    R = mat_pow(M, n - k + 1, mod)            # state (f(k-1), ..., f(0)) -> (f(n), ...)
    return sum(R[0][j] * first[k - 1 - j] for j in range(k)) % mod

print([linear_recurrence([1, 1], [0, 1], n) for n in range(10)])
print(linear_recurrence([1, 1], [0, 1], 10**18))
triangle = [[0, 1, 1], [1, 0, 1], [1, 1, 0]]
print(mat_pow(triangle, 3, 10**9 + 7)[0][0], 'closed walks of length 3 at a triangle corner')
print(mat_pow([[5]], 5, 10**9 + 7)[0][0], 'is 5^5, not 5! = 120')
# [0, 1, 1, 2, 3, 5, 8, 13, 21, 34]
# 209783453
# 2 closed walks of length 3 at a triangle corner
# 3125 is 5^5, not 5! = 120`,
      walkthrough: [
        { lines: [1, 3], text: 'One product costs $k³$ multiplications. Reducing at every step keeps the integers small.' },
        { lines: [8, 12], text: 'Repeated squaring: one squaring per bit of $e$, plus one product per 1 bit. For $n = 10¹⁸$ that is at most 120 products.' },
        { lines: [20, 22], text: 'The companion matrix: coefficients in the first row, a shift below. The starting vector lists the newest value first, hence the reversed index.' },
      ],
      tests: [
        { input: 'linear_recurrence([2, 0, 1], [1, 1, 2], 4)', expected: '11' },
        { input: 'linear_recurrence([3], [2], 4)', expected: '162' },
        { input: 'mat_pow(triangle, 2, 10**9 + 7)', expected: '[[2, 1, 1], [1, 2, 1], [1, 1, 2]]' },
      ],
    },
    {
      id: 'expected', title: 'Expected values: decisions, and a cycle solved by elimination',
      code: `def reroll_value(rerolls, sides=6):
    """Expected result of a die when you may re-roll up to 'rerolls' times (play optimally)."""
    keep_going = 0.0                          # value of rolling with no rolls left
    for _ in range(rerolls + 1):
        # see the face first, then choose: average of max(face, value of continuing)
        keep_going = sum(max(face, keep_going) for face in range(1, sides + 1)) / sides
    return keep_going

def walk_one_sweep(n):                        # wrong: E(i + 1) is read before it is known
    E = [0.0] * (n + 1)
    for i in range(1, n):
        E[i] = 1 + (E[i - 1] + E[i + 1]) / 2
    return E

def walk_exact(n):                            # E(i) = 1 + (E(i-1) + E(i+1)) / 2, E(0) = E(n) = 0
    # write E(i) = p[i] * E(i+1) + q[i] and eliminate from the left
    p, q = [0.0] * (n + 1), [0.0] * (n + 1)
    for i in range(1, n):
        d = 1 - p[i - 1] / 2
        p[i], q[i] = 0.5 / d, (1 + q[i - 1] / 2) / d
    E = [0.0] * (n + 1)
    for i in range(n - 1, 0, -1):
        E[i] = p[i] * E[i + 1] + q[i]
    return E

print([round(reroll_value(r), 4) for r in range(4)])
print(walk_one_sweep(4), [round(e, 6) for e in walk_exact(4)])
# [3.5, 4.25, 4.6667, 4.9444]
# [0.0, 1.0, 1.5, 1.75, 0.0] [0.0, 3.0, 4.0, 3.0, 0.0]`,
      walkthrough: [
        { lines: [3, 7], text: 'Backward induction on the number of rolls left. The `max` is inside the average because the face is visible when the decision is made.' },
        { lines: [9, 13], text: 'One pass treats the unknown right neighbour as 0. The dependency graph has cycles, so no single pass can be right.' },
        { lines: [15, 24], text: 'Substitute $E(i − 1) = p E(i) + q$ into the equation for $i$, solve for $E(i)$, then substitute back. This is Gaussian elimination for a three-diagonal system, $O(n)$.' },
      ],
      tests: [
        { input: 'round(reroll_value(1), 6)', expected: '4.25' },
        { input: 'round(walk_exact(10)[3], 6)', expected: '21.0' },
        { input: 'round(reroll_value(0, 2), 6)', expected: '1.5' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'DP on a DAG', worst: '$Θ(n + m)$', space: '$O(n + m)$', why: 'Each vertex leaves the queue once and each edge is read once. Extra state per vertex multiplies both.' },
      { operation: 'bounded knapsack, monotonic queue', worst: '$O(n · W)$', space: '$O(W)$', why: 'Per item every capacity enters and leaves one deque at most once, whatever the number of copies. Pseudo-polynomial, like all knapsacks.' },
      { operation: 'convex hull trick (sorted)', worst: '$O(n)$', space: '$O(n)$', why: 'Each line is pushed once and popped at most once, from either end. Queries in any order need a binary search: $O(n log n)$.' },
      { operation: 'Li Chao tree', worst: '$O(log U)$ per operation', space: '$O(min(n, U))$', why: 'One comparison per level of a tree over $U$ points; each insertion creates at most one node.' },
      { operation: 'divide-and-conquer optimisation', worst: '$O(K · n log n)$', space: '$O(n)$', why: 'On each of $log n$ levels the split ranges overlap only at end points: $O(n)$ scans per level.' },
      { operation: 'Knuth\'s optimisation', worst: '$O(n²)$', space: '$O(n²)$', why: 'For one length the windows telescope to at most $2n$ scans. Measured 157,173 instead of 10,666,600 at $n = 400$.' },
      { operation: 'matrix exponentiation', worst: '$O(k³ log n)$', space: '$O(k²)$', why: 'At most $2 log₂ n$ products of $k × k$ matrices, each $k³$ operations.' },
      { operation: 'expected value on a DAG / with cycles', worst: '$O(states · outcomes)$ / $O(s³)$', space: '$O(s)$ / $O(s²)$', why: 'One weighted sum per state on a DAG. General cycles need Gaussian elimination on $s$ unknowns.' },
    ],
    notes: [
      { t: 'p', text: '**What is being saved.** The states are unchanged in the first six rows. The gain comes from not looking at choices that are proved irrelevant: expired, dominated, off the envelope, or on the wrong side of a monotone split. That is why each speed-up is only as good as its proof.' },
      { t: 'p', text: '**Python note.** At equal complexity, D&C optimisation runs the innermost loop in the interpreter; a plain $O(n²)$ DP with a vectorised inner minimum may be competitive up to a few thousand elements. Measure before adding complexity.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Longest path along a topological order', level: 'beginner',
      problem: [{ t: 'p', text: 'Edges with weights: a→b 2, a→c 5, b→c 4, b→d 1, c→e 1, d→e 3. Find the longest path ending at each vertex.' }],
      steps: [
        { text: 'Order by Kahn: a, b, then c and d (both free after b), then e. Start with all values 0.', state: DAG_FIG },
        { text: 'a (0): b becomes 2, c becomes 5.' },
        { text: 'b (2): c becomes $max(5, 2 + 4) = 6$, d becomes 3. Here the two-edge path beats the direct edge.' },
        { text: 'c (6): e becomes 7. d (3): e stays $max(7, 3 + 3) = 7$.', state: G([['v', 'a', 'b', 'c', 'd', 'e'], ['best', '0', '2', '6', '3', '7'], ['from', '·', 'a', 'b', 'b', 'c']], [[1, 5]]) },
        { text: 'Answer 7. Following "from" backwards: e, c, b, a.' },
      ],
      takeaway: 'Processing in topological order guarantees that a value is final before it is used.',
    },
    {
      title: 'One bounded item with a deque', level: 'medium',
      problem: [{ t: 'p', text: 'After the items (4, weight 2) and (5, weight 3), `old` for capacities 0 to 8 is 0, 0, 4, 5, 5, 9, 9, 9, 9. Add an item with value 3, weight 2, 2 copies. Compute the even capacities.' }],
      steps: [
        { text: 'Residue 0: positions $s = 0 … 4$ are capacities 0, 2, 4, 6, 8 with old values 0, 4, 5, 9, 9. Keys $old − 3s$: 0, 1, −1, 0, −3.' },
        { text: '$s = 0$: deque [0]. new = 0. $s = 1$: key 1 removes key 0; deque [1]; new = $1 + 3 = 4$ (no copy is used).' },
        { text: '$s = 2$: key −1 goes to the back; front is still key 1 (position 1): new = $1 + 6 = 7$ = old[2] + one copy.' },
        { text: '$s = 3$: key 0 removes −1; the front, position 1, is within $3 − 2 = 1$: new = $1 + 9 = 10$ = old[2] + two copies. It beats old[6] = 9.' },
        { text: '$s = 4$: position 1 is below $4 − 2 = 2$ and expires. Front is key 0 (position 3): new = $0 + 12 = 12$ = old[6] + one copy: weight 2 + 3 + 2 = 7 ≤ 8.', state: G([['s', '0', '1', '2', '3', '4'], ['key', '0', '1', '−1', '0', '−3'], ['front', '0', '1', '1', '1', '3'], ['new', '0', '4', '7', '10', '12']], [[3, 5]]) },
      ],
      takeaway: 'Subtracting s · v makes the keys comparable; the window length is the number of copies plus one.',
    },
    {
      title: 'Lines and a hull by hand', level: 'hard',
      problem: [{ t: 'p', text: 'Towers have heights 1, 2, 3, 4, 5. Jumping from tower $j$ to a later tower $i$ costs $(h[i] − h[j])² + 6$. Find the cheapest way from the first to the last with the hull.' }],
      steps: [
        { text: '$f(i) = h[i]² + 6 + min(−2 h[j] · h[i] + f(j) + h[j]²)$. The first tower gives the line $(−2, 1)$.' },
        { text: '$x = 2$: $−4 + 1 = −3$, $f = 4 + 6 − 3 = 7$. New line $(−4, 7 + 4) = (−4, 11)$.' },
        { text: '$x = 3$: line 1 gives −5, line 2 gives −1. $f = 9 + 6 − 5 = 10$. New line $(−6, 19)$. Test line 2: $(19 − 1)(−2 + 4) = 36 ≤ (11 − 1)(−2 + 6) = 40$: remove it. Line 3 overtakes line 1 at $x = 4.5$, before line 2 would (5).' },
        { text: '$x = 4$: line 1 gives −7, line 3 gives −5. $f = 16 + 6 − 7 = 15$. New line $(−8, 31)$. Test line 3: $(31 − 1)(−2 + 6) = 120 ≤ (19 − 1)(−2 + 8) = 108$ is false: keep it.' },
        { text: '$x = 5$: line 1 gives −9, line 3 gives −11, so line 1 is popped from the front; the line of tower 4 gives −9. $f = 25 + 6 − 11 = 20$: jumps 1 → 3 → 5, cost $10 + 10$.', state: G([['tower', '1', '2', '3', '4', '5'], ['f', '0', '7', '10', '15', '20'], ['line', 'kept', 'cut', 'kept', 'kept', '·']], [[1, 5]]) },
      ],
      takeaway: 'Each previous state is a line; the hull keeps those that are lowest somewhere, and the front pointer only moves forward.',
    },
    {
      title: 'Expected number of packs to collect 3 stickers', level: 'easy',
      problem: [{ t: 'p', text: 'Every pack contains one of 3 stickers, uniformly at random. How many packs do you expect to buy until you have all three?' }],
      steps: [
        { text: 'State: $h$ = number of different stickers you have. $E(3) = 0$.' },
        { text: 'With $h$ stickers, the pack is a repeat with probability $h/3$: $E(h) = 1 + (h/3) E(h) + (1 − h/3) E(h + 1)$. A self-loop: solve for $E(h)$ to get $E(h) = 3/(3 − h) + E(h + 1)$.' },
        { text: '$E(2) = 3 + 0 = 3$. $E(1) = 3/2 + 3 = 4.5$. $E(0) = 1 + 4.5 = 5.5$.', state: G([['h', '3', '2', '1', '0'], ['E(h)', '0', '3', '4.5', '5.5']], [[1, 4]]) },
        { text: 'In general the answer is $n (1 + 1/2 + … + 1/n) ≈ n ln n$. The last sticker alone costs $n$ packs on average.' },
      ],
      takeaway: 'A self-loop is one linear equation in one unknown; solve it on paper and the DP is a chain again.',
    },
    {
      title: 'From a plain recurrence to the right optimisation', level: 'interview',
      problem: [{ t: 'p', text: '"Split $n ≤ 10⁵$ positive tasks into at most $20$ consecutive batches to minimise the sum of squared batch totals." Argue from recurrence to algorithm.' }],
      steps: [
        { text: '**Plain DP:** $fₖ(i) = min$ over $j$ of $fₖ₋₁(j) + (P[i] − P[j])²$: $20 · 10¹⁰/2 = 10¹¹$ steps. Too slow.' },
        { text: '**Window?** No limit on batch size, so no monotonic queue.' },
        { text: '**Monotone split?** The cost satisfies QI because the tasks are positive ($2xz ≥ 0$). Divide and conquer: $20 · 10⁵ · 17 ≈ 3.4 · 10⁷$ steps. Milliseconds in C++, several seconds in Python.' },
        { text: '**Lines?** $(P[i] − P[j])²$ expands to $−2 P[j] P[i]$ + (terms in $j$) + (terms in $i$): yes, with sorted slopes and queries. One hull per layer: $20 · 10⁵ = 2 · 10⁶$ steps.' },
        { text: '**"At most" versus "exactly":** with positive tasks, splitting a batch lowers the sum of squares, so exactly $min(20, n)$ batches is optimal. Say so instead of taking a minimum by habit.' },
        { text: '**Safety net:** keep the plain DP and compare on random small arrays.' },
      ],
      takeaway: 'Check the tools in order of simplicity, and state the property of the input (here: positive) that each one relies on.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Using a speed-up without checking its condition', blocks: [
      { t: 'p', text: 'All of these return wrong numbers without any error: D&C with negative elements (9 instead of 5), the hull pointer with negative elements (11 instead of 10), Knuth on matrix chain (10 instead of 9), a deque with a retreating window (3 instead of 2). Keep the plain DP and compare on small random inputs, **including** the kinds of input the constraints allow (zeros, negatives, ties).' },
    ] },
    { kind: 'mistake', title: 'Reading updated values within the same item or layer', blocks: [
      { t: 'p', text: 'In the bounded knapsack the keys must come from `old`, the row before this item. Reading `best` in place would combine two windows and allow more than $c$ copies. In D&C optimisation, `cur` must read only `prev`.' },
    ] },
    { kind: 'mistake', title: 'Comparing hull intersections with floating-point division', blocks: [
      { t: 'p', text: 'With values near $10¹²$ the quotients differ in digits a double does not have. Cross-multiply in integers. In C++ or Java the products can exceed 64 bits: use 128-bit arithmetic or a Li Chao tree, which multiplies only slope and $x$.' },
    ] },
    { kind: 'misconception', title: '"Memoization handles cycles"', blocks: [
      { t: 'p', text: 'It handles repeated subproblems, not circular ones. Returning a dummy value for a state in progress stores results that depend on the order of the calls: 3 instead of 2 on a 3-vertex graph. Detect the cycle, enlarge the state, or solve equations.' },
    ] },
    { kind: 'misconception', title: '"The expected value of the best is the best of the expected values"', blocks: [
      { t: 'p', text: 'With one re-roll, a die is worth 4.25, not 3.5. The order of max and average is the order of events: whatever you see before deciding goes outside your decision, inside the average.' },
    ] },
    { kind: 'edge-case', title: 'Off-by-one powers and short sequences', blocks: [
      { t: 'p', text: 'For $n < k$ return the given first values. The exponent is $n − k + 1$ when the starting vector ends at $f(k − 1)$. Test the first ten terms against a loop. In grouping DPs, more groups than elements is impossible: the value must stay infinite.' },
    ] },
    { kind: 'interview-pitfall', title: 'Starting with the optimisation', blocks: [
      { t: 'p', text: 'Present the plain recurrence, its cost, and why it is too slow. Only then name the property that removes work. An interviewer can follow "the window start never moves back" but not a hull that appears from nowhere.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'topological-sort', note: 'DP on a DAG: a value is final once all predecessors are processed.' },
    { pattern: 'monotonic-queue', note: 'The best key over a sliding window of previous states in $O(1)$ amortized.' },
    { pattern: 'knapsack', note: 'Bounded items: one deque per residue class mod the weight.' },
    { pattern: 'divide-and-conquer', note: 'Fixing the middle split narrows the ranges of both halves when splits are monotone.' },
    { pattern: 'dp-interval', note: 'Knuth\'s window reduces qualifying interval DPs from $O(n³)$ to $O(n²)$.' },
    { pattern: 'math', note: 'Matrix powers, linear equations for expectations, and the inequalities behind the proofs.' },
  ],

  // K — problems
  problems: [
    {
      id: 'advanced-dp/coupon-collector', title: 'Collect all stickers', level: 'beginner', patterns: ['math', 'dp-1d'],
      statement: [{ t: 'p', text: 'Each pack contains one of `n` stickers, chosen uniformly at random and independently. Return the expected number of packs needed to own all `n` stickers (accepted within $10⁻⁵$).' }],
      examples: [
        { input: 'n = 1', output: '1.0' },
        { input: 'n = 3', output: '5.5' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁵$'],
      hints: [
        'Only the number $h$ of different stickers owned matters, by symmetry.',
        'From $h$, a pack is new with probability $(n − h)/n$, otherwise you stay in the same state.',
        'Solve $E(h) = 1 + (h/n) E(h) + ((n − h)/n) E(h + 1)$ for $E(h)$.',
      ],
      bruteForce: {
        idea: 'Push the distribution of h forward pack by pack, and add up the probability of not being finished. Stop when it is negligible.',
        code: `def expected_packs(n):
    p = [1.0] + [0.0] * n                 # p[h]: probability of owning h stickers now
    expected = 0.0
    while 1 - p[n] > 1e-13:
        expected += 1 - p[n]              # one more pack is bought with this probability
        for h in range(n, 0, -1):
            p[h] = p[h] * h / n + p[h - 1] * (n - h + 1) / n
        p[0] = 0.0
    return expected`,
        time: '$O(n · t)$ for $t ≈ n ln n + 30n$ packs', space: '$O(n)$',
      },
      optimized: {
        idea: 'Solve the self-loop algebraically and add up the chain.',
        code: `def expected_packs(n):
    e = 0.0                               # E(n) = 0
    for h in range(n - 1, -1, -1):
        e += n / (n - h)                  # E(h) = n / (n - h) + E(h + 1)
    return e`,
        time: '$O(n)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Condition on the next pack. With probability $h/n$ it is a repeat and the situation is unchanged, so the remaining expectation is again $E(h)$. Moving that term to the left: $E(h) (n − h)/n = 1 + E(h + 1)(n − h)/n$, hence $E(h) = n/(n − h) + E(h + 1)$. Dividing is allowed because $E(h)$ is finite: the waiting time for a success of positive probability has a finite mean. The brute force uses $E[T] = Σ Pr(T > t)$, a different route to the same number.' },
      ],
      tests: [
        { input: 'round(expected_packs(1), 6)', expected: '1.0' },
        { input: 'round(expected_packs(2), 6)', expected: '3.0' },
        { input: 'round(expected_packs(3), 6)', expected: '5.5' },
        { input: 'round(expected_packs(10), 5)', expected: '29.28968' },
      ],
    },
    {
      id: 'advanced-dp/strange-coins', title: 'Toss strange coins', level: 'easy', patterns: ['math', 'dp-1d', 'knapsack'],
      statement: [{ t: 'p', text: 'Coin $i$ shows heads with probability `prob[i]`. Toss every coin once. Return the probability that exactly `target` coins show heads.' }],
      examples: [
        { input: 'prob = [0.4], target = 1', output: '0.4' },
        { input: 'prob = [0.5, 0.5, 0.5, 0.5, 0.5], target = 0', output: '0.03125' },
      ],
      constraints: ['$1 ≤ n ≤ 1000$', '$0 ≤ prob[i] ≤ 1$', '$0 ≤ target ≤ n$'],
      hints: [
        'After some coins, only the number of heads so far matters.',
        '$p(i, h) = p(i − 1, h)(1 − q) + p(i − 1, h − 1) q$ for a coin with heads probability $q$.',
        'One row is enough if $h$ goes downward, as in the 0/1 knapsack.',
      ],
      bruteForce: {
        idea: 'Add up all outcomes with the right number of heads.',
        code: `from itertools import product

def probability_of_heads(prob, target):
    total = 0.0
    for outcome in product((0, 1), repeat=len(prob)):
        if sum(outcome) == target:
            p = 1.0
            for q, heads in zip(prob, outcome):
                p *= q if heads else 1 - q
            total += p
    return total`,
        time: '$O(2ⁿ · n)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Forward probability DP over the number of heads, one rolling row.',
        code: `def probability_of_heads(prob, target):
    p = [1.0] + [0.0] * target            # p[h]: probability of exactly h heads so far
    for q in prob:
        for h in range(target, 0, -1):    # downward: read the previous coin's values
            p[h] = p[h] * (1 - q) + p[h - 1] * q
        p[0] *= 1 - q
    return p[target]`,
        time: '$O(n · target)$', space: '$O(target)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Having $h$ heads after a coin happens in two disjoint ways: $h$ before and tails, or $h − 1$ before and heads. The coin is independent of the earlier ones, so the probabilities multiply. Counts above `target` can be ignored because the number of heads never decreases. It is a 0/1 knapsack in which every item has weight 1, "take" and "skip" carry probabilities, and the values are added.' },
      ],
      tests: [
        { input: 'round(probability_of_heads([0.4], 1), 6)', expected: '0.4' },
        { input: 'round(probability_of_heads([0.5] * 5, 0), 6)', expected: '0.03125' },
        { input: 'round(probability_of_heads([0.2, 0.9, 1.0], 2), 6)', expected: '0.74' },
      ],
    },
    {
      id: 'advanced-dp/new-21', title: 'New 21 game', level: 'medium', patterns: ['math', 'sliding-window', 'dp-1d'],
      statement: [{ t: 'p', text: 'You start with 0 points and draw while you have **fewer than** `k` points. Each draw adds an integer from 1 to `max_pts`, uniformly at random. Return the probability that you end with at most `n` points.' }],
      examples: [
        { input: 'n = 10, k = 1, max_pts = 10', output: '1.0' },
        { input: 'n = 6, k = 1, max_pts = 10', output: '0.6' },
        { input: 'n = 21, k = 17, max_pts = 10', output: '0.73278' },
      ],
      constraints: ['$0 ≤ k ≤ n ≤ 10⁴$', '$1 ≤ M ≤ 10⁴$ for $M$ = `max_pts`'],
      hints: [
        'Let $p(x)$ be the probability of ever having exactly $x$ points.',
        '$p(x)$ is the average of $p$ over the previous `max_pts` values, but only those below $k$ (you stop at $k$).',
        'Consecutive windows differ by one entry at each end: maintain the sum.',
      ],
      bruteForce: {
        idea: 'Recurse on the current points.',
        code: `def new_21(n, k, max_pts):
    def win(x):                           # probability of ending with at most n from x
        if x >= k:
            return 1.0 if x <= n else 0.0
        return sum(win(x + d) for d in range(1, max_pts + 1)) / max_pts
    return win(0)`,
        time: 'exponential in $k$', space: '$O(k)$',
      },
      optimized: {
        idea: 'Forward probabilities with a sliding-window sum.',
        code: `def new_21(n, k, max_pts):
    if k == 0:
        return 1.0                        # no draw at all
    p = [1.0] + [0.0] * n
    window = 1.0                          # sum of p[x - max_pts .. x - 1] over values below k
    answer = 0.0
    for x in range(1, n + 1):
        p[x] = window / max_pts
        if x < k:
            window += p[x]                # we may draw again from x
        else:
            answer += p[x]                # the game stops at x
        if x - max_pts >= 0 and x - max_pts < k:
            window -= p[x - max_pts]
    return answer`,
        time: '$O(n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Points only increase, so the states form a DAG. The total $x$ is reached by a last draw $d$ from $x − d$, provided $x − d < k$; these events are disjoint for different $d$, each with probability $p(x − d)/M$, where $M$ is `max_pts`. The window holds exactly the sources that can still draw. The final totals are the $x$ with $k ≤ x ≤ n$, and they are disjoint outcomes. This is the additive version of window optimisation: sums, unlike maxima, can be updated by subtraction, so no deque is needed. Subtracting floats accumulates rounding errors (below $10⁻¹³$ against exact fractions in our tests), well within the tolerance.' },
      ],
      tests: [
        { input: 'round(new_21(10, 1, 10), 5)', expected: '1.0' },
        { input: 'round(new_21(6, 1, 10), 5)', expected: '0.6' },
        { input: 'round(new_21(3, 0, 4), 5)', expected: '1.0' },
        { input: 'round(new_21(5, 4, 3), 5)', expected: '0.80247' },
      ],
    },
    {
      id: 'advanced-dp/tromino', title: 'Domino and tromino tiling for huge n', level: 'medium', patterns: ['math', 'dp-1d'],
      statement: [{ t: 'p', text: 'Count the ways to tile a $2 × n$ board with 2 × 1 dominoes and L-shaped trominoes (three cells), rotations allowed, modulo $10⁹ + 7$.' }],
      examples: [
        { input: 'n = 3', output: '5' },
        { input: 'n = 1', output: '1' },
      ],
      constraints: ['$1 ≤ n ≤ 10¹⁸$'],
      hints: [
        'Cut the tiling at its **last** vertical line that crosses no tile. The part after it is an unbreakable block.',
        'Unbreakable blocks: one of width 1, one of width 2 (two horizontal dominoes), and two of every width from 3 on (a tromino at each end).',
        'Subtract the formula for $f(n − 1)$ from that for $f(n)$ to get $f(n) = 2 f(n − 1) + f(n − 3)$. Then use a 3 × 3 matrix.',
      ],
      bruteForce: {
        idea: 'Fill the first empty cell with every tile that fits.',
        code: `def num_tilings(n):
    shapes = [((0, 0), (1, 0)), ((0, 0), (0, 1)),                       # dominoes (row, col)
              ((0, 0), (1, 0), (0, 1)), ((0, 0), (1, 0), (1, 1)),       # trominoes whose first
              ((0, 0), (0, 1), (1, 1)), ((0, 0), (1, 0), (1, -1)),      # cell (by column, row)
              ((0, 0), (0, 1), (-1, 1))]                                # is (0, 0)
    full = [[False] * n for _ in range(2)]

    def fill():
        cell = next(((r, c) for c in range(n) for r in range(2) if not full[r][c]), None)
        if cell is None:
            return 1
        total = 0
        for shape in shapes:
            cells = [(cell[0] + r, cell[1] + c) for r, c in shape]
            if all(0 <= r < 2 and 0 <= c < n and not full[r][c] for r, c in cells):
                for r, c in cells:
                    full[r][c] = True
                total += fill()
                for r, c in cells:
                    full[r][c] = False
        return total
    return fill() % (10**9 + 7)`,
        time: 'exponential in $n$', space: '$O(n)$',
      },
      optimized: {
        idea: 'f(n) = 2 f(n − 1) + f(n − 3) by matrix exponentiation.',
        code: `def num_tilings(n):
    MOD = 10**9 + 7

    def mul(A, B):
        return [[sum(A[i][k] * B[k][j] for k in range(3)) % MOD for j in range(3)] for i in range(3)]

    first = [1, 1, 2]                     # f(0), f(1), f(2)
    if n < 3:
        return first[n]
    R = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]
    M = [[2, 0, 1], [1, 0, 0], [0, 1, 0]]
    e = n - 2
    while e:
        if e & 1:
            R = mul(R, M)
        M = mul(M, M)
        e >>= 1
    return (R[0][0] * 2 + R[0][1] * 1 + R[0][2] * 1) % MOD     # start (f(2), f(1), f(0))`,
        time: '$O(log n)$ products of 3 × 3 matrices', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Recurrence.** Every tiling splits uniquely at its last clean vertical cut into a tiling of width $n − b$ and an unbreakable block of width $b$. Width 1: one vertical domino. Width 2: two horizontal dominoes. Width $b ≥ 3$: such a block must start with a tromino that covers both cells of column 1 (a vertical domino gives a cut after column 1, two horizontal ones after column 2), then horizontal dominoes are forced one after another until a second tromino closes it; the first tromino has 2 orientations, so there are 2 blocks. Hence $f(n) = f(n − 1) + f(n − 2) + 2 (f(n − 3) + f(n − 4) + … + f(0))$. Subtracting the same formula for $n − 1$ gives $f(n) − f(n − 1) = f(n − 1) + f(n − 3)$ for $n ≥ 3$.' },
        { t: 'p', text: '**Power.** The step is a constant linear map, so $(f(n), f(n − 1), f(n − 2)) = M^(n − 2) · (f(2), f(1), f(0))$. The mod is applied after every product; addition and multiplication are compatible with it.' },
      ],
      tests: [
        { input: 'num_tilings(1)', expected: '1' },
        { input: 'num_tilings(3)', expected: '5' },
        { input: 'num_tilings(4)', expected: '11' },
        { input: 'num_tilings(7)', expected: '117' },
      ],
    },
    {
      id: 'advanced-dp/quadratic-climb', title: 'Climbing towers with quadratic cost', level: 'hard', patterns: ['dp-1d', 'math'],
      statement: [{ t: 'p', text: 'Towers have strictly increasing heights `h`. From tower $j$ you may jump to any later tower $i$ at cost $(h[i] − h[j])² + C$. Return the minimum cost to go from the first tower to the last.' }],
      examples: [
        { input: 'h = [1, 2, 3, 4, 5], C = 6', output: '20', explanation: '1 → 3 → 5: (4 + 6) twice.' },
        { input: 'h = [500000, 1000000], C = 1000000000000', output: '1250000000000' },
      ],
      constraints: ['$2 ≤ n ≤ 2 · 10⁵$', '$1 ≤ h[i] ≤ 10⁶$, strictly increasing', '$1 ≤ C ≤ 10¹²$'],
      hints: [
        'Write the $O(n²)$ recurrence and expand the square.',
        'Tower $j$ becomes the line with slope $−2 h[j]$ and intercept $f(j) + h[j]²$, queried at $x = h[i]$.',
        'Slopes strictly decrease and queries strictly increase: a deque of lines suffices.',
      ],
      bruteForce: {
        idea: 'Try every subset of intermediate towers.',
        code: `def min_climb(h, C):
    def go(i):                            # cheapest way from tower i to the last
        if i == len(h) - 1:
            return 0
        return min((h[j] - h[i]) ** 2 + C + go(j) for j in range(i + 1, len(h)))
    return go(0)`,
        time: '$O(2ⁿ)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Convex hull trick with a deque of lines.',
        code: `from collections import deque

def min_climb(h, C):
    hull = deque([(-2 * h[0], h[0] ** 2)])          # f(first) = 0
    f = 0
    for x in h[1:]:
        while len(hull) > 1 and hull[0][0] * x + hull[0][1] >= hull[1][0] * x + hull[1][1]:
            hull.popleft()
        f = hull[0][0] * x + hull[0][1] + x * x + C
        m3, b3 = -2 * x, f + x * x
        while len(hull) > 1:
            (m1, b1), (m2, b2) = hull[-2], hull[-1]
            if (b3 - b1) * (m1 - m2) > (b2 - b1) * (m1 - m3):
                break
            hull.pop()
        hull.append((m3, b3))
    return f`,
        time: '$O(n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '$f(i) = h[i]² + C + min$ over $j < i$ of $(−2 h[j]) h[i] + (f(j) + h[j]²)$, so $f(i)$ is a lower-envelope query. The three-line test removes only lines that are never strictly lowest (proof in the hull section). Popping from the front is safe: if line 2 is at least as low as line 1 at $x$ and has the smaller slope, it is at least as low for all larger $x$, and later queries are larger. Strictly increasing heights mean no equal slopes. If heights could decrease, the same lines would go into a Li Chao tree.' },
      ],
      tests: [
        { input: 'min_climb([1, 2, 3, 4, 5], 6)', expected: '20' },
        { input: 'min_climb([500000, 1000000], 1000000000000)', expected: '1250000000000' },
        { input: 'min_climb([1, 3, 4, 5, 10, 11, 12, 13], 5)', expected: '62' },
      ],
    },
    {
      id: 'advanced-dp/largest-color', title: 'Largest colour value in a directed graph', level: 'hard', patterns: ['topological-sort'],
      statement: [{ t: 'p', text: 'Vertex $i$ of a directed graph has the colour `colors[i]` (a lowercase letter). The value of a path is the largest number of its vertices that share one colour. Return the largest value of any path, or −1 if the graph contains a cycle.' }],
      examples: [
        { input: 'colors = "abaca", edges = [[0,1],[0,2],[2,3],[3,4]]', output: '3', explanation: '0 → 2 → 3 → 4 has three vertices coloured a.' },
        { input: 'colors = "a", edges = [[0,0]]', output: '-1' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁵$', '$0 ≤ m ≤ 10⁵$'],
      hints: [
        'Swap the two maximisations: for each **fixed** colour, find the path with the most vertices of that colour.',
        'State: (vertex, colour) → most vertices of that colour on a path ending at the vertex.',
        'Process in topological order; if Kahn does not output all vertices there is a cycle.',
      ],
      bruteForce: {
        idea: 'Walk every path by DFS, keeping the colour counts.',
        code: `def largest_color_value(colors, edges):
    n = len(colors)
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
    best = 0

    def dfs(u, on_path, counts):          # returns False when a cycle is met
        nonlocal best
        counts = {**counts, colors[u]: counts.get(colors[u], 0) + 1}
        best = max(best, max(counts.values()))
        for v in adj[u]:
            if v in on_path or not dfs(v, on_path | {v}, counts):
                return False
        return True

    return best if all(dfs(s, {s}, {}) for s in range(n)) else -1`,
        time: 'exponential (number of paths)', space: '$O(n)$ per path',
      },
      optimized: {
        idea: 'Kahn\'s algorithm with 26 counters per vertex.',
        code: `from collections import deque

def largest_color_value(colors, edges):
    n = len(colors)
    adj = [[] for _ in range(n)]
    indeg = [0] * n
    for u, v in edges:
        adj[u].append(v)
        indeg[v] += 1
    count = [[0] * 26 for _ in range(n)]  # count[v][c]: best over paths ending at v
    queue = deque(v for v in range(n) if indeg[v] == 0)
    done = best = 0
    while queue:
        u = queue.popleft()
        done += 1
        count[u][ord(colors[u]) - 97] += 1          # u itself, after all predecessors
        best = max(best, max(count[u]))
        for v in adj[u]:
            cv, cu = count[v], count[u]
            for c in range(26):
                if cu[c] > cv[c]:
                    cv[c] = cu[c]
            indeg[v] -= 1
            if indeg[v] == 0:
                queue.append(v)
    return best if done == n else -1`,
        time: '$O(26 · (n + m))$', space: '$O(26 · n + m)$',
      },
      whyItWorks: [
        { t: 'p', text: 'The answer is the maximum over paths and over colours, and the two maxima can be exchanged. For a fixed colour the vertex weight is 1 or 0 and the task is the heaviest path in a DAG. The 26 values of one vertex may come from 26 different paths; that is fine, because each is used on its own. When $u$ is removed from the queue, all its predecessors have contributed, so its counters are final after adding its own colour. Keeping only "the best colour so far" would be too small a state: a colour that is behind now may win later.' },
      ],
      tests: [
        { input: "largest_color_value('abaca', [[0, 1], [0, 2], [2, 3], [3, 4]])", expected: '3' },
        { input: "largest_color_value('a', [[0, 0]])", expected: '-1' },
        { input: "largest_color_value('abc', [])", expected: '1' },
        { input: "largest_color_value('aabbb', [[0, 1], [1, 2], [2, 3], [3, 4]])", expected: '3' },
      ],
    },
    {
      id: 'advanced-dp/mailboxes', title: 'Allocate mailboxes', level: 'interview', patterns: ['dp-1d', 'sorting', 'divide-and-conquer'],
      statement: [{ t: 'p', text: '`houses` lists distinct positions on a street. Place `k` mailboxes anywhere so that the sum over all houses of the distance to the nearest mailbox is as small as possible. Return that sum.' }],
      examples: [
        { input: 'houses = [1, 4, 8, 10, 20], k = 3', output: '5', explanation: 'Mailboxes at 3, 9 and 20.' },
        { input: 'houses = [2, 3, 5, 12, 18], k = 2', output: '9' },
      ],
      constraints: ['$1 ≤ k ≤ n ≤ 2000$', '$1 ≤ houses[i] ≤ 10⁴$, distinct'],
      hints: [
        'Sort. In an optimal solution each mailbox serves a consecutive group of houses.',
        'For one group the best position is the median; with prefix sums its cost is $O(1)$.',
        'Layered DP over groups, $O(k n²)$. For $n = 2000$ use the monotone split points.',
      ],
      bruteForce: {
        idea: 'Some optimal solution puts every mailbox at a house (the median of its group), so try all sets of k houses.',
        code: `from itertools import combinations

def min_distance(houses, k):
    return min(sum(min(abs(h - m) for m in boxes) for h in houses)
               for boxes in combinations(houses, k))`,
        time: '$O(C(n, k) · n · k)$', space: '$O(k)$',
      },
      optimized: {
        idea: 'Layered DP with median costs from prefix sums, sped up by divide-and-conquer optimisation.',
        code: `def min_distance(houses, k):
    houses = sorted(houses)
    n = len(houses)
    P = [0]
    for h in houses:
        P.append(P[-1] + h)

    def cost(j, i):                       # one mailbox for houses j..i-1, at the median
        m = (j + i) // 2
        left = houses[m] * (m - j) - (P[m] - P[j])
        right = P[i] - P[m] - houses[m] * (i - m)
        return left + right

    INF = float('inf')
    prev = [0] + [INF] * n

    def solve(lo, hi, opt_lo, opt_hi):
        if lo > hi:
            return
        mid = (lo + hi) // 2
        best, split = INF, opt_lo
        for j in range(opt_lo, min(mid - 1, opt_hi) + 1):
            c = prev[j] + cost(j, mid)
            if c < best:
                best, split = c, j
        cur[mid] = best
        solve(lo, mid - 1, opt_lo, split)
        solve(mid + 1, hi, split, opt_hi)

    for _ in range(k):
        cur = [INF] * (n + 1)
        solve(1, n, 0, n - 1)
        prev = cur
    return prev[n]`,
        time: '$O(n log n + k · n log n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Groups are consecutive.** The houses nearest to a given mailbox are those between two midpoints, an interval. **Median.** Moving the box right by a small step changes the cost by (houses to the left) − (houses to the right), so any median is optimal.' },
        { t: 'p', text: '**QI.** Let $a ≤ b < c ≤ d$, let $p$ be the best position for houses $a … d − 1$ and $q$ the median house of $b … c − 1$. If $q ≤ p$, serve $a … c − 1$ from $q$ and $b … d − 1$ from $p$. Compared with $w(a, d) + w(b, c)$, only the houses $a … b − 1$ change, from $p$ to $q$. They lie at or left of $q ≤ p$, so they get no worse. If $q > p$, the mirror argument moves the houses $c … d − 1$ from $p$ to $q$. Hence $w(a, c) + w(b, d) ≤ w(a, d) + w(b, c)$. For $b = c$ it says that splitting a group does not raise the cost, which is clear. QI makes the splits monotone, so the D&C optimisation is valid. In an interview, the $O(k n²)$ DP with $O(1)$ costs is a complete answer; the speed-up is a bonus.' },
      ],
      tests: [
        { input: 'min_distance([1, 4, 8, 10, 20], 3)', expected: '5' },
        { input: 'min_distance([2, 3, 5, 12, 18], 2)', expected: '9' },
        { input: 'min_distance([7, 4, 6, 1], 1)', expected: '8' },
        { input: 'min_distance([3, 6, 14, 10], 4)', expected: '0' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'mcq', id: 'kc-window', prompt: [{ t: 'p', text: '$f(i) = a[i] + min f(j)$ over $i − k[i] ≤ j < i$. When is a monotonic queue valid?' }], options: [
        { text: 'When $i − k[i]$ never decreases as $i$ grows', correct: true, why: 'Then an index popped from the front is never needed again.' },
        { text: 'Always', correct: false, why: 'With $k = [1, 1, 1, 3]$ and all costs 1 it returns 3 instead of 2: index 0 was discarded too early.' },
        { text: 'Only when all $k[i]$ are equal', correct: false, why: 'Equal values are sufficient, not necessary: the window start only has to be non-decreasing.' },
        { text: 'When $a$ is sorted', correct: false, why: 'The deque handles arbitrary values; the condition is on the windows.' },
      ] },
      { type: 'short', id: 'kc-qi', prompt: [{ t: 'p', text: 'With piece sums $x, y, z$, by how much does $(x+y+z)² + y²$ exceed $(x+y)² + (y+z)²$? Give the value for $x = 3, y = 5, z = 2$.' }], accept: ['12'], why: 'The difference is $2xz = 12$. It is non-negative whenever $x$ and $z$ have the same sign, which is why non-negative elements are required.' },
      { type: 'truefalse', id: 'kc-knuth', prompt: [{ t: 'p', text: 'Knuth\'s window $[opt(i, j − 1), opt(i + 1, j)]$ can be used for matrix-chain multiplication.' }], answer: false, why: 'Its added cost depends on the split $k$. On dimensions $[1, 1, 2, 3, 1]$ the window returns 10 instead of 9.' },
      { type: 'short', id: 'kc-reroll', prompt: [{ t: 'p', text: 'A coin shows 1 or 2 with equal probability. You may toss once more if you do not like the first result. What is the expected final value under optimal play?' }], accept: ['1.75', '7/4'], why: 'Continuing is worth 1.5. Keep a 2, re-toss a 1: $(1.5 + 2)/2 = 1.75$.' },
    ],
    mcqs: [
      { type: 'complexity', id: 'cx-matrix', prompt: [{ t: 'p', text: 'A state machine with 6 modes and constant transitions runs for $n = 10¹⁵$ steps. What does matrix exponentiation cost?' }], options: [
        { text: 'About $6³ · 2 · log₂ n ≈ 2 · 10⁴$ multiplications', correct: true, why: '$log₂ 10¹⁵ ≈ 50$, at most two products per bit, 216 multiplications each.' },
        { text: '$6 · 10¹⁵$', correct: false, why: 'That is the step-by-step DP.' },
        { text: '$6^(50)$', correct: false, why: 'The matrix size stays 6 × 6 under multiplication.' },
        { text: '$O(1)$', correct: false, why: 'The number of squarings grows with the bit length of $n$.' },
      ] },
      { type: 'mcq', id: 'mcq-tool', prompt: [{ t: 'p', text: '$f(i) = min$ over $j < i$ of $f(j) + h[i] · c[j]$, where $h$ and $c$ are in arbitrary order. Which tool applies directly?' }], options: [
        { text: 'A Li Chao tree over the values of $h$', correct: true, why: 'Each $j$ is the line $c[j] · x + f(j)$, queried at $x = h[i]$, with no order on slopes or queries.' },
        { text: 'A monotonic queue', correct: false, why: 'The value of a candidate depends on $i$ through $h[i]$, so there is no fixed key.' },
        { text: 'The hull with a moving front pointer', correct: false, why: 'It needs sorted slopes and sorted queries.' },
        { text: 'Matrix exponentiation', correct: false, why: 'The step contains a minimum over a growing set and changes with $i$.' },
      ] },
      { type: 'trace', id: 'trace-deque', prompt: [{ t: 'p', text: 'One bounded item with value 2, weight 1 and 2 copies. What does this print?' }], code: `from collections import deque
old, v, c = [0, 5, 5, 6, 9], 2, 2
dq, new = deque(), []
for s in range(5):
    key = old[s] - s * v
    while dq and dq[-1][1] <= key:
        dq.pop()
    dq.append((s, key))
    if dq[0][0] < s - c:
        dq.popleft()
    new.append(dq[0][1] + s * v)
print(new)`, answer: '[0, 5, 7, 9, 9]', why: 'The keys are 0, 3, 1, 0, 1. Window maxima (last 3): 0, 3, 3, 3, 1. Adding 2s: 0, 5, 7, 9, 9. At $s = 4$ position 1 has expired.' },
      { type: 'mcq', id: 'mcq-cycle', prompt: [{ t: 'p', text: 'In an expected-value problem, state A can lead to B and B can lead back to A. What is right?' }], options: [
        { text: 'Write one equation per state and solve them together', correct: true, why: 'The dependencies form a cycle, but the equations are linear and have a unique solution when an end state is reached with probability 1.' },
        { text: 'Memoize and return 0 for a state in progress', correct: false, why: 'That silently drops the contribution of returning; the one-sweep random walk gave 1, 1.5, 1.75 instead of 3, 4, 3.' },
        { text: 'It has no solution', correct: false, why: 'Expected values are finite here, as in the coupon collector\'s self-loop.' },
        { text: 'Process the states in topological order', correct: false, why: 'A cycle has no topological order.' },
      ] },
      { type: 'truefalse', id: 'tf-dc', prompt: [{ t: 'p', text: 'If $opt(i) ≤ opt(i + 1)$ holds in every layer, divide-and-conquer optimisation is correct even if the cost does not satisfy the quadrangle inequality.' }], answer: true, why: 'QI is a convenient sufficient condition. The algorithm uses only the monotonicity of the splits.' },
    ],
    conceptual: [
      { id: 'con-dc', question: 'State the quadrangle inequality, prove that it makes the best split of $fₖ(i) = min fₖ₋₁(j) + w(j, i)$ monotone, and explain how this gives $O(n log n)$ per layer. Then give an input for which the squared-sum cost breaks it.',
        modelAnswer: [
          { t: 'p', text: 'QI: $w(a, c) + w(b, d) ≤ w(a, d) + w(b, c)$ for $a ≤ b ≤ c ≤ d$. Let $p$ be the smallest best split for $i$ and $j < p$. QI on $(j, p, i, i + 1)$ gives $w(p, i + 1) − w(j, i + 1) ≤ w(p, i) − w(j, i)$. Adding $f(p) − f(j)$ on both sides: the advantage of $p$ over $j$ at $i + 1$ is at least the strict advantage at $i$, so $j$ is not optimal at $i + 1$. Hence $opt(i) ≤ opt(i + 1)$. Compute $opt(mid)$ by a scan, then restrict the left half to splits up to it and the right half to splits from it. On each recursion level the ranges share only end points, $O(n)$ in total, and there are $log n$ levels. For squared sums the QI gap is $2xz$, negative when the outer pieces have opposite signs: $[−1, −2, −2, 2]$ with 2 groups gives 9 instead of 5.' },
        ],
        rubric: ['QI with the index order', 'Difference argument with the strict inequality', 'Recursion with narrowed ranges', 'Cost per level', 'Correct failing input and reason'] },
      { id: 'con-expect', question: 'How do you set up an expected-value DP? Cover the direction, decisions by a player, self-loops and longer cycles, with one numerical example each for decisions and cycles.',
        modelAnswer: [
          { t: 'p', text: 'Define $E(s)$ as the expected future cost from state $s$, with $E = 0$ at the end. Conditioning on the next outcome gives $E(s) = cost + Σ Pr · E(next)$, evaluated from the end backwards when the states form a DAG. When a player decides after seeing an outcome, take the max inside the average: a die with one re-roll is worth the mean of $max(face, 3.5) = 4.25$, not 3.5. A self-loop with probability $q$ is solved algebraically: $E = 1/(1 − q) + E(next)$; this gives 5.5 packs for 3 stickers. Longer cycles give simultaneous linear equations: for the walk on 0 … 4 the solution is 3, 4, 3, while one left-to-right sweep gives 1, 1.5, 1.75. Use elimination or iterate to convergence.' },
        ],
        rubric: ['State and backward equation', 'Max inside the average, 4.25', 'Self-loop algebra', 'Linear system for cycles with numbers'] },
    ],
    codingExercises: [
      { id: 'ex-optimal-bst', prompt: [{ t: 'p', text: 'Sorted keys $0 … n − 1$ are searched `freq[i]` times. A key at depth $d$ (root = 1) costs $d$ comparisons per search. Write `optimal_bst(freq)`: the minimum total cost over all binary search trees, in $O(n²)$ with Knuth\'s window. Here the choice is the **root** $r$: $f(i, j) = w(i, j) + min$ over $i ≤ r ≤ j$ of $f(i, r − 1) + f(r + 1, j)$.' }],
        starterCode: `def optimal_bst(freq):
    # your code here
    pass`,
        solution: `def optimal_bst(freq):
    n = len(freq)
    P = [0]
    for x in freq:
        P.append(P[-1] + x)
    f = [[0] * (n + 1) for _ in range(n + 1)]     # f[i][j]: keys i..j-1, f[i][i] = 0
    root = [[0] * (n + 1) for _ in range(n + 1)]
    for i in range(n):
        f[i][i + 1], root[i][i + 1] = freq[i], i
    for length in range(2, n + 1):
        for i in range(n - length + 1):
            j = i + length
            best = float('inf')
            for r in range(root[i][j - 1], root[i + 1][j] + 1):
                c = f[i][r] + f[r + 1][j]
                if c < best:
                    best, root[i][j] = c, r
            f[i][j] = best + P[j] - P[i]          # every key is one level deeper
    return f[0][n]`,
        tests: [
          { input: 'optimal_bst([34, 8, 50])', expected: '142' },
          { input: 'optimal_bst([4, 2, 6, 3])', expected: '26' },
          { input: 'optimal_bst([7])', expected: '7' },
          { input: 'optimal_bst([1, 1, 1])', expected: '5' },
        ] },
      { id: 'ex-min-plus', prompt: [{ t: 'p', text: 'Write `cheapest_exact(n, edges, s, t, k)`: the minimum cost of a walk from `s` to `t` with **exactly** `k` directed edges ($k ≤ 10¹⁸$, $n ≤ 50$, non-negative weights), or −1. Use matrix powers with (min, +). What is the identity matrix here?' }],
        starterCode: `def cheapest_exact(n, edges, s, t, k):
    # your code here
    pass`,
        solution: `def cheapest_exact(n, edges, s, t, k):
    INF = float('inf')

    def mul(A, B):                            # (min, +) product: join two walks
        cols = list(zip(*B))
        return [[min(x + y for x, y in zip(row, col)) for col in cols] for row in A]

    M = [[INF] * n for _ in range(n)]
    for u, v, w in edges:
        M[u][v] = min(M[u][v], w)
    R = [[0 if i == j else INF for j in range(n)] for i in range(n)]    # 0 edges
    while k:
        if k & 1:
            R = mul(R, M)
        M = mul(M, M)
        k >>= 1
    return R[s][t] if R[s][t] < INF else -1`,
        tests: [
          { input: 'cheapest_exact(3, [(0, 1, 2), (1, 2, 2), (0, 2, 9)], 0, 2, 1)', expected: '9' },
          { input: 'cheapest_exact(3, [(0, 1, 2), (1, 2, 2), (0, 2, 9)], 0, 2, 2)', expected: '4' },
          { input: 'cheapest_exact(2, [(0, 1, 1), (1, 0, 3)], 0, 0, 10**12)', expected: '2000000000000' },
          { input: 'cheapest_exact(2, [(0, 1, 1)], 0, 1, 5)', expected: '-1' },
        ] },
      { id: 'ex-soup', prompt: [{ t: 'p', text: 'Two soups A and B hold `n` ml each ($0 ≤ n ≤ 2000$). Each turn one of four operations is chosen with probability ¼: serve (100, 0), (75, 25), (50, 50) or (25, 75) ml of (A, B); if a soup has less left, serve what remains. Stop when a soup is empty. Write `soup(n)`: Pr(A empties first) + ½ · Pr(both empty in the same turn).' }],
        starterCode: `def soup(n):
    # your code here
    pass`,
        solution: `from functools import cache

def soup(n):
    units = (n + 24) // 25                    # servings are multiples of 25 ml

    @cache
    def go(a, b):
        if a <= 0 and b <= 0:
            return 0.5
        if a <= 0:
            return 1.0
        if b <= 0:
            return 0.0
        return (go(a - 4, b) + go(a - 3, b - 1) + go(a - 2, b - 2) + go(a - 1, b - 3)) / 4
    return go(units, units)`,
        tests: [
          { input: 'round(soup(50), 5)', expected: '0.625' },
          { input: 'round(soup(100), 5)', expected: '0.71875' },
          { input: 'round(soup(0), 5)', expected: '0.5' },
        ] },
    ],
    masteryChallenge: {
      id: 'advanced-dp/robots-factories', title: 'Repair robots with limited factories', level: 'hard', patterns: ['monotonic-queue', 'sorting', 'dp-2d'],
      statement: [{ t: 'p', text: '`robot[i]` is the position of a broken robot on a line; `factory[j] = [position, limit]` can repair at most `limit` robots. Assign every robot to a factory within the limits so that the total distance is minimal, and return it. The limits suffice for all robots. Aim for $O(n · m)$ after sorting.' }],
      examples: [
        { input: 'robot = [0, 4, 6], factory = [[2, 2], [6, 2]]', output: '4', explanation: '0 and 4 go to 2 (2 + 2), 6 stays.' },
        { input: 'robot = [1, -1], factory = [[-2, 1], [2, 1]]', output: '2' },
      ],
      constraints: ['$1 ≤ n, m ≤ 100$ in the original; design for $2000$', '$−10⁹ ≤$ positions $≤ 10⁹$', '$0 ≤ limit ≤ n$'],
      hints: [
        'Sort both lists. Show that assignments can be uncrossed: each factory gets a consecutive group of robots.',
        '$f(j, i)$ = minimum for the first $i$ robots and first $j$ factories $= min$ over $0 ≤ t ≤ limit$ of $f(j − 1, i − t)$ + cost of the last $t$ robots.',
        'With $D[i]$ = total distance of the first $i$ robots to factory $j$, the cost is $D[i] − D[i − t]$. Now the key $f(j − 1, q) − D[q]$ depends on $q$ only.',
      ],
      bruteForce: {
        idea: 'Try every factory for every robot.',
        code: `def min_total_distance(robot, factory):
    left = [limit for _, limit in factory]

    def go(i):
        if i == len(robot):
            return 0
        best = float('inf')
        for j, (pos, _) in enumerate(factory):
            if left[j]:
                left[j] -= 1
                best = min(best, abs(robot[i] - pos) + go(i + 1))
                left[j] += 1
        return best
    return go(0)`,
        time: '$O(mⁿ)$', space: '$O(n + m)$',
      },
      optimized: {
        idea: 'Sort, then one monotonic queue per factory.',
        code: `from collections import deque

def min_total_distance(robot, factory):
    robot = sorted(robot)
    n = len(robot)
    INF = float('inf')
    f = [0] + [INF] * n                       # no factories: only 0 robots possible
    for pos, limit in sorted(factory):
        D = [0]
        for r in robot:
            D.append(D[-1] + abs(r - pos))
        g = [INF] * (n + 1)
        dq = deque()                          # indices q with increasing f[q] - D[q]
        for i in range(n + 1):
            if f[i] < INF:                    # q = i: this factory repairs nobody after i
                while dq and f[dq[-1]] - D[dq[-1]] >= f[i] - D[i]:
                    dq.pop()
                dq.append(i)
            while dq and dq[0] < i - limit:
                dq.popleft()
            if dq:
                g[i] = D[i] + f[dq[0]] - D[dq[0]]
        f = g
    return f[n]`,
        time: '$O(n log n + m log m + n · m)$', space: '$O(n + m)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Uncrossing.** Suppose robots $r ≤ r\'$ are assigned to factories $p\' ≥ p$ in crossed order: $r → p\'$, $r\' → p$. Exchanging them does not increase the total: $|r − p| + |r\' − p\'| ≤ |r − p\'| + |r\' − p|$. This is a quadrangle inequality for the distance (check the cases by position; for four points on a line, matching in order is optimal). The loads of the factories do not change. Each exchange removes at least one inversion, so repeating it ends with a sorted assignment, in which every factory serves a consecutive group.' },
        { t: 'p', text: '**Recurrence.** The last group, of size $t ≤ limit$, consists of robots $q … i − 1$ with $q = i − t$, at cost $D[i] − D[q]$. So $f(j, i) = D[i] + min$ over $i − limit ≤ q ≤ i$ of $f(j − 1, q) − D[q]$. **Condition for the deque:** the key does not depend on $i$, and both window ends $i − limit$ and $i$ increase. Infeasible $q$ (infinite value) are never pushed. A factory with limit 0 has the window $q = i$ and copies $f$. Distances are used only through sums, so negative positions are fine.' },
        { t: 'p', text: '**Cost.** Each index enters and leaves the deque once per factory: $O(n)$ per factory instead of $O(n · limit)$.' },
      ],
      tests: [
        { input: 'min_total_distance([0, 4, 6], [[2, 2], [6, 2]])', expected: '4' },
        { input: 'min_total_distance([1, -1], [[-2, 1], [2, 1]])', expected: '2' },
        { input: 'min_total_distance([5, 5, 5], [[5, 1], [9, 0], [0, 2]])', expected: '10' },
        { input: 'min_total_distance([9, 11, 99, 101], [[10, 1], [7, 1], [14, 1], [100, 1], [96, 1], [103, 1]])', expected: '6' },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      '**Every DP is a DAG of states.** On a graph input: topological order first, then one relaxation per edge, $O(n + m)$. A cycle invalidates it; "0 while in progress" returned 3 instead of 2. Enlarge the state, condense, or solve equations.',
      '**Monotonic queue:** window of candidates with keys independent of $i$, and **window ends that never move back**. Bounded knapsack: one deque per residue mod $w$, key $old[r + q w] − q v$, $O(n W)$ (0.020 s vs 2.80 s).',
      '**Convex hull trick:** product terms $m(j) · x(i) + b(j)$ are lines. Sorted slopes and sorted queries → deque, $O(n)$. Remove line 2 iff $(b₃ − b₁)(m₁ − m₂) ≤ (b₂ − b₁)(m₁ − m₃)$. **Li Chao:** any order, needs functions that cross at most once.',
      '**Quadrangle inequality** $w(a, c) + w(b, d) ≤ w(a, d) + w(b, c)$ ⇒ monotone splits ⇒ **D&C optimisation**, $O(K n log n)$. Squared sums: gap $2xz$, so non-negative elements are required (9 vs 5 otherwise).',
      '**Knuth:** interval DP with $w(i, j)$ independent of $k$, QI and monotone under inclusion ⇒ scan $[opt(i, j − 1), opt(i + 1, j)]$, $O(n²)$. Not for matrix chain (10 vs 9).',
      '**Matrix power:** $v(n) = Mⁿ v(0)$ for a **constant** linear step, $O(k³ log n)$. Coefficients that change with $n$ break it ($5⁵$ vs $5!$). (min, +) works too.',
      '**Expected value:** $E(s) = cost + Σ Pr · E(next)$, backwards. Decisions: max inside the average (4.25 vs 3.5). Self-loop: $E = 1/(1 − q) + E\'$. Longer cycles: linear equations.',
      '**Method:** plain recurrence → check the condition (proof or exhaustive small test) → optimise → compare with the plain version on random inputs, including negatives and ties.',
    ],
    complexity: [
      { operation: 'DAG DP', worst: '$Θ(n + m)$', space: '$O(n + m)$', why: 'One relaxation per edge.' },
      { operation: 'monotonic queue / sorted hull', worst: '$O(n)$', space: '$O(n)$', why: 'Each candidate enters and leaves once.' },
      { operation: 'Li Chao', worst: '$O(log U)$ per operation', space: '$O(n)$', why: 'One node per level.' },
      { operation: 'D&C optimisation', worst: '$O(K n log n)$', space: '$O(n)$', why: '$O(n)$ scans per recursion level.' },
      { operation: 'Knuth', worst: '$O(n²)$', space: '$O(n²)$', why: 'Windows telescope.' },
      { operation: 'matrix power', worst: '$O(k³ log n)$', space: '$O(k²)$', why: 'Repeated squaring.' },
    ],
    templates: [
      { id: 'tpl-dc', title: 'Divide-and-conquer optimisation, any cost with monotone splits', code: `def layered(n, K, w):
    """min cost of splitting 0..n-1 into K groups; w(j, i) = cost of j..i-1."""
    INF = float('inf')
    prev = [0] + [INF] * n
    def solve(lo, hi, a, b):
        if lo > hi:
            return
        mid = (lo + hi) // 2
        cur[mid], s = min((prev[j] + w(j, mid), j) for j in range(a, min(mid - 1, b) + 1))
        solve(lo, mid - 1, a, s)
        solve(mid + 1, hi, s, b)
    for _ in range(K):
        cur = [INF] * (n + 1)
        solve(1, n, 0, n - 1)
        prev = cur
    return prev[n]

print(layered(4, 2, lambda j, i: (i - j) ** 2))
# 8` },
      { id: 'tpl-hull', title: 'Monotone hull for minimum (slopes decrease, x increases)', code: `from collections import deque

class MonotoneHull:
    def __init__(self):
        self.q = deque()
    def add(self, m, b):
        q = self.q
        if q and q[-1][0] == m:
            if q[-1][1] <= b:
                return
            q.pop()
        while len(q) > 1 and ((b - q[-2][1]) * (q[-2][0] - q[-1][0])
                              <= (q[-1][1] - q[-2][1]) * (q[-2][0] - m)):
            q.pop()
        q.append((m, b))
    def query(self, x):
        q = self.q
        while len(q) > 1 and q[0][0] * x + q[0][1] >= q[1][0] * x + q[1][1]:
            q.popleft()
        return q[0][0] * x + q[0][1]

h = MonotoneHull()
for m, b in [(-2, 1), (-4, 11), (-6, 19)]:
    h.add(m, b)
print(h.query(4), h.query(5))
# -7 -11` },
      { id: 'tpl-qi', title: 'Check the quadrangle inequality on a small input', code: `def satisfies_qi(w, n):
    """w(j, i) for 0 <= j <= i <= n. Adjacent quadruples are enough."""
    return all(w(a, c) + w(a + 1, c + 1) <= w(a, c + 1) + w(a + 1, c)
               for a in range(n) for c in range(a + 1, n))

def squared(a):
    P = [0]
    for x in a:
        P.append(P[-1] + x)
    return lambda j, i: (P[i] - P[j]) ** 2

print(satisfies_qi(squared([3, 1, 4, 1]), 4), satisfies_qi(squared([-1, -2, -2, 2]), 4))
# True False` },
    ],
  },

  flashcards: [
    { id: 'fc-dag', front: 'DP on a DAG: order and cost?', back: 'Topological order; each edge relaxed once, O(n + m). On a cycle, Kahn outputs fewer than n vertices.' },
    { id: 'fc-window', front: 'Condition for monotonic-queue optimisation?', back: 'The key of a candidate does not depend on i, and both ends of the window never move back.' },
    { id: 'fc-bounded', front: 'Bounded knapsack in O(nW)?', back: 'Per residue r mod w: key old[r + q·w] − q·v, window of c + 1 positions, add back s·v.' },
    { id: 'fc-line', front: 'When does the convex hull trick apply?', back: 'The transition is a product m(j)·x(i) + b(j). Sorted slopes and queries give O(n) with a deque.' },
    { id: 'fc-lichao', front: 'What does a Li Chao tree require?', back: 'Any two functions cross at most once, and a known range of query points. No ordering.' },
    { id: 'fc-qi', front: 'Quadrangle inequality?', back: 'w(a, c) + w(b, d) ≤ w(a, d) + w(b, c) for a ≤ b ≤ c ≤ d. It implies monotone best splits.' },
    { id: 'fc-dc', front: 'Divide-and-conquer optimisation?', back: 'Find opt(mid) by scanning, restrict the left half to splits ≤ it and the right half to splits ≥ it. O(n log n) per layer.' },
    { id: 'fc-knuth', front: 'Knuth\'s window and its conditions?', back: '[opt(i, j−1), opt(i+1, j)]; w independent of k, QI, monotone under inclusion. O(n²).' },
    { id: 'fc-matrix', front: 'n-th term of a k-term linear recurrence?', back: 'Companion matrix to the power n − k + 1: O(k³ log n). Coefficients must be constant.' },
    { id: 'fc-reroll', front: 'Value of a die with one re-roll?', back: '4.25 = average of max(face, 3.5). The max goes inside the average.' },
    { id: 'fc-coupon', front: 'Expected packs for n stickers?', back: 'n(1 + 1/2 + … + 1/n), from the self-loop E(h) = n/(n − h) + E(h + 1).' },
    { id: 'fc-neg', front: 'Why do negative elements break squared-sum speed-ups?', back: 'The QI gap is 2xz, negative for opposite signs; prefix sums are no longer sorted, so slopes and queries are not either.' },
  ],
};
