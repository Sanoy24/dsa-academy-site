---
title: "Tries"
description: "Build a trie in Python: insert, search, prefix queries, autocomplete and deletion, and when a trie is the wrong choice. 5 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/tries/
chapter: 27
part: "Data Structures"
label: Essential
prerequisites: ["trees","hash-tables","strings"]
updated: 2026-12-22
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Tries

Prefix trees for words, autocomplete and prefix queries.

Chapter 27 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Explain what a trie stores, why every node stands for a prefix, and why a node needs an end-of-word flag as well as children.
- Implement insert, search and prefix search in `O(L)` for a word of length `L`, independent of how many words are stored.
- Extend a trie with prefix counts, autocomplete in lexicographic order, longest-prefix matching and deletion with pruning.
- Bound a trie's size (at most one node per stored character, plus the root), compare dict children with 26-slot arrays, and measure the memory cost against a hash set.
- Decide between a trie, a hash set and a sorted list with `bisect` for a given mix of queries, and say why.
- Recognise trie problems (prefix queries, wildcards, many words searched at once on a grid) and solve them, including Word Search II.

**Builds on:**

- [Trees and Binary Trees](https://sanoy24.github.io/dsa-academy-site/trees/index.md): You need rooted trees (one parent per node, paths from the root), depth and height, and recursion over children. A trie is a rooted tree whose nodes can have many children.
- [Hash Maps and Hash Sets](https://sanoy24.github.io/dsa-academy-site/hash-tables/index.md): You need dict operations in `O(1)` on average, `get` with a default, and the fact that hashing a string of length `L` costs `O(L)`. Each trie node stores its children in a dict.
- [Strings](https://sanoy24.github.io/dsa-academy-site/strings/index.md): You need lexicographic comparison by code point, why slicing copies characters, and building strings from a list of parts with `"".join`.

## Introduction

Type "ca" into a search box and suggestions appear: *car*, *card*, *care*, *cat*. Type one more letter, "car", and the list shrinks to *car*, *card*, *care*. Each keystroke narrows the set of candidates to the words that **start with** what you have typed so far. A phone keypad, a spell checker and a router choosing where to send a packet all answer the same kind of question: which stored keys begin with this prefix, or which stored key is the longest prefix of this input?

A hash set answers "is this exact word stored?" in `O(L)` time, but it has no idea which words start with "ca": it would have to look at every word. A **trie** (from re*trie*val, usually pronounced "try") is a tree built for prefixes. Each edge is labelled with one character, so every path from the root spells a prefix, and all words sharing a prefix share the path for it. Walking down "c", then "a", lands on the one node below which every word starting with "ca" lives.

```text
tree, children indented under their parent:
·
  c
    a
      r *
        d *
        e *
      t *
  d
    o *
      g *
* = highlighted
```

The trie of *car, card, care, cat, do, dog*. Each node is reached by one character from its parent; the ringed nodes end a word. "car", "card" and "care" share the path c → a → r.

**Predict:** Insert the words *tea, ten, to, inn, in, i* into an empty trie. How many nodes does the trie have, counting the root?

**Answer:** 9. **9.** One node per distinct non-empty prefix, plus the root: t, te, tea, ten, to, i, in, inn, and the root. The words "i" and "in" add **no** nodes, because "inn" already created their paths; they only mark existing nodes as word ends. That is why a node needs an end-of-word flag.

## The problem: prefix queries

Suppose we store a dictionary of `N` words with `S` characters in total, and we need to answer, many times: is `w` a word? Does any word start with `p`? How many words start with `p`? Which words start with `p`, in alphabetical order? Which stored word is the longest prefix of `s`?

`L` is the length of the query. A hash set has no notion of "starts with"; a sorted list keeps all words with a common prefix next to each other.

| Structure | Is `w` a word? | Count words starting with `p` | List words starting with `p` |
| --- | --- | --- | --- |
| hash set | `O(L)` average | `O(S)`: test every word | `O(S)` plus sorting the matches |
| sorted list + `bisect` | `O(L log N)` | `O(L log N)`: two binary searches | `O(L log N + k)` for `k` matches, already sorted |
| **trie** | `O(L)` | `O(L)` with a count per node | `O(L + ` size of the matching subtree`)` |

The trie's costs depend on the length of the query, **not on `N`**. A dictionary of a million words answers "starts with `ca`?" in two steps. That is the trie's defining property, and the reason it appears in autocomplete, spell checking and routing tables.

The sorted list is a strong competitor that many people forget. It is the right answer for a fixed word list with only prefix-range queries; the trie wins when words keep arriving, or when an algorithm walks the trie one character at a time.

## Nodes, edges and the end-of-word flag

A trie is a rooted tree. Each node stores two things:

- **children**: a map from a character to the child node reached by that character. In Python, a `dict`. A node has at most one child per character, so the paths below a node are distinct.
- **is_end**: whether a stored word ends at this node.

The root stands for the empty string. A node at depth `d` stands for the `d`-character string spelled by the edges on its path from the root; nodes do not need to store that string, because the path determines it. A word is stored exactly when its path exists **and** its last node has `is_end = True`.

> **Why "the path exists" is not enough**
>
> After inserting only "card", the path c → a → r exists, but "car" was never inserted. Without the flag, `search("car")` would wrongly return `True`. Conversely, after inserting "car" and "card", the node for "car" has a child, so "is a leaf" is not a test for "is a word" either. The flag is the only correct test.

- **Size.** Every node except the root is created by one character of one inserted word, and at most one node per character, so a trie of words with `S` characters in total has **at most `S + 1` nodes**. Shared prefixes make it fewer: in the running example `S = 18` but there are 10 nodes.
- **Height** is the length of the longest word.
- **Order.** The children of a node are not ordered by the structure itself. If you need words in alphabetical order, visit each node's children in sorted order (or store them in a 26-slot array, which is sorted by construction).

## Insert, search and prefix search

**Insert `w`.** Start at the root. For each character, follow the child for it, creating the child if it is missing. At the last node, set `is_end = True`. Inserting a word that is already present changes nothing.

**Walk `s`.** Start at the root and follow the child for each character; if a child is missing, stop and report "no node". Both queries are one walk:

- `search(w)`: walk `w`; the answer is "the walk succeeded and the final node has `is_end`".
- `starts_with(p)`: walk `p`; the answer is "the walk succeeded". Every node lies on the path of some inserted word (nodes are only created by insertions, and deletion removes unused ones), so reaching a node proves that a word with that prefix exists.

```text
tree, children indented under their parent:
·
  c *
    a *
      r
        d
        e
      t
  d
    o
      g
* = highlighted
```

Walking "ca" (ringed path) reaches a node with `is_end = False`: `search("ca")` is `False`, `starts_with("ca")` is `True`. Walking "cart" fails at the fourth character: there is no "t" below "car".

**Cost.** Each character costs one dict lookup or insertion, `O(1)` on average, so all three operations are `O(L)` for a word of length `L`, whatever the number of stored words. Compare a hash set: looking up `w` is also `O(L)`, because hashing a string reads every character. A trie is not faster than a set for exact lookups; it is faster for everything involving prefixes.

## Counts, autocomplete, longest prefix and deletion

**Counting words with a prefix.** Give every node a counter `count`: the number of stored words whose path passes through it. Insertion of a **new** word adds 1 to the counter of every node on its path. Then "how many words start with `p`?" is the counter of the node reached by `p`, in `O(|p|)`. (If the same word can be inserted twice and should count twice, also keep a per-node `end_count` instead of a boolean flag; that is the mastery challenge.)

**Autocomplete.** Walk to the node of the prefix, then do a depth-first traversal of its subtree, extending a path of characters, and output the path whenever a node has `is_end`. Visiting children in sorted order and outputting a node **before** its descendants gives lexicographic order, because a word comes before all of its extensions ("car" < "card"). The cost is `O(|p|)` to reach the node plus the size of the subtree visited; with a limit of `k` results, the traversal can stop early.

**Longest stored prefix of `s`.** Walk `s` as far as the trie allows and remember the last position where a node had `is_end`. This is how routers pick a route: among all stored network prefixes that match an address, the most specific (longest) one wins. One walk, `O(|s|)`.

**Deletion.** To delete `w`, walk it; if it is not stored, do nothing. Otherwise clear `is_end` on its last node. That alone is correct, but it leaves nodes that no longer lie on any word's path, which would make `starts_with` lie. So **prune**: walking back up from the last node, remove a node from its parent while it has no children and is not the end of another word. Stop at the first node that is still needed.

> **Why pruning keeps starts_with correct**
>
> **Invariant:** every node other than the root has a word end in its subtree (itself or a descendant). Insertion keeps it: the new word's end is in the subtree of every node on its path. Deletion breaks it only for the nodes on the deleted word's path whose subtree contained no other word end. Such a node has no word end in its own subtree, so in particular none of its children's subtrees contains one; by the invariant for those children, it has no children left once we prune from the bottom up. So these are exactly the nodes removed by the pruning loop, which goes bottom-up and stops at the first node that has a child or is a word end (every node above it then has a word end below). With the invariant, reaching the node for `p` means some stored word starts with `p`. ∎

## Memory, dict or array children, and when not to use a trie

Tries trade memory for speed, and in Python the trade is steep. Each node is an object plus a dict of children. **Measured** (CPython 3.13, 99,770 distinct random lowercase words of length 4–10, 699,175 characters): the trie had 407,791 nodes. With dict children (and `__slots__`), it used **87 MB**, about 214 bytes per node; with 26-slot list children, **127 MB**, about 312 bytes per node. The same words in a `set` used about 4 MB for the table plus 6 MB for the strings: **about 10 MB in total.** The trie was nearly nine times larger.

Random words share prefixes only near the root, so this is close to the worst case (0.58 nodes per character). Real vocabularies share many more prefixes ("inter-", "un-", "re-"), so they need fewer nodes per character. Still, a node is far larger than the one character it stands for.

Arrays are the textbook choice for a fixed small alphabet in C or Java; in Python, dicts are usually smaller and work for any alphabet.

| Children as | Child lookup | Memory per node | Order |
| --- | --- | --- | --- |
| `dict` | `O(1)` average | proportional to the number of children | insertion order; sort to list alphabetically |
| array of 26 (`[None] * 26`) | `O(1)` worst case, index `ord(ch) - 97` | 26 slots even if empty | alphabetical by construction |
| dict of dicts (no node class) | `O(1)` average | one dict per node; mark ends with a special key | insertion order |

**Speed, measured** on the same words: 1,000 "how many words start with `p`?" queries for 3-letter prefixes took **1.8 ms** with a counting trie, **4.3 ms** with two `bisect` calls on a sorted list, and **14.8 s** by scanning every word with `startswith`. Building was the other way round: inserting all the words into the trie took 1.95 s, while `sorted` took 0.12 s.

- **Use a trie** when queries are about prefixes and words keep arriving; when an algorithm extends a prefix one character at a time and must know at once whether any word continues it (grid word search, wildcards, word breaking); for longest-prefix matching; and when per-node data (counts, top suggestions) must be attached to prefixes.
- **Use a hash set** when you only need exact membership. It is smaller, simpler and just as fast.
- **Use a sorted list with `bisect`** when the word list is fixed and the queries are prefix counts or ranges: all words starting with `p` form one contiguous block, found with two binary searches.

## Compressed tries, binary tries and other relatives

*Advanced/Optional*

- **Compressed trie (radix tree, Patricia trie).** Chains of nodes with one child and no word end are merged into a single edge labelled with a string. Every remaining node is a word end or has at least two children, which bounds the node count by about `2N` for `N` words instead of `S + 1`. Used in routing tables and in many key-value stores.
- **Ternary search tree.** Each node holds one character and three children: less, equal, greater. It is a BST over characters at each level, so it uses constant memory per node regardless of the alphabet, at the cost of `O(log σ)` steps per character for an alphabet of size `σ`.
- **Binary (bitwise) trie.** Store integers as fixed-length bit strings, most significant bit first; each node has two children, 0 and 1. "The stored number with the largest XOR against `x`" becomes a greedy walk that prefers the opposite bit at each level: `O(B)` for `B`-bit numbers ([Bit Manipulation](https://sanoy24.github.io/dsa-academy-site/bit-manipulation/index.md)).
- **Suffix trie.** Inserting all suffixes of a text lets you test "is `p` a substring?" in `O(|p|)`, but has `O(n²)` nodes. Suffix trees and suffix arrays get the same power in linear space ([Suffix Arrays and Manacher's Algorithm](https://sanoy24.github.io/dsa-academy-site/advanced-strings/index.md)).
- **Aho-Corasick.** A trie of many patterns plus "failure links" (the KMP idea, [KMP and the Z-Algorithm](https://sanoy24.github.io/dsa-academy-site/kmp-and-z/index.md)) finds every occurrence of every pattern in one pass over a text. It powers tools like `fgrep` with many patterns and virus scanners.

## See it

```text
tree, children indented under their parent:
·
  c
    a
      r *
        d *
        e *
      t *
  d
    o *
      g *
* = highlighted
```

The running example: *car, card, care, cat, do, dog*. Ringed nodes end a word. 10 nodes for 18 characters, because shared prefixes are stored once.

```text
tree, children indented under their parent:
·
  i *
    n *
      n *
  t
    e
      a *
      n *
    o *
* = highlighted
```

The intro's question: *tea, ten, to, inn, in, i* give 9 nodes. "i" and "in" are ringed on the path of "inn" without adding nodes.

```text
tree, children indented under their parent:
·
  c
    a
      r *
        e *
  d
    o *
* = highlighted
```

After deleting "card", "cat" and "dog" from the running example: their private nodes (d, t, g) were pruned, and pruning stopped at r and o because "car" and "do" still end there.

## The code

### Listing 1: A trie: insert, search, starts_with

```python
class TrieNode:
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
print(t.search("cart"), t.starts_with(""), t.search(""))      # False True False
```

- Lines 1–6: A node holds a dict from character to child and the end-of-word flag. `__slots__` stops Python from giving every node its own attribute dict, which saves memory when there are hundreds of thousands of nodes.
- Lines 8–10: The root is an ordinary node that stands for the empty string. It is never removed.
- Lines 12–18: **Insert:** follow the child for each character, creating it when missing, then mark the last node. Inserting the same word twice only sets the flag again.
- Lines 20–27: **Walk:** one dict lookup per character. `get` returns `None` for a missing child; using `setdefault` or `children[ch] = …` here would create nodes during a search and corrupt the trie.
- Lines 29–34: `search` needs the walk to succeed **and** the flag; `starts_with` only needs the walk to succeed. Both are `O(L)`.
- Lines 36–40: "ca" is a prefix but not a word; "cart" falls off the trie at "t". The empty prefix reaches the root, so it is a prefix of everything; the empty word was never inserted, so `search("")` is `False`.

### Listing 2: Autocomplete and longest stored prefix

```python
class TrieNode:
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
print(longest_prefix_of(root, "cards"), longest_prefix_of(root, "cab"))   # card None
```

- Lines 8–17: `build` inserts every word, exactly like `Trie.insert` in listing 1.
- Lines 19–26: Walk to the node of the prefix. If the walk falls off the trie, no word has this prefix. `path` holds the characters of the current node's string, starting with the prefix itself.
- Lines 28–36: Depth-first traversal. A node is reported **before** its children, and children are visited in sorted order, so the output is lexicographic: "car" before "card", "card" before "care". `path.append` / `path.pop` keeps one list instead of building a new string per node; `"".join(path)` is paid only for actual words.
- Lines 29–30: With a limit, stop as soon as enough words were found. Each remaining call returns at once, so the work is proportional to the part of the subtree visited before the limit was reached, plus the path back up.
- Lines 41–50: Walk `s` as far as possible, remembering the last position where a word ended. `best = 0` means the empty word is stored; `-1` means no stored word is a prefix.
- Lines 52–55: From the root with limit 3 we get the three smallest words. "cards" has the stored prefixes "car" and "card"; the longer wins. "cab" leaves the trie after "ca" without passing a word end.

### Listing 3: Deleting a word, with pruning

```python
class TrieNode:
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
print(delete(root, "ca"), delete(root, "cart")) # False False
```

- Lines 16–25: Walk the word, recording each (parent, character) pair: that is the route back up, since nodes have no parent pointers. A missing child means the word is not stored.
- Lines 26–28: Reaching a node without the flag means `word` is only a prefix of stored words (like "ca"). Otherwise clear the flag: from now on `search(word)` is `False`.
- Lines 29–34: **Prune** from the bottom: remove the child while it is not a word end and has no children. The first node that is still needed stops the loop; everything above it is needed too, because its subtree contains that node's word.
- Lines 36–37: Counts nodes recursively, including the root.
- Lines 42–45: Deleting "car" only clears a flag, because "card" and "care" pass through its node. Deleting "card" removes its private node "d". "ca" is not a stored word, and "cart" is not even a path.

### Listing 4: Dict children versus 26-slot arrays: measuring memory [Advanced]

```python
import random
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
print(d, a, s)       # 19.2 28.8 2.1 (MB): dict trie, array trie, set table
```

- Lines 4–14: Two node layouts. The array version reserves 26 references per node even when almost all are `None`: 26 × 8 bytes plus the list header.
- Lines 16–31: The same insertion, keyed by character or by index `ord(ch) - ord("a")`. The array version only works for lowercase letters; the dict version works for any characters.
- Lines 33–38: `tracemalloc` counts the bytes allocated while `make()` runs and are still alive. The result must stay referenced (`kept`) until the size is read.
- Lines 46–53: For 20,000 random words (measured: 19.2 MB, 28.8 MB and 2.1 MB) the array trie is about 1.5 times the dict trie, and both are many times the set. (The strings exist before the set is built, so `s` is only the table; add their size for a fair total.)

## What it costs

| Operation | Best | Average | Worst | Space | Why |
| --- | --- | --- | --- | --- | --- |
| insert a word of length `L` | `O(L)` | `O(L)` | `O(L)` | `O(L)` new nodes at most | One child lookup or creation per character; dict operations are `O(1)` on average (array children make it `O(1)` worst case). Characters already on the path add no nodes. |
| `search(w)` / `starts_with(p)` | `O(1)` (first character missing) | – | `O(L)` | `O(1)` | One lookup per character until the walk ends or falls off. Independent of the number of stored words `N`. |
| count words with prefix `p` | – | – | `O(\|p\|)` | `O(1)` extra per node | Walk `p` and read the node's counter. Each insert of a new word adds 1 to `L` counters, so inserts stay `O(L)`. |
| list words with prefix `p` | – | – | `O(\|p\| + M log σ)` | `O(h)` recursion | `M` is the number of nodes in the prefix's subtree, `σ` the alphabet size: every node is visited once and its children are sorted. With array children there is no sorting: `O(\|p\| + σM)` slot checks. Stopping after `k` results visits only part of the subtree. |
| longest stored prefix of `s` | – | – | `O(\|s\|)` | `O(1)` | One walk, remembering the last word end. |
| delete a word of length `L` | – | – | `O(L)` | `O(L)` for the path | One walk down to clear the flag, one walk back up to prune. |
| build from words with `S` characters | – | – | `O(S)` | `O(S)` nodes, at most `S + 1` | Each character creates at most one node. Measured 1.95 s for 700,000 characters in CPython, against 0.12 s to sort the same words. |
| wildcard search (`.` matches any letter) | – | – | `O(min(S, σ^L))` | `O(L)` recursion | Each `.` branches into every child, so a pattern of `L` dots may visit every node down to depth `L`, but never more than the whole trie. |

**Theory against practice.** The trie's `O(L)` bounds beat a sorted list's `O(L log N)`, and the measured prefix counts agree (1.8 ms against 4.3 ms per 1,000 queries). But in Python each node is a few hundred bytes and building is pure-Python code, so a trie of a large dictionary can use ten times the memory of a set and take ten times longer to build than a sort. Choose it for the operations it makes cheap, not by default.

## Worked examples

### Building a trie and counting its nodes

Insert *car, card, care, cat, do, dog* in that order. Which inserts create nodes, and how many nodes are there at the end?

**Step 1.** **"car"**: the root has no child "c", so create c, then a, then r, and mark r. 3 new nodes (4 with the root).

```text
tree, children indented under their parent:
·
  c
    a
      r *
* = highlighted
```

**Step 2.** **"card"**: c, a, r exist; create d and mark it. 1 new node. **"care"**: c, a, r exist; create e. 1 new node. **"cat"**: c, a exist; create t. 1 new node.

**Step 3.** **"do"**: the root has no "d": create d and o, mark o. 2 new nodes. **"dog"**: d, o exist; create g. 1 new node.

**Step 4.** **Total:** 1 (root) + 3 + 1 + 1 + 1 + 2 + 1 = **10 nodes**, for 18 characters. Each node is one distinct non-empty prefix: c, ca, car, card, care, cat, d, do, dog, plus the root.

```text
tree, children indented under their parent:
·
  c
    a
      r *
        d *
        e *
      t *
  d
    o *
      g *
* = highlighted
```

**Takeaway:** Nodes = 1 + the number of distinct non-empty prefixes of the stored words, never more than 1 + the total number of characters.

### search versus starts_with

In the trie of the running example, evaluate `search("ca")`, `starts_with("ca")`, `search("car")`, `search("cart")` and `starts_with("do")`.

**Step 1.** **Walk "ca":** root → c → a. The walk succeeds and ends at the node for "ca", whose flag is `False`. So `search("ca")` is `False` and `starts_with("ca")` is `True`.

```text
tree, children indented under their parent:
·
  c *
    a *
      r
        d
        e
      t
  d
    o
      g
* = highlighted
```

**Step 2.** **Walk "car":** one more step to r, which is marked: `search("car")` is `True`. It is also a prefix of "card" and "care"; the flag and the children are independent.

**Step 3.** **Walk "cart":** after r, the node has children d and e but no t: the walk returns `None`, so `search("cart")` is `False` (and so would be `starts_with("cart")`).

**Step 4.** **Walk "do":** root → d → o, which exists: `starts_with("do")` is `True`. It happens to be a word too, which `starts_with` does not care about.

**Takeaway:** Both queries are the same walk. `search` adds one check at the end: the flag.

### Deleting with pruning

Starting from the running example, delete "card", then "cat", then "car", then "dog". Which nodes are removed each time?

**Step 1.** **delete("card")**: walk c, a, r, d; d is marked, so clear it. Prune bottom-up: d has no children and is not an end: remove it. Next r: it is an end ("car"): stop. Removed: d.

```text
tree, children indented under their parent:
·
  c
    a
      r *
        e
      t
  d
    o
      g
* = highlighted
```

**Step 2.** **delete("cat")**: clear t's flag; t has no children: remove it. Next a: not an end but has a child (r): stop. Removed: t.

**Step 3.** **delete("car")**: clear r's flag. r still has the child e ("care"): stop at once. Removed: nothing; "car" is gone but its node stays on the path of "care".

**Step 4.** **delete("dog")**: clear g, remove it; o is an end ("do"): stop. Final trie: c → a → r → e and d → o, with ends at "care" and "do". 7 nodes.

```text
tree, children indented under their parent:
·
  c
    a
      r
        e *
  d
    o *
* = highlighted
```

**Takeaway:** Pruning removes exactly the nodes that only the deleted word used: it climbs from the bottom and stops at the first node that is an end or has another child.

### Wildcard search, step by step

A query may contain `.`, which matches any one letter. In the running example, trace `match(".o.")` and `match("..g.")`, where `match(node, i)` asks whether the rest of the pattern from position `i` can be spelled below `node`.

**Step 1.** **".o."**: at the root, `.` branches into every child, in the order c, d. **Branch c:** the next pattern character is "o", but c has only the child a: dead end, return `False`.

```text
tree, children indented under their parent:
·
  c *
    a
      r
        d
        e
      t
  d *
    o
      g
* = highlighted
```

**Step 2.** **Branch d:** "o" leads to the node "do". The last character `.` branches into its children: g. The pattern is used up at g, which is an end: return `True`. The root's loop stops at the first success.

```text
tree, children indented under their parent:
·
  c
    a
      r
        d
        e
      t
  d *
    o *
      g *
* = highlighted
```

**Step 3.** **"..g."**: root `.` → c, then `.` → a; "g" is not a child of a: `False`. Back at the root, `.` → d, then `.` → o; "g" leads to "dog"; the final `.` needs a child of g, and g has none: `False`. Every branch failed, so the answer is `False`.

**Step 4.** **Cost.** A letter follows one edge; a `.` tries every child. The work is bounded by the number of trie nodes at depth at most `L` that match the fixed letters: never more than the whole trie, and usually far less because fixed letters prune whole subtrees.

**Takeaway:** Wildcards turn the walk into a depth-first search: a letter is one edge, a `.` is a loop over children, and the search stops at the first full match.

## Mistakes and edge cases

### No end-of-word flag

Treating "the path exists" as "the word is stored" makes `search("ca")` true after inserting "car". Treating "the node is a leaf" as "the word is stored" makes `search("car")` false after inserting "car" and "card". Keep a flag (or a count) on the node.

### Creating nodes while searching

`node = node.children.setdefault(ch, TrieNode())` is fine in insert but wrong in search: it creates the path of every queried string, so later `starts_with` calls report prefixes no word has. Search must only read: use `get` and stop on `None`.

### Deleting without pruning, or pruning too much

Only clearing the flag leaves dead branches, so `starts_with("car")` stays `True` after the only word through it is deleted. Removing the whole path, on the other hand, destroys other words: deleting "card" must not remove r, the end of "car". Prune bottom-up and stop at the first node that is an end or still has a child.

### "A trie is faster than a hash set for lookups"

Both look up a word of length `L` in `O(L)`: the set hashes every character, the trie follows one edge per character. In Python the set is faster in practice (hashing runs in C) and uses a fraction of the memory. The trie's advantage is prefixes: counting, listing and extending them.

### The empty string, repeated words and case

The empty string is a prefix of every word and ends at the root: `starts_with("")` is `True`, and `search("")` is `True` only if `""` was inserted. Inserting a word twice should not double-count it unless the problem asks for a multiset. Decide whether "Car" and "car" are the same word and normalise before inserting.

### Recursion depth on long words

Recursive traversals go one level per character. Words longer than about 1,000 characters (DNA reads, URLs) hit Python's recursion limit; use an explicit stack for collection and deletion on such data.

### Reaching for a trie when the problem only needs a set

If every query is an exact lookup, a set is the answer. Say what makes the trie necessary (prefix queries, character-by-character extension, wildcards) before building one, and mention the sorted-list-with-`bisect` alternative for static word lists.

## Summary

- A **trie** is a rooted tree whose edges are labelled with characters. Each node stands for the prefix spelled by its path; words that share a prefix share its path.
- A node stores **children** (a dict from character to node) and an **end-of-word flag**. A word is stored exactly when its path exists *and* its last node is flagged; neither "path exists" nor "is a leaf" is a correct test.
- **insert, search, starts_with** are one walk each: `O(L)` for a string of length `L`, independent of the number of words. Search must only read (`get`), never create nodes.
- **Extras:** a `passing` count per node answers "how many words start with `p`?" in `O(|p|)`; DFS with sorted children and pre-order output gives autocomplete in lexicographic order; remembering the last flagged node gives the longest stored prefix.
- **Delete:** clear the flag, then prune bottom-up while a node is not an end and has no children. Invariant: every non-root node has a word end in its subtree.
- **Size:** at most `S + 1` nodes for `S` characters. In CPython, ≈ 200 bytes per node with dict children: nearly 10× a set for random words (measured 87 MB against ≈ 10 MB).
- **Choose:** set for exact lookups; sorted list + `bisect` for a fixed list with prefix ranges; trie for growing word sets, character-by-character algorithms (Word Search II, wildcards, word break) and per-prefix data.
- **Variants:** compressed (radix) tries, ternary search trees, binary tries for XOR, suffix tries, Aho-Corasick. [Advanced]

### Templates

#### Trie as a dict of dicts

```python
root = {}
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
# starts_with(p): walk(p) is not None
```

#### Words under a node, in lexicographic order

```python
def collect(node, path, out):
    if "$" in node:
        out.append("".join(path))   # a word before its extensions
    for ch in sorted(k for k in node if k != "$"):
        path.append(ch)
        collect(node[ch], path, out)
        path.pop()
```

## Practice problems

### Implement a trie

- Level: beginner
- Patterns: Trie
- On the page: https://sanoy24.github.io/dsa-academy-site/tries/#pr-tries-implement-trie

Implement a class `Trie` with `insert(word)`, `search(word)` (is `word` stored?) and `starts_with(prefix)` (is some stored word prefixed by `prefix`?). Every string is a prefix of itself, and `""` is a prefix of every string.

#### Examples

```text
insert("apple"); search("apple"); search("app"); starts_with("app")
=> True, False, True

insert("app"); search("app")
=> True
```

#### Constraints

- `1 ≤ |word| ≤ 2000`
- lowercase letters
- up to `3 × 10⁴` calls

#### Hints

1. A set of words answers `search`. What would you need to store to answer `starts_with` with a set too, and what does that cost?
2. Share the prefixes: a node per prefix, an edge per character.
3. A node needs a children dict and a flag saying whether a word ends there.

#### Brute force

Keep a set of words and a set of **every prefix** of every word. Each insert adds `L + 1` prefixes, each a new string of up to `L` characters.

```python
class Trie:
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
        return prefix in self.prefixes
```

Time: `O(L²)` per insert (slicing and hashing `L` prefixes), `O(L)` per query. Space: `O(Σ L²)` characters in the worst case.

#### Optimized solution

A trie: one node per distinct prefix, shared between words.

```python
class TrieNode:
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
        return self._walk(prefix) is not None
```

Time: `O(L)` per operation. Space: `O(S)` nodes for `S` inserted characters.

#### Why it works

Every node corresponds to exactly one string (the characters on its path), and the nodes present are exactly the prefixes of inserted words, because insert creates the whole path of each word and nothing else creates nodes. So the walk of `p` succeeds if and only if `p` is a prefix of an inserted word, which is `starts_with`. `search` additionally requires the flag, which insert sets exactly on the nodes of inserted words. The brute force stores the same two sets explicitly; the trie stores each shared prefix once.

### Replace words by their shortest root

- Level: easy
- Patterns: Trie
- On the page: https://sanoy24.github.io/dsa-academy-site/tries/#pr-tries-replace-words

Given a list of roots and a sentence of space-separated words, replace every word that has a root as a prefix by the **shortest** such root. Words without a root stay unchanged. Return the new sentence.

#### Examples

```text
roots = ["cat", "bat", "rat"], sentence = "the cattle was rattled by the battery"
=> "the cat was rat by the bat"

roots = ["a", "b", "c"], sentence = "aadsfasf absbs bbab cadsfafs"
=> "a a b c"
```

#### Constraints

- `1 ≤` number of roots `≤ 1000`
- roots and words have length `1 … 100`
- the sentence has up to `10⁶` characters

#### Hints

1. For one word, which prefixes do you need to test, and in which order to find the shortest root first?
2. Testing each prefix in a set costs `O(L)` to slice and hash it, `O(L²)` per word. Can one walk test all prefixes at once?
3. Put the roots in a trie. Walk the word and stop at the first node marked as a root end.

#### Brute force

For each word, try its prefixes from shortest to longest in a set of roots.

```python
def replace_words(roots, sentence):
    roots = set(roots)
    out = []
    for w in sentence.split():
        for i in range(1, len(w) + 1):
            if w[:i] in roots:
                w = w[:i]
                break
        out.append(w)
    return " ".join(out)
```

Time: `O(Σ L²)` over the words of the sentence. Space: `O(R)` for the roots.

#### Optimized solution

A trie of the roots; walk each word and stop at the first root end.

```python
def replace_words(roots, sentence):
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

    return " ".join(shortest_root(w) for w in sentence.split())
```

Time: `O(R + S)` for `R` root characters and `S` sentence characters. Space: `O(R)`.

#### Why it works

The trie of the roots contains the node for `w[:i + 1]` exactly when that string is a prefix of some root, and that node holds `"$"` exactly when it is a root. The walk visits the prefixes of `w` in increasing length and stops at the first one that is a root, which is therefore the shortest. If the walk leaves the trie, no longer prefix can be a root either (it would be a prefix of a root too). Each character of the sentence is looked at once. The dict-of-dicts trie with a `"$"` key works here because roots contain only letters; with arbitrary characters, use a node class.

### Dictionary with wildcard search

- Level: medium
- Patterns: Trie, Graph DFS
- On the page: https://sanoy24.github.io/dsa-academy-site/tries/#pr-tries-wildcard-dictionary

Design `WordDictionary` with `add_word(word)` and `search(pattern)`, where `pattern` may contain `.` to match any single letter. `search` returns whether some added word matches the whole pattern.

#### Examples

```text
add "bad", "dad", "mad"; search "pad", "bad", ".ad", "b.."
=> False, True, True, True

add "a"; search ".", "..", "a."
=> True, False, False
```

#### Constraints

- `1 ≤ |word| ≤ 25`
- patterns have at most 2 dots
- up to `10⁴` calls

#### Hints

1. Without dots this is `search` in a trie. What should a `.` do at a node?
2. Try every child for a `.`, and succeed if any of them succeeds: a recursive function `match(node, i)`.
3. Stop at the first success; and remember the flag when the pattern is used up.

#### Brute force

Keep a list of words; compare the pattern with every word of the same length, character by character.

```python
class WordDictionary:
    def __init__(self):
        self.words = []

    def add_word(self, word):
        self.words.append(word)

    def search(self, pattern):
        return any(len(w) == len(pattern) and
                   all(p == "." or p == c for p, c in zip(pattern, w))
                   for w in self.words)
```

Time: `O(N · L)` per search. Space: `O(S)`.

#### Optimized solution

A trie; `search` is a depth-first match that follows one edge for a letter and every edge for a dot.

```python
class WordDictionary:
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
        return match(self.root, 0)
```

Time: `O(L)` without dots; `O(σ^d · L)` with `d` dots, never more than the trie size. Space: `O(L)` recursion.

#### Why it works

**Claim:** `match(node, i)` is true exactly when some added word, written as (string of `node`) + `x`, has `x` matching `pattern[i:]`. By induction on the remaining length: when nothing remains, it must be a word end. A letter can only continue through the child for that letter. A dot can continue through any child (letters only; the `"$"` marker is skipped), and the word exists if it exists below one of them. `any` stops at the first success. With at most 2 dots and an alphabet of 26 letters, at most `26² = 676` branches are explored per query, each `O(L)`.

### Word Search II

- Level: hard
- Patterns: Trie, Backtracking, Graph DFS
- On the page: https://sanoy24.github.io/dsa-academy-site/tries/#pr-tries-word-search-ii

Given an `R × C` grid of letters and a list of words, return every word (once) that can be spelled by a path of horizontally or vertically adjacent cells, using each cell at most once per word. Any order.

#### Examples

```text
board = [["o","a","a","n"],["e","t","a","e"],["i","h","k","r"],["i","f","l","v"]], words = ["oath","pea","eat","rain"]
=> ["eat", "oath"]

board = [["a","b"],["c","d"]], words = ["abcb"]
=> []
```

- Spelling it would need to reuse the cell "b".

#### Constraints

- `1 ≤ R, C ≤ 12`
- `1 ≤` number of words `≤ 3 × 10⁴`
- `1 ≤ |word| ≤ 10`

#### Hints

1. Searching for one word is a depth-first search from every cell. Doing it separately for each of `3 × 10⁴` words repeats the same paths.
2. Search for **all** words at once: walk the grid and a trie of the words together. A grid path is worth extending only while its letters are a prefix of some word.
3. Store the whole word at its end node, report it once (then remove it), and prune trie branches whose words have all been found.

#### Brute force

For each distinct word, run a backtracking search from every cell.

```python
def find_words(board, words):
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

    return [w for w in set(words) if exist(w)]
```

Time: `O(W · R · C · 3^L)` for `W` words of length up to `L`. Space: `O(L)` recursion.

#### Optimized solution

One backtracking search from every cell, guided by a trie of all words; found words are removed and empty branches pruned.

```python
def find_words(board, words):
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
    return found
```

Time: `O(R · C · 4 · 3^(L−1))` in the worst case, independent of `W`; far less with pruning. Space: `O(total word length)` for the trie, `O(L)` recursion.

#### Why it works

**Invariant:** when `dfs(r, c, parent)` runs, the path from the starting cell to `(r, c)` spells the string of `node = parent[ch]`, uses distinct cells (used cells hold `"#"`, which is never a trie key), and that string is a prefix of some word not yet found. A path is extended only to an unused neighbour whose letter is a child of `node`, so every path explored is a prefix of a remaining word, and every grid path spelling a word is explored (the search tries every start cell and every valid neighbour). Popping `"$"` reports each word once even if several paths spell it.

**Pruning** is safe: a trie node with no keys has no remaining word below it, so no future path can find anything through it. Its removal keeps later searches from re-entering finished branches; on boards full of one letter this is the difference between finishing in milliseconds and timing out. The brute force repeats a full grid search per word, so its cost multiplies by `W`; the trie version explores each useful grid path once for all words together.

### Search suggestions

- Level: interview
- Patterns: Trie, Sort first
- On the page: https://sanoy24.github.io/dsa-academy-site/tries/#pr-tries-search-suggestions

Given a list of product names and a search word typed one letter at a time, return, after each letter, the (up to) three lexicographically smallest products that start with the typed prefix.

#### Examples

```text
products = ["mobile","mouse","moneypot","monitor","mousepad"], word = "mouse"
=> [["mobile","moneypot","monitor"], ["mobile","moneypot","monitor"], ["mouse","mousepad"], ["mouse","mousepad"], ["mouse","mousepad"]]

products = ["havana"], word = "tatiana"
=> [[], [], [], [], [], [], []]
```

#### Constraints

- `1 ≤` number of products `≤ 1000`
- total product length `≤ 2 × 10⁴`
- `1 ≤ |word| ≤ 1000`

#### Hints

1. For each prefix you could filter and sort all products: correct but repeated work.
2. Sort the products once. Then the first three that match a prefix are the answer for it.
3. Insert the sorted products into a trie, and let every node keep a list of the first three words that passed through it.
4. Once the typed prefix leaves the trie, every later answer is empty.

#### Brute force

For each prefix, filter the products and sort the matches.

```python
def suggested_products(products, word):
    out = []
    for i in range(1, len(word) + 1):
        p = word[:i]
        out.append(sorted(x for x in products if x.startswith(p))[:3])
    return out
```

Time: `O(|word| · (P + n log n))` for `P` product characters. Space: `O(n)` per prefix.

#### Optimized solution

Sort the products, insert them into a trie in that order, and keep the first three words at every node.

```python
def suggested_products(products, word):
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
    return out
```

Time: `O(n log n · m + P + |word|)` for `n` products of length up to `m`. Space: `O(P)` nodes, each with at most 3 references.

#### Why it works

The products are inserted in increasing order, and a product passes through the node of prefix `p` exactly when it starts with `p`. So the words reaching a node arrive in sorted order, and the first three kept there are the three smallest products with that prefix. Answering is a walk of the search word, `O(1)` per letter after the build. A `"words"` key cannot clash with a letter key because it has five characters. **Alternative:** sort the products and, for each prefix, `bisect_left` to the first product `≥` the prefix, then check the next three; `O(n log n · m + |word| · m log n)` with no trie. Mention it: it uses less memory and is easy to get right.

Next chapter: [Linear and Binary Search](https://sanoy24.github.io/dsa-academy-site/binary-search/index.md)
