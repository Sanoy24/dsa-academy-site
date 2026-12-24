// Chapter 19 · Hash Maps and Hash Sets. Data only (schema v1): no functions, no markup.
export default {
  schemaVersion: 1,
  id: 'hash-tables',

  // A — objectives
  objectives: [
    'Define the map (dictionary) and set abstract data types and state what each operation costs in a hash table: $O(1)$ on average, $O(n)$ in the worst case.',
    'Explain the core idea of hashing: turn a key into an array index, then confirm with an equality check, and why collisions are unavoidable.',
    'Use Python\'s `dict`, `set`, `Counter` and `defaultdict` fluently, including set algebra, insertion order and the cost of each operation.',
    'State the hashability rules (equal keys must have equal hashes, keys must not change while stored), and predict surprises such as `1`, `1.0` and `True` being the same key.',
    'Replace $O(n)$ searches with $O(1)$ lookups to turn quadratic algorithms into linear ones (two sum, duplicates, anagram groups, longest consecutive run, subarray sums), and know when a hash table is the wrong tool.',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'arrays': 'A hash table is an array underneath, and its speed comes from the array\'s $O(1)$ access by index. You need that fact, and the cost of a linear scan ($O(n)$) that hashing is designed to avoid.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'A library with a million books, shelved in the order they arrived, is useless: finding one title means walking the shelves. Shelve them alphabetically and you can binary-search, about 20 steps. But a cloakroom does better still. You hand over your coat, get ticket 417, and on the way out the attendant walks straight to hook 417. **One step**, however many coats there are.' },
    { t: 'p', text: 'A **hash table** gives you the cloakroom for any kind of key, not just numbered tickets. A **hash function** turns the key (a name, a word, a tuple) into a number, and that number picks a slot in an array. Looking a key up means computing its slot and checking it. On average this takes the same time whether the table holds ten items or ten million.' },
    { t: 'p', text: 'Python\'s `dict` and `set` are hash tables, and they are the most useful data structures in coding interviews: a large fraction of "make this faster" answers are "remember what you have seen in a hash map". This chapter is about **using** them well and knowing what they cost. [Inside a Hash Table](#hashing-internals) opens one up.' },
    { t: 'predict', prompt: 'A list holds 10,000 numbers and a set holds the same numbers. Roughly how many times faster is checking 10,000 values for membership in the set than in the list? Give the nearest power of ten.', accept: ['1000', '10^3', '1e3', '2000', '2300'], numeric: true, placeholder: 'e.g. 10', explain: '**About 2,000 times** (measured: 2.31 s for the list, 0.001 s for the set, CPython 3.13). Each `x in list` scans up to 10,000 elements; each `x in set` computes one hash and checks about one slot. The gap grows with $n$: the list is $O(n)$ per lookup, the set $O(1)$ on average.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'adts', title: 'Maps and sets: the abstract data types', label: 'essential',
      blocks: [
        { t: 'p', text: 'A **map** (also called a dictionary or associative array) stores **key → value** pairs, with each key appearing at most once. A **set** stores keys alone: a collection without duplicates whose main question is "is $x$ in it?". A set is a map that only remembers the keys.' },
        { t: 'table', head: ['Map operation', 'Python', 'Set operation', 'Python'], rows: [
          ['put(key, value): insert or overwrite', '`d[k] = v`', 'add(x)', '`s.add(x)`'],
          ['get(key): value, or "missing"', '`d[k]`, `d.get(k)`', 'contains(x)', '`x in s`'],
          ['contains(key)', '`k in d`', 'remove(x)', '`s.remove(x)`, `s.discard(x)`'],
          ['delete(key)', '`del d[k]`, `d.pop(k)`', 'size', '`len(s)`'],
          ['iterate keys / values / pairs', '`d`, `d.values()`, `d.items()`', 'iterate', '`for x in s`'],
        ] },
        { t: 'p', text: 'These ADTs promise nothing about order or speed by themselves. Three implementations are common, and choosing between them is a real decision:' },
        { t: 'table', head: ['Implementation', 'Lookup', 'Insert / delete', 'Keeps keys sorted?'], rows: [
          ['Unsorted list of pairs', '$O(n)$', '$O(1)$ append / $O(n)$ delete', 'no'],
          ['Sorted array + binary search', '$O(log n)$', '$O(n)$ (shifting)', 'yes'],
          ['Balanced search tree ([Binary Search Trees](#binary-search-trees))', '$O(log n)$', '$O(log n)$', 'yes'],
          ['**Hash table**', '**$O(1)$ average**, $O(n)$ worst', '**$O(1)$ average**', 'no'],
        ], caption: 'The hash table wins on speed and loses on order. It cannot answer "smallest key", "keys between 10 and 20" or "next key after 15" without looking at everything.' },
      ],
    },
    {
      id: 'idea', title: 'The idea: from a key to an array index', label: 'essential',
      blocks: [
        { t: 'h', text: 'Step 1: direct addressing' },
        { t: 'p', text: 'If the keys are small non-negative integers, say ages from 0 to 130, no cleverness is needed: use an array of 131 slots and store the value for key $k$ in slot $k$. Lookup, insert and delete are single array accesses, $O(1)$ in the worst case. This is a **direct-address table**, and you have used it whenever you wrote `count = [0] * 26` and `count[ord(c) - ord("a")] += 1`.' },
        { t: 'p', text: 'It breaks down when the set of **possible** keys (the universe) is huge compared with the keys you actually store. A table indexed by every possible 64-bit integer would need $2⁶⁴$ slots; one indexed by every possible string is infinite.' },
        { t: 'h', text: 'Step 2: hash the key into a small range' },
        { t: 'p', text: 'A **hash function** $h$ maps any key to an integer, and reducing it modulo the table size $m$ gives a slot in $0 … m − 1$. The table then needs only about as many slots as there are keys stored. To look up key $k$: compute $h(k) mod m$, go to that slot, and **compare** the key stored there with $k$, because different keys can land in the same slot.' },
        { t: 'figure', diagram: { kind: 'array', values: ['·', '"ann": 31', '·', '"bo": 7', '"cy": 12', '·', '·', '·'], highlight: [1, 3, 4] }, caption: 'A table with $m = 8$ slots. Each key is stored at slot $h(key) mod 8$ (here 1, 3 and 4). A lookup computes the slot from the key and checks what is there, without looking at any other slot.' },
        { t: 'h', text: 'Collisions cannot be avoided' },
        { t: 'p', text: 'When two different keys hash to the same slot, they **collide**. Collisions are not a flaw of a particular hash function: if the universe has more possible keys than the table has slots, some two keys must share a slot (the **pigeonhole principle**). They are also common long before the table is full. With 23 keys in 365 slots, the chance that some two collide is already 50.7%, the "birthday paradox"; with 2,000 keys in a million slots it is 86.5%.' },
        { t: 'p', text: 'So every hash table needs a **collision-resolution** strategy: keep a small list at each slot (chaining), or look for another free slot (open addressing). Either way, a lookup checks a few candidates and uses `==` to find the right key. [Inside a Hash Table](#hashing-internals) analyses both. For using hash tables, three facts suffice:' },
        { t: 'list', ordered: true, items: [
          'A lookup computes the hash once, then compares the key with a few candidates. With a good hash function and a table kept less than full, the expected number of candidates is a small constant: **$O(1)$ average**.',
          'The table **resizes** (allocates a bigger array and re-inserts everything) when it gets too full. Growing by a factor makes this $O(1)$ amortized per insertion, exactly as for [dynamic arrays](#dynamic-arrays).',
          'If many keys share a slot, those candidates must all be compared: in the worst case all $n$ keys collide and a lookup is **$O(n)$**.',
        ] },
      ],
    },
    {
      id: 'python', title: 'Python\'s dict and set in practice', label: 'essential',
      blocks: [
        { t: 'code', code: `ages = {"ann": 31, "bo": 7}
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
print(len(seen), 2 in seen)      # 3 True` },
        { t: 'table', head: ['Operation', 'Average', 'Worst', 'Notes'], rows: [
          ['`d[k]`, `d[k] = v`, `k in d`, `del d[k]`', '$O(1)$', '$O(n)$', '`d[k]` raises `KeyError` if missing'],
          ['`d.get(k, default)`, `d.setdefault(k, v)`, `d.pop(k, default)`', '$O(1)$', '$O(n)$', 'no exception when missing'],
          ['`s.add(x)`, `x in s`, `s.discard(x)`', '$O(1)$', '$O(n)$', '`s.remove(x)` raises if missing; `discard` does not'],
          ['iterate, `list(d)`, `d.copy()`', '$O(n)$', '$O(n)$', ''],
          ['`s | t` (union)', '$O(|s| + |t|)$', '', 'builds a new set'],
          ['`s & t` (intersection)', '$O(min(|s|, |t|))$', '', 'iterates the smaller set, looks up in the larger'],
          ['`s - t` (difference)', '$O(|s|)$', '', 'one lookup in `t` per element of `s`'],
          ['`set(list)`, `dict.fromkeys(list)`', '$O(n)$', '', 'one insertion per element'],
        ], caption: 'Average cases assume keys whose hashes spread well, which is true for Python\'s built-in types.' },
        { t: 'h', text: 'Insertion order' },
        { t: 'p', text: 'Since Python 3.7 a `dict` remembers insertion order: iteration yields keys in the order they were first inserted (overwriting a value keeps the key\'s position; deleting and re-inserting moves it to the end). **Sets do not**: iterate over a set and the order is arbitrary, so never depend on it. If you need sorted output, call `sorted(...)`: $O(n log n)$.' },
        { t: 'h', text: 'Two helpers you will use constantly' },
        { t: 'code', code: `from collections import Counter, defaultdict

counts = Counter("mississippi")
print(counts["s"], counts["z"])          # 4 0   (missing keys count as 0)
print(counts.most_common(2))             # [('i', 4), ('s', 4)]

groups = defaultdict(list)               # missing key -> new empty list
for word in ["eat", "tea", "tan", "ate", "nat"]:
    groups[len(word)].append(word)
print(dict(groups))                      # {3: ['eat', 'tea', 'tan', 'ate', 'nat']}` },
        { t: 'p', text: '`Counter` is a dict that counts; `most_common(k)` sorts by count ($O(n log n)$, or $O(n log k)$ with a heap when $k$ is small). `defaultdict(factory)` creates a missing key\'s value by calling `factory()`, which removes the `if key not in d: d[key] = []` boilerplate. Ties in `most_common` are broken by insertion order, which is why `i` comes before `s` above.' },
        { t: 'callout', tone: 'warning', title: 'Do not change a dict\'s size while iterating over it', blocks: [
          { t: 'p', text: '`for k in d: del d[k]` raises `RuntimeError: dictionary changed size during iteration`. Iterate over a snapshot instead: `for k in list(d):`. Changing the **value** of an existing key while iterating is fine.' },
        ] },
      ],
    },
    {
      id: 'hashability', title: 'What can be a key: hashability and equality', label: 'essential',
      blocks: [
        { t: 'p', text: 'Keys of a dict and elements of a set must be **hashable**: `hash(x)` must work, and two promises must hold.' },
        { t: 'list', ordered: true, items: [
          '**Equal keys have equal hashes:** if `a == b` then `hash(a) == hash(b)`. Otherwise two equal keys could land in different slots, and a lookup for one would miss the other.',
          '**A key\'s hash never changes while it is stored.** The table filed the key in a slot computed from its hash; if the hash changed, the key would be in the wrong place and lookups would miss it.',
        ] },
        { t: 'p', text: 'The converse of (1) is **not** required: unequal keys may share a hash (that is just a collision). Python\'s built-in types follow the rules like this:' },
        { t: 'table', head: ['Type', 'Hashable?', 'Why'], rows: [
          ['`int`, `float`, `str`, `bytes`, `bool`, `None`', 'yes', 'immutable'],
          ['`tuple`', 'only if every element is hashable', '`(1, 2)` yes; `(1, [2])` no'],
          ['`frozenset`', 'yes', 'the immutable set; use it for a set of sets'],
          ['`list`, `dict`, `set`', '**no**: `TypeError: unhashable type`', 'mutable, so the hash could change'],
          ['your own class', 'yes by default (by identity)', 'defining `__eq__` without `__hash__` makes it unhashable'],
        ] },
        { t: 'p', text: 'To use a list as a key, convert it: `tuple(lst)` for an ordered sequence, `frozenset(lst)` when order does not matter, or a canonical string. Grouping anagrams uses `tuple(sorted(word))` or a tuple of 26 letter counts as the key.' },
        { t: 'callout', tone: 'counterexample', title: '`1`, `1.0` and `True` are the same key', blocks: [
          { t: 'p', text: 'They compare equal (`1 == 1.0 == True`), so rule (1) forces equal hashes, and the dict treats them as one key: `{1: "a", 1.0: "b", True: "c"}` is `{1: "c"}`. The first key object is kept and the last value wins. Mixing booleans and integers as keys in one dict is a classic source of lost entries.' },
        ] },
        { t: 'callout', tone: 'counterexample', title: 'A key that changes after insertion becomes unfindable', blocks: [
          { t: 'code', code: `class Point:
    def __init__(self, x, y):
        self.x, self.y = x, y
    def __eq__(self, other):
        return (self.x, self.y) == (other.x, other.y)
    def __hash__(self):
        return hash((self.x, self.y))     # depends on mutable fields

p = Point(1, 2)
s = {p}
p.x = 100                                 # mutate the stored key
print(p in s, Point(1, 2) in s, len(s))   # False False 1` },
          { t: 'p', text: 'After the mutation, `p in s` hashes the new coordinates and looks in a different slot; `Point(1, 2) in s` finds the right slot but the stored object no longer compares equal. The element is in the set but no lookup can reach it. Keys must be immutable, or at least never mutated while stored. Frozen dataclasses (`@dataclass(frozen=True)`) give you this for free.' },
        ] },
      ],
    },
    {
      id: 'average-worst', title: 'Average O(1), worst case O(n)', label: 'essential',
      blocks: [
        { t: 'p', text: 'The $O(1)$ is an **average**: it assumes the keys\' hashes spread evenly over the slots, so each slot holds about the same small number of candidates. If the hash function sends many keys to one slot, those lookups degrade to a scan of all of them.' },
        { t: 'p', text: 'You can watch this happen by giving a class a terrible hash, one that returns 0 for everything. Building a set of such objects means each insertion compares the new key with every key already in its (single) slot chain:' },
        { t: 'table', head: ['$n$ objects', '`__hash__` returns 0', '`__hash__` returns `hash(self.v)`'], rows: [
          ['1,000', '0.114 s', '—'],
          ['2,000', '0.427 s', '—'],
          ['4,000', '1.94 s', '0.001 s'],
        ], caption: 'Measured on CPython 3.13. Doubling $n$ roughly quadruples the time: $n$ insertions at $O(n)$ each is $Θ(n²)$. With a hash that spreads, 4,000 insertions take a millisecond.' },
        { t: 'p', text: 'For built-in keys this worst case does not happen by accident. It can happen **on purpose**: an attacker who knows the hash function can send a web server thousands of keys that all collide, turning each request into quadratic work ("hash flooding"). Python defends string and bytes keys by **randomizing** their hash with a secret seed chosen at start-up, which is why `hash("abc")` differs between runs. Integers are not randomized: `hash(5) == 5`.' },
        { t: 'callout', tone: 'interview', title: 'How to state hash-table complexity in an interview', blocks: [
          { t: 'p', text: 'Say "$O(1)$ average per operation, so the algorithm is $O(n)$ expected". If asked about the worst case: "$O(n)$ per operation if everything collides, which a good or randomized hash function makes vanishingly unlikely; if worst-case guarantees matter, a balanced tree gives $O(log n)$."' },
        ] },
        { t: 'h', text: 'What hashing buys in a real algorithm' },
        { t: 'p', text: 'The classic interview move is replacing an inner loop that **searches** with a lookup. Two sum asks for two indices whose values add up to a target. Checking every pair is $Θ(n²)$; storing each value\'s index in a dict and asking "have I seen `target − x`?" is one pass. For $n = 10⁴$ with no solution (the worst case), the pair loop took 8.9 s and the dict version 0.004 s.' },
      ],
    },
    {
      id: 'choosing', title: 'When not to use a hash table, and what to use instead', label: 'essential',
      blocks: [
        { t: 'table', head: ['You need…', 'A hash table…', 'Use instead'], rows: [
          ['keys in sorted order, the min or max key', 'has no order (dict: insertion order only)', 'sort once, a heap ([Heaps](#heaps)) or a balanced tree'],
          ['range queries: keys between $a$ and $b$', 'must scan everything', 'sorted list + `bisect`, or a tree'],
          ['"nearest key" / predecessor / successor', 'cannot do it', 'sorted list + `bisect`, or a tree'],
          ['keys that are small integers in a known range', 'works, but with overhead', 'a plain list indexed by key (`[0] * 26`)'],
          ['the smallest memory footprint', 'uses 4–5× a list\'s memory', 'a list or `array` module'],
          ['guaranteed worst-case time', 'is $O(n)$ in the worst case', 'a balanced tree: $O(log n)$ guaranteed'],
        ] },
        { t: 'p', text: '**Memory.** A hash table keeps spare empty slots so that collisions stay rare, and stores the hash alongside each key. Measured with `sys.getsizeof` for $10⁶$ integers (not counting the integer objects themselves): `list` 8.0 MB, `set` 33.6 MB, `dict` (keys mapped to `None`) 41.9 MB.' },
        { t: 'p', text: '**Small collections.** For a handful of items (say under 10), a linear scan of a list or tuple is about as fast as hashing, and `x in ("a", "e", "i", "o", "u")` is perfectly fine. Asymptotics describe growth; they matter when $n$ is large.' },
        { t: 'h', text: 'Where hash tables are used in real systems' },
        { t: 'list', items: [
          'Python itself: every object\'s attributes, every module\'s global names and every keyword-argument call use dicts.',
          'Caches (memoization, web caches, `functools.lru_cache`): key → previously computed result.',
          'Databases: hash indexes for equality lookups and hash joins for matching rows of two tables.',
          'Compilers and interpreters: symbol tables mapping names to declarations.',
          'Deduplication and counting at scale: unique visitors, word frequencies, "have we crawled this URL?".',
        ] },
      ],
    },
    {
      id: 'set-of-states', title: 'Hashing composite keys and canonical forms', label: 'advanced',
      blocks: [
        { t: 'p', text: 'Many problems become a lookup once you pick the right key. The skill is designing a **canonical form**: a hashable value that is equal for exactly the things you want to treat as the same.' },
        { t: 'table', head: ['Treat as the same…', 'Canonical key', 'Cost to build'], rows: [
          ['anagrams (`"eat"`, `"tea"`)', '`tuple(sorted(w))` or a tuple of 26 counts', '$O(k log k)$ or $O(k)$ for a word of length $k$'],
          ['grid cells', '`(row, col)`', '$O(1)$'],
          ['unordered pairs `{a, b}`', '`(min(a, b), max(a, b))` or `frozenset((a, b))`', '$O(1)$'],
          ['strings equal up to a shift (`"abc"`, `"bcd"`)', 'tuple of differences between consecutive letters, mod 26', '$O(k)$'],
          ['a whole board or puzzle state', 'a tuple of tuples, or a string', '$O(size)$'],
        ] },
        { t: 'p', text: 'The cost of hashing a key is proportional to its size: hashing a string of length $k$ reads all $k$ characters (Python caches a string\'s hash after the first time, and tuples are re-hashed every time). So "$O(1)$ per lookup" really means $O(k)$ for keys of size $k$, which matters when the keys are long.' },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { viz: 'hash-table', state: { mode: 'chaining' }, caption: 'Put, look up and delete keys in a chained table. Watch the slot computed from each key, the comparisons along one chain, and the resize when the load factor passes 0.75.' },
    { diagram: { kind: 'array', values: ['·', '"ann"', '·', '"bo"', '"cy"', '·', '·', '·'], highlight: [3] }, caption: 'Looking up `"bo"`: compute its slot (3) from its hash, go there, and confirm with `==`. No other slot is read.' },
    { diagram: { kind: 'array', values: [2, 7, 11, 15], pointers: { i: 2 }, highlight: [0, 1] }, caption: 'Two sum with target 9 at index 2: the dict already holds `{2: 0, 7: 1}`. The value 11 needs −2, which is not there, so 11 is added; at index 1 the needed 2 was found, giving `[0, 1]`.' },
  ],

  // F — code
  code: [
    {
      id: 'two-sum', title: 'From $O(n²)$ to $O(n)$: two sum with a dict',
      code: `def two_sum_pairs(nums, target):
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
print(two_sum([3, 3], 6), two_sum([3, 2, 4], 6), two_sum([1, 2], 7))  # [0, 1] [1, 2] None`,
      walkthrough: [
        { lines: [1, 8], text: 'The brute force asks, for every pair $i < j$, whether the values sum to the target: $n(n − 1)/2$ checks, $Θ(n²)$.' },
        { lines: [10, 12], text: 'The fast version replaces the inner loop\'s **search** ("is there a $j$ with `nums[j] == target − x`?") by a dict lookup. The dict maps each value seen so far to its index.' },
        { lines: [13, 16], text: 'For each `x`, the partner it needs is `target − x`. If that value has already appeared, we have the pair: the earlier index and the current one.' },
        { lines: [17, 17], text: 'Insert `x` only **after** checking. With `[3, 2, 4]` and target 6, inserting first would let 3 pair with itself. With `[3, 3]`, the second 3 finds the first one, which is correct.' },
        { lines: [20, 21], text: 'One pass, one lookup and one insertion per element: $O(n)$ expected time, $O(n)$ extra space. The trade is memory for time.' },
      ],
      tests: [
        { input: 'two_sum([2, 7, 11, 15], 9)', expected: '[0, 1]' },
        { input: 'two_sum([3, 2, 4], 6)', expected: '[1, 2]' },
        { input: 'two_sum([3, 3], 6)', expected: '[0, 1]' },
        { input: 'two_sum([1, 2], 7)', expected: 'None' },
        { input: 'two_sum([-1, -2, -3, -4, -5], -8)', expected: '[2, 4]' },
      ],
    },
    {
      id: 'counting', title: 'Counting and grouping, three ways',
      code: `from collections import Counter, defaultdict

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
# {'a': ['ant', 'ape'], 'b': ['bee', 'bat']}`,
      walkthrough: [
        { lines: [3, 7], text: 'The basic frequency map. `counts.get(c, 0)` returns 0 for a character not yet seen, so one line handles both cases. $O(n)$ for a string of length $n$.' },
        { lines: [9, 15], text: 'A common two-pass shape: count everything first, then scan the input again in its original order to find the first element with the property. Iterating over the Counter instead would also work here (dicts keep insertion order), but scanning `s` states the intent directly.' },
        { lines: [17, 21], text: '`defaultdict(list)` creates an empty list the first time a key is used, so grouping is a single `append` per item.' },
      ],
      tests: [
        { input: 'char_counts("banana")', expected: "{'b': 1, 'a': 3, 'n': 2}" },
        { input: 'char_counts("")', expected: '{}' },
        { input: 'first_unique("leetcode")', expected: '0' },
        { input: 'first_unique("loveleetcode")', expected: '2' },
        { input: 'first_unique("aabb")', expected: '-1' },
        { input: 'group_by_first_letter(["ant", "bee", "ape", "bat"])', expected: "{'a': ['ant', 'ape'], 'b': ['bee', 'bat']}" },
      ],
    },
    {
      id: 'set-algebra', title: 'Set operations and their costs',
      code: `a = {1, 2, 3, 4}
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
print(missing_numbers([4, 3, 2, 7, 8, 2, 3, 1], 8))     # [5, 6]`,
      walkthrough: [
        { lines: [1, 8], text: 'Set algebra is built from membership tests. Intersection iterates over the **smaller** set and looks each element up in the larger, so it costs $O(min(|a|, |b|))$; difference must test every element of the left set. The printed order of small integer sets happens to look sorted, but set order is not guaranteed; sort when order matters.' },
        { lines: [10, 12], text: 'Building the two sets is $O(n + m)$, the intersection $O(min)$, and sorting the result $O(r log r)$ for $r$ common values. Compare the nested-loop version, $O(nm)$.' },
        { lines: [14, 16], text: 'Difference against the full range finds what is missing in $O(n)$. ([Bit Manipulation](#bit-manipulation) and in-place marking give $O(1)$-space versions.)' },
      ],
      tests: [
        { input: 'common_elements([4, 9, 5, 9], [9, 4, 9, 8, 4])', expected: '[4, 9]' },
        { input: 'common_elements([1, 2], [3])', expected: '[]' },
        { input: 'missing_numbers([4, 3, 2, 7, 8, 2, 3, 1], 8)', expected: '[5, 6]' },
        { input: 'missing_numbers([1, 1], 2)', expected: '[2]' },
      ],
    },
    {
      id: 'keys-demo', title: 'Hashability rules in action',
      code: `print(hash(5), hash("abc") == hash("abc"))   # 5 True (equal objects, equal hashes)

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

print({Point(1, 2): "p"}[Point(1, 2)])        # p  (frozen: hashable and safe)`,
      walkthrough: [
        { lines: [1, 1], text: 'Small integers hash to themselves. A string\'s hash is the same within one run of Python, but string hashes are randomized between runs, so never store or print them as if they were stable.' },
        { lines: [3, 4], text: 'Equal keys collapse into one entry: the first key object (`1`) is kept and the last value (`"c"`) wins.' },
        { lines: [6, 9], text: 'Lists are mutable and therefore unhashable. Convert to a tuple to use one as a key.' },
        { lines: [11, 15], text: 'Tuples are the usual composite key (grid coordinates, pairs, states). For an unordered collection as a key, use `frozenset`.' },
        { lines: [17, 24], text: 'A frozen dataclass generates `__eq__` and `__hash__` from its fields and forbids assigning to them, so its instances can never become unfindable keys.' },
      ],
      tests: [
        { input: 'len({1: "a", 1.0: "b", True: "c"})', expected: '1' },
        { input: 'pos[(0, 0)]', expected: "'start'" },
        { input: 'Point(1, 2) == Point(1, 2) and hash(Point(1, 2)) == hash(Point(1, 2))', expected: 'True' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'Lookup, insert, delete (`dict`, `set`)', best: '$O(1)$', average: '$O(1)$', worst: '$O(n)$', space: '$O(n)$ total', why: 'Hash the key, go to its slot, compare with the few candidates there. Average: a good hash spreads keys so each slot has $O(1)$ expected candidates. Worst: all $n$ keys collide and every comparison is needed.' },
      { operation: 'Insert, including resizing', average: '$O(1)$ amortized', worst: '$O(n)$ for the insert that triggers a resize', space: '$O(n)$', why: 'A resize re-inserts every key into a table a constant factor larger; growth by a factor makes total resize work $O(n)$ over $n$ insertions.' },
      { operation: 'Hashing a key of size $k$', worst: '$O(k)$', space: '$O(1)$', why: 'The hash reads the whole key (all characters of a string, all elements of a tuple). "$O(1)$ per operation" assumes small keys.' },
      { operation: 'Iteration over all items', worst: '$O(n)$', space: '$O(1)$', why: 'CPython\'s dict stores entries in a dense array in insertion order, so iteration visits each entry once.' },
      { operation: 'Union / intersection / difference', average: '$O(|s| + |t|)$ / $O(min(|s|, |t|))$ / $O(|s|)$', space: 'size of the result', why: 'Each is a sequence of membership tests and insertions, one per element of the set(s) iterated.' },
      { operation: 'Build from $n$ items (`set(xs)`, `Counter(xs)`)', average: '$O(n)$', worst: '$O(n²)$ if everything collides', space: '$O(n)$', why: '$n$ insertions at $O(1)$ average each.' },
      { operation: 'Two sum, duplicates, grouping (this chapter\'s problems)', average: '$O(n)$ expected', space: '$O(n)$', why: 'One pass with one or two $O(1)$-average hash operations per element.' },
    ],
    notes: [
      { t: 'p', text: '$n$ is the number of stored keys. **Theory versus practice:** the $O(n)$ worst case is real (the constant-hash experiment shows it), but with Python\'s built-in hashes and randomized string hashing it does not occur in ordinary use. The practical costs are memory (4–5× a list) and the constant factor of hashing, which is why `[0] * 26` beats a dict for counting lowercase letters.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Counting votes with a dict', level: 'beginner',
      problem: [
        { t: 'p', text: 'Trace `char_counts` style counting on the votes `["bo", "ann", "bo", "cy", "bo", "ann"]` and find the winner. Then answer: how much work did it take, and how would a list-only approach compare?' },
      ],
      steps: [
        { text: '**"bo":** not in the dict; `counts.get("bo", 0) + 1` stores 1. **"ann":** stores 1. Dict: `{bo: 1, ann: 1}`.' },
        { text: '**"bo":** found; becomes 2. **"cy":** new; 1. **"bo":** 3. **"ann":** 2. Final: `{bo: 3, ann: 2, cy: 1}`.' },
        { text: '**Winner:** `max(counts, key=counts.get)` scans the 3 entries and returns `"bo"`. Ties would go to the first key in insertion order.' },
        { text: '**Cost:** 6 votes, 6 lookups and 6 updates, each $O(1)$ average, plus one pass over the distinct names: $O(n)$. A list-only version (for each vote, scan a list of `[name, count]` pairs) costs $O(n × d)$ for $d$ distinct names, up to $Θ(n²)$ when most names are distinct.' },
      ],
      takeaway: 'A frequency map is the basic hash-table tool: one pass, `get(key, 0) + 1`, or `Counter`.',
    },
    {
      title: 'Two sum, traced', level: 'easy',
      problem: [
        { t: 'p', text: 'Trace `two_sum([3, 2, 4], 6)` and show what goes wrong if each value is inserted into the dict **before** checking for its partner.' },
      ],
      steps: [
        { text: '**i = 0, x = 3:** need 3. The dict is empty, so no. Insert `{3: 0}`.', state: { kind: 'array', values: [3, 2, 4], pointers: { i: 0 } } },
        { text: '**i = 1, x = 2:** need 4. Not present. Insert: `{3: 0, 2: 1}`.', state: { kind: 'array', values: [3, 2, 4], pointers: { i: 1 } } },
        { text: '**i = 2, x = 4:** need 2. Present at index 1. Return `[1, 2]`: $2 + 4 = 6$.', state: { kind: 'array', values: [3, 2, 4], pointers: { i: 2 }, highlight: [1, 2] } },
        { text: '**Insert-first bug:** at i = 0, insert `{3: 0}` and then look for $6 − 3 = 3$: it is there, at index 0, so the function returns `[0, 0]`, using the same element twice. Checking before inserting guarantees the partner comes from an **earlier** index.' },
        { text: '**Why one pass suffices:** if the answer is the pair $i < j$, then when the loop reaches $j$, the value at $i$ is already in the dict (it was inserted at step $i$), so the lookup for `target − nums[j]` succeeds. The loop never misses a pair; it finds each pair at its later index. Duplicate values overwrite the stored index, which is harmless: any index of the needed value gives a valid pair.' },
      ],
      takeaway: 'Turn "search for a partner" into "look up the partner". Check before you insert when an element must not pair with itself.',
    },
    {
      title: 'Grouping anagrams by a canonical key', level: 'medium',
      problem: [
        { t: 'p', text: 'Group `["eat", "tea", "tan", "ate", "nat", "bat"]` into anagram groups. Choose a key that is equal exactly for anagrams, trace the grouping, and compare the cost of two key choices.' },
      ],
      steps: [
        { text: '**Key idea:** two words are anagrams exactly when they have the same letters with the same counts. Sorting the letters produces the same string for all anagrams and different strings otherwise: `"eat"`, `"tea"`, `"ate"` all sort to `"aet"`.' },
        { text: '**Trace with `key = "".join(sorted(w))`:** eat → aet: `{aet: [eat]}`; tea → aet: `[eat, tea]`; tan → ant: new group; ate → aet: `[eat, tea, ate]`; nat → ant: `[tan, nat]`; bat → abt: new group.' },
        { text: '**Result:** `[["eat", "tea", "ate"], ["tan", "nat"], ["bat"]]`, in the order the groups were first seen (dict insertion order).' },
        { text: '**Cost with sorted keys:** each word of length $k$ costs $O(k log k)$ to sort and $O(k)$ to hash: $O(n k log k)$ total for $n$ words. **With count keys:** `tuple` of 26 letter counts costs $O(k + 26)$ per word: $O(n k)$ total. For short words the sort is faster in practice; for long words the counts win.' },
        { text: '**Why not compare every pair of words?** That is $O(n²)$ comparisons. The hash map lets each word find its group in one lookup, which is the general trick: **if "same group" can be expressed as "same canonical key", group with a dict instead of comparing pairs.**' },
      ],
      takeaway: 'Design a hashable canonical key that is equal exactly for the items you want to treat as the same; then grouping is one dict pass.',
    },
    {
      title: 'Longest consecutive run in O(n)', level: 'hard',
      problem: [
        { t: 'p', text: 'Find the length of the longest run of consecutive integers in `[100, 4, 200, 1, 3, 2]` (the values need not be adjacent in the list). Do it in $O(n)$ expected time and prove that the nested loop does not make it quadratic.' },
      ],
      steps: [
        { text: '**Sorting** gives $O(n log n)$: sort, then scan for runs. To beat it, avoid sorting: put every value in a set for $O(1)$ membership.' },
        { text: '**Only start counting at the start of a run.** A value $x$ starts a run exactly when $x − 1$ is **not** in the set. From each start, count upward while $x + 1, x + 2, …$ are present.', state: { kind: 'array', values: [1, 2, 3, 4, 100, 200], highlight: [0, 4, 5] } },
        { text: '**Trace.** 100: 99 absent, so it starts a run; 101 absent: length 1. 4: 3 present, skip. 200: start, length 1. 1: 0 absent, start; 2, 3, 4 present, 5 absent: length 4. 3 and 2: their predecessors are present, skip. Answer **4**.' },
        { text: '**Why it is $O(n)$.** The inner `while` loop looks like it could make this $O(n²)$. But it only runs from run starts, and from a start it walks through that run\'s members. Every value belongs to exactly one maximal run, so across the whole algorithm each value is stepped over by the inner loop at most once. Total work: $n$ start checks plus at most $n$ inner steps, $O(n)$ expected. Without the start check (counting up from every value), the input `1, 2, …, n` costs $n + (n − 1) + … = Θ(n²)$.' },
      ],
      takeaway: 'A set turns "is $x$ present?" into $O(1)$. To keep a nested loop linear, start the inner loop only where it cannot repeat another start\'s work, and argue by charging each step to one element.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: '`d[k]` on a missing key', blocks: [
      { t: 'p', text: 'Raises `KeyError`. Use `d.get(k, default)`, `k in d` first, `defaultdict`, or `Counter` (missing counts are 0). Note that `Counter` lookups do **not** insert the missing key, but `defaultdict` lookups **do**: `if groups[k]:` on a `defaultdict(list)` silently adds `k`.' },
    ] },
    { kind: 'mistake', title: 'Using a list or a set as a key', blocks: [
      { t: 'p', text: '`TypeError: unhashable type`. Convert with `tuple(...)` or `frozenset(...)`. For anagram-style keys, `tuple(sorted(w))` or `"".join(sorted(w))`.' },
    ] },
    { kind: 'mistake', title: 'Mutating a key after inserting it', blocks: [
      { t: 'p', text: 'The key stays in the slot computed from its old hash and becomes unreachable by any lookup. Use immutable keys (tuples, frozen dataclasses).' },
    ] },
    { kind: 'edge-case', title: '`1`, `1.0` and `True` are one key', blocks: [
      { t: 'p', text: 'Equal values must hash equally, so they collapse into one entry. Similarly `0`, `0.0`, `-0.0` and `False`. Keep key types consistent.' },
    ] },
    { kind: 'mistake', title: 'Changing a dict\'s size while iterating', blocks: [
      { t: 'p', text: '`RuntimeError: dictionary changed size during iteration`. Iterate over `list(d)` or build a new dict with a comprehension.' },
    ] },
    { kind: 'misconception', title: '"Hash tables are always O(1)"', blocks: [
      { t: 'p', text: '$O(1)$ is the average with a good hash; the worst case is $O(n)$ per operation (4,000 constant-hash keys took 1.94 s to insert against 0.001 s). Hashing a key also costs time proportional to its length.' },
    ] },
    { kind: 'misconception', title: '"Sets keep their elements in order"', blocks: [
      { t: 'p', text: 'Dicts keep insertion order (since 3.7); sets do not. Small-integer sets often print in sorted order by coincidence of their hashes, which hides the bug until the values change. Sort explicitly.' },
    ] },
    { kind: 'interview-pitfall', title: 'Missing the hash-map optimization', blocks: [
      { t: 'p', text: 'Signals: a nested loop whose inner loop **searches** for something (a partner, a previous occurrence, a matching item); "seen before", "duplicate", "count", "frequency", "group", "anagram", "pair with sum". Ask: "what would I look up if I could look anything up in $O(1)$?". Then say the trade: $O(n)$ extra memory for an $O(n)$ factor of time.' },
    ] },
    { kind: 'interview-pitfall', title: 'Reaching for a hash map when order matters', blocks: [
      { t: 'p', text: 'If the problem needs the smallest key, ranges or "next larger key", a hash map forces a full scan. Sort, use `bisect`, a heap, or a tree.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'hash-counting', note: 'Counting, complement lookups ("have I seen `target − x`?"), grouping by a canonical key and seen-before checks: the core hash-map patterns, developed with many more problems in [Hash Map Patterns](#hash-map-patterns).' },
    { pattern: 'prefix-sum', note: 'Storing how often each running sum has occurred turns "count subarrays summing to $k$" into one pass (the mastery challenge; [Prefix Sums](#prefix-sums)).' },
    { pattern: 'sliding-window', note: 'Variable windows over strings keep a frequency map of the window\'s contents, updated in $O(1)$ as the window moves ([Sliding Window](#sliding-window)).' },
    { pattern: 'design', note: 'A dict of value → index combined with a list gives $O(1)$ insert, delete and random choice; a dict combined with a linked list gives an LRU cache ([Designing Data Structures](#data-structure-design)).' },
    { pattern: 'bfs', note: 'Graph and state-space searches keep a `seen` set (or a `dist` dict) so each state is processed once ([Breadth-First Search](#bfs)).' },
  ],

  // K — problems
  problems: [
    {
      id: 'hash-tables/contains-duplicate', title: 'Contains duplicate', level: 'beginner', patterns: ['hash-counting'],
      statement: [{ t: 'p', text: 'Return `True` if any value appears at least twice in `nums`, and `False` if every value is distinct.' }],
      examples: [
        { input: 'nums = [1, 2, 3, 1]', output: 'True' },
        { input: 'nums = [1, 2, 3, 4]', output: 'False' },
        { input: 'nums = []', output: 'False' },
      ],
      constraints: ['$0 ≤ n ≤ 10⁵$', '$−10⁹ ≤$ `nums[i]` $≤ 10⁹$'],
      hints: [
        'The brute force compares every pair. What is it really searching for at each step?',
        'For each value, ask "have I seen this before?". Which structure answers that in $O(1)$?',
        'Add values to a set as you go; return `True` as soon as one is already there.',
      ],
      bruteForce: {
        idea: 'Compare every pair.',
        code: `def contains_duplicate(nums):
    for i in range(len(nums)):
        for j in range(i + 1, len(nums)):
            if nums[i] == nums[j]:
                return True
    return False`,
        time: '$Θ(n²)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'A set of values seen so far; stop at the first repeat.',
        code: `def contains_duplicate(nums):
    seen = set()
    for x in nums:
        if x in seen:
            return True
        seen.add(x)
    return False`,
        time: '$O(n)$ expected', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Invariant:** before processing index $i$, `seen` contains exactly the values at indices $0 … i − 1$. If `nums[i]` is in `seen`, an earlier index holds the same value: a duplicate. If the loop finishes, every value was absent from the set of earlier values when it arrived, so all are distinct. One-liner: `len(set(nums)) < len(nums)`, also $O(n)$ but without the early exit. Sorting and comparing neighbours gives $O(n log n)$ time with $O(1)$ extra space (in place): a good trade-off to mention.' },
      ],
      tests: [
        { input: 'contains_duplicate([1, 2, 3, 1])', expected: 'True' },
        { input: 'contains_duplicate([1, 2, 3, 4])', expected: 'False' },
        { input: 'contains_duplicate([])', expected: 'False' },
        { input: 'contains_duplicate([1, 1, 1, 3, 3, 4, 3, 2, 4, 2])', expected: 'True' },
      ],
    },
    {
      id: 'hash-tables/two-sum', title: 'Two sum', level: 'easy', patterns: ['hash-counting'],
      statement: [{ t: 'p', text: 'Given `nums` and `target`, return the indices `[i, j]` with `i < j` of two **different** elements that add up to `target`. Exactly one solution exists.' }],
      examples: [
        { input: 'nums = [2, 7, 11, 15], target = 9', output: '[0, 1]' },
        { input: 'nums = [3, 2, 4], target = 6', output: '[1, 2]', explanation: 'Not `[0, 0]`: an element cannot be used twice.' },
        { input: 'nums = [3, 3], target = 6', output: '[0, 1]' },
      ],
      constraints: ['$2 ≤ n ≤ 10⁴$', '$−10⁹ ≤$ `nums[i]`, `target` $≤ 10⁹$', 'exactly one answer'],
      hints: [
        'For a fixed `x`, exactly one partner value works: `target − x`.',
        'Instead of searching later elements for the partner, remember earlier elements and look the partner up.',
        'Map value → index. Check for the partner **before** inserting the current value.',
      ],
      bruteForce: {
        idea: 'Try every pair i < j.',
        code: `def two_sum(nums, target):
    for i in range(len(nums)):
        for j in range(i + 1, len(nums)):
            if nums[i] + nums[j] == target:
                return [i, j]`,
        time: '$Θ(n²)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'One pass with a dict from value to index; look up target − x before inserting x.',
        code: `def two_sum(nums, target):
    index_of = {}
    for i, x in enumerate(nums):
        if target - x in index_of:
            return [index_of[target - x], i]
        index_of[x] = i`,
        time: '$O(n)$ expected', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Let the answer be $i < j$. Every index before $j$, in particular $i$, has been inserted by the time the loop reaches $j$, so the lookup of `target − nums[j]` = `nums[i]` succeeds there, returning a valid pair (if a duplicate value overwrote the stored index, the stored index still holds the same value, so the pair is still valid). No earlier step can return a wrong answer, because a lookup only succeeds when an earlier, different index holds the partner. Checking before inserting is what guarantees "different".' },
        { t: 'p', text: '**Alternative:** sort (value, index) pairs and use [two pointers](#two-pointers) from both ends: $O(n log n)$ time. It is the better choice when the input is already sorted, where it needs only $O(1)$ extra space.' },
      ],
      tests: [
        { input: 'two_sum([2, 7, 11, 15], 9)', expected: '[0, 1]' },
        { input: 'two_sum([3, 2, 4], 6)', expected: '[1, 2]' },
        { input: 'two_sum([3, 3], 6)', expected: '[0, 1]' },
        { input: 'two_sum([0, 4, 3, 0], 0)', expected: '[0, 3]' },
      ],
    },
    {
      id: 'hash-tables/group-anagrams', title: 'Group anagrams', level: 'medium', patterns: ['hash-counting'],
      statement: [{ t: 'p', text: 'Group the strings in `words` so that each group contains exactly the words that are anagrams of one another (same letters, same counts). Return the groups in the order their first word appears, and each group\'s words in input order.' }],
      examples: [
        { input: 'words = ["eat", "tea", "tan", "ate", "nat", "bat"]', output: '[["eat", "tea", "ate"], ["tan", "nat"], ["bat"]]' },
        { input: 'words = [""]', output: '[[""]]' },
        { input: 'words = ["a"]', output: '[["a"]]' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁴$', '$0 ≤$ word length $≤ 100$', 'lowercase English letters'],
      hints: [
        'Comparing every pair of words is $O(n²)$ comparisons. Can each word compute something that identifies its group?',
        'All anagrams have the same sorted letters.',
        'Use a dict from that key to a list of words; dict insertion order gives the required group order.',
      ],
      bruteForce: {
        idea: 'For each word, compare it with the first word of every existing group (via sorted letters); append to the matching group or start a new one.',
        code: `def group_anagrams(words):
    groups = []
    for w in words:
        for g in groups:
            if sorted(g[0]) == sorted(w):
                g.append(w)
                break
        else:
            groups.append([w])
    return groups`,
        time: '$O(n × g × k log k)$ for $g$ groups: up to $O(n² k log k)$', space: '$O(nk)$',
      },
      optimized: {
        idea: 'A dict keyed by a canonical form: a tuple of 26 letter counts.',
        code: `from collections import defaultdict

def group_anagrams(words):
    groups = defaultdict(list)
    for w in words:
        counts = [0] * 26
        for c in w:
            counts[ord(c) - ord("a")] += 1
        groups[tuple(counts)].append(w)   # equal exactly for anagrams
    return list(groups.values())`,
        time: '$O(n × (k + 26))$ = $O(nk)$ for word length $k$', space: '$O(nk)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Two words are anagrams if and only if every letter occurs the same number of times in both, which is exactly when their 26-count tuples are equal. So the dict puts two words in the same list exactly when they are anagrams. Each word costs $O(k)$ to count and $O(26)$ to build and hash its key. `defaultdict` preserves insertion order, so groups appear in the order of their first word, and words are appended in input order.' },
        { t: 'p', text: 'The sorted-letters key `"".join(sorted(w))` is equally correct and simpler to write; it costs $O(k log k)$ per word. Either is acceptable in an interview; mention the trade-off.' },
      ],
      tests: [
        { input: 'group_anagrams(["eat", "tea", "tan", "ate", "nat", "bat"])', expected: "[['eat', 'tea', 'ate'], ['tan', 'nat'], ['bat']]" },
        { input: 'group_anagrams([""])', expected: "[['']]" },
        { input: 'group_anagrams(["a"])', expected: "[['a']]" },
        { input: 'group_anagrams(["ab", "ba", "abc", "cab", "b"])', expected: "[['ab', 'ba'], ['abc', 'cab'], ['b']]" },
      ],
    },
    {
      id: 'hash-tables/longest-consecutive', title: 'Longest consecutive sequence', level: 'hard', patterns: ['hash-counting'],
      statement: [{ t: 'p', text: 'Given an unsorted list of integers, return the length of the longest set of values that form a run of consecutive integers ($x, x + 1, …, x + L − 1$, all present). The values can appear anywhere in the list. Your algorithm must run in $O(n)$ expected time.' }],
      examples: [
        { input: 'nums = [100, 4, 200, 1, 3, 2]', output: '4', explanation: 'The run 1, 2, 3, 4.' },
        { input: 'nums = [0, 3, 7, 2, 5, 8, 4, 6, 0, 1]', output: '9', explanation: '0 to 8; the duplicate 0 does not count twice.' },
        { input: 'nums = []', output: '0' },
      ],
      constraints: ['$0 ≤ n ≤ 10⁵$', '$−10⁹ ≤$ `nums[i]` $≤ 10⁹$'],
      hints: [
        'Sorting solves it in $O(n log n)$. To do better, you need $O(1)$ "is $x$ present?" checks.',
        'From any value you could count upward while the next value is present. Why is doing that from every value too slow?',
        'Only count upward from values $x$ for which $x − 1$ is absent: the starts of runs.',
      ],
      bruteForce: {
        idea: 'Sort, then scan, counting the current run and skipping duplicates.',
        code: `def longest_consecutive(nums):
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
    return best`,
        time: '$O(n log n)$', space: '$O(n)$ for the sorted copy',
      },
      optimized: {
        idea: 'Put the values in a set; from each run start (x − 1 absent) count upward.',
        code: `def longest_consecutive(nums):
    present = set(nums)
    best = 0
    for x in present:
        if x - 1 not in present:        # x starts a run
            length = 1
            while x + length in present:
                length += 1
            best = max(best, length)
    return best`,
        time: '$O(n)$ expected', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Correctness.** Every maximal run $x, …, x + L − 1$ has a unique start $x$ with $x − 1$ absent. The loop visits that start and counts upward until the first absent value, measuring exactly $L$. Non-starts are skipped, and every run is measured once, so `best` is the maximum length.' },
        { t: 'p', text: '**Linear time.** The outer loop runs $u ≤ n$ times (once per distinct value), each with one $O(1)$ check. The inner loop runs only from starts, and from the start of a run of length $L$ it performs $L − 1$ successful lookups and one failing one. The runs partition the distinct values, so the successful lookups total at most $u$ over the whole run, and the failing ones at most one per run. Total: $O(n)$ expected. Iterating over the set rather than `nums` also avoids re-scanning a long run once for each duplicate of its start.' },
      ],
      tests: [
        { input: 'longest_consecutive([100, 4, 200, 1, 3, 2])', expected: '4' },
        { input: 'longest_consecutive([0, 3, 7, 2, 5, 8, 4, 6, 0, 1])', expected: '9' },
        { input: 'longest_consecutive([])', expected: '0' },
        { input: 'longest_consecutive([1, 2, 0, 1])', expected: '3' },
        { input: 'longest_consecutive([-3, -1, -2, 10])', expected: '3' },
      ],
    },
    {
      id: 'hash-tables/randomized-set', title: 'Insert, delete and get-random in O(1)', level: 'interview', patterns: ['design', 'hash-counting'],
      statement: [
        { t: 'p', text: 'Design `RandomizedSet` with `insert(x)` (returns `True` if `x` was absent and is now added), `remove(x)` (returns `True` if `x` was present and is now removed) and `get_random()` (returns a uniformly random element; called only when the set is non-empty). **Each operation must be $O(1)$ on average.**' },
      ],
      examples: [
        { input: 'insert(1), remove(2), insert(2), get_random(), remove(1), insert(2), get_random()', output: 'True, False, True, 1 or 2, True, False, 2' },
        { input: 'insert(5), insert(5)', output: 'True, False' },
        { input: 'insert(1), remove(1), remove(1)', output: 'True, True, False' },
      ],
      constraints: ['$−2³¹ ≤ x < 2³¹$', 'at most $2 × 10⁵$ calls'],
      hints: [
        'A `set` gives $O(1)$ insert and remove, but picking a random element of a set needs $O(n)$ (`random.choice` needs indexing).',
        'A list gives $O(1)$ random choice and $O(1)$ append, but removing from the middle is $O(n)$.',
        'Use both: a list of values and a dict from value to its index in the list. To remove, move the **last** element into the removed element\'s slot, then pop the end.',
      ],
      bruteForce: {
        idea: 'A plain set; get_random converts it to a list each time.',
        code: `import random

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
        return random.choice(list(self.items))   # O(n)`,
        time: '$O(1)$ insert/remove, $O(n)$ get_random', space: '$O(n)$',
      },
      optimized: {
        idea: 'A list for uniform random indexing plus a dict value → index; remove by swapping with the last element.',
        code: `import random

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
        return random.choice(self.values)`,
        time: '$O(1)$ average for every operation', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Invariant:** `values` holds each element exactly once, and `index_of[v]` is the position of `v` in `values` for every element $v$. `insert` appends and records the new position. `remove` overwrites the removed element\'s slot $i$ with the last element, updates that element\'s index to $i$, and pops the end: the list loses exactly $x$ and stays gap-free, and every recorded index is still right. When $x$ is itself the last element, `last` is $x$: the self-assignment and index update are harmless and `del` removes its entry, so the order of the two final lines matters (updating `index_of[last]` after `del` would re-insert $x$).' },
        { t: 'p', text: '**Uniformity and cost.** `random.choice` picks an index uniformly from $0 … n − 1$, and the list holds each element once, so every element has probability $1/n$. Each operation does a constant number of dict operations ($O(1)$ average) and list operations at the end ($O(1)$ amortized). The trick, filling a hole with the last element instead of shifting, works whenever order does not matter.' },
      ],
      tests: [
        { input: '(lambda r: [r.insert(1), r.remove(2), r.insert(2), r.get_random() in (1, 2), r.remove(1), r.insert(2), r.get_random()])(RandomizedSet())', expected: '[True, False, True, True, True, False, 2]' },
        { input: '(lambda r: [r.insert(5), r.insert(5)])(RandomizedSet())', expected: '[True, False]' },
        { input: '(lambda r: [r.insert(1), r.remove(1), r.remove(1)])(RandomizedSet())', expected: '[True, True, False]' },
        { input: '(lambda r: ([r.insert(i) for i in range(10)], [r.remove(i) for i in range(0, 10, 2)], sorted({r.get_random() for _ in range(500)}))[2])(RandomizedSet())', expected: '[1, 3, 5, 7, 9]' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'mcq', id: 'kc-average', prompt: [{ t: 'p', text: 'What is the cost of `x in s` for a Python set of $n$ elements?' }], options: [
        { text: '$O(1)$ on average, $O(n)$ in the worst case', correct: true, why: 'One hash and a few comparisons on average; if many keys collide, all of them may need comparing.' },
        { text: '$O(log n)$', correct: false, why: 'That is a balanced tree or binary search; a hash table goes straight to a slot.' },
        { text: '$O(n)$ always', correct: false, why: 'That is `x in list`, which scans.' },
        { text: '$O(1)$ in the worst case', correct: false, why: 'The constant-hash experiment shows the $O(n)$ worst case is real.' },
      ] },
      { type: 'truefalse', id: 'kc-list-key', prompt: [{ t: 'p', text: '`{[1, 2]: "a"}` creates a dict with one entry.' }], answer: false,
        why: 'Lists are mutable and unhashable: `TypeError: unhashable type: \'list\'`. Use `(1, 2)`.' },
      { type: 'short', id: 'kc-collapse', prompt: [{ t: 'p', text: 'What is `len({1: "a", 1.0: "b", True: "c", "1": "d"})`?' }], accept: ['2'],
        why: '`1`, `1.0` and `True` are equal, so they are one key. The string `"1"` is not equal to the integer 1, so it is a second key.' },
      { type: 'truefalse', id: 'kc-converse', prompt: [{ t: 'p', text: 'If `hash(a) == hash(b)`, then `a == b`.' }], answer: false,
        why: 'Only the other direction is required (equal objects have equal hashes). Different keys can share a hash: that is a collision, and it is why a lookup compares keys with `==` after hashing.' },
    ],
    mcqs: [
      { type: 'trace', id: 'trace-dict-order', prompt: [{ t: 'p', text: 'What does this print?' }], code: `d = {}
for w in "the cat and the hat".split():
    d[w] = d.get(w, 0) + 1
d["cat"] = 5
del d["and"]
d["and"] = 1
print(list(d.items()))`, answer: "[('the', 2), ('cat', 5), ('hat', 1), ('and', 1)]",
        why: 'Keys are kept in first-insertion order: the, cat, and, hat. Overwriting `cat` keeps its position. Deleting `and` and inserting it again moves it to the end.' },
      { type: 'trace', id: 'trace-mutated-key', prompt: [{ t: 'p', text: 'What does this print?' }], code: `key = [1, 2]
d = {tuple(key): "x"}
key.append(3)
print(d.get(tuple(key), "missing"), d.get((1, 2), "missing"))`, answer: 'missing x',
        why: 'The stored key is the tuple `(1, 2)`, made before the list changed, and tuples are immutable, so the dict is unaffected by the `append`. `tuple(key)` is now `(1, 2, 3)`, which is absent: `"missing"`. `(1, 2)` is still there: `"x"`. Converting to a tuple snapshots the key.' },
      { type: 'complexity', id: 'cx-intersection', prompt: [{ t: 'p', text: 'What is the average cost of `a & b` for sets with $|a| = 10⁶$ and $|b| = 10$?' }], options: [
        { text: '$O(10)$: iterate over the smaller set and look each element up in the larger.', correct: true, why: 'CPython iterates over the smaller operand, so the cost is $O(min(|a|, |b|))$.' },
        { text: '$O(10⁶)$', correct: false, why: 'Only the smaller set is iterated; the large set is only probed.' },
        { text: '$O(10⁶ × 10)$', correct: false, why: 'That would be comparing every pair; hashing avoids it.' },
        { text: '$O(10⁶ + 10)$', correct: false, why: 'That is the cost of a union, which must copy both.' },
      ] },
      { type: 'mcq', id: 'mcq-when-not', prompt: [{ t: 'p', text: 'Which task is a hash map the **wrong** tool for?' }], options: [
        { text: 'Repeatedly finding all keys between 1,000 and 2,000.', correct: true, why: 'A hash table has no order, so each range query scans every key. A sorted list with `bisect` or a balanced tree answers it in $O(log n + r)$.' },
        { text: 'Counting word frequencies in a book.', correct: false, why: 'A frequency map is the textbook use.' },
        { text: 'Checking whether a username is taken.', correct: false, why: 'Membership is exactly what a set does in $O(1)$ average.' },
        { text: 'Caching the result of an expensive function by its arguments.', correct: false, why: 'Memoization is a dict from arguments to results.' },
      ] },
      { type: 'complexity', id: 'cx-consecutive', prompt: [{ t: 'p', text: 'In the longest-consecutive solution, the inner `while` loop runs inside the `for` loop. What is the total expected time for $n$ values?' }], code: `for x in present:
    if x - 1 not in present:
        length = 1
        while x + length in present:
            length += 1`, options: [
        { text: '$O(n)$: the inner loop runs only from run starts, and each value is stepped over at most once in total.', correct: true, why: 'The runs partition the values; each run is walked once from its start.' },
        { text: '$O(n²)$: nested loops over $n$ values.', correct: false, why: 'Nested loops are not automatically quadratic. The start check makes the inner loop\'s total work linear.' },
        { text: '$O(n log n)$', correct: false, why: 'Nothing is sorted.' },
        { text: '$O(n × L)$ for the longest run $L$', correct: false, why: 'Only starts trigger the inner loop, so the inner work sums to the number of values, not $n × L$.' },
      ] },
      { type: 'mcq', id: 'mcq-hash-flood', prompt: [{ t: 'p', text: 'Why does Python randomize the hash of strings between runs?' }], options: [
        { text: 'So that an attacker cannot craft many keys that collide and make a server\'s dict operations $O(n)$ each.', correct: true, why: 'Without knowing the seed, an attacker cannot predict which strings collide, which defeats "hash flooding".' },
        { text: 'To make dict iteration order random.', correct: false, why: 'Dict iteration follows insertion order regardless of hashes.' },
        { text: 'To save memory.', correct: false, why: 'The seed changes hash values, not sizes.' },
        { text: 'Because string hashes would otherwise overflow.', correct: false, why: 'Hashes are fixed-width integers; overflow is not the issue.' },
      ] },
      { type: 'mcq', id: 'mcq-random-remove', prompt: [{ t: 'p', text: 'In `RandomizedSet.remove`, why is the removed element replaced by the **last** element of the list?' }], options: [
        { text: 'So the hole can be filled and the list shortened with `pop()` in $O(1)$, instead of shifting everything after the hole.', correct: true, why: 'Order does not matter in a set, so moving one element is allowed; deleting from the middle would shift up to $n$ elements.' },
        { text: 'To keep the list sorted.', correct: false, why: 'The list is not sorted and does not need to be.' },
        { text: 'Because `random.choice` only works on the last element.', correct: false, why: '`random.choice` picks any index uniformly.' },
        { text: 'To avoid updating the dict.', correct: false, why: 'The moved element\'s index **must** be updated in the dict.' },
      ] },
    ],
    conceptual: [
      { id: 'con-why-o1', question: 'Explain how a hash table achieves average $O(1)$ lookup, why collisions are unavoidable, and what makes the worst case $O(n)$.',
        modelAnswer: [{ t: 'p', text: 'A hash table stores entries in an array. A hash function turns a key into an integer, and reducing it modulo the table size picks a slot; a lookup computes the slot directly and compares the key with whatever is stored there, so it never scans the other entries. Collisions are unavoidable because the set of possible keys is far larger than the number of slots (pigeonhole), and they occur early even in a mostly empty table (birthday paradox: 23 keys in 365 slots already collide with probability about one half). So each slot may hold several candidates (in a chain, or along a probe sequence), and the lookup compares the key against each with `==`. If the hash spreads keys evenly and the table resizes to stay less than full, the expected number of candidates is a constant, which gives $O(1)$ average time; resizing by a constant factor keeps insertion $O(1)$ amortized. If many keys hash to the same slot (a poor hash function, or an attacker choosing keys), a lookup must compare against all of them: $O(n)$ in the worst case.' }],
        rubric: ['Describes hash → slot → equality check.', 'Explains why collisions must happen (pigeonhole or birthday).', 'Connects $O(1)$ average to an even spread and a bounded load (resizing).', 'Explains the $O(n)$ worst case with all keys colliding.'] },
      { id: 'con-hashable', question: 'What are the two rules a key\'s hash must follow, why does each matter, and what goes wrong if a stored key is mutated? How do you use a list-like value as a key?',
        modelAnswer: [{ t: 'p', text: 'First, equal keys must have equal hashes: otherwise two equal keys could be filed in different slots, and looking up one would never find the other. Second, a key\'s hash must not change while it is in the table: the key is filed in the slot computed from its hash at insertion, and a later lookup recomputes the hash; if it changed, the lookup goes to the wrong slot. That is why mutable built-ins (lists, dicts, sets) are unhashable. With a user class whose hash depends on mutable fields, mutating a stored key leaves it in its old slot: lookups with the new value go elsewhere, lookups with an equal copy of the old value reach the right slot but fail the equality check, so the entry is unreachable. To use a sequence as a key, convert it to an immutable equivalent: `tuple(lst)` when order matters, `frozenset(lst)` when it does not, or a canonical form such as a sorted tuple or a tuple of counts.' }],
        rubric: ['States both rules.', 'Explains why each is necessary in terms of slots.', 'Describes the unreachable-entry failure for a mutated key.', 'Gives tuple/frozenset (or canonical forms) as the fix.'] },
    ],
    codingExercises: [
      { id: 'ex-ransom-note',
        prompt: [{ t: 'p', text: 'Write `can_construct(note, magazine)`: return `True` if `note` can be written by cutting letters out of `magazine`, using each letter of the magazine at most once.' }],
        starterCode: `def can_construct(note, magazine):
    pass`,
        solution: `from collections import Counter

def can_construct(note, magazine):
    available = Counter(magazine)
    for c in note:
        if available[c] == 0:
            return False
        available[c] -= 1
    return True`,
        tests: [
          { input: 'can_construct("a", "b")', expected: 'False' },
          { input: 'can_construct("aa", "ab")', expected: 'False' },
          { input: 'can_construct("aa", "aab")', expected: 'True' },
          { input: 'can_construct("", "xyz")', expected: 'True' },
        ] },
      { id: 'ex-isomorphic',
        prompt: [{ t: 'p', text: 'Write `is_isomorphic(s, t)`: two strings of equal length are isomorphic if the characters of `s` can be replaced, consistently, to get `t`, where no two different characters may map to the same character. `"egg"`/`"add"` → `True`; `"foo"`/`"bar"` → `False`; `"badc"`/`"baba"` → `False`.' }],
        starterCode: `def is_isomorphic(s, t):
    pass`,
        solution: `def is_isomorphic(s, t):
    if len(s) != len(t):
        return False
    forward, backward = {}, {}
    for a, b in zip(s, t):
        if forward.get(a, b) != b or backward.get(b, a) != a:
            return False            # a already maps elsewhere, or b is taken
        forward[a] = b
        backward[b] = a
    return True`,
        tests: [
          { input: 'is_isomorphic("egg", "add")', expected: 'True' },
          { input: 'is_isomorphic("foo", "bar")', expected: 'False' },
          { input: 'is_isomorphic("paper", "title")', expected: 'True' },
          { input: 'is_isomorphic("badc", "baba")', expected: 'False' },
          { input: 'is_isomorphic("ab", "a")', expected: 'False' },
        ] },
    ],
    masteryChallenge: {
      id: 'hash-tables/subarray-sum-k', title: 'Count subarrays with sum k', level: 'interview', patterns: ['prefix-sum', 'hash-counting'],
      statement: [
        { t: 'p', text: 'Given an integer list `nums` (values may be **negative**) and an integer `k`, return the number of contiguous, non-empty subarrays whose elements sum to `k`.' },
        { t: 'p', text: 'Solve it in $O(n)$ expected time, explain what the hash map stores, and prove that every subarray is counted exactly once. Explain why a sliding window does not work here.' },
      ],
      examples: [
        { input: 'nums = [1, 1, 1], k = 2', output: '2', explanation: '`[1, 1]` at indices 0–1 and 1–2.' },
        { input: 'nums = [1, 2, 3], k = 3', output: '2', explanation: '`[1, 2]` and `[3]`.' },
        { input: 'nums = [1, -1, 0], k = 0', output: '3', explanation: '`[1, -1]`, `[0]` and `[1, -1, 0]`.' },
        { input: 'nums = [3], k = 2', output: '0' },
      ],
      constraints: ['$1 ≤ n ≤ 2 × 10⁴$', '$−1000 ≤$ `nums[i]` $≤ 1000$', '$−10⁷ ≤ k ≤ 10⁷$'],
      hints: [
        'Let `P[j]` be the sum of the first $j$ elements (`P[0] = 0`). Then the sum of `nums[i:j]` is `P[j] − P[i]`.',
        'A subarray ending just before position $j$ sums to $k$ exactly when some earlier prefix sum equals `P[j] − k`.',
        'Scan left to right keeping a running sum and a dict that counts how many times each prefix sum has occurred so far. Start it with `{0: 1}` for the empty prefix.',
        'A sliding window grows to increase the sum and shrinks to decrease it. With negative numbers, does growing always increase the sum?',
      ],
      bruteForce: {
        idea: 'For every start i, extend the end j, keeping a running sum, and count sums equal to k.',
        code: `def subarray_sum(nums, k):
    count = 0
    for i in range(len(nums)):
        total = 0
        for j in range(i, len(nums)):
            total += nums[j]
            if total == k:
                count += 1
    return count`,
        time: '$Θ(n²)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'Running prefix sum plus a dict counting earlier prefix sums; add the count of prefix − k at each step.',
        code: `def subarray_sum(nums, k):
    seen = {0: 1}                   # prefix sum -> how many times so far
    prefix = 0
    count = 0
    for x in nums:
        prefix += x                 # sum of everything up to and including x
        count += seen.get(prefix - k, 0)
        seen[prefix] = seen.get(prefix, 0) + 1
    return count`,
        time: '$O(n)$ expected', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Reformulation.** With $P₀ = 0$ and $P_j = $ `nums[0] + … + nums[j−1]`, the subarray `nums[i:j]` (for $0 ≤ i < j ≤ n$) has sum $P_j − P_i$. So the subarrays summing to $k$ are in one-to-one correspondence with the pairs $(i, j)$, $i < j$, with $P_i = P_j − k$.' },
        { t: 'p', text: '**Invariant.** When the loop has just added element $j − 1$ (so `prefix` is $P_j$), and before it updates `seen`, `seen[v]` is the number of indices $i$ in $0 … j − 1$ with $P_i = v$. It holds initially (`{0: 1}` records $P₀$), and each step records $P_j$ after using it. So `seen.get(prefix − k, 0)` is exactly the number of $i < j$ with $P_i = P_j − k$, the number of valid subarrays ending at index $j − 1$. Summing over $j$ counts every valid pair once, by its end. Recording $P_j$ **after** the lookup prevents pairing $j$ with itself (an empty subarray) when $k = 0$.' },
        { t: 'p', text: '**Why not a sliding window.** A window relies on monotonicity: extending it never decreases the sum, so when the sum exceeds $k$ you can shrink from the left. With negative values that fails: in `[1, -1, 0]`, $k = 0$, a window that has passed the target may come back to it. The prefix-sum map makes no assumption about signs. **Cost:** one pass with two $O(1)$-average dict operations per element: $O(n)$ expected time and up to $n + 1$ distinct prefix sums in memory.' },
      ],
      tests: [
        { input: 'subarray_sum([1, 1, 1], 2)', expected: '2' },
        { input: 'subarray_sum([1, 2, 3], 3)', expected: '2' },
        { input: 'subarray_sum([1, -1, 0], 0)', expected: '3' },
        { input: 'subarray_sum([3], 2)', expected: '0' },
        { input: 'subarray_sum([0, 0, 0], 0)', expected: '6' },
        { input: 'subarray_sum([-1, -1, 1], 0)', expected: '1' },
      ],
    },
  },

  // M — summary sheet
  summary: {
    keyIdeas: [
      'A **map** stores unique keys with values; a **set** stores unique keys. A **hash table** implements both: hash the key to a slot, then confirm with `==`.',
      '**Costs:** lookup, insert and delete are $O(1)$ on average, $O(n)$ in the worst case (everything collides). Resizing by a factor keeps insertion $O(1)$ amortized.',
      '**Collisions are unavoidable** (pigeonhole; birthday paradox: 23 keys in 365 slots collide with probability 50.7%), so every table resolves them; lookups compare keys after hashing.',
      '**Keys must be hashable:** equal keys have equal hashes, and a key\'s hash must not change while stored. Lists, sets and dicts are not hashable; use `tuple` or `frozenset`. `1`, `1.0` and `True` are one key.',
      '**Python:** `dict` keeps insertion order, `set` has none. `d.get(k, 0)`, `Counter`, `defaultdict(list)`. Do not change a dict\'s size while iterating over it.',
      '**The pattern:** replace an inner loop that searches with a lookup ("have I seen `target − x`?"), trading $O(n)$ memory for an $O(n)$ factor of time.',
      '**Canonical keys** group items that should be treated as equal (sorted letters or letter counts for anagrams).',
      '**Not for order:** no min/max, ranges or successors without a full scan; use sorting, `bisect`, heaps or trees. Hash tables use 4–5× a list\'s memory.',
    ],
    complexity: [
      { operation: 'get / put / delete / contains', average: '$O(1)$', worst: '$O(n)$', why: 'Hash, go to the slot, compare a few candidates.' },
      { operation: 'Build from $n$ items', average: '$O(n)$', why: '$n$ insertions.' },
      { operation: 'Intersection `s & t`', average: '$O(min(|s|, |t|))$', why: 'Iterate the smaller, probe the larger.' },
      { operation: 'Hash a key of size $k$', worst: '$O(k)$', why: 'Reads the whole key.' },
    ],
    templates: [
      { id: 'tpl-seen', title: 'Seen before / complement lookup', code: `seen = {}
for i, x in enumerate(nums):
    if target - x in seen:          # check first
        return [seen[target - x], i]
    seen[x] = i                     # then record` },
      { id: 'tpl-count', title: 'Frequency map', code: `counts = {}
for x in items:
    counts[x] = counts.get(x, 0) + 1
# or: counts = Counter(items)` },
      { id: 'tpl-group', title: 'Group by canonical key', code: `from collections import defaultdict
groups = defaultdict(list)
for item in items:
    groups[canonical(item)].append(item)
result = list(groups.values())` },
      { id: 'tpl-prefix', title: 'Count subarrays with sum k', code: `seen = {0: 1}
prefix = count = 0
for x in nums:
    prefix += x
    count += seen.get(prefix - k, 0)
    seen[prefix] = seen.get(prefix, 0) + 1` },
    ],
  },

  flashcards: [
    { id: 'fc-cost', front: 'Average and worst-case cost of dict/set lookup?', back: '$O(1)$ average; $O(n)$ worst case when all keys collide.' },
    { id: 'fc-idea', front: 'How does a hash table find a key?', back: 'Hash the key, reduce it modulo the table size to a slot, compare the candidates there with `==`.' },
    { id: 'fc-collisions', front: 'Why are collisions unavoidable?', back: 'More possible keys than slots (pigeonhole); and even a sparse table collides early (birthday paradox).' },
    { id: 'fc-rules', front: 'The two hashability rules?', back: '`a == b` implies `hash(a) == hash(b)`; and a stored key\'s hash must never change.' },
    { id: 'fc-unhashable', front: 'Which built-ins are unhashable, and the fix?', back: '`list`, `dict`, `set`. Use `tuple(...)` or `frozenset(...)`.' },
    { id: 'fc-collapse', front: '`{1: "a", True: "b"}` is…?', back: '`{1: "b"}`: equal keys collapse; the first key object is kept, the last value wins.' },
    { id: 'fc-order', front: 'Does a dict keep order? A set?', back: 'A dict keeps insertion order (3.7+). A set does not.' },
    { id: 'fc-iter-mutate', front: 'Deleting keys while iterating over a dict?', back: '`RuntimeError`. Iterate over `list(d)` instead.' },
    { id: 'fc-two-sum', front: 'Two sum in $O(n)$?', back: 'Dict value → index; for each `x`, look up `target − x` before inserting `x`.' },
    { id: 'fc-anagram-key', front: 'A hashable key equal exactly for anagrams?', back: '`"".join(sorted(w))` or a tuple of 26 letter counts.' },
    { id: 'fc-consecutive', front: 'Longest consecutive run in $O(n)$?', back: 'Set of values; count upward only from $x$ with $x − 1$ absent.' },
    { id: 'fc-not-hash', front: 'When is a hash map the wrong tool?', back: 'When you need order: min/max, ranges, predecessor/successor. Use sorting, bisect, a heap or a tree.' },
    { id: 'fc-subarray-k', front: 'Count subarrays summing to $k$ (negatives allowed)?', back: 'Prefix sums with a dict of counts starting `{0: 1}`; add `seen[prefix − k]` each step.' },
  ],
};
