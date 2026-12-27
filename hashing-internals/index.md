---
title: "Inside a Hash Table: Hashing and Collisions"
description: "Inside a hash table: hash functions, chaining, linear probing, tombstones, load factor and resizing, with a visualizer. 5 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/hashing-internals/
chapter: 20
part: "Data Structures"
label: Essential
prerequisites: ["hash-tables","amortized-analysis"]
updated: 2026-12-24
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Inside a Hash Table: Hashing and Collisions

Hash functions, chaining, open addressing, load factor and resizing.

Chapter 20 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- State what makes a hash function good (deterministic, fast, spreads keys evenly, uses the whole key) and show with counterexamples how weak hash functions and poor table sizes cluster keys.
- Implement a hash map with **separate chaining**, and prove that under uniform hashing a search examines `O(1 + α)` keys on average, where `α = n/m` is the load factor.
- Implement **open addressing** with linear probing, explain primary clustering, and handle deletion correctly with tombstones.
- Compare the expected probe counts of chaining, linear probing and double hashing as `α` grows, prove the `1/(1 − α)` bound for uniform probing, and choose a maximum load factor.
- Explain resizing (why every key must be rehashed, why growth by a factor is `O(1)` amortized) and how CPython's dict implements all of this.
- [Advanced] Explain hash flooding and how randomized and universal hashing defend against it.

**Builds on:**

- [Hash Maps and Hash Sets](https://sanoy24.github.io/dsa-academy-site/hash-tables/index.md): This chapter opens up the structure the previous one used: you need the map and set operations, the idea "hash to a slot, then compare with `==`", and why collisions are unavoidable.
- [Amortized Analysis](https://sanoy24.github.io/dsa-academy-site/amortized-analysis/index.md): Resizing a hash table is the dynamic-array argument again: an occasional `O(n)` rehash, paid for by the cheap insertions before it. You need aggregate or potential-function reasoning.

## Introduction

A post office sorts letters into 100 pigeonholes by the last two digits of the house number. It works well for a street numbered 1 to 1,000. Then a new estate opens where every house number is a multiple of 10, and suddenly the clerk is using only 10 pigeonholes, each overflowing, while 90 sit empty. Nothing about the letters changed; the **rule for choosing a hole** stopped spreading them out.

Every hash table has the same two design problems as that clerk: a **hash function** that spreads keys evenly over the slots, and a **collision policy** for when two keys want the same slot anyway. Get them right and a table with a million keys answers in one or two probes. Get them wrong and it degrades into a slow list.

This chapter builds both main designs, chaining and open addressing, proves how their speed depends on how full the table is, and shows the details that make real implementations correct: deleting without breaking searches, and resizing without losing keys.

**Predict:** A table has 100 slots and uses slot = key % 100. All keys are multiples of 10 (0, 10, 20, …, 990). How many different slots do the 100 keys use?

**Answer:** 10. **10.** A multiple of 10 modulo 100 is always one of 0, 10, 20, …, 90. The keys share the factor 10 with the table size, so 90 slots can never be reached and each of the 10 used slots gets 10 keys. With 97 slots (a prime), the same 100 keys land in 97 different slots.

## Hash functions: what makes one good

A hash table needs a function from keys to slot numbers `0 … m − 1`. It is usually built in two stages: a **hash function** turns the key into a (large) integer, and a **compression** step reduces that to the table size, typically `hash(key) % m`.

| Requirement | Why |
| --- | --- |
| **Deterministic**: the same key always gives the same hash (within one run) | a key must be found in the slot it was stored in |
| **Consistent with equality**: `a == b` implies equal hashes | equal keys must be found in the same slot |
| **Fast**: `O(k)` for a key of size `k`, with a small constant | it runs on every single operation |
| **Spreads keys evenly**: similar keys get very different hashes | collisions, and therefore probes, stay rare |
| **Uses the whole key** | any part it ignores can make many keys collide |

### Weak hash functions, and why they fail

> **Three hash functions for strings that look reasonable**
>
> - **The first character:** every word starting with `s` collides. English words cluster into about 20 slots whatever `m` is.
> - **The length:** almost every word has length 2–12, so a million words share about 11 slots.
> - **The sum of character codes:** uses every character, but ignores **order**: all anagrams collide (`"eat"`, `"tea"`, `"ate"` sum to 314), and sums of short strings fall in a narrow range (lowercase words of length 5 sum to between 485 and 610).

### Polynomial hashing

A standard good hash for sequences treats the characters as digits of a number in some base `B` and reduces modulo a large prime `p`:

```text
h(s) = (s₀·Bᵏ⁻¹ + s₁·Bᵏ⁻² + … + sₖ₋₁) mod p
```

Computed left to right by **Horner's rule**: `h = (h * B + code(c)) % p` for each character, `O(k)` for a string of length `k`. Position matters, so anagrams no longer collide.

Typical choices are `B = 31` or a random base, and a prime `p` such as `2⁶¹ − 1`. The same formula, updated in `O(1)` as a window slides along a string, is the **rolling hash** behind Rabin–Karp substring search ([Rolling Hash](https://sanoy24.github.io/dsa-academy-site/string-hashing/index.md)).

### Compression: the table size matters too

`h % m` keeps only the information in `h` that survives division by `m`. If the keys have a pattern that shares a factor with `m`, they crowd into a fraction of the slots: multiples of 10 modulo 100 use only 10 slots (the intro's puzzle). Two common defences:

- **A prime `m`:** a prime shares no factor with a regular stride (other than its own multiples), so patterned keys still spread: the multiples of 10 below 1,000 hit 97 different slots modulo 97.
- **A power of two with mixing:** `m = 2ᵏ` makes `h % m` a cheap bit mask (`h & (m − 1)`), but it keeps only the **low** `k` bits. Implementations that use powers of two (CPython, Java) therefore mix the high bits into the slot choice; CPython does it in its probe sequence (see the CPython section).

### Python's built-in hashes

`hash(-1)` is −2 because CPython's C code uses −1 to signal an error from a hash function.

| Type | Hash | Consequence |
| --- | --- | --- |
| `int` | `n mod (2⁶¹ − 1)`, keeping the sign; `hash(-1)` is −2 | small integers hash to themselves; `hash(2**61 - 1)` is 0 |
| `float` | equal to the int hash when the value is integral | `hash(1.0) == hash(1)`, as equality requires |
| `str`, `bytes` | SipHash with a random per-process key | differs between runs; never store it |
| `tuple` | combines the elements' hashes (position-dependent) | `(1, 2)` and `(2, 1)` differ |
| user class (default) | derived from the object's identity | two equal-looking objects are different keys unless you define `__eq__` and `__hash__` |

## Separate chaining

In **separate chaining**, each of the `m` slots (called **buckets**) holds a small list (a chain) of the entries that hashed there. To search, hash the key, then scan that bucket's chain comparing keys. To insert, search first (to overwrite an existing key), otherwise append to the chain. To delete, remove the entry from its chain.

```text
array: [28, 22 → 15, ·, 10 → 31 → 17, 4, ·, ·]
highlighted indexes: 3
```

Seven keys in `m = 7` buckets with `h(k) = k mod 7`. Searching for 17 hashes to bucket 3 and compares 10, 31, 17: three comparisons. Searching for 24 (absent) also scans bucket 3 to its end.

Chaining never runs out of room: chains just get longer. What matters is the **load factor**

```text
α = n / m
```

`n` keys stored, `m` buckets. `α` is the average chain length. Chained tables typically resize when `α` passes about 1 (Java's `HashMap` uses 0.75).

### The cost of a search, under uniform hashing

To analyse a hash table we need a model of the hash function. **Simple uniform hashing** assumes each key is equally likely to land in any of the `m` buckets, independently of the other keys. No fixed function achieves this for every possible set of keys (an adversary can always find colliding keys), but good functions behave like it on real data, and the randomized schemes in the last section achieve it in a provable sense.

> **Chaining: expected search cost is Θ(1 + α)**
>
> **Unsuccessful search** for a key `k` not in the table: we compute the bucket (cost 1) and compare `k` with every key in it. For each of the `n` stored keys `x`, let `Xₓ = 1` if `x` is in `k`'s bucket. Under uniform hashing `P(Xₓ = 1) = 1/m`, so by linearity of expectation the expected chain length is `Σ E[X_x] = n/m = α`. Expected cost: `1 + α`.
>
> **Successful search** for the key inserted `i`-th (`i = 1 … n`), with new keys appended at the end of their chain: the search compares it with itself and with every key **before** it in its chain. Those are the earlier keys (there are `i − 1` of them) that landed in the same bucket, each with probability `1/m`, so the expected number of comparisons is `1 + (i − 1)/m`. Averaging over the `n` keys: `1 + (0 + 1 + … + (n − 1))/(nm) = 1 + (n − 1)/(2m) = 1 + α/2 − 1/(2m)`.
>
> Both are `Θ(1 + α)`. If the table resizes to keep `α ≤` a constant, every operation is `O(1)` expected. ∎

**The longest chain** is longer than the average, but not by much: with `n = m` under uniform hashing it grows like `ln n / ln ln n`. In a simulation with `n = m = 65,536` the longest chain had 8 keys, while the average was 1.

**Trade-offs.** Chaining is simple, degrades gracefully as `α` grows, and deletion is a plain list removal. Its costs are a separate list or node per bucket (extra memory and pointer chasing, poor cache locality). Java's `HashMap` uses chaining and, since Java 8, turns a chain longer than 8 into a balanced tree so the worst case is `O(log n)` instead of `O(n)`.

## Open addressing and linear probing

In **open addressing** there are no chains: every entry lives directly in the slot array. When a key's home slot is taken, it tries other slots in a fixed order, its **probe sequence**, until it finds the key or an empty slot. A search follows the same sequence and stops when it finds the key (success) or an **empty** slot (failure: had the key been inserted, it would have gone there or earlier).

The simplest probe sequence is **linear probing**: try `h(k), h(k) + 1, h(k) + 2, …`, wrapping modulo `m`.

```text
array: [7, ·, ·, 3, 11, 19, 6, 14]
h=3 -> index 3
highlighted indexes: 3, 4, 5, 6, 7, 0
```

Linear probing with `m = 8`, `h(k) = k mod 8`, after inserting 3, 11, 19, 6, 14, 7. Keys 3, 11 and 19 all have home slot 3 and sit in 3, 4, 5; 14 (home 6) was pushed to 7; and 7 (home 7) wrapped to 0. One **cluster** now covers slots 3–7 and 0.

### Primary clustering

Linear probing has a self-reinforcing weakness. A run of occupied slots (a cluster) is hit by any key whose home is **anywhere** in the run, and each such key lands at the run's end, making it longer. A cluster of length `L` grows on the next insertion with probability about `(L + 2)/m`, so long clusters grow faster than short ones and they merge. In the figure, a new key with home slot 3 probes 3, 4, 5, 6, 7, 0 and lands in slot 1: 7 probes in a table only 6/8 full.

Despite that, linear probing is often the **fastest** method in practice at moderate load: consecutive slots share cache lines, so a probe sequence of length 3 costs little more than one memory access. Its cost explodes only as `α` approaches 1.

### Other probe sequences

For double hashing, `h₂(k)` must never be 0 and must be coprime with `m` so the sequence visits every slot: e.g. `m` a power of two and `h₂(k)` always odd, or `m` prime.

| Scheme | Probe `i` (for `i = 0, 1, 2, …`) | Clustering |
| --- | --- | --- |
| Linear probing | `(h(k) + i) mod m` | primary: runs merge and grow |
| Quadratic probing | `(h(k) + c₁i + c₂i²) mod m` | secondary: keys with the same home share a sequence |
| Double hashing | `(h₁(k) + i · h₂(k)) mod m` | almost none: each key has its own step size |

### How the probe count grows with α

Open addressing needs `α < 1` (there must be an empty slot for searches to stop at), and its cost rises steeply as `α → 1`. The classical results (Knuth, 1962, for linear probing; the uniform-probing model for double hashing) give the expected number of probes:

A simulation with `m = 2¹⁶` random keys matched every formula to within 1% (linear probing at 0.9: 5.51 and 51.0 measured). Note the unsuccessful column for linear probing: at 90% full, an insertion or a miss probes about 50 slots.

| Load `α` | Chaining (success / fail) | Linear probing (success / fail) | Double hashing (success / fail) |
| --- | --- | --- | --- |
| formula | `1 + α/2` / `α` keys compared | `½(1 + 1/(1 − α))` / `½(1 + 1/(1 − α)²)` | `(1/α) ln(1/(1 − α))` / `1/(1 − α)` |
| 0.5 | 1.25 / 0.5 | 1.5 / 2.5 | 1.39 / 2.0 |
| 0.75 | 1.38 / 0.75 | 2.5 / 8.5 | 1.85 / 4.0 |
| 0.9 | 1.45 / 0.9 | 5.5 / 50.5 | 2.56 / 10.0 |

> **Uniform probing: an unsuccessful search takes at most 1/(1 − α) probes**
>
> Assume each key's probe sequence is a uniformly random ordering of the `m` slots (double hashing behaves very nearly like this). A search for an absent key stops at the first empty slot. The first probe hits an occupied slot with probability `n/m = α`. Given that it did, the second probe hits an occupied slot with probability `(n − 1)/(m − 1) ≤ α`, and so on: the probability that the first `i` probes all hit occupied slots is at most `αⁱ`. The number of probes `X` satisfies `X > i` exactly when the first `i` probes are all occupied, so
>
> ```text
> E[X] = Σᵢ≥₀ P(X > i) ≤ 1 + α + α² + α³ + … = 1 / (1 − α)
> ```
>
> At `α = 0.5` that is at most 2 probes; at `0.9`, at most 10. Inserting a key costs the same as an unsuccessful search (it probes to an empty slot). ∎

> **Choosing the maximum load factor**
>
> For open addressing keep `α` at most about 0.5–0.7: CPython's dict resizes at `2/3`, where linear-probing-like misses would cost about 5 probes and double-hashing-like ones 3. Chaining tolerates `α` around 1. Lower `α` means fewer probes but more empty slots, so the choice trades memory for speed.

## Deleting in open addressing: tombstones

Deletion is where open addressing gets subtle. A search stops at the first empty slot, on the reasoning that the key would have been placed there or before. Emptying a slot on delete can break that reasoning for other keys.

> **Emptying the slot makes another key unfindable**
>
> In the figure above, 3, 11 and 19 all have home slot 3 and occupy slots 3, 4, 5. Delete 11 by setting slot 4 to empty. Now search for 19: probe slot 3 (holds 3, not 19), probe slot 4: **empty**, so the search concludes 19 is absent. But 19 is sitting in slot 5. The hole cut the probe sequence that led to it.

The standard fix is a **tombstone**: a special marker meaning "something was here". The three operations treat it differently:

| Operation | On a tombstone |
| --- | --- |
| Search | **keep going**: the key may lie beyond it |
| Insert | remember the first tombstone seen, but keep searching until an empty slot to be sure the key is not already present; then store the key in the first tombstone (or the empty slot if there was none) |
| Delete | replace the found entry with a tombstone |

> **The invariant that makes search correct**
>
> **Invariant:** for every stored key `k`, no slot strictly before `k`'s position in `k`'s probe sequence is **empty** (each is occupied or a tombstone). Inserting a key at the first empty-or-tombstone slot keeps it for the new key, and filling a slot never creates an empty one. Deleting creates a tombstone, never an empty slot, so no other key's prefix gains an empty slot. Resizing rebuilds the table from scratch. Given the invariant, a search that stops at an empty slot has passed every slot where the key could be, so the key is absent. ∎

**The cost of tombstones.** They are never empty, so they lengthen searches just like real keys, and a table with many deletions can fill up with them. Two rules keep this under control: count tombstones toward the load used to trigger a resize (otherwise a table could have no empty slot left and an unsuccessful search would loop forever), and drop all tombstones whenever the table is rebuilt. Python's dict does both.

Linear probing also allows **tombstone-free** deletion: after emptying a slot, walk the rest of the cluster and move back any key whose home position means the new hole would cut it off. It is faster but intricate; tombstones are the general method and the one to describe in an interview.

## Resizing and rehashing

To keep `α` bounded as keys are added, a table **resizes**: it allocates a new slot array (typically twice as large) and inserts every live entry again. Tombstones are discarded.

> **Every key must be rehashed**
>
> A key's slot is `hash(key) % m`, and `m` just changed, so keys cannot be copied to the same indices. Key 9 in slot `9 mod 8 = 1` belongs in slot `9 mod 16 = 9` after doubling; copying it to slot 1 would make it unfindable. Storing each entry's full hash next to it (CPython does) avoids recomputing hashes during the rebuild, but the slots must still be recomputed.

> **Doubling makes insertion O(1) amortized**
>
> Suppose the table doubles whenever `n` would exceed `c · m` for a constant `c` (such as 2/3), starting from `m₀` slots. The rebuilds happen at sizes of about `c m₀, 2c m₀, 4c m₀, …`, and the last one before `n` insertions re-inserts at most `n` keys. Each earlier rebuild is half the size of the next, so the total rebuild work is at most `n + n/2 + n/4 + … < 2n` re-insertions, each `O(1)` expected. Together with the `n` ordinary insertions, `n` insertions cost `O(n)` expected: `O(1)` amortized each. Growing by a constant **amount** instead (say 100 slots) would rebuild about `n/100` times at cost up to `n` each: `Θ(n²)`. This is exactly the dynamic-array argument ([Amortized Analysis](https://sanoy24.github.io/dsa-academy-site/amortized-analysis/index.md)). ∎

**Shrinking.** After many deletions a table can be shrunk to save memory, using the same rule as for dynamic arrays: shrink only when it is much emptier than the growth threshold (for example a quarter of it), so that alternating inserts and deletes near the boundary cannot trigger a rebuild every time. CPython's dict never shrinks on deletion; it only rebuilds (possibly smaller) when it next needs to grow.

**What it looks like in CPython 3.13.** `sys.getsizeof` of a dict jumps when the 6th, 11th, 22nd, 43rd, 86th and 171st keys are inserted: the slot table has 8, 16, 32, … slots, and a table of `m` slots holds at most `2m/3` keys (5 of 8, 10 of 16, 21 of 32, …). On a resize the new size is the smallest power of two at least 3 times the number of keys, which doubles it in steady growth. Sets use a 3/5 threshold and grow by 4× while small.

## How CPython's dict works

*Advanced/Optional*

CPython's dict is open addressing with three refinements.

### 1. The compact layout: indices plus entries

Instead of storing entries in the probe array, a dict keeps two arrays: a dense **entries** array of `(hash, key, value)` records in insertion order, and a sparse **indices** array of small integers (one byte each while the table is small) that the probe sequence runs over, each pointing into the entries array (or marking empty or a tombstone). The sparse array is cheap because its slots are tiny; the entries array has no holes except from deletions. This is why dicts became smaller and, as a side effect, ordered (Python 3.6; guaranteed from 3.7). Deleting marks the entry's slot in the entries array as unused; a resize compacts it.

```text
array: [·, 0, ·, 2, ·, 1, ·, ·]
highlighted indexes: 1, 3, 5
```

The **indices** array for a dict holding `"bo"`, `"ann"`, `"cy"` inserted in that order: slot 1 points to entry 0 (`"bo"`), slot 5 to entry 1 (`"ann"`), slot 3 to entry 2 (`"cy"`). Iteration walks the dense entries array 0, 1, 2, which is why it follows insertion order.

### 2. Perturbed probing

The table size is a power of two `2ᵏ`, so the home slot is `hash & mask` (the low `k` bits). To bring the high bits into play, CPython's probe sequence is

```text
perturb = hash                     # full 64-bit hash
i = hash & mask                    # first probe: low bits
while slot i is taken by another key:
    perturb >>= 5                  # shift in 5 more high bits each step
    i = (5 * i + 1 + perturb) & mask
```

While `perturb` is non-zero, each step mixes in more of the hash's high bits, so keys with the same low bits follow different sequences (no secondary clustering). Once `perturb` reaches 0, the recurrence `i ← 5i + 1 mod 2ᵏ` is a full-period sequence that visits every slot (a linear congruential generator with multiplier `5 ≡ 1 (mod 4)` and odd increment), so an empty slot is always found.

### 3. Cheap comparisons

Each entry stores its key's hash. On a probe, CPython first checks whether the stored key is the **same object** (`is`), then whether the stored hash equals the search hash, and only then calls `==`. Most mismatches are rejected by the integer hash comparison without running a possibly expensive `__eq__`. The stored hashes also make resizing cheaper: no key is hashed again.

## Hash flooding, randomized seeds and universal hashing

*Advanced/Optional*

The average-case analysis assumed keys behave as if hashed at random. With a **fixed, public** hash function, an adversary can choose keys that all collide: send a web server a request with 50,000 parameter names that share a slot, and parsing them costs `Θ(n²)`. This "hash flooding" attack took down many web frameworks in 2011–2012. The defences:

- **Secret, randomized hash functions.** Python (since 3.3, with SipHash since 3.4) hashes `str` and `bytes` with a key chosen randomly at start-up (`PYTHONHASHSEED` fixes it for reproducibility). An attacker who does not know the key cannot predict collisions.
- **Worst-case structures in buckets.** Java converts long chains to balanced trees, capping a lookup at `O(log n)`.
- **Limits on input size**, such as a maximum number of form fields.

### Universal hashing

Randomization can be made rigorous. A family `H` of hash functions is **universal** if for any two distinct keys `x ≠ y`, a function chosen at random from `H` makes them collide with probability at most `1/m`. With a universal family, the chaining analysis holds for **every** set of keys, not just "typical" ones: the expected chain length for any fixed key is at most `1 + α`, where the expectation is over the random choice of function, which the adversary does not control.

The classic family (Carter and Wegman, 1979), for integer keys in `0 … p − 1` with `p` prime and `m < p`:

```text
h(k) = ((a·k + b) mod p) mod m,   a ∈ {1, …, p − 1}, b ∈ {0, …, p − 1} chosen at random
```

> **Why it is universal (sketch)**
>
> Fix `x ≠ y` and let `r = (ax + b) mod p`, `s = (ay + b) mod p`. Because `p` is prime and `a ≠ 0`, `r ≠ s`, and the map `(a, b) ↦ (r, s)` is a bijection onto the pairs of distinct residues; so a random `(a, b)` gives a uniformly random pair `r ≠ s`. The keys collide when `r ≡ s (mod m)`. For a fixed `r`, at most `⌈p/m⌉ − 1 ≤ (p − 1)/m` of the other `p − 1` residues share its remainder mod `m`, so the collision probability is at most `1/m`. ∎

## See it

*Interactive figure on the page: Linear probing step by step. After a delete, see what an emptied slot would break; the other tabs show chaining, rehashing on resize, and two sum.*

```text
array: [28, 22 → 15, ·, 10 → 31 → 17, 4, ·, ·]
```

Separate chaining, `m = 7`, `α = 1`: chains of length 1, 2, 0, 3, 1, 0, 0.

```text
array: [7, ·, ·, 3, †, 19, 6, 14]
h(19) -> index 3
highlighted indexes: 3, 4, 5
```

Linear probing after deleting 11 with a tombstone (†). A search for 19 starts at its home slot 3, passes the tombstone in slot 4 and finds 19 in slot 5. Had slot 4 been emptied, the search would have stopped there and missed it.

```text
array: [·, 1, ·, 3, ·, ·, ·, ·, ·, 9, ·, ·, ·, ·, ·, ·]
highlighted indexes: 9
```

Doubling from 8 to 16 slots. With 8 slots, keys 1 and 9 shared home slot 1 (9 sat in slot 2 after probing). Every key is re-inserted at `hash % 16`: 9 moves to slot 9. Copying slots to the same indices would leave 9 in slot 2, where no search for it would look.

## The code

### Listing 1: Hash functions, good and bad

```python
def sum_hash(s):
    return sum(ord(c) for c in s)          # ignores order

def poly_hash(s, base=31, mod=2**61 - 1):
    h = 0
    for c in s:
        h = (h * base + ord(c)) % mod      # Horner's rule
    return h

print(sum_hash("eat") == sum_hash("tea"))          # True: anagrams collide
print(poly_hash("eat") == poly_hash("tea"))        # False: order matters

words = ["eat", "tea", "ate", "tan", "nat", "bat", "tab"]
print(len({sum_hash(w) for w in words}))           # 3 distinct hashes for 7 words
print(len({poly_hash(w) for w in words}))          # 7

keys = range(0, 1000, 10)                          # 100 multiples of 10
print(len({k % 100 for k in keys}))                # 10 slots used of 100
print(len({k % 97 for k in keys}))                 # 97 slots used of 97

print(hash(5), hash(-1), hash(2**61 - 1), hash(2**61))   # 5 -2 0 1
print(hash(1.0) == hash(1), hash((1, 2)) == hash((2, 1)))  # True False
```

- Lines 1–2: Summing character codes uses every character but not their order, so every anagram class collapses to one value.
- Lines 4–8: Polynomial hashing with Horner's rule: each step multiplies the running value by the base and adds the next character, so a character's contribution depends on its position. Reducing modulo a large prime keeps the numbers bounded. `O(k)` for a string of length `k`.
- Lines 13–15: Seven words in three anagram groups: the sum hash produces only 3 distinct values, the polynomial hash 7.
- Lines 17–19: Compression matters as much as the hash. Keys with stride 10 modulo 100 reach only 10 slots; modulo the prime 97 they reach all 97.
- Lines 21–22: Python's integer hash is the value modulo the prime `2⁶¹ − 1` (so `2⁶¹ − 1` hashes to 0 and `2⁶¹` to 1), except that −1 is reserved as an error code in C, so `hash(-1)` is −2. Equal numbers hash equally across types; tuple hashes depend on order.

### Listing 2: A hash map with separate chaining

```python
class ChainedMap:
    """Separate chaining; doubles when the load factor would exceed 0.75."""

    def __init__(self, buckets=8):
        self._buckets = [[] for _ in range(buckets)]
        self._size = 0

    def _bucket(self, key):
        return self._buckets[hash(key) % len(self._buckets)]

    def get(self, key, default=None):
        for k, v in self._bucket(key):
            if k == key:
                return v
        return default

    def put(self, key, value):
        bucket = self._bucket(key)
        for i, (k, _) in enumerate(bucket):
            if k == key:
                bucket[i] = (key, value)   # overwrite: size unchanged
                return
        bucket.append((key, value))
        self._size += 1
        if self._size > 0.75 * len(self._buckets):
            self._resize(2 * len(self._buckets))

    def delete(self, key):
        bucket = self._bucket(key)
        for i, (k, _) in enumerate(bucket):
            if k == key:
                bucket.pop(i)              # chains are short: O(1 + α)
                self._size -= 1
                return
        raise KeyError(key)

    def _resize(self, new_count):
        old = self._buckets
        self._buckets = [[] for _ in range(new_count)]
        for bucket in old:
            for k, v in bucket:            # rehash: the slot depends on m
                self._bucket(k).append((k, v))

    def __len__(self):
        return self._size

m = ChainedMap()
for word in "the quick brown fox jumps over the lazy dog".split():
    m.put(word, m.get(word, 0) + 1)
print(len(m), m.get("the"), m.get("cat"), len(m._buckets))   # 8 2 None 16
m.delete("the")
print(len(m), m.get("the", "gone"))                         # 7 gone
```

- Lines 4–9: The table is a list of buckets, each a Python list of `(key, value)` pairs. `hash(key) % m` picks the bucket; Python's `%` is never negative for positive `m`, even for negative hashes.
- Lines 11–15: A search scans one bucket, comparing keys with `==`. Expected length: `α` for a miss.
- Lines 17–26: Insert searches first so that an existing key is overwritten, never duplicated. A new key is appended and may trigger a resize when `n > 0.75m`.
- Lines 28–35: Delete is an ordinary list removal: chaining needs no tombstones, because a search scans the whole chain and never "stops early" at a hole.
- Lines 37–42: Resizing builds new buckets and re-inserts every entry with the **new** modulus. Doubling keeps total resize work below `2n`: `O(1)` amortized per insertion. Keys are known to be distinct here, so the existence check is skipped.
- Lines 47–52: Eight distinct words pass `0.75 × 8 = 6`, so the table doubled to 16 buckets along the way.

### Listing 3: Open addressing with linear probing and tombstones

```python
_DELETED = object()                       # tombstone marker

class ProbingMap:
    """Linear probing; resizes when live keys + tombstones exceed 2/3 of the slots."""

    def __init__(self, capacity=8):
        self._slots = [None] * capacity     # None = never used
        self._size = 0                      # live keys
        self._used = 0                      # live keys + tombstones

    def _find(self, key):
        """Return (index holding key or None, index where key could be inserted)."""
        m = len(self._slots)
        i = hash(key) % m
        first_free = None
        while True:                         # stops: there is always an empty slot
            s = self._slots[i]
            if s is None:                   # empty: key is absent
                return None, (i if first_free is None else first_free)
            if s is _DELETED:
                if first_free is None:
                    first_free = i          # reusable, but keep searching
            elif s[0] == key:
                return i, None
            i = (i + 1) % m                 # linear probing, wrapping

    def get(self, key, default=None):
        i, _ = self._find(key)
        return default if i is None else self._slots[i][1]

    def put(self, key, value):
        i, free = self._find(key)
        if i is not None:
            self._slots[i] = (key, value)   # overwrite in place
            return
        if self._slots[free] is None:
            self._used += 1                 # filling an empty slot
        self._slots[free] = (key, value)
        self._size += 1
        if 3 * self._used > 2 * len(self._slots):
            self._rebuild()

    def delete(self, key):
        i, _ = self._find(key)
        if i is None:
            raise KeyError(key)
        self._slots[i] = _DELETED           # never None: keep probe paths intact
        self._size -= 1

    def _rebuild(self):
        live = [s for s in self._slots if s is not None and s is not _DELETED]
        cap = 8
        while cap < 4 * len(live):          # leave the table at most 1/4 full
            cap *= 2
        self._slots = [None] * cap
        for k, v in live:                   # rehash; tombstones are dropped
            i = hash(k) % cap
            while self._slots[i] is not None:
                i = (i + 1) % cap
            self._slots[i] = (k, v)
        self._used = self._size = len(live)

    def __len__(self):
        return self._size

m = ProbingMap()
for k in (3, 11, 19):                       # all have home slot 3 when m = 8
    m.put(k, str(k))
m.delete(11)                                # tombstone in slot 4
print(m.get(19), m.get(11), len(m))         # 19 None 2
m.put(27, "27")                             # reuses the tombstone
print(m._slots[4], len(m))                  # (27, '27') 3
```

- Lines 1–9: Each slot is `None` (never used), the `_DELETED` tombstone, or a `(key, value)` pair. `_used` counts live entries plus tombstones, because both stop being empty.
- Lines 11–25: One probe loop serves every operation. It walks from the home slot until it finds the key or an **empty** slot, passing over tombstones while remembering the first one. Stopping only at `None` is what keeps keys behind a tombstone findable. The loop terminates because the resize rule guarantees at least one `None` slot.
- Lines 31–41: Insert overwrites an existing key in place. Otherwise it stores at the first tombstone on the path if there was one, or the empty slot that ended the search. Searching all the way to an empty slot before reusing a tombstone is essential: the key might already exist further along, and stopping at the tombstone would create a duplicate.
- Lines 43–48: Delete replaces the entry with a tombstone, never `None`, so that no other key's probe path is cut. `_used` does not change.
- Lines 50–61: The rebuild collects live entries, picks a power of two at least 4 times their number, and re-inserts each with the new modulus. Tombstones disappear, which also cleans up a table that filled with deletions.
- Lines 66–72: The chapter's counterexample, run for real: 19 is still found after 11 is deleted, and the next insertion reuses the tombstone slot.

### Listing 4: CPython's probe sequence visits every slot [Advanced]

```python
def cpython_probes(h, k, count):
    """First 'count' slots probed for hash h in a table of 2**k slots."""
    mask = (1 << k) - 1
    perturb = h
    i = h & mask
    seq = [i]
    while len(seq) < count:
        perturb >>= 5
        i = (5 * i + 1 + perturb) & mask
        seq.append(i)
    return seq

print(cpython_probes(0, 3, 8))                  # [0, 1, 6, 7, 4, 5, 2, 3]
print(sorted(cpython_probes(0, 3, 8)) == list(range(8)))   # True

# 5 and 37 share the low 3 bits (home slot 5) but differ above them:
print(cpython_probes(5, 3, 4), cpython_probes(37, 3, 4))   # [5, 2, 3, 0] [5, 3, 0, 1]
```

- Lines 1–11: A transcription of the probe loop in CPython's `Objects/dictobject.c`: start at the low bits, then on each step shift 5 more high bits of the hash into `perturb` and fold them into the next index.
- Lines 13–14: With `perturb` equal to 0 the recurrence is `i ← 5i + 1 mod 8`, which visits all 8 slots before repeating, so an empty slot is always found.
- Lines 16–17: Keys 5 and 37 have the same home slot in an 8-slot table, but the first shift brings the extra bit of 37 into `perturb`, so their probe sequences part after one step. Plain linear or quadratic probing would send them down the same path.

## What it costs

| Operation | Best | Average | Worst | Space | Why |
| --- | --- | --- | --- | --- | --- |
| Search / insert / delete, separate chaining | `O(1)` | `Θ(1 + α)` | `O(n)` | `O(n + m)` | One hash plus a scan of one chain. Under uniform hashing a chain holds `α` keys on average (linearity of expectation); if all keys collide, one chain holds `n`. |
| Unsuccessful search / insert, uniform probing (≈ double hashing) | `O(1)` | `≤ 1/(1 − α)` probes | `O(n)` | `O(m)` | Each further probe is occupied with probability at most `α`, so `P(more than  i  probes) ≤ αⁱ`; summing gives the geometric series. |
| Successful search, uniform probing | – | `(1/α) ln(1/(1 − α))` probes | `O(n)` | `O(m)` | Averages the insertion cost `1/(1 − α')` over the load `α'` at which each key was inserted. |
| Linear probing | – | `½(1 + 1/(1 − α))` hit, `½(1 + 1/(1 − α)²)` miss | `O(n)` | `O(m)` | Primary clustering lengthens runs (Knuth's analysis); confirmed by simulation within 1%. Cache-friendly, so fast in practice for `α ≤ 0.7`. |
| Resize (rehash all) | – | – | `O(n)` | `O(n)` for the new table | Every live key is re-inserted with the new modulus. With growth by a factor, total rehash work over `n` insertions is `< 2n`: `O(1)` amortized. |
| Hashing a key of size `k` | – | – | `O(k)` | `O(1)` | Polynomial and SipHash read every byte. CPython caches `str` hashes, so repeated lookups of the same string object hash once. |

`n` keys, `m` slots, `α = n/m`. All averages assume uniform hashing; universal hashing makes them hold for every key set, in expectation over the random choice of function. **Practice:** with `α` kept below about 2/3 by resizing, every method needs only a few probes, and memory layout (cache misses) decides which is fastest.

## Worked examples

### Building a chained table by hand

Insert 10, 22, 31, 4, 15, 28, 17 into a chained table with `m = 7` and `h(k) = k mod 7`, appending to chains. Then count comparisons for searching 17 and 24, and compare the average successful-search cost with `1 + α/2 − 1/(2m)`.

**Step 1.** **Slots:** 10 → 3, 22 → 1, 31 → 3, 4 → 4, 15 → 1, 28 → 0, 17 → 3.

**Step 2.** **Chains:** bucket 0: 28; bucket 1: 22, 15; bucket 3: 10, 31, 17; bucket 4: 4. Buckets 2, 5 and 6 are empty. `α = 7/7 = 1`.

```text
array: [28, 22 → 15, ·, 10 → 31 → 17, 4, ·, ·]
```

**Step 3.** **Search 17:** bucket 3; compare 10, 31, 17: **3** comparisons, found. **Search 24:** `24 mod 7 = 3`; compare 10, 31, 17, reach the end: **3** comparisons, absent.

**Step 4.** **Average successful search:** each key costs its position in its chain: 28: 1, 22: 1, 15: 2, 10: 1, 31: 2, 17: 3, 4: 1. Total 11, average `11/7 ≈ 1.57`. The formula predicts `1 + 1/2 − 1/14 ≈ 1.43` for random keys; this set is a little unlucky (three keys in bucket 3 while three buckets are empty).

**Takeaway:** A chained search costs one hash plus the length of one chain. Even at `α = 1`, chains are short on average, but some are longer than others.

### Linear probing and a growing cluster

With `m = 8` and `h(k) = k mod 8`, insert 3, 11, 19, 6, 14, 7 using linear probing (ignore resizing, to see the effect). Then count the probes to insert a new key with home slot 3.

**Step 1.** **3** → slot 3. **11** (home 3): 3 taken → slot 4. **19** (home 3): 3, 4 taken → slot 5. Three keys with one home already form a run.

```text
array: [·, ·, ·, 3, 11, 19, ·, ·]
```

**Step 2.** **6** (home 6) → slot 6, which joins the run: slots 3–6. **14** (home 6): 6 taken → slot 7. **7** (home 7): 7 taken, wrap → slot 0.

```text
array: [7, ·, ·, 3, 11, 19, 6, 14]
highlighted indexes: 3, 4, 5, 6, 7, 0
```

**Step 3.** **The cluster** now spans slots 3, 4, 5, 6, 7, 0. Keys from three different homes (3, 6, 7) merged into one run. Any new key with a home in that run lands at its end, slot 1.

**Step 4.** **A new key with home 3** probes 3, 4, 5, 6, 7, 0, 1: **7 probes** at `α = 6/8 = 0.75`. The average miss at that load is predicted as `½(1 + 1/0.25²) = 8.5` probes; a lucky home slot (1 or 2) costs one probe, an unlucky one up to seven. With resizing at 2/3, as in `ProbingMap`, the table would have grown at the 6th insertion and the cluster would have been broken up.

**Takeaway:** In linear probing, clusters attract keys from every home they cover and merge with neighbours, so costs rise sharply with the load. Keep `α` well below 1.

### Deleting with a tombstone, then reusing it

In the table from example 2, delete 11, then search for 19, then insert 27 (home slot 3). Show what goes wrong if the deletion empties the slot, and why insertion must search past the tombstone before reusing it.

**Step 1.** **Delete 11:** search from slot 3: 3 ≠ 11, slot 4 holds 11. Replace it with a tombstone †.

```text
array: [7, ·, ·, 3, †, 19, 6, 14]
highlighted indexes: 4
```

**Step 2.** **Search 19:** slot 3 (3), slot 4 (†: keep going), slot 5: **found**. If slot 4 had been set to empty, the search would have stopped there and reported 19 missing, though it is in slot 5.

**Step 3.** **Insert 27 (home 3):** slot 3 holds 3; slot 4 is a tombstone, so remember it as `first_free` and **keep searching**: 19, 6, 14, 7 (slots 5, 6, 7, 0) are other keys; slot 1 is empty. Now we know 27 is absent, so store it in the remembered tombstone, slot 4.

```text
array: [7, ·, ·, 3, 27, 19, 6, 14]
highlighted indexes: 4
```

**Step 4.** **Why not stop at the tombstone?** Suppose instead we had re-inserted 19 (already present in slot 5). Stopping at the first tombstone would place a second copy of 19 in slot 4; a later `delete(19)` would remove only one copy, and `len` would be wrong. Searching to an empty slot first proves the key absent.

**Step 5.** **The invariant holds throughout:** for every stored key, all slots on its probe path before its position are occupied or tombstones. 27's path is 3 (occupied), then its own slot 4; 19's path is 3, 4 (now occupied by 27), 5. So every search still reaches its key.

**Takeaway:** Tombstones keep probe paths unbroken. Searches pass them, deletes create them, inserts reuse the first one, but only after searching to an empty slot.

### Choosing the load factor: proof and cost of resizing

A service stores up to `10⁶` keys in an open-addressing table with near-uniform probing. (a) Bound the expected probes for an insertion at `α = 0.5`, `2/3` and `0.9`. (b) If the table starts at 8 slots and doubles when `α` would exceed 2/3, how many re-insertions do the resizes cost in total for `10⁶` insertions? (c) How much memory does the threshold cost?

**Step 1.** **(a) The bound.** An insertion probes until an empty slot. Each probe hits an occupied slot with probability at most `α` (the occupied fraction of the slots not yet examined never exceeds `α`), so more than `i` probes happen with probability at most `αⁱ`, and `E[probes] = Σ P(more than i probes) ≤ 1 + α + α² + … = 1/(1 − α)`.

**Step 2.** **(a) The numbers.** `α = 0.5`: ≤ 2 probes. `α = 2/3`: ≤ 3. `α = 0.9`: ≤ 10. Successful searches are cheaper: `(1/α) ln(1/(1 − α))` gives 1.39, 1.65 and 2.56. For linear probing the miss cost is much worse at high load: 2.5, 5 and 50.5.

**Step 3.** **(b) Resizes.** A table of `m` slots resizes when it would hold more than `2m/3` keys. The capacities go 8, 16, 32, …, and a capacity `m` is outgrown after about `2m/3` keys, so the resizes re-insert about `5, 10, 21, 42, …` keys. For `10⁶` keys the final capacity is `2²¹ = 2,097,152` (holding up to 1,398,101), so the resizes happened at capacities `8` to `2²⁰`, re-inserting about `(2/3)(8 + 16 + … + 2²⁰) ≈ (2/3) · 2²¹ ≈ 1.4 × 10⁶` keys in total.

**Step 4.** **(b) Amortized.** `10⁶` insertions plus about `1.4 × 10⁶` re-insertions: at most about 2.4 probing insertions per key, a constant. The geometric growth is what bounds the sum by a constant times the final size; growth by a constant number of slots would make it quadratic.

**Step 5.** **(c) Memory.** At most `2/3` of the slots are ever full, and just after a resize only about `1/3` are, so the table uses between `1.5` and `3` slots per key. Lowering the threshold to `1/2` would cut the miss bound from 3 to 2 probes but use 2 to 4 slots per key. That trade (memory for probes) is the whole content of choosing `α`.

**Takeaway:** Expected probes grow like `1/(1 − α)`, and doubling keeps resizing to a constant amortized cost. Pick the largest `α` whose probe count you can afford: about 2/3 for open addressing, about 1 for chaining.

## Mistakes and edge cases

### Emptying a slot on delete in open addressing

It cuts the probe paths of keys stored beyond it, which then look absent. Use a tombstone (or the backward-shift deletion for linear probing).

### Reusing a tombstone without finishing the search

If the key exists further along the probe path, stopping at the first tombstone creates a duplicate. Search to an empty slot, then insert at the first tombstone seen.

### Not counting tombstones toward the load

A table can be "nearly empty" of live keys and full of tombstones, with no empty slot left: unsuccessful searches then never terminate. Trigger rebuilds on live + tombstones, and drop tombstones on rebuild.

### Copying slots unchanged when resizing

The slot depends on `m`. Every entry must be re-inserted at `hash % new_m`; copying to the same index makes most keys unfindable.

### Comparing hashes instead of keys

Equal hashes do not imply equal keys. A lookup must confirm with `==` (comparing hashes first is only a fast rejection test).

### "A good hash function makes collisions rare at any load"

Collisions depend on the load factor, not just the function: with 23 keys in 365 slots the chance of at least one collision is 50.7%. A good function makes the analysis hold; resizing keeps `α`, and therefore probes, bounded.

### Table sizes that share factors with the keys

With `h % m`, a stride sharing a factor with `m` uses only a fraction of the slots (multiples of 10 mod 100: 10 slots). Use a prime `m`, or a power of two with a mixing step for the high bits.

### Persisting Python string hashes

`hash("abc")` changes between runs (randomized seed). Never write it to a file, a database or a network message; use `hashlib` (for example SHA-256) for a stable hash.

### Not being able to explain the internals

Common follow-ups: "how does a hash map work?", "what happens on a collision?", "why is it `O(1)`?", "what is the worst case and when does it happen?", "how do you delete in open addressing?". Have a two-minute answer: hash → slot → compare; chaining or probing; load factor and resizing by doubling (amortized `O(1)`); worst case `O(n)` with all keys colliding; tombstones for deletion.

## Summary

- **Hash function + compression:** `hash(key) % m`. A good hash is deterministic, consistent with `==`, fast and spreads similar keys apart; it must use the whole key (and its order). Polynomial hashing: `h = (h * B + code(c)) % p`.
- **Table size matters:** strides that share a factor with `m` crowd into few slots. Use a prime `m`, or a power of two plus mixing of the high bits (CPython's perturbation).
- **Load factor** `α = n/m` governs cost. **Chaining:** expected `Θ(1 + α)` (unsuccessful `α` comparisons, successful `≈ 1 + α/2`), by linearity of expectation under uniform hashing.
- **Open addressing:** probe a sequence of slots; needs `α < 1`. Uniform probing: unsuccessful `≤ 1/(1 − α)` (geometric series). Linear probing: `½(1 + 1/(1 − α)²)` for a miss because of **primary clustering**, but cache-friendly. Keep `α ≲ 2/3`.
- **Deletion in open addressing uses tombstones:** searches pass them, inserts reuse the first one only after searching to an empty slot, and they count toward the load. Invariant: no empty slot on a key's path before it.
- **Resizing:** rehash every key into the new table (`% new_m`); doubling makes total rehash work `< 2n`, so insertion is `O(1)` amortized. Constant-increment growth is quadratic.
- **CPython dict:** open addressing, `2ᵏ` slots, resize at 2/3; compact layout (sparse indices + dense insertion-ordered entries); perturbed probing `i ← 5i + 1 + perturb`; stored hashes speed comparisons and resizes.
- [Advanced] **Hash flooding** exploits a known hash; defences are randomized seeds (Python's SipHash for `str`), tree-ified buckets (Java), and universal hashing (`P(collision) ≤ 1/m` for any two keys).

### Templates

#### Chained lookup

```python
bucket = buckets[hash(key) % len(buckets)]
for k, v in bucket:
    if k == key:
        return v
return None
```

#### Linear-probing search with tombstones

```python
i = hash(key) % m
reuse = -1
while slots[i] is not None:          # stop only at EMPTY
    s = slots[i]
    if s is TOMB:
        if reuse < 0:
            reuse = i                # first reusable slot
    elif s[0] == key:
        return i                     # found
    i = (i + 1) % m
# absent: insert at reuse if reuse >= 0, else at i
```

#### Polynomial hash (Horner)

```python
h = 0
for c in s:
    h = (h * B + ord(c)) % p
```

#### Rehash on resize

```python
old = slots
slots = [None] * new_m
for entry in old:
    if entry is live:
        insert entry at hash(entry.key) % new_m
```

## Practice problems

### Bucket sizes of a modular hash

- Level: beginner
- On the page: https://sanoy24.github.io/dsa-academy-site/hashing-internals/#pr-hashing-internals-bucket-sizes

Given non-negative integer `keys` and a table size `m`, return a list of length `m` whose entry `b` is the number of keys with `key % m == b`. Then use it to compare `m = 100` and `m = 97` for the keys 0, 10, 20, …, 990.

#### Examples

```text
keys = [1, 8, 15, 3], m = 7
=> [0, 3, 0, 1, 0, 0, 0]

keys = [], m = 3
=> [0, 0, 0]

keys = [5, 10, 15], m = 5
=> [3, 0, 0, 0, 0]
```

#### Constraints

- `0 ≤ n ≤ 10⁵`
- `1 ≤ m ≤ 10⁵`
- `0 ≤` key `≤ 10⁹`

#### Hints

1. You could count, for each bucket, how many keys fall in it. How many passes over the keys is that?
2. Instead, go through the keys once and increment the counter of each key's bucket.
3. Start from `[0] * m`: a direct-address table indexed by the bucket number.

#### Brute force

For each bucket b, count the keys with key % m == b.

```python
def bucket_sizes(keys, m):
    return [sum(1 for k in keys if k % m == b) for b in range(m)]
```

Time: `O(n × m)`. Space: `O(m)`.

#### Optimized solution

One pass, incrementing a counter per bucket.

```python
def bucket_sizes(keys, m):
    sizes = [0] * m
    for k in keys:
        sizes[k % m] += 1
    return sizes
```

Time: `O(n + m)`. Space: `O(m)`.

#### Why it works

Each key contributes exactly one increment, to its own bucket, so `sizes[b]` ends as the number of keys in bucket `b`. For the multiples of 10 below 1,000: with `m = 100` only the 10 buckets 0, 10, …, 90 are non-empty, with 10 keys each (the longest chain is 10); with `m = 97`, 97 buckets are used and the longest has 2 keys. A table's expected cost depends on these sizes: the average successful search is the average, over keys, of the size of their bucket's prefix.

### Design a hash set

- Level: easy
- Patterns: Data-structure design
- On the page: https://sanoy24.github.io/dsa-academy-site/hashing-internals/#pr-hashing-internals-design-hash-set

Implement `MyHashSet` with `add(key)`, `remove(key)` and `contains(key)` **without** using Python's `set` or `dict`. Keys are integers from 0 to `10⁶`; at most `10⁴` calls are made.

#### Examples

```text
add(1), add(2), contains(1), contains(3), add(2), contains(2), remove(2), contains(2)
=> True, False, True, False

remove(5), contains(5)
=> False

add(1000000), contains(1000000)
=> True
```

- Removing an absent key does nothing.

#### Constraints

- `0 ≤` key `≤ 10⁶`
- at most `10⁴` calls

#### Hints

1. A list of keys works but `contains` scans it.
2. With keys this small, a direct-address table of `10⁶ + 1` booleans gives worst-case `O(1)`, at the price of memory proportional to the universe.
3. For a structure whose memory depends on the number of keys, not the universe, use chaining: buckets of lists indexed by `key % m`.

#### Brute force

A plain list of the keys.

```python
class MyHashSet:
    def __init__(self):
        self.keys = []

    def add(self, key):
        if key not in self.keys:        # O(n) scan
            self.keys.append(key)

    def remove(self, key):
        if key in self.keys:
            self.keys.remove(key)

    def contains(self, key):
        return key in self.keys
```

Time: `O(n)` per operation. Space: `O(n)`.

#### Optimized solution

Separate chaining with a prime number of buckets.

```python
class MyHashSet:
    def __init__(self, buckets=1009):    # prime, about 1/10 of the max calls
        self.buckets = [[] for _ in range(buckets)]

    def _bucket(self, key):
        return self.buckets[key % len(self.buckets)]

    def add(self, key):
        b = self._bucket(key)
        if key not in b:
            b.append(key)

    def remove(self, key):
        b = self._bucket(key)
        if key in b:
            b.remove(key)

    def contains(self, key):
        return key in self._bucket(key)
```

Time: `O(1 + α)` expected, with `α ≤ 10⁴/1009 ≈ 10`. Space: `O(n + m)`.

#### Why it works

Every key is stored only in bucket `key % m`, and each operation looks only there, so `contains` is correct and `add` never creates duplicates (it checks its bucket first). With at most `10⁴` keys in 1,009 buckets, `α ≤ 10`, so each operation scans about 10 keys at worst on average; a resizing version (doubling past `α = 1`) would make it `O(1)` expected. A prime bucket count avoids the stride problem if the test keys are patterned (all even, all multiples of 100). The direct-address alternative, `[False] * (10**6 + 1)`, is worst-case `O(1)` and simpler, and worth mentioning; it uses memory for every possible key, which is why real hash tables hash.

### Design a hash map with resizing

- Level: medium
- Patterns: Data-structure design
- On the page: https://sanoy24.github.io/dsa-academy-site/hashing-internals/#pr-hashing-internals-design-hash-map

Implement `MyHashMap` with `put(key, value)` (insert or overwrite), `get(key)` (the value, or −1 if absent) and `remove(key)` (no effect if absent), without Python's `dict` or `set`. Keys and values are integers in `0 … 10⁶`. Keep every operation `O(1)` expected however many keys are inserted: the table must grow.

#### Examples

```text
put(1, 1), put(2, 2), get(1), get(3), put(2, 1), get(2), remove(2), get(2)
=> 1, -1, 1, -1

get(7)
=> -1

put(5, 50), put(5, 60), get(5)
=> 60
```

#### Constraints

- `0 ≤` key, value `≤ 10⁶`
- at most `10⁴` calls

#### Hints

1. Chaining with `(key, value)` pairs in each bucket. `put` must overwrite if the key exists.
2. Track the number of keys. When it exceeds the number of buckets, double the buckets.
3. Resizing must re-insert every pair using the **new** bucket count.

#### Brute force

A list of (key, value) pairs, scanned on every operation.

```python
class MyHashMap:
    def __init__(self):
        self.pairs = []

    def put(self, key, value):
        for i, (k, _) in enumerate(self.pairs):
            if k == key:
                self.pairs[i] = (key, value)
                return
        self.pairs.append((key, value))

    def get(self, key):
        for k, v in self.pairs:
            if k == key:
                return v
        return -1

    def remove(self, key):
        self.pairs = [(k, v) for k, v in self.pairs if k != key]
```

Time: `O(n)` per operation. Space: `O(n)`.

#### Optimized solution

Separate chaining that doubles the bucket count when the load factor passes 1.

```python
class MyHashMap:
    def __init__(self):
        self.buckets = [[] for _ in range(8)]
        self.size = 0

    def _index(self, key):
        return key % len(self.buckets)

    def put(self, key, value):
        b = self.buckets[self._index(key)]
        for i, (k, _) in enumerate(b):
            if k == key:
                b[i] = (key, value)
                return
        b.append((key, value))
        self.size += 1
        if self.size > len(self.buckets):           # α > 1
            old = self.buckets
            self.buckets = [[] for _ in range(2 * len(old))]
            for bucket in old:
                for k, v in bucket:
                    self.buckets[self._index(k)].append((k, v))

    def get(self, key):
        for k, v in self.buckets[self._index(key)]:
            if k == key:
                return v
        return -1

    def remove(self, key):
        b = self.buckets[self._index(key)]
        for i, (k, _) in enumerate(b):
            if k == key:
                b.pop(i)
                self.size -= 1
                return
```

Time: `O(1)` expected (amortized for put). Space: `O(n)`.

#### Why it works

**Correctness:** each key lives only in bucket `key % m` for the current `m`; `put` overwrites when the key is present, so a key appears at most once; resizing re-inserts every pair with the new `m`, restoring "each key is in its own bucket". **Cost:** the resize rule keeps `α ≤ 1`, so the expected chain length is at most 1 (under uniform hashing; integer keys modulo a power of two behave well unless they share a large power-of-two stride, which an implementation for untrusted input would counter with a mixing step). Doubling makes the total resize work less than `2n` over `n` insertions, so `put` is `O(1)` amortized expected.

### An insertion-ordered map with O(1) delete

- Level: hard
- Patterns: Data-structure design
- On the page: https://sanoy24.github.io/dsa-academy-site/hashing-internals/#pr-hashing-internals-ordered-map

Implement `OrderedMap` with `put(key, value)`, `get(key)` (or `None`), `delete(key)` and `items()`, which returns the live `(key, value)` pairs in **first-insertion order** (overwriting a key keeps its position; deleting and re-inserting moves it to the end). `put`, `get` and `delete` must be `O(1)` amortized expected, and `items()` must be `O(n)` for `n` **live** keys, even after many deletions. You may use a `dict` only as a key → integer index map; it must not be relied on for ordering.

This is the idea behind CPython's compact dict.

#### Examples

```text
put("a", 1), put("b", 2), put("c", 3), delete("b"), put("a", 9), put("b", 4), items()
=> [('a', 9), ('c', 3), ('b', 4)]

put("x", 1), delete("x"), items()
=> []

get("missing")
=> None
```

#### Constraints

- at most `10⁵` calls
- keys hashable

#### Hints

1. Keeping a list of keys in order makes `delete` `O(n)` (`list.remove`).
2. Store entries in an append-only list and a dict from key to the entry's index. To delete, mark the entry as a hole instead of removing it.
3. Holes make `items()` slow after many deletions. Compact the list (rebuild without holes and fix the indices) when holes outnumber live entries.

#### Brute force

A dict for values plus a Python list of keys in order; delete uses list.remove.

```python
class OrderedMap:
    def __init__(self):
        self.values = {}
        self.order = []

    def put(self, key, value):
        if key not in self.values:
            self.order.append(key)
        self.values[key] = value

    def get(self, key):
        return self.values.get(key)

    def delete(self, key):
        if key in self.values:
            del self.values[key]
            self.order.remove(key)      # O(n) scan and shift

    def items(self):
        return [(k, self.values[k]) for k in self.order]
```

Time: `O(n)` delete. Space: `O(n)`.

#### Optimized solution

An entries list with holes plus a dict key → index; compact when holes exceed live entries.

```python
_HOLE = object()

class OrderedMap:
    def __init__(self):
        self.entries = []               # [key, value] or _HOLE, in insertion order
        self.index = {}                 # key -> position in entries
        self.holes = 0

    def put(self, key, value):
        i = self.index.get(key)
        if i is not None:
            self.entries[i][1] = value  # overwrite keeps the position
        else:
            self.index[key] = len(self.entries)
            self.entries.append([key, value])

    def get(self, key):
        i = self.index.get(key)
        return None if i is None else self.entries[i][1]

    def delete(self, key):
        i = self.index.pop(key, None)
        if i is None:
            return
        self.entries[i] = _HOLE
        self.holes += 1
        if self.holes > len(self.index):        # more holes than live entries
            self._compact()

    def _compact(self):
        self.entries = [e for e in self.entries if e is not _HOLE]
        for i, (k, _) in enumerate(self.entries):
            self.index[k] = i
        self.holes = 0

    def items(self):
        return [(k, v) for e in self.entries if e is not _HOLE for k, v in [e]]
```

Time: `O(1)` amortized expected per operation; `items()` `O(n)`. Space: `O(n)`.

#### Why it works

**Order.** Entries are only ever appended, and compaction keeps the surviving ones in their relative order, so the non-hole entries are always in first-insertion order. Overwriting changes the value in place, keeping the position. Deleting removes the key from `index`, so a later `put` treats it as new and appends it at the end.

**Index invariant:** for every live key `k`, `entries[index[k]]` is `k`'s entry. Appending records the new index; deletion removes the key from `index`; compaction rebuilds every index. So `get`, `put` and `delete` each do `O(1)` expected dict work plus `O(1)` list work.

**Amortized compaction.** Compaction runs when `holes > live`, so the list has fewer than `2 × holes + 1` entries and costs `O(holes)`. Charge it to the deletions that made those holes: each deletion is charged `O(1)` once, and the hole count resets. Between compactions holes never exceed live entries (plus one), so the list has at most about `2n + 1` entries and `items()` is `O(n)`. CPython's dict does the same: deletions leave holes in its dense entries array, and its next resize compacts them.

### Nearby almost-duplicate

- Level: interview
- Patterns: Hash map counting / lookup, Sliding window
- On the page: https://sanoy24.github.io/dsa-academy-site/hashing-internals/#pr-hashing-internals-nearby-almost-duplicate

Given `nums`, `index_diff` and `value_diff`, return `True` if there are indices `i != j` with `abs(i − j) <= index_diff` and `abs(nums[i] − nums[j]) <= value_diff`. Aim for `O(n)` expected time.

#### Examples

```text
nums = [1, 2, 3, 1], index_diff = 3, value_diff = 0
=> True

nums = [1, 5, 9, 1, 5, 9], index_diff = 2, value_diff = 3
=> False

nums = [-3, 3], index_diff = 2, value_diff = 4
=> False
```

- Indices 0 and 3 hold equal values, 3 apart.

#### Constraints

- `2 ≤ n ≤ 10⁵`
- `−10⁹ ≤` `nums[i]` `≤ 10⁹`
- `1 ≤` `index_diff` `≤ n`
- `0 ≤` `value_diff` `≤ 10⁹`

#### Hints

1. The index condition is a sliding window: only the last `index_diff` values matter for each new value.
2. A set of the window's values answers "is there an **equal** value?" in `O(1)`, but "is there a value within `value_diff`?" is a range question. Can you turn it into a few exact lookups?
3. Hash each value into a bucket of width `w = value_diff + 1`: `bucket = x // w`. Two values in the same bucket are always close enough. Close values can also sit in **neighbouring** buckets, so check those too.
4. Keep at most one value per bucket in the window: if a second one arrived, you would already have returned `True`.

#### Brute force

For each i, check every j in the window before it.

```python
def contains_nearby_almost_duplicate(nums, index_diff, value_diff):
    for i in range(len(nums)):
        for j in range(max(0, i - index_diff), i):
            if abs(nums[i] - nums[j]) <= value_diff:
                return True
    return False
```

Time: `O(n × k)` for window size `k`. Space: `O(1)`.

#### Optimized solution

Buckets of width value_diff + 1 in a dict, holding the window's values; check the own and two neighbouring buckets.

```python
def contains_nearby_almost_duplicate(nums, index_diff, value_diff):
    w = value_diff + 1                      # bucket width
    buckets = {}                            # bucket id -> the window value in it
    for i, x in enumerate(nums):
        b = x // w                          # floor division: works for negatives
        if b in buckets:
            return True                     # same bucket: |difference| <= value_diff
        if b - 1 in buckets and x - buckets[b - 1] <= value_diff:
            return True
        if b + 1 in buckets and buckets[b + 1] - x <= value_diff:
            return True
        buckets[b] = x
        if i >= index_diff:                 # slide: drop the value leaving the window
            del buckets[nums[i - index_diff] // w]
    return False
```

Time: `O(n)` expected. Space: `O(min(n, k))`.

#### Why it works

**Buckets.** With width `w = ` `value_diff` `+ 1`, bucket `b` holds the integers `bw … bw + w − 1`. Two values in the same bucket differ by at most `w − 1 = ` `value_diff`: always a match. Two values in buckets two or more apart differ by more than `value_diff`: never a match. Only neighbouring buckets need an explicit check. Python's `//` floors, so negative values get consistent buckets (−1 // 3 is −1, not 0).

**Window.** Before processing index `i`, the dict holds exactly the values at indices `i − k … i − 1` (with `k = ` `index_diff`), one per bucket. A second value in an occupied bucket would have returned `True` on arrival, so one per bucket is enough, and deleting by bucket id removes exactly the value leaving the window. So the new value is compared with every window value that could match it. **Cost:** three dict lookups, one insertion and one deletion per element: `O(n)` expected. The bucket ids are a hash of the values designed so that "close" becomes "equal or adjacent", the same trick as grid hashing in geometry.

Next chapter: [Trees and Binary Trees](https://sanoy24.github.io/dsa-academy-site/trees/index.md)
