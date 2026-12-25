// Chapter 36 · Hash Map Patterns: Counting, Lookup, Grouping. Data only (schema v1).
// Chapter 19 built the hash table and solved two sum, group anagrams, longest consecutive and
// subarray sum k. This chapter names the recurring shapes: membership, frequency maps, complement
// lookup (check before insert, with duplicates, meet in the middle), canonical keys, two-way maps,
// and maps from a state to its first index. Each comes with the argument that makes it correct.

const A = (values, highlight = [], pointers = {}) => ({ kind: 'array', values, highlight, pointers });

export default {
  schemaVersion: 1,
  id: 'hash-map-patterns',

  // A — objectives
  objectives: [
    'Recognise the six questions a hash map answers in $O(1)$ expected time (seen before? how many? where? which partner? which group? which earlier state?) and pick `set`, `Counter` or `dict` for each.',
    'Count frequencies three ways in Python and compare two multisets (anagrams, ransom note) in $O(n)$.',
    'Use **complement lookup** correctly: check before you insert, so each pair $i < j$ is counted exactly once, including with duplicate values and when the complement is the value itself.',
    'Cut $O(n⁴)$ to $O(n²)$ by **meeting in the middle**: hash all sums of one half, look up the other half.',
    'Design a **canonical key** that is equal exactly when two items belong together, prove both directions, and spot keys that are not canonical (letter sums, float slopes).',
    'Use **two maps** for a one-to-one correspondence, and a map from a **state to its first index** to find the longest balanced subarray.',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'hash-tables': 'You need `dict` and `set` with $O(1)$ expected lookup, insert and delete, what makes a key hashable (tuples and `frozenset` are, lists are not), and the two sum idea: replace an inner search loop with a lookup.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'A cloakroom attendant takes your coat, hangs it on hook 47 and gives you a ticket with 47 on it. When you come back, they do not search the racks: the ticket says where to go. A hash map is that ticket system for data. You hand it a key, and it tells you in one step whether it has seen the key and what is stored with it.' },
    { t: 'p', text: '[Hash Tables](#hash-tables) explained how the ticket system works inside. This chapter is about using it. Most hash-map interview problems are one of a handful of shapes: "have I seen this before?", "how many of each?", "is the partner of this item already here?", "which items belong together?", "is this a one-to-one match?", "when did I first reach this state?". Once you recognise the shape, the code is a few lines. The hard part is the detail that makes those lines correct: the order of a lookup and an insert, what exactly the key is, and what happens with duplicates.' },
    { t: 'predict', prompt: 'In `nums = [3, 3, 3]`, how many index pairs $i < j$ have `nums[i] + nums[j] == 6`?', accept: ['3', 'three'], placeholder: 'a number', explain: '**3**: the pairs (0, 1), (0, 2) and (1, 2). A set of values sees only "3", and a careless lookup that inserts before checking also counts each 3 with itself. Listing 2 counts pairs correctly by looking up first: the second 3 finds one earlier 3, the third finds two, total $0 + 1 + 2 = 3$.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'shapes', title: 'Six questions a hash map answers', label: 'essential',
      blocks: [
        { t: 'p', text: 'A hash map replaces a search with a lookup. Searching an unsorted list for something costs $O(n)$; a lookup costs $O(1)$ on average. So whenever a brute-force solution has an inner loop that **searches** for something it has already passed, ask which of these six questions the inner loop is answering:' },
        { t: 'table', head: ['question', 'store', 'what is stored', 'example'], rows: [
          ['Have I seen $x$ before?', '`set`', 'the items so far', 'contains duplicate, first repeated character'],
          ['How many times does $x$ occur?', '`Counter` / `dict`', 'item → count', 'anagram check, ransom note, majority'],
          ['Is the partner of $x$ already here?', '`set` / `Counter`', 'items so far, looked up by **complement**', 'two sum, pairs with difference $k$, 4Sum II'],
          ['Which items belong together?', '`dict` of lists', 'canonical key → group', 'group anagrams, group shifted strings, points on a line'],
          ['Is this a one-to-one match?', 'two `dict`s', '$a → b$ and $b → a$', 'isomorphic strings, word pattern'],
          ['When did I first (or last) reach this state?', '`dict`', 'state → index', 'nearby duplicate, longest balanced subarray'],
        ], caption: 'The store and what goes in it follow from the question. The cost is the same for all six: $O(n)$ expected time for $n$ items and $O(n)$ extra space, against $O(n²)$ time and $O(1)$ space for the nested loops they replace.' },
        { t: 'p', text: 'The trade is always the same: $O(n)$ extra memory buys an $O(n)$ factor of time. If the interviewer adds "in $O(1)$ extra space", the hash map is off the table and the usual alternatives are sorting followed by [Two Pointers](#two-pointers), or a counting array when the values are small ([Counting, Radix and Bucket Sort](#linear-time-sorts)).' },
      ],
    },
    {
      id: 'counting', title: 'Frequency maps', label: 'essential',
      blocks: [
        { t: 'p', text: 'A **frequency map** (also called a multiset or bag) records how many times each value occurs. Python offers three ways to build one (listing 1). All three are $O(n)$ expected; they differ only in constant factors:' },
        { t: 'table', head: ['$10⁶$ integers in `range(1000)`', 'time'], rows: [
          ['`Counter(nums)`', '0.055 s'],
          ['`d[x] = d.get(x, 0) + 1` in a loop', '0.088 s'],
          ['`if x in d: d[x] += 1 else: d[x] = 1`', '0.100 s'],
          ['`defaultdict(int)` with `d[x] += 1`', '0.134 s'],
          ['26-slot list for $10⁶$ lowercase letters', '0.061 s (and `Counter(s)` 0.042 s)'],
        ], caption: 'Measured in CPython 3.13. `Counter(iterable)` counts in a C loop, so it is the fastest and also the shortest to write. A plain list indexed by `ord(ch) − 97` is the right choice when you must update counts one at a time (in a sliding window, say) and the alphabet is fixed.' },
        { t: 'p', text: 'Two frequency maps answer **multiset** questions. $s$ and $t$ are anagrams exactly when `Counter(s) == Counter(t)`. A ransom note can be cut from a magazine exactly when every letter is needed at most as often as the magazine has it: for every $c$, `need[c] ≤ have[c]` (since Python 3.10, `Counter(note) <= Counter(magazine)` says this in one expression). Both are $O(n + m)$, against $O(n log n)$ for sorting both strings.' },
        { t: 'callout', tone: 'warning', title: 'What Counter does with missing and negative counts', blocks: [
          { t: 'list', items: [
            '`c[x]` for a missing `x` returns 0 and does **not** insert it; `x in c` is still `False`.',
            '`c[x] -= 1` can make a count 0 or negative, and the key stays. `len(c)` then counts keys whose count is 0. Delete a key when its count reaches 0 if you use `len` as "number of distinct values" (the sliding-window chapter relies on this).',
            '`c1 - c2` keeps only **positive** results; `c1.subtract(c2)` keeps zeros and negatives. `c.most_common(k)` returns the $k$ largest counts in $O(d log k)$ for $d$ distinct values.',
          ] },
        ] },
      ],
    },
    {
      id: 'complement', title: 'Complement lookup: check before you insert', label: 'essential',
      blocks: [
        { t: 'p', text: 'Two sum asks for $i < j$ with $aᵢ + aⱼ = t$. For each $j$, the partner it needs is the **complement** $t − aⱼ$, and the question is "has the complement appeared at an index before $j$?". The map holds exactly the items before $j$ if, at each step, you **look up first and insert second**:' },
        { t: 'code', lang: 'python', run: false, code: `for j, x in enumerate(nums):
    if target - x in seen:      # 1. partners among indices < j
        ...
    seen[x] = j                 # 2. only now does x become a partner` },
        { t: 'callout', tone: 'proof', title: 'Every pair i < j is considered exactly once', blocks: [
          { t: 'p', text: '**Invariant:** when the loop reaches index $j$, the map contains exactly the items at indices $0 … j − 1$. It holds before the loop (empty map, no earlier items) and is kept by inserting $aⱼ$ after the lookup. So the lookup at step $j$ examines exactly the pairs $(i, j)$ with $i < j$. Every pair $i < j$ is examined at step $j$ and at no other step, because at step $i$ the item $aⱼ$ was not yet in the map. Hence nothing is missed and nothing is counted twice, and an item is never paired with itself.' },
        ] },
        { t: 'p', text: '**Counting pairs with duplicates.** To count the pairs rather than find one, store counts: at step $j$, add `seen[t − x]` (how many earlier items are the complement) to the answer, then increment `seen[x]` (listing 2). On `[3, 3, 3]` with $t = 6$ this adds 0, 1, 2. Insert-then-check would add 1, 2, 3 = 6: each 3 is paired with itself as well.' },
        { t: 'p', text: '**Other complements.** The complement is whatever the condition forces the partner to be. Difference $k$: the partner of $x$ is $x − k$ or $x + k$. Sum divisible by $m$: the partner\'s remainder is $(m − x mod m) mod m$. XOR equal to $t$: the partner is $x ⊕ t$. In each case the lookup must be exact equality, because that is all a hash map can answer. "Closest to $t$" or "at most $t$" are **order** questions, and a hash map cannot answer them: sort and use two pointers or binary search.' },
        { t: 'h', text: 'Meet in the middle' },
        { t: 'p', text: 'Given four lists $A, B, C, D$ of length $n$, count the tuples with $a + b + c + d = 0$. Four nested loops cost $n⁴$. Three loops plus a lookup in a `Counter` of $D$ cost $n³$. The better split is **two and two**: count every sum $a + b$ in a `Counter` ($n²$ entries), then for every $c + d$ add the number of stored sums equal to $−(c + d)$. Total $O(n²)$ time and $O(n²)$ space (listing 6). Measured at $n = 200$: the $n³$ version 1.16 s, the $n²$ version 0.0066 s.' },
        { t: 'p', text: 'This is the general **meet in the middle** idea: split the choices into two halves, enumerate each half separately, and join the halves through a hash map on the value that must match. It turns $k^n$ subset enumeration into about $2 · k^(n/2)$, which is how subset-sum problems with $n ≈ 40$ are solved.' },
      ],
    },
    {
      id: 'grouping', title: 'Grouping by a canonical key', label: 'essential',
      blocks: [
        { t: 'p', text: 'To put items into groups of "equivalent" items, map each item to a **canonical key** and collect items with equal keys: `groups[key(x)].append(x)`. The key must satisfy one condition, in both directions:' },
        { t: 'formula', text: 'x and y belong to the same group   ⇔   key(x) == key(y)', caption: '⇐: items with the same key really belong together (no false merges). ⇒: items that belong together always get the same key (no false splits).' },
        { t: 'table', head: ['groups', 'canonical key', 'cost per item of length k'], rows: [
          ['anagrams', '`"".join(sorted(w))` or a 26-count tuple', '$O(k log k)$ / $O(k)$'],
          ['strings equal up to a shift (`"abc"`, `"bcd"`, `"xyz"`)', 'tuple of differences `(w[i] − w[0]) mod 26`', '$O(k)$'],
          ['points on one line through a fixed point', 'reduced direction `(dy/g, dx/g)` with a fixed sign, $g = gcd$', '$O(log C)$'],
          ['same multiset of numbers', '`tuple(sorted(nums))` or `frozenset(Counter(nums).items())`', '$O(k log k)$ / $O(k)$'],
          ['equal up to rotation', 'the lexicographically smallest rotation', '$O(k²)$ simple, $O(k)$ with Booth\'s algorithm'],
        ] },
        { t: 'callout', tone: 'counterexample', title: 'Keys that are not canonical', blocks: [
          { t: 'list', items: [
            '**Sum of letter codes as an anagram key** fails ⇐: `"ad"` and `"bc"` both sum to $97 + 100 = 98 + 99 = 197$, but they are not anagrams. A key that loses information merges groups that should stay apart.',
            '**`set(w)` as an anagram key** fails ⇐ too: `"aab"` and `"abb"` have the same set of letters.',
            '**The slope as a float** fails ⇐: from $(0, 0)$, the points $(94911151, 94911150)$ and $(94911152, 94911151)$ give slopes that are different fractions but **equal doubles** (checked in CPython), so three points that are not on one line look collinear. Use the reduced integer pair.',
            '**The unreduced pair `(dy, dx)`** fails ⇒: $(1, 2)$ and $(2, 4)$ are the same direction but different keys. Dividing by the gcd and fixing the sign (`dx > 0`, or `dx == 0` and `dy > 0`) makes it canonical.',
          ] },
        ] },
        { t: 'p', text: 'The key must also be **hashable**: tuples of numbers or strings, `frozenset`, and strings are; lists, sets and dicts are not ([Hash Tables](#hash-tables)). Converting a 26-count list with `tuple(counts)` is the usual fix.' },
      ],
    },
    {
      id: 'bijection', title: 'One-to-one matches need two maps', label: 'essential',
      blocks: [
        { t: 'p', text: 'Two strings are **isomorphic** when the characters of one can be renamed, consistently, to give the other: `"egg"` and `"add"` (e → a, g → d), but not `"foo"` and `"bar"`. The renaming must be a **bijection**: each character of $s$ maps to one character of $t$ (a function), and no two characters of $s$ map to the same character of $t$ (one-to-one).' },
        { t: 'p', text: 'One map $s → t$ checks only the first condition. With $s$ = `"ab"` and $t$ = `"aa"`, the map `{a: a, b: a}` is consistent, yet the answer is No: two letters would be renamed to one. A second map $t → s$ catches it, because `a` would have to map back to both `a` and `b` (listing 4). Equivalent check: the two strings are isomorphic exactly when, at every position $i$, the **first occurrence index** of $sᵢ$ in $s$ equals that of $tᵢ$ in $t$.' },
        { t: 'p', text: 'The same structure solves "word pattern" (letters to words), and appears whenever a problem says "each … corresponds to exactly one …": translation tables, renaming variables, checking that a mapping can be inverted.' },
      ],
    },
    {
      id: 'state', title: 'Index maps and first occurrences of a state', label: 'essential',
      blocks: [
        { t: 'p', text: 'Sometimes the map stores **where** something was seen. The last index answers "is there a duplicate within distance $k$?" (store `last[x] = i`, check `i − last[x] ≤ k`), as in [Asymptotic Notation](#asymptotic-notation). The first index answers "what is the longest stretch that …?", and the "something" can be a summary of the whole prefix, not a single item.' },
        { t: 'p', text: '**Longest subarray with equally many 0s and 1s.** Walk through the array keeping a balance $b$ = (number of 1s) − (number of 0s) so far; let $bⱼ$ be the balance after the first $j$ items, with $b₀ = 0$. The subarray of items $i + 1 … j$ has equally many 0s and 1s exactly when $bⱼ − bᵢ = 0$, that is, when $bᵢ = bⱼ$. So for each $j$, the longest balanced subarray ending at $j$ starts right after the **first** index $i$ with $bᵢ = bⱼ$. Store the first index of each balance in a map, never overwrite it, and the answer is $max (j − first[bⱼ])$ (listing 5).' },
        { t: 'callout', tone: 'proof', title: 'Why first occurrence, and why the balance 0 is seeded at index 0', blocks: [
          { t: 'p', text: 'For a fixed end $j$, every $i$ with $bᵢ = bⱼ$ gives a balanced subarray of length $j − i$, and the longest one has the smallest such $i$. Keeping only the first index of each balance therefore loses nothing, while overwriting it with later indices would only shorten the answer. Seeding `first = {0: 0}` represents the empty prefix: without it, a balanced subarray that starts at the very beginning ($i = 0$) would never be found. Counterexample: `[0, 1]` has balances 0 (empty), −1, 0, so the answer 2 comes from $i = 0$.' },
        ] },
        { t: 'p', text: 'The balance is a **prefix sum** of $+1/−1$ values. Counting pairs of equal prefix states (instead of taking the longest) gives "count subarrays with sum $k$", which [Hash Tables](#hash-tables) solved; [Prefix Sums and Difference Arrays](#prefix-sums) develops the whole family (sums divisible by $k$, 2D sums, range updates). The state can also be a tuple, such as the pair of differences used in the mastery challenge, or a bitmask of letter parities.' },
      ],
    },
    {
      id: 'when-not', title: 'Costs, limits and alternatives', label: 'essential',
      blocks: [
        { t: 'list', items: [
          '**Expected, not guaranteed:** every bound here is $O(1)$ **expected** per operation. Adversarial keys can make one table degrade to $O(n)$ per lookup; [Hashing Internals](#hashing-internals) shows how Python\'s randomised string hashing defends against that. Integer keys are not randomised.',
          '**Memory:** a `dict` of $10⁶$ integers used about 42 MB in chapter 19, five times a list. For values in a small known range, a list indexed by value does the same job faster and smaller.',
          '**No order:** a hash map cannot answer "closest", "at most", "smallest key above $x$" or "in sorted order" without a full scan. Sorting plus two pointers or binary search, a heap, or a balanced tree answers those.',
          '**Sorting is the space-saving alternative:** after sorting, equal items are adjacent (duplicates, groups) and pairs can be found with two pointers, in $O(n log n)$ time and $O(1)$ extra space beyond the sort. Sorting loses the original indices, so keep `(value, index)` pairs if the answer needs them.',
          '**Real uses:** word counts and histograms, deduplication in data pipelines, join operations in databases (a hash join is complement lookup: build a table on one side, probe it with the other), caches keyed by a request, and symbol tables in compilers.',
        ] },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { viz: 'hash-table', state: { mode: 'twosum' }, caption: 'Two sum with the map drawn as a hash table: it fills as the scan moves, and each element looks up its partner before storing itself.' },
    { diagram: A([0, -1, 0, 1, 0, -1, -2, -1], [1, 7], {}), caption: 'Balances for `[0, 1, 1, 0, 0, 0, 1]` (+1 for a 1, −1 for a 0), starting with $b₀ = 0$ for the empty prefix. Equal balances bracket a balanced subarray: $b₀ = b₄ = 0$ gives items 1–4, `[0, 1, 1, 0]` (length 4), and $b₁ = b₇ = −1$ gives items 2–7, `[1, 1, 0, 0, 0, 1]` (length 6), the longest.' },
    { diagram: A(['∅', '{3:1}', '{3:2}', '{3:3}'], [], {}), caption: 'Counting pairs with sum 6 in `[3, 3, 3]` with look-up-then-insert: the map before each step is ∅, then `{3: 1}`, then `{3: 2}`, so the lookups add 0, 1 and 2. The final map `{3: 3}` is never consulted for a pair. Total 3 = the pairs (0, 1), (0, 2), (1, 2).' },
    { diagram: A(['abc → (0,1,2)', 'bcd → (0,1,2)', 'xyz → (0,1,2)', 'az → (0,25)', 'ba → (0,25)'], [], {}), caption: 'Canonical keys for "same string up to a shift": each letter\'s distance from the first letter, mod 26. `"az"` and `"ba"` share a key because `a → z` and `b → a` are both 25 steps forward (wrapping around).' },
  ],

  // F — code
  code: [
    {
      id: 'count', title: 'Three ways to build a frequency map',
      code: `from collections import Counter, defaultdict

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
print(Counter('listen') == Counter('silent'))                       # True`,
      walkthrough: [
        { lines: [3, 7], text: '`dict.get(x, 0)` returns 0 for a key not yet present, so the first occurrence stores 1. One hash lookup to read and one to write, $O(1)$ expected each.' },
        { lines: [9, 13], text: '`defaultdict(int)` calls `int()` to create a missing value. Careful: even **reading** `freq[x]` inserts `x` with 0, which matters if you later use `len(freq)` or iterate over it.' },
        { lines: [16, 18], text: '`Counter` is a `dict` subclass that counts in C. Two counters are equal when every key has the same count, which is the multiset (anagram) test in $O(n)$.' },
      ],
      tests: [
        { input: "count_get('abca')", expected: "{'a': 2, 'b': 1, 'c': 1}" },
        { input: 'count_default([])', expected: '{}' },
        { input: "Counter('aab') == Counter('abb')", expected: 'False' },
      ],
    },
    {
      id: 'pairs', title: 'Count index pairs with a given sum (duplicates allowed)',
      code: `from collections import Counter

def count_pairs(nums, target):
    """Number of pairs i < j with nums[i] + nums[j] == target."""
    seen = Counter()                   # value -> how many times seen so far
    pairs = 0
    for x in nums:
        pairs += seen[target - x]      # partners at earlier indices
        seen[x] += 1                   # only now is x a partner for later items
    return pairs

print(count_pairs([3, 3, 3], 6))           # 3
print(count_pairs([1, 5, 7, -1, 5], 6))    # 3: (1,5), (1,5), (7,-1)`,
      walkthrough: [
        { lines: [5, 6], text: '`seen` holds the items **before** the current index. `Counter` returns 0 for a missing complement without inserting it.' },
        { lines: [8, 8], text: 'Every earlier item equal to `target − x` forms one pair with the current item, so add how many there are, not just whether one exists.' },
        { lines: [9, 9], text: 'Inserting after the lookup keeps the invariant "the map holds indices $< j$". Swapping lines 8 and 9 would pair each item with itself whenever `x + x == target`.' },
      ],
      tests: [
        { input: 'count_pairs([], 5)', expected: '0' },
        { input: 'count_pairs([2, 2, 2, 2], 4)', expected: '6' },
        { input: 'count_pairs([1, 2, 3, 4], 5)', expected: '2' },
        { input: 'count_pairs([5], 10)', expected: '0' },
      ],
    },
    {
      id: 'group-shifted', title: 'Group strings that are shifts of each other',
      code: `from collections import defaultdict

def shift_key(w):
    """Distances of each letter from the first, mod 26: equal iff w is a shift."""
    return tuple((ord(c) - ord(w[0])) % 26 for c in w)

def group_shifted(words):
    groups = defaultdict(list)
    for w in words:
        groups[shift_key(w)].append(w)
    return list(groups.values())

print(group_shifted(['abc', 'bcd', 'acef', 'xyz', 'az', 'ba', 'a', 'z']))
# [['abc', 'bcd', 'xyz'], ['acef'], ['az', 'ba'], ['a', 'z']]`,
      walkthrough: [
        { lines: [3, 5], text: 'Shifting every letter by the same amount leaves the distances between letters unchanged (mod 26), and different distance patterns cannot be shifts of each other. So the key is canonical in both directions. A tuple, because a list is not hashable. An empty string would fail on `w[0]`: here words are non-empty.' },
        { lines: [7, 11], text: 'One key computation ($O(k)$ for a word of length $k$) and one append per word: $O(N)$ expected for total length $N$. `dict` keeps insertion order, so groups appear in order of their first word.' },
      ],
      tests: [
        { input: "shift_key('az') == shift_key('ba')", expected: 'True' },
        { input: "shift_key('ab') == shift_key('ba')", expected: 'False' },
        { input: 'group_shifted([])', expected: '[]' },
      ],
    },
    {
      id: 'bijection', title: 'Isomorphic strings with two maps',
      code: `def isomorphic(s, t):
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
print(isomorphic('paper', 'title')) # True`,
      walkthrough: [
        { lines: [4, 4], text: 'Two directions: `s_to_t` makes the renaming a function, `t_to_s` makes it one-to-one.' },
        { lines: [6, 7], text: '`get(a, b)` returns `b` when `a` is new, so the test only fails if `a` was already mapped to something other than `b`. The second test is the same check in the other direction.' },
        { lines: [13, 13], text: 'With only `s_to_t`, `a → a` and `b → a` look consistent; `t_to_s` sees `a` mapped back to `a` and then asked to map to `b`.' },
      ],
      tests: [
        { input: "isomorphic('foo', 'bar')", expected: 'False' },
        { input: "isomorphic('', '')", expected: 'True' },
        { input: "isomorphic('badc', 'baba')", expected: 'False' },
        { input: "isomorphic('ab', 'abc')", expected: 'False' },
      ],
    },
    {
      id: 'balanced', title: 'Longest subarray with equally many 0s and 1s',
      code: `def longest_balanced(bits):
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
print(longest_balanced([1, 1, 1]))               # 0`,
      walkthrough: [
        { lines: [2, 3], text: '`first[v]` = the smallest prefix length with balance $v$. The seed `{0: 0}` is the empty prefix, needed for subarrays that start at index 0.' },
        { lines: [4, 5], text: 'After `j` items, `balance` is (1s − 0s) among them: $bⱼ$ in the text.' },
        { lines: [6, 9], text: 'If this balance was seen at prefix length $i$, items $i + 1 … j$ are balanced, and the first $i$ gives the longest such subarray ending here. Never overwrite: a later $i$ only gives shorter subarrays.' },
      ],
      tests: [
        { input: 'longest_balanced([])', expected: '0' },
        { input: 'longest_balanced([1, 0, 1, 0, 1, 0])', expected: '6' },
        { input: 'longest_balanced([0, 0, 1, 0, 0, 0, 1, 1])', expected: '6' },
      ],
    },
    {
      id: 'four-sum', title: 'Meet in the middle: 4Sum count in O(n²)',
      code: `from collections import Counter

def four_sum_count(A, B, C, D):
    """Number of index tuples (i, j, k, l) with A[i] + B[j] + C[k] + D[l] == 0."""
    half = Counter(a + b for a in A for b in B)      # n^2 sums of the first half
    return sum(half[-(c + d)] for c in C for d in D) # n^2 lookups for the second

print(four_sum_count([1, 2], [-2, -1], [-1, 2], [0, 2]))   # 2`,
      walkthrough: [
        { lines: [5, 5], text: 'Every choice of $(i, j)$ contributes its sum; the counter remembers how many choices give each sum. $n²$ insertions.' },
        { lines: [6, 6], text: 'A tuple works when $c + d = −(a + b)$, so for each of the $n²$ choices of $(k, l)$, the number of matching first halves is `half[-(c + d)]`. Total $O(n²)$ time, $O(n²)$ space.' },
      ],
      tests: [
        { input: 'four_sum_count([0], [0], [0], [0])', expected: '1' },
        { input: 'four_sum_count([1], [1], [1], [1])', expected: '0' },
        { input: 'four_sum_count([0, 0], [0, 0], [0, 0], [0, 0])', expected: '16' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'frequency map of $n$ items', average: '$O(n)$ expected', worst: '$O(n²)$ if all keys collide', space: '$O(d)$ for $d$ distinct keys', why: 'One insert or update per item, $O(1)$ expected each. The worst case needs adversarial collisions (chapter 20).' },
      { operation: 'multiset comparison (anagrams, ransom note)', average: '$O(n + m)$', space: '$O(σ)$ for an alphabet of $σ$', why: 'Count both sides, then compare at most $σ$ keys.' },
      { operation: 'complement lookup (pairs with sum, difference, XOR)', average: '$O(n)$', space: '$O(n)$', why: 'One lookup and one insert per item; the invariant "map = items before $j$" examines each pair once without enumerating pairs.' },
      { operation: 'meet in the middle, 4 lists of $n$', average: '$O(n²)$', space: '$O(n²)$', why: '$n²$ half sums stored, $n²$ lookups. Against $O(n⁴)$ brute force or $O(n³)$ with one lookup.' },
      { operation: 'grouping by a key, total input length $N$', average: '$O(N)$ plus the key cost', space: '$O(N)$', why: 'One key per item; sorting the letters costs $O(k log k)$ per word, counting $O(k)$.' },
      { operation: 'first index of a state (longest balanced subarray)', average: '$O(n)$', space: '$O(n)$ states', why: 'The balance takes at most $2n + 1$ values; one lookup per prefix.' },
    ],
    notes: [
      { t: 'p', text: '**Theory against practice.** "$O(1)$ per operation" hides a constant of tens of nanoseconds per hash, compare and memory access, plus about 40 bytes per entry. Measured: counting $10⁶$ items took 0.055 s with `Counter` and 0.134 s with a `defaultdict` loop, the same $O(n)$ with a 2.4× difference. Brute-force pair counting at $n = 4000$ took 0.51 s against 0.0011 s for listing 2: there the difference is the algorithm, $n²/2$ against $n$, and it grows with $n$.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Counting pairs when values repeat', level: 'beginner',
      problem: [{ t: 'p', text: 'Count the pairs $i < j$ with `nums[i] + nums[j] == 6` in `nums = [1, 5, 7, -1, 5]` with listing 2, and check against the pairs listed by hand.' }],
      steps: [
        { text: '**$j = 0$, $x = 1$:** need 5, `seen` is empty: +0. Then `seen = {1: 1}`.' },
        { text: '**$j = 1$, $x = 5$:** need 1, seen once: +1 (pair 0, 1). `seen = {1: 1, 5: 1}`.' },
        { text: '**$j = 2$, $x = 7$:** need −1: +0. **$j = 3$, $x = −1$:** need 7, seen once: +1 (pair 2, 3).' },
        { text: '**$j = 4$, $x = 5$:** need 1, seen once: +1 (pair 0, 4). Total **3**. By hand: (1, 5) at indices (0, 1) and (0, 4), and (7, −1) at (2, 3). The two 5s are never paired with each other, because $5 + 5 ≠ 6$.' },
      ],
      takeaway: 'Store counts, add `seen[complement]` before inserting: each pair is found once, at its larger index.',
    },
    {
      title: 'Why one map is not enough for a one-to-one match', level: 'easy',
      problem: [{ t: 'p', text: 'Is `pattern = "abba"` matched by the words `"dog dog dog dog"`? Run a one-map check and the two-map check (problem 2).' }],
      steps: [
        { text: '**One map (letter → word):** a → dog, b → dog, b → dog (consistent), a → dog (consistent). It answers Yes.' },
        { text: '**The definition** requires a bijection: different letters must map to different words. Here a and b both map to "dog", so the correct answer is **No**.' },
        { text: '**Two maps:** after a → dog, the reverse map holds dog → a. At position 1, b → dog is new in the forward map, but the reverse map says dog → a ≠ b: reject.' },
        { text: '**Lengths:** also compare the number of letters and words first. `"aaa"` against `"dog dog"` passes both maps for the first two positions and must fail on length.' },
      ],
      takeaway: 'A function check uses one map; a one-to-one check needs the inverse map as well (or equal first-occurrence patterns).',
    },
    {
      title: 'Longest balanced subarray, traced', level: 'medium',
      problem: [{ t: 'p', text: 'Run listing 5 on `bits = [0, 1, 1, 0, 0, 0, 1]` and record `first` and `best`.' }],
      steps: [
        { text: '**Start:** `first = {0: 0}`, balance 0.', state: A([0], [0]) },
        { text: '**$j = 1$** (bit 0): balance −1, new: `first[-1] = 1`. **$j = 2$** (bit 1): balance 0, seen at 0: best = 2 (items 1–2, `[0, 1]`).', state: A([0, -1, 0], [0, 2]) },
        { text: '**$j = 3$** (1): balance 1, new: `first[1] = 3`. **$j = 4$** (0): balance 0, seen at 0: best = 4 (items 1–4, `[0, 1, 1, 0]`).', state: A([0, -1, 0, 1, 0], [0, 4]) },
        { text: '**$j = 5$** (0): balance −1, first at 1: length 4. **$j = 6$** (0): −2, new. **$j = 7$** (1): −1, first at 1: length $7 − 1 = 6$, items 2–7 = `[1, 1, 0, 0, 0, 1]`, three 1s and three 0s. **best = 6**.', state: A([0, -1, 0, 1, 0, -1, -2, -1], [1, 7]) },
        { text: '**Check by hand:** the whole array has three 1s and four 0s, so 7 is impossible, and 6 is the answer. The longest stretch was found only at the last step, from the balance first seen at $j = 1$. Overwriting `first[-1]` with 5 at $j = 5$ would have given $7 − 5 = 2$ there instead of 6.' },
      ],
      takeaway: 'Equal prefix states bracket a balanced stretch; keeping the first index of each state gives the longest one ending at every position.',
    },
    {
      title: 'Designing a meet-in-the-middle count', level: 'hard',
      problem: [{ t: 'p', text: 'Four lists of $n = 500$ integers each. Count tuples with $a + b + c + d = 0$. Compare the options by the number of basic steps.' }],
      steps: [
        { text: '**Brute force:** $n⁴ = 6.25 × 10¹⁰$ sums: hours in Python.' },
        { text: '**One lookup:** put $D$ in a `Counter`, loop over $a, b, c$: $n³ = 1.25 × 10⁸$ lookups, about two minutes in Python (the $n = 200$ run took 1.16 s, and $(500/200)³ ≈ 15.6$).' },
        { text: '**Two and two:** $n² = 250,000$ sums of $a + b$ stored, $250,000$ lookups of $−(c + d)$: well under a second. Memory: at most $250,000$ distinct keys, about 10 to 20 MB.' },
        { text: '**Why not three and one?** The work is $n³ + n$, dominated by the larger half. Balancing the halves minimises the larger one: $max(n^a, n^(4−a))$ is smallest at $a = 2$. **Correctness:** each tuple $(i, j, k, l)$ is counted exactly once, at the lookup for $(k, l)$, through the count of the first-half sum it matches.' },
      ],
      takeaway: 'Split the choices into two equal halves joined by an exact-match condition; hash one half and probe with the other.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Inserting before looking up', blocks: [
      { t: 'p', text: 'With `seen[x] += 1` before `pairs += seen[target - x]`, every $x$ with $2x = target$ is paired with itself. On `[3, 3, 3]`, target 6, the count becomes 6 instead of 3. In two sum, `[3]` with target 6 returns the pair (0, 0). Look up first.' },
    ] },
    { kind: 'mistake', title: 'Reading a defaultdict to test membership', blocks: [
      { t: 'p', text: '`if d[key] > 0` on a `defaultdict` inserts `key` with a zero value. Later `len(d)` or a loop over `d` sees phantom keys. Use `key in d` or `d.get(key, 0)` to test.' },
    ] },
    { kind: 'mistake', title: 'A key that loses information', blocks: [
      { t: 'p', text: 'Letter sums, letter sets, lengths or float slopes merge items that do not belong together. Before using a key, try to construct two non-equivalent items with the same key; if you can, it is not canonical.' },
    ] },
    { kind: 'misconception', title: '"One map checks a one-to-one correspondence"', blocks: [
      { t: 'p', text: 'One map checks that the correspondence is a function. `"ab"` → `"aa"` passes it. One-to-one needs the reverse map (or a set of already-used targets).' },
    ] },
    { kind: 'edge-case', title: 'Zero, self-pairs and empty input', blocks: [
      { t: 'list', items: [
        '**Difference $k = 0$:** the partner of $x$ is $x$ itself, so "pairs with difference 0" means values occurring at least twice; `x + k in set` would wrongly count every value.',
        '**The empty prefix:** forgetting `first = {0: 0}` misses every answer that starts at index 0.',
        '**Empty input:** `max()` of an empty sequence raises; give `default=0`.',
        '**Negative numbers:** `x % m` is non-negative in Python but negative in Java, C++ and JavaScript, so remainder keys need $((x mod m) + m) mod m$ there.',
      ] },
    ] },
    { kind: 'interview-pitfall', title: 'Reaching for a hash map when the problem needs order or O(1) space', blocks: [
      { t: 'p', text: '"Closest sum", "at most $k$", "the $k$-th smallest" and "sorted output" are order questions; a hash map cannot answer them. And if the interviewer asks for $O(1)$ extra space, say the hash-map solution first, then offer sorting plus two pointers and the time it costs ($O(n log n)$, and the original indices are lost).' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'hash-counting', note: 'The chapter\'s pattern. Signals: "duplicate", "pair with sum", "anagram", "group", "frequency", "first unique", "same pattern", "longest with equally many".' },
    { pattern: 'prefix-sum', note: 'A map from a prefix state (sum, balance, remainder, parity mask) to its first index or its count finds or counts subarrays. Developed in [Prefix Sums](#prefix-sums).' },
    { pattern: 'sliding-window', note: 'A window keeps a frequency map of its contents, updated in $O(1)$ as items enter and leave ([Sliding Window](#sliding-window)).' },
    { pattern: 'two-pointers', note: 'The $O(1)$-space alternative for pair questions on sorted input, and the only option for "closest" or "at most" questions ([Two Pointers](#two-pointers)).' },
    { pattern: 'top-k', note: 'Count with a `Counter`, then pick the top $k$ with a heap, `most_common(k)` or frequency buckets.' },
  ],

  // K — problems
  problems: [
    {
      id: 'hash-map-patterns/ransom-note', title: 'Ransom note', level: 'beginner', patterns: ['hash-counting'],
      statement: [{ t: 'p', text: 'Given strings `note` and `magazine` of lowercase letters, return `True` if `note` can be built from letters cut out of `magazine`, each letter of the magazine used at most once.' }],
      examples: [
        { input: 'note = "aa", magazine = "aab"', output: 'True' },
        { input: 'note = "aa", magazine = "ab"', output: 'False', explanation: 'The note needs two `a`s; the magazine has one.' },
      ],
      constraints: ['$1 ≤ len(note), len(magazine) ≤ 10⁵$', 'lowercase English letters only'],
      hints: [
        'For each letter of the note, you could search the magazine and cross it out. What does that cost?',
        'Only the number of each letter matters, not where it is.',
        'Count the magazine\'s letters, then spend them on the note; fail as soon as a count would go negative.',
      ],
      bruteForce: {
        idea: 'For each letter of the note, find and remove one copy in a list of the magazine\'s letters.',
        code: `def can_construct(note, magazine):
    letters = list(magazine)
    for ch in note:
        if ch not in letters:          # O(m) search
            return False
        letters.remove(ch)             # O(m) removal
    return True`,
        time: '$O(n · m)$', space: '$O(m)$',
      },
      optimized: {
        idea: 'Count the magazine, spend counts on the note.',
        code: `from collections import Counter

def can_construct(note, magazine):
    have = Counter(magazine)
    for ch in note:
        if have[ch] == 0:              # missing keys read as 0
            return False
        have[ch] -= 1
    return True`,
        time: '$O(n + m)$', space: '$O(σ)$, at most 26 keys',
      },
      whyItWorks: [
        { t: 'p', text: 'The note can be built exactly when, for every letter $c$, the note needs $c$ at most as often as the magazine has it. The loop maintains `have[c]` = copies of $c$ not yet used. If some letter runs out (count 0 when needed), the note needs more copies than exist, so the answer is No; if the loop finishes, every letter of the note was matched to a distinct magazine letter. Equivalent one-liner since Python 3.10: `Counter(note) <= Counter(magazine)`.' },
      ],
      tests: [
        { input: "can_construct('aa', 'aab')", expected: 'True' },
        { input: "can_construct('aa', 'ab')", expected: 'False' },
        { input: "can_construct('a', 'b')", expected: 'False' },
        { input: "can_construct('abc', 'cba')", expected: 'True' },
      ],
    },
    {
      id: 'hash-map-patterns/word-pattern', title: 'Word pattern', level: 'easy', patterns: ['hash-counting'],
      statement: [{ t: 'p', text: 'Given a `pattern` of letters and a string `s` of words separated by single spaces, return `True` if `s` follows the pattern: there is a one-to-one correspondence between the letters of the pattern and the words of `s`, so that replacing each letter with its word gives `s`.' }],
      examples: [
        { input: 'pattern = "abba", s = "dog cat cat dog"', output: 'True' },
        { input: 'pattern = "abba", s = "dog dog dog dog"', output: 'False', explanation: '`a` and `b` would both be "dog".' },
        { input: 'pattern = "aaa", s = "dog dog"', output: 'False', explanation: 'Different lengths.' },
      ],
      constraints: ['$1 ≤ len(pattern) ≤ 300$', '$1 ≤ len(s) ≤ 3000$', 'words are non-empty lowercase strings'],
      hints: [
        'Split `s` into words first; if the counts differ, the answer is No.',
        'A map from letters to words makes sure each letter always stands for the same word. Is that enough?',
        'Also map words back to letters, so that no two letters share a word.',
      ],
      bruteForce: {
        idea: 'For every pair of positions, the letters are equal exactly when the words are equal.',
        code: `def word_pattern(pattern, s):
    words = s.split()
    if len(words) != len(pattern):
        return False
    n = len(words)
    for i in range(n):
        for j in range(i + 1, n):
            if (pattern[i] == pattern[j]) != (words[i] == words[j]):
                return False
    return True`,
        time: '$O(n² · w)$ for words of length up to $w$', space: '$O(n w)$',
      },
      optimized: {
        idea: 'Two maps, letter → word and word → letter.',
        code: `def word_pattern(pattern, s):
    words = s.split()
    if len(words) != len(pattern):
        return False
    to_word, to_letter = {}, {}
    for ch, w in zip(pattern, words):
        if to_word.get(ch, w) != w or to_letter.get(w, ch) != ch:
            return False
        to_word[ch] = w
        to_letter[w] = ch
    return True`,
        time: '$O(n · w)$ (hashing each word)', space: '$O(n w)$',
      },
      whyItWorks: [
        { t: 'p', text: 'A one-to-one correspondence exists exactly when, for all positions $i, j$: letters equal ⇔ words equal (that is the brute force\'s test). The forward map enforces "letters equal ⇒ words equal": once a letter has a word, any other word for it is rejected. The reverse map enforces "words equal ⇒ letters equal". If neither check ever fails, both maps are consistent and inverse to each other, so they form the bijection. The length check comes first because `zip` would silently stop at the shorter sequence.' },
      ],
      tests: [
        { input: "word_pattern('abba', 'dog cat cat dog')", expected: 'True' },
        { input: "word_pattern('abba', 'dog cat cat fish')", expected: 'False' },
        { input: "word_pattern('abba', 'dog dog dog dog')", expected: 'False' },
        { input: "word_pattern('aaa', 'dog dog')", expected: 'False' },
        { input: "word_pattern('ab', 'x y')", expected: 'True' },
      ],
    },
    {
      id: 'hash-map-patterns/k-diff-pairs', title: 'Distinct pairs with difference k', level: 'medium', patterns: ['hash-counting'],
      statement: [{ t: 'p', text: 'Given integers `nums` and $k ≥ 0$, return the number of **distinct value pairs** $(x, y)$ with $x ≤ y$, $y − x = k$, where $x$ and $y$ occur at two different indices of `nums`.' }],
      examples: [
        { input: 'nums = [3, 1, 4, 1, 5], k = 2', output: '2', explanation: '(1, 3) and (3, 5). The two 1s give the same value pair once.' },
        { input: 'nums = [1, 3, 1, 5, 4], k = 0', output: '1', explanation: '(1, 1): 1 occurs twice.' },
        { input: 'nums = [1, 2, 3, 4, 5], k = 1', output: '4' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁴$', '$−10⁷ ≤ nums[i] ≤ 10⁷$', '$0 ≤ k ≤ 10⁷$'],
      hints: [
        'Duplicates must not be double-counted. What should you count over: indices or distinct values?',
        'For $k > 0$, each distinct value $x$ gives a pair exactly when $x + k$ is also present.',
        '$k = 0$ is different: the partner is $x$ itself, which must occur at a second index.',
      ],
      bruteForce: {
        idea: 'Check every index pair and collect the value pairs in a set.',
        code: `def find_pairs(nums, k):
    found = set()
    n = len(nums)
    for i in range(n):
        for j in range(i + 1, n):
            x, y = min(nums[i], nums[j]), max(nums[i], nums[j])
            if y - x == k:
                found.add((x, y))
    return len(found)`,
        time: '$O(n²)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Count values; for $k > 0$ test $x + k$ for each distinct $x$; for $k = 0$ count values with frequency ≥ 2.',
        code: `from collections import Counter

def find_pairs(nums, k):
    freq = Counter(nums)
    if k == 0:
        return sum(1 for c in freq.values() if c >= 2)
    return sum(1 for x in freq if x + k in freq)`,
        time: '$O(n)$ expected', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'A distinct value pair $(x, y)$ with $y − x = k$ is determined by its smaller value $x$, since $y = x + k$. **For $k > 0$:** $x ≠ y$, so the pair exists exactly when both values occur, at necessarily different indices. Iterating over the **distinct** values $x$ and testing `x + k in freq` counts each value pair once, by its smaller member. **For $k = 0$:** $y = x$, and two different indices holding $x$ exist exactly when $x$ occurs at least twice. The case split matters: with $k = 0$ the general test would count every value, because $x + 0$ is always present.' },
      ],
      tests: [
        { input: 'find_pairs([3, 1, 4, 1, 5], 2)', expected: '2' },
        { input: 'find_pairs([1, 2, 3, 4, 5], 1)', expected: '4' },
        { input: 'find_pairs([1, 3, 1, 5, 4], 0)', expected: '1' },
        { input: 'find_pairs([1, 1, 1, 2, 2], 0)', expected: '2' },
        { input: 'find_pairs([-1, -2, -3], 1)', expected: '2' },
        { input: 'find_pairs([5], 0)', expected: '0' },
      ],
    },
    {
      id: 'hash-map-patterns/max-points-line', title: 'Max points on a line', level: 'hard', patterns: ['hash-counting', 'math'],
      statement: [{ t: 'p', text: 'Given $n$ **distinct** points with integer coordinates, return the largest number of them that lie on one straight line.' }],
      examples: [
        { input: 'points = [[1, 1], [2, 2], [3, 3]]', output: '3' },
        { input: 'points = [[1, 1], [3, 2], [5, 3], [4, 1], [2, 3], [1, 4]]', output: '4', explanation: '(3, 2), (4, 1), (2, 3), (1, 4) lie on $x + y = 5$.' },
      ],
      constraints: ['$1 ≤ n ≤ 300$', '$−10⁴ ≤ x, y ≤ 10⁴$', 'all points are distinct'],
      hints: [
        'Two points define a line. Checking every pair against every third point is $O(n³)$.',
        'Fix one point $p$. Every other point $q$ is on a line through $p$, determined by the direction from $p$ to $q$. Group the other points by direction.',
        'A float slope is not a safe key (precision, vertical lines). Reduce $(dx, dy)$ by their gcd and fix the sign.',
      ],
      bruteForce: {
        idea: 'For each pair, count points collinear with it using the integer cross product.',
        code: `def max_points(points):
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
    return best`,
        time: '$O(n³)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'For each anchor, group the later points by reduced direction.',
        code: `from math import gcd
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
    return best`,
        time: '$O(n² log C)$, $C$ = coordinate range', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Canonical direction.** Points $q$, $r$ lie on the same line through $p$ exactly when the vectors $q − p$ and $r − p$ are parallel. Dividing $(dx, dy)$ by $g = gcd(|dx|, |dy|)$ gives the unique primitive vector on that line through the origin, up to sign, and the sign rule (`dx > 0`, or `dx == 0` and `dy > 0`) picks one of the two. So two points get the same key ⇔ they are on one line through $p$: the key is canonical both ways, and all integer, so no precision issue. (`math.gcd` returns a non-negative value for negative arguments, and $g > 0$ because the points are distinct.)' },
        { t: 'p', text: '**Every line is found.** Take an optimal line and let $p$ be its point with the smallest index $i$. When $p$ is the anchor, all other points of the line have larger indices and share one key, so that group plus $p$ has the line\'s full size. Anchors only look at later points, which halves the work and loses nothing.' },
      ],
      tests: [
        { input: 'max_points([[1, 1], [2, 2], [3, 3]])', expected: '3' },
        { input: 'max_points([[1, 1], [3, 2], [5, 3], [4, 1], [2, 3], [1, 4]])', expected: '4' },
        { input: 'max_points([[0, 0]])', expected: '1' },
        { input: 'max_points([[0, 0], [94911151, 94911150], [94911152, 94911151]])', expected: '2' },
        { input: 'max_points([[0, 0], [0, 1], [0, -5], [1, 1]])', expected: '3' },
      ],
    },
    {
      id: 'hash-map-patterns/brick-wall', title: 'Brick wall', level: 'interview', patterns: ['hash-counting', 'prefix-sum'],
      statement: [{ t: 'p', text: 'A wall has rows of bricks; `wall[r]` lists the widths of the bricks in row $r$ from left to right, and every row has the same total width. Draw one vertical line from top to bottom that is not on the wall\'s two outer edges. The line crosses a brick unless it passes along an edge between two bricks of that row. Return the fewest bricks the line can cross.' }],
      examples: [
        { input: 'wall = [[1, 2, 2, 1], [3, 1, 2], [1, 3, 2], [2, 4], [3, 1, 2], [1, 3, 1, 1]]', output: '2', explanation: 'At position 4, four of the six rows have an edge.' },
        { input: 'wall = [[1], [1], [1]]', output: '3', explanation: 'No inner edges: the line crosses every row.' },
      ],
      constraints: ['$1 ≤ rows ≤ 10⁴$', 'total number of bricks $≤ 2 × 10⁴$', 'row width up to $2³¹ − 1$'],
      hints: [
        'Trying every position from 1 to width − 1 is impossible: the width can be $2 × 10⁹$.',
        'A line crosses as few bricks as possible where as many rows as possible have an edge.',
        'Each row\'s inner edges are at the running sums of its widths, excluding the last. Count edge positions in a map.',
      ],
      bruteForce: {
        idea: 'Collect every inner edge position, then for each position count the rows that have no edge there.',
        code: `def least_bricks(wall):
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
    return min(sum(1 for e in edge_sets if p not in e) for p in candidates)`,
        time: '$O(E · R)$ for $E$ bricks and $R$ rows', space: '$O(E)$',
      },
      optimized: {
        idea: 'Count how many rows have an edge at each position; cross the rest.',
        code: `from collections import Counter

def least_bricks(wall):
    edges = Counter()
    for row in wall:
        pos = 0
        for w in row[:-1]:             # the last edge is the wall's outer edge
            pos += w
            edges[pos] += 1
    return len(wall) - max(edges.values(), default=0)`,
        time: '$O(E)$', space: '$O(E)$',
      },
      whyItWorks: [
        { t: 'p', text: 'A line at position $p$ (strictly inside the wall) crosses one brick in every row that has no edge at $p$, and none in a row that does. So the number crossed is $R − edges(p)$, where $edges(p)$ is the number of rows with an inner edge at $p$. Positions with no edge in any row cross all $R$ rows. Minimising $R − edges(p)$ means maximising $edges(p)$ over the positions that occur, which the counter records (each row\'s edges are distinct positions, so a row adds at most 1 to each). If no row has an inner edge, the answer is $R$, which `default=0` gives. The widths are never enumerated, so a huge width costs nothing.' },
      ],
      tests: [
        { input: 'least_bricks([[1, 2, 2, 1], [3, 1, 2], [1, 3, 2], [2, 4], [3, 1, 2], [1, 3, 1, 1]])', expected: '2' },
        { input: 'least_bricks([[1], [1], [1]])', expected: '3' },
        { input: 'least_bricks([[2147483647]])', expected: '1' },
        { input: 'least_bricks([[1, 1], [2], [1, 1]])', expected: '1' },
      ],
    },
    {
      id: 'hash-map-patterns/first-unique-stream', title: 'First unique number in a stream', level: 'interview', patterns: ['hash-counting', 'design'],
      statement: [{ t: 'p', text: 'Design `FirstUnique(nums)` with `add(x)` and `show_first_unique()`, which returns the oldest value that has occurred exactly once so far, or −1 if there is none. Both operations should be $O(1)$ amortized.' }],
      examples: [
        { input: 'q = FirstUnique([2, 3, 5]); q.show_first_unique(); q.add(5); q.show_first_unique(); q.add(2); q.show_first_unique(); q.add(3); q.show_first_unique()', output: '2, 2, 3, -1' },
      ],
      constraints: ['up to $10⁵$ initial values and $5 × 10⁴$ calls', '$1 ≤ values ≤ 10⁸$'],
      hints: [
        'Counting tells you whether a value is unique, but not which unique value is oldest.',
        'Keep the candidates in arrival order; values that stop being unique must leave that order.',
        'A `dict` preserves insertion order and deletes in $O(1)$: use it as an ordered set of unique values.',
      ],
      bruteForce: {
        idea: 'Keep the whole stream and counts; scan the stream for the first count of 1.',
        code: `from collections import Counter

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
    return out`,
        time: '$O(1)$ add, $O(n)$ query', space: '$O(n)$',
      },
      optimized: {
        idea: 'Counts plus an insertion-ordered dict holding exactly the unique values.',
        code: `from collections import Counter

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
    return out`,
        time: '$O(1)$ add and query (amortized)', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Invariant:** `unique` contains exactly the values with count 1, in the order of their first occurrence. A value enters when its count becomes 1 (its first occurrence, appended at the end) and leaves when its count becomes 2; later occurrences change nothing. Since every value in `unique` entered at its first occurrence and `dict` keeps insertion order, the first key is the oldest value with count 1. Deleting from a `dict` is $O(1)$ and later iteration skips the hole; CPython compacts the table on resize, so `next(iter(...))` is $O(1)$ amortized. An `OrderedDict` or a doubly linked list plus a map gives the same with worst-case $O(1)$.' },
      ],
      tests: [
        { input: 'run()', expected: '[2, 2, 3, -1]' },
        { input: 'FirstUnique([]).show_first_unique()', expected: '-1' },
        { input: 'FirstUnique([7, 7, 8]).show_first_unique()', expected: '8' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'mcq', id: 'kc-order', prompt: [{ t: 'p', text: 'In the pair-counting loop, why is the lookup `pairs += seen[target - x]` done **before** `seen[x] += 1`?' }], options: [
        { text: 'So the map holds only earlier indices: each pair $i < j$ is counted once and no item pairs with itself.', correct: true, why: 'That is the invariant of section D: at step $j$ the map is exactly the items at $0 … j − 1$.' },
        { text: 'It is faster.', correct: false, why: 'Both orders cost the same; only one is correct.' },
        { text: 'A `Counter` cannot be read after it is updated.', correct: false, why: 'It can; the order is about which items count as partners.' },
        { text: 'It makes no difference.', correct: false, why: 'On `[3, 3, 3]` with target 6 the other order gives 6 instead of 3.' },
      ] },
      { type: 'truefalse', id: 'kc-sum-key', prompt: [{ t: 'p', text: 'The sum of a word\'s character codes is a valid key for grouping anagrams.' }], answer: false, why: 'Anagrams do have equal sums, but so do non-anagrams: `"ad"` and `"bc"` both sum to 197. The key must be equal **only** for anagrams.' },
      { type: 'short', id: 'kc-balanced', prompt: [{ t: 'p', text: 'What does listing 5 return for `[1, 0, 0, 1, 1]`?' }], accept: ['4'], why: 'Balances 0, 1, 0, −1, 0, 1. Balance 0 first at prefix 0 and again at 4: length 4 (`[1, 0, 0, 1]`). Balance 1 first at 1 and again at 5: length 4 (`[0, 0, 1, 1]`). The whole array has three 1s and two 0s, so 5 is impossible.' },
    ],
    mcqs: [
      { type: 'mcq', id: 'mcq-bijection', prompt: [{ t: 'p', text: 'A function checks isomorphism with only a map from characters of `s` to characters of `t`. Which input does it get wrong?' }], options: [
        { text: '`s = "ab"`, `t = "cc"`', correct: true, why: 'The forward map `{a: c, b: c}` is consistent, but two letters cannot both become `c`.' },
        { text: '`s = "aa"`, `t = "cd"`', correct: false, why: 'The forward map sees `a` mapped to `c` and then `d`: it correctly rejects.' },
        { text: '`s = "egg"`, `t = "add"`', correct: false, why: 'Isomorphic, and one map accepts it correctly.' },
        { text: '`s = ""`, `t = ""`', correct: false, why: 'Both checks accept the empty strings, which is correct.' },
      ] },
      { type: 'complexity', id: 'cx-4sum', prompt: [{ t: 'p', text: 'Counting tuples with $a + b + c + d = 0$ from four lists of length $n$ by storing all $a + b$ in a `Counter` and looking up $−(c + d)$ takes:' }], options: [
        { text: '$O(n²)$ expected time and $O(n²)$ space', correct: true, why: '$n²$ inserts and $n²$ lookups, $O(1)$ expected each; up to $n²$ distinct sums stored.' },
        { text: '$O(n⁴)$ time', correct: false, why: 'That is the brute force; no tuple is enumerated here.' },
        { text: '$O(n²)$ time and $O(1)$ space', correct: false, why: 'The half sums must be stored.' },
        { text: '$O(n² log n)$ time', correct: false, why: 'That would be sorting the half sums and binary searching; hashing avoids the log.' },
      ] },
      { type: 'mcq', id: 'mcq-k0', prompt: [{ t: 'p', text: 'Counting distinct pairs with difference $k$ by "for each distinct $x$, is $x + k$ present?", what goes wrong for $k = 0$?' }], options: [
        { text: 'Every distinct value counts, even one that occurs once, because $x + 0 = x$ is always present.', correct: true, why: 'For $k = 0$ the partner is $x$ itself, so it needs a second occurrence: count values with frequency ≥ 2.' },
        { text: 'Nothing; it is correct for all $k$.', correct: false, why: '`[1, 2]` with $k = 0$ would give 2 instead of 0.' },
        { text: 'It counts each pair twice.', correct: false, why: 'It counts singletons as pairs; double counting is a $k > 0$ concern when iterating over both $x − k$ and $x + k$.' },
        { text: 'It raises a `KeyError`.', correct: false, why: '`in` never raises.' },
      ] },
      { type: 'mcq', id: 'mcq-first', prompt: [{ t: 'p', text: 'For the longest balanced subarray, the map stores the **first** index of each balance and is never overwritten. Why?' }], options: [
        { text: 'For a fixed end, the earliest start with the same balance gives the longest subarray; later starts only give shorter ones.', correct: true, why: 'Length is $j − i$, maximised by the smallest $i$.' },
        { text: 'Overwriting would make the map grow.', correct: false, why: 'Overwriting keeps the size the same; it loses the best start.' },
        { text: 'Later indices might have a different balance.', correct: false, why: 'The key is the balance; any stored index has that balance.' },
        { text: 'To count all balanced subarrays.', correct: false, why: 'Counting needs the number of earlier occurrences, not the first index.' },
      ] },
      { type: 'mcq', id: 'mcq-closest', prompt: [{ t: 'p', text: 'Which problem is **not** a good fit for a hash map?' }], options: [
        { text: 'Find two numbers whose sum is closest to a target.', correct: true, why: '"Closest" is an order question; a hash map only answers exact matches. Sort and use two pointers.' },
        { text: 'Find two numbers with sum exactly equal to a target.', correct: false, why: 'Exact complement lookup: the classic hash-map problem.' },
        { text: 'Group words that are anagrams.', correct: false, why: 'Canonical keys: sorted letters or letter counts.' },
        { text: 'Find the first character that occurs only once.', correct: false, why: 'Count, then scan in order.' },
      ] },
      { type: 'trace', id: 'trace-pairs', prompt: [{ t: 'p', text: 'What does this print?' }], code: `from collections import Counter
seen, pairs = Counter(), 0
for x in [2, 4, 2, 4, 2]:
    seen[x] += 1
    pairs += seen[6 - x]
print(pairs)`, answer: '6',
        why: 'The insert comes first here (the buggy order), but $6 − x ≠ x$ for 2 and 4, so no self-pairs: the 4s at steps 2 and 4 add 1 and 2, the 2s at steps 3 and 5 add 1 and 2. Total 6 = 3 twos × 2 fours, correct. With target 4 instead, the same code would pair each 2 with itself.' },
    ],
    conceptual: [
      { id: 'con-invariant', question: 'Prove that the look-up-then-insert loop counts every pair $i < j$ with $aᵢ + aⱼ = t$ exactly once, and show with an example what goes wrong if the two lines are swapped.',
        modelAnswer: [{ t: 'p', text: 'Invariant: before processing index $j$, `seen` holds the multiset of $a₀ … aⱼ₋₁$. True before the loop (empty) and maintained because $aⱼ$ is inserted after the lookup. At step $j$, `seen[t − a_j]` is therefore the number of $i < j$ with $aᵢ = t − aⱼ$, i.e. the number of valid pairs whose larger index is $j$. Each valid pair has exactly one larger index, so summing over $j$ counts each pair once. Swapped, `seen` at the lookup also contains $aⱼ$ itself, so whenever $2aⱼ = t$ the item pairs with itself: `[3]` with $t = 6$ gives 1 instead of 0, and `[3, 3, 3]` gives 6 instead of 3.' }],
        rubric: ['States the invariant on the map contents.', 'Counts each pair by its larger index.', 'Gives a self-pairing counterexample.'] },
      { id: 'con-canonical', question: 'What must a grouping key satisfy? Design a key for "strings equal up to a cyclic shift of the letters" and prove it satisfies both directions.',
        modelAnswer: [{ t: 'p', text: 'Same group ⇔ equal keys. Key: the tuple of $(wᵢ − w₀) mod 26$. ⇒: if $v$ is $w$ shifted by $s$, then $vᵢ − v₀ ≡ (wᵢ + s) − (w₀ + s) = wᵢ − w₀$, so the keys are equal (and the lengths, which the tuple encodes). ⇐: if the keys are equal, let $s = v₀ − w₀$ mod 26; then $vᵢ ≡ v₀ + (wᵢ − w₀) ≡ wᵢ + s$ for every $i$, so $v$ is $w$ shifted by $s$. Non-canonical alternatives fail: the sum of letters mod 26 merges `"ab"` with `"ba"`.' }],
        rubric: ['States the two-way condition.', 'Proves ⇒ with the shift cancelling.', 'Proves ⇐ by constructing the shift.', 'Mentions hashability (tuple).'] },
      { id: 'con-tradeoff', question: 'When would you choose sorting over a hash map for a pair or duplicate problem? Give two concrete reasons and their costs.',
        modelAnswer: [{ t: 'p', text: '(1) **Space:** sorting in place plus two pointers uses $O(1)$ extra space (beyond the sort) where a hash map uses $O(n)$; the price is $O(n log n)$ time and losing original indices unless you sort `(value, index)` pairs. (2) **Order questions:** closest sum, sums at most $t$, the $k$-th smallest difference or sorted output need order, which hashing destroys. Also: worst-case guarantees (sorting is $O(n log n)$ always; hashing is expected $O(1)$ per operation), and memory-heavy inputs where a `dict`\'s ≈ 40+ bytes per entry matter.' }],
        rubric: ['Space argument with the time cost.', 'Order-based questions.', 'Mentions lost indices or worst-case behaviour.'] },
    ],
    codingExercises: [
      { id: 'ex-first-repeat', prompt: [{ t: 'p', text: 'Write `first_repeat(s)`: return the first character of `s` whose second occurrence comes earliest (the first character seen twice while reading left to right), or `None` if no character repeats.' }],
        starterCode: `def first_repeat(s):
    # your code here
    pass`,
        solution: `def first_repeat(s):
    seen = set()
    for ch in s:
        if ch in seen:
            return ch
        seen.add(ch)
    return None`,
        tests: [
          { input: "first_repeat('abcba')", expected: "'b'" },
          { input: "first_repeat('abc')", expected: 'None' },
          { input: "first_repeat('')", expected: 'None' },
          { input: "first_repeat('abba')", expected: "'b'" },
        ] },
      { id: 'ex-good-pairs', prompt: [{ t: 'p', text: 'Write `good_pairs(nums)`: the number of index pairs $i < j$ with `nums[i] == nums[j]`, in $O(n)$.' }],
        starterCode: `def good_pairs(nums):
    # your code here
    pass`,
        solution: `from collections import Counter

def good_pairs(nums):
    seen, pairs = Counter(), 0
    for x in nums:
        pairs += seen[x]               # earlier equal items
        seen[x] += 1
    return pairs`,
        tests: [
          { input: 'good_pairs([1, 2, 3, 1, 1, 3])', expected: '4' },
          { input: 'good_pairs([1, 1, 1, 1])', expected: '6' },
          { input: 'good_pairs([])', expected: '0' },
        ] },
      { id: 'ex-group-anagrams-count', prompt: [{ t: 'p', text: 'Write `anagram_groups(words)`: group lowercase words that are anagrams, using a 26-count tuple as the key (not sorting). Return the groups as lists in order of their first word.' }],
        starterCode: `def anagram_groups(words):
    # your code here
    pass`,
        solution: `def anagram_groups(words):
    groups = {}
    for w in words:
        counts = [0] * 26
        for ch in w:
            counts[ord(ch) - ord('a')] += 1
        groups.setdefault(tuple(counts), []).append(w)
    return list(groups.values())`,
        tests: [
          { input: "anagram_groups(['eat', 'tea', 'tan', 'ate', 'nat', 'bat'])", expected: "[['eat', 'tea', 'ate'], ['tan', 'nat'], ['bat']]" },
          { input: "anagram_groups([''])", expected: "[['']]" },
          { input: "anagram_groups(['ab', 'ba', 'aab'])", expected: "[['ab', 'ba'], ['aab']]" },
        ] },
    ],
    masteryChallenge: {
      id: 'hash-map-patterns/balanced-012', title: 'Longest subarray with equally many 0s, 1s and 2s', level: 'interview', patterns: ['hash-counting', 'prefix-sum'],
      statement: [{ t: 'p', text: 'Given a list `nums` whose values are 0, 1 or 2, return the length of the longest contiguous subarray that contains equally many 0s, 1s and 2s (0 if there is none). Aim for $O(n)$.' }],
      examples: [
        { input: 'nums = [0, 1, 0, 2, 0, 1, 0]', output: '3', explanation: 'A balanced subarray has length divisible by 3. `[1, 0, 2]` (indices 1–3) and `[2, 0, 1]` (3–5) are balanced; no stretch of length 6 is (each contains four 0s).' },
        { input: 'nums = [0, 1, 2, 2, 1, 0]', output: '6' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁵$', '`nums[i]` is 0, 1 or 2'],
      hints: [
        'With running counts $c₀, c₁, c₂$, a subarray $(i, j]$ is balanced when each count grows by the same amount between $i$ and $j$.',
        'One number (like the 0/1 balance) is not enough: the subarray has to balance two independent differences.',
        'Use the state $(c₁ − c₀, c₂ − c₀)$: a subarray is balanced exactly when the state is the same at both ends. Store the first index of each state.',
      ],
      bruteForce: {
        idea: 'Every start, running counts to every end.',
        code: `def longest_012(nums):
    n, best = len(nums), 0
    for i in range(n):
        c = [0, 0, 0]
        for j in range(i, n):
            c[nums[j]] += 1
            if c[0] == c[1] == c[2]:
                best = max(best, j - i + 1)
    return best`,
        time: '$O(n²)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'First index of each prefix state $(c₁ − c₀, c₂ − c₀)$.',
        code: `def longest_012(nums):
    first = {(0, 0): 0}                # state of the empty prefix
    c = [0, 0, 0]
    best = 0
    for j, x in enumerate(nums, start=1):
        c[x] += 1
        state = (c[1] - c[0], c[2] - c[0])
        if state in first:
            best = max(best, j - first[state])
        else:
            first[state] = j
    return best`,
        time: '$O(n)$ expected', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**State equality ⇔ balanced.** Let $Pⱼ = (c₀, c₁, c₂)$ after $j$ items and $Sⱼ = (c₁ − c₀, c₂ − c₀)$. The subarray of items $i + 1 … j$ contains $dᵥ = cᵥ(j) − cᵥ(i)$ copies of $v$. If it is balanced, $d₀ = d₁ = d₂$, so $c₁ − c₀$ and $c₂ − c₀$ change by $d₁ − d₀ = 0$ and $d₂ − d₀ = 0$: $Sᵢ = Sⱼ$. Conversely, $Sᵢ = Sⱼ$ means $d₁ − d₀ = 0$ and $d₂ − d₀ = 0$, so $d₀ = d₁ = d₂$: balanced. A single difference would not do: $c₁ − c₀$ alone ignores the 2s, and the sum $c₀ + c₁ + c₂$ is just the length.' },
        { t: 'p', text: '**Longest.** For each end $j$, the balanced subarrays ending at $j$ start after exactly the prefixes $i$ with $Sᵢ = Sⱼ$, and the longest uses the smallest such $i$, which is the stored first index (seeded with the empty prefix at 0). Taking the maximum over all $j$ gives the answer. **Cost:** one tuple, one lookup and at most one insert per item: $O(n)$ expected; at most $n + 1$ states are stored.' },
      ],
      tests: [
        { input: 'longest_012([0, 1, 0, 2, 0, 1, 0])', expected: '3' },
        { input: 'longest_012([0, 1, 2, 2, 1, 0])', expected: '6' },
        { input: 'longest_012([0, 0, 1, 1])', expected: '0' },
        { input: 'longest_012([2, 1, 0, 0, 1, 2])', expected: '6' },
        { input: 'longest_012([2, 1, 0, 0, 0, 1, 2])', expected: '3' },
        { input: 'longest_012([1])', expected: '0' },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      '**A hash map replaces a search with a lookup.** Ask which question the inner loop answers: seen before (set), how many (Counter), partner here (complement), which group (canonical key), one-to-one (two maps), first time in this state (state → index).',
      '**Frequency maps:** `Counter(iterable)` is fastest in Python (0.055 s for $10⁶$ items vs 0.134 s with a `defaultdict` loop). Equal counters = same multiset. Missing keys read as 0; zero counts stay as keys.',
      '**Complement lookup:** look up `target − x` **before** inserting `x`. Invariant: the map holds exactly the earlier items, so each pair $i < j$ is examined once, at $j$, and nothing pairs with itself. Store counts to count pairs with duplicates.',
      '**Meet in the middle:** split choices into two equal halves, hash one, probe with the other: 4Sum count in $O(n²)$ instead of $O(n⁴)$.',
      '**Canonical keys:** same group ⇔ same key, both directions. Letter sums, letter sets and float slopes fail; sorted letters, count tuples and gcd-reduced directions work. Keys must be hashable (tuples).',
      '**One-to-one** needs two maps (or equal first-occurrence patterns): `"ab"` → `"aa"` passes one map.',
      '**First index of a prefix state** (balance, count differences) finds the longest balanced subarray: equal states at $i$ and $j$ bracket a balanced stretch. Seed the empty prefix.',
      '**Limits:** expected $O(1)$ only; about 40+ bytes per entry; no order (closest, at most, sorted). Sorting plus two pointers is the $O(1)$-space, order-aware alternative.',
    ],
    complexity: [
      { operation: 'count / membership / complement', average: '$O(n)$ expected', space: '$O(n)$', why: 'One $O(1)$ expected map operation per item.' },
      { operation: 'meet in the middle (4 lists)', average: '$O(n²)$', space: '$O(n²)$', why: '$n²$ inserts, $n²$ lookups.' },
      { operation: 'grouping, total length $N$', average: '$O(N)$ with count keys', space: '$O(N)$', why: 'One key per item.' },
      { operation: 'first index of a state', average: '$O(n)$', space: '$O(n)$', why: 'One lookup per prefix.' },
    ],
    templates: [
      { id: 'tpl-complement', title: 'Count pairs by complement', code: `from collections import Counter

def count_pairs(nums, target):
    seen, pairs = Counter(), 0
    for x in nums:
        pairs += seen[target - x]      # look up first
        seen[x] += 1                   # insert second
    return pairs` },
      { id: 'tpl-group', title: 'Group by canonical key', code: `from collections import defaultdict

def group_by(items, key):
    groups = defaultdict(list)
    for x in items:
        groups[key(x)].append(x)       # key(x) == key(y) iff same group
    return list(groups.values())` },
      { id: 'tpl-first-state', title: 'Longest stretch between equal prefix states', code: `def longest_equal_states(items, step, start_state):
    first = {start_state: 0}           # the empty prefix
    state, best = start_state, 0
    for j, x in enumerate(items, start=1):
        state = step(state, x)
        if state in first:
            best = max(best, j - first[state])
        else:
            first[state] = j
    return best` },
    ],
  },

  flashcards: [
    { id: 'fc-six', front: 'Six questions a hash map answers?', back: 'Seen before? How many? Partner here? Which group? One-to-one? First time in this state?' },
    { id: 'fc-order', front: 'Complement lookup: which comes first, lookup or insert?', back: 'Lookup. The map then holds only earlier items: each pair once, no self-pairs.' },
    { id: 'fc-dupes', front: 'Count pairs with sum t, duplicates allowed?', back: 'Counter of earlier values; add `seen[t − x]`, then `seen[x] += 1`. $O(n)$.' },
    { id: 'fc-4sum', front: '4Sum count in O(n²)?', back: 'Counter of all $a + b$; sum `half[−(c + d)]` over all $c, d$. Meet in the middle.' },
    { id: 'fc-canonical', front: 'What makes a grouping key canonical?', back: 'Same group ⇔ same key. No false merges, no false splits.' },
    { id: 'fc-bad-keys', front: 'Name three keys that are not canonical.', back: 'Letter sum for anagrams (`ad`/`bc`), letter set (`aab`/`abb`), float slope (precision).' },
    { id: 'fc-slope', front: 'Canonical direction from p to q?', back: '$(dx, dy)$ divided by gcd, sign fixed so `dx > 0` or (`dx == 0` and `dy > 0`).' },
    { id: 'fc-bijection', front: 'Why two maps for isomorphic strings?', back: 'One map checks a function; the reverse map checks one-to-one (`ab` → `aa` fails).' },
    { id: 'fc-balance', front: 'Longest subarray with equal 0s and 1s?', back: 'Balance (+1/−1) prefix; first index of each balance, seeded `{0: 0}`; max $j − first[b]$.' },
    { id: 'fc-counter-traps', front: 'Two Counter / defaultdict traps?', back: 'Reading a missing key in `defaultdict` inserts it; zero counts stay as keys in `Counter`.' },
    { id: 'fc-k0', front: 'Distinct pairs with difference 0?', back: 'Values with frequency ≥ 2; `x + 0 in freq` would count every value.' },
  ],
};
