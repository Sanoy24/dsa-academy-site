// Chapter 27 · Tries. Data only (schema v1): no functions in the exported data, no markup.

// A trie drawn as a tree. Node ids are 'r' (root) and 'n:' + prefix; labels are the edge
// character. By default the ringed (highlighted) nodes are the word ends; pass `ring` to
// ring a set of prefixes instead (a search path, a pruned branch).
const T = (words, ring) => {
  const byPrefix = new Map([['', { id: 'r', label: '·' }]]);
  const ends = new Set(words);
  for (const w of [...words].sort()) {
    for (let i = 1; i <= w.length; i++) {
      const p = w.slice(0, i);
      if (byPrefix.has(p)) continue;
      const parent = byPrefix.get(w.slice(0, i - 1));
      const node = { id: 'n:' + p, label: w[i - 1] };
      byPrefix.set(p, node);
      (parent.children ??= []).push(node.id);
    }
  }
  const marks = ring ?? [...ends];
  return { kind: 'tree', root: 'r', nodes: [...byPrefix.values()], highlight: marks.map((p) => (p === '' ? 'r' : 'n:' + p)) };
};

const WORDS = ['car', 'card', 'care', 'cat', 'do', 'dog'];   // the running example

export default {
  schemaVersion: 1,
  id: 'tries',

  // A — objectives
  objectives: [
    'Explain what a trie stores, why every node stands for a prefix, and why a node needs an end-of-word flag as well as children.',
    'Implement insert, search and prefix search in $O(L)$ for a word of length $L$, independent of how many words are stored.',
    'Extend a trie with prefix counts, autocomplete in lexicographic order, longest-prefix matching and deletion with pruning.',
    'Bound a trie\'s size (at most one node per stored character, plus the root), compare dict children with 26-slot arrays, and measure the memory cost against a hash set.',
    'Decide between a trie, a hash set and a sorted list with `bisect` for a given mix of queries, and say why.',
    'Recognise trie problems (prefix queries, wildcards, many words searched at once on a grid) and solve them, including Word Search II.',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'trees': 'You need rooted trees (one parent per node, paths from the root), depth and height, and recursion over children. A trie is a rooted tree whose nodes can have many children.',
    'hash-tables': 'You need dict operations in $O(1)$ on average, `get` with a default, and the fact that hashing a string of length $L$ costs $O(L)$. Each trie node stores its children in a dict.',
    'strings': 'You need lexicographic comparison by code point, why slicing copies characters, and building strings from a list of parts with `"".join`.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'Type "ca" into a search box and suggestions appear: *car*, *card*, *care*, *cat*. Type one more letter, "car", and the list shrinks to *car*, *card*, *care*. Each keystroke narrows the set of candidates to the words that **start with** what you have typed so far. A phone keypad, a spell checker and a router choosing where to send a packet all answer the same kind of question: which stored keys begin with this prefix, or which stored key is the longest prefix of this input?' },
    { t: 'p', text: 'A hash set answers "is this exact word stored?" in $O(L)$ time, but it has no idea which words start with "ca": it would have to look at every word. A **trie** (from re*trie*val, usually pronounced "try") is a tree built for prefixes. Each edge is labelled with one character, so every path from the root spells a prefix, and all words sharing a prefix share the path for it. Walking down "c", then "a", lands on the one node below which every word starting with "ca" lives.' },
    { t: 'figure', diagram: T(WORDS), caption: 'The trie of *car, card, care, cat, do, dog*. Each node is reached by one character from its parent; the ringed nodes end a word. "car", "card" and "care" share the path c → a → r.' },
    { t: 'predict', prompt: 'Insert the words *tea, ten, to, inn, in, i* into an empty trie. How many nodes does the trie have, counting the root?', accept: ['9'], numeric: true, placeholder: 'a number', explain: '**9.** One node per distinct non-empty prefix, plus the root: t, te, tea, ten, to, i, in, inn, and the root. The words "i" and "in" add **no** nodes, because "inn" already created their paths; they only mark existing nodes as word ends. That is why a node needs an end-of-word flag.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'why', title: 'The problem: prefix queries', label: 'essential',
      blocks: [
        { t: 'p', text: 'Suppose we store a dictionary of $N$ words with $S$ characters in total, and we need to answer, many times: is `w` a word? Does any word start with `p`? How many words start with `p`? Which words start with `p`, in alphabetical order? Which stored word is the longest prefix of `s`?' },
        { t: 'table', head: ['Structure', 'Is `w` a word?', 'Count words starting with `p`', 'List words starting with `p`'], rows: [
          ['hash set', '$O(L)$ average', '$O(S)$: test every word', '$O(S)$ plus sorting the matches'],
          ['sorted list + `bisect`', '$O(L log N)$', '$O(L log N)$: two binary searches', '$O(L log N + k)$ for $k$ matches, already sorted'],
          ['**trie**', '$O(L)$', '$O(L)$ with a count per node', '$O(L + $ size of the matching subtree$)$'],
        ], caption: '$L$ is the length of the query. A hash set has no notion of "starts with"; a sorted list keeps all words with a common prefix next to each other.' },
        { t: 'p', text: 'The trie\'s costs depend on the length of the query, **not on $N$**. A dictionary of a million words answers "starts with `ca`?" in two steps. That is the trie\'s defining property, and the reason it appears in autocomplete, spell checking and routing tables.' },
        { t: 'note', text: 'The sorted list is a strong competitor that many people forget. It is the right answer for a fixed word list with only prefix-range queries; the trie wins when words keep arriving, or when an algorithm walks the trie one character at a time.' },
      ],
    },
    {
      id: 'structure', title: 'Nodes, edges and the end-of-word flag', label: 'essential',
      blocks: [
        { t: 'p', text: 'A trie is a rooted tree. Each node stores two things:' },
        { t: 'list', items: [
          '**children**: a map from a character to the child node reached by that character. In Python, a `dict`. A node has at most one child per character, so the paths below a node are distinct.',
          '**is_end**: whether a stored word ends at this node.',
        ] },
        { t: 'p', text: 'The root stands for the empty string. A node at depth $d$ stands for the $d$-character string spelled by the edges on its path from the root; nodes do not need to store that string, because the path determines it. A word is stored exactly when its path exists **and** its last node has `is_end = True`.' },
        { t: 'callout', tone: 'counterexample', title: 'Why "the path exists" is not enough', blocks: [
          { t: 'p', text: 'After inserting only "card", the path c → a → r exists, but "car" was never inserted. Without the flag, `search("car")` would wrongly return `True`. Conversely, after inserting "car" and "card", the node for "car" has a child, so "is a leaf" is not a test for "is a word" either. The flag is the only correct test.' },
        ] },
        { t: 'list', items: [
          '**Size.** Every node except the root is created by one character of one inserted word, and at most one node per character, so a trie of words with $S$ characters in total has **at most $S + 1$ nodes**. Shared prefixes make it fewer: in the running example $S = 18$ but there are 10 nodes.',
          '**Height** is the length of the longest word.',
          '**Order.** The children of a node are not ordered by the structure itself. If you need words in alphabetical order, visit each node\'s children in sorted order (or store them in a 26-slot array, which is sorted by construction).',
        ] },
      ],
    },
    {
      id: 'operations', title: 'Insert, search and prefix search', label: 'essential',
      blocks: [
        { t: 'p', text: '**Insert `w`.** Start at the root. For each character, follow the child for it, creating the child if it is missing. At the last node, set `is_end = True`. Inserting a word that is already present changes nothing.' },
        { t: 'p', text: '**Walk `s`.** Start at the root and follow the child for each character; if a child is missing, stop and report "no node". Both queries are one walk:' },
        { t: 'list', items: [
          '`search(w)`: walk `w`; the answer is "the walk succeeded and the final node has `is_end`".',
          '`starts_with(p)`: walk `p`; the answer is "the walk succeeded". Every node lies on the path of some inserted word (nodes are only created by insertions, and deletion removes unused ones), so reaching a node proves that a word with that prefix exists.',
        ] },
        { t: 'figure', diagram: T(WORDS, ['c', 'ca']), caption: 'Walking "ca" (ringed path) reaches a node with `is_end = False`: `search("ca")` is `False`, `starts_with("ca")` is `True`. Walking "cart" fails at the fourth character: there is no "t" below "car".' },
        { t: 'p', text: '**Cost.** Each character costs one dict lookup or insertion, $O(1)$ on average, so all three operations are $O(L)$ for a word of length $L$, whatever the number of stored words. Compare a hash set: looking up `w` is also $O(L)$, because hashing a string reads every character. A trie is not faster than a set for exact lookups; it is faster for everything involving prefixes.' },
      ],
    },
    {
      id: 'more-ops', title: 'Counts, autocomplete, longest prefix and deletion', label: 'essential',
      blocks: [
        { t: 'p', text: '**Counting words with a prefix.** Give every node a counter `count`: the number of stored words whose path passes through it. Insertion of a **new** word adds 1 to the counter of every node on its path. Then "how many words start with `p`?" is the counter of the node reached by `p`, in $O(|p|)$. (If the same word can be inserted twice and should count twice, also keep a per-node `end_count` instead of a boolean flag; that is the mastery challenge.)' },
        { t: 'p', text: '**Autocomplete.** Walk to the node of the prefix, then do a depth-first traversal of its subtree, extending a path of characters, and output the path whenever a node has `is_end`. Visiting children in sorted order and outputting a node **before** its descendants gives lexicographic order, because a word comes before all of its extensions ("car" < "card"). The cost is $O(|p|)$ to reach the node plus the size of the subtree visited; with a limit of $k$ results, the traversal can stop early.' },
        { t: 'p', text: '**Longest stored prefix of `s`.** Walk `s` as far as the trie allows and remember the last position where a node had `is_end`. This is how routers pick a route: among all stored network prefixes that match an address, the most specific (longest) one wins. One walk, $O(|s|)$.' },
        { t: 'p', text: '**Deletion.** To delete `w`, walk it; if it is not stored, do nothing. Otherwise clear `is_end` on its last node. That alone is correct, but it leaves nodes that no longer lie on any word\'s path, which would make `starts_with` lie. So **prune**: walking back up from the last node, remove a node from its parent while it has no children and is not the end of another word. Stop at the first node that is still needed.' },
        { t: 'callout', tone: 'proof', title: 'Why pruning keeps starts_with correct', blocks: [
          { t: 'p', text: '**Invariant:** every node other than the root has a word end in its subtree (itself or a descendant). Insertion keeps it: the new word\'s end is in the subtree of every node on its path. Deletion breaks it only for the nodes on the deleted word\'s path whose subtree contained no other word end. Such a node has no word end in its own subtree, so in particular none of its children\'s subtrees contains one; by the invariant for those children, it has no children left once we prune from the bottom up. So these are exactly the nodes removed by the pruning loop, which goes bottom-up and stops at the first node that has a child or is a word end (every node above it then has a word end below). With the invariant, reaching the node for `p` means some stored word starts with `p`. ∎' },
        ] },
      ],
    },
    {
      id: 'memory', title: 'Memory, dict or array children, and when not to use a trie', label: 'essential',
      blocks: [
        { t: 'p', text: 'Tries trade memory for speed, and in Python the trade is steep. Each node is an object plus a dict of children. **Measured** (CPython 3.13, 99,770 distinct random lowercase words of length 4–10, 699,175 characters): the trie had 407,791 nodes. With dict children (and `__slots__`), it used **87 MB**, about 214 bytes per node; with 26-slot list children, **127 MB**, about 312 bytes per node. The same words in a `set` used about 4 MB for the table plus 6 MB for the strings: **about 10 MB in total.** The trie was nearly nine times larger.' },
        { t: 'p', text: 'Random words share prefixes only near the root, so this is close to the worst case (0.58 nodes per character). Real vocabularies share many more prefixes ("inter-", "un-", "re-"), so they need fewer nodes per character. Still, a node is far larger than the one character it stands for.' },
        { t: 'table', head: ['Children as', 'Child lookup', 'Memory per node', 'Order'], rows: [
          ['`dict`', '$O(1)$ average', 'proportional to the number of children', 'insertion order; sort to list alphabetically'],
          ['array of 26 (`[None] * 26`)', '$O(1)$ worst case, index `ord(ch) - 97`', '26 slots even if empty', 'alphabetical by construction'],
          ['dict of dicts (no node class)', '$O(1)$ average', 'one dict per node; mark ends with a special key', 'insertion order'],
        ], caption: 'Arrays are the textbook choice for a fixed small alphabet in C or Java; in Python, dicts are usually smaller and work for any alphabet.' },
        { t: 'p', text: '**Speed, measured** on the same words: 1,000 "how many words start with `p`?" queries for 3-letter prefixes took **1.8 ms** with a counting trie, **4.3 ms** with two `bisect` calls on a sorted list, and **14.8 s** by scanning every word with `startswith`. Building was the other way round: inserting all the words into the trie took 1.95 s, while `sorted` took 0.12 s.' },
        { t: 'list', items: [
          '**Use a trie** when queries are about prefixes and words keep arriving; when an algorithm extends a prefix one character at a time and must know at once whether any word continues it (grid word search, wildcards, word breaking); for longest-prefix matching; and when per-node data (counts, top suggestions) must be attached to prefixes.',
          '**Use a hash set** when you only need exact membership. It is smaller, simpler and just as fast.',
          '**Use a sorted list with `bisect`** when the word list is fixed and the queries are prefix counts or ranges: all words starting with `p` form one contiguous block, found with two binary searches.',
        ] },
      ],
    },
    {
      id: 'variants', title: 'Compressed tries, binary tries and other relatives', label: 'advanced',
      blocks: [
        { t: 'list', items: [
          '**Compressed trie (radix tree, Patricia trie).** Chains of nodes with one child and no word end are merged into a single edge labelled with a string. Every remaining node is a word end or has at least two children, which bounds the node count by about $2N$ for $N$ words instead of $S + 1$. Used in routing tables and in many key-value stores.',
          '**Ternary search tree.** Each node holds one character and three children: less, equal, greater. It is a BST over characters at each level, so it uses constant memory per node regardless of the alphabet, at the cost of $O(log σ)$ steps per character for an alphabet of size $σ$.',
          '**Binary (bitwise) trie.** Store integers as fixed-length bit strings, most significant bit first; each node has two children, 0 and 1. "The stored number with the largest XOR against $x$" becomes a greedy walk that prefers the opposite bit at each level: $O(B)$ for $B$-bit numbers ([Bit Manipulation](#bit-manipulation)).',
          '**Suffix trie.** Inserting all suffixes of a text lets you test "is $p$ a substring?" in $O(|p|)$, but has $O(n²)$ nodes. Suffix trees and suffix arrays get the same power in linear space ([Suffix Arrays and Manacher\'s Algorithm](#advanced-strings)).',
          '**Aho-Corasick.** A trie of many patterns plus "failure links" (the KMP idea, [KMP and the Z-Algorithm](#kmp-and-z)) finds every occurrence of every pattern in one pass over a text. It powers tools like `fgrep` with many patterns and virus scanners.',
        ] },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { diagram: T(WORDS), caption: 'The running example: *car, card, care, cat, do, dog*. Ringed nodes end a word. 10 nodes for 18 characters, because shared prefixes are stored once.' },
    { diagram: T(['tea', 'ten', 'to', 'inn', 'in', 'i']), caption: 'The intro\'s question: *tea, ten, to, inn, in, i* give 9 nodes. "i" and "in" are ringed on the path of "inn" without adding nodes.' },
    { diagram: T(['care', 'car', 'do']), caption: 'After deleting "card", "cat" and "dog" from the running example: their private nodes (d, t, g) were pruned, and pruning stopped at r and o because "car" and "do" still end there.' },
  ],

  // F — code
  code: [
    {
      id: 'trie', title: 'A trie: insert, search, starts_with',
      code: `class TrieNode:
    __slots__ = ("children", "is_end")

    def __init__(self):
        self.children = {}        # char -> TrieNode
        self.is_end = False       # does a stored word end here?

class Trie:
    def __init__(self):
        self.root = TrieNode()    # stands for the empty string

    def insert(self, word):
        node = self.root
        for ch in word:
            if ch not in node.children:
                node.children[ch] = TrieNode()
            node = node.children[ch]
        node.is_end = True

    def _walk(self, s):
        """The node reached by spelling s from the root, or None."""
        node = self.root
        for ch in s:
            node = node.children.get(ch)
            if node is None:
                return None
        return node

    def search(self, word):
        node = self._walk(word)
        return node is not None and node.is_end

    def starts_with(self, prefix):
        return self._walk(prefix) is not None

t = Trie()
for w in ["car", "card", "care", "cat", "do", "dog"]:
    t.insert(w)
print(t.search("car"), t.search("ca"), t.starts_with("ca"))   # True False True
print(t.search("cart"), t.starts_with(""), t.search(""))      # False True False`,
      walkthrough: [
        { lines: [1, 6], text: 'A node holds a dict from character to child and the end-of-word flag. `__slots__` stops Python from giving every node its own attribute dict, which saves memory when there are hundreds of thousands of nodes.' },
        { lines: [8, 10], text: 'The root is an ordinary node that stands for the empty string. It is never removed.' },
        { lines: [12, 18], text: '**Insert:** follow the child for each character, creating it when missing, then mark the last node. Inserting the same word twice only sets the flag again.' },
        { lines: [20, 27], text: '**Walk:** one dict lookup per character. `get` returns `None` for a missing child; using `setdefault` or `children[ch] = …` here would create nodes during a search and corrupt the trie.' },
        { lines: [29, 34], text: '`search` needs the walk to succeed **and** the flag; `starts_with` only needs the walk to succeed. Both are $O(L)$.' },
        { lines: [36, 40], text: '"ca" is a prefix but not a word; "cart" falls off the trie at "t". The empty prefix reaches the root, so it is a prefix of everything; the empty word was never inserted, so `search("")` is `False`.' },
      ],
      tests: [
        { input: '[t.search(w) for w in ["car", "card", "care", "cat", "do", "dog"]]', expected: '[True, True, True, True, True, True]' },
        { input: '[t.search(w) for w in ["c", "ca", "d", "cards", "dot"]]', expected: '[False, False, False, False, False]' },
        { input: '[t.starts_with(p) for p in ["c", "car", "card", "x", "doge"]]', expected: '[True, True, True, False, False]' },
        { input: '(lambda u: (u.insert(""), u.search(""), u.starts_with("a"))[1:])(Trie())', expected: '(True, False)' },
      ],
    },
    {
      id: 'autocomplete', title: 'Autocomplete and longest stored prefix',
      code: `class TrieNode:
    __slots__ = ("children", "is_end")

    def __init__(self):
        self.children = {}
        self.is_end = False

def build(words):
    root = TrieNode()
    for w in words:
        node = root
        for ch in w:
            if ch not in node.children:
                node.children[ch] = TrieNode()
            node = node.children[ch]
        node.is_end = True
    return root

def complete(root, prefix, limit=None):
    """Stored words starting with prefix, in lexicographic order."""
    node = root
    for ch in prefix:
        node = node.children.get(ch)
        if node is None:
            return []
    out, path = [], list(prefix)

    def dfs(node):
        if limit is not None and len(out) == limit:
            return
        if node.is_end:
            out.append("".join(path))
        for ch in sorted(node.children):
            path.append(ch)
            dfs(node.children[ch])
            path.pop()

    dfs(node)
    return out

def longest_prefix_of(root, s):
    """The longest stored word that is a prefix of s, or None."""
    node, best = root, (0 if root.is_end else -1)
    for i, ch in enumerate(s):
        node = node.children.get(ch)
        if node is None:
            break
        if node.is_end:
            best = i + 1
    return s[:best] if best >= 0 else None

root = build(["car", "card", "care", "cat", "do", "dog"])
print(complete(root, "car"))        # ['car', 'card', 'care']
print(complete(root, "", 3))        # ['car', 'card', 'care']
print(longest_prefix_of(root, "cards"), longest_prefix_of(root, "cab"))   # card None`,
      walkthrough: [
        { lines: [8, 17], text: '`build` inserts every word, exactly like `Trie.insert` in listing 1.' },
        { lines: [19, 26], text: 'Walk to the node of the prefix. If the walk falls off the trie, no word has this prefix. `path` holds the characters of the current node\'s string, starting with the prefix itself.' },
        { lines: [28, 36], text: 'Depth-first traversal. A node is reported **before** its children, and children are visited in sorted order, so the output is lexicographic: "car" before "card", "card" before "care". `path.append` / `path.pop` keeps one list instead of building a new string per node; `"".join(path)` is paid only for actual words.' },
        { lines: [29, 30], text: 'With a limit, stop as soon as enough words were found. Each remaining call returns at once, so the work is proportional to the part of the subtree visited before the limit was reached, plus the path back up.' },
        { lines: [41, 50], text: 'Walk `s` as far as possible, remembering the last position where a word ended. `best = 0` means the empty word is stored; `-1` means no stored word is a prefix.' },
        { lines: [52, 55], text: 'From the root with limit 3 we get the three smallest words. "cards" has the stored prefixes "car" and "card"; the longer wins. "cab" leaves the trie after "ca" without passing a word end.' },
      ],
      tests: [
        { input: 'complete(root, "ca")', expected: "['car', 'card', 'care', 'cat']" },
        { input: 'complete(root, "d")', expected: "['do', 'dog']" },
        { input: 'complete(root, "x")', expected: '[]' },
        { input: 'complete(root, "card")', expected: "['card']" },
        { input: 'complete(root, "", 0)', expected: '[]' },
        { input: 'longest_prefix_of(root, "dogma")', expected: "'dog'" },
        { input: 'longest_prefix_of(root, "")', expected: 'None' },
      ],
    },
    {
      id: 'delete', title: 'Deleting a word, with pruning',
      code: `class TrieNode:
    __slots__ = ("children", "is_end")

    def __init__(self):
        self.children = {}
        self.is_end = False

def insert(root, word):
    node = root
    for ch in word:
        if ch not in node.children:
            node.children[ch] = TrieNode()
        node = node.children[ch]
    node.is_end = True

def delete(root, word):
    """Remove word if stored; prune nodes no word needs. True if removed."""
    path = []                              # (parent, char) along the word
    node = root
    for ch in word:
        child = node.children.get(ch)
        if child is None:
            return False                   # not stored
        path.append((node, ch))
        node = child
    if not node.is_end:
        return False                       # only a prefix of other words
    node.is_end = False
    for parent, ch in reversed(path):      # bottom-up
        child = parent.children[ch]
        if child.is_end or child.children:
            break                          # still on another word's path
        del parent.children[ch]
    return True

def count_nodes(node):
    return 1 + sum(count_nodes(c) for c in node.children.values())

root = TrieNode()
for w in ["car", "card", "care", "cat", "do", "dog"]:
    insert(root, w)
print(count_nodes(root))                   # 10
print(delete(root, "car"), count_nodes(root))   # True 10: only unmarked
print(delete(root, "card"), count_nodes(root))  # True 9: d pruned
print(delete(root, "ca"), delete(root, "cart")) # False False`,
      walkthrough: [
        { lines: [16, 25], text: 'Walk the word, recording each (parent, character) pair: that is the route back up, since nodes have no parent pointers. A missing child means the word is not stored.' },
        { lines: [26, 28], text: 'Reaching a node without the flag means `word` is only a prefix of stored words (like "ca"). Otherwise clear the flag: from now on `search(word)` is `False`.' },
        { lines: [29, 34], text: '**Prune** from the bottom: remove the child while it is not a word end and has no children. The first node that is still needed stops the loop; everything above it is needed too, because its subtree contains that node\'s word.' },
        { lines: [36, 37], text: 'Counts nodes recursively, including the root.' },
        { lines: [42, 45], text: 'Deleting "car" only clears a flag, because "card" and "care" pass through its node. Deleting "card" removes its private node "d". "ca" is not a stored word, and "cart" is not even a path.' },
      ],
      tests: [
        { input: '(lambda r: ([insert(r, w) for w in ["a", "ab", "abc"]], delete(r, "abc"), count_nodes(r))[1:])(TrieNode())', expected: '(True, 3)' },
        { input: '(lambda r: ([insert(r, w) for w in ["a", "ab", "abc"]], delete(r, "a"), count_nodes(r))[1:])(TrieNode())', expected: '(True, 4)' },
        { input: '(lambda r: (insert(r, "xyz"), delete(r, "xyz"), count_nodes(r))[1:])(TrieNode())', expected: '(True, 1)' },
        { input: '(lambda r: (insert(r, "xyz"), delete(r, "xyz"), delete(r, "xyz"))[1:])(TrieNode())', expected: '(True, False)' },
        { input: '(lambda r: ([insert(r, w) for w in ["do", "dog"]], delete(r, "dog"), delete(r, "do"), count_nodes(r))[1:])(TrieNode())', expected: '(True, True, 1)' },
      ],
    },
    {
      id: 'memory', title: 'Dict children versus 26-slot arrays: measuring memory [Advanced]',
      code: `import random
import tracemalloc

class DictNode:
    __slots__ = ("children", "is_end")
    def __init__(self):
        self.children = {}
        self.is_end = False

class ArrayNode:
    __slots__ = ("children", "is_end")
    def __init__(self):
        self.children = [None] * 26
        self.is_end = False

def insert_dict(root, w):
    node = root
    for ch in w:
        if ch not in node.children:
            node.children[ch] = DictNode()
        node = node.children[ch]
    node.is_end = True

def insert_array(root, w):
    node = root
    for ch in w:
        i = ord(ch) - ord("a")
        if node.children[i] is None:
            node.children[i] = ArrayNode()
        node = node.children[i]
    node.is_end = True

def megabytes(make):
    tracemalloc.start()
    kept = make()                          # keep it alive while measuring
    size = tracemalloc.get_traced_memory()[0]
    tracemalloc.stop()
    return round(size / 1e6, 1)

def trie_of(node_class, insert, words):
    root = node_class()
    for w in words:
        insert(root, w)
    return root

random.seed(1)
letters = "abcdefghijklmnopqrstuvwxyz"
words = ["".join(random.choice(letters) for _ in range(random.randint(4, 10)))
         for _ in range(20000)]
d = megabytes(lambda: trie_of(DictNode, insert_dict, words))
a = megabytes(lambda: trie_of(ArrayNode, insert_array, words))
s = megabytes(lambda: set(words))
print(d, a, s)       # 19.2 28.8 2.1 (MB): dict trie, array trie, set table`,
      walkthrough: [
        { lines: [4, 14], text: 'Two node layouts. The array version reserves 26 references per node even when almost all are `None`: 26 × 8 bytes plus the list header.' },
        { lines: [16, 31], text: 'The same insertion, keyed by character or by index `ord(ch) - ord("a")`. The array version only works for lowercase letters; the dict version works for any characters.' },
        { lines: [33, 38], text: '`tracemalloc` counts the bytes allocated while `make()` runs and are still alive. The result must stay referenced (`kept`) until the size is read.' },
        { lines: [46, 53], text: 'For 20,000 random words (measured: 19.2 MB, 28.8 MB and 2.1 MB) the array trie is about 1.5 times the dict trie, and both are many times the set. (The strings exist before the set is built, so `s` is only the table; add their size for a fair total.)' },
      ],
      tests: [
        { input: 's < d < a', expected: 'True' },
        { input: '1.2 < a / d < 1.8', expected: 'True' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'insert a word of length $L$', best: '$O(L)$', average: '$O(L)$', worst: '$O(L)$', space: '$O(L)$ new nodes at most', why: 'One child lookup or creation per character; dict operations are $O(1)$ on average (array children make it $O(1)$ worst case). Characters already on the path add no nodes.' },
      { operation: '`search(w)` / `starts_with(p)`', best: '$O(1)$ (first character missing)', worst: '$O(L)$', space: '$O(1)$', why: 'One lookup per character until the walk ends or falls off. Independent of the number of stored words $N$.' },
      { operation: 'count words with prefix $p$', worst: '$O(|p|)$', space: '$O(1)$ extra per node', why: 'Walk $p$ and read the node\'s counter. Each insert of a new word adds 1 to $L$ counters, so inserts stay $O(L)$.' },
      { operation: 'list words with prefix $p$', worst: '$O(|p| + M log σ)$', space: '$O(h)$ recursion', why: '$M$ is the number of nodes in the prefix\'s subtree, $σ$ the alphabet size: every node is visited once and its children are sorted. With array children there is no sorting: $O(|p| + σM)$ slot checks. Stopping after $k$ results visits only part of the subtree.' },
      { operation: 'longest stored prefix of $s$', worst: '$O(|s|)$', space: '$O(1)$', why: 'One walk, remembering the last word end.' },
      { operation: 'delete a word of length $L$', worst: '$O(L)$', space: '$O(L)$ for the path', why: 'One walk down to clear the flag, one walk back up to prune.' },
      { operation: 'build from words with $S$ characters', worst: '$O(S)$', space: '$O(S)$ nodes, at most $S + 1$', why: 'Each character creates at most one node. Measured 1.95 s for 700,000 characters in CPython, against 0.12 s to sort the same words.' },
      { operation: 'wildcard search (`.` matches any letter)', worst: '$O(min(S, σ^L))$', space: '$O(L)$ recursion', why: 'Each `.` branches into every child, so a pattern of $L$ dots may visit every node down to depth $L$, but never more than the whole trie.' },
    ],
    notes: [
      { t: 'p', text: '**Theory against practice.** The trie\'s $O(L)$ bounds beat a sorted list\'s $O(L log N)$, and the measured prefix counts agree (1.8 ms against 4.3 ms per 1,000 queries). But in Python each node is a few hundred bytes and building is pure-Python code, so a trie of a large dictionary can use ten times the memory of a set and take ten times longer to build than a sort. Choose it for the operations it makes cheap, not by default.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Building a trie and counting its nodes', level: 'beginner',
      problem: [{ t: 'p', text: 'Insert *car, card, care, cat, do, dog* in that order. Which inserts create nodes, and how many nodes are there at the end?' }],
      steps: [
        { text: '**"car"**: the root has no child "c", so create c, then a, then r, and mark r. 3 new nodes (4 with the root).', state: T(['car']) },
        { text: '**"card"**: c, a, r exist; create d and mark it. 1 new node. **"care"**: c, a, r exist; create e. 1 new node. **"cat"**: c, a exist; create t. 1 new node.' },
        { text: '**"do"**: the root has no "d": create d and o, mark o. 2 new nodes. **"dog"**: d, o exist; create g. 1 new node.' },
        { text: '**Total:** 1 (root) + 3 + 1 + 1 + 1 + 2 + 1 = **10 nodes**, for 18 characters. Each node is one distinct non-empty prefix: c, ca, car, card, care, cat, d, do, dog, plus the root.', state: T(WORDS) },
      ],
      takeaway: 'Nodes = 1 + the number of distinct non-empty prefixes of the stored words, never more than 1 + the total number of characters.',
    },
    {
      title: 'search versus starts_with', level: 'easy',
      problem: [{ t: 'p', text: 'In the trie of the running example, evaluate `search("ca")`, `starts_with("ca")`, `search("car")`, `search("cart")` and `starts_with("do")`.' }],
      steps: [
        { text: '**Walk "ca":** root → c → a. The walk succeeds and ends at the node for "ca", whose flag is `False`. So `search("ca")` is `False` and `starts_with("ca")` is `True`.', state: T(WORDS, ['c', 'ca']) },
        { text: '**Walk "car":** one more step to r, which is marked: `search("car")` is `True`. It is also a prefix of "card" and "care"; the flag and the children are independent.' },
        { text: '**Walk "cart":** after r, the node has children d and e but no t: the walk returns `None`, so `search("cart")` is `False` (and so would be `starts_with("cart")`).' },
        { text: '**Walk "do":** root → d → o, which exists: `starts_with("do")` is `True`. It happens to be a word too, which `starts_with` does not care about.' },
      ],
      takeaway: 'Both queries are the same walk. `search` adds one check at the end: the flag.',
    },
    {
      title: 'Deleting with pruning', level: 'medium',
      problem: [{ t: 'p', text: 'Starting from the running example, delete "card", then "cat", then "car", then "dog". Which nodes are removed each time?' }],
      steps: [
        { text: '**delete("card")**: walk c, a, r, d; d is marked, so clear it. Prune bottom-up: d has no children and is not an end: remove it. Next r: it is an end ("car"): stop. Removed: d.', state: T(['car', 'care', 'cat', 'do', 'dog'], ['car']) },
        { text: '**delete("cat")**: clear t\'s flag; t has no children: remove it. Next a: not an end but has a child (r): stop. Removed: t.' },
        { text: '**delete("car")**: clear r\'s flag. r still has the child e ("care"): stop at once. Removed: nothing; "car" is gone but its node stays on the path of "care".' },
        { text: '**delete("dog")**: clear g, remove it; o is an end ("do"): stop. Final trie: c → a → r → e and d → o, with ends at "care" and "do". 7 nodes.', state: T(['care', 'do']) },
      ],
      takeaway: 'Pruning removes exactly the nodes that only the deleted word used: it climbs from the bottom and stops at the first node that is an end or has another child.',
    },
    {
      title: 'Wildcard search, step by step', level: 'hard',
      problem: [{ t: 'p', text: 'A query may contain `.`, which matches any one letter. In the running example, trace `match(".o.")` and `match("..g.")`, where `match(node, i)` asks whether the rest of the pattern from position `i` can be spelled below `node`.' }],
      steps: [
        { text: '**".o."**: at the root, `.` branches into every child, in the order c, d. **Branch c:** the next pattern character is "o", but c has only the child a: dead end, return `False`.', state: T(WORDS, ['c', 'd']) },
        { text: '**Branch d:** "o" leads to the node "do". The last character `.` branches into its children: g. The pattern is used up at g, which is an end: return `True`. The root\'s loop stops at the first success.', state: T(WORDS, ['d', 'do', 'dog']) },
        { text: '**"..g."**: root `.` → c, then `.` → a; "g" is not a child of a: `False`. Back at the root, `.` → d, then `.` → o; "g" leads to "dog"; the final `.` needs a child of g, and g has none: `False`. Every branch failed, so the answer is `False`.' },
        { text: '**Cost.** A letter follows one edge; a `.` tries every child. The work is bounded by the number of trie nodes at depth at most $L$ that match the fixed letters: never more than the whole trie, and usually far less because fixed letters prune whole subtrees.' },
      ],
      takeaway: 'Wildcards turn the walk into a depth-first search: a letter is one edge, a `.` is a loop over children, and the search stops at the first full match.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'No end-of-word flag', blocks: [
      { t: 'p', text: 'Treating "the path exists" as "the word is stored" makes `search("ca")` true after inserting "car". Treating "the node is a leaf" as "the word is stored" makes `search("car")` false after inserting "car" and "card". Keep a flag (or a count) on the node.' },
    ] },
    { kind: 'mistake', title: 'Creating nodes while searching', blocks: [
      { t: 'p', text: '`node = node.children.setdefault(ch, TrieNode())` is fine in insert but wrong in search: it creates the path of every queried string, so later `starts_with` calls report prefixes no word has. Search must only read: use `get` and stop on `None`.' },
    ] },
    { kind: 'mistake', title: 'Deleting without pruning, or pruning too much', blocks: [
      { t: 'p', text: 'Only clearing the flag leaves dead branches, so `starts_with("car")` stays `True` after the only word through it is deleted. Removing the whole path, on the other hand, destroys other words: deleting "card" must not remove r, the end of "car". Prune bottom-up and stop at the first node that is an end or still has a child.' },
    ] },
    { kind: 'misconception', title: '"A trie is faster than a hash set for lookups"', blocks: [
      { t: 'p', text: 'Both look up a word of length $L$ in $O(L)$: the set hashes every character, the trie follows one edge per character. In Python the set is faster in practice (hashing runs in C) and uses a fraction of the memory. The trie\'s advantage is prefixes: counting, listing and extending them.' },
    ] },
    { kind: 'edge-case', title: 'The empty string, repeated words and case', blocks: [
      { t: 'p', text: 'The empty string is a prefix of every word and ends at the root: `starts_with("")` is `True`, and `search("")` is `True` only if `""` was inserted. Inserting a word twice should not double-count it unless the problem asks for a multiset. Decide whether "Car" and "car" are the same word and normalise before inserting.' },
    ] },
    { kind: 'edge-case', title: 'Recursion depth on long words', blocks: [
      { t: 'p', text: 'Recursive traversals go one level per character. Words longer than about 1,000 characters (DNA reads, URLs) hit Python\'s recursion limit; use an explicit stack for collection and deletion on such data.' },
    ] },
    { kind: 'interview-pitfall', title: 'Reaching for a trie when the problem only needs a set', blocks: [
      { t: 'p', text: 'If every query is an exact lookup, a set is the answer. Say what makes the trie necessary (prefix queries, character-by-character extension, wildcards) before building one, and mention the sorted-list-with-`bisect` alternative for static word lists.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'trie', note: 'The signal is a **prefix**: "starts with", autocomplete, replace words by their shortest root, or "is any word a prefix of another". Insert the words once, then every query is a walk.' },
    { pattern: 'backtracking', note: 'Grid word search and word breaking extend a candidate one character at a time; the trie node of the current prefix tells you at once whether to continue or backtrack ([Backtracking](#backtracking)).' },
    { pattern: 'dfs', note: 'Collecting words under a node, wildcard matching and Word Search II are depth-first searches over the trie (and the grid) ([Depth-First Search](#dfs)).' },
    { pattern: 'bit-manipulation', note: 'A binary trie over the bits of integers answers "maximum XOR with $x$" greedily in $O(B)$ per query ([Bit Manipulation](#bit-manipulation)).' },
    { pattern: 'sorting', note: 'For a fixed word list, sorting plus `bisect` often replaces a trie: the words with a given prefix form one contiguous block.' },
  ],

  // K — problems
  problems: [
    {
      id: 'tries/implement-trie', title: 'Implement a trie', level: 'beginner', patterns: ['trie'],
      statement: [{ t: 'p', text: 'Implement a class `Trie` with `insert(word)`, `search(word)` (is `word` stored?) and `starts_with(prefix)` (is some stored word prefixed by `prefix`?). Every string is a prefix of itself, and `""` is a prefix of every string.' }],
      examples: [
        { input: 'insert("apple"); search("apple"); search("app"); starts_with("app")', output: 'True, False, True' },
        { input: 'insert("app"); search("app")', output: 'True' },
      ],
      constraints: ['$1 ≤ |word| ≤ 2000$', 'lowercase letters', 'up to $3 × 10⁴$ calls'],
      hints: [
        'A set of words answers `search`. What would you need to store to answer `starts_with` with a set too, and what does that cost?',
        'Share the prefixes: a node per prefix, an edge per character.',
        'A node needs a children dict and a flag saying whether a word ends there.',
      ],
      bruteForce: {
        idea: 'Keep a set of words and a set of **every prefix** of every word. Each insert adds $L + 1$ prefixes, each a new string of up to $L$ characters.',
        code: `class Trie:
    def __init__(self):
        self.words = set()
        self.prefixes = {""}

    def insert(self, word):
        self.words.add(word)
        for i in range(1, len(word) + 1):
            self.prefixes.add(word[:i])

    def search(self, word):
        return word in self.words

    def starts_with(self, prefix):
        return prefix in self.prefixes`,
        time: '$O(L²)$ per insert (slicing and hashing $L$ prefixes), $O(L)$ per query', space: '$O(Σ L²)$ characters in the worst case',
      },
      optimized: {
        idea: 'A trie: one node per distinct prefix, shared between words.',
        code: `class TrieNode:
    __slots__ = ("children", "is_end")

    def __init__(self):
        self.children = {}
        self.is_end = False

class Trie:
    def __init__(self):
        self.root = TrieNode()

    def insert(self, word):
        node = self.root
        for ch in word:
            if ch not in node.children:
                node.children[ch] = TrieNode()
            node = node.children[ch]
        node.is_end = True

    def _walk(self, s):
        node = self.root
        for ch in s:
            node = node.children.get(ch)
            if node is None:
                return None
        return node

    def search(self, word):
        node = self._walk(word)
        return node is not None and node.is_end

    def starts_with(self, prefix):
        return self._walk(prefix) is not None`,
        time: '$O(L)$ per operation', space: '$O(S)$ nodes for $S$ inserted characters',
      },
      whyItWorks: [
        { t: 'p', text: 'Every node corresponds to exactly one string (the characters on its path), and the nodes present are exactly the prefixes of inserted words, because insert creates the whole path of each word and nothing else creates nodes. So the walk of `p` succeeds if and only if `p` is a prefix of an inserted word, which is `starts_with`. `search` additionally requires the flag, which insert sets exactly on the nodes of inserted words. The brute force stores the same two sets explicitly; the trie stores each shared prefix once.' },
      ],
      tests: [
        { input: '(lambda t: (t.insert("apple"), t.search("apple"), t.search("app"), t.starts_with("app"))[1:])(Trie())', expected: '(True, False, True)' },
        { input: '(lambda t: (t.insert("apple"), t.insert("app"), t.search("app"))[2])(Trie())', expected: 'True' },
        { input: '(lambda t: (t.starts_with(""), t.search("")))(Trie())', expected: '(True, False)' },
        { input: '(lambda t: (t.insert("ab"), t.starts_with("abc"), t.search("a"))[1:])(Trie())', expected: '(False, False)' },
      ],
    },
    {
      id: 'tries/replace-words', title: 'Replace words by their shortest root', level: 'easy', patterns: ['trie'],
      statement: [{ t: 'p', text: 'Given a list of roots and a sentence of space-separated words, replace every word that has a root as a prefix by the **shortest** such root. Words without a root stay unchanged. Return the new sentence.' }],
      examples: [
        { input: 'roots = ["cat", "bat", "rat"], sentence = "the cattle was rattled by the battery"', output: '"the cat was rat by the bat"' },
        { input: 'roots = ["a", "b", "c"], sentence = "aadsfasf absbs bbab cadsfafs"', output: '"a a b c"' },
      ],
      constraints: ['$1 ≤$ number of roots $≤ 1000$', 'roots and words have length $1 … 100$', 'the sentence has up to $10⁶$ characters'],
      hints: [
        'For one word, which prefixes do you need to test, and in which order to find the shortest root first?',
        'Testing each prefix in a set costs $O(L)$ to slice and hash it, $O(L²)$ per word. Can one walk test all prefixes at once?',
        'Put the roots in a trie. Walk the word and stop at the first node marked as a root end.',
      ],
      bruteForce: {
        idea: 'For each word, try its prefixes from shortest to longest in a set of roots.',
        code: `def replace_words(roots, sentence):
    roots = set(roots)
    out = []
    for w in sentence.split():
        for i in range(1, len(w) + 1):
            if w[:i] in roots:
                w = w[:i]
                break
        out.append(w)
    return " ".join(out)`,
        time: '$O(Σ L²)$ over the words of the sentence', space: '$O(R)$ for the roots',
      },
      optimized: {
        idea: 'A trie of the roots; walk each word and stop at the first root end.',
        code: `def replace_words(roots, sentence):
    trie = {}
    for r in roots:
        node = trie
        for ch in r:
            node = node.setdefault(ch, {})
        node["$"] = True                  # a root ends here

    def shortest_root(w):
        node = trie
        for i, ch in enumerate(w):
            if ch not in node:
                return w                  # no root is a prefix
            node = node[ch]
            if "$" in node:
                return w[:i + 1]
        return w

    return " ".join(shortest_root(w) for w in sentence.split())`,
        time: '$O(R + S)$ for $R$ root characters and $S$ sentence characters', space: '$O(R)$',
      },
      whyItWorks: [
        { t: 'p', text: 'The trie of the roots contains the node for `w[:i + 1]` exactly when that string is a prefix of some root, and that node holds `"$"` exactly when it is a root. The walk visits the prefixes of `w` in increasing length and stops at the first one that is a root, which is therefore the shortest. If the walk leaves the trie, no longer prefix can be a root either (it would be a prefix of a root too). Each character of the sentence is looked at once. The dict-of-dicts trie with a `"$"` key works here because roots contain only letters; with arbitrary characters, use a node class.' },
      ],
      tests: [
        { input: 'replace_words(["cat", "bat", "rat"], "the cattle was rattled by the battery")', expected: "'the cat was rat by the bat'" },
        { input: 'replace_words(["a", "b", "c"], "aadsfasf absbs bbab cadsfafs")', expected: "'a a b c'" },
        { input: 'replace_words(["catt", "cat", "ca"], "cattle")', expected: "'ca'" },
        { input: 'replace_words(["dog"], "do dog dogs")', expected: "'do dog dog'" },
      ],
    },
    {
      id: 'tries/wildcard-dictionary', title: 'Dictionary with wildcard search', level: 'medium', patterns: ['trie', 'dfs'],
      statement: [{ t: 'p', text: 'Design `WordDictionary` with `add_word(word)` and `search(pattern)`, where `pattern` may contain `.` to match any single letter. `search` returns whether some added word matches the whole pattern.' }],
      examples: [
        { input: 'add "bad", "dad", "mad"; search "pad", "bad", ".ad", "b.."', output: 'False, True, True, True' },
        { input: 'add "a"; search ".", "..", "a."', output: 'True, False, False' },
      ],
      constraints: ['$1 ≤ |word| ≤ 25$', 'patterns have at most 2 dots', 'up to $10⁴$ calls'],
      hints: [
        'Without dots this is `search` in a trie. What should a `.` do at a node?',
        'Try every child for a `.`, and succeed if any of them succeeds: a recursive function `match(node, i)`.',
        'Stop at the first success; and remember the flag when the pattern is used up.',
      ],
      bruteForce: {
        idea: 'Keep a list of words; compare the pattern with every word of the same length, character by character.',
        code: `class WordDictionary:
    def __init__(self):
        self.words = []

    def add_word(self, word):
        self.words.append(word)

    def search(self, pattern):
        return any(len(w) == len(pattern) and
                   all(p == "." or p == c for p, c in zip(pattern, w))
                   for w in self.words)`,
        time: '$O(N · L)$ per search', space: '$O(S)$',
      },
      optimized: {
        idea: 'A trie; `search` is a depth-first match that follows one edge for a letter and every edge for a dot.',
        code: `class WordDictionary:
    def __init__(self):
        self.root = {}

    def add_word(self, word):
        node = self.root
        for ch in word:
            node = node.setdefault(ch, {})
        node["$"] = True

    def search(self, pattern):
        def match(node, i):
            if i == len(pattern):
                return "$" in node
            ch = pattern[i]
            if ch == ".":
                return any(match(child, i + 1)
                           for key, child in node.items() if key != "$")
            return ch in node and match(node[ch], i + 1)
        return match(self.root, 0)`,
        time: '$O(L)$ without dots; $O(σ^d · L)$ with $d$ dots, never more than the trie size', space: '$O(L)$ recursion',
      },
      whyItWorks: [
        { t: 'p', text: '**Claim:** `match(node, i)` is true exactly when some added word, written as (string of `node`) + $x$, has $x$ matching `pattern[i:]`. By induction on the remaining length: when nothing remains, it must be a word end. A letter can only continue through the child for that letter. A dot can continue through any child (letters only; the `"$"` marker is skipped), and the word exists if it exists below one of them. `any` stops at the first success. With at most 2 dots and an alphabet of 26 letters, at most $26² = 676$ branches are explored per query, each $O(L)$.' },
      ],
      tests: [
        { input: '(lambda d: ([d.add_word(w) for w in ["bad", "dad", "mad"]], [d.search(p) for p in ["pad", "bad", ".ad", "b.."]])[1])(WordDictionary())', expected: '[False, True, True, True]' },
        { input: '(lambda d: (d.add_word("a"), [d.search(p) for p in [".", "..", "a.", "a"]])[1])(WordDictionary())', expected: '[True, False, False, True]' },
        { input: '(lambda d: (d.add_word("ab"), d.search("a"))[1])(WordDictionary())', expected: 'False' },
        { input: '(lambda d: ([d.add_word(w) for w in ["abc", "abd"]], [d.search(p) for p in ["ab.", "a.e", "..d"]])[1])(WordDictionary())', expected: '[True, False, True]' },
      ],
    },
    {
      id: 'tries/word-search-ii', title: 'Word Search II', level: 'hard', patterns: ['trie', 'backtracking', 'dfs'],
      statement: [
        { t: 'p', text: 'Given an $R × C$ grid of letters and a list of words, return every word (once) that can be spelled by a path of horizontally or vertically adjacent cells, using each cell at most once per word. Any order.' },
      ],
      examples: [
        { input: 'board = [["o","a","a","n"],["e","t","a","e"],["i","h","k","r"],["i","f","l","v"]], words = ["oath","pea","eat","rain"]', output: '["eat", "oath"]' },
        { input: 'board = [["a","b"],["c","d"]], words = ["abcb"]', output: '[]', explanation: 'Spelling it would need to reuse the cell "b".' },
      ],
      constraints: ['$1 ≤ R, C ≤ 12$', '$1 ≤$ number of words $≤ 3 × 10⁴$', '$1 ≤ |word| ≤ 10$'],
      hints: [
        'Searching for one word is a depth-first search from every cell. Doing it separately for each of $3 × 10⁴$ words repeats the same paths.',
        'Search for **all** words at once: walk the grid and a trie of the words together. A grid path is worth extending only while its letters are a prefix of some word.',
        'Store the whole word at its end node, report it once (then remove it), and prune trie branches whose words have all been found.',
      ],
      bruteForce: {
        idea: 'For each distinct word, run a backtracking search from every cell.',
        code: `def find_words(board, words):
    R, C = len(board), len(board[0])

    def exist(word):
        def dfs(r, c, i):
            if i == len(word):
                return True
            if not (0 <= r < R and 0 <= c < C) or board[r][c] != word[i]:
                return False
            board[r][c] = "#"                  # used on this path
            ok = any(dfs(r + dr, c + dc, i + 1)
                     for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)))
            board[r][c] = word[i]
            return ok
        return any(dfs(r, c, 0) for r in range(R) for c in range(C))

    return [w for w in set(words) if exist(w)]`,
        time: '$O(W · R · C · 3^L)$ for $W$ words of length up to $L$', space: '$O(L)$ recursion',
      },
      optimized: {
        idea: 'One backtracking search from every cell, guided by a trie of all words; found words are removed and empty branches pruned.',
        code: `def find_words(board, words):
    root = {}
    for w in words:
        node = root
        for ch in w:
            node = node.setdefault(ch, {})
        node["$"] = w                          # the word that ends here
    R, C = len(board), len(board[0])
    found = []

    def dfs(r, c, parent):
        ch = board[r][c]
        node = parent[ch]
        word = node.pop("$", None)
        if word is not None:
            found.append(word)                 # report each word once
        board[r][c] = "#"                      # used on this path
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nr, nc = r + dr, c + dc
            if 0 <= nr < R and 0 <= nc < C and board[nr][nc] in node:
                dfs(nr, nc, node)
        board[r][c] = ch                       # restore
        if not node:
            del parent[ch]                     # nothing left below: prune

    for r in range(R):
        for c in range(C):
            if board[r][c] in root:
                dfs(r, c, root)
    return found`,
        time: '$O(R · C · 4 · 3^(L−1))$ in the worst case, independent of $W$; far less with pruning', space: '$O(total word length)$ for the trie, $O(L)$ recursion',
      },
      whyItWorks: [
        { t: 'p', text: '**Invariant:** when `dfs(r, c, parent)` runs, the path from the starting cell to $(r, c)$ spells the string of `node = parent[ch]`, uses distinct cells (used cells hold `"#"`, which is never a trie key), and that string is a prefix of some word not yet found. A path is extended only to an unused neighbour whose letter is a child of `node`, so every path explored is a prefix of a remaining word, and every grid path spelling a word is explored (the search tries every start cell and every valid neighbour). Popping `"$"` reports each word once even if several paths spell it.' },
        { t: 'p', text: '**Pruning** is safe: a trie node with no keys has no remaining word below it, so no future path can find anything through it. Its removal keeps later searches from re-entering finished branches; on boards full of one letter this is the difference between finishing in milliseconds and timing out. The brute force repeats a full grid search per word, so its cost multiplies by $W$; the trie version explores each useful grid path once for all words together.' },
      ],
      tests: [
        { input: 'sorted(find_words([["o","a","a","n"],["e","t","a","e"],["i","h","k","r"],["i","f","l","v"]], ["oath","pea","eat","rain"]))', expected: "['eat', 'oath']" },
        { input: 'find_words([["a","b"],["c","d"]], ["abcb"])', expected: '[]' },
        { input: 'find_words([["a"]], ["a", "a"])', expected: "['a']" },
        { input: 'sorted(find_words([["a","b"],["c","d"]], ["ab","abdc","acdb","ba","abcd"]))', expected: "['ab', 'abdc', 'acdb', 'ba']" },
        { input: 'sorted(find_words([["a","a"]], ["aaa", "aa", "a"]))', expected: "['a', 'aa']" },
      ],
    },
    {
      id: 'tries/search-suggestions', title: 'Search suggestions', level: 'interview', patterns: ['trie', 'sorting'],
      statement: [{ t: 'p', text: 'Given a list of product names and a search word typed one letter at a time, return, after each letter, the (up to) three lexicographically smallest products that start with the typed prefix.' }],
      examples: [
        { input: 'products = ["mobile","mouse","moneypot","monitor","mousepad"], word = "mouse"', output: '[["mobile","moneypot","monitor"], ["mobile","moneypot","monitor"], ["mouse","mousepad"], ["mouse","mousepad"], ["mouse","mousepad"]]' },
        { input: 'products = ["havana"], word = "tatiana"', output: '[[], [], [], [], [], [], []]' },
      ],
      constraints: ['$1 ≤$ number of products $≤ 1000$', 'total product length $≤ 2 × 10⁴$', '$1 ≤ |word| ≤ 1000$'],
      hints: [
        'For each prefix you could filter and sort all products: correct but repeated work.',
        'Sort the products once. Then the first three that match a prefix are the answer for it.',
        'Insert the sorted products into a trie, and let every node keep a list of the first three words that passed through it.',
        'Once the typed prefix leaves the trie, every later answer is empty.',
      ],
      bruteForce: {
        idea: 'For each prefix, filter the products and sort the matches.',
        code: `def suggested_products(products, word):
    out = []
    for i in range(1, len(word) + 1):
        p = word[:i]
        out.append(sorted(x for x in products if x.startswith(p))[:3])
    return out`,
        time: '$O(|word| · (P + n log n))$ for $P$ product characters', space: '$O(n)$ per prefix',
      },
      optimized: {
        idea: 'Sort the products, insert them into a trie in that order, and keep the first three words at every node.',
        code: `def suggested_products(products, word):
    root = {"words": []}
    for prod in sorted(products):
        node = root
        for ch in prod:
            node = node.setdefault(ch, {"words": []})
            if len(node["words"]) < 3:
                node["words"].append(prod)     # sorted order: smallest first
    out, node = [], root
    for ch in word:
        node = node.get(ch) if node is not None else None
        out.append(node["words"] if node is not None else [])
    return out`,
        time: '$O(n log n · m + P + |word|)$ for $n$ products of length up to $m$', space: '$O(P)$ nodes, each with at most 3 references',
      },
      whyItWorks: [
        { t: 'p', text: 'The products are inserted in increasing order, and a product passes through the node of prefix $p$ exactly when it starts with $p$. So the words reaching a node arrive in sorted order, and the first three kept there are the three smallest products with that prefix. Answering is a walk of the search word, $O(1)$ per letter after the build. A `"words"` key cannot clash with a letter key because it has five characters. **Alternative:** sort the products and, for each prefix, `bisect_left` to the first product $≥$ the prefix, then check the next three; $O(n log n · m + |word| · m log n)$ with no trie. Mention it: it uses less memory and is easy to get right.' },
      ],
      tests: [
        { input: 'suggested_products(["mobile","mouse","moneypot","monitor","mousepad"], "mouse")', expected: "[['mobile', 'moneypot', 'monitor'], ['mobile', 'moneypot', 'monitor'], ['mouse', 'mousepad'], ['mouse', 'mousepad'], ['mouse', 'mousepad']]" },
        { input: 'suggested_products(["havana"], "havana")', expected: "[['havana'], ['havana'], ['havana'], ['havana'], ['havana'], ['havana']]" },
        { input: 'suggested_products(["havana"], "tatiana")', expected: '[[], [], [], [], [], [], []]' },
        { input: 'suggested_products(["bags","baggage","banner","box","cloths"], "bags")', expected: "[['baggage', 'bags', 'banner'], ['baggage', 'bags', 'banner'], ['baggage', 'bags'], ['bags']]" },
        { input: 'suggested_products(["ab", "b"], "ba")', expected: "[['b'], []]" },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'truefalse', id: 'kc-leaf', prompt: [{ t: 'p', text: 'In a trie, a stored word always ends at a leaf.' }], answer: false,
        why: 'After inserting "car" and "card", "car" ends at the node r, which has the child d. That is why nodes need an end-of-word flag.' },
      { type: 'short', id: 'kc-nodes', prompt: [{ t: 'p', text: 'How many nodes, including the root, does the trie of *a, ab, abc, b* have?' }], accept: ['5'],
        why: 'One per distinct non-empty prefix (a, ab, abc, b) plus the root. "a" and "ab" lie on the path of "abc" and add no nodes.' },
      { type: 'mcq', id: 'kc-cost', prompt: [{ t: 'p', text: 'A trie holds $N$ words. What does `starts_with(p)` cost?' }], options: [
        { text: '$O(|p|)$, whatever $N$ is.', correct: true, why: 'One child lookup per character of $p$, then stop.' },
        { text: '$O(N)$', correct: false, why: 'That is the cost of scanning a set of words; the trie never looks at words outside the path.' },
        { text: '$O(|p| log N)$', correct: false, why: 'That is a sorted list with binary search. A trie does no comparisons between words.' },
        { text: '$O(1)$', correct: false, why: 'Every character of $p$ must be followed.' },
      ] },
    ],
    mcqs: [
      { type: 'mcq', id: 'mcq-vs-set', prompt: [{ t: 'p', text: 'All your queries are "is this exact word in the dictionary?". Which structure should you use in Python?' }], options: [
        { text: 'A `set`: same $O(L)$ per lookup, far less memory, and hashing runs in C.', correct: true, why: 'A trie adds nothing for exact lookups; it pays for itself only with prefix queries.' },
        { text: 'A trie, because its lookup is $O(L)$ while a set\'s is $O(1)$ only on average.', correct: false, why: 'A set lookup on a string also costs $O(L)$ to hash; and the trie\'s dict children are themselves hash tables, average $O(1)$ per step.' },
        { text: 'A sorted list with `bisect`.', correct: false, why: 'Correct but $O(L log N)$ per lookup, and slower to update.' },
        { text: 'A trie with array children, for $O(1)$ worst-case steps.', correct: false, why: 'Possible, but at roughly 300 bytes per node it is a poor trade for exact lookups.' },
      ] },
      { type: 'mcq', id: 'mcq-setdefault', prompt: [{ t: 'p', text: 'A `search` method walks with `node = node.children.setdefault(ch, TrieNode())`. What goes wrong?' }], options: [
        { text: 'Searching creates nodes for the queried string, so later `starts_with` calls report prefixes that no word has.', correct: true, why: 'Search must not modify the trie; use `get` and stop at `None`.' },
        { text: 'Nothing; `setdefault` is just a faster `get`.', correct: false, why: 'It inserts the default when the key is missing.' },
        { text: '`search` always returns `True`.', correct: false, why: 'The new nodes have `is_end = False`, so `search` still returns `False` for words never inserted; the damage shows up in `starts_with`.' },
        { text: 'It raises `KeyError`.', correct: false, why: '`setdefault` never raises for a missing key.' },
      ] },
      { type: 'complexity', id: 'cx-build', prompt: [{ t: 'p', text: 'What is the size of a trie holding $N$ words of total length $S$, in the worst case?' }], options: [
        { text: '$Θ(S)$ nodes: at most $S + 1$, reached when no two words share a first letter.', correct: true, why: 'Each character creates at most one node; without sharing, every character creates one.' },
        { text: '$Θ(N)$ nodes', correct: false, why: 'Nodes are per character, not per word, unless the trie is compressed.' },
        { text: '$Θ(26^L)$ nodes', correct: false, why: 'Only prefixes of inserted words get nodes; the trie is not a full 26-ary tree.' },
        { text: '$Θ(S log S)$ nodes', correct: false, why: 'There is no logarithmic factor: one node per distinct prefix.' },
      ] },
      { type: 'trace', id: 'trace-count', prompt: [{ t: 'p', text: 'What does this print?' }], code: `root = {}
for w in ["app", "apple", "apt", "bat"]:
    node = root
    for ch in w:
        node = node.setdefault(ch, {})
    node["$"] = True

def count(node):
    return ("$" in node) + sum(count(c) for k, c in node.items() if k != "$")

node = root
for ch in "ap":
    node = node[ch]
print(count(node), count(root))`, answer: '3 4',
        why: '`count` counts word ends in a subtree. Below "ap" are "app", "apple" and "apt"; the whole trie holds 4 words.' },
      { type: 'mcq', id: 'mcq-prune', prompt: [{ t: 'p', text: 'The trie holds "car" and "card". You delete "card". What should remain?' }], options: [
        { text: 'The nodes c, a, r with r still marked; the node d is removed.', correct: true, why: 'd was used only by "card"; r is the end of "car", so pruning stops there.' },
        { text: 'Nothing below the root: the whole path c, a, r, d is removed.', correct: false, why: 'That would also delete "car".' },
        { text: 'All four nodes, with d unmarked.', correct: false, why: 'Correct for `search`, but `starts_with("card")` would then wrongly be `True`.' },
        { text: 'All four nodes, with r unmarked.', correct: false, why: 'That deletes the wrong word.' },
      ] },
      { type: 'mcq', id: 'mcq-lex', prompt: [{ t: 'p', text: 'Your autocomplete DFS outputs a node\'s word **after** visiting its children (children in sorted order). For *car, card, care*, what order do you get?' }], options: [
        { text: 'card, care, car', correct: true, why: 'Post-order emits extensions first. Lexicographic order needs the node\'s own word before its children (pre-order).' },
        { text: 'car, card, care', correct: false, why: 'That is pre-order output, the correct lexicographic order.' },
        { text: 'care, card, car', correct: false, why: 'Children are still visited in sorted order, so "card" comes before "care".' },
        { text: 'It depends on insertion order.', correct: false, why: 'Sorting the children at each node removes the dependence on insertion order.' },
      ] },
      { type: 'complexity', id: 'cx-wordsearch', prompt: [{ t: 'p', text: 'Word Search II with a trie on an $R × C$ board and words of length at most $L$: how does the worst-case running time depend on the number of words $W$?' }], options: [
        { text: 'It does not: the bound is $O(R · C · 4 · 3^(L−1))$, since each grid path is explored once for all words together.', correct: true, why: 'The trie only limits which paths are explored; building it is $O(total length)$.' },
        { text: 'Linearly: $O(W · R · C · 3^L)$.', correct: false, why: 'That is the brute force, which searches the grid separately per word.' },
        { text: 'Logarithmically: $O(log W)$ per step.', correct: false, why: 'Following a trie edge is a dict lookup, $O(1)$ on average.' },
        { text: 'Quadratically, because of the pruning.', correct: false, why: 'Pruning only removes work.' },
      ] },
      { type: 'mcq', id: 'mcq-bisect', prompt: [{ t: 'p', text: 'You have a fixed list of $10⁶$ words and must answer many "how many words start with $p$?" queries, with tight memory. What is a good choice?' }], options: [
        { text: 'Sort once; each query is two `bisect` calls bounding the block of words starting with $p$.', correct: true, why: 'Words with a common prefix are contiguous in sorted order. $O(|p| log N)$ per query and no extra memory beyond the list.' },
        { text: 'A hash set of the words.', correct: false, why: 'A set cannot answer prefix queries without scanning every word.' },
        { text: 'A trie is the only correct option.', correct: false, why: 'A trie works and is a bit faster per query, but uses several times more memory; the sorted list is also correct.' },
        { text: 'A heap of the words.', correct: false, why: 'A heap knows only its minimum.' },
      ] },
    ],
    conceptual: [
      { id: 'con-flag', question: 'Why does a trie node need an end-of-word marker in addition to its children? Give two counterexamples showing that neither "the path exists" nor "the node is a leaf" is a correct test for membership.',
        modelAnswer: [{ t: 'p', text: 'Nodes stand for prefixes of stored words, and a prefix of a stored word need not be stored itself. After inserting only "card", the path for "car" exists, so "the path exists" would wrongly report "car" as stored. After inserting "car" and "card", the node for "car" has a child, so "is a leaf" would wrongly report "car" as missing. The marker records exactly which nodes are the last characters of inserted words; insert sets it, delete clears it, and search checks it after a successful walk. With a count instead of a boolean, the same field supports repeated words.' }],
        rubric: ['States that nodes correspond to prefixes, not words.', 'Gives the "card" counterexample for path existence.', 'Gives the "car"/"card" counterexample for leaves.', 'Explains where the flag is set, cleared and read.'] },
      { id: 'con-choose', question: 'Compare a hash set, a sorted list with `bisect` and a trie for storing a dictionary. For each, name a workload where it is the best choice and justify with costs.',
        modelAnswer: [{ t: 'p', text: 'A **hash set** is best for exact membership only (spell-check "is this a word?"): $O(L)$ per lookup, compact, and no structure needed beyond hashing. It cannot answer prefix queries without scanning all $N$ words. A **sorted list** is best for a fixed dictionary with prefix counting or range listing under memory pressure: building is one sort, a prefix block is found with two binary searches in $O(L log N)$, and listing $k$ matches is $O(k)$ more, already in order; but inserting a word costs $O(N)$ shifting. A **trie** is best when words are added over time and queries are prefix-based, or when an algorithm extends a prefix one character at a time and needs to know immediately whether any word continues it (Word Search II, wildcard matching, longest-prefix routing): every operation is $O(L)$ independent of $N$. Its cost is memory: in CPython about 200 bytes per node, nearly ten times a set for random words.' }],
        rubric: ['Hash set: exact lookups, no prefixes.', 'Sorted list: contiguous prefix blocks, $O(L log N)$, cheap memory, slow inserts.', 'Trie: $O(L)$ prefix operations, incremental, character-by-character algorithms.', 'Mentions the trie\'s memory cost.'] },
    ],
    codingExercises: [
      { id: 'ex-count-nodes',
        prompt: [{ t: 'p', text: 'Write `count_nodes(words)`: the number of nodes, including the root, in the trie of the given words. You may build the trie or reason about prefixes.' }],
        starterCode: `def count_nodes(words):
    pass`,
        solution: `def count_nodes(words):
    prefixes = {w[:i] for w in words for i in range(1, len(w) + 1)}
    return 1 + len(prefixes)`,
        tests: [
          { input: 'count_nodes(["car", "card", "care", "cat", "do", "dog"])', expected: '10' },
          { input: 'count_nodes(["tea", "ten", "to", "inn", "in", "i"])', expected: '9' },
          { input: 'count_nodes([])', expected: '1' },
          { input: 'count_nodes(["", "a", "a"])', expected: '2' },
          { input: 'count_nodes(["abc", "xyz"])', expected: '7' },
        ] },
      { id: 'ex-prefix-pair',
        prompt: [{ t: 'p', text: 'Write `has_prefix_pair(words)`: return `True` if some word in the list is a prefix of another entry of the list (a repeated word counts as a prefix of its copy). This is the classic "consistent phone list" check. Aim for $O(S)$ total.' }],
        starterCode: `def has_prefix_pair(words):
    pass`,
        solution: `def has_prefix_pair(words):
    root = {}
    for w in words:
        node = root
        for ch in w:
            if "$" in node:
                return True            # an earlier word is a prefix of w
            node = node.setdefault(ch, {})
        if node:
            return True                # w is a prefix of (or equal to) an earlier word
        node["$"] = True
    return False`,
        tests: [
          { input: 'has_prefix_pair(["911", "97625999", "91125426"])', expected: 'True' },
          { input: 'has_prefix_pair(["113", "12340", "123440", "12345", "98346"])', expected: 'False' },
          { input: 'has_prefix_pair(["ab", "ab"])', expected: 'True' },
          { input: 'has_prefix_pair(["abc", "ab"])', expected: 'True' },
          { input: 'has_prefix_pair([])', expected: 'False' },
          { input: 'has_prefix_pair(["a"])', expected: 'False' },
        ] },
      { id: 'ex-longest-word',
        prompt: [{ t: 'p', text: 'Write `longest_word(words)`: the longest word that can be built one character at a time, each intermediate prefix also being in `words` (so for "apple", the words "a", "ap", "app", "appl" must all be present). On ties, return the lexicographically smallest; if no word qualifies, return `""`.' }],
        starterCode: `def longest_word(words):
    pass`,
        solution: `def longest_word(words):
    root = {}
    for w in words:
        node = root
        for ch in w:
            node = node.setdefault(ch, {})
        node["$"] = w
    best = ""
    stack = [root]
    while stack:
        node = stack.pop()
        for ch, child in node.items():
            if ch != "$" and "$" in child:      # only continue through word ends
                w = child["$"]
                if len(w) > len(best) or (len(w) == len(best) and w < best):
                    best = w
                stack.append(child)
    return best`,
        tests: [
          { input: 'longest_word(["w", "wo", "wor", "worl", "world"])', expected: "'world'" },
          { input: 'longest_word(["a", "banana", "app", "appl", "ap", "apply", "apple"])', expected: "'apple'" },
          { input: 'longest_word(["b", "a"])', expected: "'a'" },
          { input: 'longest_word(["ab", "abc"])', expected: "''" },
          { input: 'longest_word([])', expected: "''" },
        ] },
    ],
    masteryChallenge: {
      id: 'tries/trie-with-counts', title: 'A trie that counts: equal, starting with, erase', level: 'interview', patterns: ['trie', 'design'],
      statement: [
        { t: 'p', text: 'Implement `Trie` for a **multiset** of words (the same word may be inserted several times):' },
        { t: 'list', items: [
          '`insert(word)` adds one copy of `word`;',
          '`count_words_equal_to(word)` returns how many copies of `word` are stored;',
          '`count_words_starting_with(prefix)` returns how many stored words (with copies) start with `prefix`;',
          '`erase(word)` removes one copy; it is only called when at least one copy is stored. Nodes no longer used by any word must be removed.',
        ] },
        { t: 'p', text: 'Every operation must run in $O(L)$ for a string of length $L$.' },
      ],
      examples: [
        { input: 'insert("apple") ×2; count_words_equal_to("apple"); count_words_starting_with("app")', output: '2, 2' },
        { input: 'erase("apple"); count_words_equal_to("apple"); count_words_starting_with("app"); erase("apple"); count_words_starting_with("app")', output: '1, 1, 0' },
      ],
      constraints: ['$1 ≤ |word| ≤ 2000$', 'lowercase letters', 'up to $3 × 10⁴$ calls'],
      hints: [
        'A boolean flag cannot count copies. What two numbers per node answer the two count queries directly?',
        '`end`: copies of words ending at this node. `passing`: copies of words whose path goes through this node.',
        'Insert adds 1 to `passing` along the path and 1 to `end` at the last node; erase subtracts them. A child whose `passing` drops to 0 is used by no word: delete it and stop.',
      ],
      bruteForce: {
        idea: 'A `Counter` of words; counting by prefix scans every distinct word.',
        code: `from collections import Counter

class Trie:
    def __init__(self):
        self.c = Counter()

    def insert(self, word):
        self.c[word] += 1

    def count_words_equal_to(self, word):
        return self.c[word]

    def count_words_starting_with(self, prefix):
        return sum(k for w, k in self.c.items() if w.startswith(prefix))

    def erase(self, word):
        self.c[word] -= 1
        if self.c[word] == 0:
            del self.c[word]`,
        time: '$O(L)$ except `count_words_starting_with`: $O(D · L)$ for $D$ distinct words', space: '$O(S)$',
      },
      optimized: {
        idea: 'Each node stores `passing` and `end` counts; erase decrements them along the path and cuts off the first child whose `passing` reaches 0.',
        code: `class Node:
    __slots__ = ("children", "passing", "end")

    def __init__(self):
        self.children = {}
        self.passing = 0          # copies of words through this node
        self.end = 0              # copies of words ending here

class Trie:
    def __init__(self):
        self.root = Node()

    def insert(self, word):
        node = self.root
        node.passing += 1
        for ch in word:
            if ch not in node.children:
                node.children[ch] = Node()
            node = node.children[ch]
            node.passing += 1
        node.end += 1

    def _walk(self, s):
        node = self.root
        for ch in s:
            node = node.children.get(ch)
            if node is None:
                return None
        return node

    def count_words_equal_to(self, word):
        node = self._walk(word)
        return node.end if node else 0

    def count_words_starting_with(self, prefix):
        node = self._walk(prefix)
        return node.passing if node else 0

    def erase(self, word):
        node = self.root
        node.passing -= 1
        for ch in word:
            child = node.children[ch]
            child.passing -= 1
            if child.passing == 0:
                del node.children[ch]       # no word uses it or anything below
                return
            node = child
        node.end -= 1`,
        time: '$O(L)$ per operation', space: '$O(S)$ nodes for the distinct stored characters',
      },
      whyItWorks: [
        { t: 'p', text: '**Invariant:** for every node $v$, `v.passing` is the number of stored word copies whose path contains $v$, and `v.end` the number that end at $v$. Insert adds one copy whose path is exactly the nodes it visits (the root included, so `root.passing` is the total count), so it adds 1 to each `passing` and to the last node\'s `end`. Erase removes one copy along the same path. Then the two queries are a walk plus one field read.' },
        { t: 'p', text: '**Pruning:** if a child\'s `passing` reaches 0 during erase, no stored word goes through it, so nothing in its subtree is used (every descendant\'s path goes through it, so their `passing` counts are 0 too, after this erase). Deleting it removes the whole unused subtree in one step, and the remaining decrements below it are unnecessary because those nodes are discarded. If no child reaches 0, the last node still lies on some word\'s path, and only its `end` is decremented. Because nodes with `passing = 0` never remain, a walk that succeeds always reaches a node with `passing ≥ 1`.' },
      ],
      tests: [
        { input: '(lambda t: (t.insert("apple"), t.insert("apple"), t.count_words_equal_to("apple"), t.count_words_starting_with("app"))[2:])(Trie())', expected: '(2, 2)' },
        { input: '(lambda t: (t.insert("apple"), t.insert("apple"), t.erase("apple"), t.count_words_equal_to("apple"), t.count_words_starting_with("app"), t.erase("apple"), t.count_words_starting_with("app"))[3:5] + (t.count_words_starting_with("app"),))(Trie())', expected: '(1, 1, 0)' },
        { input: '(lambda t: ([t.insert(w) for w in ["a", "ab", "ab", "abc"]], t.count_words_starting_with("a"), t.count_words_starting_with("ab"), t.count_words_equal_to("ab"), t.count_words_equal_to("b"))[1:])(Trie())', expected: '(4, 3, 2, 0)' },
        { input: '(lambda t: ([t.insert(w) for w in ["ab", "abc"]], t.erase("abc"), t.count_words_starting_with("abc"), t.count_words_equal_to("ab"), t.count_words_starting_with("ab"))[2:])(Trie())', expected: '(0, 1, 1)' },
        { input: '(lambda t: (t.insert(""), t.count_words_equal_to(""), t.count_words_starting_with(""), t.erase(""), t.count_words_starting_with(""))[1:3] + (t.count_words_starting_with(""),))(Trie())', expected: '(1, 1, 0)' },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      'A **trie** is a rooted tree whose edges are labelled with characters. Each node stands for the prefix spelled by its path; words that share a prefix share its path.',
      'A node stores **children** (a dict from character to node) and an **end-of-word flag**. A word is stored exactly when its path exists *and* its last node is flagged; neither "path exists" nor "is a leaf" is a correct test.',
      '**insert, search, starts_with** are one walk each: $O(L)$ for a string of length $L$, independent of the number of words. Search must only read (`get`), never create nodes.',
      '**Extras:** a `passing` count per node answers "how many words start with $p$?" in $O(|p|)$; DFS with sorted children and pre-order output gives autocomplete in lexicographic order; remembering the last flagged node gives the longest stored prefix.',
      '**Delete:** clear the flag, then prune bottom-up while a node is not an end and has no children. Invariant: every non-root node has a word end in its subtree.',
      '**Size:** at most $S + 1$ nodes for $S$ characters. In CPython, ≈ 200 bytes per node with dict children: nearly 10× a set for random words (measured 87 MB against ≈ 10 MB).',
      '**Choose:** set for exact lookups; sorted list + `bisect` for a fixed list with prefix ranges; trie for growing word sets, character-by-character algorithms (Word Search II, wildcards, word break) and per-prefix data.',
      '**Variants:** compressed (radix) tries, ternary search trees, binary tries for XOR, suffix tries, Aho-Corasick. [Advanced]',
    ],
    complexity: [
      { operation: 'insert / search / starts_with', worst: '$O(L)$', why: 'One child lookup per character.' },
      { operation: 'count with prefix', worst: '$O(|p|)$', why: 'Walk, then read the `passing` counter.' },
      { operation: 'list with prefix', worst: '$O(|p| + M log σ)$', why: 'Visit the $M$ nodes of the subtree, sorting children.' },
      { operation: 'delete', worst: '$O(L)$', why: 'Walk down, prune back up.' },
      { operation: 'build / space', worst: '$O(S)$', why: 'At most one node per character.' },
    ],
    templates: [
      { id: 'tpl-trie', title: 'Trie as a dict of dicts', code: `root = {}
for w in words:                     # insert
    node = root
    for ch in w:
        node = node.setdefault(ch, {})
    node["$"] = True                # word end marker

def walk(s):                        # node for prefix s, or None
    node = root
    for ch in s:
        if ch not in node:
            return None
        node = node[ch]
    return node

# search(w):      (n := walk(w)) is not None and "$" in n
# starts_with(p): walk(p) is not None` },
      { id: 'tpl-collect', title: 'Words under a node, in lexicographic order', code: `def collect(node, path, out):
    if "$" in node:
        out.append("".join(path))   # a word before its extensions
    for ch in sorted(k for k in node if k != "$"):
        path.append(ch)
        collect(node[ch], path, out)
        path.pop()` },
    ],
  },

  flashcards: [
    { id: 'fc-what', front: 'What does a trie node stand for?', back: 'The prefix spelled by the edges on its path from the root. The root is the empty string.' },
    { id: 'fc-fields', front: 'What does a trie node store?', back: 'A map from character to child, and an end-of-word flag (or counts).' },
    { id: 'fc-flag', front: 'Why the end-of-word flag?', back: 'A prefix of a stored word may not be stored ("car" in a trie with only "card"), and a stored word may have children ("car" with "card").' },
    { id: 'fc-cost', front: 'Cost of insert / search / starts_with?', back: '$O(L)$ for length $L$, independent of the number of stored words.' },
    { id: 'fc-vs-set', front: 'Trie or set for exact lookups?', back: 'Set: also $O(L)$ (hashing reads the string), much smaller and faster in Python.' },
    { id: 'fc-size', front: 'Maximum number of trie nodes?', back: '$S + 1$ for $S$ characters in total; fewer when prefixes are shared.' },
    { id: 'fc-count', front: 'Count words with a prefix in O(|p|)?', back: 'Store a `passing` counter on each node; walk to the prefix and read it.' },
    { id: 'fc-lex', front: 'Autocomplete in lexicographic order?', back: 'DFS from the prefix node, children in sorted order, output a node\'s word before its children.' },
    { id: 'fc-delete', front: 'Deleting from a trie?', back: 'Clear the flag, then prune upward while the node is not an end and has no children.' },
    { id: 'fc-search-pitfall', front: 'Bug: setdefault in search?', back: 'It creates nodes for every queried string, so `starts_with` starts lying. Search with `get`.' },
    { id: 'fc-bisect', front: 'Trie alternative for a fixed word list?', back: 'Sort once; words with prefix $p$ are one block found by two `bisect` calls, $O(|p| log N)$.' },
    { id: 'fc-wordsearch', front: 'Why a trie for Word Search II?', back: 'One grid search for all words: a path continues only while it is a prefix of some word. Remove found words and prune empty branches.' },
  ],
};
