---
title: "Hash Maps and Hash Sets"
description: "How dict and set give average O(1) lookup, what can be a key, when the worst case is O(n), and when not to use a hash table. 5 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/hash-tables/
chapter: 19
part: "Data Structures"
label: Essential
prerequisites: ["arrays"]
updated: 2026-12-24
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Hash Maps and Hash Sets

Average O(1) lookup: the most useful structure in interviews.

Chapter 19 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Define the map (dictionary) and set abstract data types and state what each operation costs in a hash table: `O(1)` on average, `O(n)` in the worst case.
- Explain the core idea of hashing: turn a key into an array index, then confirm with an equality check, and why collisions are unavoidable.
- Use Python's `dict`, `set`, `Counter` and `defaultdict` fluently, including set algebra, insertion order and the cost of each operation.
- State the hashability rules (equal keys must have equal hashes, keys must not change while stored), and predict surprises such as `1`, `1.0` and `True` being the same key.
- Replace `O(n)` searches with `O(1)` lookups to turn quadratic algorithms into linear ones (two sum, duplicates, anagram groups, longest consecutive run, subarray sums), and know when a hash table is the wrong tool.

**Builds on:**

- [Arrays](https://sanoy24.github.io/dsa-academy-site/arrays/index.md): A hash table is an array underneath, and its speed comes from the array's `O(1)` access by index. You need that fact, and the cost of a linear scan (`O(n)`) that hashing is designed to avoid.

## Introduction

A library with a million books, shelved in the order they arrived, is useless: finding one title means walking the shelves. Shelve them alphabetically and you can binary-search, about 20 steps. But a cloakroom does better still. You hand over your coat, get ticket 417, and on the way out the attendant walks straight to hook 417. **One step**, however many coats there are.

A **hash table** gives you the cloakroom for any kind of key, not just numbered tickets. A **hash function** turns the key (a name, a word, a tuple) into a number, and that number picks a slot in an array. Looking a key up means computing its slot and checking it. On average this takes the same time whether the table holds ten items or ten million.

Python's `dict` and `set` are hash tables, and they are the most useful data structures in coding interviews: a large fraction of "make this faster" answers are "remember what you have seen in a hash map". This chapter is about **using** them well and knowing what they cost. [Inside a Hash Table](https://sanoy24.github.io/dsa-academy-site/hashing-internals/index.md) opens one up.

**Predict:** A list holds 10,000 numbers and a set holds the same numbers. Roughly how many times faster is checking 10,000 values for membership in the set than in the list? Give the nearest power of ten.

**Answer:** 1000. **About 2,000 times** (measured: 2.31 s for the list, 0.001 s for the set, CPython 3.13). Each `x in list` scans up to 10,000 elements; each `x in set` computes one hash and checks about one slot. The gap grows with `n`: the list is `O(n)` per lookup, the set `O(1)` on average.

## Maps and sets: the abstract data types

A **map** (also called a dictionary or associative array) stores **key → value** pairs, with each key appearing at most once. A **set** stores keys alone: a collection without duplicates whose main question is "is `x` in it?". A set is a map that only remembers the keys.

| Map operation | Python | Set operation | Python |
| --- | --- | --- | --- |
| put(key, value): insert or overwrite | `d[k] = v` | add(x) | `s.add(x)` |
| get(key): value, or "missing" | `d[k]`, `d.get(k)` | contains(x) | `x in s` |
| contains(key) | `k in d` | remove(x) | `s.remove(x)`, `s.discard(x)` |
| delete(key) | `del d[k]`, `d.pop(k)` | size | `len(s)` |
| iterate keys / values / pairs | `d`, `d.values()`, `d.items()` | iterate | `for x in s` |

These ADTs promise nothing about order or speed by themselves. Three implementations are common, and choosing between them is a real decision:

The hash table wins on speed and loses on order. It cannot answer "smallest key", "keys between 10 and 20" or "next key after 15" without looking at everything.

| Implementation | Lookup | Insert / delete | Keeps keys sorted? |
| --- | --- | --- | --- |
| Unsorted list of pairs | `O(n)` | `O(1)` append / `O(n)` delete | no |
| Sorted array + binary search | `O(log n)` | `O(n)` (shifting) | yes |
| Balanced search tree ([Binary Search Trees](https://sanoy24.github.io/dsa-academy-site/binary-search-trees/index.md)) | `O(log n)` | `O(log n)` | yes |
| **Hash table** | **`O(1)` average**, `O(n)` worst | **`O(1)` average** | no |

## The idea: from a key to an array index

### Step 1: direct addressing

If the keys are small non-negative integers, say ages from 0 to 130, no cleverness is needed: use an array of 131 slots and store the value for key `k` in slot `k`. Lookup, insert and delete are single array accesses, `O(1)` in the worst case. This is a **direct-address table**, and you have used it whenever you wrote `count = [0] * 26` and `count[ord(c) - ord("a")] += 1`.

It breaks down when the set of **possible** keys (the universe) is huge compared with the keys you actually store. A table indexed by every possible 64-bit integer would need `2⁶⁴` slots; one indexed by every possible string is infinite.

### Step 2: hash the key into a small range

A **hash function** `h` maps any key to an integer, and reducing it modulo the table size `m` gives a slot in `0 … m − 1`. The table then needs only about as many slots as there are keys stored. To look up key `k`: compute `h(k) mod m`, go to that slot, and **compare** the key stored there with `k`, because different keys can land in the same slot.

```text
array: [·, "ann": 31, ·, "bo": 7, "cy": 12, ·, ·, ·]
highlighted indexes: 1, 3, 4
```

A table with `m = 8` slots. Each key is stored at slot `h(key) mod 8` (here 1, 3 and 4). A lookup computes the slot from the key and checks what is there, without looking at any other slot.

### Collisions cannot be avoided

When two different keys hash to the same slot, they **collide**. Collisions are not a flaw of a particular hash function: if the universe has more possible keys than the table has slots, some two keys must share a slot (the **pigeonhole principle**). They are also common long before the table is full. With 23 keys in 365 slots, the chance that some two collide is already 50.7%, the "birthday paradox"; with 2,000 keys in a million slots it is 86.5%.

So every hash table needs a **collision-resolution** strategy: keep a small list at each slot (chaining), or look for another free slot (open addressing). Either way, a lookup checks a few candidates and uses `==` to find the right key. [Inside a Hash Table](https://sanoy24.github.io/dsa-academy-site/hashing-internals/index.md) analyses both. For using hash tables, three facts suffice:

1. A lookup computes the hash once, then compares the key with a few candidates. With a good hash function and a table kept less than full, the expected number of candidates is a small constant: **`O(1)` average**.
2. The table **resizes** (allocates a bigger array and re-inserts everything) when it gets too full. Growing by a factor makes this `O(1)` amortized per insertion, exactly as for [dynamic arrays](https://sanoy24.github.io/dsa-academy-site/dynamic-arrays/index.md).
3. If many keys share a slot, those candidates must all be compared: in the worst case all `n` keys collide and a lookup is **`O(n)`**.

## Python's dict and set in practice

```python
ages = {"ann": 31, "bo": 7}
ages["cy"] = 12                  # insert
ages["bo"] = 8                   # overwrite: keys are unique
print(ages["ann"], "dee" in ages, ages.get("dee", 0))   # 31 False 0
del ages["ann"]
print(ages)                      # {'bo': 8, 'cy': 12}
for name, age in ages.items():   # iterates in insertion order
    print(name, age)             # bo 8, then cy 12

seen = set()
for x in [3, 1, 3, 2, 1]:
    seen.add(x)
print(len(seen), 2 in seen)      # 3 True
```

Average cases assume keys whose hashes spread well, which is true for Python's built-in types.

| Operation | Average | Worst | Notes |
| --- | --- | --- | --- |
| `d[k]`, `d[k] = v`, `k in d`, `del d[k]` | `O(1)` | `O(n)` | `d[k]` raises `KeyError` if missing |
| `d.get(k, default)`, `d.setdefault(k, v)`, `d.pop(k, default)` | `O(1)` | `O(n)` | no exception when missing |
| `s.add(x)`, `x in s`, `s.discard(x)` | `O(1)` | `O(n)` | `s.remove(x)` raises if missing; `discard` does not |
| iterate, `list(d)`, `d.copy()` | `O(n)` | `O(n)` |  |
| `s \| t` (union) | `O(\|s\| + \|t\|)` |  | builds a new set |
| `s & t` (intersection) | `O(min(\|s\|, \|t\|))` |  | iterates the smaller set, looks up in the larger |
| `s - t` (difference) | `O(\|s\|)` |  | one lookup in `t` per element of `s` |
| `set(list)`, `dict.fromkeys(list)` | `O(n)` |  | one insertion per element |

### Insertion order

Since Python 3.7 a `dict` remembers insertion order: iteration yields keys in the order they were first inserted (overwriting a value keeps the key's position; deleting and re-inserting moves it to the end). **Sets do not**: iterate over a set and the order is arbitrary, so never depend on it. If you need sorted output, call `sorted(...)`: `O(n log n)`.

### Two helpers you will use constantly

```python
from collections import Counter, defaultdict

counts = Counter("mississippi")
print(counts["s"], counts["z"])          # 4 0   (missing keys count as 0)
print(counts.most_common(2))             # [('i', 4), ('s', 4)]

groups = defaultdict(list)               # missing key -> new empty list
for word in ["eat", "tea", "tan", "ate", "nat"]:
    groups[len(word)].append(word)
print(dict(groups))                      # {3: ['eat', 'tea', 'tan', 'ate', 'nat']}
```

`Counter` is a dict that counts; `most_common(k)` sorts by count (`O(n log n)`, or `O(n log k)` with a heap when `k` is small). `defaultdict(factory)` creates a missing key's value by calling `factory()`, which removes the `if key not in d: d[key] = []` boilerplate. Ties in `most_common` are broken by insertion order, which is why `i` comes before `s` above.

> **Do not change a dict's size while iterating over it**
>
> `for k in d: del d[k]` raises `RuntimeError: dictionary changed size during iteration`. Iterate over a snapshot instead: `for k in list(d):`. Changing the **value** of an existing key while iterating is fine.

## What can be a key: hashability and equality

Keys of a dict and elements of a set must be **hashable**: `hash(x)` must work, and two promises must hold.

1. **Equal keys have equal hashes:** if `a == b` then `hash(a) == hash(b)`. Otherwise two equal keys could land in different slots, and a lookup for one would miss the other.
2. **A key's hash never changes while it is stored.** The table filed the key in a slot computed from its hash; if the hash changed, the key would be in the wrong place and lookups would miss it.

The converse of (1) is **not** required: unequal keys may share a hash (that is just a collision). Python's built-in types follow the rules like this:

| Type | Hashable? | Why |
| --- | --- | --- |
| `int`, `float`, `str`, `bytes`, `bool`, `None` | yes | immutable |
| `tuple` | only if every element is hashable | `(1, 2)` yes; `(1, [2])` no |
| `frozenset` | yes | the immutable set; use it for a set of sets |
| `list`, `dict`, `set` | **no**: `TypeError: unhashable type` | mutable, so the hash could change |
| your own class | yes by default (by identity) | defining `__eq__` without `__hash__` makes it unhashable |

To use a list as a key, convert it: `tuple(lst)` for an ordered sequence, `frozenset(lst)` when order does not matter, or a canonical string. Grouping anagrams uses `tuple(sorted(word))` or a tuple of 26 letter counts as the key.

> **`1`, `1.0` and `True` are the same key**
>
> They compare equal (`1 == 1.0 == True`), so rule (1) forces equal hashes, and the dict treats them as one key: `{1: "a", 1.0: "b", True: "c"}` is `{1: "c"}`. The first key object is kept and the last value wins. Mixing booleans and integers as keys in one dict is a classic source of lost entries.

> **A key that changes after insertion becomes unfindable**
>
> ```python
> class Point:
>     def __init__(self, x, y):
>         self.x, self.y = x, y
>     def __eq__(self, other):
>         return (self.x, self.y) == (other.x, other.y)
>     def __hash__(self):
>         return hash((self.x, self.y))     # depends on mutable fields
>
> p = Point(1, 2)
> s = {p}
> p.x = 100                                 # mutate the stored key
> print(p in s, Point(1, 2) in s, len(s))   # False False 1
> ```
>
> After the mutation, `p in s` hashes the new coordinates and looks in a different slot; `Point(1, 2) in s` finds the right slot but the stored object no longer compares equal. The element is in the set but no lookup can reach it. Keys must be immutable, or at least never mutated while stored. Frozen dataclasses (`@dataclass(frozen=True)`) give you this for free.

## Average O(1), worst case O(n)

The `O(1)` is an **average**: it assumes the keys' hashes spread evenly over the slots, so each slot holds about the same small number of candidates. If the hash function sends many keys to one slot, those lookups degrade to a scan of all of them.

You can watch this happen by giving a class a terrible hash, one that returns 0 for everything. Building a set of such objects means each insertion compares the new key with every key already in its (single) slot chain:

Measured on CPython 3.13. Doubling `n` roughly quadruples the time: `n` insertions at `O(n)` each is `Θ(n²)`. With a hash that spreads, 4,000 insertions take a millisecond.

| `n` objects | `__hash__` returns 0 | `__hash__` returns `hash(self.v)` |
| --- | --- | --- |
| 1,000 | 0.114 s | — |
| 2,000 | 0.427 s | — |
| 4,000 | 1.94 s | 0.001 s |

For built-in keys this worst case does not happen by accident. It can happen **on purpose**: an attacker who knows the hash function can send a web server thousands of keys that all collide, turning each request into quadratic work ("hash flooding"). Python defends string and bytes keys by **randomizing** their hash with a secret seed chosen at start-up, which is why `hash("abc")` differs between runs. Integers are not randomized: `hash(5) == 5`.

> **How to state hash-table complexity in an interview**
>
> Say "`O(1)` average per operation, so the algorithm is `O(n)` expected". If asked about the worst case: "`O(n)` per operation if everything collides, which a good or randomized hash function makes vanishingly unlikely; if worst-case guarantees matter, a balanced tree gives `O(log n)`."

### What hashing buys in a real algorithm

The classic interview move is replacing an inner loop that **searches** with a lookup. Two sum asks for two indices whose values add up to a target. Checking every pair is `Θ(n²)`; storing each value's index in a dict and asking "have I seen `target − x`?" is one pass. For `n = 10⁴` with no solution (the worst case), the pair loop took 8.9 s and the dict version 0.004 s.

## When not to use a hash table, and what to use instead

| You need… | A hash table… | Use instead |
| --- | --- | --- |
| keys in sorted order, the min or max key | has no order (dict: insertion order only) | sort once, a heap ([Heaps](https://sanoy24.github.io/dsa-academy-site/heaps/index.md)) or a balanced tree |
| range queries: keys between `a` and `b` | must scan everything | sorted list + `bisect`, or a tree |
| "nearest key" / predecessor / successor | cannot do it | sorted list + `bisect`, or a tree |
| keys that are small integers in a known range | works, but with overhead | a plain list indexed by key (`[0] * 26`) |
| the smallest memory footprint | uses 4–5× a list's memory | a list or `array` module |
| guaranteed worst-case time | is `O(n)` in the worst case | a balanced tree: `O(log n)` guaranteed |

**Memory.** A hash table keeps spare empty slots so that collisions stay rare, and stores the hash alongside each key. Measured with `sys.getsizeof` for `10⁶` integers (not counting the integer objects themselves): `list` 8.0 MB, `set` 33.6 MB, `dict` (keys mapped to `None`) 41.9 MB.

**Small collections.** For a handful of items (say under 10), a linear scan of a list or tuple is about as fast as hashing, and `x in ("a", "e", "i", "o", "u")` is perfectly fine. Asymptotics describe growth; they matter when `n` is large.

### Where hash tables are used in real systems

- Python itself: every object's attributes, every module's global names and every keyword-argument call use dicts.
- Caches (memoization, web caches, `functools.lru_cache`): key → previously computed result.
- Databases: hash indexes for equality lookups and hash joins for matching rows of two tables.
- Compilers and interpreters: symbol tables mapping names to declarations.
- Deduplication and counting at scale: unique visitors, word frequencies, "have we crawled this URL?".

## Hashing composite keys and canonical forms

*Advanced/Optional*

Many problems become a lookup once you pick the right key. The skill is designing a **canonical form**: a hashable value that is equal for exactly the things you want to treat as the same.

| Treat as the same… | Canonical key | Cost to build |
| --- | --- | --- |
| anagrams (`"eat"`, `"tea"`) | `tuple(sorted(w))` or a tuple of 26 counts | `O(k log k)` or `O(k)` for a word of length `k` |
| grid cells | `(row, col)` | `O(1)` |
| unordered pairs `{a, b}` | `(min(a, b), max(a, b))` or `frozenset((a, b))` | `O(1)` |
| strings equal up to a shift (`"abc"`, `"bcd"`) | tuple of differences between consecutive letters, mod 26 | `O(k)` |
| a whole board or puzzle state | a tuple of tuples, or a string | `O(size)` |

The cost of hashing a key is proportional to its size: hashing a string of length `k` reads all `k` characters (Python caches a string's hash after the first time, and tuples are re-hashed every time). So "`O(1)` per lookup" really means `O(k)` for keys of size `k`, which matters when the keys are long.

## See it

*Interactive figure on the page: Put, look up and delete keys in a chained table. Watch the slot computed from each key, the comparisons along one chain, and the resize when the load factor passes 0.75.*

```text
array: [·, "ann", ·, "bo", "cy", ·, ·, ·]
highlighted indexes: 3
```

Looking up `"bo"`: compute its slot (3) from its hash, go there, and confirm with `==`. No other slot is read.

```text
array: [2, 7, 11, 15]
i -> index 2
highlighted indexes: 0, 1
```

Two sum with target 9 at index 2: the dict already holds `{2: 0, 7: 1}`. The value 11 needs −2, which is not there, so 11 is added; at index 1 the needed 2 was found, giving `[0, 1]`.

## The code

### Listing 1: From `O(n²)` to `O(n)`: two sum with a dict

```python
def two_sum_pairs(nums, target):
    """Brute force: try every pair."""
    n = len(nums)
    for i in range(n):
        for j in range(i + 1, n):
            if nums[i] + nums[j] == target:
                return [i, j]
    return None

def two_sum(nums, target):
    """One pass: remember the index of every value seen so far."""
    index_of = {}                      # value -> index where it appeared
    for i, x in enumerate(nums):
        need = target - x
        if need in index_of:           # O(1) average instead of a scan
            return [index_of[need], i]
        index_of[x] = i                # store AFTER checking: no self-pairing
    return None

print(two_sum_pairs([2, 7, 11, 15], 9), two_sum([2, 7, 11, 15], 9))   # [0, 1] [0, 1]
print(two_sum([3, 3], 6), two_sum([3, 2, 4], 6), two_sum([1, 2], 7))  # [0, 1] [1, 2] None
```

- Lines 1–8: The brute force asks, for every pair `i < j`, whether the values sum to the target: `n(n − 1)/2` checks, `Θ(n²)`.
- Lines 10–12: The fast version replaces the inner loop's **search** ("is there a `j` with `nums[j] == target − x`?") by a dict lookup. The dict maps each value seen so far to its index.
- Lines 13–16: For each `x`, the partner it needs is `target − x`. If that value has already appeared, we have the pair: the earlier index and the current one.
- Line 17: Insert `x` only **after** checking. With `[3, 2, 4]` and target 6, inserting first would let 3 pair with itself. With `[3, 3]`, the second 3 finds the first one, which is correct.
- Lines 20–21: One pass, one lookup and one insertion per element: `O(n)` expected time, `O(n)` extra space. The trade is memory for time.

### Listing 2: Counting and grouping, three ways

```python
from collections import Counter, defaultdict

def char_counts(s):
    counts = {}
    for c in s:
        counts[c] = counts.get(c, 0) + 1   # 0 if c is new
    return counts

def first_unique(s):
    """Index of the first character that appears exactly once, or -1."""
    counts = Counter(s)                    # pass 1: count everything
    for i, c in enumerate(s):              # pass 2: in original order
        if counts[c] == 1:
            return i
    return -1

def group_by_first_letter(words):
    groups = defaultdict(list)
    for w in words:
        groups[w[0]].append(w)             # a new key starts as []
    return dict(groups)

print(char_counts("banana"))                       # {'b': 1, 'a': 3, 'n': 2}
print(first_unique("leetcode"), first_unique("aabb"))   # 0 -1
print(group_by_first_letter(["ant", "bee", "ape", "bat"]))
# {'a': ['ant', 'ape'], 'b': ['bee', 'bat']}
```

- Lines 3–7: The basic frequency map. `counts.get(c, 0)` returns 0 for a character not yet seen, so one line handles both cases. `O(n)` for a string of length `n`.
- Lines 9–15: A common two-pass shape: count everything first, then scan the input again in its original order to find the first element with the property. Iterating over the Counter instead would also work here (dicts keep insertion order), but scanning `s` states the intent directly.
- Lines 17–21: `defaultdict(list)` creates an empty list the first time a key is used, so grouping is a single `append` per item.

### Listing 3: Set operations and their costs

```python
a = {1, 2, 3, 4}
b = {3, 4, 5}

print(a | b)            # {1, 2, 3, 4, 5}   union          O(|a| + |b|)
print(a & b)            # {3, 4}            intersection   O(min(|a|, |b|))
print(a - b)            # {1, 2}            difference     O(|a|)
print(a ^ b)            # {1, 2, 5}         symmetric diff O(|a| + |b|)
print(b <= a, {3} <= a) # False True        subset         O(|left|)

def common_elements(xs, ys):
    """Distinct values present in both lists, sorted."""
    return sorted(set(xs) & set(ys))

def missing_numbers(nums, n):
    """Which of 1..n are absent from nums?"""
    return sorted(set(range(1, n + 1)) - set(nums))

print(common_elements([4, 9, 5, 9], [9, 4, 9, 8, 4]))   # [4, 9]
print(missing_numbers([4, 3, 2, 7, 8, 2, 3, 1], 8))     # [5, 6]
```

- Lines 1–8: Set algebra is built from membership tests. Intersection iterates over the **smaller** set and looks each element up in the larger, so it costs `O(min(|a|, |b|))`; difference must test every element of the left set. The printed order of small integer sets happens to look sorted, but set order is not guaranteed; sort when order matters.
- Lines 10–12: Building the two sets is `O(n + m)`, the intersection `O(min)`, and sorting the result `O(r log r)` for `r` common values. Compare the nested-loop version, `O(nm)`.
- Lines 14–16: Difference against the full range finds what is missing in `O(n)`. ([Bit Manipulation](https://sanoy24.github.io/dsa-academy-site/bit-manipulation/index.md) and in-place marking give `O(1)`-space versions.)

### Listing 4: Hashability rules in action

```python
print(hash(5), hash("abc") == hash("abc"))   # 5 True (equal objects, equal hashes)

d = {1: "a", 1.0: "b", True: "c"}
print(d)                                      # {1: 'c'}  one key: 1 == 1.0 == True

try:
    {[1, 2]: "x"}
except TypeError as e:
    print("TypeError:", e)                    # TypeError: unhashable type: 'list'

pos = {(0, 0): "start", (2, 3): "goal"}       # tuples of ints are hashable
print(pos[(2, 3)])                            # goal

seen = {frozenset({"a", "b"})}                # a set of sets needs frozenset
print(frozenset({"b", "a"}) in seen)          # True (order does not matter)

from dataclasses import dataclass

@dataclass(frozen=True)
class Point:
    x: int
    y: int

print({Point(1, 2): "p"}[Point(1, 2)])        # p  (frozen: hashable and safe)
```

- Line 1: Small integers hash to themselves. A string's hash is the same within one run of Python, but string hashes are randomized between runs, so never store or print them as if they were stable.
- Lines 3–4: Equal keys collapse into one entry: the first key object (`1`) is kept and the last value (`"c"`) wins.
- Lines 6–9: Lists are mutable and therefore unhashable. Convert to a tuple to use one as a key.
- Lines 11–15: Tuples are the usual composite key (grid coordinates, pairs, states). For an unordered collection as a key, use `frozenset`.
- Lines 17–24: A frozen dataclass generates `__eq__` and `__hash__` from its fields and forbids assigning to them, so its instances can never become unfindable keys.

## What it costs

| Operation | Best | Average | Worst | Space | Why |
| --- | --- | --- | --- | --- | --- |
| Lookup, insert, delete (`dict`, `set`) | `O(1)` | `O(1)` | `O(n)` | `O(n)` total | Hash the key, go to its slot, compare with the few candidates there. Average: a good hash spreads keys so each slot has `O(1)` expected candidates. Worst: all `n` keys collide and every comparison is needed. |
| Insert, including resizing | – | `O(1)` amortized | `O(n)` for the insert that triggers a resize | `O(n)` | A resize re-inserts every key into a table a constant factor larger; growth by a factor makes total resize work `O(n)` over `n` insertions. |
| Hashing a key of size `k` | – | – | `O(k)` | `O(1)` | The hash reads the whole key (all characters of a string, all elements of a tuple). "`O(1)` per operation" assumes small keys. |
| Iteration over all items | – | – | `O(n)` | `O(1)` | CPython's dict stores entries in a dense array in insertion order, so iteration visits each entry once. |
| Union / intersection / difference | – | `O(\|s\| + \|t\|)` / `O(min(\|s\|, \|t\|))` / `O(\|s\|)` | – | size of the result | Each is a sequence of membership tests and insertions, one per element of the set(s) iterated. |
| Build from `n` items (`set(xs)`, `Counter(xs)`) | – | `O(n)` | `O(n²)` if everything collides | `O(n)` | `n` insertions at `O(1)` average each. |
| Two sum, duplicates, grouping (this chapter's problems) | – | `O(n)` expected | – | `O(n)` | One pass with one or two `O(1)`-average hash operations per element. |

`n` is the number of stored keys. **Theory versus practice:** the `O(n)` worst case is real (the constant-hash experiment shows it), but with Python's built-in hashes and randomized string hashing it does not occur in ordinary use. The practical costs are memory (4–5× a list) and the constant factor of hashing, which is why `[0] * 26` beats a dict for counting lowercase letters.

## Worked examples

### Counting votes with a dict

Trace `char_counts` style counting on the votes `["bo", "ann", "bo", "cy", "bo", "ann"]` and find the winner. Then answer: how much work did it take, and how would a list-only approach compare?

**Step 1.** **"bo":** not in the dict; `counts.get("bo", 0) + 1` stores 1. **"ann":** stores 1. Dict: `{bo: 1, ann: 1}`.

**Step 2.** **"bo":** found; becomes 2. **"cy":** new; 1. **"bo":** 3. **"ann":** 2. Final: `{bo: 3, ann: 2, cy: 1}`.

**Step 3.** **Winner:** `max(counts, key=counts.get)` scans the 3 entries and returns `"bo"`. Ties would go to the first key in insertion order.

**Step 4.** **Cost:** 6 votes, 6 lookups and 6 updates, each `O(1)` average, plus one pass over the distinct names: `O(n)`. A list-only version (for each vote, scan a list of `[name, count]` pairs) costs `O(n × d)` for `d` distinct names, up to `Θ(n²)` when most names are distinct.

**Takeaway:** A frequency map is the basic hash-table tool: one pass, `get(key, 0) + 1`, or `Counter`.

### Two sum, traced

Trace `two_sum([3, 2, 4], 6)` and show what goes wrong if each value is inserted into the dict **before** checking for its partner.

**Step 1.** **i = 0, x = 3:** need 3. The dict is empty, so no. Insert `{3: 0}`.

```text
array: [3, 2, 4]
i -> index 0
```

**Step 2.** **i = 1, x = 2:** need 4. Not present. Insert: `{3: 0, 2: 1}`.

```text
array: [3, 2, 4]
i -> index 1
```

**Step 3.** **i = 2, x = 4:** need 2. Present at index 1. Return `[1, 2]`: `2 + 4 = 6`.

```text
array: [3, 2, 4]
i -> index 2
highlighted indexes: 1, 2
```

**Step 4.** **Insert-first bug:** at i = 0, insert `{3: 0}` and then look for `6 − 3 = 3`: it is there, at index 0, so the function returns `[0, 0]`, using the same element twice. Checking before inserting guarantees the partner comes from an **earlier** index.

**Step 5.** **Why one pass suffices:** if the answer is the pair `i < j`, then when the loop reaches `j`, the value at `i` is already in the dict (it was inserted at step `i`), so the lookup for `target − nums[j]` succeeds. The loop never misses a pair; it finds each pair at its later index. Duplicate values overwrite the stored index, which is harmless: any index of the needed value gives a valid pair.

**Takeaway:** Turn "search for a partner" into "look up the partner". Check before you insert when an element must not pair with itself.

### Grouping anagrams by a canonical key

Group `["eat", "tea", "tan", "ate", "nat", "bat"]` into anagram groups. Choose a key that is equal exactly for anagrams, trace the grouping, and compare the cost of two key choices.

**Step 1.** **Key idea:** two words are anagrams exactly when they have the same letters with the same counts. Sorting the letters produces the same string for all anagrams and different strings otherwise: `"eat"`, `"tea"`, `"ate"` all sort to `"aet"`.

**Step 2.** **Trace with `key = "".join(sorted(w))`:** eat → aet: `{aet: [eat]}`; tea → aet: `[eat, tea]`; tan → ant: new group; ate → aet: `[eat, tea, ate]`; nat → ant: `[tan, nat]`; bat → abt: new group.

**Step 3.** **Result:** `[["eat", "tea", "ate"], ["tan", "nat"], ["bat"]]`, in the order the groups were first seen (dict insertion order).

**Step 4.** **Cost with sorted keys:** each word of length `k` costs `O(k log k)` to sort and `O(k)` to hash: `O(n k log k)` total for `n` words. **With count keys:** `tuple` of 26 letter counts costs `O(k + 26)` per word: `O(n k)` total. For short words the sort is faster in practice; for long words the counts win.

**Step 5.** **Why not compare every pair of words?** That is `O(n²)` comparisons. The hash map lets each word find its group in one lookup, which is the general trick: **if "same group" can be expressed as "same canonical key", group with a dict instead of comparing pairs.**

**Takeaway:** Design a hashable canonical key that is equal exactly for the items you want to treat as the same; then grouping is one dict pass.

### Longest consecutive run in O(n)

Find the length of the longest run of consecutive integers in `[100, 4, 200, 1, 3, 2]` (the values need not be adjacent in the list). Do it in `O(n)` expected time and prove that the nested loop does not make it quadratic.

**Step 1.** **Sorting** gives `O(n log n)`: sort, then scan for runs. To beat it, avoid sorting: put every value in a set for `O(1)` membership.

**Step 2.** **Only start counting at the start of a run.** A value `x` starts a run exactly when `x − 1` is **not** in the set. From each start, count upward while `x + 1, x + 2, …` are present.

```text
array: [1, 2, 3, 4, 100, 200]
highlighted indexes: 0, 4, 5
```

**Step 3.** **Trace.** 100: 99 absent, so it starts a run; 101 absent: length 1. 4: 3 present, skip. 200: start, length 1. 1: 0 absent, start; 2, 3, 4 present, 5 absent: length 4. 3 and 2: their predecessors are present, skip. Answer **4**.

**Step 4.** **Why it is `O(n)`.** The inner `while` loop looks like it could make this `O(n²)`. But it only runs from run starts, and from a start it walks through that run's members. Every value belongs to exactly one maximal run, so across the whole algorithm each value is stepped over by the inner loop at most once. Total work: `n` start checks plus at most `n` inner steps, `O(n)` expected. Without the start check (counting up from every value), the input `1, 2, …, n` costs `n + (n − 1) + … = Θ(n²)`.

**Takeaway:** A set turns "is `x` present?" into `O(1)`. To keep a nested loop linear, start the inner loop only where it cannot repeat another start's work, and argue by charging each step to one element.

## Mistakes and edge cases

### `d[k]` on a missing key

Raises `KeyError`. Use `d.get(k, default)`, `k in d` first, `defaultdict`, or `Counter` (missing counts are 0). Note that `Counter` lookups do **not** insert the missing key, but `defaultdict` lookups **do**: `if groups[k]:` on a `defaultdict(list)` silently adds `k`.

### Using a list or a set as a key

`TypeError: unhashable type`. Convert with `tuple(...)` or `frozenset(...)`. For anagram-style keys, `tuple(sorted(w))` or `"".join(sorted(w))`.

### Mutating a key after inserting it

The key stays in the slot computed from its old hash and becomes unreachable by any lookup. Use immutable keys (tuples, frozen dataclasses).

### `1`, `1.0` and `True` are one key

Equal values must hash equally, so they collapse into one entry. Similarly `0`, `0.0`, `-0.0` and `False`. Keep key types consistent.

### Changing a dict's size while iterating

`RuntimeError: dictionary changed size during iteration`. Iterate over `list(d)` or build a new dict with a comprehension.

### "Hash tables are always O(1)"

`O(1)` is the average with a good hash; the worst case is `O(n)` per operation (4,000 constant-hash keys took 1.94 s to insert against 0.001 s). Hashing a key also costs time proportional to its length.

### "Sets keep their elements in order"

Dicts keep insertion order (since 3.7); sets do not. Small-integer sets often print in sorted order by coincidence of their hashes, which hides the bug until the values change. Sort explicitly.

### Missing the hash-map optimization

Signals: a nested loop whose inner loop **searches** for something (a partner, a previous occurrence, a matching item); "seen before", "duplicate", "count", "frequency", "group", "anagram", "pair with sum". Ask: "what would I look up if I could look anything up in `O(1)`?". Then say the trade: `O(n)` extra memory for an `O(n)` factor of time.

### Reaching for a hash map when order matters

If the problem needs the smallest key, ranges or "next larger key", a hash map forces a full scan. Sort, use `bisect`, a heap, or a tree.

## Summary

- A **map** stores unique keys with values; a **set** stores unique keys. A **hash table** implements both: hash the key to a slot, then confirm with `==`.
- **Costs:** lookup, insert and delete are `O(1)` on average, `O(n)` in the worst case (everything collides). Resizing by a factor keeps insertion `O(1)` amortized.
- **Collisions are unavoidable** (pigeonhole; birthday paradox: 23 keys in 365 slots collide with probability 50.7%), so every table resolves them; lookups compare keys after hashing.
- **Keys must be hashable:** equal keys have equal hashes, and a key's hash must not change while stored. Lists, sets and dicts are not hashable; use `tuple` or `frozenset`. `1`, `1.0` and `True` are one key.
- **Python:** `dict` keeps insertion order, `set` has none. `d.get(k, 0)`, `Counter`, `defaultdict(list)`. Do not change a dict's size while iterating over it.
- **The pattern:** replace an inner loop that searches with a lookup ("have I seen `target − x`?"), trading `O(n)` memory for an `O(n)` factor of time.
- **Canonical keys** group items that should be treated as equal (sorted letters or letter counts for anagrams).
- **Not for order:** no min/max, ranges or successors without a full scan; use sorting, `bisect`, heaps or trees. Hash tables use 4–5× a list's memory.

### Templates

#### Seen before / complement lookup

```python
seen = {}
for i, x in enumerate(nums):
    if target - x in seen:          # check first
        return [seen[target - x], i]
    seen[x] = i                     # then record
```

#### Frequency map

```python
counts = {}
for x in items:
    counts[x] = counts.get(x, 0) + 1
# or: counts = Counter(items)
```

#### Group by canonical key

```python
from collections import defaultdict
groups = defaultdict(list)
for item in items:
    groups[canonical(item)].append(item)
result = list(groups.values())
```

#### Count subarrays with sum k

```python
seen = {0: 1}
prefix = count = 0
for x in nums:
    prefix += x
    count += seen.get(prefix - k, 0)
    seen[prefix] = seen.get(prefix, 0) + 1
```

## Practice problems

### Contains duplicate

- Level: beginner
- Patterns: Hash map counting / lookup
- On the page: https://sanoy24.github.io/dsa-academy-site/hash-tables/#pr-hash-tables-contains-duplicate

Return `True` if any value appears at least twice in `nums`, and `False` if every value is distinct.

#### Examples

```text
nums = [1, 2, 3, 1]
=> True

nums = [1, 2, 3, 4]
=> False

nums = []
=> False
```

#### Constraints

- `0 ≤ n ≤ 10⁵`
- `−10⁹ ≤` `nums[i]` `≤ 10⁹`

#### Hints

1. The brute force compares every pair. What is it really searching for at each step?
2. For each value, ask "have I seen this before?". Which structure answers that in `O(1)`?
3. Add values to a set as you go; return `True` as soon as one is already there.

#### Brute force

Compare every pair.

```python
def contains_duplicate(nums):
    for i in range(len(nums)):
        for j in range(i + 1, len(nums)):
            if nums[i] == nums[j]:
                return True
    return False
```

Time: `Θ(n²)`. Space: `O(1)`.

#### Optimized solution

A set of values seen so far; stop at the first repeat.

```python
def contains_duplicate(nums):
    seen = set()
    for x in nums:
        if x in seen:
            return True
        seen.add(x)
    return False
```

Time: `O(n)` expected. Space: `O(n)`.

#### Why it works

**Invariant:** before processing index `i`, `seen` contains exactly the values at indices `0 … i − 1`. If `nums[i]` is in `seen`, an earlier index holds the same value: a duplicate. If the loop finishes, every value was absent from the set of earlier values when it arrived, so all are distinct. One-liner: `len(set(nums)) < len(nums)`, also `O(n)` but without the early exit. Sorting and comparing neighbours gives `O(n log n)` time with `O(1)` extra space (in place): a good trade-off to mention.

### Two sum

- Level: easy
- Patterns: Hash map counting / lookup
- On the page: https://sanoy24.github.io/dsa-academy-site/hash-tables/#pr-hash-tables-two-sum

Given `nums` and `target`, return the indices `[i, j]` with `i < j` of two **different** elements that add up to `target`. Exactly one solution exists.

#### Examples

```text
nums = [2, 7, 11, 15], target = 9
=> [0, 1]

nums = [3, 2, 4], target = 6
=> [1, 2]

nums = [3, 3], target = 6
=> [0, 1]
```

- Not `[0, 0]`: an element cannot be used twice.

#### Constraints

- `2 ≤ n ≤ 10⁴`
- `−10⁹ ≤` `nums[i]`, `target` `≤ 10⁹`
- exactly one answer

#### Hints

1. For a fixed `x`, exactly one partner value works: `target − x`.
2. Instead of searching later elements for the partner, remember earlier elements and look the partner up.
3. Map value → index. Check for the partner **before** inserting the current value.

#### Brute force

Try every pair i < j.

```python
def two_sum(nums, target):
    for i in range(len(nums)):
        for j in range(i + 1, len(nums)):
            if nums[i] + nums[j] == target:
                return [i, j]
```

Time: `Θ(n²)`. Space: `O(1)`.

#### Optimized solution

One pass with a dict from value to index; look up target − x before inserting x.

```python
def two_sum(nums, target):
    index_of = {}
    for i, x in enumerate(nums):
        if target - x in index_of:
            return [index_of[target - x], i]
        index_of[x] = i
```

Time: `O(n)` expected. Space: `O(n)`.

#### Why it works

Let the answer be `i < j`. Every index before `j`, in particular `i`, has been inserted by the time the loop reaches `j`, so the lookup of `target − nums[j]` = `nums[i]` succeeds there, returning a valid pair (if a duplicate value overwrote the stored index, the stored index still holds the same value, so the pair is still valid). No earlier step can return a wrong answer, because a lookup only succeeds when an earlier, different index holds the partner. Checking before inserting is what guarantees "different".

**Alternative:** sort (value, index) pairs and use [two pointers](https://sanoy24.github.io/dsa-academy-site/two-pointers/index.md) from both ends: `O(n log n)` time. It is the better choice when the input is already sorted, where it needs only `O(1)` extra space.

### Group anagrams

- Level: medium
- Patterns: Hash map counting / lookup
- On the page: https://sanoy24.github.io/dsa-academy-site/hash-tables/#pr-hash-tables-group-anagrams

Group the strings in `words` so that each group contains exactly the words that are anagrams of one another (same letters, same counts). Return the groups in the order their first word appears, and each group's words in input order.

#### Examples

```text
words = ["eat", "tea", "tan", "ate", "nat", "bat"]
=> [["eat", "tea", "ate"], ["tan", "nat"], ["bat"]]

words = [""]
=> [[""]]

words = ["a"]
=> [["a"]]
```

#### Constraints

- `1 ≤ n ≤ 10⁴`
- `0 ≤` word length `≤ 100`
- lowercase English letters

#### Hints

1. Comparing every pair of words is `O(n²)` comparisons. Can each word compute something that identifies its group?
2. All anagrams have the same sorted letters.
3. Use a dict from that key to a list of words; dict insertion order gives the required group order.

#### Brute force

For each word, compare it with the first word of every existing group (via sorted letters); append to the matching group or start a new one.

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

Time: `O(n × g × k log k)` for `g` groups: up to `O(n² k log k)`. Space: `O(nk)`.

#### Optimized solution

A dict keyed by a canonical form: a tuple of 26 letter counts.

```python
from collections import defaultdict

def group_anagrams(words):
    groups = defaultdict(list)
    for w in words:
        counts = [0] * 26
        for c in w:
            counts[ord(c) - ord("a")] += 1
        groups[tuple(counts)].append(w)   # equal exactly for anagrams
    return list(groups.values())
```

Time: `O(n × (k + 26))` = `O(nk)` for word length `k`. Space: `O(nk)`.

#### Why it works

Two words are anagrams if and only if every letter occurs the same number of times in both, which is exactly when their 26-count tuples are equal. So the dict puts two words in the same list exactly when they are anagrams. Each word costs `O(k)` to count and `O(26)` to build and hash its key. `defaultdict` preserves insertion order, so groups appear in the order of their first word, and words are appended in input order.

The sorted-letters key `"".join(sorted(w))` is equally correct and simpler to write; it costs `O(k log k)` per word. Either is acceptable in an interview; mention the trade-off.

### Longest consecutive sequence

- Level: hard
- Patterns: Hash map counting / lookup
- On the page: https://sanoy24.github.io/dsa-academy-site/hash-tables/#pr-hash-tables-longest-consecutive

Given an unsorted list of integers, return the length of the longest set of values that form a run of consecutive integers (`x, x + 1, …, x + L − 1`, all present). The values can appear anywhere in the list. Your algorithm must run in `O(n)` expected time.

#### Examples

```text
nums = [100, 4, 200, 1, 3, 2]
=> 4

nums = [0, 3, 7, 2, 5, 8, 4, 6, 0, 1]
=> 9

nums = []
=> 0
```

- The run 1, 2, 3, 4.
- 0 to 8; the duplicate 0 does not count twice.

#### Constraints

- `0 ≤ n ≤ 10⁵`
- `−10⁹ ≤` `nums[i]` `≤ 10⁹`

#### Hints

1. Sorting solves it in `O(n log n)`. To do better, you need `O(1)` "is `x` present?" checks.
2. From any value you could count upward while the next value is present. Why is doing that from every value too slow?
3. Only count upward from values `x` for which `x − 1` is absent: the starts of runs.

#### Brute force

Sort, then scan, counting the current run and skipping duplicates.

```python
def longest_consecutive(nums):
    if not nums:
        return 0
    nums = sorted(nums)
    best = run = 1
    for a, b in zip(nums, nums[1:]):
        if b == a + 1:
            run += 1
        elif b != a:                    # equal values neither extend nor break
            run = 1
        best = max(best, run)
    return best
```

Time: `O(n log n)`. Space: `O(n)` for the sorted copy.

#### Optimized solution

Put the values in a set; from each run start (x − 1 absent) count upward.

```python
def longest_consecutive(nums):
    present = set(nums)
    best = 0
    for x in present:
        if x - 1 not in present:        # x starts a run
            length = 1
            while x + length in present:
                length += 1
            best = max(best, length)
    return best
```

Time: `O(n)` expected. Space: `O(n)`.

#### Why it works

**Correctness.** Every maximal run `x, …, x + L − 1` has a unique start `x` with `x − 1` absent. The loop visits that start and counts upward until the first absent value, measuring exactly `L`. Non-starts are skipped, and every run is measured once, so `best` is the maximum length.

**Linear time.** The outer loop runs `u ≤ n` times (once per distinct value), each with one `O(1)` check. The inner loop runs only from starts, and from the start of a run of length `L` it performs `L − 1` successful lookups and one failing one. The runs partition the distinct values, so the successful lookups total at most `u` over the whole run, and the failing ones at most one per run. Total: `O(n)` expected. Iterating over the set rather than `nums` also avoids re-scanning a long run once for each duplicate of its start.

### Insert, delete and get-random in O(1)

- Level: interview
- Patterns: Data-structure design, Hash map counting / lookup
- On the page: https://sanoy24.github.io/dsa-academy-site/hash-tables/#pr-hash-tables-randomized-set

Design `RandomizedSet` with `insert(x)` (returns `True` if `x` was absent and is now added), `remove(x)` (returns `True` if `x` was present and is now removed) and `get_random()` (returns a uniformly random element; called only when the set is non-empty). **Each operation must be `O(1)` on average.**

#### Examples

```text
insert(1), remove(2), insert(2), get_random(), remove(1), insert(2), get_random()
=> True, False, True, 1 or 2, True, False, 2

insert(5), insert(5)
=> True, False

insert(1), remove(1), remove(1)
=> True, True, False
```

#### Constraints

- `−2³¹ ≤ x < 2³¹`
- at most `2 × 10⁵` calls

#### Hints

1. A `set` gives `O(1)` insert and remove, but picking a random element of a set needs `O(n)` (`random.choice` needs indexing).
2. A list gives `O(1)` random choice and `O(1)` append, but removing from the middle is `O(n)`.
3. Use both: a list of values and a dict from value to its index in the list. To remove, move the **last** element into the removed element's slot, then pop the end.

#### Brute force

A plain set; get_random converts it to a list each time.

```python
import random

class RandomizedSet:
    def __init__(self):
        self.items = set()

    def insert(self, x):
        if x in self.items:
            return False
        self.items.add(x)
        return True

    def remove(self, x):
        if x not in self.items:
            return False
        self.items.remove(x)
        return True

    def get_random(self):
        return random.choice(list(self.items))   # O(n)
```

Time: `O(1)` insert/remove, `O(n)` get_random. Space: `O(n)`.

#### Optimized solution

A list for uniform random indexing plus a dict value → index; remove by swapping with the last element.

```python
import random

class RandomizedSet:
    def __init__(self):
        self.values = []            # the elements, in any order
        self.index_of = {}          # value -> its position in values

    def insert(self, x):
        if x in self.index_of:
            return False
        self.index_of[x] = len(self.values)
        self.values.append(x)
        return True

    def remove(self, x):
        if x not in self.index_of:
            return False
        i = self.index_of[x]
        last = self.values[-1]
        self.values[i] = last       # move the last element into the hole
        self.index_of[last] = i
        self.values.pop()           # O(1): remove from the end
        del self.index_of[x]
        return True

    def get_random(self):
        return random.choice(self.values)
```

Time: `O(1)` average for every operation. Space: `O(n)`.

#### Why it works

**Invariant:** `values` holds each element exactly once, and `index_of[v]` is the position of `v` in `values` for every element `v`. `insert` appends and records the new position. `remove` overwrites the removed element's slot `i` with the last element, updates that element's index to `i`, and pops the end: the list loses exactly `x` and stays gap-free, and every recorded index is still right. When `x` is itself the last element, `last` is `x`: the self-assignment and index update are harmless and `del` removes its entry, so the order of the two final lines matters (updating `index_of[last]` after `del` would re-insert `x`).

**Uniformity and cost.** `random.choice` picks an index uniformly from `0 … n − 1`, and the list holds each element once, so every element has probability `1/n`. Each operation does a constant number of dict operations (`O(1)` average) and list operations at the end (`O(1)` amortized). The trick, filling a hole with the last element instead of shifting, works whenever order does not matter.

Next chapter: [Inside a Hash Table: Hashing and Collisions](https://sanoy24.github.io/dsa-academy-site/hashing-internals/index.md)
