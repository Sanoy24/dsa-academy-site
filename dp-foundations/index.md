---
title: "What Dynamic Programming Is"
description: "Overlapping subproblems, optimal substructure and the five parts of every DP, starting from plain recursion in Python. 5 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/dp-foundations/
chapter: 64
part: "Dynamic Programming"
label: Essential
prerequisites: ["recursion","analyzing-recursion"]
updated: 2026-12-24
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# What Dynamic Programming Is

Overlapping subproblems and optimal substructure.

Chapter 64 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Recognize the two properties that make **dynamic programming** (DP) work: **overlapping subproblems** (the same subproblem is solved many times) and **optimal substructure** (an optimal answer is built from optimal answers to subproblems), and tell DP apart from divide and conquer, greedy and backtracking.
- Specify a DP completely in five parts: **state**, **transition** (the recurrence), **base cases**, **answer**, and an **evaluation order** in which every state comes after the states it uses.
- Use one state space for three kinds of question: **counting** (add the options), **optimizing** (take the min or max) and **feasibility** (take the "or"), and know why a count of ordered sequences and a count of sets need different states.
- Explain with a counterexample **why greedy fails where DP works** (coins `[1, 3, 4]`, amount 6: greedy 3 coins, DP 2), and what DP does differently: it tries every first choice.
- Turn exponential recursion into polynomial time and **measure** it: 2,692,537 calls against 59 for `fib(30)`; 28,284,464 against 101 for the coin problem at amount 35. Running time = states × work per state.
- Prove a DP correct by **induction on the state order**, showing both inequalities (every candidate is achievable; every solution decomposes into a candidate), and recognize when a state is too small to be correct (longest simple path, frog jump).

**Builds on:**

- [Recursion](https://sanoy24.github.io/dsa-academy-site/recursion/index.md): Base case, recursive case and progress; trusting the recursive call; proof by strong induction on input size. Naive `fib(n)` makes `2F(n + 1) − 1` calls, and the chapter ended with `functools.cache` turning it into `O(n)`: this chapter explains why that works and when it does not.
- [Analyzing Recursion: Recurrences and the Master Theorem](https://sanoy24.github.io/dsa-academy-site/analyzing-recursion/index.md): Counting calls with a recurrence (`C(n) = 1 + C(n − 1) + C(n − 2)` for naive Fibonacci) and solving it: exponential with base `φ ≈ 1.618`. Time ≈ calls × work per call. The same counting tells you what memoization saves.

## Introduction

Ask a friend to count the matches in a box, and they count 37. Add one match and ask again: they do not recount, they say 38. They reused the answer to a smaller question. **Dynamic programming** is that habit made systematic: when a problem breaks into smaller problems, and the same smaller problems keep coming back, solve each one once, write the answer down, and build bigger answers out of the written ones.

You have already met the symptom. The naive recursive Fibonacci from [Recursion](https://sanoy24.github.io/dsa-academy-site/recursion/index.md) calls `fib(2)` again and again; for `fib(30)` it makes 2.7 million calls to compute 31 distinct values. A backtracking search that asks "can I reach the target from here?" often lands in the same "here" by many routes ([Backtracking](https://sanoy24.github.io/dsa-academy-site/backtracking/index.md)). A greedy algorithm that grabs the biggest coin is fast but sometimes wrong ([Greedy Algorithms](https://sanoy24.github.io/dsa-academy-site/greedy/index.md)). DP is the technique that fixes all three: it explores every option like backtracking, but each distinct situation is solved only once, so the cost is the number of distinct situations instead of the number of routes to them.

**Predict:** The naive `fib(n)` calls `fib(n − 1)` and `fib(n − 2)` for `n ≥ 2` and returns `n` for `n < 2`. How many calls does `fib(5)` make in total, counting the first one?

**Answer:** 15. Count by the recurrence `C(n) = 1 + C(n − 1) + C(n − 2)` with `C(0) = C(1) = 1`: `C(2) = 3`, `C(3) = 5`, `C(4) = 9`, `C(5) = 15`. Only six distinct values (f0 to f5) exist, so nine of the fifteen calls repeat work.

## From repeated recursion to dynamic programming

Look at the call tree of the naive `fib(5)`. The subtree for f3 appears twice and the subtree for f2 three times. Each call does `O(1)` work, so the time is the number of calls, `C(n) = 2F(n + 1) − 1`, which grows like `φⁿ` ([Analyzing Recursion](https://sanoy24.github.io/dsa-academy-site/analyzing-recursion/index.md)). Yet there are only `n + 1` different questions: f0, f1, …, fn.

```text
tree, children indented under their parent:
f5
  f4
    f3
      f2
        f1
        f0
      f1
    f2 *
      f1 *
      f0 *
  f3 *
    f2 *
      f1 *
      f0 *
    f1 *
* = highlighted
```

Naive fib(5): 15 calls. Highlighted: calls that repeat a question already answered elsewhere in the tree (the right f3 subtree and the second f2 subtree). A memo answers each of their roots from the table and never enters their children.

**Memoization** keeps a table from question to answer. Before computing, look the question up; after computing, store the answer. Every distinct question is then computed once; a repeated question costs one lookup. For Fibonacci, each `fib(k)` with `k ≥ 2` is computed once and makes two calls, one of which is answered from the table, so there are `2n − 1` calls in total (`n ≥ 1`): 9 for `n = 5`, 59 for `n = 30`, against 2,692,537 without the table (listing 1, measured: 0.39 s against 0.00003 s).

```text
directed graph, nodes: f5, f4, f3, f2, f1, f0
f5 -> f4
f5 -> f3
f4 -> f3
f4 -> f2
f3 -> f2
f3 -> f1
f2 -> f1
f2 -> f0
```

The same computation with repeats merged: one vertex per distinct subproblem, an arrow from each subproblem to the ones it uses. This is the **subproblem graph**; it has `n + 1` vertices and `2n − 2` arrows, and it is a DAG (every arrow goes to a smaller index).

That picture is the whole idea. A recursion defines a **subproblem graph**: vertices are the distinct subproblems, arrows go from a subproblem to the subproblems its answer uses. The naive recursion walks every *path* of that graph, and a DAG can have exponentially many paths. Dynamic programming visits every *vertex* once and every arrow once. Its cost is therefore (number of subproblems) × (work per subproblem), whatever the number of paths.

There are two ways to visit the vertices: top-down (recursion + a memo table, as above) and bottom-up (fill a table with a loop in an order where every subproblem comes after the ones it uses). Both are dynamic programming, with the same recurrence and the same complexity; [Memoization and Tabulation](https://sanoy24.github.io/dsa-academy-site/memoization-and-tabulation/index.md) compares them in detail. This chapter is about the part that comes first: finding a recurrence that is correct and has few distinct subproblems.

## The two properties: overlapping subproblems and optimal substructure

DP applies when a problem has both of these properties. They are separate questions, so check them separately.

- **Overlapping subproblems.** The natural recursion asks the same subproblem many times, so the number of *distinct* subproblems is much smaller than the number of calls. This is what makes the table pay off. Measure it: count calls and count distinct arguments.
- **Optimal substructure.** An optimal solution to the problem contains optimal solutions to its subproblems, so the best answer can be computed from the best answers to subproblems. This is what makes the recurrence *correct*. (For counting and feasibility questions the analogue is that the solutions split cleanly into groups that are counted or tested by subproblems.)

**No overlap: divide and conquer.** Merge sort splits a range into two halves and never meets the same range twice: on 1,000 items it makes 1,999 calls on 1,999 different ranges, 0 repeats (measured). A memo table there costs memory and saves nothing. That is the dividing line: **divide and conquer** splits into *disjoint* subproblems; **dynamic programming** handles subproblems that *overlap*. [Divide and Conquer](https://sanoy24.github.io/dsa-academy-site/divide-and-conquer/index.md) ended with exactly this remark.

**Optimal substructure, shown with shortest paths.** If the shortest path from `s` to `t` passes through `v`, then its prefix from `s` to `v` is a shortest path to `v`: otherwise, replace the prefix by a shorter one and the whole path gets shorter ([Shortest Paths](https://sanoy24.github.io/dsa-academy-site/shortest-paths-intro/index.md)). This **cut-and-paste** argument is the standard proof of optimal substructure: take an optimal solution, cut out the piece that solves a subproblem, paste in a better solution to that subproblem, and get a better overall solution, a contradiction. The argument needs the pasted piece to combine with the rest without conflict; when it does not, optimal substructure fails.

> **Longest simple path has no optimal substructure (on vertices alone)**
>
> A **simple** path repeats no vertex. On the square q – r – t – s – q, a longest simple path from q to t has 2 edges (q, r, t or q, s, t). Its prefix q, r is **not** a longest simple path from q to r: q, s, t, r has 3 edges. And pasting the longest q → r path (q, s, t, r) to the longest r → t path (r, q, s, t) does not give a path at all: it repeats q, s and t. Listing 5 checks this by brute force.
>
> Cut-and-paste breaks because the two pieces compete for the same vertices: the best way to finish depends on which vertices the start already used. To restore optimal substructure the state must include the set of used vertices, which gives `2ⁿ · n` states ([Bitmask DP](https://sanoy24.github.io/dsa-academy-site/bitmask-dp/index.md)), and no polynomial algorithm is known (the problem is NP-hard). Shortest simple paths do not have this problem when there are no negative cycles, because a shortest walk never wants to repeat a vertex.

```text
undirected graph, nodes: q, r, t, s
q -- r
r -- t
t -- s
s -- q
highlighted nodes: q, r, t
```

The square q – r – t – s – q. The highlighted q, r, t is a longest simple q → t path, but its prefix q, r is not a longest simple q → r path (q, s, t, r is longer).

## The five parts of a DP: state, transition, base cases, answer, order

A DP is fully specified by five answers. Write them down before any code; most DP bugs are a missing or wrong part. The running example is **minimum coins**: given coin values (each usable any number of times) and an amount `A`, find the fewest coins that sum to exactly `A`, or report that it is impossible.

| part | question | minimum coins, coins [1, 3, 4] |
| --- | --- | --- |
| **state** | What does one subproblem mean, in words, with which parameters? | `f(a)` = fewest coins that sum to exactly `a`, for `0 ≤ a ≤ A`; `∞` if impossible |
| **transition** | How is a state computed from smaller states? Which choice is made? | choose the **last** coin `c ≤ a`: `f(a) = 1 + min over c ≤ a of f(a − c)` |
| **base cases** | Which states are answered directly? | `f(0) = 0` (no coins); a state with no usable coin is `∞` |
| **answer** | Which state (or combination) is the final answer? | `f(A)`, reported as `−1` if it is `∞` |
| **order** | In what order can states be computed so that every state uses finished states? | increasing `a`: every transition goes from `a` to a smaller `a − c` |

The **state** is the important design decision. It must capture everything the rest of the computation needs to know (the remaining amount) and nothing more (not which coins were used so far, which would make the states exponential). The **transition** comes from a choice: here, "which coin is last?". Every solution makes exactly one such choice, so trying all of them and taking the best covers every solution. The **order** follows from the transition: if every transition goes to a "smaller" state, increasing order works.

```text
f(0) = 0      f(a) = 1 + min { f(a − c) : c in coins, c ≤ a }   (min of nothing = ∞)
```

The minimum-coins recurrence. For coins [1, 3, 4] it gives f(0 … 6) = 0, 1, 2, 1, 1, 2, 2.

**Time = states × work per state.** There are `A + 1` states and each tries `k` coins, so `O(A · k)` time and `O(A)` space. That formula, distinct subproblems times the cost of one transition, is how every DP in Part V is analyzed. For coins [1, 3, 4] at amount 500 the memoized recursion makes 1,496 calls (about one per coin per amount), against a naive count that grows by a factor of about `φ ≈ 1.618` per unit of amount (next section).

[Designing States and Transitions](https://sanoy24.github.io/dsa-academy-site/dp-states/index.md) turns these five parts into a repeatable method with many more examples; here the goal is to know what each part is for.

## Why greedy fails where DP works

The greedy rule for coins, "take the largest coin that fits", makes one choice and never reconsiders it. [Greedy Algorithms](https://sanoy24.github.io/dsa-academy-site/greedy/index.md) showed that it is optimal for some coin systems (1, 5, 10, 25) and wrong for others. With coins `[1, 3, 4]` and amount 6, greedy takes 4, then 1, then 1: **3 coins**. The optimum is 3 + 3: **2 coins**.

In the language of the five parts, greedy uses the same state and the same transition, but instead of the minimum over all last coins it evaluates **one** option, the largest coin. It is correct only if the **greedy-choice property** holds: some optimal solution uses the largest coin. For `[1, 3, 4]` at 6 it does not: no optimal solution contains a 4. DP does not need that property, because it tries every choice and keeps the best: `f(6) = 1 + min(f(5), f(3), f(2)) = 1 + min(2, 1, 2) = 2`, through the coin 3.

|  | greedy | dynamic programming | backtracking |
| --- | --- | --- | --- |
| choices per step | one, by a local rule | all, best kept per **state** | all, explored per **path** |
| needs | greedy-choice property + optimal substructure | optimal substructure + few distinct states | nothing (exhaustive) |
| cost for coins, amount `A` | `O(k)` per coin taken | `O(A · k)` | exponential in `A` |
| answer for [1, 3, 4], 6 | 3 (wrong) | 2 | 2 |

So "greedy or DP?" is decided by a proof, not by the examples in the problem statement: if you can prove the greedy choice is safe (exchange argument, stays ahead), greedy is simpler and faster; if a small counterexample breaks it, DP is the safe default. A quick stress test of greedy against a DP on small inputs finds such counterexamples in seconds (coding exercise 3).

## Counting, optimizing and feasibility on one state space

The same states and the same choice can answer three different questions. Only the way the options are combined changes:

| question | combine options with | base value of `f(0)` | impossible state | coins [1, 3, 4], amount 6 |
| --- | --- | --- | --- | --- |
| how many ways? (**counting**) | sum | 1 (one way: no coins) | 0 | 9 ordered sequences |
| fewest coins? (**optimizing**) | min (plus 1 for the coin) | 0 | `∞` | 2 |
| possible at all? (**feasibility**) | or | True | False | True |

The base value is the "empty solution" in each language: one way, zero coins, possible. The impossible value is the neutral element of the combination: adding 0 ways changes nothing, `min(x, ∞) = x`, and `x or False = x`. Using a value that is not neutral is a classic bug: if "impossible" is stored as `−1` in the minimum version, `1 + (−1) = 0` wins every min, and coins `[2]` at amount 3 reports 0 coins (pitfall 3).

> **Ordered sequences or sets? The state decides**
>
> The counting recurrence `f(a) = Σ over c ≤ a of f(a − c)` chooses "the last coin" freely, so 1 + 3 and 3 + 1 are counted separately: it counts **ordered sequences** (compositions). For coins `[1, 2]` and amount 4 it gives 5: 1111, 112, 121, 211, 22. If the question is "how many **multisets** of coins" (order does not matter), the answer is 3: {1, 1, 1, 1}, {1, 1, 2}, {2, 2}.
>
> To count multisets, forbid reorderings by choosing coins in a fixed order: the state becomes `g(i, a)` = number of ways to make `a` using only the first `i` coin values. The choice is "how does coin `i` appear?": not at all (`g(i − 1, a)`) or at least once (`g(i, a − cᵢ)`). Every multiset is counted exactly once, by the number of copies of each value. Listing 3 prints both counts; worked example 3 fills the table. Practice problem 3 (combination sum IV) counts sequences; [Knapsack Problems](https://sanoy24.github.io/dsa-academy-site/knapsack/index.md) counts sets.

The minimum and the feasibility versions do not care about order (the best sequence and the best set have the same size), so the one-parameter state is enough for them. Counting is the question where a wrong state silently gives a wrong number, so always ask "does the order of choices matter?" first.

## Exponential to polynomial, measured

The naive minimum-coins recursion for coins `[1, 3, 4]` makes `C(a) = 1 + C(a − 1) + C(a − 3) + C(a − 4)` calls for `a ≥ 4`. Its growth rate is the largest root of `x⁴ = x³ + x + 1`, which factors as `(x² + 1)(x² − x − 1) = 0`: the root is `φ ≈ 1.618`, the Fibonacci rate again. The memoized version computes each amount once with at most three calls, so about `3a` calls in total. Measured (listing 2):

| amount | naive calls | naive time | memo calls | answer |
| --- | --- | --- | --- | --- |
| 6 | 24 | 0.00 s | 14 | 2 |
| 20 | 20,736 | 0.007 s | 56 | 5 |
| 30 | 2,550,408 | 0.87 s | 86 | 8 |
| 35 | 28,284,464 | 9.5 s | 101 | 9 |
| 1,000 | about `10²⁰⁹` (estimated by the rate) | never finishes | 2,996 (limit raised) | 250 |

From 20 to 30 the naive count grows by a factor of 123, and `φ¹⁰ ≈ 122.99`: the analysis predicts the measurement. The memoized count grows by 3 per unit of amount, exactly `3a − 4` here (one call per coin per amount, plus the root, minus the small amounts where not every coin fits).

**Pseudo-polynomial time** [Advanced]. `O(A · k)` is polynomial in the *value* `A`, not in the *length* of the input: `A` is written with about `log₂ A` bits, so doubling the number of digits squares `A`. Algorithms like this are called pseudo-polynomial. That is why subset sum is NP-complete and yet the DP solves it fast when the target is a few thousand: the hardness only appears when the numbers are huge.

## Correctness: induction on the state order

A recurrence is a claim: "the best answer for state `x` equals this formula over smaller states". The proof is a **strong induction along the evaluation order**: assume every state used by `x` already has its true value, and show the formula then gives the true value for `x`. For an optimization DP the step has two halves, one for each direction of the inequality.

> **Theorem: f(a) = OPT(a), the fewest coins summing to a**
>
> Let `OPT(a)` be the true minimum (`∞` if no multiset of coins sums to `a`). Induct on `a`.
>
> **Base.** `OPT(0) = 0` (the empty multiset), and `f(0) = 0`.
>
> **Step**, `a > 0`, assuming `f(b) = OPT(b)` for all `b < a`. (≤, *achievability*) For each coin `c ≤ a` with `OPT(a − c) < ∞`, an optimal multiset for `a − c` plus one coin `c` sums to `a` and has `1 + OPT(a − c) = 1 + f(a − c)` coins, so `OPT(a) ≤ f(a)`. (≥, *decomposition*) If `OPT(a) < ∞`, take an optimal multiset for `a`; it is non-empty because `a > 0`, so it contains some coin `c ≤ a`. Removing it leaves a multiset for `a − c` with `OPT(a) − 1` coins, so `OPT(a − c) ≤ OPT(a) − 1`, that is `OPT(a) ≥ 1 + f(a − c) ≥ f(a)`. If `OPT(a) = ∞`, the first half shows `f(a) ≥ OPT(a) = ∞` too. So `f(a) = OPT(a)`. ∎

The two halves are the general pattern for every optimization DP. **Achievability**: each candidate in the formula is the value of a real solution (no candidate is too good). **Decomposition**: every solution, in particular an optimal one, makes one of the choices the formula tries, and what is left is a solution to the corresponding subproblem (no solution is missed). The decomposition half is exactly optimal substructure; it fails for longest simple paths because the rest of the path is not an arbitrary path to the subproblem, but one avoiding vertices already used.

For **counting**, the two halves become a **bijection**: the solutions for state `x` split into disjoint groups by the choice made (no solution in two groups: no double counting) and each group corresponds one-to-one to the solutions of a subproblem (no solution missed). The ordered-vs-multiset trap is a failure of "disjoint": with the one-parameter state, the multiset {1, 3} lands in two groups (last coin 1 and last coin 3).

**Termination and order.** The induction needs every transition to go to a state that is earlier in some well-founded order (here: a smaller amount). If the subproblem graph had a cycle, "the value of `x`" would depend on itself and neither the recursion nor the induction would terminate. That is why the subproblem graph of a DP must be a DAG, and why the evaluation order is a topological order of it ([Memoization and Tabulation](https://sanoy24.github.io/dsa-academy-site/memoization-and-tabulation/index.md)).

## From backtracking to DP: the future depends only on the state

Most DP problems on sequences are questions about **subsequences** (choose some elements, keep their order) or subsets: count the subsets with a given sum, find the longest increasing subsequence, decide if a string splits into dictionary words. There are `2ⁿ` subsequences, so the hash-map, two-pointer and sliding-window patterns of Part III, which handle contiguous subarrays, do not apply. [Backtracking](https://sanoy24.github.io/dsa-academy-site/backtracking/index.md) can enumerate them all; DP can often avoid it.

A backtracking search makes one choice per element (take or skip) and recurses. Ask: **what does the rest of the search need to know about the choices made so far?** If the answer is a small summary (an index and a remaining sum, an index and the last value taken), then two different partial choices with the same summary have exactly the same future, and the search below them is identical. That summary is the DP state, and memoizing on it removes the repetition.

Listing 4 counts the subsets of `1, 2, …, 20` summing to 50. Backtracking walks all `2²¹ − 1 = 2,097,151` nodes of the take/skip tree. The future of a node depends only on `(i, remaining)`, at most `21 × 51` pairs, and the memoized version makes 1,371 calls (one per state reached, times at most two) for the same answer, 1,969.

> **A state that forgets something the future needs**
>
> Frog jump (practice problem 4): stones at positions `[0, 1, 2, 3, 6]`, the frog starts on 0, the first jump is 1, and after a jump of `k` the next jump is `k − 1`, `k` or `k + 1`. Can it reach the last stone? Yes: 0 → 1 → 3 (jump 2) → 6 (jump 3). A memo keyed on the **stone alone** says no: the search first reaches stone 3 by 0 → 1 → 2 → 3 with last jump 1, finds that 6 is out of range, and records "stone 3: impossible"; the later visit with last jump 2 trusts that entry. The future depends on the last jump too, so the state is `(stone, last jump)`. Memoizing on too small a state does not make the program slow; it makes it **wrong**.

The opposite failure is a state that is correct but too large. Longest simple path needs (vertex, set of visited vertices); the travelling salesman needs the same. That is `2ⁿ` states: DP still beats the `n!` of backtracking, and for `n ≤ 20` it is the intended solution ([Bitmask DP](https://sanoy24.github.io/dsa-academy-site/bitmask-dp/index.md)), but it is not polynomial.

## Strengths, weaknesses, alternatives and real uses

- **Strengths.** Exact answers where greedy is wrong, at polynomial (or pseudo-polynomial) cost where backtracking is exponential. A clean correctness proof by induction. The same states serve counting, optimizing and feasibility.
- **Weaknesses.** Memory proportional to the number of states (sometimes reducible: [DP Space Optimization](https://sanoy24.github.io/dsa-academy-site/dp-space-optimization/index.md)). States can be exponential (subsets) or too many in practice (amounts in the billions). The design step, finding a state that is both complete and small, takes practice.
- **When not to use it.** Disjoint subproblems: divide and conquer. A provably safe local choice: greedy (faster, simpler). Graph distances with non-negative weights: Dijkstra, which is itself a DP whose order is discovered on the fly. Enumerating all solutions: the output is exponential, so backtracking is optimal; DP only helps for counts, optimal values or yes/no.
- **Real uses.** `diff` and version control (longest common subsequence), DNA and protein sequence alignment (Needleman–Wunsch, Smith–Waterman), spell checkers (edit distance), speech recognition and decoders (the Viterbi algorithm), TeX's line breaking (minimum badness per paragraph), routing (Bellman–Ford is a DP over the number of edges), compilers (instruction selection on expression trees), and resource allocation in operations research, where Richard Bellman coined the term in the 1950s ("programming" meant planning, as in "linear programming").

## See it

*Interactive figure on the page: Coin change filled from the smallest amount up. With coins 1, 3 and 4, predict f(6) before the table reaches it: taking the largest coin first gives the wrong answer.*

```text
tree, children indented under their parent:
f5
  f4
    f3
      f2
        f1
        f0
      f1
    f2 *
      f1 *
      f0 *
  f3 *
    f2 *
      f1 *
      f0 *
    f1 *
* = highlighted
```

Naive fib(5): 15 calls for 6 distinct values; highlighted calls repeat a question answered elsewhere.

```text
directed graph, nodes: f5, f4, f3, f2, f1, f0
f5 -> f4
f5 -> f3
f4 -> f3
f4 -> f2
f3 -> f2
f3 -> f1
f2 -> f1
f2 -> f0
```

The subproblem graph of Fibonacci: merge repeated calls and the tree becomes a DAG with n + 1 vertices. DP visits each vertex once; naive recursion walks every path.

```text
array: [f0:0, f1:1, f2:2, f3:1, f4:1, f5:2, f6:2]
highlighted indexes: 3, 6
```

Minimum coins for coins [1, 3, 4], amounts 0 to 6. f(6) = 1 + f(3) = 2 uses the coin 3 twice; greedy (4, 1, 1) uses 3 coins.

```text
undirected graph, nodes: q, r, t, s
q -- r
r -- t
t -- s
s -- q
highlighted nodes: q, s, t, r
```

Longest simple paths on the square: q, s, t, r is the longest q → r path, yet the longest q → t path (q, r, t) does not contain it. No optimal substructure on the vertex alone.

## The code

### Listing 1: Counting calls: naive Fibonacci against a memo table

```python
calls = 0

def fib_naive(n):
    global calls
    calls += 1
    if n < 2:
        return n
    return fib_naive(n - 1) + fib_naive(n - 2)

def fib_memo(n, memo):
    global calls
    calls += 1
    if n in memo:
        return memo[n]                     # repeated question: one lookup
    result = n if n < 2 else fib_memo(n - 1, memo) + fib_memo(n - 2, memo)
    memo[n] = result                       # first time: compute, then store
    return result

for n in (5, 20, 30):
    calls = 0
    value = fib_naive(n)
    naive_calls = calls
    calls = 0
    fib_memo(n, {})
    print(n, value, naive_calls, calls)
# 5 5 15 9
# 20 6765 21891 39
# 30 832040 2692537 59
```

- Lines 1–8: The naive recursion from chapter 10 with a global call counter. Calls: `C(n) = 1 + C(n − 1) + C(n − 2)`, which solves to `2F(n + 1) − 1`.
- Lines 10–17: The memoized version: look up first; compute and store only on a miss. Each value from 2 to `n` is computed once and makes two calls, so `2n − 1` calls in total for `n ≥ 1`.
- Lines 19–25: Same answers, wildly different work: 2,692,537 calls against 59 at `n = 30` (0.39 s against 0.00003 s on this machine).

### Listing 2: Minimum coins: greedy, naive recursion and memoized recursion

```python
INF = float('inf')
calls = 0

def greedy_coins(coins, amount):
    count = 0
    for c in sorted(coins, reverse=True):
        count += amount // c               # take as many of the largest coin as fit
        amount %= c
    return count if amount == 0 else -1

def min_coins_naive(coins, a):
    global calls
    calls += 1
    if a == 0:
        return 0
    best = INF
    for c in coins:                        # choice: which coin is last?
        if c <= a:
            best = min(best, 1 + min_coins_naive(coins, a - c))
    return best

def min_coins_memo(coins, a, memo):
    global calls
    calls += 1
    if a in memo:
        return memo[a]
    if a == 0:
        return 0
    best = INF
    for c in coins:
        if c <= a:
            best = min(best, 1 + min_coins_memo(coins, a - c, memo))
    memo[a] = best
    return best

coins = [1, 3, 4]
print(greedy_coins(coins, 6))
for a in (6, 20, 30):
    calls = 0
    naive = min_coins_naive(coins, a)
    naive_calls = calls
    calls = 0
    memo = min_coins_memo(coins, a, {})
    print(a, naive, naive_calls, memo, calls)
calls = 0
print(min_coins_memo(coins, 500, {}), calls)
print(min_coins_memo([2], 3, {}))
# 3
# 6 2 24 2 14
# 20 5 20736 5 56
# 30 8 2550408 8 86
# 125 1496
# inf
```

- Lines 4–9: Greedy takes as many of the largest coin as fit, then the next. One option per coin value, no reconsidering: 4 + 1 + 1 for amount 6.
- Lines 11–20: The recurrence `f(a) = 1 + min over c ≤ a of f(a − c)`, written directly. "Impossible" is `∞`, the neutral element of `min`, so it never wins against a real solution.
- Lines 22–34: The same recurrence with a memo keyed on the state `a`. The base case comes after the lookup only for uniformity; it could come first.
- Lines 36–47: Greedy says 3 coins for 6; both DP versions say 2. The naive count grows by about `φ` per unit; the memo count is `3a − 4`. Amount 500 takes 1,496 calls. Amount 1,000 would need a recursion 1,000 calls deep and hits Python's default limit of about 1,000 frames: chapter 65 deals with depth.

### Listing 3: One state space, three questions (and the ordered-vs-set trap)

```python
from functools import cache

coins = (1, 3, 4)

@cache
def ways_ordered(a):                       # counting: sum over the last coin
    if a == 0:
        return 1
    return sum(ways_ordered(a - c) for c in coins if c <= a)

@cache
def fewest(a):                             # optimizing: min over the last coin
    if a == 0:
        return 0
    return 1 + min((fewest(a - c) for c in coins if c <= a), default=float('inf'))

@cache
def possible(a):                           # feasibility: or over the last coin
    if a == 0:
        return True
    return any(possible(a - c) for c in coins if c <= a)

@cache
def ways_multiset(i, a):                   # counting sets: only the first i coin values
    if a == 0:
        return 1
    if i == 0:
        return 0
    skip = ways_multiset(i - 1, a)                       # coin i never used
    use = ways_multiset(i, a - coins[i - 1]) if coins[i - 1] <= a else 0
    return skip + use                                    # or used at least once

print(ways_ordered(6), fewest(6), possible(6), ways_multiset(3, 6))
coins = (1, 2)
for f in (ways_ordered, ways_multiset):
    f.cache_clear()                        # the caches belong to the old coins
print(ways_ordered(4), ways_multiset(2, 4))
# 9 2 True 4
# 5 3
```

- Lines 5–21: Three functions with the same state and the same choice ("which coin is last?"). Only the combination changes: `sum` with base 1, `min` with base 0 and neutral `∞`, `any` with base True.
- Lines 23–31: Counting **multisets** needs a second parameter: coins are considered in a fixed order, and each multiset is counted once, by how many copies of each value it has. For [1, 3, 4] at 6: {1×6}, {1×3, 3}, {1×2, 4}, {3, 3}: 4, against 9 ordered sequences.
- Lines 33–37: A cache is keyed on the arguments only. Changing the global `coins` without `cache_clear()` would silently reuse answers for the old coins: memoized functions must be **pure** in their arguments (pitfall 2).

### Listing 4: From backtracking to DP: count subsets with a given sum

```python
calls = 0

def count_backtrack(nums, i, remaining):
    """Explores every take/skip path: 2^(n+1) - 1 nodes."""
    global calls
    calls += 1
    if i == len(nums):
        return 1 if remaining == 0 else 0
    skip = count_backtrack(nums, i + 1, remaining)
    take = count_backtrack(nums, i + 1, remaining - nums[i])
    return skip + take

def count_memo(nums, i, remaining, memo):
    """The future depends only on (i, remaining): one computation per pair."""
    global calls
    calls += 1
    if remaining < 0:
        return 0                           # positive numbers: no way back up
    if i == len(nums):
        return 1 if remaining == 0 else 0
    key = (i, remaining)
    if key not in memo:
        memo[key] = (count_memo(nums, i + 1, remaining, memo)
                     + count_memo(nums, i + 1, remaining - nums[i], memo))
    return memo[key]

nums = list(range(1, 21))
calls = 0
print(count_backtrack(nums, 0, 50), calls)
calls = 0
memo = {}
print(count_memo(nums, 0, 50, memo), calls, len(memo))
# 1969 2097151
# 1969 1371 685
```

- Lines 3–11: Plain backtracking: one take/skip choice per element, no pruning, so all `2²¹ − 1` nodes of the tree for 20 numbers.
- Lines 13–25: The same choices, memoized on `(i, remaining)`. Two different sets of earlier choices with the same remaining sum have the same future, so the subtree below them is computed once. Negative `remaining` is cut immediately (valid because all numbers are positive).
- Lines 27–32: 2,097,151 calls against 1,371, with 685 distinct states stored: the count of pairs actually reached, below the `21 × 51` possible.

### Listing 5: Longest simple path: optimal substructure fails (brute force)

```python
adj = {'q': ['r', 's'], 'r': ['q', 't'], 's': ['q', 't'], 't': ['r', 's']}

def longest_simple(u, target, used):
    """Longest simple path from u to target avoiding 'used'; returns the path or None."""
    if u == target:
        return [u]
    best = None
    for v in adj[u]:
        if v not in used:
            rest = longest_simple(v, target, used | {v})
            if rest is not None and (best is None or len(rest) + 1 > len(best)):
                best = [u] + rest
    return best

qt = longest_simple('q', 't', {'q'})
qr = longest_simple('q', 'r', {'q'})
rt = longest_simple('r', 't', {'r'})
print(qt, qr, rt)
glued = qr + rt[1:]
print(glued, len(set(glued)) == len(glued))
# ['q', 'r', 't'] ['q', 's', 't', 'r'] ['r', 'q', 's', 't']
# ['q', 's', 't', 'r', 'q', 's', 't'] False
```

- Lines 3–13: Exhaustive search over simple paths. The `used` set is part of the state: the answer for `u` depends on it, which is exactly why a memo keyed on `u` alone would be wrong.
- Lines 15–20: The longest q → t path is q, r, t (2 edges), but the longest q → r path is q, s, t, r (3 edges), not the prefix q, r. Gluing the longest q → r and r → t paths repeats vertices: not a simple path.

## What it costs

| Operation | Best | Average | Worst | Space | Why |
| --- | --- | --- | --- | --- | --- |
| naive Fibonacci | `Θ(φⁿ)` | `Θ(φⁿ)` | `Θ(φⁿ)` | `O(n)` stack | `C(n) = 1 + C(n − 1) + C(n − 2) = 2F(n + 1) − 1` calls of `O(1)` work; depth `n`. |
| memoized Fibonacci | – | – | `Θ(n)` | `Θ(n)` table + `O(n)` stack | `n + 1` states, each computed once with `O(1)` work; `2n − 1` calls. |
| any DP (general rule) | – | – | `Σ` over states of (transition cost) | number of states (+ recursion depth if top-down) | Each state is computed once; computing it costs one look at each option. |
| minimum coins, `k` coin values, amount `A` | – | – | `O(A · k)` | `O(A)` | `A + 1` states, `k` options each. Pseudo-polynomial: `A` is a value, not an input length. |
| naive minimum coins, coins [1, 3, 4] | – | – | `Θ(φ^A)` | `O(A)` stack | `C(a) = 1 + C(a − 1) + C(a − 3) + C(a − 4)`; characteristic root `φ` of `(x² + 1)(x² − x − 1)`. Measured ×123 per +10. |
| counting subsets with sum `T`, `n` positive numbers | – | – | `O(n · T)` | `O(n · T)` | At most `(n + 1)(T + 1)` states `(i, remaining)`, two options each; backtracking is `Θ(2ⁿ)`. |
| greedy coins | – | – | `O(k log k)` | `O(1)` | Sort the values, one division per value. Fast, but correct only for canonical coin systems. |

**Theory against practice.** The rule "states × transition cost" is exact for the work but hides constants: a memoized call in Python costs a function call plus a dictionary lookup, about 0.3 µs on this machine (measured over `3 × 10⁶` calls for coins [1, 3, 4] up to `10⁶`), so `10⁷` states with a few options each take several seconds. The counts in listings 1, 2 and 4 are machine-independent; the times are not. [Memoization and Tabulation](https://sanoy24.github.io/dsa-academy-site/memoization-and-tabulation/index.md) measures the loop-based version against the recursive one.

## Worked examples

### Counting the calls of fib(5), with and without a memo

Count the calls made by the naive `fib(5)` and by the memoized version (listing 1), and say which calls the memo saves.

**Step 1.** Naive: `C(0) = C(1) = 1` and `C(n) = 1 + C(n − 1) + C(n − 2)`, so `C(2) = 3`, `C(3) = 5`, `C(4) = 9`, `C(5) = 15`.

```text
tree, children indented under their parent:
f5
  f4
    f3
      f2
        f1
        f0
      f1
    f2
      f1
      f0
  f3
    f2
      f1
      f0
    f1
```

**Step 2.** Memo, depth-first left to right: f5 → f4 → f3 → f2 → f1 (base), f0 (base): f2 stored. Back in f3: f1 (base): f3 stored. Back in f4: f2, **found**. f4 stored. Back in f5: f3, **found**.

```text
tree, children indented under their parent:
f5 *
  f4 *
    f3 *
      f2 *
        f1 *
        f0 *
      f1 *
    f2 *
      f1
      f0
  f3 *
    f2
      f1
      f0
    f1
* = highlighted
```

**Step 3.** Highlighted: the 9 calls the memo version makes (`2 · 5 − 1`). The second f2 and the second f3 are answered by lookups; the 6 calls below them (three f1, two f0 and one f2) never happen.

**Takeaway:** Memoization turns the call tree into the subproblem DAG: one computation per distinct subproblem, plus one cheap lookup per repeated edge.

### Filling the minimum-coins table and beating greedy

Coins `[1, 3, 4]`. Compute `f(a)` for `a = 0 … 6` in increasing order and recover an optimal set of coins for 6.

**Step 1.** `f(0) = 0`. `f(1) = 1 + f(0) = 1`. `f(2) = 1 + f(1) = 2` (only the coin 1 fits).

```text
array: [0, 1, 2, ·, ·, ·, ·]
highlighted indexes: 0, 1, 2
```

**Step 2.** `f(3) = 1 + min(f(2), f(0)) = 1` (coin 3). `f(4) = 1 + min(f(3), f(1), f(0)) = 1` (coin 4).

```text
array: [0, 1, 2, 1, 1, ·, ·]
highlighted indexes: 3, 4
```

**Step 3.** `f(5) = 1 + min(f(4), f(2), f(1)) = 1 + min(1, 2, 1) = 2`. `f(6) = 1 + min(f(5), f(3), f(2)) = 1 + min(2, 1, 2) = 2`, through the coin 3.

```text
array: [0, 1, 2, 1, 1, 2, 2]
highlighted indexes: 5, 6
```

**Step 4.** **Recover** the coins: at 6 the minimizing coin is 3, go to `f(3)`; at 3 the minimizing coin is 3, go to `f(0)`. Answer {3, 3}. Greedy's 4 + 1 + 1 corresponds to the option `1 + f(2) = 3`, which the min rejects.

```text
array: [0, 1, 2, 1, 1, 2, 2]
highlighted indexes: 0, 3, 6
```

**Takeaway:** DP evaluates every last-coin option against finished smaller answers; greedy evaluates one. Following the minimizing choice backwards recovers the solution itself (chapter 65 stores it).

### Ordered sequences against multisets

Coins `[1, 2]`, amount 4. Count (a) ordered sequences of coins and (b) multisets of coins summing to 4, each with a correct state.

**Step 1.** (a) `f(a) = f(a − 1) + f(a − 2)`, `f(0) = 1`: `f = 1, 1, 2, 3, 5`. Five sequences: 1111, 112, 121, 211, 22. The groups "last coin 1" (3 sequences) and "last coin 2" (2) are disjoint and cover everything.

```text
array: [1, 1, 2, 3, 5]
```

**Step 2.** (b) `g(i, a)` = multisets for `a` using the first `i` values. Row `i = 1` (only 1s): one way for every `a`. Row `i = 2`: `g(2, a) = g(1, a) + g(2, a − 2)`.

```text
 a=0 1 2 3 4
{1} 1 1 1 1 1
{1,2} 1 1 2 2 3
highlighted (row, column): (2, 5)
```

**Step 3.** `g(2, 4) = g(1, 4) + g(2, 2) = 1 + 2 = 3`: {1, 1, 1, 1}, {1, 1, 2}, {2, 2}. Each multiset is counted once: by whether it uses any 2 (and then, recursively, how many).

**Step 4.** Why (a) overcounts sets: {1, 1, 2} appears as 112, 121 and 211, once per position of the 2. The one-parameter state cannot tell these apart, so it cannot count sets.

**Takeaway:** For counting, decide first whether order matters. Ordered: choose the last element freely. Unordered: fix an order on the item types and make it part of the state.

### When a state is too small: longest simple path and frog jump

Show that "longest simple path from `u` to `t`" cannot be computed from the same question for the neighbours of `u`, and find the missing information in the frog-jump memo of section D.

**Step 1.** Tempting recurrence: `L(u) = 1 + max over neighbours v of L(v)`. On the square q – r – t – s – q with target t: `L(t) = 0`, and `L(r)` wants to use the path r, q, s, t (3 edges) through q, while `L(q)` wants q, r, t or q, s, t.

```text
undirected graph, nodes: q, r, t, s
q -- r
r -- t
t -- s
s -- q
highlighted nodes: q, r, t
```

**Step 2.** Combining them: `L(q) = 1 + L(r)` would claim q, r, q, s, t, which revisits q. The answer for r depends on whether q is already used, so the value of a state is not a fixed number: the recurrence is ill-defined. Listing 5 confirms by brute force that the longest q → t path does not extend the longest q → r path.

**Step 3.** Frog jump `[0, 1, 2, 3, 6]`: stone 3 can be reached with last jump 1 (0, 1, 2, 3) or 2 (0, 1, 3). From 3, jump 3 reaches 6 only with last jump 2. So the value of "stone 3" depends on the last jump: the state must be `(stone, last jump)`. With that state the values are fixed and the memo is correct.

**Step 4.** Test for any proposed state: if two different histories reach the same state, do they have the same set of possible futures? If not, add the distinguishing information to the state, and recount the states to check the result is still small.

**Takeaway:** A correct state is a sufficient summary of the past. Too small: wrong answers. Too large: exponential. DP design is finding the summary in between.

## Mistakes and edge cases

### "DP is recursion plus a cache"

The cache is the easy part. A cache only helps if the number of distinct arguments is small, and it is only correct if the function's result depends on nothing but its arguments. Caching a function whose argument is a tuple of used items has exponentially many keys (no speed-up); caching a function that reads a global or a mutable set gives wrong answers. The design work is the state.

### Memoizing a function that is not pure

If the result depends on a global variable, a mutable default, a `visited` set or anything else that is not in the key, the memo returns answers computed under different conditions. Listing 3 must call `cache_clear()` after changing the global `coins`; the frog-jump memo on the stone alone answers stone 3 from a visit with a different last jump. Put every input the result depends on into the parameters.

### Using a non-neutral value for "impossible"

In a minimization, store impossible states as `∞`, not `−1` or 0. With `−1`, `1 + f(a - c)` becomes 0 and wins every `min`: coins `[2]` at amount 3 reports 0 coins (via `f(1) = −1`). Convert `∞` to `−1` only once, when returning the final answer. In a counting DP, impossible is 0; in a feasibility DP, False.

### Counting sequences when the question asks for sets (or the reverse)

"Number of combinations of coins" (sets: 3 for [1, 2] at 4) and "number of ordered ways" (sequences: 5) are different numbers from almost the same code. Read the examples: if 1 + 2 and 2 + 1 are listed separately, order matters. Then pick the state: one parameter for sequences, (item index, amount) for sets.

### "Greedy worked on the examples, so it is correct"

Coins `[1, 5, 10, 25]` are canonical, so greedy passes every test built from them; `[1, 3, 4]` at 6 or `[1, 5, 10, 20, 25]` at 40 break it. Either prove the greedy choice (exchange argument) or use DP. A two-minute stress test against the DP on small inputs (coding exercise 3) is the fastest way to find out.

### Base cases and the empty solution

Amount 0 has exactly **one** way (the empty selection) and needs **zero** coins. Writing `ways(0) = 0` makes every count 0; writing `fewest(0) = 1` adds one to every answer. Also check the states with no valid option (an amount smaller than every coin): they must return the neutral value, not crash on `min([])` (use `default=`).

### Coding before stating the state

Say the five parts out loud first: "`f(a)` is the fewest coins for amount `a`; the last coin is any `c ≤ a`, so `f(a) = 1 + min f(a − c)`; `f(0) = 0`; answer `f(A)`; increasing `a`. `A + 1` states times `k` coins: `O(A k)`." It shows the interviewer you have a correct plan, and the complexity falls out of it. If the interviewer proposes greedy, a counterexample is the strongest reply.

## Summary

- **DP** = solve each distinct subproblem once and build bigger answers from stored smaller ones. The recursion defines a **subproblem DAG**; naive recursion walks every path, DP visits every vertex once.
- **Two properties:** overlapping subproblems (few distinct subproblems, many calls; without it, use divide and conquer) and optimal substructure (optimal answers built from optimal sub-answers, proved by cut and paste; without it the recurrence is wrong).
- **Five parts:** state (what a subproblem means), transition (the choice and the recurrence), base cases, answer, evaluation order (every state after the states it uses). **Time = states × work per state.**
- **One state space, three questions:** counting (sum, base 1, impossible 0), optimizing (min/max, impossible `±∞`), feasibility (or, base True). Order matters → one parameter; sets → (item index, amount).
- **Greedy vs DP:** greedy evaluates one choice and needs the greedy-choice property; DP evaluates all. Coins [1, 3, 4] at 6: greedy 3, DP 2.
- **Measured:** fib(30) 2,692,537 calls naive vs 59 memoized; coins [1, 3, 4] at 35: 28,284,464 vs 101 (naive grows by `φ` per unit). Subset count on 1…20 for 50: 2,097,151 vs 1,371 calls.
- **Correctness:** strong induction in evaluation order. Optimization: achievability (every candidate is a real solution) + decomposition (every solution makes a tried choice). Counting: a bijection into disjoint groups.
- **State test:** same state ⇒ same futures. Too small → wrong (frog jump on the stone alone; longest simple path on the vertex alone). Too big → exponential (used-vertex sets). Memoized functions must be pure.

### Templates

#### The five parts, written before the code

```text
STATE       f(x) = <meaning in words>, for x in <range>
TRANSITION  f(x) = combine over choices c of ( cost(c) (+) f(next(x, c)) )
              combine: sum (count) | min/max (optimize) | any (feasible)
BASE        f(<smallest states>) = <1 / 0 / True for the empty solution>
            impossible = neutral value: 0 / inf / False
ANSWER      f(<start state>)  (convert inf -> -1 only here)
ORDER       every next(x, c) is computed before x  (e.g. increasing amount)
COST        (#states) x (#choices per state)
```

#### Top-down: recursion + memo on the state

```python
from functools import cache

def solve(coins, amount):
    @cache
    def f(a):                              # state: remaining amount
        if a == 0:
            return 0                       # base: empty solution
        options = [1 + f(a - c) for c in coins if c <= a]
        return min(options, default=float('inf'))
    best = f(amount)
    return -1 if best == float('inf') else best

print(solve([1, 3, 4], 6), solve([2], 3))
# 2 -1
```

#### Bottom-up: the same recurrence in increasing order

```python
def solve(coins, amount):
    INF = float('inf')
    f = [0] + [INF] * amount
    for a in range(1, amount + 1):         # order: smaller amounts first
        for c in coins:
            if c <= a and f[a - c] + 1 < f[a]:
                f[a] = f[a - c] + 1
    return -1 if f[amount] == INF else f[amount]

print(solve([1, 3, 4], 6), solve([2], 3))
# 2 -1
```

## Practice problems

### N-th Tribonacci number

- Level: beginner
- Patterns: 1D DP
- On the page: https://sanoy24.github.io/dsa-academy-site/dp-foundations/#pr-dp-foundations-tribonacci

The Tribonacci sequence is `T(0) = 0`, `T(1) = 1`, `T(2) = 1` and `T(n) = T(n − 1) + T(n − 2) + T(n − 3)` for `n ≥ 3`. Given `n`, return `T(n)`. Then explain why the direct recursion is too slow for `n = 37`.

#### Examples

```text
n = 4
=> 4

n = 25
=> 1389537
```

- `T(3) = 0 + 1 + 1 = 2`, `T(4) = 1 + 1 + 2 = 4`.

#### Constraints

- `0 ≤ n ≤ 37`
- the answer fits in a 32-bit integer

#### Hints

1. Count the calls of the direct recursion: `C(n) = 1 + C(n − 1) + C(n − 2) + C(n − 3)`. How fast does that grow?
2. How many different values of `n` can the recursion ever be called with?
3. Store each `T(k)` once, or compute them in increasing order keeping only the last three.

#### Brute force

The recurrence written as a recursive function, no table. Each call makes three calls.

```python
def tribonacci(n):
    if n == 0:
        return 0
    if n <= 2:
        return 1
    return tribonacci(n - 1) + tribonacci(n - 2) + tribonacci(n - 3)
```

Time: `Θ(1.839ⁿ)` calls (about `4 × 10⁹` for `n = 37`). Space: `O(n)` stack.

#### Optimized solution

There are only `n + 1` states. Compute them in increasing order; each needs only the previous three, so keep three variables.

```python
def tribonacci(n):
    if n == 0:
        return 0
    a, b, c = 0, 1, 1                      # T(i), T(i + 1), T(i + 2) for i = 0
    for _ in range(n - 2):
        a, b, c = b, c, a + b + c
    return c if n >= 2 else b
```

Time: `O(n)`. Space: `O(1)`.

#### Why it works

**Overlap:** the recursion's calls satisfy `C(n) = 1 + C(n − 1) + C(n − 2) + C(n − 3)`, which grows like `1.839ⁿ` (the root of `x³ = x² + x + 1`), yet only `n + 1` arguments exist. **Order:** `T(n)` uses only smaller indices, so increasing order works. **Correctness:** by induction, after the `j`-th loop iteration `(a, b, c) = (T(j), T(j + 1), T(j + 2))`; it holds before the loop (`j = 0`), and the update maps the triple for `j` to the triple for `j + 1` by the recurrence. After `n − 2` iterations, `c = T(n)`. For `n = 1` the loop does not run and `b = 1`.

### Fewest perfect squares

- Level: easy
- Patterns: 1D DP, Greedy
- On the page: https://sanoy24.github.io/dsa-academy-site/dp-foundations/#pr-dp-foundations-perfect-squares

Given `n ≥ 1`, return the least number of perfect squares (1, 4, 9, 16, …) that sum to `n`. Show that "take the largest square that fits" is wrong.

#### Examples

```text
n = 12
=> 3

n = 13
=> 2
```

- 4 + 4 + 4. Greedy takes 9 + 1 + 1 + 1: 4 squares.
- 4 + 9.

#### Constraints

- `1 ≤ n ≤ 10⁴`

#### Hints

1. This is minimum coins where the coins are the squares up to `n`.
2. State `f(m)` = fewest squares summing to `m`. Which square is last?
3. `f(m) = 1 + min over k² ≤ m of f(m − k²)`, `f(0) = 0`. There are about `√n` options per state.

#### Brute force

Try every last square recursively, without a table.

```python
def num_squares(n):
    if n == 0:
        return 0
    best = n                               # n ones always work
    k = 1
    while k * k <= n:
        best = min(best, 1 + num_squares(n - k * k))
        k += 1
    return best
```

Time: exponential (5,214,606 calls for `n = 43`). Space: `O(n)` stack.

#### Optimized solution

Bottom-up over `m = 1 … n`: each state tries every square `≤ m`.

```python
def num_squares(n):
    squares = [k * k for k in range(1, int(n ** 0.5) + 2) if k * k <= n]
    f = [0] + [n] * n                      # f[m] <= m (all ones)
    for m in range(1, n + 1):
        for s in squares:
            if s > m:
                break
            if f[m - s] + 1 < f[m]:
                f[m] = f[m - s] + 1
    return f[n]
```

Time: `O(n √n)`. Space: `O(n)`.

#### Why it works

Minimum-coins theorem with the squares as coins: any optimal representation of `m > 0` has a last square `s`, and removing it leaves a representation of `m − s` (decomposition); conversely, an optimal representation of `m − s` plus `s` represents `m` (achievability). States are filled in increasing `m`, and every transition goes to a smaller `m`, so each read value is final. `n` states × at most `√n` squares. Greedy fails at 12 because no optimal representation of 12 contains 9 (the greedy-choice property fails). [Advanced]: by Lagrange's four-square theorem the answer is always at most 4, and number theory (Legendre's three-square theorem) gives an `O(√n)` method; the DP needs none of it.

### Combination sum IV: ordered ways to reach a target

- Level: medium
- Patterns: 1D DP, Backtracking
- On the page: https://sanoy24.github.io/dsa-academy-site/dp-foundations/#pr-dp-foundations-combination-sum-iv

Given an array of **distinct** positive integers `nums` and a `target`, return the number of **ordered** sequences of elements of `nums` (each usable any number of times) that sum to `target`. Different orders count as different sequences.

#### Examples

```text
nums = [1, 2, 3], target = 4
=> 7

nums = [9], target = 3
=> 0
```

- 1111, 112, 121, 211, 13, 31, 22.

#### Constraints

- `1 ≤ len(nums) ≤ 200`
- `1 ≤ nums[i] ≤ 1000`, all distinct
- `1 ≤ target ≤ 1000`
- the answer fits in a 32-bit integer

#### Hints

1. Backtracking: pick the first element, recurse on what remains. Does the rest depend on anything except the remaining sum?
2. State `f(t)` = number of ordered sequences summing to `t`. Choose the last (or first) element.
3. `f(t) = Σ over x in nums, x ≤ t of f(t − x)`, `f(0) = 1`. Because order matters, one parameter suffices.

#### Brute force

Enumerate sequences by backtracking: try every element as the next one while the remaining sum is non-negative.

```python
def combination_sum4(nums, target):
    def count(remaining):
        if remaining == 0:
            return 1
        total = 0
        for x in nums:
            if x <= remaining:
                total += count(remaining - x)
        return total
    return count(target)
```

Time: proportional to the answer (exponential). Space: `O(target)` stack.

#### Optimized solution

The future depends only on the remaining sum: tabulate `f(0 … target)` in increasing order.

```python
def combination_sum4(nums, target):
    f = [1] + [0] * target                 # f[0] = 1: the empty sequence
    for t in range(1, target + 1):
        for x in nums:
            if x <= t:
                f[t] += f[t - x]           # sequences whose last element is x
    return f[target]
```

Time: `O(target · n)`. Space: `O(target)`.

#### Why it works

**Bijection by the last element.** Every non-empty sequence summing to `t` has a unique last element `x`, and removing it gives a sequence summing to `t − x`; conversely, appending `x` to any sequence for `t − x` gives one for `t`. So the sequences for `t` split into disjoint groups, one per `x ≤ t`, of sizes `f(t − x)`. The empty sequence is the one way to make 0. Order of evaluation: increasing `t`. The brute force counts the same sequences one by one, so its time is at least the answer; for `[1, 2, 3]` and target 30 the answer is already 53,798,080. Note the contrast with coins as **sets** (multisets of [1, 2, 3] summing to 4: only 4), which needs the state (index, amount).

### Frog jump: a state with extra information

- Level: hard
- Patterns: 1D DP, Backtracking
- On the page: https://sanoy24.github.io/dsa-academy-site/dp-foundations/#pr-dp-foundations-frog-jump

Stones lie at the increasing positions `stones` (the first is 0). A frog starts on stone 0, and its first jump must be exactly 1 unit. If its last jump was `k` units, its next jump must be `k − 1`, `k` or `k + 1` units (and positive), always forward, and it may only land on stones. Return whether it can reach the last stone.

#### Examples

```text
stones = [0, 1, 3, 5, 6, 8, 12, 17]
=> True

stones = [0, 1, 2, 3, 4, 8, 9, 11]
=> False
```

- Jumps 1, 2, 2, 3, 4, 5: positions 0, 1, 3, 5, 8, 12, 17.
- The gap from 4 to 8 needs a jump of 4, but the largest jump that reaches 4 is 2 (0, 1, 2, 4), allowing at most 3 next.

#### Constraints

- `2 ≤ len(stones) ≤ 2000`
- `0 ≤ stones[i] ≤ 2^31 − 1`, strictly increasing, `stones[0] == 0`

#### Hints

1. Backtracking over (current stone, last jump) explores all jump sequences. Can two different sequences arrive at the same stone with the same last jump?
2. Is the stone alone enough as a state? Try `[0, 1, 2, 3, 6]`.
3. State `(i, k)`: on stone `i` after a jump of `k`. The last jump is at most `i` (each jump is at most one more than the previous, starting from 1), so there are `O(n²)` states with `O(1)` transitions using a position → index map.

#### Brute force

Depth-first search over every jump sequence, no memo.

```python
def can_cross(stones):
    index = {p: i for i, p in enumerate(stones)}
    last = len(stones) - 1
    def go(i, k):
        if i == last:
            return True
        for step in (k - 1, k, k + 1):
            if step > 0 and stones[i] + step in index:
                if go(index[stones[i] + step], step):
                    return True
        return False
    if stones[1] != 1:
        return False
    return go(1, 1)
```

Time: exponential in the worst case (up to `3^depth` sequences). Space: `O(n)` stack.

#### Optimized solution

Memoize the search on `(stone index, last jump)`; compute the table bottom-up as a set of reachable last jumps per stone to avoid deep recursion.

```python
def can_cross(stones):
    if stones[1] != 1:
        return False
    index = {p: i for i, p in enumerate(stones)}
    jumps = [set() for _ in stones]        # jumps[i] = last jumps that can land on stone i
    jumps[1].add(1)
    for i in range(1, len(stones)):        # every jump goes forward: increasing i is a valid order
        for k in jumps[i]:
            for step in (k - 1, k, k + 1):
                if step > 0 and stones[i] + step in index:
                    jumps[index[stones[i] + step]].add(step)
    return len(jumps[-1]) > 0
```

Time: `O(n²)`. Space: `O(n²)`.

#### Why it works

**State.** Whether the frog can finish from stone `i` depends only on `i` and the last jump `k` (which jumps are allowed next), not on how it got there: two histories with the same `(i, k)` have the same futures. The stone alone is not enough (`[0, 1, 2, 3, 6]`: stone 3 is a dead end after a jump of 1 but not after a jump of 2). **Order.** Jumps go forward, so processing stones in increasing index means `jumps[i]` is complete before it is read: every way to land on `i` comes from a smaller index. **Invariant:** `k ∈ jumps[i]` iff some valid jump sequence lands on stone `i` with last jump `k` (induction on `i`). **Count:** `k ≤ i` on stone `i` (the `j`-th jump is at most `j`, and landing on stone `i` takes at most `i` jumps), so at most `O(n²)` pairs, each with 3 transitions.

### Word break

- Level: interview
- Patterns: 1D DP, Trie
- On the page: https://sanoy24.github.io/dsa-academy-site/dp-foundations/#pr-dp-foundations-word-break

Given a string `s` and a list of words `word_dict`, return whether `s` can be split into a sequence of one or more dictionary words (words may be reused).

#### Examples

```text
s = "leetcode", word_dict = ["leet", "code"]
=> True

s = "applepenapple", word_dict = ["apple", "pen"]
=> True

s = "catsandog", word_dict = ["cats", "dog", "sand", "and", "cat"]
=> False
```

#### Constraints

- `1 ≤ len(s) ≤ 300`
- `1 ≤ len(word_dict) ≤ 1000`
- `1 ≤` word length `≤ 20`
- lowercase English letters

#### Hints

1. The recursion tries every dictionary word as a prefix and recurses on the rest. What does "the rest" depend on?
2. Only on the start index `i` of the remaining suffix: `n + 1` states.
3. `f(i)` = can `s[i:]` be split? `f(n) = True`; `f(i) = any over j of (s[i:j] in words and f(j))`. Limit `j − i` to the longest word length.

#### Brute force

Recursive search: try every prefix that is a word, recurse on the suffix, no memo.

```python
def word_break(s, word_dict):
    words = set(word_dict)
    def go(i):
        if i == len(s):
            return True
        for j in range(i + 1, len(s) + 1):
            if s[i:j] in words and go(j):
                return True
        return False
    return go(0)
```

Time: exponential: 2,192,444 calls for `"a" * 22 + "b"` with words a, aa, aaa, aaaa. Space: `O(n)` stack.

#### Optimized solution

Tabulate `f(i)` from right to left; only try word lengths up to the longest word.

```python
def word_break(s, word_dict):
    words = set(word_dict)
    longest = max(len(w) for w in words)
    n = len(s)
    f = [False] * (n + 1)
    f[n] = True                            # the empty suffix splits into zero words
    for i in range(n - 1, -1, -1):         # f[i] reads f[j] for j > i: right to left
        for j in range(i + 1, min(n, i + longest) + 1):
            if f[j] and s[i:j] in words:
                f[i] = True
                break
    return f[0]
```

Time: `O(n · L²)` for longest word length `L` (L slices of length up to L per index). Space: `O(n + total dictionary size)`.

#### Why it works

**Feasibility DP.** `f(i)` is True iff `s[i:]` splits into words. Decomposition: a split of `s[i:]` (non-empty) starts with some word `s[i:j]`, and the remaining words split `s[j:]`, so `f(j)` is True. Achievability: if `s[i:j]` is a word and `s[j:]` splits, so does `s[i:]`. The base `f(n) = True` is the empty split. Every transition goes to a larger index, so right to left is a valid order. The brute force re-solves the same suffix once per way of splitting the prefix before it (the "aaa…ab" input has exponentially many such ways and no solution at all, so it never stops early). **Interview follow-ups:** return one split (store the `j` that worked), list all splits (Word Break II: the output can be exponential, so backtracking with this table as pruning), or use a trie of the words to try all prefixes in one walk.

Next chapter: [Memoization and Tabulation](https://sanoy24.github.io/dsa-academy-site/memoization-and-tabulation/index.md)
