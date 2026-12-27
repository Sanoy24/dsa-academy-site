---
title: "State-Machine DP"
description: "Solve the buy and sell stock problems by drawing a state machine and writing one line of code per state. 5 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/dp-state-machine/
chapter: 68
part: "Dynamic Programming"
label: Essential
prerequisites: ["dp-1d"]
updated: 2026-12-24
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# State-Machine DP

Stock trading and other problems with modes.

Chapter 68 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Recognise problems whose future depends on a **mode** from a small finite set (holding a stock or not, in cooldown, how many transactions are left, how the last characters look) and model them as a **state machine**: modes as states, actions as edges, gains as edge weights.
- Translate a state diagram into a DP mechanically: one value per mode per step, each new value = best over the **incoming edges** of (old value + edge weight), with explicit start and final modes.
- Implement the update **simultaneously** (every new value from the old ones) and explain the **stale-value bug** with counterexamples: house robber `[5, 5]` returns 10 instead of 5; stock with cooldown `[1, 2, 1, 2]` returns 2 instead of 1.
- Solve the stock family with one machine each: one transaction, unlimited, transaction fee, cooldown, and at most `k` transactions (`2k + 1` modes, `O(n k)`, with the `k ≥ n/2` shortcut proved).
- See house robber as a two-state machine, and relate state machines to the "extra dimension" method of [Designing States and Transitions](https://sanoy24.github.io/dsa-academy-site/dp-states/index.md).
- [Advanced] Count strings that satisfy local constraints with an **automaton**: paint fence with 2 symmetric modes, attendance records with 6 modes, and strings avoiding a pattern with a prefix automaton.

**Builds on:**

- [1D DP](https://sanoy24.github.io/dsa-academy-site/dp-1d/index.md): One-index DP with a constant-size state and rolling variables; house robber (`f(i) = max(f(i − 1), f(i − 2) + a[i − 1])`) and maximum product (two values per index, updated together); the tuple assignment `a, b = b, a + b` that reads only old values. From [Designing States and Transitions](https://sanoy24.github.io/dsa-academy-site/dp-states/index.md): adding the fact the future needs as a dimension, and checking a state with the future test. Stock II (unlimited transactions) was solved greedily in [Greedy Algorithms](https://sanoy24.github.io/dsa-academy-site/greedy/index.md); here the same problem is the simplest machine.

## Introduction

A traffic light is always in one of a few modes (red, green, amber) and moves between them only along fixed arrows. A vending machine is waiting for coins, or holding some credit, or dispensing. Neither needs to remember its whole history: the current mode says everything about what can happen next.

Many DP problems hide such a machine. A stock trader is either holding a share or not; after selling they may have to wait a day; they may have a limited number of trades left. A thief either robbed the previous house or did not. A string being built either ends in a late day or not. In each case the input is read one element at a time, and at each step the player moves along one arrow of a small diagram. Once you draw the diagram, the DP writes itself: one number per mode, updated once per step.

The drawing is also where the bugs are caught. A missing arrow is a missing option; an extra arrow is an illegal move; and updating the numbers one at a time instead of all together silently adds arrows that are not in the diagram.

## Modes: when the extra dimension is a small finite set

In [Designing States and Transitions](https://sanoy24.github.io/dsa-academy-site/dp-states/index.md) a state was too small when it forgot a fact the future needs, and the fix was to add that fact as a dimension. Often the fact takes only a handful of values: "holding a share or not", "sold yesterday or not", "robbed the last house or not". Each such value is a **mode**, and the state is **(position, mode)**.

Because the modes are few and fixed, the problem becomes a **state machine** (a finite automaton with weights):

- **States** = modes (`free`, `hold`, …).
- **Edges** = the actions allowed at one step (buy, sell, rest), from the mode before the step to the mode after it.
- **Weights** = what an action gains or costs at this step (selling at price `p` gains `+p`; buying costs `−p`; resting gains 0).
- **Start** mode(s) before the first step, and **final** modes in which you may stop.

A complete solution is a **walk** through the machine with exactly one edge per input element, and its value is the total weight of the walk. The DP value `bestᵢ(m)` is the best total weight of a walk of `i` steps that ends in mode `m`. Unfold the machine over time and you get a layered DAG (one copy of every mode per step); the DP is the longest path in that DAG, computed layer by layer ([Shortest Paths](https://sanoy24.github.io/dsa-academy-site/shortest-paths-intro/index.md) does the same with minimum instead of maximum).

```text
bestᵢ₊₁(m) = max over edges (m′ → m) with weight w at step i of ( bestᵢ(m′) + w ),   best₀(start) = 0, best₀(other) = −∞
```

Answer: the best over final modes after the last step. For counting, replace max by + and weights by multipliers.

**Cost:** `n` steps × (number of edges) per step. With a constant number of modes this is `O(n)` time and `O(1)` space, because only the previous layer is read.

## Drawing the diagram, then writing one line per mode

Take the stock problem with **unlimited transactions** ([Greedy Algorithms](https://sanoy24.github.io/dsa-academy-site/greedy/index.md) solved it by summing every rise): `prices[i]` is the price on day `i`, you may hold at most one share, and you may buy and sell any number of times. Maximise the profit.

1. **Modes:** `free` (holding no share) and `hold` (holding one).
2. **Actions on day i:** from `free`: rest (stay `free`, +0) or buy (go to `hold`, `−p`). From `hold`: rest (stay `hold`, +0) or sell (go to `free`, `+p`).
3. **Start:** `free` with profit 0; `hold` is impossible before day 0 (`−∞`).
4. **Final:** `free` (an unsold share is worth nothing; and `free ≥ hold` at the end anyway).

```text
directed graph, nodes: free, hold
free -> hold (buy −p)
hold -> free (sell +p)
```

The two-mode stock machine. Each mode also has a "rest" self-loop with weight 0 (not drawn). One edge is taken per day.

Now write **one line per mode**, listing its incoming edges:

```python
def max_profit_unlimited(prices):
    free, hold = 0, float('-inf')        # start: free with 0; hold impossible
    for p in prices:
        free, hold = max(free, hold + p), max(hold, free - p)
        #            rest or sell           rest or buy  (all from yesterday)
    return free                          # final mode: free

print(max_profit_unlimited([7, 1, 5, 3, 6, 4]), max_profit_unlimited([1, 2, 3, 4, 5]), max_profit_unlimited([7, 6, 4, 3, 1]))
# 7 4 0
```

The diagram as code: each new value is the best over the arrows that enter that mode.

**Correctness** follows from the walk view: every legal trading plan is a walk (one action per day) and every walk is a legal plan, so the best walk ending in `free` is the best plan. Induction on the day proves each line computes the best walk ending in its mode, because the last edge of such a walk is one of the incoming edges listed.

> **Checklist for a new machine**
>
> - Every rule of the problem is either a **missing edge** (you cannot buy while holding) or a **weight** (a fee on selling) or a **mode** (a cooldown day).
> - Every mode lists **all** its incoming edges, including the self-loop for doing nothing.
> - Impossible start modes are `−∞` (for max), `+∞` (for min) or 0 (for counting), never 0 for max.
> - The answer is the best over the **final** modes only.

## House robber is a two-state machine

House robber from [1D DP](https://sanoy24.github.io/dsa-academy-site/dp-1d/index.md) has a machine hidden in it. **Modes after house i:** `robbed` (house `i` was robbed) and `skipped` (it was not). **Edges at house i with value x:** from either mode, skip (`→ skipped`, +0); from `skipped` only, rob (`→ robbed`, `+x`). There is no edge `robbed → robbed`: that is the alarm rule.

```text
directed graph, nodes: skip, rob
skip -> rob (+x)
rob -> skip (+0)
```

House robber as a machine: "skip" also has a self-loop (+0); "rob" has none, because two adjacent houses cannot both be robbed.

```text
robbed′ = skipped + x,   skipped′ = max(skipped, robbed),   start: skipped = 0, robbed = −∞ (or 0), answer = max(robbed, skipped)
```

This is the same DP as `f(i) = max(f(i − 1), f(i − 2) + a[i − 1])`: `skipped` after house `i` equals `f(i)` (best of the first `i` houses with the last one free), and `max(robbed, skipped)` equals `f(i + 1)`. The machine view replaces "look two steps back" by "remember one bit about the last step", and that is what generalises: [Tree DP](https://sanoy24.github.io/dsa-academy-site/tree-dp/index.md) (house robber III) keeps the same two modes per tree node.

## Simultaneous updates and the stale-value bug

Every line of a machine reads the values of the **previous step**. If the lines are written as separate assignments, a later line reads a value that an earlier line has **already advanced** to the current step. That is a walk that takes **two edges in one step**, an arrow the diagram does not have.

> **House robber, sequential: [5, 5] returns 10**
>
> Assign `robbed` (skipped + x) first, then `skipped` (the larger of the two). House 0: robbed = 5, skipped = max(0, 5) = 5 (the new robbed). House 1: robbed = 5 + 5 = **10**. But the only way to have skipped = 5 is to have robbed house 0, so this robs two adjacent houses. The correct answer is 5. The second line took the edge "rob house 0" and then "skip house 0" on the same house.

> **Stock with cooldown, sequential: [1, 2, 1, 2] returns 2**
>
> With modes `hold`, `sold` (sold today), `rest` (free and allowed to buy), updating `rest = max(rest, sold)` before `hold = max(hold, rest - p)` lets the share sold today be re-bought **the next day** through a `rest` value that already contains today's sale. On prices `[1, 2, 1, 2]` that gives buy 1, sell 2, buy 1, sell 2 = **2**, which breaks the cooldown. The true answer is **1** (listing 3 checks both against an exhaustive search).

### The fix: compute every new value from the old ones

- **Tuple assignment:** `free, hold = max(free, hold + p), max(hold, free - p)`. Python evaluates the whole right side before assigning anything.
- **Temporaries:** `new_free = …; new_hold = …; free, hold = new_free, new_hold` (needed in languages without tuple assignment).
- **A new list per step** for machines with many modes: `new = [f(old, m) for m in modes]`.

### When sequential updates happen to be harmless

For unlimited stock trading, `hold = max(hold, free - p)` followed by `free = max(free, hold + p)` gives the right answer: the extra two-edge walk is "buy and sell on the same day", which gains `−p + p = 0` and therefore never beats the walk that rests. With a fee it gains `−fee < 0`, also harmless. An exhaustive check over all price lists of length ≤ 6 with values 1 … 4 and fees 0, 1, 2 confirmed both versions agree. Many published solutions to stock III and IV rely on the same argument.

But the argument is **problem-specific**: it holds only when every extra walk the stale update creates is dominated by a legal one. In house robber and cooldown the extra walk is illegal and profitable, so the answer is wrong. Unless you are prepared to prove the domination, update simultaneously.

**Predict:** House robber with sequential updates (`robbed` set to skipped + x, then `skipped` to the larger of the two) on `[3, 4]`: what does it return? (The correct answer is 4.)

**Answer:** 7. House 0: robbed = 3, skipped = 3 (from the new robbed). House 1: robbed = 3 + 4 = 7, skipped = 3. Answer 7: both adjacent houses.

## The stock family: one machine per rule

All the stock problems share the input (`prices[i]` on day `i`, at most one share held) and differ in one rule. Each rule changes the machine in one place.

| Problem | Modes | Change to the basic machine | Answer |
| --- | --- | --- | --- |
| unlimited (II) | `free`, `hold` | none | `free` |
| one transaction (I) | `free₀`, `hold`, `free₁` | selling leads to a new mode `free₁` with no buy edge | `max(free₀, free₁)` |
| transaction fee | `free`, `hold` | sell edge weight `+p − fee` | `free` |
| cooldown | `hold`, `sold`, `rest` | selling leads to `sold`; the only edge out of `sold` goes to `rest`; buying only from `rest` | `max(sold, rest)` |
| at most k transactions (III: k = 2, IV) | `free₀ … freeₖ`, `hold₁ … holdₖ` | the `j`-th buy goes `freeⱼ₋₁ → holdⱼ`, its sale `holdⱼ → freeⱼ` | `max over j of freeⱼ` |

```text
directed graph, nodes: rest, hold, sold
rest -> hold (buy −p)
hold -> sold (sell +p)
sold -> rest (wait 0)
```

Stock with cooldown. "rest" and "hold" also have self-loops (+0); "sold" has none, so the day after a sale is always a rest day.

**One transaction.** The mode `free₁` ("already sold once") has no outgoing buy edge. In code, `free1 = max(free1, hold + p)` and `hold = max(hold, -p)` (buying only from `free₀`, whose value is always 0). This is "maximum of `p - min_price_so_far`", derived instead of guessed.

**Cooldown.** `hold′ = max(hold, rest − p)`, `sold′ = hold + p`, `rest′ = max(rest, sold)`, all from the old values. The trace on `[1, 2, 3, 0, 2]` is worked example 2: the answer 3 is buy 1, sell 2, cool down, buy 0, sell 2.

**Why a machine instead of greedy.** Summing every rise is optimal for unlimited trading ([Greedy Algorithms](https://sanoy24.github.io/dsa-academy-site/greedy/index.md)), but a fee or a cooldown breaks it: with fee 2 on `[1, 3, 2, 8]`, the greedy rises (2, then 6) pay the fee twice for 4, while one long trade (buy 1, sell 8) gives 5. The machine compares both because "hold through a dip" is the hold self-loop.

## At most k transactions

With at most `k` transactions, the future needs to know how many have been used. That is `k + 1` "free" modes and `k` "holding" modes: `freeⱼ` = holding nothing after `j` completed transactions, `holdⱼ` = holding the share bought in transaction `j`.

```text
holdⱼ′ = max(holdⱼ, freeⱼ₋₁ − p),   freeⱼ′ = max(freeⱼ, holdⱼ + p),   free₀ = 0 always
```

Counting a transaction at the buy (as here) or at the sale gives the same answer; just be consistent.

**Cost:** `2k + 1` modes, `O(1)` each per day: `O(n k)` time, `O(k)` space. For `k = 2` (stock III) the four modes are often written out by hand.

> **If k ≥ ⌊n/2⌋, the limit does not bind**
>
> The unlimited optimum can be achieved by one transaction per maximal strictly increasing run of prices (buy at the run's first day, sell at its last), because the profit of unlimited trading is the sum of all positive day-to-day rises and each rise lies in exactly one such run. Each run has at least 2 days and runs do not share days (a run ends where the next price is not larger), so there are at most `⌊n/2⌋` of them. So with `k ≥ ⌊n/2⌋` the unlimited answer is reachable and the problem is stock II: `O(n)`, no matter how large `k` is. Without this shortcut, a huge `k` (say `10⁹`) would make the `O(n k)` table impossible.

**Counterexample for "take the k biggest rises".** With `k = 1` on `[1, 3, 2, 5]` the rises are 2 and 3; the biggest is 3, but one transaction from 1 to 5 earns 4. Transactions can merge rises, so the machine (or a more careful greedy) is needed.

## Counting with automata: fences, attendance records and forbidden patterns

*Advanced/Optional*

For **counting** strings (or colourings) that satisfy a local rule, the machine is an **automaton**: modes describe the end of the string so far, edges are the next symbol, and the count of strings is the number of walks. The update is a sum over incoming edges, each multiplied by the number of symbols that take it.

### Paint fence: symmetry reduces k colours to 2 modes

Count ways to paint `n` posts with `k` colours so that no three consecutive posts share a colour. Tracking the last colour would need `k` modes (and run length), but all colours behave alike, so only the **relation** of the last two posts matters ([chapter 66](https://sanoy24.github.io/dsa-academy-site/dp-states/index.md) on symmetry): `same` (post `i` has the colour of post `i − 1`) and `diff`.

```text
same′ = diff,   diff′ = (same + diff) · (k − 1),   start (one post): same = 0, diff = k
```

A post may repeat the previous colour only if the previous two differed (1 way); it may switch to any of the other `k − 1` colours from either mode. For `n = 3`, `k = 2`: `6` (all 8 colourings except the two monochrome ones).

### Forbidden patterns: a prefix automaton

Count strings of length `n` over an alphabet that do **not** contain a pattern `P` as a substring. The mode is the length of the **longest suffix of the string so far that is a prefix of `P`** (`0 … |P| − 1`; reaching `|P|` means `P` occurred, so that mode is dropped). Appending a symbol moves to a new mode that can be computed once per (mode, symbol). The naive construction below tries every suffix; [KMP and the Z-Algorithm](https://sanoy24.github.io/dsa-academy-site/kmp-and-z/index.md) builds the same table in `O(|P| · σ)` with the prefix function. The same idea powers [Digit DP](https://sanoy24.github.io/dsa-academy-site/digit-dp/index.md).

```python
def count_avoiding(n, pattern, alphabet):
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
# 21 33 8
```

Counting strings that avoid a pattern with a prefix automaton built by brute force.

**Why the mode is enough.** Whether `P` will appear in the future depends only on how much of `P` is already "in progress" at the end of the string, and the longest such partial match determines every shorter one. Two strings with the same longest partial match have exactly the same set of forbidden continuations, which is the future test. The mastery challenge (attendance records) is an automaton with 6 modes built by hand.

## See it

```text
directed graph, nodes: free, hold
free -> hold (buy −p)
hold -> free (sell +p)
```

The basic stock machine: two modes, buy and sell edges, plus a "rest" self-loop on each mode (weight 0, not drawn). Every stock variant edits this diagram.

```text
 p=1 p=2 p=3 p=0 p=2
hold -1 -1 -1 1 1
sold −∞ 1 2 -1 3
rest 0 0 1 2 2
highlighted (row, column): (2, 5)
```

Stock with cooldown on prices [1, 2, 3, 0, 2]: the value of each mode after each day. The answer is max(sold, rest) on the last day = 3.

```text
directed graph, nodes: skip, rob
skip -> rob (+x)
rob -> skip (+0)
```

House robber as a two-mode machine. "skip" has a self-loop; "rob" does not, which is the no-adjacent rule.

## The code

### Listing 1: House robber as a machine, simultaneous and sequential

```python
NEG = float('-inf')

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
# [2, 1, 1, 2] 4 6
```

- Line 4: Start mode: `skipped` with 0 (no house robbed yet). `robbed` is impossible before the first house, so `−∞`.
- Lines 5–6: One line per mode, listing incoming edges: `robbed` is reached only from `skipped` (rob, `+x`); `skipped` from either mode (skip, +0). The tuple assignment reads only the old pair.
- Lines 9–14: The sequential version takes "rob this house" and then "skip this house" in the same step, so the next robbery is adjacent to it. Every output above the correct one is an alarm-triggering plan; on `[2, 7, 9, 3, 1]` it robs every house (22).

### Listing 2: One transaction, unlimited, and a fee: three edits of one machine

```python
NEG = float('-inf')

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
# 7 8 5
```

- Lines 3–7: One transaction: buying always comes from `free₀ = 0`, so `hold` is the best "−price" so far (the cheapest buy), and `sold` the best sale after it. `sold` starting at 0 also covers "never trade".
- Lines 9–13: Unlimited trades: buy from `free`, sell back to `free`. A fee is a weight on the sell edge; nothing else changes.
- Line 16: With fee 2 on `[1, 3, 2, 8]` the machine holds through the dip at 2 (one trade, 8 − 1 − 2 = 5) instead of trading each rise (two fees, 4).

### Listing 3: Cooldown: the correct machine, a stale order, and an exhaustive check

```python
import itertools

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
# 0 1610 (1, 2, 1, 2)
```

- Lines 5–9: Three modes. `hold`: rest or buy from `rest`. `sold`: sell from `hold` (only edge in). `rest`: rest, or wait out the cooldown from `sold`. The answer is the best over the two free modes.
- Lines 11–17: Updating `rest` first lets `hold` read a `rest` that already contains today's sale: buying the day after selling.
- Lines 19–29: The brute force walks every legal plan directly, with `may_buy` false only on the day after a sale.
- Lines 31–37: All 5,460 price lists of length 1 to 6 over values 1 … 4: the machine agrees on every one; the stale order is wrong on 1,610, the shortest being `[1, 2, 1, 2]`.

### Listing 4: At most k transactions with 2k + 1 modes and the large-k shortcut

```python
NEG = float('-inf')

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
# 4 5 0
```

- Lines 5–6: At most `⌊n/2⌋` transactions are ever useful (one per increasing run), so a larger `k` is the unlimited problem: sum of positive rises.
- Lines 7–8: `k + 1` free modes and `k` holding modes (index 0 of `hold` is unused). Only `free_0` is reachable at the start.
- Lines 9–12: One new list per mode family, built entirely from the old lists: the `j`-th buy leaves `freeⱼ₋₁`, its sale enters `freeⱼ`.
- Line 13: Any number of completed transactions up to `k` is allowed: the best free mode.

### Listing 5: Paint fence: two symmetric modes instead of k colours

```python
def paint_fence(n, k):
    same, diff = 0, k                    # one post: k colourings, none "same as previous"
    for _ in range(n - 1):
        same, diff = diff, (same + diff) * (k - 1)
    return same + diff

def paint_fence_brute(n, k):
    import itertools
    return sum(all(not (c[i] == c[i + 1] == c[i + 2]) for i in range(n - 2))
               for c in itertools.product(range(k), repeat=n))

print(paint_fence(3, 2), paint_fence(1, 1), paint_fence(7, 2), paint_fence(4, 3), paint_fence_brute(4, 3))
# 6 1 42 66 66
```

- Line 2: Modes after post `i`: `same` (same colour as post `i − 1`) and `diff`. With one post, every colouring is "diff".
- Line 4: Repeating the colour is allowed only after a `diff` (one way); switching is allowed after either mode, in `k − 1` ways.
- Lines 7–10: The brute force checks all `kⁿ` colourings for three equal in a row.

## What it costs

| Operation | Best | Worst | Space | Why |
| --- | --- | --- | --- | --- |
| any state machine, `s` modes, `e` edges | `Θ(n · e)` | `Θ(n · e)` | `O(s)` | Each step evaluates every edge once; only the previous layer is read. |
| house robber, stock I / II / fee / cooldown | – | `Θ(n)` | `O(1)` | 2 or 3 modes with a constant number of edges. |
| at most `k` transactions | – | `Θ(n · min(k, n))` | `O(k)` | `2k + 1` modes per day; if `k ≥ ⌊n/2⌋` the `O(n)` unlimited formula is used instead. |
| paint fence | – | `Θ(n)` | `O(1)` | Two symmetric modes regardless of `k`. |
| pattern-avoiding strings (naive automaton) | – | `O(m³ σ + n m σ)` | `O(m σ)` | Table: `m σ` entries, each trying `O(m)` suffixes of length `O(m)`; then `n` steps over `m σ` edges. KMP builds the table in `O(m σ)`. |

**Best = worst**: every step evaluates every edge. Space is independent of `n` because the walk view needs only the current layer; storing all layers (`O(n · s)`) is needed only to reconstruct the actions (walk back through the choices, as in [chapter 65](https://sanoy24.github.io/dsa-academy-site/memoization-and-tabulation/index.md)).

## Worked examples

### House robber as a machine

Run the two-mode machine on `a = [2, 7, 9, 3, 1]`.

**Step 1.** Start: robbed = −∞, skipped = 0. House 0 (2): robbed = 0 + 2 = 2, skipped = max(0, −∞) = 0.

```text
array: [r:2, s:0, ·, ·, ·]
highlighted indexes: 0
```

**Step 2.** House 1 (7): robbed = 0 + 7 = 7, skipped = max(0, 2) = 2. House 2 (9): robbed = 2 + 9 = 11, skipped = max(2, 7) = 7.

```text
array: [r:2, r:7, r:11, ·, ·]
highlighted indexes: 2
```

**Step 3.** House 3 (3): robbed = 7 + 3 = 10, skipped = max(7, 11) = 11. House 4 (1): robbed = 11 + 1 = 12, skipped = max(11, 10) = 11.

```text
array: [r:2, r:7, r:11, r:10, r:12]
highlighted indexes: 4
```

**Step 4.** Answer max(12, 11) = 12 (houses 0, 2, 4). The skipped values 0, 2, 7, 11, 11 are `f(0) … f(4)` from the 1D formulation.

**Takeaway:** The extra bit "robbed the last house" replaces looking two steps back; each mode lists its incoming edges.

### Stock with cooldown, day by day

Prices `[1, 2, 3, 0, 2]`, cooldown of one day after each sale. Fill hold, sold, rest.

**Step 1.** Day 0 (p = 1): hold = max(−∞, 0 − 1) = −1; sold = −∞ + 1 = −∞; rest = max(0, −∞) = 0.

```text
 p=1 p=2 p=3 p=0 p=2
hold -1    
sold −∞    
rest 0    
```

**Step 2.** Day 1 (p = 2): hold = max(−1, −2) = −1; sold = −1 + 2 = 1; rest = 0. Day 2 (p = 3): hold = −1; sold = 2; rest = max(0, 1) = 1.

```text
 p=1 p=2 p=3 p=0 p=2
hold -1 -1 -1  
sold −∞ 1 2  
rest 0 0 1  
highlighted (row, column): (2, 3)
```

**Step 3.** Day 3 (p = 0): hold = max(−1, 1 − 0) = 1 (buy at 0 after the cooldown that followed the sale on day 1); sold = −1 + 0 = −1; rest = max(1, 2) = 2.

```text
 p=1 p=2 p=3 p=0 p=2
hold -1 -1 -1 1 
sold −∞ 1 2 -1 
rest 0 0 1 2 
highlighted (row, column): (1, 4)
```

**Step 4.** Day 4 (p = 2): hold = max(1, 2 − 2) = 1; sold = 1 + 2 = 3; rest = max(2, −1) = 2. Answer max(3, 2) = 3: buy 1, sell 2, cool down, buy 0, sell 2.

```text
 p=1 p=2 p=3 p=0 p=2
hold -1 -1 -1 1 1
sold −∞ 1 2 -1 3
rest 0 0 1 2 2
highlighted (row, column): (2, 5)
```

**Takeaway:** Each column is computed only from the previous column; the cooldown is the missing edge sold → hold.

### Catching the stale-value bug

Run the cooldown machine with the order "rest, then hold, then sold" (each line using the latest values) on `[1, 2, 1, 2]`, and compare with the correct simultaneous update.

**Step 1.** Day 0 (1): rest = 0; hold = max(−∞, 0 − 1) = −1; sold = −1 + 1 = 0. Day 1 (2): rest = max(0, 0) = 0; hold = −1; sold = −1 + 2 = 1 (bought at 1, sold at 2).

**Step 2.** Day 2 (1): rest = max(0, 1) = 1, which is legal (rest after day 2 may include the sale on day 1). But then hold = max(−1, **1** − 1) = 0 reads that *new* rest: it buys on day 2, the day right after the sale. sold = 0 + 1 = 1.

**Step 3.** Day 3 (2): rest = max(1, 1) = 1; hold = max(0, 1 − 2) = 0; sold = 0 + 2 = 2. Answer max(2, 1) = 2: two back-to-back trades that break the cooldown.

**Step 4.** Simultaneous update: day 2 computes hold from the **old** rest (0): hold = max(−1, 0 − 1) = −1, and the best is 1 (one trade). The exhaustive search agrees: 1. Over all price lists of length ≤ 6 with values 1 … 4, the stale order is wrong on 1,610 of 5,460.

**Takeaway:** A sequential update can add an edge the diagram does not have. Compute every new value from the previous layer.

### Two transactions with five modes

At most `k = 2` transactions on `[3, 3, 5, 0, 0, 3, 1, 4]`. Track `hold_1, free_1, hold_2, free_2` (with `free_0 = 0`) after each day.

**Step 1.** Days 0–1 (3, 3): `hold_1 = −3` (buy at 3), `free_1 = 0`, `hold_2 = −3` (second buy right after a zero-profit first trade), `free_2 = 0`.

**Step 2.** Day 2 (5): `free_1 = max(0, −3 + 5) = 2`; `free_2 = 2`. Day 3 (0): `hold_1 = max(−3, 0 − 0) = 0`; `hold_2 = max(−3, free_1 − 0) = 2` (using day 2's `free_1`: sold at 5, now buying at 0).

**Step 3.** Day 5 (3): `free_1 = max(2, 0 + 3) = 3`; `free_2 = max(2, 2 + 3) = 5`. Day 6 (1): no change in the free modes.

**Step 4.** Day 7 (4): `free_1 = max(3, 0 + 4) = 4`; `free_2 = max(5, 2 + 4) = 6`. Answer 6: buy 3 sell 5 (+2), buy 0 sell 4 (+4). One transaction alone gets 4; unlimited trading gets 8 (2 + 3 + 3).

**Takeaway:** A budget becomes a chain of modes; each buy moves one step along the chain. `2k + 1` modes, `O(n k)` time.

## Mistakes and edge cases

### Sequential updates that read a value already advanced

House robber `[5, 5]` returns 10; cooldown `[1, 2, 1, 2]` returns 2; maximum product `[-1, -2, -3]` returns 12 ([1D DP](https://sanoy24.github.io/dsa-academy-site/dp-1d/index.md)). Use a tuple assignment, temporaries, or a new list per step. Do not rely on "it happens to be harmless" without a proof.

### Starting impossible modes at 0

Starting `hold = 0` means "holding a share that cost nothing": on `[7, 6, 4, 3, 1]` the unlimited machine would sell it for 7. Impossible start modes are `−∞` for a maximum (or `+∞` for a minimum).

### Returning a non-final mode

An unsold share is worth nothing, and `sold` in the cooldown machine is a final mode as well as `rest`. Take the best over exactly the modes in which the walk may stop: `max(sold, rest)`, not `rest`.

### "Stock with a fee or cooldown is still greedy"

Summing rises pays the fee on every rise: fee 2 on `[1, 3, 2, 8]` gives 4, the machine 5. With a cooldown, back-to-back trades are illegal. The machine handles both by holding through dips (the hold self-loop).

### Huge k, empty or one-day price lists

With `k = 10⁹` an `O(n k)` table cannot even be allocated: use the `k ≥ ⌊n/2⌋` shortcut. With fewer than 2 days no transaction is possible and the answer is 0; with `k = 0` it is 0 too.

### Not drawing the diagram

Stock variants are easy to mix up when coded from memory. Draw the modes and arrows first (30 seconds), state which arrow each rule removes or re-weights, then write one line per mode. Interviewers often ask for the next variant as a follow-up; the diagram makes the change local.

## Summary

- **Modes:** when the extra dimension is a small finite set (holding or not, cooldown, transactions left, last letters), the state is (position, mode) and the problem is a **walk** through a state diagram, one edge per input element.
- **Diagram → DP:** modes = states, actions = edges, gains = weights, plus start and final modes. One line per mode: new value = best over **incoming** edges of (old value + weight). Cost `O(n · edges)`, space `O(modes)`.
- **Start impossible modes at `−∞`** (max) and read the answer from final modes only. A free share (`hold = 0`) or `return rest` instead of `max(sold, rest)` are classic bugs.
- **Simultaneous updates:** compute every new value from the previous step (tuple assignment, temporaries, new list). Sequential updates add two-edge steps: robber `[5, 5]` → 10 (answer 5), cooldown `[1, 2, 1, 2]` → 2 (answer 1; wrong on 1,610 of 5,460 short inputs). Safe only with a domination proof (stock II: same-day buy-sell gains 0).
- **House robber** = 2 modes (robbed / skipped, no robbed → robbed edge); same values as the 1D recurrence.
- **Stock family:** unlimited (free, hold); one transaction (free₀, hold, free₁); fee (sell weight `p − fee`); cooldown (hold, sold, rest; no sold → hold edge); at most `k` (`2k + 1` modes, `O(n k)`; if `k ≥ ⌊n/2⌋` use the sum of rises).
- **[Advanced] Automata for counting:** sum over incoming edges. Paint fence: 2 symmetric modes (same / diff). Attendance: 6 modes (absences, trailing lates). Pattern avoidance: mode = longest suffix that is a prefix of the pattern (KMP builds the table).

### Templates

#### Two-mode machine with simultaneous updates

```python
def solve(prices, fee=0):
    NEG = float('-inf')
    free, hold = 0, NEG                  # start mode free; hold impossible
    for p in prices:
        free, hold = max(free, hold + p - fee), max(hold, free - p)
    return free                          # final mode

print(solve([1, 3, 2, 8, 4, 9], fee=2))
# 8
```

#### Three modes: hold, sold, rest

```python
def solve(prices):
    NEG = float('-inf')
    hold, sold, rest = NEG, NEG, 0
    for p in prices:
        hold, sold, rest = max(hold, rest - p), hold + p, max(rest, sold)
    return max(sold, rest)

print(solve([1, 2, 3, 0, 2]))
# 3
```

#### Designing a machine

```text
MODES     what does the next step need to know? (a small finite set)
EDGES     for each mode and each action: target mode and weight
          rules = missing edges (no buy while holding), weights (fee), or modes (cooldown)
START     start modes 0, impossible modes -inf (max) / +inf (min) / 0 (count)
UPDATE    new[m] = best over edges (m' -> m) of old[m'] + w      <- all from OLD values
ANSWER    best over FINAL modes after the last step
COST      steps x edges time, modes space
```

## Practice problems

### Best time to buy and sell stock (one transaction)

- Level: beginner
- Patterns: State-machine DP
- On the page: https://sanoy24.github.io/dsa-academy-site/dp-state-machine/#pr-dp-state-machine-stock-i

`prices[i]` is the price of a stock on day `i`. Choose one day to buy and a **later** day to sell to maximise the profit. Return the maximum profit, or 0 if no profit is possible.

#### Examples

```text
prices = [7, 1, 5, 3, 6, 4]
=> 5

prices = [7, 6, 4, 3, 1]
=> 0
```

- Buy at 1 (day 1), sell at 6 (day 4).

#### Constraints

- `1 ≤ n ≤ 10⁵`
- `0 ≤ prices[i] ≤ 10⁴`

#### Hints

1. Modes: not bought yet, holding, sold. Which edges exist?
2. Buying only from "not bought yet" (profit 0), so `hold` = best of `−p` so far.
3. `sold = max(sold, hold + p)`, updated together with `hold = max(hold, −p)`.

#### Brute force

Try every pair (buy day, sell day).

```python
def max_profit(prices):
    best = 0
    for i in range(len(prices)):
        for j in range(i + 1, len(prices)):
            best = max(best, prices[j] - prices[i])
    return best
```

Time: `O(n²)`. Space: `O(1)`.

#### Optimized solution

Three-mode machine; the "not bought" mode is constantly 0.

```python
def max_profit(prices):
    hold, sold = float('-inf'), 0
    for p in prices:
        hold, sold = max(hold, -p), max(sold, hold + p)
    return sold
```

Time: `O(n)`. Space: `O(1)`.

#### Why it works

Legal plans are walks `free₀ →` (rest) `→` buy `→ hold →` (rest) `→` sell `→ free₁`, or never trading. After day `i`, `hold` is the best value of a walk ending in `hold` (minus the cheapest price so far), and `sold` the best walk ending in `free₁` or 0. Updating together means a sale on day `i` uses a buy from an earlier day (the old `hold`), so the buy is strictly before the sale; a same-day buy and sell would gain 0 anyway. Fuzzed against the pair brute force on 3,000 random lists.

### Stock with a transaction fee

- Level: easy
- Patterns: State-machine DP
- On the page: https://sanoy24.github.io/dsa-academy-site/dp-state-machine/#pr-dp-state-machine-stock-fee

You may complete as many transactions as you like, holding at most one share at a time, but each transaction (a buy followed by a sell) costs `fee`. Return the maximum profit.

#### Examples

```text
prices = [1, 3, 2, 8, 4, 9], fee = 2
=> 8

prices = [1, 3, 7, 5, 10, 3], fee = 3
=> 6
```

- Buy 1 sell 8 (+5), buy 4 sell 9 (+3).

#### Constraints

- `1 ≤ n ≤ 5 × 10⁴`
- `1 ≤ prices[i] < 5 × 10⁴`
- `0 ≤ fee < 5 × 10⁴`

#### Hints

1. Start from the two-mode machine for unlimited trading.
2. The fee is a weight on one edge. Which one?
3. `free′ = max(free, hold + p − fee)`, `hold′ = max(hold, free − p)`.

#### Brute force

Recursively try every action on every day (no memo).

```python
def max_profit_fee(prices, fee):
    def go(i, holding):
        if i == len(prices):
            return 0
        best = go(i + 1, holding)
        if holding:
            best = max(best, prices[i] - fee + go(i + 1, False))
        else:
            best = max(best, -prices[i] + go(i + 1, True))
        return best
    return go(0, False)
```

Time: `O(2ⁿ)`. Space: `O(n)` depth.

#### Optimized solution

Two modes; the fee is charged on the sell edge.

```python
def max_profit_fee(prices, fee):
    free, hold = 0, float('-inf')
    for p in prices:
        free, hold = max(free, hold + p - fee), max(hold, free - p)
    return free
```

Time: `O(n)`. Space: `O(1)`.

#### Why it works

Plans are walks in the two-mode machine, one action per day, and the total fee equals the number of sell edges times `fee`, which is exactly what the edge weight charges. Each line takes the best incoming edge from the previous day, so induction on the day gives the best walk ending in each mode; the final mode is `free`. The machine holds through dips whenever a second fee would cost more than the dip. Fuzzed against the recursion on 3,000 random inputs (`n ≤ 10`).

### Stock with a one-day cooldown

- Level: medium
- Patterns: State-machine DP
- On the page: https://sanoy24.github.io/dsa-academy-site/dp-state-machine/#pr-dp-state-machine-stock-cooldown

Unlimited transactions, at most one share at a time, but after you sell you cannot buy on the next day. Return the maximum profit.

#### Examples

```text
prices = [1, 2, 3, 0, 2]
=> 3

prices = [1]
=> 0
```

- buy, sell, cooldown, buy, sell.

#### Constraints

- `1 ≤ n ≤ 5000`
- `0 ≤ prices[i] ≤ 1000`

#### Hints

1. Two modes are not enough: after a sale the future differs (no buy tomorrow). Add a mode.
2. Modes `hold`, `sold` (sold today), `rest` (free and allowed to buy). Draw the edges.
3. `hold′ = max(hold, rest − p)`, `sold′ = hold + p`, `rest′ = max(rest, sold)`, all from the old values; answer `max(sold, rest)`.

#### Brute force

Recurse over days with (holding, may buy today), no memo.

```python
def max_profit_cooldown(prices):
    def go(i, holding, may_buy):
        if i == len(prices):
            return 0
        best = go(i + 1, holding, True)
        if holding:
            best = max(best, prices[i] + go(i + 1, False, False))
        elif may_buy:
            best = max(best, -prices[i] + go(i + 1, True, True))
        return best
    return go(0, False, True)
```

Time: `O(2ⁿ)`. Space: `O(n)` depth.

#### Optimized solution

Three-mode machine with simultaneous updates.

```python
def max_profit_cooldown(prices):
    hold, sold, rest = float('-inf'), float('-inf'), 0
    for p in prices:
        hold, sold, rest = max(hold, rest - p), hold + p, max(rest, sold)
    return max(sold, rest)
```

Time: `O(n)`. Space: `O(1)`.

#### Why it works

**Modes pass the future test.** Holding a share, having sold today (no buy tomorrow) and being free to buy are exactly the three situations with different allowed actions tomorrow, so (day, mode) is a correct state; (day, holding?) is too small, because it merges "sold today" with "free for a while".

**Edges.** Into `hold`: keep holding, or buy from `rest`. Into `sold`: only sell from `hold`. Into `rest`: keep resting, or the cooldown day after `sold`. There is no `sold → hold` edge, which is the rule. Simultaneous updates keep every walk to one edge per day; the stale order breaks it on `[1, 2, 1, 2]` (2 instead of 1). Exhaustively checked on all 5,460 price lists of length ≤ 6 over 1 … 4, and fuzzed on 2,000 random lists with `n ≤ 12`.

### Stock with at most k transactions

- Level: hard
- Patterns: State-machine DP, 2D / grid DP
- On the page: https://sanoy24.github.io/dsa-academy-site/dp-state-machine/#pr-dp-state-machine-stock-iv

You may complete **at most** `k` transactions (each a buy followed by a later sell), holding at most one share at a time. Return the maximum profit.

#### Examples

```text
k = 2, prices = [2, 4, 1]
=> 2

k = 2, prices = [3, 2, 6, 5, 0, 3]
=> 7
```

- Buy 2 sell 6, buy 0 sell 3.

#### Constraints

- `1 ≤ k ≤ 100` (follow-up: `k` up to `10⁹`)
- `1 ≤ n ≤ 1000`
- `0 ≤ prices[i] ≤ 1000`

#### Hints

1. The future needs the number of transactions used. Modes: `freeⱼ` and `holdⱼ` for `j ≤ k`.
2. `holdⱼ′ = max(holdⱼ, freeⱼ₋₁ − p)`, `freeⱼ′ = max(freeⱼ, holdⱼ + p)`; `free_0 = 0`.
3. If `k ≥ ⌊n/2⌋` the limit never binds: sum the positive rises.

#### Brute force

Recurse over days with (holding, transactions left), no memo.

```python
def max_profit_k(k, prices):
    def go(i, holding, left):
        if i == len(prices):
            return 0
        best = go(i + 1, holding, left)
        if holding:
            best = max(best, prices[i] + go(i + 1, False, left))
        elif left > 0:
            best = max(best, -prices[i] + go(i + 1, True, left - 1))
        return best
    return go(0, False, k)
```

Time: `O(2ⁿ)`. Space: `O(n)` depth.

#### Optimized solution

`2k + 1` modes updated from the previous day's lists; the unlimited formula when `k ≥ ⌊n/2⌋`.

```python
def max_profit_k(k, prices):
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
    return max(free)
```

Time: `O(n · min(k, n))`. Space: `O(k)`.

#### Why it works

**Machine.** The modes record exactly what the future depends on: whether a share is held and how many transactions have been started. The `j`-th buy is the edge `freeⱼ₋₁ → holdⱼ` (`−p`), its sale `holdⱼ → freeⱼ` (`+p`), and every mode has a rest self-loop. Plans with at most `k` transactions are exactly the walks from `free_0`; induction on the day gives the best walk into every mode, and the answer is the best free mode. Lists are rebuilt from the old lists each day, so every walk uses one edge per day.

**Shortcut.** The unlimited optimum uses one transaction per maximal increasing run; runs have at least two days and are disjoint, so at most `⌊n/2⌋` transactions are ever useful (proof in the deep section). Hence `k ≥ ⌊n/2⌋` is the unlimited problem. Fuzzed against the recursion on 3,000 random inputs (`n ≤ 10`, `k ≤ 4`).

### Minimum swaps to make two sequences increasing

- Level: interview
- Patterns: State-machine DP
- On the page: https://sanoy24.github.io/dsa-academy-site/dp-state-machine/#pr-dp-state-machine-min-swaps

Two arrays `a` and `b` of equal length. In one operation you may swap `a[i]` with `b[i]` (same index). Return the minimum number of swaps that makes **both** arrays strictly increasing. The input guarantees that it is possible.

#### Examples

```text
a = [1, 3, 5, 4], b = [1, 2, 3, 7]
=> 1

a = [0, 3, 5, 8, 9], b = [2, 1, 4, 6, 9]
=> 1
```

- Swap index 3: a = [1, 3, 5, 7], b = [1, 2, 3, 4].

#### Constraints

- `2 ≤ n ≤ 10⁵`
- `0 ≤ a[i], b[i] ≤ 2 × 10⁵`
- A solution always exists

#### Hints

1. Whether index `i` can keep or swap depends only on what is now at index `i − 1`. Two modes per index: `keep` and `swap`.
2. Write the conditions: "no swap at `i − 1` or `i`" needs `a[i − 1] < a[i]` and `b[i − 1] < b[i]`; "swap at exactly one of them" needs `a[i − 1] < b[i]` and `b[i − 1] < a[i]`.
3. `keep′` = min over legal predecessors with no swap at `i`; `swap′` = 1 + min over legal predecessors with a swap at `i`. Both conditions may hold at once.

#### Brute force

Try every subset of indices to swap.

```python
def min_swap(a, b):
    n, best = len(a), float('inf')
    for mask in range(1 << n):
        x = [b[i] if mask >> i & 1 else a[i] for i in range(n)]
        y = [a[i] if mask >> i & 1 else b[i] for i in range(n)]
        if all(x[i] < x[i + 1] and y[i] < y[i + 1] for i in range(n - 1)):
            best = min(best, bin(mask).count('1'))
    return best
```

Time: `O(2ⁿ · n)`. Space: `O(n)`.

#### Optimized solution

Two modes per index (swapped or not), edges guarded by the two order conditions.

```python
def min_swap(a, b):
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
    return min(keep, swap)
```

Time: `O(n)`. Space: `O(1)`.

#### Why it works

**State.** After deciding indices `0 … i`, the only thing index `i + 1` needs is which pair of values now sits at index `i`, which is determined by whether `i` was swapped. So the modes are `keep` and `swap`, and the value is the fewest swaps among `0 … i` that keep both prefixes increasing.

**Edges.** Between indices `i − 1` and `i` there are four combinations. Same choice (keep–keep or swap–swap) compares `a` with `a` and `b` with `b` (swapping both indices leaves the comparisons the same). Opposite choices compare `a[i − 1]` with `b[i]` and `b[i − 1]` with `a[i]`. Each guarded edge is legal exactly when both comparisons hold, and a swap at `i` costs 1. The two guards can both hold, so both are checked, not `elif`. Fuzzed against the subset brute force on 3,000 random solvable inputs (`n ≤ 8`).

Next chapter: [2D and Grid DP](https://sanoy24.github.io/dsa-academy-site/dp-2d/index.md)
