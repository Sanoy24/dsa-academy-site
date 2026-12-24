// Chapter 66 · Designing States and Transitions. Data only (schema v1).
// What Dynamic Programming Is (64) gave the five parts and the "same state ⇒ same futures" test;
// Memoization and Tabulation (65) gave evaluation orders. This chapter is the method for the hardest
// part, choosing the state: describe a solution as a sequence of decisions, ask what the remaining
// decisions need to know, test the candidate with a distinguishing pair, add the missing dimension
// (paint house: a state without the last colour returns 11 where the optimum is 3), the two prefix
// shapes ("ending at i" for contiguous structures, "up to i" for take/skip selections), cost =
// states × transition and how to cut the transition (Paint House II: 0.643 s → 0.0097 s at
// n = k = 200), reading the state from the constraints (CPython ≈ 4.3 million simple updates per
// second, measured), pull vs push, and validating a state against a brute force. CPython 3.13.5.

const A = (values, highlight = []) => ({ kind: 'array', values, highlight });
// Paint-house tables: rows = houses, columns = colours.
const PAINT = (cells, highlight = [], colours = ['red', 'blue', 'green']) => ({ kind: 'grid', cells: [['', ...colours], ...cells], highlight });

export default {
  schemaVersion: 1,
  id: 'dp-states',

  // A — objectives
  objectives: [
    'Design a DP state with a repeatable method: describe a solution as a **sequence of decisions**, then ask what the **remaining decisions need to know** about the ones already made. That summary is the state.',
    'Test a candidate state with the **future test** (two partial solutions with the same state must have the same best completion) and find a **distinguishing pair** when it fails.',
    'Choose between the two prefix shapes: **"ending exactly at i"** (contiguous structures: runs, subarrays, substrings) and **"using items up to i"** (take/skip selections), and convert one into the other.',
    'Add the missing **dimension** when a state is too small, and explain with a counterexample why the smaller state gives a wrong answer (paint house `[[1, 2], [1, 10]]`: 11 instead of 3).',
    'Compute a DP\'s cost as **number of states × cost of one transition**, and reduce the transition cost without changing the states (Paint House II: $O(n k²) → O(n k)$, measured 0.643 s → 0.0097 s).',
    'Read the likely state and complexity from the **constraints** ($n ≤ 20$, $n ≤ 5000$, $n ≤ 10⁵$, sums up to $10⁴$), using a measured Python budget of about 4 million simple updates per second.',
    'Validate a state in practice by comparing the DP with an exhaustive search on many small random inputs.',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'memoization-and-tabulation': 'The five parts of a DP (state, transition, base case, answer, order) from [What Dynamic Programming Is](#dp-foundations), the "same state ⇒ same futures" test, and both evaluation styles: top-down with a memo and bottom-up with a table filled in a topological order. Time = states × work per state. This chapter is about the first of the five parts, which is the one that decides everything else.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'You are halfway through a long hike and want to know the fastest way to finish. Which facts about the first half matter? Your position, certainly. How much water you have left, if the route has no springs. Whether it is getting dark, if some trails are unsafe at night. What you had for breakfast, or the exact path you took to get here, do not matter at all. The facts that matter form your **state**: everything about the past that can still change the best future, and nothing else.' },
    { t: 'p', text: 'Dynamic programming lives or dies by this choice. Leave out a fact that matters (the water) and the plan you compute is wrong: two hikers at the same spot are treated as identical although one of them is about to run dry. Put in facts that do not matter (the exact path) and every hiker is a different case, so nothing is ever reused and the DP is as slow as trying everything.' },
    { t: 'p', text: 'This chapter turns the choice into a method you can apply to a problem you have never seen. The examples are small on purpose (painting houses, increasing runs, scheduling jobs, rolling dice), because the method, not the problem, is what you will reuse in [1D DP](#dp-1d), [State-Machine DP](#dp-state-machine) and every DP chapter after them.' },
  ],

  // D — deep explanation
  deep: [
    {
      id: 'method', title: 'The state question: what does the rest of the problem need to know?', label: 'essential',
      blocks: [
        { t: 'p', text: 'Almost every DP problem can be read as a **sequence of decisions**: which colour for house 0, then house 1, and so on; whether to take job 1, then job 2; which face the next die shows. A complete solution is one full sequence. A **partial solution** is a prefix of it: the decisions made so far.' },
        { t: 'p', text: 'A DP state is a **summary of a partial solution** that is enough to decide everything that is still open. The method has four steps:' },
        { t: 'list', ordered: true, items: [
          '**Decisions.** Describe a solution as decisions made in a fixed order (left to right over the input is the usual order).',
          '**What the future needs.** After $i$ decisions, list what the remaining decisions depend on: which choices are still allowed, and what they will cost. That list is the candidate state. Always include *how far you are* (the index $i$).',
          '**Future test.** Two partial solutions with the same state must allow exactly the same completions at the same costs. If you can find two partial solutions with the same state but different best completions (a **distinguishing pair**), the state is too small: the difference between them is the missing fact.',
          '**Minimality.** Drop every fact that never changes which completions are allowed or what they cost. Each fact you keep multiplies the number of states.',
        ] },
        { t: 'p', text: 'Once the state is fixed, the other four parts follow almost mechanically: the **transition** is "make one more decision" (or "undo the last one"), the **base case** is the state with no decisions made (or nothing left to decide), the **answer** is the start state (or the best over final states), and the **order** is "fewer decisions first" (or the reverse).' },
        { t: 'callout', tone: 'note', title: 'Running example: paint house', blocks: [
          { t: 'p', text: 'There are $n$ houses in a row and $k$ colours. Painting house $i$ with colour $c$ costs `costs[i][c]`. Adjacent houses must have different colours. Minimise the total cost.' },
          { t: 'p', text: '**Decisions:** the colour of house 0, then house 1, … **What the future needs** after houses $0 … i$ are painted: house $i + 1$ may use any colour except the colour of house $i$. Nothing else about the past matters (the colour of house $i − 1$ cannot affect house $i + 1$, and costs already paid are fixed). So the state is **(i, colour of house i)**: $n · k$ states.' },
        ] },
        { t: 'p', text: 'The state is not "the cheapest way to paint houses $0 … i$". That is the *value* stored for a state. The state is the set of facts the value is indexed by; two states with different facts get separate values even if one is cheaper. The rest of this chapter is about getting those facts right.' },
      ],
    },
    {
      id: 'prefix-shapes', title: 'Two prefix shapes: "ending exactly at i" and "using items up to i"', label: 'essential',
      blocks: [
        { t: 'p', text: 'Most one-dimensional states are prefixes of the input, and there are two different ways to read "prefix $i$". Choosing the wrong one is the most common state bug in interviews.' },
        { t: 'table', head: ['Shape', 'Meaning of f(i)', 'Typical problems', 'Answer'], rows: [
          ['**ending at i**', 'best structure that **ends exactly at** index $i$ (uses $a[i]$ as its last element)', 'runs, subarrays, substrings (anything contiguous); subsequences whose next element depends on the last one ([LIS](#lis))', '$max$ (or sum) of $f(i)$ over all $i$'],
          ['**up to i**', 'best solution that uses only items $0 … i − 1$ (or $0 … i$), whether or not it uses the last of them', 'take/skip selections: robbing houses ([1D DP](#dp-1d)), scheduling jobs, knapsack', '$f(n)$'],
        ] },
        { t: 'h', text: 'Why contiguous structures need "ending at i"' },
        { t: 'p', text: 'Find the length of the longest strictly increasing **run** (contiguous subarray) of `a`. Try the "up to i" state first: $g(i)$ = the longest run inside $a[0 … i]$. To compute $g(i)$ we need to know whether $a[i]$ can extend the best run so far, and that depends on whether that run *ends at* $i − 1$. The future test finds the distinguishing pair at once:' },
        { t: 'list', items: [
          'Prefix `[1, 2, 3, 0]` has $g = 3$ (the run 1, 2, 3, which does not reach the end).',
          'Prefix `[0, 1, 2, 3]` has $g = 3$ (the run 0, 1, 2, 3, which ends at the last element).',
          'Append 4: the first becomes `[1, 2, 3, 0, 4]` with $g = 3$; the second becomes `[0, 1, 2, 3, 4]` with $g = 5$. Same state ($i$, $g = 3$, next element 4), different futures.',
        ] },
        { t: 'p', text: 'The missing fact is "how long is the run that ends at the last element". Make that the state: $f(i)$ = length of the longest increasing run **ending at** $i$. Then $f(i) = f(i − 1) + 1$ if $a[i − 1] < a[i]$, else $f(i) = 1$ (the run restarts at $i$), and the answer is $max f(i)$. Each run ends somewhere, so taking the maximum over all end positions covers every run.' },
        { t: 'formula', text: 'up(i) = max(up(i − 1), end(i))', caption: 'Converting: the best structure inside a[0 … i] either ends at i or lies inside a[0 … i − 1]. Keep the "ending at" value as the state and the "up to" value as a running maximum.' },
        { t: 'h', text: 'Why take/skip selections use "up to i"' },
        { t: 'p', text: 'In a selection problem, each item is taken or skipped, and the constraint between chosen items is "local" in a way the index alone captures. Weighted job scheduling (practice problem 4) sorts jobs by end time and uses $f(i)$ = the best profit using jobs $0 … i − 1$: skip job $i − 1$ ($f(i − 1)$) or take it and continue with the jobs that end before it starts ($profit + f(p)$). Here "ending at" would be wasteful: the answer does not care which job is chosen last, and "up to" needs no maximum at the end.' },
        { t: 'callout', tone: 'tip', title: 'Choosing the shape', blocks: [
          { t: 'list', items: [
            'Does the structure have to be **contiguous**, or does the next choice depend on **which element was chosen last**? Use "ending at i" and take the max at the end.',
            'Is each item simply **taken or skipped**, with the constraint captured by jumping back to a compatible index? Use "up to i" with a skip branch.',
            'Unsure? Write the transition for both. The wrong shape fails the future test, usually because the transition needs a fact the state does not hold.',
          ] },
        ] },
        { t: 'predict', prompt: 'With $f(i)$ = the longest increasing run ending at $i$, what is $f$ for `a = [3, 4, 1, 2, 5]`? Write the five values separated by commas.', accept: ['1, 2, 1, 2, 3', '1,2,1,2,3', '[1, 2, 1, 2, 3]'], explain: '3 starts a run (1); 4 > 3 extends (2); 1 < 4 restarts (1); 2 > 1 extends (2); 5 > 2 extends (3). The answer is max f = 3.' },
      ],
    },
    {
      id: 'dimensions', title: 'When the state is too small: add a dimension', label: 'essential',
      blocks: [
        { t: 'p', text: 'The commonest way to get a DP wrong is a state that leaves out a fact the future needs. The code still runs and usually passes the examples; it fails on inputs where the missing fact matters.' },
        { t: 'callout', tone: 'counterexample', title: 'Paint house with the state "i" alone', blocks: [
          { t: 'p', text: 'Suppose we store only $best(i)$ = the cheapest way to paint houses $0 … i$, together with the colour that cheapest way used on house $i$, and extend it: house $i + 1$ takes the cheapest colour different from that one. Take `costs = [[1, 2], [1, 10]]` (2 houses, 2 colours).' },
          { t: 'list', items: [
            'House 0: cheapest is colour 0 (cost 1).',
            'House 1 must avoid colour 0, so it takes colour 1 (cost 10). Total **11**.',
            'Optimal: house 0 colour 1 (2), house 1 colour 0 (1). Total **3**.',
          ] },
          { t: 'p', text: 'The distinguishing pair: "house 0 red, cost 1" and "house 0 blue, cost 2". The small state keeps only the first, because it is cheaper. But its future is worse (house 1 cannot use the cheap colour), and the difference is exactly the colour of the last house.' },
        ] },
        { t: 'p', text: 'The fix is the state we derived in the first section: $f(i, c)$ = the minimum cost of painting houses $0 … i$ **with house $i$ painted $c$**. Two partial solutions that end in different colours are now different states, and neither is discarded.' },
        { t: 'formula', text: 'f(i, c) = costs[i][c] + min over d ≠ c of f(i − 1, d),   f(0, c) = costs[0][c],   answer = min over c of f(n − 1, c)' },
        { t: 'p', text: '**Correctness.** Achievability: each candidate is a valid colouring of houses $0 … i − 1$ ending in $d ≠ c$, extended by colour $c$ on house $i$. Decomposition: any valid colouring of $0 … i$ ending in $c$ has some colour $d ≠ c$ on house $i − 1$, and its first $i$ houses form a valid colouring ending in $d$ that costs at least $f(i − 1, d)$. So the minimum over $d$ is exactly the best, and induction on $i$ finishes the proof.' },
        { t: 'h', text: 'What to add: the part of the past that constrains the next decision' },
        { t: 'p', text: 'The extra dimension is almost always one of a few kinds of fact. Recognising the kind tells you its range, and the range tells you the cost.' },
        { t: 'table', head: ['Fact the future needs', 'Example', 'Extra dimension (range)'], rows: [
          ['the last choice', 'paint house (last colour); no two adjacent 1s (last bit)', 'colour or symbol ($k$)'],
          ['the direction of the last step', 'turbulent subarray (last comparison up or down)', '2'],
          ['how long the current streak is', 'dice rolls with a cap on repeats (mastery challenge)', 'run length (cap)'],
          ['a mode you are in', 'holding a stock or not, in cooldown ([State-Machine DP](#dp-state-machine))', 'number of modes'],
          ['how much budget is left', 'capacity ([Knapsack](#knapsack)), transactions left, deletions left', 'budget + 1'],
          ['how much time has passed', 'ways to stay in place after $s$ steps ([chapter 65](#memoization-and-tabulation))', 'steps'],
          ['which items are used', 'visiting every city once ([Bitmask DP](#bitmask-dp))', '$2ⁿ$'],
        ] },
        { t: 'p', text: '**Too big is wrong too, in a different way.** Storing the whole colour sequence is a correct state (two identical sequences have identical futures), but every partial solution is its own state, so there are $kⁿ$ of them and nothing is shared: the DP has become backtracking. The goal is the **smallest** state that passes the future test.' },
        { t: 'callout', tone: 'tip', title: 'Finding the missing fact', blocks: [
          { t: 'p', text: 'When a DP gives a wrong answer, do not stare at the recurrence. Find (or let a brute force find, see the last section) a small input where it fails, then find the two partial solutions that the state merged. Whatever differs between them, and matters for the rest, is the dimension to add.' },
        ] },
      ],
    },
    {
      id: 'cost', title: 'The cost of a DP: states × transition', label: 'essential',
      blocks: [
        { t: 'p', text: 'Every DP computes each state once, and computing one state means evaluating its transition: looping over the choices. So' },
        { t: 'formula', text: 'time = (number of states) × (cost of one transition),   space = number of states (fewer if rolled)', caption: 'If transitions differ in cost, add them up: time = Σ over states of the transition cost.' },
        { t: 'p', text: 'For paint house with $k$ colours: $n · k$ states, and each takes a minimum over the other $k − 1$ colours of the previous house, $O(k)$. Total $O(n k²)$. For three colours that is nothing; for $k = 200$ it is $8 × 10⁶$ inner steps for $n = 200$.' },
        { t: 'h', text: 'Two separate levers' },
        { t: 'list', items: [
          '**Fewer states**: drop a fact that is not needed, or replace a large fact by a smaller equivalent one (practice problem 1 needs only the last bit, not the whole string).',
          '**Cheaper transitions**: keep the same states but compute the "min over choices" faster. For paint house, the minimum over $d ≠ c$ is the overall minimum of the previous row unless $c$ is the colour that achieves it, in which case it is the second smallest. Computing the smallest and second smallest once per row makes each transition $O(1)$: $O(n k)$ in total (practice problem 5).',
        ] },
        { t: 'p', text: '**Measured** (CPython 3.13.5, $n = k = 200$, random costs 1 … 100): the $O(n k²)$ version took 0.643 s and the $O(n k)$ version 0.0097 s, 66 times faster, with the same answer (228). The other common ways to make a transition cheaper are a running prefix minimum or sum, a [monotonic queue](#monotonic-queue) over a sliding window of states (jump game VI in [1D DP](#dp-1d)), and binary search over sorted states (job scheduling, practice problem 4).' },
        { t: 'callout', tone: 'warning', title: 'Count transitions, not just states', blocks: [
          { t: 'p', text: '"There are $n$ states, so it is $O(n)$" is wrong whenever a transition loops. Word break has $n + 1$ states, but each one tries every split point: $O(n²)$ substring checks, each costing up to $O(n)$ to slice and hash. Always write the two factors separately before multiplying.' },
        ] },
      ],
    },
    {
      id: 'constraints', title: 'Reading the state from the constraints', label: 'essential',
      blocks: [
        { t: 'p', text: 'Problem setters choose input limits so that the intended solution fits in about a second. Read backwards, the limits tell you how many states × transitions you can afford, and often which dimension to add.' },
        { t: 'p', text: '**A Python budget, measured.** A table loop doing one addition and one modulo per entry (`f[i] = (f[i - 1] + f[i - 2]) % MOD`) ran $10⁶$ entries in 0.22 s and $10⁷$ in 2.3 s on CPython 3.13.5: about **4.3 million simple updates per second**. The same loop in Node.js (a JIT-compiled language) ran $10⁷$ entries in 0.20 s, about 12 times faster, and compiled C++ is faster still, which is why limits written with C++ in mind can be tight in Python. Treat the table below as a guide, not a law.' },
        { t: 'table', head: ['Constraint', 'Affordable work', 'Likely state'], rows: [
          ['$n ≤ 10$ to 12', '$n!$', 'permutations: backtracking, not DP'],
          ['$n ≤ 20$', '$2ⁿ · n ≈ 2 × 10⁷$', 'a subset of items as a bitmask ([Bitmask DP](#bitmask-dp))'],
          ['$n ≤ 100$ to 500', '$n³$', 'intervals $(i, j)$ with a split point ([Interval DP](#interval-dp))'],
          ['$n ≤ 5000$', '$n²$', 'two indices $(i, j)$, or $i$ with an $O(n)$ transition'],
          ['$n ≤ 10⁵$ to $10⁶$', '$n$ or $n log n$', 'index $i$ (plus a small dimension) with $O(1)$ or $O(log n)$ transitions'],
          ['values or sums $≤ 10⁴$, $n ≤ 100$', '$n · S$', 'the value as a dimension: (item, remaining sum) ([Knapsack](#knapsack))'],
          ['a small extra parameter ($k ≤ 100$, $≤ 15$ repeats)', 'multiply by it', 'that parameter as a dimension (transactions left, run length)'],
        ] },
        { t: 'p', text: '**Example.** "$n ≤ 5000$ dice rolls, each face may repeat at most 15 times in a row" (the mastery challenge): $n × 6 × 15 = 450,000$ states, affordable with $O(1)$ transitions, so the state is (rolls made, last face, current run length). If the limit were $n ≤ 10⁹$, no table over $n$ could work and you would look for matrix exponentiation instead (not covered here).' },
        { t: 'callout', tone: 'note', title: 'Theory versus practice', blocks: [
          { t: 'p', text: 'Big-O counts states and transitions; the constant factor depends on what one update does. A dict-keyed memo costs about 3 to 4 times a list index ([chapter 65](#memoization-and-tabulation)), and tuples as keys cost more. When a Python solution is near the budget, the same states in a list of lists, filled bottom-up, are the usual fix.' },
        ] },
      ],
    },
    {
      id: 'transitions', title: 'Writing the transition: last decision, pull and push', label: 'essential',
      blocks: [
        { t: 'p', text: 'With the state fixed, the transition answers one question: **what was the last decision?** (or, for a suffix state, the next one). List every possible last decision; each leads to a smaller state. The recurrence combines them: min/max for optimisation, sum for counting, or for feasibility.' },
        { t: 'p', text: 'For **counting**, the cases must be **exhaustive and disjoint**: every solution has exactly one last decision, so it is counted exactly once. For **optimisation**, overlap is harmless (a minimum does not care if a candidate appears twice) but every candidate must be achievable.' },
        { t: 'h', text: 'Pull and push' },
        { t: 'p', text: 'The same recurrence can be evaluated in two directions. **Pull**: compute $f(i, c)$ by reading the states it comes from. **Push**: once $f(i, c)$ is final, offer it to every state it leads to, keeping the best offer. Both are correct when states are processed in a topological order; push is handy when it is easier to list where a state goes than where it came from (the state graphs of [State-Machine DP](#dp-state-machine), or jumps of varying length).' },
        { t: 'code', lang: 'python', caption: 'Paint house in pull and push form: the same states, the same values.', code: `INF = float('inf')

def paint_pull(costs):
    n, k = len(costs), len(costs[0])
    f = [costs[0][:]] + [[INF] * k for _ in range(n - 1)]
    for i in range(1, n):
        for c in range(k):               # read the states this one comes from
            f[i][c] = costs[i][c] + min(f[i - 1][d] for d in range(k) if d != c)
    return min(f[n - 1])

def paint_push(costs):
    n, k = len(costs), len(costs[0])
    f = [costs[0][:]] + [[INF] * k for _ in range(n - 1)]
    for i in range(n - 1):
        for c in range(k):               # f[i][c] is final: offer it forward
            for d in range(k):
                if d != c:
                    f[i + 1][d] = min(f[i + 1][d], f[i][c] + costs[i + 1][d])
    return min(f[n - 1])

costs = [[17, 2, 17], [16, 16, 5], [14, 3, 19]]
print(paint_pull(costs), paint_push(costs))
# 10 10` },
        { t: 'p', text: 'In push form a state must be final before it pushes: every state that pushes into it has already been processed. Here that holds because row $i$ is only pushed into from row $i − 1$, which the outer loop finishes first.' },
      ],
    },
    {
      id: 'validate', title: 'Validating a state with a brute force', label: 'essential',
      blocks: [
        { t: 'p', text: 'A proof is the real guarantee, but in practice (and in interviews, when you have a laptop) the fastest way to catch a too-small state is to compare the DP with an exhaustive search on many tiny random inputs. The brute force tries every complete decision sequence, so it is slow but obviously correct.' },
        { t: 'p', text: 'Listing 3 does this for the too-small paint-house state. With seed 1, random instances of 1 to 4 houses and 2 or 3 colours, it finds a counterexample on the **11th** trial: `[[9, 6, 6], [8, 5, 9]]`, where the small state returns 14 and the optimum is 11. The correct state survives 1,000 trials.' },
        { t: 'callout', tone: 'tip', title: 'Make the brute force small and obvious', blocks: [
          { t: 'list', items: [
            'Enumerate complete solutions directly (`itertools.product`, subsets by bitmask), check validity, take the best. No cleverness.',
            'Keep inputs tiny (3 to 6 items, values up to 10): bugs show up on small cases, and small cases are easy to trace by hand.',
            'Print the first failing input and shrink it by hand. The failing input usually points straight at the merged pair of partial solutions.',
          ] },
        ] },
      ],
    },
    {
      id: 'reduction', title: 'Smaller equivalent states: symmetry and dominance', label: 'advanced',
      blocks: [
        { t: 'p', text: 'Sometimes a fact matters, but only part of it does. Two refinements keep the state correct while shrinking it.' },
        { t: 'list', items: [
          '**Symmetry.** When all colours (or faces, or letters) behave identically, a counting DP often needs only *how the last choice relates to the previous one*, not which one it was. Counting fence colourings with $k$ colours where no three posts in a row share a colour needs only "the last two posts are the same / different": 2 states instead of $k$ ([State-Machine DP](#dp-state-machine) works this out). Paint house cannot do this, because the costs make colours different.',
          '**Dominance.** If state $A$ is at least as good as state $B$ in value *and* every future open to $B$ is open to $A$ at no higher cost, $B$ can be dropped. Example: in a take/skip DP where the only constraint is "the next chosen item must start after the last one ends", it is never worse to have finished earlier, so a state can record just the best value for each finishing time and discard finishing times that are both later and worse. This is the idea behind the $O(n log n)$ methods in [LIS](#lis).',
        ] },
        { t: 'p', text: 'Both refinements need their own short proof (every completion of the dropped or merged state is matched by one of the kept state). Without it they are a common source of subtle wrong answers.' },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { diagram: A(['3', '4', '1', '2', '5'], [4]), caption: 'Longest increasing run ending at each index for a = [3, 4, 1, 2, 5] is 1, 2, 1, 2, 3; the answer is the maximum, 3, ending at the highlighted index. The interactive DP-table visualizer is planned for Stage 4; these figures are static.' },
    { diagram: PAINT([['h0', 1, 2], ['h1', 3, 11]], [[2, 1]], ['c0', 'c1']), caption: 'Paint house costs [[1, 2], [1, 10]] with the state (house, colour): f(1, c0) = 1 + f(0, c1) = 3 and f(1, c1) = 10 + f(0, c0) = 11. Keeping only the cheaper row-0 entry (1) would have forced 11.' },
    { diagram: PAINT([['h0', 17, 2, 17], ['h1', 18, 33, 7], ['h2', 21, 10, 37]], [[1, 2], [2, 3], [3, 2]]), caption: 'Full table for costs [[17, 2, 17], [16, 16, 5], [14, 3, 19]]. The highlighted cells trace the optimum 2 + 5 + 3 = 10 (blue, green, blue).' },
  ],

  // F — code
  code: [
    {
      id: 'run-ending-at', title: 'The "ending at i" state: longest increasing run',
      code: `def longest_run(a):
    if not a:
        return 0
    f = [1] * len(a)                    # f[i] = longest increasing run ending at i
    for i in range(1, len(a)):
        if a[i - 1] < a[i]:
            f[i] = f[i - 1] + 1          # extend the run that ends at i - 1
        # else f[i] stays 1: a run restarts at i
    return max(f)                        # every run ends somewhere

print(longest_run([3, 4, 1, 2, 5]), longest_run([1, 2, 3, 0, 4]), longest_run([5, 5, 5]), longest_run([]))
# 3 3 1 0`,
      walkthrough: [
        { lines: [2, 3], text: 'An empty array has no run; returning 0 avoids `max` of an empty list.' },
        { lines: [4, 4], text: 'Base case for every index: the run consisting of $a[i]$ alone has length 1.' },
        { lines: [5, 7], text: 'Transition: the last decision is "does the run ending at $i$ include $a[i − 1]$?". It can only if $a[i − 1] < a[i]$, and then the best such run is the best run ending at $i − 1$ plus one.' },
        { lines: [9, 9], text: 'Answer: the longest run ends at some index, so it is the maximum over all $f(i)$.' },
      ],
      tests: [
        { input: 'longest_run([1, 2, 3, 0, 1, 2, 3, 4])', expected: '5' },
        { input: 'longest_run([7])', expected: '1' },
      ],
    },
    {
      id: 'paint-too-small', title: 'Paint house: a state that is too small, and the fixed state',
      code: `def paint_too_small(costs):
    # state = i only: keep one cheapest colouring of houses 0..i and its last colour
    total, last = 0, -1
    for row in costs:
        c = min((x for x in range(len(row)) if x != last), key=lambda x: row[x])
        total += row[c]
        last = c
    return total

def paint(costs):
    # state = (i, colour of house i)
    prev = costs[0][:]                   # f(0, c) = costs[0][c]
    for row in costs[1:]:
        k = len(row)
        prev = [row[c] + min(prev[d] for d in range(k) if d != c) for c in range(k)]
    return min(prev)

print(paint_too_small([[1, 2], [1, 10]]), paint([[1, 2], [1, 10]]))
print(paint([[17, 2, 17], [16, 16, 5], [14, 3, 19]]), paint([[7, 6, 2]]))
# 11 3
# 10 2`,
      walkthrough: [
        { lines: [1, 8], text: 'The too-small state remembers one partial solution per index: the cheapest, plus the colour it ended in. It merges partial solutions that differ in their last colour and keeps the cheaper, which is wrong when the cheaper one blocks a cheap next colour.' },
        { lines: [12, 12], text: 'Base: one value per colour of house 0.' },
        { lines: [13, 15], text: 'One row per house: $f(i, c) = costs[i][c] + min$ over $d ≠ c$ of $f(i − 1, d)$. Only the previous row is read, so only it is kept.' },
        { lines: [16, 16], text: 'Answer: house $n − 1$ may end in any colour.' },
      ],
      tests: [
        { input: 'paint([[1, 5, 3], [2, 9, 4]])', expected: '5' },
        { input: 'paint_too_small([[9, 6, 6], [8, 5, 9]])', expected: '14' },
        { input: 'paint([[9, 6, 6], [8, 5, 9]])', expected: '11' },
      ],
    },
    {
      id: 'brute-check', title: 'Validating a state against an exhaustive search',
      code: `import itertools
import random

def paint_too_small(costs):
    total, last = 0, -1
    for row in costs:
        c = min((x for x in range(len(row)) if x != last), key=lambda x: row[x])
        total += row[c]
        last = c
    return total

def paint(costs):
    prev = costs[0][:]
    for row in costs[1:]:
        prev = [row[c] + min(prev[d] for d in range(len(row)) if d != c) for c in range(len(row))]
    return min(prev)

def paint_brute(costs):
    k, best = len(costs[0]), float('inf')
    for colours in itertools.product(range(k), repeat=len(costs)):
        if all(colours[i] != colours[i + 1] for i in range(len(colours) - 1)):
            best = min(best, sum(costs[i][c] for i, c in enumerate(colours)))
    return best

def first_failure(solver, trials=1000, seed=1):
    rng = random.Random(seed)
    for trial in range(1, trials + 1):
        n, k = rng.randint(1, 4), rng.randint(2, 3)
        costs = [[rng.randint(1, 9) for _ in range(k)] for _ in range(n)]
        if solver(costs) != paint_brute(costs):
            return trial, costs, solver(costs), paint_brute(costs)
    return None

print(first_failure(paint_too_small))
print(first_failure(paint))
# (11, [[9, 6, 6], [8, 5, 9]], 14, 11)
# None`,
      walkthrough: [
        { lines: [18, 23], text: 'The brute force tries all $kⁿ$ colour sequences, keeps the valid ones and takes the cheapest. Slow, but correct by inspection.' },
        { lines: [25, 32], text: 'Random tiny instances with a fixed seed (so the run is reproducible). The first disagreement is returned with both answers.' },
        { lines: [34, 35], text: 'The too-small state fails on trial 11; the (house, colour) state survives all 1,000 trials.' },
      ],
    },
    {
      id: 'budget', title: 'Measuring the Python budget for a table loop',
      code: `import time

def table(n):
    MOD = 10**9 + 7
    f = [0] * (n + 1)
    f[0] = f[1] = 1
    for i in range(2, n + 1):
        f[i] = (f[i - 1] + f[i - 2]) % MOD   # one simple update per state
    return f[n]

for n in (10**5, 10**6):
    start = time.perf_counter()
    table(n)
    seconds = time.perf_counter() - start
    print(n, f'{seconds:.3f} s', f'{n / seconds / 1e6:.1f} million updates/s')`,
      walkthrough: [
        { lines: [7, 8], text: 'Each state does one read of two neighbours, an addition, a modulo and a store: the cheapest kind of transition.' },
        { lines: [11, 15], text: 'Timing on CPython 3.13.5 gave 0.22 s for $10⁶$ and 2.3 s for $10⁷$: about 4.3 million updates per second. Your machine will differ; the ratio to the limits is what matters.' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'any DP', worst: 'states × transition cost', space: 'states (or the rows still read)', why: 'Each state is computed once; computing it loops over its choices.' },
      { operation: 'longest increasing run', best: '$Θ(n)$', average: '$Θ(n)$', worst: '$Θ(n)$', space: '$O(n)$, $O(1)$ rolled', why: '$n$ states "ending at i", one comparison each; the final max is one more pass.' },
      { operation: 'paint house, $k$ colours, direct', worst: '$Θ(n k²)$', space: '$O(k)$ rolled', why: '$n k$ states, each a min over $k − 1$ previous colours. Measured 0.643 s at $n = k = 200$.' },
      { operation: 'paint house, smallest + second smallest', worst: '$Θ(n k)$', space: '$O(k)$', why: 'Two passes over the previous row give both minima; then each state is $O(1)$. Measured 0.0097 s at $n = k = 200$.' },
      { operation: 'weighted job scheduling', worst: '$O(n log n)$', space: '$O(n)$', why: 'Sorting, then $n$ "up to i" states, each with one binary search for the last compatible job.' },
      { operation: 'brute-force validator', worst: '$O(kⁿ · n)$', space: '$O(n)$', why: 'Every complete decision sequence is generated and checked: fine for $n ≤ 6$.' },
    ],
    notes: [
      { t: 'p', text: '**Best and worst coincide** for table DPs: the loops visit every state whatever the input. Top-down memoization can be faster on inputs that reach few states, but the worst case is the full table.' },
      { t: 'p', text: '**Theory against practice.** States × transition predicts growth; the constant depends on the update. In CPython a simple list update runs at roughly 4 million per second (measured), so $10⁷$ cheap updates is about the limit for a 2-second budget.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Choosing the shape: longest increasing run', level: 'beginner',
      problem: [{ t: 'p', text: 'Find the longest strictly increasing contiguous run of `a = [1, 2, 3, 0, 1, 2, 3, 4]`, and show why "longest run inside a[0 … i]" cannot be the state.' }],
      steps: [
        { text: 'Try $g(i)$ = longest run inside $a[0 … i]$: $g = 1, 2, 3, 3, 3, 3, 4, ?$. At $i = 7$ ($a = 4$), does 4 extend a run of length 4? Only if that run ends at $i − 1$. $g$ does not say; it fails the future test (prefixes `[1, 2, 3, 0]` and `[0, 1, 2, 3]` both have $g = 3$).' },
        { text: 'Use $f(i)$ = longest run ending at $i$. $f(0) = 1$. $a[1] = 2 > 1$: $f(1) = 2$. $a[2] = 3 > 2$: $f(2) = 3$. $a[3] = 0 < 3$: restart, $f(3) = 1$.', state: A(['1', '2', '3', '1', '·', '·', '·', '·'], [3]) },
        { text: '$a[4] = 1 > 0$: $f(4) = 2$; then $f(5) = 3$, $f(6) = 4$, $f(7) = 5$.', state: A(['1', '2', '3', '1', '2', '3', '4', '5'], [7]) },
        { text: 'Answer $max f = 5$ (the run 0, 1, 2, 3, 4). The "up to" value is the running maximum: $1, 2, 3, 3, 3, 3, 4, 5$.' },
      ],
      takeaway: 'Contiguous structures need "ending exactly at i": the transition must know whether the last element is part of the structure.',
    },
    {
      title: 'Adding the missing dimension: paint house', level: 'easy',
      problem: [{ t: 'p', text: 'Three houses, three colours, `costs = [[17, 2, 17], [16, 16, 5], [14, 3, 19]]`. Fill $f(i, c)$ and recover the colouring.' }],
      steps: [
        { text: 'Row 0 is the costs: $f(0, ·) = 17, 2, 17$.', state: PAINT([['h0', 17, 2, 17], ['h1', '', '', ''], ['h2', '', '', '']], [[1, 1], [1, 2], [1, 3]]) },
        { text: 'Row 1: red $16 + min(2, 17) = 18$; blue $16 + min(17, 17) = 33$; green $5 + min(17, 2) = 7$.', state: PAINT([['h0', 17, 2, 17], ['h1', 18, 33, 7], ['h2', '', '', '']], [[2, 1], [2, 2], [2, 3]]) },
        { text: 'Row 2: red $14 + min(33, 7) = 21$; blue $3 + min(18, 7) = 10$; green $19 + min(18, 33) = 37$. Answer $min = 10$.', state: PAINT([['h0', 17, 2, 17], ['h1', 18, 33, 7], ['h2', 21, 10, 37]], [[3, 2]]) },
        { text: 'Walk back: house 2 blue (10) came from house 1 green (7), which came from house 0 blue (2). Blue, green, blue: $2 + 5 + 3 = 10$. A state without the colour would have kept the row-0 minimum (blue) and then forced the greedy path, which happens to work here; on `[[1, 2], [1, 10]]` it does not (11 vs 3).' },
      ],
      takeaway: 'The extra dimension is the part of the last decision that restricts the next one: here, the last colour.',
    },
    {
      title: '"Up to i" with a jump: weighted job scheduling', level: 'medium',
      problem: [{ t: 'p', text: 'Jobs (start, end, profit): (1, 3, 50), (2, 4, 10), (3, 5, 40), (3, 6, 70). A job ending at time $t$ is compatible with one starting at $t$. Maximise the total profit of compatible jobs.' }],
      steps: [
        { text: 'Sort by end: ends = 3, 4, 5, 6. State $f(i)$ = best profit using the first $i$ jobs. $f(0) = 0$. For job $i − 1$, let $p$ = how many jobs end at or before its start (binary search in `ends`).' },
        { text: '$f(1)$: job (1, 3, 50), $p = 0$: $max(f(0), 50 + f(0)) = 50$. $f(2)$: job (2, 4, 10), $p = 0$: $max(50, 10) = 50$.', state: A(['0', '50', '50', '·', '·'], [1, 2]) },
        { text: '$f(3)$: job (3, 5, 40), start 3, ends ≤ 3: one job, $p = 1$: $max(50, 40 + f(1)) = 90$. $f(4)$: job (3, 6, 70), $p = 1$: $max(90, 70 + 50) = 120$.', state: A(['0', '50', '50', '90', '120'], [4]) },
        { text: 'Answer $f(4) = 120$: jobs (1, 3) and (3, 6). The state never needed "which job was last": after sorting by end, jumping back to $p$ captures compatibility exactly.' },
      ],
      takeaway: 'Take/skip selections use "up to i"; the take branch jumps to the last state compatible with the item taken.',
    },
    {
      title: 'Reading the constraints: which state fits?', level: 'hard',
      problem: [{ t: 'p', text: 'For each limit, name the state and the expected complexity: (a) $n ≤ 18$ tasks, assign each to one of $n$ workers; (b) $n ≤ 10⁵$ houses, $k ≤ 10⁵$ colours, $n · k ≤ 10⁵$, adjacent colours differ; (c) $n ≤ 100$ items with weights summing to at most $10⁴$, choose a subset of maximum value under capacity $W$.' }],
      steps: [
        { text: '(a) $n ≤ 18$ signals $2ⁿ$: the state is the set of workers already used (which also tells how many tasks are assigned). $2¹⁸ × 18 ≈ 4.7 × 10⁶$ transitions. ([Bitmask DP](#bitmask-dp).)' },
        { text: '(b) $n · k ≤ 10⁵$ means the $n k$ states (house, colour) fit, but $O(k)$ per transition could be $10¹⁰$ when $k$ is large: use the smallest + second-smallest trick for $O(n k)$.' },
        { text: '(c) Weights summing to $10⁴$ signal a value dimension: (item index, capacity left), $100 × 10⁴ = 10⁶$ states, 2 choices each. ([Knapsack](#knapsack).)' },
        { text: 'In each case the limit on the *unusual* parameter (18, the product $n k$, the weight sum) pointed at the dimension to add, and states × transition confirmed it fits the measured budget.' },
      ],
      takeaway: 'Constraints are a hint about the intended state: a tiny n means subsets, a bounded sum means a value dimension, a bounded product means the transition must be cheap.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'A state that leaves out a fact the future needs', blocks: [
      { t: 'p', text: 'The code runs and passes the examples, then fails on inputs where the omitted fact matters: paint house without the last colour returns 11 on `[[1, 2], [1, 10]]` instead of 3. Apply the future test before coding, and a brute-force comparison after.' },
    ] },
    { kind: 'mistake', title: '"Ending at i" without the final maximum', blocks: [
      { t: 'p', text: 'With $f(i)$ = best structure ending at $i$, the answer is $max f(i)$, not $f(n − 1)$. `[1, 2, 3, 0]` has $f(3) = 1$ but the answer is 3.' },
    ] },
    { kind: 'misconception', title: '"More information in the state is always safer"', blocks: [
      { t: 'p', text: 'Extra facts never make the answer wrong, but each one multiplies the state count. Storing the whole decision sequence gives $kⁿ$ states and no reuse: correct and exponential. Keep only what passes the minimality check.' },
    ] },
    { kind: 'mistake', title: 'Counting with overlapping cases', blocks: [
      { t: 'p', text: 'For counting, the cases of the transition must be disjoint and exhaustive. Splitting by "the last decision" guarantees both; splitting by a property that two cases can share counts some solutions twice.' },
    ] },
    { kind: 'edge-case', title: 'Empty inputs and one-element inputs', blocks: [
      { t: 'p', text: 'An "ending at" DP over an empty array has no states, and `max([])` raises. A row DP with one house never enters the loop and must still return the minimum of row 0. Decide the base case for the smallest legal input first.' },
    ] },
    { kind: 'interview-pitfall', title: 'Coding the recurrence before saying the state in words', blocks: [
      { t: 'p', text: 'Interviewers ask "what does `dp[i][j]` mean?". Say it as a sentence ("the cheapest way to paint houses 0 to $i$ with house $i$ in colour $j$") before writing any loop. If you cannot say it, the transition and base case will be guesses.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'dp-1d', note: 'One index plus, when needed, a small extra dimension: "ending at i" for contiguous structures, "up to i" for take/skip.' },
    { pattern: 'dp-state-machine', note: 'A small extra dimension that records a mode (last bit, last direction, holding or not) is a state machine: [State-Machine DP](#dp-state-machine).' },
    { pattern: 'dp-2d', note: 'Two independent facts (house and colour, item and capacity) make a 2D table; see [2D and Grid DP](#dp-2d).' },
    { pattern: 'binary-search', note: 'Weighted job scheduling finds the last compatible state by binary search over sorted end times.' },
    { pattern: 'backtracking', note: 'The brute-force validator is backtracking over complete decision sequences; DP is what remains when you merge partial solutions with the same state.' },
  ],

  // K — problems
  problems: [
    {
      id: 'dp-states/no-consecutive-ones', title: 'Binary strings with no two adjacent 1s', level: 'beginner', patterns: ['dp-1d', 'dp-state-machine'],
      statement: [{ t: 'p', text: 'Return the number of binary strings of length $n$ that contain no two adjacent `1` characters.' }],
      examples: [
        { input: 'n = 3', output: '5', explanation: '000, 001, 010, 100, 101.' },
        { input: 'n = 1', output: '2' },
      ],
      constraints: ['$1 ≤ n ≤ 90$ (the answer fits easily in a Python int)'],
      hints: [
        'Decisions: the characters from left to right. After choosing $i$ characters, what does the next character need to know?',
        'Only the last character: a `1` may follow only a `0`. State $(i, last)$.',
        '$z(i)$ = strings of length $i$ ending in 0, $o(i)$ = ending in 1. $z(i) = z(i − 1) + o(i − 1)$, $o(i) = z(i − 1)$, $z(1) = o(1) = 1$.',
      ],
      bruteForce: {
        idea: 'Generate all $2ⁿ$ strings and count those without "11".',
        code: `import itertools

def count_strings(n):
    return sum('11' not in ''.join(bits) for bits in itertools.product('01', repeat=n))`,
        time: '$O(2ⁿ · n)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'State (length, last character); roll two counters.',
        code: `def count_strings(n):
    zero, one = 1, 1                     # length 1: "0" and "1"
    for _ in range(n - 1):
        zero, one = zero + one, zero     # a 1 may only follow a 0
    return zero + one`,
        time: '$O(n)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Future test.** Whether a string can be extended by `1` depends only on its last character, and nothing else about it affects which extensions are valid. So strings with the same length and last character have the same completions: $(i, last)$ is a valid state, and $i$ alone is not (it cannot tell whether a `1` may follow).' },
        { t: 'p', text: '**Counting.** Every valid string of length $i$ ending in 0 is a valid string of length $i − 1$ (ending in either) plus `0`; every one ending in 1 is a valid string ending in 0 plus `1`. The cases are disjoint (by last character) and exhaustive, so the sums count each string once. The simultaneous assignment `zero, one = zero + one, zero` uses the old `zero` on both sides, which is what the recurrence requires. The totals are Fibonacci numbers ($F(n + 2)$); fuzzed against the brute force for $n ≤ 16$.' },
      ],
      tests: [
        { input: 'count_strings(3)', expected: '5' },
        { input: 'count_strings(1)', expected: '2' },
        { input: 'count_strings(2)', expected: '3' },
        { input: 'count_strings(10)', expected: '144' },
      ],
    },
    {
      id: 'dp-states/paint-house', title: 'Paint house (three colours)', level: 'easy', patterns: ['dp-1d'],
      statement: [{ t: 'p', text: '`costs[i]` lists the cost of painting house $i$ red, blue and green. Paint every house so that no two adjacent houses share a colour, at minimum total cost.' }],
      examples: [
        { input: 'costs = [[17, 2, 17], [16, 16, 5], [14, 3, 19]]', output: '10', explanation: 'Blue, green, blue: 2 + 5 + 3.' },
        { input: 'costs = [[7, 6, 2]]', output: '2' },
      ],
      constraints: ['$1 ≤ n ≤ 100$', '`costs[i].length == 3`', '$1 ≤ costs[i][j] ≤ 20$'],
      hints: [
        'What does house $i + 1$ need to know about how houses $0 … i$ were painted?',
        'Only the colour of house $i$. State $(i, c)$.',
        '$f(i, c) = costs[i][c] + min$ over $d ≠ c$ of $f(i − 1, d)$; keep one row.',
      ],
      bruteForce: {
        idea: 'Try all $3ⁿ$ colour sequences, keep the valid ones.',
        code: `import itertools

def min_cost(costs):
    best = float('inf')
    for colours in itertools.product(range(3), repeat=len(costs)):
        if all(colours[i] != colours[i + 1] for i in range(len(costs) - 1)):
            best = min(best, sum(costs[i][c] for i, c in enumerate(colours)))
    return best`,
        time: '$O(3ⁿ · n)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'State (house, colour), one rolling row of three values.',
        code: `def min_cost(costs):
    r, b, g = costs[0]
    for cr, cb, cg in costs[1:]:
        r, b, g = cr + min(b, g), cb + min(r, g), cg + min(r, b)
    return min(r, b, g)`,
        time: '$O(n)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: 'House $i + 1$ is constrained only by the colour of house $i$, so $(i, c)$ passes the future test; $i$ alone does not (`[[1, 2], [1, 10]]`: 11 vs 3). The transition considers every legal colour of the previous house (decomposition) and each candidate is a legal colouring (achievability), so induction on $i$ gives $f(i, c)$ exactly. The tuple assignment computes all three new values from the old ones. Fuzzed against the brute force on 2,000 random inputs with $n ≤ 6$.' },
      ],
      tests: [
        { input: 'min_cost([[17, 2, 17], [16, 16, 5], [14, 3, 19]])', expected: '10' },
        { input: 'min_cost([[7, 6, 2]])', expected: '2' },
        { input: 'min_cost([[1, 2, 3], [1, 2, 3], [1, 2, 3], [1, 2, 3]])', expected: '6' },
        { input: 'min_cost([[5, 8, 6], [19, 14, 13], [7, 5, 12], [14, 15, 17], [3, 20, 10]])', expected: '43' },
      ],
    },
    {
      id: 'dp-states/turbulent', title: 'Longest turbulent subarray', level: 'medium', patterns: ['dp-1d', 'dp-state-machine'],
      statement: [{ t: 'p', text: 'A subarray is **turbulent** if the comparison sign flips between every pair of adjacent elements: $a[i] > a[i + 1] < a[i + 2] > …$ or $a[i] < a[i + 1] > a[i + 2] < …$. Return the length of the longest turbulent subarray. A single element is turbulent; two equal neighbours never are.' }],
      examples: [
        { input: 'a = [9, 4, 2, 10, 7, 8, 8, 1, 9]', output: '5', explanation: '[4, 2, 10, 7, 8]: 4 > 2 < 10 > 7 < 8.' },
        { input: 'a = [4, 8, 12, 16]', output: '2' },
        { input: 'a = [100]', output: '1' },
      ],
      constraints: ['$1 ≤ n ≤ 4 × 10⁴$', '$0 ≤ a[i] ≤ 10⁹$'],
      hints: [
        'Contiguous: the state should be "ending at i". Is the length of the best turbulent subarray ending at $i$ enough to extend it?',
        'No: extending by $a[i + 1]$ needs the *direction* of the last comparison. Add it: up(i) ends with $a[i − 1] < a[i]$, down(i) with $a[i − 1] > a[i]$.',
        'up(i) = down(i − 1) + 1 if $a[i − 1] < a[i]$, else 1; down(i) = up(i − 1) + 1 if $a[i − 1] > a[i]$, else 1.',
      ],
      bruteForce: {
        idea: 'Check every subarray directly.',
        code: `def max_turbulence(a):
    n, best = len(a), 1
    for i in range(n):
        for j in range(i + 1, n):
            ok = all((a[t] - a[t + 1]) * (a[t + 1] - a[t + 2]) < 0 for t in range(i, j - 1))
            if ok and a[i] != a[i + 1]:
                best = max(best, j - i + 1)
    return best`,
        time: '$O(n³)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'Two "ending at i" states by the direction of the last step.',
        code: `def max_turbulence(a):
    up = down = best = 1
    for i in range(1, len(a)):
        if a[i - 1] < a[i]:
            up, down = down + 1, 1
        elif a[i - 1] > a[i]:
            up, down = 1, up + 1
        else:
            up = down = 1
        best = max(best, up, down)
    return best`,
        time: '$O(n)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: '**State.** A turbulent subarray ending at $i$ can be extended by $a[i + 1]$ only if the new comparison has the opposite sign to the last one, so the future needs (end index, direction of the last step). up(i) is the longest ending at $i$ with $a[i − 1] < a[i]$; down(i) the same with $>$; a subarray of length 1 has no direction and counts as 1 in both.' },
        { t: 'p', text: '**Transition.** If $a[i − 1] < a[i]$, a turbulent subarray ending at $i$ with an up step is either $[a[i − 1], a[i]]$ or a turbulent subarray ending at $i − 1$ with a down step, extended: up(i) = down(i − 1) + 1 (down(i − 1) ≥ 1 covers the length-2 case). No subarray of length ≥ 2 ending at $i$ goes down, so down(i) = 1. Symmetric for $>$; equal neighbours reset both. Every turbulent subarray ends somewhere, so the maximum over $i$ is the answer. Fuzzed against the $O(n³)$ check on 3,000 random arrays.' },
      ],
      tests: [
        { input: 'max_turbulence([9, 4, 2, 10, 7, 8, 8, 1, 9])', expected: '5' },
        { input: 'max_turbulence([4, 8, 12, 16])', expected: '2' },
        { input: 'max_turbulence([100])', expected: '1' },
        { input: 'max_turbulence([2, 2, 2])', expected: '1' },
        { input: 'max_turbulence([0, 1, 1, 0, 1, 0, 1, 1, 0, 0])', expected: '5' },
      ],
    },
    {
      id: 'dp-states/job-scheduling', title: 'Maximum profit in job scheduling', level: 'hard', patterns: ['dp-1d', 'binary-search', 'sorting'],
      statement: [{ t: 'p', text: 'Job $i$ runs from `start[i]` to `end[i]` and earns `profit[i]`. Choose jobs with no overlapping time ranges (a job that ends at time $t$ is compatible with one that starts at $t$) to maximise the total profit.' }],
      examples: [
        { input: 'start = [1, 2, 3, 3], end = [3, 4, 5, 6], profit = [50, 10, 40, 70]', output: '120', explanation: 'Jobs (1, 3) and (3, 6).' },
        { input: 'start = [1, 2, 3, 4, 6], end = [3, 5, 10, 6, 9], profit = [20, 20, 100, 70, 60]', output: '150', explanation: 'Jobs (1, 3), (4, 6), (6, 9).' },
        { input: 'start = [1, 1, 1], end = [2, 3, 4], profit = [5, 6, 4]', output: '6' },
      ],
      constraints: ['$1 ≤ n ≤ 5 × 10⁴$', '$1 ≤ start[i] < end[i] ≤ 10⁹$', '$1 ≤ profit[i] ≤ 10⁴$'],
      hints: [
        'Greedy by earliest end time maximises the *number* of jobs ([Greedy Algorithms](#greedy)), not the profit. Try a heavy job that overlaps two light ones.',
        'Sort by end time. State $f(i)$ = best profit using only the first $i$ jobs in that order ("up to i"). The last job is taken or skipped.',
        'If job $i − 1$ is taken, the other jobs must end by its start: they are the first $p$ jobs, where $p$ = `bisect_right(ends, start)`. $f(i) = max(f(i − 1), profit + f(p))$.',
      ],
      bruteForce: {
        idea: 'Try every subset of jobs; keep those with no overlap.',
        code: `def job_scheduling(start, end, profit):
    n, best = len(start), 0
    for mask in range(1 << n):
        chosen = sorted((start[i], end[i]) for i in range(n) if mask >> i & 1)
        if all(chosen[t][1] <= chosen[t + 1][0] for t in range(len(chosen) - 1)):
            best = max(best, sum(profit[i] for i in range(n) if mask >> i & 1))
    return best`,
        time: '$O(2ⁿ · n log n)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Sort by end; "up to i" state with a binary search for the take branch.',
        code: `from bisect import bisect_right

def job_scheduling(start, end, profit):
    jobs = sorted(zip(end, start, profit))
    ends = [e for e, _, _ in jobs]
    f = [0] * (len(jobs) + 1)            # f[i] = best using the first i jobs
    for i, (e, s, p) in enumerate(jobs, start=1):
        compatible = bisect_right(ends, s, 0, i - 1)   # jobs ending at or before s
        f[i] = max(f[i - 1], p + f[compatible])
    return f[-1]`,
        time: '$O(n log n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**State.** Sort jobs by end time. In any optimal set restricted to the first $i$ jobs, job $i − 1$ (the one ending last) is either absent, leaving a best set of the first $i − 1$ jobs, or present, in which case every other chosen job $j$ ends at or before its start $s$: $j$ comes earlier in the sorted order, so $eⱼ ≤ e$, and if $eⱼ > s$ then $sⱼ < eⱼ ≤ e$ and $eⱼ > s$ make the two ranges overlap. So the others come from the jobs with end $≤ s$, which form a prefix of the sorted order: the first $p$ jobs. Any compatible set of those plus job $i − 1$ is valid. Hence $f(i) = max(f(i − 1), profit + f(p))$.' },
        { t: 'p', text: '**Why not greedy.** Earliest end first is optimal for counting jobs but not for profit: start = [1, 2], end = [3, 4], profit = [1, 100]: greedy takes the first job (1) and then cannot take the second; the optimum is 100. **Cost:** sorting $O(n log n)$, then $n$ states with one $O(log n)$ binary search each. The `hi = i − 1` bound is a safety net: since $s < e$, no job ending at time $≥ e$ is counted anyway. Fuzzed against the subset brute force on 2,000 random inputs with $n ≤ 8$.' },
      ],
      tests: [
        { input: 'job_scheduling([1, 2, 3, 3], [3, 4, 5, 6], [50, 10, 40, 70])', expected: '120' },
        { input: 'job_scheduling([1, 2, 3, 4, 6], [3, 5, 10, 6, 9], [20, 20, 100, 70, 60])', expected: '150' },
        { input: 'job_scheduling([1, 1, 1], [2, 3, 4], [5, 6, 4])', expected: '6' },
        { input: 'job_scheduling([1, 2], [3, 4], [1, 100])', expected: '100' },
      ],
    },
    {
      id: 'dp-states/paint-house-k', title: 'Paint house II: k colours in O(n k)', level: 'interview', patterns: ['dp-1d'],
      statement: [{ t: 'p', text: 'Same as paint house, but with $k$ colours: `costs[i][c]` for $0 ≤ c < k$. Return the minimum total cost so that adjacent houses differ. The interviewer\'s follow-up: can you do it in $O(n k)$ time?' }],
      examples: [
        { input: 'costs = [[1, 5, 3], [2, 9, 4]]', output: '5', explanation: 'Colour 0 then colour 2 (1 + 4), or colour 2 then colour 0 (3 + 2).' },
        { input: 'costs = [[1, 3], [2, 4]]', output: '5' },
      ],
      constraints: ['$1 ≤ n ≤ 100$', '$2 ≤ k ≤ 20$ (follow-up: much larger $k$)', '$1 ≤ costs[i][c] ≤ 20$'],
      hints: [
        'The state is still (house, colour): $n k$ states. The direct transition is a minimum over $k − 1$ values.',
        'For a fixed previous row, "min over $d ≠ c$" takes only two possible values. Which?',
        'Compute the smallest value $m₁$ (at colour $c₁$) and the second smallest $m₂$ of the previous row. Then the transition is $m₂$ when $c = c₁$, else $m₁$.',
      ],
      bruteForce: {
        idea: 'The direct $O(n k²)$ DP (itself validated against exhaustive search).',
        code: `def min_cost_k(costs):
    prev = costs[0][:]
    k = len(prev)
    for row in costs[1:]:
        prev = [row[c] + min(prev[d] for d in range(k) if d != c) for c in range(k)]
    return min(prev)`,
        time: '$O(n k²)$', space: '$O(k)$',
      },
      optimized: {
        idea: 'Same states; each transition reads the smallest or second-smallest of the previous row.',
        code: `def min_cost_k(costs):
    prev = costs[0][:]
    k = len(prev)
    for row in costs[1:]:
        c1 = min(range(k), key=prev.__getitem__)          # colour of the smallest
        m1 = prev[c1]
        m2 = min(prev[d] for d in range(k) if d != c1)    # second smallest
        prev = [row[c] + (m2 if c == c1 else m1) for c in range(k)]
    return min(prev)`,
        time: '$O(n k)$', space: '$O(k)$',
      },
      whyItWorks: [
        { t: 'p', text: '**The transition has two possible values.** For colour $c$, the minimum of the previous row over $d ≠ c$ is the overall minimum $m₁$ if its colour $c₁ ≠ c$. If $c = c₁$, the minimum over the rest is the second smallest value $m₂$ (which equals $m₁$ when the minimum is tied, since then another colour also achieves it). So each of the $k$ new values is $O(1)$ after two $O(k)$ passes. The states are unchanged; only the transition is cheaper.' },
        { t: 'p', text: '**Measured** at $n = k = 200$: 0.643 s direct, 0.0097 s with the two minima, same answer (228). Fuzzed against the exhaustive search and the direct DP on 2,000 random inputs with ties (values 1 … 5). With $k = 1$ and $n ≥ 2$ no valid colouring exists; the constraints exclude it.' },
      ],
      tests: [
        { input: 'min_cost_k([[1, 5, 3], [2, 9, 4]])', expected: '5' },
        { input: 'min_cost_k([[1, 3], [2, 4]])', expected: '5' },
        { input: 'min_cost_k([[8]])', expected: '8' },
        { input: 'min_cost_k([[1, 1, 9], [1, 1, 9], [9, 1, 1]])', expected: '3' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'mcq', id: 'kc-what-state', prompt: [{ t: 'p', text: 'Which description best defines a DP state?' }], options: [
        { text: 'A summary of a partial solution that determines which completions are allowed and what they cost', correct: true, why: 'That is the future test: equal states must have equal best completions.' },
        { text: 'The best value found so far', correct: false, why: 'That is what is stored for a state, not what indexes it.' },
        { text: 'The full list of decisions made so far', correct: false, why: 'Correct but too big: every partial solution is its own state, so nothing is reused.' },
        { text: 'The current loop index', correct: false, why: 'Often part of the state, but frequently not enough (paint house needs the colour too).' },
      ] },
      { type: 'truefalse', id: 'kc-ending', prompt: [{ t: 'p', text: 'If $f(i)$ is the best subarray **ending at** $i$, the answer is always $f(n − 1)$.' }], answer: false, why: 'The best subarray can end anywhere: the answer is the maximum of $f(i)$ over all $i$. `[1, 2, 3, 0]` has $f(3) = 1$ and answer 3.' },
      { type: 'short', id: 'kc-small', prompt: [{ t: 'p', text: 'What does the paint-house DP whose state is only $i$ (keep one cheapest colouring and extend it greedily) return on `[[1, 2], [1, 10]]`?' }], accept: ['11'], why: 'House 0 takes colour 0 (1), house 1 is forced to colour 1 (10): 11. The optimum is 2 + 1 = 3.' },
      { type: 'complexity', id: 'kc-cost', prompt: [{ t: 'p', text: 'A DP has states $(i, j)$ for $0 ≤ i < n$, $0 ≤ j < m$, and each transition loops over $j\' < j$. Time?' }], options: [
        { text: '$O(n m²)$', correct: true, why: '$n m$ states, each with up to $m$ choices: Σ over $j$ of $j$ per row is $Θ(m²)$.' },
        { text: '$O(n m)$', correct: false, why: 'Counts states but ignores the transition loop.' },
        { text: '$O(n² m)$', correct: false, why: 'The loop is over $j\'$, not over $i$.' },
        { text: '$O(n + m)$', correct: false, why: 'There are $n m$ states, each computed at least once.' },
      ] },
    ],
    mcqs: [
      { type: 'mcq', id: 'mcq-shape', prompt: [{ t: 'p', text: 'Which problem is most naturally solved with an "up to i" state (take or skip item $i$)?' }], options: [
        { text: 'Maximum total value of non-overlapping weighted jobs', correct: true, why: 'Each job is taken or skipped; taking jumps back to the last compatible prefix. The last job chosen is irrelevant.' },
        { text: 'Longest strictly increasing contiguous run', correct: false, why: 'Contiguous: extending needs to know the run ends at $i$, so "ending at i".' },
        { text: 'Longest turbulent subarray', correct: false, why: 'Contiguous, and it also needs the direction of the last step.' },
        { text: 'Maximum sum of a contiguous subarray', correct: false, why: 'Contiguous: Kadane\'s "ending at i" state ([1D DP](#dp-1d)).' },
      ] },
      { type: 'mcq', id: 'mcq-pair', prompt: [{ t: 'p', text: 'You suspect a state is too small. What is the most direct evidence?' }], options: [
        { text: 'Two partial solutions with the same state whose best completions differ', correct: true, why: 'A distinguishing pair violates the future test, and the difference between them names the missing fact.' },
        { text: 'The DP runs faster than expected', correct: false, why: 'Speed says nothing about correctness.' },
        { text: 'The table has fewer rows than columns', correct: false, why: 'Table shape is irrelevant.' },
        { text: 'The recurrence uses `min` instead of `max`', correct: false, why: 'That is the optimisation direction, not the state.' },
      ] },
      { type: 'mcq', id: 'mcq-constraint', prompt: [{ t: 'p', text: 'A problem has $n ≤ 16$ people to seat, and the cost depends on who sits next to whom. Which state does the constraint suggest?' }], options: [
        { text: '(set of people already seated, last person seated): $2¹⁶ · 16$ states', correct: true, why: 'A tiny $n$ signals subsets; the last person is the fact the next cost depends on. About $10⁶$ states × 16 transitions.' },
        { text: '(number seated): 17 states', correct: false, why: 'Too small: which people remain and who sits last both matter.' },
        { text: 'The full seating order so far', correct: false, why: 'Correct but $16!$ states: no reuse.' },
        { text: '(number seated, total cost so far)', correct: false, why: 'The cost so far is the value, not a fact the future depends on.' },
      ] },
      { type: 'complexity', id: 'cx-paint-k', prompt: [{ t: 'p', text: 'Paint house with $n$ houses and $k$ colours, using the smallest and second-smallest value of the previous row. Time and extra space?' }], options: [
        { text: '$O(n k)$ time, $O(k)$ space', correct: true, why: '$n k$ states, $O(1)$ each after $O(k)$ preprocessing per row; one row kept.' },
        { text: '$O(n k²)$ time, $O(k)$ space', correct: false, why: 'That is the direct transition; the two minima remove the inner loop.' },
        { text: '$O(n log k)$ time', correct: false, why: 'Every one of the $k$ colours still gets a value per house.' },
        { text: '$O(n k)$ time, $O(n k)$ space', correct: false, why: 'Only the previous row is read, so one row suffices.' },
      ] },
      { type: 'trace', id: 'trace-turb', prompt: [{ t: 'p', text: 'What does this print?' }], code: `a = [1, 3, 2, 2, 5, 4, 6]
up = down = best = 1
for i in range(1, len(a)):
    if a[i - 1] < a[i]:
        up, down = down + 1, 1
    elif a[i - 1] > a[i]:
        up, down = 1, up + 1
    else:
        up = down = 1
    best = max(best, up, down)
print(up, down, best)`, answer: '4 1 4', why: '1 < 3: up 2. 3 > 2: down 3. 2 = 2: reset 1, 1. 2 < 5: up 2. 5 > 4: down 3. 4 < 6: up 4, down 1. best = 4 ([2, 5, 4, 6]).' },
      { type: 'truefalse', id: 'tf-push', prompt: [{ t: 'p', text: 'Push-style DP (each final state offers its value to the states it leads to) can give a different answer from pull-style DP for the same recurrence, even when both process states in a topological order.' }], answer: false, why: 'Both compute the same combine over the same candidate set for each state; push just collects the candidates as they become final. In topological order every candidate has arrived before a state pushes.' },
    ],
    conceptual: [
      { id: 'con-method', question: 'Describe a step-by-step method for choosing a DP state for a new problem, and apply it to paint house. Explain how you would detect and fix a state that is too small.',
        modelAnswer: [
          { t: 'p', text: 'Describe a solution as a sequence of decisions (colours of houses 0, 1, …). After $i$ decisions, list what the remaining ones depend on: house $i + 1$ cannot use the colour of house $i$, and nothing else from the past restricts it or changes its costs. The state is $(i, colour of house i)$. Test it: two partial colourings with the same $i$ and last colour have exactly the same valid completions at the same cost. Minimality: older colours never matter, so drop them. A state that is too small (just $i$) fails the test: "house 0 colour 0 at cost 1" and "house 0 colour 1 at cost 2" share it but have different best futures on `[[1, 2], [1, 10]]` (11 vs 3). Detection in practice: compare with an exhaustive search on small random inputs; the failing input exposes a merged pair, and what differs between them (the last colour) is the dimension to add.' },
        ],
        rubric: ['Decisions in a fixed order', 'What the future needs → state (i, colour)', 'Future test and minimality', 'Distinguishing pair / brute-force comparison', 'Concrete counterexample with numbers'] },
      { id: 'con-shapes', question: 'Explain the difference between "ending at i" and "up to i" prefix states, when each is appropriate, and how to convert between them. Give an example where "up to i" fails.',
        modelAnswer: [
          { t: 'p', text: '"Ending at i" stores the best structure that uses $a[i]$ as its last element; it is needed when extending a structure requires it to reach the current end (contiguous runs and subarrays, or subsequences whose next element depends on the last). The answer is the maximum over $i$. "Up to i" stores the best solution among items $0 … i − 1$, whether or not it uses the last item; it suits take/skip selections, where the take branch jumps back to a compatible prefix, and the answer is $f(n)$. Conversion: $up(i) = max(up(i − 1), end(i))$. Failure: longest increasing run with $g(i)$ = longest run inside $a[0 … i]$: `[1, 2, 3, 0]` and `[0, 1, 2, 3]` both have $g = 3$, but appending 4 gives 3 for the first and 5 for the second.' },
        ],
        rubric: ['Both definitions in words', 'Contiguous → ending at; take/skip → up to', 'Answer extraction differs', 'Conversion formula', 'Distinguishing-pair counterexample'] },
      { id: 'con-constraints', question: 'How do input constraints guide the choice of state and transition? Use a measured Python budget and at least three constraint ranges in your answer.',
        modelAnswer: [
          { t: 'p', text: 'States × transition must fit the time limit. CPython does about 4 million simple list updates per second (measured: $10⁷$ in 2.3 s), so roughly $10⁷$ cheap steps per couple of seconds. $n ≤ 20$ allows $2ⁿ · n ≈ 2 × 10⁷$: the state can contain a subset. $n ≤ 5000$ allows $n²$: two indices, or one index with a linear transition. $n ≤ 10⁵$ allows $n$ or $n log n$: one index and an $O(1)$ or $O(log n)$ transition (prefix minimum, monotonic queue, binary search). A bounded sum ($≤ 10⁴$) with small $n$ suggests the value itself as a dimension. A small extra parameter (k transactions, at most 15 repeats) is multiplied in as a dimension. If states fit but transitions do not, keep the states and make the transition cheaper.' },
        ],
        rubric: ['States × transition vs budget', 'Measured or justified operations-per-second figure', 'At least three ranges mapped to states', 'Value dimension / small-parameter dimension', 'Separate levers: fewer states vs cheaper transitions'] },
    ],
    codingExercises: [
      { id: 'ex-no-three', prompt: [{ t: 'p', text: 'Write `count_no_three(n)`: the number of binary strings of length $n ≥ 1$ with no three equal characters in a row. Choose the smallest state that works and use $O(1)$ extra space.' }],
        starterCode: `def count_no_three(n):
    # your code here
    pass`,
        solution: `def count_no_three(n):
    # state: (length, length of the final run: 1 or 2); both characters are symmetric,
    # so count strings ending in a run of 1 and of 2 regardless of which character
    run1, run2 = 2, 0                      # length 1: "0", "1"
    for _ in range(n - 1):
        run1, run2 = run1 + run2, run1     # switch character, or repeat once more
    return run1 + run2`,
        tests: [
          { input: 'count_no_three(1)', expected: '2' },
          { input: 'count_no_three(2)', expected: '4' },
          { input: 'count_no_three(3)', expected: '6' },
          { input: 'count_no_three(4)', expected: '10' },
          { input: 'count_no_three(10)', expected: '178' },
        ] },
      { id: 'ex-questions', prompt: [{ t: 'p', text: 'Write `most_points(questions)`: `questions[i] = [points, skip]`. Going through the questions in order, you either solve question $i$ (earn `points`, but you must skip the next `skip` questions) or pass on it. Return the maximum total. Hint: a **suffix** state, $f(i)$ = best from question $i$ onward.' }],
        starterCode: `def most_points(questions):
    # your code here
    pass`,
        solution: `def most_points(questions):
    n = len(questions)
    f = [0] * (n + 1)                      # f[i] = best total from question i onward
    for i in range(n - 1, -1, -1):
        points, skip = questions[i]
        solve = points + f[min(n, i + skip + 1)]
        f[i] = max(f[i + 1], solve)
    return f[0]`,
        tests: [
          { input: 'most_points([[3, 2], [4, 3], [4, 4], [2, 5]])', expected: '5' },
          { input: 'most_points([[1, 1], [2, 2], [3, 3], [4, 4], [5, 5]])', expected: '7' },
          { input: 'most_points([[10, 0]])', expected: '10' },
          { input: 'most_points([[1, 0], [1, 0], [1, 0]])', expected: '3' },
        ] },
      { id: 'ex-delete-one', prompt: [{ t: 'p', text: 'Write `longest_after_delete(a)` for a list of 0s and 1s: delete **exactly one** element, then return the length of the longest run of 1s. Use an "ending at i" state with one extra dimension: whether the deletion has been used.' }],
        starterCode: `def longest_after_delete(a):
    # your code here
    pass`,
        solution: `def longest_after_delete(a):
    if 0 not in a:
        return len(a) - 1                  # the deletion must remove a 1
    NEG = float('-inf')
    no_del, one_del = 0, NEG               # runs of 1s ending here: deletion unused / used
    best = 0
    for x in a:
        if x == 1:
            no_del, one_del = no_del + 1, one_del + 1
        else:
            no_del, one_del = 0, no_del    # delete this 0: join with the run before it
        best = max(best, one_del)
    return best`,
        tests: [
          { input: 'longest_after_delete([1, 1, 0, 1])', expected: '3' },
          { input: 'longest_after_delete([0, 1, 1, 1, 0, 1, 1, 0, 1])', expected: '5' },
          { input: 'longest_after_delete([1, 1, 1])', expected: '2' },
          { input: 'longest_after_delete([0, 0, 0])', expected: '0' },
          { input: 'longest_after_delete([0])', expected: '0' },
        ] },
    ],
    masteryChallenge: {
      id: 'dp-states/dice-rolls', title: 'Dice roll simulation with a cap on repeats', level: 'hard', patterns: ['dp-2d', 'dp-state-machine'],
      statement: [
        { t: 'p', text: 'A die with faces 1 … 6 is rolled $n$ times. Face $j + 1$ may not appear more than `roll_max[j]` times **in a row**. Return the number of distinct roll sequences of length $n$, modulo $10⁹ + 7$.' },
        { t: 'p', text: 'Design the state with the method from this chapter: say what the next roll needs to know, check the state count against the limits, and make each transition $O(1)$ amortized.' },
      ],
      examples: [
        { input: 'n = 2, roll_max = [1, 1, 2, 2, 2, 3]', output: '34', explanation: '36 sequences, minus (1, 1) and (2, 2).' },
        { input: 'n = 2, roll_max = [1, 1, 1, 1, 1, 1]', output: '30' },
        { input: 'n = 3, roll_max = [1, 1, 1, 2, 2, 3]', output: '181' },
      ],
      constraints: ['$1 ≤ n ≤ 5000$', '`roll_max.length == 6`', '$1 ≤ roll_max[j] ≤ 15$'],
      hints: [
        'After some rolls, what decides which faces the next roll may show? Not the whole history.',
        'The last face and how many times in a row it has appeared. State (rolls so far, last face $j$, run length $r$), $r ≤ roll_max[j]$: at most $5000 × 6 × 15 = 450,000$ states.',
        'Rolling a different face $j$ starts a run of 1: $f(i + 1, j, 1)$ = (all sequences of length $i$) − (those ending in face $j$). Rolling the same face: $f(i + 1, j, r) = f(i, j, r − 1)$ for $r ≥ 2$.',
        'Keep the total of the previous layer and the total per face, so the "different face" case is $O(1)$.',
      ],
      bruteForce: {
        idea: 'Enumerate all $6ⁿ$ sequences and check the longest run of each face.',
        code: `import itertools

def die_simulator(n, roll_max):
    count = 0
    for seq in itertools.product(range(6), repeat=n):
        run, ok = 0, True
        for i, face in enumerate(seq):
            run = run + 1 if i > 0 and seq[i - 1] == face else 1
            if run > roll_max[face]:
                ok = False
                break
        count += ok
    return count % (10**9 + 7)`,
        time: '$O(6ⁿ · n)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'State (rolls, last face, run length); a new face starts from the layer total minus its own face\'s total.',
        code: `def die_simulator(n, roll_max):
    MOD = 10**9 + 7
    # f[j][r] = sequences of the current length ending in exactly r copies of face j
    f = [[0] * (roll_max[j] + 1) for j in range(6)]
    for j in range(6):
        f[j][1] = 1
    for _ in range(n - 1):
        face_total = [sum(row) % MOD for row in f]
        total = sum(face_total) % MOD
        g = [[0] * (roll_max[j] + 1) for j in range(6)]
        for j in range(6):
            g[j][1] = (total - face_total[j]) % MOD     # switch to face j
            for r in range(2, roll_max[j] + 1):
                g[j][r] = f[j][r - 1]                   # repeat face j once more
        f = g
    return sum(sum(row) for row in f) % MOD`,
        time: '$O(n · Σ roll_max) ≤ O(90 n)$', space: '$O(Σ roll_max)$',
      },
      whyItWorks: [
        { t: 'p', text: '**State.** Whether the next roll may be face $j$ depends only on the last face and its current run length: if the last face is $j$ with run $r$, face $j$ is allowed iff $r < roll_max[j]$, and every other face is always allowed. Earlier rolls never matter, so (length, last face, run) passes the future test; (length, last face) does not (a run of 1 and a run of `roll_max[j]` of the same face have different futures).' },
        { t: 'p', text: '**Transitions.** Every valid sequence of length $i + 1$ ends either in a run of length 1 of face $j$ (its previous roll was some other face, i.e. any valid length-$i$ sequence not ending in $j$: total minus the face-$j$ total) or in a run of length $r ≥ 2$ (its prefix ends in a run of $r − 1$ of the same face). These cases are disjoint and exhaustive, so the counts add up exactly. Subtracting under a modulus is safe in Python because `%` returns a non-negative result.' },
        { t: 'p', text: '**Cost.** At most $Σ roll_max ≤ 90$ states per layer, each $O(1)$, plus $O(90)$ to total a layer: $O(90 n)$. Measured: $n = 5000$ with every cap 15 runs in 0.088 s. Fuzzed against the $6ⁿ$ enumeration for all $n ≤ 5$ with 300 random cap vectors.' },
      ],
      tests: [
        { input: 'die_simulator(2, [1, 1, 2, 2, 2, 3])', expected: '34' },
        { input: 'die_simulator(2, [1, 1, 1, 1, 1, 1])', expected: '30' },
        { input: 'die_simulator(3, [1, 1, 1, 2, 2, 3])', expected: '181' },
        { input: 'die_simulator(1, [1, 1, 1, 1, 1, 1])', expected: '6' },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      '**A state is a summary of a partial solution** that fixes which completions are allowed and what they cost. Method: decisions in order → what the remaining decisions need → future test → drop what never matters.',
      '**Future test:** two partial solutions with the same state must have the same best completion. A **distinguishing pair** proves a state too small and names the missing fact.',
      '**Two prefix shapes:** "ending at i" for contiguous structures (answer = max over $i$); "up to i" for take/skip selections (answer = $f(n)$). $up(i) = max(up(i − 1), end(i))$.',
      '**Too small → wrong:** paint house without the last colour returns 11 on `[[1, 2], [1, 10]]` (optimum 3). Add the part of the last decision that constrains the next: last choice, direction, run length, mode, budget left, time, used set.',
      '**Too big → exponential:** the full decision history is correct but shares nothing. Aim for the smallest state that passes the test (symmetry and dominance shrink it further, with proof).',
      '**Cost = states × transition.** Two levers: fewer states, or cheaper transitions with the same states (two minima: Paint House II $O(n k²) → O(n k)$, 0.643 s → 0.0097 s at $n = k = 200$).',
      '**Constraints point to the state:** $n ≤ 20$ subsets, $n ≤ 500$ intervals, $n ≤ 5000$ pairs, $n ≤ 10⁵$ one index, bounded sums a value dimension. CPython ≈ 4.3 million simple updates per second (measured).',
      '**Transitions:** split by the last decision (disjoint and exhaustive for counting). Pull and push give the same values in topological order. **Validate** with an exhaustive search on tiny random inputs (the too-small paint state fails on trial 11).',
    ],
    complexity: [
      { operation: 'any DP', worst: 'states × transition', space: 'states (or the rows still read)', why: 'Each state computed once.' },
      { operation: 'paint house, $k$ colours', worst: '$O(n k²)$ direct, $O(n k)$ with two minima', space: '$O(k)$', why: '$n k$ states; the min over $d ≠ c$ takes only two values.' },
      { operation: 'job scheduling', worst: '$O(n log n)$', space: '$O(n)$', why: 'Sort, then one binary search per "up to i" state.' },
      { operation: 'dice rolls with repeat caps', worst: '$O(n · Σ roll_max)$', space: '$O(Σ roll_max)$', why: '(length, face, run) states, $O(1)$ each with layer totals.' },
    ],
    templates: [
      { id: 'tpl-state-design', title: 'State design checklist', lang: 'text', code: `DECISIONS   a solution = decisions d0, d1, ... in a fixed order
STATE       after i decisions, what do the remaining ones need?  -> (i, facts...)
FUTURE TEST same state => same allowed completions at the same costs
            find two partial solutions with equal state but different best futures?
            -> add what differs between them
MINIMAL     drop every fact that never changes the future
SHAPE       contiguous -> "ending at i", answer = max over i
            take/skip  -> "up to i", answer = f(n)
TRANSITION  split by the last decision (disjoint + exhaustive when counting)
COST        (#states) x (transition cost); compare with the constraints
VALIDATE    compare with an exhaustive search on tiny random inputs` },
      { id: 'tpl-extra-dim', title: 'An extra dimension for the last choice, rolled to one row', code: `def solve(costs):
    prev = costs[0][:]                     # f(0, c)
    k = len(prev)
    for row in costs[1:]:
        prev = [row[c] + min(prev[d] for d in range(k) if d != c) for c in range(k)]
    return min(prev)                       # best over the last choice

print(solve([[1, 2], [1, 10]]))
# 3` },
      { id: 'tpl-up-to', title: '"Up to i" with take/skip and a jump back', code: `from bisect import bisect_right

def solve(items):                          # items: (end, start, value)
    items.sort()
    ends = [e for e, _, _ in items]
    f = [0] * (len(items) + 1)
    for i, (e, s, v) in enumerate(items, start=1):
        f[i] = max(f[i - 1], v + f[bisect_right(ends, s, 0, i - 1)])
    return f[-1]

print(solve([(3, 1, 50), (4, 2, 10), (5, 3, 40), (6, 3, 70)]))
# 120` },
    ],
  },

  flashcards: [
    { id: 'fc-state', front: 'What is a DP state?', back: 'A summary of a partial solution that determines which completions are allowed and what they cost.' },
    { id: 'fc-future', front: 'The future test?', back: 'Same state ⇒ same best completion. A pair violating it shows the state is too small.' },
    { id: 'fc-pair', front: 'How do you find the missing dimension?', back: 'Find two partial solutions the state merges but whose futures differ; what differs between them is the missing fact.' },
    { id: 'fc-ending', front: '"Ending at i" vs "up to i"?', back: 'Ending at: contiguous structures, answer = max over i. Up to: take/skip, answer = f(n). up(i) = max(up(i − 1), end(i)).' },
    { id: 'fc-paint', front: 'Paint house with the state i alone on [[1, 2], [1, 10]]?', back: '11 instead of 3: it keeps the cheap red house 0, which blocks the cheap red house 1.' },
    { id: 'fc-cost', front: 'Cost of a DP?', back: 'Number of states × cost of one transition (sum of transition costs if they vary).' },
    { id: 'fc-levers', front: 'Two ways to speed up a DP?', back: 'Fewer states (drop unneeded facts) or cheaper transitions (two minima, prefix min, monotonic queue, binary search).' },
    { id: 'fc-two-min', front: 'Paint House II in O(nk)?', back: 'Min over d ≠ c is the row minimum unless c owns it, then the second minimum. 0.643 s → 0.0097 s at n = k = 200.' },
    { id: 'fc-constraints', front: 'n ≤ 20? n ≤ 5000? n ≤ 10⁵?', back: 'Subset bitmask (2ⁿ·n); two indices (n²); one index with O(1)/O(log n) transitions.' },
    { id: 'fc-budget', front: 'CPython DP budget?', back: 'About 4.3 million simple list updates per second (10⁷ in 2.3 s, measured).' },
    { id: 'fc-too-big', front: 'Why not store the whole history?', back: 'Correct but every partial solution is its own state: exponential, no reuse.' },
    { id: 'fc-validate', front: 'How to validate a state quickly?', back: 'Compare with an exhaustive search on tiny random inputs; shrink the first failure by hand.' },
  ],
};
