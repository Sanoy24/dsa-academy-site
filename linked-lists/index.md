---
title: "Linked Lists: Singly and Doubly"
description: "Linked lists step by step: insert, delete, reverse and merge, sentinel nodes, and what each operation costs. With a visualizer. 5 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/linked-lists/
chapter: 16
part: "Data Structures"
label: Essential
prerequisites: ["memory-and-references","arrays"]
updated: 2026-12-25
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Linked Lists: Singly and Doubly

Nodes, pointers, sentinels and pointer surgery.

Chapter 16 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Build a singly linked list from nodes and references in Python, and traverse it safely to the end.
- State and justify the cost of every list operation: `O(1)` at the head and after a known node, `O(i)` to reach position `i`, and why deleting the tail of a singly linked list is `O(n)`.
- Perform pointer surgery in the right order (insert, delete, reverse, merge) and prove it correct with an invariant.
- Use a dummy (sentinel) node to remove every special case for the head, and a pair of sentinels to make a doubly linked list with `O(1)` removal of any node.
- Solve the classic interview problems: reverse, merge, remove the `n`-th node from the end in one pass, add numbers digit by digit, and reorder in place.
- Explain why, on real hardware and in Python, arrays usually beat linked lists even where the Big-O is equal, and name the situations where linked lists still win. [Advanced]

**Builds on:**

- [Memory, References and Mutability in Python](https://sanoy24.github.io/dsa-academy-site/memory-and-references/index.md): A linked list is nothing but objects holding references to other objects. You need the model of names pointing at objects, aliasing (two names, one node) and `is` versus `==`. Every pointer-surgery bug is a reference that was overwritten before it was saved.
- [Arrays](https://sanoy24.github.io/dsa-academy-site/arrays/index.md): The linked list is defined by contrast with the array: it gives up contiguous storage, and with it `O(1)` indexing, to get `O(1)` insertion and deletion at a known position without shifting.

## Introduction

A treasure hunt does not hand you a map of every location. It hands you one clue, and each clue tells you where the next one is hidden. To reach the fifth clue you must visit the first four. But adding a new stop in the middle is easy: change one clue to point to the new location, and leave a clue there that points to where the old one used to lead. Nothing else moves.

A **linked list** is that treasure hunt in memory. Each element lives in its own small object, a **node**, which holds a value and a reference to the next node. The nodes can be anywhere in memory. This is the opposite trade to an [array](https://sanoy24.github.io/dsa-academy-site/arrays/index.md): an array finds position `i` in one step but must shift elements to make room; a linked list makes room in one step but must walk to position `i`.

Linked lists are rarely the fastest choice in Python programs, yet they are a staple of interviews, for a good reason: they test whether you can manipulate references precisely, in the right order, without losing anything. The same skill builds trees, graphs and LRU caches later in the course.

**Predict:** A singly linked list has 1,000 nodes, and you hold a reference only to the first node (the head). How many nodes must you visit to read the value of the last node?

**Answer:** 1000. **All 1,000.** The only way to find a node is to follow `next` references from the head, one at a time. Reaching position `i` costs `i + 1` visits, so the last node costs `n`. (If the list also keeps a **tail** reference, reading the last node is one step; reaching the node *before* it is still `n − 1` steps.)

## Nodes and references

A **node** is a small object with two fields: `val`, the element, and `next`, a reference to the following node, or `None` if it is the last. The list as a whole is identified by a reference to its first node, the **head**. An empty list is `head = None`.

```python
class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

# build 3 -> 7 -> 1 -> None, from the back
head = ListNode(3, ListNode(7, ListNode(1)))
print(head.val, head.next.val, head.next.next.val)   # 3 7 1
print(head.next.next.next)                           # None
```

```text
3 -> 7 -> 1 -> None
head -> node 0
```

Three nodes. Each arrow is a `next` reference; the last node's `next` is `None`. The nodes need not be adjacent in memory: the references are what make them a sequence.

`next` stores a **reference**, not a copy ([Memory and References](https://sanoy24.github.io/dsa-academy-site/memory-and-references/index.md)). `a = head.next` makes `a` a second name for the node holding 7; changing `a.val` changes what `head.next.val` reads. This aliasing is what makes linked lists work, and it is also where the bugs come from.

### Traversal

Almost every linked-list function contains the same loop: start a cursor at the head and follow `next` until it becomes `None`.

```python
def to_list(head):
    out = []
    cur = head                  # a second name for the head; head itself is not changed
    while cur is not None:      # stop after the last node
        out.append(cur.val)
        cur = cur.next          # step forward
    return out

print(to_list(ListNode(3, ListNode(7, ListNode(1)))))   # [3, 7, 1]
print(to_list(None))                                    # []
```

Two details matter. The loop tests `cur is not None` **before** touching `cur.val`, so it is safe on an empty list. And it moves a separate cursor, so the caller's `head` still refers to the first node afterwards. Reading `cur.next` when `cur` is `None` raises `AttributeError: 'NoneType' object has no attribute 'next'`, the most common linked-list crash.

### Singly and doubly linked

In a **singly** linked list each node knows only its successor, so you can only walk forwards. In a **doubly** linked list each node also has a `prev` reference to its predecessor. That costs one more reference per node and one more update per insertion, and buys the ability to walk backwards and to remove a node knowing only the node itself.

```text
A <-> B <-> C <-> None
head -> node 0
tail -> node 2
```

A doubly linked list: each link goes both ways. `head.prev` and `tail.next` are `None` (or sentinels, as shown later).

## What each operation costs, and why

The costs follow from one fact: **the only way to reach a node is to follow references from one you already hold.** Holding the head gives `O(1)` access to the front. Holding a **tail** reference as well gives `O(1)` access to the back. Everything else requires a walk.

`n` is the number of nodes. "A node you hold" means you already have a reference to it, for example from a dict or from an earlier step of the same loop.

| Operation | Singly | Doubly | Array (for contrast) | Why |
| --- | --- | --- | --- | --- |
| Read position `i` | `O(i)` | `O(min(i, n − i))` | `O(1)` | walk `i` links from the head (a doubly list with a tail can walk from whichever end is nearer) |
| Search by value | `O(n)` | `O(n)` | `O(n)` | scan until found; even a sorted list cannot binary search, because the middle is `n/2` links away |
| Insert or delete at the head | `O(1)` | `O(1)` | `O(n)` | redirect the head reference; nothing shifts |
| Insert at the tail (with a tail reference) | `O(1)` | `O(1)` | `O(1)` amortized | link the old tail to the new node |
| Delete the tail | `O(n)` | `O(1)` | `O(1)` | singly: the new tail is the node *before* the old one, which only a walk can find |
| Insert after a node you hold | `O(1)` | `O(1)` | `O(n)` | two reference assignments |
| Delete a node you hold | `O(n)` (need its predecessor) | `O(1)` | `O(n)` | singly: the predecessor's `next` must change, and finding it is a walk |
| Length | `O(1)` if stored, else `O(n)` | same | `O(1)` | keep a `size` counter updated on every insert and delete |

> **"Linked lists have O(1) insertion" needs a qualifier**
>
> Insertion is `O(1)` **once you hold the node to insert after**. Inserting "at position `i`" means walking there first, `O(i)`, which is `O(n)` in the worst and average case: no better than an array's shift. Linked lists win when the positions come for free: the front, the back, or a node you already reached during a traversal or looked up in a hash map.

## Pointer surgery: save before you overwrite

Every change to a linked list is a small number of reference assignments. The one rule: **a reference you overwrite is gone, so save anything you still need first.** Draw the boxes and arrows before you write the code, and number the assignments.

### Insert after a node

To insert `new` after `node`, `new` must point to what `node` pointed to, and then `node` must point to `new`. The order is forced:

```python
new = ListNode(x)
new.next = node.next      # 1. new points at the rest of the list
node.next = new           # 2. node points at new
```

**Counterexample: the wrong order.** `node.next = new` first overwrites the only reference to the rest of the list. Then `new.next = node.next` sets `new.next` to `new` itself: the rest of the list is lost (and garbage-collected), and `new` points at itself, so any traversal loops forever. Worked example 1 traces both.

### Delete the node after a node

```python
node.next = node.next.next   # skip over the deleted node
```

One assignment: the predecessor now points past the deleted node, which nothing references any more. This needs the **predecessor**. To delete a node in a singly linked list you must stop one node early, which is why deletion loops look at `cur.next.val` rather than `cur.val`.

### Reverse a list in place

Reversal flips every `next` reference. Walking forwards with `cur`, you want `cur.next = prev`, but that overwrites the only way forward, so save it first. Three references are needed: `prev` (the reversed part), `cur` (the node being flipped) and `nxt` (the rest).

```python
def reverse(head):
    prev = None
    cur = head
    while cur is not None:
        nxt = cur.next        # 1. save the rest
        cur.next = prev       # 2. flip this link
        prev = cur            # 3. the reversed part grows by one
        cur = nxt             # 4. move to the rest
    return prev               # the old tail is the new head
```

**Invariant:** at the top of the loop, `prev` is the head of the already-reversed prefix of the original list (the nodes before `cur`, in reverse order, ending in `None`), and `cur` is the head of the untouched suffix. Initially the prefix is empty (`prev = None`) and the suffix is the whole list. One iteration moves the node `cur` from the front of the suffix to the front of the reversed prefix, which preserves the invariant. When `cur` is `None`, the suffix is empty, so `prev` heads the whole list reversed. ∎ Each node is visited once: `O(n)` time, `O(1)` extra space.

## Dummy and sentinel nodes

Deleting "the node after `prev`" works for every node except the first, which has no predecessor; then the **head** itself must change. Code that builds a list has the same problem: the first node is attached differently from the rest. The standard fix is a **dummy node** (also called a **sentinel**): an extra node placed before the real head, holding no real value. Now every real node has a predecessor, and the head is simply `dummy.next` at the end.

```python
def remove_all(head, val):
    dummy = ListNode(0, head)       # dummy.next is the real head
    prev = dummy
    while prev.next is not None:
        if prev.next.val == val:
            prev.next = prev.next.next      # delete; prev stays, to test the new next
        else:
            prev = prev.next                # keep; advance
    return dummy.next                       # may differ from the old head
```

```text
dummy -> 6 -> 1 -> 6 -> 2 -> None
prev -> node 0
```

Removing every 6 from `6 → 1 → 6 → 2`. With the dummy in front, deleting the first node is the same `prev.next = prev.next.next` as deleting any other. Worked example 2 traces it.

Without the dummy you need a separate loop that strips matching nodes from the front, then the general loop, and an `if head is None` check in between. Each special case is a place for a bug. The dummy costs one node and removes all of them.

### Two sentinels for a doubly linked list

A doubly linked list with a sentinel at **each** end (`head` before the first real node, `tail` after the last) never has a `None` neighbour for a real node. Inserting between two nodes and removing a node are then the same four or two assignments everywhere:

```python
# remove node (not a sentinel) from a doubly linked list: O(1)
node.prev.next = node.next
node.next.prev = node.prev
```

This is the operation singly linked lists cannot do in `O(1)`, and it is why doubly linked lists with sentinels appear inside LRU caches ([Designing Data Structures](https://sanoy24.github.io/dsa-academy-site/data-structure-design/index.md)): a hash map finds the node in `O(1)`, and the list unlinks it and moves it to the front in `O(1)`.

## Interview techniques: two pointers, merging and recursion

### Two pointers with a gap

You cannot index from the end of a singly linked list, but you can move a `lead` pointer `n` steps ahead and then move `lead` and `trail` together. When `lead` reaches the last node, `trail` is `n` nodes behind it. This finds the `n`-th node from the end in **one pass** (worked example 4). Moving one pointer twice as fast as the other finds the middle and detects cycles; that family has its own chapter, [Fast and Slow Pointers](https://sanoy24.github.io/dsa-academy-site/fast-slow-pointers/index.md).

### Merging with a dummy tail

To merge two sorted lists, keep a `tail` pointer to the last node of the output (starting at a dummy) and repeatedly attach the smaller of the two front nodes. No nodes are created: the existing nodes are relinked. This is the merge step of [Merge Sort](https://sanoy24.github.io/dsa-academy-site/merge-sort/index.md), which is the best sort for linked lists because it never needs random access.

### Recursion on lists

A list is either empty or a node followed by a smaller list, so many list functions have short recursive forms. Reversal: reverse the rest, then hook the current node onto the end of the reversed rest.

```python
def reverse_rec(head):
    if head is None or head.next is None:
        return head                    # 0 or 1 node: already reversed
    new_head = reverse_rec(head.next)  # reverse everything after head
    head.next.next = head              # the old second node now points back at head
    head.next = None                   # head is now the last node
    return new_head
```

It is elegant and uses `O(n)` call-stack space ([Space Complexity](https://sanoy24.github.io/dsa-academy-site/space-complexity/index.md)). Python's default recursion limit is about 1,000 frames, so `reverse_rec` raises `RecursionError` on a list of a few thousand nodes. In Python, prefer the iterative form for anything long.

## Linked lists in Python

Python has no built-in linked list type that you can manipulate node by node. You write the node class yourself, as interview problems do (LeetCode's `ListNode` is the `val`/`next` class above). Two practical points:

- **`__slots__`** fixes the attributes of a class and stores them in the object itself instead of a per-object dict. Measured on CPython 3.13, a million nodes take **48 MB** with `__slots__ = ("val", "next")` and **88 MB** without it. Use it for any node class you create in large numbers.
- **`collections.deque`** is what to use when you need fast operations at both ends in real code. Internally it is a doubly linked list of blocks of 64 slots, which gives `O(1)` `append`, `appendleft`, `pop` and `popleft` with far less overhead than one node per element ([Queues and Deques](https://sanoy24.github.io/dsa-academy-site/queues-and-deques/index.md)).

**Use `is None`, not `== None` or truthiness, when it matters.** `while cur:` works for nodes (an ordinary object is truthy), and you will see it in many solutions. But a node class that defines `__len__` or `__bool__` would change its meaning, and `is None` states exactly what you are testing. Compare nodes with `is` too: two different nodes with equal values are not the same node.

## Strengths, weaknesses, alternatives and real uses

| Strengths | Weaknesses |
| --- | --- |
| `O(1)` insert and delete at the head, and after (or, doubly, at) a node you hold | `O(n)` access by position; no binary search |
| Never shifts or copies elements; no resize spikes | One or two extra references per element, plus an object header per node |
| References to nodes stay valid while the list changes around them | Scattered nodes are slow to traverse on real hardware |
| Lists can be split and spliced in `O(1)` by relinking | Easy to corrupt: one wrong assignment loses data or creates a cycle |

**Use a linked list** when you hold references to nodes and need to remove or move them in `O(1)` (an LRU cache, an ordered dict, a scheduler's run queue), when you splice whole sequences together, or as the building block of other structures (the chains of a hash table, adjacency lists, free lists in a memory allocator, the Linux kernel's `list_head`). **Use an array or a deque instead** for almost everything else: indexing, scanning, sorting, appending, and both-ends queues.

| If you need… | Use |
| --- | --- |
| fast ends only (a queue, a stack, a deque) | `collections.deque` or a `list` |
| `O(1)` find *and* `O(1)` remove or move by key | a hash map to doubly linked nodes (LRU) |
| sorted order with fast insertion | a balanced search tree or a skip list |
| indexing and scanning | an array (`list`) |

## Theory versus practice: why arrays usually win anyway

*Advanced/Optional*

Traversing a linked list and an array are both `Θ(n)`. Measured on CPython 3.13 with a million integers: iterating a `list` took 0.090 s; walking a linked list of `__slots__` nodes took 0.115 s when the nodes had been allocated in order, and **0.95 s** when the same nodes were linked in a shuffled order. Same nodes, same number of steps, eight times slower.

The difference is the memory system ([Arrays](https://sanoy24.github.io/dsa-academy-site/arrays/index.md), Advanced section). Nodes allocated one after another tend to sit next to each other, so the hardware's caches and prefetchers still help. Once the links jump around memory, nearly every step waits for main memory. Long-lived linked lists in real programs, with insertions and deletions scattered over time, drift toward the slow case.

Where the Big-O differs, the linked list does win. Inserting `10⁵` values at the front took 5.3 s with `list.insert(0, x)` (each insertion shifts everything) against 0.21 s for a hand-written linked list, and **0.018 s** for `deque.appendleft`, which has the linked list's `O(1)` without a Python object per element. The lesson: choose by Big-O first, then let constant factors decide between structures with the same Big-O, and in Python reach for the C-implemented structure that already has the shape you need.

## See it

*Interactive figure on the page: Pointer surgery one assignment at a time. In *Reverse*, say which arrow changes before pressing *Next step*; then try *Remove*, where the dummy node takes the special case away.*

```text
1 -> 2 -> 3 -> 4 -> None
head -> node 0
```

A singly linked list `1 → 2 → 3 → 4`.

```text
2 -> 1 -> 3 -> 4 -> None
prev -> node 1
cur -> node 2
```

Reversal midway. The reversed prefix is `2 → 1 → None` (headed by `prev`); `cur` heads the untouched suffix `3 → 4`. Read the first two nodes as pointing *left*: `2.next` is 1 and `1.next` is `None`. Each step moves one node from the suffix to the front of the prefix.

```text
head <-> A <-> B <-> C <-> tail <-> None
sentinel -> node 0
sentinel  -> node 4
```

A doubly linked list with two sentinels. Every real node has a real `prev` and `next`, so insertion and removal never test for `None`.

## The code

### Listing 1: A singly linked list with head, tail and size

```python
class Node:
    __slots__ = ("val", "next")

    def __init__(self, val, next=None):
        self.val = val
        self.next = next

class LinkedList:
    def __init__(self):
        self.head = None
        self.tail = None
        self.size = 0

    def push_front(self, val):
        self.head = Node(val, self.head)
        if self.tail is None:            # the list was empty
            self.tail = self.head
        self.size += 1

    def push_back(self, val):
        node = Node(val)
        if self.tail is None:
            self.head = self.tail = node
        else:
            self.tail.next = node
            self.tail = node
        self.size += 1

    def pop_front(self):
        if self.head is None:
            raise IndexError("pop from empty list")
        node = self.head
        self.head = node.next
        if self.head is None:            # removed the only node
            self.tail = None
        self.size -= 1
        return node.val

    def insert_after(self, node, val):
        new = Node(val, node.next)       # 1. new points at the rest
        node.next = new                  # 2. node points at new
        if node is self.tail:
            self.tail = new
        self.size += 1
        return new

    def get(self, i):
        if not 0 <= i < self.size:
            raise IndexError(i)
        cur = self.head
        for _ in range(i):               # walk i links
            cur = cur.next
        return cur.val

    def __iter__(self):
        cur = self.head
        while cur is not None:
            yield cur.val
            cur = cur.next

lst = LinkedList()
for x in [2, 3]:
    lst.push_back(x)
lst.push_front(1)
lst.insert_after(lst.tail, 4)
print(list(lst), lst.size, lst.get(2))   # [1, 2, 3, 4] 4 3
print(lst.pop_front(), list(lst))        # 1 [2, 3, 4]
```

- Lines 1–6: A node holds a value and a reference. `__slots__` stores the two fields inside the object, without a per-object dict: 48 bytes per node instead of 88 (measured, CPython 3.13).
- Lines 8–12: The list object keeps three things: `head` for `O(1)` access to the front, `tail` for `O(1)` appends, and `size` so that `len` is `O(1)`. Every method must keep all three correct.
- Lines 14–18: `Node(val, self.head)` makes the new node point at the old head, then `self.head` is moved to it: the right order, because the right-hand side is evaluated before the assignment. If the list was empty, the new node is also the tail.
- Lines 20–27: Appending links the old tail to the new node and moves `tail`. Without a tail reference this would be a walk to the end, `O(n)`. The empty case must set both `head` and `tail`.
- Lines 29–37: Removing the head is `O(1)`. If that was the only node, `tail` must be cleared too; forgetting this leaves `tail` pointing at a removed node, and the next `push_back` attaches to a node no longer in the list.
- Lines 39–45: Insertion after a node you already hold: two assignments, in the forced order. If `node` was the tail, the new node becomes the tail.
- Lines 47–53: `get(i)` walks `i` links: `O(i)`. This is the price of giving up the array's address formula.
- Lines 55–59: A generator that walks the list, so `list(lst)` and `for x in lst` work. The cursor `cur` moves; `self.head` does not.

### Listing 2: Pointer surgery: remove, reverse and merge

```python
class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

def build(vals):                       # helper: [1, 2] -> 1 -> 2 -> None
    dummy = tail = ListNode()
    for v in vals:
        tail.next = ListNode(v)
        tail = tail.next
    return dummy.next

def to_list(head):                     # helper: 1 -> 2 -> None -> [1, 2]
    out = []
    while head is not None:
        out.append(head.val)
        head = head.next
    return out

def remove_all(head, val):
    dummy = ListNode(0, head)
    prev = dummy
    while prev.next is not None:
        if prev.next.val == val:
            prev.next = prev.next.next
        else:
            prev = prev.next
    return dummy.next

def reverse(head):
    prev, cur = None, head
    while cur is not None:
        nxt = cur.next
        cur.next = prev
        prev = cur
        cur = nxt
    return prev

def merge(a, b):
    """Merge two sorted lists by relinking their nodes."""
    dummy = tail = ListNode()
    while a is not None and b is not None:
        if a.val <= b.val:
            tail.next, a = a, a.next
        else:
            tail.next, b = b, b.next
        tail = tail.next
    tail.next = a if a is not None else b     # attach whatever is left
    return dummy.next

print(to_list(remove_all(build([6, 1, 6, 2]), 6)))   # [1, 2]
print(to_list(reverse(build([1, 2, 3]))))            # [3, 2, 1]
print(to_list(merge(build([1, 4]), build([2, 3, 5]))))  # [1, 2, 3, 4, 5]
```

- Lines 1–18: The interview-style node (as on LeetCode) and two helpers that convert from and to Python lists, used by the tests. `build` itself uses a dummy and a tail pointer, so the first node is attached like every other.
- Lines 20–28: Delete-by-value with a dummy. `prev` always points to a node that is kept; we test its **successor**. After a deletion `prev` does not move, because the new successor has not been tested yet (two 6s in a row would otherwise leave the second). Returning `dummy.next` handles a deleted head.
- Lines 30–37: Iterative reversal with the save-flip-advance order. The invariant (see "Pointer surgery") proves `prev` ends as the head of the reversed list.
- Lines 39–48: Merge: `tail` is the last node of the output. The tuple assignment `tail.next, a = a, a.next` evaluates the right side first (the current `a` and its successor), then assigns: attach `a`, advance `a`. `<=` takes from `a` on ties, so the merge is **stable**: equal values keep their original order, which merge sort relies on.
- Lines 49–50: When one list runs out, the rest of the other is already sorted and already linked: attach it in one assignment. `O(m + n)` time, `O(1)` extra space.

### Listing 3: A doubly linked list with two sentinels

```python
class DNode:
    __slots__ = ("val", "prev", "next")

    def __init__(self, val=None):
        self.val = val
        self.prev = None
        self.next = None

class DoublyLinkedList:
    def __init__(self):
        self.head = DNode()              # sentinel before the first real node
        self.tail = DNode()              # sentinel after the last real node
        self.head.next = self.tail
        self.tail.prev = self.head
        self.size = 0

    def _link_between(self, node, left, right):
        node.prev = left
        node.next = right
        left.next = node
        right.prev = node
        self.size += 1
        return node

    def push_front(self, val):
        return self._link_between(DNode(val), self.head, self.head.next)

    def push_back(self, val):
        return self._link_between(DNode(val), self.tail.prev, self.tail)

    def remove(self, node):
        """Unlink a real node in O(1). Returns its value."""
        node.prev.next = node.next
        node.next.prev = node.prev
        node.prev = node.next = None     # drop stale links
        self.size -= 1
        return node.val

    def pop_back(self):
        if self.size == 0:
            raise IndexError("pop from empty list")
        return self.remove(self.tail.prev)

    def move_to_front(self, node):
        self.remove(node)
        self._link_between(node, self.head, self.head.next)

    def __iter__(self):
        cur = self.head.next
        while cur is not self.tail:
            yield cur.val
            cur = cur.next

d = DoublyLinkedList()
a = d.push_back("a")
b = d.push_back("b")
c = d.push_back("c")
d.move_to_front(c)
print(list(d))                  # ['c', 'a', 'b']
d.remove(a)
print(list(d), d.pop_back())    # ['c', 'b'] b
print(list(d), d.size)          # ['c'] 1
```

- Lines 9–15: Two sentinels linked to each other make the empty list. Real nodes always live strictly between them, so every real node has a real `prev` and a real `next`. Sentinels hold no value and are never removed.
- Lines 17–23: The only insertion routine. The new node is linked first (it references both neighbours), then the neighbours are redirected to it. No `if` for an empty list or for the ends: the sentinels make every position look like the middle.
- Lines 25–29: `push_front` inserts between the head sentinel and the first real node; `push_back` between the last real node and the tail sentinel. Both return the node, so the caller can hold it and remove it later in `O(1)`.
- Lines 31–37: Removal is two assignments: each neighbour skips over the node. Clearing the node's own links is not needed for correctness, but it makes accidental use of a removed node fail fast instead of quietly walking into the list.
- Lines 39–46: `pop_back` removes the node before the tail sentinel: `O(1)`, which a singly linked list cannot do. `move_to_front` is remove plus insert, the core of an LRU cache.
- Lines 48–52: Iteration stops at the tail **sentinel**, not at `None`. Using `is` matters here: compare node identity, not values.

## What it costs

| Operation | Best | Average | Worst | Space | Why |
| --- | --- | --- | --- | --- | --- |
| Access position `i` | `O(1)` (`i = 0`) | `Θ(n)` | `O(n)` | `O(1)` | Walk `i` links from the head; for a uniformly random `i`, `n/2` on average. |
| Search by value | `O(1)` | – | `O(n)` | `O(1)` | Scan from the head. Sorting does not help: binary search needs `O(1)` access to the middle. |
| Insert or delete at the head | – | – | `O(1)` | `O(1)` | Redirect `head`; nothing else changes. |
| Append at the tail | – | – | `O(1)` with a tail reference, `O(n)` without | `O(1)` | Link the old tail to the new node. Without `tail`, finding the end is a walk. |
| Delete the tail | – | – | singly `O(n)`, doubly `O(1)` | `O(1)` | The new tail is the predecessor: `tail.prev` in a doubly list, a walk in a singly list. |
| Insert after a held node | – | – | `O(1)` | `O(1)` | Two assignments: `new.next = node.next`, then `node.next = new`. |
| Delete a held node | – | – | singly `O(n)`, doubly `O(1)` | `O(1)` | The predecessor's link must change; doubly lists store it in `node.prev`. |
| Reverse (iterative / recursive) | – | – | `O(n)` | `O(1)` / `O(n)` stack | Each node's link is flipped once. The recursion is `n` frames deep. |
| Merge two sorted lists | – | – | `O(m + n)` | `O(1)` | Each step attaches one node to the output; nodes are relinked, not copied. |
| `n`-th from the end (gap pointers) | – | – | `O(L)`, one pass | `O(1)` | `lead` walks the whole list of length `L` once; `trail` follows `n` behind. |
| Memory per element | – | – | `Θ(1)`, but large | – | Each node is an object with a header plus one (singly) or two (doubly) references: 48 bytes per `__slots__` node in CPython versus 8 bytes per list slot. |

`n` is the number of nodes. "Held node" means a reference you already have. All the `O(1)` claims assume that; the walk to find a position is a separate `O(i)` cost.

## Worked examples

### Insert after a node, and the wrong order

The list is `1 → 2 → 3` and `node` refers to the node holding 1. Insert 9 after it. Trace the correct two assignments, then trace the reversed order and say exactly what goes wrong.

**Step 1.** **Start.** `node` is the first node; `node.next` is the node holding 2.

```text
1 -> 2 -> 3 -> None
node -> node 0
```

**Step 2.** **`new = ListNode(9)`; `new.next = node.next`.** The new node now points at 2. The list itself is unchanged; 9 is not yet reachable from the head, but it already holds a reference to the rest.

```text
9 -> 2 -> 3 -> None
new -> node 0
```

**Step 3.** **`node.next = new`.** Now `1 → 9 → 2 → 3`. Two assignments, `O(1)`, and nothing was lost because the reference to 2 was copied into `new.next` before `node.next` was overwritten.

```text
1 -> 9 -> 2 -> 3 -> None
node -> node 0
new -> node 1
```

**Step 4.** **The wrong order.** Start again from `1 → 2 → 3`. `node.next = new` first: `1 → 9`, and the only reference to the node holding 2 is gone. Then `new.next = node.next` reads `node.next`, which is now `new` itself, so `9.next = 9`: a one-node cycle. The list is `1 → 9 → 9 → 9 → …`, and nodes 2 and 3 are unreachable and will be freed.

```text
1 -> 9 -> 9 -> … -> None
node -> node 0
```

**Step 5.** **The rule.** Before overwriting a reference, ask: "is this the only way to reach something I still need?" If yes, save it first. For insertion, the new node grabs the rest of the list before the old node lets go.

**Takeaway:** Pointer surgery is ordering. Link the new node to the rest first, then redirect the old node. Drawing boxes and arrows catches the wrong order immediately.

### Removing every match, including the head, with a dummy

Trace `remove_all(head, 6)` from listing 2 on `6 → 6 → 1 → 6 → 2`. Show why `prev` must not advance after a deletion, and why the function returns `dummy.next` rather than `head`.

**Step 1.** **Start.** `dummy → 6 → 6 → 1 → 6 → 2`, `prev = dummy`. The first real node now has a predecessor like every other.

```text
dummy -> 6 -> 6 -> 1 -> 6 -> 2 -> None
prev -> node 0
```

**Step 2.** **`prev.next.val` is 6:** delete it with `prev.next = prev.next.next`. `prev` stays on the dummy, because its new successor (the second 6) has not been tested. If `prev` advanced here, it would step onto the second 6 and never test it.

```text
dummy -> 6 -> 1 -> 6 -> 2 -> None
prev -> node 0
```

**Step 3.** **6 again:** delete. Now `dummy → 1 → 6 → 2`. **1 is kept:** `prev` advances to it.

```text
dummy -> 1 -> 6 -> 2 -> None
prev -> node 1
```

**Step 4.** **6:** delete, `prev` stays on 1. **2 is kept:** `prev` advances to 2. `prev.next` is `None`: stop.

```text
dummy -> 1 -> 2 -> None
prev -> node 2
```

**Step 5.** **Return `dummy.next`**, the node holding 1. The caller's old `head` still refers to the first 6, which has been unlinked: returning `head` would return a removed node. **Invariant:** every node strictly before `prev.next` is kept and differs from 6; each step either deletes the tested node or adds it to that kept prefix. **Cost:** each step deletes a node or advances `prev`, so at most `n` steps: `O(n)` time, `O(1)` space.

**Takeaway:** A dummy node turns "delete the head" into an ordinary deletion. Test the successor, advance only when you keep it, and return `dummy.next`.

### Reversing a list, one link at a time

Trace the iterative `reverse` on `1 → 2 → 3 → None`, showing `prev`, `cur` and `nxt` after each iteration, and check the invariant at each step.

**Step 1.** **Start.** `prev = None`, `cur = 1`. Reversed prefix: empty. Untouched suffix: `1 → 2 → 3`.

```text
1 -> 2 -> 3 -> None
cur -> node 0
```

**Step 2.** **Iteration 1.** `nxt = 2` (saved). `1.next = None` (flipped). `prev = 1`, `cur = 2`. Reversed prefix `1 → None`; suffix `2 → 3`. The invariant holds: the prefix is the nodes before `cur`, reversed.

```text
1 -> 2 -> 3 -> None
prev -> node 0
cur -> node 1
```

**Step 3.** **Iteration 2.** `nxt = 3`. `2.next = 1`. `prev = 2`, `cur = 3`. Prefix `2 → 1 → None`; suffix `3`.

```text
2 -> 1 -> 3 -> None
prev -> node 0
cur -> node 2
```

**Step 4.** **Iteration 3.** `nxt = None`. `3.next = 2`. `prev = 3`, `cur = None`. Prefix `3 → 2 → 1 → None`; suffix empty. The loop ends and `prev` is returned.

```text
3 -> 2 -> 1 -> None
prev -> node 0
```

**Step 5.** **What breaks without `nxt`.** If you write `cur.next = prev` and then `cur = cur.next`, the second line reads the link you just flipped, so `cur` moves *backwards* to `prev`. On the first iteration that is `None`: the loop ends having reversed one node and lost the rest. **Edge cases:** an empty list returns `None` (the loop never runs); a single node returns itself with `next = None`.

**Takeaway:** Reversal is "save, flip, advance". The invariant, a reversed prefix plus an untouched suffix, tells you what each variable means at every moment.

### Remove the n-th node from the end in one pass

Remove the `n`-th node from the end of a list and return the head. For `1 → 2 → 3 → 4 → 5` and `n = 2`, remove 4. Do it in a single pass, and handle removing the head (`n` equal to the length).

**Step 1.** **Two-pass baseline.** Count the length `L` in one pass; the target is at index `L − n`, so walk to index `L − n − 1` and delete its successor. `O(L)` time, correct, but two passes. With a dummy, "index `−1`" is the dummy, which handles `n = L`.

**Step 2.** **One pass: a gap of `n`.** Put `lead` and `trail` on a dummy before the head. Move `lead` forward `n` times. Now `lead` is `n` nodes ahead of `trail`. For `n = 2`: `lead` is on 2, `trail` on the dummy.

```text
dummy -> 1 -> 2 -> 3 -> 4 -> 5 -> None
trail -> node 0
lead -> node 2
```

**Step 3.** **Move both** until `lead.next` is `None`: `lead` 3, 4, 5 and `trail` 1, 2, 3. `lead` is on the last node; `trail` is on 3, the node **before** the target.

```text
dummy -> 1 -> 2 -> 3 -> 4 -> 5 -> None
trail -> node 3
lead -> node 5
```

**Step 4.** **Delete** with `trail.next = trail.next.next`: `1 → 2 → 3 → 5`. Return `dummy.next`.

```text
dummy -> 1 -> 2 -> 3 -> 5 -> None
trail -> node 3
```

**Step 5.** **Why `trail` lands right.** The gap is `n` links and never changes. When `lead` is on the last node (position `L`, counting the dummy as 0), `trail` is at position `L − n`, the predecessor of the node at position `L − n + 1`, which is the `n`-th from the end. **Removing the head:** `n = L = 5` sends `lead` to 5 immediately; the loop does not run; `trail` is the dummy, and `dummy.next = 2`. Without the dummy this case needs special code.

**Takeaway:** To measure from the end of a singly linked list, lay down a gap at the start and move both ends together. Start both on a dummy so that the head can be removed like any node.

## Mistakes and edge cases

### Overwriting a link before saving it

`node.next = new` before `new.next = node.next` loses the rest of the list and creates a self-loop. `cur.next = prev` before saving `cur.next` loses the way forward during reversal. Save first, then overwrite.

### Dereferencing `None`

`cur.next.val` crashes when `cur.next` is `None`; `fast.next.next` crashes when `fast` is `None`. Before each `.next`, ask which reference could be `None` here, and test it first: `while cur is not None and cur.next is not None`. `and` stops at the first false operand, so the second test is only evaluated when the first passed.

### Forgetting to update `head`, `tail` or `size`

Deleting the first node must move `head`; deleting the only node must clear `tail`; every insert and delete must change `size`. A stale `tail` is the classic one: the next append attaches to a node that is no longer in the list, and the new value silently disappears.

### Advancing after a deletion

In delete-by-value loops, after `prev.next = prev.next.next` the new `prev.next` has not been tested. Advancing anyway skips it, so two adjacent matches leave the second one in the list.

### "Linked lists are faster than arrays for insertion"

Only at the head, at the tail with a tail pointer, or after a node you already hold. Inserting at position `i` starts with an `O(i)` walk. And on real hardware, scattered nodes are slow even where the Big-O is equal (Advanced section).

### Empty, one node, two nodes, and the head itself

Test every list function on `None`, a single node, two nodes, and a case where the head is the node to change (deleted, moved or reversed). Most bugs appear in exactly these cases. A dummy node removes many of them.

### Recursion depth

Recursive list functions use one stack frame per node. Python stops at about 1,000 frames by default, so `reverse_rec` on a 5,000-node list raises `RecursionError`. Mention it, and write the iterative version when lists can be long.

### Creating a cycle by accident

A forgotten `node.next = None` (for example on the node that becomes the new tail after reversing or splitting) leaves an old link in place, which can point back into the list. Any traversal then runs forever. After surgery, make sure the last node's `next` is `None`.

### Coding before drawing

Interviewers expect you to draw the nodes and arrows, then write the assignments in order, then trace a small case aloud (including the empty list). Candidates who code pointer surgery straight from memory make ordering errors they cannot debug without a drawing.

## Summary

- A **linked list** is a chain of nodes, each holding a value and a reference to the next; the list is its **head** (`None` when empty). Nodes can be anywhere in memory.
- You reach a node only by following links: position `i` costs `O(i)`, search `O(n)`, no binary search.
- **`O(1)` operations:** insert or delete at the head; append with a **tail** reference; insert after a held node. Deleting a held node or the tail needs the predecessor: `O(n)` singly, `O(1)` doubly.
- **Pointer surgery rule:** save any reference you still need before overwriting it. Insert: `new.next = node.next`, then `node.next = new`. Reverse: save, flip, advance.
- A **dummy node** before the head makes the head an ordinary node; return `dummy.next`. **Two sentinels** make every doubly linked insert and remove free of `None` checks.
- **Techniques:** gap pointers (`n`-th from the end, one pass), merge with a dummy tail, fast/slow pointers for the middle, iterative reversal (recursion costs `O(n)` stack).
- Keep `head`, `tail` and `size` consistent on every change; test empty, one node, two nodes, and changes at the head.
- In Python, use `__slots__` for node classes and `collections.deque` for real queues. Arrays usually beat linked lists in practice because of locality; linked lists win where you hold nodes and need `O(1)` unlink or splice (LRU caches). [Advanced]

### Templates

#### Traverse

```python
cur = head
while cur is not None:
    visit(cur.val)
    cur = cur.next
```

#### Delete with a dummy

```python
dummy = ListNode(0, head)
prev = dummy
while prev.next is not None:
    if should_delete(prev.next):
        prev.next = prev.next.next
    else:
        prev = prev.next
return dummy.next
```

#### Reverse in place

```python
prev, cur = None, head
while cur is not None:
    nxt = cur.next
    cur.next = prev
    prev, cur = cur, nxt
return prev
```

#### Build output with a dummy tail

```python
dummy = tail = ListNode()
for node_or_value in source:
    tail.next = make_or_take(node_or_value)
    tail = tail.next
tail.next = None
return dummy.next
```

#### Gap pointers (n-th from the end)

```python
lead = trail = dummy
for _ in range(n):
    lead = lead.next
while lead.next is not None:
    lead, trail = lead.next, trail.next
# trail is the predecessor of the n-th node from the end
```

## Practice problems

### Binary number in a linked list

- Level: beginner
- Patterns: Linked-list surgery
- On the page: https://sanoy24.github.io/dsa-academy-site/linked-lists/#pr-linked-lists-binary-to-int

Each node of a non-empty list holds a 0 or a 1, and the list read from head to tail is a binary number, most significant bit first. Return its value as an integer.

The code defines `ListNode` and two test helpers: `build([1, 0, 1])` makes the list `1 → 0 → 1`, and `to_list(head)` turns a list back into a Python list.

#### Examples

```text
head = 1 → 0 → 1
=> 5

head = 0
=> 0

head = 1 → 1 → 0 → 0
=> 12
```

#### Constraints

- `1 ≤ n ≤ 30`
- each value is 0 or 1

#### Hints

1. You meet the most significant bit first, before you know how many bits there are. How does a number change when you append a digit on the right?
2. In decimal, appending digit `d` to `x` gives `10x + d`. In binary?
3. Start at 0; for each node, `value = 2 * value + node.val`.

#### Brute force

Collect the bits into a string and let int(s, 2) convert it.

```python
class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

def build(vals):
    dummy = tail = ListNode()
    for v in vals:
        tail.next = ListNode(v)
        tail = tail.next
    return dummy.next

def binary_to_int(head):
    bits = []
    while head is not None:
        bits.append(str(head.val))
        head = head.next
    return int("".join(bits), 2)
```

Time: `O(n)`. Space: `O(n)`.

#### Optimized solution

Horner's rule: value = 2 × value + bit, one node at a time.

```python
class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

def build(vals):
    dummy = tail = ListNode()
    for v in vals:
        tail.next = ListNode(v)
        tail = tail.next
    return dummy.next

def binary_to_int(head):
    value = 0
    cur = head
    while cur is not None:
        value = 2 * value + cur.val
        cur = cur.next
    return value
```

Time: `O(n)`. Space: `O(1)`.

#### Why it works

**Invariant:** after reading the first `k` nodes, `value` is the number written by those `k` bits. Initially `k = 0` and the value is 0. Appending a bit `b` on the right of a binary number `x` shifts every existing bit one place left (multiplying by 2) and adds `b`: `2x + b`. So the update keeps the invariant, and after the last node `value` is the whole number. ∎ One pass, `O(1)` extra space; the string version stores all `n` bits.

### Merge two sorted lists

- Level: easy
- Patterns: Linked-list surgery, Two pointers
- On the page: https://sanoy24.github.io/dsa-academy-site/linked-lists/#pr-linked-lists-merge-two-sorted

Merge two sorted linked lists into one sorted list by **relinking** their nodes, and return its head. Do not create new nodes for the values.

#### Examples

```text
a = 1 → 2 → 4, b = 1 → 3 → 4
=> 1 → 1 → 2 → 3 → 4 → 4

a = None, b = None
=> None

a = None, b = 0
=> 0
```

#### Constraints

- `0 ≤ m, n ≤ 50`
- both lists are sorted in non-decreasing order

#### Hints

1. Which node comes first in the output? It must be the head of `a` or the head of `b`.
2. The first node is a special case: there is no output list yet to attach it to. How can you avoid that case?
3. Start the output at a dummy node with a `tail` pointer; attach the smaller front node each time, then attach the leftover list in one step.

#### Brute force

Collect every value, sort, and build a new list. Correct, but it creates new nodes and sorts what was already sorted.

```python
class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

def build(vals):
    dummy = tail = ListNode()
    for v in vals:
        tail.next = ListNode(v)
        tail = tail.next
    return dummy.next

def to_list(head):
    out = []
    while head is not None:
        out.append(head.val)
        head = head.next
    return out

def merge_two(a, b):
    return build(sorted(to_list(a) + to_list(b)))
```

Time: `O((m + n) log(m + n))`. Space: `O(m + n)`.

#### Optimized solution

Dummy head and a tail pointer; repeatedly attach the smaller front node.

```python
class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

def build(vals):
    dummy = tail = ListNode()
    for v in vals:
        tail.next = ListNode(v)
        tail = tail.next
    return dummy.next

def to_list(head):
    out = []
    while head is not None:
        out.append(head.val)
        head = head.next
    return out

def merge_two(a, b):
    dummy = ListNode()
    tail = dummy
    while a is not None and b is not None:
        if a.val <= b.val:
            tail.next = a
            a = a.next
        else:
            tail.next = b
            b = b.next
        tail = tail.next
    tail.next = a if a is not None else b
    return dummy.next
```

Time: `O(m + n)`. Space: `O(1)`.

#### Why it works

**Invariant:** the output `dummy.next … tail` holds, in sorted order, every node already removed from the fronts of `a` and `b`, and each of those is `≤` every node still in `a` and `b`. Each step takes the smaller of the two fronts; since both lists are sorted, that front is the smallest remaining node overall, so appending it keeps the output sorted and the invariant true. When one list is empty, the other is sorted and all its nodes are `≥` the output's, so attaching it whole finishes the merge. ∎

Each iteration attaches one node: at most `m + n` iterations, no new nodes, `O(1)` extra space. Taking from `a` on ties makes the merge stable.

### Add two numbers stored as lists

- Level: medium
- Patterns: Linked-list surgery
- On the page: https://sanoy24.github.io/dsa-academy-site/linked-lists/#pr-linked-lists-add-two-numbers

Two non-negative integers are stored as linked lists of digits in **reverse** order: the head is the ones digit. `342` is `2 → 4 → 3`. Return their sum as a list in the same format.

#### Examples

```text
a = 2 → 4 → 3, b = 5 → 6 → 4
=> 7 → 0 → 8

a = 0, b = 0
=> 0

a = 9 → 9 → 9, b = 1
=> 0 → 0 → 0 → 1
```

- 342 + 465 = 807.
- 999 + 1 = 1000: the final carry adds a node.

#### Constraints

- each list has `1` to `100` nodes
- digits 0–9; no leading zeros except the number 0 itself

#### Hints

1. Why is reverse order convenient? Think about how you add numbers on paper.
2. Add digit by digit from the ones place, keeping a carry of 0 or 1.
3. Continue while either list has digits **or** the carry is 1; treat a missing digit as 0. Build the output with a dummy and a tail.

#### Brute force

Convert both lists to Python ints, add, convert back. Works in Python only because its integers have no size limit; a 100-digit number overflows a 64-bit integer in most languages.

```python
class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

def build(vals):
    dummy = tail = ListNode()
    for v in vals:
        tail.next = ListNode(v)
        tail = tail.next
    return dummy.next

def to_list(head):
    out = []
    while head is not None:
        out.append(head.val)
        head = head.next
    return out

def add_two(a, b):
    def to_int(head):
        digits = to_list(head)
        return int("".join(str(d) for d in reversed(digits)))
    total = to_int(a) + to_int(b)
    return build([int(d) for d in reversed(str(total))])
```

Time: `O(n²)` in the worst case for the conversions of `n`-digit numbers, `O(n)` for small ones. Space: `O(n)`.

#### Optimized solution

Schoolbook addition: walk both lists together with a carry, one output node per digit.

```python
class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

def build(vals):
    dummy = tail = ListNode()
    for v in vals:
        tail.next = ListNode(v)
        tail = tail.next
    return dummy.next

def to_list(head):
    out = []
    while head is not None:
        out.append(head.val)
        head = head.next
    return out

def add_two(a, b):
    dummy = ListNode()
    tail = dummy
    carry = 0
    while a is not None or b is not None or carry:
        total = carry
        if a is not None:
            total += a.val
            a = a.next
        if b is not None:
            total += b.val
            b = b.next
        carry, digit = divmod(total, 10)
        tail.next = ListNode(digit)
        tail = tail.next
    return dummy.next
```

Time: `O(max(m, n))`. Space: `O(max(m, n))` for the output.

#### Why it works

This is the paper algorithm. **Invariant:** after processing `k` digit positions, the output holds the lowest `k` digits of the sum and `carry` is the amount (0 or 1) carried into position `k`. At position `k` the column sum is at most `9 + 9 + 1 = 19`, so `divmod(total, 10)` gives a digit 0–9 and a carry 0 or 1. The loop continues while any input digits or a carry remain, so the final carry becomes a last node (999 + 1). ∎

Each position costs `O(1)`; there are `max(m, n)` or `max(m, n) + 1` of them. The brute force relies on Python's arbitrary-size integers; converting a long decimal string to an int is itself more than linear in CPython, and in a fixed-width language it simply overflows.

### Reverse nodes in groups of k

- Level: hard
- Patterns: Linked-list surgery
- On the page: https://sanoy24.github.io/dsa-academy-site/linked-lists/#pr-linked-lists-reverse-k-group

Reverse the nodes of the list `k` at a time and return the new head. If the number of remaining nodes at the end is less than `k`, leave them as they are. Change links only, not values, and use `O(1)` extra space.

#### Examples

```text
head = 1 → 2 → 3 → 4 → 5, k = 2
=> 2 → 1 → 4 → 3 → 5

head = 1 → 2 → 3 → 4 → 5, k = 3
=> 3 → 2 → 1 → 4 → 5

head = 1 → 2, k = 1
=> 1 → 2
```

#### Constraints

- `1 ≤ k ≤ n ≤ 5000`

#### Hints

1. Solve one group first: given the node before a group and the group's `k`-th node, reverse just those `k` nodes and reconnect both ends.
2. Before reversing a group, check that it has `k` nodes. If not, stop.
3. Keep `group_prev`, the node before the current group (start at a dummy). After reversing, the group's old first node is its new last node, and it becomes the next `group_prev`.

#### Brute force

Copy the values into a Python list, reverse each full chunk of k, and write the values back. O(n) extra space, and it changes values rather than links.

```python
class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

def build(vals):
    dummy = tail = ListNode()
    for v in vals:
        tail.next = ListNode(v)
        tail = tail.next
    return dummy.next

def to_list(head):
    out = []
    while head is not None:
        out.append(head.val)
        head = head.next
    return out

def reverse_k_group(head, k):
    vals = to_list(head)
    for start in range(0, len(vals) - k + 1, k):
        vals[start:start + k] = vals[start:start + k][::-1]
    cur = head
    for v in vals:
        cur.val = v
        cur = cur.next
    return head
```

Time: `O(n)`. Space: `O(n)`.

#### Optimized solution

For each full group: find its k-th node, reverse the group in place with its successor as the initial prev, then splice it in after group_prev.

```python
class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

def build(vals):
    dummy = tail = ListNode()
    for v in vals:
        tail.next = ListNode(v)
        tail = tail.next
    return dummy.next

def to_list(head):
    out = []
    while head is not None:
        out.append(head.val)
        head = head.next
    return out

def reverse_k_group(head, k):
    dummy = ListNode(0, head)
    group_prev = dummy
    while True:
        kth = group_prev                 # find the k-th node of this group
        for _ in range(k):
            kth = kth.next
            if kth is None:
                return dummy.next        # fewer than k left: done
        group_next = kth.next
        first = group_prev.next          # becomes the group's last node
        prev, cur = group_next, first    # reversed nodes point onward to group_next
        while cur is not group_next:
            nxt = cur.next
            cur.next = prev
            prev = cur
            cur = nxt
        group_prev.next = kth            # the old k-th node now leads the group
        group_prev = first
```

Time: `O(n)`. Space: `O(1)`.

#### Why it works

**One group.** The group is `first … kth`, preceded by `group_prev` and followed by `group_next`. Reversal starts with `prev = group_next` instead of `None`, so after flipping, `first.next` is `group_next`: the reversed group is already connected to the rest. The loop stops when `cur` reaches `group_next`. Then `group_prev.next = kth` connects the front. The group now reads `kth … first`, between the same neighbours.

**Invariant across groups:** `dummy … group_prev` is the final answer for every full group processed so far, and `group_prev.next` is the first unprocessed node. Each full group is reversed and spliced, and `group_prev` moves to `first`, its new last node. When fewer than `k` nodes remain, the search for `kth` hits `None` and returns them untouched. ∎

**Cost.** Each node is visited twice: once while searching for `kth` and once while being reversed. `O(n)` time, a constant number of references: `O(1)` extra space.

### Copy a list with random pointers

- Level: interview
- Patterns: Linked-list surgery, Hash map counting / lookup
- On the page: https://sanoy24.github.io/dsa-academy-site/linked-lists/#pr-linked-lists-copy-random-list

Each node has `val`, `next`, and `random`, which points to any node in the list or is `None`. Return a **deep copy**: new nodes only, with the same values, whose `next` and `random` links have the same shape as the original's. No pointer in the copy may refer to an original node.

Test helpers: `build_random(pairs)` builds a list from `[value, random_index]` pairs, and `describe(head)` turns a list back into such pairs. `nodes(head)` lists the node objects.

#### Examples

```text
pairs = [[7, None], [13, 0], [11, 4], [10, 2], [1, 0]]
=> a new list described by the same pairs

pairs = [[1, 1], [2, 1]]
=> [[1, 1], [2, 1]]

pairs = []
=> []
```

- Node 1's random is node 2; node 2's random is itself.

#### Constraints

- `0 ≤ n ≤ 1000`

#### Hints

1. Copying `next` links is easy. The difficulty is `random`: when you copy a node, the node its `random` points to may not have been copied yet.
2. Do it in two passes. What would you need to look up in the second pass?
3. First pass: create a copy of every node and store `original → copy` in a dict. Second pass: set `copy.next = map[orig.next]` and `copy.random = map[orig.random]`.

#### Brute force

Copy values and next links, then for each original node find its random target's position by walking from the head, and walk the copy to the same position.

```python
class Node:
    def __init__(self, val, next=None, random=None):
        self.val = val
        self.next = next
        self.random = random

def nodes(head):
    out = []
    while head is not None:
        out.append(head)
        head = head.next
    return out

def build_random(pairs):
    made = [Node(v) for v, _ in pairs]
    for i, (_, r) in enumerate(pairs):
        if i + 1 < len(made):
            made[i].next = made[i + 1]
        made[i].random = made[r] if r is not None else None
    return made[0] if made else None

def describe(head):
    ns = nodes(head)
    return [[n.val, None if n.random is None else next(i for i, m in enumerate(ns) if m is n.random)] for n in ns]

def copy_random_list(head):
    dummy = tail = Node(0)
    cur = head
    while cur is not None:                   # copy values and next links
        tail.next = Node(cur.val)
        tail = tail.next
        cur = cur.next
    orig, copy = head, dummy.next
    while orig is not None:
        if orig.random is not None:
            pos, p = 0, head                 # position of the random target: O(n)
            while p is not orig.random:
                p = p.next
                pos += 1
            q = dummy.next                   # same position in the copy: O(n)
            for _ in range(pos):
                q = q.next
            copy.random = q
        orig, copy = orig.next, copy.next
    return dummy.next
```

Time: `O(n²)`. Space: `O(n)` for the copy.

#### Optimized solution

Two passes with a dict from original node to its copy.

```python
class Node:
    def __init__(self, val, next=None, random=None):
        self.val = val
        self.next = next
        self.random = random

def nodes(head):
    out = []
    while head is not None:
        out.append(head)
        head = head.next
    return out

def build_random(pairs):
    made = [Node(v) for v, _ in pairs]
    for i, (_, r) in enumerate(pairs):
        if i + 1 < len(made):
            made[i].next = made[i + 1]
        made[i].random = made[r] if r is not None else None
    return made[0] if made else None

def describe(head):
    ns = nodes(head)
    return [[n.val, None if n.random is None else next(i for i, m in enumerate(ns) if m is n.random)] for n in ns]

def copy_random_list(head):
    copy_of = {None: None}                  # so that copy_of[None] is None
    cur = head
    while cur is not None:                  # pass 1: one copy per node
        copy_of[cur] = Node(cur.val)
        cur = cur.next
    cur = head
    while cur is not None:                  # pass 2: wire the copies
        copy_of[cur].next = copy_of[cur.next]
        copy_of[cur].random = copy_of[cur.random]
        cur = cur.next
    return copy_of[head]
```

Time: `O(n)`. Space: `O(n)` for the dict (plus the copy).

#### Why it works

**Correctness.** After pass 1, every original node `u` has exactly one copy `copy_of[u]`, and the dict maps `None` to `None`. Pass 2 sets `copy_of[u].next = copy_of[u.next]` and the same for `random`, so for every link `u → v` in the original there is a link `copy_of[u] → copy_of[v]` in the copy, and nothing else. The copy therefore has the same shape, and since every target is taken from `copy_of`, no copy refers to an original node. ∎ Nodes are hashable by identity (the default for objects without `__eq__`), so two nodes with equal values are still separate keys.

**Cost.** Two passes, each with `O(1)` average dict operations per node: `O(n)` time, `O(n)` extra space for the dict. The brute force spends `O(n)` per random pointer to find positions.

**Follow-up: `O(1)` extra space.** Weave each copy directly after its original (`A → A' → B → B' …`); then `orig.next.random = orig.random.next` sets every random link, because the copy of any node is that node's `next`. Finally unweave the two lists. Same `O(n)` time; the only extra memory is the copy itself.

```python
def copy_random_list_woven(head):
    cur = head
    while cur is not None:                       # A -> A' -> B -> B' ...
        cur.next = Node(cur.val, cur.next)
        cur = cur.next.next
    cur = head
    while cur is not None:                       # copy's random = original's random's copy
        if cur.random is not None:
            cur.next.random = cur.random.next
        cur = cur.next.next
    dummy = tail = Node(0)
    cur = head
    while cur is not None:                       # unweave, restoring the original
        tail.next = cur.next
        tail = tail.next
        cur.next = cur.next.next
        cur = cur.next
    return dummy.next
```

Next chapter: [Stacks](https://sanoy24.github.io/dsa-academy-site/stacks/index.md)
