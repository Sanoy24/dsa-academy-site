// Chapter 70 · Knapsack Problems. Data only (schema v1).
// 0/1 knapsack as a two-index DP (item prefix, capacity), why greedy fails (160 vs 220; fractional
// 240, from Greedy), the one-row version and the direction of the capacity loop (downward for 0/1,
// upward = unbounded; counterexample: one item (3, 2), capacity 4 → 3 vs 6), unbounded and bounded
// (binary splitting [Advanced]), pseudo-polynomial O(nW) with measured growth (n = 50: W = 10³ … 10⁶
// → 0.005 / 0.046 / 0.55 / 5.3 s), the subset-sum family (feasibility / counting / optimizing,
// "at most" vs "exactly" initial values, partition, target sum, last stone weight II), loop nesting
// for combinations vs ordered sequences, reconstruction, several capacities and groups (including
// one choice per bipartite component), and alternatives for large W (value-indexed DP,
// meet in the middle). Python-int bitsets [Advanced] measured: 0.017 s vs 39 s for a list.
// Static diagrams (dp-table visualizer is Stage 4); tables ≤ 8 columns. CPython 3.13.5.

const G = (cells, highlight = []) => ({ kind: 'grid', cells, highlight });
const A = (values, highlight = []) => ({ kind: 'array', values, highlight });

// Items (value/weight) 3/2, 4/3, 5/4, 6/5 and capacity 5. K[i][c], with header row and label column.
const HEAD = ['', 'c=0', 'c=1', 'c=2', 'c=3', 'c=4', 'c=5'];
const KROWS = [
  ['∅', 0, 0, 0, 0, 0, 0],
  ['3/2', 0, 0, 3, 3, 3, 3],
  ['4/3', 0, 0, 3, 4, 4, 7],
  ['5/4', 0, 0, 3, 4, 5, 7],
  ['6/5', 0, 0, 3, 4, 5, 7],
];
const KTABLE = (n = 5, highlight = []) => G([HEAD, ...KROWS.slice(0, n)], highlight);

export default {
  schemaVersion: 1,
  id: 'knapsack',

  // A — objectives
  objectives: [
    'Solve **0/1 knapsack** with the state (first $i$ items, capacity $c$), the skip-or-take transition and a correctness argument, and explain why the best-ratio greedy fails here but is optimal for the fractional version.',
    'Compress the table into **one row** and get the direction right: capacity **downward** for 0/1 (each item at most once), **upward** for unbounded; show with a counterexample what the wrong direction computes.',
    'Handle the variants: **unbounded**, **bounded** (expand copies, binary splitting [Advanced]), several capacities, and **groups** (at most one option per group, such as one side per bipartite component).',
    'Explain why $O(n · W)$ is **pseudo-polynomial**: polynomial in the value $W$ but exponential in the number of digits of $W$ (measured: each extra digit of $W$ multiplied the time by about 10).',
    'Recognize **subset sum, partition, target sum and last stone weight II** as knapsack, and switch between **feasibility, counting and optimizing** by changing the combine operation and the initial values ("at most $W$" vs "exactly $W$").',
    'Choose the loop nesting for counting: items outside = **combinations** (sets), amounts outside = **ordered sequences**.',
    '**Reconstruct** the chosen items from the full table, and know the alternatives when $W$ is huge (value-indexed DP, [Meet in the Middle](#meet-in-the-middle)).',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'dp-2d': 'Two-index states and tables; reading the dependency arrows to choose a loop order; rolling a table into one row and why the update direction matters (left to right in grid DP because the update needs the **new** left neighbour). Here the arrows point to the **previous** row, which reverses the direction.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'A hiker packs for a trip. The rucksack holds 5 kg; the candidates are a stove (2 kg), a tent (3 kg), a camera (4 kg) and a book (5 kg), each with a usefulness score. Grabbing the most useful item first, or the most useful per kilogram, can leave dead space that a different combination would fill. Trying every combination works for four items but not for forty ($2⁴⁰ ≈ 10¹²$). The way out is to ask a smaller question: with only the first few items and a rucksack of any size up to 5 kg, what is the best score? A table of those answers, one row per item and one column per capacity, fills itself from the row above.' },
    { t: 'p', text: 'That is the **knapsack** family, the most reused DP pattern in interviews. The same table answers "can these numbers be split into two equal halves?", "how many ways can signs be assigned to reach a target?" and "what is the lightest stone that can remain?", once you see each as a choice of items under a capacity. This chapter builds the 0/1 table, compresses it to one row (where the loop direction is the whole difference between two problems), and then works through the variants and their traps.' },
    { t: 'predict', prompt: 'One item of weight 2 and value 3, capacity 4. A one-row DP runs `for c in range(2, 5): best[c] = max(best[c], best[c - 2] + 3)` (capacity **upward**). What is `best[4]`?', accept: ['6'], numeric: true, placeholder: 'a number', explain: '**6**, although only one item exists. At $c = 2$ the item is taken (`best[2] = 3`); at $c = 4$ the loop reads `best[2]`, which already includes the item, and takes it **again**. Upward iteration lets an item be reused: it solves the **unbounded** knapsack. For 0/1, iterate capacity downward (the answer is then 3).' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'zero-one', title: 'The 0/1 knapsack table', label: 'essential',
      blocks: [
        { t: 'p', text: '**Problem.** $n$ items, item $i$ with weight $wᵢ$ and value $vᵢ$ (positive integers), and a capacity $W$. Choose a subset of items with total weight at most $W$ and maximum total value. Each item is taken whole or not at all: **0/1**.' },
        { t: 'p', text: '**Greedy fails.** [Greedy Algorithms](#greedy) showed that taking items by value per weight fails: with $W = 50$ and items (value, weight) (60, 10), (100, 20), (120, 30), the ratio greedy takes the first two for 160, while the second and third give 220. If items could be cut (fractional knapsack), the same greedy is optimal: 160 plus two thirds of the third item, 240. The 0/1 constraint is what breaks it: an item that fits partially is worth nothing, so a good early choice can waste capacity. Trying all $2ⁿ$ subsets is correct but measured 2.7 s for $n = 20$ in CPython, and doubles with every item.' },
        { t: 'list', items: [
          '**State.** $K(i, c)$ = best value using only the first $i$ items with capacity $c$. Two indices: how many items have been decided, and how much room is left (or allowed).',
          '**Choice.** Item $i$ (the $i$-th, at index $i − 1$) is either skipped or taken. Skipped: $K(i − 1, c)$. Taken (only if $wᵢ ≤ c$): $vᵢ + K(i − 1, c − wᵢ)$.',
          '**Transition.** $K(i, c) = max(K(i − 1, c), vᵢ + K(i − 1, c − wᵢ))$, the second option only when $wᵢ ≤ c$.',
          '**Base.** $K(0, c) = 0$ for every $c$: no items, no value. **Answer:** $K(n, W)$.',
          '**Order.** Row $i$ reads only row $i − 1$ (at $c$ and at $c − wᵢ$): rows in increasing $i$, columns in any order.',
        ] },
        { t: 'callout', tone: 'proof', title: 'Why the recurrence is right', blocks: [
          { t: 'p', text: '**Decomposition.** Take an optimal subset $S$ for $(i, c)$. If item $i ∉ S$, then $S$ uses only the first $i − 1$ items with capacity $c$, so its value is at most $K(i − 1, c)$. If $i ∈ S$, then $S − {i}$ uses the first $i − 1$ items and weighs at most $c − wᵢ$, so its value is at most $K(i − 1, c − wᵢ)$, and $S$\'s at most $vᵢ + K(i − 1, c − wᵢ)$. **Achievability.** Both options are values of real subsets: an optimal subset for $(i − 1, c)$, or an optimal subset for $(i − 1, c − wᵢ)$ plus item $i$, which weighs at most $c$ and does not contain item $i$ yet (it only uses the first $i − 1$ items). So the maximum of the two is exactly $K(i, c)$. Induction on $i$ finishes the proof.' },
        ] },
        { t: 'figure', diagram: KTABLE(5, [[2, 6], [1, 3]]), caption: 'K(i, c) for items (value/weight) 3/2, 4/3, 5/4, 6/5 and W = 5. K(2, 5) = max(K(1, 5), 4 + K(1, 2)) = max(3, 7) = 7: take 4/3 on top of the best for capacity 2. Rows 3 and 4 cannot beat it.' },
        { t: 'p', text: 'The table has $(n + 1)(W + 1)$ entries and each takes $O(1)$: **$O(n · W)$ time and space**. Listing 1 builds it and recovers the items.' },
      ],
    },
    {
      id: 'one-row', title: 'One row, and the direction of the capacity loop', label: 'essential',
      blocks: [
        { t: 'p', text: 'Row $i$ reads only row $i − 1$, so one array `best` of length $W + 1$ can hold "the current row". For each item, update `best[c] = max(best[c], best[c - w] + v)`. The question is the order of $c$. When `best[c]` is updated, `best[c]` itself still holds row $i − 1$ (it has not been touched in this pass). But `best[c - w]` must also be row $i − 1$, i.e. not yet updated for the current item.' },
        { t: 'list', items: [
          '**Downward** (`for c in range(W, w - 1, -1)`): $c − w < c$ is updated **later** in this pass, so when it is read it still holds row $i − 1$. This is exactly $K(i, c) = max(K(i − 1, c), v + K(i − 1, c − w))$: **0/1**, each item at most once.',
          '**Upward** (`for c in range(w, W + 1)`): $c − w$ was updated **earlier** in this pass, so it may already include the current item. The update becomes $max(K(i − 1, c), v + K(i, c − w))$: after taking the item you may take it again. That is the **unbounded** knapsack recurrence, correct for unbounded and wrong for 0/1.',
        ] },
        { t: 'callout', tone: 'counterexample', title: 'Upward on a 0/1 problem takes an item twice', blocks: [
          { t: 'p', text: 'One item, weight 2, value 3, capacity 4. Upward: `best[2] = 3`, then `best[3] = 3`, then `best[4] = best[2] + 3 = 6`: the single item counted twice. Downward: `best[4] = best[2] + 3 = 3` (`best[2]` is still 0), then `best[3] = 3`, `best[2] = 3`: the correct 3. And the reverse mistake, downward on an unbounded problem, forbids reuse: on the same item with unlimited copies it returns 3 instead of 6. Listing 2 prints all four.' },
        ] },
        { t: 'callout', tone: 'proof', title: 'Invariant of the downward pass', blocks: [
          { t: 'p', text: 'Before processing item $i$, `best[c]` $= K(i − 1, c)$ for every $c$. During the downward pass, when the loop is at $c$: every index $> c$ already holds $K(i, ·)$, and every index $≤ c$ still holds $K(i − 1, ·)$. The update reads `best[c]` and `best[c - w]`, both $≤ c$, so both are row $i − 1$, and it writes $K(i, c)$. Indices $c < w$ are not visited, and indeed $K(i, c) = K(i − 1, c)$ there (the item does not fit). After the pass the invariant holds for $i$.' },
        ] },
        { t: 'p', text: 'One row saves memory, $O(W)$ instead of $O(n · W)$, at the same time cost. It loses the information needed to say **which** items were chosen (see reconstruction). [DP Space Optimization](#dp-space-optimization) generalizes the "which direction preserves the old values" reasoning.' },
      ],
    },
    {
      id: 'variants', title: 'Unbounded and bounded knapsack', label: 'essential',
      blocks: [
        { t: 'p', text: '**Unbounded** (unlimited copies of each item). State $U(c)$ = best value with capacity $c$; the last item added is any $i$ with $wᵢ ≤ c$: $U(c) = max(0, max over i of vᵢ + U(c − wᵢ))$. One index suffices, because no item is ever "used up". The item-by-item one-row loop with capacity **upward** computes the same thing. Rod cutting (coding exercise 1) is the classic example: a rod of length $L$ and a price per piece length; cut to maximize revenue. [1D DP](#dp-1d)\'s coin change is the same pattern with "fewest coins" as the objective.' },
        { t: 'p', text: '**Bounded** (item $i$ has $kᵢ$ copies). The simplest correct method: treat the copies as separate 0/1 items, $O(W · Σ kᵢ)$. [Advanced] **Binary splitting** groups the copies into bundles of 1, 2, 4, …, $2^(p−1)$ and a remainder $r = k − (2^p − 1)$; every count from 0 to $k$ is a sum of a subset of these bundles (binary representation, plus the remainder), and no subset exceeds $k$. So $k$ copies become about $log₂ k$ 0/1 items: $O(W · Σ log kᵢ)$ (coding exercise 2). An $O(n · W)$ method with a monotonic queue over residues modulo $wᵢ$ also exists; it belongs to [Advanced DP](#advanced-dp).' },
        { t: 'table', head: ['variant', 'one-row capacity loop', 'recurrence it implements', 'time'], rows: [
          ['0/1', 'downward', '$max(K(i − 1, c), v + K(i − 1, c − w))$', '$O(n · W)$'],
          ['unbounded', 'upward', '$max(K(i − 1, c), v + K(i, c − w))$', '$O(n · W)$'],
          ['bounded, copies expanded', 'downward per copy', '0/1 on $Σ k$ items', '$O(W · Σ k)$'],
          ['bounded, binary splitting', 'downward per bundle', '0/1 on $Σ ⌈log₂(k + 1)⌉$ bundles', '$O(W · Σ log k)$'],
        ] },
      ],
    },
    {
      id: 'pseudo-polynomial', title: 'Pseudo-polynomial: why O(n · W) is not "polynomial"', label: 'essential',
      blocks: [
        { t: 'p', text: 'An algorithm is **polynomial** if its running time is bounded by a polynomial in the **size of the input**, the number of bits needed to write it down. The knapsack input is $n$ weights, $n$ values and $W$, written in binary (or decimal): $W$ takes only about $log₂ W$ bits. $O(n · W)$ is polynomial in the **value** $W$, which is exponential in its length: $W = 2^b$ for a $b$-bit capacity. Adding one decimal digit to $W$ makes the input one character longer and the table ten times wider. Such algorithms are called **pseudo-polynomial**.' },
        { t: 'p', text: '**Measured** (one-row 0/1 knapsack, $n = 50$ random items, CPython 3.13.5): $W = 10³$: 0.005 s; $10⁴$: 0.046 s; $10⁵$: 0.55 s; $10⁶$: 5.3 s. Each extra digit costs a factor of about 10, while the input grew by one digit. With $W = 10¹⁸$ (a 19-digit number, entirely ordinary in an input file) the table is out of the question.' },
        { t: 'p', text: 'This is not a weakness of the DP: 0/1 knapsack is **NP-hard** (its decision version is NP-complete), so no algorithm polynomial in the input size is known, and one would imply P = NP. The DP is fast exactly when the numbers are small, which is common in practice and in interviews (weights and sums up to about $10⁴$–$10⁵$). Read the constraints: $n · W ≤ 10⁷$ is fine in Python; larger needs another idea.' },
        { t: 'list', items: [
          '**Small values, huge weights:** index by value instead. $M(i, v)$ = minimum weight to reach value exactly $v$ with the first $i$ items; the answer is the largest $v$ with $M(n, v) ≤ W$. Time $O(n · Σ v)$, independent of $W$.',
          '**Few items, huge numbers** ($n ≤ 40$): [Meet in the Middle](#meet-in-the-middle) enumerates the $2^(n/2)$ subsets of each half, sorts one side and combines them by binary search: $O(2^(n/2) · n)$ instead of $2ⁿ$.',
          '**Large everything:** branch and bound or integer programming solvers, or approximation (an FPTAS scales values down and runs the value-indexed DP, giving a $(1 − ε)$-optimal answer in time polynomial in $n$ and $1/ε$) [Advanced].',
        ] },
      ],
    },
    {
      id: 'subset-sum', title: 'The subset-sum family: feasibility, counting, optimizing', label: 'essential',
      blocks: [
        { t: 'p', text: 'Many problems are knapsack in disguise: the "items" are the numbers, the "weight" of a number is the number itself, and the question is about reaching a sum. The table is the same; what changes is how the two options are **combined** and what the empty set is worth.' },
        { t: 'table', head: ['question', 'combine', 'start (capacity 0 / others)', 'example'], rows: [
          ['can some subset sum to exactly $T$?', '`or`', '`True` / `False`', 'subset sum, partition'],
          ['how many subsets sum to exactly $T$?', '`+`', '1 / 0', 'target sum'],
          ['best value with weight **at most** $W$', '`max`', '0 / 0', '0/1 knapsack'],
          ['best value with weight **exactly** $W$', '`max`', '0 / $−∞$', 'fill the bag completely'],
          ['fewest items to reach exactly $T$', '`min` of $1 + …$', '0 / $∞$', 'coin change (unbounded)'],
        ] },
        { t: 'p', text: '**"At most" vs "exactly".** Starting every capacity at 0 means "the empty set is acceptable at any capacity", so `best[c]` is the best value with weight **at most** $c$. Starting only `best[0]` at 0 and the rest at $−∞$ means "only sums reached exactly count", so `best[c]` is for weight **exactly** $c$ ($−∞$ = impossible). Using the wrong one gives answers that are plausible but wrong (pitfalls).' },
        { t: 'list', items: [
          '**Partition equal subset sum.** Split into two parts of equal sum $⇔$ some subset sums to $S/2$ (the rest is the other half). If $S$ is odd: impossible. Feasibility table up to $S/2$ (practice problem 2).',
          '**Target sum.** Put `+` or `−` before each number to reach $T$. If $P$ is the sum of the `+` numbers and $N$ of the `−` numbers, then $P − N = T$ and $P + N = S$, so $P = (S + T)/2$. Count the subsets with sum $(S + T)/2$; zero if $S + T$ is odd or $|T| > S$ (practice problem 3).',
          '**Last stone weight II.** Repeatedly smashing two stones leaves $|Σ ±wᵢ|$ for some signs, and the smallest such value is always achievable, so the answer is $min |S − 2s|$ over subset sums $s$ (practice problem 6, with the proof).',
        ] },
        { t: 'callout', tone: 'warning', title: 'Counting: the loop nesting decides what is counted', blocks: [
          { t: 'p', text: 'For unbounded counting, items **outside** and amounts inside (upward) counts **combinations**: each multiset once, because items are introduced in a fixed order. Amounts **outside** and items inside counts **ordered sequences**: 1 + 2 and 2 + 1 are different. Coins [1, 2], amount 3: items outside gives 2 ({1, 1, 1}, {1, 2}); amounts outside gives 3 (1+1+1, 1+2, 2+1). Coins [1, 2, 5], amount 5: 4 vs 9. [What Dynamic Programming Is](#dp-foundations) solved the ordered version (combination sum IV); the knapsack versions in this chapter count sets.' },
        ] },
        { t: 'callout', tone: 'tip', title: '[Advanced] Subset sum with a Python integer as a bitset', blocks: [
          { t: 'p', text: 'For feasibility, the whole row of booleans is one big integer: bit $s$ is 1 if sum $s$ is reachable. Adding number $x$ is `bits |= bits << x` (every reachable $s$ makes $s + x$ reachable), masked to the capacity. The shift and `or` run in C over machine words. Measured, 1000 random numbers up to 1000, target $S/2 = 246,230$: list of booleans 39 s, integer bitset 0.017 s, same answer. It works only for feasibility (bits cannot count or maximize).' },
          { t: 'code', lang: 'python', code: `def can_partition_bits(nums):
    total = sum(nums)
    if total % 2:
        return False
    half = total // 2
    bits = 1                               # bit 0: the empty sum
    mask = (1 << (half + 1)) - 1
    for x in nums:
        bits = (bits | (bits << x)) & mask
    return bool(bits >> half & 1)

print(can_partition_bits([1, 5, 11, 5]), can_partition_bits([1, 2, 3, 5]))
# True False` },
        ] },
      ],
    },
    {
      id: 'reconstruct', title: 'Which items? Reconstruction', label: 'essential',
      blocks: [
        { t: 'p', text: 'With the full table, walk back from $(n, W)$: if $K(i, c) = K(i − 1, c)$, skipping item $i$ is optimal, so go to $(i − 1, c)$; otherwise item $i$ must have been taken, so record it and go to $(i − 1, c − wᵢ)$. Stop at row 0. $O(n)$ steps. **Why it is right:** each step follows an option that achieves the stored maximum, so by induction the recorded items have total value $K(n, W)$ and weigh at most $W$.' },
        { t: 'figure', diagram: KTABLE(5, [[5, 6], [4, 6], [3, 6], [2, 6], [1, 3]]), caption: 'Walk back from K(4, 5) = 7: rows 4 and 3 equal the row above (skip 6/5 and 5/4); K(2, 5) = 7 ≠ K(1, 5) = 3, so take 4/3 and move to capacity 2; K(1, 2) = 3 ≠ K(0, 2) = 0, take 3/2. Items 3/2 and 4/3.' },
        { t: 'p', text: 'With one row, the old rows are gone. Options: keep a boolean `took[i][c]` per item and capacity (bits, $n · W$ of them, smaller than full values), or rebuild only as needed. If several optimal subsets exist and a specific one is required (lexicographically smallest indices, fewest items), encode the preference in the comparison or the walk order.' },
      ],
    },
    {
      id: 'more-dimensions', title: 'Several capacities, groups and components', label: 'essential',
      blocks: [
        { t: 'p', text: '**Several capacities.** If each item consumes two resources (zeros and ones in "ones and zeroes", people and money), the state gets one index per resource: $K(i, a, b)$, $O(n · A · B)$. In one table of $A × B$, both loops go **downward** for 0/1, for the same reason as before: every read must see the state before the current item (practice problem 4).' },
        { t: 'p', text: '**Groups** (at most one option per group). Items come in groups, and you may take at most one item from each group (one dish per course, one configuration per machine). Process group by group: for each capacity $c$ (downward), consider skipping the group or taking each of its options, all reading the **previous** group\'s row. The trap is looping over options outside the capacity loop: then two options of the same group can both be taken, because the second option reads values the first has already updated. Keep the capacity loop **outside** the option loop, or use two rows.' },
        { t: 'p', text: '**One choice per component.** [Bipartite Graphs](#bipartite) splits each connected component of a conflict graph into two sides $(aₖ, bₖ)$; in "split everyone into two teams with no conflicts inside a team", each component contributes either $aₖ$ or $bₖ$ people to team 1. Which team sizes are possible, or which is closest to half? That is a group knapsack where every group has exactly two options and **must** use one of them:' },
        { t: 'code', lang: 'python', code: `def team_sizes(sides):
    """sides[k] = (a, b): component k puts a or b people in team 1."""
    reachable = {0}
    for a, b in sides:                     # exactly one option per component
        reachable = {s + a for s in reachable} | {s + b for s in reachable}
    return sorted(reachable)

sides = [(2, 1), (3, 0), (1, 2)]           # three components, 9 people
print(team_sizes(sides))
print(min(team_sizes(sides), key=lambda s: abs(9 - 2 * s)))
# [2, 3, 4, 5, 6, 7]
# 4`, caption: 'Each component must choose a side, so the new set is built only from the two options (no "skip"). As a boolean row of length n + 1 this is O(components × n).' },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { viz: 'dp-table', state: { mode: 'knapsack' }, caption: 'The 0/1 knapsack table. Each cell reads two cells of the row above (skip or take); the walk back shows which items were taken.' },
    { diagram: KTABLE(5, [[3, 6]]), caption: '0/1 knapsack table K(i, c) for items 3/2, 4/3, 5/4, 6/5 (value/weight), W = 5; row labels are the item added in that row.' },
    { diagram: A(['0', '0', '3', '3', '6'], [4]), caption: 'Capacity upward for one item 3/2 and W = 4: best[4] = best[2] + 3 = 6 reuses the item. That is the unbounded answer.' },
    { diagram: A(['0', '0', '3', '3', '3'], [4]), caption: 'Capacity downward: best[4] reads best[2] before it is updated, so the item is used at most once: 3.' },
    { diagram: A(['1', '2', '2', '2', '1'], [2]), caption: 'Counting subsets of [1, 1, 2] by sum: ways[s] for s = 0 … 4 after all items. Sum 2 has two subsets, {2} and {1, 1}: equal values at different positions are different items.' },
  ],

  // F — code
  code: [
    {
      id: 'table', title: '0/1 knapsack: full table and reconstruction',
      code: `def knapsack_table(values, weights, W):
    n = len(values)
    K = [[0] * (W + 1) for _ in range(n + 1)]       # row 0: no items
    for i in range(1, n + 1):
        v, w = values[i - 1], weights[i - 1]
        for c in range(W + 1):
            K[i][c] = K[i - 1][c]                    # skip item i
            if w <= c and v + K[i - 1][c - w] > K[i][c]:
                K[i][c] = v + K[i - 1][c - w]        # take item i
    chosen, c = [], W
    for i in range(n, 0, -1):                        # walk back
        if K[i][c] != K[i - 1][c]:
            chosen.append(i - 1)                     # item i (index i - 1) was taken
            c -= weights[i - 1]
    return K[n][W], chosen[::-1]

print(knapsack_table([3, 4, 5, 6], [2, 3, 4, 5], 5))
print(knapsack_table([60, 100, 120], [10, 20, 30], 50))
# (7, [0, 1])
# (220, [1, 2])`,
      walkthrough: [
        { lines: [3, 3], text: 'Row 0 is "no items": value 0 at every capacity. Rows are indexed by how many items have been considered, so item $i$ lives at index $i − 1$ of the input lists.' },
        { lines: [4, 9], text: 'Each entry: skip (copy the row above) or, if it fits, take ($v$ plus the row above at $c − w$), whichever is larger.' },
        { lines: [10, 14], text: 'Reconstruction: if the value differs from the row above, skipping was not optimal, so the item was taken; move left by its weight.' },
        { lines: [17, 19], text: 'The second instance is the greedy counterexample from [Greedy Algorithms](#greedy): 220 with the second and third items.' },
      ],
      tests: [
        { input: 'knapsack_table([10], [5], 4)', expected: '(0, [])' },
        { input: 'knapsack_table([1, 6, 10, 16], [1, 2, 3, 5], 7)', expected: '(22, [1, 3])' },
        { input: 'knapsack_table([], [], 10)', expected: '(0, [])' },
      ],
    },
    {
      id: 'direction', title: 'One row: downward = 0/1, upward = unbounded',
      code: `def zero_one(items, W):
    best = [0] * (W + 1)
    for v, w in items:
        for c in range(W, w - 1, -1):    # downward: best[c - w] is still the old row
            best[c] = max(best[c], best[c - w] + v)
    return best[W]

def unbounded(items, W):
    best = [0] * (W + 1)
    for v, w in items:
        for c in range(w, W + 1):        # upward: best[c - w] may already use this item
            best[c] = max(best[c], best[c - w] + v)
    return best[W]

def zero_one_wrong(items, W):            # 0/1 with the upward loop
    return unbounded(items, W)

def unbounded_wrong(items, W):           # unbounded with the downward loop
    return zero_one(items, W)

item = [(3, 2)]
print(zero_one(item, 4), zero_one_wrong(item, 4))
print(unbounded(item, 4), unbounded_wrong(item, 4))
# 3 6
# 6 3`,
      walkthrough: [
        { lines: [1, 6], text: '0/1: for each item, capacities from high to low. Every read `best[c - w]` happens before that index is updated for the current item.' },
        { lines: [8, 13], text: 'Unbounded: low to high. `best[c - w]` may already include the current item, which is what allows several copies.' },
        { lines: [21, 23], text: 'One item of weight 2 and value 3, capacity 4: the upward loop counts it twice (6), the downward loop refuses a second copy even when copies are unlimited (3).' },
      ],
      tests: [
        { input: 'zero_one([(60, 10), (100, 20), (120, 30)], 50)', expected: '220' },
        { input: 'unbounded([(60, 10), (100, 20), (120, 30)], 50)', expected: '300' },
        { input: 'zero_one([(5, 7)], 3), unbounded([(5, 7)], 3)', expected: '(0, 0)' },
      ],
    },
    {
      id: 'family', title: 'One table, three questions: feasibility, counting, exact-weight optimizing',
      code: `NEG = float('-inf')

def can_reach(nums, T):
    can = [True] + [False] * T
    for x in nums:
        for s in range(T, x - 1, -1):
            can[s] = can[s] or can[s - x]
    return can[T]

def count_subsets(nums, T):
    ways = [1] + [0] * T
    for x in nums:
        for s in range(T, x - 1, -1):
            ways[s] += ways[s - x]
    return ways[T]

def best_exact(items, W):
    best = [0] + [NEG] * W                 # only weight exactly 0 is reachable at first
    for v, w in items:
        for c in range(W, w - 1, -1):
            best[c] = max(best[c], best[c - w] + v)
    return best[W] if best[W] != NEG else None

def best_at_most(items, W):
    best = [0] * (W + 1)                   # the empty set fits in every capacity
    for v, w in items:
        for c in range(W, w - 1, -1):
            best[c] = max(best[c], best[c - w] + v)
    return best[W]

print(can_reach([3, 34, 4, 12, 5, 2], 9), can_reach([3, 34, 4, 12, 5, 2], 30))
print(count_subsets([1, 1, 2], 2), count_subsets([1, 2, 3, 4, 5], 5))
items = [(5, 2), (4, 3)]
print(best_exact(items, 4), best_at_most(items, 4))
# True False
# 2 3
# None 5`,
      walkthrough: [
        { lines: [3, 8], text: 'Feasibility: `or` of skip and take; only sum 0 is reachable before any item.' },
        { lines: [10, 15], text: 'Counting: `+` of skip and take, starting from one way (the empty set) to make 0. Equal numbers at different positions are different subsets: [1, 1, 2] makes 2 in two ways ({2} and {1, 1}) and 5 from 1…5 in three ({5}, {1, 4}, {2, 3}).' },
        { lines: [17, 29], text: 'Same loops, different start. With $−∞$ everywhere except capacity 0, `best[c]` means "exactly $c$"; with 0 everywhere it means "at most $c$". Items (5, 2) and (4, 3), capacity 4: no subset weighs exactly 4 (`None`), but the best within 4 is 5.' },
      ],
      tests: [
        { input: 'can_reach([], 0), count_subsets([], 0)', expected: '(True, 1)' },
        { input: 'count_subsets([2, 2, 2], 4)', expected: '3' },
        { input: 'best_exact([(1, 1), (6, 2), (10, 3)], 5)', expected: '16' },
      ],
    },
    {
      id: 'order-count', title: 'Counting combinations vs ordered sequences',
      code: `def combinations(coins, amount):          # items outside: each multiset once
    ways = [1] + [0] * amount
    for coin in coins:
        for s in range(coin, amount + 1):
            ways[s] += ways[s - coin]
    return ways[amount]

def sequences(coins, amount):             # amounts outside: order matters
    ways = [1] + [0] * amount
    for s in range(1, amount + 1):
        for coin in coins:
            if coin <= s:
                ways[s] += ways[s - coin]
    return ways[amount]

print(combinations([1, 2], 3), sequences([1, 2], 3))
print(combinations([1, 2, 5], 5), sequences([1, 2, 5], 5))
# 2 3
# 4 9`,
      walkthrough: [
        { lines: [1, 6], text: 'Items outside: after processing coin $k$, `ways[s]` counts multisets using only the first $k$ coin types. Each multiset is built in exactly one order (all of coin 1, then coin 2, …), so it is counted once.' },
        { lines: [8, 14], text: 'Amounts outside: `ways[s]` sums over the **last** coin of a sequence, any type, so 1 + 2 and 2 + 1 are counted separately.' },
      ],
      tests: [
        { input: 'combinations([2], 3), sequences([2], 3)', expected: '(0, 0)' },
        { input: 'combinations([3], 0), sequences([3], 0)', expected: '(1, 1)' },
      ],
    },
    {
      id: 'value-indexed', title: 'Huge capacity, small values: index by value',
      code: `def knapsack_by_value(values, weights, W):
    INF = float('inf')
    V = sum(values)
    lightest = [0] + [INF] * V             # lightest[v] = min weight for value exactly v
    for v, w in zip(values, weights):
        for t in range(V, v - 1, -1):      # 0/1: downward again
            lightest[t] = min(lightest[t], lightest[t - v] + w)
    return max(t for t in range(V + 1) if lightest[t] <= W)

print(knapsack_by_value([60, 100, 120], [10**12, 2 * 10**12, 3 * 10**12], 5 * 10**12))
# 220`,
      walkthrough: [
        { lines: [3, 7], text: 'The roles swap: the "capacity" axis is the total value (at most $Σ v$), and the table stores the smallest weight that achieves it. $O(n · Σ v)$, independent of $W$.' },
        { lines: [8, 8], text: 'The answer is the largest value whose lightest weight fits.' },
      ],
      tests: [
        { input: 'knapsack_by_value([3, 4, 5, 6], [2, 3, 4, 5], 5)', expected: '7' },
        { input: 'knapsack_by_value([7], [10], 9)', expected: '0' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: '0/1 knapsack, full table', worst: '$Θ(n · W)$', space: '$Θ(n · W)$', why: '$(n + 1)(W + 1)$ entries, two options each. Needed for reconstruction.' },
      { operation: '0/1 or unbounded, one row', worst: '$Θ(n · W)$', space: '$Θ(W)$', why: 'Same updates; only the current row is stored. Measured $n = 50$: 0.005 / 0.046 / 0.55 / 5.3 s for $W = 10³ … 10⁶$.' },
      { operation: 'brute force over subsets', worst: '$Θ(2ⁿ · n)$', space: '$O(n)$', why: 'Every subset, summed in $O(n)$. Measured 0.1 s at $n = 16$, 2.7 s at $n = 20$.' },
      { operation: 'bounded, binary splitting', worst: '$O(W · Σ log kᵢ)$', space: '$O(W)$', why: '$k$ copies become $⌈log₂(k + 1)⌉$ bundles, each a 0/1 item.' },
      { operation: 'subset sum / partition (bool row)', worst: '$Θ(n · T)$', space: '$Θ(T)$', why: 'One boolean per reachable sum. Measured $n = 1000$, $T = 246,230$: 39 s; as a Python-int bitset 0.017 s (word-parallel shifts in C).' },
      { operation: 'value-indexed knapsack', worst: '$Θ(n · Σ v)$', space: '$Θ(Σ v)$', why: 'Capacity axis replaced by total value; independent of $W$.' },
      { operation: 'two capacities $A, B$', worst: '$Θ(n · A · B)$', space: '$Θ(A · B)$', why: 'One state per (item prefix, a, b), rolled over items.' },
      { operation: 'reconstruction walk', worst: '$O(n)$', space: 'full table, or $n · W$ bits', why: 'One step per item from $(n, W)$ to row 0.' },
    ],
    notes: [
      { t: 'p', text: '**Pseudo-polynomial.** All these bounds contain a numeric value ($W$, $T$, $Σ v$), not just the count $n$. They are fast when the numbers are small; they are exponential in the number of digits. The measured factor of about 10 per extra digit of $W$ is the practical meaning of that sentence.' },
      { t: 'p', text: '**Theory against practice.** The integer-bitset version has the same $O(n · T)$ bound (each shift touches $T/64$ machine words) but a much smaller constant: about 2,300 times faster in the measurement above, because the inner loop runs in C over 64 bits at a time instead of one Python bytecode loop iteration per bit.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Filling the 0/1 table', level: 'beginner',
      problem: [{ t: 'p', text: 'Items (value/weight) 3/2, 4/3, 5/4, 6/5, capacity 5. Fill $K(i, c)$ and find the answer.' }],
      steps: [
        { text: 'Row ∅ is all 0. Row 3/2: capacities 0 and 1 cannot hold it (0); from 2 on, take it (3).', state: KTABLE(2, [[2, 3], [2, 6]]) },
        { text: 'Row 4/3: $c = 3$: $max(3, 4 + K(1, 0)) = 4$. $c = 4$: $max(3, 4 + K(1, 1)) = 4$. $c = 5$: $max(3, 4 + K(1, 2)) = 7$.', state: KTABLE(3, [[3, 4], [3, 5], [3, 6]]) },
        { text: 'Row 5/4: $c = 4$: $max(4, 5 + 0) = 5$. $c = 5$: $max(7, 5 + K(2, 1)) = max(7, 5) = 7$. Row 6/5: $c = 5$: $max(7, 6 + 0) = 7$.', state: KTABLE(5, [[4, 5], [5, 6]]) },
        { text: 'Answer $K(4, 5) = 7$: items 3/2 and 4/3 (weight 5). The best single item (6/5) and the best ratio first (3/2 at 1.5, then 4/3 at 1.33) happen to agree here; the table does not rely on it.' },
      ],
      takeaway: 'Each entry is "skip: the value above" vs "take: v plus the value above, w columns to the left".',
    },
    {
      title: 'Target sum as subset counting', level: 'easy',
      problem: [{ t: 'p', text: '`nums = [1, 1, 1, 1, 1]`, target 3: how many ways to put `+` or `−` before each number to get 3?' }],
      steps: [
        { text: '$S = 5$. The `+` numbers sum to $P$, the `−` numbers to $N$: $P − N = 3$, $P + N = 5$, so $P = 4$.' },
        { text: 'Count subsets (of positions) with sum 4. Start `ways = [1, 0, 0, 0, 0]`. After each 1 (downward): `[1, 1, 0, 0, 0]`, `[1, 2, 1, 0, 0]`, `[1, 3, 3, 1, 0]`, `[1, 4, 6, 4, 1]`, `[1, 5, 10, 10, 5]`.', state: A(['1', '5', '10', '10', '5'], [4]) },
        { text: '`ways[4] = 5`: choose which one of the five 1s gets the minus sign. Answer 5.' },
        { text: 'Checks: $S + T$ must be even and $|T| ≤ S$; otherwise no sign assignment exists and the answer is 0 (for target 2, $P = 3.5$: 0 ways).' },
      ],
      takeaway: 'Rewrite the question until it is "how many subsets reach this sum?", then the counting knapsack answers it.',
    },
    {
      title: 'Why the capacity loop goes down: a trace', level: 'medium',
      problem: [{ t: 'p', text: 'Items (value/weight) 5/2 and 4/3, capacity 5. Run the one-row 0/1 update both downward and upward and compare.' }],
      steps: [
        { text: 'Downward, item 5/2: $c = 5$: $max(0, best[3] + 5) = 5$; $c = 4$: 5; $c = 3$: 5; $c = 2$: 5. Row: `[0, 0, 5, 5, 5, 5]`.', state: A(['0', '0', '5', '5', '5', '5']) },
        { text: 'Downward, item 4/3: $c = 5$: $max(5, best[2] + 4) = 9$; $c = 4$: $max(5, best[1] + 4) = 5$; $c = 3$: $max(5, 0 + 4) = 5$. Row `[0, 0, 5, 5, 5, 9]`: answer 9 (both items).', state: A(['0', '0', '5', '5', '5', '9'], [5]) },
        { text: 'Upward, item 5/2: $c = 2$: 5; $c = 3$: 5; $c = 4$: $best[2] + 5 = 10$ (item 5/2 twice!); $c = 5$: $best[3] + 5 = 10$. Row `[0, 0, 5, 5, 10, 10]`.', state: A(['0', '0', '5', '5', '10', '10'], [4, 5]) },
        { text: 'Upward then gives 10 at capacity 5 (two copies of 5/2 plus nothing), which is not a valid 0/1 answer. Downward is correct: 9.' },
      ],
      takeaway: 'Downward reads only values from before the current item; upward reads values that may already contain it.',
    },
    {
      title: 'Ones and zeroes: two capacities', level: 'hard',
      problem: [{ t: 'p', text: 'Strings `["10", "0001", "111001", "1", "0"]`, at most $m = 5$ zeros and $n = 3$ ones. Largest number of strings to choose?' }],
      steps: [
        { text: 'Each string is an item with two weights (zeros, ones): (1, 1), (3, 1), (2, 4), (0, 1), (1, 0); value 1 each. State $best[z][o]$ = most strings within $z$ zeros and $o$ ones.' },
        { text: 'For each string, loop $z$ from $m$ down to its zeros and $o$ from $n$ down to its ones: `best[z][o] = max(best[z][o], best[z - zs][o - os] + 1)`. Both loops downward: every read is from before this string.' },
        { text: '"111001" needs 4 ones > 3: it never fits. The other four need $1 + 3 + 0 + 1 = 5$ zeros and $1 + 1 + 1 + 0 = 3$ ones: all fit exactly. `best[5][3] = 4`.' },
        { text: 'Answer 4: `"10"`, `"0001"`, `"1"`, `"0"`. Time $O(k · m · n)$ for $k$ strings.' },
      ],
      takeaway: 'Each extra resource is one more capacity index; the 0/1 rule "every loop downward" applies to each.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Capacity loop in the wrong direction', blocks: [
      { t: 'p', text: 'Upward on a 0/1 problem reuses items (one item 3/2, $W = 4$: 6 instead of 3); downward on an unbounded problem forbids reuse (3 instead of 6). Decide "each item at most once?" first, then pick the direction; say it out loud in an interview.' },
    ] },
    { kind: 'mistake', title: '"At most" and "exactly" mixed up', blocks: [
      { t: 'p', text: 'Initializing every capacity to 0 answers "weight at most $c$". If the problem needs exactly $c$ (fill the bag completely, use exactly this many coins), start with 0 at capacity 0 and $−∞$ (or $∞$ for minimization) elsewhere, and report "impossible" when the final entry is still infinite. Items (5, 2) and (4, 3) at capacity 4: "at most" gives 5, "exactly" is impossible.' },
    ] },
    { kind: 'mistake', title: 'Counting with the wrong loop nesting', blocks: [
      { t: 'p', text: 'Amounts outside and items inside counts ordered sequences (coins [1, 2, 5], amount 5: 9); items outside counts sets (4). Most "how many combinations" questions want sets.' },
    ] },
    { kind: 'edge-case', title: 'Target sum: parity, range and zeros', blocks: [
      { t: 'p', text: 'If $S + T$ is odd or $|T| > S$, the answer is 0, and $(S + T)/2$ must not be used as an index (it may be negative or fractional). Zeros are handled correctly by the counting DP: each 0 doubles every count (`ways[s] += ways[s - 0]`, run once per zero), because $+0$ and $−0$ are different assignments.' },
    ] },
    { kind: 'misconception', title: '"O(n · W) is polynomial, so knapsack is easy"', blocks: [
      { t: 'p', text: 'It is polynomial in the value of $W$, exponential in its number of digits. Measured: each extra digit multiplied the time by about 10 (5.3 s at $W = 10⁶$ for 50 items). With $W = 10¹⁸$ use another method (value-indexed DP, meet in the middle).' },
    ] },
    { kind: 'misconception', title: '"Sort by value per weight and take the best"', blocks: [
      { t: 'p', text: 'Optimal for the fractional knapsack only. For 0/1: 160 instead of 220 on (60, 10), (100, 20), (120, 30) with $W = 50$. If an interviewer says items can be split, the greedy is the answer; otherwise it is the DP.' },
    ] },
    { kind: 'mistake', title: 'Group knapsack with the option loop outside', blocks: [
      { t: 'p', text: 'Looping over the options of a group outside the capacity loop lets two options of the same group combine, because the second option reads values already updated by the first. Put the capacity loop outside and all options of the group inside, or compute the group\'s row from a copy of the previous row.' },
    ] },
    { kind: 'interview-pitfall', title: 'Not seeing the knapsack', blocks: [
      { t: 'p', text: 'Signals: choose a subset (each element used at most once, or any number of times) under a total limit, or to hit a target sum; numbers small enough that $n ·$ target fits in memory. Restate the problem as items, weights and capacity before coding (partition: weights = values, capacity = $S/2$).' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'knapsack', note: 'State (item prefix, capacity), skip or take; one row with capacity downward for 0/1, upward for unbounded; the same table answers feasibility, counting and optimizing.' },
    { pattern: 'dp-2d', note: 'The full table is a two-index DP whose rows read only the previous row; reconstruction walks back through it.' },
    { pattern: 'greedy', note: 'Fractional knapsack is greedy by value per weight; 0/1 is not (160 vs 220).' },
    { pattern: 'bit-manipulation', note: 'Subset-sum feasibility as a Python-int bitset: `bits |= bits << x` (2,300× faster than a list in the measurement here).' },
    { pattern: 'dp-1d', note: 'Unbounded knapsack and coin change need only the capacity index: one 1D table filled upward.' },
  ],

  // K — problems
  problems: [
    {
      id: 'knapsack/zero-one', title: '0/1 knapsack', level: 'beginner', patterns: ['knapsack'],
      statement: [{ t: 'p', text: 'Given `values`, `weights` (positive integers) and a capacity `W`, return the maximum total value of a subset of items whose total weight is at most `W`. Each item can be taken at most once. Use $O(W)$ extra space.' }],
      examples: [
        { input: 'values = [60, 100, 120], weights = [10, 20, 30], W = 50', output: '220' },
        { input: 'values = [3, 4, 5, 6], weights = [2, 3, 4, 5], W = 5', output: '7' },
        { input: 'values = [10], weights = [5], W = 4', output: '0' },
      ],
      constraints: ['$0 ≤ n ≤ 100$', '$1 ≤$ `weights[i]` $≤ 10⁴$, $0 ≤ W ≤ 10⁴$ (an item heavier than $W$ never fits)', '$1 ≤$ `values[i]` $≤ 1000$'],
      hints: [
        'Greedy by value per weight fails. Think of the first $i$ items and a capacity $c$.',
        '$K(i, c) = max(K(i − 1, c), vᵢ + K(i − 1, c − wᵢ))$.',
        'One row, capacity downward, so every item is used at most once.',
      ],
      bruteForce: {
        idea: 'Recursively decide take or skip for each item.',
        code: `def knapsack(values, weights, W):
    def go(i, room):
        if i == len(values):
            return 0
        best = go(i + 1, room)                       # skip
        if weights[i] <= room:
            best = max(best, values[i] + go(i + 1, room - weights[i]))
        return best
    return go(0, W)`,
        time: '$O(2ⁿ)$', space: '$O(n)$ stack',
      },
      optimized: {
        idea: 'One-row DP with capacity downward.',
        code: `def knapsack(values, weights, W):
    best = [0] * (W + 1)
    for v, w in zip(values, weights):
        for c in range(W, w - 1, -1):
            best[c] = max(best[c], best[c - w] + v)
    return best[W]`,
        time: '$O(n · W)$', space: '$O(W)$',
      },
      whyItWorks: [
        { t: 'p', text: 'The deep dive proves $K(i, c) = max(K(i − 1, c), vᵢ + K(i − 1, c − wᵢ))$ by decomposition (an optimal subset either omits item $i$ or contains it, and removing it leaves a subset for capacity $c − wᵢ$) and achievability (both options are real subsets). The downward pass keeps the invariant "indices $≤ c$ still hold row $i − 1$", so each update reads the previous row and uses item $i$ at most once. With all capacities starting at 0, `best[c]` is for weight **at most** $c$, which is what the problem asks.' },
      ],
      tests: [
        { input: 'knapsack([60, 100, 120], [10, 20, 30], 50)', expected: '220' },
        { input: 'knapsack([3, 4, 5, 6], [2, 3, 4, 5], 5)', expected: '7' },
        { input: 'knapsack([10], [5], 4)', expected: '0' },
        { input: 'knapsack([], [], 7)', expected: '0' },
        { input: 'knapsack([1, 6, 18, 22, 28], [1, 2, 5, 6, 7], 11)', expected: '40' },
      ],
    },
    {
      id: 'knapsack/partition-equal', title: 'Partition equal subset sum', level: 'easy', patterns: ['knapsack'],
      statement: [{ t: 'p', text: 'Given a list of positive integers, return `True` if it can be split into two groups with equal sums (every number in exactly one group).' }],
      examples: [
        { input: 'nums = [1, 5, 11, 5]', output: 'True', explanation: '[1, 5, 5] and [11].' },
        { input: 'nums = [1, 2, 3, 5]', output: 'False' },
      ],
      constraints: ['$1 ≤ n ≤ 200$', '$1 ≤$ `nums[i]` $≤ 100$'],
      hints: [
        'If one group sums to $S/2$, the other does too. What if $S$ is odd?',
        'Can some subset reach exactly $S/2$? That is a feasibility knapsack.',
        'Boolean row `can[0..S/2]`, start `can[0] = True`, numbers outside, sums downward.',
      ],
      bruteForce: {
        idea: 'Try every subset and check whether it sums to half.',
        code: `from itertools import combinations

def can_partition(nums):
    total = sum(nums)
    if total % 2:
        return False
    return any(sum(c) == total // 2
               for k in range(len(nums) + 1)
               for c in combinations(nums, k))`,
        time: '$O(2ⁿ · n)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Feasibility knapsack up to $S/2$.',
        code: `def can_partition(nums):
    total = sum(nums)
    if total % 2:
        return False
    half = total // 2
    can = [True] + [False] * half
    for x in nums:
        for s in range(half, x - 1, -1):
            if can[s - x]:
                can[s] = True
    return can[half]`,
        time: '$O(n · S)$', space: '$O(S)$',
      },
      whyItWorks: [
        { t: 'p', text: 'A split into two equal groups exists iff some subset sums to $S/2$: the subset is one group and its complement, with sum $S − S/2 = S/2$, the other. If $S$ is odd no integer half exists. **Invariant:** after processing the first $i$ numbers, `can[s]` is `True` iff some subset of them sums to $s$ (base: only the empty sum 0). Number $x$ makes $s$ reachable iff $s$ was already reachable (skip $x$) or $s − x$ was reachable without $x$ (take it); downward order guarantees `can[s - x]` is still the value from before $x$, so $x$ is used at most once.' },
      ],
      tests: [
        { input: 'can_partition([1, 5, 11, 5])', expected: 'True' },
        { input: 'can_partition([1, 2, 3, 5])', expected: 'False' },
        { input: 'can_partition([2])', expected: 'False' },
        { input: 'can_partition([7, 7])', expected: 'True' },
        { input: 'can_partition([3, 3, 3, 4, 5])', expected: 'True' },
        { input: 'can_partition([100, 1, 1, 1])', expected: 'False' },
      ],
    },
    {
      id: 'knapsack/target-sum', title: 'Target sum', level: 'medium', patterns: ['knapsack'],
      statement: [{ t: 'p', text: 'Given non-negative integers `nums` and an integer `target`, put `+` or `−` before every number. Return how many of the $2ⁿ$ sign assignments make the expression equal `target`.' }],
      examples: [
        { input: 'nums = [1, 1, 1, 1, 1], target = 3', output: '5' },
        { input: 'nums = [1], target = 1', output: '1' },
        { input: 'nums = [0, 0, 1], target = 1', output: '4', explanation: 'Each 0 can carry either sign.' },
      ],
      constraints: ['$1 ≤ n ≤ 20$', '$0 ≤$ `nums[i]` $≤ 1000$, $Σ$ `nums` $≤ 1000$', '$−1000 ≤$ `target` $≤ 1000$'],
      hints: [
        'Let $P$ be the sum of the numbers with `+`, $N$ of those with `−`. Two equations: $P − N = target$, $P + N = S$.',
        '$P = (S + target)/2$: count subsets (of positions) summing to $P$.',
        'If $S + target$ is odd or $|target| > S$, the answer is 0. Counting knapsack with `ways[0] = 1`.',
      ],
      bruteForce: {
        idea: 'Recursively try both signs for each number.',
        code: `def find_target_sum_ways(nums, target):
    def go(i, total):
        if i == len(nums):
            return 1 if total == target else 0
        return go(i + 1, total + nums[i]) + go(i + 1, total - nums[i])
    return go(0, 0)`,
        time: '$O(2ⁿ)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Transform to "count subsets with sum $(S + T)/2$" and run the counting knapsack.',
        code: `def find_target_sum_ways(nums, target):
    total = sum(nums)
    if abs(target) > total or (total + target) % 2:
        return 0
    P = (total + target) // 2
    ways = [1] + [0] * P
    for x in nums:
        for s in range(P, x - 1, -1):
            ways[s] += ways[s - x]
    return ways[P]`,
        time: '$O(n · S)$', space: '$O(S)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Bijection.** A sign assignment is determined by the set of positions with `+`. Its value is $P − N = P − (S − P) = 2P − S$, so it equals the target iff $P = (S + T)/2$. Hence the answer is the number of position-subsets with sum $(S + T)/2$, which is 0 unless that is a non-negative integer $≤ S$, i.e. unless $S + T$ is even and $|T| ≤ S$. **Counting:** after the first $i$ numbers, `ways[s]` = number of subsets of those positions with sum $s$ (base: one empty subset with sum 0). A subset either omits number $i$ (counted by the old `ways[s]`) or contains it (old `ways[s - x]`); the cases are disjoint, so they add. Downward order reads old values. For $x = 0$ the loop runs at every $s$ and doubles each count, matching the two signs of a zero.' },
      ],
      tests: [
        { input: 'find_target_sum_ways([1, 1, 1, 1, 1], 3)', expected: '5' },
        { input: 'find_target_sum_ways([1], 1)', expected: '1' },
        { input: 'find_target_sum_ways([0, 0, 1], 1)', expected: '4' },
        { input: 'find_target_sum_ways([1, 2, 3], 7)', expected: '0' },
        { input: 'find_target_sum_ways([1, 2, 3], -2)', expected: '1' },
        { input: 'find_target_sum_ways([1, 2, 3, 4], -2)', expected: '2' },
      ],
    },
    {
      id: 'knapsack/ones-and-zeroes', title: 'Ones and zeroes', level: 'medium', patterns: ['knapsack'],
      statement: [{ t: 'p', text: 'Given binary strings `strs` and integers `m` and `n`, return the size of the largest subset of `strs` that contains at most `m` zeros and at most `n` ones in total.' }],
      examples: [
        { input: 'strs = ["10", "0001", "111001", "1", "0"], m = 5, n = 3', output: '4' },
        { input: 'strs = ["10", "0", "1"], m = 1, n = 1', output: '2' },
      ],
      constraints: ['$1 ≤$ `len(strs)` $≤ 600$', '$1 ≤ m, n ≤ 100$'],
      hints: [
        'Each string is an item with two weights (its zeros and ones) and value 1.',
        'State $best[z][o]$ = largest subset within $z$ zeros and $o$ ones.',
        'For each string, loop $z$ downward and $o$ downward: 0/1 in both dimensions.',
      ],
      bruteForce: {
        idea: 'Take or skip each string recursively, tracking the remaining zeros and ones.',
        code: `def find_max_form(strs, m, n):
    counts = [(s.count('0'), s.count('1')) for s in strs]
    def go(i, zeros, ones):
        if i == len(counts):
            return 0
        best = go(i + 1, zeros, ones)
        z, o = counts[i]
        if z <= zeros and o <= ones:
            best = max(best, 1 + go(i + 1, zeros - z, ones - o))
        return best
    return go(0, m, n)`,
        time: '$O(2^k)$ for $k$ strings', space: '$O(k)$',
      },
      optimized: {
        idea: 'Two-capacity 0/1 knapsack in one $(m + 1) × (n + 1)$ table, both loops downward.',
        code: `def find_max_form(strs, m, n):
    best = [[0] * (n + 1) for _ in range(m + 1)]
    for s in strs:
        z, o = s.count('0'), s.count('1')
        for a in range(m, z - 1, -1):
            for b in range(n, o - 1, -1):
                best[a][b] = max(best[a][b], best[a - z][b - o] + 1)
    return best[m][n]`,
        time: '$O(k · m · n + total length)$', space: '$O(m · n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Same decomposition as 0/1 knapsack with a vector capacity: an optimal subset for (first $i$ strings, $a$, $b$) either omits string $i$ or contains it and is then string $i$ plus an optimal subset for $(i − 1, a − z, b − o)$. **In place:** both loops go from high to low, so when `best[a][b]` is updated, the cell it reads, `best[a - z][b - o]`, has not yet been written for string $i$: if $z ≥ 1$ it lies in a row $a − z < a$ that the outer downward loop reaches later; if $z = 0$ then $o ≥ 1$ (strings are non-empty) and it lies in the same row at a column $b − o < b$ that the inner downward loop reaches later. Hence each string is used at most once. Starting from all zeros gives "at most" semantics.' },
      ],
      tests: [
        { input: 'find_max_form(["10", "0001", "111001", "1", "0"], 5, 3)', expected: '4' },
        { input: 'find_max_form(["10", "0", "1"], 1, 1)', expected: '2' },
        { input: 'find_max_form(["111"], 5, 2)', expected: '0' },
        { input: 'find_max_form(["0", "0", "0", "1"], 2, 0)', expected: '2' },
      ],
    },
    {
      id: 'knapsack/profitable-schemes', title: 'Profitable schemes', level: 'hard', patterns: ['knapsack'],
      statement: [
        { t: 'p', text: 'A gang of `n` members can commit crimes; crime $i$ needs `group[i]` members and yields `profit[i]`. A member can take part in at most one crime. A **scheme** is a subset of crimes using at most `n` members in total with total profit at least `min_profit`. Return the number of schemes modulo $10⁹ + 7$.' },
        { t: 'p', text: 'Explain the state, why the profit dimension can be capped at `min_profit`, and the loop directions.' },
      ],
      examples: [
        { input: 'n = 5, min_profit = 3, group = [2, 2], profit = [2, 3]', output: '2', explanation: '{1} and {0, 1}.' },
        { input: 'n = 10, min_profit = 5, group = [2, 3, 5], profit = [6, 7, 8]', output: '7', explanation: 'Every non-empty subset.' },
      ],
      constraints: ['$1 ≤ n ≤ 100$', '$0 ≤$ `min_profit` $≤ 100$', '$1 ≤$ crimes $≤ 100$', '$1 ≤$ `group[i]` $≤ 100$, $0 ≤$ `profit[i]` $≤ 100$'],
      hints: [
        'Two "capacities": members used (at most $n$) and profit earned (at least `min_profit`). Profit can be large; does its exact value matter beyond `min_profit`?',
        'State `ways[g][p]` = number of subsets using exactly $g$ members whose profit, capped at `min_profit`, is $p$.',
        'For each crime, loop $g$ downward; the new profit index is `min(min_profit, p + profit)`. The answer is the sum of `ways[g][min_profit]` over all $g$.',
      ],
      bruteForce: {
        idea: 'Enumerate every subset of crimes.',
        code: `def profitable_schemes(n, min_profit, group, profit):
    k = len(group)
    count = 0
    for mask in range(1 << k):
        members = sum(group[i] for i in range(k) if mask >> i & 1)
        gain = sum(profit[i] for i in range(k) if mask >> i & 1)
        if members <= n and gain >= min_profit:
            count += 1
    return count % (10**9 + 7)`,
        time: '$O(2^k · k)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'Counting knapsack over (members used, capped profit), crimes outside, members downward.',
        code: `def profitable_schemes(n, min_profit, group, profit):
    MOD = 10**9 + 7
    ways = [[0] * (min_profit + 1) for _ in range(n + 1)]
    ways[0][0] = 1                                   # the empty scheme
    for g, gain in zip(group, profit):
        for used in range(n, g - 1, -1):             # downward: each crime once
            for p in range(min_profit, -1, -1):
                q = min(min_profit, p + gain)
                ways[used][q] = (ways[used][q] + ways[used - g][p]) % MOD
    return sum(ways[used][min_profit] for used in range(n + 1)) % MOD`,
        time: '$O(k · n · P)$ for $P$ = `min_profit`', space: '$O(n · P)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Capping.** The question only distinguishes profits below `min_profit` exactly and "at least `min_profit`"; adding more profit to a subset that already has at least `min_profit` keeps it there. So the state stores $min(profit, P)$, and two subsets with the same members used and the same capped profit have the same set of valid extensions. **Counting:** each subset is counted in exactly one cell (its members used, its capped profit), and adding crime $i$ either leaves it out (old count stays) or puts it in (moves the count from $(g′, p)$ to $(g′ + g, min(P, p + gain))$). **Order:** the member index strictly increases when a crime is added ($g ≥ 1$), so iterating `used` downward means `ways[used - g][·]` is still the value from before this crime, whatever order is used for $p$: each crime is used at most once. The answer sums the cells with capped profit $P$ over all member counts $≤ n$.' },
      ],
      tests: [
        { input: 'profitable_schemes(5, 3, [2, 2], [2, 3])', expected: '2' },
        { input: 'profitable_schemes(10, 5, [2, 3, 5], [6, 7, 8])', expected: '7' },
        { input: 'profitable_schemes(1, 0, [2], [5])', expected: '1' },
        { input: 'profitable_schemes(64, 0, [80, 40], [88, 88])', expected: '2' },
        { input: 'profitable_schemes(3, 2, [1, 1, 1], [1, 1, 1])', expected: '4' },
      ],
    },
    {
      id: 'knapsack/last-stone-ii', title: 'Last stone weight II', level: 'interview', patterns: ['knapsack'],
      statement: [
        { t: 'p', text: 'You have stones with positive weights. Repeatedly pick any two stones $x ≤ y$ and smash them: if $x = y$ both disappear, otherwise only a stone of weight $y − x$ remains. At the end at most one stone is left. Return the smallest possible weight of the last stone (0 if none remains).' },
        { t: 'p', text: 'Prove the reduction you use in both directions.' },
      ],
      examples: [
        { input: 'stones = [2, 7, 4, 1, 8, 1]', output: '1' },
        { input: 'stones = [31, 26, 33, 21, 40]', output: '5' },
      ],
      constraints: ['$1 ≤ n ≤ 30$', '$1 ≤$ `stones[i]` $≤ 100$'],
      hints: [
        'Track each original stone\'s contribution to the final weight. Smashing $y − x$ adds $y$ with one sign and $x$ with the other.',
        'The last stone is $|Σ ±wᵢ|$ for some signs: the difference between two groups. Is every split achievable?',
        'Minimize $|S − 2s|$ over subset sums $s ≤ S/2$: feasibility knapsack up to $S/2$.',
      ],
      bruteForce: {
        idea: 'Search over all smash sequences (state = sorted tuple of stones), memoized.',
        code: `from functools import cache

def last_stone_weight_ii(stones):
    @cache
    def go(state):
        if len(state) <= 1:
            return state[0] if state else 0
        best = float('inf')
        for i in range(len(state)):
            for j in range(i + 1, len(state)):
                rest = list(state[:i] + state[i + 1:j] + state[j + 1:])
                if state[i] != state[j]:
                    rest.append(abs(state[i] - state[j]))
                best = min(best, go(tuple(sorted(rest))))
        return best
    return go(tuple(sorted(stones)))`,
        time: 'exponential in $n$', space: 'exponential',
      },
      optimized: {
        idea: 'Reachable subset sums up to $S/2$; answer $S − 2 · (largest reachable)$.',
        code: `def last_stone_weight_ii(stones):
    total = sum(stones)
    half = total // 2
    can = [True] + [False] * half
    for w in stones:
        for s in range(half, w - 1, -1):
            if can[s - w]:
                can[s] = True
    best = max(s for s in range(half + 1) if can[s])
    return total - 2 * best`,
        time: '$O(n · S)$', space: '$O(S)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Every outcome is a signed sum.** Assign each current stone a formula $Σ ±wᵢ$ over original stones (initially $+wᵢ$). Smashing $x ≤ y$ leaves $y − x$, i.e. the formula of $y$ minus the formula of $x$: still a signed sum in which each original stone appears exactly once (or both vanish when $x = y$, a signed sum equal to 0 that we may keep as a "stone" of weight 0). So the final weight is $|Σ ±wᵢ| = |S − 2s|$ for some subset sum $s$, hence at least $D = min |S − 2s|$.' },
        { t: 'p', text: '**The minimum is achievable.** Take a split $(A, B)$ with $sum(A) − sum(B) = D ≥ 0$ minimal. While both groups are non-empty, smash any $a ∈ A$ with any $b ∈ B$: the result goes to $A$ if $a > b$ and to $B$ if $b > a$ (both vanish if equal); in every case $sum(A) − sum(B)$ stays $D$. When $B$ is empty, $A$ holds stones summing to $D$. If $A$ had two or more stones, moving one stone $y$ from $A$ to $B$ would give a split with difference $|D − 2y|$, which by minimality is $≥ D$, so $y ≥ D$; but $y < D$ since the other stones are positive: contradiction. So $A$ is one stone of weight $D$ (or empty if $D = 0$). The DP finds the largest reachable $s ≤ S/2$, which minimizes $S − 2s = D$.' },
      ],
      tests: [
        { input: 'last_stone_weight_ii([2, 7, 4, 1, 8, 1])', expected: '1' },
        { input: 'last_stone_weight_ii([31, 26, 33, 21, 40])', expected: '5' },
        { input: 'last_stone_weight_ii([5])', expected: '5' },
        { input: 'last_stone_weight_ii([3, 3])', expected: '0' },
        { input: 'last_stone_weight_ii([1, 2])', expected: '1' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'mcq', id: 'kc-direction', prompt: [{ t: 'p', text: 'In the one-row 0/1 knapsack, why must the capacity loop go from $W$ down to $w$?' }], options: [
        { text: 'So that `best[c - w]` still holds the value from before the current item', correct: true, why: 'Smaller indices are updated later in a downward pass, so each read sees the previous row and the item is used at most once.' },
        { text: 'Because larger capacities are more important', correct: false, why: 'Order is about which values have been overwritten, not importance.' },
        { text: 'To avoid an index error at $c < w$', correct: false, why: 'Both directions can be bounded at $w$.' },
        { text: 'It does not matter for 0/1', correct: false, why: 'Upward reuses the item: one item 3/2 at capacity 4 gives 6 instead of 3.' },
      ] },
      { type: 'truefalse', id: 'kc-pseudo', prompt: [{ t: 'p', text: 'The $O(n · W)$ knapsack DP runs in time polynomial in the size of the input.' }], answer: false, why: '$W$ takes about $log₂ W$ bits to write, so $W$ is exponential in the input size. The DP is pseudo-polynomial: measured about 10× slower per extra digit of $W$.' },
      { type: 'mcq', id: 'kc-exact', prompt: [{ t: 'p', text: 'You need the best value with weight **exactly** $W$. How should the row be initialized?' }], options: [
        { text: '`best[0] = 0`, every other entry $−∞$', correct: true, why: 'Only the empty set (weight 0) is reachable at the start; $−∞$ marks weights not reached exactly.' },
        { text: 'Every entry 0', correct: false, why: 'That allows unused capacity: it answers "at most $W$".' },
        { text: 'Every entry $−∞$', correct: false, why: 'Then nothing is ever reachable, not even the empty set.' },
        { text: '`best[W] = 0`, every other entry $−∞$', correct: false, why: 'The base is the empty set, which weighs 0.' },
      ] },
      { type: 'short', id: 'kc-target', prompt: [{ t: 'p', text: 'Target sum with `nums = [1, 2, 3, 4]` and target 2: what subset sum $P$ must the `+` numbers reach?' }], accept: ['6'], why: '$S = 10$, $P = (S + T)/2 = (10 + 2)/2 = 6$.' },
    ],
    mcqs: [
      { type: 'mcq', id: 'mcq-greedy', prompt: [{ t: 'p', text: 'For which problem is "take items in decreasing value per weight" optimal?' }], options: [
        { text: 'Fractional knapsack (items can be cut)', correct: true, why: 'Exchange argument: any capacity spent on a lower-ratio item could be moved to a higher-ratio one without loss.' },
        { text: '0/1 knapsack', correct: false, why: '(60, 10), (100, 20), (120, 30), $W = 50$: greedy 160, optimum 220.' },
        { text: 'Unbounded knapsack', correct: false, why: 'Still integral: the best-ratio item may leave unusable capacity (ratio 3 item of weight 3 vs ratio 2.5 item of weight 2, capacity 4).' },
        { text: 'Subset sum', correct: false, why: 'There is no value; reaching an exact sum is a feasibility question.' },
      ] },
      { type: 'mcq', id: 'mcq-nesting', prompt: [{ t: 'p', text: 'Coins [1, 2, 5], amount 5, unlimited coins. A loop with amounts outside and coins inside returns 9. What does it count?' }], options: [
        { text: 'Ordered sequences of coins (1 + 2 + 2 and 2 + 1 + 2 are different)', correct: true, why: 'Summing over the last coin of a sequence counts orders. Coins outside gives 4 multisets.' },
        { text: 'Multisets of coins', correct: false, why: 'There are only 4: {5}, {1, 2, 2}, {1, 1, 1, 2}, {1, 1, 1, 1, 1}.' },
        { text: 'Subsets of distinct coins', correct: false, why: 'Only {5} uses distinct coins summing to 5, and the loop allows repeats.' },
        { text: 'The fewest coins', correct: false, why: 'Counting with `+`, not minimizing.' },
      ] },
      { type: 'complexity', id: 'cx-bounded', prompt: [{ t: 'p', text: 'Bounded knapsack: $n$ item types, type $i$ has $kᵢ$ copies, capacity $W$, with binary splitting. Time:' }], options: [
        { text: '$O(W · Σ log kᵢ)$', correct: true, why: 'Each type becomes $⌈log₂(kᵢ + 1)⌉$ bundles, each a 0/1 item costing $O(W)$.' },
        { text: '$O(W · Σ kᵢ)$', correct: false, why: 'That is expanding every copy separately.' },
        { text: '$O(n · W)$', correct: false, why: 'Achievable with a monotonic queue over residues, not with binary splitting.' },
        { text: '$O(Π (kᵢ + 1))$', correct: false, why: 'That is enumerating all count combinations.' },
      ] },
      { type: 'trace', id: 'trace-up', prompt: [{ t: 'p', text: 'What does this print?' }], code: `best = [0] * 7
for v, w in [(4, 3), (5, 4)]:
    for c in range(w, 7):
        best[c] = max(best[c], best[c - w] + v)
print(best)`, answer: '[0, 0, 0, 4, 5, 5, 8]', why: 'Upward = unbounded. Item 4/3: best[3] = 4, best[6] = best[3] + 4 = 8 (two copies). Item 5/4: best[4] = 5, best[5] = max(4, best[1] + 5) = 5, best[6] = max(8, best[2] + 5) = 8.' },
      { type: 'mcq', id: 'mcq-big-w', prompt: [{ t: 'p', text: '$n = 100$ items, values up to 100, weights and $W$ up to $10⁹$. Which method fits?' }], options: [
        { text: 'Index by value: minimum weight for each total value, $O(n · Σ v) = O(10⁶)$', correct: true, why: '$Σ v ≤ 10⁴$, independent of the huge weights.' },
        { text: 'The capacity-indexed DP', correct: false, why: '$n · W = 10¹¹$ steps.' },
        { text: 'Meet in the middle', correct: false, why: '$2^(n/2) = 2⁵⁰$ subsets per half: far too many for $n = 100$.' },
        { text: 'Greedy by ratio', correct: false, why: 'Not optimal for 0/1.' },
      ] },
      { type: 'truefalse', id: 'tf-group', prompt: [{ t: 'p', text: 'In a group knapsack (at most one item per group), it is safe to loop over the group\'s items outside and capacity downward inside, as in plain 0/1 knapsack.' }], answer: false, why: 'Then the second item of a group reads values that already include the first item of the same group, so both can be taken. Keep capacity outside and the group\'s items inside (or use a copy of the previous row).' },
    ],
    conceptual: [
      { id: 'con-direction', question: 'Explain, with an invariant, why the one-row 0/1 knapsack iterates capacity downward and the unbounded one upward. Give a counterexample for each wrong direction.',
        modelAnswer: [
          { t: 'p', text: 'One row holds row $i − 1$ before item $i$ is processed. The 0/1 recurrence reads row $i − 1$ at $c$ and $c − w$. In a downward pass, at step $c$ all indices $> c$ hold row $i$ and all indices $≤ c$ still hold row $i − 1$; both reads are at indices $≤ c$, so they read row $i − 1$ and the item is used at most once. In an upward pass, index $c − w$ was already updated for item $i$, so the update computes $max(K(i − 1, c), v + K(i, c − w))$, which is the unbounded recurrence (take the item, and possibly more copies). Counterexamples: one item of weight 2, value 3, capacity 4. 0/1 with upward gives 6 (item twice); unbounded with downward gives 3 (second copy forbidden).' },
        ],
        rubric: ['Invariant: indices ≤ c still old during a downward pass', 'Upward reads the current row: K(i, c − w)', 'Identifies upward = unbounded recurrence', 'Counterexample for both directions'] },
      { id: 'con-pseudo', question: 'What does it mean that the knapsack DP is pseudo-polynomial? Why is that not a flaw that a cleverer DP could fix easily, and what do you do when $W$ is huge?',
        modelAnswer: [
          { t: 'p', text: 'Input size is measured in bits; $W$ needs about $log₂ W$ of them, so $O(n · W)$ is exponential in the length of $W$ (each extra decimal digit multiplies the table width by 10; measured 0.005 s to 5.3 s from $W = 10³$ to $10⁶$ with 50 items). An algorithm polynomial in the input size would solve an NP-hard problem in polynomial time and prove P = NP, so none is known. When $W$ is huge: if the values are small, index the table by value (minimum weight per value, $O(n · Σ v)$); if $n ≤ 40$, meet in the middle ($O(2^(n/2) n)$); otherwise branch and bound, ILP solvers or an approximation scheme.' },
        ],
        rubric: ['Input size in bits; W is exponential in its length', 'Measured or reasoned growth per digit', 'NP-hardness: no polynomial algorithm known', 'Alternatives: value-indexed DP, meet in the middle, approximation'] },
      { id: 'con-family', question: 'Show how one knapsack table answers feasibility, counting and optimization questions. What changes between them, and how do "at most" and "exactly" differ?',
        modelAnswer: [
          { t: 'p', text: 'All three use the state (items considered, capacity or sum) and the same skip-or-take transition. Feasibility combines the options with `or` and starts with only sum 0 true; counting adds them and starts with one way (the empty set) to make 0; optimizing takes `max` (or `min`) and starts with 0 for the empty set. "At most $c$" initializes every capacity to 0 (unused room allowed, the empty set fits everywhere); "exactly $c$" initializes capacity 0 to 0 and every other capacity to $−∞$ (or $∞$ for minimization), which marks sums not reached exactly. Examples: partition (feasibility at $S/2$), target sum (counting at $(S + T)/2$), 0/1 knapsack (max, at most $W$).' },
        ],
        rubric: ['Same state and transition', 'or / + / max with the right identities', 'At most vs exactly initialization', 'A concrete example for each'] },
    ],
    codingExercises: [
      { id: 'ex-rod', prompt: [{ t: 'p', text: 'Write `rod_cutting(prices, L)`: `prices[k - 1]` is the price of a piece of length $k$. Cut a rod of length `L` into pieces (any lengths from 1 to `len(prices)`, any number of each) to maximize the total price. Unbounded knapsack, $O(L · len(prices))$.' }],
        starterCode: `def rod_cutting(prices, L):
    # your code here
    pass`,
        solution: `def rod_cutting(prices, L):
    best = [0] * (L + 1)
    for k, price in enumerate(prices, start=1):     # piece length k
        for c in range(k, L + 1):                   # upward: reuse allowed
            best[c] = max(best[c], best[c - k] + price)
    return best[L]`,
        tests: [
          { input: 'rod_cutting([1, 5, 8, 9, 10, 17, 17, 20], 8)', expected: '22' },
          { input: 'rod_cutting([3, 5, 8, 9, 10, 17, 17, 20], 8)', expected: '24' },
          { input: 'rod_cutting([2], 5)', expected: '10' },
          { input: 'rod_cutting([1, 5], 0)', expected: '0' },
        ] },
      { id: 'ex-bounded', prompt: [{ t: 'p', text: 'Write `bounded_knapsack(items, W)`: `items` is a list of `(value, weight, copies)`. Each type may be taken up to `copies` times. Use binary splitting: bundles of 1, 2, 4, … copies plus a remainder, each treated as a 0/1 item.' }],
        starterCode: `def bounded_knapsack(items, W):
    # your code here
    pass`,
        solution: `def bounded_knapsack(items, W):
    bundles = []
    for v, w, k in items:
        size = 1
        while k > 0:
            take = min(size, k)                     # 1, 2, 4, ..., then the remainder
            bundles.append((v * take, w * take))
            k -= take
            size *= 2
    best = [0] * (W + 1)
    for v, w in bundles:
        for c in range(W, w - 1, -1):               # each bundle once
            best[c] = max(best[c], best[c - w] + v)
    return best[W]`,
        tests: [
          { input: 'bounded_knapsack([(4, 3, 2), (5, 4, 1)], 10)', expected: '13' },
          { input: 'bounded_knapsack([(3, 2, 10)], 7)', expected: '9' },
          { input: 'bounded_knapsack([(10, 5, 0)], 20)', expected: '0' },
          { input: 'bounded_knapsack([(2, 1, 13), (7, 3, 1)], 13)', expected: '27' },
        ] },
      { id: 'ex-items', prompt: [{ t: 'p', text: 'Write `best_items(values, weights, W)`: return `(best_value, indices)` for the 0/1 knapsack, with `indices` sorted. Among optimal subsets, return the one found by walking back from the last item and **skipping whenever skipping is optimal**.' }],
        starterCode: `def best_items(values, weights, W):
    # your code here
    pass`,
        solution: `def best_items(values, weights, W):
    n = len(values)
    K = [[0] * (W + 1) for _ in range(n + 1)]
    for i in range(1, n + 1):
        v, w = values[i - 1], weights[i - 1]
        for c in range(W + 1):
            K[i][c] = K[i - 1][c]
            if w <= c:
                K[i][c] = max(K[i][c], v + K[i - 1][c - w])
    picked, c = [], W
    for i in range(n, 0, -1):
        if K[i][c] != K[i - 1][c]:                  # skipping is not optimal
            picked.append(i - 1)
            c -= weights[i - 1]
    return K[n][W], sorted(picked)`,
        tests: [
          { input: 'best_items([3, 4, 5, 6], [2, 3, 4, 5], 5)', expected: '(7, [0, 1])' },
          { input: 'best_items([5, 5], [3, 3], 3)', expected: '(5, [0])' },
          { input: 'best_items([1, 6, 18, 22, 28], [1, 2, 5, 6, 7], 11)', expected: '(40, [2, 3])' },
          { input: 'best_items([7], [8], 5)', expected: '(0, [])' },
        ] },
    ],
    masteryChallenge: {
      id: 'knapsack/tallest-billboard', title: 'Tallest billboard', level: 'hard', patterns: ['knapsack'],
      statement: [
        { t: 'p', text: 'You have rods of given lengths and want to build two steel supports of **equal** height by welding rods together. Each rod goes into the left support, the right support, or is not used. Return the largest possible height of the supports, or 0 if it cannot be done with positive height.' },
        { t: 'p', text: 'Explain why a table over (left height, right height) is too big, what state replaces it, and prove the transitions.' },
      ],
      examples: [
        { input: 'rods = [1, 2, 3, 6]', output: '6', explanation: '{1, 2, 3} and {6}.' },
        { input: 'rods = [1, 2, 3, 4, 5, 6]', output: '10', explanation: '{2, 3, 5} and {4, 6}.' },
        { input: 'rods = [1, 2]', output: '0' },
      ],
      constraints: ['$1 ≤ n ≤ 20$', '$1 ≤$ `rods[i]` $≤ 1000$', '$Σ$ `rods` $≤ 5000$'],
      hints: [
        'Three choices per rod: $3^20 ≈ 3.5 × 10⁹$. A table over (left, right) has up to $2500²$ cells per rod.',
        'Only the **difference** $d$ = taller − shorter affects which futures make them equal. For each $d$, keep the largest possible shorter height.',
        'Rod $x$: skip; add to the taller ($d + x$, shorter unchanged); add to the shorter (if $x ≤ d$: $d − x$, shorter $+ x$; else the roles swap: $x − d$, new shorter = old taller). Answer: best[0].',
      ],
      bruteForce: {
        idea: 'Try all $3ⁿ$ assignments (left, right, unused).',
        code: `def tallest_billboard(rods):
    best = 0
    def go(i, left, right):
        nonlocal best
        if i == len(rods):
            if left == right:
                best = max(best, left)
            return
        go(i + 1, left, right)
        go(i + 1, left + rods[i], right)
        go(i + 1, left, right + rods[i])
    go(0, 0, 0)
    return best`,
        time: '$O(3ⁿ)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Knapsack over the difference: `best[d]` = largest shorter height with difference $d$; three transitions per rod, all reading the previous row.',
        code: `def tallest_billboard(rods):
    S = sum(rods)
    NEG = float('-inf')
    best = [NEG] * (S + 1)
    best[0] = 0                                    # no rods: both supports 0
    for x in rods:
        new = best[:]                              # option 1: skip x
        for d in range(S + 1):
            if best[d] == NEG:
                continue
            short = best[d]
            if d + x <= S:                         # x on the taller support
                new[d + x] = max(new[d + x], short)
            if x <= d:                             # x on the shorter, still shorter or equal
                new[d - x] = max(new[d - x], short + x)
            else:                                  # x on the shorter, which becomes taller
                new[x - d] = max(new[x - d], short + d)
        best = new
    return best[0]`,
        time: '$O(n · S)$', space: '$O(S)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Why the difference suffices.** Two partial configurations with the same difference $d$ = taller − shorter can be completed by exactly the same choices of the remaining rods (a completion makes the supports equal iff the rods it adds to the shorter side minus those it adds to the taller side equal $d$). The final height is the current shorter height plus what the completion adds to the shorter side, so among configurations with equal $d$ the one with the larger shorter height is always at least as good. Hence the state $d$ with value "largest shorter height" loses nothing; $d ≤ S$, so there are $S + 1$ states instead of $O(S²)$ pairs.' },
        { t: 'p', text: '**Transitions** (taller $t = s + d$, shorter $s$, rod $x$). Unused: $(d, s)$. On the taller: difference $d + x$, shorter still $s$. On the shorter with $x ≤ d$: heights $t$ and $s + x ≤ t$, difference $d − x$, shorter $s + x$. On the shorter with $x > d$: heights $s + x > t$ and $t$, difference $x − d$, and the new shorter is $t = s + d$. These are all the ways to place $x$, and each produces exactly the stated pair, so by induction over rods `best[d]` is the maximum shorter height over all assignments of the processed rods with difference $d$ ($−∞$ if none). **Order:** every transition reads the row before the rod (`best`) and writes a fresh copy (`new`), so each rod is placed at most once, independent of the direction of $d$ (the three moves go both up and down in $d$, which is why a single in-place row cannot be used here). The answer is `best[0]`: equal supports with the largest height; it is 0 if only the empty configuration balances.' },
      ],
      tests: [
        { input: 'tallest_billboard([1, 2, 3, 6])', expected: '6' },
        { input: 'tallest_billboard([1, 2, 3, 4, 5, 6])', expected: '10' },
        { input: 'tallest_billboard([1, 2])', expected: '0' },
        { input: 'tallest_billboard([5, 5])', expected: '5' },
        { input: 'tallest_billboard([3, 4, 3, 3, 2])', expected: '6' },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      '**0/1 knapsack:** $K(i, c) = max(K(i − 1, c), vᵢ + K(i − 1, c − wᵢ))$, $K(0, ·) = 0$; $O(n · W)$ time and space. Greedy by ratio fails (160 vs 220); it is optimal only for fractional (240).',
      '**One row:** capacity **downward** for 0/1 (reads see the previous row), **upward** for unbounded (reads may include the current item). Wrong direction: one item 3/2, $W = 4$: 6 instead of 3, or 3 instead of 6.',
      '**Variants:** unbounded = one index, upward (rod cutting, coin change); bounded = copies as 0/1 items, or binary splitting into $⌈log₂(k + 1)⌉$ bundles [Advanced].',
      '**Pseudo-polynomial:** $O(n · W)$ is exponential in the digits of $W$ (measured $n = 50$: 0.005 s at $W = 10³$, 5.3 s at $10⁶$). Knapsack is NP-hard. Huge $W$: index by value, or meet in the middle for $n ≤ 40$.',
      '**Same table, three questions:** `or` (feasibility), `+` (counting, `ways[0] = 1`), `max`/`min` (optimizing). "At most": start all 0. "Exactly": 0 at capacity 0, $∓∞$ elsewhere.',
      '**Disguises:** partition = reach $S/2$; target sum = count subsets with sum $(S + T)/2$ (0 if odd or $|T| > S$); last stone II = $min |S − 2s|$.',
      '**Counting nesting:** items outside = combinations; amounts outside = ordered sequences ([1, 2, 5] at 5: 4 vs 9).',
      '**Reconstruction:** from the full table, an item was taken iff $K(i, c) ≠ K(i − 1, c)$; one row loses it (keep `took` bits).',
      '**More resources** = more capacity indices, all downward. **Groups:** capacity loop outside the options. One side per bipartite component = group knapsack with two mandatory options.',
      '[Advanced] **Bitset subset sum:** `bits |= bits << x` (measured 0.017 s vs 39 s for a list).',
    ],
    complexity: [
      { operation: '0/1 or unbounded knapsack', worst: '$Θ(n · W)$', space: '$Θ(W)$ one row, $Θ(n · W)$ with reconstruction', why: '$(n + 1)(W + 1)$ states, $O(1)$ each.' },
      { operation: 'bounded (binary splitting)', worst: '$O(W · Σ log kᵢ)$', space: '$Θ(W)$', why: 'Log-many bundles per type.' },
      { operation: 'value-indexed', worst: '$Θ(n · Σ v)$', space: '$Θ(Σ v)$', why: 'Capacity axis replaced by value.' },
    ],
    templates: [
      { id: 'tpl-01', title: '0/1 knapsack, one row', code: `def knapsack_01(items, W):
    best = [0] * (W + 1)                   # "at most" semantics
    for v, w in items:
        for c in range(W, w - 1, -1):      # downward: each item once
            best[c] = max(best[c], best[c - w] + v)
    return best[W]

print(knapsack_01([(60, 10), (100, 20), (120, 30)], 50))
# 220` },
      { id: 'tpl-unbounded', title: 'Unbounded knapsack, one row', code: `def knapsack_unbounded(items, W):
    best = [0] * (W + 1)
    for v, w in items:
        for c in range(w, W + 1):          # upward: reuse allowed
            best[c] = max(best[c], best[c - w] + v)
    return best[W]

print(knapsack_unbounded([(60, 10), (100, 20), (120, 30)], 50))
# 300` },
      { id: 'tpl-count', title: 'Count subsets with sum exactly T', code: `def count_subsets(nums, T):
    ways = [1] + [0] * T                   # one way to make 0: the empty set
    for x in nums:
        for s in range(T, x - 1, -1):
            ways[s] += ways[s - x]
    return ways[T]

print(count_subsets([1, 1, 1, 1, 1], 4))
# 5` },
    ],
  },

  flashcards: [
    { id: 'fc-rec', front: '0/1 knapsack recurrence?', back: 'K(i, c) = max(K(i − 1, c), vᵢ + K(i − 1, c − wᵢ)); K(0, c) = 0.' },
    { id: 'fc-down', front: 'One-row 0/1 knapsack: capacity direction?', back: 'Downward, so best[c − w] is still the value before the current item.' },
    { id: 'fc-up', front: 'What does the upward loop compute?', back: 'The unbounded knapsack: an item can be taken again (one item 3/2, W = 4 → 6).' },
    { id: 'fc-greedy', front: 'When is the value-per-weight greedy optimal?', back: 'Fractional knapsack only. 0/1: 160 vs 220 on (60,10), (100,20), (120,30), W = 50.' },
    { id: 'fc-pseudo', front: 'Why is O(nW) pseudo-polynomial?', back: 'W is exponential in its number of bits; ~10× time per extra decimal digit of W.' },
    { id: 'fc-exact', front: '"Exactly W" vs "at most W" initialization?', back: 'Exactly: best[0] = 0, others −∞. At most: all 0.' },
    { id: 'fc-partition', front: 'Partition equal subset sum as knapsack?', back: 'S even and some subset reaches S/2 (feasibility, downward).' },
    { id: 'fc-target', front: 'Target sum transformation?', back: 'Count subsets with sum (S + T)/2; 0 if S + T odd or |T| > S.' },
    { id: 'fc-stone', front: 'Last stone weight II?', back: 'min |S − 2s| over subset sums s; every signed split is achievable by smashing.' },
    { id: 'fc-nesting', front: 'Combinations vs ordered sequences when counting?', back: 'Items outside → combinations; amounts outside → sequences ([1,2,5] at 5: 4 vs 9).' },
    { id: 'fc-bounded', front: 'Bounded knapsack fast method?', back: 'Binary splitting into bundles 1, 2, 4, …, remainder: O(W Σ log k).' },
    { id: 'fc-reconstruct', front: 'How to recover the chosen items?', back: 'Full table: item i taken iff K(i, c) ≠ K(i − 1, c); then c −= wᵢ.' },
    { id: 'fc-bigw', front: 'W too large for the table?', back: 'Index by value (min weight per value, O(n Σv)) or meet in the middle for n ≤ 40.' },
  ],
};
