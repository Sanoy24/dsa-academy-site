---
title: "Fast and Slow Pointers"
description: "The tortoise and hare technique: find the middle of a linked list, detect a cycle and prove where it starts. 7 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/fast-slow-pointers/
chapter: 39
part: "Core Algorithms & Patterns"
label: Essential
prerequisites: ["linked-lists","two-pointers"]
updated: 2026-12-25
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Fast and Slow Pointers

Cycle detection, middles and Floyd's algorithm.

Chapter 39 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Find the middle of a linked list in one pass with a slow and a fast pointer, choose between the **first** and **second** middle of an even-length list, and prove where each loop stops.
- Detect a cycle in `O(1)` extra space with **Floyd's algorithm**, and prove the exact moment the pointers meet: the first multiple of the cycle length that is at least the tail length.
- Find where the cycle **starts** and how **long** it is, and prove why resetting one pointer to the head works.
- Recognise **implicit** linked lists: any sequence `x → f(x)` over a finite set ends in a cycle, which turns problems such as happy numbers and "find the duplicate in 1..n" into cycle detection.
- Combine fast/slow with reversal (palindrome lists) and with path switching (intersection of two lists), and say when a hash set is the better tool.
- Use **Brent's algorithm**, which finds the cycle with fewer evaluations of `f`. [Advanced]

**Builds on:**

- [Linked Lists: Singly and Doubly](https://sanoy24.github.io/dsa-academy-site/linked-lists/index.md): You need `ListNode` with `val` and `next`, walking a list with `while node:`, the `None` checks before each `.next`, and in-place reversal (save, flip, advance).
- [Two Pointers](https://sanoy24.github.io/dsa-academy-site/two-pointers/index.md): You need the habit of naming what each pointer means (an invariant) and of justifying every move. Chapter 37 had three families: opposite ends, reader/writer, one pointer per sequence. This chapter adds the fourth: two pointers on the same path, moving at different speeds.

## Introduction

Two people run on a track, one twice as fast as the other. If the track is a straight road, the fast runner simply reaches the end first and they never meet again. If the track is a loop, the fast runner eventually comes up behind the slow one and passes them. So without any map of the track, the runners can tell which kind it is: **if they ever meet again, the track has a loop.**

A linked list is such a track. Each node only knows its successor, so you cannot see the whole shape. A list either ends at `None` or, because of a bug or by design, some node's `next` points back to an earlier node and the walk goes round forever. Remembering every node you have visited would detect that, but costs `O(n)` memory. Two pointers moving at speeds 1 and 2 detect it with **two variables**, and, with one more simple step, find exactly where the loop begins. The same two speeds also find the middle of a list in one pass: when the fast pointer has covered the whole list, the slow one has covered half.

**Predict:** In the list `1 → 2 → 3 → 4 → 5`, both pointers start at 1. Each step moves `slow` one node and `fast` two nodes, until `fast` is on the last node. Which value is `slow` on at the end?

**Answer:** 3. **3**. After step 1, slow is on 2 and fast on 3; after step 2, slow is on 3 and fast on 5, the last node. Fast covered 4 links, slow 2: half as many, so slow is in the middle.

## Two pointers, two speeds

Both pointers start at the head. In every step `slow` moves one node and `fast` moves two. Number the nodes along the walk `x[0]` (the head), `x[1] = x[0].next`, `x[2]`, and so on. The whole technique rests on one invariant:

```text
after t steps:  slow = x[t]   and   fast = x[2t]
```

Fast has always walked exactly twice as far as slow. Everything in this chapter is a consequence of this fact plus the shape of the list.

Two questions follow from it. **On a list that ends**, when `fast` reaches the end, where is `slow`? Halfway: that gives the middle. **On a list that loops**, `fast` never reaches an end, so does it ever land on the same node as `slow`? Yes, and we will compute exactly when: that gives cycle detection.

| family (chapter 37 + this one) | pointers | typical use |
| --- | --- | --- |
| opposite ends | start at both ends, move inward | pair sums in a sorted array, palindromes |
| reader / writer | same direction, the writer lags | remove duplicates in place |
| one per sequence | one pointer in each input | merging, subsequence checks |
| **fast / slow** | same path, speeds 1 and 2 | middle, cycle detection, cycle start, duplicate in 1..n |

[Linked Lists](https://sanoy24.github.io/dsa-academy-site/linked-lists/index.md) already used one fixed-gap variant: to find the `n`-th node from the end, `lead` moves `n` steps ahead and then both move at the same speed. There the **gap** is constant; here the gap grows by one node per step. That growing gap is what makes the meeting argument work.

## Finding the middle, and which middle

An odd-length list has one middle node. An even-length list has two candidates, and different problems need different ones. Two loop conditions give the two answers (listing 1):

```python
# second middle: index n // 2
slow = fast = head
while fast and fast.next:
    slow = slow.next
    fast = fast.next.next

# first middle: index (n - 1) // 2   (head must not be None)
slow = fast = head
while fast.next and fast.next.next:
    slow = slow.next
    fast = fast.next.next
```

> **Where each loop stops**
>
> Use 0-based positions in a list of `n ≥ 1` nodes. By the invariant, after `t` iterations `slow` is on node `t` and `fast` on node `2t`.
>
> **Second middle.** The loop continues while nodes `2t` and `2t + 1` both exist, i.e. while `2t + 1 ≤ n − 1`. It stops at the smallest `t` with `2t + 1 ≥ n`, which is `t = ⌊n/2⌋` (check: for `n = 5`, `t = 2`; for `n = 6`, `t = 3`). So `slow` is on node `⌊n/2⌋`: the exact middle when `n` is odd, the **second** of the two middles when `n` is even. It also handles the empty list: `fast` is `None` and the loop does not run.
>
> **First middle.** The loop continues while nodes `2t + 1` and `2t + 2` both exist, i.e. while `2t + 2 ≤ n − 1`. It stops at the smallest `t` with `2t + 2 ≥ n`, which is `t = ⌈n/2⌉ − 1 = ⌊(n − 1)/2⌋`. For odd `n` this is the same middle; for even `n` it is the **first** middle. ∎

The index `slow` stops on. The two loops differ only for even `n`.

| `n` | 1 | 2 | 3 | 4 | 5 | 6 |
| --- | --- | --- | --- | --- | --- | --- |
| second middle (`fast and fast.next`) | 0 | 1 | 1 | 2 | 2 | 3 |
| first middle (`fast.next and fast.next.next`) | 0 | 0 | 1 | 1 | 2 | 2 |

**Which one to use.** To split a list into two halves and cut the link between them (merge sort on a list, reorder list), you need the **last node of the first half**, so you can set `mid.next = None`. That is the first middle. To start the second half for a comparison (palindrome check) the second middle is convenient: it is the first node of the second half, and for odd `n` the middle node simply belongs to it. Worked example 4 shows what goes wrong when merge sort uses the wrong one.

Counting the length first and walking to `n // 2` also works: two passes instead of one, the same `O(n)`. One pass matters when the list is a stream you can only read once.

## Cycle detection: Floyd's tortoise and hare

A list whose walk never reaches `None` has a **rho shape** (like the Greek letter ρ): a **tail** of `μ` nodes (`x[0] … x[μ−1]`, possibly none) followed by a **cycle** of `λ` nodes (`x[μ] … x[μ+λ−1]`), after which the walk returns to `x[μ]`. A list of `n` nodes has `μ + λ = n`.

```text
directed graph, nodes: 1, 2, 3, 4, 5, 6
1 -> 2
2 -> 3
3 -> 4
4 -> 5
5 -> 6
6 -> 3
highlighted nodes: 3
```

A rho-shaped list: `1 → 2 → 3 → 4 → 5 → 6`, and 6 links back to 3. Tail length `μ = 2` (nodes 1 and 2), cycle length `λ = 4` (nodes 3, 4, 5, 6). The highlighted node 3 is the cycle start `x[μ]`.

**The simple method** keeps a set of visited nodes and stops at the first node seen twice: `O(n)` time and `O(n)` memory. **Floyd's method** (listing 2) moves `slow` one step and `fast` two steps, and reports a cycle if they ever stand on the same node; if `fast` reaches `None`, there is no cycle.

```python
slow = fast = head
while fast and fast.next:
    slow = slow.next
    fast = fast.next.next
    if slow is fast:          # compare nodes, not values
        return True
return False
```

Why must they meet, and not just keep jumping over each other? Everything follows from one fact about positions in a rho:

> **Lemma: when two positions are the same node**
>
> For `i < j`: `x[i] = x[j]` **if and only if** `i ≥ μ` and `λ` divides `j − i`.
>
> *If:* from `x[μ]` on, the walk repeats with period `λ`, so for `i ≥ μ`, `x[i] = x[i+λ] = x[i+2λ] = …`. *Only if:* the nodes `x[0], …, x[μ+λ−1]` are all different (each appears once before the walk starts repeating). A tail node `x[i]` with `i < μ` is never visited again, so `x[i] ≠ x[j]` for `j > i`. For `i ≥ μ`, positions in the cycle are determined by `(i − μ) mod λ`, and two of them are the same node exactly when those remainders agree, i.e. `λ` divides `j − i`. ∎

> **Theorem: exactly when Floyd's pointers meet**
>
> After `t` steps, `slow` `= x[t]` and `fast` `= x[2t]`. By the lemma with `i = t`, `j = 2t`, they are on the same node exactly when `t ≥ μ` and `λ` divides `2t − t = t`. So the loop stops at the **first `t ≥ 1` that is a multiple of `λ` and at least `μ`**.
>
> Such a `t` always exists, and it is at most `μ + λ`: among any `λ` consecutive integers one is a multiple of `λ`, so there is one in `μ, …, μ + λ − 1` (or `t = λ` when `μ = 0`). Since `μ + λ = n`, the loop runs at most `n` times, and `fast` makes at most `2n` moves. With no cycle, `fast` reaches the end after at most `n/2` steps. Either way: `O(n)` time, `O(1)` extra space. ∎

The common intuition is "the gap shrinks by one each step, so fast cannot jump over slow". That is true once both are in the cycle (fast gains one node per step on a loop of `λ` nodes, so the distance from fast to slow drops by 1 each step until it is 0), and it gives the same bound. The lemma gives more: the meeting step `t` is a **multiple of `λ`**, and the next section needs exactly that.

## Where the cycle starts, and how long it is

After the meeting, put one pointer back at the head and move **both** pointers one step at a time. They meet again exactly at the cycle start `x[μ]` (listing 3).

> **Why resetting to the head finds the start**
>
> Let `t` be the meeting step: `t ≥ μ` and `λ` divides `t`. Now the head pointer is at `x[0]` and the other at `x[t]`. After `k` more single steps they are at `x[k]` and `x[t+k]`.
>
> By the lemma (with `i = k`, `j = t + k`, difference `t`, a multiple of `λ`), `x[k] = x[t+k]` exactly when `k ≥ μ`. So they are on different nodes for `k = 0, …, μ − 1` and first coincide at `k = μ`, on node `x[μ]`: the cycle start. ∎

You will often see a different derivation: "slow walked `a + b`, fast walked `a + b + kλ`, and fast walked twice as far, so `a + b = kλ` and `a = kλ − b`". It is the same fact in other words: the meeting step `t = a + b` is a multiple of `λ`. The lemma makes the hidden step explicit.

**The cycle length.** Once on any node of the cycle (the meeting node will do), walk until you come back: the number of steps is `λ`, because the first return happens after exactly one period. Combined: tail length `μ` in the second phase, cycle length `λ` in a third, total `O(μ + λ) = O(n)` time, `O(1)` space.

> **Why speed 2, and not 3**
>
> With `fast` moving three steps, the pointers still meet (they meet when `λ` divides `3t − t = 2t`, which a multiple of `λ` satisfies). But they may meet **earlier**, at a `t` that is only a multiple of `λ/2`, and then the reset step fails. A 4-node cycle with no tail (`μ = 0`, `λ = 4`): speed 3 meets at `t = 2` (positions 2 and 6, the same node). Reset one pointer to the head: the pointers are now 2 nodes apart on a 4-node loop and move at the same speed, so they **never** meet again; the second phase loops forever. Speed 2 is the choice that makes "`t` is a multiple of `λ`" automatic.

## Implicit linked lists: x → f(x)

Floyd's argument never used the fact that the nodes are `ListNode` objects. It only used "from each position there is exactly one next position". So it works for any **function** `f` from a finite set to itself: start at `x[0]` and follow `x[1] = f(x[0])`, `x[2] = f(x[1])`, … . By the pigeonhole principle (a finite set has only so many values), some value must repeat, and from then on the sequence repeats: every such sequence is a rho. Replace `node.next` with `f(x)` and `is` with `==` (listing 4).

- **Happy numbers** (practice problem 3): `f(n)` = sum of the squares of the digits of `n`. A number is happy if the sequence reaches 1. Since `f(1) = 1`, reaching 1 means entering a cycle of length 1. The other possibility is entering a longer cycle, and the sequence must do one of the two because it stays bounded (shown in the problem).
- **Find the duplicate** (mastery challenge): `nums` holds `n + 1` values from `1 … n`. Treat index `i` as a node with `next = nums[i]`. Some value appears twice, so two indices point to the same node: that node is where the tail joins the cycle, and the cycle start is the duplicate. `O(n)` time, `O(1)` space, without modifying the array.
- **Pseudorandom generators** repeat eventually; Floyd's algorithm measures the period without storing the outputs. **Pollard's rho** factoring algorithm, named after the shape, uses exactly this idea to find a factor of a large number.

Example: `f(x) = (x² + 1) mod 255` from `x[0] = 3` gives `3, 10, 101, 2, 5, 26, 167, 95, 101, …`: tail `μ = 2` (3 and 10), then a cycle of `λ = 6` values starting at 101. Listing 4 returns `(2, 6)`.

## Strengths, weaknesses and alternatives

Timings measured in CPython on a list of `10⁶` nodes whose last node links to the middle one.

| method | time | extra space | gives the start? | notes |
| --- | --- | --- | --- | --- |
| hash set of visited nodes | `O(n)` | `O(n)` | yes, directly | simplest; measured 0.17 s and about 48 MiB for `10⁶` nodes |
| Floyd (fast/slow) | `O(n)` | `O(1)` | yes, with the reset phase | measured 0.05 s, no extra memory |
| mark visited nodes (change a field) | `O(n)` | `O(1)` | yes | destroys the input; not allowed in most problems |
| Brent [Advanced] | `O(n)` | `O(1)` | yes | one evaluation of `f` per step instead of three |

- **Use fast/slow** when memory must be `O(1)`, when the input must not be modified, or when the "list" is a function you can evaluate but not store (a generator, a number sequence).
- **Use a hash set** when memory is not a concern and clarity matters more, or when you need every visited node anyway.
- **Fast/slow does not** find the middle of an array (just use `n // 2`), and on a cycle it does not tell you which node closes the loop without the reset phase plus one more walk.

**Real uses:** detecting corrupted linked structures (a cycle where none should be) in debuggers and memory checkers, measuring the period of random number generators, Pollard's rho for integer factoring and discrete logarithms, and detecting loops in state machines whose next state is a function of the current one.

## Brent's algorithm

*Advanced/Optional*

Floyd's first phase evaluates `f` three times per step (once for slow, twice for fast). When `f` is expensive (a hash, a big-number multiplication in Pollard's rho), Brent's algorithm (listing 5) does better. The tortoise stands still while the hare walks; at the end of each **round** the tortoise jumps to the hare, and the round length doubles: 1, 2, 4, 8, … . The number of steps the hare took since the last jump, when it first lands on the tortoise, is `λ` itself.

> **Why the hare's step count is exactly λ**
>
> Within a round the tortoise is fixed at some `x[T]` and after `s` steps the hare is at `x[T+s]`. By the lemma, these coincide exactly when `T ≥ μ` and `λ` divides `s`. In listing 5 the round with length `P = 2ᵏ` has the tortoise at `T = 2ᵏ − 1` (it jumps to `x[1]`, then `x[3]`, `x[7]`, …), and the hare tries `s = 1, …, P`. So rounds with `T < μ` or `P < λ` end without a meeting, and the first round with `2ᵏ − 1 ≥ μ` and `2ᵏ ≥ λ` meets at `s = λ`, the smallest positive multiple of `λ`: the reported `lam` is exactly `λ`. That `2ᵏ` is less than `2 · max(μ + 1, λ)`, so the hare takes `T + λ < 2 · max(μ + 1, λ) + λ = O(μ + λ)` steps, each one evaluation of `f`. Then `μ` is found as before: start one pointer `λ` steps ahead of the other and walk both until they meet, which by the lemma happens first at `x[μ]`. ∎

## See it

*Interactive figure on the page: Floyd on a list you choose: the meeting, the walk to the cycle start, then the lap that measures it. *Middle* shows the same two speeds on a list that ends.*

```text
1 -> 2 -> 3 -> 4 -> 5 -> 6 -> None
slow -> node 3
fast -> node 5
```

Second middle of `1 → 2 → 3 → 4 → 5 → 6`: after 3 steps `slow` is on node 3 (value 4) and `fast` on the last node's successor (`None`), so the loop stops.

```text
directed graph, nodes: 1, 2, 3, 4, 5, 6
1 -> 2
2 -> 3
3 -> 4
4 -> 5
5 -> 6
6 -> 3
highlighted nodes: 5
```

Floyd on the rho with `μ = 2`, `λ = 4`: the pointers meet at step `t = 4` (the first multiple of 4 that is at least 2), on `x[4]`, the node with value 5 (highlighted).

```text
directed graph, nodes: 0, 1, 3, 2, 4
0 -> 1
1 -> 3
3 -> 2
2 -> 4
4 -> 2
highlighted nodes: 2
```

`nums = [1, 3, 4, 2, 2]` as an implicit list: each index `i` points to `nums[i]`. Index 0 is never a value, so it is the head of the tail. Node 2 has two incoming arrows (from 3 and from 4): it is the cycle start and the duplicate.

## The code

### Listing 1: The two middles of a list

```python
class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

def build(vals, pos=-1):
    """A linked list of vals; if pos >= 0, the last node links back to node pos."""
    nodes = [ListNode(v) for v in vals]
    for a, b in zip(nodes, nodes[1:]):
        a.next = b
    if pos >= 0 and nodes:
        nodes[-1].next = nodes[pos]
    return nodes[0] if nodes else None

def to_list(head):
    out = []
    while head:
        out.append(head.val)
        head = head.next
    return out

def middle_second(head):
    """Node at index n // 2: the second middle when n is even."""
    slow = fast = head
    while fast and fast.next:
        slow = slow.next
        fast = fast.next.next
    return slow

def middle_first(head):
    """Node at index (n - 1) // 2: the first middle when n is even. head is not None."""
    slow = fast = head
    while fast.next and fast.next.next:
        slow = slow.next
        fast = fast.next.next
    return slow

print(middle_second(build([1, 2, 3, 4, 5])).val)      # 3
print(middle_second(build([1, 2, 3, 4, 5, 6])).val)   # 4
print(middle_first(build([1, 2, 3, 4, 5, 6])).val)    # 3
print(middle_first(build([7])).val)                   # 7
```

- Lines 1–20: The shared helpers: `ListNode`, `build(vals, pos)` (which can close a cycle back to node `pos`) and `to_list`. Every listing and problem in this chapter starts with them.
- Lines 22–28: `fast` must be able to make two moves: it needs to exist (`fast`) and to have a successor (`fast.next`). `and` stops at the first false operand, so `fast.next` is never read when `fast` is `None`. The proof in section D shows `slow` stops at index `⌊n/2⌋`.
- Lines 30–36: Checking one node further ahead stops the loop one step earlier on even lengths, at index `⌈n/2⌉ − 1`. It reads `fast.next` immediately, so it needs a non-empty list.

### Listing 2: Floyd's cycle detection

```python
class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

def build(vals, pos=-1):
    """A linked list of vals; if pos >= 0, the last node links back to node pos."""
    nodes = [ListNode(v) for v in vals]
    for a, b in zip(nodes, nodes[1:]):
        a.next = b
    if pos >= 0 and nodes:
        nodes[-1].next = nodes[pos]
    return nodes[0] if nodes else None

def to_list(head):
    out = []
    while head:
        out.append(head.val)
        head = head.next
    return out

def has_cycle(head):
    slow = fast = head
    while fast and fast.next:
        slow = slow.next          # one step
        fast = fast.next.next     # two steps
        if slow is fast:          # the same node object
            return True
    return False                  # fast fell off the end

print(has_cycle(build([3, 2, 0, -4], pos=1)))   # True
print(has_cycle(build([1, 2], pos=0)))          # True
print(has_cycle(build([1], pos=0)))             # True   (a node pointing to itself)
print(has_cycle(build([1, 2, 3])))              # False
```

- Lines 23–26: Move first, then compare. Comparing before the first move would report a cycle at once, because both pointers start on the head.
- Lines 27–28: `is` compares identity: two different nodes may hold equal values. By the theorem of section D, the pointers meet within `μ + λ = n` steps when there is a cycle.
- Line 29: If `fast` or its successor is `None`, the list ends, so there is no cycle. This is reached after at most `n/2` steps.

### Listing 3: Cycle start and cycle length

```python
class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

def build(vals, pos=-1):
    """A linked list of vals; if pos >= 0, the last node links back to node pos."""
    nodes = [ListNode(v) for v in vals]
    for a, b in zip(nodes, nodes[1:]):
        a.next = b
    if pos >= 0 and nodes:
        nodes[-1].next = nodes[pos]
    return nodes[0] if nodes else None

def to_list(head):
    out = []
    while head:
        out.append(head.val)
        head = head.next
    return out

def cycle_info(head):
    """(start node, cycle length) if the list has a cycle, else (None, 0)."""
    slow = fast = head
    while fast and fast.next:
        slow = slow.next
        fast = fast.next.next
        if slow is fast:
            break
    else:
        return None, 0            # the loop ended without meeting: no cycle

    # Phase 2: the meeting step is a multiple of the cycle length.
    p = head
    while p is not slow:
        p = p.next
        slow = slow.next          # both move one step
    start = p

    # Phase 3: walk once round the cycle.
    length, q = 1, start.next
    while q is not start:
        q = q.next
        length += 1
    return start, length

start, length = cycle_info(build([1, 2, 3, 4, 5, 6], pos=2))
print(start.val, length)              # 3 4
print(cycle_info(build([1, 2, 3])))   # (None, 0)
```

- Lines 24–31: Phase 1 is Floyd. Python's `while … else` runs the `else` only when the loop ends without `break`, which here means `fast` reached the end.
- Lines 33–38: Phase 2: one pointer from the head, one from the meeting node, both at speed 1. By the proof in section D they first coincide after exactly `μ` steps, on the cycle start.
- Lines 40–45: Phase 3: from the start, count steps until returning to it: `λ`. Any node on the cycle would do.

### Listing 4: Floyd on any function x → f(x)

```python
def floyd(f, x0):
    """(mu, lam): tail length and cycle length of x0, f(x0), f(f(x0)), ..."""
    slow, fast = f(x0), f(f(x0))
    while slow != fast:                 # phase 1: speeds 1 and 2
        slow = f(slow)
        fast = f(f(fast))
    mu, slow = 0, x0                    # phase 2: find the start
    while slow != fast:
        slow = f(slow)
        fast = f(fast)
        mu += 1
    lam, fast = 1, f(slow)              # phase 3: walk once round
    while slow != fast:
        fast = f(fast)
        lam += 1
    return mu, lam

print(floyd(lambda x: (x * x + 1) % 255, 3))   # (2, 6)
print(floyd(lambda x: (x + 1) % 7, 0))         # (0, 7)
print(floyd(lambda x: 5, 0))                   # (1, 1)
```

- Lines 3–6: The same three phases with `f(x)` in place of `.next` and `==` in place of `is` (values here are plain numbers). There is no end to fall off: every sequence over a finite set is a rho, so phase 1 always stops.
- Lines 7–11: `mu` counts the steps of phase 2, which by the proof equals the tail length.

### Listing 5: Brent's algorithm [Advanced]

```python
def brent(f, x0):
    """(mu, lam) with one evaluation of f per step."""
    power = lam = 1
    tortoise, hare = x0, f(x0)
    while tortoise != hare:
        if power == lam:            # the round is over: jump and double
            tortoise = hare
            power *= 2
            lam = 0
        hare = f(hare)
        lam += 1                    # steps since the tortoise last jumped
    # lam is the cycle length. Put the hare lam steps ahead and walk both.
    tortoise = hare = x0
    for _ in range(lam):
        hare = f(hare)
    mu = 0
    while tortoise != hare:
        tortoise = f(tortoise)
        hare = f(hare)
        mu += 1
    return mu, lam

print(brent(lambda x: (x * x + 1) % 255, 3))   # (2, 6)
```

- Lines 3–11: The tortoise waits at its position for a whole round; the hare walks. If the hare lands on the tortoise, `lam` steps were one full turn of the cycle. Otherwise, at the end of the round, the tortoise jumps to the hare and the next round is twice as long.
- Lines 13–20: With the hare exactly `λ` steps ahead, the lemma says the two coincide for the first time at `x[μ]`.

## What it costs

| Operation | Best | Average | Worst | Space | Why |
| --- | --- | --- | --- | --- | --- |
| middle of a list | `O(n)` | `O(n)` | `O(n)` | `O(1)` | `fast` covers the list once in about `n/2` steps; each step is `O(1)`. There is no best case: the middle is only known when the end is. |
| cycle detection (Floyd) | `O(1)` (fast hits `None` at once, or a 1-node cycle) | – | `O(n)` | `O(1)` | With a cycle, the meeting step is the first multiple of `λ` that is `≥ μ`, so at most `μ + λ = n` steps; without one, at most `n/2` steps. |
| cycle start and length | – | – | `O(n)` | `O(1)` | Phase 2 takes `μ` steps and phase 3 takes `λ` steps, on top of phase 1. |
| hash-set detection | – | – | `O(n)` expected | `O(n)` | One set insertion and lookup per node, `O(1)` expected each ([Hash Tables](https://sanoy24.github.io/dsa-academy-site/hash-tables/index.md)). |
| Floyd on `x → f(x)` [Advanced: Brent] | – | – | `O(μ + λ)` evaluations of `f` | `O(1)` | Floyd: about `3(μ + λ)` evaluations in phase 1. Brent: one per hare step, `O(μ + λ)` in total because round lengths double. |

**Theory against practice.** Both cycle detectors are `O(n)`, but the hash set allocates a table entry per node. Measured on `10⁶` nodes with the last linked to the middle: Floyd 0.05 s with no extra memory, the set 0.17 s and about 48 MiB at its peak. The `O(1)` space is the reason Floyd exists, and in Python it is also faster because it makes no allocations.

## Worked examples

### Both middles, step by step

Run both loops of listing 1 on `1 → 2 → 3 → 4 → 5 → 6`.

**Step 1.** **Start:** `slow` and `fast` on 1 (index 0).

```text
1 -> 2 -> 3 -> 4 -> 5 -> 6 -> None
slow, fast -> node 0
```

**Step 2.** **Step 1:** `slow` on 2, `fast` on 3.

```text
1 -> 2 -> 3 -> 4 -> 5 -> 6 -> None
slow -> node 1
fast -> node 2
```

**Step 3.** **Step 2:** `slow` on 3, `fast` on 5. Now the first-middle loop checks `fast.next.next`: node 5 has `next` 6 but 6 has no `next`, so it **stops with `slow` on 3**, the first middle.

```text
1 -> 2 -> 3 -> 4 -> 5 -> 6 -> None
slow -> node 2
fast -> node 4
```

**Step 4.** **Step 3 (second-middle loop only):** `fast` and `fast.next` both exist (5 and 6), so it continues: `slow` on 4, `fast` on `None`. It stops with **`slow` on 4**, the second middle, index `6 // 2 = 3`.

```text
1 -> 2 -> 3 -> 4 -> 5 -> 6 -> None
slow -> node 3
```

**Takeaway:** The two conditions differ by one look-ahead, and so by one step on even lengths.

### Floyd on a rho: meeting point and cycle start

Run listing 3 on `1 → 2 → 3 → 4 → 5 → 6 → (back to 3)`: `μ = 2`, `λ = 4`. Positions are written `x[t]`; `x[6] = x[2]` (value 3).

**Step 1.** **Phase 1.** `t = 1`: slow `x[1]` (2), fast `x[2]` (3). `t = 2`: slow 3, fast `x[4]` (5). `t = 3`: slow 4, fast `x[6] = x[2]` (3). `t = 4`: slow `x[4]` (5), fast `x[8] = x[4]` (5): **they meet on 5** at `t = 4`, the first multiple of `λ = 4` that is `≥ μ = 2`.

```text
directed graph, nodes: 1, 2, 3, 4, 5, 6
1 -> 2
2 -> 3
3 -> 4
4 -> 5
5 -> 6
6 -> 3
highlighted nodes: 5
```

**Step 2.** **Phase 2.** `p` from the head (1), `slow` from 5. One step: `p` on 2, `slow` on 6. Two steps: `p` on 3, `slow` on 3 (6 links back to 3). **They meet on 3** after `μ = 2` steps.

```text
directed graph, nodes: 1, 2, 3, 4, 5, 6
1 -> 2
2 -> 3
3 -> 4
4 -> 5
5 -> 6
6 -> 3
highlighted nodes: 3
```

**Step 3.** **Phase 3.** From 3: 4, 5, 6, back to 3: **length 4**. Output `3 4`. Total steps: 4 + 2 + 4 = 10 for a list of 6 nodes, all with two variables.

**Step 4.** **Check with the lemma.** After phase 2, `p` is at `x[2]` and `slow` at `x[4+2] = x[6]`; positions 2 and 6 differ by 4, a multiple of `λ`, and `2 ≥ μ`: the same node, as the lemma predicts. One step earlier they were at `x[1]` and `x[5]`: `1 < μ`, so different nodes.

**Takeaway:** The meeting step is a multiple of the cycle length; that is why walking `μ` more steps from both the head and the meeting point lands both on the start.

### The duplicate in [1, 3, 4, 2, 2]

Treat index `i` as a node with `next = nums[i]` and run Floyd from index 0 (listing 4 with `f = lambda i: nums[i]`).

**Step 1.** **The implicit list:** `x[0] = 0`, then `nums[0] = 1`, `nums[1] = 3`, `nums[3] = 2`, `nums[2] = 4`, `nums[4] = 2`, … : `0 → 1 → 3 → 2 → 4 → 2 → 4 …`. Tail 0, 1, 3 (`μ = 3`), cycle 2, 4 (`λ = 2`).

```text
directed graph, nodes: 0, 1, 3, 2, 4
0 -> 1
1 -> 3
3 -> 2
2 -> 4
4 -> 2
highlighted nodes: 2
```

**Step 2.** **Phase 1** (slow, fast): (1, 3), (3, 4), (2, 4), (4, 4). They meet at `t = 4`, the first multiple of 2 that is `≥ 3`.

**Step 3.** **Phase 2** from 0 and 4: (1, 2), (3, 4), (2, 2). They meet on **2** after 3 steps. The answer is 2.

**Step 4.** **Why the start is the duplicate.** The start `x[μ]` is entered from two different indices: `x[μ−1]` in the tail (index 3) and `x[μ+λ−1]` at the end of the cycle (index 4). Both have `nums[i] = 2`, so 2 appears twice. And the head 0 is never the start: no index has `nums[i] = 0`, so nothing points to 0 and `μ ≥ 1`.

**Takeaway:** When every position has exactly one successor, the array is a linked list, and "two positions with the same value" means "a node with two incoming arrows": the cycle entrance.

### Merge sort on a list with the wrong middle

A list merge sort splits at `mid`, sets `right = mid.next`, cuts `mid.next = None`, and sorts both halves. What happens on a 2-node list if `mid` comes from the second-middle loop, and why does the first-middle loop fix it?

**Step 1.** **Second-middle loop** on `5 → 1`: it stops with `slow` on index `2 // 2 = 1`, the node 1. Then `right = mid.next = None` and the "left half" is still `5 → 1`: the same 2-node list.

```text
5 -> 1 -> None
mid -> node 1
```

**Step 2.** Sorting the left half repeats exactly the same call: **infinite recursion** (a `RecursionError` in Python). The split must make progress: both halves must be shorter than the whole.

**Step 3.** **First-middle loop:** stops on index `(2 − 1) // 2 = 0`, the node 5. `right = 1`, cut after 5: halves `[5]` and `[1]`. In general the left half has `⌊(n − 1)/2⌋ + 1 = ⌈n/2⌉` nodes and the right half `⌊n/2⌋`, both less than `n` for `n ≥ 2`.

```text
5 -> 1 -> None
mid -> node 0
```

**Step 4.** **Alternative fix:** keep the second-middle loop but also track the node before `slow` and cut there. Either way, the rule is: to cut, you need the last node of the left half.

**Takeaway:** Choose the middle by what you do with it: cutting needs the first middle; starting the second half needs the second.

## Mistakes and edge cases

### Comparing before the first move

Both pointers start on the head, so `while slow is not fast:` as the loop condition, or a comparison at the top of the loop, stops before anything has happened and reports a cycle in every list. Move first, then compare (listing 2), or start with `slow, fast = head, head.next` and adapt the proofs.

### Checking the wrong reference for None

`fast.next.next` needs `fast` and `fast.next` to exist. `while fast.next and fast:` reads `fast.next` before checking `fast`: an `AttributeError` on an empty list. Write the conditions in the order the reads happen: `while fast and fast.next:`.

### Comparing values instead of nodes

`if slow.val == fast.val:` reports a cycle in `1 → 1 → 1`, which has none: at step 1 slow and fast are on different nodes that both hold 1. Use `is` for nodes. For implicit lists `x → f(x)`, the values **are** the nodes, so `==` is right there.

### "Any speed for fast works the same"

Any speed `k ≥ 2` detects a cycle (they meet when `λ` divides `(k − 1)t`). But only for `k = 2` is the meeting step guaranteed to be a multiple of `λ`, which the reset phase needs. With speed 3 on a 4-node cycle, they meet at step 2, and the reset phase never ends (section D).

### Empty list, one node, a self-loop, a cycle through the head

- Empty list: `fast` is `None`, no cycle, middle `None`. The first-middle loop needs a non-empty list.
- One node, no cycle: `fast.next` is `None`; middle is the node itself.
- Self-loop (`node.next is node`, `λ = 1`): meet at step 1; the start is that node; length 1.
- Cycle through the head (`μ = 0`): the meeting step is `λ`, and phase 2 finds the head after 0 steps. Code that does `p = head.next` before comparing misses it.

### Modifying the input to detect visits

Marking visited nodes (setting `val` to a sentinel, redirecting `next`) or negating array entries in "find the duplicate" is `O(1)` space but destroys the input, and most problem statements forbid it. If you do change the input temporarily, as in the palindrome check (reversing half the list), say so and **restore it** before returning.

## Summary

- **Invariant:** after `t` steps, `slow` `= x[t]` and `fast` `= x[2t]`. Every result in the chapter comes from it.
- **Middle:** `while fast and fast.next` → index `⌊n/2⌋` (second middle); `while fast.next and fast.next.next` → `⌈n/2⌉ − 1` (first middle). Cutting a list needs the first; starting the second half, the second.
- **Rho shape:** tail of `μ` nodes, cycle of `λ`. **Lemma:** `x[i] = x[j]` (`i < j`) iff `i ≥ μ` and `λ | (j − i)`.
- **Floyd meets** at the first `t ≥ 1` that is a multiple of `λ` and `≥ μ`: at most `μ + λ = n` steps. `O(n)` time, `O(1)` space. Move first, compare with `is`.
- **Cycle start:** reset one pointer to the head, walk both at speed 1; they meet after `μ` steps at `x[μ]`. **Length:** walk once round. Speed 2 matters: speed 3 can meet at a non-multiple of `λ`.
- **Implicit lists:** any `x → f(x)` on a finite set is a rho. Happy numbers (cycle {1} or not), the duplicate in `1 … n` (index → value, start at 0).
- **Alternatives:** a hash set (`O(n)` space, simpler; 0.17 s and 48 MiB against 0.05 s for `10⁶` nodes), marking (destroys input), Brent (one `f` per step) [Advanced].

### Templates

#### Middle (second middle on even length)

```python
def middle(head):
    slow = fast = head
    while fast and fast.next:
        slow = slow.next
        fast = fast.next.next
    return slow
```

#### Cycle start (or None)

```python
def cycle_start(head):
    slow = fast = head
    while fast and fast.next:
        slow = slow.next
        fast = fast.next.next
        if slow is fast:
            p = head
            while p is not slow:
                p = p.next
                slow = slow.next
            return p
    return None
```

#### Floyd on x → f(x): (mu, lam)

```python
def floyd(f, x0):
    slow, fast = f(x0), f(f(x0))
    while slow != fast:
        slow, fast = f(slow), f(f(fast))
    mu, slow = 0, x0
    while slow != fast:
        slow, fast, mu = f(slow), f(fast), mu + 1
    lam, fast = 1, f(slow)
    while slow != fast:
        fast, lam = f(fast), lam + 1
    return mu, lam
```

## Practice problems

### Middle of the linked list

- Level: beginner
- Patterns: Fast & slow pointers, Linked-list surgery
- On the page: https://sanoy24.github.io/dsa-academy-site/fast-slow-pointers/#pr-fast-slow-pointers-middle-node

Given the head of a non-empty singly linked list, return its middle node. If there are two middle nodes, return the **second** one. Use one pass.

#### Examples

```text
head = [1, 2, 3, 4, 5]
=> the node with value 3 (list from there: [3, 4, 5])

head = [1, 2, 3, 4, 5, 6]
=> the node with value 4 ([4, 5, 6])
```

- Two middles, 3 and 4; return the second.

#### Constraints

- `1 ≤ n ≤ 100`

#### Hints

1. Two passes work: count `n`, then walk `n // 2` steps. Can you do it in one?
2. A pointer moving twice as fast reaches the end when the slow one is halfway.
3. Which loop condition stops `slow` on index `n // 2`? Check `n = 1` and `n = 2`.

#### Brute force

Copy the nodes into an array and index the middle.

```python
class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

def build(vals, pos=-1):
    """A linked list of vals; if pos >= 0, the last node links back to node pos."""
    nodes = [ListNode(v) for v in vals]
    for a, b in zip(nodes, nodes[1:]):
        a.next = b
    if pos >= 0 and nodes:
        nodes[-1].next = nodes[pos]
    return nodes[0] if nodes else None

def to_list(head):
    out = []
    while head:
        out.append(head.val)
        head = head.next
    return out

def middle_node(head):
    nodes = []
    while head:
        nodes.append(head)
        head = head.next
    return nodes[len(nodes) // 2]
```

Time: `O(n)`. Space: `O(n)`.

#### Optimized solution

Slow and fast pointers with the second-middle condition.

```python
class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

def build(vals, pos=-1):
    """A linked list of vals; if pos >= 0, the last node links back to node pos."""
    nodes = [ListNode(v) for v in vals]
    for a, b in zip(nodes, nodes[1:]):
        a.next = b
    if pos >= 0 and nodes:
        nodes[-1].next = nodes[pos]
    return nodes[0] if nodes else None

def to_list(head):
    out = []
    while head:
        out.append(head.val)
        head = head.next
    return out

def middle_node(head):
    slow = fast = head
    while fast and fast.next:
        slow = slow.next
        fast = fast.next.next
    return slow
```

Time: `O(n)`. Space: `O(1)`.

#### Why it works

After `t` iterations `slow` is on node `t` and `fast` on node `2t`. The loop continues while nodes `2t` and `2t + 1` exist (`2t + 1 ≤ n − 1`) and stops at the smallest `t` with `2t + 1 ≥ n`, which is `⌊n/2⌋`: the middle for odd `n` and the second middle for even `n`. The loop runs `⌊n/2⌋` times, each `O(1)`.

### Linked list cycle

- Level: easy
- Patterns: Fast & slow pointers
- On the page: https://sanoy24.github.io/dsa-academy-site/fast-slow-pointers/#pr-fast-slow-pointers-has-cycle

Given the head of a linked list, return `True` if some node can be reached again by following `next`, and `False` otherwise. Use `O(1)` extra memory.

#### Examples

```text
head = [3, 2, 0, -4], the tail links to index 1
=> True

head = [1], no link back
=> False
```

#### Constraints

- `0 ≤ n ≤ 10⁴`
- values may repeat

#### Hints

1. A set of visited nodes solves it in `O(n)` memory. What if you may only keep a few variables?
2. On a loop, a faster runner eventually catches a slower one.
3. Move first, then compare, and compare nodes with `is`.

#### Brute force

Remember every node visited; a repeat means a cycle.

```python
class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

def build(vals, pos=-1):
    """A linked list of vals; if pos >= 0, the last node links back to node pos."""
    nodes = [ListNode(v) for v in vals]
    for a, b in zip(nodes, nodes[1:]):
        a.next = b
    if pos >= 0 and nodes:
        nodes[-1].next = nodes[pos]
    return nodes[0] if nodes else None

def to_list(head):
    out = []
    while head:
        out.append(head.val)
        head = head.next
    return out

def has_cycle(head):
    seen = set()
    while head:
        if head in seen:
            return True
        seen.add(head)
        head = head.next
    return False
```

Time: `O(n)` expected. Space: `O(n)`.

#### Optimized solution

Floyd: speeds 1 and 2; meeting means a cycle, `None` means none.

```python
class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

def build(vals, pos=-1):
    """A linked list of vals; if pos >= 0, the last node links back to node pos."""
    nodes = [ListNode(v) for v in vals]
    for a, b in zip(nodes, nodes[1:]):
        a.next = b
    if pos >= 0 and nodes:
        nodes[-1].next = nodes[pos]
    return nodes[0] if nodes else None

def to_list(head):
    out = []
    while head:
        out.append(head.val)
        head = head.next
    return out

def has_cycle(head):
    slow = fast = head
    while fast and fast.next:
        slow = slow.next
        fast = fast.next.next
        if slow is fast:
            return True
    return False
```

Time: `O(n)`. Space: `O(1)`.

#### Why it works

**No cycle:** `slow` and `fast` are always on different nodes after the first step (fast is strictly ahead on a line), and `fast` reaches the end, so the answer is `False`. **Cycle:** by the lemma of section D, `slow` `= x[t]` and `fast` `= x[2t]` coincide exactly when `t ≥ μ` and `λ` divides `t`. The first such `t ≥ 1` is at most `μ + λ = n`, so the loop returns `True` within `n` steps.

### Happy number

- Level: easy
- Patterns: Fast & slow pointers, Math / number theory
- On the page: https://sanoy24.github.io/dsa-academy-site/fast-slow-pointers/#pr-fast-slow-pointers-happy-number

Replace a positive integer by the sum of the squares of its digits, and repeat. The number is **happy** if this reaches 1. Return whether `n` is happy, using `O(1)` extra memory.

#### Examples

```text
n = 19
=> True

n = 2
=> False
```

- `1² + 9² = 82`, `8² + 2² = 68`, `6² + 8² = 100`, `1² + 0² + 0² = 1`.
- 2 → 4 → 16 → 37 → 58 → 89 → 145 → 42 → 20 → 4 → …, a cycle without 1.

#### Constraints

- `1 ≤ n ≤ 2³¹ − 1`

#### Hints

1. Write `f(n)` = sum of squared digits. The question is about the sequence `n, f(n), f(f(n)), …`.
2. Can the sequence grow forever? Compare `f(n)` with `n` for a number with 4 or more digits.
3. The sequence is a rho. `f(1) = 1`, so "reaches 1" means "its cycle is the single value 1". Run Floyd and look at where they meet.

#### Brute force

Keep a set of values seen; stop at 1 or at a repeat.

```python
def digit_square_sum(n):
    total = 0
    while n:
        n, d = divmod(n, 10)
        total += d * d
    return total

def is_happy(n):
    seen = set()
    while n != 1 and n not in seen:
        seen.add(n)
        n = digit_square_sum(n)
    return n == 1
```

Time: `O(log n)` steps to fall below 1000, then `O(1)`. Space: `O(log n)` values in the set.

#### Optimized solution

Floyd on `f`; happy exactly when the meeting value is 1.

```python
def digit_square_sum(n):
    total = 0
    while n:
        n, d = divmod(n, 10)
        total += d * d
    return total

def is_happy(n):
    slow, fast = n, digit_square_sum(n)
    while slow != fast:
        slow = digit_square_sum(slow)
        fast = digit_square_sum(digit_square_sum(fast))
    return slow == 1
```

Time: `O(log n)`. Space: `O(1)`.

#### Why it works

**The sequence is bounded, so it is a rho.** A number with `d ≥ 4` digits is at least `10^(d−1)`, while `f` of it is at most `81d` (each digit contributes at most `9² = 81`), and `81d < 10^(d−1)` for `d ≥ 4` (`324 < 1000`, and the left side grows by 81 per digit while the right side multiplies by 10). So the values drop until they are below 1000, and from there `f ≤ 3 × 81 = 243`. The sequence lives in a finite set from some point on, so it enters a cycle.

**Reading the answer.** Starting `fast` one step ahead is the same as starting both at `n` and doing one move: the invariant becomes `slow` `= x[t]`, `fast` `= x[2t+1]`, and they still meet, on a node of the cycle. If `n` is happy, the cycle is {1} (since `f(1) = 1`), so the meeting value is 1. If not, the cycle does not contain 1 (a cycle containing 1 is {1}), so the meeting value is not 1. Steps: `O(log n)` to fall below 1000 (each step shrinks the number of digits to about `log₁₀(81d)`), then a bounded number.

### Linked list cycle II: where the cycle begins

- Level: medium
- Patterns: Fast & slow pointers
- On the page: https://sanoy24.github.io/dsa-academy-site/fast-slow-pointers/#pr-fast-slow-pointers-cycle-start

Return the node where the cycle begins, or `None` if there is no cycle. Do not modify the list. Use `O(1)` extra memory.

#### Examples

```text
head = [3, 2, 0, -4], the tail links to index 1
=> the node with value 2

head = [1, 2], the tail links to index 0
=> the node with value 1

head = [1]
=> None
```

#### Constraints

- `0 ≤ n ≤ 10⁴`

#### Hints

1. First detect the cycle with Floyd. Where do they meet, in terms of `μ` and `λ`?
2. The meeting step `t` is a multiple of `λ` and at least `μ`.
3. Walk one pointer from the head and one from the meeting node, both at speed 1. After `μ` steps where is each?

#### Brute force

The first node seen twice is the cycle start.

```python
class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

def build(vals, pos=-1):
    """A linked list of vals; if pos >= 0, the last node links back to node pos."""
    nodes = [ListNode(v) for v in vals]
    for a, b in zip(nodes, nodes[1:]):
        a.next = b
    if pos >= 0 and nodes:
        nodes[-1].next = nodes[pos]
    return nodes[0] if nodes else None

def to_list(head):
    out = []
    while head:
        out.append(head.val)
        head = head.next
    return out

def detect_cycle(head):
    seen = set()
    while head:
        if head in seen:
            return head
        seen.add(head)
        head = head.next
    return None
```

Time: `O(n)` expected. Space: `O(n)`.

#### Optimized solution

Floyd, then reset one pointer to the head and walk both at speed 1.

```python
class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

def build(vals, pos=-1):
    """A linked list of vals; if pos >= 0, the last node links back to node pos."""
    nodes = [ListNode(v) for v in vals]
    for a, b in zip(nodes, nodes[1:]):
        a.next = b
    if pos >= 0 and nodes:
        nodes[-1].next = nodes[pos]
    return nodes[0] if nodes else None

def to_list(head):
    out = []
    while head:
        out.append(head.val)
        head = head.next
    return out

def detect_cycle(head):
    slow = fast = head
    while fast and fast.next:
        slow = slow.next
        fast = fast.next.next
        if slow is fast:
            p = head
            while p is not slow:
                p = p.next
                slow = slow.next
            return p
    return None
```

Time: `O(n)`. Space: `O(1)`.

#### Why it works

**Brute force:** the walk visits `x[0], …, x[μ+λ−1]`, all different, and then `x[μ+λ] = x[μ]`: the first repeated node is the start.

**Optimized:** phase 1 stops at a step `t ≥ μ` that is a multiple of `λ` (section D). Then `p` `= x[k]` and `slow` `= x[t+k]` after `k` more steps; their positions differ by `t`, a multiple of `λ`, so by the lemma they are the same node exactly when `k ≥ μ`. The inner loop therefore stops at `k = μ`, returning `x[μ]`. Total steps at most `n + μ ≤ 2n`.

### Palindrome linked list

- Level: medium
- Patterns: Fast & slow pointers, Linked-list surgery
- On the page: https://sanoy24.github.io/dsa-academy-site/fast-slow-pointers/#pr-fast-slow-pointers-palindrome-list

Return whether the values of a singly linked list read the same forwards and backwards. Use `O(1)` extra memory, and leave the list as you found it.

#### Examples

```text
head = [1, 2, 2, 1]
=> True

head = [1, 2]
=> False

head = [1, 2, 3, 2, 1]
=> True
```

#### Constraints

- `1 ≤ n ≤ 10⁵`

#### Hints

1. Copying the values into a list and comparing with its reverse is `O(n)` memory.
2. You cannot walk backwards in a singly linked list, but you can reverse half of it in place.
3. Find the second middle, reverse from there, compare with the first half, then reverse back.

#### Brute force

Copy values into a Python list and compare with its reverse.

```python
class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

def build(vals, pos=-1):
    """A linked list of vals; if pos >= 0, the last node links back to node pos."""
    nodes = [ListNode(v) for v in vals]
    for a, b in zip(nodes, nodes[1:]):
        a.next = b
    if pos >= 0 and nodes:
        nodes[-1].next = nodes[pos]
    return nodes[0] if nodes else None

def to_list(head):
    out = []
    while head:
        out.append(head.val)
        head = head.next
    return out

def is_palindrome(head):
    vals = to_list(head)
    return vals == vals[::-1]
```

Time: `O(n)`. Space: `O(n)`.

#### Optimized solution

Second middle, reverse the second half, compare, reverse back.

```python
class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

def build(vals, pos=-1):
    """A linked list of vals; if pos >= 0, the last node links back to node pos."""
    nodes = [ListNode(v) for v in vals]
    for a, b in zip(nodes, nodes[1:]):
        a.next = b
    if pos >= 0 and nodes:
        nodes[-1].next = nodes[pos]
    return nodes[0] if nodes else None

def to_list(head):
    out = []
    while head:
        out.append(head.val)
        head = head.next
    return out

def reverse(head):
    prev = None
    while head:
        nxt = head.next
        head.next = prev
        prev = head
        head = nxt
    return prev

def is_palindrome(head):
    slow = fast = head
    while fast and fast.next:          # slow: first node of the second half
        slow = slow.next
        fast = fast.next.next
    tail = reverse(slow)               # second half, reversed
    p, q, ok = head, tail, True
    while q:
        if p.val != q.val:
            ok = False
            break
        p, q = p.next, q.next
    reverse(tail)                      # restore the list
    return ok
```

Time: `O(n)`. Space: `O(1)`.

#### Why it works

`slow` stops on index `⌊n/2⌋`, so the second half has `⌈n/2⌉` nodes. After reversing it, `q` walks it from the last node backwards while `p` walks from the head forwards: the `i`-th comparison is between positions `i` and `n − 1 − i`, for `i = 0 … ⌈n/2⌉ − 1`, which covers every mirrored pair (for odd `n` the last comparison is the middle node with itself). The list is a palindrome iff all of these agree.

**Why `p` never falls off and the list is restored.** The node before `slow` still points to `slow`, which after the reversal is the last node of the reversed half (its `next` is `None`). So `p` walks into the second half exactly where `q` ends, and the loop on `q` stops first. Reversing `tail` again turns the half back into `slow → … → last`, and the link into `slow` was never changed, so the original list is back.

### Circular array loop

- Level: hard
- Patterns: Fast & slow pointers
- On the page: https://sanoy24.github.io/dsa-academy-site/fast-slow-pointers/#pr-fast-slow-pointers-circular-array-loop

`nums` is a circular array of non-zero integers. From index `i` you move `nums[i]` steps: forward if positive, backward if negative, wrapping around, so the next index is `(i + nums[i]) % n`. Return `True` if there is a **cycle** of indices such that (1) every value on it has the same sign and (2) it has more than one index (a step from `i` back to `i` does not count).

#### Examples

```text
nums = [2, -1, 1, 2, 2]
=> True

nums = [-1, -2, -3, -4, -5, 6]
=> False

nums = [1, -1, 5, 1, 4]
=> True
```

- 0 → 2 → 3 → 0, all forward.
- The only cycle is 5 → 5, of length 1.
- 3 → 4 → 3. The cycle 0 → 1 → 0 mixes directions and does not count.

#### Constraints

- `1 ≤ n ≤ 5000`
- `−1000 ≤ nums[i] ≤ 1000`, `nums[i] ≠ 0`

#### Hints

1. Each index has exactly one next index: this is an implicit linked list (a function on `0 … n − 1`).
2. Run fast/slow from each start, but only through steps that keep the starting direction and are not self-loops. If they meet, the cycle they are on is valid.
3. If no valid cycle is reachable from `i`, no index on `i`'s same-direction path is on a valid cycle. Mark them dead (set them to 0) so the total work is `O(n)`.

#### Brute force

From every start, walk `n` steps (now on a cycle), then walk the cycle and check it.

```python
def circular_array_loop(nums):
    n = len(nums)
    for i in range(n):
        j = i
        for _ in range(n):                 # after n steps j is on a cycle
            j = (j + nums[j]) % n
        cycle = [j]
        k = (j + nums[j]) % n
        while k != j:
            cycle.append(k)
            k = (k + nums[k]) % n
        if len(cycle) > 1 and (all(nums[c] > 0 for c in cycle) or all(nums[c] < 0 for c in cycle)):
            return True
    return False
```

Time: `O(n²)`. Space: `O(n)`.

#### Optimized solution

Fast/slow restricted to valid steps; zero out every index proved useless.

```python
def circular_array_loop(nums):
    n = len(nums)

    def nxt(i):
        return (i + nums[i]) % n

    for i in range(n):
        if nums[i] == 0:                   # already proved useless
            continue
        forward = nums[i] > 0

        def ok(j):                         # can we step from j?
            return nums[j] != 0 and (nums[j] > 0) == forward and nxt(j) != j

        slow = fast = i
        while ok(fast) and ok(nxt(fast)):
            slow = nxt(slow)
            fast = nxt(nxt(fast))
            if slow == fast:
                return True
        j = i                              # no valid cycle from i: kill its path
        while nums[j] != 0 and (nums[j] > 0) == forward:
            k = nxt(j)
            nums[j] = 0
            j = k
    return False
```

Time: `O(n)`. Space: `O(1)` (modifies `nums`).

#### Why it works

**Brute force.** After `n` steps from any start the walk is on a cycle (the tail has fewer than `n` indices). Every cycle contains some index `i`, and the walk from `i` is already on it, so trying all starts examines every cycle; the check is the definition.

**A meeting means a valid cycle.** `fast` only moves through steps that pass `ok`: same direction as `nums[i]`, not a self-loop, not dead. `slow` follows the same path behind it, so it takes only steps `fast` already took. If they meet, both are on the cycle of this path, and every step of that cycle passed `ok`: one direction, no self-loops (so length at least 2). If a valid cycle is reachable from `i` through `ok` steps, both pointers enter it and stay in it, and by the Floyd theorem they meet. So the inner loop returns `True` exactly when the same-direction path from `i` reaches a valid cycle.

**Killing the path is safe.** If the loop exits, the path from `i` hits a step that fails `ok` (a direction change, a self-loop or a dead index) before reaching any valid cycle. Every index `j` on that path has the same future, so `j` is not on a valid cycle either, and setting it to 0 loses nothing. Dead indices are skipped later, and a valid cycle never contains one. **Cost:** each index is zeroed at most once, and the fast/slow walk from `i` covers only indices that are then zeroed (or returns `True`), at most a constant number of times each: `O(n)` in total.

### Intersection of two linked lists

- Level: interview
- Patterns: Two pointers, Linked-list surgery
- On the page: https://sanoy24.github.io/dsa-academy-site/fast-slow-pointers/#pr-fast-slow-pointers-intersection

Two singly linked lists may merge at some node and share every node after it (a Y shape). Return the first shared **node**, or `None` if they do not meet. The lists have no cycles. Use `O(1)` extra memory and do not change the lists.

#### Examples

```text
A = 4 → 1 → [8 → 4 → 5], B = 5 → 6 → 1 → [8 → 4 → 5]
=> the node with value 8

A = 2 → 6 → 4, B = 1 → 5
=> None
```

- The two 1s are different nodes; the shared part starts at 8.

#### Constraints

- `1 ≤ len(A), len(B) ≤ 3 × 10⁴`

#### Hints

1. Equal values are not enough: compare nodes with `is`.
2. If both lists had the same length before the shared part, walking them in step would work. How can you make the walks equally long?
3. Let each pointer walk its own list and then the other one. Both walk `a + b + c` nodes before meeting. (Another way: link A's tail to B's head and find the cycle start, then undo the link.)

#### Brute force

For each node of A, walk all of B looking for the same node.

```python
class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

def build(vals, pos=-1):
    """A linked list of vals; if pos >= 0, the last node links back to node pos."""
    nodes = [ListNode(v) for v in vals]
    for a, b in zip(nodes, nodes[1:]):
        a.next = b
    if pos >= 0 and nodes:
        nodes[-1].next = nodes[pos]
    return nodes[0] if nodes else None

def to_list(head):
    out = []
    while head:
        out.append(head.val)
        head = head.next
    return out

def get_intersection_node(a, b):
    p = a
    while p:
        q = b
        while q:
            if p is q:
                return p
            q = q.next
        p = p.next
    return None

def build_y(a_vals, b_vals, shared_vals):
    shared = build(shared_vals)
    def front(vals):
        head = build(vals)
        if not head:
            return shared
        tail = head
        while tail.next:
            tail = tail.next
        tail.next = shared
        return head
    return front(a_vals), front(b_vals)
```

Time: `O(len(A) × len(B))`. Space: `O(1)`.

#### Optimized solution

Each pointer walks its own list, then switches to the other's head.

```python
class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

def build(vals, pos=-1):
    """A linked list of vals; if pos >= 0, the last node links back to node pos."""
    nodes = [ListNode(v) for v in vals]
    for a, b in zip(nodes, nodes[1:]):
        a.next = b
    if pos >= 0 and nodes:
        nodes[-1].next = nodes[pos]
    return nodes[0] if nodes else None

def to_list(head):
    out = []
    while head:
        out.append(head.val)
        head = head.next
    return out

def get_intersection_node(a, b):
    p, q = a, b
    while p is not q:
        p = p.next if p else b
        q = q.next if q else a
    return p

def build_y(a_vals, b_vals, shared_vals):
    shared = build(shared_vals)
    def front(vals):
        head = build(vals)
        if not head:
            return shared
        tail = head
        while tail.next:
            tail = tail.next
        tail.next = shared
        return head
    return front(a_vals), front(b_vals)
```

Time: `O(len(A) + len(B))`. Space: `O(1)`.

#### Why it works

Let A have `a` nodes before the shared part, B have `b`, and the shared part `c` (`c = 0` if none). `p` walks A (`a + c` nodes), steps onto `None` once, then walks B; `q` does the mirror image. Both routes have the same length, which is the whole trick.

**They first coincide at the right place.** A private node of A is visited by `p` only in its first leg (at move `i < a`) and by `q` only in its second leg (at move `b + c + 1 + i`), at different moves, and likewise for B; so they can only coincide on a shared node or on `None`. `p` is on shared node `k` (`0 ≤ k < c`) at moves `a + k` and `a + c + 1 + b + k`; `q` at moves `b + k` and `b + c + 1 + a + k`. Equating these, the only solutions use the same `k` on both sides, at move `a + k` when `a = b` or at move `a + b + c + 1 + k`; the earliest is `k = 0`, the first shared node. If `c = 0` there is no shared node: `p` is `None` at moves `a` and `a + b + 1`, `q` at moves `b` and `a + b + 1`, so they coincide on `None` at move `a` (if `a = b`) or `a + b + 1`, and the function returns `None`. At most `a + b + c + 1` iterations.

**The cycle reduction.** Linking A's last node to B's head makes B a rho exactly when the lists intersect, and the cycle start is the first shared node; detect it with listing 3, then remove the link. It is correct but modifies the input temporarily, which the statement forbids; the switching trick does not.

Next chapter: [Prefix Sums and Difference Arrays](https://sanoy24.github.io/dsa-academy-site/prefix-sums/index.md)
