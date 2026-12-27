---
title: "Designing Data Structures: LRU, Min Stack and More"
description: "Data structure design questions solved: LRU and LFU caches, min stack and randomized set, with a method for new ones. 5 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/data-structure-design/
chapter: 96
part: "Interview Mastery"
label: Essential
prerequisites: ["hash-tables","linked-lists","stacks","heaps"]
updated: 2026-12-24
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Designing Data Structures: LRU, Min Stack and More

Composing structures to meet stated complexity targets.

Chapter 96 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Turn a list of operations with required costs into a combination of structures, each covering what another lacks.
- State the **invariants** of a composite structure and prove that every operation preserves them.
- Implement an **LRU cache** by hand (hash map and doubly linked list) and with `OrderedDict`.
- Implement an **LFU cache** with `O(1)` operations and explain why its minimum frequency needs no search.
- Design a **min stack**, a **randomized set** and a **first-unique** tracker.
- Say precisely whether a bound is worst case, amortized or expected, and test a design against a slow reference model.

**Builds on:**

- [Hash Maps and Hash Sets](https://sanoy24.github.io/dsa-academy-site/hash-tables/index.md): You need expected `O(1)` lookup, insert and delete by key, and what a hash table cannot do: keep an order of recency or give a random element.
- [Linked Lists: Singly and Doubly](https://sanoy24.github.io/dsa-academy-site/linked-lists/index.md): You need doubly linked lists with sentinels and `O(1)` removal of a node you already hold a reference to.
- [Stacks](https://sanoy24.github.io/dsa-academy-site/stacks/index.md): You need LIFO order, and the idea of storing a summary next to each entry.
- [Heaps and Priority Queues](https://sanoy24.github.io/dsa-academy-site/heaps/index.md): You need `O(log n)` push and pop of the minimum, and lazy deletion of stale entries.

## Introduction

A librarian keeps the 100 most recently requested books on a trolley next to the desk. Two questions come up all day: "is this book on the trolley?" and, when the trolley is full, "which book has gone unused the longest?" A catalogue sorted by title answers the first. A pile in order of use answers the second. Neither answers both, but a catalogue card that says **where in the pile** the book lies does.

That is the whole art of this chapter. A design question states the operations and how fast each must be. No single basic structure meets them all, so you keep two or three views of the same data and make sure they never disagree.

**Predict:** A cache must find an entry by key and also remove the least recently used entry, both in constant time. A dict gives the first. Which structure do you add for the second?

**Answer:** doubly linked list. A **doubly linked list** in order of use. The dict maps each key to its list node, so a used entry can be cut out and moved to the front without searching.

## A method for composing structures

1. **Write the interface.** Every operation, its arguments, what it returns in the edge cases, and the required cost.
2. **Pick a structure for the hardest operation**, then list what it cannot do.
3. **Add a second structure** for the missing ability, and decide how one points into the other (a key, an index, a node reference).
4. **State the invariants:** what must be true between any two operations.
5. **Write each operation** so that, starting from a state where the invariants hold, it ends in one. Check the edge cases: empty, full, one element, repeated key.
6. **Test against a reference model:** a slow, obviously correct version, driven by the same random operations.

| Structure | Gives cheaply | Cannot do cheaply |
| --- | --- | --- |
| `dict` / `set` | find, insert, delete by key | order by use or size; random element |
| `list` | index, append, pop at the end | find by value; delete in the middle |
| doubly linked list | remove or move a **held** node, both ends | find by key or position |
| stack / `deque` | the newest or oldest element | anything in the middle |
| heap | the current minimum | find or remove another element |
| sorted list + `bisect` | predecessor, rank, ranges | insert or delete (`O(n)`) |

The last two columns are the recipe: "find by key" from a dict plus "reorder" from a linked list; "random element" from a list plus "find" from a dict.

> **What the invariant proof looks like**
>
> It is induction over the sequence of operations, the [loop invariant](https://sanoy24.github.io/dsa-academy-site/correctness-and-invariants/index.md) idea applied to an object. **Initially:** the constructor establishes the invariants. **Preservation:** if they hold before an operation, they hold after it. Then they hold after any number of operations, and each return value can be justified from them.

**Be exact about costs.** Every "`O(1)`" that relies on a hash table is **expected** `O(1)`. A `list.append` is amortized `O(1)`. A lazy-deletion loop is amortized `O(1)` although one call may take `O(n)`. Say which you mean.

## LRU cache: hash map + doubly linked list

A cache holds at most `capacity` ≥ 1 key–value pairs. `get(key)` returns the value or −1. `put(key, value)` inserts or updates. When a new key arrives and the cache is full, the **least recently used** key is evicted. A successful `get` and every `put` count as a use. Both operations must be `O(1)`.

### Why the obvious designs fail

- **Dict only:** knows nothing about recency. Storing a time stamp per key still needs an `O(n)` scan to find the oldest.
- **List of keys in order of use:** eviction is at one end, but a used key must first be **found** and removed from the middle: `O(n)`. Measured with 100,000 operations at capacity 10,000: 3.7 s, against 0.055 s for the design below.
- **Heap of (time, key):** the old time of a used key cannot be removed cheaply; with lazy deletion it works, but in `O(log n)` amortized.
- **Singly linked list:** to remove a node you need its predecessor, which costs a walk.

### The design

A doubly linked list holds one node per cached key, most recently used at the front. A dict maps each key **to its node**. Two sentinel nodes, `head` and `tail`, mark the ends so that no operation needs a `None` check.

```text
head <-> 3:30 <-> 1:10 <-> 2:20 <-> tail <-> None
```

Three entries. Key 3 was used last, key 2 is next to be evicted. The dict holds {1: node 1:10, 2: node 2:20, 3: node 3:30}.

> **Invariants, and why every operation keeps them**
>
> **I1.** The nodes between the sentinels and the keys of the dict correspond one to one: `nodes[k]` is the node whose key is `k`. **I2.** The list is ordered by time of last use, newest first. **I3.** There are at most `capacity` nodes.
>
> The constructor makes an empty list and dict: all three hold. Two helpers change only links: `_unlink` removes one node and keeps the order of the others; `_push_front` inserts a node right after `head`.
>
> **get, miss:** nothing changes. **get, hit:** unlink and push front moves one node to the front. It is now the newest, and the others keep their relative order: I2. The set of nodes is unchanged: I1, I3.
>
> **put, existing key:** the value changes and the node moves to the front, as for a hit. **put, new key:** if full, the last node is the oldest by I2; it leaves both the list and the dict (I1), so there is room. The new node enters both, at the front. I1, I2 and I3 hold. ∎

The return values follow: by I1 `get` finds exactly the cached keys, and by I2 the evicted key is the least recently used one. Each operation is a constant number of dict operations and pointer writes: expected `O(1)`, `O(capacity)` memory.

**Why does a node store its key?** Eviction starts from the list end. Without the key in the node, you could not delete the dict entry without searching for it.

### The same with OrderedDict

`collections.OrderedDict` is a dict that keeps its keys in a doubly linked list, so it is this design ready-made: `move_to_end(key)` marks a use and `popitem(last=False)` removes the oldest, both `O(1)`. Measured on 100,000 operations at capacity 10,000: 0.043 s against 0.055 s for the hand-written class. In production use it, or `functools.lru_cache` to memoize a function. In an interview, offer it and then ask whether you should build the list yourself.

A plain `dict` keeps insertion order too, and `d[k] = d.pop(k)` moves a key to the end. Reading the oldest key with `next(iter(d))` is risky for performance, though: deleted slots accumulate at the front until the next resize, and each such read skips over them.

## LFU cache: a list per frequency

**Least frequently used:** each key counts its uses (the first `put` counts 1, every later `get` or `put` adds 1). Eviction removes a key with the smallest count, and among those the least recently used. Both operations in `O(1)`.

A heap of (count, time, key) with lazy deletion works in `O(log n)` amortized. For `O(1)`, note that a count only ever grows **by one**. So group the keys by count, each group an `OrderedDict` in order of arrival, and remember the smallest count `low`.

| State | Meaning |
| --- | --- |
| `entry[key]` | `[value, uses]` |
| `groups[u]` | the keys with exactly `u` uses, least recently used first |
| `low` | the smallest count present (when the cache is not empty) |

> **Invariants and preservation**
>
> **I1.** Every cached key is in exactly one group, the one numbered `entry[key][1]`. No group is empty. **I2.** Inside a group, keys are in order of last use. **I3.** `low` is the smallest group number. **I4.** At most `capacity` keys.
>
> **Using a key** with count `u`: it leaves group `u` (deleted if now empty) and joins the **end** of group `u + 1`: I1 and, being the newest use of all, I2. For I3: if group `u` did not become empty, or `u > low`, the minimum is unchanged. If group `low` = `u` became empty, no key has a count below `u + 1` (there was none below `u`, and group `u` is gone), and our key has `u + 1`. So `low = u + 1` is right, without any search.
>
> **Inserting a new key:** if full, remove the first key of group `low` (the least used, and among those the oldest, by I2 and I3). The minimum may now be wrong for a moment, but the new key enters group 1 and `low = 1`, the smallest possible count. All invariants hold. ∎

> **The shortcut depends on the operation set**
>
> Add a `delete(key)` operation and `low` breaks: deleting the only key of count 1 leaves the next minimum anywhere, say 57, and finding it means a search. Then the groups themselves must be kept in a sorted doubly linked list, so that the next count is a neighbour (the interview problem below uses exactly that structure).

LRU or LFU? LFU protects items that are popular over a long time against a burst of one-off requests; but an item that was popular last week stays, unless counts are aged. Real caches mix the two ideas and often only approximate them.

## Min stack: remember the answer for every height

A stack with `push`, `pop`, `top` and `get_min`, all `O(1)`. A single variable `current_min` fails: after popping the minimum you do not know the second smallest.

The key property of a stack: the elements **below** an entry never change while that entry exists. So the minimum of "this entry and everything below" can be computed once, when it is pushed.

| Operation | values | mins | get_min() |
| --- | --- | --- | --- |
| push 5 | [5] | [5] | 5 |
| push 3 | [5, 3] | [5, 3] | 3 |
| push 7 | [5, 3, 7] | [5, 3, 3] | 3 |
| push 3 | [5, 3, 7, 3] | [5, 3, 3, 3] | 3 |
| pop | [5, 3, 7] | [5, 3, 3] | 3 |
| pop, pop | [5] | [5] | 5 |

**Invariant:** both lists have the same length and `mins[i] = min(values[0 … i])` for every `i`. A push appends `min(mins[−1], x)`, which by the invariant is the minimum of the new prefix; a pop removes one entry of each and leaves all other prefixes untouched.

**Saving space.** Store on the second stack only the values that were a minimum when pushed, and pop it only when the popped value equals its top.

> **It must be ≤, not <**
>
> Push 3, push 3, pop. With `<` the second stack holds one 3, the pop removes it, and `get_min` finds nothing although a 3 remains. With `<=` it holds both.

The same argument gives a max stack. It does **not** give a min **queue**: removing the oldest element changes every prefix. There a [monotonic queue](https://sanoy24.github.io/dsa-academy-site/monotonic-queue/index.md) or two min stacks are needed (coding exercise).

## Randomized set: delete by swapping with the last

`insert(x)`, `remove(x)` and `get_random()` (each present value with equal probability), all `O(1)`. A set cannot pick a random element: `random.choice(list(s))` copies everything, and `set.pop()` removes an **arbitrary**, not a random, element. A list picks at random in `O(1)` but deletes from the middle in `O(n)`.

Keep both: the values in a list `items` in any order, and `pos[x]` = index of `x`. Because the order is free, delete by **moving the last element into the hole**.

```text
array: [10, 20, 30, 40]
highlighted indexes: 1, 3
```

remove(20): move 40 to index 1, set pos[40] = 1, shorten the list. Result [10, 40, 30].

**Invariant:** `items` has no duplicates, `pos` has exactly these values as keys, and `items[pos[x]] == x`. Insert appends and records the index. Remove takes `i = pos.pop(x)` and pops the last element `y`. If `i` is still inside the list, then `y ≠ x` and writing `y` at `i` with `pos[y] = i` restores the invariant; all other entries never moved. If `i` equals the new length, `x` **was** the last element and there is nothing more to do.

Uniformity: `get_random` draws an index uniformly, and every value occupies exactly one index.

## First unique value in a stream

Values arrive one at a time. At any moment, report the earliest value that has occurred exactly once, or `None`. Rescanning costs `O(n)` per question. Two designs do better.

- **Exact order:** a set `seen` and an `OrderedDict` of the values that are still unique. A new value enters both; a repeat is deleted from the second, if it is still there. The first key is the answer: worst-case `O(1)` apart from hashing.
- **Lazy deletion:** a `Counter` and a `deque` of candidates. A repeat only raises the count; when asked, discard candidates from the front whose count is above 1.

**Invariant of the lazy version:** the queue contains every value with count 1, in order of first appearance, possibly mixed with repeated ones. Adding keeps it: a new value goes to the end; a repeat changes no order. Dropping a front value with count ≥ 2 is safe **forever**, since counts never fall. After the loop the front has count 1 and everything before it in arrival order has been discarded for that reason: it is the answer. Each value is appended and removed at most once, so `m` operations cost `O(m)` in total: amortized `O(1)`.

## More compositions to recognize

*Advanced/Optional*

| Required | Composition | Cost |
| --- | --- | --- |
| value of a key at an earlier time | dict of sorted time lists, `bisect` | `O(log n)` |
| running median | two heaps ([heap patterns](https://sanoy24.github.io/dsa-academy-site/heap-patterns/index.md)) | `O(log n)` add, `O(1)` read |
| pop the most frequent value | count dict + one stack per count | `O(1)` |
| change counts, read max and min key | dict + sorted linked list of count buckets | `O(1)` |
| entries that expire | dict + heap of expiry times, lazy deletion | `O(log n)` amortized |
| prefix queries over words | [trie](https://sanoy24.github.io/dsa-academy-site/tries/index.md), with summaries in nodes | `O(length)` |

These are the problems below. In a real service there are further questions that interviews often raise as follow-ups: thread safety (the dict and the list must change together, so lock around the whole operation), memory per entry, and eviction by size instead of count.

## See it

```text
head <-> 1:1 <-> 2:2 <-> tail <-> None
```

An LRU cache of capacity 2 after put(2, 2) and put(1, 1).

```text
1 c d
2 b ·
5 a ·
```

LFU groups: count, then its keys from least to most recently used. Here low = 1 and the next victim is c.

```text
array: [A, B, C, D]
highlighted indexes: 1
```

Randomized set: positions are meaningless, so a hole may be filled by the last element.

## The code

### Listing 1: LRU cache by hand

```python
class Node:
    __slots__ = ('key', 'value', 'prev', 'next')

    def __init__(self, key=None, value=None):
        self.key, self.value = key, value
        self.prev = self.next = None

class LRUCache:
    def __init__(self, capacity):              # capacity >= 1
        self.capacity = capacity
        self.nodes = {}                        # key -> its node in the list
        self.head, self.tail = Node(), Node()  # sentinels
        self.head.next, self.tail.prev = self.tail, self.head

    def _unlink(self, node):
        node.prev.next = node.next
        node.next.prev = node.prev

    def _push_front(self, node):
        node.prev, node.next = self.head, self.head.next
        node.prev.next = node
        node.next.prev = node

    def get(self, key):
        node = self.nodes.get(key)
        if node is None:
            return -1
        self._unlink(node)
        self._push_front(node)
        return node.value

    def put(self, key, value):
        node = self.nodes.get(key)
        if node is None:
            if len(self.nodes) == self.capacity:
                oldest = self.tail.prev
                self._unlink(oldest)
                del self.nodes[oldest.key]
            node = self.nodes[key] = Node(key, value)
        else:
            node.value = value
            self._unlink(node)
        self._push_front(node)

def run(capacity, ops):
    cache = LRUCache(capacity)
    return [getattr(cache, name)(*args) for name, *args in ops]

ops = [('put', 1, 1), ('put', 2, 2), ('get', 1),
       ('put', 3, 3), ('get', 2), ('get', 3)]
print(run(2, ops))                             # [None, None, 1, None, -1, 3]
```

- Lines 1–6: A node knows its key, so that eviction can remove the dict entry. `__slots__` saves memory.
- Lines 9–13: The empty list is two sentinels pointing at each other.
- Lines 15–22: Unlinking joins the neighbours. Pushing sets the two links of the new node first, then redirects the neighbours.
- Lines 24–30: A hit is a use: move the node to the front.
- Lines 32–43: For a new key, evict first if full, then create. For a known key, update and unlink. Both paths end at the front. An update never evicts.
- Lines 45–47: A small driver that applies a list of operations, used in the tests.

### Listing 2: LRU cache with OrderedDict

```python
from collections import OrderedDict

class LRUCache:
    def __init__(self, capacity):
        self.capacity = capacity
        self.data = OrderedDict()              # oldest first

    def get(self, key):
        if key not in self.data:
            return -1
        self.data.move_to_end(key)
        return self.data[key]

    def put(self, key, value):
        if key in self.data:
            self.data.move_to_end(key)
        self.data[key] = value                 # a new key goes to the end
        if len(self.data) > self.capacity:
            self.data.popitem(last=False)

c = LRUCache(2)
c.put(1, 1); c.put(2, 2); c.get(1); c.put(3, 3)
print(c.get(2), c.get(1), c.get(3), list(c.data))    # -1 1 3 [1, 3]
```

- Lines 8–12: The order of the keys is the recency order.
- Lines 14–19: Assigning to an existing key does not move it, hence the explicit `move_to_end`. Here the eviction happens after inserting; the newest key is never the one removed.

### Listing 3: LFU cache

```python
from collections import OrderedDict

class LFUCache:
    def __init__(self, capacity):
        self.capacity = capacity
        self.entry = {}                        # key -> [value, uses]
        self.groups = {}                       # uses -> keys, oldest first
        self.low = 0                           # smallest uses present

    def _use(self, key):
        uses = self.entry[key][1]
        del self.groups[uses][key]
        if not self.groups[uses]:
            del self.groups[uses]
            if self.low == uses:
                self.low = uses + 1
        self.entry[key][1] = uses + 1
        self.groups.setdefault(uses + 1, OrderedDict())[key] = None

    def get(self, key):
        if key not in self.entry:
            return -1
        self._use(key)
        return self.entry[key][0]

    def put(self, key, value):
        if self.capacity == 0:
            return
        if key in self.entry:
            self.entry[key][0] = value
            self._use(key)
            return
        if len(self.entry) == self.capacity:
            old, _ = self.groups[self.low].popitem(last=False)
            if not self.groups[self.low]:
                del self.groups[self.low]
            del self.entry[old]
        self.entry[key] = [value, 1]
        self.groups.setdefault(1, OrderedDict())[key] = None
        self.low = 1

def run(capacity, ops):
    cache = LFUCache(capacity)
    return [getattr(cache, name)(*args) for name, *args in ops]

ops = [('put', 1, 1), ('put', 2, 2), ('get', 1),
       ('put', 3, 3), ('get', 2), ('get', 3)]
print(run(2, ops))                             # [None, None, 1, None, -1, 3]
```

- Lines 10–18: Move a key up one group. If the lowest group disappears, the new lowest is exactly one higher.
- Lines 29–32: An update is a use.
- Lines 33–37: Evict the oldest key of the lowest group **before** inserting, or the newcomer (count 1) would evict itself.
- Lines 38–40: A new key has count 1, the smallest possible.

### Listing 4: Min stack

```python
class MinStack:
    def __init__(self):
        self.values, self.mins = [], []        # mins[i] = min(values[:i + 1])

    def push(self, x):
        self.values.append(x)
        self.mins.append(x if not self.mins else min(x, self.mins[-1]))

    def pop(self):
        self.mins.pop()
        return self.values.pop()

    def top(self):
        return self.values[-1]

    def get_min(self):
        return self.mins[-1]

s = MinStack()
for x in (5, 3, 7, 3):
    s.push(x)
print(s.mins)                                 # [5, 3, 3, 3]
print(s.pop(), s.get_min())                   # 3 3
s.pop(); s.pop()
print(s.get_min())                            # 5
```

- Lines 3–7: Each entry records the minimum of the stack up to its height.
- Lines 9–17: Popping both lists keeps them aligned. On an empty stack these raise `IndexError`, like `list.pop`.

### Listing 5: Randomized set

```python
import random

class RandomizedSet:
    def __init__(self):
        self.items, self.pos = [], {}          # items[pos[x]] == x

    def insert(self, x):
        if x in self.pos:
            return False
        self.pos[x] = len(self.items)
        self.items.append(x)
        return True

    def remove(self, x):
        if x not in self.pos:
            return False
        i = self.pos.pop(x)
        last = self.items.pop()
        if i < len(self.items):                # x was not the last element
            self.items[i] = last
            self.pos[last] = i
        return True

    def get_random(self):
        return random.choice(self.items)       # the set must not be empty

s = RandomizedSet()
print([s.insert(x) for x in (10, 20, 30, 40, 20)])   # [True, True, True, True, False]
print(s.remove(20), s.items, s.pos[40])              # True [10, 40, 30] 1
print(s.remove(30), s.remove(30), s.items)           # True False [10, 40]
```

- Lines 7–12: The new index is the old length.
- Lines 17–21: Take out the last element and, unless it was `x` itself, put it into the hole.
- Lines 24–25: A uniform index into a list without holes.

### Listing 6: First unique value in a stream

```python
from collections import Counter, deque

class FirstUnique:
    def __init__(self):
        self.count = Counter()
        self.queue = deque()                   # candidates in order of arrival

    def add(self, x):
        self.count[x] += 1
        if self.count[x] == 1:
            self.queue.append(x)

    def first(self):
        while self.queue and self.count[self.queue[0]] > 1:
            self.queue.popleft()               # can never become unique again
        return self.queue[0] if self.queue else None

f = FirstUnique()
out = []
for x in [4, 7, 4, 9, 7, 9]:
    f.add(x)
    out.append(f.first())
print(out)                                     # [4, 4, 7, 7, 9, None]
```

- Lines 8–11: Only the first occurrence enters the queue, so no value is queued twice.
- Lines 13–16: Lazy deletion: repeated values are removed when they reach the front.

## What it costs

| Operation | Best | Average | Worst | Space | Why |
| --- | --- | --- | --- | --- | --- |
| LRU `get`, `put` | – | `O(1)` | `O(n)` | `O(capacity)` | A constant number of dict operations and pointer writes. The worst case is only that of the hash table. |
| LFU `get`, `put` | – | `O(1)` | `O(n)` | `O(capacity)` | One move between neighbouring groups; `low` is updated without a search. |
| min stack, every operation | `O(1)` | – | `O(1)` amortized | `O(n)` | Appends and pops at the end of two lists; a single append may resize. |
| randomized set: insert, remove | – | `O(1)` | `O(n)` | `O(n)` | One dict operation and one append or pop; no element shifts. |
| randomized set: `get_random` | – | – | `O(1)` | – | One random index. |
| first unique: `add` | – | `O(1)` | – | `O(n)` | One counter update and at most one append. |
| first unique: `first` | `O(1)` | `O(1)` amortized | `O(n)` | – | One call may discard many candidates, but each value is discarded once in total. |

**Memory is where compositions pay.** Every extra view stores each element again: a dict entry plus a linked node per cached key. That is the price of the speed, and it grows with the capacity, not with the number of requests (check this for lazy deletion, where stale entries can pile up).

## Worked examples

### An LRU cache, operation by operation

Capacity 2: put(1, 1), put(2, 2), get(1), put(3, 3), get(2), get(3).

**Step 1.** put(1, 1), put(2, 2): each new node goes to the front.

```text
head <-> 2:2 <-> 1:1 <-> tail <-> None
```

**Step 2.** get(1): hit, returns 1, and node 1 moves to the front. Key 2 is now the oldest.

```text
head <-> 1:1 <-> 2:2 <-> tail <-> None
```

**Step 3.** put(3, 3): new key and the cache is full. The node before `tail` is 2: remove it from list and dict, then insert 3.

```text
head <-> 3:3 <-> 1:1 <-> tail <-> None
```

**Step 4.** get(2): not in the dict, −1. get(3): 3, already at the front.

```text
head <-> 3:3 <-> 1:1 <-> tail <-> None
```

**Takeaway:** A get changes the order. Forget that, and the cache evicts by last **write**: a key that is read constantly but never rewritten gets thrown out.

### Removing from a randomized set

With `items = [A, B, C]`, remove A, then remove B.

**Step 1.** Start: pos = {A: 0, B: 1, C: 2}.

```text
array: [A, B, C]
```

**Step 2.** remove(A): i = 0, pop C. 0 < 2, so write C at index 0 and set pos[C] = 0.

```text
array: [C, B]
highlighted indexes: 0
```

**Step 3.** remove(B): i = 1, pop B itself. The new length is 1, not above i: done. Writing it back would be a bug.

```text
array: [C]
```

**Takeaway:** Test "remove the last element" and "remove the only element" first.

### LFU with a tie

Capacity 2: put(a), put(b), get(a), get(b), put(c), put(d). Which keys are evicted?

**Step 1.** After the two puts both keys have count 1, `low` = 1. get(a) moves a to group 2; group 1 still holds b.

```text
1 b
2 a
```

**Step 2.** get(b): group 1 empties and is deleted, so `low` = 2. Group 2 is a, b in order of last use.

```text
2 a b
```

**Step 3.** put(c): full. The victim is the first key of group `low` = 2: **a** (both used twice, a longer ago). Then c enters group 1, `low` = 1.

```text
1 c
2 b
```

**Step 4.** put(d): the victim is now **c**, the only key with count 1, although it is the newest. d takes its place.

```text
1 d
2 b
```

**Takeaway:** Count first, recency only as the tie breaker. A newcomer is the most vulnerable key in LFU.

## Mistakes and edge cases

### Updating one view and forgetting the other

Evicting from the list but not from the dict, or moving an element without updating its stored index. Write the invariant as a method that asserts it, and call it in tests after every operation.

### Treating an update of an existing key as an insert

If `put` checks "full?" before "is the key already there?", updating a key in a full cache evicts an innocent entry.

### Using −1 or 0 as "missing" inside the structure

`if not self.data.get(key)` treats a stored 0 as absent. Test membership with `key in` or compare with `None` when `None` cannot be a value.

### "O(1) means the same as constant time every call"

Hashing gives an expected bound, resizing an amortized one, lazy deletion an amortized one. A real-time system may care about the difference.

### "A heap can do recency"

A heap removes the minimum, not a chosen element. Every use would add a new entry; the old ones stay, and without compaction memory grows with the number of operations, not with the capacity.

### Boundaries

- Capacity 1 (and 0 if allowed): the eviction path runs on every new key.
- Empty structure: what do `pop`, `get_min`, `get_random`, `first` return?
- Removing an absent value; inserting a present one.
- Equal values in a min stack; a repeated value in a stream that was already discarded.

### Coding before stating the design

First say the interface, the two structures, what points to what and the invariant; get agreement; then write small helpers (`_unlink`, `_push_front`) and compose them. Offer `OrderedDict` and be ready to replace it.

## Summary

- **Method:** list the operations and costs; choose a structure for the hardest; add one for what it cannot do; state invariants; prove each operation keeps them; test against a slow model.
- **LRU:** dict key → node, doubly linked list in order of use with two sentinels; or `OrderedDict` with `move_to_end` and `popitem(last=False)`.
- **LFU:** key → [value, uses], one ordered group per count, `low`; counts grow by one, so `low` never needs a search (until you add delete).
- **Min stack:** store the minimum for every height; nothing below an entry can change.
- **Randomized set:** list + index dict; delete by moving the last element into the hole.
- **First unique:** ordered set of unique values, or counts plus a queue cleaned lazily.
- **Name the bound:** worst case, amortized or expected.

### Templates

#### Doubly linked list with sentinels (LRU core)

```python
class Node:
    def __init__(self, key=None, value=None):
        self.key, self.value = key, value
        self.prev = self.next = self

def unlink(node):
    node.prev.next, node.next.prev = node.next, node.prev

def push_front(root, node):          # one circular sentinel: root.prev is the oldest
    node.prev, node.next = root, root.next
    root.next.prev = node
    root.next = node
```

#### Delete from a list by index map

```python
def remove(items, pos, x):           # items[pos[v]] == v, no duplicates
    i = pos.pop(x)
    last = items.pop()
    if i < len(items):
        items[i] = last
        pos[last] = i
```

## Practice problems

### Moving average of a stream

- Level: beginner
- Patterns: Data-structure design, Sliding window
- On the page: https://sanoy24.github.io/dsa-academy-site/data-structure-design/#pr-data-structure-design-moving-average

Design `MovingAverage(size)` with `next(value)`, which returns the average of the last `size` values seen so far (fewer at the start). `next` must be `O(1)`.

#### Examples

```text
size = 3, ops = [("next", 1), ("next", 10), ("next", 4), ("next", 7)]
=> [1.0, 5.5, 5.0, 7.0]
```

#### Constraints

- `1 ≤ size ≤ 10⁵`
- Integer values; at most `10⁵` calls.

#### Hints

1. Summing the window each time costs `size` per call.
2. When the window slides, how does the sum change?
3. Keep the window in a `deque` and its sum in a variable.

#### Brute force

Keep everything and sum the last `size` values.

```python
class MovingAverage:
    def __init__(self, size):
        self.size, self.all = size, []

    def next(self, value):
        self.all.append(value)
        window = self.all[-self.size:]
        return sum(window) / len(window)

def run(size, ops):
    obj = MovingAverage(size)
    return [getattr(obj, name)(*args) for name, *args in ops]
```

Time: `O(size)` per call. Space: `O(n)`.

#### Optimized solution

A queue and a running sum.

```python
from collections import deque

class MovingAverage:
    def __init__(self, size):
        self.size, self.window, self.total = size, deque(), 0

    def next(self, value):
        self.window.append(value)
        self.total += value
        if len(self.window) > self.size:
            self.total -= self.window.popleft()
        return self.total / len(self.window)

def run(size, ops):
    obj = MovingAverage(size)
    return [getattr(obj, name)(*args) for name, *args in ops]
```

Time: `O(1)` per call. Space: `O(size)`.

#### Why it works

**Invariant:** `window` holds the last `min(size, n)` values in order and `total` is their sum. Appending adds the new value to both; if the window is then too long, its oldest value leaves both. So the invariant holds and the quotient is the average. With integers the running sum is exact; with floats it would slowly drift and should be recomputed now and then.

### Stack with bulk increment

- Level: easy
- Patterns: Data-structure design, Stack simulation
- On the page: https://sanoy24.github.io/dsa-academy-site/data-structure-design/#pr-data-structure-design-increment-stack

Design a stack with `push(x)`, `pop()` (returns −1 if empty) and `increment(k, val)`, which adds `val` to the bottom `k` elements (all of them if there are fewer). All three in `O(1)`.

#### Examples

```text
ops = [("push", 1), ("push", 2), ("push", 3), ("increment", 2, 10), ("pop",), ("pop",), ("pop",), ("pop",)]
=> [None, None, None, None, 3, 12, 11, -1]
```

#### Constraints

- At most `10⁵` operations.
- `k ≥ 1`

#### Hints

1. Adding to `k` elements one by one costs `O(k)`.
2. The increment matters only when an element is popped. Where can you note it?
3. Store `add[i]`: "add this to element `i` **and everything below**". On a pop, pass it down one level.

#### Brute force

Add to each of the bottom elements.

```python
class IncrementStack:
    def __init__(self):
        self.items = []

    def push(self, x):
        self.items.append(x)

    def pop(self):
        return self.items.pop() if self.items else -1

    def increment(self, k, val):
        for i in range(min(k, len(self.items))):
            self.items[i] += val

def run(ops):
    obj = IncrementStack()
    return [getattr(obj, name)(*args) for name, *args in ops]
```

Time: `O(k)` per increment. Space: `O(n)`.

#### Optimized solution

Record the increment at the highest affected position and push it down when popping.

```python
class IncrementStack:
    def __init__(self):
        self.items, self.add = [], []

    def push(self, x):
        self.items.append(x)
        self.add.append(0)

    def pop(self):
        if not self.items:
            return -1
        extra = self.add.pop()
        if self.add:
            self.add[-1] += extra          # still owed to everything below
        return self.items.pop() + extra

    def increment(self, k, val):
        if self.items:
            self.add[min(k, len(self.items)) - 1] += val

def run(ops):
    obj = IncrementStack()
    return [getattr(obj, name)(*args) for name, *args in ops]
```

Time: `O(1)` per operation (amortized for `push`). Space: `O(n)`.

#### Why it works

**Invariant:** the true value at position `i` is `items[i]` plus the sum of `add[j]` for all `j ≥ i`. A push adds a zero at the top: nothing changes. An increment at position `p = min(k, n) − 1` raises exactly the true values with `i ≤ p`. A pop returns the top, whose true value is `items[-1] + add[-1]`, and moves `add[-1]` down one level, so the sum seen by every lower element is unchanged.

### Values as of a time

- Level: medium
- Patterns: Data-structure design, Binary search
- On the page: https://sanoy24.github.io/dsa-academy-site/data-structure-design/#pr-data-structure-design-time-map

Design a store with `set(key, value, time)` and `get(key, time)`, which returns the value set for `key` at the latest time `≤` `time`, or `""`. The times passed to `set` for one key are strictly increasing.

#### Examples

```text
ops = [("set", "a", "x", 1), ("get", "a", 1), ("get", "a", 3), ("set", "a", "y", 4), ("get", "a", 3), ("get", "a", 9), ("get", "a", 0)]
=> [None, "x", "x", None, "x", "y", ""]
```

#### Constraints

- At most `2 · 10⁵` operations.

#### Hints

1. Group by key first.
2. For one key the times arrive in increasing order. What does that make the list?
3. `bisect_right(times, time)` counts the entries not later than `time`.

#### Brute force

Scan the history of the key.

```python
class TimeMap:
    def __init__(self):
        self.history = {}

    def set(self, key, value, time):
        self.history.setdefault(key, []).append((time, value))

    def get(self, key, time):
        found = ""
        for t, value in self.history.get(key, []):
            if t <= time:
                found = value
        return found

def run(ops):
    obj = TimeMap()
    return [getattr(obj, name)(*args) for name, *args in ops]
```

Time: `O(n)` per get. Space: `O(n)`.

#### Optimized solution

Two parallel lists per key and a binary search.

```python
from bisect import bisect_right

class TimeMap:
    def __init__(self):
        self.times, self.values = {}, {}

    def set(self, key, value, time):
        self.times.setdefault(key, []).append(time)
        self.values.setdefault(key, []).append(value)

    def get(self, key, time):
        i = bisect_right(self.times.get(key, []), time)
        return self.values[key][i - 1] if i else ""

def run(ops):
    obj = TimeMap()
    return [getattr(obj, name)(*args) for name, *args in ops]
```

Time: `O(1)` amortized set, `O(log n)` get. Space: `O(n)`.

#### Why it works

**Invariant:** for each key, `times[key]` is strictly increasing and `values[key][i]` was set at `times[key][i]`. Appending a later time keeps it, which is exactly why the constraint matters: with arbitrary times you would need `insort`, `O(n)` per set. `bisect_right` returns the number of times `≤` the query, so index `i − 1` is the latest of them; `i = 0` means none, including the case of an unknown key.

### Pop the most frequent

- Level: hard
- Patterns: Data-structure design, Stack simulation, Hash map counting / lookup
- On the page: https://sanoy24.github.io/dsa-academy-site/data-structure-design/#pr-data-structure-design-freq-stack

Design a structure with `push(x)` and `pop()`. `pop` removes and returns the value that occurs most often; among several such values, the one whose most recent copy was pushed last. Both in `O(1)`. `pop` is never called when empty.

#### Examples

```text
ops = [("push", 5), ("push", 7), ("push", 5), ("push", 7), ("push", 4), ("push", 5), ("pop",), ("pop",), ("pop",), ("pop",)]
=> [None, None, None, None, None, None, 5, 7, 5, 4]
```

#### Constraints

- At most `2 · 10⁵` operations.

#### Hints

1. A heap of (frequency, time) works in `O(log n)`. The counts change only by one.
2. When `x` is pushed for the `f`-th time, remember that copy as "a copy at level `f`".
3. One stack per level, and the current highest level.

#### Brute force

Keep the pushes in a list and search for the winner.

```python
class FreqStack:
    def __init__(self):
        self.items = []

    def push(self, x):
        self.items.append(x)

    def pop(self):
        counts = {}
        for x in self.items:
            counts[x] = counts.get(x, 0) + 1
        most = max(counts.values())
        for i in range(len(self.items) - 1, -1, -1):
            if counts[self.items[i]] == most:
                return self.items.pop(i)

def run(ops):
    obj = FreqStack()
    return [getattr(obj, name)(*args) for name, *args in ops]
```

Time: `O(n)` per pop. Space: `O(n)`.

#### Optimized solution

A stack of values for each frequency level.

```python
class FreqStack:
    def __init__(self):
        self.count = {}
        self.level = {}                     # f -> stack of values pushed an f-th time
        self.top = 0                        # highest non-empty level

    def push(self, x):
        f = self.count.get(x, 0) + 1
        self.count[x] = f
        self.level.setdefault(f, []).append(x)
        self.top = max(self.top, f)

    def pop(self):
        x = self.level[self.top].pop()
        self.count[x] -= 1
        if not self.level[self.top]:
            self.top -= 1
        return x

def run(ops):
    obj = FreqStack()
    return [getattr(obj, name)(*args) for name, *args in ops]
```

Time: `O(1)` per operation (expected, amortized). Space: `O(n)`.

#### Why it works

**Invariant:** a value with count `c` appears once in each of the levels 1 to `c`; its entry on level `f` stands for its `f`-th copy; every level stack is in push order; `top` is the largest count.

A push adds the next copy on level `c + 1`, at the end of that stack. For a pop: the values on level `top` are exactly those with the maximum count, and the last one pushed there has the most recent latest copy. It is removed from its highest level only, so its count drops by one. If level `top` empties, level `top − 1` is not empty (the value just popped is still on it, unless `top` was 1), so lowering `top` by one is exact.

No structure stores "the whole stack": the levels together do.

### Counts with max and min in O(1)

- Level: interview
- Patterns: Data-structure design, Linked-list surgery, Hash map counting / lookup
- On the page: https://sanoy24.github.io/dsa-academy-site/data-structure-design/#pr-data-structure-design-all-o-one

Keys are strings with positive counts. Design `inc(key)` (add 1, creating the key), `dec(key)` (subtract 1 from an existing key; delete it at 0), `max_count()` and `min_count()`, which return a pair (count, number of keys with that count), or `(0, 0)` if empty. Every operation in `O(1)`.

#### Examples

```text
ops = [("inc", "a"), ("inc", "b"), ("inc", "b"), ("max_count",), ("min_count",), ("dec", "a"), ("min_count",), ("dec", "b"), ("max_count",)]
=> [None, None, None, (2, 1), (1, 1), None, (2, 1), None, (1, 1)]
```

#### Constraints

- At most `2 · 10⁵` operations.
- `dec` is only called on a present key.

#### Hints

1. A heap cannot delete or change an arbitrary entry cheaply, and a dict has no order.
2. Counts change by one, so a key moves to a **neighbouring** bucket.
3. Keep non-empty buckets in a doubly linked list sorted by count, and a dict from key to its bucket.

#### Brute force

A dict of counts, scanned for every query.

```python
class Counts:
    def __init__(self):
        self.count = {}

    def inc(self, key):
        self.count[key] = self.count.get(key, 0) + 1

    def dec(self, key):
        self.count[key] -= 1
        if not self.count[key]:
            del self.count[key]

    def _best(self, pick):
        if not self.count:
            return (0, 0)
        c = pick(self.count.values())
        return (c, sum(v == c for v in self.count.values()))

    def max_count(self):
        return self._best(max)

    def min_count(self):
        return self._best(min)

def run(ops):
    obj = Counts()
    return [getattr(obj, name)(*args) for name, *args in ops]
```

Time: `O(n)` per query. Space: `O(n)`.

#### Optimized solution

Buckets in a sorted doubly linked list with one circular sentinel.

```python
class Bucket:
    def __init__(self, count):
        self.count, self.keys = count, set()
        self.prev = self.next = self

class Counts:
    def __init__(self):
        self.root = Bucket(0)               # root.next is smallest, root.prev largest
        self.where = {}                     # key -> bucket

    def _after(self, node, count):
        """The bucket with this count right after node, created if needed."""
        if node.next is not self.root and node.next.count == count:
            return node.next
        new = Bucket(count)
        new.prev, new.next = node, node.next
        node.next.prev = new
        node.next = new
        return new

    def _leave(self, bucket, key):
        bucket.keys.discard(key)
        if not bucket.keys:
            bucket.prev.next, bucket.next.prev = bucket.next, bucket.prev

    def inc(self, key):
        old = self.where.get(key, self.root)
        new = self._after(old, old.count + 1)
        new.keys.add(key)
        self.where[key] = new
        if old is not self.root:
            self._leave(old, key)

    def dec(self, key):
        old = self.where.pop(key)
        if old.count > 1:
            before = old.prev
            if before is self.root or before.count != old.count - 1:
                before = self._after(before, old.count - 1)
            before.keys.add(key)
            self.where[key] = before
        self._leave(old, key)

    def max_count(self):
        last = self.root.prev
        return (last.count, len(last.keys))

    def min_count(self):
        first = self.root.next
        return (first.count, len(first.keys))

def run(ops):
    obj = Counts()
    return [getattr(obj, name)(*args) for name, *args in ops]
```

Time: `O(1)` expected per operation. Space: `O(n)`.

#### Why it works

**Invariants:** the list holds one bucket for each count that occurs, none empty, in increasing order; `where[key]` is the bucket containing the key.

**inc:** the target count is one above the old one (the root counts as 0). Since counts are integers in increasing order, that bucket is the next one if it exists; otherwise a new bucket belongs exactly between the old one and its successor. **dec:** symmetrically, the bucket for one less is the previous one, or is created between the previous one and the old one. The old bucket is unlinked if it became empty. So order, non-emptiness and `where` are preserved.

Smallest and largest counts are then the two neighbours of the sentinel. The empty list makes both the sentinel itself, with count 0 and no keys, which yields `(0, 0)` without a special case.

Next chapter: [Writing and Testing Code Under Pressure](https://sanoy24.github.io/dsa-academy-site/interview-code/index.md)
