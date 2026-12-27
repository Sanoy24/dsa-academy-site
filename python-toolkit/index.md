---
title: "Python's Built-ins and What They Cost"
description: "What Python built-ins really cost: Big O of list, dict, set, str, deque, heapq and bisect operations, and why. 5 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/python-toolkit/
chapter: 9
part: "Foundations"
label: Essential
prerequisites: ["asymptotic-notation","memory-and-references"]
updated: 2026-12-25
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Python's Built-ins and What They Cost

list, dict, set, str, deque, heapq and bisect, priced.

Chapter 9 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Explain why one line of Python can cost far more than one step, and price a line by the loop hidden inside it.
- State the cost of every common operation on `list`, `tuple`, `str`, `dict` and `set`, and justify each from how the container is stored.
- Choose between `list`, `set`, `dict`, `collections.deque`, `Counter` and `defaultdict` for a task, and say what the choice costs in time and space.
- Use `heapq` as a priority queue (push, pop, heapify, top-`k`) and `bisect` for binary search on a sorted list, with their costs.
- Sort with `sorted` and `list.sort`, using `key=`, `reverse=` and stability to sort by several criteria at once.
- Recognize the classic hidden-quadratic mistakes: `in` on a list inside a loop, `pop(0)`, `insert(0, x)`, string `+=` in a loop and slicing in a loop.
- Separate the asymptotic cost from the constant factor: built-ins run in C and are several times faster than the same loop written in Python.
- Explain the worst cases behind "average `O(1)`" for hashing, and why `str` hashes are cached. [Advanced]

**Builds on:**

- [Big O, Ω and Θ, and Best/Average/Worst Case](https://sanoy24.github.io/dsa-academy-site/asymptotic-notation/index.md): Big-O as an upper bound, and the difference between worst, average and best case. This chapter says "average `O(1)`, worst `O(n)`" for hashing; that is two cases, each with its own bound.
- [Memory, References and Mutability in Python](https://sanoy24.github.io/dsa-academy-site/memory-and-references/index.md): A list holds references, not the objects themselves; assignment copies a reference; slices and `list(a)` make shallow copies; strings and tuples are immutable. These facts decide what each operation costs.

## Introduction

A cookbook says "add one cup of stock". It does not say the stock takes four hours to make. A line of Python can hide work in the same way: `x in items` looks like one step, but if `items` is a list, Python checks the elements one by one. Put that line inside a loop over the same list and a program that looks linear is quadratic.

You already know how to *use* Python's containers. What this chapter adds is their **price list**: what each operation costs, why, and which container to reach for when the obvious one is too slow. It is the most practical chapter of the course. Interview solutions are written with these tools, and the most common way a correct solution fails the time limit is a built-in that costs `O(n)` used as if it cost `O(1)`.

Every price below is derived from how the container is stored. You do not need to memorize a table if you know the layout: a list is an array of references, a dict and a set are hash tables, a deque is a chain of blocks, and a heap is a list kept in a special order.

**Predict:** Removing the **first** element of a Python list of a million items with `a.pop(0)`, and removing the **last** with `a.pop()`. Are they about equally fast, or is one much slower?

**Answer:** pop(0). **`pop(0)` is much slower.** A list stores its elements in one contiguous block. Removing the last one just shortens the list: `O(1)`. Removing the first leaves a gap at the front, so every remaining reference moves one slot left: `n − 1` moves, `O(n)`. Measured for 100,000 removals: about 3 seconds with `pop(0)` against 12 milliseconds with a `deque`.

## One line is not one step

In [Chapter 6](https://sanoy24.github.io/dsa-academy-site/time-complexity/index.md) we priced each line by what it *causes*. For Python's built-ins the rule is: **an operation costs as much as the data it has to touch.** `len(a)` reads a stored count: `O(1)`. `sum(a)` must read every element: `O(n)`. `a.sort()` must compare elements: `O(n log n)`. `x in a` on a list must look at elements until it finds `x`: `O(n)` in the worst case.

To know what an operation touches you need to know how the container is laid out in memory. Python has three main layouts:

Three layouts explain almost every price in this chapter. `heapq` and `bisect` are not containers: they are algorithms that run on an ordinary list.

| Layout | Containers | Fast at | Slow at |
| --- | --- | --- | --- |
| **array of references** (contiguous) | `list`, `tuple`, `str` (characters, not references) | reading or writing position `i`; adding or removing at the end | inserting or removing anywhere else; searching by value |
| **hash table** | `dict`, `set`, `Counter`, `defaultdict` | lookup, insert and delete by key, on average | anything about order: smallest key, keys in a range |
| **linked blocks** | `collections.deque` | adding or removing at either end | reading position `i` in the middle |

Costs in this chapter are for **CPython**, the standard interpreter (the one you download from python.org, and the one in this course's browser playground). They are documented and stable, but they are properties of the implementation, not of the language. Where a cost is **amortized** (an average over a sequence of operations) or **average-case** (an average over the data), the table says so.

## list: a dynamic array of references

A Python list is a contiguous block of memory holding **references** to objects, plus a count of how many are in use and a **capacity** (how many slots are allocated). Element `i` is found by arithmetic: start address + `8i` bytes on a 64-bit machine. That is why indexing is `O(1)` for any `i`, and why anything that changes positions is expensive.

```text
array: [a, b, c, d, e]
pop(0) -> index 0
highlighted indexes: 1, 2, 3, 4
```

`a.pop(0)` removes `"a"`, and every highlighted reference must move one slot left to close the gap: `n − 1` moves. `a.pop()` removes `"e"` and moves nothing.

list costs in CPython. `n` = `len(a)`, `m` = `len(b)`.

| Operation | Cost | Why |
| --- | --- | --- |
| `a[i]`, `a[i] = x`, `len(a)` | `O(1)` | address arithmetic; the length is stored |
| `a.append(x)` | `O(1)` amortized | usually a free slot exists; occasionally the list grows into a bigger block and copies everything (see below) |
| `a.pop()` | `O(1)` | shorten the list; nothing moves |
| `a.pop(i)`, `del a[i]` | `O(n − i)` | everything right of `i` shifts left |
| `a.insert(i, x)` | `O(n − i)` | everything from `i` on shifts right; `insert(0, x)` is `O(n)` |
| `x in a`, `a.index(x)`, `a.count(x)`, `a.remove(x)` | `O(n)` | linear search by value; `remove` also shifts |
| `min(a)`, `max(a)`, `sum(a)`, `a == b` | `O(n)` | must read every element (`==` stops at the first difference) |
| `a[i:j]`, `a.copy()`, `list(a)`, `a[::-1]` | `O(j − i)` / `O(n)` | a new list of copied references |
| `a + b`, `a.extend(b)`, `a * k` | `O(n + m)`, `O(m)`, `O(nk)` | every reference in the result is written once |
| `a.reverse()` | `O(n)` | in place, `n/2` swaps |
| `a.sort()`, `sorted(a)` | `O(n log n)` worst, `O(n)` if already sorted | Timsort (section on sorting) |

**Why `append` is cheap on average.** When the block is full, CPython allocates a new block about 12.5% larger (plus a little), copies all references across, and frees the old one. That copy is `O(n)`, but it happens rarely: the capacity grows geometrically, so over `n` appends the total copying is `O(n)`, which is `O(1)` per append *on average over the sequence*. This is called **amortized** `O(1)`. [Dynamic Arrays](https://sanoy24.github.io/dsa-academy-site/dynamic-arrays/index.md) and [Amortized Analysis](https://sanoy24.github.io/dsa-academy-site/amortized-analysis/index.md) prove it; for now, use the rule: **appending and popping at the end are cheap; everything else that moves elements is linear.**

> **A list is the wrong queue**
>
> A queue adds at one end and removes at the other. With a list, one of those ends is the front, and `pop(0)` or `insert(0, x)` costs `O(n)`. A loop that processes `n` items this way is `O(n²)`. Use `collections.deque` (below), whose `popleft` is `O(1)`.

**`tuple`** is an immutable list: same layout, same `O(1)` indexing and `O(n)` search, but no `append` or item assignment. Two uses matter in this course: tuples can be **dict keys and set members** (lists cannot, because they can change), and tuples compare **lexicographically**, element by element, which makes them natural priorities for heaps and sort keys.

## str: immutable, so every change is a copy

A string is a contiguous array of characters, so `s[i]` and `len(s)` are `O(1)`. It is **immutable**: no operation changes a string, every "change" builds a new one. `s.upper()`, `s.replace(a, b)`, `s.strip()`, `s[::-1]`, `s + t` and `s[i:j]` all cost the length of the string they produce.

The consequence that matters most is **building a string piece by piece**. `s = s + piece` must copy all of `s` into a new string each time. After `k` pieces of length 1, the copies have lengths `1, 2, …, k`: `O(k²)` in total. The fix is to collect the pieces in a list and join once at the end:

```python
parts = []
for word in words:
    parts.append(word.upper())     # O(1) amortized each
result = " ".join(parts)           # O(total length), once
```

> **Theory versus practice: CPython sometimes rescues `+=`**
>
> When the string on the left has **no other reference**, CPython can extend it in place instead of copying it, and `s += piece` becomes roughly linear. Measured on CPython 3.13 with 100,000 two-character pieces: 16 ms with `s = s + w`, but **384 ms** once a second name also refers to `s` (the optimization switches off), against 0.6 ms for `"".join`. The optimization is fragile and other Pythons lack it. Write `join` and you never depend on it.

str costs. `n` = `len(s)`, `m` = `len(t)`.

| Operation | Cost | Why |
| --- | --- | --- |
| `s[i]`, `len(s)` | `O(1)` | array access; stored length |
| `s + t`, `s[i:j]`, `s.upper()`, `s[::-1]`, `s.replace(a, b)` | length of the result | a new string is written |
| `"".join(parts)` | `O(L)`, `L` = total length | measures once, allocates once, copies each piece once |
| `s.split()` | `O(n)` | one scan; the pieces together are at most `n` characters |
| `s == t` | `O(min(n, m))` worst | compares character by character (different lengths are detected at once) |
| `t in s`, `s.find(t)`, `s.count(t)` | `O(n · m)` worst, about `O(n)` typical | substring search; see the note below |
| `sorted(s)` | `O(n log n)` | returns a *list* of characters; `"".join(sorted(s))` makes it a string again |

CPython's substring search is a tuned algorithm, and since Python 3.10 it switches to a guaranteed linear-time method (the Two-Way algorithm) for longer patterns. For analysis, `O(n · m)` is always a correct upper bound; say "`O(n)` in practice" only if you know why.

## dict and set: hash tables

A `dict` maps keys to values; a `set` holds keys only. Both are **hash tables**: Python computes `hash(key)`, a number, and uses it to pick a slot in an array, so finding a key does not require looking at the other keys. On average, lookup, insertion and deletion are **`O(1)`**, independent of how many keys are stored. [Hash Maps and Hash Sets](https://sanoy24.github.io/dsa-academy-site/hash-tables/index.md) teaches how to use them in depth, and [Inside a Hash Table](https://sanoy24.github.io/dsa-academy-site/hashing-internals/index.md) shows how they work.

dict and set costs. The worst case needs many colliding hashes, which does not happen with ordinary data (see the advanced section).

| Operation | Average | Worst | Why |
| --- | --- | --- | --- |
| `d[k]`, `d[k] = v`, `del d[k]`, `k in d`, `d.get(k)` | `O(1)` | `O(n)` | hash, then probe a few slots; the worst case is when many keys collide |
| `x in s`, `s.add(x)`, `s.discard(x)` | `O(1)` | `O(n)` | same table, no values |
| `set(a)`, `dict.fromkeys(a)`, `Counter(a)` | `O(n)` | `O(n²)` | one insertion per element |
| `s \| t` (union) | `O(n + m)` |  | copy one set, insert the other |
| `s & t` (intersection) | `O(min(n, m))` |  | loop over the smaller set, look each element up in the larger |
| `s - t` (difference) | `O(n)` |  | loop over `s`, look each element up in `t` |
| `for k in d`, `d.items()`, `list(d)`, `d.copy()` | `O(n)` |  | visits every entry |
| `v in d.values()` | `O(n)` |  | values are not hashed: this is a linear search |

Three rules decide how you use them:

- **Keys must be hashable**, which in practice means immutable: numbers, strings, tuples of hashable things, `frozenset`. A list cannot be a key (`TypeError: unhashable type: 'list'`), because changing it would change its hash and lose it in the table. Convert: `tuple(lst)`.
- **dicts remember insertion order** (guaranteed since Python 3.7): iterating gives keys in the order they were first inserted. **Sets have no useful order.** Never rely on the order of a set.
- **Hash tables know nothing about order of values.** "Smallest key", "all keys between 10 and 20" or "next larger key" need a scan, `O(n)`. If you need those, you need sorting, `bisect` or a heap.

> **The most common optimization in interviews**
>
> Replacing "search a list" with "look up in a set or dict" turns an `O(n)` step into an `O(1)` one, often turning an `O(n²)` solution into `O(n)`. Measured: 10,000 membership tests against 10,000 elements took **1.1 seconds** on a list and **0.25 milliseconds** on a set. The price is `O(n)` extra memory for the table ([Chapter 8](https://sanoy24.github.io/dsa-academy-site/space-complexity/index.md)).

## collections: deque, Counter, defaultdict

The `collections` module supplies containers for jobs the basic ones do badly.

### `deque`: a double-ended queue

`deque` (pronounced "deck") is stored as a doubly linked chain of fixed-size blocks (64 slots each in CPython). Adding or removing at **either end** touches only the end block: **`O(1)`** for `append`, `appendleft`, `pop` and `popleft`. The price is indexing: `dq[i]` must walk block by block, `O(n)` in the middle (fast near either end). Use a deque for queues, for breadth-first search ([BFS](https://sanoy24.github.io/dsa-academy-site/bfs/index.md)) and for "keep the last `k` items" (`deque(maxlen=k)` drops from the other end automatically).

```python
from collections import deque

q = deque([1, 2, 3])
q.append(4)          # deque([1, 2, 3, 4])      O(1)
q.appendleft(0)      # deque([0, 1, 2, 3, 4])   O(1)
first = q.popleft()  # 0, deque([1, 2, 3, 4])   O(1)

last3 = deque(maxlen=3)
for x in [5, 6, 7, 8]:
    last3.append(x)  # the oldest item falls off the left
print(last3)         # deque([6, 7, 8], maxlen=3)
```

### `Counter` and `defaultdict`

`Counter(iterable)` is a dict from item to count, built in one pass: `O(n)` average. A missing key reads as 0 instead of raising `KeyError`. `c.most_common(k)` returns the `k` most frequent items in `O(d log k)` for `d` distinct items (it uses a heap); `c.most_common()` with no argument sorts all of them, `O(d log d)`.

`defaultdict(factory)` is a dict that creates a missing value by calling `factory()` the first time a key is read. `defaultdict(list)` is the standard tool for **grouping**: `groups[key].append(item)` with no "is the key there yet?" check. Both are ordinary hash tables, so every operation costs what it costs on a dict.

```python
from collections import Counter, defaultdict

counts = Counter("mississippi")
print(counts["s"], counts["z"])     # 4 0   (missing keys count as 0)
print(counts.most_common(2))        # [('i', 4), ('s', 4)]

by_length = defaultdict(list)
for w in ["hi", "yes", "no", "cat"]:
    by_length[len(w)].append(w)
print(dict(by_length))              # {2: ['hi', 'no'], 3: ['yes', 'cat']}
```

Ties in `most_common` are listed in the order the items were first encountered: in "mississippi", `i` appears before `s`, so `('i', 4)` comes first. Do not rely on this when a problem asks for a specific tie-break: sort with an explicit key.

## heapq: a priority queue on a list

Often you need the smallest item repeatedly while items keep arriving: the next event by time, the closest unvisited node, the `k` largest scores so far. Sorting after every arrival costs `O(n log n)` each time. A **heap** does better: it keeps a list in an order that is weaker than sorted but enough to find the minimum instantly and to repair the order in `O(log n)` after a change.

The order is the **heap property**: for every index `i`, `h[i] <= h[2*i + 1]` and `h[i] <= h[2*i + 2]` (when those exist). Read the list as a tree in which the children of position `i` are positions `2i + 1` and `2i + 2`: every parent is at most its children, so the smallest item is always at `h[0]`. The tree has `⌊log₂ n⌋ + 1` levels, which is where the `log n` comes from: a push or pop repairs the order along one root-to-leaf path. [Heaps](https://sanoy24.github.io/dsa-academy-site/heaps/index.md) builds this from scratch.

```text
tree, children indented under their parent:
1
  3
    7
    4
  2
    5
```

The list `[1, 3, 2, 7, 4, 5]` drawn as a tree: position `i` has children `2i + 1` and `2i + 2`. Each parent is at most its children, so `h[0]` is the minimum. The list is *not* sorted (3 comes before 2), and does not need to be.

heapq costs, `n` = `len(h)`. heapq functions work on a plain list you pass in.

| Operation | Cost | Why |
| --- | --- | --- |
| `h[0]` | `O(1)` | the minimum is always at the root |
| `heapq.heappush(h, x)` | `O(log n)` | append, then swap upward along one path |
| `heapq.heappop(h)` | `O(log n)` | move the last item to the root, then swap downward along one path |
| `heapq.heapify(a)` | `O(n)` | in place; the proof is in [Heaps](https://sanoy24.github.io/dsa-academy-site/heaps/index.md) (it is not `n` pushes) |
| `heapq.heappushpop(h, x)`, `heapreplace` | `O(log n)` | one repair instead of two |
| `heapq.nlargest(k, a)`, `nsmallest` | `O(n log k)` | keeps a heap of size `k` while scanning |
| `x in h`, removing an arbitrary item | `O(n)` | a heap is not sorted: no binary search |

- **Min-heap only.** For a max-heap, push negated numbers (`heappush(h, -x)`, read `-h[0]`).
- **Priorities as tuples.** Push `(priority, item)`: tuples compare by their first element, then the second. If two priorities tie and the items cannot be compared (dicts, custom objects), Python raises `TypeError`. The standard fix is a tie-breaking counter: `(priority, count, item)`, where `count` increases with every push.
- **Do not touch the list directly** except to read `h[0]`. `h.append(x)` or `h.sort()` between heap calls is legal, but `append` alone breaks the heap property.

## bisect: binary search on a sorted list

On a **sorted** list, `bisect` finds where a value belongs in `O(log n)` by halving the range, the idea of [Chapter 5](https://sanoy24.github.io/dsa-academy-site/correctness-and-invariants/index.md)'s binary search. Two functions differ only on ties:

```text
array: [10, 20, 20, 20, 30]
left -> index 1
right -> index 4
```

For `a = [10, 20, 20, 20, 30]` and `x = 20`: `bisect_left(a, 20)` is 1, the first position whose value is `≥ 20`; `bisect_right(a, 20)` is 4, the first position whose value is `> 20`. So `a` contains `bisect_right − bisect_left = 3` copies of 20.

- `bisect_left(a, x)`: the number of elements **less than** `x`. Equivalently, the first index `i` with `a[i] >= x`.
- `bisect_right(a, x)` (also called `bisect`): the number of elements **at most** `x`; the first index with `a[i] > x`.
- `x in a` for a sorted list in `O(log n)`: `i = bisect_left(a, x); i < len(a) and a[i] == x`.
- `bisect.insort(a, x)` keeps `a` sorted, but costs **`O(n)`**: the search is `O(log n)`, the `insert` that follows shifts elements. Many insertions into a sorted list are therefore quadratic; a heap or a balanced tree fits that job.
- Since Python 3.10 both accept `key=`, for lists sorted by a key (`bisect_left(people, 30, key=lambda p: p.age)`).

## Sorting: sorted, sort, key and stability

`sorted(iterable)` returns a new list; `a.sort()` sorts a list in place and returns `None` (writing `a = a.sort()` loses the list). Both use **Timsort** (with the "powersort" merge policy since 3.11): it finds already-sorted runs in the data and merges them. That gives **`O(n log n)` in the worst case** and **`O(n)` when the input is already sorted** or nearly so; auxiliary space is up to about `n/2` references ([Chapter 8](https://sanoy24.github.io/dsa-academy-site/space-complexity/index.md)). Every sort that compares elements needs `Ω(n log n)` comparisons in the worst case; [Sorting Fundamentals](https://sanoy24.github.io/dsa-academy-site/sorting-fundamentals/index.md) proves it.

**`key=`** names a function applied once to each element; elements are ordered by their keys. Keys are computed `n` times, not once per comparison, so an expensive key costs `O(n)` calls in total. **`reverse=True`** sorts in descending order.

Sorting is **stable**: elements with equal keys keep their original relative order (and `reverse=True` keeps that guarantee). Stability lets you sort by several criteria. Two ways:

```python
people = [("ana", 31), ("bo", 25), ("cy", 31), ("di", 25)]

# 1. A tuple key: by age descending, then by name ascending.
print(sorted(people, key=lambda p: (-p[1], p[0])))
# [('ana', 31), ('cy', 31), ('bo', 25), ('di', 25)]

# 2. Two stable sorts: the LAST sort is the primary criterion.
by_name = sorted(people, key=lambda p: p[0])
print(sorted(by_name, key=lambda p: p[1], reverse=True))
# [('ana', 31), ('cy', 31), ('bo', 25), ('di', 25)]
```

The tuple key works because tuples compare element by element. Negating a number reverses its order; for strings, which cannot be negated, use the two-sort method or `reverse=True` on the whole tuple.

## Theory versus practice: built-ins run in C

Big-O tells you how cost grows. It does not tell you that `sum(a)` and a hand-written `for` loop, both `O(n)`, differ by a constant factor of about **6** (measured: 8 ms against 52 ms for a million integers on CPython 3.13). Built-ins such as `sum`, `min`, `max`, `sorted`, `"".join`, `set(a)` and `Counter(a)` loop in C; a Python `for` loop interprets bytecode for every iteration.

Asymptotic differences grow without bound (10× more `pop(0)` work took about 130× longer); constant-factor differences stay roughly fixed.

| Comparison (CPython 3.13, 64-bit) | Measured | Big-O |
| --- | --- | --- |
| 100,000 × `pop(0)` vs `deque.popleft()` | 3.1 s vs 12 ms | `O(n²)` vs `O(n)` |
| 100,000 × `insert(0, x)` vs `append(x)` | 3.4 s vs 8.5 ms | `O(n²)` vs `O(n)` |
| 10,000 membership tests: list of 10,000 vs set | 1.1 s vs 0.25 ms | `O(n²)` vs `O(n)` |
| sum of `10⁶` ints: `for` loop vs `sum(a)` | 52 ms vs 8 ms | both `O(n)` |

Two lessons. First, **fix the order of growth before anything else**: no constant factor rescues `O(n²)` at `n = 10⁵`. Second, when two approaches have the same order, the one that pushes the loop into a built-in is usually faster in Python; prefer clear built-ins over hand-written loops when they say the same thing.

## Where "average O(1)" can fail

*Advanced/Optional*

The `O(1)` for dicts and sets is an **average case** over keys whose hashes are spread out. If many keys land on the same slot, each lookup must check them one by one, and a table of `n` colliding keys degrades to `O(n)` per operation and `O(n²)` to build. Ordinary data does not do this. An attacker can: in 2011 web servers in many languages were shown to be slow-able by request parameters crafted to collide. Python responded by **randomizing string hashes** per process (since 3.3; `PYTHONHASHSEED` controls it), so collisions cannot be planned in advance.

Integers are not randomized: `hash(n) == n` for small non-negative ints. That is harmless in practice, but it explains a curiosity: a set of small integers often *iterates* in sorted order. That is an accident of the table layout, not a guarantee; it breaks for larger or negative numbers.

One more cost hides in hashing itself: `hash(s)` for a string reads every character, `O(len(s))`. CPython **caches** the hash inside the string object, so the second lookup with the same string object is `O(1)`. A tuple key hashes all its elements on every lookup (tuples do not cache), so `d[(a, b, c)]` costs the hashing of three items each time. "`O(1)`" for a dict means `O(1)` hash-table probes; with large keys, the cost of hashing the key is added.

## See it

```text
array: [b, c, d, e, ·]
new a[0] -> index 0
highlighted indexes: 0, 1, 2, 3
```

After `a.pop(0)` on `["a", "b", "c", "d", "e"]`: the four highlighted references each moved one slot left. The cost grows with the length of the list; `pop()` from the end moves nothing.

```text
queue, front to back: [task 1, task 2, task 3, task 4]
```

A queue: add at the back, remove from the front. With `collections.deque` both ends are `O(1)`; with a list, removing from the front is `O(n)`.

```text
tree, children indented under their parent:
2 *
  5
    9
    6
  3 *
    8
    4 *
* = highlighted
```

The heap `[2, 5, 3, 9, 6, 8, 4]` as a tree. A `heappop` returns 2, moves the last item (4) to the root, and sifts it down: it swaps with the smaller child 3, then stops above 8. Result `[3, 5, 4, 9, 6, 8]`. Only the highlighted root-to-leaf path is touched: at most `⌊log₂ n⌋` swaps, `O(log n)`.

## The code

### Listing 1: A queue with a list versus a deque

```python
from collections import deque
import time

def drain_list(n):
    q = list(range(n))
    while q:
        q.pop(0)            # shifts every remaining element: O(n)

def drain_deque(n):
    q = deque(range(n))
    while q:
        q.popleft()         # touches only the front block: O(1)

def seconds(fn, n):
    start = time.perf_counter()
    fn(n)
    return time.perf_counter() - start

for n in (10_000, 20_000, 40_000):
    print(n, f"list {seconds(drain_list, n):.3f}s",
             f"deque {seconds(drain_deque, n):.4f}s")
# Typical pattern: the list column roughly quadruples when n doubles
# (quadratic); the deque column roughly doubles (linear).
```

- Lines 4–7: Removing the front of a list leaves a gap that must be closed: `pop(0)` on a list of length `m` moves `m − 1` references. Draining `n` items costs `(n − 1) + (n − 2) + … + 0 = n(n − 1)/2` moves: `Θ(n²)`.
- Lines 9–12: A deque stores items in linked blocks, so removing the front item only updates the front block and an index. Each `popleft` is `O(1)`; draining is `Θ(n)`.
- Lines 14–17: `time.perf_counter()` is a high-resolution clock for measuring short intervals. One run is noisy; for real measurements use `timeit`, which repeats.
- Lines 19–23: The **doubling test** from [Chapter 6](https://sanoy24.github.io/dsa-academy-site/time-complexity/index.md): if doubling `n` multiplies the time by about 4, the code is quadratic; by about 2, linear. Absolute times vary by machine; the ratios are the evidence.

### Listing 2: Counting, grouping and fast membership

```python
from collections import Counter, defaultdict

def has_duplicate(a):
    seen = set()
    for x in a:
        if x in seen:           # O(1) average, not O(len(seen))
            return True
        seen.add(x)
    return False

def word_counts(text):
    return Counter(text.lower().split())

def group_by_first_letter(words):
    groups = defaultdict(list)
    for w in words:
        groups[w[0]].append(w)  # a missing key starts as []
    return dict(groups)

print(has_duplicate([3, 1, 4, 1]))                 # True
print(word_counts("the cat and the hat").most_common(1))
                                                   # [('the', 2)]
print(group_by_first_letter(["ant", "bee", "asp"]))
                                                   # {'a': ['ant', 'asp'], 'b': ['bee']}
```

- Lines 3–9: The set holds every value seen so far. Each `in` and `add` is `O(1)` on average, so the function is `O(n)` average time and `O(n)` space. With `seen` as a list, `x in seen` would be `O(n)` and the function `O(n²)`: the same code with one container changed.
- Lines 11–12: `split()` is one `O(L)` scan of the text; `Counter` inserts each word once: `O(L)` in total for `L` characters (hashing a word reads its characters).
- Lines 14–18: `defaultdict(list)` calls `list()` the first time a key is used, so `groups[w[0]].append(w)` needs no `if key not in groups` check. Converting back with `dict(...)` is optional; it makes the printed result plain.
- Lines 20–24: Expected outputs. `most_common(1)` returns a list of one `(item, count)` pair.

### Listing 3: heapq and bisect in action

```python
import heapq
from bisect import bisect_left, bisect_right

def k_smallest(a, k):
    """The k smallest values, in increasing order."""
    return heapq.nsmallest(k, a)            # O(n log k)

def process_by_priority(tasks):
    """tasks: list of (priority, name). Lower priority runs first."""
    heap = []
    for order, (priority, name) in enumerate(tasks):
        heapq.heappush(heap, (priority, order, name))   # order breaks ties
    done = []
    while heap:
        _, _, name = heapq.heappop(heap)                # O(log n) each
        done.append(name)
    return done

def count_in_range(sorted_a, lo, hi):
    """How many values v in sorted_a satisfy lo <= v <= hi."""
    return bisect_right(sorted_a, hi) - bisect_left(sorted_a, lo)

print(k_smallest([5, 1, 9, 3, 7], 2))                     # [1, 3]
print(process_by_priority([(2, "b"), (1, "a"), (2, "c")]))  # ['a', 'b', 'c']
print(count_in_range([1, 3, 3, 5, 8], 3, 5))              # 3
```

- Lines 4–6: `nsmallest(k, a)` scans `a` once while keeping the `k` best candidates in a heap: `O(n log k)` time and `O(k)` space. For `k = 1`, use `min(a)`; for `k` close to `n`, `sorted(a)[:k]` is just as good.
- Lines 8–17: A priority queue. Each entry is a tuple `(priority, order, name)`: tuples compare by priority first, and `order` (the position in the input) decides ties, so equal priorities come out in arrival order and the names are never compared. `n` pushes and `n` pops: `O(n log n)`.
- Lines 19–21: On a sorted list, `bisect_right(a, hi)` counts values `≤ hi` and `bisect_left(a, lo)` counts values `< lo`. Their difference counts values in `[lo, hi]`: two binary searches, `O(log n)`, no scan.
- Lines 23–25: Expected outputs. Values 3, 3 and 5 lie in `[3, 5]`.

### Listing 4: Building strings: join, not +=

```python
def csv_line_slow(values):
    line = ""
    for v in values:
        line = line + str(v) + ","     # copies line every time
    return line[:-1]

def csv_line(values):
    return ",".join(str(v) for v in values)

def reverse_words(s):
    return " ".join(reversed(s.split()))

print(csv_line([1, 2, 3]))                 # 1,2,3
print(csv_line_slow([1, 2, 3]))            # 1,2,3
print(reverse_words("  the sky  is blue")) # blue is sky the
```

- Lines 1–5: Each `line + …` builds a new string containing all of `line`. After `k` values the copies total about `1 + 2 + … + k` characters times the value width: `O(k²)` in general. (CPython sometimes avoids the copy, but only when nothing else refers to `line`; do not rely on it.)
- Lines 7–8: `join` measures the pieces, allocates the result once, and copies each piece once: `O(L)` for total length `L`. The generator expression feeds it one string at a time.
- Lines 10–11: `split()` with no argument splits on runs of whitespace and ignores leading and trailing spaces. `reversed` walks the list backwards lazily; `join` builds the answer. `O(n)` in total.

## What it costs

| Operation | Best | Average | Worst | Space | Why |
| --- | --- | --- | --- | --- | --- |
| list: index, append, pop from the end | – | `O(1)` | `O(1)` (`O(n)` for a single resizing append) | `O(1)` | Address arithmetic; append is amortized `O(1)` because capacity grows geometrically, so the occasional full copy averages out. |
| list: `insert(i, x)`, `pop(i)`, `del a[i]` | – | – | `O(n − i)` | `O(1)` | Every element after position `i` shifts by one slot. At the front, `O(n)`. |
| list / tuple / str: `x in a`, `index`, `count`, `remove` | `O(1)` (found first) | – | `O(n)` | `O(1)` | Linear search by value; the best case finds it at position 0. |
| Slice `a[i:j]`, copy, `a + b` | – | – | `O(j − i)`, `O(n)`, `O(n + m)` | same as time | A new container is filled with copied references (or characters). |
| dict / set: get, set, delete, `in` | – | `O(1)` | `O(n)` | `O(1)` per op, `O(n)` for the table | Hashing jumps to a slot; the worst case requires many keys with colliding hashes. |
| `set(a)`, `Counter(a)`, dict of `n` items | – | `O(n)` | `O(n²)` | `O(d)`, `d` distinct | One average-`O(1)` insertion per element. |
| deque: append / pop at either end | – | – | `O(1)` | `O(1)` | Only the end block is touched. Indexing the middle is `O(n)`. |
| heapq: push, pop | – | – | `O(log n)` | `O(1)` | Repairs the heap property along one root-to-leaf path of length `⌊log₂ n⌋`. |
| `heapify`; `nsmallest(k, a)` | – | – | `O(n)`; `O(n log k)` | `O(1)`; `O(k)` | Bottom-up heap building (proved in Heaps); a size-`k` heap during one scan. |
| `bisect_left` / `bisect_right`; `insort` | – | – | `O(log n)`; `O(n)` | `O(1)` | Halving search on a sorted list; `insort` also shifts elements to insert. |
| `sorted(a)`, `a.sort()` | `O(n)` (already sorted) | – | `O(n log n)` | `O(n)` | Timsort merges existing runs; one run means one pass. Buffer up to `n/2` references; `sorted` also returns a new list. |
| `"".join(parts)` versus `s += piece` in a loop | – | – | `O(L)` versus `O(L²)` | `O(L)` | join copies each piece once; repeated concatenation copies the growing prefix every time (unless CPython can extend in place). |

`n` is the size of the container operated on, `L` a total string length. "Average" for hash tables is over the keys' hash values, not over random inputs to your algorithm; with ordinary data it is what you observe.

## Worked examples

### Pricing each line

Give the time of each line and of the whole function, for a list `a` of length `n`.

```python
def summary(a):
    total = sum(a)               # line 2
    biggest = max(a)             # line 3
    has_zero = 0 in a            # line 4
    ordered = sorted(a)          # line 5
    median = ordered[len(a) // 2]  # line 6
    return total, biggest, has_zero, median
```

**Step 1.** **Line 2:** `sum` reads every element once: `O(n)`. **Line 3:** `max` also reads every element: `O(n)`.

**Step 2.** **Line 4:** `in` on a list is a linear search. Best case `O(1)` (the first element is 0), worst case `O(n)` (no zero at all).

**Step 3.** **Line 5:** sorting is `O(n log n)` in the worst case, and also `O(n)` extra space for the new list.

**Step 4.** **Line 6:** `len` is stored, `//` is one operation, indexing is address arithmetic: `O(1)`.

**Step 5.** **Total:** `O(n) + O(n) + O(n) + O(n log n) + O(1) = O(n log n)`, dominated by the sort. If the median were not needed, the function would be `O(n)`. (A median can actually be found in `O(n)` without sorting, using [Quickselect](https://sanoy24.github.io/dsa-academy-site/quick-sort/index.md).)

**Takeaway:** Price each built-in by the data it touches. The most expensive line sets the total; here one `sorted` call dominates four linear lines.

### The hidden quadratic: `in` on a list

This function returns the values of `a` that also occur in `b`. Find its complexity, and fix it.

```python
def common(a, b):
    out = []
    for x in a:
        if x in b and x not in out:
            out.append(x)
    return out
```

**Step 1.** **The loop** runs `len(a)` `= n` times. Inside, `x in b` is a linear search of `b`: `O(m)` for `len(b)` `= m`. `x not in out` is a linear search of `out`, which can grow to `O(min(n, m))`.

**Step 2.** **Total:** `O(n · m)` in the worst case (plus the `out` searches, at most `O(n · min(n, m))`, which is no larger). For `n = m = 10⁵` that is about `10¹⁰` comparisons: minutes in Python.

**Step 3.** **The fix:** turn the searched collections into sets. `b_set = set(b)` costs `O(m)` once; then `x in b_set` is `O(1)` average. Track what has been output in a set `seen` too.

**Step 4.** `def common(a, b):` / `b_set, seen, out = set(b), set(), []` / `for x in a:` / `if x in b_set and x not in seen:` / `seen.add(x); out.append(x)` / `return out`.

**Step 5.** **New cost:** `O(n + m)` average time, `O(n + m)` extra space. The order of `a` is preserved because `out` is still a list; only the *membership* questions moved to sets. (`list(set(a) & set(b))` is shorter but loses the order.)

**Takeaway:** `in` on a list inside a loop is the most common hidden quadratic. Build a set once outside the loop, and ask it instead.

### Choosing the container for a queue

A print server receives `n` jobs and processes them in arrival order. New jobs arrive while old ones are being processed. Compare a list and a deque for the queue, and decide.

**Step 1.** **Operations needed:** add at the back (arrival), remove from the front (processing), check whether the queue is empty. Nothing else: no indexing into the middle, no search.

**Step 2.** **List:** `append` is `O(1)` amortized, but removing from the front is `pop(0)`, `O(k)` for a queue of length `k`. If the queue holds up to `n` jobs, `n` removals cost up to `O(n²)`. Reversing the roles (`insert(0, x)` to add, `pop()` to remove) just moves the `O(k)` to the other operation.

```text
queue, front to back: [job 1, job 2, job 3]
```

**Step 3.** **A list with a moving front index** (`head += 1` instead of `pop(0)`) is `O(1)` per operation but never frees the processed jobs: `O(n)` memory for a queue that may hold only a few jobs at a time. Workable, but you are rebuilding a deque by hand.

**Step 4.** **deque:** `append` and `popleft` are both `O(1)`, memory is proportional to the jobs currently waiting, and the code reads exactly like the problem. `n` jobs: `O(n)` total time.

**Step 5.** **Decision:** `deque`. The general rule: write down the operations the problem needs, then pick the container whose *cheap* operations are exactly those. A list is cheap at one end only; a deque at both; a set or dict for "is it there?"; a heap for "smallest so far".

**Takeaway:** Start from the operations, not the container. A queue needs cheap removal at the front, which a list does not have and a deque does.

### The k largest of n: four ways

Return the `k` largest values of a list of `n` numbers, largest first. Compare `sorted`, a heap of size `k`, `heapify` with `k` pops, and repeated `max`. Which is best, and when?

**Step 1.** **Repeated `max` and `remove`:** `k` rounds of `O(n)` each: `O(nk)`. Fine for `k = 1` (just `max(a)`), bad when `k` grows with `n`.

**Step 2.** **Sort everything:** `sorted(a, reverse=True)[:k]`, `O(n log n)` time, `O(n)` space, whatever `k` is. Simple, and the right answer when `k` is a large fraction of `n`.

**Step 3.** **A min-heap of size `k`** (what `heapq.nlargest` does): push the first `k` values; for each later value, if it beats the smallest kept value `h[0]`, replace it (`heapreplace`, `O(log k)`). Each of the `n` values costs at most `O(log k)`: **`O(n log k)` time, `O(k)` space.** Sort the `k` survivors at the end: `O(k log k)`, which is no more than `O(n log k)` because `k ≤ n`.

**Step 4.** **`heapify` then `k` pops:** build a max-heap of all `n` values in `O(n)` (negate them), then pop `k` times at `O(log n)`: **`O(n + k log n)` time, `O(n)` space** (or `O(1)` extra if done in place).

**Step 5.** **Compare.** For `n = 10⁶`, `k = 10`: sorting does about `n log₂ n ≈ 2 × 10⁷` comparisons; the size-`k` heap about `n log₂ k ≈ 3.3 × 10⁶` at most (in practice far fewer, since most values fail the `h[0]` test in one comparison); heapify-and-pop about `n + k log₂ n ≈ 10⁶`. For `k ≈ n`, all three are `Θ(n log n)`. The size-`k` heap has a property the others lack: it works on a **stream**, seeing each value once, with `O(k)` memory.

**Takeaway:** Top-`k` has a family of answers. Default to `heapq.nlargest(k, a)` (`O(n log k)`, `O(k)` space, works on streams); sort when `k` is close to `n`; just use `max` when `k = 1`.

## Mistakes and edge cases

### `in` on a list inside a loop

`for x in a: if x in b:` is `O(n · m)` when `b` is a list. Convert `b` to a set once, before the loop. The same goes for `b.index(x)`, `b.count(x)` and `b.remove(x)` inside loops.

### A list used as a queue

`pop(0)` and `insert(0, x)` are `O(n)`. A breadth-first search written with `queue.pop(0)` is quadratic in the number of nodes. Use `collections.deque` and `popleft()`.

### Building a string with `+=` in a loop

Each concatenation can copy the whole string so far: `O(L²)`. Append pieces to a list and `"".join` them once. CPython's in-place trick is not a guarantee.

### `a = a.sort()`

`list.sort()` sorts in place and returns `None`, so this replaces the list with `None`. Use `a.sort()` alone, or `a = sorted(a)`. The same applies to `reverse()`, `append()` and `heapq.heapify()`: methods that mutate return `None`.

### "dict and set operations are always O(1)"

They are `O(1)` *on average*. The worst case is `O(n)`, and hashing a long key costs its length. Say "average `O(1)`" or "expected `O(1)`". Also, `v in d.values()` is a linear search: only keys are hashed.

### "`bisect.insort` is O(log n)"

Finding the position is `O(log n)`; inserting there shifts elements, `O(n)`. `n` `insort` calls cost `O(n²)` in the worst case. If you need the minimum repeatedly, use a heap; if you need full sorted order with fast insertion, you need a balanced tree (not in the standard library).

### Unhashable keys and uncomparable heap items

A list as a dict key or set member raises `TypeError: unhashable type`; use a tuple. In a heap of `(priority, item)` tuples, two equal priorities make Python compare the items; if they are dicts or objects without `<`, that raises `TypeError`. Add a counter: `(priority, count, item)`.

### Relying on set order or Counter tie order

A set's iteration order is an artifact of hashing; it can differ between runs (strings are hash-randomized) and between values. `most_common` breaks ties by first appearance. When a problem specifies an order, sort explicitly with a `key`.

### Quoting a built-in as one step

Saying "the loop is `O(n)`" when its body calls `sorted`, `min`, `x in list` or a slice is the most common analysis error interviewers catch. When you use a built-in inside a loop, say its cost aloud: "`max` here is `O(k)`, so the loop is `O(nk)`."

## Summary

- An operation costs as much as the data it touches. `len` is `O(1)`; `sum`, `max`, `in` on a list are `O(n)`; sorting is `O(n log n)`. A built-in in a loop multiplies.
- **list** = contiguous array of references: index, `append`, `pop()` `O(1)` (append amortized); `insert`/`pop` at `i` `O(n − i)`; `in`, `index`, `remove` `O(n)`; slices and `+` copy.
- **str** and **tuple** are immutable. Every string "change" is a new string. Build with a list and `"".join`: `O(L)`, not `O(L²)`.
- **dict / set** = hash tables: get, set, delete, `in` are `O(1)` average, `O(n)` worst. Keys must be hashable (tuples yes, lists no). dicts keep insertion order; sets have no order. `v in d.values()` is `O(n)`.
- **deque**: `O(1)` at both ends, `O(n)` in the middle. The right queue. `deque(maxlen=k)` keeps the last `k`.
- **Counter** counts in `O(n)`; `most_common(k)` is `O(d log k)` and breaks ties by first appearance. **defaultdict(list)** groups without key checks.
- **heapq** (min-heap on a list): `h[0]` `O(1)`; push/pop `O(log n)`; `heapify` `O(n)`; `nlargest`/`nsmallest` `O(n log k)`. Max-heap by negation; tie-break with `(priority, count, item)`.
- **bisect** on sorted lists: `bisect_left` = count of values `< x`, `bisect_right` = count `≤ x`, `O(log n)`. `insort` is `O(n)`.
- **Sorting:** `O(n log n)` worst, `O(n)` on sorted input, stable, `key` computed once per element. `a.sort()` returns `None`. Multi-criteria: tuple key, or stable sorts with the primary criterion last.
- Built-ins run in C: same Big-O, several times faster than a Python loop. Fix the order of growth first; then prefer built-ins.

### Templates

#### Seen-before with a set

```python
seen = set()
for x in items:
    if x in seen:
        ...          # x is a repeat
    seen.add(x)
```

#### Queue with a deque

```python
from collections import deque

q = deque([start])
while q:
    item = q.popleft()
    for nxt in neighbours(item):
        q.append(nxt)
```

#### Priority queue with tie-breaking

```python
import heapq
from itertools import count

heap, tie = [], count()
heapq.heappush(heap, (priority, next(tie), item))
priority, _, item = heapq.heappop(heap)     # smallest priority first
```

#### Count values in a range of a sorted list

```python
from bisect import bisect_left, bisect_right

n_in_range = bisect_right(a, hi) - bisect_left(a, lo)    # lo <= v <= hi
```

## Practice problems

### Contains duplicate

- Level: beginner
- Patterns: Hash map counting / lookup
- On the page: https://sanoy24.github.io/dsa-academy-site/python-toolkit/#pr-python-toolkit-contains-duplicate

Return `True` if some value appears at least twice in `a`, and `False` if every value is distinct. Aim for `O(n)` average time.

#### Examples

```text
a = [1, 2, 3, 1]
=> True

a = [1, 2, 3, 4]
=> False

a = []
=> False
```

#### Constraints

- `0 ≤ n ≤ 10⁵`
- Values are integers.

#### Hints

1. Compare every pair: correct, but how many pairs are there?
2. Which container answers "have I seen this value before?" in `O(1)` on average?
3. Even shorter: what is `len(set(a))` when there is a duplicate?

#### Brute force

Compare every pair of positions.

```python
def contains_duplicate(a):
    n = len(a)
    for i in range(n):
        for j in range(i + 1, n):
            if a[i] == a[j]:
                return True
    return False
```

Time: `O(n²)`. Space: `O(1)`.

#### Optimized solution

Keep a set of values seen so far; stop at the first repeat.

```python
def contains_duplicate(a):
    seen = set()
    for x in a:
        if x in seen:
            return True
        seen.add(x)
    return False
```

Time: `O(n)` average. Space: `O(n)`.

#### Why it works

**Invariant:** before processing `a[i]`, `seen` contains exactly the values of `a[:i]`, and they are all distinct (otherwise we would have returned). If `a[i]` is in `seen`, it equals some earlier element: a duplicate. If the loop finishes, no element was ever equal to an earlier one, so all are distinct. ∎

Each `in` and `add` is `O(1)` on average, so the loop is `O(n)`. The one-liner `len(set(a)) != len(a)` has the same complexity but always processes the whole list; the loop can stop at the first repeat. If memory is tight and the list may be modified, sort it in place and compare neighbours: `O(n log n)` time, little extra space.

### First unique character

- Level: easy
- Patterns: Hash map counting / lookup
- On the page: https://sanoy24.github.io/dsa-academy-site/python-toolkit/#pr-python-toolkit-first-unique

Return the index of the first character of `s` that appears exactly once in `s`, or `-1` if there is none.

#### Examples

```text
s = "leetcode"
=> 0

s = "loveleetcode"
=> 2

s = "aabb"
=> -1
```

- `l` appears once and is first.
- `l` and `o` repeat; `v` at index 2 does not.

#### Constraints

- `0 ≤ len(s) ≤ 10⁵`
- `s` contains lowercase English letters.

#### Hints

1. `s.count(c)` gives a character's count. What does calling it for every position cost?
2. Count all characters first, in one pass.
3. Then scan `s` again in order, and return the first index whose count is 1.

#### Brute force

For each position, count that character in the whole string.

```python
def first_unique(s):
    for i, c in enumerate(s):
        if s.count(c) == 1:
            return i
    return -1
```

Time: `O(n²)`. Space: `O(1)`.

#### Optimized solution

Count once with a Counter, then find the first position with count 1.

```python
from collections import Counter

def first_unique(s):
    counts = Counter(s)
    for i, c in enumerate(s):
        if counts[c] == 1:
            return i
    return -1
```

Time: `O(n)`. Space: `O(k)` for `k` distinct characters (at most 26 here).

#### Why it works

After the first pass, `counts[c]` is the number of occurrences of `c` in all of `s`. The second pass visits indices in increasing order and returns the first whose character has count 1, which is the definition of the answer; if none has, it returns `-1`. ∎

`s.count(c)` is itself a full scan, which is why the brute force is quadratic. Here the alphabet has 26 letters, so the counter is `O(1)` space; for arbitrary Unicode text it is `O(k)` for `k` distinct characters. A second pass over the *string* (not the counter) is what preserves "first by position": a Counter's own order is first appearance, which would also work, but the string scan does not depend on that detail.

### Group anagrams

- Level: medium
- Patterns: Hash map counting / lookup
- On the page: https://sanoy24.github.io/dsa-academy-site/python-toolkit/#pr-python-toolkit-group-anagrams

Group the words in `words` so that each group holds words that are anagrams of one another (same letters, same counts). Return the groups as a list of lists; within a group keep the input order, and order the groups by the first appearance of their first word.

#### Examples

```text
words = ["eat", "tea", "tan", "ate", "nat", "bat"]
=> [["eat", "tea", "ate"], ["tan", "nat"], ["bat"]]

words = [""]
=> [[""]]

words = []
=> []
```

#### Constraints

- `0 ≤ n ≤ 10⁴` words
- Each word has at most `m = 100` lowercase letters.

#### Hints

1. Two words are anagrams exactly when sorting their letters gives the same string. Comparing every pair of words works; how many comparisons is that?
2. Give every word a *key* that is equal for anagrams and different otherwise, and group by key in a dict.
3. `"".join(sorted(w))` is one key. A tuple of 26 letter counts is another, which avoids the sort. Lists cannot be dict keys; tuples can.

#### Brute force

For each word, compare it (by sorted letters) with the representative of every existing group.

```python
def group_anagrams(words):
    groups = []
    for w in words:
        for g in groups:
            if sorted(g[0]) == sorted(w):
                g.append(w)
                break
        else:
            groups.append([w])
    return groups
```

Time: `O(n · g · m log m)` for `g` groups, up to `O(n² m log m)`. Space: `O(nm)` for the groups.

#### Optimized solution

Key each word by its tuple of letter counts; group with a defaultdict.

```python
from collections import defaultdict

def group_anagrams(words):
    groups = defaultdict(list)
    for w in words:
        counts = [0] * 26
        for c in w:
            counts[ord(c) - ord("a")] += 1
        groups[tuple(counts)].append(w)
    return list(groups.values())
```

Time: `O(n · m)` average. Space: `O(n · m)`.

#### Why it works

**The key is correct:** two words are anagrams if and only if they contain each letter the same number of times, which is exactly when their count tuples are equal. So two words land in the same dict entry if and only if they are anagrams. Words are appended in input order, and a dict keeps keys in first-insertion order, so groups appear in order of their first word. ∎

**Cost:** each word costs `O(m)` to count, plus building and hashing a 26-tuple, which is `O(26) = O(1)`. Total `O(n · m)` average. The sorted-string key `"".join(sorted(w))` is simpler and costs `O(m log m)` per word: `O(n · m log m)`, perfectly fine at these sizes. The brute force is slow for a different reason: it compares each word against every group.

### Merge k sorted lists

- Level: hard
- Patterns: K-way merge
- On the page: https://sanoy24.github.io/dsa-academy-site/python-toolkit/#pr-python-toolkit-merge-k-sorted

Given `lists`, a list of `k` sorted lists with `N` numbers in total, return one sorted list containing all of them. Aim for `O(N log k)`.

#### Examples

```text
lists = [[1, 4, 5], [1, 3, 4], [2, 6]]
=> [1, 1, 2, 3, 4, 4, 5, 6]

lists = []
=> []

lists = [[], [0]]
=> [0]
```

#### Constraints

- `0 ≤ k ≤ 10⁴`
- `0 ≤ N ≤ 10⁵`
- Each inner list is sorted in non-decreasing order.

#### Hints

1. Concatenating and sorting works in `O(N log N)`. It ignores that the inputs are already sorted.
2. The next output value is the smallest among the current front elements of the `k` lists. How do you find the smallest of `k` candidates repeatedly, while they change?
3. Keep a heap of `(value, list_index, position)`, one entry per non-empty list. Pop the smallest, output it, and push the next element from the same list.

#### Brute force

Concatenate everything and sort.

```python
def merge_k(lists):
    out = []
    for lst in lists:
        out.extend(lst)
    out.sort()
    return out
```

Time: `O(N log N)`. Space: `O(N)`.

#### Optimized solution

A min-heap of the current front of each list.

```python
import heapq

def merge_k(lists):
    heap = [(lst[0], i, 0) for i, lst in enumerate(lists) if lst]
    heapq.heapify(heap)                     # O(k)
    out = []
    while heap:
        value, i, j = heapq.heappop(heap)   # O(log k)
        out.append(value)
        if j + 1 < len(lists[i]):
            heapq.heappush(heap, (lists[i][j + 1], i, j + 1))
    return out
```

Time: `O(k + N log k)`. Space: `O(k)` besides the output.

#### Why it works

**Invariant:** the heap holds exactly one entry for each list that still has unoutput elements: that list's smallest unoutput element. Because each list is sorted, its smallest unoutput element is the one right after the last one output. The smallest unoutput value overall is the smallest among these fronts, which is what `heappop` returns. Pushing the popped list's next element restores the invariant. So values are output in non-decreasing order, and every value is output exactly once. ∎

**Cost:** the heap never has more than `k` entries, so each pop and push is `O(log k)`; there are `N` of each, plus `O(k)` for `heapify`. Total `O(k + N log k)`. The tuple `(value, i, j)` matters: ties in `value` are broken by `i`, an integer, so Python never compares anything uncomparable. With `k = 2` this is the merge step of [Merge Sort](https://sanoy24.github.io/dsa-academy-site/merge-sort/index.md); the standard library also offers it as `heapq.merge(*lists)`, a lazy iterator.

Is sorting really worse? `log N` against `log k`: for `N = 10⁵` and `k = 10`, about 17 against 3.3 per element. Timsort would actually find the `k` sorted runs and merge them, so in CPython `out.sort()` is also close to `O(N log k)` here and very fast. The heap version is the one that works when the lists are **streams** too large to concatenate.

### Value at a point in time

- Level: interview
- Patterns: Binary search, Hash map counting / lookup
- On the page: https://sanoy24.github.io/dsa-academy-site/python-toolkit/#pr-python-toolkit-time-map

A key-value store keeps the history of every key. `events` is a list of `(key, value, time)` writes, given in **strictly increasing** order of `time`. `queries` is a list of `(key, time)` pairs. For each query return the value most recently written to `key` at or before `time`, or `""` if there is none.

Return the answers as a list. Aim for `O(log n)` per query after an `O(n)` setup.

#### Examples

```text
events = [("foo", "bar", 1), ("foo", "bar2", 4)], queries = [("foo", 1), ("foo", 3), ("foo", 4), ("foo", 5), ("foo", 0)]
=> ["bar", "bar", "bar2", "bar2", ""]

events = [], queries = [("x", 10)]
=> [""]
```

- At time 3 the latest write to `foo` was at time 1. At time 0 nothing had been written yet.

#### Constraints

- `0 ≤ len(events), len(queries) ≤ 2 × 10⁵`
- Times in `events` are strictly increasing.

#### Hints

1. For each query, you could scan all events for that key. How long is that in the worst case?
2. Group the writes by key, keeping them in time order. Because events arrive in time order, appending keeps each key's list sorted by time.
3. For a query `(key, t)`, you want the last write with time `≤ t`. `bisect_right(times, t)` counts the writes with time `≤ t`; the answer is the one just before that position.

#### Brute force

For each query, scan every event and keep the latest matching one.

```python
def time_map(events, queries):
    answers = []
    for key, t in queries:
        best = ""
        for k, value, time in events:
            if k == key and time <= t:
                best = value          # events are in time order
        answers.append(best)
    return answers
```

Time: `O(n · q)`. Space: `O(1)` besides the output.

#### Optimized solution

Per key, two parallel lists (times, values) in time order; binary search each query.

```python
from bisect import bisect_right
from collections import defaultdict

def time_map(events, queries):
    times = defaultdict(list)
    values = defaultdict(list)
    for key, value, t in events:          # already in time order
        times[key].append(t)
        values[key].append(value)
    answers = []
    for key, t in queries:
        ts = times.get(key, [])
        i = bisect_right(ts, t)           # writes with time <= t
        answers.append(values[key][i - 1] if i > 0 else "")
    return answers
```

Time: `O(n + q log n)`. Space: `O(n)`.

#### Why it works

**Sorted per key:** events are processed in increasing time, and each is appended to its key's lists, so `times[key]` is sorted and `values[key][i]` is the value written at `times[key][i]`. **The search:** `bisect_right(ts, t)` returns `i`, the number of writes to `key` with time `≤ t`. If `i = 0` there is none and the answer is `""`; otherwise the writes at positions `0..i − 1` are exactly those at or before `t`, and the latest is position `i − 1`. ∎

**Details that matter.** `times.get(key, [])` avoids inserting an empty entry for keys that were never written (reading a `defaultdict` with `[]` would create one). Two parallel lists keep the search on plain numbers; one list of `(time, value)` pairs searched with `bisect_right(pairs, t, key=lambda p: p[0])` (Python 3.10+) works too. In the interview version this is a class with `set` and `get` methods; the data structure is the same.

Next chapter: [Recursion](https://sanoy24.github.io/dsa-academy-site/recursion/index.md)
