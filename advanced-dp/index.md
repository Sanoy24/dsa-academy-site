---
title: "Advanced DP: DAGs, Probability and Optimizations"
description: "Speed up DP: monotonic queues, the convex hull trick, Li Chao trees, divide and conquer and Knuth’s optimization. 7 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/advanced-dp/
chapter: 79
part: "Dynamic Programming"
label: Advanced/Optional
prerequisites: ["dp-states","topological-sort","monotonic-queue"]
updated: 2026-12-24
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Advanced DP: DAGs, Probability and Optimizations

DP on DAGs, expected values and monotonic-queue optimization.

Chapter 79 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- View every DP as a computation on a **DAG of states**, solve longest-path and counting problems directly on DAGs, and explain what breaks on a cycle.
- Use a **monotonic queue** when the choice ranges over a sliding window, and apply it to the bounded knapsack in `O(n · W)`.
- State the **quadrangle inequality**, prove that it makes optimal split points monotone, and use it for **divide-and-conquer** and **Knuth's** optimisation.
- Rewrite a transition as "minimum of lines at `x`" and solve it with the **convex hull trick** or a **Li Chao tree**.
- Compute the `n`-th term of a constant-coefficient linear recurrence in `O(k³ log n)` with **matrix exponentiation**.
- Set up **probability and expected-value** DPs, including self-loops, and recognise when a system of equations is needed.
- For each technique, name the condition it needs and show an input where using it without the condition gives a wrong answer.

**Builds on:**

- [Designing States and Transitions](https://sanoy24.github.io/dsa-academy-site/dp-states/index.md): Cost = states × transitions. This chapter mostly attacks the second factor: the states stay the same, the minimum over all choices is found faster.
- [Topological Sort](https://sanoy24.github.io/dsa-academy-site/topological-sort/index.md): Kahn's algorithm, and the fact that a topological order exists exactly when the graph has no cycle.
- [Monotonic Queue](https://sanoy24.github.io/dsa-academy-site/monotonic-queue/index.md): The deque of undominated candidates: pop dominated values from the back, expired ones from the front, read the best at the front.

## Introduction

A delivery company plans rest stops along a road. For each stop it asks: "which previous stop should we come from?" The honest way is to try all previous stops, every time. After a while the planner notices patterns. Stops further back than one day's drive never matter. A stop that is both older and more expensive than another will never be chosen again. And as the destination moves forward, the best previous stop also moves forward, never back. Each observation removes work without changing any answer.

The first half of this chapter turns such observations into algorithms. The recurrence stays exactly the same; only the search for the best previous state gets faster, often from `O(n)` per state to `O(1)` or `O(log n)`. The danger is equally clear: if the pattern does not hold for your cost function, the fast program runs without errors and returns a wrong number. So every technique here has a **condition**, a reason why the condition is enough, and an example where it fails. The other half covers DPs whose shape is different: states in a general DAG, recurrences with astronomically many steps, and values that are probabilities.

## Every DP is a DAG; some DPs start from one

*Advanced/Optional*

Draw a vertex for each state and an edge from each state to the states that read it. A recurrence can be evaluated exactly when this graph has no cycle, and a valid evaluation order is a topological order ([Memoization and Tabulation](https://sanoy24.github.io/dsa-academy-site/memoization-and-tabulation/index.md)). In grids and sequences the order is obvious from the indices. When the input **is** a DAG (tasks, prerequisites, versions), compute the order first with [Kahn's algorithm](https://sanoy24.github.io/dsa-academy-site/topological-sort/index.md), then run the DP along it.

```text
best(v) = weight(v) + max(0, max over edges u → v of best(u))
```

Heaviest path ending at v. Replace max by + to count paths, by min for shortest paths.

```text
directed graph, nodes: a, b, c, d, e
a -> b (2)
a -> c (5)
b -> c (4)
b -> d (1)
c -> e (1)
d -> e (3)
highlighted nodes: a, b, c, e
```

Edge weights. The longest path from a to e is a → b → c → e with 2 + 4 + 1 = 7; the direct-looking a → c → e gives 6.

> **Why topological order is enough**
>
> Every path ending at `v` is either `v` alone or a path ending at some predecessor `u`, extended by `u → v`. In a DAG the extension cannot revisit a vertex, because `v` does not reach `u`. So the best path to `v` is the best over its predecessors, and all of them come earlier in the order. Each edge is read once: `O(n + m)`.

> **With a cycle: a confident wrong answer**
>
> A common patch is a memoized DFS that returns 0 for a vertex still in progress. On the edges `0 → 1`, `1 → 0`, `2 → 0` it reports a longest simple path of 3 edges. The true answer is 2 (`2 → 0 → 1`). The values: `L(1) = 1` was computed while 0 was in progress, then reused in `L(0) = 2` and `L(2) = 3`, a walk `2 → 0 → 1 → 0` that visits 0 twice. The state "current vertex" fails the future test: what is still allowed depends on the visited set. Longest simple path in a general graph is NP-hard; with `n ≤ 20` the visited set becomes part of the state ([Bitmask DP](https://sanoy24.github.io/dsa-academy-site/bitmask-dp/index.md)).

**What to do about cycles.** If only the best over shortest walks matters and weights are non-negative, use Dijkstra or BFS instead. If each strongly connected component can be treated as one vertex, condense it first ([Strongly Connected Components](https://sanoy24.github.io/dsa-academy-site/scc/index.md)). If values on the cycle are linked by equations (probabilities), solve the equations: see the last technique of this chapter.

## Monotonic-queue optimisation

*Advanced/Optional*

**Form.** `f(i) = g(i) + max` (or min) over `j` in a window `[lo(i), hi(i)]` of `key(j)`, where the key does **not** depend on `i`. **Condition:** both window ends are non-decreasing in `i`. Then the deque of [Monotonic Queue](https://sanoy24.github.io/dsa-academy-site/monotonic-queue/index.md) gives every window optimum in `O(1)` amortized.

> **Why the deque is right, and where the condition is used**
>
> Popping `j` from the back when a newer `j'` has a key at least as good is safe if every later window that contains `j` also contains `j'`: true when `hi` does not retreat and `j < j'`. Popping `j` from the front when `j < lo(i)` is safe if no later window contains `j`: true when `lo` never decreases. So the deque always contains an optimal member of the current window, at the front. Each index enters and leaves once.

**Bounded knapsack.** An item has value `v`, weight `w` and at most `c` copies. [Knapsack](https://sanoy24.github.io/dsa-academy-site/knapsack/index.md) split the copies into `log c` bundles. Directly:

```text
new[cap] = max over 0 ≤ t ≤ c of old[cap − t·w] + t·v
```

The choice depends on `cap` and `t` together, but all capacities reached differ by multiples of `w`. Fix the residue `r = cap` mod `w` and write `cap = r + s·w`. Choosing `t` copies means coming from position `q = s − t` on the same residue line:

```text
new[r + s·w] = s·v + max over s − c ≤ q ≤ s of ( old[r + q·w] − q·v )
```

The key `old[r + q·w] − q·v` depends on `q` alone and the window has fixed length `c + 1`. One item costs `O(W)` in total over all residues, whatever `c` is. **Measured** with 20 items, 200 to 1000 copies each, `W = 5000`: 2.80 s for the plain loop over `t`, 0.020 s with the deque.

> **A window that moves back**
>
> Jump game with a separate reach for each landing tile: `f(i) = a[i] + min f(j)` for `i − k[i] ≤ j < i`. Take `a = [1, 1, 1, 1]` and `k = [1, 1, 1, 3]`. Tiles 1 and 2 have window start 0 and 1, so index 0 is popped from the front at `i = 2`. But tile 3 may be reached from 0 (`3 − 3 = 0`). The deque returns 3, the true cost is `1 + 1 = 2`. When the left end can retreat, use a heap that keeps expired items, a segment tree or a sparse structure instead.

## The convex hull trick: previous states as lines

*Advanced/Optional*

**A running example for three sections.** Split the array `a` into consecutive segments; a segment with sum `s` costs `s² + C`. Minimise the total. With prefix sums `P`:

```text
f(i) = C + min over j < i of f(j) + (P[i] − P[j])²,   f(0) = 0
```

This is `O(n²)`. The window is not limited, and the key mixes `i` and `j`, so the deque of the previous section does not apply. Expand the square:

```text
f(i) = C + P[i]² + min over j of ( −2·P[j] · P[i]  +  f(j) + P[j]² )
```

For a fixed `j` the bracket is a **line** in the variable `x = P[i]`, with slope `m = −2·P[j]` and intercept `b = f(j) + P[j]²`. So computing `f(i)` means: among the lines seen so far, find the lowest at `x`. The lowest lines, taken over all `x`, form the **lower envelope**, a chain of segments with decreasing slopes from left to right. Lines never on the envelope can be thrown away.

> **When is the middle of three lines useless?**
>
> Take slopes `m₁ > m₂ > m₃`. Line 2 is below line 1 only for `x` greater than their crossing `x₁₂ = (b₂ − b₁)/(m₁ − m₂)`. Line 3 is below line 1 for `x` greater than `x₁₃ = (b₃ − b₁)/(m₁ − m₃)`. If `x₁₃ ≤ x₁₂`, then left of `x₁₂` line 1 is at least as low as line 2. At `x₁₂` lines 1 and 2 are equal and line 3 is at least as low as line 1; from there on line 3 falls faster than line 2, so it stays at least as low. Line 2 is never strictly the best. Conversely, if `x₁₃ > x₁₂`, line 2 is strictly lowest just right of `x₁₂`. Multiplying out gives an integer test: remove line 2 iff `(b₃ − b₁)(m₁ − m₂) ≤ (b₂ − b₁)(m₁ − m₃)`.

**Condition for the simple deque.** Lines arrive in slope order, and queries `x` are non-decreasing. Then a new line goes to the back (after removing useless ones), and the best line only moves forward, so lines passed at the front are never needed again. Amortized `O(1)` per step, `O(n)` in total. Here both follow from `a[i] ≥ 0`: `P` is non-decreasing. **Measured:** `n = 5000` takes 1.32 s with the double loop and 0.0033 s with the hull; `n = 2 · 10⁵` takes about 0.2 s.

> **Negative elements break the order**
>
> With `a = [−3, −3, 3]` and `C = 1`, `P = [0, −3, −6, −3]` goes down and then up. The deque version returns 11. One segment with sum −3 costs `9 + 1 = 10`. The formula with lines is still correct; the assumption "queries move right and slopes fall" is not.

- **Slopes sorted, queries in any order:** keep the hull as a list and binary search for the segment containing `x`: `O(log n)` per query.
- **Neither sorted:** use a Li Chao tree, next.
- **Maximum instead of minimum:** negate the lines, or mirror every inequality. Do not mix the two.

## The Li Chao tree: lines in any order

*Advanced/Optional*

A Li Chao tree answers "add a line" and "minimum at `x`" in `O(log U)` each, over a known range of `U` integer query points, with no assumption about order. Each node covers an interval of `x` and stores **one** line. To add a line to a node, compare it with the stored one at the midpoint: the winner stays. The loser is worse at the midpoint, so it can still win on at most **one** side; push it down to that side only. A query walks from the root to the leaf of `x` and takes the best line stored on the way.

> **Why one side is enough**
>
> Two different lines cross at most once. The loser is not better at the midpoint. If it were strictly better somewhere on the left **and** somewhere on the right, the difference of the two lines would change sign twice, needing two crossings. With slopes: the loser with the larger slope can win only on the left, with the smaller slope only on the right (for minimum). By induction, for every `x` the best line at `x` is stored on the path to `x`: a line is discarded or moved away from the path of `x` only when another line on that path is at least as good at `x`.

> **Curves that cross twice**
>
> The proof needs "any two functions cross at most once", nothing else. So the tree also works for families like `c + √(x − j)`, but not for arbitrary parabolas. On `x = 0 … 4` insert `x²` and then `2(x − 1)²`. At the midpoint 2 the values are 4 and 2, so the second stays and `x²` is the loser. It is better at 0 **and** at 4 (16 against 18), but only one side receives it. The query at 4 returns 18; the minimum is 16.

## Divide-and-conquer optimisation

*Advanced/Optional*

**Form.** Layers: split a sequence into exactly `K` groups, `w(j, i)` being the cost of the group of elements `j … i − 1`.

```text
fₖ(i) = min over j < i of fₖ₋₁(j) + w(j, i)
```

Plain cost: `O(K n²)`. **Condition:** the best split moves forward, `opt(i) ≤ opt(i + 1)`, where `opt(i)` is the smallest best `j`. **Algorithm:** within a layer, compute `f(mid)` by scanning, which gives `opt(mid)`. Everything left of `mid` has its split at most there, everything right of it at least there. Recurse on both halves with the narrowed ranges. At each of the `log n` recursion levels the scanned ranges overlap only at their ends, so a level costs `O(n)`, a layer `O(n log n)`, and the whole DP `O(K n log n)`.

How do you know that `opt` is monotone? Usually from the **quadrangle inequality** (QI) of the cost:

```text
w(a, c) + w(b, d) ≤ w(a, d) + w(b, c)   for all a ≤ b ≤ c ≤ d
```

Two crossing intervals cost no more than the enclosing one plus the inner one.

> **QI implies monotone splits**
>
> Let `p = opt(i)` and take any `j < p`. Write `cand(j, i) = g(j) + w(j, i)` with `g = fₖ₋₁`. QI with `a = j`, `b = p`, `c = i`, `d = i + 1` says `w(j, i) + w(p, i + 1) ≤ w(j, i + 1) + w(p, i)`. Rearranged, and adding `g(p) − g(j)` on both sides:
>
> ```text
> cand(p, i+1) − cand(j, i+1) ≤ cand(p, i) − cand(j, i) < 0
> ```
>
> The last step is strict because `p` is the **smallest** best split for `i` and `j < p`. So `j` is not optimal for `i + 1`, and `opt(i + 1) ≥ p`. (Only finite candidates are compared; positions with no valid split come first and do no harm.)

**Squared sums satisfy QI when the elements are non-negative.** Let `x, y, z` be the sums of the three pieces between `a, b, c, d`. Then `(x + y + z)² + y² − (x + y)² − (y + z)² = 2xz ≥ 0`. **Measured** for 10 groups: `n = 1000` takes 0.44 s plain and 0.011 s optimised, `n = 2000` 2.49 s and 0.047 s.

> **The same cost with negative elements**
>
> Now `2xz` can be negative. Split `[−1, −2, −2, 2]` into 2 groups. The optimised version returns 9; the best is `[−1]` and `[−2, −2, 2]` with `1 + 4 = 5`. The scan for the middle position fixed a split that the right half was then not allowed to undercut.

## Knuth's optimisation for interval DP

*Advanced/Optional*

**Form** ([Interval DP](https://sanoy24.github.io/dsa-academy-site/interval-dp/index.md)): `f(i, j) = w(i, j) + min` over `i ≤ k < j` of `f(i, k) + f(k + 1, j)`, with `f(i, i) = 0` and a range cost that does not depend on `k`. **Conditions on `w`:**

- **QI:** `w(a, c) + w(b, d) ≤ w(a, d) + w(b, c)` for `a ≤ b ≤ c ≤ d`;
- **monotone under inclusion:** `w(b, c) ≤ w(a, d)` whenever `[b, c]` lies inside `[a, d]`.

**Conclusion:** `opt(i, j − 1) ≤ opt(i, j) ≤ opt(i + 1, j)`, so only that window needs to be scanned. The argument has two steps.

**Step 1 (stated here, not proved): Yao's lemma.** Under the two conditions, `f` itself satisfies QI. The proof is an induction on the interval length with several cases (F. F. Yao, 1980).

> **Step 2: QI of f gives the window**
>
> Let `p = opt(i, j − 1)` be the smallest best split, and `k < p`. QI of `f` on `k + 1 ≤ p + 1 ≤ j − 1 < j` gives `f(k + 1, j − 1) + f(p + 1, j) ≤ f(k + 1, j) + f(p + 1, j − 1)`. Adding `f(i, p) − f(i, k)` to both sides and rearranging: the advantage of `p` over `k` for the range ending at `j` is at least its (strict) advantage for the range ending at `j − 1`. So `opt(i, j) ≥ p`. The upper bound is the mirror image.
>
> **Telescoping.** For a fixed length, the windows `[opt(i, j − 1), opt(i + 1, j)]` for consecutive `i` share only end points. Their total size is at most `n` plus one per interval, so at most `2n` per length and `2n²` overall: `O(n²)` instead of `O(n³)`.

**Measured** on merging 400 adjacent piles (range sums of positive numbers satisfy both conditions, QI with equality): 157,173 split evaluations instead of 10,666,600, and 0.078 s instead of 1.74 s. The original application is the optimal binary search tree (coding exercise 1).

> **Matrix chain does not qualify**
>
> There the added cost `d[i] · d[k + 1] · d[j + 1]` depends on `k`. Using the window anyway on dimensions `[1, 1, 2, 3, 1]` returns 10; the optimum is 9. Compare with the plain cubic DP on random inputs before trusting a window.

## Matrix exponentiation for linear recurrences

*Advanced/Optional*

A rolling DP with `k` numbers of memory whose step is **the same linear map every time** can jump. If the state vector satisfies `v(t + 1) = M · v(t)` with a constant `k × k` matrix `M`, then `v(n) = Mⁿ · v(0)`, and `Mⁿ` needs only `O(log n)` multiplications by repeated squaring ([Recursion](https://sanoy24.github.io/dsa-academy-site/recursion/index.md) used it for powers). Total: `O(k³ log n)`.

```text
f(n) = 2·f(n − 1) + f(n − 3)   ⇒   (f(n), f(n−1), f(n−2)) = M · (f(n−1), f(n−2), f(n−3)),   M = [[2, 0, 1], [1, 0, 0], [0, 1, 0]]
```

The first row holds the coefficients; the others shift. Constants are absorbed by a component that is always 1. The same tool counts walks: if `A` is the adjacency matrix, `(Aⁿ)[u][v]` is the number of walks with exactly `n` edges from `u` to `v`, because one more multiplication sums over the last intermediate vertex. Any [state machine](https://sanoy24.github.io/dsa-academy-site/dp-state-machine/index.md) with constant edges fits.

**Other operations.** Repeated squaring needs only associativity, so it also works with (min, +) in place of (+, ×): then the `n`-th power gives the cheapest walk with exactly `n` edges (coding exercise 2).

> **When the step changes**
>
> `f(n) = n · f(n − 1)` is linear, but its coefficient depends on `n`. Freezing the matrix at `M = [5]` gives `5⁵ = 3125` instead of `5! = 120`. Non-linear steps such as `f(n) = f(n − 1)²` or a max mixed with sums do not fit at all. If the coefficients are **periodic**, multiply the matrices of one period first and raise the product to a power.

**When not to use it.** For `n ≤ 10⁶` and a small `k` the plain loop is simpler. For a large `k` (say 1000) `k³` is worse than `k · n` up to `n ≈ 10⁶`. Work modulo a prime or with exact integers: floating-point versions lose digits quickly.

## Probability and expected value

*Advanced/Optional*

**Two directions.** For the **distribution** of a random process, push forward: `p(t, s)` = probability of being in state `s` after `t` steps; each state sends its probability along its outgoing edges. For the **expected value** of what is still to come, pull backward from the end:

```text
E(s) = cost(s) + Σ over outcomes s → s' of Pr(s → s') · E(s'),   E(end) = 0
```

> **Why the backward equation holds**
>
> Let `T` be the total future cost from `s`. Condition on the first outcome: by the law of total expectation `E[T]` is the average, over outcomes, of `E[T | outcome]`. Given the outcome `s'`, the future cost is `cost(s)` plus the cost from `s'`, which depends only on `s'`. That is the future test in probabilistic form (the Markov property). Linearity of expectation separates the two terms, and independence of the terms is not needed.

**Decisions.** If the player chooses, take the best **after** averaging over chance: `E(s) = max` over actions of (expected value of the action). A die you may re-roll once is worth the average of `max(face, 3.5)`, which is `(3.5 · 3 + 4 + 5 + 6)/6 = 4.25`. Exchanging the two operations gives `max(3.5, 3.5) = 3.5`, which ignores that you see the face before you decide. In general `E[max(X, c)] ≥ max(E[X], c)`.

**Self-loops.** A state that may return to itself is not a DAG, but one unknown is easily solved. With probability `q` of staying: `E = 1 + q E + (1 − q) E'`, so `E = 1/(1 − q) + E'`. This is the coupon collector (problem 1).

> **Longer cycles need equations, not one sweep**
>
> A walker on positions 0 to 4 steps left or right with probability ½ and stops at 0 or 4. The expected number of steps satisfies `E(i) = 1 + (E(i − 1) + E(i + 1))/2`: each value needs both neighbours, so no order works. Sweeping once from left to right, with unknown values taken as 0, gives `E(1), E(2), E(3) = 1, 1.5, 1.75`. The solution of the equations is 3, 4, 3 (in general `i(n − i)`). Solve the linear system by elimination, or iterate the sweep until it converges.

**Numbers.** Compare floats with a tolerance (`10⁻⁵` is typical in judges). Adding probabilities is stable; computing `1 − p` for `p` near 1 loses precision, so sum the small side directly when it matters. If the answer is required "modulo a prime", division becomes multiplication by a modular inverse ([Modular Arithmetic](https://sanoy24.github.io/dsa-academy-site/modular-arithmetic/index.md)).

## Which optimisation fits?

*Advanced/Optional*

Write the plain recurrence first and test it. Then look at how the choice `j` and the state `i` interact in the cost:

| Transition | Condition | Tool | Cost |
| --- | --- | --- | --- |
| `key(j)` over a window | window ends never move back | monotonic queue | `O(n)` |
| `m(j) · x(i) + b(j)` | slopes and queries sorted | convex hull trick | `O(n)` |
| `m(j) · x(i) + b(j)` | none (lines) | Li Chao tree | `O(n log U)` |
| `fₖ₋₁(j) + w(j, i)`, `K` layers | `opt` monotone (from QI) | divide and conquer | `O(K n log n)` |
| `f(i, k) + f(k + 1, j) + w(i, j)` | QI and inclusion-monotone `w` | Knuth | `O(n²)` |
| same linear step `n` times | constant matrix, size `k` | matrix power | `O(k³ log n)` |

**Checking a condition in practice.** Prove it when you can (the squared-sum QI took one line). Otherwise test QI for all `a ≤ b ≤ c ≤ d` on small random inputs, and compare the fast DP with the plain one on thousands of cases. QI on adjacent indices, `w(a, c) + w(a + 1, c + 1) ≤ w(a, c + 1) + w(a + 1, c)`, implies the general case by summation, so an `O(n²)` check is enough.

**In interviews**, the monotonic queue, DP on DAGs and expected value do appear. Hull tricks, Knuth and D&C optimisation belong to competitive programming; knowing what they need and what they save is enough. For large `n` a correct `O(n²)` solution with a clear statement "this can be reduced if the split is monotone" is worth more than a hull that is almost right.

## See it

```text
s 0 1 2 3 4
cap 0 2 4 6 8
old 0 4 5 9 9
key 0 1 −1 0 −3
max 0 1 1 1 0
new 0 4 7 10 12
highlighted (row, column): (4, 4) (3, 2) (3, 3) (3, 4)
```

Bounded knapsack, one item (value 3, weight 2, 2 copies), residue 0. key = old − 3s; each max is over the last 3 keys; new = max + 3s. The window for s = 3 is ringed. Worked example 2 follows the deque.

```text
j 1 2 3 4
h[j] 1 2 3 4
f(j) 0 7 10 15
slope −2 −4 −6 −8
icept 1 11 19 31
at x=5 −9 −9 −11 −9
highlighted (row, column): (5, 3)
```

Previous states as lines for the climbing problem (h = 1…5, C = 6). At x = 5 the line of j = 3 is lowest: f(5) = 25 + 6 − 11 = 20. Line 2 was removed when line 3 arrived: it is never strictly the lowest.

```text
directed graph, nodes: a, b, c, d, e
a -> b (2)
a -> c (5)
b -> c (4)
b -> d (1)
c -> e (1)
d -> e (3)
highlighted nodes: a, b, c, e
```

A DAG with edge weights and its longest path from a to e (7). Process in topological order a, b, c, d, e.

## The code

### Listing 1: Longest path in a DAG, and the memo that breaks on a cycle

```python
from collections import deque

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
# None 3 true longest simple path: 2
```

- Lines 10–12: Kahn's algorithm. `best[v]` starts at 0: the path consisting of `v` alone.
- Lines 14–20: When `u` leaves the queue all its predecessors have been processed, so `best[u]` is final and can be pushed along the outgoing edges.
- Line 21: Fewer than `n` processed vertices means a cycle. Report it instead of returning a number.
- Lines 23–33: The tempting shortcut is correct on DAGs and silently wrong on the 3-vertex cycle example.

### Listing 2: Bounded knapsack in O(n · W) with a monotonic queue

```python
from collections import deque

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
# 3 2
```

- Lines 8–10: Taking copies moves by multiples of `w`, so the capacities split into `w` independent lines. Together they have `W + 1` positions.
- Lines 11–14: The key removes the part of the value that depends on the target position. Dominated keys leave from the back.
- Lines 15–17: The window holds positions `s − c … s`. Add back `s · v` to get the real value.
- Lines 20–33: The counterexample: the window starts are 0, 1, 0. The deque discarded index 0 at `i = 2` and cannot get it back.

### Listing 3: Convex hull trick: segments with cost sum² + C

```python
from collections import deque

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
# 11 10
```

- Lines 3–10: The plain recurrence: the reference for every test.
- Lines 17–18: Queries only move right, and later lines have smaller slopes, so once the second line is at least as low as the first it stays so.
- Lines 19–20: Evaluate the best line, then add the terms that do not depend on `j`.
- Lines 22–25: Equal slopes happen when an element is 0. Division-free tests would otherwise compare parallel lines.
- Lines 26–32: The three-line test from the proof, in integers. Every line is added and removed at most once: `O(n)`.

### Listing 4: Li Chao tree: add a line, query the minimum

```python
class LiChao:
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
# 10 64
```

- Lines 9–14: Keep the line that is lower at the midpoint; from here on `(m, b)` is the loser and `(M, B)` the winner.
- Lines 15–20: Send the loser to the only side where it can still win. One node per level: `O(log U)`.
- Lines 23–36: The best line for `x` is stored somewhere on the path to `x`. If a node is missing, nothing was ever pushed below it.
- Lines 38–47: The splitting DP again, now correct for negative elements: the same lines, no assumption about their order.

### Listing 5: Divide-and-conquer optimisation: K groups with squared sums

```python
def min_groups(a, K, fast=True):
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
# 9 5
```

- Lines 13–19: Compute the middle position by scanning its allowed splits, and remember the smallest best one.
- Lines 20–21: Monotone splits: positions left of `mid` need no split beyond it, positions right of it none before it.
- Lines 23–31: One layer per group. The recursion depth is only `log₂ n`. The plain branch is the oracle.

### Listing 6: Knuth's window on stone merging, and where it fails

```python
def interval_dp(n, cost, knuth):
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
# 9 10
```

- Lines 9–11: The only change: scan from the best split of the range without its last element to that of the range without its first.
- Lines 12–18: Strict `<` keeps the smallest best split, as in the proof.
- Lines 31–32: Stone merging: the same optimum with far fewer scans. Matrix chain: the window excludes the best split and the result is wrong.

### Listing 7: Matrix power: recurrences and walks

```python
def mat_mul(A, B, mod):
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
# 3125 is 5^5, not 5! = 120
```

- Lines 1–3: One product costs `k³` multiplications. Reducing at every step keeps the integers small.
- Lines 8–12: Repeated squaring: one squaring per bit of `e`, plus one product per 1 bit. For `n = 10¹⁸` that is at most 120 products.
- Lines 20–22: The companion matrix: coefficients in the first row, a shift below. The starting vector lists the newest value first, hence the reversed index.

### Listing 8: Expected values: decisions, and a cycle solved by elimination

```python
def reroll_value(rerolls, sides=6):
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
# [0.0, 1.0, 1.5, 1.75, 0.0] [0.0, 3.0, 4.0, 3.0, 0.0]
```

- Lines 3–7: Backward induction on the number of rolls left. The `max` is inside the average because the face is visible when the decision is made.
- Lines 9–13: One pass treats the unknown right neighbour as 0. The dependency graph has cycles, so no single pass can be right.
- Lines 15–24: Substitute `E(i − 1) = p E(i) + q` into the equation for `i`, solve for `E(i)`, then substitute back. This is Gaussian elimination for a three-diagonal system, `O(n)`.

## What it costs

| Operation | Worst | Space | Why |
| --- | --- | --- | --- |
| DP on a DAG | `Θ(n + m)` | `O(n + m)` | Each vertex leaves the queue once and each edge is read once. Extra state per vertex multiplies both. |
| bounded knapsack, monotonic queue | `O(n · W)` | `O(W)` | Per item every capacity enters and leaves one deque at most once, whatever the number of copies. Pseudo-polynomial, like all knapsacks. |
| convex hull trick (sorted) | `O(n)` | `O(n)` | Each line is pushed once and popped at most once, from either end. Queries in any order need a binary search: `O(n log n)`. |
| Li Chao tree | `O(log U)` per operation | `O(min(n, U))` | One comparison per level of a tree over `U` points; each insertion creates at most one node. |
| divide-and-conquer optimisation | `O(K · n log n)` | `O(n)` | On each of `log n` levels the split ranges overlap only at end points: `O(n)` scans per level. |
| Knuth's optimisation | `O(n²)` | `O(n²)` | For one length the windows telescope to at most `2n` scans. Measured 157,173 instead of 10,666,600 at `n = 400`. |
| matrix exponentiation | `O(k³ log n)` | `O(k²)` | At most `2 log₂ n` products of `k × k` matrices, each `k³` operations. |
| expected value on a DAG / with cycles | `O(states · outcomes)` / `O(s³)` | `O(s)` / `O(s²)` | One weighted sum per state on a DAG. General cycles need Gaussian elimination on `s` unknowns. |

**What is being saved.** The states are unchanged in the first six rows. The gain comes from not looking at choices that are proved irrelevant: expired, dominated, off the envelope, or on the wrong side of a monotone split. That is why each speed-up is only as good as its proof.

**Python note.** At equal complexity, D&C optimisation runs the innermost loop in the interpreter; a plain `O(n²)` DP with a vectorised inner minimum may be competitive up to a few thousand elements. Measure before adding complexity.

## Worked examples

### Longest path along a topological order

Edges with weights: a→b 2, a→c 5, b→c 4, b→d 1, c→e 1, d→e 3. Find the longest path ending at each vertex.

**Step 1.** Order by Kahn: a, b, then c and d (both free after b), then e. Start with all values 0.

```text
directed graph, nodes: a, b, c, d, e
a -> b (2)
a -> c (5)
b -> c (4)
b -> d (1)
c -> e (1)
d -> e (3)
highlighted nodes: a, b, c, e
```

**Step 2.** a (0): b becomes 2, c becomes 5.

**Step 3.** b (2): c becomes `max(5, 2 + 4) = 6`, d becomes 3. Here the two-edge path beats the direct edge.

**Step 4.** c (6): e becomes 7. d (3): e stays `max(7, 3 + 3) = 7`.

```text
v a b c d e
best 0 2 6 3 7
from · a b b c
highlighted (row, column): (1, 5)
```

**Step 5.** Answer 7. Following "from" backwards: e, c, b, a.

**Takeaway:** Processing in topological order guarantees that a value is final before it is used.

### One bounded item with a deque

After the items (4, weight 2) and (5, weight 3), `old` for capacities 0 to 8 is 0, 0, 4, 5, 5, 9, 9, 9, 9. Add an item with value 3, weight 2, 2 copies. Compute the even capacities.

**Step 1.** Residue 0: positions `s = 0 … 4` are capacities 0, 2, 4, 6, 8 with old values 0, 4, 5, 9, 9. Keys `old − 3s`: 0, 1, −1, 0, −3.

**Step 2.** `s = 0`: deque [0]. new = 0. `s = 1`: key 1 removes key 0; deque [1]; new = `1 + 3 = 4` (no copy is used).

**Step 3.** `s = 2`: key −1 goes to the back; front is still key 1 (position 1): new = `1 + 6 = 7` = old[2] + one copy.

**Step 4.** `s = 3`: key 0 removes −1; the front, position 1, is within `3 − 2 = 1`: new = `1 + 9 = 10` = old[2] + two copies. It beats old[6] = 9.

**Step 5.** `s = 4`: position 1 is below `4 − 2 = 2` and expires. Front is key 0 (position 3): new = `0 + 12 = 12` = old[6] + one copy: weight 2 + 3 + 2 = 7 ≤ 8.

```text
s 0 1 2 3 4
key 0 1 −1 0 −3
front 0 1 1 1 3
new 0 4 7 10 12
highlighted (row, column): (3, 5)
```

**Takeaway:** Subtracting s · v makes the keys comparable; the window length is the number of copies plus one.

### Lines and a hull by hand

Towers have heights 1, 2, 3, 4, 5. Jumping from tower `j` to a later tower `i` costs `(h[i] − h[j])² + 6`. Find the cheapest way from the first to the last with the hull.

**Step 1.** `f(i) = h[i]² + 6 + min(−2 h[j] · h[i] + f(j) + h[j]²)`. The first tower gives the line `(−2, 1)`.

**Step 2.** `x = 2`: `−4 + 1 = −3`, `f = 4 + 6 − 3 = 7`. New line `(−4, 7 + 4) = (−4, 11)`.

**Step 3.** `x = 3`: line 1 gives −5, line 2 gives −1. `f = 9 + 6 − 5 = 10`. New line `(−6, 19)`. Test line 2: `(19 − 1)(−2 + 4) = 36 ≤ (11 − 1)(−2 + 6) = 40`: remove it. Line 3 overtakes line 1 at `x = 4.5`, before line 2 would (5).

**Step 4.** `x = 4`: line 1 gives −7, line 3 gives −5. `f = 16 + 6 − 7 = 15`. New line `(−8, 31)`. Test line 3: `(31 − 1)(−2 + 6) = 120 ≤ (19 − 1)(−2 + 8) = 108` is false: keep it.

**Step 5.** `x = 5`: line 1 gives −9, line 3 gives −11, so line 1 is popped from the front; the line of tower 4 gives −9. `f = 25 + 6 − 11 = 20`: jumps 1 → 3 → 5, cost `10 + 10`.

```text
tower 1 2 3 4 5
f 0 7 10 15 20
line kept cut kept kept ·
highlighted (row, column): (1, 5)
```

**Takeaway:** Each previous state is a line; the hull keeps those that are lowest somewhere, and the front pointer only moves forward.

### Expected number of packs to collect 3 stickers

Every pack contains one of 3 stickers, uniformly at random. How many packs do you expect to buy until you have all three?

**Step 1.** State: `h` = number of different stickers you have. `E(3) = 0`.

**Step 2.** With `h` stickers, the pack is a repeat with probability `h/3`: `E(h) = 1 + (h/3) E(h) + (1 − h/3) E(h + 1)`. A self-loop: solve for `E(h)` to get `E(h) = 3/(3 − h) + E(h + 1)`.

**Step 3.** `E(2) = 3 + 0 = 3`. `E(1) = 3/2 + 3 = 4.5`. `E(0) = 1 + 4.5 = 5.5`.

```text
h 3 2 1 0
E(h) 0 3 4.5 5.5
highlighted (row, column): (1, 4)
```

**Step 4.** In general the answer is `n (1 + 1/2 + … + 1/n) ≈ n ln n`. The last sticker alone costs `n` packs on average.

**Takeaway:** A self-loop is one linear equation in one unknown; solve it on paper and the DP is a chain again.

### From a plain recurrence to the right optimisation

"Split `n ≤ 10⁵` positive tasks into at most `20` consecutive batches to minimise the sum of squared batch totals." Argue from recurrence to algorithm.

**Step 1.** **Plain DP:** `fₖ(i) = min` over `j` of `fₖ₋₁(j) + (P[i] − P[j])²`: `20 · 10¹⁰/2 = 10¹¹` steps. Too slow.

**Step 2.** **Window?** No limit on batch size, so no monotonic queue.

**Step 3.** **Monotone split?** The cost satisfies QI because the tasks are positive (`2xz ≥ 0`). Divide and conquer: `20 · 10⁵ · 17 ≈ 3.4 · 10⁷` steps. Milliseconds in C++, several seconds in Python.

**Step 4.** **Lines?** `(P[i] − P[j])²` expands to `−2 P[j] P[i]` + (terms in `j`) + (terms in `i`): yes, with sorted slopes and queries. One hull per layer: `20 · 10⁵ = 2 · 10⁶` steps.

**Step 5.** **"At most" versus "exactly":** with positive tasks, splitting a batch lowers the sum of squares, so exactly `min(20, n)` batches is optimal. Say so instead of taking a minimum by habit.

**Step 6.** **Safety net:** keep the plain DP and compare on random small arrays.

**Takeaway:** Check the tools in order of simplicity, and state the property of the input (here: positive) that each one relies on.

## Mistakes and edge cases

### Using a speed-up without checking its condition

All of these return wrong numbers without any error: D&C with negative elements (9 instead of 5), the hull pointer with negative elements (11 instead of 10), Knuth on matrix chain (10 instead of 9), a deque with a retreating window (3 instead of 2). Keep the plain DP and compare on small random inputs, **including** the kinds of input the constraints allow (zeros, negatives, ties).

### Reading updated values within the same item or layer

In the bounded knapsack the keys must come from `old`, the row before this item. Reading `best` in place would combine two windows and allow more than `c` copies. In D&C optimisation, `cur` must read only `prev`.

### Comparing hull intersections with floating-point division

With values near `10¹²` the quotients differ in digits a double does not have. Cross-multiply in integers. In C++ or Java the products can exceed 64 bits: use 128-bit arithmetic or a Li Chao tree, which multiplies only slope and `x`.

### "Memoization handles cycles"

It handles repeated subproblems, not circular ones. Returning a dummy value for a state in progress stores results that depend on the order of the calls: 3 instead of 2 on a 3-vertex graph. Detect the cycle, enlarge the state, or solve equations.

### "The expected value of the best is the best of the expected values"

With one re-roll, a die is worth 4.25, not 3.5. The order of max and average is the order of events: whatever you see before deciding goes outside your decision, inside the average.

### Off-by-one powers and short sequences

For `n < k` return the given first values. The exponent is `n − k + 1` when the starting vector ends at `f(k − 1)`. Test the first ten terms against a loop. In grouping DPs, more groups than elements is impossible: the value must stay infinite.

### Starting with the optimisation

Present the plain recurrence, its cost, and why it is too slow. Only then name the property that removes work. An interviewer can follow "the window start never moves back" but not a hull that appears from nowhere.

## Summary

- **Every DP is a DAG of states.** On a graph input: topological order first, then one relaxation per edge, `O(n + m)`. A cycle invalidates it; "0 while in progress" returned 3 instead of 2. Enlarge the state, condense, or solve equations.
- **Monotonic queue:** window of candidates with keys independent of `i`, and **window ends that never move back**. Bounded knapsack: one deque per residue mod `w`, key `old[r + q w] − q v`, `O(n W)` (0.020 s vs 2.80 s).
- **Convex hull trick:** product terms `m(j) · x(i) + b(j)` are lines. Sorted slopes and sorted queries → deque, `O(n)`. Remove line 2 iff `(b₃ − b₁)(m₁ − m₂) ≤ (b₂ − b₁)(m₁ − m₃)`. **Li Chao:** any order, needs functions that cross at most once.
- **Quadrangle inequality** `w(a, c) + w(b, d) ≤ w(a, d) + w(b, c)` ⇒ monotone splits ⇒ **D&C optimisation**, `O(K n log n)`. Squared sums: gap `2xz`, so non-negative elements are required (9 vs 5 otherwise).
- **Knuth:** interval DP with `w(i, j)` independent of `k`, QI and monotone under inclusion ⇒ scan `[opt(i, j − 1), opt(i + 1, j)]`, `O(n²)`. Not for matrix chain (10 vs 9).
- **Matrix power:** `v(n) = Mⁿ v(0)` for a **constant** linear step, `O(k³ log n)`. Coefficients that change with `n` break it (`5⁵` vs `5!`). (min, +) works too.
- **Expected value:** `E(s) = cost + Σ Pr · E(next)`, backwards. Decisions: max inside the average (4.25 vs 3.5). Self-loop: `E = 1/(1 − q) + E'`. Longer cycles: linear equations.
- **Method:** plain recurrence → check the condition (proof or exhaustive small test) → optimise → compare with the plain version on random inputs, including negatives and ties.

### Templates

#### Divide-and-conquer optimisation, any cost with monotone splits

```python
def layered(n, K, w):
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
# 8
```

#### Monotone hull for minimum (slopes decrease, x increases)

```python
from collections import deque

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
# -7 -11
```

#### Check the quadrangle inequality on a small input

```python
def satisfies_qi(w, n):
    """w(j, i) for 0 <= j <= i <= n. Adjacent quadruples are enough."""
    return all(w(a, c) + w(a + 1, c + 1) <= w(a, c + 1) + w(a + 1, c)
               for a in range(n) for c in range(a + 1, n))

def squared(a):
    P = [0]
    for x in a:
        P.append(P[-1] + x)
    return lambda j, i: (P[i] - P[j]) ** 2

print(satisfies_qi(squared([3, 1, 4, 1]), 4), satisfies_qi(squared([-1, -2, -2, 2]), 4))
# True False
```

## Practice problems

### Collect all stickers

- Level: beginner
- Patterns: Math / number theory, 1D DP
- On the page: https://sanoy24.github.io/dsa-academy-site/advanced-dp/#pr-advanced-dp-coupon-collector

Each pack contains one of `n` stickers, chosen uniformly at random and independently. Return the expected number of packs needed to own all `n` stickers (accepted within `10⁻⁵`).

#### Examples

```text
n = 1
=> 1.0

n = 3
=> 5.5
```

#### Constraints

- `1 ≤ n ≤ 10⁵`

#### Hints

1. Only the number `h` of different stickers owned matters, by symmetry.
2. From `h`, a pack is new with probability `(n − h)/n`, otherwise you stay in the same state.
3. Solve `E(h) = 1 + (h/n) E(h) + ((n − h)/n) E(h + 1)` for `E(h)`.

#### Brute force

Push the distribution of h forward pack by pack, and add up the probability of not being finished. Stop when it is negligible.

```python
def expected_packs(n):
    p = [1.0] + [0.0] * n                 # p[h]: probability of owning h stickers now
    expected = 0.0
    while 1 - p[n] > 1e-13:
        expected += 1 - p[n]              # one more pack is bought with this probability
        for h in range(n, 0, -1):
            p[h] = p[h] * h / n + p[h - 1] * (n - h + 1) / n
        p[0] = 0.0
    return expected
```

Time: `O(n · t)` for `t ≈ n ln n + 30n` packs. Space: `O(n)`.

#### Optimized solution

Solve the self-loop algebraically and add up the chain.

```python
def expected_packs(n):
    e = 0.0                               # E(n) = 0
    for h in range(n - 1, -1, -1):
        e += n / (n - h)                  # E(h) = n / (n - h) + E(h + 1)
    return e
```

Time: `O(n)`. Space: `O(1)`.

#### Why it works

Condition on the next pack. With probability `h/n` it is a repeat and the situation is unchanged, so the remaining expectation is again `E(h)`. Moving that term to the left: `E(h) (n − h)/n = 1 + E(h + 1)(n − h)/n`, hence `E(h) = n/(n − h) + E(h + 1)`. Dividing is allowed because `E(h)` is finite: the waiting time for a success of positive probability has a finite mean. The brute force uses `E[T] = Σ Pr(T > t)`, a different route to the same number.

### Toss strange coins

- Level: easy
- Patterns: Math / number theory, 1D DP, Knapsack
- On the page: https://sanoy24.github.io/dsa-academy-site/advanced-dp/#pr-advanced-dp-strange-coins

Coin `i` shows heads with probability `prob[i]`. Toss every coin once. Return the probability that exactly `target` coins show heads.

#### Examples

```text
prob = [0.4], target = 1
=> 0.4

prob = [0.5, 0.5, 0.5, 0.5, 0.5], target = 0
=> 0.03125
```

#### Constraints

- `1 ≤ n ≤ 1000`
- `0 ≤ prob[i] ≤ 1`
- `0 ≤ target ≤ n`

#### Hints

1. After some coins, only the number of heads so far matters.
2. `p(i, h) = p(i − 1, h)(1 − q) + p(i − 1, h − 1) q` for a coin with heads probability `q`.
3. One row is enough if `h` goes downward, as in the 0/1 knapsack.

#### Brute force

Add up all outcomes with the right number of heads.

```python
from itertools import product

def probability_of_heads(prob, target):
    total = 0.0
    for outcome in product((0, 1), repeat=len(prob)):
        if sum(outcome) == target:
            p = 1.0
            for q, heads in zip(prob, outcome):
                p *= q if heads else 1 - q
            total += p
    return total
```

Time: `O(2ⁿ · n)`. Space: `O(n)`.

#### Optimized solution

Forward probability DP over the number of heads, one rolling row.

```python
def probability_of_heads(prob, target):
    p = [1.0] + [0.0] * target            # p[h]: probability of exactly h heads so far
    for q in prob:
        for h in range(target, 0, -1):    # downward: read the previous coin's values
            p[h] = p[h] * (1 - q) + p[h - 1] * q
        p[0] *= 1 - q
    return p[target]
```

Time: `O(n · target)`. Space: `O(target)`.

#### Why it works

Having `h` heads after a coin happens in two disjoint ways: `h` before and tails, or `h − 1` before and heads. The coin is independent of the earlier ones, so the probabilities multiply. Counts above `target` can be ignored because the number of heads never decreases. It is a 0/1 knapsack in which every item has weight 1, "take" and "skip" carry probabilities, and the values are added.

### New 21 game

- Level: medium
- Patterns: Math / number theory, Sliding window, 1D DP
- On the page: https://sanoy24.github.io/dsa-academy-site/advanced-dp/#pr-advanced-dp-new-21

You start with 0 points and draw while you have **fewer than** `k` points. Each draw adds an integer from 1 to `max_pts`, uniformly at random. Return the probability that you end with at most `n` points.

#### Examples

```text
n = 10, k = 1, max_pts = 10
=> 1.0

n = 6, k = 1, max_pts = 10
=> 0.6

n = 21, k = 17, max_pts = 10
=> 0.73278
```

#### Constraints

- `0 ≤ k ≤ n ≤ 10⁴`
- `1 ≤ M ≤ 10⁴` for `M` = `max_pts`

#### Hints

1. Let `p(x)` be the probability of ever having exactly `x` points.
2. `p(x)` is the average of `p` over the previous `max_pts` values, but only those below `k` (you stop at `k`).
3. Consecutive windows differ by one entry at each end: maintain the sum.

#### Brute force

Recurse on the current points.

```python
def new_21(n, k, max_pts):
    def win(x):                           # probability of ending with at most n from x
        if x >= k:
            return 1.0 if x <= n else 0.0
        return sum(win(x + d) for d in range(1, max_pts + 1)) / max_pts
    return win(0)
```

Time: exponential in `k`. Space: `O(k)`.

#### Optimized solution

Forward probabilities with a sliding-window sum.

```python
def new_21(n, k, max_pts):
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
    return answer
```

Time: `O(n)`. Space: `O(n)`.

#### Why it works

Points only increase, so the states form a DAG. The total `x` is reached by a last draw `d` from `x − d`, provided `x − d < k`; these events are disjoint for different `d`, each with probability `p(x − d)/M`, where `M` is `max_pts`. The window holds exactly the sources that can still draw. The final totals are the `x` with `k ≤ x ≤ n`, and they are disjoint outcomes. This is the additive version of window optimisation: sums, unlike maxima, can be updated by subtraction, so no deque is needed. Subtracting floats accumulates rounding errors (below `10⁻¹³` against exact fractions in our tests), well within the tolerance.

### Domino and tromino tiling for huge n

- Level: medium
- Patterns: Math / number theory, 1D DP
- On the page: https://sanoy24.github.io/dsa-academy-site/advanced-dp/#pr-advanced-dp-tromino

Count the ways to tile a `2 × n` board with 2 × 1 dominoes and L-shaped trominoes (three cells), rotations allowed, modulo `10⁹ + 7`.

#### Examples

```text
n = 3
=> 5

n = 1
=> 1
```

#### Constraints

- `1 ≤ n ≤ 10¹⁸`

#### Hints

1. Cut the tiling at its **last** vertical line that crosses no tile. The part after it is an unbreakable block.
2. Unbreakable blocks: one of width 1, one of width 2 (two horizontal dominoes), and two of every width from 3 on (a tromino at each end).
3. Subtract the formula for `f(n − 1)` from that for `f(n)` to get `f(n) = 2 f(n − 1) + f(n − 3)`. Then use a 3 × 3 matrix.

#### Brute force

Fill the first empty cell with every tile that fits.

```python
def num_tilings(n):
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
    return fill() % (10**9 + 7)
```

Time: exponential in `n`. Space: `O(n)`.

#### Optimized solution

f(n) = 2 f(n − 1) + f(n − 3) by matrix exponentiation.

```python
def num_tilings(n):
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
    return (R[0][0] * 2 + R[0][1] * 1 + R[0][2] * 1) % MOD     # start (f(2), f(1), f(0))
```

Time: `O(log n)` products of 3 × 3 matrices. Space: `O(1)`.

#### Why it works

**Recurrence.** Every tiling splits uniquely at its last clean vertical cut into a tiling of width `n − b` and an unbreakable block of width `b`. Width 1: one vertical domino. Width 2: two horizontal dominoes. Width `b ≥ 3`: such a block must start with a tromino that covers both cells of column 1 (a vertical domino gives a cut after column 1, two horizontal ones after column 2), then horizontal dominoes are forced one after another until a second tromino closes it; the first tromino has 2 orientations, so there are 2 blocks. Hence `f(n) = f(n − 1) + f(n − 2) + 2 (f(n − 3) + f(n − 4) + … + f(0))`. Subtracting the same formula for `n − 1` gives `f(n) − f(n − 1) = f(n − 1) + f(n − 3)` for `n ≥ 3`.

**Power.** The step is a constant linear map, so `(f(n), f(n − 1), f(n − 2)) = M^(n − 2) · (f(2), f(1), f(0))`. The mod is applied after every product; addition and multiplication are compatible with it.

### Climbing towers with quadratic cost

- Level: hard
- Patterns: 1D DP, Math / number theory
- On the page: https://sanoy24.github.io/dsa-academy-site/advanced-dp/#pr-advanced-dp-quadratic-climb

Towers have strictly increasing heights `h`. From tower `j` you may jump to any later tower `i` at cost `(h[i] − h[j])² + C`. Return the minimum cost to go from the first tower to the last.

#### Examples

```text
h = [1, 2, 3, 4, 5], C = 6
=> 20

h = [500000, 1000000], C = 1000000000000
=> 1250000000000
```

- 1 → 3 → 5: (4 + 6) twice.

#### Constraints

- `2 ≤ n ≤ 2 · 10⁵`
- `1 ≤ h[i] ≤ 10⁶`, strictly increasing
- `1 ≤ C ≤ 10¹²`

#### Hints

1. Write the `O(n²)` recurrence and expand the square.
2. Tower `j` becomes the line with slope `−2 h[j]` and intercept `f(j) + h[j]²`, queried at `x = h[i]`.
3. Slopes strictly decrease and queries strictly increase: a deque of lines suffices.

#### Brute force

Try every subset of intermediate towers.

```python
def min_climb(h, C):
    def go(i):                            # cheapest way from tower i to the last
        if i == len(h) - 1:
            return 0
        return min((h[j] - h[i]) ** 2 + C + go(j) for j in range(i + 1, len(h)))
    return go(0)
```

Time: `O(2ⁿ)`. Space: `O(n)`.

#### Optimized solution

Convex hull trick with a deque of lines.

```python
from collections import deque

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
    return f
```

Time: `O(n)`. Space: `O(n)`.

#### Why it works

`f(i) = h[i]² + C + min` over `j < i` of `(−2 h[j]) h[i] + (f(j) + h[j]²)`, so `f(i)` is a lower-envelope query. The three-line test removes only lines that are never strictly lowest (proof in the hull section). Popping from the front is safe: if line 2 is at least as low as line 1 at `x` and has the smaller slope, it is at least as low for all larger `x`, and later queries are larger. Strictly increasing heights mean no equal slopes. If heights could decrease, the same lines would go into a Li Chao tree.

### Largest colour value in a directed graph

- Level: hard
- Patterns: Topological sort
- On the page: https://sanoy24.github.io/dsa-academy-site/advanced-dp/#pr-advanced-dp-largest-color

Vertex `i` of a directed graph has the colour `colors[i]` (a lowercase letter). The value of a path is the largest number of its vertices that share one colour. Return the largest value of any path, or −1 if the graph contains a cycle.

#### Examples

```text
colors = "abaca", edges = [[0,1],[0,2],[2,3],[3,4]]
=> 3

colors = "a", edges = [[0,0]]
=> -1
```

- 0 → 2 → 3 → 4 has three vertices coloured a.

#### Constraints

- `1 ≤ n ≤ 10⁵`
- `0 ≤ m ≤ 10⁵`

#### Hints

1. Swap the two maximisations: for each **fixed** colour, find the path with the most vertices of that colour.
2. State: (vertex, colour) → most vertices of that colour on a path ending at the vertex.
3. Process in topological order; if Kahn does not output all vertices there is a cycle.

#### Brute force

Walk every path by DFS, keeping the colour counts.

```python
def largest_color_value(colors, edges):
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

    return best if all(dfs(s, {s}, {}) for s in range(n)) else -1
```

Time: exponential (number of paths). Space: `O(n)` per path.

#### Optimized solution

Kahn's algorithm with 26 counters per vertex.

```python
from collections import deque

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
    return best if done == n else -1
```

Time: `O(26 · (n + m))`. Space: `O(26 · n + m)`.

#### Why it works

The answer is the maximum over paths and over colours, and the two maxima can be exchanged. For a fixed colour the vertex weight is 1 or 0 and the task is the heaviest path in a DAG. The 26 values of one vertex may come from 26 different paths; that is fine, because each is used on its own. When `u` is removed from the queue, all its predecessors have contributed, so its counters are final after adding its own colour. Keeping only "the best colour so far" would be too small a state: a colour that is behind now may win later.

### Allocate mailboxes

- Level: interview
- Patterns: 1D DP, Sort first, Divide and conquer
- On the page: https://sanoy24.github.io/dsa-academy-site/advanced-dp/#pr-advanced-dp-mailboxes

`houses` lists distinct positions on a street. Place `k` mailboxes anywhere so that the sum over all houses of the distance to the nearest mailbox is as small as possible. Return that sum.

#### Examples

```text
houses = [1, 4, 8, 10, 20], k = 3
=> 5

houses = [2, 3, 5, 12, 18], k = 2
=> 9
```

- Mailboxes at 3, 9 and 20.

#### Constraints

- `1 ≤ k ≤ n ≤ 2000`
- `1 ≤ houses[i] ≤ 10⁴`, distinct

#### Hints

1. Sort. In an optimal solution each mailbox serves a consecutive group of houses.
2. For one group the best position is the median; with prefix sums its cost is `O(1)`.
3. Layered DP over groups, `O(k n²)`. For `n = 2000` use the monotone split points.

#### Brute force

Some optimal solution puts every mailbox at a house (the median of its group), so try all sets of k houses.

```python
from itertools import combinations

def min_distance(houses, k):
    return min(sum(min(abs(h - m) for m in boxes) for h in houses)
               for boxes in combinations(houses, k))
```

Time: `O(C(n, k) · n · k)`. Space: `O(k)`.

#### Optimized solution

Layered DP with median costs from prefix sums, sped up by divide-and-conquer optimisation.

```python
def min_distance(houses, k):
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
    return prev[n]
```

Time: `O(n log n + k · n log n)`. Space: `O(n)`.

#### Why it works

**Groups are consecutive.** The houses nearest to a given mailbox are those between two midpoints, an interval. **Median.** Moving the box right by a small step changes the cost by (houses to the left) − (houses to the right), so any median is optimal.

**QI.** Let `a ≤ b < c ≤ d`, let `p` be the best position for houses `a … d − 1` and `q` the median house of `b … c − 1`. If `q ≤ p`, serve `a … c − 1` from `q` and `b … d − 1` from `p`. Compared with `w(a, d) + w(b, c)`, only the houses `a … b − 1` change, from `p` to `q`. They lie at or left of `q ≤ p`, so they get no worse. If `q > p`, the mirror argument moves the houses `c … d − 1` from `p` to `q`. Hence `w(a, c) + w(b, d) ≤ w(a, d) + w(b, c)`. For `b = c` it says that splitting a group does not raise the cost, which is clear. QI makes the splits monotone, so the D&C optimisation is valid. In an interview, the `O(k n²)` DP with `O(1)` costs is a complete answer; the speed-up is a bonus.

Next chapter: [Recognizing DP Problems](https://sanoy24.github.io/dsa-academy-site/recognizing-dp/index.md)
