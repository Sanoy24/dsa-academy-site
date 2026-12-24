// Chapter 64 · What Dynamic Programming Is. Data only (schema v1).
// Recursion (10) showed naive Fibonacci's 2F(n + 1) − 1 calls and the one-line `@cache` fix;
// Analyzing Recursion (11) gave the tools to count calls. This chapter names the two properties
// (overlapping subproblems, optimal substructure), the five-part specification (state, transition,
// base case, answer, order), counting vs optimizing vs feasibility on one state space, why greedy
// fails where DP works (Greedy's coins [1, 3, 4] at 6), exponential → polynomial with measured call
// counts, correctness by induction on the state order (two inequalities), the "future depends only
// on the state" test that turns backtracking into DP, and longest simple path as the classic failure
// of optimal substructure. Memoization vs tabulation mechanics are chapter 65. CPython 3.13.5.

const A = (values, highlight = []) => ({ kind: 'array', values, highlight });
const G = (nodes, edges, highlight = [], directed = false) => ({ kind: 'graph', nodes, edges, directed, highlight });

// fib(5) call tree: 15 calls. Ids are unique; labels f5 … f0.
const FIB_TREE = (highlight = []) => ({
  kind: 'tree', root: 'a', highlight,
  nodes: [
    { id: 'a', label: 'f5', children: ['b', 'c'] },
    { id: 'b', label: 'f4', children: ['d', 'e'] },
    { id: 'c', label: 'f3', children: ['f', 'g'] },
    { id: 'd', label: 'f3', children: ['h', 'i'] },
    { id: 'e', label: 'f2', children: ['j', 'k'] },
    { id: 'f', label: 'f2', children: ['l', 'm'] },
    { id: 'g', label: 'f1' },
    { id: 'h', label: 'f2', children: ['n', 'o'] },
    { id: 'i', label: 'f1' },
    { id: 'j', label: 'f1' },
    { id: 'k', label: 'f0' },
    { id: 'l', label: 'f1' },
    { id: 'm', label: 'f0' },
    { id: 'n', label: 'f1' },
    { id: 'o', label: 'f0' },
  ],
});
// Repeated subtrees (everything a memo would answer from the cache): c's subtree and e's subtree.
const FIB_REPEATS = ['c', 'f', 'g', 'l', 'm', 'e', 'j', 'k'];

const FIB_DAG = { kind: 'graph', directed: true, highlight: [], nodes: ['f5', 'f4', 'f3', 'f2', 'f1', 'f0'],
  edges: [['f5', 'f4'], ['f5', 'f3'], ['f4', 'f3'], ['f4', 'f2'], ['f3', 'f2'], ['f3', 'f1'], ['f2', 'f1'], ['f2', 'f0']] };

const SQUARE = (highlight = []) => G(['q', 'r', 't', 's'], [['q', 'r'], ['r', 't'], ['t', 's'], ['s', 'q']], highlight);

export default {
  schemaVersion: 1,
  id: 'dp-foundations',

  // A — objectives
  objectives: [
    'Recognize the two properties that make **dynamic programming** (DP) work: **overlapping subproblems** (the same subproblem is solved many times) and **optimal substructure** (an optimal answer is built from optimal answers to subproblems), and tell DP apart from divide and conquer, greedy and backtracking.',
    'Specify a DP completely in five parts: **state**, **transition** (the recurrence), **base cases**, **answer**, and an **evaluation order** in which every state comes after the states it uses.',
    'Use one state space for three kinds of question: **counting** (add the options), **optimizing** (take the min or max) and **feasibility** (take the "or"), and know why a count of ordered sequences and a count of sets need different states.',
    'Explain with a counterexample **why greedy fails where DP works** (coins `[1, 3, 4]`, amount 6: greedy 3 coins, DP 2), and what DP does differently: it tries every first choice.',
    'Turn exponential recursion into polynomial time and **measure** it: 2,692,537 calls against 59 for `fib(30)`; 28,284,464 against 101 for the coin problem at amount 35. Running time = states × work per state.',
    'Prove a DP correct by **induction on the state order**, showing both inequalities (every candidate is achievable; every solution decomposes into a candidate), and recognize when a state is too small to be correct (longest simple path, frog jump).',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'recursion': 'Base case, recursive case and progress; trusting the recursive call; proof by strong induction on input size. Naive `fib(n)` makes $2F(n + 1) − 1$ calls, and the chapter ended with `functools.cache` turning it into $O(n)$: this chapter explains why that works and when it does not.',
    'analyzing-recursion': 'Counting calls with a recurrence ($C(n) = 1 + C(n − 1) + C(n − 2)$ for naive Fibonacci) and solving it: exponential with base $φ ≈ 1.618$. Time ≈ calls × work per call. The same counting tells you what memoization saves.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'Ask a friend to count the matches in a box, and they count 37. Add one match and ask again: they do not recount, they say 38. They reused the answer to a smaller question. **Dynamic programming** is that habit made systematic: when a problem breaks into smaller problems, and the same smaller problems keep coming back, solve each one once, write the answer down, and build bigger answers out of the written ones.' },
    { t: 'p', text: 'You have already met the symptom. The naive recursive Fibonacci from [Recursion](#recursion) calls `fib(2)` again and again; for `fib(30)` it makes 2.7 million calls to compute 31 distinct values. A backtracking search that asks "can I reach the target from here?" often lands in the same "here" by many routes ([Backtracking](#backtracking)). A greedy algorithm that grabs the biggest coin is fast but sometimes wrong ([Greedy Algorithms](#greedy)). DP is the technique that fixes all three: it explores every option like backtracking, but each distinct situation is solved only once, so the cost is the number of distinct situations instead of the number of routes to them.' },
    { t: 'predict', prompt: 'The naive `fib(n)` calls `fib(n − 1)` and `fib(n − 2)` for $n ≥ 2$ and returns $n$ for $n < 2$. How many calls does `fib(5)` make in total, counting the first one?', accept: ['15'], numeric: true, placeholder: 'calls', explain: 'Count by the recurrence $C(n) = 1 + C(n − 1) + C(n − 2)$ with $C(0) = C(1) = 1$: $C(2) = 3$, $C(3) = 5$, $C(4) = 9$, $C(5) = 15$. Only six distinct values (f0 to f5) exist, so nine of the fifteen calls repeat work.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'from-recursion', title: 'From repeated recursion to dynamic programming', label: 'essential',
      blocks: [
        { t: 'p', text: 'Look at the call tree of the naive `fib(5)`. The subtree for f3 appears twice and the subtree for f2 three times. Each call does $O(1)$ work, so the time is the number of calls, $C(n) = 2F(n + 1) − 1$, which grows like $φⁿ$ ([Analyzing Recursion](#analyzing-recursion)). Yet there are only $n + 1$ different questions: f0, f1, …, fn.' },
        { t: 'figure', diagram: FIB_TREE(FIB_REPEATS), caption: 'Naive fib(5): 15 calls. Highlighted: calls that repeat a question already answered elsewhere in the tree (the right f3 subtree and the second f2 subtree). A memo answers each of their roots from the table and never enters their children.' },
        { t: 'p', text: '**Memoization** keeps a table from question to answer. Before computing, look the question up; after computing, store the answer. Every distinct question is then computed once; a repeated question costs one lookup. For Fibonacci, each `fib(k)` with $k ≥ 2$ is computed once and makes two calls, one of which is answered from the table, so there are $2n − 1$ calls in total ($n ≥ 1$): 9 for $n = 5$, 59 for $n = 30$, against 2,692,537 without the table (listing 1, measured: 0.39 s against 0.00003 s).' },
        { t: 'figure', diagram: FIB_DAG, caption: 'The same computation with repeats merged: one vertex per distinct subproblem, an arrow from each subproblem to the ones it uses. This is the **subproblem graph**; it has $n + 1$ vertices and $2n − 2$ arrows, and it is a DAG (every arrow goes to a smaller index).' },
        { t: 'p', text: 'That picture is the whole idea. A recursion defines a **subproblem graph**: vertices are the distinct subproblems, arrows go from a subproblem to the subproblems its answer uses. The naive recursion walks every *path* of that graph, and a DAG can have exponentially many paths. Dynamic programming visits every *vertex* once and every arrow once. Its cost is therefore (number of subproblems) × (work per subproblem), whatever the number of paths.' },
        { t: 'p', text: 'There are two ways to visit the vertices: top-down (recursion + a memo table, as above) and bottom-up (fill a table with a loop in an order where every subproblem comes after the ones it uses). Both are dynamic programming, with the same recurrence and the same complexity; [Memoization and Tabulation](#memoization-and-tabulation) compares them in detail. This chapter is about the part that comes first: finding a recurrence that is correct and has few distinct subproblems.' },
      ],
    },
    {
      id: 'properties', title: 'The two properties: overlapping subproblems and optimal substructure', label: 'essential',
      blocks: [
        { t: 'p', text: 'DP applies when a problem has both of these properties. They are separate questions, so check them separately.' },
        { t: 'list', items: [
          '**Overlapping subproblems.** The natural recursion asks the same subproblem many times, so the number of *distinct* subproblems is much smaller than the number of calls. This is what makes the table pay off. Measure it: count calls and count distinct arguments.',
          '**Optimal substructure.** An optimal solution to the problem contains optimal solutions to its subproblems, so the best answer can be computed from the best answers to subproblems. This is what makes the recurrence *correct*. (For counting and feasibility questions the analogue is that the solutions split cleanly into groups that are counted or tested by subproblems.)',
        ] },
        { t: 'p', text: '**No overlap: divide and conquer.** Merge sort splits a range into two halves and never meets the same range twice: on 1,000 items it makes 1,999 calls on 1,999 different ranges, 0 repeats (measured). A memo table there costs memory and saves nothing. That is the dividing line: **divide and conquer** splits into *disjoint* subproblems; **dynamic programming** handles subproblems that *overlap*. [Divide and Conquer](#divide-and-conquer) ended with exactly this remark.' },
        { t: 'p', text: '**Optimal substructure, shown with shortest paths.** If the shortest path from $s$ to $t$ passes through $v$, then its prefix from $s$ to $v$ is a shortest path to $v$: otherwise, replace the prefix by a shorter one and the whole path gets shorter ([Shortest Paths](#shortest-paths-intro)). This **cut-and-paste** argument is the standard proof of optimal substructure: take an optimal solution, cut out the piece that solves a subproblem, paste in a better solution to that subproblem, and get a better overall solution, a contradiction. The argument needs the pasted piece to combine with the rest without conflict; when it does not, optimal substructure fails.' },
        { t: 'callout', tone: 'counterexample', title: 'Longest simple path has no optimal substructure (on vertices alone)', blocks: [
          { t: 'p', text: 'A **simple** path repeats no vertex. On the square q – r – t – s – q, a longest simple path from q to t has 2 edges (q, r, t or q, s, t). Its prefix q, r is **not** a longest simple path from q to r: q, s, t, r has 3 edges. And pasting the longest q → r path (q, s, t, r) to the longest r → t path (r, q, s, t) does not give a path at all: it repeats q, s and t. Listing 5 checks this by brute force.' },
          { t: 'p', text: 'Cut-and-paste breaks because the two pieces compete for the same vertices: the best way to finish depends on which vertices the start already used. To restore optimal substructure the state must include the set of used vertices, which gives $2ⁿ · n$ states ([Bitmask DP](#bitmask-dp)), and no polynomial algorithm is known (the problem is NP-hard). Shortest simple paths do not have this problem when there are no negative cycles, because a shortest walk never wants to repeat a vertex.' },
        ] },
        { t: 'figure', diagram: SQUARE(['q', 'r', 't']), caption: 'The square q – r – t – s – q. The highlighted q, r, t is a longest simple q → t path, but its prefix q, r is not a longest simple q → r path (q, s, t, r is longer).' },
      ],
    },
    {
      id: 'recipe', title: 'The five parts of a DP: state, transition, base cases, answer, order', label: 'essential',
      blocks: [
        { t: 'p', text: 'A DP is fully specified by five answers. Write them down before any code; most DP bugs are a missing or wrong part. The running example is **minimum coins**: given coin values (each usable any number of times) and an amount $A$, find the fewest coins that sum to exactly $A$, or report that it is impossible.' },
        { t: 'table', head: ['part', 'question', 'minimum coins, coins [1, 3, 4]'], rows: [
          ['**state**', 'What does one subproblem mean, in words, with which parameters?', '$f(a)$ = fewest coins that sum to exactly $a$, for $0 ≤ a ≤ A$; $∞$ if impossible'],
          ['**transition**', 'How is a state computed from smaller states? Which choice is made?', 'choose the **last** coin $c ≤ a$: $f(a) = 1 + min over c ≤ a of f(a − c)$'],
          ['**base cases**', 'Which states are answered directly?', '$f(0) = 0$ (no coins); a state with no usable coin is $∞$'],
          ['**answer**', 'Which state (or combination) is the final answer?', '$f(A)$, reported as $−1$ if it is $∞$'],
          ['**order**', 'In what order can states be computed so that every state uses finished states?', 'increasing $a$: every transition goes from $a$ to a smaller $a − c$'],
        ] },
        { t: 'p', text: 'The **state** is the important design decision. It must capture everything the rest of the computation needs to know (the remaining amount) and nothing more (not which coins were used so far, which would make the states exponential). The **transition** comes from a choice: here, "which coin is last?". Every solution makes exactly one such choice, so trying all of them and taking the best covers every solution. The **order** follows from the transition: if every transition goes to a "smaller" state, increasing order works.' },
        { t: 'formula', text: 'f(0) = 0      f(a) = 1 + min { f(a − c) : c in coins, c ≤ a }   (min of nothing = ∞)', caption: 'The minimum-coins recurrence. For coins [1, 3, 4] it gives f(0 … 6) = 0, 1, 2, 1, 1, 2, 2.' },
        { t: 'p', text: '**Time = states × work per state.** There are $A + 1$ states and each tries $k$ coins, so $O(A · k)$ time and $O(A)$ space. That formula, distinct subproblems times the cost of one transition, is how every DP in Part V is analyzed. For coins [1, 3, 4] at amount 500 the memoized recursion makes 1,496 calls (about one per coin per amount), against a naive count that grows by a factor of about $φ ≈ 1.618$ per unit of amount (next section).' },
        { t: 'p', text: '[Designing States and Transitions](#dp-states) turns these five parts into a repeatable method with many more examples; here the goal is to know what each part is for.' },
      ],
    },
    {
      id: 'greedy', title: 'Why greedy fails where DP works', label: 'essential',
      blocks: [
        { t: 'p', text: 'The greedy rule for coins, "take the largest coin that fits", makes one choice and never reconsiders it. [Greedy Algorithms](#greedy) showed that it is optimal for some coin systems (1, 5, 10, 25) and wrong for others. With coins `[1, 3, 4]` and amount 6, greedy takes 4, then 1, then 1: **3 coins**. The optimum is 3 + 3: **2 coins**.' },
        { t: 'p', text: 'In the language of the five parts, greedy uses the same state and the same transition, but instead of the minimum over all last coins it evaluates **one** option, the largest coin. It is correct only if the **greedy-choice property** holds: some optimal solution uses the largest coin. For `[1, 3, 4]` at 6 it does not: no optimal solution contains a 4. DP does not need that property, because it tries every choice and keeps the best: $f(6) = 1 + min(f(5), f(3), f(2)) = 1 + min(2, 1, 2) = 2$, through the coin 3.' },
        { t: 'table', head: ['', 'greedy', 'dynamic programming', 'backtracking'], rows: [
          ['choices per step', 'one, by a local rule', 'all, best kept per **state**', 'all, explored per **path**'],
          ['needs', 'greedy-choice property + optimal substructure', 'optimal substructure + few distinct states', 'nothing (exhaustive)'],
          ['cost for coins, amount $A$', '$O(k)$ per coin taken', '$O(A · k)$', 'exponential in $A$'],
          ['answer for [1, 3, 4], 6', '3 (wrong)', '2', '2'],
        ] },
        { t: 'p', text: 'So "greedy or DP?" is decided by a proof, not by the examples in the problem statement: if you can prove the greedy choice is safe (exchange argument, stays ahead), greedy is simpler and faster; if a small counterexample breaks it, DP is the safe default. A quick stress test of greedy against a DP on small inputs finds such counterexamples in seconds (coding exercise 3).' },
      ],
    },
    {
      id: 'kinds', title: 'Counting, optimizing and feasibility on one state space', label: 'essential',
      blocks: [
        { t: 'p', text: 'The same states and the same choice can answer three different questions. Only the way the options are combined changes:' },
        { t: 'table', head: ['question', 'combine options with', 'base value of $f(0)$', 'impossible state', 'coins [1, 3, 4], amount 6'], rows: [
          ['how many ways? (**counting**)', 'sum', '1 (one way: no coins)', '0', '9 ordered sequences'],
          ['fewest coins? (**optimizing**)', 'min (plus 1 for the coin)', '0', '$∞$', '2'],
          ['possible at all? (**feasibility**)', 'or', 'True', 'False', 'True'],
        ] },
        { t: 'p', text: 'The base value is the "empty solution" in each language: one way, zero coins, possible. The impossible value is the neutral element of the combination: adding 0 ways changes nothing, $min(x, ∞) = x$, and $x or False = x$. Using a value that is not neutral is a classic bug: if "impossible" is stored as $−1$ in the minimum version, $1 + (−1) = 0$ wins every min, and coins `[2]` at amount 3 reports 0 coins (pitfall 3).' },
        { t: 'callout', tone: 'warning', title: 'Ordered sequences or sets? The state decides', blocks: [
          { t: 'p', text: 'The counting recurrence $f(a) = Σ over c ≤ a of f(a − c)$ chooses "the last coin" freely, so 1 + 3 and 3 + 1 are counted separately: it counts **ordered sequences** (compositions). For coins `[1, 2]` and amount 4 it gives 5: 1111, 112, 121, 211, 22. If the question is "how many **multisets** of coins" (order does not matter), the answer is 3: {1, 1, 1, 1}, {1, 1, 2}, {2, 2}.' },
          { t: 'p', text: 'To count multisets, forbid reorderings by choosing coins in a fixed order: the state becomes $g(i, a)$ = number of ways to make $a$ using only the first $i$ coin values. The choice is "how does coin $i$ appear?": not at all ($g(i − 1, a)$) or at least once ($g(i, a − cᵢ)$). Every multiset is counted exactly once, by the number of copies of each value. Listing 3 prints both counts; worked example 3 fills the table. Practice problem 3 (combination sum IV) counts sequences; [Knapsack Problems](#knapsack) counts sets.' },
        ] },
        { t: 'p', text: 'The minimum and the feasibility versions do not care about order (the best sequence and the best set have the same size), so the one-parameter state is enough for them. Counting is the question where a wrong state silently gives a wrong number, so always ask "does the order of choices matter?" first.' },
      ],
    },
    {
      id: 'exp-to-poly', title: 'Exponential to polynomial, measured', label: 'essential',
      blocks: [
        { t: 'p', text: 'The naive minimum-coins recursion for coins `[1, 3, 4]` makes $C(a) = 1 + C(a − 1) + C(a − 3) + C(a − 4)$ calls for $a ≥ 4$. Its growth rate is the largest root of $x⁴ = x³ + x + 1$, which factors as $(x² + 1)(x² − x − 1) = 0$: the root is $φ ≈ 1.618$, the Fibonacci rate again. The memoized version computes each amount once with at most three calls, so about $3a$ calls in total. Measured (listing 2):' },
        { t: 'table', head: ['amount', 'naive calls', 'naive time', 'memo calls', 'answer'], rows: [
          ['6', '24', '0.00 s', '14', '2'],
          ['20', '20,736', '0.007 s', '56', '5'],
          ['30', '2,550,408', '0.87 s', '86', '8'],
          ['35', '28,284,464', '9.5 s', '101', '9'],
          ['1,000', 'about $10²⁰⁹$ (estimated by the rate)', 'never finishes', '2,996 (limit raised)', '250'],
        ] },
        { t: 'p', text: 'From 20 to 30 the naive count grows by a factor of 123, and $φ¹⁰ ≈ 122.99$: the analysis predicts the measurement. The memoized count grows by 3 per unit of amount, exactly $3a − 4$ here (one call per coin per amount, plus the root, minus the small amounts where not every coin fits).' },
        { t: 'p', text: '**Pseudo-polynomial time** [Advanced]. $O(A · k)$ is polynomial in the *value* $A$, not in the *length* of the input: $A$ is written with about $log₂ A$ bits, so doubling the number of digits squares $A$. Algorithms like this are called pseudo-polynomial. That is why subset sum is NP-complete and yet the DP solves it fast when the target is a few thousand: the hardness only appears when the numbers are huge.' },
      ],
    },
    {
      id: 'correctness', title: 'Correctness: induction on the state order', label: 'essential',
      blocks: [
        { t: 'p', text: 'A recurrence is a claim: "the best answer for state $x$ equals this formula over smaller states". The proof is a **strong induction along the evaluation order**: assume every state used by $x$ already has its true value, and show the formula then gives the true value for $x$. For an optimization DP the step has two halves, one for each direction of the inequality.' },
        { t: 'callout', tone: 'proof', title: 'Theorem: f(a) = OPT(a), the fewest coins summing to a', blocks: [
          { t: 'p', text: 'Let $OPT(a)$ be the true minimum ($∞$ if no multiset of coins sums to $a$). Induct on $a$.' },
          { t: 'p', text: '**Base.** $OPT(0) = 0$ (the empty multiset), and $f(0) = 0$.' },
          { t: 'p', text: '**Step**, $a > 0$, assuming $f(b) = OPT(b)$ for all $b < a$. (≤, *achievability*) For each coin $c ≤ a$ with $OPT(a − c) < ∞$, an optimal multiset for $a − c$ plus one coin $c$ sums to $a$ and has $1 + OPT(a − c) = 1 + f(a − c)$ coins, so $OPT(a) ≤ f(a)$. (≥, *decomposition*) If $OPT(a) < ∞$, take an optimal multiset for $a$; it is non-empty because $a > 0$, so it contains some coin $c ≤ a$. Removing it leaves a multiset for $a − c$ with $OPT(a) − 1$ coins, so $OPT(a − c) ≤ OPT(a) − 1$, that is $OPT(a) ≥ 1 + f(a − c) ≥ f(a)$. If $OPT(a) = ∞$, the first half shows $f(a) ≥ OPT(a) = ∞$ too. So $f(a) = OPT(a)$. ∎' },
        ] },
        { t: 'p', text: 'The two halves are the general pattern for every optimization DP. **Achievability**: each candidate in the formula is the value of a real solution (no candidate is too good). **Decomposition**: every solution, in particular an optimal one, makes one of the choices the formula tries, and what is left is a solution to the corresponding subproblem (no solution is missed). The decomposition half is exactly optimal substructure; it fails for longest simple paths because the rest of the path is not an arbitrary path to the subproblem, but one avoiding vertices already used.' },
        { t: 'p', text: 'For **counting**, the two halves become a **bijection**: the solutions for state $x$ split into disjoint groups by the choice made (no solution in two groups: no double counting) and each group corresponds one-to-one to the solutions of a subproblem (no solution missed). The ordered-vs-multiset trap is a failure of "disjoint": with the one-parameter state, the multiset {1, 3} lands in two groups (last coin 1 and last coin 3).' },
        { t: 'p', text: '**Termination and order.** The induction needs every transition to go to a state that is earlier in some well-founded order (here: a smaller amount). If the subproblem graph had a cycle, "the value of $x$" would depend on itself and neither the recursion nor the induction would terminate. That is why the subproblem graph of a DP must be a DAG, and why the evaluation order is a topological order of it ([Memoization and Tabulation](#memoization-and-tabulation)).' },
      ],
    },
    {
      id: 'from-backtracking', title: 'From backtracking to DP: the future depends only on the state', label: 'essential',
      blocks: [
        { t: 'p', text: 'Most DP problems on sequences are questions about **subsequences** (choose some elements, keep their order) or subsets: count the subsets with a given sum, find the longest increasing subsequence, decide if a string splits into dictionary words. There are $2ⁿ$ subsequences, so the hash-map, two-pointer and sliding-window patterns of Part III, which handle contiguous subarrays, do not apply. [Backtracking](#backtracking) can enumerate them all; DP can often avoid it.' },
        { t: 'p', text: 'A backtracking search makes one choice per element (take or skip) and recurses. Ask: **what does the rest of the search need to know about the choices made so far?** If the answer is a small summary (an index and a remaining sum, an index and the last value taken), then two different partial choices with the same summary have exactly the same future, and the search below them is identical. That summary is the DP state, and memoizing on it removes the repetition.' },
        { t: 'p', text: 'Listing 4 counts the subsets of `1, 2, …, 20` summing to 50. Backtracking walks all $2²¹ − 1 = 2,097,151$ nodes of the take/skip tree. The future of a node depends only on `(i, remaining)`, at most $21 × 51$ pairs, and the memoized version makes 1,371 calls (one per state reached, times at most two) for the same answer, 1,969.' },
        { t: 'callout', tone: 'counterexample', title: 'A state that forgets something the future needs', blocks: [
          { t: 'p', text: 'Frog jump (practice problem 4): stones at positions `[0, 1, 2, 3, 6]`, the frog starts on 0, the first jump is 1, and after a jump of $k$ the next jump is $k − 1$, $k$ or $k + 1$. Can it reach the last stone? Yes: 0 → 1 → 3 (jump 2) → 6 (jump 3). A memo keyed on the **stone alone** says no: the search first reaches stone 3 by 0 → 1 → 2 → 3 with last jump 1, finds that 6 is out of range, and records "stone 3: impossible"; the later visit with last jump 2 trusts that entry. The future depends on the last jump too, so the state is `(stone, last jump)`. Memoizing on too small a state does not make the program slow; it makes it **wrong**.' },
        ] },
        { t: 'p', text: 'The opposite failure is a state that is correct but too large. Longest simple path needs (vertex, set of visited vertices); the travelling salesman needs the same. That is $2ⁿ$ states: DP still beats the $n!$ of backtracking, and for $n ≤ 20$ it is the intended solution ([Bitmask DP](#bitmask-dp)), but it is not polynomial.' },
      ],
    },
    {
      id: 'uses', title: 'Strengths, weaknesses, alternatives and real uses', label: 'essential',
      blocks: [
        { t: 'list', items: [
          '**Strengths.** Exact answers where greedy is wrong, at polynomial (or pseudo-polynomial) cost where backtracking is exponential. A clean correctness proof by induction. The same states serve counting, optimizing and feasibility.',
          '**Weaknesses.** Memory proportional to the number of states (sometimes reducible: [DP Space Optimization](#dp-space-optimization)). States can be exponential (subsets) or too many in practice (amounts in the billions). The design step, finding a state that is both complete and small, takes practice.',
          '**When not to use it.** Disjoint subproblems: divide and conquer. A provably safe local choice: greedy (faster, simpler). Graph distances with non-negative weights: Dijkstra, which is itself a DP whose order is discovered on the fly. Enumerating all solutions: the output is exponential, so backtracking is optimal; DP only helps for counts, optimal values or yes/no.',
          '**Real uses.** `diff` and version control (longest common subsequence), DNA and protein sequence alignment (Needleman–Wunsch, Smith–Waterman), spell checkers (edit distance), speech recognition and decoders (the Viterbi algorithm), TeX\'s line breaking (minimum badness per paragraph), routing (Bellman–Ford is a DP over the number of edges), compilers (instruction selection on expression trees), and resource allocation in operations research, where Richard Bellman coined the term in the 1950s ("programming" meant planning, as in "linear programming").',
        ] },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { viz: 'dp-table', state: { mode: 'coins' }, caption: 'Coin change filled from the smallest amount up. With coins 1, 3 and 4, predict f(6) before the table reaches it: taking the largest coin first gives the wrong answer.' },
    { diagram: FIB_TREE(FIB_REPEATS), caption: 'Naive fib(5): 15 calls for 6 distinct values; highlighted calls repeat a question answered elsewhere.' },
    { diagram: FIB_DAG, caption: 'The subproblem graph of Fibonacci: merge repeated calls and the tree becomes a DAG with n + 1 vertices. DP visits each vertex once; naive recursion walks every path.' },
    { diagram: A(['f0:0', 'f1:1', 'f2:2', 'f3:1', 'f4:1', 'f5:2', 'f6:2'], [3, 6]), caption: 'Minimum coins for coins [1, 3, 4], amounts 0 to 6. f(6) = 1 + f(3) = 2 uses the coin 3 twice; greedy (4, 1, 1) uses 3 coins.' },
    { diagram: SQUARE(['q', 's', 't', 'r']), caption: 'Longest simple paths on the square: q, s, t, r is the longest q → r path, yet the longest q → t path (q, r, t) does not contain it. No optimal substructure on the vertex alone.' },
  ],

  // F — code
  code: [
    {
      id: 'fib-calls', title: 'Counting calls: naive Fibonacci against a memo table',
      code: `calls = 0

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
# 30 832040 2692537 59`,
      walkthrough: [
        { lines: [1, 8], text: 'The naive recursion from chapter 10 with a global call counter. Calls: $C(n) = 1 + C(n − 1) + C(n − 2)$, which solves to $2F(n + 1) − 1$.' },
        { lines: [10, 17], text: 'The memoized version: look up first; compute and store only on a miss. Each value from 2 to $n$ is computed once and makes two calls, so $2n − 1$ calls in total for $n ≥ 1$.' },
        { lines: [19, 25], text: 'Same answers, wildly different work: 2,692,537 calls against 59 at $n = 30$ (0.39 s against 0.00003 s on this machine).' },
      ],
      tests: [
        { input: 'fib_memo(90, {})', expected: '2880067194370816120' },
        { input: 'fib_naive(0), fib_memo(1, {})', expected: '(0, 1)' },
      ],
    },
    {
      id: 'coins', title: 'Minimum coins: greedy, naive recursion and memoized recursion',
      code: `INF = float('inf')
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
# inf`,
      walkthrough: [
        { lines: [4, 9], text: 'Greedy takes as many of the largest coin as fit, then the next. One option per coin value, no reconsidering: 4 + 1 + 1 for amount 6.' },
        { lines: [11, 20], text: 'The recurrence $f(a) = 1 + min over c ≤ a of f(a − c)$, written directly. "Impossible" is $∞$, the neutral element of `min`, so it never wins against a real solution.' },
        { lines: [22, 34], text: 'The same recurrence with a memo keyed on the state `a`. The base case comes after the lookup only for uniformity; it could come first.' },
        { lines: [36, 47], text: 'Greedy says 3 coins for 6; both DP versions say 2. The naive count grows by about $φ$ per unit; the memo count is $3a − 4$. Amount 500 takes 1,496 calls. Amount 1,000 would need a recursion 1,000 calls deep and hits Python\'s default limit of about 1,000 frames: chapter 65 deals with depth.' },
      ],
      tests: [
        { input: 'min_coins_memo([1, 5, 10, 20, 25], 40, {}), greedy_coins([1, 5, 10, 20, 25], 40)', expected: '(2, 3)' },
        { input: 'min_coins_memo([5, 7], 1, {})', expected: 'inf' },
        { input: 'min_coins_memo([1, 5, 10, 25], 63, {}) == greedy_coins([1, 5, 10, 25], 63)', expected: 'True' },
      ],
    },
    {
      id: 'kinds', title: 'One state space, three questions (and the ordered-vs-set trap)',
      code: `from functools import cache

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
# 5 3`,
      walkthrough: [
        { lines: [5, 21], text: 'Three functions with the same state and the same choice ("which coin is last?"). Only the combination changes: `sum` with base 1, `min` with base 0 and neutral $∞$, `any` with base True.' },
        { lines: [23, 31], text: 'Counting **multisets** needs a second parameter: coins are considered in a fixed order, and each multiset is counted once, by how many copies of each value it has. For [1, 3, 4] at 6: {1×6}, {1×3, 3}, {1×2, 4}, {3, 3}: 4, against 9 ordered sequences.' },
        { lines: [33, 37], text: 'A cache is keyed on the arguments only. Changing the global `coins` without `cache_clear()` would silently reuse answers for the old coins: memoized functions must be **pure** in their arguments (pitfall 2).' },
      ],
      tests: [
        { input: 'ways_ordered(3), ways_multiset(2, 3)', expected: '(3, 2)' },
        { input: 'fewest(0), possible(0)', expected: '(0, True)' },
      ],
    },
    {
      id: 'subsets', title: 'From backtracking to DP: count subsets with a given sum',
      code: `calls = 0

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
# 1969 1371 685`,
      walkthrough: [
        { lines: [3, 11], text: 'Plain backtracking: one take/skip choice per element, no pruning, so all $2²¹ − 1$ nodes of the tree for 20 numbers.' },
        { lines: [13, 25], text: 'The same choices, memoized on `(i, remaining)`. Two different sets of earlier choices with the same remaining sum have the same future, so the subtree below them is computed once. Negative `remaining` is cut immediately (valid because all numbers are positive).' },
        { lines: [27, 32], text: '2,097,151 calls against 1,371, with 685 distinct states stored: the count of pairs actually reached, below the $21 × 51$ possible.' },
      ],
      tests: [
        { input: 'count_memo([1, 2, 3, 3], 0, 6, {})', expected: '3' },
        { input: 'count_memo([], 0, 0, {}), count_memo([5], 0, 0, {})', expected: '(1, 1)' },
        { input: 'count_backtrack([1, 1, 1], 0, 2)', expected: '3' },
      ],
    },
    {
      id: 'longest-path', title: 'Longest simple path: optimal substructure fails (brute force)',
      code: `adj = {'q': ['r', 's'], 'r': ['q', 't'], 's': ['q', 't'], 't': ['r', 's']}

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
# ['q', 's', 't', 'r', 'q', 's', 't'] False`,
      walkthrough: [
        { lines: [3, 13], text: 'Exhaustive search over simple paths. The `used` set is part of the state: the answer for `u` depends on it, which is exactly why a memo keyed on `u` alone would be wrong.' },
        { lines: [15, 20], text: 'The longest q → t path is q, r, t (2 edges), but the longest q → r path is q, s, t, r (3 edges), not the prefix q, r. Gluing the longest q → r and r → t paths repeats vertices: not a simple path.' },
      ],
      tests: [
        { input: 'len(longest_simple("q", "q", {"q"}))', expected: '1' },
        { input: 'longest_simple("s", "r", {"s"})', expected: "['s', 'q', 'r']" },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'naive Fibonacci', best: '$Θ(φⁿ)$', average: '$Θ(φⁿ)$', worst: '$Θ(φⁿ)$', space: '$O(n)$ stack', why: '$C(n) = 1 + C(n − 1) + C(n − 2) = 2F(n + 1) − 1$ calls of $O(1)$ work; depth $n$.' },
      { operation: 'memoized Fibonacci', worst: '$Θ(n)$', space: '$Θ(n)$ table + $O(n)$ stack', why: '$n + 1$ states, each computed once with $O(1)$ work; $2n − 1$ calls.' },
      { operation: 'any DP (general rule)', worst: '$Σ$ over states of (transition cost)', space: 'number of states (+ recursion depth if top-down)', why: 'Each state is computed once; computing it costs one look at each option.' },
      { operation: 'minimum coins, $k$ coin values, amount $A$', worst: '$O(A · k)$', space: '$O(A)$', why: '$A + 1$ states, $k$ options each. Pseudo-polynomial: $A$ is a value, not an input length.' },
      { operation: 'naive minimum coins, coins [1, 3, 4]', worst: '$Θ(φ^A)$', space: '$O(A)$ stack', why: '$C(a) = 1 + C(a − 1) + C(a − 3) + C(a − 4)$; characteristic root $φ$ of $(x² + 1)(x² − x − 1)$. Measured ×123 per +10.' },
      { operation: 'counting subsets with sum $T$, $n$ positive numbers', worst: '$O(n · T)$', space: '$O(n · T)$', why: 'At most $(n + 1)(T + 1)$ states $(i, remaining)$, two options each; backtracking is $Θ(2ⁿ)$.' },
      { operation: 'greedy coins', worst: '$O(k log k)$', space: '$O(1)$', why: 'Sort the values, one division per value. Fast, but correct only for canonical coin systems.' },
    ],
    notes: [
      { t: 'p', text: '**Theory against practice.** The rule "states × transition cost" is exact for the work but hides constants: a memoized call in Python costs a function call plus a dictionary lookup, about 0.3 µs on this machine (measured over $3 × 10⁶$ calls for coins [1, 3, 4] up to $10⁶$), so $10⁷$ states with a few options each take several seconds. The counts in listings 1, 2 and 4 are machine-independent; the times are not. [Memoization and Tabulation](#memoization-and-tabulation) measures the loop-based version against the recursive one.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Counting the calls of fib(5), with and without a memo', level: 'beginner',
      problem: [{ t: 'p', text: 'Count the calls made by the naive `fib(5)` and by the memoized version (listing 1), and say which calls the memo saves.' }],
      steps: [
        { text: 'Naive: $C(0) = C(1) = 1$ and $C(n) = 1 + C(n − 1) + C(n − 2)$, so $C(2) = 3$, $C(3) = 5$, $C(4) = 9$, $C(5) = 15$.', state: FIB_TREE() },
        { text: 'Memo, depth-first left to right: f5 → f4 → f3 → f2 → f1 (base), f0 (base): f2 stored. Back in f3: f1 (base): f3 stored. Back in f4: f2, **found**. f4 stored. Back in f5: f3, **found**.', state: FIB_TREE(['a', 'b', 'd', 'h', 'n', 'o', 'i', 'e', 'c']) },
        { text: 'Highlighted: the 9 calls the memo version makes ($2 · 5 − 1$). The second f2 and the second f3 are answered by lookups; the 6 calls below them (three f1, two f0 and one f2) never happen.' },
      ],
      takeaway: 'Memoization turns the call tree into the subproblem DAG: one computation per distinct subproblem, plus one cheap lookup per repeated edge.',
    },
    {
      title: 'Filling the minimum-coins table and beating greedy', level: 'easy',
      problem: [{ t: 'p', text: 'Coins `[1, 3, 4]`. Compute $f(a)$ for $a = 0 … 6$ in increasing order and recover an optimal set of coins for 6.' }],
      steps: [
        { text: '$f(0) = 0$. $f(1) = 1 + f(0) = 1$. $f(2) = 1 + f(1) = 2$ (only the coin 1 fits).', state: A(['0', '1', '2', '·', '·', '·', '·'], [0, 1, 2]) },
        { text: '$f(3) = 1 + min(f(2), f(0)) = 1$ (coin 3). $f(4) = 1 + min(f(3), f(1), f(0)) = 1$ (coin 4).', state: A(['0', '1', '2', '1', '1', '·', '·'], [3, 4]) },
        { text: '$f(5) = 1 + min(f(4), f(2), f(1)) = 1 + min(1, 2, 1) = 2$. $f(6) = 1 + min(f(5), f(3), f(2)) = 1 + min(2, 1, 2) = 2$, through the coin 3.', state: A(['0', '1', '2', '1', '1', '2', '2'], [5, 6]) },
        { text: '**Recover** the coins: at 6 the minimizing coin is 3, go to $f(3)$; at 3 the minimizing coin is 3, go to $f(0)$. Answer {3, 3}. Greedy\'s 4 + 1 + 1 corresponds to the option $1 + f(2) = 3$, which the min rejects.', state: A(['0', '1', '2', '1', '1', '2', '2'], [0, 3, 6]) },
      ],
      takeaway: 'DP evaluates every last-coin option against finished smaller answers; greedy evaluates one. Following the minimizing choice backwards recovers the solution itself (chapter 65 stores it).',
    },
    {
      title: 'Ordered sequences against multisets', level: 'medium',
      problem: [{ t: 'p', text: 'Coins `[1, 2]`, amount 4. Count (a) ordered sequences of coins and (b) multisets of coins summing to 4, each with a correct state.' }],
      steps: [
        { text: '(a) $f(a) = f(a − 1) + f(a − 2)$, $f(0) = 1$: $f = 1, 1, 2, 3, 5$. Five sequences: 1111, 112, 121, 211, 22. The groups "last coin 1" (3 sequences) and "last coin 2" (2) are disjoint and cover everything.', state: A(['1', '1', '2', '3', '5']) },
        { text: '(b) $g(i, a)$ = multisets for $a$ using the first $i$ values. Row $i = 1$ (only 1s): one way for every $a$. Row $i = 2$: $g(2, a) = g(1, a) + g(2, a − 2)$.', state: { kind: 'grid', cells: [['', 'a=0', '1', '2', '3', '4'], ['{1}', 1, 1, 1, 1, 1], ['{1,2}', 1, 1, 2, 2, 3]], highlight: [[2, 5]] } },
        { text: '$g(2, 4) = g(1, 4) + g(2, 2) = 1 + 2 = 3$: {1, 1, 1, 1}, {1, 1, 2}, {2, 2}. Each multiset is counted once: by whether it uses any 2 (and then, recursively, how many).' },
        { text: 'Why (a) overcounts sets: {1, 1, 2} appears as 112, 121 and 211, once per position of the 2. The one-parameter state cannot tell these apart, so it cannot count sets.' },
      ],
      takeaway: 'For counting, decide first whether order matters. Ordered: choose the last element freely. Unordered: fix an order on the item types and make it part of the state.',
    },
    {
      title: 'When a state is too small: longest simple path and frog jump', level: 'hard',
      problem: [{ t: 'p', text: 'Show that "longest simple path from $u$ to $t$" cannot be computed from the same question for the neighbours of $u$, and find the missing information in the frog-jump memo of section D.' }],
      steps: [
        { text: 'Tempting recurrence: $L(u) = 1 + max over neighbours v of L(v)$. On the square q – r – t – s – q with target t: $L(t) = 0$, and $L(r)$ wants to use the path r, q, s, t (3 edges) through q, while $L(q)$ wants q, r, t or q, s, t.', state: SQUARE(['q', 'r', 't']) },
        { text: 'Combining them: $L(q) = 1 + L(r)$ would claim q, r, q, s, t, which revisits q. The answer for r depends on whether q is already used, so the value of a state is not a fixed number: the recurrence is ill-defined. Listing 5 confirms by brute force that the longest q → t path does not extend the longest q → r path.' },
        { text: 'Frog jump `[0, 1, 2, 3, 6]`: stone 3 can be reached with last jump 1 (0, 1, 2, 3) or 2 (0, 1, 3). From 3, jump 3 reaches 6 only with last jump 2. So the value of "stone 3" depends on the last jump: the state must be `(stone, last jump)`. With that state the values are fixed and the memo is correct.' },
        { text: 'Test for any proposed state: if two different histories reach the same state, do they have the same set of possible futures? If not, add the distinguishing information to the state, and recount the states to check the result is still small.' },
      ],
      takeaway: 'A correct state is a sufficient summary of the past. Too small: wrong answers. Too large: exponential. DP design is finding the summary in between.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'misconception', title: '"DP is recursion plus a cache"', blocks: [
      { t: 'p', text: 'The cache is the easy part. A cache only helps if the number of distinct arguments is small, and it is only correct if the function\'s result depends on nothing but its arguments. Caching a function whose argument is a tuple of used items has exponentially many keys (no speed-up); caching a function that reads a global or a mutable set gives wrong answers. The design work is the state.' },
    ] },
    { kind: 'mistake', title: 'Memoizing a function that is not pure', blocks: [
      { t: 'p', text: 'If the result depends on a global variable, a mutable default, a `visited` set or anything else that is not in the key, the memo returns answers computed under different conditions. Listing 3 must call `cache_clear()` after changing the global `coins`; the frog-jump memo on the stone alone answers stone 3 from a visit with a different last jump. Put every input the result depends on into the parameters.' },
    ] },
    { kind: 'mistake', title: 'Using a non-neutral value for "impossible"', blocks: [
      { t: 'p', text: 'In a minimization, store impossible states as $∞$, not $−1$ or 0. With $−1$, `1 + f(a - c)` becomes 0 and wins every `min`: coins `[2]` at amount 3 reports 0 coins (via $f(1) = −1$). Convert $∞$ to $−1$ only once, when returning the final answer. In a counting DP, impossible is 0; in a feasibility DP, False.' },
    ] },
    { kind: 'mistake', title: 'Counting sequences when the question asks for sets (or the reverse)', blocks: [
      { t: 'p', text: '"Number of combinations of coins" (sets: 3 for [1, 2] at 4) and "number of ordered ways" (sequences: 5) are different numbers from almost the same code. Read the examples: if 1 + 2 and 2 + 1 are listed separately, order matters. Then pick the state: one parameter for sequences, (item index, amount) for sets.' },
    ] },
    { kind: 'misconception', title: '"Greedy worked on the examples, so it is correct"', blocks: [
      { t: 'p', text: 'Coins `[1, 5, 10, 25]` are canonical, so greedy passes every test built from them; `[1, 3, 4]` at 6 or `[1, 5, 10, 20, 25]` at 40 break it. Either prove the greedy choice (exchange argument) or use DP. A two-minute stress test against the DP on small inputs (coding exercise 3) is the fastest way to find out.' },
    ] },
    { kind: 'edge-case', title: 'Base cases and the empty solution', blocks: [
      { t: 'p', text: 'Amount 0 has exactly **one** way (the empty selection) and needs **zero** coins. Writing `ways(0) = 0` makes every count 0; writing `fewest(0) = 1` adds one to every answer. Also check the states with no valid option (an amount smaller than every coin): they must return the neutral value, not crash on `min([])` (use `default=`).' },
    ] },
    { kind: 'interview-pitfall', title: 'Coding before stating the state', blocks: [
      { t: 'p', text: 'Say the five parts out loud first: "$f(a)$ is the fewest coins for amount $a$; the last coin is any $c ≤ a$, so $f(a) = 1 + min f(a − c)$; $f(0) = 0$; answer $f(A)$; increasing $a$. $A + 1$ states times $k$ coins: $O(A k)$." It shows the interviewer you have a correct plan, and the complexity falls out of it. If the interviewer proposes greedy, a counterexample is the strongest reply.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'dp-1d', note: 'One-parameter states over a sequence or an amount (Fibonacci, minimum coins, word break). [1D DP](#dp-1d) is the next stop after the method chapters.' },
    { pattern: 'knapsack', note: 'Counting subsets with a sum and counting multisets of coins use the (item index, amount) state introduced here; [Knapsack Problems](#knapsack) develops it.' },
    { pattern: 'greedy', note: 'When the greedy-choice property fails (coins [1, 3, 4]), DP is the fix: same state and choice, but every option is tried. When it holds, greedy is simpler.' },
    { pattern: 'backtracking', note: 'A backtracking search whose future depends only on a small summary of the past becomes a DP by memoizing on that summary (listing 4: 2,097,151 → 1,371 calls).' },
    { pattern: 'divide-and-conquer', note: 'Same recursive shape, but the subproblems are disjoint, so there is nothing to reuse (merge sort: 0 repeated ranges).' },
    { pattern: 'dp-bitmask', note: 'When the state must remember a set (longest simple path, travelling salesman), the states are subsets: exponential, but far fewer than permutations.' },
  ],

  // K — problems
  problems: [
    {
      id: 'dp-foundations/tribonacci', title: 'N-th Tribonacci number', level: 'beginner', patterns: ['dp-1d'],
      statement: [{ t: 'p', text: 'The Tribonacci sequence is $T(0) = 0$, $T(1) = 1$, $T(2) = 1$ and $T(n) = T(n − 1) + T(n − 2) + T(n − 3)$ for $n ≥ 3$. Given $n$, return $T(n)$. Then explain why the direct recursion is too slow for $n = 37$.' }],
      examples: [
        { input: 'n = 4', output: '4', explanation: '$T(3) = 0 + 1 + 1 = 2$, $T(4) = 1 + 1 + 2 = 4$.' },
        { input: 'n = 25', output: '1389537' },
      ],
      constraints: ['$0 ≤ n ≤ 37$', 'the answer fits in a 32-bit integer'],
      hints: [
        'Count the calls of the direct recursion: $C(n) = 1 + C(n − 1) + C(n − 2) + C(n − 3)$. How fast does that grow?',
        'How many different values of $n$ can the recursion ever be called with?',
        'Store each $T(k)$ once, or compute them in increasing order keeping only the last three.',
      ],
      bruteForce: {
        idea: 'The recurrence written as a recursive function, no table. Each call makes three calls.',
        code: `def tribonacci(n):
    if n == 0:
        return 0
    if n <= 2:
        return 1
    return tribonacci(n - 1) + tribonacci(n - 2) + tribonacci(n - 3)`,
        time: '$Θ(1.839ⁿ)$ calls (about $4 × 10⁹$ for $n = 37$)', space: '$O(n)$ stack',
      },
      optimized: {
        idea: 'There are only $n + 1$ states. Compute them in increasing order; each needs only the previous three, so keep three variables.',
        code: `def tribonacci(n):
    if n == 0:
        return 0
    a, b, c = 0, 1, 1                      # T(i), T(i + 1), T(i + 2) for i = 0
    for _ in range(n - 2):
        a, b, c = b, c, a + b + c
    return c if n >= 2 else b`,
        time: '$O(n)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Overlap:** the recursion\'s calls satisfy $C(n) = 1 + C(n − 1) + C(n − 2) + C(n − 3)$, which grows like $1.839ⁿ$ (the root of $x³ = x² + x + 1$), yet only $n + 1$ arguments exist. **Order:** $T(n)$ uses only smaller indices, so increasing order works. **Correctness:** by induction, after the $j$-th loop iteration $(a, b, c) = (T(j), T(j + 1), T(j + 2))$; it holds before the loop ($j = 0$), and the update maps the triple for $j$ to the triple for $j + 1$ by the recurrence. After $n − 2$ iterations, $c = T(n)$. For $n = 1$ the loop does not run and $b = 1$.' },
      ],
      tests: [
        { input: 'tribonacci(4)', expected: '4' },
        { input: 'tribonacci(25)', expected: '1389537' },
        { input: '[tribonacci(i) for i in range(6)]', expected: '[0, 1, 1, 2, 4, 7]' },
      ],
    },
    {
      id: 'dp-foundations/perfect-squares', title: 'Fewest perfect squares', level: 'easy', patterns: ['dp-1d', 'greedy'],
      statement: [{ t: 'p', text: 'Given $n ≥ 1$, return the least number of perfect squares (1, 4, 9, 16, …) that sum to $n$. Show that "take the largest square that fits" is wrong.' }],
      examples: [
        { input: 'n = 12', output: '3', explanation: '4 + 4 + 4. Greedy takes 9 + 1 + 1 + 1: 4 squares.' },
        { input: 'n = 13', output: '2', explanation: '4 + 9.' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁴$'],
      hints: [
        'This is minimum coins where the coins are the squares up to $n$.',
        'State $f(m)$ = fewest squares summing to $m$. Which square is last?',
        '$f(m) = 1 + min over k² ≤ m of f(m − k²)$, $f(0) = 0$. There are about $√n$ options per state.',
      ],
      bruteForce: {
        idea: 'Try every last square recursively, without a table.',
        code: `def num_squares(n):
    if n == 0:
        return 0
    best = n                               # n ones always work
    k = 1
    while k * k <= n:
        best = min(best, 1 + num_squares(n - k * k))
        k += 1
    return best`,
        time: 'exponential (5,214,606 calls for $n = 43$)', space: '$O(n)$ stack',
      },
      optimized: {
        idea: 'Bottom-up over $m = 1 … n$: each state tries every square $≤ m$.',
        code: `def num_squares(n):
    squares = [k * k for k in range(1, int(n ** 0.5) + 2) if k * k <= n]
    f = [0] + [n] * n                      # f[m] <= m (all ones)
    for m in range(1, n + 1):
        for s in squares:
            if s > m:
                break
            if f[m - s] + 1 < f[m]:
                f[m] = f[m - s] + 1
    return f[n]`,
        time: '$O(n √n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Minimum-coins theorem with the squares as coins: any optimal representation of $m > 0$ has a last square $s$, and removing it leaves a representation of $m − s$ (decomposition); conversely, an optimal representation of $m − s$ plus $s$ represents $m$ (achievability). States are filled in increasing $m$, and every transition goes to a smaller $m$, so each read value is final. $n$ states × at most $√n$ squares. Greedy fails at 12 because no optimal representation of 12 contains 9 (the greedy-choice property fails). [Advanced]: by Lagrange\'s four-square theorem the answer is always at most 4, and number theory (Legendre\'s three-square theorem) gives an $O(√n)$ method; the DP needs none of it.' },
      ],
      tests: [
        { input: 'num_squares(12)', expected: '3' },
        { input: 'num_squares(13)', expected: '2' },
        { input: 'num_squares(1)', expected: '1' },
        { input: 'num_squares(30)', expected: '3' },
      ],
    },
    {
      id: 'dp-foundations/combination-sum-iv', title: 'Combination sum IV: ordered ways to reach a target', level: 'medium', patterns: ['dp-1d', 'backtracking'],
      statement: [{ t: 'p', text: 'Given an array of **distinct** positive integers `nums` and a `target`, return the number of **ordered** sequences of elements of `nums` (each usable any number of times) that sum to `target`. Different orders count as different sequences.' }],
      examples: [
        { input: 'nums = [1, 2, 3], target = 4', output: '7', explanation: '1111, 112, 121, 211, 13, 31, 22.' },
        { input: 'nums = [9], target = 3', output: '0' },
      ],
      constraints: ['$1 ≤ len(nums) ≤ 200$', '$1 ≤ nums[i] ≤ 1000$, all distinct', '$1 ≤ target ≤ 1000$', 'the answer fits in a 32-bit integer'],
      hints: [
        'Backtracking: pick the first element, recurse on what remains. Does the rest depend on anything except the remaining sum?',
        'State $f(t)$ = number of ordered sequences summing to $t$. Choose the last (or first) element.',
        '$f(t) = Σ over x in nums, x ≤ t of f(t − x)$, $f(0) = 1$. Because order matters, one parameter suffices.',
      ],
      bruteForce: {
        idea: 'Enumerate sequences by backtracking: try every element as the next one while the remaining sum is non-negative.',
        code: `def combination_sum4(nums, target):
    def count(remaining):
        if remaining == 0:
            return 1
        total = 0
        for x in nums:
            if x <= remaining:
                total += count(remaining - x)
        return total
    return count(target)`,
        time: 'proportional to the answer (exponential)', space: '$O(target)$ stack',
      },
      optimized: {
        idea: 'The future depends only on the remaining sum: tabulate $f(0 … target)$ in increasing order.',
        code: `def combination_sum4(nums, target):
    f = [1] + [0] * target                 # f[0] = 1: the empty sequence
    for t in range(1, target + 1):
        for x in nums:
            if x <= t:
                f[t] += f[t - x]           # sequences whose last element is x
    return f[target]`,
        time: '$O(target · n)$', space: '$O(target)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Bijection by the last element.** Every non-empty sequence summing to $t$ has a unique last element $x$, and removing it gives a sequence summing to $t − x$; conversely, appending $x$ to any sequence for $t − x$ gives one for $t$. So the sequences for $t$ split into disjoint groups, one per $x ≤ t$, of sizes $f(t − x)$. The empty sequence is the one way to make 0. Order of evaluation: increasing $t$. The brute force counts the same sequences one by one, so its time is at least the answer; for `[1, 2, 3]` and target 30 the answer is already 53,798,080. Note the contrast with coins as **sets** (multisets of [1, 2, 3] summing to 4: only 4), which needs the state (index, amount).' },
      ],
      tests: [
        { input: 'combination_sum4([1, 2, 3], 4)', expected: '7' },
        { input: 'combination_sum4([9], 3)', expected: '0' },
        { input: 'combination_sum4([2, 3], 7)', expected: '3' },
        { input: 'combination_sum4([1, 2], 10)', expected: '89' },
      ],
    },
    {
      id: 'dp-foundations/frog-jump', title: 'Frog jump: a state with extra information', level: 'hard', patterns: ['dp-1d', 'backtracking'],
      statement: [{ t: 'p', text: 'Stones lie at the increasing positions `stones` (the first is 0). A frog starts on stone 0, and its first jump must be exactly 1 unit. If its last jump was $k$ units, its next jump must be $k − 1$, $k$ or $k + 1$ units (and positive), always forward, and it may only land on stones. Return whether it can reach the last stone.' }],
      examples: [
        { input: 'stones = [0, 1, 3, 5, 6, 8, 12, 17]', output: 'True', explanation: 'Jumps 1, 2, 2, 3, 4, 5: positions 0, 1, 3, 5, 8, 12, 17.' },
        { input: 'stones = [0, 1, 2, 3, 4, 8, 9, 11]', output: 'False', explanation: 'The gap from 4 to 8 needs a jump of 4, but the largest jump that reaches 4 is 2 (0, 1, 2, 4), allowing at most 3 next.' },
      ],
      constraints: ['$2 ≤ len(stones) ≤ 2000$', '$0 ≤ stones[i] ≤ 2^31 − 1$, strictly increasing, `stones[0] == 0`'],
      hints: [
        'Backtracking over (current stone, last jump) explores all jump sequences. Can two different sequences arrive at the same stone with the same last jump?',
        'Is the stone alone enough as a state? Try `[0, 1, 2, 3, 6]`.',
        'State `(i, k)`: on stone $i$ after a jump of $k$. The last jump is at most $i$ (each jump is at most one more than the previous, starting from 1), so there are $O(n²)$ states with $O(1)$ transitions using a position → index map.',
      ],
      bruteForce: {
        idea: 'Depth-first search over every jump sequence, no memo.',
        code: `def can_cross(stones):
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
    return go(1, 1)`,
        time: 'exponential in the worst case (up to $3^depth$ sequences)', space: '$O(n)$ stack',
      },
      optimized: {
        idea: 'Memoize the search on `(stone index, last jump)`; compute the table bottom-up as a set of reachable last jumps per stone to avoid deep recursion.',
        code: `def can_cross(stones):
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
    return len(jumps[-1]) > 0`,
        time: '$O(n²)$', space: '$O(n²)$',
      },
      whyItWorks: [
        { t: 'p', text: '**State.** Whether the frog can finish from stone $i$ depends only on $i$ and the last jump $k$ (which jumps are allowed next), not on how it got there: two histories with the same $(i, k)$ have the same futures. The stone alone is not enough (`[0, 1, 2, 3, 6]`: stone 3 is a dead end after a jump of 1 but not after a jump of 2). **Order.** Jumps go forward, so processing stones in increasing index means `jumps[i]` is complete before it is read: every way to land on $i$ comes from a smaller index. **Invariant:** $k ∈ jumps[i]$ iff some valid jump sequence lands on stone $i$ with last jump $k$ (induction on $i$). **Count:** $k ≤ i$ on stone $i$ (the $j$-th jump is at most $j$, and landing on stone $i$ takes at most $i$ jumps), so at most $O(n²)$ pairs, each with 3 transitions.' },
      ],
      tests: [
        { input: 'can_cross([0, 1, 3, 5, 6, 8, 12, 17])', expected: 'True' },
        { input: 'can_cross([0, 1, 2, 3, 4, 8, 9, 11])', expected: 'False' },
        { input: 'can_cross([0, 1, 2, 3, 6])', expected: 'True' },
        { input: 'can_cross([0, 2])', expected: 'False' },
      ],
    },
    {
      id: 'dp-foundations/word-break', title: 'Word break', level: 'interview', patterns: ['dp-1d', 'trie'],
      statement: [{ t: 'p', text: 'Given a string `s` and a list of words `word_dict`, return whether `s` can be split into a sequence of one or more dictionary words (words may be reused).' }],
      examples: [
        { input: 's = "leetcode", word_dict = ["leet", "code"]', output: 'True' },
        { input: 's = "applepenapple", word_dict = ["apple", "pen"]', output: 'True' },
        { input: 's = "catsandog", word_dict = ["cats", "dog", "sand", "and", "cat"]', output: 'False' },
      ],
      constraints: ['$1 ≤ len(s) ≤ 300$', '$1 ≤ len(word_dict) ≤ 1000$', '$1 ≤$ word length $≤ 20$', 'lowercase English letters'],
      hints: [
        'The recursion tries every dictionary word as a prefix and recurses on the rest. What does "the rest" depend on?',
        'Only on the start index $i$ of the remaining suffix: $n + 1$ states.',
        '$f(i)$ = can `s[i:]` be split? $f(n) = True$; $f(i) = any over j of (s[i:j] in words and f(j))$. Limit $j − i$ to the longest word length.',
      ],
      bruteForce: {
        idea: 'Recursive search: try every prefix that is a word, recurse on the suffix, no memo.',
        code: `def word_break(s, word_dict):
    words = set(word_dict)
    def go(i):
        if i == len(s):
            return True
        for j in range(i + 1, len(s) + 1):
            if s[i:j] in words and go(j):
                return True
        return False
    return go(0)`,
        time: 'exponential: 2,192,444 calls for `"a" * 22 + "b"` with words a, aa, aaa, aaaa', space: '$O(n)$ stack',
      },
      optimized: {
        idea: 'Tabulate $f(i)$ from right to left; only try word lengths up to the longest word.',
        code: `def word_break(s, word_dict):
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
    return f[0]`,
        time: '$O(n · L²)$ for longest word length $L$ (L slices of length up to L per index)', space: '$O(n + total dictionary size)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Feasibility DP.** $f(i)$ is True iff `s[i:]` splits into words. Decomposition: a split of `s[i:]` (non-empty) starts with some word `s[i:j]`, and the remaining words split `s[j:]`, so $f(j)$ is True. Achievability: if `s[i:j]` is a word and `s[j:]` splits, so does `s[i:]`. The base $f(n) = True$ is the empty split. Every transition goes to a larger index, so right to left is a valid order. The brute force re-solves the same suffix once per way of splitting the prefix before it (the "aaa…ab" input has exponentially many such ways and no solution at all, so it never stops early). **Interview follow-ups:** return one split (store the $j$ that worked), list all splits (Word Break II: the output can be exponential, so backtracking with this table as pruning), or use a trie of the words to try all prefixes in one walk.' },
      ],
      tests: [
        { input: 'word_break("leetcode", ["leet", "code"])', expected: 'True' },
        { input: 'word_break("applepenapple", ["apple", "pen"])', expected: 'True' },
        { input: 'word_break("catsandog", ["cats", "dog", "sand", "and", "cat"])', expected: 'False' },
        { input: 'word_break("a" * 18 + "b", ["a", "aa", "aaa", "aaaa"])', expected: 'False' },
        { input: 'word_break("ab", ["a", "b", "ab"])', expected: 'True' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'mcq', id: 'kc-properties', prompt: [{ t: 'p', text: 'Merge sort is recursive and combines optimal answers to subproblems, yet memoizing it saves nothing. Which property is missing?' }], options: [
        { text: 'Overlapping subproblems: every range is sorted only once', correct: true, why: 'Measured: 1,999 calls on 1,999 distinct ranges for 1,000 items. Nothing repeats, so nothing is reused.' },
        { text: 'Optimal substructure', correct: false, why: 'Sorting a range does use sorted halves; the structure is fine. What is missing is repetition.' },
        { text: 'A base case', correct: false, why: 'Merge sort has a base case (ranges of length ≤ 1).' },
        { text: 'An evaluation order', correct: false, why: 'The recursion defines one (halves before the whole). Order is not the problem.' },
      ] },
      { type: 'short', id: 'kc-memo-calls', prompt: [{ t: 'p', text: 'The memoized `fib_memo(n, {})` of listing 1 makes $2n − 1$ calls for $n ≥ 1$. How many calls does it make for $n = 40$?' }], accept: ['79'], why: '$2 · 40 − 1 = 79$: the values 2 … 40 are each computed once with two calls, and one of each pair after the first descent is a lookup.' },
      { type: 'truefalse', id: 'kc-neutral', prompt: [{ t: 'p', text: 'In the minimum-coins DP it is fine to store impossible amounts as $−1$, as long as the final answer is also reported as $−1$.' }], answer: false, why: '$1 + (−1) = 0$ beats every real candidate in the `min`: coins [2] at amount 3 would report 0 coins. Store $∞$ inside the DP and convert at the end.' },
      { type: 'mcq', id: 'kc-order', prompt: [{ t: 'p', text: 'Coins [1, 2], amount 4. The recurrence $f(a) = f(a − 1) + f(a − 2)$, $f(0) = 1$, returns 5. What does 5 count?' }], options: [
        { text: 'Ordered sequences of coins (1+1+2 and 2+1+1 are different)', correct: true, why: 'Choosing "the last coin" freely distinguishes orders: 1111, 112, 121, 211, 22.' },
        { text: 'Multisets of coins', correct: false, why: 'There are only 3 multisets ({1,1,1,1}, {1,1,2}, {2,2}); counting them needs the state (coin index, amount).' },
        { text: 'The fewest coins', correct: false, why: 'The fewest is 2 (2 + 2); that needs `min`, not a sum.' },
        { text: 'Nothing meaningful: the base case is wrong', correct: false, why: '$f(0) = 1$ (the empty sequence) is the correct base for counting.' },
      ] },
    ],
    mcqs: [
      { type: 'mcq', id: 'mcq-greedy', prompt: [{ t: 'p', text: 'For coins [1, 3, 4] and amount 6, greedy (largest coin first) uses 3 coins and DP uses 2. What exactly does DP do that greedy does not?' }], options: [
        { text: 'For each amount it compares every possible last coin, using the best answers for the smaller amounts', correct: true, why: '$f(6) = 1 + min(f(5), f(3), f(2))$ finds the coin 3; greedy only looks at the 4.' },
        { text: 'It sorts the coins in increasing order instead of decreasing', correct: false, why: 'Smallest first is worse (six 1s). Order of a single rule is not the issue; trying all options is.' },
        { text: 'It backtracks over every sequence of coins', correct: false, why: 'That is backtracking, exponential. DP considers each amount once.' },
        { text: 'It uses a heap of candidate amounts', correct: false, why: 'A heap would make it Dijkstra-like; minimum coins needs no priority queue.' },
      ] },
      { type: 'mcq', id: 'mcq-state', prompt: [{ t: 'p', text: 'A memo for frog jump keyed only on the stone index returns False for `[0, 1, 2, 3, 6]`, whose true answer is True. Why?' }], options: [
        { text: 'The allowed next jumps depend on the last jump, so different visits to the same stone have different futures', correct: true, why: 'Stone 3 after a jump of 1 cannot reach 6; after a jump of 2 it can. The state must be (stone, last jump).' },
        { text: 'The recursion visits the stones out of order', correct: false, why: 'The order of visits is fine; the key is too small.' },
        { text: 'Python dictionaries cannot store booleans', correct: false, why: 'They can. The values are fine; they are stored under the wrong key.' },
        { text: 'The first jump must be 1 and the memo ignores that', correct: false, why: 'The first-jump rule is handled before the search starts.' },
      ] },
      { type: 'complexity', id: 'cx-subsets', prompt: [{ t: 'p', text: 'Counting subsets of $n$ positive integers that sum to $T$, memoized on `(i, remaining)` with two options per state. Worst-case time:' }], options: [
        { text: '$O(n · T)$', correct: true, why: 'At most $(n + 1)(T + 1)$ distinct states, each computed once with $O(1)$ work.' },
        { text: '$O(2ⁿ)$', correct: false, why: 'That is the backtracking tree; the memo collapses nodes with equal (i, remaining).' },
        { text: '$O(n log T)$', correct: false, why: 'Nothing halves; every remaining value from 0 to $T$ may occur.' },
        { text: '$O(n² · T²)$', correct: false, why: 'Each state does constant work, not work proportional to $n · T$.' },
      ] },
      { type: 'mcq', id: 'mcq-substructure', prompt: [{ t: 'p', text: 'Which problem lacks optimal substructure when the state is just the current vertex?' }], options: [
        { text: 'Longest simple path between two vertices', correct: true, why: 'The best continuation depends on which vertices are already used; on the square q–r–t–s the longest q→t path does not extend the longest q→r path.' },
        { text: 'Shortest path with non-negative weights', correct: false, why: 'Prefixes of shortest paths are shortest (cut and paste works).' },
        { text: 'Minimum coins for an amount', correct: false, why: 'Removing the last coin of an optimal solution leaves an optimal solution for the smaller amount.' },
        { text: 'Number of paths in a DAG', correct: false, why: 'Paths from a vertex in a DAG never revisit vertices, so counts combine cleanly.' },
      ] },
      { type: 'trace', id: 'trace-calls', prompt: [{ t: 'p', text: 'What does this print?' }], code: `calls = 0
memo = {}

def f(n):
    global calls
    calls += 1
    if n in memo:
        return memo[n]
    r = 1 if n <= 1 else f(n - 1) + f(n - 2) + f(n - 3)
    memo[n] = r
    return r

print(f(5), calls)`, answer: '17 13', why: 'Values: f(1) = f(0) = f(−1) = 1, f(2) = 3, f(3) = 5, f(4) = 9, f(5) = 17. Calls: seven computations (f(5) down to f(−1), each a first visit) plus two lookups in each of f(3), f(4) and f(5) for their second and third arguments: 7 + 6 = 13.' },
      { type: 'truefalse', id: 'tf-dc', prompt: [{ t: 'p', text: 'Every problem with optimal substructure should be solved with DP rather than greedy.' }], answer: false, why: 'Optimal substructure is needed by both. If the greedy-choice property also holds (activity selection, coins 1/5/10/25), greedy is correct and simpler; DP is needed when it fails.' },
    ],
    conceptual: [
      { id: 'con-properties', question: 'Define overlapping subproblems and optimal substructure. For each, give a problem that has it and one that lacks it, and explain what goes wrong for DP in each missing case.',
        modelAnswer: [
          { t: 'p', text: '**Overlapping subproblems:** the natural recursion asks the same subproblem many times, so distinct subproblems are far fewer than calls. Fibonacci has it ($n + 1$ distinct values, $2F(n + 1) − 1$ calls). Merge sort lacks it (every range once). Without overlap, memoization is correct but useless: it costs memory and saves no work; divide and conquer is the right frame.' },
          { t: 'p', text: '**Optimal substructure:** an optimal solution is made of optimal solutions to subproblems, proved by cut and paste. Minimum coins has it (remove the last coin). Longest simple path on the vertex alone lacks it (the square q–r–t–s). Without it, the recurrence is **wrong**: combining the best sub-answers can give an invalid or suboptimal answer. The fix is a bigger state that restores the property (vertex + used set), possibly exponential.' },
        ],
        rubric: ['Both definitions stated precisely', 'Correct example and non-example for each', 'Missing overlap → no speed-up (not wrong answers)', 'Missing substructure → wrong recurrence; enlarging the state as the fix'] },
      { id: 'con-proof', question: 'Prove that $f(a) = 1 + min over c ≤ a of f(a − c)$, $f(0) = 0$, gives the fewest coins summing to $a$. Name the two halves of the induction step and say which one is optimal substructure.',
        modelAnswer: [
          { t: 'p', text: 'Strong induction on $a$. Base: 0 coins for 0. Step for $a > 0$, assuming $f(b) = OPT(b)$ for $b < a$. **Achievability (≥ direction of f):** each candidate $1 + f(a − c)$ is the size of a real solution (an optimal one for $a − c$ plus coin $c$), so $OPT(a) ≤ f(a)$. **Decomposition:** an optimal solution for $a$ contains some coin $c$; removing it leaves a solution for $a − c$, so $OPT(a) − 1 ≥ OPT(a − c) = f(a − c)$, giving $OPT(a) ≥ f(a)$. If no solution exists, $f(a) ≥ OPT(a) = ∞$ by the first half. The decomposition half is optimal substructure: it is the step that fails for longest simple paths.' },
        ],
        rubric: ['Induction on the amount with the correct hypothesis', 'Achievability: every candidate is realizable', 'Decomposition: an optimal solution makes one of the tried choices', 'Handles the impossible case (∞)', 'Identifies decomposition as optimal substructure'] },
      { id: 'con-choose', question: 'You are given a new optimization problem with a natural recursive structure. Describe how you decide between greedy, divide and conquer, backtracking and DP, and what evidence you would collect for each decision.',
        modelAnswer: [
          { t: 'p', text: 'Write the recursion first: what choice is made and what subproblem remains. **Disjoint subproblems** (halves of an array) → divide and conquer. **Repeated subproblems** (count calls vs distinct arguments, or reason: different choice sequences lead to the same remaining situation) → candidate for DP; check that the remaining situation is a **small, complete summary** (same summary ⇒ same futures) and count the states. **Greedy** only if a proof (exchange, stays ahead) shows one choice is always safe; a stress test against the DP on small inputs either finds a counterexample (coins [1, 3, 4] at 6) or gives confidence, not proof. **Backtracking** when the question asks for all solutions (output-sensitive) or when no small state exists and inputs are tiny.' },
        ],
        rubric: ['Starts from the recursive choice and remaining subproblem', 'Uses overlap (measured or argued) to choose DP over D&C', 'Checks that the state is a complete summary and counts states', 'Greedy only with a proof; stress testing as a falsification tool', 'Backtracking for enumeration'] },
    ],
    codingExercises: [
      { id: 'ex-min-ops', prompt: [{ t: 'p', text: 'Write `min_ops(n)`: the fewest operations to reduce $n ≥ 1$ to 1, where one operation is subtract 1, divide by 2 (if even) or divide by 3 (if divisible by 3). The greedy "divide by 3 if you can, else by 2, else subtract" takes 4 steps for 10 (10, 5, 4, 2, 1); the optimum is 3 (10, 9, 3, 1). Use a loop, not recursion, so $n = 10⁶$ works.' }],
        starterCode: `def min_ops(n):
    # your code here
    pass`,
        solution: `def min_ops(n):
    f = [0] * (n + 1)                      # f[1] = 0
    for m in range(2, n + 1):
        best = f[m - 1] + 1
        if m % 2 == 0:
            best = min(best, f[m // 2] + 1)
        if m % 3 == 0:
            best = min(best, f[m // 3] + 1)
        f[m] = best
    return f[n]`,
        tests: [
          { input: 'min_ops(10)', expected: '3' },
          { input: 'min_ops(1)', expected: '0' },
          { input: 'min_ops(7)', expected: '3' },
          { input: 'min_ops(1000000)', expected: '19' },
        ] },
      { id: 'ex-count-subsets', prompt: [{ t: 'p', text: 'Write `count_subsets(nums, target)`: the number of index subsets of the positive integers `nums` whose elements sum to `target` (equal values at different indices are different elements). Memoize on `(i, remaining)`.' }],
        starterCode: `def count_subsets(nums, target):
    # your code here
    pass`,
        solution: `from functools import cache

def count_subsets(nums, target):
    n = len(nums)
    @cache
    def go(i, remaining):
        if remaining < 0:
            return 0
        if i == n:
            return 1 if remaining == 0 else 0
        return go(i + 1, remaining) + go(i + 1, remaining - nums[i])
    return go(0, target)`,
        tests: [
          { input: 'count_subsets([1, 2, 3, 3], 6)', expected: '3' },
          { input: 'count_subsets([1, 1, 1], 2)', expected: '3' },
          { input: 'count_subsets([5], 3)', expected: '0' },
          { input: 'count_subsets(list(range(1, 21)), 50)', expected: '1969' },
        ] },
      { id: 'ex-greedy-check', prompt: [{ t: 'p', text: 'Write `first_greedy_failure(coins, limit)`: return the smallest amount $1 ≤ a ≤ limit$ for which greedy (largest coin first) uses more coins than the optimum, or `None` if there is none. Coins always include 1. Compute the optimum for all amounts with one DP table.' }],
        starterCode: `def first_greedy_failure(coins, limit):
    # your code here
    pass`,
        solution: `def first_greedy_failure(coins, limit):
    order = sorted(coins, reverse=True)
    best = [0] * (limit + 1)
    for a in range(1, limit + 1):
        best[a] = 1 + min(best[a - c] for c in coins if c <= a)
        rest, greedy = a, 0
        for c in order:
            greedy += rest // c
            rest %= c
        if greedy > best[a]:
            return a
    return None`,
        tests: [
          { input: 'first_greedy_failure([1, 3, 4], 100)', expected: '6' },
          { input: 'first_greedy_failure([1, 5, 10, 25], 500)', expected: 'None' },
          { input: 'first_greedy_failure([1, 5, 10, 20, 25], 100)', expected: '40' },
          { input: 'first_greedy_failure([1], 10)', expected: 'None' },
        ] },
    ],
    masteryChallenge: {
      id: 'dp-foundations/min-cost-tickets', title: 'Minimum cost for travel passes', level: 'hard', patterns: ['dp-1d', 'greedy'],
      statement: [
        { t: 'p', text: 'You will travel on the days in the increasing list `days` (values 1 to 365). Passes cost `costs[0]` for 1 day, `costs[1]` for 7 consecutive days and `costs[2]` for 30 consecutive days; a pass bought for day $d$ covers $d$ through $d + 6$ (or $d + 29$). Return the minimum total cost to cover every travel day.' },
        { t: 'p', text: 'Give the five parts of your DP, prove the recurrence (both halves), and show that "buy the pass with the lowest cost per covered travel day" is not optimal.' },
      ],
      examples: [
        { input: 'days = [1, 4, 6, 7, 8, 20], costs = [2, 7, 15]', output: '11', explanation: 'A 1-day pass on day 1 (2), a 7-day pass on day 4 covering 4–10 (7), a 1-day pass on day 20 (2).' },
        { input: 'days = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 30, 31], costs = [2, 7, 15]', output: '17', explanation: 'A 30-day pass on day 1 (15) and a 1-day pass on day 31 (2).' },
      ],
      constraints: ['$1 ≤ len(days) ≤ 365$', '$1 ≤ days[i] ≤ 365$, strictly increasing', '$1 ≤ costs[i] ≤ 1000$'],
      hints: [
        'Some pass must cover the first travel day, and it is never worse to buy it on that day. What remains after buying it?',
        'State $f(i)$ = minimum cost to cover `days[i:]`. Choice: which pass is bought on `days[i]`.',
        'After a pass of length $L$ bought on `days[i]`, the next uncovered index is the first $j$ with `days[j] ≥ days[i] + L`. $f(n) = 0$; fill from right to left.',
      ],
      bruteForce: {
        idea: 'Recursively try all three passes on the first uncovered day, without a memo.',
        code: `def mincost_tickets(days, costs):
    n = len(days)
    def go(i):
        if i == n:
            return 0
        best = float('inf')
        for length, price in zip((1, 7, 30), costs):
            j = i
            while j < n and days[j] < days[i] + length:
                j += 1
            best = min(best, price + go(j))
        return best
    return go(0)`,
        time: '$O(3ⁿ · n)$ in the worst case', space: '$O(n)$ stack',
      },
      optimized: {
        idea: 'Same recurrence, tabulated from right to left; the next index for each pass length is found by moving pointers (or `bisect`).',
        code: `from bisect import bisect_left

def mincost_tickets(days, costs):
    n = len(days)
    f = [0] * (n + 1)                      # f[n] = 0: nothing left to cover
    for i in range(n - 1, -1, -1):
        f[i] = min(price + f[bisect_left(days, days[i] + length)]
                   for length, price in zip((1, 7, 30), costs))
    return f[0]`,
        time: '$O(n log n)$ (three binary searches per state)', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Five parts.** State $f(i)$ = minimum cost to cover `days[i:]`; transition $f(i) = min over L ∈ {1, 7, 30} of (cost(L) + f(next(i, L)))$ with $next(i, L)$ = first $j$ with `days[j] ≥ days[i] + L`; base $f(n) = 0$; answer $f(0)$; order: decreasing $i$ (every transition goes to a larger index).' },
        { t: 'p', text: '**Normalization.** In any solution, some pass covers `days[i]`, the first uncovered day; it starts on some day $d ≤$ `days[i]`. Moving its start to `days[i]` covers everything it covered from `days[i]` onward (days before `days[i]` are already covered or not travel days), at the same price. So some optimal solution buys a pass exactly on `days[i]`.' },
        { t: 'p', text: '**Induction on decreasing $i$.** Achievability: a pass of length $L$ on `days[i]` covers `days[i : next(i, L)]`, and an optimal cover of the rest costs $f(next)$, so each candidate is a real solution. Decomposition: by normalization, an optimal solution for `days[i:]` has a pass of some length $L$ on `days[i]`; the other passes cover `days[next:]`, costing at least $f(next)$. Hence $f(i) =$ the optimum.' },
        { t: 'p', text: '**Greedy fails.** "Buy the pass with the lowest price per covered travel day" on `days = [1, 7, 8]`, `costs = [4, 5, 8]`: on day 1 the 1-day pass costs 4 per day, the 7-day pass covers days 1 and 7 (2.5 per day) and the 30-day pass covers all three (8/3 ≈ 2.67 per day). Greedy buys the 7-day pass, then a 1-day pass for day 8: 9. The 30-day pass alone costs 8. A stress test of the rule against the DP on 200,000 random small inputs found this as one of its smallest failures; the rule looks only at the current day\'s price per day, not at what the remaining days will cost.' },
      ],
      tests: [
        { input: 'mincost_tickets([1, 4, 6, 7, 8, 20], [2, 7, 15])', expected: '11' },
        { input: 'mincost_tickets([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 30, 31], [2, 7, 15])', expected: '17' },
        { input: 'mincost_tickets([5], [4, 2, 9])', expected: '2' },
        { input: 'mincost_tickets([1, 7, 8], [4, 5, 8])', expected: '8' },
        { input: 'mincost_tickets([1, 2, 8, 9, 10], [3, 7, 9])', expected: '9' },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      '**DP** = solve each distinct subproblem once and build bigger answers from stored smaller ones. The recursion defines a **subproblem DAG**; naive recursion walks every path, DP visits every vertex once.',
      '**Two properties:** overlapping subproblems (few distinct subproblems, many calls; without it, use divide and conquer) and optimal substructure (optimal answers built from optimal sub-answers, proved by cut and paste; without it the recurrence is wrong).',
      '**Five parts:** state (what a subproblem means), transition (the choice and the recurrence), base cases, answer, evaluation order (every state after the states it uses). **Time = states × work per state.**',
      '**One state space, three questions:** counting (sum, base 1, impossible 0), optimizing (min/max, impossible $±∞$), feasibility (or, base True). Order matters → one parameter; sets → (item index, amount).',
      '**Greedy vs DP:** greedy evaluates one choice and needs the greedy-choice property; DP evaluates all. Coins [1, 3, 4] at 6: greedy 3, DP 2.',
      '**Measured:** fib(30) 2,692,537 calls naive vs 59 memoized; coins [1, 3, 4] at 35: 28,284,464 vs 101 (naive grows by $φ$ per unit). Subset count on 1…20 for 50: 2,097,151 vs 1,371 calls.',
      '**Correctness:** strong induction in evaluation order. Optimization: achievability (every candidate is a real solution) + decomposition (every solution makes a tried choice). Counting: a bijection into disjoint groups.',
      '**State test:** same state ⇒ same futures. Too small → wrong (frog jump on the stone alone; longest simple path on the vertex alone). Too big → exponential (used-vertex sets). Memoized functions must be pure.',
    ],
    complexity: [
      { operation: 'any DP', worst: 'states × transition cost', space: 'states (+ stack depth top-down)', why: 'Each state computed once.' },
      { operation: 'Fibonacci naive / memo', worst: '$Θ(φⁿ)$ / $Θ(n)$', space: '$O(n)$', why: '$2F(n + 1) − 1$ vs $2n − 1$ calls.' },
      { operation: 'minimum coins', worst: '$O(A · k)$', space: '$O(A)$', why: '$A + 1$ amounts × $k$ coins; pseudo-polynomial.' },
      { operation: 'count subsets with sum $T$', worst: '$O(n · T)$', space: '$O(n · T)$', why: '$(i, remaining)$ pairs, two options each.' },
    ],
    templates: [
      { id: 'tpl-five-parts', title: 'The five parts, written before the code', lang: 'text', code: `STATE       f(x) = <meaning in words>, for x in <range>
TRANSITION  f(x) = combine over choices c of ( cost(c) (+) f(next(x, c)) )
              combine: sum (count) | min/max (optimize) | any (feasible)
BASE        f(<smallest states>) = <1 / 0 / True for the empty solution>
            impossible = neutral value: 0 / inf / False
ANSWER      f(<start state>)  (convert inf -> -1 only here)
ORDER       every next(x, c) is computed before x  (e.g. increasing amount)
COST        (#states) x (#choices per state)` },
      { id: 'tpl-memo', title: 'Top-down: recursion + memo on the state', code: `from functools import cache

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
# 2 -1` },
      { id: 'tpl-table', title: 'Bottom-up: the same recurrence in increasing order', code: `def solve(coins, amount):
    INF = float('inf')
    f = [0] + [INF] * amount
    for a in range(1, amount + 1):         # order: smaller amounts first
        for c in coins:
            if c <= a and f[a - c] + 1 < f[a]:
                f[a] = f[a - c] + 1
    return -1 if f[amount] == INF else f[amount]

print(solve([1, 3, 4], 6), solve([2], 3))
# 2 -1` },
    ],
  },

  flashcards: [
    { id: 'fc-dp', front: 'Dynamic programming in one sentence?', back: 'Solve each distinct subproblem once, store it, and build larger answers from stored smaller ones.' },
    { id: 'fc-overlap', front: 'Overlapping subproblems?', back: 'The recursion asks the same subproblem many times (fib: 2F(n+1) − 1 calls, n + 1 distinct). Without it: divide and conquer.' },
    { id: 'fc-substructure', front: 'Optimal substructure and its proof?', back: 'Optimal solutions contain optimal sub-solutions; cut and paste a better sub-solution to get a contradiction.' },
    { id: 'fc-five', front: 'The five parts of a DP?', back: 'State, transition, base cases, answer, evaluation order. Cost = states × work per state.' },
    { id: 'fc-kinds', front: 'Counting vs optimizing vs feasibility?', back: 'Same states; combine with sum (base 1, impossible 0), min/max (impossible ∞), or any (base True).' },
    { id: 'fc-ordered', front: 'Counting ordered sequences vs sets of coins?', back: 'Sequences: f(a) = Σ f(a − c). Sets: g(i, a) = g(i − 1, a) + g(i, a − cᵢ). [1, 2] at 4: 5 vs 3.' },
    { id: 'fc-greedy', front: 'Greedy coin counterexample?', back: 'Coins [1, 3, 4], amount 6: greedy 4+1+1 (3 coins), DP 3+3 (2).' },
    { id: 'fc-proof', front: 'Proving a DP recurrence?', back: 'Induction in evaluation order: achievability (each candidate is a real solution) + decomposition (every solution makes a tried choice).' },
    { id: 'fc-state-test', front: 'How do you test a proposed state?', back: 'Two histories with the same state must have the same futures. Frog jump needs (stone, last jump).' },
    { id: 'fc-lsp', front: 'Classic failure of optimal substructure?', back: 'Longest simple path: the best continuation depends on the vertices used. Needs (vertex, used set): exponential.' },
    { id: 'fc-neutral', front: 'Why store impossible as ∞ in a min DP?', back: '∞ is neutral for min. With −1, 1 + (−1) = 0 wins: coins [2] at 3 reports 0.' },
    { id: 'fc-pseudo', front: 'Pseudo-polynomial?', back: 'Polynomial in a numeric value (amount A), exponential in its bit length. Subset sum DP O(n·T).' },
  ],
};
