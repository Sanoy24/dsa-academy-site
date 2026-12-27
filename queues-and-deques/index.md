---
title: "Queues and Deques"
description: "How queues and deques work, why a Python list is a poor queue, circular buffers, and a queue built from two stacks. 5 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/queues-and-deques/
chapter: 18
part: "Data Structures"
label: Essential
prerequisites: ["stacks"]
updated: 2026-12-24
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Queues and Deques

FIFO, circular buffers and double-ended queues.

Chapter 18 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Define the queue as an abstract data type (enqueue, dequeue, peek, is-empty) with first-in, first-out order, and contrast it with the stack.
- Explain why `list.pop(0)` makes a Python list an `O(n)`-per-operation queue, and measure the difference against `collections.deque`.
- Implement a queue three ways (circular buffer, linked list with a tail pointer, two stacks), prove each operation's cost, including the amortized `O(1)` of the two-stack queue.
- Use the double-ended queue (deque): which operations are `O(1)`, which are `O(n)` (indexing in the middle), and how `maxlen` gives a bounded "last `k` items" buffer.
- Recognise queue problems (process in arrival order, simulate turns, explore level by level) and explain why a FIFO queue explores in order of distance.

**Builds on:**

- [Stacks](https://sanoy24.github.io/dsa-academy-site/stacks/index.md): The queue is the stack's mirror image, and this chapter builds a queue out of two stacks. You need the stack ADT, the list-backed stack with the top at the end, and the "each item pushed and popped at most once" argument for amortized cost.

## Introduction

At a ticket counter the rule is the opposite of a pile of plates: the person who has waited longest is served next. New arrivals join at the **back**; service happens at the **front**. Nobody overtakes.

A **queue** is that line as a data structure: values are added (**enqueued**) at the back and removed (**dequeued**) from the front. The rule is **FIFO**, first in, first out. Where a [stack](https://sanoy24.github.io/dsa-academy-site/stacks/index.md) always answers "what is the most recent unresolved thing?", a queue answers "what has been waiting longest?". That is the right question for printers, network packets, web-server requests, CPU scheduling, and for exploring a graph or a maze level by level, which is how you find the fewest moves to anywhere.

The surprise for Python programmers is that the obvious implementation, a `list` with `append` and `pop(0)`, is slow: every `pop(0)` shifts the whole list. This chapter shows why, builds the structures that fix it, and introduces the **deque** (pronounced "deck"), which can add and remove at both ends in `O(1)`.

**Predict:** Enqueue 1, enqueue 2, enqueue 3, dequeue, enqueue 4, dequeue, dequeue. Which value is left in the queue?

**Answer:** 4. **4.** After three enqueues the queue is `1 2 3` (front on the left). Dequeue removes 1; enqueue 4 gives `2 3 4`; dequeue removes 2; dequeue removes 3. Only 4 remains. The same sequence on a stack leaves 1: the two structures remove from opposite ends.

## The queue as an abstract data type

Like the stack, the queue is an **abstract data type**: a set of operations with promised behaviour, independent of storage.

Often also `size()`. Python's `deque` calls these `append`, `popleft`, `q[0]` and `not q`.

| Operation | Effect | On an empty queue |
| --- | --- | --- |
| `enqueue(x)` | add `x` at the back | fine |
| `dequeue()` | remove and return the front value | error (underflow) |
| `peek()` (or `front()`) | return the front value without removing it | error |
| `is_empty()` | whether the queue holds no values | `True` |

**The FIFO property, stated precisely:** `dequeue` always returns the value enqueued **earliest** among those not yet dequeued. Equivalently, values leave in exactly the order they arrived. A stack reverses order; a queue preserves it.

```text
queue, front to back: [1, 2, 3]
```

After `enqueue(1)`, `enqueue(2)`, `enqueue(3)`. The front is 1, the oldest value; `dequeue()` returns 1, then 2, then 3: the same order they went in.

|  | Stack | Queue |
| --- | --- | --- |
| Removes | the newest value (LIFO) | the oldest value (FIFO) |
| Ends used | one (the top) | two (back for adding, front for removing) |
| Output order | reverse of input | same as input |
| Typical question | "what is the most recent open item?" | "what has waited longest?" |
| Graph exploration | depth-first ([DFS](https://sanoy24.github.io/dsa-academy-site/dfs/index.md)) | breadth-first ([BFS](https://sanoy24.github.io/dsa-academy-site/bfs/index.md)) |

Because a queue uses **two** ends, implementing it is harder than implementing a stack. A dynamic array is fast at one end only, so something has to give: the next three sections show three ways around it.

## Why a Python list is a poor queue

A `list` stores its elements contiguously, element 0 first ([Arrays](https://sanoy24.github.io/dsa-academy-site/arrays/index.md)). `append(x)` writes past the end: amortized `O(1)`. But `pop(0)` removes element 0, and to keep the elements contiguous starting at index 0 it must shift every remaining element one slot left: `n − 1` moves. `insert(0, x)` has the same problem in the other direction.

So a queue of `n` values drained with `pop(0)` costs `(n − 1) + (n − 2) + … + 0 = n(n − 1)/2` element moves: `Θ(n²)` in total. It is still a *correct* queue, which is exactly what makes the bug dangerous: tests on small inputs pass.

Measured on CPython 3.13. Doubling `n` multiplied the list time by about 7 (at least the 4 that `Θ(n²)` predicts; larger arrays also fall out of the CPU cache), while the deque time roughly doubled.

| `n` enqueues, then `n` dequeues | `list` with `pop(0)` | `deque` with `popleft()` |
| --- | --- | --- |
| `n = 10⁵` | 3.97 s | 0.02 s |
| `n = 2 × 10⁵` | 26.9 s | 0.03 s |

> **"Just keep a head index" leaks memory**
>
> One fix is to never remove anything: keep a list and an integer `head`, read `items[head]` and increment `head`. Each dequeue is `O(1)`, but the dequeued values are never freed. A long-running queue that has processed `10⁹` items but holds 10 still occupies memory for `10⁹`. The fix is to compact occasionally (copy the live part when `head` passes half the list), which is the circular buffer's idea done less neatly.

> **In interviews**
>
> Write `from collections import deque` and use `q.append(x)`, `q.popleft()`, `q[0]` and `while q:`. Saying "I use a deque because `list.pop(0)` is `O(n)`" is a small point that interviewers notice.

## The circular buffer (ring buffer)

The problem with the list was that the front is pinned to index 0. A **circular buffer** lets the front move. Keep a fixed-capacity array `a`, an index `head` of the front element and a count `size`. The elements occupy `size` consecutive slots starting at `head`, **wrapping around** from the last slot to slot 0, as if the array were bent into a ring.

- **Front** is `a[head]`.
- **Back slot** (where the next value goes) is `(head + size) % cap`.
- **Enqueue:** write at the back slot, `size += 1`.
- **Dequeue:** read `a[head]`, clear the slot, `head = (head + 1) % cap`, `size −= 1`.

The `% cap` (remainder) is what makes the array circular: index `cap` becomes 0, `cap + 1` becomes 1, and so on. No element ever moves, so both operations are `O(1)` in the worst case while the buffer is not full.

```text
array: [E, ·, ·, B, C, D]
head -> index 3
highlighted indexes: 3, 4, 5, 0
```

Capacity 6, `head = 3`, `size = 4`: the queue is B C D E, read from `head` and wrapping past the end to slot 0. The next enqueue goes to slot `(3 + 4) % 6 = 1`.

> **Two indices alone cannot tell empty from full**
>
> A common design keeps `head` and `tail` (one past the back) and no count. Then "empty" means `head == tail`. But after `cap` enqueues on an empty buffer, `tail` has wrapped all the way around and again `head == tail`. The two states look identical. The fixes: store `size` (as here), or keep one slot always unused so "full" is `(tail + 1) % cap == head`.

### When it fills up: grow by a factor

A bounded buffer can refuse new values (the audio and network buffers in operating systems do). An unbounded queue grows instead: allocate an array twice as large and copy the elements **in queue order**, from `head` around the ring, into slots `0 … size − 1` of the new array, then set `head = 0`. Copying the old array slot by slot would be wrong, since a wrapped queue would come out with its back before its front. As with [dynamic arrays](https://sanoy24.github.io/dsa-academy-site/dynamic-arrays/index.md), doubling makes the total copying over `n` enqueues less than `2n`, so enqueue is `O(1)` amortized.

> **The circular buffer is a correct queue**
>
> **Invariant:** the queue's values, front to back, are `a[head], a[(head+1) % cap], …, a[(head+size−1) % cap]`, and `0 ≤ size ≤ cap`. Enqueue writes the new value at `(head + size) % cap`, the slot right after the back, and increments `size`: the sequence gains the value at its end. Dequeue returns `a[head]`, the first value, and advances `head` by one while decrementing `size`: the sequence loses exactly its first value. Growth copies the sequence in order into a fresh array with `head = 0`, which preserves it. So every operation does what the ADT promises. ∎

## A linked list with a tail pointer

A singly linked list ([Linked Lists](https://sanoy24.github.io/dsa-academy-site/linked-lists/index.md)) removes from the head in `O(1)`. Adding at the far end is `O(n)` if you have to walk there, so keep a second reference, `tail`, to the last node. Then enqueue links a new node after `tail` and moves `tail` to it; dequeue moves `head` to `head.next`. Both are `O(1)` in the worst case, with no resize ever.

```text
1 -> 2 -> 3 -> None
head -> node 0
tail -> node 2
```

A linked queue holding 1 2 3. Dequeue removes at `head`; enqueue attaches after `tail`. Neither walks the list.

> **The last node: reset the tail**
>
> When the queue becomes empty, `head` becomes `None` but `tail` still points at the node just removed. The next enqueue would link the new node after that dead node, and `head` would stay `None`. Dequeue must set `tail = None` when `head` becomes `None`, and enqueue on an empty queue must set **both** `head` and `tail`.

Which ends play which role matters. Dequeuing at the **tail** of a singly linked list would need the node before the tail, which only a walk from the head can find: `O(n)`. So the front of the queue is the list's head and the back is its tail.

## A queue from two stacks, and why it is amortized O(1)

A classic interview question: build a queue using only stacks. One stack cannot do it (it returns the newest value), but **two** can, because reversing a reversal restores the original order.

- Keep an `inbox` stack and an `outbox` stack.
- **Enqueue:** push onto `inbox`.
- **Dequeue:** if `outbox` is empty, pop every value from `inbox` and push it onto `outbox` (this reverses them, so the oldest value ends on top). Then pop from `outbox`.

**Why the order is right.** The values in `outbox`, top to bottom, are older than everything in `inbox`, and among themselves are ordered oldest first, because they arrived in `inbox` in age order (oldest at the bottom) and the transfer flipped them. So the top of `outbox`, when it is non-empty, is always the oldest value overall. The transfer happens only when `outbox` is empty: transferring while `outbox` still holds values would put newer values on top of older ones.

> **Amortized cost: each value is moved at most four times**
>
> A single dequeue can cost `Θ(n)`: the transfer moves everything in `inbox`. But follow one value through its whole life: it is pushed onto `inbox` once, popped from `inbox` at most once (during one transfer), pushed onto `outbox` at most once, and popped from `outbox` at most once. That is at most **4** stack operations per value. So any sequence of `n` enqueues and any number of dequeues costs at most `4n` stack operations in total: `O(1)` amortized per operation ([Amortized Analysis](https://sanoy24.github.io/dsa-academy-site/amortized-analysis/index.md)). ∎
>
> **The same with a potential function:** let `Φ = 2 × |inbox|`. An enqueue costs 1 and raises `Φ` by 2: amortized 3. A transfer of `k` values costs `2k` and lowers `Φ` by `2k`: amortized 0. A pop from `outbox` costs 1 and leaves `Φ` unchanged. Every operation has amortized cost at most 3, and `Φ ≥ 0` always.

> **Moving everything back after each dequeue**
>
> A tempting variant pours `inbox` into `outbox`, pops, and pours the rest back so that `inbox` is again "the queue". Each dequeue then moves every value twice: alternating enqueue and dequeue on a queue of `n` values costs `Θ(n)` per operation. The amortized argument only works because a value, once in `outbox`, stays there until it leaves.

In Python the two-stack queue is slower than `deque` (0.66 s against 0.23 s for `10⁶` enqueues then `10⁶` dequeues), so use it when the question demands it, or in settings where stacks are what you have, such as purely functional languages, where it is the standard immutable queue.

## The double-ended queue and Python's collections.deque

A **deque** (double-ended queue) allows adding and removing at **both** ends. It can act as a stack (one end), a queue (add at one end, remove at the other), or both at once. Python's `collections.deque` is the structure to reach for:

| Operation | `deque` | `list` | Why |
| --- | --- | --- | --- |
| `append(x)` / `pop()` (right end) | `O(1)` | `O(1)` amortized | both are fast at the right end |
| `appendleft(x)` / `popleft()` | `O(1)` | `O(n)` (`insert(0, x)`, `pop(0)`) | the list shifts every element |
| `d[0]`, `d[-1]` | `O(1)` | `O(1)` | both ends are directly reachable |
| `d[i]` in the middle | `O(n)` | `O(1)` | the deque walks block by block from the nearer end |
| `x in d`, `d.remove(x)` | `O(n)` | `O(n)` | linear search in both |
| `d.rotate(k)` | `O(\|k\|)` | slicing: `O(n)` | moves `\|k\|` items from one end to the other |

### How it is built

CPython's deque is a **doubly linked list of blocks**, each block an array of 64 slots, with indices marking where the used part of the first and last blocks begins and ends. Adding at either end writes into the end block, allocating a new block only every 64 operations, and no element ever moves. That is why both ends are `O(1)` in the **worst** case (not just amortized). The price is indexing: `d[i]` must hop through `i / 64` blocks. Measured: `10⁵` reads of the middle of a `10⁵`-element deque took 1.18 s; the same reads on a list took 0.017 s.

### maxlen: a bounded window for free

`deque(maxlen=k)` holds at most `k` items. Appending to a full deque silently drops the item at the **other** end. So `recent = deque(maxlen=5)` always holds the last 5 values appended: a sliding window over a stream, in `O(1)` per append, with no bookkeeping.

```python
from collections import deque

d = deque([2, 3])
d.appendleft(1)          # deque([1, 2, 3])
d.append(4)              # deque([1, 2, 3, 4])
d.rotate(1)              # deque([4, 1, 2, 3])   last item moved to the front
d.rotate(-1)             # deque([1, 2, 3, 4])   and back
print(d.popleft(), d.pop(), d)     # 1 4 deque([2, 3])

recent = deque(maxlen=3)
for x in range(1, 6):
    recent.append(x)
print(recent)            # deque([3, 4, 5], maxlen=3)
```

> **Do not mutate a deque while iterating over it**
>
> `for x in d: d.append(…)` raises `RuntimeError: deque mutated during iteration`. Queue-processing loops are written `while d: x = d.popleft(); …`, which is safe because it never iterates over the deque itself.

## What queues are used for

| Use | What waits in the queue |
| --- | --- |
| Breadth-first search | discovered nodes whose neighbours are not yet explored ([BFS](https://sanoy24.github.io/dsa-academy-site/bfs/index.md)) |
| Level-order tree traversal | nodes of the current and next level ([Tree Traversals](https://sanoy24.github.io/dsa-academy-site/tree-traversals/index.md)) |
| CPU and job scheduling (round robin) | processes waiting for their next time slice |
| Printers, web servers, message brokers | requests in arrival order |
| Buffers between producer and consumer | data produced but not yet consumed (keyboard input, network packets, audio) |
| "Last `k`" windows and rate limiters | recent events, oldest dropped first |

### Why a queue explores in order of distance

Searching outward from a start node, enqueue the start, then repeatedly dequeue a node and enqueue each neighbour not seen before. Because the queue is FIFO, all nodes one step away are dequeued before any node two steps away, those before any three steps away, and so on. The first time a node is reached, it is reached by a fewest-steps path. A stack in the same loop would dive down one path first and give no such guarantee. Worked example 4 traces this; [Breadth-First Search](https://sanoy24.github.io/dsa-academy-site/bfs/index.md) proves it in full and builds on it.

> **The queue holds at most two consecutive distances**
>
> Let `d(v)` be the number of steps at which `v` was discovered (the start has `d = 0`, and a node discovered from `u` gets `d(u) + 1`). **Claim:** at all times the queue, front to back, has non-decreasing `d` values, and the last differs from the first by at most 1. Initially it holds only the start. Dequeuing the front `u` (with the smallest value, `d(u)`) and enqueuing nodes with `d(u) + 1` at the back keeps both properties, because every value in the queue was between `d(u)` and `d(u) + 1`. So nodes are dequeued in non-decreasing order of `d`. ∎

### What is not a FIFO queue

A **priority queue** removes the value with the highest priority (for example the smallest), not the oldest. Despite the name it is not a queue in this chapter's sense, and it is built on a heap ([Heaps](https://sanoy24.github.io/dsa-academy-site/heaps/index.md)). `queue.Queue` from the standard library is a FIFO queue with locks, for passing work between **threads**; in single-threaded code it only adds overhead, so use `deque`.

## Bounded buffers and producer–consumer queues

*Advanced/Optional*

When one part of a system produces work faster than another consumes it, a queue between them absorbs bursts. If it is unbounded, a producer that is permanently faster makes it grow until memory runs out. Real systems therefore bound the queue and choose a policy when it is full: **block** the producer until there is room (`queue.Queue(maxsize=k).put` does this), **drop** the newest item, or **drop** the oldest (a `deque(maxlen=k)`). This choice, called back-pressure, is a design decision, not an implementation detail: dropping the oldest suits a live video feed, blocking suits a job queue where no job may be lost.

In CPython, `deque.append` and `deque.popleft` are atomic, so one thread can append while another pops without corrupting the deque. That is not the same as being a full producer–consumer queue: there is no way to *wait* for an item without spinning, which is what `queue.Queue` adds with its locks and condition variables.

## See it

*Interactive figure on the page: Step through a queue built from two stacks. One dequeue can move many values, but each value moves only once.*

```text
queue, front to back: [A, B, C, D]
```

A FIFO queue: A arrived first and leaves first; a new value joins behind D.

```text
array: [G, H, ·, ·, E, F]
head -> index 4
highlighted indexes: 4, 5, 0, 1
```

A circular buffer of capacity 6 after wrapping: `head = 4`, `size = 4`, queue E F G H. The back slot is `(4 + 4) % 6 = 2`.

```text
array: [E, F, G, H, ·, ·, ·, ·]
head -> index 0
```

The same queue after growing to capacity 8: the elements are copied in queue order starting at slot 0, so the wrap disappears and `head = 0`.

## The code

### Listing 1: A growable circular-buffer queue

```python
class CircularQueue:
    """FIFO queue on a ring buffer that doubles when full."""

    def __init__(self, capacity=4):
        self._a = [None] * capacity
        self._head = 0                 # index of the front element
        self._size = 0                 # number of elements stored

    def enqueue(self, x):
        if self._size == len(self._a):
            self._grow()
        back = (self._head + self._size) % len(self._a)
        self._a[back] = x
        self._size += 1

    def dequeue(self):
        if self._size == 0:
            raise IndexError("dequeue from empty queue")
        x = self._a[self._head]
        self._a[self._head] = None     # let the value be freed
        self._head = (self._head + 1) % len(self._a)
        self._size -= 1
        return x

    def peek(self):
        if self._size == 0:
            raise IndexError("peek at empty queue")
        return self._a[self._head]

    def is_empty(self):
        return self._size == 0

    def __len__(self):
        return self._size

    def _grow(self):
        old, cap = self._a, len(self._a)
        # copy in QUEUE order, front first, so the wrap disappears
        self._a = [old[(self._head + i) % cap] for i in range(self._size)]
        self._a += [None] * cap        # capacity doubles
        self._head = 0

q = CircularQueue(capacity=2)
for x in "abc":
    q.enqueue(x)                       # the third enqueue grows the buffer
print(q.dequeue(), q.peek(), len(q))   # a b 2
q.enqueue("d"); q.enqueue("e")
print([q.dequeue() for _ in range(len(q))])   # ['b', 'c', 'd', 'e']
```

- Lines 4–7: Three fields describe the whole queue: the array, where the front is, and how many elements there are. Storing `_size` is what distinguishes an empty buffer from a full one.
- Lines 9–14: The back slot is `head + size`, wrapped by `% len`. When the buffer is full, grow first. Writing the slot and incrementing the size is `O(1)`.
- Lines 16–23: Read the front, clear its slot so the queue does not keep a reference to a value it no longer holds, and advance `head` one step around the ring. Nothing shifts: `O(1)` worst case.
- Lines 36–41: Growth copies the elements in queue order, from `head` around the ring, so they occupy slots `0 … size − 1` of the new array, then doubles the capacity and resets `head`. Copying `old` slot by slot instead would scramble a wrapped queue. Doubling makes enqueue amortized `O(1)`.
- Lines 43–48: Starting at capacity 2 forces a growth on the third enqueue; the order `a b c d e` survives it.

### Listing 2: A linked queue and a queue from two stacks

```python
class _Node:
    __slots__ = ("val", "next")

    def __init__(self, val):
        self.val = val
        self.next = None

class LinkedQueue:
    """FIFO queue on a singly linked list: dequeue at head, enqueue at tail."""

    def __init__(self):
        self._head = None
        self._tail = None
        self._size = 0

    def enqueue(self, x):
        node = _Node(x)
        if self._tail is None:         # empty queue: the node is both ends
            self._head = self._tail = node
        else:
            self._tail.next = node
            self._tail = node
        self._size += 1

    def dequeue(self):
        if self._head is None:
            raise IndexError("dequeue from empty queue")
        node = self._head
        self._head = node.next
        if self._head is None:         # removed the last node
            self._tail = None
        self._size -= 1
        return node.val

    def __len__(self):
        return self._size

class TwoStackQueue:
    """FIFO queue from two LIFO stacks: amortized O(1) per operation."""

    def __init__(self):
        self._inbox = []               # newest on top
        self._outbox = []              # oldest on top

    def enqueue(self, x):
        self._inbox.append(x)

    def dequeue(self):
        if not self._outbox:
            if not self._inbox:
                raise IndexError("dequeue from empty queue")
            while self._inbox:         # reverse inbox into outbox
                self._outbox.append(self._inbox.pop())
        return self._outbox.pop()

    def __len__(self):
        return len(self._inbox) + len(self._outbox)

for q in (LinkedQueue(), TwoStackQueue()):
    q.enqueue(1); q.enqueue(2)
    first = q.dequeue()
    q.enqueue(3)
    print(first, q.dequeue(), q.dequeue(), len(q))   # 1 2 3 0
```

- Lines 8–14: Two references, one per end. `_tail` exists only so that enqueue does not have to walk the list.
- Lines 16–23: On an empty queue the new node is both the head and the tail. Otherwise link it after the current tail and move the tail. Two assignments: `O(1)` worst case.
- Lines 25–33: Remove at the head. If that empties the queue, `_tail` must be cleared too; forgetting this leaves `_tail` pointing at a removed node, and the next enqueue would attach to it while `_head` stays `None`.
- Lines 38–46: The two-stack queue: enqueue is a plain push onto `_inbox`.
- Lines 48–54: Transfer only when `_outbox` is empty. Popping `_inbox` into `_outbox` reverses it, so the oldest value lands on top. A single dequeue can move many values, but each value is moved at most once in its life, so the amortized cost is `O(1)`.
- Lines 59–63: Interleaving enqueues and dequeues checks the subtle case: 3 is enqueued after a transfer and must wait behind 2, which it does because `_outbox` still holds 2.

### Listing 3: Exploring by distance with a deque

```python
from collections import deque

def hops_from(graph, start):
    """Fewest edges from start to every reachable node (unweighted graph)."""
    dist = {start: 0}
    q = deque([start])
    while q:
        u = q.popleft()                # the oldest discovered node
        for v in graph[u]:
            if v not in dist:          # first discovery = fewest hops
                dist[v] = dist[u] + 1
                q.append(v)
    return dist

graph = {
    "A": ["B", "C"],
    "B": ["A", "D"],
    "C": ["A", "D", "E"],
    "D": ["B", "C", "F"],
    "E": ["C", "F"],
    "F": ["D", "E"],
}
print(hops_from(graph, "A"))
# {'A': 0, 'B': 1, 'C': 1, 'D': 2, 'E': 2, 'F': 3}
```

- Lines 3–6: `dist` records each node the first time it is discovered, and doubles as the "seen" set. The queue starts with just the start node.
- Lines 7–12: Dequeue the oldest discovered node and discover its unseen neighbours one step further away. Because the queue is FIFO, nodes leave in non-decreasing order of distance, so the first discovery of a node is along a fewest-hops path. Each node is enqueued once and each adjacency list is scanned once: `O(V + E)` for `V` nodes and `E` edges.
- Lines 15–24: The graph as a dict of neighbour lists. `F` is 3 hops away (`A → B → D → F` or `A → C → E → F`), even though there are longer routes too. [Breadth-First Search](https://sanoy24.github.io/dsa-academy-site/bfs/index.md) develops this loop fully.

### Listing 4: Round-robin scheduling with a deque

```python
from collections import deque

def round_robin(jobs, quantum):
    """jobs: list of (name, time needed). Returns (name, finish time) in finishing order."""
    q = deque(jobs)
    clock = 0
    finished = []
    while q:
        name, left = q.popleft()
        run = min(quantum, left)
        clock += run
        if left > run:
            q.append((name, left - run))   # unfinished: back of the line
        else:
            finished.append((name, clock))
    return finished

print(round_robin([("A", 5), ("B", 2), ("C", 4)], quantum=2))
# [('B', 4), ('C', 10), ('A', 11)]
```

- Lines 3–7: Each job needs some amount of CPU time. A **round-robin** scheduler gives each job at most `quantum` units in turn; operating systems use this so that no job waits forever behind a long one.
- Lines 8–15: Take the job at the front, run it for up to one quantum, and if it still needs time put it at the back with the reduced amount. The FIFO order is what makes the scheduler fair: a job waits at most one round of every other job.
- Lines 18–19: Trace: A runs 0–2, B runs 2–4 and finishes, C runs 4–6, A 6–8, C 8–10 and finishes, A 10–11 and finishes. With total work `W` and quantum `q` there are at most `W/q + n` turns, each `O(1)`.

## What it costs

| Operation | Best | Average | Worst | Space | Why |
| --- | --- | --- | --- | --- | --- |
| enqueue / dequeue (`collections.deque`) | – | – | `O(1)` | `O(1)` per element | Both ends of a linked list of 64-slot blocks are directly reachable; no element ever moves, and a new block is allocated every 64 operations. |
| dequeue with `list.pop(0)` | – | – | `Θ(n)` | `O(1)` | Every remaining element shifts one slot left. Draining `n` values costs `n(n − 1)/2` moves. |
| enqueue (circular buffer) | `O(1)` | `O(1)` amortized | `O(n)` on growth | `O(n)` | Writing at `(head + size) % cap` is `O(1)`; doubling on full makes the copies total less than `2n` over `n` enqueues. |
| dequeue / peek (circular buffer) | – | – | `O(1)` | `O(1)` | Read `a[head]` and advance `head` modulo the capacity; nothing shifts. |
| enqueue / dequeue (linked list with tail) | – | – | `O(1)` | `O(1)` per node | Attach after `tail`, remove at `head`: a constant number of reference updates. |
| dequeue (two stacks) | `O(1)` | `O(1)` amortized | `Θ(n)` on a transfer | `O(n)` | A transfer moves everything in `inbox`, but each value is transferred at most once, so `n` operations cost at most `4n` stack steps. |
| `deque[i]` in the middle | – | – | `O(n)` | `O(1)` | The deque walks about `min(i, n − i) / 64` blocks from the nearer end. Use a list if you need random access. |
| Exploring by distance (BFS) | – | – | `O(V + E)` | `O(V)` | Each node is enqueued and dequeued once, and each edge is examined once from each end. |

`n` is the number of elements currently in the queue (or processed, for totals). "Amortized" means averaged over any sequence of operations starting from an empty structure, not averaged over random inputs.

## Worked examples

### The same operations on a queue and on a stack

Apply `add a`, `add b`, `remove`, `add c`, `add d`, `remove`, `remove` to an empty queue and to an empty stack. List the removed values in each case.

**Step 1.** **Queue: add a, add b.** Front `a`, back `b`.

```text
queue, front to back: [a, b]
```

**Step 2.** **remove** returns `a`, the oldest. Queue: `b`.

```text
queue, front to back: [b]
```

**Step 3.** **add c, add d.** Queue: `b c d`.

```text
queue, front to back: [b, c, d]
```

**Step 4.** **remove, remove** return `b`, `c`. Queue: `d`. **Removed in order: a, b, c**, the arrival order.

```text
queue, front to back: [d]
```

**Step 5.** **Stack, same operations:** push a, push b, pop → `b`; push c, push d, pop → `d`, pop → `c`. Removed: **b, d, c**, and `a` is left. The queue never reorders values; the stack always hands back the newest.

**Takeaway:** A queue outputs values in the order they arrived. When a trace looks reversed, you have used a stack.

### A circular buffer wrapping around and growing

Start a `CircularQueue` with capacity 4. Enqueue 10, 20, 30; dequeue twice; enqueue 40, 50, 60; then enqueue 70. Track `head`, `size` and the array.

**Step 1.** **Enqueue 10, 20, 30** into slots 0, 1, 2. `head = 0`, `size = 3`.

```text
array: [10, 20, 30, ·]
head -> index 0
```

**Step 2.** **Dequeue twice:** returns 10 then 20; their slots are cleared and `head` advances to 2. `size = 1`.

```text
array: [·, ·, 30, ·]
head -> index 2
```

**Step 3.** **Enqueue 40:** back slot `(2 + 1) % 4 = 3`. **Enqueue 50:** back slot `(2 + 2) % 4 = 0`, the wrap. **Enqueue 60:** slot `(2 + 3) % 4 = 1`. Now `size = 4 = cap`: full. Queue order: 30 40 50 60.

```text
array: [50, 60, 30, 40]
head -> index 2
```

**Step 4.** **Enqueue 70:** the buffer is full, so grow. Copy in queue order, starting at `head`: slots 2, 3, 0, 1 → 30, 40, 50, 60 into new slots 0–3; capacity 8; `head = 0`. Then 70 goes to slot `(0 + 4) % 8 = 4`.

```text
array: [30, 40, 50, 60, 70, ·, ·, ·]
head -> index 0
```

**Step 5.** **Check:** dequeuing everything returns 30, 40, 50, 60, 70: FIFO survived the wrap and the growth. If the growth had copied slot by slot (50, 60, 30, 40), the next dequeue would wrongly return 50.

**Takeaway:** In a ring buffer, positions are `(head + i) % cap`. When growing, copy in that order, never slot by slot.

### Tracing the two-stack queue and counting its work

Run `enqueue 1, 2, 3`, `dequeue`, `enqueue 4`, `dequeue`, `dequeue`, `dequeue` on a `TwoStackQueue`. Count the stack operations and compare with the `4n` bound.

**Step 1.** **Enqueue 1, 2, 3:** three pushes onto `inbox` (3 operations). `inbox` = `1 2 3` (top 3), `outbox` empty.

```text
stack, bottom to top: [1, 2, 3]
```

**Step 2.** **Dequeue:** `outbox` is empty, so transfer: pop 3, push 3; pop 2, push 2; pop 1, push 1 (6 operations). `outbox` = `3 2 1` with **1 on top**. Pop it: returns **1** (1 operation).

```text
stack, bottom to top: [3, 2]
```

**Step 3.** **Enqueue 4:** push onto `inbox` (1 operation). It must not go onto `outbox`, where it would jump ahead of 2 and 3.

```text
stack, bottom to top: [4]
```

**Step 4.** **Dequeue, dequeue:** `outbox` is non-empty, so just pop: returns **2**, then **3** (2 operations).

```text
stack, bottom to top: []
```

**Step 5.** **Dequeue:** `outbox` is empty again; transfer 4 (2 operations) and pop it: returns **4** (1 operation). Output 1, 2, 3, 4: FIFO.

**Step 6.** **Count:** `3 + 6 + 1 + 1 + 2 + 2 + 1 = 16` stack operations for `n = 4` values, exactly `4n`: each value was pushed in, popped from `inbox`, pushed onto `outbox` and popped from it, once each. The expensive dequeue (7 operations) was paid for by the cheap ones around it.

**Takeaway:** Charge each value for its whole life (four stack operations) instead of charging each dequeue for its transfer. Expensive steps are then provably rare.

### Why a queue finds fewest hops and a stack does not

Run `hops_from` (listing 3) from `A` on the graph `A–B, A–C, B–D, C–D, C–E, D–F, E–F`. Then replace the deque with a stack (`pop()` instead of `popleft()`) and show that it reports a wrong distance.

**Step 1.** **Start:** `dist = {A: 0}`, queue `A`. Dequeue A; discover B and C at distance 1.

```text
queue, front to back: [B, C]
```

**Step 2.** **Dequeue B** (distance 1): its neighbours are A (seen) and D, discovered at 2. **Dequeue C:** A and D are seen; E is discovered at 2.

```text
queue, front to back: [D, E]
```

**Step 3.** **Dequeue D:** F is discovered at 3. **Dequeue E:** C and F are seen. **Dequeue F:** nothing new. Result: B 1, C 1, D 2, E 2, F 3. At every step the queue held at most two consecutive distances (1 and 2, then 2 and 3), as the proof in the deep dive says.

```text
queue, front to back: [F]
```

**Step 4.** **With a stack on the same graph:** pop A; discover B, C at 1; stack `B C`. Pop C (the newest): discover D and E at 2; stack `B D E`. Pop E: discover F at 3. Every distance happens to come out right here, because each node's first discovery is still along a shortest path. That is luck, not a guarantee.

```text
stack, bottom to top: [B, D, E]
```

**Step 5.** **A graph where the stack fails** (directed): `A: [B, C]`, `B: [E]`, `C: [D]`, `D: [E]`, `E: []`. Stack: pop A, discover B and C at 1, stack `B C`. Pop C: discover D at 2. Pop D: discover **E at 3**. Pop B: E is already seen, so its distance stays 3. But `A → B → E` is 2 hops. The stack explored the newest branch first and fixed E's distance through the longer path.

```text
stack, bottom to top: [B]
```

**Step 6.** **Why the queue cannot make that mistake:** B (distance 1) is dequeued before D (distance 2), so E is discovered from B, at distance 2. In general, everything at distance `k` is dequeued before anything at distance `k + 1`, so the first discovery of a node comes from a node at the smallest possible distance.

**Takeaway:** FIFO order processes nodes in order of distance, so first discovery means fewest hops. LIFO order does not, so a stack-based search can lock in a longer path.

## Mistakes and edge cases

### Using `list.pop(0)` as dequeue

Correct but `O(n)` per dequeue and `Θ(n²)` overall: 3.97 s for `10⁵` values against 0.02 s with `deque.popleft()`. The same goes for `list.insert(0, x)` as "add to front".

### Forgetting to reset the tail in a linked queue

Dequeuing the last node must set `tail = None`; otherwise the next enqueue links onto a removed node and the queue looks empty forever. Test the sequence enqueue, dequeue, enqueue, dequeue.

### Empty versus full in a ring buffer

With only `head` and `tail`, `head == tail` means both. Store a size (or leave one slot unused). Also remember that the back slot is `(head + size) % cap`, not `head + size`.

### Copying a wrapped ring buffer slot by slot when growing

A wrapped queue occupies slots `head … cap − 1` then `0 …`. Copy in queue order, `(head + i) % cap` for `i` in `range(size)`, and set `head = 0`.

### Transferring between the two stacks too often

Transfer only when `outbox` is empty. Transferring on every dequeue (or pouring back afterwards) makes each operation `Θ(n)`, and transferring while `outbox` is non-empty breaks FIFO order.

### "A deque is a list with fast ends"

It is a linked list of blocks. The ends are `O(1)` but `d[i]` in the middle is `O(n)` (1.18 s against 0.017 s for `10⁵` middle reads), and slicing is not supported. If you index into the middle, you wanted a list.

### "A priority queue is a kind of queue"

It removes the highest-priority item, not the oldest: a heap, not FIFO. Using `heapq` where arrival order matters reorders the items; using a deque where priority matters ignores it.

### Mutating a deque while iterating over it

`for x in d:` with appends inside raises `RuntimeError`. Process queues with `while d: x = d.popleft()`.

### Not recognising a queue problem

Signals: "in the order received", "first come, first served", "each in turn", "simulate rounds", "the last `k` events", "fewest moves" or "minimum steps" in an unweighted setting, "level by level". When the oldest waiting item is the next one to handle, use a queue, and in Python that means `deque`.

## Summary

- A **queue** is an ADT with enqueue (at the back), dequeue and peek (at the front) and is-empty: **first in, first out**. Values leave in the order they arrived.
- **In Python, use `collections.deque`:** `append`, `popleft`, `q[0]`, `while q:`. `list.pop(0)` is `O(n)` and makes a drained queue `Θ(n²)`.
- **Circular buffer:** array + `head` + `size`; front `a[head]`, back slot `(head + size) % cap`. Store the size to tell empty from full; on growth copy in queue order and reset `head = 0`.
- **Linked queue:** dequeue at the head, enqueue after the tail; both `O(1)` worst case. Reset `tail` when the last node leaves.
- **Two-stack queue:** push to inbox; pop from outbox, refilling it by reversing inbox only when empty. Each value moves at most 4 times: `O(1)` amortized.
- **Deque:** `O(1)` at both ends (worst case), `O(n)` indexing in the middle; `rotate(k)` is `O(|k|)`; `deque(maxlen=k)` keeps the last `k` items.
- **Queues explore in order of distance:** with FIFO, all nodes at distance `d` are processed before any at `d + 1`, so first discovery means fewest steps (BFS). Mark nodes seen when enqueued.
- A **priority queue** is not FIFO (it is a heap); `queue.Queue` is FIFO with locks for threads only.

### Templates

#### Queue loop

```python
from collections import deque

q = deque([start])
while q:
    item = q.popleft()
    process(item)
    for nxt in follow_ups(item):
        q.append(nxt)
```

#### Fewest steps (BFS with levels)

```python
from collections import deque

seen = {start}
q = deque([(start, 0)])
while q:
    node, steps = q.popleft()
    if node == goal:
        return steps
    for nxt in neighbours(node):
        if nxt not in seen:
            seen.add(nxt)            # mark on enqueue
            q.append((nxt, steps + 1))
return -1
```

#### Circular buffer indices

```python
front = a[head]
back_slot = (head + size) % cap
rear = a[(head + size - 1) % cap]
# dequeue: head = (head + 1) % cap; size -= 1
# enqueue: a[back_slot] = x; size += 1
```

#### Expire the oldest from a window

```python
window.append(t)
while window[0] < t - width:
    window.popleft()
count = len(window)
```

## Practice problems

### Number of recent calls

- Level: beginner
- Patterns: Sliding window
- On the page: https://sanoy24.github.io/dsa-academy-site/queues-and-deques/#pr-queues-and-deques-recent-calls

Write a class `RecentCounter` with a method `ping(t)` that records a request at time `t` (in milliseconds) and returns how many requests happened in the inclusive range `[t − 3000, t]`. Every call uses a strictly larger `t` than the previous one.

#### Examples

```text
ping(1), ping(100), ping(3001), ping(3002)
=> 1, 2, 3, 3

ping(5000)
=> 1

ping(1), ping(3001)
=> 1, 2
```

- At 3002 the window is [2, 3002], which excludes the ping at 1.
- The range is inclusive: 3001 − 3000 = 1.

#### Constraints

- `1 ≤ t ≤ 10⁹`
- at most `10⁴` calls
- `t` strictly increases

#### Hints

1. Since times only increase, once a ping is older than `t − 3000` it can never count again.
2. The oldest pings leave first. Which structure removes the oldest item cheaply?
3. Append `t` to a deque, then `popleft()` while the front is less than `t − 3000`. The answer is the deque's length.

#### Brute force

Keep every ping in a list and count those inside the window on each call.

```python
class RecentCounter:
    def __init__(self):
        self.pings = []

    def ping(self, t):
        self.pings.append(t)
        return sum(1 for p in self.pings if p >= t - 3000)
```

Time: `O(n)` per call, `O(n²)` for `n` calls. Space: `O(n)`.

#### Optimized solution

A deque holds only the pings inside the window; expired pings leave from the front.

```python
from collections import deque

class RecentCounter:
    def __init__(self):
        self.window = deque()

    def ping(self, t):
        self.window.append(t)
        while self.window[0] < t - 3000:
            self.window.popleft()       # expired: older than the window
        return len(self.window)
```

Time: `O(1)` amortized per call. Space: `O(w)` for `w` pings inside one window.

#### Why it works

**Invariant:** after each call the deque holds exactly the pings in `[t − 3000, t]`, in increasing order. The deque is sorted because times arrive in increasing order and are appended at the back. So the pings outside the new window (those below `t − 3000`) form a prefix at the front, and popping from the front while the front is too old removes exactly them. The loop always stops, because the new ping `t` itself satisfies `t ≥ t − 3000`. Once removed, a ping is never needed again, since later windows start even later.

**Cost:** each ping is appended once and popped at most once, so `n` calls do at most `2n` deque operations: `O(1)` amortized per call.

### Time needed to buy tickets

- Level: easy
- On the page: https://sanoy24.github.io/dsa-academy-site/queues-and-deques/#pr-queues-and-deques-ticket-time

People stand in a line; person `i` wants `tickets[i]` tickets. Each second, the person at the front buys one ticket; if they still need more, they go to the back of the line, otherwise they leave. Return the number of seconds until the person at index `k` has bought all their tickets.

#### Examples

```text
tickets = [2, 3, 2], k = 2
=> 6

tickets = [5, 1, 1, 1], k = 0
=> 8

tickets = [1], k = 0
=> 1
```

- Order of purchases: 0, 1, 2, 0, 1, 2. Person 2 finishes at second 6.

#### Constraints

- `1 ≤ n ≤ 100`
- `1 ≤` `tickets[i]` `≤ 100`
- `0 ≤ k < n`

#### Hints

1. Simulate the line directly with a queue of (person, remaining) pairs.
2. Can you count without simulating? Ask how many tickets each other person buys before person `k` finishes.
3. People in front of `k` (index ≤ k) buy up to `tickets[k]` each; people behind `k` buy up to `tickets[k] − 1`, because `k` finishes in that last round before they get their turn.

#### Brute force

Simulate one second at a time with a deque.

```python
from collections import deque

def time_required(tickets, k):
    q = deque(enumerate(tickets))
    seconds = 0
    while True:
        i, left = q.popleft()
        seconds += 1
        if left > 1:
            q.append((i, left - 1))
        elif i == k:
            return seconds
```

Time: `O(T)` for the `T` seconds simulated; at most `n × max(tickets)`. Space: `O(n)`.

#### Optimized solution

Count each person's purchases before k finishes: min(t, tickets[k]) for those at or before k, min(t, tickets[k] − 1) for those after.

```python
def time_required(tickets, k):
    need = tickets[k]
    total = 0
    for i, t in enumerate(tickets):
        if i <= k:
            total += min(t, need)
        else:
            total += min(t, need - 1)
    return total
```

Time: `O(n)`. Space: `O(1)`.

#### Why it works

The line works in rounds: in each round every remaining person buys one ticket, in their original order (a person who goes to the back keeps their relative position). Person `k` finishes during round `tickets[k]`. By then, a person at index `i ≤ k` has had their turn in every one of those rounds (they come before `k` in each round), so they bought `min(tickets[i], tickets[k])`. A person with `i > k` has their turn after `k` in each round, so in the final round `k` finishes first and they bought only `min(tickets[i], tickets[k] − 1)`. Each second is exactly one purchase, so the total is the answer.

The simulation is the safest first answer in an interview and runs within the constraints (`100 × 100` seconds at most); the formula is the follow-up.

### Design a fixed-capacity circular queue

- Level: medium
- Patterns: Data-structure design
- On the page: https://sanoy24.github.io/dsa-academy-site/queues-and-deques/#pr-queues-and-deques-circular-queue

Implement `MyCircularQueue(k)` with capacity `k` and the methods `en_queue(x)` and `de_queue()` (each returns `True` on success, `False` if the queue is full or empty), `front()` and `rear()` (return the value, or −1 if empty), `is_empty()` and `is_full()`. Every method must be `O(1)` and the queue must not grow beyond `k` slots.

#### Examples

```text
k = 3: en_queue(1), en_queue(2), en_queue(3), en_queue(4), rear(), is_full(), de_queue(), en_queue(4), rear()
=> True, True, True, False, 3, True, True, True, 4

k = 1: front(), en_queue(5), front(), rear()
=> -1, True, 5, 5

k = 2: de_queue()
=> False
```

#### Constraints

- `1 ≤ k ≤ 1000`
- `0 ≤ x ≤ 1000`
- at most 3000 calls

#### Hints

1. A list with `pop(0)` works but costs `O(k)` per dequeue. Avoid shifting.
2. Use an array of `k` slots, a `head` index and a `size`. The back slot is `(head + size) % k`.
3. The rear element is the one just before the back slot: `(head + size − 1) % k`.

#### Brute force

A plain list: append at the back, pop(0) at the front, refuse when the length reaches k.

```python
class MyCircularQueue:
    def __init__(self, k):
        self.k = k
        self.items = []

    def en_queue(self, x):
        if len(self.items) == self.k:
            return False
        self.items.append(x)
        return True

    def de_queue(self):
        if not self.items:
            return False
        self.items.pop(0)               # O(k): shifts everything
        return True

    def front(self):
        return self.items[0] if self.items else -1

    def rear(self):
        return self.items[-1] if self.items else -1

    def is_empty(self):
        return not self.items

    def is_full(self):
        return len(self.items) == self.k
```

Time: `O(k)` per dequeue. Space: `O(k)`.

#### Optimized solution

A ring buffer of k slots with head and size.

```python
class MyCircularQueue:
    def __init__(self, k):
        self.a = [0] * k
        self.head = 0
        self.size = 0

    def en_queue(self, x):
        if self.size == len(self.a):
            return False
        self.a[(self.head + self.size) % len(self.a)] = x
        self.size += 1
        return True

    def de_queue(self):
        if self.size == 0:
            return False
        self.head = (self.head + 1) % len(self.a)
        self.size -= 1
        return True

    def front(self):
        return -1 if self.size == 0 else self.a[self.head]

    def rear(self):
        if self.size == 0:
            return -1
        return self.a[(self.head + self.size - 1) % len(self.a)]

    def is_empty(self):
        return self.size == 0

    def is_full(self):
        return self.size == len(self.a)
```

Time: `O(1)` per method. Space: `O(k)`.

#### Why it works

This is the circular buffer of the deep dive without growth. Its invariant: the queue, front to back, is `a[(head + i) % k]` for `i` in `0 … size − 1`. Enqueue writes just past the back and increments `size`; dequeue advances `head` and decrements `size`; both preserve the invariant. `front` is index `i = 0` and `rear` is `i = size − 1`. Storing `size` makes `is_empty` (`size == 0`) and `is_full` (`size == k`) unambiguous.

**Edge cases:** `k = 1` (front and rear are the same slot); dequeue on empty and enqueue on full return `False` without changing anything; values stored in dequeued slots can be left there, since they are outside the live range and will be overwritten.

### Design a front-middle-back queue

- Level: hard
- Patterns: Data-structure design
- On the page: https://sanoy24.github.io/dsa-academy-site/queues-and-deques/#pr-queues-and-deques-front-middle-back

Implement `FrontMiddleBackQueue` with `push_front`, `push_middle`, `push_back`, `pop_front`, `pop_middle` and `pop_back`. A pop on an empty queue returns −1. When there are two middle positions, choose the **frontmost**: `push_middle(6)` on `[1, 2, 3, 4, 5]` gives `[1, 2, 6, 3, 4, 5]`, and `pop_middle` on `[1, 2, 3, 4, 5, 6]` removes 3.

Every operation must be `O(1)` (amortized is fine).

#### Examples

```text
push_front(1), push_back(2), push_middle(3), push_middle(4), pop_front(), pop_middle(), pop_middle(), pop_back(), pop_front()
=> 1, 3, 4, 2, -1

push_middle(1), push_middle(2), pop_middle()
=> 2

pop_middle()
=> -1
```

- The queue goes [1] → [1, 2] → [1, 3, 2] → [1, 4, 3, 2]; then pops return 1, 3 (middle of [4, 3, 2]), 4, 2, and −1 on empty.

#### Constraints

- `1 ≤` value `≤ 10⁹`
- at most 1000 calls

#### Hints

1. A single list makes `push_middle` `O(n)`. Split the queue into two halves so that the middle is at a boundary.
2. Keep a `left` deque and a `right` deque with `len(left) == len(right)` or `len(left) == len(right) − 1`, i.e. the right half is never shorter and at most one longer.
3. With that balance, the frontmost middle is the last of `left` when the total is even, and the first of `right` when it is odd. After every operation, move one element across the boundary if the balance broke.

#### Brute force

One Python list; compute the middle index with integer division and insert or pop there.

```python
class FrontMiddleBackQueue:
    def __init__(self):
        self.a = []

    def push_front(self, x):
        self.a.insert(0, x)

    def push_middle(self, x):
        self.a.insert(len(self.a) // 2, x)

    def push_back(self, x):
        self.a.append(x)

    def pop_front(self):
        return self.a.pop(0) if self.a else -1

    def pop_middle(self):
        return self.a.pop((len(self.a) - 1) // 2) if self.a else -1

    def pop_back(self):
        return self.a.pop() if self.a else -1
```

Time: `O(n)` for front and middle operations. Space: `O(n)`.

#### Optimized solution

Two deques split at the middle, rebalanced after every operation so that 0 ≤ len(right) − len(left) ≤ 1.

```python
from collections import deque

class FrontMiddleBackQueue:
    def __init__(self):
        self.left = deque()             # front half
        self.right = deque()            # back half, same size or one longer

    def _balance(self):
        if len(self.left) > len(self.right):
            self.right.appendleft(self.left.pop())
        elif len(self.right) > len(self.left) + 1:
            self.left.append(self.right.popleft())

    def push_front(self, x):
        self.left.appendleft(x)
        self._balance()

    def push_middle(self, x):
        if len(self.left) < len(self.right):
            self.left.append(x)         # odd total: new middle joins the left
        else:
            self.right.appendleft(x)    # even total: it becomes right's first
        self._balance()

    def push_back(self, x):
        self.right.append(x)
        self._balance()

    def pop_front(self):
        if not self.right:
            return -1                   # right empty means the queue is empty
        x = self.left.popleft() if self.left else self.right.popleft()
        self._balance()
        return x

    def pop_middle(self):
        if not self.right:
            return -1
        if len(self.left) == len(self.right):
            x = self.left.pop()         # even total: frontmost middle
        else:
            x = self.right.popleft()    # odd total: the exact middle
        self._balance()
        return x

    def pop_back(self):
        if not self.right:
            return -1
        x = self.right.pop()
        self._balance()
        return x
```

Time: `O(1)` per operation. Space: `O(n)`.

#### Why it works

**Invariant:** the queue is `left` followed by `right`, and `0 ≤ |right| − |left| ≤ 1`. So with `n` elements, `|left| = ⌊n/2⌋`. If `n` is odd, the middle (index `⌊n/2⌋`) is the first element of `right`. If `n` is even, the frontmost middle (index `n/2 − 1`) is the last element of `left`. Because `right` is never shorter, an empty `right` means an empty queue.

**Each operation keeps the invariant.** Every push or pop changes one length by 1, so afterwards `|right| − |left|` is between −1 and 2. `_balance` handles the two broken cases: −1 (move left's last to the front of right) and 2 (move right's first to the end of left). Moving an element across the boundary does not change the order of the whole sequence, only where the split is. `push_middle` puts the new value at index `⌊n/2⌋` of the old queue: at the end of `left` when `n` is odd, or the start of `right` when `n` is even. All deque end operations are `O(1)`, and `_balance` does at most one move, so every operation is `O(1)` worst case.

### Reveal cards in increasing order

- Level: interview
- Patterns: Data-structure design
- On the page: https://sanoy24.github.io/dsa-academy-site/queues-and-deques/#pr-queues-and-deques-reveal-cards

You are given a deck of distinct integers and may order it however you like. Then you repeat: reveal the top card and remove it; if cards remain, move the next top card to the bottom of the deck. Return an ordering of the deck (top first) such that the cards are revealed in **increasing** order.

#### Examples

```text
deck = [17, 13, 11, 2, 3, 5, 7]
=> [2, 13, 3, 11, 5, 17, 7]

deck = [1, 1000]
=> [1, 1000]

deck = [5]
=> [5]
```

- Reveal 2, move 13 to the bottom; reveal 3, move 11; reveal 5, move 17; reveal 7, move 13; reveal 11, move 17; reveal 13; reveal 17.

#### Constraints

- `1 ≤ n ≤ 1000`
- values distinct, `1 ≤` value `≤ 10⁶`

#### Hints

1. The process does not depend on the card values, only on positions. Which **position** is revealed first, second, third…?
2. Simulate the process on the positions `0 … n − 1` with a deque: reveal the front position, then move the next front position to the back.
3. The `i`-th revealed position must receive the `i`-th smallest card.

#### Brute force

Try every permutation, simulate the reveal for each, and return the first that reveals in sorted order.

```python
from collections import deque
from itertools import permutations

def deck_revealed_increasing(deck):
    target = sorted(deck)
    for perm in permutations(deck):
        q, shown = deque(perm), []
        while q:
            shown.append(q.popleft())
            if q:
                q.append(q.popleft())
        if shown == target:
            return list(perm)
```

Time: `O(n! × n)`. Space: `O(n)`.

#### Optimized solution

Simulate the reveal order on positions with a deque, then place the sorted cards into the positions in that order.

```python
from collections import deque

def deck_revealed_increasing(deck):
    n = len(deck)
    positions = deque(range(n))
    result = [0] * n
    for card in sorted(deck):
        result[positions.popleft()] = card   # this position is revealed next
        if positions:
            positions.append(positions.popleft())   # next one goes to the bottom
    return result
```

Time: `O(n log n)` for the sort; the simulation is `O(n)`. Space: `O(n)`.

#### Why it works

The reveal process moves cards by position only; it never looks at values. So running it on the labels `0 … n − 1` produces a fixed sequence `p₁, p₂, …, pₙ`: the position (in the starting deck) of the card revealed first, second, and so on. The deque mirrors the deck exactly, with each label standing in for whatever card sits at that position. For the reveals to be increasing, the card at `p₁` must be the smallest, the card at `p₂` the second smallest, and so on, and the loop assigns exactly that. Since the values are distinct, this ordering is the only one that works.

**Why a deque:** the process removes from the top and adds to the bottom, a FIFO queue. Each of the `n` steps does at most three `O(1)` deque operations; the sort dominates. Thinking in positions instead of values, then filling them in, is a standard trick for "find an input that makes this process output X".

Next chapter: [Hash Maps and Hash Sets](https://sanoy24.github.io/dsa-academy-site/hash-tables/index.md)
