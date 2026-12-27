---
title: "Hash Map Patterns: Counting, Lookup, Grouping"
description: "The hash map patterns behind many interview problems: frequency maps, complement lookup, grouping by key and index maps. 6 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/hash-map-patterns/
chapter: 36
part: "Core Algorithms & Patterns"
label: Essential
prerequisites: ["hash-tables"]
updated: 2026-12-25
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Hash Map Patterns: Counting, Lookup, Grouping

Frequency maps, complement lookups and grouping by key.

Chapter 36 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Recognise the six questions a hash map answers in `O(1)` expected time (seen before? how many? where? which partner? which group? which earlier state?) and pick `set`, `Counter` or `dict` for each.
- Count frequencies three ways in Python and compare two multisets (anagrams, ransom note) in `O(n)`.
- Use **complement lookup** correctly: check before you insert, so each pair `i < j` is counted exactly once, including with duplicate values and when the complement is the value itself.
- Cut `O(n⁴)` to `O(n²)` by **meeting in the middle**: hash all sums of one half, look up the other half.
- Design a **canonical key** that is equal exactly when two items belong together, prove both directions, and spot keys that are not canonical (letter sums, float slopes).
- Use **two maps** for a one-to-one correspondence, and a map from a **state to its first index** to find the longest balanced subarray.

**Builds on:**

- [Hash Maps and Hash Sets](https://sanoy24.github.io/dsa-academy-site/hash-tables/index.md): You need `dict` and `set` with `O(1)` expected lookup, insert and delete, what makes a key hashable (tuples and `frozenset` are, lists are not), and the two sum idea: replace an inner search loop with a lookup.

## Introduction

A cloakroom attendant takes your coat, hangs it on hook 47 and gives you a ticket with 47 on it. When you come back, they do not search the racks: the ticket says where to go. A hash map is that ticket system for data. You hand it a key, and it tells you in one step whether it has seen the key and what is stored with it.

[Hash Tables](https://sanoy24.github.io/dsa-academy-site/hash-tables/index.md) explained how the ticket system works inside. This chapter is about using it. Most hash-map interview problems are one of a handful of shapes: "have I seen this before?", "how many of each?", "is the partner of this item already here?", "which items belong together?", "is this a one-to-one match?", "when did I first reach this state?". Once you recognise the shape, the code is a few lines. The hard part is the detail that makes those lines correct: the order of a lookup and an insert, what exactly the key is, and what happens with duplicates.

**Predict:** In `nums = [3, 3, 3]`, how many index pairs `i < j` have `nums[i] + nums[j] == 6`?

**Answer:** 3. **3**: the pairs (0, 1), (0, 2) and (1, 2). A set of values sees only "3", and a careless lookup that inserts before checking also counts each 3 with itself. Listing 2 counts pairs correctly by looking up first: the second 3 finds one earlier 3, the third finds two, total `0 + 1 + 2 = 3`.

## Six questions a hash map answers

A hash map replaces a search with a lookup. Searching an unsorted list for something costs `O(n)`; a lookup costs `O(1)` on average. So whenever a brute-force solution has an inner loop that **searches** for something it has already passed, ask which of these six questions the inner loop is answering:

The store and what goes in it follow from the question. The cost is the same for all six: `O(n)` expected time for `n` items and `O(n)` extra space, against `O(n²)` time and `O(1)` space for the nested loops they replace.

| question | store | what is stored | example |
| --- | --- | --- | --- |
| Have I seen `x` before? | `set` | the items so far | contains duplicate, first repeated character |
| How many times does `x` occur? | `Counter` / `dict` | item → count | anagram check, ransom note, majority |
| Is the partner of `x` already here? | `set` / `Counter` | items so far, looked up by **complement** | two sum, pairs with difference `k`, 4Sum II |
| Which items belong together? | `dict` of lists | canonical key → group | group anagrams, group shifted strings, points on a line |
| Is this a one-to-one match? | two `dict`s | `a → b` and `b → a` | isomorphic strings, word pattern |
| When did I first (or last) reach this state? | `dict` | state → index | nearby duplicate, longest balanced subarray |

The trade is always the same: `O(n)` extra memory buys an `O(n)` factor of time. If the interviewer adds "in `O(1)` extra space", the hash map is off the table and the usual alternatives are sorting followed by [Two Pointers](https://sanoy24.github.io/dsa-academy-site/two-pointers/index.md), or a counting array when the values are small ([Counting, Radix and Bucket Sort](https://sanoy24.github.io/dsa-academy-site/linear-time-sorts/index.md)).

## Frequency maps

A **frequency map** (also called a multiset or bag) records how many times each value occurs. Python offers three ways to build one (listing 1). All three are `O(n)` expected; they differ only in constant factors:

Measured in CPython 3.13. `Counter(iterable)` counts in a C loop, so it is the fastest and also the shortest to write. A plain list indexed by `ord(ch) − 97` is the right choice when you must update counts one at a time (in a sliding window, say) and the alphabet is fixed.

| `10⁶` integers in `range(1000)` | time |
| --- | --- |
| `Counter(nums)` | 0.055 s |
| `d[x] = d.get(x, 0) + 1` in a loop | 0.088 s |
| `if x in d: d[x] += 1 else: d[x] = 1` | 0.100 s |
| `defaultdict(int)` with `d[x] += 1` | 0.134 s |
| 26-slot list for `10⁶` lowercase letters | 0.061 s (and `Counter(s)` 0.042 s) |

Two frequency maps answer **multiset** questions. `s` and `t` are anagrams exactly when `Counter(s) == Counter(t)`. A ransom note can be cut from a magazine exactly when every letter is needed at most as often as the magazine has it: for every `c`, `need[c] ≤ have[c]` (since Python 3.10, `Counter(note) <= Counter(magazine)` says this in one expression). Both are `O(n + m)`, against `O(n log n)` for sorting both strings.

> **What Counter does with missing and negative counts**
>
> - `c[x]` for a missing `x` returns 0 and does **not** insert it; `x in c` is still `False`.
> - `c[x] -= 1` can make a count 0 or negative, and the key stays. `len(c)` then counts keys whose count is 0. Delete a key when its count reaches 0 if you use `len` as "number of distinct values" (the sliding-window chapter relies on this).
> - `c1 - c2` keeps only **positive** results; `c1.subtract(c2)` keeps zeros and negatives. `c.most_common(k)` returns the `k` largest counts in `O(d log k)` for `d` distinct values.

## Complement lookup: check before you insert

Two sum asks for `i < j` with `aᵢ + aⱼ = t`. For each `j`, the partner it needs is the **complement** `t − aⱼ`, and the question is "has the complement appeared at an index before `j`?". The map holds exactly the items before `j` if, at each step, you **look up first and insert second**:

```python
for j, x in enumerate(nums):
    if target - x in seen:      # 1. partners among indices < j
        ...
    seen[x] = j                 # 2. only now does x become a partner
```

> **Every pair i < j is considered exactly once**
>
> **Invariant:** when the loop reaches index `j`, the map contains exactly the items at indices `0 … j − 1`. It holds before the loop (empty map, no earlier items) and is kept by inserting `aⱼ` after the lookup. So the lookup at step `j` examines exactly the pairs `(i, j)` with `i < j`. Every pair `i < j` is examined at step `j` and at no other step, because at step `i` the item `aⱼ` was not yet in the map. Hence nothing is missed and nothing is counted twice, and an item is never paired with itself.

**Counting pairs with duplicates.** To count the pairs rather than find one, store counts: at step `j`, add `seen[t − x]` (how many earlier items are the complement) to the answer, then increment `seen[x]` (listing 2). On `[3, 3, 3]` with `t = 6` this adds 0, 1, 2. Insert-then-check would add 1, 2, 3 = 6: each 3 is paired with itself as well.

**Other complements.** The complement is whatever the condition forces the partner to be. Difference `k`: the partner of `x` is `x − k` or `x + k`. Sum divisible by `m`: the partner's remainder is `(m − x mod m) mod m`. XOR equal to `t`: the partner is `x ⊕ t`. In each case the lookup must be exact equality, because that is all a hash map can answer. "Closest to `t`" or "at most `t`" are **order** questions, and a hash map cannot answer them: sort and use two pointers or binary search.

### Meet in the middle

Given four lists `A, B, C, D` of length `n`, count the tuples with `a + b + c + d = 0`. Four nested loops cost `n⁴`. Three loops plus a lookup in a `Counter` of `D` cost `n³`. The better split is **two and two**: count every sum `a + b` in a `Counter` (`n²` entries), then for every `c + d` add the number of stored sums equal to `−(c + d)`. Total `O(n²)` time and `O(n²)` space (listing 6). Measured at `n = 200`: the `n³` version 1.16 s, the `n²` version 0.0066 s.

This is the general **meet in the middle** idea: split the choices into two halves, enumerate each half separately, and join the halves through a hash map on the value that must match. It turns `k^n` subset enumeration into about `2 · k^(n/2)`, which is how subset-sum problems with `n ≈ 40` are solved.

## Grouping by a canonical key

To put items into groups of "equivalent" items, map each item to a **canonical key** and collect items with equal keys: `groups[key(x)].append(x)`. The key must satisfy one condition, in both directions:

```text
x and y belong to the same group   ⇔   key(x) == key(y)
```

⇐: items with the same key really belong together (no false merges). ⇒: items that belong together always get the same key (no false splits).

| groups | canonical key | cost per item of length k |
| --- | --- | --- |
| anagrams | `"".join(sorted(w))` or a 26-count tuple | `O(k log k)` / `O(k)` |
| strings equal up to a shift (`"abc"`, `"bcd"`, `"xyz"`) | tuple of differences `(w[i] − w[0]) mod 26` | `O(k)` |
| points on one line through a fixed point | reduced direction `(dy/g, dx/g)` with a fixed sign, `g = gcd` | `O(log C)` |
| same multiset of numbers | `tuple(sorted(nums))` or `frozenset(Counter(nums).items())` | `O(k log k)` / `O(k)` |
| equal up to rotation | the lexicographically smallest rotation | `O(k²)` simple, `O(k)` with Booth's algorithm |

> **Keys that are not canonical**
>
> - **Sum of letter codes as an anagram key** fails ⇐: `"ad"` and `"bc"` both sum to `97 + 100 = 98 + 99 = 197`, but they are not anagrams. A key that loses information merges groups that should stay apart.
> - **`set(w)` as an anagram key** fails ⇐ too: `"aab"` and `"abb"` have the same set of letters.
> - **The slope as a float** fails ⇐: from `(0, 0)`, the points `(94911151, 94911150)` and `(94911152, 94911151)` give slopes that are different fractions but **equal doubles** (checked in CPython), so three points that are not on one line look collinear. Use the reduced integer pair.
> - **The unreduced pair `(dy, dx)`** fails ⇒: `(1, 2)` and `(2, 4)` are the same direction but different keys. Dividing by the gcd and fixing the sign (`dx > 0`, or `dx == 0` and `dy > 0`) makes it canonical.

The key must also be **hashable**: tuples of numbers or strings, `frozenset`, and strings are; lists, sets and dicts are not ([Hash Tables](https://sanoy24.github.io/dsa-academy-site/hash-tables/index.md)). Converting a 26-count list with `tuple(counts)` is the usual fix.

## One-to-one matches need two maps

Two strings are **isomorphic** when the characters of one can be renamed, consistently, to give the other: `"egg"` and `"add"` (e → a, g → d), but not `"foo"` and `"bar"`. The renaming must be a **bijection**: each character of `s` maps to one character of `t` (a function), and no two characters of `s` map to the same character of `t` (one-to-one).

One map `s → t` checks only the first condition. With `s` = `"ab"` and `t` = `"aa"`, the map `{a: a, b: a}` is consistent, yet the answer is No: two letters would be renamed to one. A second map `t → s` catches it, because `a` would have to map back to both `a` and `b` (listing 4). Equivalent check: the two strings are isomorphic exactly when, at every position `i`, the **first occurrence index** of `sᵢ` in `s` equals that of `tᵢ` in `t`.

The same structure solves "word pattern" (letters to words), and appears whenever a problem says "each … corresponds to exactly one …": translation tables, renaming variables, checking that a mapping can be inverted.

## Index maps and first occurrences of a state

Sometimes the map stores **where** something was seen. The last index answers "is there a duplicate within distance `k`?" (store `last[x] = i`, check `i − last[x] ≤ k`), as in [Asymptotic Notation](https://sanoy24.github.io/dsa-academy-site/asymptotic-notation/index.md). The first index answers "what is the longest stretch that …?", and the "something" can be a summary of the whole prefix, not a single item.

**Longest subarray with equally many 0s and 1s.** Walk through the array keeping a balance `b` = (number of 1s) − (number of 0s) so far; let `bⱼ` be the balance after the first `j` items, with `b₀ = 0`. The subarray of items `i + 1 … j` has equally many 0s and 1s exactly when `bⱼ − bᵢ = 0`, that is, when `bᵢ = bⱼ`. So for each `j`, the longest balanced subarray ending at `j` starts right after the **first** index `i` with `bᵢ = bⱼ`. Store the first index of each balance in a map, never overwrite it, and the answer is `max (j − first[bⱼ])` (listing 5).

> **Why first occurrence, and why the balance 0 is seeded at index 0**
>
> For a fixed end `j`, every `i` with `bᵢ = bⱼ` gives a balanced subarray of length `j − i`, and the longest one has the smallest such `i`. Keeping only the first index of each balance therefore loses nothing, while overwriting it with later indices would only shorten the answer. Seeding `first = {0: 0}` represents the empty prefix: without it, a balanced subarray that starts at the very beginning (`i = 0`) would never be found. Counterexample: `[0, 1]` has balances 0 (empty), −1, 0, so the answer 2 comes from `i = 0`.

The balance is a **prefix sum** of `+1/−1` values. Counting pairs of equal prefix states (instead of taking the longest) gives "count subarrays with sum `k`", which [Hash Tables](https://sanoy24.github.io/dsa-academy-site/hash-tables/index.md) solved; [Prefix Sums and Difference Arrays](https://sanoy24.github.io/dsa-academy-site/prefix-sums/index.md) develops the whole family (sums divisible by `k`, 2D sums, range updates). The state can also be a tuple, such as the pair of differences used in the mastery challenge, or a bitmask of letter parities.

## Costs, limits and alternatives

- **Expected, not guaranteed:** every bound here is `O(1)` **expected** per operation. Adversarial keys can make one table degrade to `O(n)` per lookup; [Hashing Internals](https://sanoy24.github.io/dsa-academy-site/hashing-internals/index.md) shows how Python's randomised string hashing defends against that. Integer keys are not randomised.
- **Memory:** a `dict` of `10⁶` integers used about 42 MB in chapter 19, five times a list. For values in a small known range, a list indexed by value does the same job faster and smaller.
- **No order:** a hash map cannot answer "closest", "at most", "smallest key above `x`" or "in sorted order" without a full scan. Sorting plus two pointers or binary search, a heap, or a balanced tree answers those.
- **Sorting is the space-saving alternative:** after sorting, equal items are adjacent (duplicates, groups) and pairs can be found with two pointers, in `O(n log n)` time and `O(1)` extra space beyond the sort. Sorting loses the original indices, so keep `(value, index)` pairs if the answer needs them.
- **Real uses:** word counts and histograms, deduplication in data pipelines, join operations in databases (a hash join is complement lookup: build a table on one side, probe it with the other), caches keyed by a request, and symbol tables in compilers.

## See it

*Interactive figure on the page: Two sum with the map drawn as a hash table: it fills as the scan moves, and each element looks up its partner before storing itself.*

```text
array: [0, -1, 0, 1, 0, -1, -2, -1]
highlighted indexes: 1, 7
```

Balances for `[0, 1, 1, 0, 0, 0, 1]` (+1 for a 1, −1 for a 0), starting with `b₀ = 0` for the empty prefix. Equal balances bracket a balanced subarray: `b₀ = b₄ = 0` gives items 1–4, `[0, 1, 1, 0]` (length 4), and `b₁ = b₇ = −1` gives items 2–7, `[1, 1, 0, 0, 0, 1]` (length 6), the longest.

```text
array: [∅, {3:1}, {3:2}, {3:3}]
```

Counting pairs with sum 6 in `[3, 3, 3]` with look-up-then-insert: the map before each step is ∅, then `{3: 1}`, then `{3: 2}`, so the lookups add 0, 1 and 2. The final map `{3: 3}` is never consulted for a pair. Total 3 = the pairs (0, 1), (0, 2), (1, 2).

```text
array: [abc → (0,1,2), bcd → (0,1,2), xyz → (0,1,2), az → (0,25), ba → (0,25)]
```

Canonical keys for "same string up to a shift": each letter's distance from the first letter, mod 26. `"az"` and `"ba"` share a key because `a → z` and `b → a` are both 25 steps forward (wrapping around).

## The code

### Listing 1: Three ways to build a frequency map

```python
from collections import Counter, defaultdict

def count_get(items):
    freq = {}
    for x in items:
        freq[x] = freq.get(x, 0) + 1   # missing key reads as 0
    return freq

def count_default(items):
    freq = defaultdict(int)            # int() == 0 for a missing key
    for x in items:
        freq[x] += 1
    return dict(freq)

words = 'the cat and the hat and the bat'.split()
print(count_get(words) == count_default(words) == Counter(words))   # True
print(Counter(words).most_common(2))   # [('the', 3), ('and', 2)]
print(Counter('listen') == Counter('silent'))                       # True
```

- Lines 3–7: `dict.get(x, 0)` returns 0 for a key not yet present, so the first occurrence stores 1. One hash lookup to read and one to write, `O(1)` expected each.
- Lines 9–13: `defaultdict(int)` calls `int()` to create a missing value. Careful: even **reading** `freq[x]` inserts `x` with 0, which matters if you later use `len(freq)` or iterate over it.
- Lines 16–18: `Counter` is a `dict` subclass that counts in C. Two counters are equal when every key has the same count, which is the multiset (anagram) test in `O(n)`.

### Listing 2: Count index pairs with a given sum (duplicates allowed)

```python
from collections import Counter

def count_pairs(nums, target):
    """Number of pairs i < j with nums[i] + nums[j] == target."""
    seen = Counter()                   # value -> how many times seen so far
    pairs = 0
    for x in nums:
        pairs += seen[target - x]      # partners at earlier indices
        seen[x] += 1                   # only now is x a partner for later items
    return pairs

print(count_pairs([3, 3, 3], 6))           # 3
print(count_pairs([1, 5, 7, -1, 5], 6))    # 3: (1,5), (1,5), (7,-1)
```

- Lines 5–6: `seen` holds the items **before** the current index. `Counter` returns 0 for a missing complement without inserting it.
- Line 8: Every earlier item equal to `target − x` forms one pair with the current item, so add how many there are, not just whether one exists.
- Line 9: Inserting after the lookup keeps the invariant "the map holds indices `< j`". Swapping lines 8 and 9 would pair each item with itself whenever `x + x == target`.

### Listing 3: Group strings that are shifts of each other

```python
from collections import defaultdict

def shift_key(w):
    """Distances of each letter from the first, mod 26: equal iff w is a shift."""
    return tuple((ord(c) - ord(w[0])) % 26 for c in w)

def group_shifted(words):
    groups = defaultdict(list)
    for w in words:
        groups[shift_key(w)].append(w)
    return list(groups.values())

print(group_shifted(['abc', 'bcd', 'acef', 'xyz', 'az', 'ba', 'a', 'z']))
# [['abc', 'bcd', 'xyz'], ['acef'], ['az', 'ba'], ['a', 'z']]
```

- Lines 3–5: Shifting every letter by the same amount leaves the distances between letters unchanged (mod 26), and different distance patterns cannot be shifts of each other. So the key is canonical in both directions. A tuple, because a list is not hashable. An empty string would fail on `w[0]`: here words are non-empty.
- Lines 7–11: One key computation (`O(k)` for a word of length `k`) and one append per word: `O(N)` expected for total length `N`. `dict` keeps insertion order, so groups appear in order of their first word.

### Listing 4: Isomorphic strings with two maps

```python
def isomorphic(s, t):
    if len(s) != len(t):
        return False
    s_to_t, t_to_s = {}, {}
    for a, b in zip(s, t):
        if s_to_t.get(a, b) != b or t_to_s.get(b, a) != a:
            return False               # a already maps elsewhere, or b is taken
        s_to_t[a] = b
        t_to_s[b] = a
    return True

print(isomorphic('egg', 'add'))     # True
print(isomorphic('ab', 'aa'))       # False: one map alone would say True
print(isomorphic('paper', 'title')) # True
```

- Line 4: Two directions: `s_to_t` makes the renaming a function, `t_to_s` makes it one-to-one.
- Lines 6–7: `get(a, b)` returns `b` when `a` is new, so the test only fails if `a` was already mapped to something other than `b`. The second test is the same check in the other direction.
- Line 13: With only `s_to_t`, `a → a` and `b → a` look consistent; `t_to_s` sees `a` mapped back to `a` and then asked to map to `b`.

### Listing 5: Longest subarray with equally many 0s and 1s

```python
def longest_balanced(bits):
    first = {0: 0}                     # balance 0 is reached by the empty prefix
    balance = best = 0
    for j, b in enumerate(bits, start=1):
        balance += 1 if b == 1 else -1
        if balance in first:
            best = max(best, j - first[balance])
        else:
            first[balance] = j         # keep the FIRST index only
    return best

print(longest_balanced([0, 1, 1, 0, 0, 0, 1]))   # 6
print(longest_balanced([0, 1]))                  # 2
print(longest_balanced([1, 1, 1]))               # 0
```

- Lines 2–3: `first[v]` = the smallest prefix length with balance `v`. The seed `{0: 0}` is the empty prefix, needed for subarrays that start at index 0.
- Lines 4–5: After `j` items, `balance` is (1s − 0s) among them: `bⱼ` in the text.
- Lines 6–9: If this balance was seen at prefix length `i`, items `i + 1 … j` are balanced, and the first `i` gives the longest such subarray ending here. Never overwrite: a later `i` only gives shorter subarrays.

### Listing 6: Meet in the middle: 4Sum count in O(n²)

```python
from collections import Counter

def four_sum_count(A, B, C, D):
    """Number of index tuples (i, j, k, l) with A[i] + B[j] + C[k] + D[l] == 0."""
    half = Counter(a + b for a in A for b in B)      # n^2 sums of the first half
    return sum(half[-(c + d)] for c in C for d in D) # n^2 lookups for the second

print(four_sum_count([1, 2], [-2, -1], [-1, 2], [0, 2]))   # 2
```

- Line 5: Every choice of `(i, j)` contributes its sum; the counter remembers how many choices give each sum. `n²` insertions.
- Line 6: A tuple works when `c + d = −(a + b)`, so for each of the `n²` choices of `(k, l)`, the number of matching first halves is `half[-(c + d)]`. Total `O(n²)` time, `O(n²)` space.

## What it costs

| Operation | Average | Worst | Space | Why |
| --- | --- | --- | --- | --- |
| frequency map of `n` items | `O(n)` expected | `O(n²)` if all keys collide | `O(d)` for `d` distinct keys | One insert or update per item, `O(1)` expected each. The worst case needs adversarial collisions (chapter 20). |
| multiset comparison (anagrams, ransom note) | `O(n + m)` | – | `O(σ)` for an alphabet of `σ` | Count both sides, then compare at most `σ` keys. |
| complement lookup (pairs with sum, difference, XOR) | `O(n)` | – | `O(n)` | One lookup and one insert per item; the invariant "map = items before `j`" examines each pair once without enumerating pairs. |
| meet in the middle, 4 lists of `n` | `O(n²)` | – | `O(n²)` | `n²` half sums stored, `n²` lookups. Against `O(n⁴)` brute force or `O(n³)` with one lookup. |
| grouping by a key, total input length `N` | `O(N)` plus the key cost | – | `O(N)` | One key per item; sorting the letters costs `O(k log k)` per word, counting `O(k)`. |
| first index of a state (longest balanced subarray) | `O(n)` | – | `O(n)` states | The balance takes at most `2n + 1` values; one lookup per prefix. |

**Theory against practice.** "`O(1)` per operation" hides a constant of tens of nanoseconds per hash, compare and memory access, plus about 40 bytes per entry. Measured: counting `10⁶` items took 0.055 s with `Counter` and 0.134 s with a `defaultdict` loop, the same `O(n)` with a 2.4× difference. Brute-force pair counting at `n = 4000` took 0.51 s against 0.0011 s for listing 2: there the difference is the algorithm, `n²/2` against `n`, and it grows with `n`.

## Worked examples

### Counting pairs when values repeat

Count the pairs `i < j` with `nums[i] + nums[j] == 6` in `nums = [1, 5, 7, -1, 5]` with listing 2, and check against the pairs listed by hand.

**Step 1.** **`j = 0`, `x = 1`:** need 5, `seen` is empty: +0. Then `seen = {1: 1}`.

**Step 2.** **`j = 1`, `x = 5`:** need 1, seen once: +1 (pair 0, 1). `seen = {1: 1, 5: 1}`.

**Step 3.** **`j = 2`, `x = 7`:** need −1: +0. **`j = 3`, `x = −1`:** need 7, seen once: +1 (pair 2, 3).

**Step 4.** **`j = 4`, `x = 5`:** need 1, seen once: +1 (pair 0, 4). Total **3**. By hand: (1, 5) at indices (0, 1) and (0, 4), and (7, −1) at (2, 3). The two 5s are never paired with each other, because `5 + 5 ≠ 6`.

**Takeaway:** Store counts, add `seen[complement]` before inserting: each pair is found once, at its larger index.

### Why one map is not enough for a one-to-one match

Is `pattern = "abba"` matched by the words `"dog dog dog dog"`? Run a one-map check and the two-map check (problem 2).

**Step 1.** **One map (letter → word):** a → dog, b → dog, b → dog (consistent), a → dog (consistent). It answers Yes.

**Step 2.** **The definition** requires a bijection: different letters must map to different words. Here a and b both map to "dog", so the correct answer is **No**.

**Step 3.** **Two maps:** after a → dog, the reverse map holds dog → a. At position 1, b → dog is new in the forward map, but the reverse map says dog → a ≠ b: reject.

**Step 4.** **Lengths:** also compare the number of letters and words first. `"aaa"` against `"dog dog"` passes both maps for the first two positions and must fail on length.

**Takeaway:** A function check uses one map; a one-to-one check needs the inverse map as well (or equal first-occurrence patterns).

### Longest balanced subarray, traced

Run listing 5 on `bits = [0, 1, 1, 0, 0, 0, 1]` and record `first` and `best`.

**Step 1.** **Start:** `first = {0: 0}`, balance 0.

```text
array: [0]
highlighted indexes: 0
```

**Step 2.** **`j = 1`** (bit 0): balance −1, new: `first[-1] = 1`. **`j = 2`** (bit 1): balance 0, seen at 0: best = 2 (items 1–2, `[0, 1]`).

```text
array: [0, -1, 0]
highlighted indexes: 0, 2
```

**Step 3.** **`j = 3`** (1): balance 1, new: `first[1] = 3`. **`j = 4`** (0): balance 0, seen at 0: best = 4 (items 1–4, `[0, 1, 1, 0]`).

```text
array: [0, -1, 0, 1, 0]
highlighted indexes: 0, 4
```

**Step 4.** **`j = 5`** (0): balance −1, first at 1: length 4. **`j = 6`** (0): −2, new. **`j = 7`** (1): −1, first at 1: length `7 − 1 = 6`, items 2–7 = `[1, 1, 0, 0, 0, 1]`, three 1s and three 0s. **best = 6**.

```text
array: [0, -1, 0, 1, 0, -1, -2, -1]
highlighted indexes: 1, 7
```

**Step 5.** **Check by hand:** the whole array has three 1s and four 0s, so 7 is impossible, and 6 is the answer. The longest stretch was found only at the last step, from the balance first seen at `j = 1`. Overwriting `first[-1]` with 5 at `j = 5` would have given `7 − 5 = 2` there instead of 6.

**Takeaway:** Equal prefix states bracket a balanced stretch; keeping the first index of each state gives the longest one ending at every position.

### Designing a meet-in-the-middle count

Four lists of `n = 500` integers each. Count tuples with `a + b + c + d = 0`. Compare the options by the number of basic steps.

**Step 1.** **Brute force:** `n⁴ = 6.25 × 10¹⁰` sums: hours in Python.

**Step 2.** **One lookup:** put `D` in a `Counter`, loop over `a, b, c`: `n³ = 1.25 × 10⁸` lookups, about two minutes in Python (the `n = 200` run took 1.16 s, and `(500/200)³ ≈ 15.6`).

**Step 3.** **Two and two:** `n² = 250,000` sums of `a + b` stored, `250,000` lookups of `−(c + d)`: well under a second. Memory: at most `250,000` distinct keys, about 10 to 20 MB.

**Step 4.** **Why not three and one?** The work is `n³ + n`, dominated by the larger half. Balancing the halves minimises the larger one: `max(n^a, n^(4−a))` is smallest at `a = 2`. **Correctness:** each tuple `(i, j, k, l)` is counted exactly once, at the lookup for `(k, l)`, through the count of the first-half sum it matches.

**Takeaway:** Split the choices into two equal halves joined by an exact-match condition; hash one half and probe with the other.

## Mistakes and edge cases

### Inserting before looking up

With `seen[x] += 1` before `pairs += seen[target - x]`, every `x` with `2x = target` is paired with itself. On `[3, 3, 3]`, target 6, the count becomes 6 instead of 3. In two sum, `[3]` with target 6 returns the pair (0, 0). Look up first.

### Reading a defaultdict to test membership

`if d[key] > 0` on a `defaultdict` inserts `key` with a zero value. Later `len(d)` or a loop over `d` sees phantom keys. Use `key in d` or `d.get(key, 0)` to test.

### A key that loses information

Letter sums, letter sets, lengths or float slopes merge items that do not belong together. Before using a key, try to construct two non-equivalent items with the same key; if you can, it is not canonical.

### "One map checks a one-to-one correspondence"

One map checks that the correspondence is a function. `"ab"` → `"aa"` passes it. One-to-one needs the reverse map (or a set of already-used targets).

### Zero, self-pairs and empty input

- **Difference `k = 0`:** the partner of `x` is `x` itself, so "pairs with difference 0" means values occurring at least twice; `x + k in set` would wrongly count every value.
- **The empty prefix:** forgetting `first = {0: 0}` misses every answer that starts at index 0.
- **Empty input:** `max()` of an empty sequence raises; give `default=0`.
- **Negative numbers:** `x % m` is non-negative in Python but negative in Java, C++ and JavaScript, so remainder keys need `((x mod m) + m) mod m` there.

### Reaching for a hash map when the problem needs order or O(1) space

"Closest sum", "at most `k`", "the `k`-th smallest" and "sorted output" are order questions; a hash map cannot answer them. And if the interviewer asks for `O(1)` extra space, say the hash-map solution first, then offer sorting plus two pointers and the time it costs (`O(n log n)`, and the original indices are lost).

## Summary

- **A hash map replaces a search with a lookup.** Ask which question the inner loop answers: seen before (set), how many (Counter), partner here (complement), which group (canonical key), one-to-one (two maps), first time in this state (state → index).
- **Frequency maps:** `Counter(iterable)` is fastest in Python (0.055 s for `10⁶` items vs 0.134 s with a `defaultdict` loop). Equal counters = same multiset. Missing keys read as 0; zero counts stay as keys.
- **Complement lookup:** look up `target − x` **before** inserting `x`. Invariant: the map holds exactly the earlier items, so each pair `i < j` is examined once, at `j`, and nothing pairs with itself. Store counts to count pairs with duplicates.
- **Meet in the middle:** split choices into two equal halves, hash one, probe with the other: 4Sum count in `O(n²)` instead of `O(n⁴)`.
- **Canonical keys:** same group ⇔ same key, both directions. Letter sums, letter sets and float slopes fail; sorted letters, count tuples and gcd-reduced directions work. Keys must be hashable (tuples).
- **One-to-one** needs two maps (or equal first-occurrence patterns): `"ab"` → `"aa"` passes one map.
- **First index of a prefix state** (balance, count differences) finds the longest balanced subarray: equal states at `i` and `j` bracket a balanced stretch. Seed the empty prefix.
- **Limits:** expected `O(1)` only; about 40+ bytes per entry; no order (closest, at most, sorted). Sorting plus two pointers is the `O(1)`-space, order-aware alternative.

### Templates

#### Count pairs by complement

```python
from collections import Counter

def count_pairs(nums, target):
    seen, pairs = Counter(), 0
    for x in nums:
        pairs += seen[target - x]      # look up first
        seen[x] += 1                   # insert second
    return pairs
```

#### Group by canonical key

```python
from collections import defaultdict

def group_by(items, key):
    groups = defaultdict(list)
    for x in items:
        groups[key(x)].append(x)       # key(x) == key(y) iff same group
    return list(groups.values())
```

#### Longest stretch between equal prefix states

```python
def longest_equal_states(items, step, start_state):
    first = {start_state: 0}           # the empty prefix
    state, best = start_state, 0
    for j, x in enumerate(items, start=1):
        state = step(state, x)
        if state in first:
            best = max(best, j - first[state])
        else:
            first[state] = j
    return best
```

## Practice problems

### Ransom note

- Level: beginner
- Patterns: Hash map counting / lookup
- On the page: https://sanoy24.github.io/dsa-academy-site/hash-map-patterns/#pr-hash-map-patterns-ransom-note

Given strings `note` and `magazine` of lowercase letters, return `True` if `note` can be built from letters cut out of `magazine`, each letter of the magazine used at most once.

#### Examples

```text
note = "aa", magazine = "aab"
=> True

note = "aa", magazine = "ab"
=> False
```

- The note needs two `a`s; the magazine has one.

#### Constraints

- `1 ≤ len(note), len(magazine) ≤ 10⁵`
- lowercase English letters only

#### Hints

1. For each letter of the note, you could search the magazine and cross it out. What does that cost?
2. Only the number of each letter matters, not where it is.
3. Count the magazine's letters, then spend them on the note; fail as soon as a count would go negative.

#### Brute force

For each letter of the note, find and remove one copy in a list of the magazine's letters.

```python
def can_construct(note, magazine):
    letters = list(magazine)
    for ch in note:
        if ch not in letters:          # O(m) search
            return False
        letters.remove(ch)             # O(m) removal
    return True
```

Time: `O(n · m)`. Space: `O(m)`.

#### Optimized solution

Count the magazine, spend counts on the note.

```python
from collections import Counter

def can_construct(note, magazine):
    have = Counter(magazine)
    for ch in note:
        if have[ch] == 0:              # missing keys read as 0
            return False
        have[ch] -= 1
    return True
```

Time: `O(n + m)`. Space: `O(σ)`, at most 26 keys.

#### Why it works

The note can be built exactly when, for every letter `c`, the note needs `c` at most as often as the magazine has it. The loop maintains `have[c]` = copies of `c` not yet used. If some letter runs out (count 0 when needed), the note needs more copies than exist, so the answer is No; if the loop finishes, every letter of the note was matched to a distinct magazine letter. Equivalent one-liner since Python 3.10: `Counter(note) <= Counter(magazine)`.

### Word pattern

- Level: easy
- Patterns: Hash map counting / lookup
- On the page: https://sanoy24.github.io/dsa-academy-site/hash-map-patterns/#pr-hash-map-patterns-word-pattern

Given a `pattern` of letters and a string `s` of words separated by single spaces, return `True` if `s` follows the pattern: there is a one-to-one correspondence between the letters of the pattern and the words of `s`, so that replacing each letter with its word gives `s`.

#### Examples

```text
pattern = "abba", s = "dog cat cat dog"
=> True

pattern = "abba", s = "dog dog dog dog"
=> False

pattern = "aaa", s = "dog dog"
=> False
```

- `a` and `b` would both be "dog".
- Different lengths.

#### Constraints

- `1 ≤ len(pattern) ≤ 300`
- `1 ≤ len(s) ≤ 3000`
- words are non-empty lowercase strings

#### Hints

1. Split `s` into words first; if the counts differ, the answer is No.
2. A map from letters to words makes sure each letter always stands for the same word. Is that enough?
3. Also map words back to letters, so that no two letters share a word.

#### Brute force

For every pair of positions, the letters are equal exactly when the words are equal.

```python
def word_pattern(pattern, s):
    words = s.split()
    if len(words) != len(pattern):
        return False
    n = len(words)
    for i in range(n):
        for j in range(i + 1, n):
            if (pattern[i] == pattern[j]) != (words[i] == words[j]):
                return False
    return True
```

Time: `O(n² · w)` for words of length up to `w`. Space: `O(n w)`.

#### Optimized solution

Two maps, letter → word and word → letter.

```python
def word_pattern(pattern, s):
    words = s.split()
    if len(words) != len(pattern):
        return False
    to_word, to_letter = {}, {}
    for ch, w in zip(pattern, words):
        if to_word.get(ch, w) != w or to_letter.get(w, ch) != ch:
            return False
        to_word[ch] = w
        to_letter[w] = ch
    return True
```

Time: `O(n · w)` (hashing each word). Space: `O(n w)`.

#### Why it works

A one-to-one correspondence exists exactly when, for all positions `i, j`: letters equal ⇔ words equal (that is the brute force's test). The forward map enforces "letters equal ⇒ words equal": once a letter has a word, any other word for it is rejected. The reverse map enforces "words equal ⇒ letters equal". If neither check ever fails, both maps are consistent and inverse to each other, so they form the bijection. The length check comes first because `zip` would silently stop at the shorter sequence.

### Distinct pairs with difference k

- Level: medium
- Patterns: Hash map counting / lookup
- On the page: https://sanoy24.github.io/dsa-academy-site/hash-map-patterns/#pr-hash-map-patterns-k-diff-pairs

Given integers `nums` and `k ≥ 0`, return the number of **distinct value pairs** `(x, y)` with `x ≤ y`, `y − x = k`, where `x` and `y` occur at two different indices of `nums`.

#### Examples

```text
nums = [3, 1, 4, 1, 5], k = 2
=> 2

nums = [1, 3, 1, 5, 4], k = 0
=> 1

nums = [1, 2, 3, 4, 5], k = 1
=> 4
```

- (1, 3) and (3, 5). The two 1s give the same value pair once.
- (1, 1): 1 occurs twice.

#### Constraints

- `1 ≤ n ≤ 10⁴`
- `−10⁷ ≤ nums[i] ≤ 10⁷`
- `0 ≤ k ≤ 10⁷`

#### Hints

1. Duplicates must not be double-counted. What should you count over: indices or distinct values?
2. For `k > 0`, each distinct value `x` gives a pair exactly when `x + k` is also present.
3. `k = 0` is different: the partner is `x` itself, which must occur at a second index.

#### Brute force

Check every index pair and collect the value pairs in a set.

```python
def find_pairs(nums, k):
    found = set()
    n = len(nums)
    for i in range(n):
        for j in range(i + 1, n):
            x, y = min(nums[i], nums[j]), max(nums[i], nums[j])
            if y - x == k:
                found.add((x, y))
    return len(found)
```

Time: `O(n²)`. Space: `O(n)`.

#### Optimized solution

Count values; for `k > 0` test `x + k` for each distinct `x`; for `k = 0` count values with frequency ≥ 2.

```python
from collections import Counter

def find_pairs(nums, k):
    freq = Counter(nums)
    if k == 0:
        return sum(1 for c in freq.values() if c >= 2)
    return sum(1 for x in freq if x + k in freq)
```

Time: `O(n)` expected. Space: `O(n)`.

#### Why it works

A distinct value pair `(x, y)` with `y − x = k` is determined by its smaller value `x`, since `y = x + k`. **For `k > 0`:** `x ≠ y`, so the pair exists exactly when both values occur, at necessarily different indices. Iterating over the **distinct** values `x` and testing `x + k in freq` counts each value pair once, by its smaller member. **For `k = 0`:** `y = x`, and two different indices holding `x` exist exactly when `x` occurs at least twice. The case split matters: with `k = 0` the general test would count every value, because `x + 0` is always present.

### Max points on a line

- Level: hard
- Patterns: Hash map counting / lookup, Math / number theory
- On the page: https://sanoy24.github.io/dsa-academy-site/hash-map-patterns/#pr-hash-map-patterns-max-points-line

Given `n` **distinct** points with integer coordinates, return the largest number of them that lie on one straight line.

#### Examples

```text
points = [[1, 1], [2, 2], [3, 3]]
=> 3

points = [[1, 1], [3, 2], [5, 3], [4, 1], [2, 3], [1, 4]]
=> 4
```

- (3, 2), (4, 1), (2, 3), (1, 4) lie on `x + y = 5`.

#### Constraints

- `1 ≤ n ≤ 300`
- `−10⁴ ≤ x, y ≤ 10⁴`
- all points are distinct

#### Hints

1. Two points define a line. Checking every pair against every third point is `O(n³)`.
2. Fix one point `p`. Every other point `q` is on a line through `p`, determined by the direction from `p` to `q`. Group the other points by direction.
3. A float slope is not a safe key (precision, vertical lines). Reduce `(dx, dy)` by their gcd and fix the sign.

#### Brute force

For each pair, count points collinear with it using the integer cross product.

```python
def max_points(points):
    n = len(points)
    if n <= 2:
        return n
    best = 2
    for i in range(n):
        for j in range(i + 1, n):
            (x1, y1), (x2, y2) = points[i], points[j]
            count = 0
            for x, y in points:
                if (x2 - x1) * (y - y1) == (y2 - y1) * (x - x1):
                    count += 1         # cross product 0: on the line
            best = max(best, count)
    return best
```

Time: `O(n³)`. Space: `O(1)`.

#### Optimized solution

For each anchor, group the later points by reduced direction.

```python
from math import gcd
from collections import Counter

def max_points(points):
    n = len(points)
    if n <= 2:
        return n
    best = 1
    for i in range(n):
        x1, y1 = points[i]
        dirs = Counter()
        for j in range(i + 1, n):
            dx, dy = points[j][0] - x1, points[j][1] - y1
            g = gcd(dx, dy)                  # > 0: the points are distinct
            dx, dy = dx // g, dy // g
            if dx < 0 or (dx == 0 and dy < 0):
                dx, dy = -dx, -dy            # one sign per direction
            dirs[(dx, dy)] += 1
        if dirs:
            best = max(best, max(dirs.values()) + 1)
    return best
```

Time: `O(n² log C)`, `C` = coordinate range. Space: `O(n)`.

#### Why it works

**Canonical direction.** Points `q`, `r` lie on the same line through `p` exactly when the vectors `q − p` and `r − p` are parallel. Dividing `(dx, dy)` by `g = gcd(|dx|, |dy|)` gives the unique primitive vector on that line through the origin, up to sign, and the sign rule (`dx > 0`, or `dx == 0` and `dy > 0`) picks one of the two. So two points get the same key ⇔ they are on one line through `p`: the key is canonical both ways, and all integer, so no precision issue. (`math.gcd` returns a non-negative value for negative arguments, and `g > 0` because the points are distinct.)

**Every line is found.** Take an optimal line and let `p` be its point with the smallest index `i`. When `p` is the anchor, all other points of the line have larger indices and share one key, so that group plus `p` has the line's full size. Anchors only look at later points, which halves the work and loses nothing.

### Brick wall

- Level: interview
- Patterns: Hash map counting / lookup, Prefix sums
- On the page: https://sanoy24.github.io/dsa-academy-site/hash-map-patterns/#pr-hash-map-patterns-brick-wall

A wall has rows of bricks; `wall[r]` lists the widths of the bricks in row `r` from left to right, and every row has the same total width. Draw one vertical line from top to bottom that is not on the wall's two outer edges. The line crosses a brick unless it passes along an edge between two bricks of that row. Return the fewest bricks the line can cross.

#### Examples

```text
wall = [[1, 2, 2, 1], [3, 1, 2], [1, 3, 2], [2, 4], [3, 1, 2], [1, 3, 1, 1]]
=> 2

wall = [[1], [1], [1]]
=> 3
```

- At position 4, four of the six rows have an edge.
- No inner edges: the line crosses every row.

#### Constraints

- `1 ≤ rows ≤ 10⁴`
- total number of bricks `≤ 2 × 10⁴`
- row width up to `2³¹ − 1`

#### Hints

1. Trying every position from 1 to width − 1 is impossible: the width can be `2 × 10⁹`.
2. A line crosses as few bricks as possible where as many rows as possible have an edge.
3. Each row's inner edges are at the running sums of its widths, excluding the last. Count edge positions in a map.

#### Brute force

Collect every inner edge position, then for each position count the rows that have no edge there.

```python
def least_bricks(wall):
    edge_sets = []
    for row in wall:
        pos, edges = 0, set()
        for w in row[:-1]:
            pos += w
            edges.add(pos)
        edge_sets.append(edges)
    candidates = set().union(*edge_sets)
    if not candidates:
        return len(wall)
    return min(sum(1 for e in edge_sets if p not in e) for p in candidates)
```

Time: `O(E · R)` for `E` bricks and `R` rows. Space: `O(E)`.

#### Optimized solution

Count how many rows have an edge at each position; cross the rest.

```python
from collections import Counter

def least_bricks(wall):
    edges = Counter()
    for row in wall:
        pos = 0
        for w in row[:-1]:             # the last edge is the wall's outer edge
            pos += w
            edges[pos] += 1
    return len(wall) - max(edges.values(), default=0)
```

Time: `O(E)`. Space: `O(E)`.

#### Why it works

A line at position `p` (strictly inside the wall) crosses one brick in every row that has no edge at `p`, and none in a row that does. So the number crossed is `R − edges(p)`, where `edges(p)` is the number of rows with an inner edge at `p`. Positions with no edge in any row cross all `R` rows. Minimising `R − edges(p)` means maximising `edges(p)` over the positions that occur, which the counter records (each row's edges are distinct positions, so a row adds at most 1 to each). If no row has an inner edge, the answer is `R`, which `default=0` gives. The widths are never enumerated, so a huge width costs nothing.

### First unique number in a stream

- Level: interview
- Patterns: Hash map counting / lookup, Data-structure design
- On the page: https://sanoy24.github.io/dsa-academy-site/hash-map-patterns/#pr-hash-map-patterns-first-unique-stream

Design `FirstUnique(nums)` with `add(x)` and `show_first_unique()`, which returns the oldest value that has occurred exactly once so far, or −1 if there is none. Both operations should be `O(1)` amortized.

#### Examples

```text
q = FirstUnique([2, 3, 5]); q.show_first_unique(); q.add(5); q.show_first_unique(); q.add(2); q.show_first_unique(); q.add(3); q.show_first_unique()
=> 2, 2, 3, -1
```

#### Constraints

- up to `10⁵` initial values and `5 × 10⁴` calls
- `1 ≤ values ≤ 10⁸`

#### Hints

1. Counting tells you whether a value is unique, but not which unique value is oldest.
2. Keep the candidates in arrival order; values that stop being unique must leave that order.
3. A `dict` preserves insertion order and deletes in `O(1)`: use it as an ordered set of unique values.

#### Brute force

Keep the whole stream and counts; scan the stream for the first count of 1.

```python
from collections import Counter

class FirstUnique:
    def __init__(self, nums):
        self.stream = list(nums)
        self.count = Counter(nums)

    def add(self, x):
        self.stream.append(x)
        self.count[x] += 1

    def show_first_unique(self):
        for x in self.stream:          # O(n) per query
            if self.count[x] == 1:
                return x
        return -1

def run():
    q = FirstUnique([2, 3, 5])
    out = [q.show_first_unique()]
    for x in (5, 2, 3):
        q.add(x)
        out.append(q.show_first_unique())
    return out
```

Time: `O(1)` add, `O(n)` query. Space: `O(n)`.

#### Optimized solution

Counts plus an insertion-ordered dict holding exactly the unique values.

```python
from collections import Counter

class FirstUnique:
    def __init__(self, nums):
        self.count = Counter()
        self.unique = {}               # insertion-ordered set of unique values
        for x in nums:
            self.add(x)

    def add(self, x):
        self.count[x] += 1
        if self.count[x] == 1:
            self.unique[x] = None      # newest unique value goes last
        elif self.count[x] == 2:
            del self.unique[x]         # no longer unique; O(1)

    def show_first_unique(self):
        return next(iter(self.unique), -1)

def run():
    q = FirstUnique([2, 3, 5])
    out = [q.show_first_unique()]
    for x in (5, 2, 3):
        q.add(x)
        out.append(q.show_first_unique())
    return out
```

Time: `O(1)` add and query (amortized). Space: `O(n)`.

#### Why it works

**Invariant:** `unique` contains exactly the values with count 1, in the order of their first occurrence. A value enters when its count becomes 1 (its first occurrence, appended at the end) and leaves when its count becomes 2; later occurrences change nothing. Since every value in `unique` entered at its first occurrence and `dict` keeps insertion order, the first key is the oldest value with count 1. Deleting from a `dict` is `O(1)` and later iteration skips the hole; CPython compacts the table on resize, so `next(iter(...))` is `O(1)` amortized. An `OrderedDict` or a doubly linked list plus a map gives the same with worst-case `O(1)`.

Next chapter: [Two Pointers](https://sanoy24.github.io/dsa-academy-site/two-pointers/index.md)
