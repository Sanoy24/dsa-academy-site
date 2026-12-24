// Chapter 20 · Inside a Hash Table: Hashing and Collisions. Data only (schema v1): no functions, no markup.
export default {
  schemaVersion: 1,
  id: 'hashing-internals',

  // A — objectives
  objectives: [
    'State what makes a hash function good (deterministic, fast, spreads keys evenly, uses the whole key) and show with counterexamples how weak hash functions and poor table sizes cluster keys.',
    'Implement a hash map with **separate chaining**, and prove that under uniform hashing a search examines $O(1 + α)$ keys on average, where $α = n/m$ is the load factor.',
    'Implement **open addressing** with linear probing, explain primary clustering, and handle deletion correctly with tombstones.',
    'Compare the expected probe counts of chaining, linear probing and double hashing as $α$ grows, prove the $1/(1 − α)$ bound for uniform probing, and choose a maximum load factor.',
    'Explain resizing (why every key must be rehashed, why growth by a factor is $O(1)$ amortized) and how CPython\'s dict implements all of this.',
    '[Advanced] Explain hash flooding and how randomized and universal hashing defend against it.',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'hash-tables': 'This chapter opens up the structure the previous one used: you need the map and set operations, the idea "hash to a slot, then compare with `==`", and why collisions are unavoidable.',
    'amortized-analysis': 'Resizing a hash table is the dynamic-array argument again: an occasional $O(n)$ rehash, paid for by the cheap insertions before it. You need aggregate or potential-function reasoning.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'A post office sorts letters into 100 pigeonholes by the last two digits of the house number. It works well for a street numbered 1 to 1,000. Then a new estate opens where every house number is a multiple of 10, and suddenly the clerk is using only 10 pigeonholes, each overflowing, while 90 sit empty. Nothing about the letters changed; the **rule for choosing a hole** stopped spreading them out.' },
    { t: 'p', text: 'Every hash table has the same two design problems as that clerk: a **hash function** that spreads keys evenly over the slots, and a **collision policy** for when two keys want the same slot anyway. Get them right and a table with a million keys answers in one or two probes. Get them wrong and it degrades into a slow list.' },
    { t: 'p', text: 'This chapter builds both main designs, chaining and open addressing, proves how their speed depends on how full the table is, and shows the details that make real implementations correct: deleting without breaking searches, and resizing without losing keys.' },
    { t: 'predict', prompt: 'A table has 100 slots and uses slot = key % 100. All keys are multiples of 10 (0, 10, 20, …, 990). How many different slots do the 100 keys use?', accept: ['10'], numeric: true, placeholder: 'number of slots', explain: '**10.** A multiple of 10 modulo 100 is always one of 0, 10, 20, …, 90. The keys share the factor 10 with the table size, so 90 slots can never be reached and each of the 10 used slots gets 10 keys. With 97 slots (a prime), the same 100 keys land in 97 different slots.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'hash-functions', title: 'Hash functions: what makes one good', label: 'essential',
      blocks: [
        { t: 'p', text: 'A hash table needs a function from keys to slot numbers $0 … m − 1$. It is usually built in two stages: a **hash function** turns the key into a (large) integer, and a **compression** step reduces that to the table size, typically `hash(key) % m`.' },
        { t: 'table', head: ['Requirement', 'Why'], rows: [
          ['**Deterministic**: the same key always gives the same hash (within one run)', 'a key must be found in the slot it was stored in'],
          ['**Consistent with equality**: `a == b` implies equal hashes', 'equal keys must be found in the same slot'],
          ['**Fast**: $O(k)$ for a key of size $k$, with a small constant', 'it runs on every single operation'],
          ['**Spreads keys evenly**: similar keys get very different hashes', 'collisions, and therefore probes, stay rare'],
          ['**Uses the whole key**', 'any part it ignores can make many keys collide'],
        ] },
        { t: 'h', text: 'Weak hash functions, and why they fail' },
        { t: 'callout', tone: 'counterexample', title: 'Three hash functions for strings that look reasonable', blocks: [
          { t: 'list', items: [
            '**The first character:** every word starting with `s` collides. English words cluster into about 20 slots whatever $m$ is.',
            '**The length:** almost every word has length 2–12, so a million words share about 11 slots.',
            '**The sum of character codes:** uses every character, but ignores **order**: all anagrams collide (`"eat"`, `"tea"`, `"ate"` sum to 314), and sums of short strings fall in a narrow range (lowercase words of length 5 sum to between 485 and 610).',
          ] },
        ] },
        { t: 'h', text: 'Polynomial hashing' },
        { t: 'p', text: 'A standard good hash for sequences treats the characters as digits of a number in some base $B$ and reduces modulo a large prime $p$:' },
        { t: 'formula', text: 'h(s) = (s₀·Bᵏ⁻¹ + s₁·Bᵏ⁻² + … + sₖ₋₁) mod p', caption: 'Computed left to right by **Horner\'s rule**: `h = (h * B + code(c)) % p` for each character, $O(k)$ for a string of length $k$. Position matters, so anagrams no longer collide.' },
        { t: 'p', text: 'Typical choices are $B = 31$ or a random base, and a prime $p$ such as $2⁶¹ − 1$. The same formula, updated in $O(1)$ as a window slides along a string, is the **rolling hash** behind Rabin–Karp substring search ([Rolling Hash](#string-hashing)).' },
        { t: 'h', text: 'Compression: the table size matters too' },
        { t: 'p', text: '`h % m` keeps only the information in $h$ that survives division by $m$. If the keys have a pattern that shares a factor with $m$, they crowd into a fraction of the slots: multiples of 10 modulo 100 use only 10 slots (the intro\'s puzzle). Two common defences:' },
        { t: 'list', items: [
          '**A prime $m$:** a prime shares no factor with a regular stride (other than its own multiples), so patterned keys still spread: the multiples of 10 below 1,000 hit 97 different slots modulo 97.',
          '**A power of two with mixing:** $m = 2ᵏ$ makes `h % m` a cheap bit mask (`h & (m − 1)`), but it keeps only the **low** $k$ bits. Implementations that use powers of two (CPython, Java) therefore mix the high bits into the slot choice; CPython does it in its probe sequence (see the CPython section).',
        ] },
        { t: 'h', text: 'Python\'s built-in hashes' },
        { t: 'table', head: ['Type', 'Hash', 'Consequence'], rows: [
          ['`int`', '$n mod (2⁶¹ − 1)$, keeping the sign; `hash(-1)` is −2', 'small integers hash to themselves; `hash(2**61 - 1)` is 0'],
          ['`float`', 'equal to the int hash when the value is integral', '`hash(1.0) == hash(1)`, as equality requires'],
          ['`str`, `bytes`', 'SipHash with a random per-process key', 'differs between runs; never store it'],
          ['`tuple`', 'combines the elements\' hashes (position-dependent)', '`(1, 2)` and `(2, 1)` differ'],
          ['user class (default)', 'derived from the object\'s identity', 'two equal-looking objects are different keys unless you define `__eq__` and `__hash__`'],
        ], caption: '`hash(-1)` is −2 because CPython\'s C code uses −1 to signal an error from a hash function.' },
      ],
    },
    {
      id: 'chaining', title: 'Separate chaining', label: 'essential',
      blocks: [
        { t: 'p', text: 'In **separate chaining**, each of the $m$ slots (called **buckets**) holds a small list (a chain) of the entries that hashed there. To search, hash the key, then scan that bucket\'s chain comparing keys. To insert, search first (to overwrite an existing key), otherwise append to the chain. To delete, remove the entry from its chain.' },
        { t: 'figure', diagram: { kind: 'array', values: ['28', '22 → 15', '·', '10 → 31 → 17', '4', '·', '·'], highlight: [3] }, caption: 'Seven keys in $m = 7$ buckets with $h(k) = k mod 7$. Searching for 17 hashes to bucket 3 and compares 10, 31, 17: three comparisons. Searching for 24 (absent) also scans bucket 3 to its end.' },
        { t: 'p', text: 'Chaining never runs out of room: chains just get longer. What matters is the **load factor**' },
        { t: 'formula', text: 'α = n / m', caption: '$n$ keys stored, $m$ buckets. $α$ is the average chain length. Chained tables typically resize when $α$ passes about 1 (Java\'s `HashMap` uses 0.75).' },
        { t: 'h', text: 'The cost of a search, under uniform hashing' },
        { t: 'p', text: 'To analyse a hash table we need a model of the hash function. **Simple uniform hashing** assumes each key is equally likely to land in any of the $m$ buckets, independently of the other keys. No fixed function achieves this for every possible set of keys (an adversary can always find colliding keys), but good functions behave like it on real data, and the randomized schemes in the last section achieve it in a provable sense.' },
        { t: 'callout', tone: 'proof', title: 'Chaining: expected search cost is Θ(1 + α)', blocks: [
          { t: 'p', text: '**Unsuccessful search** for a key $k$ not in the table: we compute the bucket (cost 1) and compare $k$ with every key in it. For each of the $n$ stored keys $x$, let $Xₓ = 1$ if $x$ is in $k$\'s bucket. Under uniform hashing $P(Xₓ = 1) = 1/m$, so by linearity of expectation the expected chain length is $Σ E[X_x] = n/m = α$. Expected cost: $1 + α$.' },
          { t: 'p', text: '**Successful search** for the key inserted $i$-th ($i = 1 … n$), with new keys appended at the end of their chain: the search compares it with itself and with every key **before** it in its chain. Those are the earlier keys (there are $i − 1$ of them) that landed in the same bucket, each with probability $1/m$, so the expected number of comparisons is $1 + (i − 1)/m$. Averaging over the $n$ keys: $1 + (0 + 1 + … + (n − 1))/(nm) = 1 + (n − 1)/(2m) = 1 + α/2 − 1/(2m)$.' },
          { t: 'p', text: 'Both are $Θ(1 + α)$. If the table resizes to keep $α ≤$ a constant, every operation is $O(1)$ expected. ∎' },
        ] },
        { t: 'p', text: '**The longest chain** is longer than the average, but not by much: with $n = m$ under uniform hashing it grows like $ln n / ln ln n$. In a simulation with $n = m = 65,536$ the longest chain had 8 keys, while the average was 1.' },
        { t: 'p', text: '**Trade-offs.** Chaining is simple, degrades gracefully as $α$ grows, and deletion is a plain list removal. Its costs are a separate list or node per bucket (extra memory and pointer chasing, poor cache locality). Java\'s `HashMap` uses chaining and, since Java 8, turns a chain longer than 8 into a balanced tree so the worst case is $O(log n)$ instead of $O(n)$.' },
      ],
    },
    {
      id: 'open-addressing', title: 'Open addressing and linear probing', label: 'essential',
      blocks: [
        { t: 'p', text: 'In **open addressing** there are no chains: every entry lives directly in the slot array. When a key\'s home slot is taken, it tries other slots in a fixed order, its **probe sequence**, until it finds the key or an empty slot. A search follows the same sequence and stops when it finds the key (success) or an **empty** slot (failure: had the key been inserted, it would have gone there or earlier).' },
        { t: 'p', text: 'The simplest probe sequence is **linear probing**: try $h(k), h(k) + 1, h(k) + 2, …$, wrapping modulo $m$.' },
        { t: 'figure', diagram: { kind: 'array', values: [7, '·', '·', 3, 11, 19, 6, 14], pointers: { 'h=3': 3 }, highlight: [3, 4, 5, 6, 7, 0] }, caption: 'Linear probing with $m = 8$, $h(k) = k mod 8$, after inserting 3, 11, 19, 6, 14, 7. Keys 3, 11 and 19 all have home slot 3 and sit in 3, 4, 5; 14 (home 6) was pushed to 7; and 7 (home 7) wrapped to 0. One **cluster** now covers slots 3–7 and 0.' },
        { t: 'h', text: 'Primary clustering' },
        { t: 'p', text: 'Linear probing has a self-reinforcing weakness. A run of occupied slots (a cluster) is hit by any key whose home is **anywhere** in the run, and each such key lands at the run\'s end, making it longer. A cluster of length $L$ grows on the next insertion with probability about $(L + 2)/m$, so long clusters grow faster than short ones and they merge. In the figure, a new key with home slot 3 probes 3, 4, 5, 6, 7, 0 and lands in slot 1: 7 probes in a table only 6/8 full.' },
        { t: 'p', text: 'Despite that, linear probing is often the **fastest** method in practice at moderate load: consecutive slots share cache lines, so a probe sequence of length 3 costs little more than one memory access. Its cost explodes only as $α$ approaches 1.' },
        { t: 'h', text: 'Other probe sequences' },
        { t: 'table', head: ['Scheme', 'Probe $i$ (for $i = 0, 1, 2, …$)', 'Clustering'], rows: [
          ['Linear probing', '$(h(k) + i) mod m$', 'primary: runs merge and grow'],
          ['Quadratic probing', '$(h(k) + c₁i + c₂i²) mod m$', 'secondary: keys with the same home share a sequence'],
          ['Double hashing', '$(h₁(k) + i · h₂(k)) mod m$', 'almost none: each key has its own step size'],
        ], caption: 'For double hashing, $h₂(k)$ must never be 0 and must be coprime with $m$ so the sequence visits every slot: e.g. $m$ a power of two and $h₂(k)$ always odd, or $m$ prime.' },
        { t: 'h', text: 'How the probe count grows with α' },
        { t: 'p', text: 'Open addressing needs $α < 1$ (there must be an empty slot for searches to stop at), and its cost rises steeply as $α → 1$. The classical results (Knuth, 1962, for linear probing; the uniform-probing model for double hashing) give the expected number of probes:' },
        { t: 'table', head: ['Load $α$', 'Chaining (success / fail)', 'Linear probing (success / fail)', 'Double hashing (success / fail)'], rows: [
          ['formula', '$1 + α/2$ / $α$ keys compared', '$½(1 + 1/(1 − α))$ / $½(1 + 1/(1 − α)²)$', '$(1/α) ln(1/(1 − α))$ / $1/(1 − α)$'],
          ['0.5', '1.25 / 0.5', '1.5 / 2.5', '1.39 / 2.0'],
          ['0.75', '1.38 / 0.75', '2.5 / 8.5', '1.85 / 4.0'],
          ['0.9', '1.45 / 0.9', '5.5 / 50.5', '2.56 / 10.0'],
        ], caption: 'A simulation with $m = 2¹⁶$ random keys matched every formula to within 1% (linear probing at 0.9: 5.51 and 51.0 measured). Note the unsuccessful column for linear probing: at 90% full, an insertion or a miss probes about 50 slots.' },
        { t: 'callout', tone: 'proof', title: 'Uniform probing: an unsuccessful search takes at most 1/(1 − α) probes', blocks: [
          { t: 'p', text: 'Assume each key\'s probe sequence is a uniformly random ordering of the $m$ slots (double hashing behaves very nearly like this). A search for an absent key stops at the first empty slot. The first probe hits an occupied slot with probability $n/m = α$. Given that it did, the second probe hits an occupied slot with probability $(n − 1)/(m − 1) ≤ α$, and so on: the probability that the first $i$ probes all hit occupied slots is at most $αⁱ$. The number of probes $X$ satisfies $X > i$ exactly when the first $i$ probes are all occupied, so' },
          { t: 'formula', text: 'E[X] = Σᵢ≥₀ P(X > i) ≤ 1 + α + α² + α³ + … = 1 / (1 − α)' },
          { t: 'p', text: 'At $α = 0.5$ that is at most 2 probes; at $0.9$, at most 10. Inserting a key costs the same as an unsuccessful search (it probes to an empty slot). ∎' },
        ] },
        { t: 'callout', tone: 'tip', title: 'Choosing the maximum load factor', blocks: [
          { t: 'p', text: 'For open addressing keep $α$ at most about 0.5–0.7: CPython\'s dict resizes at $2/3$, where linear-probing-like misses would cost about 5 probes and double-hashing-like ones 3. Chaining tolerates $α$ around 1. Lower $α$ means fewer probes but more empty slots, so the choice trades memory for speed.' },
        ] },
      ],
    },
    {
      id: 'deletion', title: 'Deleting in open addressing: tombstones', label: 'essential',
      blocks: [
        { t: 'p', text: 'Deletion is where open addressing gets subtle. A search stops at the first empty slot, on the reasoning that the key would have been placed there or before. Emptying a slot on delete can break that reasoning for other keys.' },
        { t: 'callout', tone: 'counterexample', title: 'Emptying the slot makes another key unfindable', blocks: [
          { t: 'p', text: 'In the figure above, 3, 11 and 19 all have home slot 3 and occupy slots 3, 4, 5. Delete 11 by setting slot 4 to empty. Now search for 19: probe slot 3 (holds 3, not 19), probe slot 4: **empty**, so the search concludes 19 is absent. But 19 is sitting in slot 5. The hole cut the probe sequence that led to it.' },
        ] },
        { t: 'p', text: 'The standard fix is a **tombstone**: a special marker meaning "something was here". The three operations treat it differently:' },
        { t: 'table', head: ['Operation', 'On a tombstone'], rows: [
          ['Search', '**keep going**: the key may lie beyond it'],
          ['Insert', 'remember the first tombstone seen, but keep searching until an empty slot to be sure the key is not already present; then store the key in the first tombstone (or the empty slot if there was none)'],
          ['Delete', 'replace the found entry with a tombstone'],
        ] },
        { t: 'callout', tone: 'proof', title: 'The invariant that makes search correct', blocks: [
          { t: 'p', text: '**Invariant:** for every stored key $k$, no slot strictly before $k$\'s position in $k$\'s probe sequence is **empty** (each is occupied or a tombstone). Inserting a key at the first empty-or-tombstone slot keeps it for the new key, and filling a slot never creates an empty one. Deleting creates a tombstone, never an empty slot, so no other key\'s prefix gains an empty slot. Resizing rebuilds the table from scratch. Given the invariant, a search that stops at an empty slot has passed every slot where the key could be, so the key is absent. ∎' },
        ] },
        { t: 'p', text: '**The cost of tombstones.** They are never empty, so they lengthen searches just like real keys, and a table with many deletions can fill up with them. Two rules keep this under control: count tombstones toward the load used to trigger a resize (otherwise a table could have no empty slot left and an unsuccessful search would loop forever), and drop all tombstones whenever the table is rebuilt. Python\'s dict does both.' },
        { t: 'p', text: 'Linear probing also allows **tombstone-free** deletion: after emptying a slot, walk the rest of the cluster and move back any key whose home position means the new hole would cut it off. It is faster but intricate; tombstones are the general method and the one to describe in an interview.' },
      ],
    },
    {
      id: 'resizing', title: 'Resizing and rehashing', label: 'essential',
      blocks: [
        { t: 'p', text: 'To keep $α$ bounded as keys are added, a table **resizes**: it allocates a new slot array (typically twice as large) and inserts every live entry again. Tombstones are discarded.' },
        { t: 'callout', tone: 'warning', title: 'Every key must be rehashed', blocks: [
          { t: 'p', text: 'A key\'s slot is `hash(key) % m`, and $m$ just changed, so keys cannot be copied to the same indices. Key 9 in slot $9 mod 8 = 1$ belongs in slot $9 mod 16 = 9$ after doubling; copying it to slot 1 would make it unfindable. Storing each entry\'s full hash next to it (CPython does) avoids recomputing hashes during the rebuild, but the slots must still be recomputed.' },
        ] },
        { t: 'callout', tone: 'proof', title: 'Doubling makes insertion O(1) amortized', blocks: [
          { t: 'p', text: 'Suppose the table doubles whenever $n$ would exceed $c · m$ for a constant $c$ (such as 2/3), starting from $m₀$ slots. The rebuilds happen at sizes of about $c m₀, 2c m₀, 4c m₀, …$, and the last one before $n$ insertions re-inserts at most $n$ keys. Each earlier rebuild is half the size of the next, so the total rebuild work is at most $n + n/2 + n/4 + … < 2n$ re-insertions, each $O(1)$ expected. Together with the $n$ ordinary insertions, $n$ insertions cost $O(n)$ expected: $O(1)$ amortized each. Growing by a constant **amount** instead (say 100 slots) would rebuild about $n/100$ times at cost up to $n$ each: $Θ(n²)$. This is exactly the dynamic-array argument ([Amortized Analysis](#amortized-analysis)). ∎' },
        ] },
        { t: 'p', text: '**Shrinking.** After many deletions a table can be shrunk to save memory, using the same rule as for dynamic arrays: shrink only when it is much emptier than the growth threshold (for example a quarter of it), so that alternating inserts and deletes near the boundary cannot trigger a rebuild every time. CPython\'s dict never shrinks on deletion; it only rebuilds (possibly smaller) when it next needs to grow.' },
        { t: 'p', text: '**What it looks like in CPython 3.13.** `sys.getsizeof` of a dict jumps when the 6th, 11th, 22nd, 43rd, 86th and 171st keys are inserted: the slot table has 8, 16, 32, … slots, and a table of $m$ slots holds at most $2m/3$ keys (5 of 8, 10 of 16, 21 of 32, …). On a resize the new size is the smallest power of two at least 3 times the number of keys, which doubles it in steady growth. Sets use a 3/5 threshold and grow by 4× while small.' },
      ],
    },
    {
      id: 'cpython-dict', title: 'How CPython\'s dict works', label: 'advanced',
      blocks: [
        { t: 'p', text: 'CPython\'s dict is open addressing with three refinements.' },
        { t: 'h', text: '1. The compact layout: indices plus entries' },
        { t: 'p', text: 'Instead of storing entries in the probe array, a dict keeps two arrays: a dense **entries** array of `(hash, key, value)` records in insertion order, and a sparse **indices** array of small integers (one byte each while the table is small) that the probe sequence runs over, each pointing into the entries array (or marking empty or a tombstone). The sparse array is cheap because its slots are tiny; the entries array has no holes except from deletions. This is why dicts became smaller and, as a side effect, ordered (Python 3.6; guaranteed from 3.7). Deleting marks the entry\'s slot in the entries array as unused; a resize compacts it.' },
        { t: 'figure', diagram: { kind: 'array', values: ['·', 0, '·', 2, '·', 1, '·', '·'], highlight: [1, 3, 5] }, caption: 'The **indices** array for a dict holding `"bo"`, `"ann"`, `"cy"` inserted in that order: slot 1 points to entry 0 (`"bo"`), slot 5 to entry 1 (`"ann"`), slot 3 to entry 2 (`"cy"`). Iteration walks the dense entries array 0, 1, 2, which is why it follows insertion order.' },
        { t: 'h', text: '2. Perturbed probing' },
        { t: 'p', text: 'The table size is a power of two $2ᵏ$, so the home slot is `hash & mask` (the low $k$ bits). To bring the high bits into play, CPython\'s probe sequence is' },
        { t: 'code', code: `perturb = hash                     # full 64-bit hash
i = hash & mask                    # first probe: low bits
while slot i is taken by another key:
    perturb >>= 5                  # shift in 5 more high bits each step
    i = (5 * i + 1 + perturb) & mask`, lang: 'text' },
        { t: 'p', text: 'While `perturb` is non-zero, each step mixes in more of the hash\'s high bits, so keys with the same low bits follow different sequences (no secondary clustering). Once `perturb` reaches 0, the recurrence $i ← 5i + 1 mod 2ᵏ$ is a full-period sequence that visits every slot (a linear congruential generator with multiplier $5 ≡ 1 (mod 4)$ and odd increment), so an empty slot is always found.' },
        { t: 'h', text: '3. Cheap comparisons' },
        { t: 'p', text: 'Each entry stores its key\'s hash. On a probe, CPython first checks whether the stored key is the **same object** (`is`), then whether the stored hash equals the search hash, and only then calls `==`. Most mismatches are rejected by the integer hash comparison without running a possibly expensive `__eq__`. The stored hashes also make resizing cheaper: no key is hashed again.' },
      ],
    },
    {
      id: 'adversarial', title: 'Hash flooding, randomized seeds and universal hashing', label: 'advanced',
      blocks: [
        { t: 'p', text: 'The average-case analysis assumed keys behave as if hashed at random. With a **fixed, public** hash function, an adversary can choose keys that all collide: send a web server a request with 50,000 parameter names that share a slot, and parsing them costs $Θ(n²)$. This "hash flooding" attack took down many web frameworks in 2011–2012. The defences:' },
        { t: 'list', items: [
          '**Secret, randomized hash functions.** Python (since 3.3, with SipHash since 3.4) hashes `str` and `bytes` with a key chosen randomly at start-up (`PYTHONHASHSEED` fixes it for reproducibility). An attacker who does not know the key cannot predict collisions.',
          '**Worst-case structures in buckets.** Java converts long chains to balanced trees, capping a lookup at $O(log n)$.',
          '**Limits on input size**, such as a maximum number of form fields.',
        ] },
        { t: 'h', text: 'Universal hashing' },
        { t: 'p', text: 'Randomization can be made rigorous. A family $H$ of hash functions is **universal** if for any two distinct keys $x ≠ y$, a function chosen at random from $H$ makes them collide with probability at most $1/m$. With a universal family, the chaining analysis holds for **every** set of keys, not just "typical" ones: the expected chain length for any fixed key is at most $1 + α$, where the expectation is over the random choice of function, which the adversary does not control.' },
        { t: 'p', text: 'The classic family (Carter and Wegman, 1979), for integer keys in $0 … p − 1$ with $p$ prime and $m < p$:' },
        { t: 'formula', text: 'h(k) = ((a·k + b) mod p) mod m,   a ∈ {1, …, p − 1}, b ∈ {0, …, p − 1} chosen at random' },
        { t: 'callout', tone: 'proof', title: 'Why it is universal (sketch)', blocks: [
          { t: 'p', text: 'Fix $x ≠ y$ and let $r = (ax + b) mod p$, $s = (ay + b) mod p$. Because $p$ is prime and $a ≠ 0$, $r ≠ s$, and the map $(a, b) ↦ (r, s)$ is a bijection onto the pairs of distinct residues; so a random $(a, b)$ gives a uniformly random pair $r ≠ s$. The keys collide when $r ≡ s (mod m)$. For a fixed $r$, at most $⌈p/m⌉ − 1 ≤ (p − 1)/m$ of the other $p − 1$ residues share its remainder mod $m$, so the collision probability is at most $1/m$. ∎' },
        ] },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { viz: 'hash-table', state: { mode: 'probing' }, caption: 'Linear probing step by step. After a delete, see what an emptied slot would break; the other tabs show chaining, rehashing on resize, and two sum.' },
    { diagram: { kind: 'array', values: ['28', '22 → 15', '·', '10 → 31 → 17', '4', '·', '·'] }, caption: 'Separate chaining, $m = 7$, $α = 1$: chains of length 1, 2, 0, 3, 1, 0, 0.' },
    { diagram: { kind: 'array', values: [7, '·', '·', 3, '†', 19, 6, 14], pointers: { 'h(19)': 3 }, highlight: [3, 4, 5] }, caption: 'Linear probing after deleting 11 with a tombstone (†). A search for 19 starts at its home slot 3, passes the tombstone in slot 4 and finds 19 in slot 5. Had slot 4 been emptied, the search would have stopped there and missed it.' },
    { diagram: { kind: 'array', values: ['·', 1, '·', 3, '·', '·', '·', '·', '·', 9, '·', '·', '·', '·', '·', '·'], highlight: [9] }, caption: 'Doubling from 8 to 16 slots. With 8 slots, keys 1 and 9 shared home slot 1 (9 sat in slot 2 after probing). Every key is re-inserted at `hash % 16`: 9 moves to slot 9. Copying slots to the same indices would leave 9 in slot 2, where no search for it would look.' },
  ],

  // F — code
  code: [
    {
      id: 'hash-functions-demo', title: 'Hash functions, good and bad',
      code: `def sum_hash(s):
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
print(hash(1.0) == hash(1), hash((1, 2)) == hash((2, 1)))  # True False`,
      walkthrough: [
        { lines: [1, 2], text: 'Summing character codes uses every character but not their order, so every anagram class collapses to one value.' },
        { lines: [4, 8], text: 'Polynomial hashing with Horner\'s rule: each step multiplies the running value by the base and adds the next character, so a character\'s contribution depends on its position. Reducing modulo a large prime keeps the numbers bounded. $O(k)$ for a string of length $k$.' },
        { lines: [13, 15], text: 'Seven words in three anagram groups: the sum hash produces only 3 distinct values, the polynomial hash 7.' },
        { lines: [17, 19], text: 'Compression matters as much as the hash. Keys with stride 10 modulo 100 reach only 10 slots; modulo the prime 97 they reach all 97.' },
        { lines: [21, 22], text: 'Python\'s integer hash is the value modulo the prime $2⁶¹ − 1$ (so $2⁶¹ − 1$ hashes to 0 and $2⁶¹$ to 1), except that −1 is reserved as an error code in C, so `hash(-1)` is −2. Equal numbers hash equally across types; tuple hashes depend on order.' },
      ],
      tests: [
        { input: 'poly_hash("abc")', expected: '96354' },
        { input: 'sum_hash("abc") == sum_hash("cab")', expected: 'True' },
        { input: 'poly_hash("abc") == poly_hash("cab")', expected: 'False' },
        { input: 'poly_hash("")', expected: '0' },
      ],
    },
    {
      id: 'chained-map', title: 'A hash map with separate chaining',
      code: `class ChainedMap:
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
print(len(m), m.get("the", "gone"))                         # 7 gone`,
      walkthrough: [
        { lines: [4, 9], text: 'The table is a list of buckets, each a Python list of `(key, value)` pairs. `hash(key) % m` picks the bucket; Python\'s `%` is never negative for positive `m`, even for negative hashes.' },
        { lines: [11, 15], text: 'A search scans one bucket, comparing keys with `==`. Expected length: $α$ for a miss.' },
        { lines: [17, 26], text: 'Insert searches first so that an existing key is overwritten, never duplicated. A new key is appended and may trigger a resize when $n > 0.75m$.' },
        { lines: [28, 35], text: 'Delete is an ordinary list removal: chaining needs no tombstones, because a search scans the whole chain and never "stops early" at a hole.' },
        { lines: [37, 42], text: 'Resizing builds new buckets and re-inserts every entry with the **new** modulus. Doubling keeps total resize work below $2n$: $O(1)$ amortized per insertion. Keys are known to be distinct here, so the existence check is skipped.' },
        { lines: [47, 52], text: 'Eight distinct words pass $0.75 × 8 = 6$, so the table doubled to 16 buckets along the way.' },
      ],
      tests: [
        { input: '(lambda m: ([m.put(i, i * i) for i in range(100)], [m.get(i) for i in (0, 7, 99, 100)], len(m))[1:])(ChainedMap())', expected: '([0, 49, 9801, None], 100)' },
        { input: '(lambda m: (m.put("a", 1), m.put("a", 2), m.get("a"), len(m))[2:])(ChainedMap())', expected: '(2, 1)' },
        { input: '(lambda m: ([m.put(i, i) for i in range(20)], [m.delete(i) for i in range(0, 20, 2)], len(m), m.get(4), m.get(5))[2:])(ChainedMap())', expected: '(10, None, 5)' },
        { input: '(lambda m: ([m.put(i, i) for i in range(-5, 5)], m.get(-3))[1])(ChainedMap(1))', expected: '-3' },
      ],
    },
    {
      id: 'probing-map', title: 'Open addressing with linear probing and tombstones',
      code: `_DELETED = object()                       # tombstone marker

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
print(m._slots[4], len(m))                  # (27, '27') 3`,
      walkthrough: [
        { lines: [1, 9], text: 'Each slot is `None` (never used), the `_DELETED` tombstone, or a `(key, value)` pair. `_used` counts live entries plus tombstones, because both stop being empty.' },
        { lines: [11, 25], text: 'One probe loop serves every operation. It walks from the home slot until it finds the key or an **empty** slot, passing over tombstones while remembering the first one. Stopping only at `None` is what keeps keys behind a tombstone findable. The loop terminates because the resize rule guarantees at least one `None` slot.' },
        { lines: [31, 41], text: 'Insert overwrites an existing key in place. Otherwise it stores at the first tombstone on the path if there was one, or the empty slot that ended the search. Searching all the way to an empty slot before reusing a tombstone is essential: the key might already exist further along, and stopping at the tombstone would create a duplicate.' },
        { lines: [43, 48], text: 'Delete replaces the entry with a tombstone, never `None`, so that no other key\'s probe path is cut. `_used` does not change.' },
        { lines: [50, 61], text: 'The rebuild collects live entries, picks a power of two at least 4 times their number, and re-inserts each with the new modulus. Tombstones disappear, which also cleans up a table that filled with deletions.' },
        { lines: [66, 72], text: 'The chapter\'s counterexample, run for real: 19 is still found after 11 is deleted, and the next insertion reuses the tombstone slot.' },
      ],
      tests: [
        { input: '(lambda m: ([m.put(i, i) for i in range(1000)], [m.delete(i) for i in range(0, 1000, 3)], len(m), m.get(3), m.get(4), m.get(999), m.get(998))[2:])(ProbingMap())', expected: '(666, None, 4, None, 998)' },
        { input: '(lambda m: (m.put("x", 1), m.put("x", 2), m.get("x"), len(m))[2:])(ProbingMap())', expected: '(2, 1)' },
        { input: '(lambda m: ([(m.put(i, i), m.delete(i)) for i in range(500)], len(m), len(m._slots) <= 64, m.get(7, "absent"))[1:])(ProbingMap())', expected: "(0, True, 'absent')" },
        { input: '(lambda m: (m.put(3, "a"), m.put(11, "b"), m.delete(3), m.put(11, "c"), [s for s in m._slots if s is not None and s is not _DELETED]))(ProbingMap())[-1]', expected: "[(11, 'c')]" },
      ],
    },
    {
      id: 'cpython-probe', title: 'CPython\'s probe sequence visits every slot [Advanced]',
      code: `def cpython_probes(h, k, count):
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
print(cpython_probes(5, 3, 4), cpython_probes(37, 3, 4))   # [5, 2, 3, 0] [5, 3, 0, 1]`,
      walkthrough: [
        { lines: [1, 11], text: 'A transcription of the probe loop in CPython\'s `Objects/dictobject.c`: start at the low bits, then on each step shift 5 more high bits of the hash into `perturb` and fold them into the next index.' },
        { lines: [13, 14], text: 'With `perturb` equal to 0 the recurrence is $i ← 5i + 1 mod 8$, which visits all 8 slots before repeating, so an empty slot is always found.' },
        { lines: [16, 17], text: 'Keys 5 and 37 have the same home slot in an 8-slot table, but the first shift brings the extra bit of 37 into `perturb`, so their probe sequences part after one step. Plain linear or quadratic probing would send them down the same path.' },
      ],
      tests: [
        { input: 'sorted(cpython_probes(0, 4, 16)) == list(range(16))', expected: 'True' },
        { input: 'cpython_probes(0, 3, 8)', expected: '[0, 1, 6, 7, 4, 5, 2, 3]' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'Search / insert / delete, separate chaining', best: '$O(1)$', average: '$Θ(1 + α)$', worst: '$O(n)$', space: '$O(n + m)$', why: 'One hash plus a scan of one chain. Under uniform hashing a chain holds $α$ keys on average (linearity of expectation); if all keys collide, one chain holds $n$.' },
      { operation: 'Unsuccessful search / insert, uniform probing (≈ double hashing)', best: '$O(1)$', average: '$≤ 1/(1 − α)$ probes', worst: '$O(n)$', space: '$O(m)$', why: 'Each further probe is occupied with probability at most $α$, so $P(more than  i  probes) ≤ αⁱ$; summing gives the geometric series.' },
      { operation: 'Successful search, uniform probing', average: '$(1/α) ln(1/(1 − α))$ probes', worst: '$O(n)$', space: '$O(m)$', why: 'Averages the insertion cost $1/(1 − α\')$ over the load $α\'$ at which each key was inserted.' },
      { operation: 'Linear probing', average: '$½(1 + 1/(1 − α))$ hit, $½(1 + 1/(1 − α)²)$ miss', worst: '$O(n)$', space: '$O(m)$', why: 'Primary clustering lengthens runs (Knuth\'s analysis); confirmed by simulation within 1%. Cache-friendly, so fast in practice for $α ≤ 0.7$.' },
      { operation: 'Resize (rehash all)', worst: '$O(n)$', space: '$O(n)$ for the new table', why: 'Every live key is re-inserted with the new modulus. With growth by a factor, total rehash work over $n$ insertions is $< 2n$: $O(1)$ amortized.' },
      { operation: 'Hashing a key of size $k$', worst: '$O(k)$', space: '$O(1)$', why: 'Polynomial and SipHash read every byte. CPython caches `str` hashes, so repeated lookups of the same string object hash once.' },
    ],
    notes: [
      { t: 'p', text: '$n$ keys, $m$ slots, $α = n/m$. All averages assume uniform hashing; universal hashing makes them hold for every key set, in expectation over the random choice of function. **Practice:** with $α$ kept below about 2/3 by resizing, every method needs only a few probes, and memory layout (cache misses) decides which is fastest.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Building a chained table by hand', level: 'beginner',
      problem: [
        { t: 'p', text: 'Insert 10, 22, 31, 4, 15, 28, 17 into a chained table with $m = 7$ and $h(k) = k mod 7$, appending to chains. Then count comparisons for searching 17 and 24, and compare the average successful-search cost with $1 + α/2 − 1/(2m)$.' },
      ],
      steps: [
        { text: '**Slots:** 10 → 3, 22 → 1, 31 → 3, 4 → 4, 15 → 1, 28 → 0, 17 → 3.' },
        { text: '**Chains:** bucket 0: 28; bucket 1: 22, 15; bucket 3: 10, 31, 17; bucket 4: 4. Buckets 2, 5 and 6 are empty. $α = 7/7 = 1$.', state: { kind: 'array', values: ['28', '22 → 15', '·', '10 → 31 → 17', '4', '·', '·'] } },
        { text: '**Search 17:** bucket 3; compare 10, 31, 17: **3** comparisons, found. **Search 24:** $24 mod 7 = 3$; compare 10, 31, 17, reach the end: **3** comparisons, absent.' },
        { text: '**Average successful search:** each key costs its position in its chain: 28: 1, 22: 1, 15: 2, 10: 1, 31: 2, 17: 3, 4: 1. Total 11, average $11/7 ≈ 1.57$. The formula predicts $1 + 1/2 − 1/14 ≈ 1.43$ for random keys; this set is a little unlucky (three keys in bucket 3 while three buckets are empty).' },
      ],
      takeaway: 'A chained search costs one hash plus the length of one chain. Even at $α = 1$, chains are short on average, but some are longer than others.',
    },
    {
      title: 'Linear probing and a growing cluster', level: 'easy',
      problem: [
        { t: 'p', text: 'With $m = 8$ and $h(k) = k mod 8$, insert 3, 11, 19, 6, 14, 7 using linear probing (ignore resizing, to see the effect). Then count the probes to insert a new key with home slot 3.' },
      ],
      steps: [
        { text: '**3** → slot 3. **11** (home 3): 3 taken → slot 4. **19** (home 3): 3, 4 taken → slot 5. Three keys with one home already form a run.', state: { kind: 'array', values: ['·', '·', '·', 3, 11, 19, '·', '·'] } },
        { text: '**6** (home 6) → slot 6, which joins the run: slots 3–6. **14** (home 6): 6 taken → slot 7. **7** (home 7): 7 taken, wrap → slot 0.', state: { kind: 'array', values: [7, '·', '·', 3, 11, 19, 6, 14], highlight: [3, 4, 5, 6, 7, 0] } },
        { text: '**The cluster** now spans slots 3, 4, 5, 6, 7, 0. Keys from three different homes (3, 6, 7) merged into one run. Any new key with a home in that run lands at its end, slot 1.' },
        { text: '**A new key with home 3** probes 3, 4, 5, 6, 7, 0, 1: **7 probes** at $α = 6/8 = 0.75$. The average miss at that load is predicted as $½(1 + 1/0.25²) = 8.5$ probes; a lucky home slot (1 or 2) costs one probe, an unlucky one up to seven. With resizing at 2/3, as in `ProbingMap`, the table would have grown at the 6th insertion and the cluster would have been broken up.' },
      ],
      takeaway: 'In linear probing, clusters attract keys from every home they cover and merge with neighbours, so costs rise sharply with the load. Keep $α$ well below 1.',
    },
    {
      title: 'Deleting with a tombstone, then reusing it', level: 'medium',
      problem: [
        { t: 'p', text: 'In the table from example 2, delete 11, then search for 19, then insert 27 (home slot 3). Show what goes wrong if the deletion empties the slot, and why insertion must search past the tombstone before reusing it.' },
      ],
      steps: [
        { text: '**Delete 11:** search from slot 3: 3 ≠ 11, slot 4 holds 11. Replace it with a tombstone †.', state: { kind: 'array', values: [7, '·', '·', 3, '†', 19, 6, 14], highlight: [4] } },
        { text: '**Search 19:** slot 3 (3), slot 4 (†: keep going), slot 5: **found**. If slot 4 had been set to empty, the search would have stopped there and reported 19 missing, though it is in slot 5.' },
        { text: '**Insert 27 (home 3):** slot 3 holds 3; slot 4 is a tombstone, so remember it as `first_free` and **keep searching**: 19, 6, 14, 7 (slots 5, 6, 7, 0) are other keys; slot 1 is empty. Now we know 27 is absent, so store it in the remembered tombstone, slot 4.', state: { kind: 'array', values: [7, '·', '·', 3, 27, 19, 6, 14], highlight: [4] } },
        { text: '**Why not stop at the tombstone?** Suppose instead we had re-inserted 19 (already present in slot 5). Stopping at the first tombstone would place a second copy of 19 in slot 4; a later `delete(19)` would remove only one copy, and `len` would be wrong. Searching to an empty slot first proves the key absent.' },
        { text: '**The invariant holds throughout:** for every stored key, all slots on its probe path before its position are occupied or tombstones. 27\'s path is 3 (occupied), then its own slot 4; 19\'s path is 3, 4 (now occupied by 27), 5. So every search still reaches its key.' },
      ],
      takeaway: 'Tombstones keep probe paths unbroken. Searches pass them, deletes create them, inserts reuse the first one, but only after searching to an empty slot.',
    },
    {
      title: 'Choosing the load factor: proof and cost of resizing', level: 'hard',
      problem: [
        { t: 'p', text: 'A service stores up to $10⁶$ keys in an open-addressing table with near-uniform probing. (a) Bound the expected probes for an insertion at $α = 0.5$, $2/3$ and $0.9$. (b) If the table starts at 8 slots and doubles when $α$ would exceed 2/3, how many re-insertions do the resizes cost in total for $10⁶$ insertions? (c) How much memory does the threshold cost?' },
      ],
      steps: [
        { text: '**(a) The bound.** An insertion probes until an empty slot. Each probe hits an occupied slot with probability at most $α$ (the occupied fraction of the slots not yet examined never exceeds $α$), so more than $i$ probes happen with probability at most $αⁱ$, and $E[probes] = Σ P(more than i probes) ≤ 1 + α + α² + … = 1/(1 − α)$.' },
        { text: '**(a) The numbers.** $α = 0.5$: ≤ 2 probes. $α = 2/3$: ≤ 3. $α = 0.9$: ≤ 10. Successful searches are cheaper: $(1/α) ln(1/(1 − α))$ gives 1.39, 1.65 and 2.56. For linear probing the miss cost is much worse at high load: 2.5, 5 and 50.5.' },
        { text: '**(b) Resizes.** A table of $m$ slots resizes when it would hold more than $2m/3$ keys. The capacities go 8, 16, 32, …, and a capacity $m$ is outgrown after about $2m/3$ keys, so the resizes re-insert about $5, 10, 21, 42, …$ keys. For $10⁶$ keys the final capacity is $2²¹ = 2,097,152$ (holding up to 1,398,101), so the resizes happened at capacities $8$ to $2²⁰$, re-inserting about $(2/3)(8 + 16 + … + 2²⁰) ≈ (2/3) · 2²¹ ≈ 1.4 × 10⁶$ keys in total.' },
        { text: '**(b) Amortized.** $10⁶$ insertions plus about $1.4 × 10⁶$ re-insertions: at most about 2.4 probing insertions per key, a constant. The geometric growth is what bounds the sum by a constant times the final size; growth by a constant number of slots would make it quadratic.' },
        { text: '**(c) Memory.** At most $2/3$ of the slots are ever full, and just after a resize only about $1/3$ are, so the table uses between $1.5$ and $3$ slots per key. Lowering the threshold to $1/2$ would cut the miss bound from 3 to 2 probes but use 2 to 4 slots per key. That trade (memory for probes) is the whole content of choosing $α$.' },
      ],
      takeaway: 'Expected probes grow like $1/(1 − α)$, and doubling keeps resizing to a constant amortized cost. Pick the largest $α$ whose probe count you can afford: about 2/3 for open addressing, about 1 for chaining.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Emptying a slot on delete in open addressing', blocks: [
      { t: 'p', text: 'It cuts the probe paths of keys stored beyond it, which then look absent. Use a tombstone (or the backward-shift deletion for linear probing).' },
    ] },
    { kind: 'mistake', title: 'Reusing a tombstone without finishing the search', blocks: [
      { t: 'p', text: 'If the key exists further along the probe path, stopping at the first tombstone creates a duplicate. Search to an empty slot, then insert at the first tombstone seen.' },
    ] },
    { kind: 'mistake', title: 'Not counting tombstones toward the load', blocks: [
      { t: 'p', text: 'A table can be "nearly empty" of live keys and full of tombstones, with no empty slot left: unsuccessful searches then never terminate. Trigger rebuilds on live + tombstones, and drop tombstones on rebuild.' },
    ] },
    { kind: 'mistake', title: 'Copying slots unchanged when resizing', blocks: [
      { t: 'p', text: 'The slot depends on $m$. Every entry must be re-inserted at `hash % new_m`; copying to the same index makes most keys unfindable.' },
    ] },
    { kind: 'mistake', title: 'Comparing hashes instead of keys', blocks: [
      { t: 'p', text: 'Equal hashes do not imply equal keys. A lookup must confirm with `==` (comparing hashes first is only a fast rejection test).' },
    ] },
    { kind: 'misconception', title: '"A good hash function makes collisions rare at any load"', blocks: [
      { t: 'p', text: 'Collisions depend on the load factor, not just the function: with 23 keys in 365 slots the chance of at least one collision is 50.7%. A good function makes the analysis hold; resizing keeps $α$, and therefore probes, bounded.' },
    ] },
    { kind: 'edge-case', title: 'Table sizes that share factors with the keys', blocks: [
      { t: 'p', text: 'With `h % m`, a stride sharing a factor with $m$ uses only a fraction of the slots (multiples of 10 mod 100: 10 slots). Use a prime $m$, or a power of two with a mixing step for the high bits.' },
    ] },
    { kind: 'edge-case', title: 'Persisting Python string hashes', blocks: [
      { t: 'p', text: '`hash("abc")` changes between runs (randomized seed). Never write it to a file, a database or a network message; use `hashlib` (for example SHA-256) for a stable hash.' },
    ] },
    { kind: 'interview-pitfall', title: 'Not being able to explain the internals', blocks: [
      { t: 'p', text: 'Common follow-ups: "how does a hash map work?", "what happens on a collision?", "why is it $O(1)$?", "what is the worst case and when does it happen?", "how do you delete in open addressing?". Have a two-minute answer: hash → slot → compare; chaining or probing; load factor and resizing by doubling (amortized $O(1)$); worst case $O(n)$ with all keys colliding; tombstones for deletion.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'design', note: '"Design a hash map / hash set" is a standard interview question; the chained map, the probing map and the insertion-ordered map in this chapter are the expected answers ([Designing Data Structures](#data-structure-design)).' },
    { pattern: 'hash-counting', note: 'Knowing the internals explains the costs behind every counting and lookup pattern ([Hash Map Patterns](#hash-map-patterns)): long keys cost $O(k)$ to hash, and a set of tuples rehashes each tuple on every lookup.' },
    { pattern: 'string-matching', note: 'Polynomial hashing with a rolling update compares substrings in $O(1)$, the basis of Rabin–Karp ([Rolling Hash and Rabin–Karp](#string-hashing)).' },
  ],

  // K — problems
  problems: [
    {
      id: 'hashing-internals/bucket-sizes', title: 'Bucket sizes of a modular hash', level: 'beginner', patterns: [],
      statement: [{ t: 'p', text: 'Given non-negative integer `keys` and a table size `m`, return a list of length `m` whose entry `b` is the number of keys with `key % m == b`. Then use it to compare $m = 100$ and $m = 97$ for the keys 0, 10, 20, …, 990.' }],
      examples: [
        { input: 'keys = [1, 8, 15, 3], m = 7', output: '[0, 3, 0, 1, 0, 0, 0]' },
        { input: 'keys = [], m = 3', output: '[0, 0, 0]' },
        { input: 'keys = [5, 10, 15], m = 5', output: '[3, 0, 0, 0, 0]' },
      ],
      constraints: ['$0 ≤ n ≤ 10⁵$', '$1 ≤ m ≤ 10⁵$', '$0 ≤$ key $≤ 10⁹$'],
      hints: [
        'You could count, for each bucket, how many keys fall in it. How many passes over the keys is that?',
        'Instead, go through the keys once and increment the counter of each key\'s bucket.',
        'Start from `[0] * m`: a direct-address table indexed by the bucket number.',
      ],
      bruteForce: {
        idea: 'For each bucket b, count the keys with key % m == b.',
        code: `def bucket_sizes(keys, m):
    return [sum(1 for k in keys if k % m == b) for b in range(m)]`,
        time: '$O(n × m)$', space: '$O(m)$',
      },
      optimized: {
        idea: 'One pass, incrementing a counter per bucket.',
        code: `def bucket_sizes(keys, m):
    sizes = [0] * m
    for k in keys:
        sizes[k % m] += 1
    return sizes`,
        time: '$O(n + m)$', space: '$O(m)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Each key contributes exactly one increment, to its own bucket, so `sizes[b]` ends as the number of keys in bucket `b`. For the multiples of 10 below 1,000: with $m = 100$ only the 10 buckets 0, 10, …, 90 are non-empty, with 10 keys each (the longest chain is 10); with $m = 97$, 97 buckets are used and the longest has 2 keys. A table\'s expected cost depends on these sizes: the average successful search is the average, over keys, of the size of their bucket\'s prefix.' },
      ],
      tests: [
        { input: 'bucket_sizes([1, 8, 15, 3], 7)', expected: '[0, 3, 0, 1, 0, 0, 0]' },
        { input: 'bucket_sizes([], 3)', expected: '[0, 0, 0]' },
        { input: 'max(bucket_sizes(range(0, 1000, 10), 100)), sum(1 for s in bucket_sizes(range(0, 1000, 10), 100) if s)', expected: '(10, 10)' },
        { input: 'max(bucket_sizes(range(0, 1000, 10), 97)), sum(1 for s in bucket_sizes(range(0, 1000, 10), 97) if s)', expected: '(2, 97)' },
      ],
    },
    {
      id: 'hashing-internals/design-hash-set', title: 'Design a hash set', level: 'easy', patterns: ['design'],
      statement: [{ t: 'p', text: 'Implement `MyHashSet` with `add(key)`, `remove(key)` and `contains(key)` **without** using Python\'s `set` or `dict`. Keys are integers from 0 to $10⁶$; at most $10⁴$ calls are made.' }],
      examples: [
        { input: 'add(1), add(2), contains(1), contains(3), add(2), contains(2), remove(2), contains(2)', output: 'True, False, True, False' },
        { input: 'remove(5), contains(5)', output: 'False', explanation: 'Removing an absent key does nothing.' },
        { input: 'add(1000000), contains(1000000)', output: 'True' },
      ],
      constraints: ['$0 ≤$ key $≤ 10⁶$', 'at most $10⁴$ calls'],
      hints: [
        'A list of keys works but `contains` scans it.',
        'With keys this small, a direct-address table of $10⁶ + 1$ booleans gives worst-case $O(1)$, at the price of memory proportional to the universe.',
        'For a structure whose memory depends on the number of keys, not the universe, use chaining: buckets of lists indexed by `key % m`.',
      ],
      bruteForce: {
        idea: 'A plain list of the keys.',
        code: `class MyHashSet:
    def __init__(self):
        self.keys = []

    def add(self, key):
        if key not in self.keys:        # O(n) scan
            self.keys.append(key)

    def remove(self, key):
        if key in self.keys:
            self.keys.remove(key)

    def contains(self, key):
        return key in self.keys`,
        time: '$O(n)$ per operation', space: '$O(n)$',
      },
      optimized: {
        idea: 'Separate chaining with a prime number of buckets.',
        code: `class MyHashSet:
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
        return key in self._bucket(key)`,
        time: '$O(1 + α)$ expected, with $α ≤ 10⁴/1009 ≈ 10$', space: '$O(n + m)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Every key is stored only in bucket `key % m`, and each operation looks only there, so `contains` is correct and `add` never creates duplicates (it checks its bucket first). With at most $10⁴$ keys in 1,009 buckets, $α ≤ 10$, so each operation scans about 10 keys at worst on average; a resizing version (doubling past $α = 1$) would make it $O(1)$ expected. A prime bucket count avoids the stride problem if the test keys are patterned (all even, all multiples of 100). The direct-address alternative, `[False] * (10**6 + 1)`, is worst-case $O(1)$ and simpler, and worth mentioning; it uses memory for every possible key, which is why real hash tables hash.' },
      ],
      tests: [
        { input: '(lambda s: [s.add(1), s.add(2), s.contains(1), s.contains(3), s.add(2), s.contains(2), s.remove(2), s.contains(2)][2::])(MyHashSet())', expected: '[True, False, None, True, None, False]' },
        { input: '(lambda s: [s.remove(5), s.contains(5)][1])(MyHashSet())', expected: 'False' },
        { input: '(lambda s: [s.add(10**6), s.contains(10**6)][1])(MyHashSet())', expected: 'True' },
        { input: '(lambda s: ([s.add(k * 1009) for k in range(50)], s.contains(49 * 1009), s.contains(50 * 1009))[1:])(MyHashSet())', expected: '(True, False)' },
      ],
    },
    {
      id: 'hashing-internals/design-hash-map', title: 'Design a hash map with resizing', level: 'medium', patterns: ['design'],
      statement: [{ t: 'p', text: 'Implement `MyHashMap` with `put(key, value)` (insert or overwrite), `get(key)` (the value, or −1 if absent) and `remove(key)` (no effect if absent), without Python\'s `dict` or `set`. Keys and values are integers in $0 … 10⁶$. Keep every operation $O(1)$ expected however many keys are inserted: the table must grow.' }],
      examples: [
        { input: 'put(1, 1), put(2, 2), get(1), get(3), put(2, 1), get(2), remove(2), get(2)', output: '1, -1, 1, -1' },
        { input: 'get(7)', output: '-1' },
        { input: 'put(5, 50), put(5, 60), get(5)', output: '60' },
      ],
      constraints: ['$0 ≤$ key, value $≤ 10⁶$', 'at most $10⁴$ calls'],
      hints: [
        'Chaining with `(key, value)` pairs in each bucket. `put` must overwrite if the key exists.',
        'Track the number of keys. When it exceeds the number of buckets, double the buckets.',
        'Resizing must re-insert every pair using the **new** bucket count.',
      ],
      bruteForce: {
        idea: 'A list of (key, value) pairs, scanned on every operation.',
        code: `class MyHashMap:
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
        self.pairs = [(k, v) for k, v in self.pairs if k != key]`,
        time: '$O(n)$ per operation', space: '$O(n)$',
      },
      optimized: {
        idea: 'Separate chaining that doubles the bucket count when the load factor passes 1.',
        code: `class MyHashMap:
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
                return`,
        time: '$O(1)$ expected (amortized for put)', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Correctness:** each key lives only in bucket `key % m` for the current $m$; `put` overwrites when the key is present, so a key appears at most once; resizing re-inserts every pair with the new $m$, restoring "each key is in its own bucket". **Cost:** the resize rule keeps $α ≤ 1$, so the expected chain length is at most 1 (under uniform hashing; integer keys modulo a power of two behave well unless they share a large power-of-two stride, which an implementation for untrusted input would counter with a mixing step). Doubling makes the total resize work less than $2n$ over $n$ insertions, so `put` is $O(1)$ amortized expected.' },
      ],
      tests: [
        { input: '(lambda m: [m.put(1, 1), m.put(2, 2), m.get(1), m.get(3), m.put(2, 1), m.get(2), m.remove(2), m.get(2)][2::])(MyHashMap())', expected: '[1, -1, None, 1, None, -1]' },
        { input: 'MyHashMap().get(7)', expected: '-1' },
        { input: '(lambda m: [m.put(5, 50), m.put(5, 60), m.get(5)][-1])(MyHashMap())', expected: '60' },
        { input: '(lambda m: ([m.put(i, i + 1) for i in range(1000)], [m.remove(i) for i in range(0, 1000, 2)], m.get(999), m.get(998), m.get(1))[2:])(MyHashMap())', expected: '(1000, -1, 2)' },
      ],
    },
    {
      id: 'hashing-internals/ordered-map', title: 'An insertion-ordered map with O(1) delete', level: 'hard', patterns: ['design'],
      statement: [
        { t: 'p', text: 'Implement `OrderedMap` with `put(key, value)`, `get(key)` (or `None`), `delete(key)` and `items()`, which returns the live `(key, value)` pairs in **first-insertion order** (overwriting a key keeps its position; deleting and re-inserting moves it to the end). `put`, `get` and `delete` must be $O(1)$ amortized expected, and `items()` must be $O(n)$ for $n$ **live** keys, even after many deletions. You may use a `dict` only as a key → integer index map; it must not be relied on for ordering.' },
        { t: 'p', text: 'This is the idea behind CPython\'s compact dict.' },
      ],
      examples: [
        { input: 'put("a", 1), put("b", 2), put("c", 3), delete("b"), put("a", 9), put("b", 4), items()', output: "[('a', 9), ('c', 3), ('b', 4)]" },
        { input: 'put("x", 1), delete("x"), items()', output: '[]' },
        { input: 'get("missing")', output: 'None' },
      ],
      constraints: ['at most $10⁵$ calls', 'keys hashable'],
      hints: [
        'Keeping a list of keys in order makes `delete` $O(n)$ (`list.remove`).',
        'Store entries in an append-only list and a dict from key to the entry\'s index. To delete, mark the entry as a hole instead of removing it.',
        'Holes make `items()` slow after many deletions. Compact the list (rebuild without holes and fix the indices) when holes outnumber live entries.',
      ],
      bruteForce: {
        idea: 'A dict for values plus a Python list of keys in order; delete uses list.remove.',
        code: `class OrderedMap:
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
        return [(k, self.values[k]) for k in self.order]`,
        time: '$O(n)$ delete', space: '$O(n)$',
      },
      optimized: {
        idea: 'An entries list with holes plus a dict key → index; compact when holes exceed live entries.',
        code: `_HOLE = object()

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
        return [(k, v) for e in self.entries if e is not _HOLE for k, v in [e]]`,
        time: '$O(1)$ amortized expected per operation; `items()` $O(n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Order.** Entries are only ever appended, and compaction keeps the surviving ones in their relative order, so the non-hole entries are always in first-insertion order. Overwriting changes the value in place, keeping the position. Deleting removes the key from `index`, so a later `put` treats it as new and appends it at the end.' },
        { t: 'p', text: '**Index invariant:** for every live key $k$, `entries[index[k]]` is $k$\'s entry. Appending records the new index; deletion removes the key from `index`; compaction rebuilds every index. So `get`, `put` and `delete` each do $O(1)$ expected dict work plus $O(1)$ list work.' },
        { t: 'p', text: '**Amortized compaction.** Compaction runs when `holes > live`, so the list has fewer than $2 × holes + 1$ entries and costs $O(holes)$. Charge it to the deletions that made those holes: each deletion is charged $O(1)$ once, and the hole count resets. Between compactions holes never exceed live entries (plus one), so the list has at most about $2n + 1$ entries and `items()` is $O(n)$. CPython\'s dict does the same: deletions leave holes in its dense entries array, and its next resize compacts them.' },
      ],
      tests: [
        { input: '(lambda m: (m.put("a", 1), m.put("b", 2), m.put("c", 3), m.delete("b"), m.put("a", 9), m.put("b", 4), m.items())[-1])(OrderedMap())', expected: "[('a', 9), ('c', 3), ('b', 4)]" },
        { input: '(lambda m: (m.put("x", 1), m.delete("x"), m.items())[-1])(OrderedMap())', expected: '[]' },
        { input: 'OrderedMap().get("missing")', expected: 'None' },
        { input: '(lambda m: ([m.put(i, i) for i in range(100)], [m.delete(i) for i in range(95)], m.items(), m.get(97), m.get(3))[2:])(OrderedMap())', expected: '([(95, 95), (96, 96), (97, 97), (98, 98), (99, 99)], 97, None)' },
      ],
    },
    {
      id: 'hashing-internals/nearby-almost-duplicate', title: 'Nearby almost-duplicate', level: 'interview', patterns: ['hash-counting', 'sliding-window'],
      statement: [{ t: 'p', text: 'Given `nums`, `index_diff` and `value_diff`, return `True` if there are indices `i != j` with `abs(i − j) <= index_diff` and `abs(nums[i] − nums[j]) <= value_diff`. Aim for $O(n)$ expected time.' }],
      examples: [
        { input: 'nums = [1, 2, 3, 1], index_diff = 3, value_diff = 0', output: 'True', explanation: 'Indices 0 and 3 hold equal values, 3 apart.' },
        { input: 'nums = [1, 5, 9, 1, 5, 9], index_diff = 2, value_diff = 3', output: 'False' },
        { input: 'nums = [-3, 3], index_diff = 2, value_diff = 4', output: 'False' },
      ],
      constraints: ['$2 ≤ n ≤ 10⁵$', '$−10⁹ ≤$ `nums[i]` $≤ 10⁹$', '$1 ≤$ `index_diff` $≤ n$', '$0 ≤$ `value_diff` $≤ 10⁹$'],
      hints: [
        'The index condition is a sliding window: only the last `index_diff` values matter for each new value.',
        'A set of the window\'s values answers "is there an **equal** value?" in $O(1)$, but "is there a value within `value_diff`?" is a range question. Can you turn it into a few exact lookups?',
        'Hash each value into a bucket of width `w = value_diff + 1`: `bucket = x // w`. Two values in the same bucket are always close enough. Close values can also sit in **neighbouring** buckets, so check those too.',
        'Keep at most one value per bucket in the window: if a second one arrived, you would already have returned `True`.',
      ],
      bruteForce: {
        idea: 'For each i, check every j in the window before it.',
        code: `def contains_nearby_almost_duplicate(nums, index_diff, value_diff):
    for i in range(len(nums)):
        for j in range(max(0, i - index_diff), i):
            if abs(nums[i] - nums[j]) <= value_diff:
                return True
    return False`,
        time: '$O(n × k)$ for window size $k$', space: '$O(1)$',
      },
      optimized: {
        idea: 'Buckets of width value_diff + 1 in a dict, holding the window\'s values; check the own and two neighbouring buckets.',
        code: `def contains_nearby_almost_duplicate(nums, index_diff, value_diff):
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
    return False`,
        time: '$O(n)$ expected', space: '$O(min(n, k))$',
      },
      whyItWorks: [
        { t: 'p', text: '**Buckets.** With width $w = $ `value_diff` $+ 1$, bucket $b$ holds the integers $bw … bw + w − 1$. Two values in the same bucket differ by at most $w − 1 = $ `value_diff`: always a match. Two values in buckets two or more apart differ by more than `value_diff`: never a match. Only neighbouring buckets need an explicit check. Python\'s `//` floors, so negative values get consistent buckets (−1 // 3 is −1, not 0).' },
        { t: 'p', text: '**Window.** Before processing index $i$, the dict holds exactly the values at indices $i − k … i − 1$ (with $k = $ `index_diff`), one per bucket. A second value in an occupied bucket would have returned `True` on arrival, so one per bucket is enough, and deleting by bucket id removes exactly the value leaving the window. So the new value is compared with every window value that could match it. **Cost:** three dict lookups, one insertion and one deletion per element: $O(n)$ expected. The bucket ids are a hash of the values designed so that "close" becomes "equal or adjacent", the same trick as grid hashing in geometry.' },
      ],
      tests: [
        { input: 'contains_nearby_almost_duplicate([1, 2, 3, 1], 3, 0)', expected: 'True' },
        { input: 'contains_nearby_almost_duplicate([1, 5, 9, 1, 5, 9], 2, 3)', expected: 'False' },
        { input: 'contains_nearby_almost_duplicate([-3, 3], 2, 4)', expected: 'False' },
        { input: 'contains_nearby_almost_duplicate([1, 0, 1, 1], 1, 2)', expected: 'True' },
        { input: 'contains_nearby_almost_duplicate([-1, -5, 2], 1, 3)', expected: 'False' },
        { input: 'contains_nearby_almost_duplicate([4, 1, 6, 3], 1, 1)', expected: 'False' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'short', id: 'kc-load', prompt: [{ t: 'p', text: 'A chained table holds 1,500 keys in 1,000 buckets. What is the load factor $α$?' }], accept: ['1.5', '3/2'],
        why: '$α = n/m = 1500/1000 = 1.5$: on average 1.5 keys per chain. Chaining allows $α > 1$; open addressing does not.' },
      { type: 'truefalse', id: 'kc-delete-empty', prompt: [{ t: 'p', text: 'In linear probing, deleting a key by setting its slot back to empty is safe as long as the key is found first.' }], answer: false,
        why: 'An empty slot ends searches. Any key that probed past the deleted slot when it was inserted becomes unfindable. Use a tombstone.' },
      { type: 'mcq', id: 'kc-rehash', prompt: [{ t: 'p', text: 'Why can\'t a resize copy each entry to the same index in a larger array?' }], options: [
        { text: 'The slot is `hash % m`, and $m$ changed, so most keys belong in different slots.', correct: true, why: 'A key left at its old index would not be found by a search that computes `hash % new_m`.' },
        { text: 'Python arrays cannot grow.', correct: false, why: 'Lists grow fine; the problem is where keys are found, not storage.' },
        { text: 'The hash function changes on resize.', correct: false, why: 'The hash stays the same; the compression `% m` changes.' },
        { text: 'It would be too slow.', correct: false, why: 'Copying and rehashing are both $O(n)$; the problem is correctness.' },
      ] },
      { type: 'short', id: 'kc-uniform-bound', prompt: [{ t: 'p', text: 'Under uniform probing, what is the upper bound on expected probes for an unsuccessful search at $α = 0.8$?' }], accept: ['5', '5.0'],
        why: '$1/(1 − α) = 1/0.2 = 5$.' },
    ],
    mcqs: [
      { type: 'trace', id: 'trace-probe', prompt: [{ t: 'p', text: 'Linear probing, $m = 7$, $h(k) = k mod 7$, no resizing. What does this print?' }], code: `slots = [None] * 7
for k in [5, 12, 19, 6]:
    i = k % 7
    while slots[i] is not None:
        i = (i + 1) % 7
    slots[i] = k
print(slots)`, answer: '[19, 6, None, None, None, 5, 12]',
        why: '5 → slot 5. 12 (home 5) → 6. 19 (home 5) → 5, 6 taken, wraps to 0. 6 (home 6) → 6 taken, 0 taken → 1.' },
      { type: 'complexity', id: 'cx-chain-miss', prompt: [{ t: 'p', text: 'Under simple uniform hashing, what is the expected number of key comparisons for an unsuccessful search in a chained table with $n$ keys and $m$ buckets?' }], options: [
        { text: '$α = n/m$', correct: true, why: 'Each stored key is in the searched bucket with probability $1/m$; by linearity of expectation the chain holds $n/m$ keys on average, all of which are compared.' },
        { text: '$1/(1 − α)$', correct: false, why: 'That is the bound for open addressing with uniform probing.' },
        { text: '$log n$', correct: false, why: 'Nothing is halved; a chain is scanned linearly.' },
        { text: '$n$', correct: false, why: 'That is the worst case with every key in one bucket, not the expectation.' },
      ] },
      { type: 'mcq', id: 'mcq-clustering', prompt: [{ t: 'p', text: 'What is **primary clustering** in linear probing?' }], options: [
        { text: 'Runs of occupied slots attract keys whose homes fall anywhere in the run and grow at their ends, so long runs grow faster and merge.', correct: true, why: 'A run of length $L$ is hit by about $L + 1$ home positions, so its growth rate is proportional to its length.' },
        { text: 'Keys with the same home slot follow the same probe sequence.', correct: false, why: 'That is secondary clustering (quadratic probing). Primary clustering affects keys with different homes.' },
        { text: 'Keys are stored in sorted clusters.', correct: false, why: 'Hash tables do not sort.' },
        { text: 'Chains in chaining become long.', correct: false, why: 'Clustering is an open-addressing phenomenon.' },
      ] },
      { type: 'mcq', id: 'mcq-tombstone-insert', prompt: [{ t: 'p', text: 'An insert in open addressing meets a tombstone. What should it do?' }], options: [
        { text: 'Remember it, keep probing until an empty slot to confirm the key is absent, then store the key in the remembered tombstone.', correct: true, why: 'The key could exist further along; stopping early would create a duplicate. Reusing the first tombstone keeps paths short.' },
        { text: 'Store the key there immediately.', correct: false, why: 'If the key already exists beyond the tombstone, this creates a second copy.' },
        { text: 'Skip it and store the key at the empty slot.', correct: false, why: 'Correct, but wasteful: tombstones would never be reused and would only accumulate.' },
        { text: 'Stop and report the table as full.', correct: false, why: 'A tombstone is a reusable slot, not a full table.' },
      ] },
      { type: 'complexity', id: 'cx-resize-amortized', prompt: [{ t: 'p', text: 'A table doubles its capacity when the load factor would exceed 2/3. What is the total rehashing work over $n$ insertions starting from an empty table?' }], options: [
        { text: '$O(n)$: the rebuild sizes form a geometric series bounded by about $2n$.', correct: true, why: 'Each rebuild is about twice the previous one, so the total is dominated by the last, which is at most $n$.' },
        { text: '$O(n log n)$: there are $log n$ rebuilds of up to $n$ each.', correct: false, why: 'Only the last rebuild is of size about $n$; earlier ones are $n/2$, $n/4$, …' },
        { text: '$O(n²)$', correct: false, why: 'That happens with growth by a constant number of slots, not by a factor.' },
        { text: '$O(1)$', correct: false, why: 'At least the final rebuild moves a constant fraction of the $n$ keys.' },
      ] },
      { type: 'mcq', id: 'mcq-mod-power-two', prompt: [{ t: 'p', text: 'A table uses $m = 1024$ and slot `= hash % m` with an identity hash on integers. The keys are all multiples of 1024. What happens?' }], options: [
        { text: 'Every key lands in slot 0, so all operations degrade to $O(n)$.', correct: true, why: '`% 1024` keeps only the low 10 bits, which are all zero. A prime size, or mixing the high bits (as CPython\'s perturbation does), avoids this.' },
        { text: 'Keys spread evenly because 1024 is a power of two.', correct: false, why: 'Powers of two keep only the low bits; keys that agree in those bits all collide.' },
        { text: 'Python raises an error.', correct: false, why: 'Nothing is invalid, it is just slow.' },
        { text: 'Half the keys go to slot 0.', correct: false, why: 'Every multiple of 1024 has the same low 10 bits (all zero).' },
      ] },
      { type: 'mcq', id: 'mcq-universal', prompt: [{ t: 'p', text: '[Advanced] What does a universal hash family guarantee?' }], options: [
        { text: 'For any two distinct keys, a randomly chosen function from the family makes them collide with probability at most $1/m$.', correct: true, why: 'The guarantee is over the random choice of function, so it holds for every key set, including adversarial ones.' },
        { text: 'No two keys ever collide.', correct: false, why: 'Impossible when the universe is larger than the table (pigeonhole).' },
        { text: 'Lookups are $O(1)$ in the worst case.', correct: false, why: 'The guarantee is about expectations; an unlucky function choice can still be slow.' },
        { text: 'The hash is the same in every run.', correct: false, why: 'The point is that the function is chosen at random, typically per run.' },
      ] },
    ],
    conceptual: [
      { id: 'con-compare', question: 'Compare separate chaining and open addressing: how each handles collisions, deletion, the load factor, memory and cache behaviour. When would you choose each?',
        modelAnswer: [{ t: 'p', text: 'Chaining keeps a list per bucket; colliding keys share the list. A search scans one chain, expected length $α$; deletion is a list removal; $α$ can exceed 1 and performance degrades gradually ($Θ(1 + α)$). It costs a separate list or node per entry, with pointer chasing that is bad for caches. Open addressing stores entries in the slot array itself and resolves collisions by probing a sequence of slots; searches stop at an empty slot, so deletion needs tombstones (or backward shifting for linear probing), and tombstones must count toward the load. It requires $α < 1$ and costs grow like $1/(1 − α)$ (much worse for linear probing at high load, about $½/(1 − α)²$ for misses), so it is kept around 0.5–0.7. It uses one array with no per-entry allocation and, for linear probing, excellent cache locality, so it is usually faster at moderate load. Choose chaining for simplicity, frequent deletions, high or unpredictable load, or large entries; choose open addressing for speed and memory efficiency with small entries, as CPython and many high-performance tables do.' }],
        rubric: ['Describes both collision strategies.', 'Explains deletion in each (tombstones for open addressing).', 'Relates cost to $α$ for both, including the $α < 1$ requirement.', 'Mentions memory and cache trade-offs and gives sensible choices.'] },
      { id: 'con-resize', question: 'Explain why a hash table resizes, why it must rehash every key, and prove that doubling makes insertion $O(1)$ amortized. What goes wrong with growing by a fixed number of slots?',
        modelAnswer: [{ t: 'p', text: 'Expected cost depends on the load factor $α = n/m$, so as $n$ grows the table must grow $m$ to keep $α$ bounded (and, for open addressing, below 1 so empty slots remain). The slot of a key is `hash % m`; after $m$ changes, almost every key belongs in a different slot, so each must be re-inserted, not copied. If the table doubles whenever $n$ would exceed $c · m$, rebuilds happen at sizes roughly $c m₀, 2c m₀, 4c m₀, …$; the last is at most $n$ and each earlier one is half the next, so all rebuilds together re-insert fewer than $2n$ keys, each in $O(1)$ expected time. With the $n$ ordinary insertions, the total is $O(n)$: $O(1)$ amortized per insertion. Growing by a fixed number $d$ of slots rebuilds about $n/(c d)$ times, each costing up to $n$, for $Θ(n²/d)$ total, which is quadratic.' }],
        rubric: ['Connects resizing to keeping $α$ bounded.', 'Explains why rehashing is necessary (the slot depends on $m$).', 'Gives the geometric-series argument.', 'Shows constant-increment growth is quadratic.'] },
    ],
    codingExercises: [
      { id: 'ex-poly-hash',
        prompt: [{ t: 'p', text: 'Write `poly_hash(s, base, mod)` computing $(s₀·Bᵏ⁻¹ + … + sₖ₋₁) mod p$ with Horner\'s rule, where $sᵢ$ is `ord(s[i])`. It must never build a number larger than about `mod × base`.' }],
        starterCode: `def poly_hash(s, base, mod):
    pass`,
        solution: `def poly_hash(s, base, mod):
    h = 0
    for c in s:
        h = (h * base + ord(c)) % mod
    return h`,
        tests: [
          { input: 'poly_hash("abc", 31, 10**9 + 7)', expected: '96354' },
          { input: 'poly_hash("", 31, 101)', expected: '0' },
                    { input: 'poly_hash("ab", 256, 101) == (97 * 256 + 98) % 101', expected: 'True' },
        ] },
      { id: 'ex-rehash',
        prompt: [{ t: 'p', text: 'Write `rehash(buckets, new_m)` for a chained table: `buckets` is a list of lists of `(key, value)` pairs placed by `hash(key) % len(buckets)`. Return a new list of `new_m` buckets with every pair placed by `hash(key) % new_m`, keeping the relative order of pairs that share a new bucket as they were met scanning the old buckets in order.' }],
        starterCode: `def rehash(buckets, new_m):
    pass`,
        solution: `def rehash(buckets, new_m):
    new = [[] for _ in range(new_m)]
    for bucket in buckets:
        for k, v in bucket:
            new[hash(k) % new_m].append((k, v))
    return new`,
        tests: [
          { input: 'rehash([[(4, "a")], [(1, "b"), (5, "c")], [], [(3, "d")]], 8)', expected: "[[], [(1, 'b')], [], [(3, 'd')], [(4, 'a')], [(5, 'c')], [], []]" },
          { input: 'rehash([[]], 3)', expected: '[[], [], []]' },
          { input: 'rehash([[(0, 0), (2, 2)], [(1, 1), (3, 3)]], 1)', expected: '[[(0, 0), (2, 2), (1, 1), (3, 3)]]' },
        ] },
    ],
    masteryChallenge: {
      id: 'hashing-internals/open-addressing-map', title: 'Open-addressing hash map with deletion and resizing', level: 'interview', patterns: ['design'],
      statement: [
        { t: 'p', text: 'Implement `ProbeMap` using **open addressing with linear probing** in a single Python list (no `dict` or `set`): `put(key, value)`, `get(key)` (value or `None`), `remove(key)` (returns `True` if the key was present) and `__len__`. Keys are any hashable values.' },
        { t: 'p', text: 'Requirements: deletions must not break later searches; inserting an existing key overwrites it (never duplicates); the table grows when live keys plus tombstones exceed half the slots, dropping tombstones as it rebuilds; every operation is $O(1)$ amortized expected. State the invariant that makes search correct and prove that your operations maintain it.' },
      ],
      examples: [
        { input: 'put(1, "a"), put(9, "b"), put(17, "c") (all home slot 1 in 8 slots), remove(9), get(17)', output: '"c"', explanation: 'The tombstone left by 9 must not stop the search for 17.' },
        { input: 'put("k", 1), put("k", 2), len(), get("k")', output: '1, 2' },
        { input: 'remove("absent")', output: 'False' },
      ],
      constraints: ['up to $10⁵$ operations', 'keys hashable and immutable'],
      hints: [
        'Use three slot states: empty (`None`), tombstone (a unique sentinel object) and occupied (`(key, value)`).',
        'Write one probe routine that returns both "where the key is" and "where it could go" (the first tombstone seen, or the empty slot that ended the search).',
        'Count tombstones in the fill level. Rebuild into a table at least 4× the live count so the next rebuild is far away.',
        'For the proof, think about what a search needs: no empty slot between a key\'s home and its position.',
      ],
      bruteForce: {
        idea: 'A list of (key, value) pairs, scanned linearly on every operation.',
        code: `class ProbeMap:
    def __init__(self):
        self.pairs = []

    def _find(self, key):
        for i, (k, _) in enumerate(self.pairs):
            if k == key:
                return i
        return -1

    def put(self, key, value):
        i = self._find(key)
        if i >= 0:
            self.pairs[i] = (key, value)
        else:
            self.pairs.append((key, value))

    def get(self, key):
        i = self._find(key)
        return None if i < 0 else self.pairs[i][1]

    def remove(self, key):
        i = self._find(key)
        if i < 0:
            return False
        self.pairs.pop(i)
        return True

    def __len__(self):
        return len(self.pairs)`,
        time: '$O(n)$ per operation', space: '$O(n)$',
      },
      optimized: {
        idea: 'Linear probing with tombstones; one probe routine; rebuild when fill > 1/2.',
        code: `_TOMB = object()

class ProbeMap:
    def __init__(self, capacity=8):
        self.slots = [None] * capacity
        self.live = 0                   # occupied slots
        self.fill = 0                   # occupied + tombstones

    def _probe(self, key):
        """(index of key or -1, first reusable index on the path)."""
        m = len(self.slots)
        i = hash(key) % m
        reuse = -1
        while self.slots[i] is not None:
            s = self.slots[i]
            if s is _TOMB:
                if reuse < 0:
                    reuse = i
            elif s[0] == key:
                return i, -1
            i = (i + 1) % m
        return -1, (i if reuse < 0 else reuse)

    def put(self, key, value):
        at, free = self._probe(key)
        if at >= 0:
            self.slots[at] = (key, value)
            return
        if self.slots[free] is None:
            self.fill += 1
        self.slots[free] = (key, value)
        self.live += 1
        if 2 * self.fill > len(self.slots):
            self._rebuild()

    def get(self, key):
        at, _ = self._probe(key)
        return None if at < 0 else self.slots[at][1]

    def remove(self, key):
        at, _ = self._probe(key)
        if at < 0:
            return False
        self.slots[at] = _TOMB
        self.live -= 1
        return True

    def _rebuild(self):
        entries = [s for s in self.slots if s is not None and s is not _TOMB]
        m = 8
        while m < 4 * len(entries):
            m *= 2
        self.slots = [None] * m
        for k, v in entries:
            i = hash(k) % m
            while self.slots[i] is not None:
                i = (i + 1) % m
            self.slots[i] = (k, v)
        self.live = self.fill = len(entries)

    def __len__(self):
        return self.live`,
        time: '$O(1)$ amortized expected per operation', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Invariant (I):** for every stored key $k$ at index $p$, every slot on $k$\'s probe path from its home $h(k) mod m$ up to (not including) $p$ is non-empty (occupied or a tombstone). **Invariant (F):** `fill < m` after every operation, so at least one slot is empty and every probe loop terminates.' },
        { t: 'p', text: '**Search is correct given (I).** `_probe` walks $k$\'s path and stops only at an empty slot. If $k$ is stored at $p$, (I) says the walk cannot stop before $p$, so it finds $k$. If the walk stops at an empty slot, $k$ is not stored at any later position, because that would put an empty slot on its path; so $k$ is absent. The walk also passes every slot where $k$ could be, so `put` overwrites rather than duplicates.' },
        { t: 'p', text: '**Each operation maintains (I).** `put` of a new key stores it at the first tombstone or the terminating empty slot on its own path; every earlier slot on that path was non-empty, so (I) holds for the new key, and filling a slot cannot create an empty slot on anyone else\'s path. Overwriting changes no slot\'s state. `remove` turns an occupied slot into a tombstone, which is still non-empty, so no path gains an empty slot. `_rebuild` starts from an empty table and inserts each key at the first empty slot on its path: (I) holds for each key by construction. **(F)** holds because a rebuild happens as soon as `fill` passes $m/2$, and afterwards `fill = live ≤ m/4`.' },
        { t: 'p', text: '**Cost.** Between rebuilds, `fill ≤ m/2`, so the load including tombstones is at most ½ and, under uniform hashing, a probe walk has expected length $O(1)$ (about 2.5 for a linear-probing miss at $α = 0.5$). A rebuild costs $O(m)$; it happens only after `fill` has grown from at most $m/4$ to above $m/2$, i.e. after at least $m/4$ insertions into empty slots, so charging the rebuild to those insertions costs $O(1)$ each. Removals never trigger rebuilds but are charged when their tombstones are cleared. So all operations are $O(1)$ amortized expected. ∎' },
      ],
      tests: [
        { input: '(lambda m: (m.put(1, "a"), m.put(9, "b"), m.put(17, "c"), m.remove(9), m.get(17), m.get(9), len(m))[3:])(ProbeMap())', expected: "(True, 'c', None, 2)" },
        { input: '(lambda m: (m.put("k", 1), m.put("k", 2), len(m), m.get("k"))[2:])(ProbeMap())', expected: '(1, 2)' },
        { input: 'ProbeMap().remove("absent")', expected: 'False' },
        { input: '(lambda m: ([m.put(i, -i) for i in range(5000)], [m.remove(i) for i in range(0, 5000, 2)], len(m), m.get(4999), m.get(4998), m.remove(4998))[2:])(ProbeMap())', expected: '(2500, -4999, None, False)' },
        { input: '(lambda m: ([(m.put(i, i), m.remove(i)) for i in range(10000)], len(m), m.get(9999))[1:])(ProbeMap())', expected: '(0, None)' },
        { input: '(lambda m: (m.put(1, "a"), m.put(9, "b"), m.remove(1), m.put(9, "z"), len(m), m.get(9), m.remove(9), len(m)))(ProbeMap())[4:]', expected: "(1, 'z', True, 0)" },
      ],
    },
  },

  // M — summary sheet
  summary: {
    keyIdeas: [
      '**Hash function + compression:** `hash(key) % m`. A good hash is deterministic, consistent with `==`, fast and spreads similar keys apart; it must use the whole key (and its order). Polynomial hashing: `h = (h * B + code(c)) % p`.',
      '**Table size matters:** strides that share a factor with $m$ crowd into few slots. Use a prime $m$, or a power of two plus mixing of the high bits (CPython\'s perturbation).',
      '**Load factor** $α = n/m$ governs cost. **Chaining:** expected $Θ(1 + α)$ (unsuccessful $α$ comparisons, successful $≈ 1 + α/2$), by linearity of expectation under uniform hashing.',
      '**Open addressing:** probe a sequence of slots; needs $α < 1$. Uniform probing: unsuccessful $≤ 1/(1 − α)$ (geometric series). Linear probing: $½(1 + 1/(1 − α)²)$ for a miss because of **primary clustering**, but cache-friendly. Keep $α ≲ 2/3$.',
      '**Deletion in open addressing uses tombstones:** searches pass them, inserts reuse the first one only after searching to an empty slot, and they count toward the load. Invariant: no empty slot on a key\'s path before it.',
      '**Resizing:** rehash every key into the new table (`% new_m`); doubling makes total rehash work $< 2n$, so insertion is $O(1)$ amortized. Constant-increment growth is quadratic.',
      '**CPython dict:** open addressing, $2ᵏ$ slots, resize at 2/3; compact layout (sparse indices + dense insertion-ordered entries); perturbed probing $i ← 5i + 1 + perturb$; stored hashes speed comparisons and resizes.',
      '[Advanced] **Hash flooding** exploits a known hash; defences are randomized seeds (Python\'s SipHash for `str`), tree-ified buckets (Java), and universal hashing ($P(collision) ≤ 1/m$ for any two keys).',
    ],
    complexity: [
      { operation: 'Chaining, any operation', average: '$Θ(1 + α)$', worst: '$O(n)$', why: 'Scan one chain of expected length $α$.' },
      { operation: 'Uniform probing, miss / insert', average: '$≤ 1/(1 − α)$', worst: '$O(n)$', why: 'Each further probe occupied with probability ≤ $α$.' },
      { operation: 'Linear probing, miss', average: '$½(1 + 1/(1 − α)²)$', worst: '$O(n)$', why: 'Primary clustering.' },
      { operation: 'Resize by doubling', average: '$O(1)$ amortized per insert', worst: '$O(n)$ for one resize', why: 'Geometric series of rebuild sizes.' },
    ],
    templates: [
      { id: 'tpl-chain', title: 'Chained lookup', code: `bucket = buckets[hash(key) % len(buckets)]
for k, v in bucket:
    if k == key:
        return v
return None` },
      { id: 'tpl-probe', title: 'Linear-probing search with tombstones', code: `i = hash(key) % m
reuse = -1
while slots[i] is not None:          # stop only at EMPTY
    s = slots[i]
    if s is TOMB:
        if reuse < 0:
            reuse = i                # first reusable slot
    elif s[0] == key:
        return i                     # found
    i = (i + 1) % m
# absent: insert at reuse if reuse >= 0, else at i` },
      { id: 'tpl-poly', title: 'Polynomial hash (Horner)', code: `h = 0
for c in s:
    h = (h * B + ord(c)) % p` },
      { id: 'tpl-rehash', title: 'Rehash on resize', code: `old = slots
slots = [None] * new_m
for entry in old:
    if entry is live:
        insert entry at hash(entry.key) % new_m` },
    ],
  },

  flashcards: [
    { id: 'fc-alpha', front: 'What is the load factor?', back: '$α = n/m$: keys per slot. Cost of every hash-table operation is a function of $α$.' },
    { id: 'fc-good-hash', front: 'Properties of a good hash function?', back: 'Deterministic, consistent with `==`, fast, uses the whole key including order, spreads similar keys apart.' },
    { id: 'fc-sum-hash', front: 'Why is "sum of character codes" a bad string hash?', back: 'It ignores order (all anagrams collide) and sums fall in a narrow range.' },
    { id: 'fc-modulus', front: 'Why prefer a prime table size (or mixing) with `h % m`?', back: 'Keys with a stride sharing a factor with $m$ would use only a fraction of the slots.' },
    { id: 'fc-chain-cost', front: 'Chaining: expected unsuccessful and successful search cost?', back: '$α$ comparisons for a miss; about $1 + α/2$ for a hit. Both $Θ(1 + α)$.' },
    { id: 'fc-uniform', front: 'Uniform probing: bound on probes for a miss?', back: '$1/(1 − α)$, from $P(more than  i) ≤ αⁱ$.' },
    { id: 'fc-linear', front: 'Linear probing: expected probes for a miss, and why it is high?', back: '$½(1 + 1/(1 − α)²)$ (50.5 at $α = 0.9$), due to primary clustering.' },
    { id: 'fc-tombstone', front: 'Why tombstones?', back: 'Emptying a slot would end searches early and hide keys stored beyond it.' },
    { id: 'fc-tomb-insert', front: 'How does insert treat tombstones?', back: 'Remember the first, keep probing to an empty slot (to rule out a duplicate), then store at the remembered tombstone.' },
    { id: 'fc-resize', front: 'Why must every key be rehashed on resize?', back: 'The slot is `hash % m` and $m$ changed.' },
    { id: 'fc-doubling', front: 'Why is resizing $O(1)$ amortized?', back: 'Doubling: rebuild sizes form a geometric series, total $< 2n$ over $n$ inserts.' },
    { id: 'fc-cpython', front: 'CPython dict in one line?', back: 'Open addressing on $2ᵏ$ slots, resize at 2/3 full, compact indices + ordered entries, perturbed probing.' },
    { id: 'fc-hash-neg1', front: '`hash(-1)` in CPython?', back: '−2, because −1 signals an error in the C API.' },
    { id: 'fc-universal', front: '[Advanced] Universal hashing guarantee?', back: 'For any $x ≠ y$, a random function from the family collides them with probability ≤ $1/m$.' },
  ],
};
