---
title: "Amortized Analysis"
description: "The three methods of amortized analysis, each worked through on real structures, including a queue built from two stacks. 5 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/amortized-analysis/
chapter: 14
part: "Data Structures"
label: Essential
prerequisites: ["dynamic-arrays","asymptotic-notation"]
updated: 2026-12-25
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Amortized Analysis

Aggregate, accounting and potential methods on real examples.

Chapter 14 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Define amortized cost precisely, and tell it apart from worst-case cost per operation, average-case cost and expected cost.
- Use the **aggregate method**: bound the total cost of any sequence of `m` operations, then divide by `m`.
- Use the **accounting method**: charge each operation a fixed amount, store the surplus as credit on the data structure, and prove the credit never goes negative.
- Use the **potential method**: choose a potential function `Φ`, compute amortized cost as actual cost plus `ΔΦ`, and prove the bound by telescoping.
- Apply all three methods to the binary counter, the multipop stack, the dynamic array and the queue built from two stacks.
- Recognize the "each element enters and leaves once" argument that makes a `while` loop inside a `for` loop run in `O(n)` total.
- Explain, with counterexamples, when amortized bounds fail: added operations, rewinding to old states, and hard per-operation deadlines.
- Prove that a table which doubles when full and halves when a quarter full has `O(1)` amortized insert and delete. [Advanced]

**Builds on:**

- [Dynamic Arrays](https://sanoy24.github.io/dsa-academy-site/dynamic-arrays/index.md): The resize-and-copy step, the `< 2n` copy bound for doubling, the thrashing counterexample and the quarter rule. This chapter re-proves those results with general methods that work for other structures too.
- [Big O, Ω and Θ, and Best/Average/Worst Case](https://sanoy24.github.io/dsa-academy-site/asymptotic-notation/index.md): Worst, average and best case are different questions from `O`, `Ω` and `Θ`. Amortized cost is a fourth kind of question: it bounds whole sequences, not single operations or random inputs.

## Introduction

A commuter pays for a monthly train pass once, at the start of the month. On that day, travel is expensive; on every other day it looks free. Asking "what does one day of travel cost?" gives a misleading answer whichever day you pick. The right question is "what does a month cost, divided by the number of trips?", and the answer is the same every month.

Many data structures behave like this. A dynamic array's `append` is usually one write, but occasionally it copies everything. A worst-case bound per operation, `O(n)`, multiplied by `n` operations suggests `O(n²)`. The truth, proved in [Dynamic Arrays](https://sanoy24.github.io/dsa-academy-site/dynamic-arrays/index.md), is `O(n)`. **Amortized analysis** is the set of techniques for getting such totals right: it bounds the cost of a *sequence* of operations, so that the rare expensive ones are paid for by the many cheap ones.

This is not a guess about typical behaviour. An amortized bound is a **guarantee** for every sequence, including the worst one an adversary could choose. This chapter teaches three methods for proving such guarantees and uses them on four classic structures, then shows the most common use in interviews: proving that a nested loop is linear.

**Predict:** A binary counter starts at 0 and is incremented 8 times (0 → 1 → … → 8). Incrementing flips bits: 0111 → 1000 flips four. How many bit flips happen in total over the 8 increments?

**Answer:** 15. **15.** The increments flip 1, 2, 1, 3, 1, 2, 1 and 4 bits. One increment can flip many bits, but the lowest bit flips every time, the next every second time, the next every fourth time: `8 + 4 + 2 + 1 = 15`, less than `2 × 8`. The average is under 2 flips per increment, even though the worst single increment flips 4.

## What amortized cost means

Consider a data structure that starts in some initial state (usually empty) and receives a sequence of `m` operations. Let `c_i` be the **actual cost** of the `i`-th operation: the number of basic steps it really performs. An assignment of **amortized costs** `ĉ_i` to the operations is valid if, for **every** sequence of operations,

```text
c₁ + c₂ + … + c_m  ≤  ĉ₁ + ĉ₂ + … + ĉ_m
```

The total amortized cost is an upper bound on the total actual cost, for every sequence and every prefix of it.

If every operation has amortized cost `O(1)`, then any `m` operations cost `O(m)` in total. Individual operations may cost more than their amortized cost (an expensive resize) or less (a cheap write); only the running total is guaranteed. The bound must hold for **every prefix** of the sequence too, which is why it is usually stated "for every sequence of `m` operations starting from the initial state".

Four different questions. Saying "amortized" when you mean "average", or the reverse, is a common and costly error in interviews.

| Kind of bound | What it bounds | Randomness? | Example |
| --- | --- | --- | --- |
| **Worst case per operation** | every single operation | none | deque `popleft`: `O(1)` every time |
| **Amortized** | the total of any sequence, divided by its length | none | list `append`: `O(1)` amortized, `O(n)` for one resize |
| **Average case** | cost averaged over a distribution of *inputs* | in the input | linear search for a random element: `n/2` comparisons |
| **Expected** | cost averaged over the *algorithm's own* random choices, for every input | in the algorithm | quicksort with a random pivot: `O(n log n)` expected |

> **Amortized bounds are worst-case bounds**
>
> An average-case bound can be broken by an unlucky or malicious input. An amortized bound cannot: it holds for the worst possible sequence. What it gives up is the guarantee for each *individual* operation.

## Method 1: the aggregate method

**The method:** find an upper bound `T(m)` on the total actual cost of any sequence of `m` operations, by counting how often each kind of work can happen in total. The amortized cost of each operation is then `T(m)/m`. It is the simplest method and the one used most in practice, but it gives every operation the same amortized cost.

### Example 1: the multipop stack

A stack supports `push(x)` (cost 1), `pop()` (cost 1) and `multipop(k)`, which pops `min(k, size)` elements (cost `min(k, size)`). One `multipop` can cost `O(n)`, so the naive bound for `m` operations is `O(m²)`.

**Aggregate argument:** an element can be popped (by `pop` or within a `multipop`) at most once after it is pushed. So the total number of pops over the whole sequence is at most the total number of pushes, which is at most `m`. All the pushing and popping together costs at most `2m`. Every operation has amortized cost `O(1)`, even though `multipop` can be `Θ(n)` by itself.

### Example 2: the binary counter

A `k`-bit counter is stored as an array of bits, `bits[0]` the lowest. `increment` turns trailing 1s into 0s (the carry) and then the first 0 into a 1. Its actual cost is the number of bits flipped, up to `k` (for 0111…1). Naive bound for `n` increments: `O(nk)`.

Eight increments from 0. The total, 15, is less than `2 × 8`.

| Value | Bits (3 2 1 0) | Flips | Running total |
| --- | --- | --- | --- |
| 1 | 0 0 0 1 | 1 | 1 |
| 2 | 0 0 1 0 | 2 | 3 |
| 3 | 0 0 1 1 | 1 | 4 |
| 4 | 0 1 0 0 | 3 | 7 |
| 5 | 0 1 0 1 | 1 | 8 |
| 6 | 0 1 1 0 | 2 | 10 |
| 7 | 0 1 1 1 | 1 | 11 |
| 8 | 1 0 0 0 | 4 | 15 |

**Aggregate argument:** count flips per bit instead of per increment. Bit 0 flips on every increment: `n` times. Bit 1 flips every second increment: `⌊n/2⌋` times. Bit `j` flips every `2^j` increments: `⌊n/2^j⌋` times. So the total is

```text
n + ⌊n/2⌋ + ⌊n/4⌋ + …  <  n (1 + 1/2 + 1/4 + …)  =  2n
```

Fewer than `2n` flips for `n` increments: amortized `O(1)` per increment, independent of `k`. The exact total is `2n − s(n)`, where `s(n)` is the number of 1 bits in `n` (the *beginner* problem).

### Example 3: the dynamic array

This is the argument of [Dynamic Arrays](https://sanoy24.github.io/dsa-academy-site/dynamic-arrays/index.md): `n` appends do `n` writes, and the resizes copy `1 + 2 + 4 + …` elements, a geometric series below `2n`. Total below `3n`: amortized at most 3 per append.

## Method 2: the accounting method

**The method:** charge each operation a fixed **amortized cost** `ĉ_i` (think of coins). When an operation's actual cost is less than its charge, the surplus is stored as **credit** on specific parts of the data structure. When an operation costs more than its charge, it spends stored credit to cover the difference. The single thing to prove is the **credit invariant**: the stored credit is never negative. Then the total charged always covers the total actual cost, so the charges are valid amortized costs.

```text
credit after m operations  =  Σ ĉᵢ − Σ cᵢ  ≥  0
```

If the credit never goes negative, total actual cost ≤ total amortized cost.

The accounting method can give different operations different amortized costs, and the credit is attached to something concrete, which makes the proof easy to check.

### The binary counter: 2 coins per increment

Charge each increment **2**. Every increment sets exactly one bit from 0 to 1 (unless it overflows): pay 1 coin for that flip and leave **1 coin of credit on the bit** just set. When a later carry flips that bit back to 0, the flip is paid by the coin sitting on it. **Invariant:** every 1 bit carries one coin, so the credit equals the number of 1 bits, which is never negative. So `n` increments cost at most `2n` flips. ∎

### The dynamic array: 3 coins per append

Charge each append **3**: 1 pays for writing the new element, and 2 are left as credit on it. Consider a resize from capacity `c` to `2c`, which copies `c` elements. Since the previous resize (from `c/2` to `c`), exactly `c/2` new elements have been appended, each leaving 2 coins: `c` coins in total, exactly enough for the `c` copies. The old elements had spent their coins at the previous resize, and the new elements pay for themselves and for one old element each. Worked example 2 traces the bank balance.

> **How to find the charge**
>
> Ask: "what future expensive work does this operation make necessary?" A new 1 bit will need to be cleared once; a new array element will need to be copied once and pay for one older element's copy. Charge the immediate cost plus enough to prepay that future work.

## Method 3: the potential method

**The method:** instead of coins on individual elements, store the credit as a single number that depends only on the current state of the structure, the **potential** `Φ(D)`. Think of it as stored energy: cheap operations raise it, expensive operations release it. Define the amortized cost of operation `i` as its actual cost plus the change in potential:

```text
ĉᵢ  =  cᵢ + Φ(Dᵢ) − Φ(Dᵢ₋₁)
```

`D_i` is the state after operation `i`; `D_0` is the initial state.

**Why this works (telescoping).** Sum over `m` operations: each intermediate `Φ(D_i)` appears once with a plus sign and once with a minus sign, and cancels.

```text
Σ ĉᵢ  =  Σ cᵢ + Φ(D_m) − Φ(D₀)
```

So if `Φ(D_m) ≥ Φ(D_0)` for every reachable state, then `Σ c_i ≤ Σ ĉ_i`.

The usual way to guarantee that condition is to choose `Φ` with **`Φ(D_0) = 0` and `Φ(D) ≥ 0` for every state**. (If `Φ(D_0)` is some constant `p`, the total actual cost is at most the total amortized cost plus `p`, which changes nothing asymptotically.) The whole difficulty is choosing `Φ`: it should be large exactly when an expensive operation is coming, so that the drop in `Φ` pays for it.

### The binary counter: Φ = number of 1 bits

Suppose an increment clears `t` trailing 1s and sets one 0 to 1. Actual cost `t + 1`. The number of 1s changes by `1 − t`. Amortized cost `= (t + 1) + (1 − t) = 2`. `Φ` starts at 0 (counter 0) and is never negative. So `n` increments cost at most `2n`. ∎

### The dynamic array: Φ = 2n − c

Let the array start with capacity 0 (the first append allocates 1 slot), `n` elements and capacity `c`. Take `Φ = 2n − c`. Under doubling, the array is always at least half full after the first append, so `Φ ≥ 0`, and `Φ = 0` initially.

- **Append without resize:** actual 1; `n` grows by 1, so `ΔΦ = 2`. Amortized `= 3`.
- **Append with resize** (`n = c ≥ 1` before): actual `c + 1` (copy `c`, write 1). Before, `Φ = 2c − c = c`; after, `n = c + 1` and capacity `2c`, so `Φ = 2(c + 1) − 2c = 2`. `ΔΦ = 2 − c`. Amortized `= c + 1 + 2 − c = 3`.
- **First append** (`c = 0`): actual 1, `Φ` goes from 0 to `2 − 1 = 1`. Amortized 2.

Every append has amortized cost at most 3, so `n` appends cost at most `3n`. ∎ The potential is large (about `c`) exactly when the array is full and a resize is due; the resize drops it to 2, releasing the stored energy that pays for the copy.

## All three methods on one structure: a queue from two stacks

A queue (first in, first out) can be built from two stacks. `enqueue` pushes onto an **inbox** stack. `dequeue` pops from an **outbox** stack; if the outbox is empty, it first moves every element from the inbox to the outbox, one pop and one push each, which reverses their order so that the oldest element ends up on top. One `dequeue` can cost `Θ(n)`. What do `m` operations cost?

```text
stack, bottom to top: [3, 2, 1]
```

After enqueueing 1, 2, 3, the inbox holds them with 3 on top. The first dequeue moves them to the outbox (1 ends on top) and pops 1: six stack operations plus one pop. The next two dequeues pop 2 and 3 directly.

Three proofs of the same fact: every operation is `O(1)` amortized.

| Method | Argument |
| --- | --- |
| **Aggregate** | Each element is pushed onto the inbox once, popped from the inbox at most once, pushed onto the outbox at most once and popped from the outbox at most once: at most 4 stack operations per element over its whole life. `m` operations involve at most `m` elements, so the total is at most `4m`. |
| **Accounting** | Charge `enqueue` 3 and `dequeue` 1 (plus the move, if any). `enqueue` pays 1 for its push and leaves 2 coins on the element. A move of `k` elements costs `2k`, paid by the 2 coins on each. The final pop is the 1 charged to `dequeue`. Credit = 2 × (inbox size) ≥ 0. |
| **Potential** | `Φ = 2 ×` (inbox size). `enqueue`: actual 1, `ΔΦ = +2`, amortized 3. `dequeue` without a move: actual 1, `ΔΦ = 0`, amortized 1. `dequeue` moving `k`: actual `2k + 1`, `ΔΦ = −2k`, amortized 1. |

Notice that the three methods agree, and that the potential is just the accounting credit written as a function of the state. That is typical: the accounting method is easier to discover, the potential method easier to write down rigorously.

## The interview use: nested loops that are linear

The most frequent use of amortized reasoning in interviews is not a data structure but a loop. A `while` loop inside a `for` loop looks like `O(n²)`, but if every iteration of the inner loop **permanently consumes** something of which there are only `n`, the inner loop runs at most `n` times **in total**, over all iterations of the outer loop.

```python
def next_greater(a):
    """ans[i] = the first value to the right of a[i] that is larger, or -1."""
    ans = [-1] * len(a)
    waiting = []                       # indices still looking for a greater value
    for i, x in enumerate(a):
        while waiting and a[waiting[-1]] < x:
            ans[waiting.pop()] = x     # each index is popped at most once
        waiting.append(i)              # each index is pushed exactly once
    return ans

print(next_greater([2, 1, 2, 4, 3]))   # [4, 2, 4, -1, -1]
```

**Aggregate argument:** each index is pushed exactly once (line 8) and popped at most once (line 7), so the `while` body runs at most `n` times over the *whole* function. The total is `O(n)` for the `for` loop plus `O(n)` for all the `while` iterations: `O(n)`. The same argument proves that [sliding windows](https://sanoy24.github.io/dsa-academy-site/sliding-window/index.md) are linear (the left pointer only moves right, at most `n` steps in total), that [monotonic stacks](https://sanoy24.github.io/dsa-academy-site/monotonic-stack/index.md) are linear, and that the cyclic placement in [Arrays](https://sanoy24.github.io/dsa-academy-site/arrays/index.md) ("first missing positive") is linear.

> **How to say it**
>
> "The inner loop can run many times for one `i`, but each iteration pops an index, and each index is pushed once, so across the whole run there are at most `n` pops. Total `O(n)`, amortized `O(1)` per element." Naming the resource that is consumed (pops, pointer moves, elements placed) is the whole proof.

## When amortized bounds fail

An amortized bound is a statement about a specific set of operations on a structure that evolves forward from its initial state. Change either assumption and the bound can collapse.

> **Add a decrement to the binary counter**
>
> With increment *and* decrement, start at `2^k − 1` (all ones) and alternate: increment to `2^k` (flips `k + 1` bits), decrement back to `2^k − 1` (flips `k + 1` bits), and so on. Every operation costs `k + 1`: `n` operations cost `Θ(nk)`, not `O(n)`. In the potential argument, a decrement from `2^k` turns one 1 into `k` ones, *raising* `Φ` by `k − 1`, so its amortized cost is `Θ(k)`. The bound "increment is `O(1)` amortized" was only ever true for sequences of increments.

**Rewinding to an old state.** Amortization assumes each unit of stored credit is spent once. If you can copy the structure (or keep old versions) and apply the expensive operation to the same expensive state repeatedly, the credit is spent many times. Example: copy a full dynamic array of `n` elements `n` times and append once to each copy: every append resizes, total `Θ(n²)`. *Persistent* data structures, which keep old versions, need worst-case or specially designed bounds for this reason.

**Hard per-operation deadlines.** An amortized bound says nothing about any single operation. A game frame, an audio callback or a request with a latency target can be blown by one `O(n)` resize even though throughput is excellent. When single operations matter, use worst-case structures or de-amortize ([Dynamic Arrays](https://sanoy24.github.io/dsa-academy-site/dynamic-arrays/index.md), incremental copying).

**Where amortized bounds are the right tool:** the batch total is what matters (building a list, processing a file, running an algorithm to completion). That covers most algorithmic work, and it is why amortized structures (dynamic arrays, hash tables with resizing, [Union-Find](https://sanoy24.github.io/dsa-academy-site/union-find/index.md) with path compression, splay trees) are everywhere.

## Proof: grow at full, shrink at a quarter

*Advanced/Optional*

A table with `n` elements and capacity `c` supports `push` (double when full, copying `n`) and `pop` (after removing, halve when `4n ≤ c` and `c > 1`, copying the `n` remaining). [Dynamic Arrays](https://sanoy24.github.io/dsa-academy-site/dynamic-arrays/index.md) argued informally that this is `O(1)` amortized. Here is the potential proof. Let `α = n/c` be the **load factor** and define

```text
Φ  =  2n − c     if α ≥ 1/2
Φ  =  c/2 − n    if α < 1/2
```

The potential is 0 when the table is exactly half full and grows as the load factor moves towards either resize point: up to about `c` when full, and `c/4` when a quarter full.

`Φ ≥ 0` in both cases by construction. The intuition: right after any resize the table is exactly half full, so `Φ = 0`, and the potential has to be rebuilt, at a bounded rate per operation, before the next resize can happen. Case by case (actual cost + `ΔΦ`):

For the shrink row: before the pop the table held `n + 1` elements with `c = 4n`, so `α < 1/2` and `Φ = 2n − n − 1`; after halving, `n` elements in capacity `2n` give `α = 1/2` and `Φ = 0`.

| Operation | Actual | ΔΦ | Amortized |
| --- | --- | --- | --- |
| push, `α ≥ 1/2`, no resize | 1 | +2 | 3 |
| push that doubles (`n = c` before) | `c + 1` | `2 − c` | 3 |
| push, `α < 1/2` before | 1 | −1, or a small rise when crossing `1/2` | ≤ 3 |
| pop, `α ≥ 1/2` after | 1 | −2 | −1 |
| pop, `α < 1/2` after, no shrink | 1 | +1, or less when crossing `1/2` | ≤ 2 |
| pop that halves (`4n = c` after) | `1 + n` | `−(n − 1)`: from `c/2 − (n + 1) = n − 1` down to 0 | 2 |

Every operation has amortized cost at most 3. With the table starting at capacity 1 and empty, `Φ(D_0) = 1/2`, so any `m` operations cost at most `3m + 1/2`: `O(1)` amortized. ∎ **The thrashing policy fails this test:** if the table halved at `α = 1/2`, it would land at `α = 1` (`Φ ≈ c`) right after shrinking, so a shrink would have to *create* potential instead of releasing it, and no constant bound exists. Listing 3 checks the table above mechanically on thousands of random sequences.

## See it

```text
array: [0, 1, 1, 1]
bit 3 -> index 0
bit 0 -> index 3
highlighted indexes: 1, 2, 3
```

The counter at 7, drawn with the highest bit on the left. The next increment flips the three highlighted 1s to 0 (paid by the coin stored on each) and bit 3 to 1 (paid by the increment's own charge, which also leaves a coin there).

```text
stack, bottom to top: [5, 4]
```

Two-stack queue: the inbox after enqueueing 4 and 5, while the outbox still holds older elements. Each element carries 2 coins in the inbox, enough to pay for its later move (one pop, one push).

```text
array: [a, b, c, d, e, ·, ·, ·]
Φ = 2·5 − 8 = 2 -> index 4
highlighted indexes: 4
```

Dynamic array potential `Φ = 2n − c` just after a resize: 2. Each further append raises it by 2; when the array is full again (`n = 8`) it reaches 8, exactly the number of elements the next resize copies.

## The code

### Listing 1: A binary counter that counts its own work

```python
class BinaryCounter:
    def __init__(self, k):
        self.bits = [0] * k          # bits[0] is the lowest bit
        self.flips = 0               # actual cost so far

    def increment(self):
        i = 0
        while i < len(self.bits) and self.bits[i] == 1:
            self.bits[i] = 0         # carry: clear a trailing 1
            self.flips += 1
            i += 1
        if i < len(self.bits):
            self.bits[i] = 1         # set the first 0
            self.flips += 1

    def value(self):
        return sum(b * 2 ** i for i, b in enumerate(self.bits))

c = BinaryCounter(16)
for n in range(1, 9):
    c.increment()
    print(n, c.flips, 2 * n - bin(n).count("1"))
# 1 1 1 / 2 3 3 / 3 4 4 / 4 7 7 / 5 8 8 / 6 10 10 / 7 11 11 / 8 15 15
print(c.value())                     # 8
```

- Lines 1–4: A fixed array of `k` bits, lowest first, plus a running count of flips: the actual cost that the amortized analysis bounds.
- Lines 6–14: The `while` clears trailing 1s (the carry), the `if` sets the first 0. One increment flips `t + 1` bits for `t` trailing ones, up to `k`. If every bit was 1, the counter wraps to 0 (overflow).
- Lines 16–17: The value is `Σ bits[i] · 2^i`. This is for checking only; it is `O(k)` and not part of the cost.
- Lines 19–24: After `n` increments the total flips equal `2n − s(n)`, where `bin(n).count("1")` counts the 1s in `n`'s binary representation (`bin(5)` is `"0b101"`). Always below `2n`: the aggregate bound, exactly.

### Listing 2: A queue from two stacks, with its cost counted

```python
class TwoStackQueue:
    def __init__(self):
        self.inbox = []              # new elements are pushed here
        self.outbox = []             # elements leave from here
        self.cost = 0                # stack pushes and pops performed

    def enqueue(self, x):
        self.inbox.append(x)
        self.cost += 1

    def dequeue(self):
        if not self.outbox:
            while self.inbox:        # move everything, reversing the order
                self.outbox.append(self.inbox.pop())
                self.cost += 2
        if not self.outbox:
            raise IndexError("dequeue from empty queue")
        self.cost += 1
        return self.outbox.pop()

q = TwoStackQueue()
for x in [1, 2, 3]:
    q.enqueue(x)
print(q.dequeue(), q.cost)           # 1 10   (3 pushes + 6 for the move + 1 pop)
q.enqueue(4)
print(q.dequeue(), q.dequeue(), q.dequeue(), q.cost)   # 2 3 4 16
```

- Lines 1–5: Two Python lists used only as stacks (`append` and `pop` at the end, both amortized `O(1)`). `cost` counts stack operations, the actual cost in the analysis.
- Lines 7–9: `enqueue` is one push. In the accounting method it is charged 3: 1 for this push and 2 coins left on the element for its future move.
- Lines 11–19: Only when the outbox is empty does `dequeue` move the inbox across. Popping the inbox yields the newest element first, so after the move the **oldest** element is on top of the outbox: FIFO order. Elements are never moved back, so each element is moved at most once.
- Lines 21–26: The first dequeue costs 7 by itself (6 for moving three elements, 1 pop): a `Θ(n)` operation. Over the whole sequence, 8 operations cost 16, at most `4` per element as the aggregate argument promises. Element 4 waits in the inbox until the outbox is empty again.

### Listing 3: Checking a potential function by machine

```python
import random
from fractions import Fraction

def worst_amortized(ops, step, phi, state):
    """Apply ops; return the largest actual cost + change in phi seen."""
    worst = 0
    before = phi(state)
    for op in ops:
        actual = step(state, op)            # do the operation, return its cost
        after = phi(state)
        assert after >= 0, "potential went negative"
        worst = max(worst, actual + after - before)
        before = after
    return worst

def table_step(t, op):
    """t = {'n': size, 'c': capacity}. Double at full, halve at a quarter."""
    if op == "push":
        cost = 1
        if t["n"] == t["c"]:
            cost += t["n"]                  # copy everything
            t["c"] *= 2
        t["n"] += 1
    else:
        t["n"] -= 1
        cost = 1
        if t["c"] > 1 and 4 * t["n"] <= t["c"]:
            cost += t["n"]                  # copy what is left
            t["c"] //= 2
    return cost

def table_phi(t):
    n, c = t["n"], t["c"]
    return Fraction(2 * n - c) if 2 * n >= c else Fraction(c, 2) - n

random.seed(1)
worst = 0
for trial in range(2000):
    ops, size = [], 0
    for _ in range(200):
        op = "push" if size == 0 or random.random() < 0.55 else "pop"
        size += 1 if op == "push" else -1
        ops.append(op)
    worst = max(worst, worst_amortized(ops, table_step, table_phi, {"n": 0, "c": 1}))
print(worst)                                # 3
```

- Lines 4–14: A generic checker. For each operation it measures the actual cost, recomputes `Φ`, asserts `Φ ≥ 0`, and records `c_i + ΔΦ`. If the largest value stays at a constant across many random sequences, that is strong evidence (not a proof) that the potential argument is right.
- Lines 16–30: The table of the advanced section: double when full (copying `n`), and after a pop, halve when `4n ≤ c` (copying the `n` that remain). The cost model counts element writes and copies.
- Lines 32–34: The two-case potential. `Fraction` keeps `c/2` exact, so no floating-point rounding can hide a violation.
- Lines 36–45: 2,000 random sequences of 200 operations, biased towards growth so that both resizes occur. The worst amortized cost observed is 3, matching the case table. Try replacing `4 * t["n"]` with `2 * t["n"]` (the thrashing rule): the worst value jumps to 127 on the same sequences, because the potential argument no longer holds.

## What it costs

| Operation | Best | Average | Worst | Space | Why |
| --- | --- | --- | --- | --- | --- |
| Binary counter `increment` (`k` bits) | `O(1)` | `O(1)` amortized | `O(k)` | `O(k)` | One increment can flip all `k` bits, but bit `j` flips only every `2^j` increments: fewer than `2n` flips for `n` increments. Potential: number of 1 bits. |
| Multipop stack: `push`, `pop`, `multipop(k)` | `O(1)` | `O(1)` amortized | `O(n)` for `multipop` | `O(n)` | Every element is popped at most once after being pushed, so total pops ≤ total pushes ≤ `m`. |
| Dynamic array `append` | `O(1)` | `O(1)` amortized | `O(n)` | `O(n)` | Charge 3: one for the write, two to copy this element and one older element at the next resize. Potential `2n − c`. |
| Two-stack queue `enqueue` / `dequeue` | `O(1)` | `O(1)` amortized | `O(n)` for `dequeue` | `O(n)` | Each element is moved from inbox to outbox at most once: at most 4 stack operations per element. Potential: twice the inbox size. |
| Table with doubling and quarter shrinking | – | `O(1)` amortized per push or pop | `O(n)` | `O(n)` | Two-case potential (0 at half full, rising towards either resize point): every operation has amortized cost ≤ 3. |
| `while` inside `for` that consumes a finite resource | – | – | `O(n)` total | depends | If each inner iteration permanently uses up one of `n` items (a pop, a pointer step), the inner loop runs at most `n` times over the whole run. |

In this table, "average" means **amortized**: the total cost of any sequence of `m` operations, divided by `m`, in the worst case. No probability is involved. "Worst" is the cost of the single most expensive operation.

## Worked examples

### Aggregate: the multipop stack

Starting from an empty stack, the operations are: push ×5, multipop(3), push ×2, multipop(10), push. Find the actual cost of each operation, the total, and compare with the aggregate bound `2m`.

**Step 1.** **Push ×5:** cost 1 each, 5 in total. The stack holds 5 elements.

```text
stack, bottom to top: [1, 2, 3, 4, 5]
```

**Step 2.** **multipop(3):** pops 3 elements, cost 3. The stack holds 2.

```text
stack, bottom to top: [1, 2]
```

**Step 3.** **Push ×2:** cost 2. Stack holds 4. **multipop(10):** only 4 elements exist, so it pops 4, cost `min(10, 4) = 4`. The stack is empty.

**Step 4.** **Push:** cost 1. **Total:** `5 + 3 + 2 + 4 + 1 = 15` over `m = 10` operations. The bound: total pops (7) ≤ total pushes (8), so total ≤ `2 × 8 = 16 ≤ 2m = 20`. ✓

**Step 5.** **Why the naive bound is wrong.** "multipop can cost `O(n)`, so `m` operations cost `O(mn)`" is a correct upper bound but a loose one: a `multipop` can only remove elements that earlier pushes put there, and each element can be removed once. Expensive operations are rare *because* cheap ones must come first to make them possible.

**Takeaway:** Aggregate method: find a resource that bounds the expensive work in total (here, elements pushed), not per operation.

### Accounting: the bank balance of a dynamic array

A dynamic array starts at capacity 1 and doubles when full. Each append is charged 3 coins. Track the bank balance (coins charged minus actual cost) through 9 appends and show it never goes negative.

**Step 1.** **Append 1:** charged 3, actual 1 (write). Balance 2. Capacity 1.

**Step 2.** **Append 2:** full; actual 1 copy + 1 write = 2. Balance `2 + 3 − 2 = 3`. Capacity 2. **Append 3:** full; copy 2 + write = 3. Balance `3 + 3 − 3 = 3`. Capacity 4.

**Step 3.** **Append 4:** fits; balance 5. **Append 5:** full; copy 4 + write = 5, balance `5 + 3 − 5 = 3`. Capacity 8.

```text
array: [1, 2, 3, 4, 5, ·, ·, ·]
balance 3 -> index 4
```

**Step 4.** **Appends 6, 7, 8:** fit; balance 5, 7, 9. **Append 9:** full; copy 8 + write = 9, balance `9 + 3 − 9 = 3`. Capacity 16.

**Step 5.** **The invariant.** After each append, balance `= 2(n − c/2) + 1`, where `c` is the capacity: 2 coins for each element added since the last resize, plus 1 left over. Just before a resize (`n = c`) the balance is `c + 1`, enough for the `c` copies. After it, `2 × 1 + 1 = 3`. Since the balance never goes negative, `n` appends cost at most `3n`. ∎

**Takeaway:** Accounting method: overcharge cheap operations, attach the surplus to the elements that will cause future work, and prove the balance never goes negative.

### Potential: tracing the two-stack queue

With `Φ = 2 ×` (inbox size), compute actual cost, `ΔΦ` and amortized cost for: enqueue 1, enqueue 2, enqueue 3, dequeue, enqueue 4, dequeue, dequeue, dequeue.

**Step 1.** **Enqueue 1, 2, 3:** each actual 1, inbox grows by 1, `ΔΦ = +2`, amortized 3. After them, `Φ = 6`.

```text
stack, bottom to top: [1, 2, 3]
```

**Step 2.** **Dequeue:** outbox empty, so move 3 elements (6 operations), then pop: actual 7. Inbox empties: `ΔΦ = 0 − 6 = −6`. Amortized `7 − 6 = 1`. The outbox now holds 3, 2 with 2 on top.

```text
stack, bottom to top: [3, 2]
```

**Step 3.** **Enqueue 4:** actual 1, `ΔΦ = +2`, amortized 3. **Dequeue:** outbox not empty: pop 2, actual 1, `ΔΦ = 0`, amortized 1. **Dequeue:** pop 3, amortized 1.

**Step 4.** **Dequeue:** outbox empty; move 4 (2 operations) and pop: actual 3, `ΔΦ = −2`, amortized 1.

**Step 5.** **Totals.** Actual: `3 + 7 + 1 + 1 + 1 + 3 = 16`. Amortized: `3 × 4 + 1 × 4 = 16`. Final `Φ = 0`, so the two totals are equal here, as the telescoping identity `Σĉ = Σc + Φ_end − Φ_0` says. Whatever the sequence, total actual ≤ `3 ×` (enqueues) + (dequeues).

**Takeaway:** Potential method: pick `Φ` to be large when expensive work is pending (a full inbox). Expensive operations then release potential, and every amortized cost is a small constant.

### Counterexample: when a nested loop really is quadratic

Both functions below have a `while` inside a `for`. One is `O(n)`, one is `Θ(n²)`. Decide which, and prove it with the "consumed resource" test.

```python
def f(a):                        # version A
    stack = []
    for x in a:
        while stack and stack[-1] < x:
            stack.pop()
        stack.append(x)
    return len(stack)

def g(a):                        # version B
    count = 0
    for i in range(len(a)):
        j = i
        while j < len(a) and a[j] >= a[i]:
            j += 1
        count += j - i
    return count
```

**Step 1.** **Version A.** Each inner iteration performs a `pop`. Each element is appended once, so it can be popped at most once. Total pops over the whole run ≤ `n`. The resource is consumed permanently: a popped element never comes back. Total: `O(n)`.

**Step 2.** **Version B.** Each inner iteration advances `j`. But `j` is **reset to `i`** at the start of every outer iteration, so the steps are not consumed: the same positions are walked again and again. Nothing bounds the total by `n`.

**Step 3.** **A bad input for B.** On a non-decreasing array such as `[1, 2, …, n]`, the inner loop for `i` runs to the end: `n − i` steps. Total `n + (n − 1) + … + 1 = n(n + 1)/2 = Θ(n²)`. The amortized argument fails because there is no finite resource behind the inner loop.

**Step 4.** **The test.** Ask: "what does one inner iteration use up, and can it be used again?" A pop of an element that was pushed once, a pointer that only moves forward, a value placed into its final position: those are consumed. A pointer that restarts is not. Version B can be made linear (it counts, for each `i`, the run of values `≥ a[i]` starting at `i`; a monotonic stack does it in `O(n)`), but not by this loop.

**Takeaway:** A nested loop is linear only if each inner step consumes something that can never be reused. Find the resource or find the quadratic input.

## Mistakes and edge cases

### "Amortized O(1) means O(1) on average for random inputs"

Amortized bounds involve no probability. They hold for every sequence, chosen by an adversary if you like. "Average" and "expected" are different notions (Section D table).

### "Amortized O(1) means every operation is fast"

A single operation can be `Θ(n)`: a resize, a big `multipop`, a `dequeue` that moves the whole inbox. If each operation has a deadline, amortized bounds are not enough.

### Multiplying the worst case per operation by m

"`dequeue` is `O(n)`, so `m` operations are `O(mn)`." True but loose. Ask whether the expensive case can happen repeatedly without cheap operations in between; usually it cannot.

### A potential that can go negative

The telescoping argument needs `Φ(D_i) ≥ Φ(D_0)` for every reachable state. Choosing, say, `Φ = c − 2n` for the dynamic array gives negative amortized costs for appends and a negative potential, and proves nothing. Always check `Φ_0 = 0` (or a constant) and `Φ ≥ 0`.

### Moving elements back in the two-stack queue

A variant that moves everything back to the inbox after each `dequeue` (to "keep one stack") makes alternating enqueue/dequeue cost `Θ(n)` each: elements are moved many times, so the aggregate argument fails. Move only when the outbox is empty, and never back.

### Changing the operation set

An amortized bound proved for increments alone is false once decrements are allowed (Section D). When a problem adds an operation (reset, undo, copy), redo the analysis with the new operation included.

### Copying or rewinding a structure

Credit is spent once. If old states are reused (persistence, backtracking with snapshots, copying a full list and appending to every copy), the expensive operation can be repeated without the cheap ones that paid for it.

### Calling a sliding window or monotonic stack O(n²)

Interviewers often probe the complexity of a solution with a `while` inside a `for`. Answer with the consumed resource: "each element is pushed once and popped at most once, so the inner loop runs at most `n` times in total: `O(n)`."

## Summary

- **Amortized cost** bounds the total of every sequence: `Σ c_i ≤ Σ ĉ_i` for every sequence from the initial state. No probability. Single operations can still be expensive.
- Four different questions: worst case per operation, amortized (sequences), average case (random inputs), expected (the algorithm's random choices).
- **Aggregate:** bound the total by counting a resource (pops ≤ pushes; bit `j` flips `⌊n/2^j⌋` times), then divide by `m`.
- **Accounting:** charge a fixed amount, store surplus as credit on elements, prove credit ≥ 0. Counter: 2 per increment (1 coin per 1 bit). Array: 3 per append.
- **Potential:** `ĉ_i = c_i + Φ(D_i) − Φ(D_(i−1))`; telescopes to `Σĉ = Σc + Φ_end − Φ_0`. Need `Φ_0 = 0`, `Φ ≥ 0`. Counter: number of 1s. Array: `2n − c`. Two-stack queue: twice the inbox size.
- Classic results: binary counter < `2n` flips; multipop ≤ `2m`; doubling array ≤ `3n`; two-stack queue ≤ 4 stack operations per element; grow-at-full, shrink-at-quarter table ≤ 3 per operation.
- **Nested loops:** a `while` inside a `for` is `O(n)` total if each inner iteration permanently consumes one of `n` items (a pop, a forward pointer step). A pointer that restarts is not consumed.
- Amortized bounds fail when operations are added (decrement), when states are copied or rewound, and when single operations have deadlines.

### Templates

#### Potential method, step by step

```text
1. Choose Φ(state) with Φ(initial) = 0 and Φ ≥ 0 always.
2. For each operation: amortized = actual + Φ(after) − Φ(before).
3. Show every amortized cost is ≤ some constant (case by case).
4. Conclude: total actual ≤ total amortized ≤ constant × m.
```

#### Queue from two stacks

```python
def dequeue():
    if not outbox:
        while inbox:
            outbox.append(inbox.pop())   # each element moves once
    return outbox.pop()
```

#### Linear nested loop (consumed resource)

```python
stack = []
for i, x in enumerate(a):
    while stack and condition(stack[-1], x):
        stack.pop()          # each index popped at most once
    stack.append(i)          # each index pushed exactly once
```

## Practice problems

### Total bit flips of a counter

- Level: beginner
- Patterns: Bit manipulation
- On the page: https://sanoy24.github.io/dsa-academy-site/amortized-analysis/#pr-amortized-analysis-total-flips

A binary counter starts at 0. Return the total number of bit flips performed by `n` increments (from 0 up to `n`). Then prove the total is less than `2n`.

#### Examples

```text
n = 1
=> 1

n = 4
=> 7

n = 8
=> 15
```

- Increments flip 1, 2, 1 and 3 bits.

#### Constraints

- `0 ≤ n ≤ 10¹⁸`

#### Hints

1. Simulate: the increment from `i − 1` to `i` flips (number of trailing 1s of `i − 1`) + 1 bits.
2. Count per bit instead of per increment: how many times does bit `j` flip during `n` increments?
3. Bit `j` flips `⌊n/2^j⌋` times. Add those up. Can you get a closed form?

#### Brute force

Simulate every increment on a list of bits and count the flips.

```python
def total_flips(n):
    bits = [0] * 64
    flips = 0
    for _ in range(n):
        i = 0
        while bits[i] == 1:
            bits[i] = 0
            flips += 1
            i += 1
        bits[i] = 1
        flips += 1
    return flips
```

Time: `O(n)` (amortized, by this chapter). Space: `O(1)`.

#### Optimized solution

Bit j flips floor(n / 2^j) times; add those up by halving n.

```python
def total_flips(n):
    total = 0
    while n > 0:
        total += n         # flips of the current lowest bit
        n //= 2            # move to the next bit
    return total
```

Time: `O(log n)`. Space: `O(1)`.

#### Why it works

**Per-bit count.** Bit `j` changes exactly when the counter passes a multiple of `2^j`: going from `q · 2^j − 1` to `q · 2^j`. Among `1 … n` there are `⌊n/2^j⌋` multiples of `2^j`, so bit `j` flips `⌊n/2^j⌋` times. The loop adds `n, ⌊n/2⌋, ⌊n/4⌋, …` because `n //= 2` applied `j` times gives `⌊n/2^j⌋`. ∎

**The bound.** `n + n/2 + n/4 + … < 2n`, so the total is below `2n`. In fact it equals `2n − s(n)`, with `s(n)` the number of 1s in `n`'s binary form (`bin(n).count("1")`): for `n = 8`, `16 − 1 = 15`. Note that the brute force is also `O(n)`, not `O(n · 64)`: that is exactly the amortized bound this problem proves.

### Implement a queue using two stacks

- Level: easy
- Patterns: Stack simulation, Data-structure design
- On the page: https://sanoy24.github.io/dsa-academy-site/amortized-analysis/#pr-amortized-analysis-queue-from-stacks

Implement `MyQueue` with `push(x)` (add to the back), `pop()` (remove and return the front), `peek()` (return the front) and `empty()`, using only two Python lists as stacks (`append`, `pop()`, `[-1]`, `len`). Every operation must be `O(1)` amortized. All calls are valid (no `pop` or `peek` on an empty queue).

#### Examples

```text
push 1, push 2, peek(), pop(), empty()
=> 1, 1, False

push 1, pop(), empty()
=> 1, True

push 1, push 2, pop(), push 3, pop(), pop()
=> 1, 2, 3
```

#### Constraints

- At most 100 calls in the examples; your design must handle `10⁵`.

#### Hints

1. With one list you would need `pop(0)`, which is `O(n)`. What does moving all elements from one stack to another do to their order?
2. Keep an inbox for pushes and an outbox for pops. When must you move elements?
3. Move only when the outbox is empty, and move everything. Never move back.

#### Brute force

For every pop or peek, move everything to the second stack, read the top, and move everything back.

```python
class MyQueue:
    def __init__(self):
        self.main, self.temp = [], []

    def push(self, x):
        self.main.append(x)

    def _front(self, remove):
        while self.main:
            self.temp.append(self.main.pop())
        x = self.temp.pop() if remove else self.temp[-1]
        while self.temp:
            self.main.append(self.temp.pop())
        return x

    def pop(self):
        return self._front(True)

    def peek(self):
        return self._front(False)

    def empty(self):
        return not self.main
```

Time: `O(n)` per pop or peek. Space: `O(n)`.

#### Optimized solution

Inbox and outbox; refill the outbox from the inbox only when it is empty.

```python
class MyQueue:
    def __init__(self):
        self.inbox, self.outbox = [], []

    def push(self, x):
        self.inbox.append(x)

    def _refill(self):
        if not self.outbox:
            while self.inbox:
                self.outbox.append(self.inbox.pop())

    def pop(self):
        self._refill()
        return self.outbox.pop()

    def peek(self):
        self._refill()
        return self.outbox[-1]

    def empty(self):
        return not self.inbox and not self.outbox
```

Time: `O(1)` amortized per operation. Space: `O(n)`.

#### Why it works

**Order.** Invariant: the queue, front to back, is the outbox read from top to bottom, followed by the inbox read from bottom to top. A push adds to the inbox top, the back of the queue. A refill happens only when the outbox is empty, and popping the inbox moves its elements in reverse, so the oldest inbox element lands on top of the outbox: the invariant still holds. So `pop` and `peek` always see the front. ∎

**Cost.** Each element is pushed to the inbox once, moved to the outbox at most once, and popped once: `O(1)` amortized per operation (aggregate method), even though one refill can move `n` elements. The brute force moves every element twice on *every* `pop`, so alternating push and pop costs `Θ(n)` each.

### Online stock span

- Level: medium
- Patterns: Monotonic stack
- On the page: https://sanoy24.github.io/dsa-academy-site/amortized-analysis/#pr-amortized-analysis-stock-span

Design `StockSpanner` with a method `next(price)` that receives the stock price of each day, in order, and returns the **span** for that day: the number of consecutive days, ending today and going backwards, on which the price was at most today's price. Each call must be `O(1)` amortized.

#### Examples

```text
prices 100, 80, 60, 70, 60, 75, 85
=> 1, 1, 1, 2, 1, 4, 6

prices 10, 20, 30
=> 1, 2, 3

prices 30, 20, 10
=> 1, 1, 1
```

- For 75: days with 75, 60, 70, 60 are all ≤ 75, then 80 stops it: span 4.

#### Constraints

- `1 ≤ price ≤ 10⁵`
- Up to `10⁴` calls.

#### Hints

1. Keep all prices and walk back from today. What is the cost on a rising sequence?
2. If yesterday's price was ≤ today's, then everything *yesterday's span* covered is also ≤ today's. Can you jump over it?
3. Keep a stack of `(price, span)` pairs. While the top price is ≤ today's, pop it and add its span to today's.
4. Why is that `O(1)` amortized? Count pushes and pops over all calls.

#### Brute force

Store every price; for each new day, walk back until a higher price.

```python
class StockSpanner:
    def __init__(self):
        self.prices = []

    def next(self, price):
        self.prices.append(price)
        span = 0
        i = len(self.prices) - 1
        while i >= 0 and self.prices[i] <= price:
            span += 1
            i -= 1
        return span
```

Time: `O(n)` per call, `Θ(n²)` for a rising sequence. Space: `O(n)`.

#### Optimized solution

A stack of (price, span) with strictly decreasing prices; absorb every block whose price is ≤ today's.

```python
class StockSpanner:
    def __init__(self):
        self.stack = []                  # (price, span), prices strictly decreasing

    def next(self, price):
        span = 1
        while self.stack and self.stack[-1][0] <= price:
            span += self.stack.pop()[1]  # absorb a whole block of days
        self.stack.append((price, span))
        return span
```

Time: `O(1)` amortized per call. Space: `O(n)`.

#### Why it works

**Invariant:** the stack, bottom to top, holds one entry per "block" of recent days, with strictly decreasing prices. An entry `(p, s)` stands for the day with price `p` and the `s − 1` days immediately before it, all with prices ≤ `p`. Together the blocks cover every day so far, in order.

**Correctness.** Today's span extends backwards over every day with price ≤ today's. If the top block's price `p` is ≤ today's, then every day in that block (all ≤ `p`) is ≤ today's, so the whole block is absorbed. The first block whose price exceeds today's stops the span, and so does its head day. Absorbing blocks keeps the prices strictly decreasing, so the invariant holds after pushing today's block. ∎

**Amortized cost.** Each call pushes exactly one entry, and each entry is popped at most once over the whole run. So `n` calls do at most `n` pops in total: `O(n)`, `O(1)` amortized per call, though one call can pop `Θ(n)` entries (a new all-time high after a long decline).

### A counter with increment and reset

- Level: hard
- Patterns: Bit manipulation, Data-structure design
- On the page: https://sanoy24.github.io/dsa-academy-site/amortized-analysis/#pr-amortized-analysis-counter-with-reset

Implement `ResetCounter(k)`, a `k`-bit binary counter stored as a list of bits (lowest first), with `increment()` (add 1, wrapping to 0 on overflow), `reset()` (set the value to 0) and `value()`. Track the actual work in an attribute `work`: one unit per bit written by `increment` or `reset` (`value()` is free). Any sequence of `m` increments and resets must do `O(m)` work **independent of `k`**. Prove it.

#### Examples

```text
k = 8: increment ×5, value()
=> 5

then reset(), increment(), value()
=> 1

k = 64: 1000 × (increment, increment, reset); work ≤ 3 · 2000 + 1000?
=> True
```

#### Constraints

- `1 ≤ k ≤ 64`
- Up to `10⁵` operations.

#### Hints

1. Clearing all `k` bits on every reset is correct. What does it cost when resets are frequent and `k` is large?
2. Which bits can possibly be 1 at the time of a reset?
3. Track `high`, the index of the highest 1 bit (`−1` if none). Reset only needs to clear bits `0 … high`.
4. For the proof: charge each increment 3 coins. One pays for setting a bit to 1, one is left on that bit for clearing it by a carry, one is left on the *position* for being scanned by the next reset. Why has every position `0 … high` received such a coin since the last reset?

#### Brute force

Reset writes 0 into all k bits.

```python
class ResetCounter:
    def __init__(self, k):
        self.bits, self.work = [0] * k, 0

    def increment(self):
        i = 0
        while i < len(self.bits) and self.bits[i] == 1:
            self.bits[i] = 0
            self.work += 1
            i += 1
        if i < len(self.bits):
            self.bits[i] = 1
            self.work += 1

    def reset(self):
        for i in range(len(self.bits)):
            self.bits[i] = 0
            self.work += 1

    def value(self):
        return sum(b * 2 ** i for i, b in enumerate(self.bits))
```

Time: `O(1)` amortized increment, `Θ(k)` every reset. Space: `O(k)`.

#### Optimized solution

Remember the highest 1 bit; reset clears only bits 0..high.

```python
class ResetCounter:
    def __init__(self, k):
        self.bits, self.work = [0] * k, 0
        self.high = -1                   # index of the highest 1 bit

    def increment(self):
        i = 0
        while i < len(self.bits) and self.bits[i] == 1:
            self.bits[i] = 0
            self.work += 1
            i += 1
        if i < len(self.bits):
            self.bits[i] = 1
            self.work += 1
            self.high = max(self.high, i)
        else:
            self.high = -1               # overflow: every bit is now 0

    def reset(self):
        for i in range(self.high + 1):
            self.bits[i] = 0
            self.work += 1
        self.high = -1

    def value(self):
        return sum(b * 2 ** i for i, b in enumerate(self.bits))
```

Time: `O(1)` amortized for both operations. Space: `O(k)`.

#### Why it works

**`high` is the highest 1 bit.** An increment that does not overflow never clears a bit above the one it sets (it only clears the trailing 1s below it), so the highest 1 bit is either unchanged or the newly set bit: `max(high, i)`. An overflow clears everything: `−1`. A reset clears everything: `−1`. So bits above `high` are always 0, and clearing `0 … high` resets the counter. ∎

**Every position `0 … high` was set to 1 since the last reset.** After a reset the counter counts up from 0. For bit `high` to be 1, the value reached at least `2^(high)`, so it passed through `2^(high) − 1`, the value at which bits `0 … high − 1` were all 1. (Overflow returns the counter to 0 with `high` `= −1`, the same as a reset, so the argument restarts there.)

**Accounting.** Charge `increment` 3 and `reset` 1. An increment pays 1 for the bit it sets, leaves 1 coin on that bit (for clearing it later by a carry) and 1 coin on that *position*, earmarked for the next reset's scan. Carries are paid by the coins on the 1 bits. A reset scans positions `0 … high`, each of which has received at least one earmarked coin since the last reset; it spends one per position and discards any extras. The reset's own 1 pays for setting `high`. Credit is never negative, so `m` operations cost at most `3m` bit writes. The brute force pays `k` per reset: with `k = 64` and 1,000 resets, 64,000 units against at most 7,000.

### Asteroid collision

- Level: interview
- Patterns: Stack simulation
- On the page: https://sanoy24.github.io/dsa-academy-site/amortized-analysis/#pr-amortized-analysis-asteroid-collision

Asteroids move along a line. `asteroids[i]` gives size `|a|` and direction: positive moves right, negative moves left, all at the same speed. When a right-mover meets a left-mover, the smaller one explodes; equal sizes both explode. Two asteroids moving the same way never meet. Return the asteroids left after all collisions, in order. Give an `O(n)` solution and justify the bound.

#### Examples

```text
asteroids = [5, 10, -5]
=> [5, 10]

asteroids = [8, -8]
=> []

asteroids = [10, 2, -5]
=> [10]

asteroids = [-2, -1, 1, 2]
=> [-2, -1, 1, 2]
```

- -5 meets 10 and explodes.
- -5 destroys 2, then is destroyed by 10.
- The left-movers are already to the left of the right-movers.

#### Constraints

- `2 ≤ n ≤ 10⁴`
- `−1000 ≤ a[i] ≤ 1000`, `a[i] ≠ 0`

#### Hints

1. A collision only happens between a right-mover and a left-mover *to its right*. Repeatedly resolving the first such adjacent pair works. What does it cost?
2. Scan left to right and keep the survivors so far. Which survivors can a new left-mover hit?
3. Only right-movers at the end of the survivors list, nearest first. That is a stack.
4. Bound the total work: how many times can one asteroid be popped?

#### Brute force

Repeatedly find the first adjacent (right-mover, left-mover) pair and resolve it, until none remain.

```python
def asteroid_collision(asteroids):
    a = list(asteroids)
    changed = True
    while changed:
        changed = False
        for i in range(len(a) - 1):
            if a[i] > 0 and a[i + 1] < 0:
                if a[i] > -a[i + 1]:
                    del a[i + 1]
                elif a[i] < -a[i + 1]:
                    del a[i]
                else:
                    del a[i:i + 2]
                changed = True
                break
    return a
```

Time: `O(n²)`. Space: `O(n)`.

#### Optimized solution

Stack of survivors. A new left-mover destroys right-movers on top of the stack while it is bigger.

```python
def asteroid_collision(asteroids):
    stack = []
    for a in asteroids:
        alive = True
        while alive and a < 0 and stack and stack[-1] > 0:
            if stack[-1] < -a:
                stack.pop()          # the top explodes; a keeps going
            elif stack[-1] == -a:
                stack.pop()          # both explode
                alive = False
            else:
                alive = False        # a explodes
        if alive:
            stack.append(a)
    return stack
```

Time: `O(n)`. Space: `O(n)`.

#### Why it works

**Invariant:** after processing a prefix, `stack` is exactly the set of survivors of that prefix, in order, and it contains no colliding pair: no right-mover is followed by a left-mover. Such a stack looks like some left-movers followed by some right-movers. A new right-mover cannot hit anything (everything to its left either moves left, away, or moves right at the same speed): push it. A new left-mover meets the right-movers at the top of the stack, nearest first, which is exactly the `while` loop's order; once it meets a left-mover or the stack empties, it is safe. Each case keeps the invariant. ∎

**Why `O(n)` despite the nested loop.** Every iteration of the `while` either pops an asteroid or ends the loop. Each asteroid is pushed at most once and therefore popped at most once, so the total number of pops over the whole run is at most `n`. Total work: `O(n)` for the `for` loop plus `O(n)` for all `while` iterations. The brute force rescans from the start after every collision: up to `n` collisions, each found by an `O(n)` scan and fixed by an `O(n)` deletion: `O(n²)`.

Next chapter: [Strings](https://sanoy24.github.io/dsa-academy-site/strings/index.md)
