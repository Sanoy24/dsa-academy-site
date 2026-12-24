// Chapter 80 · Recognizing DP Problems [Essential]. Data only (schema v1).
// A decision procedure (question type → decisions → state → overlap → cycle check → greedy check →
// budget), signals, twin problems, constraints table, family table with chapter links, problems that
// look like DP but are not (and the reverse), classification drills. Computed counterexamples:
// cheapest-first with values, memo "infinity while in progress" on a button machine (4 vs 3), greedy
// stone game (−3 vs +1). CPython budget (about 4.3 million simple updates per second) is from chapter 66.
// Problems used: ice cream bars (LC 1833), good strings (2466), button machine, longest arithmetic
// subsequence (1027), job schedule difficulty (1335), stone game III (1406), points with cost (1937),
// stacking cuboids (1691); exercises integer break (343), wiggle subsequence (376), partition array for
// maximum sum (1043).

const G = (cells, highlight = []) => ({ kind: 'grid', cells, highlight });

const BUTTONS = {
  kind: 'graph', directed: true, nodes: ['0', '1', '2', '3', '4', '5'],
  edges: [['1', '0'], ['0', '5'], ['5', '4'], ['4', '3'], ['3', '2'], ['1', '2'], ['2', '4']],
  highlight: ['1', '2', '4', '3'],
};

export default {
  schemaVersion: 1,
  id: 'recognizing-dp',

  // A — objectives
  objectives: [
    'Apply a fixed **decision procedure** to a new problem: question type, decisions, state, overlap, cycles, greedy check, budget.',
    'Read the **signals** in a statement that suggest DP, and know which of them are unreliable on their own.',
    'Separate DP from **greedy**, **backtracking**, **graph search** and other techniques by comparing twin problems that differ in one detail.',
    'Infer the target complexity, and often the state, from the **constraints**.',
    'Map a problem shape to a **DP family** and to the chapter that teaches it.',
    'Spot problems that look like DP but have a simpler or a different solution, and DP problems that do not look like DP.',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'knapsack': 'Items under a budget, and why greedy by ratio fails for whole items.',
    'lis': 'The "best chain ending at $i$" state and the sort-then-chain idea.',
    'string-dp': 'Two-index states over prefixes of two sequences.',
    'tree-dp': 'States attached to the vertices of a tree, combined from the children.',
    'dp-state-machine': 'A position plus a small mode.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'A doctor does not try every treatment in turn. They ask a few questions in a fixed order, and each answer removes whole groups of explanations: "How long have you had it? Does it hurt when you press here?" Only then do they choose a treatment. The questions are simple, but the order matters, and an experienced doctor also knows which symptoms mislead.' },
    { t: 'p', text: 'In an interview nobody tells you "this is a knapsack". You see a story about ice cream, robots or stones, and the first five minutes decide the rest. The previous chapters taught the treatments. This one teaches the diagnosis: which questions to ask, in which order, and which look-alikes to rule out. You will classify many problems **before** writing any code, because choosing the wrong technique costs far more time than writing the right one.' },
  ],

  // D — deep explanation
  deep: [
    {
      id: 'procedure', title: 'The decision procedure', label: 'essential',
      blocks: [
        { t: 'p', text: 'Work through seven questions. Each has a possible exit to another technique.' },
        { t: 'table', head: ['Ask', 'If the answer is …', 'then'], rows: [
          ['1. What is asked?', 'every solution, listed', '[backtracking](#backtracking): the output itself is exponential'],
          ['', 'best value, number of ways, or possible?', 'continue'],
          ['2. What are the decisions, in what order?', 'no order you can fix', 'sort first, or think of sets, intervals or graphs'],
          ['3. What do the remaining decisions need to know?', 'the entire history', 'backtracking, or a mask if $n ≤ 20$'],
          ['', 'a few small facts', 'that is the state'],
          ['4. Do different histories meet in one state?', 'never', 'plain recursion or divide and conquer'],
          ['5. Can a state be reached again from itself?', 'yes', 'graph search: BFS, 0-1 BFS or Dijkstra'],
          ['6. Is one choice provably safe?', 'yes, with a proof', '[greedy](#greedy)'],
          ['7. States × transitions within budget?', 'no', 'smaller state or faster transition'],
        ], caption: 'If you pass all seven, write the recurrence.' },
        { t: 'p', text: '**Why this order.** Question 1 is free and removes a whole category. Questions 2 and 3 produce the state, which is needed anyway. Question 5 comes before the greedy check because a cycle makes the recurrence meaningless, not just slow. Question 6 comes late on purpose: a greedy idea is easy to have and hard to prove, and with the recurrence in hand you own a correct reference to test it against.' },
        { t: 'callout', tone: 'note', title: 'What questions 3 and 4 really test', blocks: [
          { t: 'p', text: 'They are the two conditions of [What Dynamic Programming Is](#dp-foundations). "The remaining decisions need only the state" gives **optimal substructure**: the best completion does not depend on how the state was reached. "Different histories meet" is **overlapping subproblems**. Without the first, DP is wrong; without the second it is merely pointless.' },
        ] },
      ],
    },
    {
      id: 'signals', title: 'Signals in the statement, and how far to trust them', label: 'essential',
      blocks: [
        { t: 'table', head: ['Signal', 'Suggests', 'Trust'], rows: [
          ['"number of ways", often "modulo $10⁹ + 7$"', 'counting DP', 'high; sometimes a formula'],
          ['"minimum/maximum" + a sequence of choices', 'DP or greedy', 'medium: do question 6'],
          ['"is it possible to …" with sums or splits', 'feasibility DP', 'medium'],
          ['"subsequence"', 'DP over prefixes or endings', 'high'],
          ['"subarray", "substring"', 'window, prefix sums, Kadane', 'low for a table DP'],
          ['two strings or two sequences', 'two-index DP', 'high'],
          ['"both players play optimally"', 'game DP (or a formula)', 'high'],
          ['"at most $k$ times", "cooldown"', 'an extra dimension or mode', 'high'],
          ['"print all", "return every"', 'backtracking', 'high (not DP)'],
          ['"fewest moves/steps" between configurations', 'BFS', 'high (not DP) if moves are reversible'],
        ] },
        { t: 'p', text: 'The strongest signal is not a word but a structure: **a choice now changes which choices are available or what they cost later**, and the change can be described by something small. If a choice has no later effect, take the best one now (greedy). If the effect cannot be summarised, search.' },
        { t: 'predict', prompt: '"Return all ways to split a string into dictionary words." One word: which technique produces the output?', accept: ['backtracking', 'back tracking', 'dfs'], explain: 'The list itself can be exponentially long, so backtracking generates it. A DP that answers "can this suffix be split?" is still useful to prune dead ends. If the question were "how many ways", DP alone would do.' },
      ],
    },
    {
      id: 'twins', title: 'Twin problems: one changed word, another algorithm', label: 'essential',
      blocks: [
        { t: 'p', text: 'Comparing near-identical statements is the best training, because it isolates the detail that decides.' },
        { t: 'table', head: ['Story', 'Version A', 'Version B'], rows: [
          ['Buy items with a budget', 'most **items** → greedy, cheapest first', 'most **value** → [knapsack](#knapsack)'],
          ['Cross a grid of costs', 'only right/down → [grid DP](#dp-2d)', 'all four directions → [Dijkstra](#dijkstra)'],
          ['Choose compatible meetings', 'most meetings → greedy by end', 'most value → DP over sorted ends'],
          ['Merge piles two at a time', 'any two piles → Huffman (greedy)', 'only neighbours → [interval DP](#interval-dp)'],
          ['Reach a sum', '**contiguous** positives → sliding window', 'any **subset** → subset-sum DP'],
          ['Permutations with a rule', 'list them → backtracking', 'count them, $n ≤ 20$ → [bitmask DP](#bitmask-dp)'],
          ['Take weight from goods', 'fractions allowed → greedy by ratio', 'whole items → knapsack'],
        ] },
        { t: 'p', text: '**Greedy versus DP.** Both make a sequence of choices. Greedy commits to one choice without looking at the rest and needs a proof (an exchange or stays-ahead argument, see [Greedy Algorithms](#greedy)). DP evaluates all choices. In doubt, DP is the safe option, because it needs no such proof.' },
        { t: 'callout', tone: 'counterexample', title: 'Cheapest first stops working when values appear', blocks: [
          { t: 'p', text: 'With costs 1, 2 and 4 and budget 4, cheapest first buys two items (cost 3). That is the maximum **number**. Give the items values 1, 2 and 9: cheapest first collects 3, but the single item of cost 4 is worth 9. In version A an exchange proof works because all items count the same; values destroy it.' },
        ] },
        { t: 'p', text: '**Backtracking versus DP.** Both explore choices recursively. Write the recursion and look at its arguments: if the result depends only on a small argument list, add a cache and the backtracking **becomes** DP. If the function needs the whole partial solution (a board, a path), it stays backtracking.' },
        { t: 'p', text: '**Graph search versus DP.** Both have states and transitions. DP needs an order in which every state is final before it is used. A move that can be undone (step left after stepping right, +1 after −1) creates a cycle, and then there is no order. BFS and Dijkstra find a correct order while running: by distance.' },
      ],
    },
    {
      id: 'cycles', title: 'The cycle check', label: 'essential',
      blocks: [
        { t: 'p', text: 'Look for a quantity that **strictly increases** (or decreases) with every transition: the index, the remaining amount, the length of the interval, the number of chosen items. If there is one, the state graph is a DAG and DP works. If you cannot name one, suspect a cycle.' },
        { t: 'figure', diagram: BUTTONS, caption: 'A machine shows a value mod 6. Buttons: +5 and ×2. (Left out for readability: 2 → 1, 3 → 0, 4 → 2 and 0 → 0.) The circle 2 → 4 → 3 → 2 shows that "fewest presses" has no DP order. Shortest route from 1 to 3: 1 → 2 → 4 → 3.' },
        { t: 'callout', tone: 'counterexample', title: 'Memoizing a cyclic state graph', blocks: [
          { t: 'p', text: 'Fewest presses from 1 to 3 on this machine. A memoized DFS that marks states in progress as "infinite" returns 4; BFS returns 3. The DFS first follows 1 → 0 → 5 → 4. While 1 and 4 are unfinished it evaluates 2, whose two moves lead exactly to 1 and 4, so it stores "infinite" for 2. Back at 1, the route through 2 looks impossible, although it is the best one. Memoization is exact only on a DAG.' },
        ] },
        { t: 'p', text: '**Repairs.** (a) Use BFS for unit costs or Dijkstra for non-negative costs. (b) Add a counter that grows, such as "moves used so far", to the state: that is DP again, with more states ([Bellman-Ford](#bellman-ford) and "ways to stay in place" do this). It is the right choice when the number of moves is **given**. (c) For expected values, solve linear equations ([Advanced DP](#advanced-dp)).' },
      ],
    },
    {
      id: 'constraints', title: 'Reading the target complexity from the constraints', label: 'essential',
      blocks: [
        { t: 'p', text: 'Constraints are chosen so that the intended solution passes and the obvious slower one does not. They are a strong hint about the state. A rough budget is $10⁷$ to $10⁸$ simple steps for compiled languages and about $10⁷$ for CPython, which did about 4.3 million simple DP updates per second in [Designing States](#dp-states).' },
        { t: 'table', head: ['Constraint', 'Affordable', 'Typical state'], rows: [
          ['$n ≤ 12$', '$n!$, $3ⁿ$', 'permutations, submasks: brute force is fine'],
          ['$n ≤ 20$', '$2ⁿ · n$', 'a set of used items (bitmask)'],
          ['$n ≤ 40$', '$2^(n/2)$', 'not a DP: meet in the middle'],
          ['$n ≤ 100$ to $500$', '$n³$', 'intervals $[i, j]$ with a split; all pairs'],
          ['$n ≤ 5000$', '$n²$', 'two indices, or one index with a scan'],
          ['$n ≤ 10⁵$ or more', '$n log n$, $n$', 'one index with $O(1)$ or $O(log n)$ transition; or greedy'],
          ['sum or capacity $≤ 10⁴ … 10⁵$', '$n · W$', 'the amount is a dimension (knapsack)'],
          ['a value up to $10⁹ … 10¹⁸$', '$log$', 'digits, matrix power, formula; never a table over the value'],
          ['grid $≤ 300 × 300$ plus small $k$', '$r · c · k$', 'position and a counter'],
        ] },
        { t: 'p', text: '**Use every number.** An unusual small limit names a dimension. "At most $k ≤ 10$ removals", "colours $≤ 20$", "digits only": each is a state component waiting to be used. If your solution ignores a constraint, ask why it was given.' },
        { t: 'p', text: '**Limits of the hint.** Small constraints may only mean that the authors were generous. And $n ≤ 1000$ does not prove that $n²$ is needed; a linear greedy also passes. Constraints rule techniques **out** more reliably than they rule them in.' },
        { t: 'predict', prompt: 'You must choose a subset of $n ≤ 200$ items with total weight at most $W ≤ 10⁹$, and values $≤ 50$ each. A table over weight is impossible. What can index the table besides the item? (one word)', accept: ['value', 'the value', 'total value', 'values'], explain: 'Total value is at most 200 · 50 = 10,000. Let the state be (item, value) and store the **smallest weight** that reaches it: about 2 million updates. Swapping what is stored and what is indexed is a standard move when one quantity is huge.' },
      ],
    },
    {
      id: 'families', title: 'From problem shape to DP family', label: 'essential',
      blocks: [
        { t: 'p', text: 'Once DP is likely, find the family by asking "what does a partial solution look like?".' },
        { t: 'table', head: ['Partial solution', 'State', 'Family'], rows: [
          ['a prefix of one sequence', '$f(i)$', '[1D DP](#dp-1d)'],
          ['a prefix, plus a mode', '$f(i, mode)$', '[State-machine DP](#dp-state-machine)'],
          ['a chain ending at an element', 'best ending at $i$', '[LIS](#lis)'],
          ['a cell of a grid', '$f(r, c)$', '[Grid DP](#dp-2d)'],
          ['prefixes of two sequences', '$f(i, j)$', '[String DP](#string-dp)'],
          ['chosen items and a budget', '$f(i, amount)$', '[Knapsack](#knapsack)'],
          ['a prefix cut into $k$ groups', '$f(k, i)$ + last cut', '1D DP with layers; [faster](#advanced-dp)'],
          ['a contiguous range', '$f(i, j)$ by length', '[Interval DP](#interval-dp)'],
          ['a subtree', '$f(v, choice)$', '[Tree DP](#tree-dp)'],
          ['a set of used items', '$f(mask, …)$', '[Bitmask DP](#bitmask-dp)'],
          ['a prefix of digits below a bound', '$f(pos, tight, …)$', '[Digit DP](#digit-dp)'],
          ['a vertex of a DAG', '$f(v)$', '[DP on a DAG](#advanced-dp)'],
          ['allowed intermediate vertices', '$f(k, i, j)$', '[Floyd-Warshall](#floyd-warshall)'],
          ['a position in a game', 'best margin for the player to move', 'game DP: this chapter'],
        ] },
        { t: 'p', text: '**Families combine.** "Shortest path visiting all rooms with at most two keys" is a position plus a mask. Name the parts and multiply the sizes.' },
        { t: 'p', text: '**Games.** When two players alternate and both play optimally, store the best **difference** (player to move minus opponent) from each position. After my move the opponent faces a position worth $f(next)$ to them, so it is worth $−f(next)$ to me:' },
        { t: 'formula', text: 'f(position) = max over moves of ( gain(move) − f(position after the move) )' },
        { t: 'p', text: 'One function serves both players because the roles are symmetric.' },
      ],
    },
    {
      id: 'lookalikes', title: 'It looks like DP, but …', label: 'essential',
      blocks: [
        { t: 'list', items: [
          '**A greedy proof exists.** Most ice cream bars for your money; fewest jumps to the end of an array; most meetings in one room. The DP is correct but too slow for $n = 10⁵$.',
          '**The states form a cycle.** Fewest moves on a board, fewest operations with an "undo" among them. BFS or Dijkstra.',
          '**The answer has a closed form.** Paths in an empty grid are $C(r + c − 2, r − 1)$. Splitting $n$ into a sum with maximum product uses mostly 3s (coding exercise 1). DP on small cases is a good way to **discover** such a formula.',
          '**"Minimise the largest part."** Splitting an array into $k$ parts with the smallest maximum sum has a correct $O(k n²)$ DP. [Binary search on the answer](#binary-search-on-answer) needs only $O(n log S)$.',
          '**Contiguous and monotone.** "Shortest subarray with sum at least $t$" with positive numbers is a sliding window.',
          '**No overlap.** In a balanced divide and conquer, every subproblem is different, so a cache never hits.',
        ] },
        { t: 'callout', tone: 'tip', title: 'A slower DP is not a failure', blocks: [
          { t: 'p', text: 'For the first and fourth type, the DP is correct. State it, compare its cost with the constraints, and then improve. It also serves as the oracle for a greedy you are not sure about.' },
        ] },
        { t: 'p', text: '**The reverse: it does not look like DP, but it is.**' },
        { t: 'list', items: [
          '**Assign + or − to numbers** to reach a target: a subset-sum in disguise ([Knapsack](#knapsack)).',
          '**Scheduling jobs over days** with a cost per day: cutting a prefix into groups (problem 5).',
          '**Two optimal players:** a DP over positions with alternating signs (problem 6).',
          '**Stacking boxes** in three dimensions: sort, then a longest-chain DP (mastery challenge).',
          '**"Longest subsequence" that a greedy seems to solve:** without a proof, the table is safer.',
        ] },
      ],
    },
    {
      id: 'interview', title: 'The first five minutes of an interview', label: 'essential',
      blocks: [
        { t: 'list', ordered: true, items: [
          '**Restate** the problem with a small example, and ask for the constraints if they are missing.',
          '**Classify aloud:** "We want a maximum over a sequence of choices. A choice affects later costs only through the last column. That suggests DP over (row, column)."',
          '**Rule out the neighbours:** one sentence each on greedy (with a counterexample if you have one) and graph search ("rows only increase, so there is no cycle").',
          '**Write the recurrence** in words and symbols: state, transition, base, answer.',
          '**Compute the cost** and compare it with the constraints. Improve the transition only now.',
          '**Code**, then trace the small example.',
        ] },
        { t: 'p', text: 'If you are stuck at step 2, write the brute-force recursion. Its arguments are the candidates for the state, and removing arguments that never influence the result is exactly state design. The recursion with a cache is already an acceptable solution in most interviews.' },
        { t: 'p', text: '**Checking a greedy in one minute.** Try inputs with two or three elements in which the locally best choice blocks something better: one big item against two small ones, a cheap step before an expensive one, ties. If no small counterexample appears, try to prove an exchange. If that also fails, use DP.' },
      ],
    },
    {
      id: 'drills', title: 'Drills: classify before coding', label: 'essential',
      blocks: [
        { t: 'p', text: 'For each statement, decide on the technique before opening the answer. Say the state or the reason, not just a name.' },
        { t: 'predict', prompt: '**1.** Fewest moves to turn one combination of a 5-wheel lock into another, where each move turns one wheel by one step and some combinations are forbidden. DP, greedy, backtracking or BFS?', accept: ['bfs', 'breadth-first search', 'graph search', 'breadth first search'], explain: 'Every move can be undone, so the states form cycles. Unit cost: BFS over the $10⁵$ combinations.' },
        { t: 'predict', prompt: '**2.** $n ≤ 10⁵$ children with greed factors and $m$ cookies: satisfy as many children as possible. DP or greedy?', accept: ['greedy'], explain: 'Sort both and give the smallest sufficient cookie to the least greedy child. An exchange argument proves it, and $10⁵$ rules out a two-index table.' },
        { t: 'predict', prompt: '**3.** In how many ways can you climb exactly $n$ steps with jumps of 1, 3 or 4, for $n ≤ 10¹⁵$? Which tool replaces the 1D table? (two words)', accept: ['matrix exponentiation', 'matrix power', 'matrix powers', 'fast exponentiation', 'matrix multiplication'], explain: 'It is a 1D counting DP with constant coefficients, but the table would need $10¹⁵$ entries. A 4 × 4 matrix power takes about 50 squarings.' },
        { t: 'predict', prompt: '**4.** Given two DNA strings of length 2000, find the longest string that can be obtained from both by deleting characters. Which DP family? (chapter name or abbreviation)', accept: ['lcs', 'string dp', 'string', 'longest common subsequence', 'two-string dp', 'dp-subsequence', 'subsequence dp'], explain: 'Deleting characters means subsequence; two strings mean two prefix indices. $2000² = 4 · 10⁶$ cells.' },
        { t: 'predict', prompt: '**5.** Assign 15 workers to 15 tasks with a cost table, one task each, minimum total cost. Which DP family?', accept: ['bitmask', 'bitmask dp', 'bit mask', 'subset dp', 'mask'], explain: '15 is the hint: the state is the set of tasks already used, $2¹⁵ · 15 ≈ 5 · 10⁵$ transitions. (The Hungarian algorithm handles larger sizes.)' },
        { t: 'predict', prompt: '**6.** A tree of $10⁵$ offices: choose offices for a party so that no one attends with their direct boss, maximising total fun. Which DP family?', accept: ['tree', 'tree dp', 'dp on trees', 'tree-dp'], explain: 'For each vertex keep two values: best with the vertex and best without it. Children are independent once the choice at the parent is fixed.' },
        { t: 'predict', prompt: '**7.** Shortest contiguous block of a **positive** array whose sum is at least $t$, $n ≤ 10⁵$. DP or sliding window?', accept: ['sliding window', 'window', 'two pointers', 'sliding-window'], explain: 'Contiguous, and extending the block only increases the sum: the window start never moves back.' },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { diagram: { kind: 'tree', root: 'q1', nodes: [
      { id: 'q1', label: 'all?', children: ['bt', 'q3'] },
      { id: 'bt', label: 'list' },
      { id: 'q3', label: 'few?', children: ['q5', 'mask'] },
      { id: 'q5', label: 'loop', children: ['bfs', 'q6'] },
      { id: 'mask', label: 'set' },
      { id: 'bfs', label: 'BFS' },
      { id: 'q6', label: 'safe', children: ['gr', 'dp'] },
      { id: 'gr', label: 'GR' },
      { id: 'dp', label: 'DP' },
    ], highlight: ['q1', 'q3', 'q5', 'q6', 'dp'] }, caption: 'The procedure as a tree. "all?": must all solutions be listed (left: backtracking)? "few?": do a few facts suffice as the state (right: set of items, or search)? "loop": can a state repeat (left: BFS/Dijkstra)? "safe": is one choice provably safe (left: GR, greedy)? What remains is DP.' },
    { diagram: BUTTONS, caption: 'A cyclic state graph (value mod 6, buttons +5 and ×2). No quantity grows with every move, so there is no order for a DP; BFS finds 1 → 2 → 4 → 3.' },
    { diagram: G([['', '4', '1', '3', '2'], ['1 day', '4', '4', '4', '4'], ['2 days', '·', '5', '7', '6']], [[2, 4], [1, 3]]), caption: 'Job difficulties [4, 1, 3, 2] over 2 days (problem 5). Rows are layers (number of days), columns are prefixes. 6 = first three jobs on day 1 (4) + last job on day 2 (2). The interactive DP-table visualizer is planned for Stage 4.' },
  ],

  // F — code
  code: [
    {
      id: 'overlap', title: 'Do histories meet? Counting calls and distinct states',
      code: `def profile(moves, start):
    """Explore the plain recursion from start. Returns (calls, distinct states)."""
    calls, seen = 0, set()
    def go(state):
        nonlocal calls
        calls += 1
        seen.add(state)
        for nxt in moves(state):
            go(nxt)
    go(start)
    return calls, len(seen)

# ways to climb 18 steps with jumps 1, 2, 3: the state is what is left
climb = lambda left: [left - j for j in (1, 2, 3) if j <= left]
print(profile(climb, 18))

# permutations of 7 items, state = the order so far / the set of used items
order = lambda used: [used + (x,) for x in range(7) if x not in used]
subset = lambda used: [used | {x} for x in range(7) if x not in used]
print(profile(order, ()), profile(subset, frozenset()))

# merge sort's subproblems never repeat
halves = lambda r: [(r[0], sum(r) // 2), (sum(r) // 2, r[1])] if r[1] - r[0] > 1 else []
print(profile(halves, (0, 64)))
# (78652, 19)
# (13700, 13700) (13700, 128)
# (127, 127)`,
      walkthrough: [
        { lines: [1, 11], text: 'Run the brute-force recursion on a small input and count. Many calls on few states means a cache will help.' },
        { lines: [13, 15], text: 'Climbing: 78,652 calls, 19 states. A clear DP.' },
        { lines: [17, 20], text: 'The same recursion with two state designs. With the full order nothing repeats; with the set of used items, $2⁷ = 128$ states. The state decides whether there is overlap.' },
        { lines: [22, 24], text: 'Divide and conquer: 127 calls, 127 different ranges. Caching gains nothing.' },
      ],
    },
    {
      id: 'cycle', title: 'Is the state graph a DAG?',
      code: `from collections import deque

def has_cycle(moves, start):
    """Can some state reachable from start be reached again from itself?"""
    GREY, BLACK = 1, 2
    colour = {start: GREY}
    stack = [(start, iter(moves(start)))]
    while stack:
        state, it = stack[-1]
        for nxt in it:
            if colour.get(nxt) == GREY:
                return True                   # an edge back into the current path
            if nxt not in colour:
                colour[nxt] = GREY
                stack.append((nxt, iter(moves(nxt))))
                break
        else:
            colour[state] = BLACK
            stack.pop()
    return False

def fewest_bfs(moves, start, target):         # right for unit costs, cycles or not
    dist = {start: 0}
    queue = deque([start])
    while queue:
        s = queue.popleft()
        if s == target:
            return dist[s]
        for nxt in moves(s):
            if nxt not in dist:
                dist[nxt] = dist[s] + 1
                queue.append(nxt)
    return -1

def fewest_memo(moves, start, target):        # wrong on cycles
    memo = {}
    def go(s):
        if s == target:
            return 0
        if s not in memo:
            memo[s] = float('inf')            # "in progress"
            memo[s] = 1 + min((go(n) for n in moves(s)), default=float('inf'))
        return memo[s]
    return go(start)

buttons = lambda v: [(v + 5) % 6, v * 2 % 6]
down = lambda n: [m for m in (n - 1, n // 2, n // 3) if 0 <= m < n]
print(has_cycle(buttons, 1), fewest_memo(buttons, 1, 3), fewest_bfs(buttons, 1, 3))
print(has_cycle(down, 100), fewest_memo(down, 100, 0), fewest_bfs(down, 100, 0))
# True 4 3
# False 5 5`,
      walkthrough: [
        { lines: [3, 20], text: 'The three-colour DFS of [Cycle Detection](#cycle-detection), on an implicit graph given by a `moves` function. Use it on a small instance when you are unsure.' },
        { lines: [35, 44], text: 'The usual patch. On the button machine it stores a value computed while another state was unfinished.' },
        { lines: [46, 49], text: 'Every move of `down` makes the number smaller, so that graph is a DAG and both methods agree.' },
      ],
      tests: [
        { input: 'has_cycle(lambda x: [x + 1] if x < 5 else [], 0)', expected: 'False' },
        { input: 'has_cycle(lambda x: [(x + 1) % 5], 0)', expected: 'True' },
        { input: 'fewest_bfs(buttons, 0, 0)', expected: '0' },
      ],
    },
    {
      id: 'refute', title: 'Refute a greedy automatically',
      code: `from itertools import product

def first_disagreement(candidate, oracle, inputs):
    for x in inputs:
        got, want = candidate(*x), oracle(*x)
        if got != want:
            return x, got, want
    return None

def best_value(items, budget):                # oracle: DP over the budget
    best = [0] * (budget + 1)
    for cost, value in items:
        for b in range(budget, cost - 1, -1):
            best[b] = max(best[b], best[b - cost] + value)
    return best[budget]

def cheapest_first(items, budget):
    total = 0
    for cost, value in sorted(items):
        if cost <= budget:
            budget -= cost
            total += value
    return total

pairs = list(product((1, 2, 3), (1, 2, 3)))   # (cost, value)
with_values = (([a, b], w) for a in pairs for b in pairs for w in range(1, 6))
counting = (([(a, 1), (b, 1), (c, 1)], w) for a, b, c in product((1, 2, 3), repeat=3) for w in range(1, 8))
print(first_disagreement(cheapest_first, best_value, with_values))
print(first_disagreement(cheapest_first, best_value, counting))
# (([(1, 1), (1, 2)], 1), 1, 2)
# None`,
      walkthrough: [
        { lines: [3, 8], text: 'Compare a candidate with a correct reference on all tiny inputs, in order, and return the first difference.' },
        { lines: [25, 26], text: 'With values, a two-item counterexample appears at once: two items of cost 1 with values 1 and 2, budget 1.' },
        { lines: [27, 29], text: 'With all values equal to 1 (just counting items) no difference is found. That is evidence, not a proof; the exchange argument in problem 1 is the proof.' },
      ],
      tests: [
        { input: 'best_value([(1, 1), (2, 2), (4, 9)], 4)', expected: '9' },
        { input: 'cheapest_first([(1, 1), (2, 2), (4, 9)], 4)', expected: '3' },
      ],
    },
    {
      id: 'game', title: 'The game family: best margin for the player to move',
      code: `def best_margin(piles, max_take=3):
    """Players alternately take 1..max_take piles from the front. First player's margin."""
    n = len(piles)
    f = [0] * (n + 1)                         # f[i]: margin for the player to move at pile i
    for i in range(n - 1, -1, -1):
        gain, best = 0, float('-inf')
        for take in range(1, min(max_take, n - i) + 1):
            gain += piles[i + take - 1]
            best = max(best, gain - f[i + take])
        f[i] = best
    return f[0]

def greedy_margin(piles, max_take=3):         # wrong: always take the largest prefix sum
    margin, sign, i = 0, 1, 0
    while i < len(piles):
        options = [sum(piles[i:i + t]) for t in range(1, min(max_take, len(piles) - i) + 1)]
        t = options.index(max(options)) + 1
        margin += sign * max(options)
        sign, i = -sign, i + t
    return margin

print(best_margin([-1, -1, -3]), greedy_margin([-1, -1, -3]))
print(best_margin([1, 2, 3, 7]))
# 1 -3
# -1`,
      walkthrough: [
        { lines: [4, 10], text: 'The front index only grows, so there is no cycle. The minus sign switches to the opponent\'s point of view.' },
        { lines: [13, 20], text: 'Greedy takes −1 (the largest prefix sum) and is left with the −3 in the end. Taking −1 and −1 leaves −3 to the opponent: margin $−2 − (−3) = 1$.' },
      ],
      tests: [
        { input: 'best_margin([1, 2, 3, -9])', expected: '15' },
        { input: 'best_margin([5])', expected: '5' },
        { input: 'best_margin([1, 2, 3, 6])', expected: '0' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'any DP', worst: 'states × transitions', space: 'states (or fewer when rolled)', why: 'Each state is computed once and scans its choices once. This one product answers question 7 of the procedure.' },
      { operation: 'plain recursion on the same choices', worst: 'choices^depth', space: 'depth', why: 'Without a cache every history is explored separately.' },
      { operation: 'greedy', worst: 'usually $O(n log n)$', space: '$O(1)$ to $O(n)$', why: 'One pass after sorting. Only correct with a proof.' },
      { operation: 'BFS over states', worst: '$O(states + moves)$', space: '$O(states)$', why: 'Same order of cost as a DP over these states, and it tolerates cycles (unit costs).' },
      { operation: 'Dijkstra over states', worst: '$O(moves · log states)$', space: '$O(states)$', why: 'A heap finds the order that a DAG would give for free.' },
      { operation: 'backtracking', worst: '$O(solutions · size)$ at least', space: 'depth', why: 'It must write every solution, so no method can be faster than the output.' },
    ],
    notes: [
      { t: 'p', text: '**Estimating before coding.** Multiply the sizes of the state components, then the number of choices. Example: $f(k, i)$ with $k ≤ 10$ days, $i ≤ 300$ jobs and $O(i)$ cuts: $10 · 300 · 300 / 2 = 4.5 · 10⁵$ steps, about 0.1 s in CPython at 4.3 million updates per second. If the product exceeds the budget by a factor of $n$, improve the transition; if by a factor of $10⁶$, the state is wrong.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Most bars or most joy?', level: 'beginner',
      problem: [{ t: 'p', text: 'Ice cream bars cost 1, 2 and 4. You have 4 coins. (a) Buy as many bars as possible. (b) The bars give joy 1, 2 and 9; maximise joy. Classify both.' }],
      steps: [
        { text: '**Question:** a maximum, not a list. **Decisions:** for each bar, buy or not. **State:** coins left. Both versions look like a 0/1 knapsack.' },
        { text: '**Cycle?** No: the bar index grows.' },
        { text: '**Safe choice in (a)?** Take the cheapest bar. If an optimal set does not contain it, swap it for any bar in the set: the count is unchanged and the cost does not rise. So greedy is safe: bars 1 and 2, count 2.' },
        { text: '**Safe choice in (b)?** The swap now changes the joy. Cheapest first gives 3; the bar of cost 4 alone gives 9. Knapsack it is.', state: G([['coins', '0', '1', '2', '3', '4'], ['bars', '0', '1', '1', '2', '2'], ['joy', '0', '1', '2', '3', '9']], [[1, 5], [2, 5]]) },
      ],
      takeaway: 'The exchange argument is the test. If the swapped objects count equally, greedy may work; if they carry values, it usually does not.',
    },
    {
      title: 'Counting strings built from blocks', level: 'easy',
      problem: [{ t: 'p', text: 'Build a string by repeatedly appending "0" (one character) or "11" (two characters). How many different strings have length 2 or 3?' }],
      steps: [
        { text: '**Question:** number of ways → counting DP is likely.' },
        { text: '**Decisions:** the last block. **State:** only the current length matters for the future.' },
        { text: '**Recurrence:** $f(len) = f(len − 1) + f(len − 2)$, $f(0) = 1$. Different block sequences give different strings, because a string of 0s and pairs of 1s can be read back uniquely from the left.' },
        { text: '$f$: 1, 1, 2, 3. Answer $f(2) + f(3) = 5$: 00, 11, 000, 011, 110.', state: G([['len', '0', '1', '2', '3'], ['f', '1', '1', '2', '3']], [[1, 3], [1, 4]]) },
      ],
      takeaway: 'For counting, check that each object is produced exactly once: disjoint and exhaustive last steps.',
    },
    {
      title: 'The tempting recurrence on a machine with two buttons', level: 'medium',
      problem: [{ t: 'p', text: 'A display shows a value mod 6. Button A adds 5, button B doubles (both mod 6). Fewest presses from 1 to 3?' }],
      steps: [
        { text: 'It reads like coin change: $f(v) = 1 + min(f(v + 5), f(2v))$, $f(3) = 0$.' },
        { text: '**Cycle check:** is there a quantity that grows with every press? Values wrap around: 1 → 0 → 5 → 4 → 3 → 2 → 1. No. So $f$ is circularly defined.', state: BUTTONS },
        { text: 'The memoized version with "infinite while in progress" returns 4 (1 → 0 → 5 → 4 → 3).' },
        { text: '**BFS:** distance 0: {1}. Distance 1: {0, 2}. Distance 2: {5, 4}. Distance 3: {3}. Answer 3, by 1 → 2 → 4 → 3.' },
      ],
      takeaway: 'Ask for the quantity that always grows. If there is none, use graph search over the same states.',
    },
    {
      title: 'A schedule that is really a partition', level: 'hard',
      problem: [{ t: 'p', text: 'Jobs with difficulties [4, 1, 3, 2] must be done in order, over exactly 2 days, at least one job a day. A day costs its hardest job. Minimise the total.' }],
      steps: [
        { text: 'The word "schedule" suggests greedy or a heap. But the order is fixed, so the only decision is **where to cut**: a prefix split into groups.' },
        { text: '**State:** $f(d, i)$ = least cost for the first $i$ jobs in $d$ days. The future needs nothing about earlier days. **Transition:** the last day does jobs $j … i − 1$: $f(d − 1, j) + max(jobs[j … i − 1])$.' },
        { text: 'One day: prefix maxima 4, 4, 4, 4.' },
        { text: 'Two days: $f(2, 2) = 4 + 1 = 5$. $f(2, 3) = min(4 + max(1, 3), 4 + 3) = 7$. $f(2, 4) = min(4 + 3, 4 + 3, 4 + 2) = 6$.', state: G([['i', '1', '2', '3', '4'], ['d = 1', '4', '4', '4', '4'], ['d = 2', '·', '5', '7', '6']], [[2, 4], [1, 3]]) },
        { text: '**Budget:** $n ≤ 300$, $d ≤ 10$: $d n²/2 = 4.5 · 10⁵$. Fine.' },
      ],
      takeaway: 'Translate the story into its decisions. "Fixed order, consecutive groups" is the partition family whatever the words are.',
    },
    {
      title: 'Thinking aloud: maximum points with a moving cost', level: 'interview',
      problem: [{ t: 'p', text: '"Pick one cell per row of an $m × n$ grid. You gain its points, and pay $|c₁ − c₂|$ for the columns of consecutive rows. Maximise the total; $m · n ≤ 10⁵$." Go from statement to algorithm.' }],
      steps: [
        { text: '**Classify:** a maximum over one choice per row. A choice affects the future only through its column. State: (row, column). Rows increase, so there is no cycle.' },
        { text: '**Greedy?** Taking each row\'s largest value ignores the distance. On [[0, 0, 3], [4, 0, 0]] both row maxima give $3 + 4 − 2 = 5$, still the best here; with [[2, 0, 3], [4, 0, 0]] they give 5, but column 0 twice gives 6. Refuted.' },
        { text: '**Recurrence:** $f(r, c) = p[r][c] + max$ over $k$ of $f(r − 1, k) − |c − k|$. Cost $O(m n²)$: two rows of 50,000 columns need $2.5 · 10⁹$ steps. Too slow by a factor of $n$: improve the transition.' },
        { text: '**Split the absolute value:** for $k ≤ c$ the term is $(f(k) + k) − c$. The best from the left satisfies $L(c) = max(f(c), L(c − 1) − 1)$, and symmetrically from the right. Two sweeps per row.', state: G([['k', '0', '1', '2'], ['f', '2', '0', '3'], ['L', '2', '1', '3'], ['R', '2', '2', '3'], ['max', '2', '2', '3']], [[4, 1]]) },
        { text: '**Result:** $O(m n)$ time, $O(n)$ space. For the second row [4, 0, 0]: 6, 2, 3 → answer 6.' },
      ],
      takeaway: 'Correct recurrence first, cost second, optimisation third, each justified by the constraints.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'misconception', title: '"Minimum or maximum means DP"', blocks: [
      { t: 'p', text: 'Greedy, binary search on the answer, BFS, Dijkstra and flows also optimise. The words say what is wanted, not how the choices interact. Run the procedure.' },
    ] },
    { kind: 'mistake', title: 'Trusting a greedy because the samples pass', blocks: [
      { t: 'p', text: 'Statement examples are small and friendly. On [−1, −1, −3] the "take the most now" player loses by 3 where the optimal player wins by 1. Either prove the exchange or test against an exhaustive solution on all tiny inputs.' },
    ] },
    { kind: 'mistake', title: 'Memoizing over a cyclic state graph', blocks: [
      { t: 'p', text: 'The function does not crash if you mark states in progress, it returns wrong values (4 instead of 3 presses). Name the quantity that grows; if you cannot, use BFS or Dijkstra.' },
    ] },
    { kind: 'mistake', title: 'Putting the history into the state', blocks: [
      { t: 'p', text: 'A cache keyed by the path so far never hits. In the first listing the ordered version makes as many different states as calls, the set version has 128. Ask which part of the history still matters.' },
    ] },
    { kind: 'misconception', title: '"Subarray and subsequence are the same"', blocks: [
      { t: 'p', text: 'A subarray is contiguous: $n²/2$ candidates, often solved by a window or prefix sums. A subsequence may skip elements: $2ⁿ$ candidates, usually DP. Confirm which one is meant before anything else.' },
    ] },
    { kind: 'edge-case', title: 'Impossible instances', blocks: [
      { t: 'p', text: 'More days than jobs, no reachable target, an empty input: decide what to return and keep infinity (not 0) for unreachable states. A 0 would look like a very good solution to a minimum.' },
    ] },
    { kind: 'interview-pitfall', title: 'Naming a family instead of explaining the state', blocks: [
      { t: 'p', text: '"It is a knapsack" is a label. The interviewer wants "after the first $i$ items only the remaining capacity matters, because …". The label can be wrong in a detail; the explanation shows it.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'dp-1d', note: 'A prefix of one sequence, also in $k$ layers when it is cut into groups.' },
    { pattern: 'dp-2d', note: 'Two indices: a grid cell, or prefixes of two sequences.' },
    { pattern: 'knapsack', note: 'Items with a budget or target sum that is small enough to index a table.' },
    { pattern: 'dp-subsequence', note: 'Skipping is allowed: decide per element, remember the last chosen one or a second index.' },
    { pattern: 'greedy', note: 'The main look-alike. It needs an exchange or stays-ahead proof.' },
    { pattern: 'bfs', note: 'Fewest moves when states can repeat: the same states, another order.' },
    { pattern: 'backtracking', note: 'When all solutions must be listed, or no small state exists.' },
  ],

  // K — problems
  problems: [
    {
      id: 'recognizing-dp/ice-cream', title: 'Maximum ice cream bars', level: 'beginner', patterns: ['greedy', 'sorting'],
      statement: [{ t: 'p', text: 'Bar $i$ costs `costs[i]` and you have `coins`. Return the largest number of bars you can buy (each at most once). **First classify:** which technique do the constraints allow?' }],
      examples: [
        { input: 'costs = [1, 3, 2, 4, 1], coins = 7', output: '4', explanation: '1 + 1 + 2 + 3 = 7.' },
        { input: 'costs = [10, 6, 8], coins = 5', output: '0' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁵$', '$1 ≤ costs[i] ≤ 10⁵$', '$1 ≤ coins ≤ 10⁸$'],
      hints: [
        'It looks like 0/1 knapsack with value 1 per item. How large would the table be?',
        '$n · coins = 10¹³$: impossible. Which bar can always be part of an optimal purchase?',
        'Sort and buy the cheapest while the money lasts.',
      ],
      bruteForce: {
        idea: 'Treat it as a knapsack: a DP over the money. Correct, but far too large for the constraints.',
        code: `def max_ice_cream(costs, coins):
    best = [0] * (coins + 1)
    for c in costs:
        for b in range(coins, c - 1, -1):
            best[b] = max(best[b], best[b - c] + 1)
    return best[coins]`,
        time: '$O(n · coins)$', space: '$O(coins)$',
      },
      optimized: {
        idea: 'Cheapest first.',
        code: `def max_ice_cream(costs, coins):
    bought = 0
    for c in sorted(costs):
        if c > coins:
            break
        coins -= c
        bought += 1
    return bought`,
        time: '$O(n log n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Exchange.** Let an optimal purchase have $k$ bars. Replace its bars, in sorted order, by the $k$ cheapest bars: the $i$-th cheapest bar of all costs at most as much as the $i$-th cheapest bar of the purchase. The total does not rise, so the $k$ cheapest bars are affordable, and greedy buys at least $k$. The argument uses that every bar counts 1. With different values it fails, and the problem becomes a real knapsack. The lesson: the DP was correct, but the constraints ($10¹³$ cells) said that something simpler exists.' },
      ],
      tests: [
        { input: 'max_ice_cream([1, 3, 2, 4, 1], 7)', expected: '4' },
        { input: 'max_ice_cream([10, 6, 8], 5)', expected: '0' },
        { input: 'max_ice_cream([1, 6, 3, 1, 2, 5], 20)', expected: '6' },
      ],
    },
    {
      id: 'recognizing-dp/good-strings', title: 'Count ways to build good strings', level: 'easy', patterns: ['dp-1d'],
      statement: [{ t: 'p', text: 'Start with an empty string. Repeatedly append either `zero` characters "0" or `one` characters "1". A string is good if its length is between `low` and `high`. Return the number of different good strings, modulo $10⁹ + 7$.' }],
      examples: [
        { input: 'low = 3, high = 3, zero = 1, one = 1', output: '8' },
        { input: 'low = 2, high = 3, zero = 1, one = 2', output: '5', explanation: '00, 11, 000, 110, 011.' },
      ],
      constraints: ['$1 ≤ low ≤ high ≤ 10⁵$', '$1 ≤ zero, one ≤ low$'],
      hints: [
        '"Number of different strings, modulo …": a counting DP.',
        'The future depends only on the current length.',
        '$f(len) = f(len − zero) + f(len − one)$; add up $f(low … high)$.',
      ],
      bruteForce: {
        idea: 'Generate all strings and put them into a set.',
        code: `def count_good_strings(low, high, zero, one):
    good = set()
    def build(s):
        if len(s) > high:
            return
        if len(s) >= low:
            good.add(s)
        build(s + '0' * zero)
        build(s + '1' * one)
    build('')
    return len(good) % (10**9 + 7)`,
        time: '$O(2^(high))$', space: '$O(2^(high))$',
      },
      optimized: {
        idea: '1D counting DP over the length.',
        code: `def count_good_strings(low, high, zero, one):
    MOD = 10**9 + 7
    f = [1] + [0] * high                  # f[0] = 1: the empty string
    for length in range(1, high + 1):
        if length >= zero:
            f[length] += f[length - zero]
        if length >= one:
            f[length] += f[length - one]
        f[length] %= MOD
    return sum(f[low:high + 1]) % MOD`,
        time: '$O(high)$', space: '$O(high)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Split the strings of a given length by their last block. The two groups are disjoint, because the last character differs, and together they cover everything. So the numbers of **block sequences** add. They equal the numbers of **strings** because a string has only one block sequence: its last character tells which block was last; remove it and repeat. Without this uniqueness (for example blocks "0" and "00") the DP would count some strings twice.' },
      ],
      tests: [
        { input: 'count_good_strings(3, 3, 1, 1)', expected: '8' },
        { input: 'count_good_strings(2, 3, 1, 2)', expected: '5' },
        { input: 'count_good_strings(5, 5, 2, 4)', expected: '0' },
        { input: 'count_good_strings(18, 20, 10, 1)', expected: '34' },
      ],
    },
    {
      id: 'recognizing-dp/button-machine', title: 'The two-button machine', level: 'medium', patterns: ['bfs'],
      statement: [{ t: 'p', text: 'A display shows an integer from 0 to $m − 1$. Button A changes $v$ to $(v + a)$ mod $m$, button B changes it to $(v · b)$ mod $m$. Return the fewest presses to get from `start` to `target`, or −1. **First classify:** why is $f(v) = 1 + min(f(v + a), f(v · b))$ not a DP?' }],
      examples: [
        { input: 'm = 6, start = 1, target = 3, a = 5, b = 2', output: '3', explanation: '1 → 2 → 4 → 3.' },
        { input: 'm = 10, start = 1, target = 4, a = 2, b = 3', output: '-1', explanation: 'From an odd value both buttons lead to an odd value.' },
      ],
      constraints: ['$1 ≤ m ≤ 10⁵$', '$0 ≤ start, target, a, b < m$'],
      hints: [
        'Which quantity grows with every press? None: values wrap around.',
        'There are only $m$ states with two moves each. The recurrence is a system on a graph with cycles.',
        'All presses cost 1: BFS from `start`.',
      ],
      bruteForce: {
        idea: 'Try all press sequences by increasing length. A shortest one never repeats a value, so its length is at most m − 1.',
        code: `from itertools import product

def fewest_presses(m, start, target, a, b):
    for length in range(m):
        for presses in product('AB', repeat=length):
            v = start
            for p in presses:
                v = (v + a) % m if p == 'A' else v * b % m
            if v == target:
                return length
    return -1`,
        time: '$O(2^m · m)$', space: '$O(m)$',
      },
      optimized: {
        idea: 'Breadth-first search over the values.',
        code: `from collections import deque

def fewest_presses(m, start, target, a, b):
    dist = [-1] * m
    dist[start] = 0
    queue = deque([start])
    while queue:
        v = queue.popleft()
        if v == target:
            return dist[v]
        for w in ((v + a) % m, v * b % m):
            if dist[w] == -1:
                dist[w] = dist[v] + 1
                queue.append(w)
    return -1`,
        time: '$O(m)$', space: '$O(m)$',
      },
      whyItWorks: [
        { t: 'p', text: 'The states are the $m$ values, the moves are edges of cost 1. BFS reaches states in order of distance ([Breadth-First Search](#bfs)), so the first time the target leaves the queue its distance is minimal. The recurrence is a true statement about the distances, but it gives no order of evaluation: 1 → 0 → 5 → 4 → 3 → 2 → 1 is a cycle. A memoized version with "infinite while in progress" returns 4 on the first example. BFS costs the same as a DP over these states would.' },
      ],
      tests: [
        { input: 'fewest_presses(6, 1, 3, 5, 2)', expected: '3' },
        { input: 'fewest_presses(10, 1, 4, 2, 3)', expected: '-1' },
        { input: 'fewest_presses(7, 3, 3, 1, 1)', expected: '0' },
        { input: 'fewest_presses(9, 1, 8, 1, 2)', expected: '3' },
      ],
    },
    {
      id: 'recognizing-dp/longest-arithmetic', title: 'Longest arithmetic subsequence', level: 'medium', patterns: ['dp-subsequence', 'hash-counting'],
      statement: [{ t: 'p', text: 'Return the length of the longest subsequence of `nums` whose consecutive elements all differ by the same amount (which may be negative or 0).' }],
      examples: [
        { input: 'nums = [3, 6, 9, 12]', output: '4' },
        { input: 'nums = [20, 1, 15, 3, 10, 5, 8]', output: '4', explanation: '20, 15, 10, 5.' },
      ],
      constraints: ['$2 ≤ n ≤ 1000$', '$0 ≤ nums[i] ≤ 500$'],
      hints: [
        '"Subsequence": DP. Is "longest ending at $i$" enough to decide what may follow?',
        'No: the next element depends on the difference. Add it to the state.',
        '$f(i, d) = 1 + f(j, d)$ for $j < i$ and $d = nums[i] − nums[j]$, where a missing entry counts as 1.',
      ],
      bruteForce: {
        idea: 'Check every subsequence.',
        code: `from itertools import combinations

def longest_arithmetic(nums):
    for size in range(len(nums), 2, -1):
        for seq in combinations(nums, size):
            if len({y - x for x, y in zip(seq, seq[1:])}) == 1:
                return size
    return min(2, len(nums))`,
        time: '$O(2ⁿ · n)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'For every index, a dictionary from difference to best length ending there.',
        code: `def longest_arithmetic(nums):
    f = []                                # f[i][d]: longest ending at i with difference d
    best = 1
    for i, x in enumerate(nums):
        f.append({})
        for j in range(i):
            d = x - nums[j]
            f[i][d] = max(f[i].get(d, 0), f[j].get(d, 1) + 1)
            best = max(best, f[i][d])
    return best`,
        time: '$O(n²)$', space: '$O(n²)$ (at most 1001 differences per index)',
      },
      whyItWorks: [
        { t: 'p', text: '**State.** "Longest ending at $i$" as in [LIS](#lis) fails the future test: with nums 1, 5, 9 and then 13 or 10, what may follow 9 depends on the difference used so far. With $(i, d)$ the next element is determined. **Transition.** A subsequence with difference $d$ ending at $i$ either has length 2 (previous element $j$, no entry yet: $1 + 1$) or extends one ending at $j$. All $j < i$ are tried. **Budget.** $1000²/2 = 5 · 10⁵$ dictionary updates. The value limit 500 means at most 1001 differences, so an array would also do.' },
      ],
      tests: [
        { input: 'longest_arithmetic([3, 6, 9, 12])', expected: '4' },
        { input: 'longest_arithmetic([9, 4, 7, 2, 10])', expected: '3' },
        { input: 'longest_arithmetic([20, 1, 15, 3, 10, 5, 8])', expected: '4' },
        { input: 'longest_arithmetic([5, 5, 5, 1])', expected: '3' },
      ],
    },
    {
      id: 'recognizing-dp/job-difficulty', title: 'Minimum difficulty of a job schedule', level: 'hard', patterns: ['dp-1d'],
      statement: [{ t: 'p', text: 'Jobs must be done in the given order over exactly `days` days, at least one per day. The difficulty of a day is its hardest job. Return the minimum sum of daily difficulties, or −1 if there are fewer jobs than days.' }],
      examples: [
        { input: 'jobs = [6, 5, 4, 3, 2, 1], days = 2', output: '7', explanation: 'Five jobs on day 1 (6), the last on day 2 (1).' },
        { input: 'jobs = [9, 9, 9], days = 4', output: '-1' },
      ],
      constraints: ['$1 ≤ n ≤ 300$', '$1 ≤ days ≤ 10$', '$0 ≤ jobs[i] ≤ 1000$'],
      hints: [
        'The order is fixed. What exactly do you decide?',
        'Only the positions of the cuts: a prefix is split into groups. State: (days used, jobs done).',
        'Scan the start of the last day from right to left and update the maximum on the way: $O(1)$ per cut.',
      ],
      bruteForce: {
        idea: 'Try every set of cut positions.',
        code: `from itertools import combinations

def min_difficulty(jobs, days):
    n, best = len(jobs), float('inf')
    for cuts in combinations(range(1, n), days - 1):
        ends = (0,) + cuts + (n,)
        best = min(best, sum(max(jobs[a:b]) for a, b in zip(ends, ends[1:])))
    return best if n >= days else -1`,
        time: '$O(C(n − 1, days − 1) · n)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Layered partition DP.',
        code: `def min_difficulty(jobs, days):
    n = len(jobs)
    if n < days:
        return -1
    INF = float('inf')
    f = [0] + [INF] * n                   # 0 days: only 0 jobs possible
    for _ in range(days):
        g = [INF] * (n + 1)
        for i in range(1, n + 1):
            hardest = 0
            for j in range(i - 1, -1, -1):           # the last day does jobs j..i-1
                hardest = max(hardest, jobs[j])
                g[i] = min(g[i], f[j] + hardest)
        f = g
    return f[n]`,
        time: '$O(days · n²)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Every schedule has a last day, which does some non-empty block $j … i − 1$; the earlier days form a schedule of the first $j$ jobs in one day less. Their costs add and do not influence each other, so an optimal schedule contains an optimal earlier part (cut and paste). Infinity marks prefixes that cannot be split into that many days. $10 · 300²/2 = 4.5 · 10⁵$ steps. A monotonic stack reduces this to $O(days · n)$, which these constraints do not require.' },
      ],
      tests: [
        { input: 'min_difficulty([6, 5, 4, 3, 2, 1], 2)', expected: '7' },
        { input: 'min_difficulty([9, 9, 9], 4)', expected: '-1' },
        { input: 'min_difficulty([7, 1, 7, 1, 7, 1], 3)', expected: '15' },
        { input: 'min_difficulty([11, 111, 22, 222, 33, 333, 22, 222, 11, 111], 6)', expected: '599' },
      ],
    },
    {
      id: 'recognizing-dp/stone-game-iii', title: 'Stone game III', level: 'hard', patterns: ['dp-1d'],
      statement: [{ t: 'p', text: 'Alice and Bob alternately take 1, 2 or 3 stones from the **front** of the row `values` (values may be negative) and add them to their score. Alice starts, both play optimally. Return "Alice", "Bob" or "Tie".' }],
      examples: [
        { input: 'values = [1, 2, 3, 7]', output: '"Bob"', explanation: 'Alice takes at most 6, Bob gets the 7.' },
        { input: 'values = [1, 2, 3, -9]', output: '"Alice"' },
      ],
      constraints: ['$1 ≤ n ≤ 5 · 10⁴$', '$−1000 ≤ values[i] ≤ 1000$'],
      hints: [
        '"Both play optimally": a DP over positions. What describes a position?',
        'Only the index of the first remaining stone. The scores so far do not change the best play.',
        '$f(i) = max$ over 1 to 3 stones of (their sum) $− f(next)$.',
      ],
      bruteForce: {
        idea: 'Play out the game tree with both scores.',
        code: `def stone_game_iii(values):
    n = len(values)
    def play(i, scores, turn):            # final (alice, bob) under optimal play
        if i == n:
            return scores
        results = []
        for take in range(1, min(3, n - i) + 1):
            s = list(scores)
            s[turn] += sum(values[i:i + take])
            results.append(play(i + take, tuple(s), 1 - turn))
        return max(results, key=lambda r: r[turn] - r[1 - turn])
    a, b = play(0, (0, 0), 0)
    return 'Alice' if a > b else 'Bob' if b > a else 'Tie'`,
        time: '$O(3ⁿ)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Margin DP from the end; only three values are kept.',
        code: `def stone_game_iii(values):
    f1 = f2 = f3 = 0                      # margins at i + 1, i + 2, i + 3
    n = len(values)
    for i in range(n - 1, -1, -1):
        best = values[i] - f1
        if i + 1 < n:
            best = max(best, values[i] + values[i + 1] - f2)
        if i + 2 < n:
            best = max(best, values[i] + values[i + 1] + values[i + 2] - f3)
        f1, f2, f3 = best, f1, f2
    return 'Alice' if f1 > 0 else 'Bob' if f1 < 0 else 'Tie'`,
        time: '$O(n)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: 'The final margin is (points so far) + (margin from the rest). The first part is fixed, so both players play the rest as if starting fresh: the index is a sufficient state. For the player to move, taking stones of total $s$ and handing over position $k$ gives $s − f(k)$, because the opponent then secures $f(k)$ for themselves. The index grows with every move, so the state graph is a DAG. Greedy (take the largest prefix sum) fails: on $[−1, −1, −3]$ it ends at −3 instead of +1.' },
      ],
      tests: [
        { input: 'stone_game_iii([1, 2, 3, 7])', expected: "'Bob'" },
        { input: 'stone_game_iii([1, 2, 3, -9])', expected: "'Alice'" },
        { input: 'stone_game_iii([1, 2, 3, 6])', expected: "'Tie'" },
        { input: 'stone_game_iii([-1, -1, -3])', expected: "'Alice'" },
      ],
    },
    {
      id: 'recognizing-dp/points-with-cost', title: 'Maximum number of points with cost', level: 'interview', patterns: ['dp-2d'],
      statement: [{ t: 'p', text: 'Pick exactly one cell in each row of the grid `points`. You gain the cell values and lose $|c₁ − c₂|$ for every pair of consecutive rows with chosen columns $c₁$ and $c₂$. Return the maximum total.' }],
      examples: [
        { input: 'points = [[1, 2, 3], [1, 5, 1], [3, 1, 1]]', output: '9', explanation: '3 + 5 + 3 − 1 − 1.' },
        { input: 'points = [[1, 5], [2, 3], [4, 2]]', output: '11', explanation: '5 + 3 + 4 − 0 − 1.' },
      ],
      constraints: ['$1 ≤ m, n$ and $m · n ≤ 10⁵$', '$0 ≤ points[r][c] ≤ 10⁵$'],
      hints: [
        'State: (row, column). The plain transition scans all previous columns: $O(m n²)$.',
        'Treat previous columns to the left and to the right separately; then the absolute value disappears.',
        'From the left: $L(c) = max(f(c), L(c − 1) − 1)$. From the right likewise.',
      ],
      bruteForce: {
        idea: 'Try every choice of columns.',
        code: `from itertools import product

def max_points(points):
    best = float('-inf')
    for cols in product(range(len(points[0])), repeat=len(points)):
        total = sum(row[c] for row, c in zip(points, cols))
        total -= sum(abs(a - b) for a, b in zip(cols, cols[1:]))
        best = max(best, total)
    return best`,
        time: '$O(n^m · m)$', space: '$O(m)$',
      },
      optimized: {
        idea: 'Row by row, with one sweep from each side.',
        code: `def max_points(points):
    n = len(points[0])
    f = points[0][:]
    for row in points[1:]:
        reach = f[:]                      # best f[k] - |c - k| over all k
        for c in range(1, n):
            reach[c] = max(reach[c], reach[c - 1] - 1)
        for c in range(n - 2, -1, -1):
            reach[c] = max(reach[c], reach[c + 1] - 1)
        f = [p + r for p, r in zip(row, reach)]
    return max(f)`,
        time: '$O(m · n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'After choosing a cell in row $r$, the future depends only on its column, so $f(r, c)$ is a sufficient state. The transition needs $max$ over $k$ of $f(k) − |c − k|$. The left sweep computes the maximum over $k ≤ c$: moving one column further away costs 1 more for every candidate alike, so their order never changes. The right sweep, applied to the same array, adds the candidates $k > c$. A value that travels left and then right (or the reverse) only pays a longer detour, so it never exceeds the true value, and the direct route is always included. This is exact. Each row costs three passes.' },
      ],
      tests: [
        { input: 'max_points([[1, 2, 3], [1, 5, 1], [3, 1, 1]])', expected: '9' },
        { input: 'max_points([[1, 5], [2, 3], [4, 2]])', expected: '11' },
        { input: 'max_points([[2, 0, 3], [4, 0, 0]])', expected: '6' },
        { input: 'max_points([[7]])', expected: '7' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'mcq', id: 'kc-list', prompt: [{ t: 'p', text: '"Return **all** subsets of `nums` that sum to `target`." Which technique produces the answer?' }], options: [
        { text: 'Backtracking', correct: true, why: 'The output can contain exponentially many subsets, and each must be written. DP could prune, not replace it.' },
        { text: 'Subset-sum DP alone', correct: false, why: 'It answers "is there one?" or "how many?", not "which ones?".' },
        { text: 'Greedy', correct: false, why: 'Greedy produces one solution at best.' },
        { text: 'BFS for the shortest path', correct: false, why: 'Nothing is being minimised.' },
      ] },
      { type: 'mcq', id: 'kc-cycle', prompt: [{ t: 'p', text: 'You write $f(x) = 1 + min(f(x − 1), f(x + 1), f(2x))$ for the fewest operations. What is the main problem?' }], options: [
        { text: 'States depend on each other in a cycle, so there is no evaluation order', correct: true, why: '$f(x)$ needs $f(x + 1)$, which needs $f(x)$. Use BFS over the numbers.' },
        { text: 'It has too many states', correct: false, why: 'Bounding the range fixes that, but the circular definition remains.' },
        { text: 'The minimum should be a maximum', correct: false, why: 'Fewest operations is a minimum.' },
        { text: 'Nothing: add `@cache`', correct: false, why: 'The recursion would never end; with an "in progress" marker it can return wrong values.' },
      ] },
      { type: 'short', id: 'kc-n20', prompt: [{ t: 'p', text: 'A problem about choosing and ordering items has $n ≤ 18$. Which kind of state is the constraint pointing to? (one word)' }], accept: ['bitmask', 'mask', 'subset', 'set', 'bitmask dp', 'subsets'], why: '$2¹⁸ · 18² ≈ 8.5 · 10⁷$ at most: the set of used items, usually with the last one.' },
      { type: 'truefalse', id: 'kc-greedy', prompt: [{ t: 'p', text: 'If a greedy solution passes all examples in the statement, it is safe to submit without further checks.' }], answer: false, why: 'Examples are small. Prove an exchange, or compare with an exhaustive solution on all tiny inputs.' },
    ],
    mcqs: [
      { type: 'complexity', id: 'cx-target', prompt: [{ t: 'p', text: 'A problem has $n ≤ 400$ and asks for the best way to merge **neighbouring** elements. Which complexity is probably intended?' }], options: [
        { text: '$O(n³)$', correct: true, why: 'Intervals with a split point: $400³/6 ≈ 10⁷$ steps.' },
        { text: '$O(2ⁿ)$', correct: false, why: '$2⁴⁰⁰$ is impossible.' },
        { text: '$O(n log n)$', correct: false, why: 'Possible in principle, but then the limit would be about $10⁵$. Neighbour merges usually have no greedy.' },
        { text: '$O(n!)$', correct: false, why: 'That is the brute force over merge orders.' },
      ] },
      { type: 'mcq', id: 'mcq-twin', prompt: [{ t: 'p', text: 'A robot crosses a grid of non-negative costs from the top-left to the bottom-right corner. Which change turns the DP into Dijkstra?' }], options: [
        { text: 'It may also move left and up', correct: true, why: 'Then cells can be revisited: no row-by-row order exists.' },
        { text: 'Some cells are blocked', correct: false, why: 'Blocked cells get infinite cost; the order remains.' },
        { text: 'It may also move diagonally down-right', correct: false, why: 'Still a DAG: rows and columns never decrease.' },
        { text: 'You must return the path', correct: false, why: 'Store the choice per cell and walk back.' },
      ] },
      { type: 'trace', id: 'trace-margin', prompt: [{ t: 'p', text: 'Players alternately take 1 or 2 stones from the front. What does this print?' }], code: `v = [4, 1, 5, 2]
f = [0] * 6
for i in range(3, -1, -1):
    f[i] = v[i] - f[i + 1]
    if i + 1 < 4:
        f[i] = max(f[i], v[i] + v[i + 1] - f[i + 2])
print(f[:4])`, answer: '[0, 4, 7, 2]', why: '$f(3) = 2$. $f(2) = max(5 − 2, 5 + 2 − 0) = 7$. $f(1) = max(1 − 7, 1 + 5 − 2) = 4$. $f(0) = max(4 − 4, 4 + 1 − 7) = 0$: a tie, although the first pile is large.' },
      { type: 'mcq', id: 'mcq-family', prompt: [{ t: 'p', text: '"Cut a string of digits into exactly $k$ numbers to maximise their sum, $n ≤ 200$, $k ≤ 10$." Which state fits?' }], options: [
        { text: '$f(k, i)$: best for the first $i$ digits cut into $k$ numbers', correct: true, why: 'Partition family: the last number starts at some $j < i$.' },
        { text: '$f(mask)$ over the digits', correct: false, why: '$2²⁰⁰$ sets, and the order is fixed: no set is needed.' },
        { text: '$f(i, sum)$', correct: false, why: 'The sum is what we optimise and it is huge; it should be the stored value, not an index.' },
        { text: '$f(i)$: best for the first $i$ digits', correct: false, why: 'The number of cuts used so far changes what is allowed later. The state is too small.' },
      ] },
      { type: 'mcq', id: 'mcq-lookalike', prompt: [{ t: 'p', text: '"Split an array of $10⁵$ positive numbers into $k$ consecutive parts so that the **largest** part sum is as small as possible." Best plan?' }], options: [
        { text: 'Binary search on the answer with a greedy check', correct: true, why: '"Can it be done with maximum $x$?" is monotone in $x$ and takes one pass.' },
        { text: 'The partition DP $f(k, i)$ with a scan', correct: false, why: 'Correct, but $k · 10¹⁰$ steps are too many.' },
        { text: 'Backtracking over the cuts', correct: false, why: 'Exponentially many cut sets.' },
        { text: 'Sort the array first', correct: false, why: 'Parts are consecutive in the given order; sorting changes the problem.' },
      ] },
    ],
    conceptual: [
      { id: 'con-procedure', question: 'You see an unknown optimisation problem. Describe how you decide between DP, greedy, backtracking and graph search, and which observation rules out each one.',
        modelAnswer: [
          { t: 'p', text: 'First the output: if all solutions must be listed, it is backtracking, because the output is exponential. Otherwise I define the decisions in an order and ask what the remaining decisions need to know. If that is a small set of facts, it is the state; if it is the entire history, there is no small state and I search with pruning (or use a mask for $n ≤ 20$). Then I look for a quantity that grows with every transition. If a state can recur, a DP has no evaluation order, and I use BFS for unit costs or Dijkstra for non-negative costs. If the states form a DAG and different histories share states, DP is correct. Finally I ask whether one choice is always safe. If I can prove an exchange, greedy is simpler and faster; a small counterexample rules it out. The cost, states × transitions, is compared with the constraints.' },
        ],
        rubric: ['Output type', 'State and future test', 'Cycle check with a growing quantity', 'Greedy needs a proof, counterexample otherwise', 'Budget'] },
      { id: 'con-twins', question: 'Give two pairs of twin problems (same story, one detail changed) that need different techniques, and explain precisely which property the change destroys.',
        modelAnswer: [
          { t: 'p', text: 'Budget purchases: maximising the **number** of items is greedy, cheapest first, since swapping any bought item for a cheaper one keeps the count. With **values**, the swap can lower the total: costs 1, 2, 4 with values 1, 2, 9 and budget 4 give 3 for greedy and 9 for the optimum. The exchange property is lost and knapsack DP is needed. Grid crossing: with right and down moves, rows plus columns grow with each step, so the cells form a DAG and one sweep suffices. With four directions a cell can be reached again; the growing quantity is lost, there is no DP order, and Dijkstra determines the order by distance.' },
        ],
        rubric: ['Two valid pairs', 'Named property for each', 'A numerical counterexample', 'Correct technique for each version'] },
    ],
    codingExercises: [
      { id: 'ex-integer-break', prompt: [{ t: 'p', text: 'Write `integer_break(n)`: split $n ≥ 2$ into at least two positive integers and return the maximum product ($n ≤ 10⁵$; Python integers may get large). Discover the pattern with a small DP first, then use it. The solution shows the formula; test yours against the DP.' }],
        starterCode: `def integer_break(n):
    # your code here
    pass`,
        solution: `def integer_break(n):
    if n <= 3:
        return n - 1                      # a split is mandatory: 1*1, 1*2
    # a part p >= 5 can be split into 3 and p - 3 with 3(p - 3) > p; 4 = 2 * 2;
    # a part 1 is wasted; three 2s are worse than two 3s (8 < 9)
    q, r = divmod(n, 3)
    if r == 0:
        return 3 ** q
    if r == 1:
        return 3 ** (q - 1) * 4
    return 3 ** q * 2`,
        tests: [
          { input: 'integer_break(2)', expected: '1' },
          { input: 'integer_break(3)', expected: '2' },
          { input: 'integer_break(10)', expected: '36' },
          { input: 'integer_break(8)', expected: '18' },
        ] },
      { id: 'ex-wiggle', prompt: [{ t: 'p', text: 'Write `wiggle_length(nums)`: the length of the longest subsequence whose consecutive differences strictly alternate in sign (one element counts as 1). Classify first: which two facts about the last element matter? Then find an $O(n)$ solution.' }],
        starterCode: `def wiggle_length(nums):
    # your code here
    pass`,
        solution: `def wiggle_length(nums):
    up = down = 1                         # longest so far whose last step went up / down
    for prev, cur in zip(nums, nums[1:]):
        if cur > prev:
            up = down + 1
        elif cur < prev:
            down = up + 1
    return max(up, down) if nums else 0`,
        tests: [
          { input: 'wiggle_length([1, 7, 4, 9, 2, 5])', expected: '6' },
          { input: 'wiggle_length([1, 17, 5, 10, 13, 15, 10, 5, 16, 8])', expected: '7' },
          { input: 'wiggle_length([1, 2, 3, 4])', expected: '2' },
          { input: 'wiggle_length([3, 3, 3])', expected: '1' },
        ] },
      { id: 'ex-partition-max', prompt: [{ t: 'p', text: 'Write `max_sum_after_partition(a, k)`: cut `a` into consecutive blocks of length at most `k`, then replace every element by the maximum of its block. Return the largest possible sum. Which family is it, and what is the state?' }],
        starterCode: `def max_sum_after_partition(a, k):
    # your code here
    pass`,
        solution: `def max_sum_after_partition(a, k):
    f = [0]                               # f[i]: best sum for the first i elements
    for i in range(1, len(a) + 1):
        best = biggest = 0
        for size in range(1, min(k, i) + 1):          # the last block a[i-size:i]
            biggest = max(biggest, a[i - size])
            best = max(best, f[i - size] + biggest * size)
        f.append(best)
    return f[-1]`,
        tests: [
          { input: 'max_sum_after_partition([1, 15, 7, 9, 2, 5, 10], 3)', expected: '84' },
          { input: 'max_sum_after_partition([1, 4, 1, 5, 7, 3, 6, 1, 9, 9, 3], 4)', expected: '83' },
          { input: 'max_sum_after_partition([1], 1)', expected: '1' },
        ] },
    ],
    masteryChallenge: {
      id: 'recognizing-dp/stack-cuboids', title: 'Maximum height by stacking cuboids', level: 'hard', patterns: ['dp-subsequence', 'sorting'],
      statement: [
        { t: 'p', text: 'Each `cuboids[i]` has three dimensions. You may rotate every cuboid freely (choose which dimensions are width, length and height). Cuboid $i$ may stand on cuboid $j$ if its width, length **and** height are at most those of $j$. Choose any subset and stack it as high as possible. Return the height.' },
        { t: 'p', text: 'Before coding, write down the family, the state, why no cycle can occur and the intended complexity.' },
      ],
      examples: [
        { input: 'cuboids = [[50,45,20],[95,37,53],[45,23,12]]', output: '190', explanation: 'Heights 95 + 50 + 45.' },
        { input: 'cuboids = [[38,25,45],[76,35,3]]', output: '76', explanation: 'Neither fits on the other.' },
      ],
      constraints: ['$1 ≤ n ≤ 100$', '$1 ≤$ dimensions $≤ 100$'],
      hints: [
        'It is about a chain of compatible objects: which chapter?',
        'The unusual rule that the **height** must also not increase is a gift. What happens if every cuboid has its dimensions sorted, with the largest as height?',
        'Prove that sorting the dimensions never hurts, then sort the cuboids and find the heaviest chain as in LIS.',
      ],
      bruteForce: {
        idea: 'Build stacks recursively with every rotation of every unused cuboid.',
        code: `from itertools import permutations

def max_height(cuboids):
    def place(used, base):                # best height that can stand on base
        best = 0
        for i, c in enumerate(cuboids):
            if i not in used:
                for w, l, h in permutations(c):
                    if w <= base[0] and l <= base[1] and h <= base[2]:
                        best = max(best, h + place(used | {i}, (w, l, h)))
        return best
    big = float('inf')
    return place(frozenset(), (big, big, big))`,
        time: '$O(n! · 6ⁿ)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Sort the dimensions of each cuboid, sort the cuboids, then a heaviest-chain DP.',
        code: `def max_height(cuboids):
    boxes = sorted(sorted(c) for c in cuboids)        # largest dimension = height
    f = []                                # f[i]: best stack with box i at the bottom
    for i, (w, l, h) in enumerate(boxes):
        above = 0
        for j in range(i):
            if boxes[j][1] <= l and boxes[j][2] <= h:  # width <= w by sorting
                above = max(above, f[j])
        f.append(above + h)
    return max(f)`,
        time: '$O(n²)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Sorting the dimensions never hurts.** Suppose in some valid stack cuboid $X$ stands on $Y$, so in the chosen rotations each dimension of $X$ is at most the matching one of $Y$. Then the smallest of $X$ is at most the smallest of $Y$, and the same for the middle and the largest: the $r$-th smallest of $Y$ has $r$ values of $Y$ at or below it, each dominating a matching value of $X$, so $X$ has at least $r$ values at or below it. So the stack stays valid when all cuboids use sorted dimensions, and every height becomes the largest dimension, which is no smaller. An optimal stack of this form exists.' },
        { t: 'p', text: '**Chain DP.** Now "fits on" is a componentwise comparison of fixed triples. After lexicographic sorting, a box can only stand on an equal or later one, because componentwise $≤$ implies lexicographic $≤$. So the order of indices is a topological order, and there is no cycle. $f(i) = h + max f(j)$ over the $j < i$ that fit is the LIS recurrence with weights. Identical boxes can stack in index order.' },
        { t: 'p', text: '**Diagnosis in one line:** maximum over subsets; what fits next depends only on the last box; sorted order removes cycles; no safe greedy choice; $n = 100$ allows $n²$.' },
      ],
      tests: [
        { input: 'max_height([[50, 45, 20], [95, 37, 53], [45, 23, 12]])', expected: '190' },
        { input: 'max_height([[38, 25, 45], [76, 35, 3]])', expected: '76' },
        { input: 'max_height([[7, 11, 17], [7, 17, 11], [11, 7, 17], [11, 17, 7], [17, 7, 11], [17, 11, 7]])', expected: '102' },
        { input: 'max_height([[1, 2, 3]])', expected: '3' },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      '**Procedure:** (1) list, optimise, count or decide? (2) decisions in an order; (3) what does the future need; (4) do histories meet; (5) can a state recur; (6) is one choice provably safe; (7) states × transitions within budget.',
      '**Exits:** list all → backtracking. Full history needed → search or mask. States recur → BFS/Dijkstra. Safe choice with a proof → greedy. No overlap → divide and conquer.',
      '**The core signal** is structural: a choice changes later options or costs, and the change has a small description. Words like "minimum" prove nothing.',
      '**Cycle check:** name a quantity that grows with every transition (index, length, amount, set size). A memo over a cyclic graph returned 4 presses instead of 3.',
      '**Greedy check:** look for a two- or three-element counterexample, compare with an exhaustive oracle, prove an exchange. Counting items: greedy; values: knapsack.',
      '**Constraints → state:** $n ≤ 20$ masks; $≤ 500$ intervals; $≤ 5000$ pairs; $≤ 10⁵$ one index or greedy; bounded sums index a table; $10¹⁸$ means digits, matrix powers or a formula.',
      '**Shape → family:** prefix, prefix + mode, chain, grid cell, two prefixes, items + budget, $k$ groups, range, subtree, set, digits, DAG vertex, game position (best margin, minus sign for the opponent).',
      '**Look-alikes:** "minimise the maximum part" → binary search on the answer; contiguous + positive → window; undoable moves → BFS. **Disguises:** signs, schedules, games, stacking boxes.',
    ],
    complexity: [
      { operation: 'DP', worst: 'states × transitions', space: 'states', why: 'Each state is computed once.' },
      { operation: 'BFS on the same states', worst: '$O(states + moves)$', space: '$O(states)$', why: 'Handles cycles for unit costs.' },
      { operation: 'greedy after sorting', worst: '$O(n log n)$', space: '$O(n)$', why: 'One safe choice per step; needs a proof.' },
      { operation: 'backtracking', worst: 'exponential', space: 'depth', why: 'At least the size of the output.' },
    ],
    templates: [
      { id: 'tpl-checklist', title: 'Classification checklist', lang: 'text', code: `ASK        list all? -> backtracking        best / count / possible? -> go on
DECISIONS  what is chosen, in which fixed order?  (sort first if there is none)
STATE      what do the remaining decisions need?  (i, small facts...)
OVERLAP    do different histories reach the same state?  no -> plain recursion
CYCLE      which quantity grows with every move?  none -> BFS / Dijkstra
GREEDY     is one choice always safe?  proof -> greedy, counterexample -> DP
BUDGET     states x transitions   vs   ~10^7 steps (CPython), ~10^8 (compiled)
FAMILY     prefix | +mode | chain | grid | two prefixes | items+budget | k groups
           range | subtree | set | digits | DAG vertex | game position` },
      { id: 'tpl-topdown', title: 'From brute force to DP: cache the recursion', code: `from functools import cache

def solve(jobs, days):
    n = len(jobs)

    @cache
    def go(i, d):                         # least cost for jobs[i:] in exactly d days
        if d == 0:
            return 0 if i == n else float('inf')
        best, hardest = float('inf'), 0
        for j in range(i, n):             # today does jobs i..j
            hardest = max(hardest, jobs[j])
            best = min(best, hardest + go(j + 1, d - 1))
        return best
    answer = go(0, days)
    return answer if answer < float('inf') else -1

print(solve((4, 1, 3, 2), 2), solve((6, 5, 4, 3, 2, 1), 2), solve((9, 9), 3))
# 6 7 -1` },
      { id: 'tpl-game', title: 'Two optimal players: margin DP', code: `from functools import cache

def margin(piles):                        # take from the front, 1 to 3 piles
    @cache
    def f(i):                             # best (mine - theirs) from pile i on
        return max((sum(piles[i:i + t]) - f(i + t)
                    for t in range(1, 4) if i + t <= len(piles)), default=0)
    return f(0)

print(margin((1, 2, 3, 7)), margin((-1, -1, -3)))
# -1 1` },
    ],
  },

  flashcards: [
    { id: 'fc-steps', front: 'The seven questions, in order?', back: 'What is asked; decisions; state; overlap; cycles; safe greedy choice; budget.' },
    { id: 'fc-all', front: '"Return all solutions": technique?', back: 'Backtracking. The output is exponential, so counting DP does not help (except to prune).' },
    { id: 'fc-cycle', front: 'How do you check that a DP is well defined?', back: 'Name a quantity that strictly grows with every transition. If none exists, use BFS or Dijkstra.' },
    { id: 'fc-greedy', front: 'Most items versus most value under a budget?', back: 'Most items: greedy, cheapest first (exchange). Most value: 0/1 knapsack.' },
    { id: 'fc-merge', front: 'Merging any two piles versus neighbours only?', back: 'Any two: Huffman greedy. Neighbours: interval DP.' },
    { id: 'fc-20', front: 'n ≤ 20, n ≤ 500, n ≤ 5000: typical states?', back: 'A set (bitmask); an interval with a split (n³); two indices (n²).' },
    { id: 'fc-1e18', front: 'A bound of 10¹⁸: what is possible?', back: 'Digit DP, matrix exponentiation, a formula or binary search; never a table over the value.' },
    { id: 'fc-game', front: 'State value for two optimal players?', back: 'Best margin for the player to move: max of gain − f(next).' },
    { id: 'fc-minmax', front: '"Minimise the largest part": first idea?', back: 'Binary search on the answer with a greedy feasibility check.' },
    { id: 'fc-sub', front: 'Subarray versus subsequence?', back: 'Subarray: contiguous, window or prefix sums or Kadane. Subsequence: may skip, usually DP.' },
    { id: 'fc-groups', front: 'Fixed order, cut into k consecutive groups?', back: 'f(k, i) = best over the last cut j of f(k − 1, j) + cost(j, i).' },
    { id: 'fc-stuck', front: 'Stuck finding the state?', back: 'Write the brute-force recursion. Its arguments, minus those that never influence the result, are the state.' },
  ],
};
