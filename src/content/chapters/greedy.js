// Chapter 47 · Greedy Algorithms and Their Proofs. Data only (schema v1).
// Earlier chapters already used greedy choices with proofs: boats (chapter 37, exchange argument),
// activity selection and rooms = depth (chapter 46, stays ahead and a lower bound), IPO and
// reorganize string (chapter 45). This chapter names the method: what a greedy algorithm is, the
// two properties that make one correct, and three proof techniques (greedy stays ahead, exchange
// arguments, matching a lower bound), with counterexamples where greedy fails (non-canonical coins,
// 0/1 knapsack) and a stress-test habit for finding them. Problems: scheduling (SPT / Smith's rule,
// EDF), fractional knapsack, jumps, gas station, partition labels, candy, Huffman-style merging,
// "take now, regret later" with a heap (refuelling, course schedule III = Moore–Hodgson).
// Counted and measured numbers were computed in CPython 3.13.

const A = (values, highlight = [], pointers = {}) => ({ kind: 'array', values, highlight, pointers });
// Huffman-style merge tree for sticks 1, 3, 5, 8 (labels are weights).
const MERGE_TREE = { kind: 'tree', root: 'r', nodes: [
  { id: 'r', label: '17', children: ['a', 'h'] },
  { id: 'a', label: '9', children: ['b', 'f'] },
  { id: 'h', label: '8' },
  { id: 'b', label: '4', children: ['c', 'd'] },
  { id: 'f', label: '5' },
  { id: 'c', label: '1' },
  { id: 'd', label: '3' },
] };

export default {
  schemaVersion: 1,
  id: 'greedy',

  // A — objectives
  objectives: [
    'Define a **greedy algorithm** (a sequence of irrevocable choices, each by a local rule) and the two properties that make one correct: the **greedy-choice property** and **optimal substructure**.',
    'Prove greedy algorithms correct with three techniques: **greedy stays ahead**, the **exchange argument** (including adjacent swaps), and **matching a lower bound**, each written as a short induction.',
    'Refute a greedy with a **counterexample**: largest-coin-first on non-canonical coins (`{1, 3, 4}`, amount 6), best-ratio-first on 0/1 knapsack, and find such cases systematically by **stress testing** against a brute force.',
    'Solve the standard greedy families: scheduling (shortest job first, Smith\'s ratio rule, earliest deadline first), fractional knapsack, reach and jumps, gas station, partitioning, two-pass constraints (candy), and repeated cheapest merge (Huffman).',
    'Use a heap for **"take now, regret later"** greedies (minimum refuelling stops, course schedule III) and prove them with an exchange argument; know when to switch to dynamic programming instead.',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'sorting-fundamentals': 'Most greedies start by sorting by the right key (end time, ratio, deadline); you need `key=` functions, exact keys (`Fraction` instead of float ratios), and **inversions**: an adjacent swap removes exactly one, which turns an exchange argument into an induction on the number of inversions.',
    'correctness-and-invariants': 'Greedy proofs are inductions and loop invariants: base case, step, and what the invariant says at termination. You also need the habit that one **counterexample** disproves a rule and that passing tests prove nothing, and stress testing against a brute force.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'A cashier giving 63 cents in US coins takes the largest coin that fits, again and again: 25, 25, 10, 1, 1, 1. Six coins, and no combination uses fewer. With coins of 1, 3 and 4 the same habit gives 6 as $4 + 1 + 1$, three coins, while $3 + 3$ needs two. The rule did not change; the coin system did. That is greedy algorithms in one example: a simple local rule that is sometimes exactly optimal and sometimes quietly wrong.' },
    { t: 'p', text: 'A **greedy algorithm** builds a solution one choice at a time, always taking the option that looks best right now, and never reconsiders. When it works it is usually the simplest and fastest solution available, often a sort plus one pass. The whole difficulty is knowing **whether** it works, and that is never settled by examples: it needs a proof, or a counterexample. This chapter teaches both.' },
    { t: 'predict', prompt: 'Coins `[1, 5, 10, 20, 25]` (with a 20-cent coin added to US coins). How many coins does largest-first use for 40, and how many does the best answer use?', accept: ['3 and 2', '3, 2', '3 2', '3/2', '3 vs 2', 'greedy 3, best 2'], placeholder: 'greedy and best', explain: 'Largest first: $25 + 10 + 5$ = **3** coins. Best: $20 + 20$ = **2**. Adding a coin made the greedy wrong. Computed by DP: 40 is the smallest amount where this system fails, while `[1, 5, 10, 25]` has no failure at all up to 5,000.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'what', title: 'What makes a greedy algorithm correct', label: 'essential',
      blocks: [
        { t: 'p', text: 'A greedy algorithm repeats: **choose** the best option by some rule, **commit** to it, and **reduce** the problem to what is left. It never backtracks, which is why it is fast and why it can be wrong. Two properties together make it correct:' },
        { t: 'list', items: [
          '**Greedy-choice property:** some optimal solution contains the first greedy choice. (Not every optimal solution needs to; one is enough.)',
          '**Optimal substructure:** after committing to that choice, the rest of an optimal solution is an optimal solution of the remaining subproblem, which has the same form.',
        ] },
        { t: 'p', text: 'With both, induction on the size of the input proves the whole algorithm: the first choice is safe, and the rest is solved optimally by the induction hypothesis. Almost every greedy proof in this course has that shape; the work is proving the greedy-choice property, and the three techniques below are three ways to do it.' },
        { t: 'table', head: ['approach', 'explores', 'cost', 'when it is right'], rows: [
          ['brute force', 'every solution', 'exponential', 'always (it is the reference for tests)'],
          ['dynamic programming', 'every choice, but each subproblem once', 'polynomial, usually $O(n²)$ or $O(n · W)$', 'optimal substructure and overlapping subproblems'],
          ['greedy', 'one choice per step', 'often $O(n log n)$ (a sort) or $O(n)$', 'optimal substructure **and** the greedy-choice property'],
        ] },
        { t: 'p', text: 'So greedy is DP that keeps only one branch. When you cannot prove that one branch is safe, compute all of them: coin change and 0/1 knapsack are the classic cases where greedy fails and [1D DP](#dp-1d) and [Knapsack Problems](#knapsack) succeed.' },
      ],
    },
    {
      id: 'fail', title: 'When greedy fails: counterexamples', label: 'essential',
      blocks: [
        { t: 'p', text: '**Coin change** (fewest coins summing to an amount). Largest-first is optimal for **canonical** systems such as US coins `[1, 5, 10, 25]` or euro coins `[1, 2, 5, 10, 20, 50, 100, 200]` (no failure up to 5,000, checked by DP in listing 1) and wrong for others: `[1, 3, 4]` fails at 6 ($4 + 1 + 1$ against $3 + 3$), `[1, 7, 10]` at 14 ($10 + 1 + 1 + 1 + 1$ against $7 + 7$), `[1, 10, 25]` at 30 ($25 + 5 × 1$ against $3 × 10$), `[1, 5, 10, 20, 25]` at 40. Among 3,000 random systems with 2 to 6 coins below 60 (always including 1), 2,195 (73%) were not canonical. Canonical is the exception.' },
        { t: 'callout', tone: 'note', title: 'Where to look for a counterexample [Advanced]', blocks: [
          { t: 'p', text: 'Kozen and Zaks (1994) proved that if largest-first is not optimal for a coin system, the smallest amount where it fails lies below the sum of the two largest coins. So canonicity is checked by a DP up to that bound (coding exercise 3). On the 3,000 random systems above, every first failure was below that bound, as the theorem says.' },
        ] },
        { t: 'p', text: '**0/1 knapsack** (each item taken whole or not at all, total weight $≤ W$, maximise value). Best value-per-weight first fails: with $W = 50$ and items (value, weight) $(60, 10)$, $(100, 20)$, $(120, 30)$, the ratios are 6, 5 and 4; the greedy takes the first two (weight 30, value 160), and the third no longer fits. Taking the second and third gives **220**. The greedy-choice property is false: no optimal solution contains the best-ratio item. Largest value first and lightest first fail on similar small cases. Knapsack is solved by DP ([Knapsack Problems](#knapsack)).' },
        { t: 'p', text: '**Fractional knapsack** (items can be cut) is the same instance with one rule changed, and there the ratio greedy **is** optimal: take items by ratio, and cut the last one to fit. On the instance above it takes all of the first two and $20/30$ of the third: $60 + 100 + 80 = 240$ (listing 2, proof in the exchange section). Divisibility is what makes the greedy choice safe: any weight spent on a worse ratio can be moved to a better one.' },
        { t: 'p', text: '**Finding counterexamples on purpose.** Write the brute force, generate many tiny random inputs, and compare (listing 6). Small inputs matter: the knapsack greedy failed on the 12th random instance of 3 items, `[(6, 5), (4, 3), (3, 2)]` with capacity 3. A stress test that runs for a while and finds nothing does **not** prove the greedy correct: chapter 46\'s fewest-conflicts rule survived 400,000 random instances of up to 9 intervals and still fails on an 11-interval one. Tests can only refute; a proof is needed to accept.' },
      ],
    },
    {
      id: 'ahead', title: 'Technique 1: greedy stays ahead', label: 'essential',
      blocks: [
        { t: 'p', text: '**Idea:** measure the progress of a partial solution, and show by induction that after each step the greedy\'s progress is at least that of any other solution after the same number of steps. Then the greedy cannot finish later (or with fewer items) than the optimum.' },
        { t: 'list', ordered: true, items: [
          'Name the measure: the end time of the $r$-th chosen interval, the farthest index reachable after $r$ jumps, the distance reachable after $r$ refuelling stops.',
          'Base: after the first step the greedy is at least as good, by the choice rule.',
          'Step: if the greedy is ahead after $r$ steps, the other solution\'s step $r + 1$ is still available to the greedy, so the greedy\'s choice is at least as good.',
          'Conclude: if the optimum needed fewer steps (or got more items), compare at that step for a contradiction.',
        ] },
        { t: 'p', text: '[Intervals](#intervals) used exactly this for activity selection: $end(gᵣ) ≤ end(oᵣ)$ for all $r$. **Reach** problems are the other common case. In "can you reach the last index, if from $i$ you may jump up to `nums[i]` steps?" (listing 3), keep `reach`, the farthest index reachable so far. Invariant: after looking at indices $0 … i$, every index $≤$ `reach` is reachable and none beyond it is reachable from $0 … i$. An index beyond `reach` can never be reached, so stop there. For the **fewest** jumps (practice problem 3), the indices reachable with at most $k$ jumps form a prefix $0 … endₖ$ (a jump can land on any index in its range), and $endₖ₊₁$ is the largest $i + nums[i]$ over $i ≤ endₖ$: breadth-first search on a line, in $O(n)$, and no other strategy reaches farther in $k + 1$ jumps.' },
      ],
    },
    {
      id: 'exchange', title: 'Technique 2: exchange arguments', label: 'essential',
      blocks: [
        { t: 'p', text: '**Idea:** take any optimal solution that differs from the greedy\'s. Find the first difference, and **exchange** something in the optimal solution for the greedy\'s choice without making it worse. Repeat until it is the greedy\'s solution, which is therefore optimal. [Two Pointers](#two-pointers) proved boats this way (pairing the heaviest with the lightest), and [Heap Patterns](#heap-patterns) proved IPO this way.' },
        { t: 'h', text: 'Adjacent swaps: minimising total completion time' },
        { t: 'p', text: 'One machine runs $n$ jobs back to back from time 0; job $i$ takes $pᵢ$ and finishes at $Cᵢ$, the sum of the processing times up to and including it. Minimise $Σ Cᵢ$ (equivalently, the average waiting time). **Shortest processing time first (SPT)** is optimal.' },
        { t: 'callout', tone: 'proof', title: 'SPT by adjacent swaps', blocks: [
          { t: 'p', text: 'Take any order and two **adjacent** jobs $i$ then $j$ with $pᵢ > pⱼ$ (an inversion with respect to SPT). Swapping them does not change the completion time of any other job (everything before is the same; everything after starts at the same time $t + pᵢ + pⱼ$). The two jobs contribute $(t + pᵢ) + (t + pᵢ + pⱼ)$ before and $(t + pⱼ) + (t + pⱼ + pᵢ)$ after: the sum drops by $pᵢ − pⱼ > 0$. So an order with an adjacent inversion is never optimal, and an order with no adjacent inversion is sorted. Every order can be sorted by adjacent swaps that each remove one inversion ([Sorting Fundamentals](#sorting-fundamentals)), and none increases the cost, so the sorted order is at least as good as every order. ∎' },
        ] },
        { t: 'p', text: '**Weights (Smith\'s rule).** If job $i$ has weight $wᵢ > 0$ and the goal is $Σ wᵢ Cᵢ$, the same swap changes the cost by $wⱼ pᵢ − wᵢ pⱼ$, so $i$ should go first exactly when $pᵢ / wᵢ ≤ pⱼ / wⱼ$: sort by **processing time per unit of weight** (listing 4). Compare with `Fraction(p, w)` or by cross-multiplying, not with float division, which can tie or misorder close ratios.' },
        { t: 'h', text: 'Deadlines: minimising the maximum lateness' },
        { t: 'p', text: 'Jobs with times $pᵢ$ and deadlines $dᵢ$ run back to back; the lateness of a job is $max(0, Cᵢ − dᵢ)$; minimise the **largest** lateness. **Earliest deadline first (EDF)** is optimal (listing 5). Exchange: in any order, an adjacent pair with $dᵢ > dⱼ$ and $i$ first can be swapped. Afterwards $j$ finishes earlier (its lateness cannot grow), and $i$ finishes at the time $j$ used to finish, $Cⱼ$; its new lateness $Cⱼ − dᵢ$ is less than $j$\'s old lateness $Cⱼ − dⱼ$ because $dᵢ > dⱼ$. So the maximum does not grow, and swapping inversions away reaches the EDF order. The same lemma shows that **a set of jobs can meet all its deadlines iff it meets them in deadline order**, which the mastery challenge uses.' },
        { t: 'h', text: 'Fractional knapsack' },
        { t: 'p', text: 'Sort by value per unit weight, descending. If an optimal solution takes less than the greedy of the best-ratio item while using some weight on a worse item, move that weight to the best item: the value does not decrease (the best ratio is at least as large). Repeat: the greedy\'s solution is reached without loss. With 0/1 items the move is impossible, because weight cannot be shifted in arbitrary amounts, which is exactly where the 0/1 counterexample lives.' },
      ],
    },
    {
      id: 'bounds', title: 'Technique 3: match a lower bound', label: 'essential',
      blocks: [
        { t: 'p', text: '**Idea:** prove that **every** solution needs at least $L$ (rooms, arrows, candies), then show the greedy uses exactly $L$. No comparison with an optimal solution is needed: the bound is the comparison. [Intervals](#intervals) proved rooms = maximum depth this way (at the deepest moment $d$ meetings overlap, so $d$ rooms are needed; the greedy opens a room only when the depth forces it) and arrows = the maximum number of disjoint balloons.' },
        { t: 'p', text: '**Candy** (practice problem 6): children in a row with ratings; each gets at least one candy, and a child rated higher than a neighbour gets more than that neighbour; minimise the total. If child $i$ ends an increasing run of length $L[i]$ from the left, any valid assignment gives it at least $L[i]$ (induction along the run), and symmetrically at least $R[i]$ from the right. Two passes compute $L$ and $R$, and $max(L[i], R[i])$ is itself valid, so it meets the bound for every child at once.' },
        { t: 'p', text: '**Gas station** (practice problem 4): if the total gas is less than the total cost, no start works (a lower bound on what any tour needs). Otherwise the greedy start, found in one pass, works. **Partition labels** (practice problem 5): every part must extend to the last occurrence of each letter it contains, so the greedy cuts exactly where it is forced to and nowhere later: it gets the most parts.' },
      ],
    },
    {
      id: 'heap-greedy', title: 'Greedy with a heap: cheapest merge and regret', label: 'essential',
      blocks: [
        { t: 'p', text: '**Cheapest merge (Huffman).** Joining two sticks of lengths $x$ and $y$ costs $x + y$; join all sticks into one at minimum total cost (listing 7). Repeatedly join the two **shortest**, with a min-heap: $O(n log n)$. The joins form a binary tree whose leaves are the sticks; a stick at depth $δ$ is paid for $δ$ times, so the cost is $Σ lengthᵢ · depthᵢ$. That is exactly the cost of a prefix code with frequencies as lengths, and the algorithm is **Huffman coding**, used in DEFLATE (zip, gzip, PNG) and JPEG.' },
        { t: 'figure', diagram: MERGE_TREE, caption: 'Merging sticks 1, 3, 5, 8 cheapest first: $1 + 3 = 4$, $4 + 5 = 9$, $9 + 8 = 17$. Total $4 + 9 + 17 = 30$ = $1 · 3 + 3 · 3 + 5 · 2 + 8 · 1$ (each stick times its depth).' },
        { t: 'callout', tone: 'proof', title: 'Why the two smallest go deepest [Advanced]', blocks: [
          { t: 'p', text: '**Exchange.** In an optimal tree, take a deepest internal node; its two children are leaves $a$, $b$ at the maximum depth. Swap the two smallest sticks $x$, $y$ into those positions. Moving a smaller length deeper and a larger one shallower does not increase $Σ length · depth$: for $x ≤ a$ with $depth(x) ≤ depth(a)$, the change is $(a − x)(depth(x) − depth(a)) ≤ 0$. So some optimal tree has $x$ and $y$ as siblings, which is the greedy\'s first join. **Substructure.** Replacing the pair by one stick of length $x + y$ gives a tree for $n − 1$ sticks whose cost is the original cost minus $x + y$, so an optimal tree for the smaller instance extends to an optimal tree for the original. Induction on $n$ finishes it. ∎' },
        ] },
        { t: 'p', text: '**Take now, regret later.** Some greedies cannot know the best choice at the moment they pass it, but can **revise** it later at no cost, because what matters is only *which* choices were made, not when. Minimum refuelling stops (practice problem 7): drive as far as the fuel allows, remembering every station passed in a max-heap; when the fuel runs out before the target, "retroactively" stop at the passed station with the most fuel. Course schedule III (mastery challenge): take courses in deadline order; when the schedule overflows, drop the longest course taken so far. Both are proved by exchange, and both are $O(n log n)$.' },
      ],
    },
    {
      id: 'recognise', title: 'Recognising greedy problems, and the matroid view', label: 'advanced',
      blocks: [
        { t: 'list', items: [
          '**Signals for greedy:** "minimum number of …" / "maximum number of …" with a natural order (by end, deadline, ratio); choices that only constrain the future in one direction (a reach, a deadline, a capacity that only fills); and a small counterexample search that finds nothing.',
          '**Signals for DP instead:** a choice can block a later, better combination in a way no ordering fixes (0/1 knapsack, coin change with arbitrary coins, longest increasing subsequence); the problem asks to **count** solutions; the "best now" option depends on how much capacity remains.',
          '**Proof first, code second:** in an interview, state the rule, give a two-sentence exchange or stays-ahead argument, and mention the counterexample you checked for the obvious alternative rule.',
        ] },
        { t: 'p', text: '**Matroids.** For some problems, greedy-by-weight is optimal for **every** choice of weights. That happens exactly when the feasible sets form a *matroid*: subsets of feasible sets are feasible, and any smaller feasible set can be extended by some element of a larger one. Spanning forests of a graph form a matroid, which is why Kruskal\'s algorithm (cheapest edge that does not close a cycle) finds a minimum spanning tree ([Minimum Spanning Trees](#mst)). Knapsack sets are not a matroid, which is another way to see why its greedy fails. [Dijkstra\'s Algorithm](#dijkstra) is a greedy proved by stays ahead: the vertex it settles next has its final distance.' },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { diagram: A([4, 1, 1], [0], {}), caption: 'Largest coin first for 6 with coins `[1, 3, 4]`: $4 + 1 + 1$, three coins. The optimum is $3 + 3$. The first greedy choice, the 4, is in no optimal solution: the greedy-choice property fails. Static figures: no greedy visualizer is planned.' },
    { diagram: A(['(60, 10)', '(100, 20)', '(120, 30)'], [0, 1], { 'ratio 6': 0, 'ratio 5': 1, 'ratio 4': 2 }), caption: '0/1 knapsack, capacity 50: best ratio first takes the highlighted items (value 160) and the last no longer fits. The optimum skips the best-ratio item: $100 + 120 = 220$. Allowing fractions, the greedy is optimal: 240.' },
    { diagram: A([2, 3, 1, 1, 4], [0, 1, 2], { 'reach 2': 0, 'reach 4': 1 }), caption: 'Jump game on `[2, 3, 1, 1, 4]`: from index 0 the reach is 2; index 1 extends it to 4, the last index. The reach only grows, and an index beyond it can never be reached.' },
    { diagram: MERGE_TREE, caption: 'Cheapest-merge tree for sticks 1, 3, 5, 8 (cost 30). Each stick is paid for once per level above it, so the shortest sticks belong at the bottom.' },
  ],

  // F — code
  code: [
    {
      id: 'coins', title: 'Largest coin first, checked against DP',
      code: `def greedy_coins(coins, amount):
    """Largest coin first. Number of coins used, or None if it gets stuck."""
    count = 0
    for c in sorted(coins, reverse=True):
        count += amount // c        # as many of this coin as fit
        amount %= c
    return count if amount == 0 else None

def min_coins(coins, amount):
    """Exact minimum by DP: best[x] = fewest coins summing to x."""
    INF = float('inf')
    best = [0] + [INF] * amount
    for x in range(1, amount + 1):
        for c in coins:
            if c <= x and best[x - c] + 1 < best[x]:
                best[x] = best[x - c] + 1
    return best[amount] if best[amount] < INF else None

def first_counterexample(coins, limit):
    for x in range(1, limit + 1):
        if greedy_coins(coins, x) != min_coins(coins, x):
            return x
    return None

print(greedy_coins([1, 3, 4], 6), min_coins([1, 3, 4], 6))   # 3 2
print(first_counterexample([1, 3, 4], 100))                   # 6
print(first_counterexample([1, 5, 10, 25], 300))              # None
print(first_counterexample([1, 5, 10, 20, 25], 300))          # 40`,
      walkthrough: [
        { lines: [3, 7], text: 'The greedy: each coin, largest first, as many times as it fits. $O(k log k)$ for $k$ coin types, independent of the amount.' },
        { lines: [9, 17], text: 'The reference: DP over all amounts up to `amount` tries **every** last coin ([1D DP](#dp-1d) derives it). $O(amount · k)$.' },
        { lines: [19, 23], text: 'A stress test in its simplest form: compare on every amount up to a limit and report the first disagreement.' },
      ],
      tests: [
        { input: 'greedy_coins([1, 5, 10, 25], 63)', expected: '6' },
        { input: 'greedy_coins([2, 5], 3)', expected: 'None' },
        { input: 'min_coins([2, 5], 3)', expected: 'None' },
        { input: 'first_counterexample([1, 7, 10], 100)', expected: '14' },
      ],
    },
    {
      id: 'fractional', title: 'Fractional knapsack by value per unit weight',
      code: `def fractional_knapsack(items, capacity):
    """items: (value, weight), weight > 0. Fractions of items allowed. Maximum total value."""
    total = 0.0
    for v, w in sorted(items, key=lambda it: it[0] / it[1], reverse=True):   # best ratio first
        if capacity == 0:
            break
        take = min(w, capacity)          # all of it, or what still fits
        total += v * take / w
        capacity -= take
    return total

print(fractional_knapsack([(60, 10), (100, 20), (120, 30)], 50))   # 240.0
print(fractional_knapsack([(10, 5)], 2))                           # 4.0`,
      walkthrough: [
        { lines: [4, 4], text: 'Sort by ratio, descending. For exact results with integer data, use `Fraction(v, w)` as the key.' },
        { lines: [7, 9], text: 'Every item but the last is taken whole; the last is cut to the remaining capacity. Only one item is ever cut.' },
      ],
      tests: [
        { input: 'fractional_knapsack([], 10)', expected: '0.0' },
        { input: 'fractional_knapsack([(5, 1), (5, 1)], 5)', expected: '10.0' },
        { input: 'fractional_knapsack([(1, 4), (9, 3)], 4)', expected: '9.25' },
      ],
    },
    {
      id: 'jump', title: 'Jump game: farthest reach',
      code: `def can_jump(nums):
    """From index i you may jump forward up to nums[i] steps. Can you reach the last index?"""
    reach = 0                         # farthest index reachable so far
    for i, step in enumerate(nums):
        if i > reach:
            return False              # i (and everything after it) is unreachable
        reach = max(reach, i + step)
    return True

print(can_jump([2, 3, 1, 1, 4]))   # True
print(can_jump([3, 2, 1, 0, 4]))   # False
print(can_jump([0]))               # True`,
      walkthrough: [
        { lines: [3, 3], text: 'Invariant: after looking at indices $0 … i − 1$, the reachable indices are exactly $0 … reach$ (a jump can land anywhere in its range, so the reachable set has no holes).' },
        { lines: [5, 7], text: 'If $i$ is beyond `reach`, nothing before it can get there, and nothing after it is reachable either. Otherwise $i$ is reachable and extends the reach.' },
      ],
      tests: [
        { input: 'can_jump([1, 0, 1])', expected: 'False' },
        { input: 'can_jump([2, 0, 0])', expected: 'True' },
        { input: 'can_jump([1, 1, 1, 0])', expected: 'True' },
      ],
    },
    {
      id: 'smith', title: 'Scheduling by Smith\'s ratio rule (weighted completion time)',
      code: `from fractions import Fraction

def min_weighted_completion(jobs):
    """jobs: (processing_time, weight > 0). Run all jobs back to back from time 0.
    Return (order, cost) minimising the sum of weight * completion_time."""
    order = sorted(range(len(jobs)), key=lambda i: Fraction(jobs[i][0], jobs[i][1]))
    t = cost = 0
    for i in order:
        p, w = jobs[i]
        t += p                 # job i completes at time t
        cost += w * t
    return order, cost

print(min_weighted_completion([(3, 1), (1, 1), (2, 1)]))    # ([1, 2, 0], 10)
print(min_weighted_completion([(3, 10), (1, 1), (2, 1)]))   # ([0, 1, 2], 40)`,
      walkthrough: [
        { lines: [6, 6], text: 'Smith\'s rule: by $p / w$ ascending. With all weights 1 this is shortest job first. `Fraction` compares ratios exactly; float division can misorder near-equal ratios.' },
        { lines: [7, 11], text: 'Completion times are running sums of processing times.' },
      ],
      tests: [
        { input: 'min_weighted_completion([])', expected: '([], 0)' },
        { input: 'min_weighted_completion([(5, 2)])', expected: '([0], 10)' },
        { input: 'min_weighted_completion([(2, 1), (4, 2)])[1]', expected: '14' },
      ],
    },
    {
      id: 'edf', title: 'Earliest deadline first (maximum lateness)',
      code: `def min_max_lateness(jobs):
    """jobs: (processing_time, deadline). One machine, from time 0, no idle time.
    Earliest deadline first minimises the largest lateness max(0, finish - deadline)."""
    t = worst = 0
    for p, d in sorted(jobs, key=lambda job: job[1]):
        t += p
        worst = max(worst, t - d)
    return worst

print(min_max_lateness([(3, 6), (2, 8), (1, 9), (4, 9), (3, 14), (2, 15)]))   # 1
print(min_max_lateness([(1, 5), (2, 5)]))                                     # 0`,
      walkthrough: [
        { lines: [5, 5], text: 'The order depends only on deadlines, not on processing times: a job that is long but due early still goes first.' },
        { lines: [6, 7], text: '`worst` starts at 0, so on-time jobs contribute nothing.' },
      ],
      tests: [
        { input: 'min_max_lateness([])', expected: '0' },
        { input: 'min_max_lateness([(5, 1)])', expected: '4' },
        { input: 'min_max_lateness([(1, 1), (5, 3)])', expected: '3' },
      ],
    },
    {
      id: 'stress', title: 'Stress-testing a greedy against brute force',
      code: `import random
from itertools import combinations

def greedy_knapsack(items, cap):
    """0/1 knapsack by best value/weight ratio first: tempting, and WRONG."""
    total = 0
    for v, w in sorted(items, key=lambda it: it[0] / it[1], reverse=True):
        if w <= cap:
            total += v
            cap -= w
    return total

def brute_knapsack(items, cap):
    best = 0
    for r in range(len(items) + 1):
        for combo in combinations(items, r):
            if sum(w for _, w in combo) <= cap:
                best = max(best, sum(v for v, _ in combo))
    return best

def stress(fast, brute, gen, trials=10000, seed=0):
    """Return the first random case where fast and brute disagree, or None."""
    rng = random.Random(seed)
    for _ in range(trials):
        case = gen(rng)
        if fast(*case) != brute(*case):
            return case
    return None

gen = lambda rng: ([(rng.randint(1, 9), rng.randint(1, 5)) for _ in range(3)], rng.randint(1, 8))
case = stress(greedy_knapsack, brute_knapsack, gen)
print(case)                                                     # ([(6, 5), (4, 3), (3, 2)], 3)
print(greedy_knapsack(*case), brute_knapsack(*case))            # 3 4
print(greedy_knapsack([(60, 10), (100, 20), (120, 30)], 50))    # 160`,
      walkthrough: [
        { lines: [4, 11], text: 'The rule under test. It looks like listing 2 but items cannot be cut.' },
        { lines: [13, 19], text: 'Brute force over all subsets: slow, obviously correct, and only ever run on tiny inputs.' },
        { lines: [21, 28], text: 'A fixed seed makes a failure reproducible. Keep inputs tiny (3 items here): small counterexamples are easier to understand and are found sooner.' },
        { lines: [30, 32], text: 'Found on the 12th case: ratio order takes $(3, 2)$ first, then $(4, 3)$ no longer fits; taking $(4, 3)$ alone is better.' },
      ],
      tests: [
        { input: 'brute_knapsack([(60, 10), (100, 20), (120, 30)], 50)', expected: '220' },
        { input: 'greedy_knapsack([], 5)', expected: '0' },
      ],
    },
    {
      id: 'sticks', title: 'Cheapest merge with a min-heap (Huffman cost)',
      code: `import heapq

def connect_sticks(sticks):
    """Joining sticks of lengths x and y costs x + y. Minimum total cost to join them all."""
    heap = list(sticks)
    heapq.heapify(heap)
    cost = 0
    while len(heap) > 1:
        a = heapq.heappop(heap)         # the two shortest
        b = heapq.heappop(heap)
        cost += a + b
        heapq.heappush(heap, a + b)     # the joined stick goes back in
    return cost

print(connect_sticks([2, 4, 3]))       # 14
print(connect_sticks([1, 8, 3, 5]))    # 30
print(connect_sticks([5]))             # 0`,
      walkthrough: [
        { lines: [8, 12], text: '$n − 1$ joins, each two pops and one push: $O(n log n)$. The joined stick competes with the rest: it is not always joined next.' },
      ],
      tests: [
        { input: 'connect_sticks([])', expected: '0' },
        { input: 'connect_sticks([1, 1, 1, 1])', expected: '8' },
        { input: 'connect_sticks([3, 3, 3])', expected: '15' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'sort-then-scan greedies (intervals, SPT, EDF, ratio)', best: '$O(n log n)$', average: '$O(n log n)$', worst: '$O(n log n)$', space: '$O(n)$', why: 'The sort dominates; the scan keeps $O(1)$ state per item.' },
      { operation: 'one-pass greedies (reach, jumps, gas station, stock II)', worst: '$O(n)$', space: '$O(1)$', why: 'Each index is visited once and updates a constant amount of state.' },
      { operation: 'two-pass constraints (candy)', worst: '$O(n)$', space: '$O(n)$', why: 'One pass per direction, plus the array of lower bounds.' },
      { operation: 'heap greedies (Huffman, refuelling, course schedule III, IPO)', worst: '$O(n log n)$', space: '$O(n)$', why: 'Each item is pushed and popped at most once.' },
      { operation: 'greedy coin change', worst: '$O(k log k)$', space: '$O(1)$', why: 'One division per coin type; independent of the amount. Correct only for canonical systems.' },
      { operation: 'DP coin change (the safe alternative)', worst: '$O(amount · k)$', space: '$O(amount)$', why: 'Every amount, every last coin.' },
      { operation: 'brute force for stress tests', worst: 'exponential', space: 'varies', why: 'All subsets or orders; run on inputs of size $≤ 8$ or so.' },
    ],
    notes: [
      { t: 'p', text: '**Theory against practice.** Greedy algorithms are rarely slow; the risk is that they are wrong. Spend the effort on the proof and on a stress test with a brute force, not on micro-optimising the scan. When a greedy and a DP both exist (canonical coins), the greedy is $O(k)$ against $O(amount · k)$, but the DP is the one that is correct for every input.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Where largest-coin-first goes wrong', level: 'beginner',
      problem: [{ t: 'p', text: 'Pay 6 with coins `[1, 3, 4]`, by largest first and by the best possible choice. Which property fails?' }],
      steps: [
        { text: 'Greedy: 4 fits (remaining 2); 3 does not fit; 1, 1. **Three** coins: $4 + 1 + 1$.', state: A([4, 1, 1], [0]) },
        { text: 'Best: $3 + 3$, **two** coins. The DP confirms: best[3] = 1, best[6] = best[3] + 1 = 2.', state: A([3, 3], [0, 1]) },
        { text: 'Greedy-choice property: is there an optimal solution containing the first choice, the 4? Any solution with a 4 pays the remaining 2 with $1 + 1$: three coins. So **no** optimal solution contains it. The property fails, so no proof can exist.' },
        { text: 'With US coins the property holds: for any amount $≥ 25$ some optimal solution uses a 25 (checked for all amounts up to 5,000 by DP), so the greedy is correct there.' },
      ],
      takeaway: 'A greedy is correct only if some optimal solution contains its first choice; one counterexample to that ends the discussion.',
    },
    {
      title: 'Reach: jump game', level: 'easy',
      problem: [{ t: 'p', text: 'Run listing 3 on `[2, 3, 1, 1, 4]` and on `[3, 2, 1, 0, 4]`.' }],
      steps: [
        { text: '`[2, 3, 1, 1, 4]`: $i = 0$: reach $max(0, 0 + 2) = 2$. $i = 1 ≤ 2$: reach $max(2, 4) = 4$, the last index.', state: A([2, 3, 1, 1, 4], [0, 1], { i: 1 }) },
        { text: 'Indices 2, 3, 4 are all $≤ 4$: **True**. (A real path: 0 → 1 → 4.)' },
        { text: '`[3, 2, 1, 0, 4]`: reach after $i = 0 … 3$: 3, 3, 3, 3. Every index can reach at most index 3, the 0.', state: A([3, 2, 1, 0, 4], [3], { i: 3 }) },
        { text: '$i = 4 > 3$: index 4 is unreachable: **False**. The invariant ("exactly $0 … reach$ are reachable") is what makes stopping correct.', state: A([3, 2, 1, 0, 4], [4], { i: 4 }) },
      ],
      takeaway: 'Keep one number, the farthest reachable index; the reachable set is always a prefix.',
    },
    {
      title: 'An adjacent swap proves shortest job first', level: 'medium',
      problem: [{ t: 'p', text: 'Jobs take 3, 1 and 2 time units. Compare the total completion time of the order 3, 1, 2 with shortest first, and show the swap argument on one pair.' }],
      steps: [
        { text: 'Order 3, 1, 2: completions 3, 4, 6; total **13**.', state: A([3, 1, 2], [0, 1]) },
        { text: 'The first two are an inversion (3 > 1). Swap them: 1, 3, 2: completions 1, 4, 6; total **11**. The third job still finishes at 6: only the swapped pair changed, and the sum dropped by $3 − 1 = 2$.', state: A([1, 3, 2], [1, 2]) },
        { text: 'Now 3 > 2 is an adjacent inversion: swap to 1, 2, 3: completions 1, 3, 6; total **10**, a drop of $3 − 2 = 1$.', state: A([1, 2, 3]) },
        { text: 'No inversions remain, so this is the sorted order, and every swap on the way lowered the cost. Listing 4 gives `([1, 2, 0], 10)` for these jobs.' },
      ],
      takeaway: 'Exchange argument: an adjacent inversion can be swapped without loss, and sorting is a sequence of such swaps.',
    },
    {
      title: 'Refuelling: choosing stops after passing them', level: 'hard',
      problem: [{ t: 'p', text: 'Target 100, start fuel 10 (one unit per mile), stations `[[10, 60], [20, 30], [30, 30], [60, 40]]` (position, fuel). Find the fewest stops with the regret greedy (practice problem 7).' }],
      steps: [
        { text: 'Fuel 10 reaches position 10. Passed stations: the one at 10 (60). Fuel $< 100$, so "stop" at the best passed station: 60. Reach $10 + 60 = 70$, stops = 1.', state: A(['10: 60', '20: 30', '30: 30', '60: 40'], [0]) },
        { text: 'Reach 70: the stations at 20, 30 and 60 are now passed too. Heap of unused fuels: 30, 30, 40.', state: A(['10: 60', '20: 30', '30: 30', '60: 40'], [1, 2, 3]) },
        { text: 'Reach $70 < 100$: take the best passed station, 40 (at 60). Reach 110, stops = **2**. Done.', state: A(['10: 60', '20: 30', '30: 30', '60: 40'], [0, 3]) },
        { text: 'Why it is allowed: the car really did pass those stations with enough fuel to get there, so stopping at them "in the past" is a legal plan. Choosing the largest is the exchange step: any plan with the same number of stops can swap its station for the largest one passed without reaching less far.' },
      ],
      takeaway: 'When only the set of choices matters, defer each choice until it is needed, and then take the best one available.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'misconception', title: '"It works on all the examples, so it is correct"', blocks: [
      { t: 'p', text: 'Examples are chosen to be friendly. The fewest-conflicts interval rule survived 400,000 random instances and still fails on 11 intervals. Accept a greedy only with a proof; reject it with a counterexample; use a stress test to find counterexamples fast.' },
    ] },
    { kind: 'mistake', title: 'Proving the wrong thing', blocks: [
      { t: 'p', text: '"The greedy choice is the best option at this step" is not a proof. The claim to prove is that **some optimal solution** contains it (or that the greedy stays ahead of every solution). The 4 is the best coin for 6 by any local measure and is in no optimal solution.' },
    ] },
    { kind: 'mistake', title: 'Sorting by the wrong key, or a float key', blocks: [
      { t: 'p', text: 'Interval selection sorts by end, SPT by processing time, Smith by $p / w$, EDF by deadline, fractional knapsack by $v / w$ descending. A plausible wrong key passes many tests. For ratios of integers, compare `Fraction(p, w)` or cross-multiply: `p1 * w2 < p2 * w1`.' },
    ] },
    { kind: 'misconception', title: '"Greedy works for knapsack"', blocks: [
      { t: 'p', text: 'Only for the **fractional** version. For 0/1 items, every simple rule (best ratio, largest value, lightest) has a small counterexample; use DP ([Knapsack Problems](#knapsack)).' },
    ] },
    { kind: 'edge-case', title: 'Edges to test', blocks: [
      { t: 'list', items: [
        'Empty input and a single item.',
        'Ties in the sort key: does the proof still hold for either order?',
        'Zeros: a jump of 0, a stick of length 0, a profit of 0, a station exactly at the target.',
        'Amounts the greedy cannot pay at all (coins `[2, 5]` and amount 3).',
        'Inputs where no solution exists (gas station with too little gas, an unreachable index).',
      ] },
    ] },
    { kind: 'interview-pitfall', title: 'Coding a greedy without saying why it works', blocks: [
      { t: 'p', text: 'Interviewers often ask "why is that optimal?" right after a greedy. Prepare one sentence per technique: "it stays ahead: after $r$ choices my last end is no later than any solution\'s $r$-th", or "exchange: if an optimal solution doesn\'t take my choice, swapping it in doesn\'t make it worse". Also volunteer the counterexample for the tempting alternative rule; it shows you know where greedy breaks.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'greedy', note: 'The chapter\'s pattern. Signals: min/max count with a natural order, choices that only constrain the future in one direction, and an exchange or stays-ahead argument you can state in two sentences.' },
    { pattern: 'sorting', note: 'Most greedies are "sort by the right key, then scan": end time, processing time, deadline, ratio ([Sorting Fundamentals](#sorting-fundamentals)).' },
    { pattern: 'intervals', note: 'Activity selection, arrows and rooms are the classic stays-ahead and lower-bound proofs ([Intervals](#intervals)).' },
    { pattern: 'top-k', note: 'Heaps power cheapest-merge and regret greedies (Huffman, refuelling, course schedule III, IPO) ([Heap Patterns](#heap-patterns)).' },
    { pattern: 'two-pointers', note: 'Boats and assign cookies pair extremes from a sorted array; proved by exchange ([Two Pointers](#two-pointers)).' },
    { pattern: 'dp-1d', note: 'When the greedy-choice property fails (coin change), the same recurrence over all choices is a DP ([1D DP](#dp-1d)).' },
    { pattern: 'knapsack', note: 'Fractional knapsack is greedy; 0/1 knapsack is DP ([Knapsack Problems](#knapsack)).' },
    { pattern: 'monotonic-stack', note: 'Greedy digit removal ("remove k digits", smallest subsequence) keeps a monotonic stack ([Monotonic Stack](#monotonic-stack)).' },
  ],

  // K — problems
  problems: [
    {
      id: 'greedy/assign-cookies', title: 'Assign cookies', level: 'beginner', patterns: ['greedy', 'two-pointers', 'sorting'],
      statement: [{ t: 'p', text: 'Child $i$ is content with a cookie of size at least `g[i]`; cookie $j$ has size `s[j]`. Each child gets at most one cookie and each cookie goes to at most one child. Return the largest number of content children.' }],
      examples: [
        { input: 'g = [1, 2, 3], s = [1, 1]', output: '1' },
        { input: 'g = [1, 2], s = [1, 2, 3]', output: '2' },
      ],
      constraints: ['$0 ≤ len(g), len(s) ≤ 3 × 10⁴$', 'sizes and greed factors in $[1, 2³¹ − 1]$'],
      hints: [
        'Sort both lists. Which child is easiest to satisfy?',
        'Give the least greedy child the smallest cookie that satisfies them; a cookie too small for that child is useless for everyone.',
        'Two pointers: walk the cookies in increasing size; advance the child pointer whenever the current cookie satisfies the current child.',
      ],
      bruteForce: {
        idea: 'Maximum bipartite matching between children and cookies that fit them (augmenting paths).',
        code: `def find_content_children(g, s):
    match = {}                          # cookie index -> child index
    def assign(i, seen):
        for j, size in enumerate(s):
            if size >= g[i] and j not in seen:
                seen.add(j)
                if j not in match or assign(match[j], seen):
                    match[j] = i
                    return True
        return False
    return sum(assign(i, set()) for i in range(len(g)))`,
        time: '$O(len(g) · len(g) · len(s))$', space: '$O(len(s))$',
      },
      optimized: {
        idea: 'Sort both; smallest sufficient cookie for the least greedy child.',
        code: `def find_content_children(g, s):
    g, s = sorted(g), sorted(s)
    child = 0
    for size in s:                       # cookies from small to large
        if child < len(g) and size >= g[child]:
            child += 1                   # it satisfies the least greedy child left
    return child`,
        time: '$O(n log n + m log m)$', space: '$O(n + m)$ for the sorted copies',
      },
      whyItWorks: [
        { t: 'p', text: '**Exchange.** Let $c$ be the least greedy child and $k$ the smallest cookie with size $≥ g[c]$. Smaller cookies satisfy nobody, because every child is at least as greedy as $c$, so discarding them loses nothing. Take an optimal assignment. If $c$ is unassigned and $k$ is unused, give $k$ to $c$: one more, impossible, so at least one is used. If $c$ has some cookie $k′ ≠ k$ ($k′ ≥ k$ in size) and $k$ belongs to child $d$ or is unused, swap: $c$ takes $k$ (it fits), $d$ takes $k′$ ($k′ ≥ k ≥ g[d]$). If $c$ is unassigned and $k$ belongs to $d$, move $k$ to $c$: same count. So some optimal assignment matches $c$ with $k$, and the rest is the same problem on fewer children and cookies (induction).' },
      ],
      tests: [
        { input: 'find_content_children([1, 2, 3], [1, 1])', expected: '1' },
        { input: 'find_content_children([1, 2], [1, 2, 3])', expected: '2' },
        { input: 'find_content_children([], [1])', expected: '0' },
        { input: 'find_content_children([10, 9, 8, 7], [5, 6, 7, 8])', expected: '2' },
      ],
    },
    {
      id: 'greedy/stock-ii', title: 'Best time to buy and sell stock II', level: 'easy', patterns: ['greedy'],
      statement: [{ t: 'p', text: '`prices[i]` is a stock\'s price on day $i$. You may hold at most one share at a time and may buy and sell any number of times (selling and buying again on the same day is allowed). Return the maximum total profit.' }],
      examples: [
        { input: '[7, 1, 5, 3, 6, 4]', output: '7', explanation: 'Buy at 1, sell at 5 (+4); buy at 3, sell at 6 (+3).' },
        { input: '[1, 2, 3, 4, 5]', output: '4' },
        { input: '[7, 6, 4, 3, 1]', output: '0' },
      ],
      constraints: ['$1 ≤ n ≤ 3 × 10⁴$', '$0 ≤$ prices[i] $≤ 10⁴$'],
      hints: [
        'Trying every buy/sell pattern is exponential.',
        'A transaction from day $i$ to day $j$ earns $prices[j] − prices[i]$, which is a sum of day-to-day changes.',
        'Collect every positive day-to-day change.',
      ],
      bruteForce: {
        idea: 'Try every choice on every day: hold or not, buy or sell.',
        code: `def max_profit(prices):
    def best(i, holding):
        if i == len(prices):
            return 0
        skip = best(i + 1, holding)
        if holding:
            return max(skip, prices[i] + best(i + 1, False))
        return max(skip, -prices[i] + best(i + 1, True))
    return best(0, False)`,
        time: '$O(2ⁿ)$', space: '$O(n)$ recursion',
      },
      optimized: {
        idea: 'Sum all positive day-to-day differences.',
        code: `def max_profit(prices):
    return sum(max(0, b - a) for a, b in zip(prices, prices[1:]))`,
        time: '$O(n)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Upper bound.** A transaction bought on day $i$ and sold on day $j$ earns $prices[j] − prices[i] = Σ (prices[t + 1] − prices[t])$ for $t = i … j − 1$, which is at most the sum of the **positive** terms in that range. Transactions do not overlap in days (one share at a time), so the total profit is at most the sum of all positive day-to-day differences. **Achieved.** Buying on day $t$ and selling on day $t + 1$ for every rise earns exactly that sum. A lower bound met by a construction: the greedy is optimal.' },
      ],
      tests: [
        { input: 'max_profit([7, 1, 5, 3, 6, 4])', expected: '7' },
        { input: 'max_profit([1, 2, 3, 4, 5])', expected: '4' },
        { input: 'max_profit([7, 6, 4, 3, 1])', expected: '0' },
        { input: 'max_profit([5])', expected: '0' },
      ],
    },
    {
      id: 'greedy/jump-game-ii', title: 'Jump game II: fewest jumps', level: 'medium', patterns: ['greedy', 'bfs'],
      statement: [{ t: 'p', text: 'From index $i$ you may jump to any index $i + 1 … i + nums[i]$. The last index is reachable. Return the fewest jumps from index 0 to the last index.' }],
      examples: [
        { input: '[2, 3, 1, 1, 4]', output: '2', explanation: '0 → 1 → 4.' },
        { input: '[2, 3, 0, 1, 4]', output: '2' },
        { input: '[0]', output: '0' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁴$', '$0 ≤$ nums[i] $≤ 1000$', 'the last index is reachable'],
      hints: [
        'DP: the fewest jumps to each index from all earlier ones is $O(n²)$.',
        'Which indices are reachable with at most $k$ jumps? They form a prefix $0 … endₖ$.',
        'Scan once; within the current layer track the farthest next reach; when you reach the layer\'s end, count a jump and move to the next layer.',
      ],
      bruteForce: {
        idea: 'DP: fewest jumps to $j$ = 1 + the fewest over every $i < j$ that can reach $j$.',
        code: `def jump(nums):
    INF = float('inf')
    best = [0] + [INF] * (len(nums) - 1)
    for j in range(1, len(nums)):
        for i in range(j):
            if i + nums[i] >= j:
                best[j] = min(best[j], best[i] + 1)
    return best[-1]`,
        time: '$O(n²)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Breadth-first search by layers on a line: one pass.',
        code: `def jump(nums):
    jumps = 0
    end = farthest = 0          # end: last index reachable with 'jumps' jumps
    for i in range(len(nums) - 1):
        farthest = max(farthest, i + nums[i])
        if i == end:            # the whole current layer has been scanned
            jumps += 1
            end = farthest
    return jumps`,
        time: '$O(n)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Layers are prefixes.** Let $Rₖ$ be the set of indices reachable with at most $k$ jumps. $R₀ = {0}$. If $Rₖ = {0 … endₖ}$, then $Rₖ₊₁$ is $Rₖ$ plus every index some $i ≤ endₖ$ can jump to; each jump covers a contiguous range starting right after $i$, so $Rₖ₊₁ = {0 … endₖ₊₁}$ with $endₖ₊₁ = max(i + nums[i])$ over $i ≤ endₖ$ (and at least $endₖ$). That is greedy stays ahead: no plan with $k + 1$ jumps gets past $endₖ₊₁$.' },
        { t: 'p', text: '**The code.** While scanning the indices of the current layer, `farthest` accumulates $endₖ₊₁$; at the layer\'s last index ($i = end$) one more jump is counted and the next layer begins. The loop stops before the last index, so the count is the first $k$ whose layer contains it. The answer exists by the constraint, so `end` always moves forward when $i$ reaches it (otherwise the last index would be unreachable).' },
      ],
      tests: [
        { input: 'jump([2, 3, 1, 1, 4])', expected: '2' },
        { input: 'jump([2, 3, 0, 1, 4])', expected: '2' },
        { input: 'jump([0])', expected: '0' },
        { input: 'jump([1, 1, 1, 1])', expected: '3' },
        { input: 'jump([5, 1, 1, 1, 1, 1])', expected: '1' },
      ],
    },
    {
      id: 'greedy/gas-station', title: 'Gas station', level: 'medium', patterns: ['greedy', 'prefix-sum'],
      statement: [{ t: 'p', text: 'Stations $0 … n − 1$ lie on a circle. Station $i$ gives `gas[i]` units of fuel; driving from $i$ to $i + 1$ (mod $n$) costs `cost[i]`. Starting with an empty tank at some station, can you drive around once? Return the **smallest** valid starting index, or $−1$.' }],
      examples: [
        { input: 'gas = [1, 2, 3, 4, 5], cost = [3, 4, 5, 1, 2]', output: '3' },
        { input: 'gas = [2, 3, 4], cost = [3, 4, 3]', output: '-1' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁵$', '$0 ≤$ gas[i], cost[i] $≤ 10⁴$'],
      hints: [
        'Simulating from every start is $O(n²)$.',
        'If the total gas is less than the total cost, no start works. Otherwise?',
        'Scan once with a running tank from a candidate start; if the tank goes negative at $i$, no station between the candidate and $i$ can be the start: restart at $i + 1$.',
      ],
      bruteForce: {
        idea: 'Try each start and simulate the full circle.',
        code: `def can_complete_circuit(gas, cost):
    n = len(gas)
    for start in range(n):
        tank = 0
        for k in range(n):
            i = (start + k) % n
            tank += gas[i] - cost[i]
            if tank < 0:
                break
        else:
            return start
    return -1`,
        time: '$O(n²)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'Total check plus one pass that restarts after every failure.',
        code: `def can_complete_circuit(gas, cost):
    if sum(gas) < sum(cost):
        return -1
    start = tank = 0
    for i in range(len(gas)):
        tank += gas[i] - cost[i]
        if tank < 0:              # cannot pass i from start: no start in start..i works
            start, tank = i + 1, 0
    return start`,
        time: '$O(n)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Write $dᵢ = gas[i] − cost[i]$. **Skipping is safe.** If the tank started at $a$ first goes negative at $i$, then $dₐ + … + dᵢ < 0$ while every shorter sum $dₐ + … + dₖ₋₁$ is $≥ 0$. For $a < k ≤ i$: $dₖ + … + dᵢ = (dₐ + … + dᵢ) − (dₐ + … + dₖ₋₁) < 0$, so starting at $k$ also fails by $i$. So no start in $a … i$ works, and none of them is skipped wrongly; in particular the scan never jumps past the smallest valid start (from any candidate $≤$ it, the tank stays $≥ 0$ once it reaches it).' },
        { t: 'p', text: '**The final start works when the total is non-negative.** Let $s$ be the last start. The run from $s$ to $n − 1$ never went negative. For the wrap-around part, at any $j < s$ the tank is $Σ(dₛ … dₙ₋₁) + Σ(d₀ … dⱼ) = total − Σ(dⱼ₊₁ … dₛ₋₁)$. The indices $j + 1 … s − 1$ consist of the tail of a failed segment (negative: a failed segment\'s sum minus its non-negative prefix) and whole failed segments (negative), so that sum is $< 0$ (or empty, 0), and the tank is $≥ total ≥ 0$. So $s$ is valid, and by the first part it is the smallest.' },
      ],
      tests: [
        { input: 'can_complete_circuit([1, 2, 3, 4, 5], [3, 4, 5, 1, 2])', expected: '3' },
        { input: 'can_complete_circuit([2, 3, 4], [3, 4, 3])', expected: '-1' },
        { input: 'can_complete_circuit([5], [4])', expected: '0' },
        { input: 'can_complete_circuit([1, 1], [1, 1])', expected: '0' },
        { input: 'can_complete_circuit([0, 2, 0], [1, 0, 1])', expected: '1' },
      ],
    },
    {
      id: 'greedy/partition-labels', title: 'Partition labels', level: 'medium', patterns: ['greedy', 'hash-counting'],
      statement: [{ t: 'p', text: 'Split the string `s` into as many contiguous parts as possible so that each letter appears in at most one part. Return the part sizes, left to right.' }],
      examples: [
        { input: '"ababcbacadefegdehijhklij"', output: '[9, 7, 8]', explanation: '"ababcbaca", "defegde", "hijhklij".' },
        { input: '"eccbbbbdec"', output: '[10]' },
      ],
      constraints: ['$1 ≤ len(s) ≤ 500$', 'lowercase letters'],
      hints: [
        'A part that contains a letter must extend at least to that letter\'s last occurrence.',
        'Record the last index of every letter.',
        'Scan, extending the current part\'s end to the last occurrence of each letter seen; when the scan reaches the end, cut.',
      ],
      bruteForce: {
        idea: 'Try every set of cut positions; keep the valid one with the most parts.',
        code: `def partition_labels(s):
    n = len(s)
    best = [n]
    for mask in range(1 << (n - 1)):
        cuts = [i + 1 for i in range(n - 1) if mask >> i & 1]
        bounds = [0] + cuts + [n]
        parts = [s[a:b] for a, b in zip(bounds, bounds[1:])]
        seen, ok = set(), True
        for p in parts:
            if seen & set(p):
                ok = False
                break
            seen |= set(p)
        if ok and len(parts) > len(best):
            best = [len(p) for p in parts]
    return best`,
        time: '$O(2ⁿ · n)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Last occurrence of each letter; cut when the scan reaches the furthest last occurrence seen.',
        code: `def partition_labels(s):
    last = {ch: i for i, ch in enumerate(s)}
    sizes, start, end = [], 0, 0
    for i, ch in enumerate(s):
        end = max(end, last[ch])     # the part must reach the last copy of ch
        if i == end:                 # nothing in this part appears later
            sizes.append(end - start + 1)
            start = i + 1
    return sizes`,
        time: '$O(n)$', space: '$O(σ)$ for $σ$ distinct letters',
      },
      whyItWorks: [
        { t: 'p', text: '**Forced, and nothing more.** A cut after index $i$ is valid exactly when no letter of $s[0..i]$ appears after $i$, i.e. $i ≥ max(last[ch])$ over the letters seen so far. The scan cuts at exactly those positions where $i$ equals that maximum (the running `end`). Every valid cut is such a position: within the current part the running `end` is the furthest last occurrence of letters seen since the previous cut, and every letter seen before that cut has its last occurrence before it. So the greedy makes **every** valid cut, and the parts it produces are the finest possible: the most parts, and that partition is unique.' },
      ],
      tests: [
        { input: "partition_labels('ababcbacadefegdehijhklij')", expected: '[9, 7, 8]' },
        { input: "partition_labels('eccbbbbdec')", expected: '[10]' },
        { input: "partition_labels('abc')", expected: '[1, 1, 1]' },
        { input: "partition_labels('a')", expected: '[1]' },
      ],
    },
    {
      id: 'greedy/candy', title: 'Candy', level: 'hard', patterns: ['greedy'],
      statement: [{ t: 'p', text: 'Children stand in a row with `ratings`. Give each child at least one candy so that any child with a higher rating than an **adjacent** child gets more candies than that neighbour. Return the minimum total.' }],
      examples: [
        { input: '[1, 0, 2]', output: '5', explanation: '2, 1, 2.' },
        { input: '[1, 2, 2]', output: '4', explanation: '1, 2, 1: equal neighbours have no constraint.' },
      ],
      constraints: ['$1 ≤ n ≤ 2 × 10⁴$', '$0 ≤$ ratings[i] $≤ 2 × 10⁴$'],
      hints: [
        'Start everyone at 1 and repeatedly fix violations: correct, but how many passes?',
        'Handle the left neighbours and the right neighbours separately.',
        'Left-to-right: $L[i] = L[i − 1] + 1$ on a rise. Right-to-left: the same from the right. Each child needs $max(L[i], R[i])$.',
      ],
      bruteForce: {
        idea: 'Start from all ones and repair violations until none remain.',
        code: `def candy(ratings):
    n = len(ratings)
    c = [1] * n
    changed = True
    while changed:
        changed = False
        for i in range(n):
            for j in (i - 1, i + 1):
                if 0 <= j < n and ratings[i] > ratings[j] and c[i] <= c[j]:
                    c[i] = c[j] + 1
                    changed = True
    return sum(c)`,
        time: '$O(n²)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Two passes compute the lower bound from each side; take the maximum.',
        code: `def candy(ratings):
    n = len(ratings)
    c = [1] * n
    for i in range(1, n):                     # constraint with the left neighbour
        if ratings[i] > ratings[i - 1]:
            c[i] = c[i - 1] + 1
    for i in range(n - 2, -1, -1):            # constraint with the right neighbour
        if ratings[i] > ratings[i + 1]:
            c[i] = max(c[i], c[i + 1] + 1)
    return sum(c)`,
        time: '$O(n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Lower bound.** Let $L[i]$ be the length of the strictly increasing run ending at $i$ (from the left) and $R[i]$ the same from the right. In any valid assignment, child $i$ gets at least $L[i]$: by induction along the run, each child gets at least one more than its left neighbour, starting from at least 1. Likewise at least $R[i]$. So every valid assignment gives child $i$ at least $max(L[i], R[i])$.' },
        { t: 'p', text: '**The bound is valid.** After the first pass $c = L$; the second pass sets $c[i] = max(L[i], c[i + 1] + 1)$ on a descent, which equals $max(L[i], R[i])$ by induction from the right. If $ratings[i] > ratings[i − 1]$, then $c[i] ≥ L[i] = L[i − 1] + 1$, and $R[i − 1] = 1$ (no descent from $i − 1$ to $i$), so $c[i − 1] = L[i − 1] < c[i]$. The right-neighbour case is symmetric. So $max(L, R)$ is a valid assignment that meets the lower bound everywhere: minimal.' },
      ],
      tests: [
        { input: 'candy([1, 0, 2])', expected: '5' },
        { input: 'candy([1, 2, 2])', expected: '4' },
        { input: 'candy([5])', expected: '1' },
        { input: 'candy([1, 3, 4, 5, 2])', expected: '11' },
        { input: 'candy([3, 2, 1, 2, 3])', expected: '11' },
      ],
    },
    {
      id: 'greedy/min-refuel-stops', title: 'Minimum number of refuelling stops', level: 'interview', patterns: ['greedy', 'top-k'],
      statement: [{ t: 'p', text: 'A car starts at position 0 with `start_fuel` (one unit per mile) and must reach `target`. `stations[i] = [position, fuel]`, sorted by position. At a station it may stop and take **all** its fuel; the tank is unlimited. Return the fewest stops needed to reach `target`, or $−1$.' }],
      examples: [
        { input: 'target = 100, start_fuel = 10, stations = [[10, 60], [20, 30], [30, 30], [60, 40]]', output: '2' },
        { input: 'target = 1, start_fuel = 1, stations = []', output: '0' },
        { input: 'target = 100, start_fuel = 1, stations = [[10, 100]]', output: '-1' },
      ],
      constraints: ['$1 ≤$ `target`, `start_fuel` $≤ 10⁹$', '$0 ≤ n ≤ 500$', '$0 < position < target$', '$1 ≤ fuel ≤ 10⁹$'],
      hints: [
        'Trying all subsets of stations is $2ⁿ$; a DP over (stations seen, stops) is $O(n²)$.',
        'Drive as far as possible without stopping. When the fuel runs out, which station *should* you have stopped at?',
        'Keep the fuel of every station passed in a max-heap; whenever the reach is short of the next station or the target, pop the largest.',
      ],
      bruteForce: {
        idea: 'DP: `best[k]` = farthest reach with exactly $k$ stops among the stations seen so far.',
        code: `def min_refuel_stops(target, start_fuel, stations):
    best = [start_fuel] + [0] * len(stations)
    for i, (pos, fuel) in enumerate(stations):
        for k in range(i, -1, -1):          # backwards: each station used at most once
            if best[k] >= pos:
                best[k + 1] = max(best[k + 1], best[k] + fuel)
    for k, reach in enumerate(best):
        if reach >= target:
            return k
    return -1`,
        time: '$O(n²)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Max-heap of passed stations; refuel retroactively from the largest when needed.',
        code: `import heapq

def min_refuel_stops(target, start_fuel, stations):
    passed = []                     # max-heap (negated) of fuel at stations within reach
    reach, stops, i = start_fuel, 0, 0
    while reach < target:
        while i < len(stations) and stations[i][0] <= reach:
            heapq.heappush(passed, -stations[i][1])
            i += 1
        if not passed:
            return -1               # stuck: no station within reach is unused
        reach -= heapq.heappop(passed)   # stop at the best station passed
        stops += 1
    return stops`,
        time: '$O(n log n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Let $fₖ$ be the greedy\'s reach after $k$ stops ($f₀$ = `start_fuel`) and $Aₖ$ the stations at positions $≤ fₖ$; these sets only grow. Any plan that stops at stations $p₁ < p₂ < … < pₖ$ (by position) is feasible when each $pⱼ$ is within the reach after $j − 1$ stops. **Claim (stays ahead):** $fₖ ≥$ the reach of every feasible $k$-stop plan.' },
        { t: 'p', text: '**Proof by induction on $k$, with an exchange inside.** Suppose it holds below $k$. For a feasible plan, its $j$-th station lies within the plan\'s reach after $j − 1$ stops, which is $≤ fⱼ₋₁$, so $pⱼ ∈ Aⱼ₋₁$. The greedy\'s $j$-th pick $gⱼ$ is the largest unused fuel in $Aⱼ₋₁$. Compare the two lists of picks step by step. At the first step $t$ where they differ: if $gₜ$ is used later by the plan, at step $u > t$, swap $pₜ$ and $pᵤ$ (both are in $Aₜ₋₁ ⊆ Aᵤ₋₁$; same total); if the plan never uses $gₜ$, replace $pₜ$ by $gₜ$ (it has at least as much fuel, since $pₜ$ was an unused station in $Aₜ₋₁$). Neither change lowers the total fuel, and the lists now agree one step further. At the end the greedy\'s $k$ picks carry at least as much fuel as the plan\'s, so $fₖ ≥$ the plan\'s reach.' },
        { t: 'p', text: '**Consequences.** If some plan reaches the target with $k$ stops, $fₖ ≥$ target, so the greedy stops after at most $k$. If the heap is empty, every station within $fₖ$ has been used, and by the claim no plan with more stops gets past $fₖ$ either, so $−1$ is right. Each station is pushed and popped at most once: $O(n log n)$.' },
      ],
      tests: [
        { input: 'min_refuel_stops(100, 10, [[10, 60], [20, 30], [30, 30], [60, 40]])', expected: '2' },
        { input: 'min_refuel_stops(1, 1, [])', expected: '0' },
        { input: 'min_refuel_stops(100, 1, [[10, 100]])', expected: '-1' },
        { input: 'min_refuel_stops(100, 50, [[25, 25], [50, 50]])', expected: '1' },
        { input: 'min_refuel_stops(1000, 299, [[13, 21], [26, 115], [100, 47], [225, 99], [299, 141], [444, 198], [608, 190], [636, 157], [647, 255], [841, 123]])', expected: '4' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'mcq', id: 'kc-property', prompt: [{ t: 'p', text: 'The **greedy-choice property** says:' }], options: [
        { text: 'some optimal solution contains the greedy\'s first choice', correct: true, why: 'Then committing to it loses nothing, and induction handles the rest.' },
        { text: 'the greedy\'s first choice is the best option at that step', correct: false, why: 'That is the rule itself, not a guarantee: the 4 is the "best" coin for 6 and is in no optimal solution.' },
        { text: 'every optimal solution contains the greedy\'s first choice', correct: false, why: 'Too strong: one optimal solution is enough, and often several exist.' },
        { text: 'the problem can be split into independent halves', correct: false, why: 'That describes divide and conquer.' },
      ] },
      { type: 'short', id: 'kc-coins', prompt: [{ t: 'p', text: 'With coins `[1, 7, 10]`, what is the smallest amount for which largest-coin-first is **not** optimal?' }], accept: ['14'], why: 'Greedy: $10 + 4 × 1$ = 5 coins; best: $7 + 7$ = 2. Every smaller amount is paid optimally (listing 1 finds 14).' },
      { type: 'truefalse', id: 'kc-fractional', prompt: [{ t: 'p', text: 'Taking items by the best value-per-weight ratio is optimal for the **0/1** knapsack.' }], answer: false, why: 'Capacity 50 and $(60, 10)$, $(100, 20)$, $(120, 30)$: the greedy gets 160, the optimum 220. It is optimal only when items can be cut (fractional knapsack: 240).' },
    ],
    mcqs: [
      { type: 'mcq', id: 'mcq-technique', prompt: [{ t: 'p', text: 'To prove shortest-processing-time-first minimises the total completion time, the natural technique is:' }], options: [
        { text: 'an exchange argument with adjacent swaps: swapping an adjacent inversion lowers the total by $pᵢ − pⱼ$', correct: true, why: 'Only the two swapped jobs change, and sorting is a sequence of such swaps.' },
        { text: 'a lower bound on the number of machines', correct: false, why: 'There is one machine; the cost is a sum of completion times, not a count.' },
        { text: 'stays ahead on the number of jobs finished', correct: false, why: 'Every order finishes all jobs; the measure has to be the cost.' },
        { text: 'checking all $n!$ orders', correct: false, why: 'That is the brute force, not a proof technique.' },
      ] },
      { type: 'mcq', id: 'mcq-edf', prompt: [{ t: 'p', text: 'Jobs $(p, d)$ = $(4, 4)$, $(1, 2)$. Which order minimises the maximum lateness, and what is it?' }], options: [
        { text: '$(1, 2)$ then $(4, 4)$: finishes at 1 and 5, maximum lateness 1', correct: true, why: 'Earliest deadline first. The other order finishes the short job at 5, lateness 3.' },
        { text: '$(4, 4)$ then $(1, 2)$: maximum lateness 0', correct: false, why: 'The second job finishes at 5 with deadline 2: lateness 3.' },
        { text: 'Either order: maximum lateness 1', correct: false, why: 'The order matters: 1 against 3.' },
        { text: 'Longest job first: lateness 0', correct: false, why: 'Some job must finish at time 5, after both deadlines; lateness 0 is impossible.' },
      ] },
      { type: 'mcq', id: 'mcq-stress', prompt: [{ t: 'p', text: 'A stress test compared your greedy with a brute force on $10⁶$ random inputs of size $≤ 8$ and found no difference. What does that establish?' }], options: [
        { text: 'Nothing certain: a counterexample may be larger or rare; only a proof establishes correctness.', correct: true, why: 'Fewest-conflicts interval selection passes 400,000 random instances of up to 9 intervals and fails on 11.' },
        { text: 'The greedy is correct.', correct: false, why: 'Tests can only refute.' },
        { text: 'The greedy is correct for inputs of size $≤ 8$.', correct: false, why: 'Random sampling does not cover all inputs of that size either, unless the search is exhaustive.' },
        { text: 'The brute force is wrong.', correct: false, why: 'Agreement says nothing about which is wrong, if either.' },
      ] },
      { type: 'complexity', id: 'cx-huffman', prompt: [{ t: 'p', text: 'Cheapest-merge (connect $n$ sticks, two shortest first) with a binary heap costs:' }], options: [
        { text: '$O(n log n)$', correct: true, why: '$n − 1$ rounds of two pops and one push, $O(log n)$ each, after an $O(n)$ heapify.' },
        { text: '$O(n²)$', correct: false, why: 'That is finding the two smallest by scanning a list each round.' },
        { text: '$O(n)$', correct: false, why: 'Possible only with presorted input and the two-queue trick, not with a heap.' },
        { text: '$O(n log² n)$', correct: false, why: 'Each heap operation is $O(log n)$, not $O(log² n)$.' },
      ] },
      { type: 'trace', id: 'trace-jump', prompt: [{ t: 'p', text: 'What does this print?' }], code: `nums = [2, 1, 3, 1, 1, 0, 2]
reach = 0
for i, step in enumerate(nums):
    if i > reach:
        break
    reach = max(reach, i + step)
print(reach, i)`, answer: '5 6', why: 'Reaches: 2, 2, 5, 5, 5, 5. At $i = 6 > 5$ the loop breaks: index 6 is unreachable, the reach stays 5.' },
    ],
    conceptual: [
      { id: 'con-properties', question: 'State the greedy-choice property and optimal substructure, show how they combine into an induction proof, and use coin change with coins {1, 3, 4} to show what happens when the first property fails.',
        modelAnswer: [{ t: 'p', text: 'Greedy-choice property: some optimal solution contains the greedy\'s first choice. Optimal substructure: after committing to a choice, the rest of an optimal solution is optimal for the remaining subproblem of the same form. Induction on the input size: the first choice can be assumed (some optimal solution has it), the remainder is solved optimally by the induction hypothesis, and together they form an optimal solution. For coins `[1, 3, 4]` and amount 6, the greedy picks 4 first; every solution containing a 4 needs $1 + 1$ for the rest, three coins, while $3 + 3$ uses two. No optimal solution contains the first choice, so the induction cannot start and the greedy is wrong; DP, which tries every last coin, is correct.' }],
        rubric: ['Both properties stated precisely.', 'Induction structure.', 'The coin counterexample tied to the failing property.'] },
      { id: 'con-techniques', question: 'Compare "greedy stays ahead", the exchange argument and "match a lower bound", with one example each from this course.',
        modelAnswer: [{ t: 'p', text: 'Stays ahead: define a progress measure and prove by induction that after $r$ steps the greedy is at least as far as any solution; e.g. activity selection ($end(gᵣ) ≤ end(oᵣ)$) or jump game II (layer ends). Exchange: transform an optimal solution step by step into the greedy\'s without making it worse; e.g. SPT (swap adjacent inversions), boats, IPO, Huffman (swap the two smallest into the deepest siblings). Lower bound: prove every solution needs at least $L$ and the greedy uses $L$; e.g. meeting rooms = maximum depth, arrows = maximum disjoint balloons, candy = $max(L[i], R[i])$, stock II = the sum of positive differences.' }],
        rubric: ['Each technique described correctly.', 'A fitting example for each.', 'Where the induction happens.'] },
      { id: 'con-regret', question: 'Explain the "take now, regret later" idea in minimum refuelling stops and why choosing a station after passing it is legitimate. Sketch why the greedy is optimal.',
        modelAnswer: [{ t: 'p', text: 'A plan is just a set of stations to stop at; it is feasible if each is within reach when the car gets there. The greedy drives as far as its fuel allows, remembering every station it passed in a max-heap; when the reach falls short, it adds the passed station with the most fuel to the plan. That station really was within reach, so the plan is feasible. Optimality: by induction, after $k$ stops the greedy\'s reach is at least that of any feasible $k$-stop plan. Every station of such a plan is available to the greedy at the corresponding step (its position is within the plan\'s earlier reach, hence within the greedy\'s), and an exchange shows the greedy\'s picks (largest available each time) carry at least as much fuel. So if any plan reaches the target with $k$ stops, so does the greedy.' }],
        rubric: ['Plans as sets of stations; retroactive choice is feasible.', 'Stays-ahead claim on reach.', 'Exchange on the picks.'] },
    ],
    codingExercises: [
      { id: 'ex-lemonade', prompt: [{ t: 'p', text: 'Lemonade costs 5. Customers pay with 5, 10 or 20 bills, in order, and you start with no change. Write `lemonade_change(bills)` returning `True` if you can give every customer correct change. (When a 20 arrives, which change should you prefer to give?)' }],
        starterCode: `def lemonade_change(bills):
    # your code here
    pass`,
        solution: `def lemonade_change(bills):
    fives = tens = 0
    for b in bills:
        if b == 5:
            fives += 1
        elif b == 10:
            if fives == 0:
                return False
            fives -= 1
            tens += 1
        else:                            # 20: prefer 10 + 5, keep fives (they are more useful)
            if tens and fives:
                tens -= 1
                fives -= 1
            elif fives >= 3:
                fives -= 3
            else:
                return False
    return True`,
        tests: [
          { input: 'lemonade_change([5, 5, 5, 10, 20])', expected: 'True' },
          { input: 'lemonade_change([5, 5, 10, 10, 20])', expected: 'False' },
          { input: 'lemonade_change([5, 5, 10, 20, 5, 5, 5, 5, 5, 5, 5, 5, 5, 10, 5, 5, 20, 5, 20, 5])', expected: 'True' },
          { input: 'lemonade_change([10])', expected: 'False' },
        ] },
      { id: 'ex-truck', prompt: [{ t: 'p', text: '`box_types[i] = [count, units_per_box]`. A truck carries at most `truck_size` boxes. Write `maximum_units(box_types, truck_size)`. Why is greedy correct here although 0/1 knapsack is not?' }],
        starterCode: `def maximum_units(box_types, truck_size):
    # your code here
    pass`,
        solution: `def maximum_units(box_types, truck_size):
    total = 0
    for count, units in sorted(box_types, key=lambda b: b[1], reverse=True):
        take = min(count, truck_size)     # every box weighs the same: one slot
        total += take * units
        truck_size -= take
        if truck_size == 0:
            break
    return total`,
        tests: [
          { input: 'maximum_units([[1, 3], [2, 2], [3, 1]], 4)', expected: '8' },
          { input: 'maximum_units([[5, 10], [2, 5], [4, 7], [3, 9]], 10)', expected: '91' },
          { input: 'maximum_units([[2, 1]], 5)', expected: '2' },
        ] },
      { id: 'ex-canonical', prompt: [{ t: 'p', text: 'Write `greedy_ok(coins)` (coins include 1): return `True` if largest-coin-first is optimal for every amount. Use the Kozen–Zaks bound: it suffices to check amounts below the sum of the two largest coins, with a DP.' }],
        starterCode: `def greedy_ok(coins):
    # your code here
    pass`,
        solution: `def greedy_ok(coins):
    cs = sorted(coins)
    if len(cs) < 3:
        return True                       # {1} and {1, c} are always canonical
    limit = cs[-1] + cs[-2]
    best = [0] + [0] * limit
    for x in range(1, limit):
        best[x] = 1 + min(best[x - c] for c in cs if c <= x)
        g, rest = 0, x
        for c in reversed(cs):
            g += rest // c
            rest %= c
        if g != best[x]:
            return False
    return True`,
        tests: [
          { input: 'greedy_ok([1, 5, 10, 25])', expected: 'True' },
          { input: 'greedy_ok([1, 3, 4])', expected: 'False' },
          { input: 'greedy_ok([1, 5, 10, 20, 25])', expected: 'False' },
          { input: 'greedy_ok([1, 2, 5, 10, 20, 50, 100, 200])', expected: 'True' },
          { input: 'greedy_ok([1, 7])', expected: 'True' },
        ] },
    ],
    masteryChallenge: {
      id: 'greedy/course-schedule-iii', title: 'Course schedule III: the most courses before their deadlines', level: 'hard', patterns: ['greedy', 'top-k', 'sorting'],
      statement: [{ t: 'p', text: '`courses[i] = [duration, last_day]`: course $i$ takes `duration` consecutive days and must be **finished** by day `last_day`. You start on day 1 (time 0) and take one course at a time. Return the largest number of courses you can complete. Aim for $O(n log n)$ and prove the greedy correct.' }],
      examples: [
        { input: '[[100, 200], [200, 1300], [1000, 1250], [2000, 3200]]', output: '3' },
        { input: '[[1, 2]]', output: '1' },
        { input: '[[3, 2], [4, 3]]', output: '0' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁴$', '$1 ≤$ `duration`, `last_day` $≤ 10⁴$'],
      hints: [
        'If a set of courses can be completed at all, in which order can it be completed? (Think earliest deadline first.)',
        'Process courses by deadline and keep a set that fits. When adding a course makes the total time exceed its deadline, one course must go. Which one hurts least?',
        'Drop the **longest** course taken so far (a max-heap of durations): the count stays the same and the total time is as small as possible.',
      ],
      bruteForce: {
        idea: 'Try every subset in every order (tiny inputs only).',
        code: `from itertools import permutations

def schedule_course(courses):
    best = 0
    n = len(courses)
    for mask in range(1 << n):
        chosen = [courses[i] for i in range(n) if mask >> i & 1]
        if len(chosen) <= best:
            continue
        for order in permutations(chosen):
            t, ok = 0, True
            for d, last in order:
                t += d
                if t > last:
                    ok = False
                    break
            if ok:
                best = len(chosen)
                break
    return best`,
        time: '$O(2ⁿ · n! · n)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'By deadline; a max-heap of the durations taken; drop the longest when over the deadline.',
        code: `import heapq

def schedule_course(courses):
    taken = []                     # max-heap (negated) of the durations of kept courses
    time = 0                       # total duration of the kept courses
    for duration, last_day in sorted(courses, key=lambda c: c[1]):   # by deadline
        heapq.heappush(taken, -duration)
        time += duration
        if time > last_day:        # over the deadline: drop the longest kept course
            time += heapq.heappop(taken)   # the popped value is minus the longest
    return len(taken)`,
        time: '$O(n log n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Lemma (EDF).** A set of courses can all be completed iff taking them in deadline order meets every deadline. Swapping an adjacent pair that is out of deadline order never makes a deadline missed (section D\'s EDF exchange). In deadline order, the last course finishes at the set\'s total time, and every course finishes by its deadline iff each prefix total is within that course\'s deadline. A subset of a feasible set is feasible (removing courses only moves the others earlier).' },
        { t: 'p', text: '**Invariant.** Process courses by deadline. After the first $i$, let $m$ = `len(taken)`. Then (1) `taken` is feasible, (2) $m$ is the largest size of a feasible subset of the first $i$ courses, and (3) for every $k ≤ m$, the smallest total duration of a feasible $k$-subset of the first $i$ courses equals the sum of the $k$ shortest courses in `taken`. Initially everything is empty.' },
        { t: 'p', text: '**Adding course $c$ (deadline $d$, the largest so far).** Lower bound for both cases: any feasible $k$-subset $S$ of the first $i + 1$ courses has total at least the sum of the $k$ shortest of `taken` ∪ {c}: without $c$ by (3); with $c$, its total is $dur(c)$ plus a feasible $(k − 1)$-subset, at least $dur(c)$ plus the $k − 1$ shortest of `taken`. **Case fits** (time + $dur(c) ≤ d$): in deadline order $c$ goes last and finishes by $d$, so `taken` ∪ {c} is feasible; size $m + 1$ is the maximum (a feasible set can gain at most one course); for each $k$ the $k$ shortest of the new set are feasible (a subset) and meet the lower bound. **Case overflows:** a feasible $(m + 1)$-subset would contain $c$ and finish $c$ at a total $≥ time + dur(c) > d$ by the lower bound, so the maximum stays $m$. Dropping the longest course $x$ of `taken` ∪ {c} gives a set $N$: if $x = c$, $N$ is the old `taken`; otherwise $c$ now finishes at $time + dur(c) − dur(x) ≤ time ≤ d$ (the old set finished at `time` within its own deadlines, all $≤ d$). So $N$ is feasible, and its $k$ shortest are the $k$ shortest of `taken` ∪ {c} for $k ≤ m$, meeting the lower bound. The invariant holds, and at the end `len(taken)` is the answer by (2).' },
        { t: 'p', text: '**Cost.** One sort and at most one push and one pop per course: $O(n log n)$. This is the Moore–Hodgson algorithm for minimising the number of late jobs.' },
      ],
      tests: [
        { input: 'schedule_course([[100, 200], [200, 1300], [1000, 1250], [2000, 3200]])', expected: '3' },
        { input: 'schedule_course([[1, 2]])', expected: '1' },
        { input: 'schedule_course([[3, 2], [4, 3]])', expected: '0' },
        { input: 'schedule_course([[5, 5], [4, 6], [2, 6]])', expected: '2' },
        { input: 'schedule_course([[1, 2], [2, 3]])', expected: '2' },
        { input: 'schedule_course([[7, 17], [3, 12], [10, 20], [9, 10], [5, 20], [10, 19], [4, 18]])', expected: '4' },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      '**Greedy:** repeated irrevocable choices by a local rule. Correct when the **greedy-choice property** (some optimal solution contains the first choice) and **optimal substructure** hold; the proof is then an induction.',
      '**Stays ahead:** a progress measure where the greedy is never behind after $r$ steps (activity selection, jumps, refuelling reach, Dijkstra).',
      '**Exchange:** turn an optimal solution into the greedy\'s without loss (boats, cookies, IPO, Huffman); **adjacent swaps** of inversions prove sorted orders: SPT, Smith\'s $p/w$ rule, EDF.',
      '**Lower bound:** prove every solution needs $L$ and the greedy uses $L$ (rooms = depth, arrows, candy, stock II).',
      '**Counterexamples:** coins `[1, 3, 4]` at 6, `[1, 5, 10, 20, 25]` at 40 (73% of random systems are not canonical; first failure below the two largest coins combined); 0/1 knapsack by ratio (160 vs 220; fractional 240). Use DP when the greedy choice is not safe.',
      '**Stress tests** (greedy vs brute force on tiny random inputs) find counterexamples fast but never prove correctness.',
      '**Heap greedies:** cheapest merge (Huffman, cost $Σ length · depth$); **take now, regret later**: refuelling (largest passed station) and course schedule III (drop the longest), both $O(n log n)$.',
    ],
    complexity: [
      { operation: 'sort-then-scan greedy', worst: '$O(n log n)$', space: '$O(n)$', why: 'The sort dominates.' },
      { operation: 'one-pass greedy', worst: '$O(n)$', space: '$O(1)$', why: 'Constant state per index.' },
      { operation: 'heap greedy', worst: '$O(n log n)$', space: '$O(n)$', why: 'Each item pushed and popped once.' },
      { operation: 'DP fallback (coins)', worst: '$O(amount · k)$', space: '$O(amount)$', why: 'All amounts, all last coins.' },
    ],
    templates: [
      { id: 'tpl-sort-scan', title: 'Sort by the key the proof needs, then scan', code: `def sort_then_scan(items, key, compatible, take):
    state = None
    for item in sorted(items, key=key):
        if compatible(state, item):
            state = take(state, item)
    return state` },
      { id: 'tpl-stress', title: 'Stress test a greedy', code: `import random

def stress(fast, brute, gen, trials=10000, seed=0):
    rng = random.Random(seed)
    for _ in range(trials):
        case = gen(rng)
        if fast(*case) != brute(*case):
            return case
    return None` },
      { id: 'tpl-regret', title: 'Take now, regret later (drop the worst kept)', code: `import heapq

def max_kept(items):
    """items: (cost, limit). Keep as many as possible with total cost within each kept limit."""
    kept, total = [], 0
    for cost, limit in sorted(items, key=lambda it: it[1]):
        heapq.heappush(kept, -cost)
        total += cost
        if total > limit:
            total += heapq.heappop(kept)
    return len(kept)` },
      { id: 'tpl-merge', title: 'Cheapest merge (Huffman cost)', code: `import heapq

def merge_cost(weights):
    heap = list(weights)
    heapq.heapify(heap)
    cost = 0
    while len(heap) > 1:
        a, b = heapq.heappop(heap), heapq.heappop(heap)
        cost += a + b
        heapq.heappush(heap, a + b)
    return cost` },
    ],
  },

  flashcards: [
    { id: 'fc-greedy', front: 'What is a greedy algorithm?', back: 'Repeated irrevocable choices by a local rule, never revisited.' },
    { id: 'fc-properties', front: 'Two properties for a correct greedy?', back: 'Greedy-choice property (some optimal solution contains the choice) + optimal substructure.' },
    { id: 'fc-ahead', front: 'Greedy stays ahead?', back: 'Induction: after $r$ steps the greedy\'s progress measure is at least any solution\'s.' },
    { id: 'fc-exchange', front: 'Exchange argument?', back: 'Transform an optimal solution into the greedy\'s step by step without making it worse.' },
    { id: 'fc-adjacent', front: 'Adjacent swap proofs?', back: 'Swapping an adjacent inversion never hurts ⇒ the sorted order is optimal (SPT, Smith, EDF).' },
    { id: 'fc-bound', front: 'Lower-bound technique?', back: 'Every solution needs $L$; the greedy uses $L$ (rooms, arrows, candy, stock II).' },
    { id: 'fc-coins', front: 'Coin change counterexamples?', back: '`[1, 3, 4]` at 6; `[1, 7, 10]` at 14; `[1, 5, 10, 20, 25]` at 40. US and euro coins are canonical.' },
    { id: 'fc-knapsack', front: 'Knapsack and greedy?', back: 'Fractional: ratio greedy optimal. 0/1: fails (160 vs 220), use DP.' },
    { id: 'fc-smith', front: 'Minimise Σ wᵢCᵢ?', back: 'Sort by $pᵢ / wᵢ$ ascending (Smith); weights 1 = shortest job first.' },
    { id: 'fc-edf', front: 'Minimise the maximum lateness?', back: 'Earliest deadline first.' },
    { id: 'fc-huffman', front: 'Cheapest merge?', back: 'Join the two smallest with a min-heap; cost $Σ weight · depth$ (Huffman).' },
    { id: 'fc-regret', front: 'Take now, regret later?', back: 'Keep options in a heap and revise: refuel at the largest passed station; drop the longest course.' },
    { id: 'fc-stress', front: 'What does a passing stress test prove?', back: 'Nothing; it only fails to refute. Proofs accept, counterexamples reject.' },
  ],
};
