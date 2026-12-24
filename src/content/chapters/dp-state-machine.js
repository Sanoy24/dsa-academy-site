// Chapter 68 · State-Machine DP. Data only (schema v1).
// Designing States and Transitions (66) showed that a too-small state is fixed by adding the fact
// the future needs; 1D DP (67) solved house robber and maximum product with two values per index.
// This chapter names the pattern: the extra dimension is a *mode* from a small finite set, the
// problem is a walk through a state diagram one step per input element, and each update is
// "best over incoming edges". Topics: drawing the diagram (modes, actions as edges, gains as weights,
// start and final modes), house robber as a 2-state machine, simultaneous updates and the stale-value
// bug (robber [5, 5]: 10 vs 5; cooldown [1, 2, 1, 2]: 2 vs 1; when sequential happens to be harmless
// and why), the stock family (one transaction, unlimited, fee, cooldown, k transactions with the
// k ≥ n/2 shortcut), and [Advanced] automata for string constraints (paint fence by symmetry,
// pattern avoidance by a prefix automaton). Stock II was solved greedily in chapter 47; here it is
// the base machine. CPython 3.13.5.

const A = (values, highlight = []) => ({ kind: 'array', values, highlight });
const M = (nodes, edges, highlight = []) => ({ kind: 'graph', directed: true, nodes, edges, highlight });
const DAYS = (cells, highlight = []) => ({ kind: 'grid', cells: [['', 'p=1', 'p=2', 'p=3', 'p=0', 'p=2'], ...cells], highlight });

export default {
  schemaVersion: 1,
  id: 'dp-state-machine',

  // A — objectives
  objectives: [
    'Recognise problems whose future depends on a **mode** from a small finite set (holding a stock or not, in cooldown, how many transactions are left, how the last characters look) and model them as a **state machine**: modes as states, actions as edges, gains as edge weights.',
    'Translate a state diagram into a DP mechanically: one value per mode per step, each new value = best over the **incoming edges** of (old value + edge weight), with explicit start and final modes.',
    'Implement the update **simultaneously** (every new value from the old ones) and explain the **stale-value bug** with counterexamples: house robber `[5, 5]` returns 10 instead of 5; stock with cooldown `[1, 2, 1, 2]` returns 2 instead of 1.',
    'Solve the stock family with one machine each: one transaction, unlimited, transaction fee, cooldown, and at most $k$ transactions ($2k + 1$ modes, $O(n k)$, with the $k ≥ n/2$ shortcut proved).',
    'See house robber as a two-state machine, and relate state machines to the "extra dimension" method of [Designing States and Transitions](#dp-states).',
    '[Advanced] Count strings that satisfy local constraints with an **automaton**: paint fence with 2 symmetric modes, attendance records with 6 modes, and strings avoiding a pattern with a prefix automaton.',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'dp-1d': 'One-index DP with a constant-size state and rolling variables; house robber ($f(i) = max(f(i − 1), f(i − 2) + a[i − 1])$) and maximum product (two values per index, updated together); the tuple assignment `a, b = b, a + b` that reads only old values. From [Designing States and Transitions](#dp-states): adding the fact the future needs as a dimension, and checking a state with the future test. Stock II (unlimited transactions) was solved greedily in [Greedy Algorithms](#greedy); here the same problem is the simplest machine.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'A traffic light is always in one of a few modes (red, green, amber) and moves between them only along fixed arrows. A vending machine is waiting for coins, or holding some credit, or dispensing. Neither needs to remember its whole history: the current mode says everything about what can happen next.' },
    { t: 'p', text: 'Many DP problems hide such a machine. A stock trader is either holding a share or not; after selling they may have to wait a day; they may have a limited number of trades left. A thief either robbed the previous house or did not. A string being built either ends in a late day or not. In each case the input is read one element at a time, and at each step the player moves along one arrow of a small diagram. Once you draw the diagram, the DP writes itself: one number per mode, updated once per step.' },
    { t: 'p', text: 'The drawing is also where the bugs are caught. A missing arrow is a missing option; an extra arrow is an illegal move; and updating the numbers one at a time instead of all together silently adds arrows that are not in the diagram.' },
  ],

  // D — deep explanation
  deep: [
    {
      id: 'modes', title: 'Modes: when the extra dimension is a small finite set', label: 'essential',
      blocks: [
        { t: 'p', text: 'In [Designing States and Transitions](#dp-states) a state was too small when it forgot a fact the future needs, and the fix was to add that fact as a dimension. Often the fact takes only a handful of values: "holding a share or not", "sold yesterday or not", "robbed the last house or not". Each such value is a **mode**, and the state is **(position, mode)**.' },
        { t: 'p', text: 'Because the modes are few and fixed, the problem becomes a **state machine** (a finite automaton with weights):' },
        { t: 'list', items: [
          '**States** = modes ($free$, $hold$, …).',
          '**Edges** = the actions allowed at one step (buy, sell, rest), from the mode before the step to the mode after it.',
          '**Weights** = what an action gains or costs at this step (selling at price $p$ gains $+p$; buying costs $−p$; resting gains 0).',
          '**Start** mode(s) before the first step, and **final** modes in which you may stop.',
        ] },
        { t: 'p', text: 'A complete solution is a **walk** through the machine with exactly one edge per input element, and its value is the total weight of the walk. The DP value $bestᵢ(m)$ is the best total weight of a walk of $i$ steps that ends in mode $m$. Unfold the machine over time and you get a layered DAG (one copy of every mode per step); the DP is the longest path in that DAG, computed layer by layer ([Shortest Paths](#shortest-paths-intro) does the same with minimum instead of maximum).' },
        { t: 'formula', text: 'bestᵢ₊₁(m) = max over edges (m′ → m) with weight w at step i of ( bestᵢ(m′) + w ),   best₀(start) = 0, best₀(other) = −∞', caption: 'Answer: the best over final modes after the last step. For counting, replace max by + and weights by multipliers.' },
        { t: 'p', text: '**Cost:** $n$ steps × (number of edges) per step. With a constant number of modes this is $O(n)$ time and $O(1)$ space, because only the previous layer is read.' },
      ],
    },
    {
      id: 'drawing', title: 'Drawing the diagram, then writing one line per mode', label: 'essential',
      blocks: [
        { t: 'p', text: 'Take the stock problem with **unlimited transactions** ([Greedy Algorithms](#greedy) solved it by summing every rise): `prices[i]` is the price on day $i$, you may hold at most one share, and you may buy and sell any number of times. Maximise the profit.' },
        { t: 'list', ordered: true, items: [
          '**Modes:** $free$ (holding no share) and $hold$ (holding one).',
          '**Actions on day i:** from $free$: rest (stay $free$, +0) or buy (go to $hold$, $−p$). From $hold$: rest (stay $hold$, +0) or sell (go to $free$, $+p$).',
          '**Start:** $free$ with profit 0; $hold$ is impossible before day 0 ($−∞$).',
          '**Final:** $free$ (an unsold share is worth nothing; and $free ≥ hold$ at the end anyway).',
        ] },
        { t: 'figure', diagram: M(['free', 'hold'], [['free', 'hold', 'buy −p'], ['hold', 'free', 'sell +p']]), caption: 'The two-mode stock machine. Each mode also has a "rest" self-loop with weight 0 (not drawn). One edge is taken per day.' },
        { t: 'p', text: 'Now write **one line per mode**, listing its incoming edges:' },
        { t: 'code', lang: 'python', caption: 'The diagram as code: each new value is the best over the arrows that enter that mode.', code: `def max_profit_unlimited(prices):
    free, hold = 0, float('-inf')        # start: free with 0; hold impossible
    for p in prices:
        free, hold = max(free, hold + p), max(hold, free - p)
        #            rest or sell           rest or buy  (all from yesterday)
    return free                          # final mode: free

print(max_profit_unlimited([7, 1, 5, 3, 6, 4]), max_profit_unlimited([1, 2, 3, 4, 5]), max_profit_unlimited([7, 6, 4, 3, 1]))
# 7 4 0` },
        { t: 'p', text: '**Correctness** follows from the walk view: every legal trading plan is a walk (one action per day) and every walk is a legal plan, so the best walk ending in $free$ is the best plan. Induction on the day proves each line computes the best walk ending in its mode, because the last edge of such a walk is one of the incoming edges listed.' },
        { t: 'callout', tone: 'tip', title: 'Checklist for a new machine', blocks: [
          { t: 'list', items: [
            'Every rule of the problem is either a **missing edge** (you cannot buy while holding) or a **weight** (a fee on selling) or a **mode** (a cooldown day).',
            'Every mode lists **all** its incoming edges, including the self-loop for doing nothing.',
            'Impossible start modes are $−∞$ (for max), $+∞$ (for min) or 0 (for counting), never 0 for max.',
            'The answer is the best over the **final** modes only.',
          ] },
        ] },
      ],
    },
    {
      id: 'robber', title: 'House robber is a two-state machine', label: 'essential',
      blocks: [
        { t: 'p', text: 'House robber from [1D DP](#dp-1d) has a machine hidden in it. **Modes after house i:** $robbed$ (house $i$ was robbed) and $skipped$ (it was not). **Edges at house i with value x:** from either mode, skip ($→ skipped$, +0); from $skipped$ only, rob ($→ robbed$, $+x$). There is no edge $robbed → robbed$: that is the alarm rule.' },
        { t: 'figure', diagram: M(['skip', 'rob'], [['skip', 'rob', '+x'], ['rob', 'skip', '+0']]), caption: 'House robber as a machine: "skip" also has a self-loop (+0); "rob" has none, because two adjacent houses cannot both be robbed.' },
        { t: 'formula', text: 'robbed′ = skipped + x,   skipped′ = max(skipped, robbed),   start: skipped = 0, robbed = −∞ (or 0), answer = max(robbed, skipped)' },
        { t: 'p', text: 'This is the same DP as $f(i) = max(f(i − 1), f(i − 2) + a[i − 1])$: $skipped$ after house $i$ equals $f(i)$ (best of the first $i$ houses with the last one free), and $max(robbed, skipped)$ equals $f(i + 1)$. The machine view replaces "look two steps back" by "remember one bit about the last step", and that is what generalises: [Tree DP](#tree-dp) (house robber III) keeps the same two modes per tree node.' },
      ],
    },
    {
      id: 'simultaneous', title: 'Simultaneous updates and the stale-value bug', label: 'essential',
      blocks: [
        { t: 'p', text: 'Every line of a machine reads the values of the **previous step**. If the lines are written as separate assignments, a later line reads a value that an earlier line has **already advanced** to the current step. That is a walk that takes **two edges in one step**, an arrow the diagram does not have.' },
        { t: 'callout', tone: 'counterexample', title: 'House robber, sequential: [5, 5] returns 10', blocks: [
          { t: 'p', text: 'Assign `robbed` (skipped + x) first, then `skipped` (the larger of the two). House 0: robbed = 5, skipped = max(0, 5) = 5 (the new robbed). House 1: robbed = 5 + 5 = **10**. But the only way to have skipped = 5 is to have robbed house 0, so this robs two adjacent houses. The correct answer is 5. The second line took the edge "rob house 0" and then "skip house 0" on the same house.' },
        ] },
        { t: 'callout', tone: 'counterexample', title: 'Stock with cooldown, sequential: [1, 2, 1, 2] returns 2', blocks: [
          { t: 'p', text: 'With modes $hold$, $sold$ (sold today), $rest$ (free and allowed to buy), updating `rest = max(rest, sold)` before `hold = max(hold, rest - p)` lets the share sold today be re-bought **the next day** through a $rest$ value that already contains today\'s sale. On prices `[1, 2, 1, 2]` that gives buy 1, sell 2, buy 1, sell 2 = **2**, which breaks the cooldown. The true answer is **1** (listing 3 checks both against an exhaustive search).' },
        ] },
        { t: 'h', text: 'The fix: compute every new value from the old ones' },
        { t: 'list', items: [
          '**Tuple assignment:** `free, hold = max(free, hold + p), max(hold, free - p)`. Python evaluates the whole right side before assigning anything.',
          '**Temporaries:** `new_free = …; new_hold = …; free, hold = new_free, new_hold` (needed in languages without tuple assignment).',
          '**A new list per step** for machines with many modes: `new = [f(old, m) for m in modes]`.',
        ] },
        { t: 'h', text: 'When sequential updates happen to be harmless' },
        { t: 'p', text: 'For unlimited stock trading, `hold = max(hold, free - p)` followed by `free = max(free, hold + p)` gives the right answer: the extra two-edge walk is "buy and sell on the same day", which gains $−p + p = 0$ and therefore never beats the walk that rests. With a fee it gains $−fee < 0$, also harmless. An exhaustive check over all price lists of length ≤ 6 with values 1 … 4 and fees 0, 1, 2 confirmed both versions agree. Many published solutions to stock III and IV rely on the same argument.' },
        { t: 'p', text: 'But the argument is **problem-specific**: it holds only when every extra walk the stale update creates is dominated by a legal one. In house robber and cooldown the extra walk is illegal and profitable, so the answer is wrong. Unless you are prepared to prove the domination, update simultaneously.' },
        { t: 'predict', prompt: 'House robber with sequential updates (`robbed` set to skipped + x, then `skipped` to the larger of the two) on `[3, 4]`: what does it return? (The correct answer is 4.)', accept: ['7'], explain: 'House 0: robbed = 3, skipped = 3 (from the new robbed). House 1: robbed = 3 + 4 = 7, skipped = 3. Answer 7: both adjacent houses.' },
      ],
    },
    {
      id: 'stocks', title: 'The stock family: one machine per rule', label: 'essential',
      blocks: [
        { t: 'p', text: 'All the stock problems share the input (`prices[i]` on day $i$, at most one share held) and differ in one rule. Each rule changes the machine in one place.' },
        { t: 'table', head: ['Problem', 'Modes', 'Change to the basic machine', 'Answer'], rows: [
          ['unlimited (II)', '$free$, $hold$', 'none', '$free$'],
          ['one transaction (I)', '$free₀$, $hold$, $free₁$', 'selling leads to a new mode $free₁$ with no buy edge', '$max(free₀, free₁)$'],
          ['transaction fee', '$free$, $hold$', 'sell edge weight $+p − fee$', '$free$'],
          ['cooldown', '$hold$, $sold$, $rest$', 'selling leads to $sold$; the only edge out of $sold$ goes to $rest$; buying only from $rest$', '$max(sold, rest)$'],
          ['at most k transactions (III: k = 2, IV)', '$free₀ … freeₖ$, $hold₁ … holdₖ$', 'the $j$-th buy goes $freeⱼ₋₁ → holdⱼ$, its sale $holdⱼ → freeⱼ$', '$max over j of freeⱼ$'],
        ] },
        { t: 'figure', diagram: M(['rest', 'hold', 'sold'], [['rest', 'hold', 'buy −p'], ['hold', 'sold', 'sell +p'], ['sold', 'rest', 'wait 0']]), caption: 'Stock with cooldown. "rest" and "hold" also have self-loops (+0); "sold" has none, so the day after a sale is always a rest day.' },
        { t: 'p', text: '**One transaction.** The mode $free₁$ ("already sold once") has no outgoing buy edge. In code, `free1 = max(free1, hold + p)` and `hold = max(hold, -p)` (buying only from $free₀$, whose value is always 0). This is "maximum of `p - min_price_so_far`", derived instead of guessed.' },
        { t: 'p', text: '**Cooldown.** $hold′ = max(hold, rest − p)$, $sold′ = hold + p$, $rest′ = max(rest, sold)$, all from the old values. The trace on `[1, 2, 3, 0, 2]` is worked example 2: the answer 3 is buy 1, sell 2, cool down, buy 0, sell 2.' },
        { t: 'p', text: '**Why a machine instead of greedy.** Summing every rise is optimal for unlimited trading ([Greedy Algorithms](#greedy)), but a fee or a cooldown breaks it: with fee 2 on `[1, 3, 2, 8]`, the greedy rises (2, then 6) pay the fee twice for 4, while one long trade (buy 1, sell 8) gives 5. The machine compares both because "hold through a dip" is the hold self-loop.' },
      ],
    },
    {
      id: 'k-transactions', title: 'At most k transactions', label: 'essential',
      blocks: [
        { t: 'p', text: 'With at most $k$ transactions, the future needs to know how many have been used. That is $k + 1$ "free" modes and $k$ "holding" modes: $freeⱼ$ = holding nothing after $j$ completed transactions, $holdⱼ$ = holding the share bought in transaction $j$.' },
        { t: 'formula', text: 'holdⱼ′ = max(holdⱼ, freeⱼ₋₁ − p),   freeⱼ′ = max(freeⱼ, holdⱼ + p),   free₀ = 0 always',
          caption: 'Counting a transaction at the buy (as here) or at the sale gives the same answer; just be consistent.' },
        { t: 'p', text: '**Cost:** $2k + 1$ modes, $O(1)$ each per day: $O(n k)$ time, $O(k)$ space. For $k = 2$ (stock III) the four modes are often written out by hand.' },
        { t: 'callout', tone: 'proof', title: 'If k ≥ ⌊n/2⌋, the limit does not bind', blocks: [
          { t: 'p', text: 'The unlimited optimum can be achieved by one transaction per maximal strictly increasing run of prices (buy at the run\'s first day, sell at its last), because the profit of unlimited trading is the sum of all positive day-to-day rises and each rise lies in exactly one such run. Each run has at least 2 days and runs do not share days (a run ends where the next price is not larger), so there are at most $⌊n/2⌋$ of them. So with $k ≥ ⌊n/2⌋$ the unlimited answer is reachable and the problem is stock II: $O(n)$, no matter how large $k$ is. Without this shortcut, a huge $k$ (say $10⁹$) would make the $O(n k)$ table impossible.' },
        ] },
        { t: 'p', text: '**Counterexample for "take the k biggest rises".** With $k = 1$ on `[1, 3, 2, 5]` the rises are 2 and 3; the biggest is 3, but one transaction from 1 to 5 earns 4. Transactions can merge rises, so the machine (or a more careful greedy) is needed.' },
      ],
    },
    {
      id: 'automata', title: 'Counting with automata: fences, attendance records and forbidden patterns', label: 'advanced',
      blocks: [
        { t: 'p', text: 'For **counting** strings (or colourings) that satisfy a local rule, the machine is an **automaton**: modes describe the end of the string so far, edges are the next symbol, and the count of strings is the number of walks. The update is a sum over incoming edges, each multiplied by the number of symbols that take it.' },
        { t: 'h', text: 'Paint fence: symmetry reduces k colours to 2 modes' },
        { t: 'p', text: 'Count ways to paint $n$ posts with $k$ colours so that no three consecutive posts share a colour. Tracking the last colour would need $k$ modes (and run length), but all colours behave alike, so only the **relation** of the last two posts matters ([chapter 66](#dp-states) on symmetry): $same$ (post $i$ has the colour of post $i − 1$) and $diff$.' },
        { t: 'formula', text: 'same′ = diff,   diff′ = (same + diff) · (k − 1),   start (one post): same = 0, diff = k' },
        { t: 'p', text: 'A post may repeat the previous colour only if the previous two differed (1 way); it may switch to any of the other $k − 1$ colours from either mode. For $n = 3$, $k = 2$: $6$ (all 8 colourings except the two monochrome ones).' },
        { t: 'h', text: 'Forbidden patterns: a prefix automaton' },
        { t: 'p', text: 'Count strings of length $n$ over an alphabet that do **not** contain a pattern $P$ as a substring. The mode is the length of the **longest suffix of the string so far that is a prefix of $P$** ($0 … |P| − 1$; reaching $|P|$ means $P$ occurred, so that mode is dropped). Appending a symbol moves to a new mode that can be computed once per (mode, symbol). The naive construction below tries every suffix; [KMP and the Z-Algorithm](#kmp-and-z) builds the same table in $O(|P| · σ)$ with the prefix function. The same idea powers [Digit DP](#digit-dp).' },
        { t: 'code', lang: 'python', caption: 'Counting strings that avoid a pattern with a prefix automaton built by brute force.', code: `def count_avoiding(n, pattern, alphabet):
    m = len(pattern)

    def step(j, ch):                     # longest suffix of pattern[:j] + ch that is a prefix
        t = pattern[:j] + ch
        for length in range(min(len(t), m), -1, -1):
            if t.endswith(pattern[:length]):
                return length
    table = {(j, ch): step(j, ch) for j in range(m) for ch in alphabet}

    count = [1] + [0] * (m - 1)          # mode = matched prefix length; start at 0
    for _ in range(n):
        new = [0] * m
        for j in range(m):
            for ch in alphabet:
                nxt = table[(j, ch)]
                if nxt < m:              # reaching m means the pattern appeared
                    new[nxt] += count[j]
        count = new
    return sum(count)

print(count_avoiding(5, 'aba', 'ab'), count_avoiding(6, 'aab', 'ab'), count_avoiding(4, 'aa', 'ab'))
# 21 33 8` },
        { t: 'p', text: '**Why the mode is enough.** Whether $P$ will appear in the future depends only on how much of $P$ is already "in progress" at the end of the string, and the longest such partial match determines every shorter one. Two strings with the same longest partial match have exactly the same set of forbidden continuations, which is the future test. The mastery challenge (attendance records) is an automaton with 6 modes built by hand.' },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { diagram: M(['free', 'hold'], [['free', 'hold', 'buy −p'], ['hold', 'free', 'sell +p']]), caption: 'The basic stock machine: two modes, buy and sell edges, plus a "rest" self-loop on each mode (weight 0, not drawn). Every stock variant edits this diagram. The interactive DP-table visualizer is planned for Stage 4; these figures are static.' },
    { diagram: DAYS([['hold', -1, -1, -1, 1, 1], ['sold', '−∞', 1, 2, -1, 3], ['rest', 0, 0, 1, 2, 2]], [[2, 5]]), caption: 'Stock with cooldown on prices [1, 2, 3, 0, 2]: the value of each mode after each day. The answer is max(sold, rest) on the last day = 3.' },
    { diagram: M(['skip', 'rob'], [['skip', 'rob', '+x'], ['rob', 'skip', '+0']]), caption: 'House robber as a two-mode machine. "skip" has a self-loop; "rob" does not, which is the no-adjacent rule.' },
  ],

  // F — code
  code: [
    {
      id: 'robber-machine', title: 'House robber as a machine, simultaneous and sequential',
      code: `NEG = float('-inf')

def rob_machine(a):
    robbed, skipped = NEG, 0             # start: nothing robbed yet
    for x in a:
        robbed, skipped = skipped + x, max(skipped, robbed)   # both from the old values
    return max(robbed, skipped)

def rob_machine_stale(a):                # BUG: the second line reads the new robbed
    robbed, skipped = NEG, 0
    for x in a:
        robbed = skipped + x
        skipped = max(skipped, robbed)
    return max(robbed, skipped)

for a in ([5, 5], [3, 4], [2, 7, 9, 3, 1], [2, 1, 1, 2]):
    print(a, rob_machine(a), rob_machine_stale(a))
# [5, 5] 5 10
# [3, 4] 4 7
# [2, 7, 9, 3, 1] 12 22
# [2, 1, 1, 2] 4 6`,
      walkthrough: [
        { lines: [4, 4], text: 'Start mode: $skipped$ with 0 (no house robbed yet). $robbed$ is impossible before the first house, so $−∞$.' },
        { lines: [5, 6], text: 'One line per mode, listing incoming edges: $robbed$ is reached only from $skipped$ (rob, $+x$); $skipped$ from either mode (skip, +0). The tuple assignment reads only the old pair.' },
        { lines: [9, 14], text: 'The sequential version takes "rob this house" and then "skip this house" in the same step, so the next robbery is adjacent to it. Every output above the correct one is an alarm-triggering plan; on `[2, 7, 9, 3, 1]` it robs every house (22).' },
      ],
      tests: [
        { input: 'rob_machine([])', expected: '0' },
        { input: 'rob_machine([1, 2, 3, 1])', expected: '4' },
      ],
    },
    {
      id: 'stock-basic', title: 'One transaction, unlimited, and a fee: three edits of one machine',
      code: `NEG = float('-inf')

def one_transaction(prices):
    hold, sold = NEG, 0                  # free0 is always 0; sold = free1
    for p in prices:
        hold, sold = max(hold, 0 - p), max(sold, hold + p)
    return sold                          # free1 >= free0 = 0 since sold starts at 0

def unlimited(prices, fee=0):
    free, hold = 0, NEG
    for p in prices:
        free, hold = max(free, hold + p - fee), max(hold, free - p)
    return free

print(one_transaction([7, 1, 5, 3, 6, 4]), one_transaction([7, 6, 4, 3, 1]))
print(unlimited([7, 1, 5, 3, 6, 4]), unlimited([1, 3, 2, 8, 4, 9], fee=2), unlimited([1, 3, 2, 8], fee=2))
# 5 0
# 7 8 5`,
      walkthrough: [
        { lines: [3, 7], text: 'One transaction: buying always comes from $free₀ = 0$, so `hold` is the best "−price" so far (the cheapest buy), and `sold` the best sale after it. `sold` starting at 0 also covers "never trade".' },
        { lines: [9, 13], text: 'Unlimited trades: buy from $free$, sell back to $free$. A fee is a weight on the sell edge; nothing else changes.' },
        { lines: [16, 16], text: 'With fee 2 on `[1, 3, 2, 8]` the machine holds through the dip at 2 (one trade, 8 − 1 − 2 = 5) instead of trading each rise (two fees, 4).' },
      ],
      tests: [
        { input: 'one_transaction([2, 4, 1])', expected: '2' },
        { input: 'unlimited([1, 2, 3, 4, 5])', expected: '4' },
        { input: 'unlimited([1, 3, 7, 5, 10, 3], fee=3)', expected: '6' },
      ],
    },
    {
      id: 'cooldown-check', title: 'Cooldown: the correct machine, a stale order, and an exhaustive check',
      code: `import itertools

NEG = float('-inf')

def cooldown(prices):
    hold, sold, rest = NEG, NEG, 0
    for p in prices:
        hold, sold, rest = max(hold, rest - p), hold + p, max(rest, sold)
    return max(sold, rest)

def cooldown_stale(prices):              # BUG: rest is advanced before hold reads it
    hold, sold, rest = NEG, NEG, 0
    for p in prices:
        rest = max(rest, sold)
        hold = max(hold, rest - p)
        sold = hold + p
    return max(sold, rest)

def cooldown_brute(prices):              # every legal plan, no memo
    def go(i, holding, may_buy):
        if i == len(prices):
            return 0
        best = go(i + 1, holding, True)                        # do nothing
        if holding:
            best = max(best, prices[i] + go(i + 1, False, False))   # sell; tomorrow is a cooldown
        elif may_buy:
            best = max(best, -prices[i] + go(i + 1, True, True))    # buy
        return best
    return go(0, False, True)

print(cooldown([1, 2, 3, 0, 2]), cooldown_stale([1, 2, 1, 2]), cooldown([1, 2, 1, 2]))
bad = [p for n in range(1, 7) for p in itertools.product(range(1, 5), repeat=n)
       if cooldown(list(p)) != cooldown_brute(list(p))]
stale_bad = [p for n in range(1, 7) for p in itertools.product(range(1, 5), repeat=n)
             if cooldown_stale(list(p)) != cooldown_brute(list(p))]
print(len(bad), len(stale_bad), stale_bad[0])
# 3 2 1
# 0 1610 (1, 2, 1, 2)`,
      walkthrough: [
        { lines: [5, 9], text: 'Three modes. $hold$: rest or buy from $rest$. $sold$: sell from $hold$ (only edge in). $rest$: rest, or wait out the cooldown from $sold$. The answer is the best over the two free modes.' },
        { lines: [11, 17], text: 'Updating $rest$ first lets $hold$ read a $rest$ that already contains today\'s sale: buying the day after selling.' },
        { lines: [19, 29], text: 'The brute force walks every legal plan directly, with `may_buy` false only on the day after a sale.' },
        { lines: [31, 37], text: 'All 5,460 price lists of length 1 to 6 over values 1 … 4: the machine agrees on every one; the stale order is wrong on 1,610, the shortest being `[1, 2, 1, 2]`.' },
      ],
    },
    {
      id: 'k-transactions', title: 'At most k transactions with 2k + 1 modes and the large-k shortcut',
      code: `NEG = float('-inf')

def max_profit_k(k, prices):
    n = len(prices)
    if k >= n // 2:                      # the limit cannot bind: unlimited trading
        return sum(max(0, prices[i + 1] - prices[i]) for i in range(n - 1))
    free = [0] + [NEG] * k               # free[j]: j transactions done, no share
    hold = [NEG] * (k + 1)               # hold[j]: holding the share of transaction j
    for p in prices:
        new_hold = [NEG] + [max(hold[j], free[j - 1] - p) for j in range(1, k + 1)]
        new_free = [0] + [max(free[j], hold[j] + p) for j in range(1, k + 1)]
        free, hold = new_free, new_hold
    return max(free)

print(max_profit_k(2, [3, 3, 5, 0, 0, 3, 1, 4]), max_profit_k(2, [2, 4, 1]), max_profit_k(2, [3, 2, 6, 5, 0, 3]))
print(max_profit_k(1, [1, 3, 2, 5]), max_profit_k(10**9, [1, 3, 2, 5]), max_profit_k(0, [1, 5]))
# 6 2 7
# 4 5 0`,
      walkthrough: [
        { lines: [5, 6], text: 'At most $⌊n/2⌋$ transactions are ever useful (one per increasing run), so a larger $k$ is the unlimited problem: sum of positive rises.' },
        { lines: [7, 8], text: '$k + 1$ free modes and $k$ holding modes (index 0 of `hold` is unused). Only $free_0$ is reachable at the start.' },
        { lines: [9, 12], text: 'One new list per mode family, built entirely from the old lists: the $j$-th buy leaves $freeⱼ₋₁$, its sale enters $freeⱼ$.' },
        { lines: [13, 13], text: 'Any number of completed transactions up to $k$ is allowed: the best free mode.' },
      ],
      tests: [
        { input: 'max_profit_k(2, [1, 2, 3, 4, 5])', expected: '4' },
        { input: 'max_profit_k(2, [7, 6, 4, 3, 1])', expected: '0' },
        { input: 'max_profit_k(1, [])', expected: '0' },
      ],
    },
    {
      id: 'paint-fence', title: 'Paint fence: two symmetric modes instead of k colours',
      code: `def paint_fence(n, k):
    same, diff = 0, k                    # one post: k colourings, none "same as previous"
    for _ in range(n - 1):
        same, diff = diff, (same + diff) * (k - 1)
    return same + diff

def paint_fence_brute(n, k):
    import itertools
    return sum(all(not (c[i] == c[i + 1] == c[i + 2]) for i in range(n - 2))
               for c in itertools.product(range(k), repeat=n))

print(paint_fence(3, 2), paint_fence(1, 1), paint_fence(7, 2), paint_fence(4, 3), paint_fence_brute(4, 3))
# 6 1 42 66 66`,
      walkthrough: [
        { lines: [2, 2], text: 'Modes after post $i$: $same$ (same colour as post $i − 1$) and $diff$. With one post, every colouring is "diff".' },
        { lines: [4, 4], text: 'Repeating the colour is allowed only after a $diff$ (one way); switching is allowed after either mode, in $k − 1$ ways.' },
        { lines: [7, 10], text: 'The brute force checks all $kⁿ$ colourings for three equal in a row.' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'any state machine, $s$ modes, $e$ edges', best: '$Θ(n · e)$', worst: '$Θ(n · e)$', space: '$O(s)$', why: 'Each step evaluates every edge once; only the previous layer is read.' },
      { operation: 'house robber, stock I / II / fee / cooldown', worst: '$Θ(n)$', space: '$O(1)$', why: '2 or 3 modes with a constant number of edges.' },
      { operation: 'at most $k$ transactions', worst: '$Θ(n · min(k, n))$', space: '$O(k)$', why: '$2k + 1$ modes per day; if $k ≥ ⌊n/2⌋$ the $O(n)$ unlimited formula is used instead.' },
      { operation: 'paint fence', worst: '$Θ(n)$', space: '$O(1)$', why: 'Two symmetric modes regardless of $k$.' },
      { operation: 'pattern-avoiding strings (naive automaton)', worst: '$O(m³ σ + n m σ)$', space: '$O(m σ)$', why: 'Table: $m σ$ entries, each trying $O(m)$ suffixes of length $O(m)$; then $n$ steps over $m σ$ edges. KMP builds the table in $O(m σ)$.' },
    ],
    notes: [
      { t: 'p', text: '**Best = worst**: every step evaluates every edge. Space is independent of $n$ because the walk view needs only the current layer; storing all layers ($O(n · s)$) is needed only to reconstruct the actions (walk back through the choices, as in [chapter 65](#memoization-and-tabulation)).' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'House robber as a machine', level: 'beginner',
      problem: [{ t: 'p', text: 'Run the two-mode machine on `a = [2, 7, 9, 3, 1]`.' }],
      steps: [
        { text: 'Start: robbed = −∞, skipped = 0. House 0 (2): robbed = 0 + 2 = 2, skipped = max(0, −∞) = 0.', state: A(['r:2', 's:0', '·', '·', '·'], [0]) },
        { text: 'House 1 (7): robbed = 0 + 7 = 7, skipped = max(0, 2) = 2. House 2 (9): robbed = 2 + 9 = 11, skipped = max(2, 7) = 7.', state: A(['r:2', 'r:7', 'r:11', '·', '·'], [2]) },
        { text: 'House 3 (3): robbed = 7 + 3 = 10, skipped = max(7, 11) = 11. House 4 (1): robbed = 11 + 1 = 12, skipped = max(11, 10) = 11.', state: A(['r:2', 'r:7', 'r:11', 'r:10', 'r:12'], [4]) },
        { text: 'Answer max(12, 11) = 12 (houses 0, 2, 4). The skipped values 0, 2, 7, 11, 11 are $f(0) … f(4)$ from the 1D formulation.' },
      ],
      takeaway: 'The extra bit "robbed the last house" replaces looking two steps back; each mode lists its incoming edges.',
    },
    {
      title: 'Stock with cooldown, day by day', level: 'easy',
      problem: [{ t: 'p', text: 'Prices `[1, 2, 3, 0, 2]`, cooldown of one day after each sale. Fill hold, sold, rest.' }],
      steps: [
        { text: 'Day 0 (p = 1): hold = max(−∞, 0 − 1) = −1; sold = −∞ + 1 = −∞; rest = max(0, −∞) = 0.', state: DAYS([['hold', -1, '', '', '', ''], ['sold', '−∞', '', '', '', ''], ['rest', 0, '', '', '', '']]) },
        { text: 'Day 1 (p = 2): hold = max(−1, −2) = −1; sold = −1 + 2 = 1; rest = 0. Day 2 (p = 3): hold = −1; sold = 2; rest = max(0, 1) = 1.', state: DAYS([['hold', -1, -1, -1, '', ''], ['sold', '−∞', 1, 2, '', ''], ['rest', 0, 0, 1, '', '']], [[2, 3]]) },
        { text: 'Day 3 (p = 0): hold = max(−1, 1 − 0) = 1 (buy at 0 after the cooldown that followed the sale on day 1); sold = −1 + 0 = −1; rest = max(1, 2) = 2.', state: DAYS([['hold', -1, -1, -1, 1, ''], ['sold', '−∞', 1, 2, -1, ''], ['rest', 0, 0, 1, 2, '']], [[1, 4]]) },
        { text: 'Day 4 (p = 2): hold = max(1, 2 − 2) = 1; sold = 1 + 2 = 3; rest = max(2, −1) = 2. Answer max(3, 2) = 3: buy 1, sell 2, cool down, buy 0, sell 2.', state: DAYS([['hold', -1, -1, -1, 1, 1], ['sold', '−∞', 1, 2, -1, 3], ['rest', 0, 0, 1, 2, 2]], [[2, 5]]) },
      ],
      takeaway: 'Each column is computed only from the previous column; the cooldown is the missing edge sold → hold.',
    },
    {
      title: 'Catching the stale-value bug', level: 'medium',
      problem: [{ t: 'p', text: 'Run the cooldown machine with the order "rest, then hold, then sold" (each line using the latest values) on `[1, 2, 1, 2]`, and compare with the correct simultaneous update.' }],
      steps: [
        { text: 'Day 0 (1): rest = 0; hold = max(−∞, 0 − 1) = −1; sold = −1 + 1 = 0. Day 1 (2): rest = max(0, 0) = 0; hold = −1; sold = −1 + 2 = 1 (bought at 1, sold at 2).' },
        { text: 'Day 2 (1): rest = max(0, 1) = 1, which is legal (rest after day 2 may include the sale on day 1). But then hold = max(−1, **1** − 1) = 0 reads that *new* rest: it buys on day 2, the day right after the sale. sold = 0 + 1 = 1.' },
        { text: 'Day 3 (2): rest = max(1, 1) = 1; hold = max(0, 1 − 2) = 0; sold = 0 + 2 = 2. Answer max(2, 1) = 2: two back-to-back trades that break the cooldown.' },
        { text: 'Simultaneous update: day 2 computes hold from the **old** rest (0): hold = max(−1, 0 − 1) = −1, and the best is 1 (one trade). The exhaustive search agrees: 1. Over all price lists of length ≤ 6 with values 1 … 4, the stale order is wrong on 1,610 of 5,460.' },
      ],
      takeaway: 'A sequential update can add an edge the diagram does not have. Compute every new value from the previous layer.',
    },
    {
      title: 'Two transactions with five modes', level: 'hard',
      problem: [{ t: 'p', text: 'At most $k = 2$ transactions on `[3, 3, 5, 0, 0, 3, 1, 4]`. Track $hold_1, free_1, hold_2, free_2$ (with $free_0 = 0$) after each day.' }],
      steps: [
        { text: 'Days 0–1 (3, 3): $hold_1 = −3$ (buy at 3), $free_1 = 0$, $hold_2 = −3$ (second buy right after a zero-profit first trade), $free_2 = 0$.' },
        { text: 'Day 2 (5): $free_1 = max(0, −3 + 5) = 2$; $free_2 = 2$. Day 3 (0): $hold_1 = max(−3, 0 − 0) = 0$; $hold_2 = max(−3, free_1 − 0) = 2$ (using day 2\'s $free_1$: sold at 5, now buying at 0).' },
        { text: 'Day 5 (3): $free_1 = max(2, 0 + 3) = 3$; $free_2 = max(2, 2 + 3) = 5$. Day 6 (1): no change in the free modes.' },
        { text: 'Day 7 (4): $free_1 = max(3, 0 + 4) = 4$; $free_2 = max(5, 2 + 4) = 6$. Answer 6: buy 3 sell 5 (+2), buy 0 sell 4 (+4). One transaction alone gets 4; unlimited trading gets 8 (2 + 3 + 3).' },
      ],
      takeaway: 'A budget becomes a chain of modes; each buy moves one step along the chain. $2k + 1$ modes, $O(n k)$ time.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Sequential updates that read a value already advanced', blocks: [
      { t: 'p', text: 'House robber `[5, 5]` returns 10; cooldown `[1, 2, 1, 2]` returns 2; maximum product `[-1, -2, -3]` returns 12 ([1D DP](#dp-1d)). Use a tuple assignment, temporaries, or a new list per step. Do not rely on "it happens to be harmless" without a proof.' },
    ] },
    { kind: 'mistake', title: 'Starting impossible modes at 0', blocks: [
      { t: 'p', text: 'Starting `hold = 0` means "holding a share that cost nothing": on `[7, 6, 4, 3, 1]` the unlimited machine would sell it for 7. Impossible start modes are $−∞$ for a maximum (or $+∞$ for a minimum).' },
    ] },
    { kind: 'mistake', title: 'Returning a non-final mode', blocks: [
      { t: 'p', text: 'An unsold share is worth nothing, and $sold$ in the cooldown machine is a final mode as well as $rest$. Take the best over exactly the modes in which the walk may stop: `max(sold, rest)`, not `rest`.' },
    ] },
    { kind: 'misconception', title: '"Stock with a fee or cooldown is still greedy"', blocks: [
      { t: 'p', text: 'Summing rises pays the fee on every rise: fee 2 on `[1, 3, 2, 8]` gives 4, the machine 5. With a cooldown, back-to-back trades are illegal. The machine handles both by holding through dips (the hold self-loop).' },
    ] },
    { kind: 'edge-case', title: 'Huge k, empty or one-day price lists', blocks: [
      { t: 'p', text: 'With $k = 10⁹$ an $O(n k)$ table cannot even be allocated: use the $k ≥ ⌊n/2⌋$ shortcut. With fewer than 2 days no transaction is possible and the answer is 0; with $k = 0$ it is 0 too.' },
    ] },
    { kind: 'interview-pitfall', title: 'Not drawing the diagram', blocks: [
      { t: 'p', text: 'Stock variants are easy to mix up when coded from memory. Draw the modes and arrows first (30 seconds), state which arrow each rule removes or re-weights, then write one line per mode. Interviewers often ask for the next variant as a follow-up; the diagram makes the change local.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'dp-state-machine', note: 'The whole chapter: (position, mode) states, one update per step, each mode the best over its incoming edges.' },
    { pattern: 'dp-1d', note: 'A machine with $O(1)$ modes is a 1D DP with a constant-size state; house robber and maximum product are the bridges.' },
    { pattern: 'greedy', note: 'Stock II is greedy (sum of rises); a fee, a cooldown or a transaction limit break the greedy, and the machine replaces it.' },
    { pattern: 'string-matching', note: 'Counting strings that avoid a pattern uses the prefix automaton that KMP builds ([KMP and the Z-Algorithm](#kmp-and-z)).' },
    { pattern: 'dp-tree', note: 'House robber III keeps the same two modes (robbed / not) at every tree node ([Tree DP](#tree-dp)).' },
  ],

  // K — problems
  problems: [
    {
      id: 'dp-state-machine/stock-i', title: 'Best time to buy and sell stock (one transaction)', level: 'beginner', patterns: ['dp-state-machine'],
      statement: [{ t: 'p', text: '`prices[i]` is the price of a stock on day $i$. Choose one day to buy and a **later** day to sell to maximise the profit. Return the maximum profit, or 0 if no profit is possible.' }],
      examples: [
        { input: 'prices = [7, 1, 5, 3, 6, 4]', output: '5', explanation: 'Buy at 1 (day 1), sell at 6 (day 4).' },
        { input: 'prices = [7, 6, 4, 3, 1]', output: '0' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁵$', '$0 ≤ prices[i] ≤ 10⁴$'],
      hints: [
        'Modes: not bought yet, holding, sold. Which edges exist?',
        'Buying only from "not bought yet" (profit 0), so $hold$ = best of $−p$ so far.',
        '$sold = max(sold, hold + p)$, updated together with $hold = max(hold, −p)$.',
      ],
      bruteForce: {
        idea: 'Try every pair (buy day, sell day).',
        code: `def max_profit(prices):
    best = 0
    for i in range(len(prices)):
        for j in range(i + 1, len(prices)):
            best = max(best, prices[j] - prices[i])
    return best`,
        time: '$O(n²)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'Three-mode machine; the "not bought" mode is constantly 0.',
        code: `def max_profit(prices):
    hold, sold = float('-inf'), 0
    for p in prices:
        hold, sold = max(hold, -p), max(sold, hold + p)
    return sold`,
        time: '$O(n)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Legal plans are walks $free₀ →$ (rest) $→$ buy $→ hold →$ (rest) $→$ sell $→ free₁$, or never trading. After day $i$, $hold$ is the best value of a walk ending in $hold$ (minus the cheapest price so far), and $sold$ the best walk ending in $free₁$ or 0. Updating together means a sale on day $i$ uses a buy from an earlier day (the old $hold$), so the buy is strictly before the sale; a same-day buy and sell would gain 0 anyway. Fuzzed against the pair brute force on 3,000 random lists.' },
      ],
      tests: [
        { input: 'max_profit([7, 1, 5, 3, 6, 4])', expected: '5' },
        { input: 'max_profit([7, 6, 4, 3, 1])', expected: '0' },
        { input: 'max_profit([5])', expected: '0' },
        { input: 'max_profit([2, 4, 1, 7])', expected: '6' },
      ],
    },
    {
      id: 'dp-state-machine/stock-fee', title: 'Stock with a transaction fee', level: 'easy', patterns: ['dp-state-machine'],
      statement: [{ t: 'p', text: 'You may complete as many transactions as you like, holding at most one share at a time, but each transaction (a buy followed by a sell) costs `fee`. Return the maximum profit.' }],
      examples: [
        { input: 'prices = [1, 3, 2, 8, 4, 9], fee = 2', output: '8', explanation: 'Buy 1 sell 8 (+5), buy 4 sell 9 (+3).' },
        { input: 'prices = [1, 3, 7, 5, 10, 3], fee = 3', output: '6' },
      ],
      constraints: ['$1 ≤ n ≤ 5 × 10⁴$', '$1 ≤ prices[i] < 5 × 10⁴$', '$0 ≤ fee < 5 × 10⁴$'],
      hints: [
        'Start from the two-mode machine for unlimited trading.',
        'The fee is a weight on one edge. Which one?',
        '$free′ = max(free, hold + p − fee)$, $hold′ = max(hold, free − p)$.',
      ],
      bruteForce: {
        idea: 'Recursively try every action on every day (no memo).',
        code: `def max_profit_fee(prices, fee):
    def go(i, holding):
        if i == len(prices):
            return 0
        best = go(i + 1, holding)
        if holding:
            best = max(best, prices[i] - fee + go(i + 1, False))
        else:
            best = max(best, -prices[i] + go(i + 1, True))
        return best
    return go(0, False)`,
        time: '$O(2ⁿ)$', space: '$O(n)$ depth',
      },
      optimized: {
        idea: 'Two modes; the fee is charged on the sell edge.',
        code: `def max_profit_fee(prices, fee):
    free, hold = 0, float('-inf')
    for p in prices:
        free, hold = max(free, hold + p - fee), max(hold, free - p)
    return free`,
        time: '$O(n)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Plans are walks in the two-mode machine, one action per day, and the total fee equals the number of sell edges times `fee`, which is exactly what the edge weight charges. Each line takes the best incoming edge from the previous day, so induction on the day gives the best walk ending in each mode; the final mode is $free$. The machine holds through dips whenever a second fee would cost more than the dip. Fuzzed against the recursion on 3,000 random inputs ($n ≤ 10$).' },
      ],
      tests: [
        { input: 'max_profit_fee([1, 3, 2, 8, 4, 9], 2)', expected: '8' },
        { input: 'max_profit_fee([1, 3, 7, 5, 10, 3], 3)', expected: '6' },
        { input: 'max_profit_fee([5, 4, 3], 0)', expected: '0' },
        { input: 'max_profit_fee([1, 4], 3)', expected: '0' },
      ],
    },
    {
      id: 'dp-state-machine/stock-cooldown', title: 'Stock with a one-day cooldown', level: 'medium', patterns: ['dp-state-machine'],
      statement: [{ t: 'p', text: 'Unlimited transactions, at most one share at a time, but after you sell you cannot buy on the next day. Return the maximum profit.' }],
      examples: [
        { input: 'prices = [1, 2, 3, 0, 2]', output: '3', explanation: 'buy, sell, cooldown, buy, sell.' },
        { input: 'prices = [1]', output: '0' },
      ],
      constraints: ['$1 ≤ n ≤ 5000$', '$0 ≤ prices[i] ≤ 1000$'],
      hints: [
        'Two modes are not enough: after a sale the future differs (no buy tomorrow). Add a mode.',
        'Modes $hold$, $sold$ (sold today), $rest$ (free and allowed to buy). Draw the edges.',
        '$hold′ = max(hold, rest − p)$, $sold′ = hold + p$, $rest′ = max(rest, sold)$, all from the old values; answer $max(sold, rest)$.',
      ],
      bruteForce: {
        idea: 'Recurse over days with (holding, may buy today), no memo.',
        code: `def max_profit_cooldown(prices):
    def go(i, holding, may_buy):
        if i == len(prices):
            return 0
        best = go(i + 1, holding, True)
        if holding:
            best = max(best, prices[i] + go(i + 1, False, False))
        elif may_buy:
            best = max(best, -prices[i] + go(i + 1, True, True))
        return best
    return go(0, False, True)`,
        time: '$O(2ⁿ)$', space: '$O(n)$ depth',
      },
      optimized: {
        idea: 'Three-mode machine with simultaneous updates.',
        code: `def max_profit_cooldown(prices):
    hold, sold, rest = float('-inf'), float('-inf'), 0
    for p in prices:
        hold, sold, rest = max(hold, rest - p), hold + p, max(rest, sold)
    return max(sold, rest)`,
        time: '$O(n)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Modes pass the future test.** Holding a share, having sold today (no buy tomorrow) and being free to buy are exactly the three situations with different allowed actions tomorrow, so (day, mode) is a correct state; (day, holding?) is too small, because it merges "sold today" with "free for a while".' },
        { t: 'p', text: '**Edges.** Into $hold$: keep holding, or buy from $rest$. Into $sold$: only sell from $hold$. Into $rest$: keep resting, or the cooldown day after $sold$. There is no $sold → hold$ edge, which is the rule. Simultaneous updates keep every walk to one edge per day; the stale order breaks it on `[1, 2, 1, 2]` (2 instead of 1). Exhaustively checked on all 5,460 price lists of length ≤ 6 over 1 … 4, and fuzzed on 2,000 random lists with $n ≤ 12$.' },
      ],
      tests: [
        { input: 'max_profit_cooldown([1, 2, 3, 0, 2])', expected: '3' },
        { input: 'max_profit_cooldown([1])', expected: '0' },
        { input: 'max_profit_cooldown([1, 2, 1, 2])', expected: '1' },
        { input: 'max_profit_cooldown([6, 1, 6, 4, 3, 0, 2])', expected: '7' },
      ],
    },
    {
      id: 'dp-state-machine/stock-iv', title: 'Stock with at most k transactions', level: 'hard', patterns: ['dp-state-machine', 'dp-2d'],
      statement: [{ t: 'p', text: 'You may complete **at most** $k$ transactions (each a buy followed by a later sell), holding at most one share at a time. Return the maximum profit.' }],
      examples: [
        { input: 'k = 2, prices = [2, 4, 1]', output: '2' },
        { input: 'k = 2, prices = [3, 2, 6, 5, 0, 3]', output: '7', explanation: 'Buy 2 sell 6, buy 0 sell 3.' },
      ],
      constraints: ['$1 ≤ k ≤ 100$ (follow-up: $k$ up to $10⁹$)', '$1 ≤ n ≤ 1000$', '$0 ≤ prices[i] ≤ 1000$'],
      hints: [
        'The future needs the number of transactions used. Modes: $freeⱼ$ and $holdⱼ$ for $j ≤ k$.',
        '$holdⱼ′ = max(holdⱼ, freeⱼ₋₁ − p)$, $freeⱼ′ = max(freeⱼ, holdⱼ + p)$; $free_0 = 0$.',
        'If $k ≥ ⌊n/2⌋$ the limit never binds: sum the positive rises.',
      ],
      bruteForce: {
        idea: 'Recurse over days with (holding, transactions left), no memo.',
        code: `def max_profit_k(k, prices):
    def go(i, holding, left):
        if i == len(prices):
            return 0
        best = go(i + 1, holding, left)
        if holding:
            best = max(best, prices[i] + go(i + 1, False, left))
        elif left > 0:
            best = max(best, -prices[i] + go(i + 1, True, left - 1))
        return best
    return go(0, False, k)`,
        time: '$O(2ⁿ)$', space: '$O(n)$ depth',
      },
      optimized: {
        idea: '$2k + 1$ modes updated from the previous day\'s lists; the unlimited formula when $k ≥ ⌊n/2⌋$.',
        code: `def max_profit_k(k, prices):
    n = len(prices)
    if k >= n // 2:
        return sum(max(0, prices[i + 1] - prices[i]) for i in range(n - 1))
    NEG = float('-inf')
    free = [0] + [NEG] * k
    hold = [NEG] * (k + 1)
    for p in prices:
        new_hold = [NEG] + [max(hold[j], free[j - 1] - p) for j in range(1, k + 1)]
        new_free = [0] + [max(free[j], hold[j] + p) for j in range(1, k + 1)]
        free, hold = new_free, new_hold
    return max(free)`,
        time: '$O(n · min(k, n))$', space: '$O(k)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Machine.** The modes record exactly what the future depends on: whether a share is held and how many transactions have been started. The $j$-th buy is the edge $freeⱼ₋₁ → holdⱼ$ ($−p$), its sale $holdⱼ → freeⱼ$ ($+p$), and every mode has a rest self-loop. Plans with at most $k$ transactions are exactly the walks from $free_0$; induction on the day gives the best walk into every mode, and the answer is the best free mode. Lists are rebuilt from the old lists each day, so every walk uses one edge per day.' },
        { t: 'p', text: '**Shortcut.** The unlimited optimum uses one transaction per maximal increasing run; runs have at least two days and are disjoint, so at most $⌊n/2⌋$ transactions are ever useful (proof in the deep section). Hence $k ≥ ⌊n/2⌋$ is the unlimited problem. Fuzzed against the recursion on 3,000 random inputs ($n ≤ 10$, $k ≤ 4$).' },
      ],
      tests: [
        { input: 'max_profit_k(2, [2, 4, 1])', expected: '2' },
        { input: 'max_profit_k(2, [3, 2, 6, 5, 0, 3])', expected: '7' },
        { input: 'max_profit_k(2, [3, 3, 5, 0, 0, 3, 1, 4])', expected: '6' },
        { input: 'max_profit_k(1, [1, 3, 2, 5])', expected: '4' },
        { input: 'max_profit_k(1000000000, [1, 3, 2, 5])', expected: '5' },
      ],
    },
    {
      id: 'dp-state-machine/min-swaps', title: 'Minimum swaps to make two sequences increasing', level: 'interview', patterns: ['dp-state-machine'],
      statement: [{ t: 'p', text: 'Two arrays `a` and `b` of equal length. In one operation you may swap `a[i]` with `b[i]` (same index). Return the minimum number of swaps that makes **both** arrays strictly increasing. The input guarantees that it is possible.' }],
      examples: [
        { input: 'a = [1, 3, 5, 4], b = [1, 2, 3, 7]', output: '1', explanation: 'Swap index 3: a = [1, 3, 5, 7], b = [1, 2, 3, 4].' },
        { input: 'a = [0, 3, 5, 8, 9], b = [2, 1, 4, 6, 9]', output: '1' },
      ],
      constraints: ['$2 ≤ n ≤ 10⁵$', '$0 ≤ a[i], b[i] ≤ 2 × 10⁵$', 'A solution always exists'],
      hints: [
        'Whether index $i$ can keep or swap depends only on what is now at index $i − 1$. Two modes per index: $keep$ and $swap$.',
        'Write the conditions: "no swap at $i − 1$ or $i$" needs $a[i − 1] < a[i]$ and $b[i − 1] < b[i]$; "swap at exactly one of them" needs $a[i − 1] < b[i]$ and $b[i − 1] < a[i]$.',
        '$keep′$ = min over legal predecessors with no swap at $i$; $swap′$ = 1 + min over legal predecessors with a swap at $i$. Both conditions may hold at once.',
      ],
      bruteForce: {
        idea: 'Try every subset of indices to swap.',
        code: `def min_swap(a, b):
    n, best = len(a), float('inf')
    for mask in range(1 << n):
        x = [b[i] if mask >> i & 1 else a[i] for i in range(n)]
        y = [a[i] if mask >> i & 1 else b[i] for i in range(n)]
        if all(x[i] < x[i + 1] and y[i] < y[i + 1] for i in range(n - 1)):
            best = min(best, bin(mask).count('1'))
    return best`,
        time: '$O(2ⁿ · n)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Two modes per index (swapped or not), edges guarded by the two order conditions.',
        code: `def min_swap(a, b):
    INF = float('inf')
    keep, swap = 0, 1                    # index 0 not swapped / swapped
    for i in range(1, len(a)):
        new_keep = new_swap = INF
        if a[i - 1] < a[i] and b[i - 1] < b[i]:      # same choice at i - 1 and i
            new_keep = min(new_keep, keep)
            new_swap = min(new_swap, swap + 1)
        if a[i - 1] < b[i] and b[i - 1] < a[i]:      # opposite choices
            new_keep = min(new_keep, swap)
            new_swap = min(new_swap, keep + 1)
        keep, swap = new_keep, new_swap
    return min(keep, swap)`,
        time: '$O(n)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: '**State.** After deciding indices $0 … i$, the only thing index $i + 1$ needs is which pair of values now sits at index $i$, which is determined by whether $i$ was swapped. So the modes are $keep$ and $swap$, and the value is the fewest swaps among $0 … i$ that keep both prefixes increasing.' },
        { t: 'p', text: '**Edges.** Between indices $i − 1$ and $i$ there are four combinations. Same choice (keep–keep or swap–swap) compares $a$ with $a$ and $b$ with $b$ (swapping both indices leaves the comparisons the same). Opposite choices compare $a[i − 1]$ with $b[i]$ and $b[i − 1]$ with $a[i]$. Each guarded edge is legal exactly when both comparisons hold, and a swap at $i$ costs 1. The two guards can both hold, so both are checked, not `elif`. Fuzzed against the subset brute force on 3,000 random solvable inputs ($n ≤ 8$).' },
      ],
      tests: [
        { input: 'min_swap([1, 3, 5, 4], [1, 2, 3, 7])', expected: '1' },
        { input: 'min_swap([0, 3, 5, 8, 9], [2, 1, 4, 6, 9])', expected: '1' },
        { input: 'min_swap([3, 2], [1, 4])', expected: '1' },
        { input: 'min_swap([1, 2, 3], [4, 5, 6])', expected: '0' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'mcq', id: 'kc-what', prompt: [{ t: 'p', text: 'In a state-machine DP, what is a single solution (one plan) in terms of the diagram?' }], options: [
        { text: 'A walk that takes exactly one edge per input element, starting in a start mode and ending in a final mode', correct: true, why: 'Its value is the total weight of the walk; the DP finds the best walk into every mode, step by step.' },
        { text: 'A path that visits every mode once', correct: false, why: 'Modes can be revisited any number of times (buy, sell, buy again).' },
        { text: 'One edge of the diagram', correct: false, why: 'An edge is one action on one step; a plan has one per step.' },
        { text: 'The mode with the largest value', correct: false, why: 'That is how the answer is read off, not what a plan is.' },
      ] },
      { type: 'short', id: 'kc-stale', prompt: [{ t: 'p', text: 'House robber with sequential updates (`robbed` set to skipped + x, then `skipped` to the larger of the two): what does it return on `[5, 5]`?' }], accept: ['10'], why: 'House 0: robbed 5, skipped 5 (from the new robbed). House 1: robbed 10. That robs both adjacent houses; the answer is 5.' },
      { type: 'truefalse', id: 'kc-start', prompt: [{ t: 'p', text: 'In a maximisation machine, it is safe to start every mode at 0.' }], answer: false, why: 'An impossible start mode must be $−∞$. `hold = 0` is a free share: the unlimited machine then reports 7 on the falling prices `[7, 6, 4, 3, 1]`.' },
      { type: 'mcq', id: 'kc-cooldown-modes', prompt: [{ t: 'p', text: 'Why does stock with cooldown need three modes instead of two?' }], options: [
        { text: '"Sold today" and "free for a while" allow different actions tomorrow, so they must be different states', correct: true, why: 'A two-mode state merges them and fails the future test.' },
        { text: 'Because there are three possible actions', correct: false, why: 'The number of actions is the number of edge kinds, not modes.' },
        { text: 'To track the price at which the share was bought', correct: false, why: 'The purchase price is already in the value ($−p$), not in the mode.' },
        { text: 'It does not; two modes suffice', correct: false, why: 'With two modes the cooldown rule cannot be expressed.' },
      ] },
    ],
    mcqs: [
      { type: 'mcq', id: 'mcq-fee-edge', prompt: [{ t: 'p', text: 'Starting from the unlimited-trading machine, how is a transaction fee added?' }], options: [
        { text: 'Subtract the fee on the sell edge (or on the buy edge, but on exactly one of them)', correct: true, why: 'Each transaction has exactly one buy and one sell, so charging either edge charges once per transaction.' },
        { text: 'Add a third mode for "paying the fee"', correct: false, why: 'The fee changes a weight, not what the future can do.' },
        { text: 'Subtract the fee from the final answer once', correct: false, why: 'The fee is per transaction, and the number of transactions is decided by the DP.' },
        { text: 'Subtract the fee on both edges', correct: false, why: 'That charges it twice per transaction.' },
      ] },
      { type: 'mcq', id: 'mcq-k-shortcut', prompt: [{ t: 'p', text: 'Why can stock IV ignore the limit when $k ≥ ⌊n/2⌋$?' }], options: [
        { text: 'The unlimited optimum needs one transaction per maximal increasing run, and there are at most ⌊n/2⌋ such runs', correct: true, why: 'Runs have at least 2 days and are disjoint, so the limit can never bind.' },
        { text: 'Because each transaction takes exactly two days', correct: false, why: 'Transactions can last many days; the bound comes from counting increasing runs.' },
        { text: 'Because the DP table would be too large', correct: false, why: 'That is why the shortcut matters in practice, not why it is correct.' },
        { text: 'It cannot; the limit always matters', correct: false, why: 'Above ⌊n/2⌋ the unlimited plan is already within the limit.' },
      ] },
      { type: 'complexity', id: 'cx-k', prompt: [{ t: 'p', text: 'At most $k$ transactions over $n$ days, $k < ⌊n/2⌋$, with $2k + 1$ modes. Time and extra space?' }], options: [
        { text: '$O(n k)$ time, $O(k)$ space', correct: true, why: 'Each day updates $2k + 1$ modes in $O(1)$ each; only the previous day is kept.' },
        { text: '$O(n k)$ time, $O(n k)$ space', correct: false, why: 'Only one layer of modes is read, so one layer suffices (unless reconstructing the trades).' },
        { text: '$O(n²k)$ time', correct: false, why: 'No transition loops over days; each mode has two incoming edges.' },
        { text: '$O(n + k)$ time', correct: false, why: 'Every mode is updated every day.' },
      ] },
      { type: 'trace', id: 'trace-fee', prompt: [{ t: 'p', text: 'What does this print?' }], code: `free, hold = 0, float('-inf')
for p in [4, 1, 3, 6, 2, 5]:
    free, hold = max(free, hold + p - 1), max(hold, free - p)
print(free, hold)`, answer: '6 2', why: 'After each day (free, hold): (0, −4), (0, −1), (1, −1), (4, −1), (4, 2), (6, 2). Buy 1, sell 6 (4 after the fee), buy 2, sell 5 (2 after the fee): 6. The last hold value 2 is "sold at 6, bought at 2".' },
      { type: 'truefalse', id: 'tf-seq-stock2', prompt: [{ t: 'p', text: 'For unlimited stock trading without a fee, the sequential update `hold = max(hold, free - p)` followed by `free = max(free, hold + p)` gives the correct answer.' }], answer: true, why: 'The only extra walk it allows is buying and selling on the same day, which gains $−p + p = 0$ and never beats resting. (The same reasoning does not hold for house robber or cooldown, where the extra walk is illegal and profitable.)' },
    ],
    conceptual: [
      { id: 'con-diagram', question: 'Explain how to turn a problem with modes into a DP using a state diagram. Use stock with cooldown as the example and justify why the result is correct.',
        modelAnswer: [
          { t: 'p', text: 'List the modes the future depends on: $hold$, $sold$ (sold today: no buy tomorrow), $rest$ (free, may buy). List the actions per step as edges with weights: rest ($hold → hold$, $rest → rest$, 0), buy ($rest → hold$, $−p$), sell ($hold → sold$, $+p$), wait ($sold → rest$, 0). Start: $rest = 0$, others $−∞$. Final: $sold$ and $rest$. Then one line per mode = best over incoming edges of (old value + weight): $hold′ = max(hold, rest − p)$, $sold′ = hold + p$, $rest′ = max(rest, sold)$. Correctness: plans are exactly walks with one edge per day; induction on the day shows each value is the best walk into its mode, because such a walk\'s last edge is one of the incoming edges and its prefix is a walk into the edge\'s source. The answer is the best final mode.' },
        ],
        rubric: ['Modes justified by the future test', 'Edges with weights, including self-loops', 'Start and final modes', 'One update per mode from incoming edges', 'Walk/induction correctness argument'] },
      { id: 'con-stale', question: 'What is the stale-value bug in state-machine DP? Give a counterexample, explain it in terms of the diagram, and state when sequential updates are nevertheless safe.',
        modelAnswer: [
          { t: 'p', text: 'Each mode\'s new value must be computed from the previous step\'s values. If assignments are sequential, a later line can read a value already advanced to this step, which corresponds to a walk taking two edges in one step, an edge the diagram does not have. House robber with `robbed` updated before `skipped` on `[5, 5]` gives 10 (rob house 0, then "skip" it, then rob house 1); the answer is 5. Cooldown with `rest` updated before `hold` buys the day after a sale: `[1, 2, 1, 2]` gives 2 instead of 1. Sequential updates are safe only when every extra two-edge walk is dominated by a legal walk, e.g. stock II where a same-day buy and sell gains 0. The default should be a tuple assignment, temporaries or a fresh list per step.' },
        ],
        rubric: ['Definition: reading a value of the current step', 'Two edges in one step / illegal edge', 'At least one concrete counterexample with numbers', 'Safe-case argument (domination)', 'Fix: simultaneous update'] },
      { id: 'con-k', question: 'Design the DP for at most k stock transactions, give its complexity, and prove the shortcut used when k is large.',
        modelAnswer: [
          { t: 'p', text: 'The future needs whether a share is held and how many transactions were started: modes $free_0 … freeₖ$ and $hold_1 … holdₖ$. Edges: the $j$-th buy $freeⱼ₋₁ → holdⱼ$ ($−p$), its sale $holdⱼ → freeⱼ$ ($+p$), rest loops. Updates from the previous day: $holdⱼ′ = max(holdⱼ, freeⱼ₋₁ − p)$, $freeⱼ′ = max(freeⱼ, holdⱼ + p)$, answer $max over j of freeⱼ$. $O(n k)$ time, $O(k)$ space. Shortcut: unlimited profit = sum of positive rises, achieved by one transaction per maximal strictly increasing run; runs have ≥ 2 days and are disjoint, so there are at most $⌊n/2⌋$; hence if $k ≥ ⌊n/2⌋$ return the unlimited answer in $O(n)$.' },
        ],
        rubric: ['Modes encode the budget', 'Correct recurrences and base', 'O(nk) time, O(k) space', 'Shortcut statement', 'Proof via increasing runs'] },
    ],
    codingExercises: [
      { id: 'ex-alternating', prompt: [{ t: 'p', text: 'Write `max_alternating_sum(a)`: choose a non-empty subsequence $s₀, s₁, s₂, …$ (keeping order) and score $s₀ − s₁ + s₂ − s₃ + …$. Return the maximum score. Hint: two modes, "the next chosen element will be added" and "will be subtracted".' }],
        starterCode: `def max_alternating_sum(a):
    # your code here
    pass`,
        solution: `def max_alternating_sum(a):
    NEG = float('-inf')
    add_next, sub_next = 0, NEG            # best score so far, by the sign of the next pick
    for x in a:
        add_next, sub_next = max(add_next, sub_next - x), max(sub_next, add_next + x)
    return sub_next                        # the last pick was added (non-empty, odd length best)`,
        tests: [
          { input: 'max_alternating_sum([4, 2, 5, 3])', expected: '7' },
          { input: 'max_alternating_sum([5, 6, 7, 8])', expected: '8' },
          { input: 'max_alternating_sum([6, 2, 1, 2, 4, 5])', expected: '10' },
          { input: 'max_alternating_sum([3])', expected: '3' },
        ] },
      { id: 'ex-vowels', prompt: [{ t: 'p', text: 'Write `count_vowel_strings(n)`: strings of length $n$ over `a e i o u` where `a` may only be followed by `e`; `e` by `a` or `i`; `i` by anything except `i`; `o` by `i` or `u`; `u` by `a`. Return the count modulo $10⁹ + 7$. Model the rules as an automaton with 5 modes (the last letter).' }],
        starterCode: `def count_vowel_strings(n):
    # your code here
    pass`,
        solution: `def count_vowel_strings(n):
    MOD = 10**9 + 7
    a = e = i = o = u = 1                  # strings of length 1 ending in each vowel
    for _ in range(n - 1):
        a, e, i, o, u = (e + i + u) % MOD, (a + i) % MOD, (e + o) % MOD, i, (i + o) % MOD
    return (a + e + i + o + u) % MOD`,
        tests: [
          { input: 'count_vowel_strings(1)', expected: '5' },
          { input: 'count_vowel_strings(2)', expected: '10' },
          { input: 'count_vowel_strings(5)', expected: '68' },
          { input: 'count_vowel_strings(144)', expected: '18208803' },
        ] },
      { id: 'ex-grid3', prompt: [{ t: 'p', text: 'Write `paint_grid(n)`: colour an $n × 3$ grid with 3 colours so that no two cells sharing an edge have the same colour; return the count modulo $10⁹ + 7$. Hint: each row is of type ABA (6 rows) or ABC (6 rows); by symmetry only the type matters. Work out how many rows of each type can follow each type.' }],
        starterCode: `def paint_grid(n):
    # your code here
    pass`,
        solution: `def paint_grid(n):
    MOD = 10**9 + 7
    aba, abc = 6, 6                        # one row: 6 rows of each type
    for _ in range(n - 1):
        # below an ABA row: 3 ABA rows and 2 ABC rows fit; below an ABC row: 2 and 2
        aba, abc = (3 * aba + 2 * abc) % MOD, (2 * aba + 2 * abc) % MOD
    return (aba + abc) % MOD`,
        tests: [
          { input: 'paint_grid(1)', expected: '12' },
          { input: 'paint_grid(2)', expected: '54' },
          { input: 'paint_grid(3)', expected: '246' },
          { input: 'paint_grid(5000)', expected: '30228214' },
        ] },
    ],
    masteryChallenge: {
      id: 'dp-state-machine/attendance', title: 'Student attendance record II', level: 'hard', patterns: ['dp-state-machine'],
      statement: [
        { t: 'p', text: 'An attendance record is a string over `P` (present), `A` (absent) and `L` (late). A record earns an award if it has **fewer than 2** `A` in total **and** never has **3 or more consecutive** `L`. Return the number of award-eligible records of length $n$, modulo $10⁹ + 7$.' },
        { t: 'p', text: 'Draw the automaton: decide the modes, the edge for each letter from each mode, and which modes are dead. Then implement it with simultaneous updates.' },
      ],
      examples: [
        { input: 'n = 2', output: '8', explanation: 'All 9 strings except "AA".' },
        { input: 'n = 1', output: '3' },
        { input: 'n = 10101', output: '183236316' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁵$'],
      hints: [
        'What does the next letter need to know? The number of `A` so far (0 or 1) and the number of trailing `L` (0, 1 or 2).',
        '6 modes $(a, l)$. `P`: $(a, l) → (a, 0)$. `A`: $(0, l) → (1, 0)$; from $a = 1$ it is dead. `L`: $(a, l) → (a, l + 1)$ if $l < 2$; otherwise dead.',
        'Start in $(0, 0)$ with count 1; the answer is the sum over all 6 modes after $n$ letters.',
      ],
      bruteForce: {
        idea: 'Generate all $3ⁿ$ records and check both rules.',
        code: `import itertools

def check_record(n):
    count = 0
    for rec in itertools.product('PAL', repeat=n):
        s = ''.join(rec)
        if s.count('A') < 2 and 'LLL' not in s:
            count += 1
    return count % (10**9 + 7)`,
        time: '$O(3ⁿ · n)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'A 6-mode automaton (absences used, trailing lates), one simultaneous update per letter.',
        code: `def check_record(n):
    MOD = 10**9 + 7
    # f[a][l]: records so far with a absences and l trailing lates
    f = [[1, 0, 0], [0, 0, 0]]
    for _ in range(n):
        g = [[0, 0, 0], [0, 0, 0]]
        for a in range(2):
            for l in range(3):
                v = f[a][l]
                if not v:
                    continue
                g[a][0] = (g[a][0] + v) % MOD                # P
                if a == 0:
                    g[1][0] = (g[1][0] + v) % MOD            # A
                if l < 2:
                    g[a][l + 1] = (g[a][l + 1] + v) % MOD    # L
        f = g
    return sum(map(sum, f)) % MOD`,
        time: '$O(n)$ (6 modes × 3 letters per step)', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Modes.** Whether appending a letter keeps the record eligible depends only on how many `A` it already has (0 or 1; 2 is already ineligible) and how many `L` it ends with (0, 1 or 2; 3 is ineligible). Two records with the same pair have the same set of eligible continuations, so the 6 pairs pass the future test; anything smaller fails (dropping the trailing-`L` count merges "…L" and "…LL", which differ on the next `L`).' },
        { t: 'p', text: '**Counting walks.** Each eligible record is exactly one walk from $(0, 0)$ (one edge per letter, never entering a dead mode), and each walk spells one record, so the number of records of length $i$ ending in mode $m$ equals the number of walks of length $i$ into $m$. The update sums over incoming edges, building the new layer `g` from the old `f` only. **Cost:** $n$ steps × 18 edge checks. Checked against the $3ⁿ$ enumeration for every $n ≤ 9$; $n = 10101$ gives 183,236,316 (LeetCode\'s example).' },
      ],
      tests: [
        { input: 'check_record(1)', expected: '3' },
        { input: 'check_record(2)', expected: '8' },
        { input: 'check_record(3)', expected: '19' },
        { input: 'check_record(10101)', expected: '183236316' },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      '**Modes:** when the extra dimension is a small finite set (holding or not, cooldown, transactions left, last letters), the state is (position, mode) and the problem is a **walk** through a state diagram, one edge per input element.',
      '**Diagram → DP:** modes = states, actions = edges, gains = weights, plus start and final modes. One line per mode: new value = best over **incoming** edges of (old value + weight). Cost $O(n · edges)$, space $O(modes)$.',
      '**Start impossible modes at $−∞$** (max) and read the answer from final modes only. A free share (`hold = 0`) or `return rest` instead of `max(sold, rest)` are classic bugs.',
      '**Simultaneous updates:** compute every new value from the previous step (tuple assignment, temporaries, new list). Sequential updates add two-edge steps: robber `[5, 5]` → 10 (answer 5), cooldown `[1, 2, 1, 2]` → 2 (answer 1; wrong on 1,610 of 5,460 short inputs). Safe only with a domination proof (stock II: same-day buy-sell gains 0).',
      '**House robber** = 2 modes (robbed / skipped, no robbed → robbed edge); same values as the 1D recurrence.',
      '**Stock family:** unlimited (free, hold); one transaction (free₀, hold, free₁); fee (sell weight $p − fee$); cooldown (hold, sold, rest; no sold → hold edge); at most $k$ ($2k + 1$ modes, $O(n k)$; if $k ≥ ⌊n/2⌋$ use the sum of rises).',
      '**[Advanced] Automata for counting:** sum over incoming edges. Paint fence: 2 symmetric modes (same / diff). Attendance: 6 modes (absences, trailing lates). Pattern avoidance: mode = longest suffix that is a prefix of the pattern (KMP builds the table).',
    ],
    complexity: [
      { operation: 'state machine, $e$ edges', worst: '$Θ(n · e)$', space: '$O(modes)$', why: 'One pass over the edges per step.' },
      { operation: 'stock I / II / fee / cooldown, robber', worst: '$Θ(n)$', space: '$O(1)$', why: '2 or 3 modes.' },
      { operation: 'at most $k$ transactions', worst: '$Θ(n · min(k, n))$', space: '$O(k)$', why: '$2k + 1$ modes; shortcut when $k ≥ ⌊n/2⌋$.' },
      { operation: 'attendance / fence / vowel automata', worst: '$Θ(n)$', space: '$O(1)$', why: 'Constant number of modes and edges.' },
    ],
    templates: [
      { id: 'tpl-machine', title: 'Two-mode machine with simultaneous updates', code: `def solve(prices, fee=0):
    NEG = float('-inf')
    free, hold = 0, NEG                  # start mode free; hold impossible
    for p in prices:
        free, hold = max(free, hold + p - fee), max(hold, free - p)
    return free                          # final mode

print(solve([1, 3, 2, 8, 4, 9], fee=2))
# 8` },
      { id: 'tpl-cooldown', title: 'Three modes: hold, sold, rest', code: `def solve(prices):
    NEG = float('-inf')
    hold, sold, rest = NEG, NEG, 0
    for p in prices:
        hold, sold, rest = max(hold, rest - p), hold + p, max(rest, sold)
    return max(sold, rest)

print(solve([1, 2, 3, 0, 2]))
# 3` },
      { id: 'tpl-design', title: 'Designing a machine', lang: 'text', code: `MODES     what does the next step need to know? (a small finite set)
EDGES     for each mode and each action: target mode and weight
          rules = missing edges (no buy while holding), weights (fee), or modes (cooldown)
START     start modes 0, impossible modes -inf (max) / +inf (min) / 0 (count)
UPDATE    new[m] = best over edges (m' -> m) of old[m'] + w      <- all from OLD values
ANSWER    best over FINAL modes after the last step
COST      steps x edges time, modes space` },
    ],
  },

  flashcards: [
    { id: 'fc-mode', front: 'When is a DP a state machine?', back: 'When the extra dimension is a small finite set of modes and each input element moves you along one edge of a fixed diagram.' },
    { id: 'fc-update', front: 'Machine update rule?', back: 'new[m] = best over incoming edges (m′ → m) of old[m′] + weight, all from the previous step.' },
    { id: 'fc-start', front: 'Start values for impossible modes?', back: '−∞ for max, +∞ for min, 0 for counting. Never "hold = 0" (a free share).' },
    { id: 'fc-stale', front: 'Stale-value bug counterexamples?', back: 'Robber [5, 5] → 10 (answer 5); cooldown [1, 2, 1, 2] → 2 (answer 1); max product [−1, −2, −3] → 12 (answer 6).' },
    { id: 'fc-safe', front: 'When are sequential updates harmless?', back: 'Only when every extra two-edge step is dominated, e.g. stock II (same-day buy and sell gains 0). Prove it or update simultaneously.' },
    { id: 'fc-robber', front: 'House robber as a machine?', back: 'Modes robbed / skipped; no robbed → robbed edge. robbed′ = skipped + x, skipped′ = max(skipped, robbed).' },
    { id: 'fc-one', front: 'Stock I as a machine?', back: 'hold = max(hold, −p), sold = max(sold, hold + p): best sale after the cheapest earlier buy.' },
    { id: 'fc-fee', front: 'Transaction fee?', back: 'A weight on the sell edge: free′ = max(free, hold + p − fee).' },
    { id: 'fc-cooldown', front: 'Cooldown machine?', back: 'hold′ = max(hold, rest − p), sold′ = hold + p, rest′ = max(rest, sold); answer max(sold, rest).' },
    { id: 'fc-k', front: 'At most k transactions?', back: '2k + 1 modes, O(nk). If k ≥ ⌊n/2⌋, the limit does not bind: sum the positive rises.' },
    { id: 'fc-fence', front: 'Paint fence modes?', back: 'same / diff (by symmetry): same′ = diff, diff′ = (same + diff)(k − 1).' },
    { id: 'fc-automaton', front: 'Mode for "avoid a pattern"?', back: 'Length of the longest suffix of the string that is a prefix of the pattern; KMP builds the transitions.' },
  ],
};
