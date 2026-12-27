---
title: "Suffix Arrays and Manacher's Algorithm"
description: "Longest palindromes in linear time, suffix and LCP arrays with Kasai’s algorithm, and matching a whole dictionary at once. 7 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/advanced-strings/
chapter: 89
part: "Advanced Topics"
label: Advanced/Optional
prerequisites: ["kmp-and-z","string-hashing"]
updated: 2026-12-24
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Suffix Arrays and Manacher's Algorithm

Substring structure and longest palindromes in linear time.

Chapter 89 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Find **all** palindromic substrings (as one radius per centre) in `O(n)` with **Manacher's algorithm**, and prove it.
- Build a **suffix array** by doubling in `O(n log² n)` and explain why sorting copies of the suffixes is too expensive.
- Search any pattern in `O(m log n)`, because its occurrences form a contiguous range of the suffix array.
- Compute the **LCP array** with Kasai's algorithm in `O(n)`, and prove that the common prefix shrinks by at most 1 per step.
- Use suffix array and LCP to count distinct substrings and to find repeated and common substrings.
- Find many patterns in one pass with **Aho-Corasick**, with failure links and output links.
- Choose among hashing, KMP, Z, Manacher, suffix array and Aho-Corasick from the wording of a task.

**Builds on:**

- [KMP and the Z-Algorithm](https://sanoy24.github.io/dsa-academy-site/kmp-and-z/index.md): You need borders and the fallback along them (Aho-Corasick is KMP on a trie), and the Z-box argument: values inside a known stretch may be copied, comparisons beyond it move its end. Manacher is the same argument with mirrored copies.
- [Rolling Hash and Rabin-Karp](https://sanoy24.github.io/dsa-academy-site/string-hashing/index.md): You need the hash solutions for repeated substrings and substring comparison. This chapter gives the exact counterparts, without any error probability.

## Introduction

A book has an index at the back: all important words in alphabetical order with their page numbers. To find a word you do not read the book. You open the index in the middle and halve the range. The index takes work to build, but it is built once and answers every question afterwards.

A **suffix array** is such an index for **every substring** of a text, not only for selected words, and it is just a list of `n` numbers. It is the main tool of this chapter. Two specialists stand beside it: Manacher's algorithm, which finds all palindromes in one pass, and Aho-Corasick, which searches a whole dictionary at once.

All three rest on a principle you know from KMP and Z: **never compare again what an earlier comparison has already told you.**

**Predict:** Write down all six suffixes of "banana" and sort them alphabetically. At which index does the **smallest** suffix start?

**Answer:** 5. **5**: the suffix "a". Sorted: a (5), ana (3), anana (1), banana (0), na (4), nana (2). The list 5 3 1 0 4 2 is the suffix array. Note that the suffixes that start with "an" stand next to each other.

## Manacher: all palindromes in linear time

A palindrome is determined by its centre and its length, and there are `2n − 1` centres: on a character or between two. Expanding around each centre costs `O(n²)` in total on "aaaa…". The reason is repeated work: inside a large palindrome, the right half is the **mirror image** of the left half, and there we know everything already.

**One kind of centre.** Put a separator before, between and after all characters: "abba" becomes "|a|b|b|a|". Now every palindrome has a character of the new string `t` in the middle: a letter for odd length, a separator for even length. Let `p[i]` be the radius at `i`: the largest `k` such that `t[i - k:i + k + 1]` is a palindrome.

```text
array: [0, 1, 0, 3, 0, 1, 6, 1, 0, 3, 0, 1, 0]
highlighted indexes: 6
```

Radii for "abaaba", that is `t` = "|a|b|a|a|b|a|". The separator in the middle (index 6) has the radius 6: the whole string.

- **The radius is the length** of the palindrome in the original string `s`: the stretch of `2k + 1` characters of `t` begins and ends with a separator, so it contains `k` letters.
- **The start in `s`** is `(i - p[i]) // 2`.
- **Is `s[l:r]` a palindrome?** Its centre in `t` is the index `l + r`. So the test is `p[l + r] >= r - l`.
- The separator need not be a special character: two positions with the same distance to a centre have the same parity, so separators are compared only with separators.

**The algorithm.** Remember the palindrome that reaches furthest to the right: centre `c` and right end `r = c + p[c]`. For a new centre `i < r`, the mirror image is `j = 2c − i`. Start with `min(p[j], r − i)` and then expand directly.

> **Why the mirrored value is right, and why the time is O(n)**
>
> Let `c < i < r`, `j = 2c − i` and `w = r − i`. Inside the large palindrome, `t[i + d] == t[j - d]` as long as both positions lie in it, which holds for `|d| ≤ w`.
>
> **Case `p[j] < w`.** The palindrome around `j`, and the two unequal characters that end it, at distance `p[j] + 1 ≤ w`, lie inside the large palindrome. (The palindrome around `j` cannot have ended at the beginning of `t` instead: that would mean `p[j] = j ≥ w`.) The mirror image around `i` has the same characters in reverse order: the same radius. So `p[i] = p[j]` exactly.
>
> **Case `p[j] ≥ w`.** The first `w` steps around `i` are certain by reflection. The character at `r + 1` is unknown: compare directly.
>
> **Time.** Every successful comparison at `i` looks at a position beyond `r` and moves `r` to the right. `r` never decreases and is less than `2n + 1`. Each `i` has at most one failed comparison. Total: `O(n)`. ∎

Compare this with the Z-algorithm: "copy inside the box, at most to its end, then compare" is the same sentence. Only the source is a reflection instead of a shift.

**The result says more than the longest palindrome.** The number of palindromic substrings (counted by position) with centre `i` is `(p[i] + 1) // 2`, so their total number is a sum. Measured for `n = 5000`: on "aaaa…" the expansion took 1.76 s and Manacher 0.006 s. On random text over two letters the expansion was as fast (0.005 s against 0.008 s), as palindromes are short there.

## The suffix array

The **suffix array** `sa` of a string `s` lists the start positions of all suffixes in alphabetical order. `rank` is the inverse: `rank[i]` is the place of the suffix `s[i:]`.

Suffix array of "banana". The last column, explained below, is the length of the common prefix with the row above.

| `r` | `sa[r]` | suffix | `lcp[r]` |
| --- | --- | --- | --- |
| 0 | 5 | a | 0 |
| 1 | 3 | ana | 1 |
| 2 | 1 | anana | 3 |
| 3 | 0 | banana | 0 |
| 4 | 4 | na | 0 |
| 5 | 2 | nana | 2 |

**Why it is an index for all substrings:** every substring is a **prefix of some suffix**. All suffixes that begin with a pattern `p` stand next to each other. (If `x ≤ y ≤ z` and both `x` and `z` begin with `p`, so does `y`: a string outside this group is smaller than all of them or larger than all of them.) So two binary searches find the range, each step comparing at most `m` characters: `O(m log n)` per pattern. The size of the range is the number of occurrences.

**Building it naively:** `sorted(range(n), key=lambda i: s[i:])` is correct and good enough for short strings. But the keys are copies of all suffixes, `n²/2` characters: 200 MB for `n = 20,000`. And comparing two suffixes can take `O(n)` steps, so the worst case is `O(n² log n)`.

**Prefix doubling.** Suppose the suffixes are ranked by their first `k` characters (with equal ranks for equal prefixes). Then the ranking by the first `2k` characters needs only **pairs of numbers**:

```text
key(i) = (rank of i, rank of i + k), with −1 if i + k ≥ n
```

> **Correctness and cost of doubling**
>
> The first `2k` characters of `s[i:]` are the first `k` characters of `s[i:]` followed by the first `k` characters of `s[i + k:]`. Comparing two such blocks means comparing the first halves, and the second halves in case of a tie. By assumption the ranks compare the halves correctly. If `i + k ≥ n`, the second half is empty, and the empty string is smaller than every other: `−1`. So the keys order the suffixes by `2k` characters, and equal keys mean equal blocks.
>
> It starts with single characters, `k = 1`. When all ranks are different, the order is final; this happens at the latest when `k ≥ n`, since all suffixes are different. That is at most `⌈log₂ n⌉ + 1` rounds with one sort each: `O(n log² n)`. With a radix sort of the pairs it would be `O(n log n)`. ∎

There are `O(n)` algorithms (SA-IS, DC3), which are used in libraries. In interviews and contests doubling is the standard. In Python, for random text of `10⁵` letters over a two-letter alphabet, the listing takes about 1.4 s.

## The LCP array and Kasai's algorithm

Let `lcp[r]` be the length of the longest common prefix of the suffixes at the places `r − 1` and `r`. Neighbours in alphabetical order are the most similar suffixes, so this array contains everything about repetitions.

Comparing each pair of neighbours from scratch costs `O(n²)` on "aaaa…". Kasai's idea: process the suffixes **in the order of the text**, `i = 0, 1, 2, …`, not in the order of the array. From one suffix to the next, only the first character is lost.

> **Theorem: if suffix i has h common characters with its predecessor, then suffix i + 1 has at least h − 1 with its own**
>
> For `h ≤ 1` there is nothing to prove. Let `h ≥ 2`, and let `j` be the predecessor of `i` in the suffix array: `s[j:] < s[i:]`, and both begin with the same `h` characters.
>
> Remove the first character of both. It was equal, so the order remains: `s[j + 1:] < s[i + 1:]`, and they still share `h − 1 ≥ 1` characters.
>
> So `j + 1` stands somewhere before `i + 1`. The direct predecessor `y` of `i + 1` lies between them (or is `j + 1`). As shown above, a string between two strings with a common prefix has this prefix too. Hence `y` shares at least `h − 1` characters with `i + 1`. ∎

**Time.** Keep `h` from one suffix to the next, reduced by 1, and only compare from there. `h` falls by at most `n` in total and never exceeds `n`, so it rises by at most `2n`. Each successful comparison raises it, and each suffix has at most one failure: `O(n)`. If `i` is the first in the array, it has no predecessor. Then `h` is already 0: by the proof, `h ≥ 2` at `i − 1` would give `i` a predecessor.

> **Any two suffixes: a range minimum**
>
> For places `a < b`, the common prefix of the two suffixes has the length `min(lcp[a + 1], …, lcp[b])`.
>
> At least: a prefix shared by all neighbours along the way is shared by the ends. At most: whatever the ends share, all strings between them share too, and so do all neighbours. ∎

With a [sparse table](https://sanoy24.github.io/dsa-academy-site/sparse-tables/index.md) over `lcp`, the common prefix of any two suffixes is found in `O(1)`: the exact counterpart of the `O(log n)` method with [hashes](https://sanoy24.github.io/dsa-academy-site/string-hashing/index.md).

## What the two arrays answer

**Longest repeated substring:** the maximum of `lcp`. A string that occurs twice is a common prefix of two suffixes, and by the range-minimum theorem some pair of **neighbours** shares at least as much. For "banana": 3, "ana".

**Occurs at least `k` times:** `k` suffixes with a common prefix can be taken as `k` consecutive ones. So take the minimum of every window of `k − 1` values of `lcp`, and the largest of these minima, with a [monotonic queue](https://sanoy24.github.io/dsa-academy-site/monotonic-queue/index.md).

**Number of different substrings:**

```text
n(n + 1)/2 − (sum of lcp)
```

Go through the suffixes in sorted order. Suffix `sa[r]` has `n − sa[r]` prefixes. Which of them occurred before? A prefix that is shared with any earlier suffix is shared with the direct predecessor too. So exactly the `lcp[r]` shortest ones are old. "banana": `21 − 6 = 15`.

**Longest common substring of two texts:** build the array of `a + "#" + b`, where the separator occurs in neither. The answer is the largest `lcp[r]` for which `sa[r - 1]` and `sa[r]` lie in **different** texts. No common prefix can run across the separator, because it occurs only once.

> **Forgetting the condition "different texts"**
>
> For `a` = "xyxy" and `b` = "z", the largest value of `lcp` is 2 ("xy" twice in `a`), but the texts have nothing in common. Only neighbours from different texts count.

## Aho-Corasick: a dictionary in one pass

Now many patterns are given in advance, and the text comes afterwards. KMP once per pattern costs `O(n)` for each. Aho-Corasick puts all patterns into one [trie](https://sanoy24.github.io/dsa-academy-site/tries/index.md) and generalises the KMP state: instead of "the longest prefix of **the** pattern that ends here", it keeps "the longest prefix of **any** pattern that ends here". That is a node of the trie.

```text
tree, children indented under their parent:
·
  h
    e *
      r
        s *
    i
      s *
  s
    h
      e *
* = highlighted
```

The trie of he, she, his, hers. Marked nodes end a word. Failure links: she → he, sh → h, his → s, hers → s; all others lead to the root.

The **failure link** of a node `v` leads to the longest **proper suffix** of `v`'s string that is also a node. It plays the role of `pi`. In a text that has just read "she", the next character r does not continue "she", but the link leads to "he", and from there to "her".

**Computing the links.** Let `v` be the child of `u` by the character `c`. A proper suffix of `v`'s string that ends in `c` is a proper suffix of `u`'s string, extended by `c`. So go from `u` along the failure links until a node with a child `c` is found: exactly Lemma 2 of [KMP](https://sanoy24.github.io/dsa-academy-site/kmp-and-z/index.md). The links point to shallower nodes, so the nodes must be processed **level by level** (BFS).

**Output links.** When the text has just read "she", the word "he" ends here too. All words that end at the present position lie on the chain of failure links. Walking the whole chain at every character may take many steps without finding anything. So each node also stores the **next node on the chain that ends a word**. Then every step reports a match.

> **Correctness and running time**
>
> **State.** After each character, the state is the longest suffix of the text read so far that is a node. The proof is that of KMP: a node that ends at the new character without this character is a node that ended before, so it is on the chain of the old state, and the chain is searched from long to short.
>
> **Matches.** A word that ends here is a suffix of the text and a node, so it is not longer than the state. Therefore it is a suffix of the state's string, and it lies on its chain. The output links visit exactly the nodes of the chain that end words.
>
> **Search time.** The depth of the state rises by at most 1 per character, and every failure step lowers it: at most `n` failure steps. Plus one step per match: `O(n + occ)`.
>
> **Construction.** Follow one word from the root. The depth of the failure link rises by at most 1 per node, and every step of the search for the next link lowers it. So the word pays at most its length. In total `O(L)`, where `L` is the sum of all lengths (with dictionaries as nodes). ∎

The number of matches `occ` can be large: the words a, aa, aaa, … in the text "aaaa…". If only the **number** of matches or a yes/no answer is wanted, add up counts or pass flags along the links in advance. Then every character costs `O(1)` amortized.

Measured with 1,979 words of 5 to 8 letters and a text of 100,000 letters over a four-letter alphabet: Aho-Corasick needed 0.01 s to build and 0.12 s to find all 55,382 matches in pure Python. A loop with the compiled `text.find` for each word took 0.94 s.

## Further structures

*Advanced/Optional*

A **suffix tree** is the trie of all suffixes with every unbranched path merged into one edge. It has fewer than `2n` nodes and can be built in `O(n)` (Ukkonen). Suffix array and LCP array contain the same information in less memory.

A **suffix automaton** is the smallest automaton that accepts exactly the suffixes of a text. It has at most `2n − 1` states (for `n ≥ 2`), can be built in `O(n)` one character at a time, and answers many of the questions of this chapter in `O(m)` per pattern. It is popular in contests and very rare in interviews. Know that it exists and what it is good for: substring questions on a text that **grows** at the end.

The **Burrows–Wheeler transform**, the basis of `bzip2` and of the programs that align DNA reads to a genome, is read directly from the suffix array (a coding exercise below).

## Choosing among all string tools

| Task | Tool | Time | Remark |
| --- | --- | --- | --- |
| one pattern, one text | `find`, [KMP, Z](https://sanoy24.github.io/dsa-academy-site/kmp-and-z/index.md) | `O(n + m)` | KMP also for streams |
| periods, borders | prefix function | `O(n)` |  |
| suffix or shift against the beginning | Z-function | `O(n)` | also "one error" |
| many patterns known, text arrives | **Aho-Corasick** | `O(L + n + occ)` | streams too |
| text known, patterns arrive | **suffix array** | `O(m log n)` each | build once |
| palindromic substrings | **Manacher** | `O(n)` | subsequences need [DP](https://sanoy24.github.io/dsa-academy-site/string-dp/index.md) |
| equality of arbitrary substrings | [hashing](https://sanoy24.github.io/dsa-academy-site/string-hashing/index.md) | `O(1)` each | small error probability |
| repeated or common substring | suffix array + LCP | `O(n log² n)` | or hashing + binary search |
| number of different substrings | suffix array + LCP | `O(n log² n)` | exact |
| prefixes of dictionary words | [trie](https://sanoy24.github.io/dsa-academy-site/tries/index.md) | `O(m)` |  |

Three questions decide most cases. **What is known in advance**, the patterns or the text? **One pattern or many?** **Must the answer be certain**, or is an error of `10⁻⁹` acceptable for a much shorter program?

**In interviews**, hashing with binary search is often the most practical answer for repeated substrings, and expanding around centres for the longest palindrome. Name the linear method, its idea and its cost. The full code of Manacher or a suffix array is asked for rarely.

## See it

```text
array: [|, a, |, b, |, a, |, a, |, b, |, a, |]
highlighted indexes: 6
```

The string `t` for "abaaba". Every palindrome has its centre on an element.

```text
array: [5, 3, 1, 0, 4, 2]
```

The suffix array of "banana".

```text
array: [0, 1, 3, 0, 0, 2]
highlighted indexes: 2
```

Its LCP array. The maximum 3 belongs to "ana" and "anana": the longest repeated substring is "ana".

```text
tree, children indented under their parent:
·
  h *
    e
      r
        s
    i
      s
  s
    h *
      e
* = highlighted
```

A failure link in the trie of he, she, his, hers: from "sh" (right branch) to "h" (left branch), the longest proper suffix of "sh" that is a node.

## The code

### Listing 1: Manacher's algorithm

```python
def manacher(s):
    """Radii p for t = '|s0|s1|...|'. p[i] is a palindrome length in s."""
    t = '|' + ''.join(c + '|' for c in s)
    n = len(t)
    p = [0] * n
    c = r = 0                               # t[2c - r : r + 1] is the rightmost palindrome
    for i in range(n):
        k = min(p[2 * c - i], r - i) if i < r else 0
        while i - k - 1 >= 0 and i + k + 1 < n and t[i - k - 1] == t[i + k + 1]:
            k += 1
        p[i] = k
        if i + k > r:
            c, r = i, i + k
    return p

def longest_palindrome(s):
    p = manacher(s)
    i = max(range(len(p)), key=lambda i: p[i])
    start = (i - p[i]) // 2
    return s[start:start + p[i]]

print(manacher('abaaba'))                   # [0, 1, 0, 3, 0, 1, 6, 1, 0, 3, 0, 1, 0]
print(longest_palindrome('forgeeksskeegfor'))   # geeksskeeg
print(sum((k + 1) // 2 for k in manacher('aaa')))   # 6
```

- Lines 3–5: `t` has `2n + 1` characters. Letter `i` of `s` stands at index `2i + 1`.
- Line 8: Inside the rightmost palindrome: copy the radius of the mirror position, but at most up to the end `r`.
- Lines 9–10: Expand directly. If the copied radius ended before `r`, the first comparison fails.
- Lines 12–13: Remember the palindrome that reaches furthest to the right, not the longest one.
- Lines 16–20: Back to `s`. `max` returns the first maximum, that is the leftmost longest palindrome.
- Line 24: Counting: "aaa" has the palindromes a (3 times), aa (twice) and aaa.

### Listing 2: Suffix array by doubling, and pattern search

```python
from bisect import bisect_left, bisect_right

def suffix_array(s):
    n, k = len(s), 1
    sa, rank = list(range(n)), [ord(c) for c in s]
    while n > 1:                            # rank orders the suffixes by k characters
        key = [(rank[i], rank[i + k] if i + k < n else -1) for i in range(n)]
        sa.sort(key=lambda i: key[i])       # now by 2k characters
        rank = [0] * n
        for a, b in zip(sa, sa[1:]):
            rank[b] = rank[a] + (key[a] != key[b])
        if rank[sa[-1]] == n - 1:           # all ranks different
            break
        k *= 2
    return sa

def occurrences(s, sa, p):
    """Sorted start positions of the non-empty pattern p."""
    m = len(p)
    lo = bisect_left(sa, p, key=lambda i: s[i:i + m])
    hi = bisect_right(sa, p, key=lambda i: s[i:i + m])
    return sorted(sa[lo:hi])

sa = suffix_array('banana')
print(sa)                                   # [5, 3, 1, 0, 4, 2]
print(occurrences('banana', sa, 'an'))      # [1, 3]
print(occurrences('banana', sa, 'nab'))     # []
```

- Line 5: Ranks by the first character: its code. Ranks need not be consecutive, only ordered.
- Lines 7–8: The key consists of the ranks of the two halves. A suffix without a second half gets `−1` and comes first.
- Lines 9–11: New ranks: suffixes with equal keys share a rank; `True` counts as 1. The first suffix has rank 0.
- Lines 12–14: Stop when nothing is tied, otherwise double.
- Lines 17–22: Cut to `m` characters, the suffixes are still in ascending order, so `bisect` can be used (`key` needs Python 3.10). The range `sa[lo:hi]` contains exactly the suffixes that begin with `p`.

### Listing 3: LCP array with Kasai's algorithm

```python
def lcp_array(s, sa):
    """lcp[r] = common prefix length of the suffixes sa[r - 1] and sa[r]; lcp[0] = 0."""
    n = len(s)
    rank, lcp = [0] * n, [0] * n
    for r, i in enumerate(sa):
        rank[i] = r
    h = 0
    for i in range(n):                      # suffixes in the order of the text
        if rank[i] > 0:
            j = sa[rank[i] - 1]             # the predecessor in sorted order
            while i + h < n and j + h < n and s[i + h] == s[j + h]:
                h += 1
            lcp[rank[i]] = h
            h = max(h - 1, 0)               # suffix i + 1 keeps at least h - 1
    return lcp

s, sa = 'banana', [5, 3, 1, 0, 4, 2]
lcp = lcp_array(s, sa)
print(lcp)                                  # [0, 1, 3, 0, 0, 2]
r = lcp.index(max(lcp))
print(s[sa[r]:sa[r] + lcp[r]])              # ana
print(len(s) * (len(s) + 1) // 2 - sum(lcp))   # 15
```

- Lines 5–6: The inverse of the suffix array.
- Lines 8–10: The loop runs over the text positions, and the results are stored by rank.
- Lines 11–13: The first `h` characters are known to agree, so the comparison continues behind them.
- Line 14: The theorem: one character is lost, no more. For the first suffix in the array nothing is done; `h` is 0 there.
- Lines 20–22: Two applications: the longest repeated substring and the number of different substrings.

### Listing 4: Aho-Corasick

```python
class AhoCorasick:
    """Finds all occurrences of all (non-empty) words in one pass."""
    def __init__(self, words):
        self.next, self.words = [{}], [[]]  # children; words that end at the node
        for w in words:
            v = 0
            for c in w:
                if c not in self.next[v]:
                    self.next[v][c] = len(self.next)
                    self.next.append({})
                    self.words.append([])
                v = self.next[v][c]
            self.words[v].append(w)
        n = len(self.next)
        self.fail, self.out = [0] * n, [0] * n
        order = list(self.next[0].values()) # level 1: fail = root
        for u in order:                     # BFS: the list grows while we read it
            for c, v in self.next[u].items():
                f = self.fail[v] = self.step(self.fail[u], c)
                self.out[v] = f if self.words[f] else self.out[f]
                order.append(v)

    def step(self, v, c):
        """Longest node that is a suffix of (string of v) + c."""
        while v and c not in self.next[v]:
            v = self.fail[v]
        return self.next[v].get(c, 0)

    def find(self, text):
        """All pairs (start, word), ordered by end position."""
        v, found = 0, []
        for i, c in enumerate(text):
            v = self.step(v, c)
            u = v if self.words[v] else self.out[v]
            while u:                        # every node on this path ends a word
                found += [(i - len(w) + 1, w) for w in self.words[u]]
                u = self.out[u]
        return found

ac = AhoCorasick(['he', 'she', 'his', 'hers'])
print(ac.fail)                              # [0, 0, 0, 0, 1, 2, 0, 3, 0, 3]
print(ac.find('ushers'))                    # [(1, 'she'), (2, 'he'), (2, 'hers')]
```

- Lines 4–13: An ordinary trie in lists. Node 0 is the root.
- Lines 15–17: Nodes of level 1 have the root as their failure link: the only proper suffix of one character is the empty string.
- Lines 18–21: The link of a child follows from the link of its parent by one search step with the same character. BFS guarantees that all links needed are finished. `out` is the next node on the chain that ends a word, or 0.
- Lines 23–27: The KMP step: fall back until the character fits or the root is reached.
- Lines 29–38: One state for all words. The output links are followed only as long as they lead to matches.
- Line 41: Node 4 is "sh" with the link to 1, "h". Node 5 is "she" with the link to 2, "he". Nodes 7 ("his") and 9 ("hers") lead to 3, "s".

## What it costs

| Operation | Best | Worst | Space | Why |
| --- | --- | --- | --- | --- |
| Manacher | `Θ(n)` | `Θ(n)` | `Θ(n)` | Each success moves the right end; each centre has at most one failure; `2n + 1` centres. |
| expanding around centres | `Θ(n)` | `Θ(n²)` | `O(1)` | The sum of all palindrome lengths, which is quadratic for "aaaa…". |
| suffix array by doubling | `O(n log n)` | `O(n log² n)` | `Θ(n)` | At most `⌈log₂ n⌉ + 1` rounds, each with one sort of pairs of numbers. |
| suffix array by sorting slices | `Θ(n²)` | `O(n² log n)` | `Θ(n²)` | All suffixes are copied; a comparison can take `O(n)` steps. |
| pattern search in the suffix array | – | `O(m log n + occ)` | `O(m)` | Two binary searches with comparisons of at most `m` characters. (Sorting the positions adds `occ · log occ`.) |
| LCP array (Kasai) | `Θ(n)` | `Θ(n)` | `Θ(n)` | `h` falls by at most 1 per suffix, so it rises by at most `2n` in total. |
| Aho-Corasick: build | – | `O(L)` | `O(L)` | One node per character at most; amortized failure steps along each word. |
| Aho-Corasick: search | `Θ(n)` | `O(n + occ)` | `O(1)` besides the output | The depth rises at most `n` times, every failure step lowers it, and every output step reports a match. |

**Rounds in practice:** doubling stops as soon as all ranks differ, that is when `k` exceeds the longest repeated substring. For random text this takes a few rounds only; for "aaaa…" all `log₂ n`.

**Hash-based costs:** with dictionaries as nodes, the `O(1)` per step of Aho-Corasick is expected time.

## Worked examples

### Manacher on "abaaba"

Compute the radii for `t` = "|a|b|a|a|b|a|" and count the copied values.

**Step 1.** Indices 0 to 2: radii 0, 1, 0. The letter at 1 has separators on both sides.

```text
array: [0, 1, 0, ·, ·, ·, ·, ·, ·, ·, ·, ·, ·]
highlighted indexes: 1
```

**Step 2.** Index 3 (letter b): separators, a and a, separators fit: radius 3, the palindrome "aba". Now `c = 3`, `r = 6`.

```text
array: [0, 1, 0, 3, ·, ·, ·, ·, ·, ·, ·, ·, ·]
c -> index 3
r -> index 6
highlighted indexes: 3
```

**Step 3.** Index 4: mirror `2 · 3 − 4 = 2` with radius `0 < 6 − 4`: copied, 0. Index 5: mirror 1 with radius `1 = 6 − 5`. The copy touches the end `r`, so compare further: `t[3]` = b against `t[7]` = a fails. Radius 1.

**Step 4.** Index 6: not inside (`i = r`), start with 0. All six pairs fit: radius 6. Now `c = 6`, `r = 12`, the end of `t`.

```text
array: [0, 1, 0, 3, 0, 1, 6, ·, ·, ·, ·, ·, ·]
c -> index 6
r -> index 12
highlighted indexes: 6
```

**Step 5.** Everything to the right is a mirror image of the left: 1, 0, 3, 0, 1, 0. For index 9 the mirror is 3 with radius `3 = 12 − 9`; the attempt to go further fails at the end of the string.

```text
array: [0, 1, 0, 3, 0, 1, 6, 1, 0, 3, 0, 1, 0]
highlighted indexes: 7, 8, 9, 10, 11, 12
```

**Step 6.** Longest palindrome: radius 6 at index 6, start `(6 − 6)/2 = 0`, length 6. Number of palindromic substrings: `1 + 2 + 1 + 3 + 1 + 2 + 1 = 11`, each radius `k` contributing `(k + 1) // 2`.

**Takeaway:** Copy from the mirror position up to the known end, then expand. The right end only moves forward.

### The suffix array of "banana" by doubling

Carry out the rounds of the algorithm with ranks and pairs.

**Step 1.** Ranks by one character (a < b < n, written as 0, 1, 2): b a n a n a gives 1 0 2 0 2 0.

```text
array: [1, 0, 2, 0, 2, 0]
```

**Step 2.** `k = 1`, keys (rank[i], rank[i + 1]): index 0 (1, 0), 1 (0, 2), 2 (2, 0), 3 (0, 2), 4 (2, 0), 5 (0, −1).

**Step 3.** Sorted: 5, then 1 and 3 (tied, "an"), 0, then 2 and 4 (tied, "na"). New ranks by index: 2 1 3 1 3 0.

```text
array: [2, 1, 3, 1, 3, 0]
highlighted indexes: 1, 2, 3, 4
```

**Step 4.** `k = 2`, keys (rank[i], rank[i + 2]): index 1 (1, 1), 3 (1, 0), 2 (3, 3), 4 (3, −1). The ties are resolved: 3 before 1, and 4 before 2.

**Step 5.** All ranks differ: 3 2 5 1 4 0 by index. Suffix array: **5 3 1 0 4 2**. Two rounds, no comparison of strings.

```text
array: [5, 3, 1, 0, 4, 2]
```

**Takeaway:** Each round compares pairs of numbers and doubles the length that has been taken into account.

### Kasai on "banana"

Compute the LCP array from `sa` = 5 3 1 0 4 2 and follow `h`. By index, `rank` = 3 2 5 1 4 0.

**Step 1.** `i = 0` (banana, rank 3): predecessor 1 (anana). No common character: `lcp[3] = 0`. `h = 0`.

```text
array: [·, ·, ·, 0, ·, ·]
highlighted indexes: 3
```

**Step 2.** `i = 1` (anana, rank 2): predecessor 3 (ana). Three comparisons succeed: `lcp[2] = 3`. `h` becomes 2.

```text
array: [·, ·, 3, 0, ·, ·]
highlighted indexes: 2
```

**Step 3.** `i = 2` (nana, rank 5): predecessor 4 (na). `h = 2` characters are known, and the shorter suffix ends there: `lcp[5] = 2`, without any comparison. `h` becomes 1.

```text
array: [·, ·, 3, 0, ·, 2]
highlighted indexes: 5
```

**Step 4.** `i = 3` (ana, rank 1): predecessor 5 (a): 1 is known, and "a" ends: `lcp[1] = 1`. `h = 0`. `i = 4` (na, rank 4): predecessor 0 (banana): 0. `i = 5` has rank 0.

```text
array: [0, 1, 3, 0, 0, 2]
```

**Step 5.** Sum 6: `21 − 6 = 15` different substrings. Maximum 3: "ana" is the longest repeated one. Common prefix of the suffixes 5 and 1 (places 0 and 2): `min(1, 3) = 1`. ✓

**Takeaway:** In the order of the text, the common prefix loses at most one character per step. Sorted order has no such guarantee.

### Aho-Corasick on "ushers"

Search he, she, his and hers in "ushers" in one pass.

**Step 1.** u: the root has no child u, so the state remains the root. s: node "s". h: node "sh".

```text
tree, children indented under their parent:
·
  h
    e
      r
        s
    i
      s
  s
    h *
      e
* = highlighted
```

**Step 2.** e: node "she". It ends a word: report "she" with start `3 − 3 + 1 = 1`. Its output link leads to "he", which ends a word too: report "he" with start 2.

```text
tree, children indented under their parent:
·
  h
    e *
      r
        s
    i
      s
  s
    h
      e *
* = highlighted
```

**Step 3.** r: "she" has no child r. The failure link leads to "he", which has one: the state is "her". No word ends here.

```text
tree, children indented under their parent:
·
  h
    e
      r *
        s
    i
      s
  s
    h
      e
* = highlighted
```

**Step 4.** s: node "hers". Report "hers" with start `5 − 4 + 1 = 2`. The output link is empty.

```text
tree, children indented under their parent:
·
  h
    e
      r
        s *
    i
      s
  s
    h
      e
* = highlighted
```

**Step 5.** Six characters, one failure step, three matches. The text was read once.

**Takeaway:** The state is the longest prefix of any word that ends here. Shorter words that end here are found through the output links.

## Mistakes and edge cases

### Copying the mirrored radius without the limit

With `k = p[2 * c - i]` alone, the radius may reach beyond `r`, where nothing has been compared. For "abab" the last b (index 7 of `t`) lies in the palindrome "bab" with `c = 5`, `r = 8`. Its mirror position 3 has the radius 3, but only `8 − 7 = 1` is certain. Without the limit the program claims a palindrome of length 3 centred on the last letter, which would leave the string. Always write `min(p[j], r − i)`.

### Reporting only the word at the current node

In the text "she" the state is the node "she". Without output links the word "he" is **missed**. The opposite mistake, walking all failure links at every character, is correct but can be slow: for the single word "aaaa…ab" in a text of letters a, every character would walk a long chain that contains no word.

### Computing failure links depth-first

The link of a node leads to a shallower node, possibly in another branch, and its search uses the links of shallower nodes. In depth-first order they may still be missing. Use BFS.

### A separator that occurs in the text

For the common substring of two texts, the separator must occur in neither, and only once in the joined string. For `q` texts use `q − 1` **different** separators; with equal ones, a common prefix can run across them.

### "The longest palindrome is the longest common substring of s and its reverse"

For "abcxcba…" it looks right, but take "aacdefcaa": its reverse is "aacfedcaa", and "aac" is a common substring, although it is not a palindrome. The common substring must also come from the **same place** in `s`. Manacher needs no such check.

### "A suffix array stores all suffixes, so it needs O(n²) memory"

It stores `n` **numbers**. The suffixes are read from the text when they are needed. Only the naive construction makes copies.

### Boundaries

- Empty string: `t` = "|" with one centre of radius 0; the suffix array is empty.
- A string of length 1: all ranks are different from the start. The loop condition `n > 1` avoids a useless round.
- All characters equal: the worst case for expansion, for naive LCP and for the number of rounds. Test it.
- An empty word in the dictionary would end at the root, which the output links use as "none". Exclude it.
- Equal words: store a list per node, or only the best (for example the cheapest).

### Starting with the most powerful tool

For the longest palindromic substring, begin with expansion around centres: `O(n²)`, ten lines, no risk. Then say that Manacher does it in `O(n)` by reusing mirrored radii, and write it only if asked. For repeated substrings offer binary search with hashes, and mention the suffix array as the exact alternative.

## Summary

- **Manacher:** with separators, `p[i]` = radius in `t` = palindrome length in `s`. Inside the rightmost palindrome copy `min(p[2c − i], r − i)`, then expand. `O(n)`, because successes move `r`.
- `s[l:r]` is a palindrome exactly when `p[l + r] >= r - l`. The number of palindromic substrings is the sum of `(p[i] + 1) // 2`.
- **Suffix array:** start positions of the sorted suffixes. Doubling sorts pairs (rank of `i`, rank of `i + k`): `O(n log² n)`.
- **Search:** the suffixes that begin with a pattern form a range; two binary searches, `O(m log n)`.
- **LCP array (Kasai):** in the order of the text the common prefix loses at most 1 per step: `O(n)`. For any two suffixes: the minimum of the range between them.
- **Uses:** longest repeated substring = maximum of `lcp`; different substrings = `n(n + 1)/2` − sum; common substring = neighbours from different texts, joined with a unique separator.
- **Aho-Corasick:** a trie with failure links (longest proper suffix that is a node, computed by BFS) and output links (next word on the chain). All matches of all words in `O(L + n + occ)`.
- **Choose:** patterns known first → Aho-Corasick; text known first → suffix array; palindromes → Manacher; equality of substrings → hashing; one pattern → KMP or Z.

### Templates

#### Manacher

```python
def manacher(s):
    t = '|' + ''.join(c + '|' for c in s)
    n, c, r = len(t), 0, 0
    p = [0] * n
    for i in range(n):
        k = min(p[2 * c - i], r - i) if i < r else 0
        while i - k - 1 >= 0 and i + k + 1 < n and t[i - k - 1] == t[i + k + 1]:
            k += 1
        p[i] = k                            # start in s: (i - k) // 2, length k
        if i + k > r:
            c, r = i, i + k
    return p
```

#### Suffix array and LCP array

```python
def suffix_array(s):
    n, k = len(s), 1
    sa, rank = list(range(n)), [ord(c) for c in s]
    while n > 1:
        key = [(rank[i], rank[i + k] if i + k < n else -1) for i in range(n)]
        sa.sort(key=lambda i: key[i])
        rank = [0] * n
        for a, b in zip(sa, sa[1:]):
            rank[b] = rank[a] + (key[a] != key[b])
        if rank[sa[-1]] == n - 1:
            break
        k *= 2
    return sa

def lcp_array(s, sa):
    n, h = len(s), 0
    rank, lcp = [0] * n, [0] * n
    for r, i in enumerate(sa):
        rank[i] = r
    for i in range(n):
        if rank[i] > 0:
            j = sa[rank[i] - 1]
            while i + h < n and j + h < n and s[i + h] == s[j + h]:
                h += 1
            lcp[rank[i]] = h
            h = max(h - 1, 0)
    return lcp
```

#### Aho-Corasick

```python
def build(words):
    nxt, word = [{}], [None]
    for w in words:
        v = 0
        for c in w:
            if c not in nxt[v]:
                nxt[v][c] = len(nxt)
                nxt.append({})
                word.append(None)
            v = nxt[v][c]
        word[v] = w
    fail, out = [0] * len(nxt), [0] * len(nxt)
    order = list(nxt[0].values())
    for u in order:
        for c, v in nxt[u].items():
            f = fail[v] = step(nxt, fail, fail[u], c)
            out[v] = f if word[f] else out[f]
            order.append(v)
    return nxt, fail, out, word

def step(nxt, fail, v, c):
    while v and c not in nxt[v]:
        v = fail[v]
    return nxt[v].get(c, 0)
```

## Practice problems

### How often does each pattern occur?

- Level: beginner
- Patterns: String matching, Binary search
- On the page: https://sanoy24.github.io/dsa-academy-site/advanced-strings/#pr-advanced-strings-count-queries

A text is given once, then many non-empty patterns. Return for each pattern the number of its occurrences in the text (overlaps count).

#### Examples

```text
text = 'banana', patterns = ['an', 'a', 'nab', 'banana']
=> [2, 3, 0, 1]
```

#### Constraints

- `1 ≤ len(text) ≤ 10⁵`
- `1 ≤ len(patterns) ≤ 10⁵`, total length at most `10⁶`

#### Hints

1. Searching the text again for each pattern costs `O(n)` per pattern. What could be prepared?
2. Every occurrence of a pattern is the beginning of a suffix. Where do these suffixes stand after sorting?
3. Next to each other. Two binary searches give the ends of the range.

#### Brute force

Test every start for every pattern.

```python
def count_queries(text, patterns):
    return [sum(text.startswith(p, i) for i in range(len(text) - len(p) + 1))
            for p in patterns]
```

Time: `O(n · M)` for total pattern length `M`. Space: `O(1)`.

#### Optimized solution

Suffix array and binary search.

```python
from bisect import bisect_left, bisect_right

def suffix_array(s):
    n, k = len(s), 1
    sa, rank = list(range(n)), [ord(c) for c in s]
    while n > 1:
        key = [(rank[i], rank[i + k] if i + k < n else -1) for i in range(n)]
        sa.sort(key=lambda i: key[i])
        rank = [0] * n
        for a, b in zip(sa, sa[1:]):
            rank[b] = rank[a] + (key[a] != key[b])
        if rank[sa[-1]] == n - 1:
            break
        k *= 2
    return sa

def count_queries(text, patterns):
    sa = suffix_array(text)
    out = []
    for p in patterns:
        def head(i):
            return text[i:i + len(p)]
        out.append(bisect_right(sa, p, key=head) - bisect_left(sa, p, key=head))
    return out
```

Time: `O(n log² n + M log n)`. Space: `O(n)`.

#### Why it works

The suffixes are in ascending order, and cutting all of them to `m` characters keeps the order (possibly with ties): if two strings differ within the first `m` characters, the order is the same, otherwise they become equal. In this sorted list, `bisect_left` and `bisect_right` enclose exactly the entries equal to `p`. Each of them is a suffix that begins with `p`, that is one occurrence.

If all patterns are known before the text, Aho-Corasick is an alternative with `O(M + n)` plus the counting along the links.

### Number of different substrings

- Level: easy
- Patterns: String matching
- On the page: https://sanoy24.github.io/dsa-academy-site/advanced-strings/#pr-advanced-strings-distinct-substrings

Return the number of **different** non-empty substrings of `s`.

#### Examples

```text
s = 'aabbaba'
=> 21

s = 'aaaa'
=> 4
```

- a, aa, aaa, aaaa

#### Constraints

- `1 ≤ len(s) ≤ 10⁵`

#### Hints

1. There are `n(n + 1)/2` pairs of start and end. How many of them are repetitions?
2. Every substring is a prefix of a suffix. Go through the suffixes in sorted order: which prefixes are new?
3. Those longer than the common prefix with the predecessor.

#### Brute force

Put all substrings into a set.

```python
def distinct_substrings(s):
    n = len(s)
    return len({s[i:j] for i in range(n) for j in range(i + 1, n + 1)})
```

Time: `O(n³)`. Space: `O(n³)`.

#### Optimized solution

All pairs minus the sum of the LCP array.

```python
def suffix_array(s):
    n, k = len(s), 1
    sa, rank = list(range(n)), [ord(c) for c in s]
    while n > 1:
        key = [(rank[i], rank[i + k] if i + k < n else -1) for i in range(n)]
        sa.sort(key=lambda i: key[i])
        rank = [0] * n
        for a, b in zip(sa, sa[1:]):
            rank[b] = rank[a] + (key[a] != key[b])
        if rank[sa[-1]] == n - 1:
            break
        k *= 2
    return sa

def lcp_array(s, sa):
    n, h = len(s), 0
    rank, lcp = [0] * n, [0] * n
    for r, i in enumerate(sa):
        rank[i] = r
    for i in range(n):
        if rank[i] > 0:
            j = sa[rank[i] - 1]
            while i + h < n and j + h < n and s[i + h] == s[j + h]:
                h += 1
            lcp[rank[i]] = h
            h = max(h - 1, 0)
    return lcp

def distinct_substrings(s):
    n = len(s)
    return n * (n + 1) // 2 - sum(lcp_array(s, suffix_array(s)))
```

Time: `O(n log² n)`. Space: `O(n)`.

#### Why it works

Count each different substring at the **first** suffix, in sorted order, of which it is a prefix. The suffix at place `r` has `n − sa[r]` non-empty prefixes. A prefix of length `L` occurs in an earlier suffix `x` if and only if it occurs in the direct predecessor `y`: `y` lies between `x` and the present suffix, and a string between two strings with a common prefix has it too. So the old prefixes are exactly those with `L ≤ lcp[r]`.

New ones: `n − sa[r] − lcp[r]`. Summed over all `r`, the first part gives `1 + 2 + … + n`.

### Words in a stream of letters

- Level: medium
- Patterns: String matching, Trie
- On the page: https://sanoy24.github.io/dsa-academy-site/advanced-strings/#pr-advanced-strings-word-stream

Given a list of non-empty `words` and a `stream` of letters that arrive one after the other. For each letter, decide whether at least one of the words **ends** with this letter, that is, whether some suffix of the letters received so far is a word. Return the list of answers. An answer must not use later letters.

#### Examples

```text
words = ['cd', 'f', 'kl'], stream = 'abcdefghijkl'
=> [False, False, False, True, False, True, False, False, False, False, False, True]
```

#### Constraints

- `1 ≤ len(words) ≤ 2000`
- `1 ≤ len(words[i]) ≤ 200`
- `1 ≤ len(stream) ≤ 4 · 10⁴`

#### Hints

1. A trie of the reversed words works by walking back from each new letter. What does it cost per letter?
2. Up to 200 steps. Which state would make it unnecessary to look back?
3. Aho-Corasick. Here only yes or no is needed, so a flag per node suffices: "this node, or one on its failure chain, ends a word".

#### Brute force

Test every word at every position.

```python
def word_stream(words, stream):
    return [any(stream[:i + 1].endswith(w) for w in words) for i in range(len(stream))]
```

Time: `O(n · (n + L))` for total word length `L`. Space: `O(n)`.

#### Optimized solution

Aho-Corasick with a flag that is inherited along the failure links.

```python
def word_stream(words, stream):
    nxt, ends = [{}], [False]
    for w in words:
        v = 0
        for c in w:
            if c not in nxt[v]:
                nxt[v][c] = len(nxt)
                nxt.append({})
                ends.append(False)
            v = nxt[v][c]
        ends[v] = True
    fail = [0] * len(nxt)

    def step(v, c):
        while v and c not in nxt[v]:
            v = fail[v]
        return nxt[v].get(c, 0)

    order = list(nxt[0].values())
    for u in order:
        for c, v in nxt[u].items():
            fail[v] = step(fail[u], c)
            ends[v] = ends[v] or ends[fail[v]]      # a shorter word ends here too
            order.append(v)

    out, v = [], 0
    for c in stream:
        v = step(v, c)
        out.append(ends[v])
    return out
```

Time: `O(L + n)`. Space: `O(L)`.

#### Why it works

After each letter, the state is the longest suffix of the stream that is a prefix of some word. A word that ends here is a suffix of the stream and a node, so it is this node or a proper suffix of it, and lies on its failure chain. The flag says whether the chain contains a word. BFS processes shallower nodes first, so the flag of `fail[v]` already includes its whole chain.

The depth of the state rises by at most 1 per letter, so there are at most `n` failure steps in total.

### The k-th different substring

- Level: medium
- Patterns: String matching, Sort first
- On the page: https://sanoy24.github.io/dsa-academy-site/advanced-strings/#pr-advanced-strings-kth-substring

Sort all **different** non-empty substrings of `s` alphabetically. Return the `k`-th one (`k` starts at 1), or the empty string if there are fewer than `k`.

#### Examples

```text
s = 'banana', k = 5
=> 'anana'

s = 'aab', k = 10
=> ''
```

- a, an, ana, anan, anana, b, …

#### Constraints

- `1 ≤ len(s) ≤ 10⁵`
- `1 ≤ k ≤ 10¹⁰`

#### Hints

1. In which order do the substrings appear if you go through the sorted suffixes and list the new prefixes from short to long?
2. Exactly in alphabetical order. Each suffix contributes a block whose size you know.
3. Skip whole blocks until `k` lies inside one.

#### Brute force

Generate, sort, pick.

```python
def kth_substring(s, k):
    n = len(s)
    subs = sorted({s[i:j] for i in range(n) for j in range(i + 1, n + 1)})
    return subs[k - 1] if k <= len(subs) else ''
```

Time: `O(n³ log n)`. Space: `O(n³)`.

#### Optimized solution

Suffix array and LCP; skip blocks of new prefixes.

```python
def suffix_array(s):
    n, k = len(s), 1
    sa, rank = list(range(n)), [ord(c) for c in s]
    while n > 1:
        key = [(rank[i], rank[i + k] if i + k < n else -1) for i in range(n)]
        sa.sort(key=lambda i: key[i])
        rank = [0] * n
        for a, b in zip(sa, sa[1:]):
            rank[b] = rank[a] + (key[a] != key[b])
        if rank[sa[-1]] == n - 1:
            break
        k *= 2
    return sa

def lcp_array(s, sa):
    n, h = len(s), 0
    rank, lcp = [0] * n, [0] * n
    for r, i in enumerate(sa):
        rank[i] = r
    for i in range(n):
        if rank[i] > 0:
            j = sa[rank[i] - 1]
            while i + h < n and j + h < n and s[i + h] == s[j + h]:
                h += 1
            lcp[rank[i]] = h
            h = max(h - 1, 0)
    return lcp

def kth_substring(s, k):
    sa = suffix_array(s)
    for i, common in zip(sa, lcp_array(s, sa)):
        new = len(s) - i - common           # prefixes of s[i:] not seen before
        if k <= new:
            return s[i:i + common + k]
        k -= new
    return ''
```

Time: `O(n log² n)`. Space: `O(n)`.

#### Why it works

Each different substring is counted once, at the first suffix that begins with it. It remains to show that the resulting list is sorted. Within a block the prefixes of one suffix get longer, so they ascend.

Between blocks: let `y` be a prefix of an earlier suffix `u`, and `x` a **new** prefix of a later suffix `v`, `u < v`. Suppose `y ≥ x`. If `x` is a prefix of `y`, then `x` is a prefix of `u` and not new, a contradiction. Otherwise there is a first position at which `y` has a larger character than `x`. The same characters stand at this position in `u` and `v`, and so `u > v`, a contradiction. Hence `y < x`. ∎

### Longest substring that occurs at least k times

- Level: hard
- Patterns: Monotonic queue, String matching
- On the page: https://sanoy24.github.io/dsa-academy-site/advanced-strings/#pr-advanced-strings-repeated-k-times

Return the longest substring of `s` that occurs at least `k` times (occurrences may overlap). If there are several of the same length, return the alphabetically smallest; if there is none, the empty string.

#### Examples

```text
s = 'banana', k = 2
=> 'ana'

s = 'banana', k = 3
=> 'a'

s = 'abcabcab', k = 3
=> 'ab'
```

#### Constraints

- `1 ≤ k ≤ len(s) ≤ 10⁵`

#### Hints

1. A substring with `k` occurrences is a common prefix of `k` suffixes. Where do they stand in the suffix array?
2. One may choose `k` consecutive suffixes. The length of their common prefix is a minimum of `k − 1` values of the LCP array.
3. You need the largest of all window minima. For `k = 1` there are no values: the answer is the whole string.

#### Brute force

Count all substrings of each length, from long to short.

```python
from collections import Counter

def repeated_k_times(s, k):
    n = len(s)
    for L in range(n, 0, -1):
        counts = Counter(s[i:i + L] for i in range(n - L + 1))
        good = [w for w, c in counts.items() if c >= k]
        if good:
            return min(good)
    return ''
```

Time: `O(n³)`. Space: `O(n²)`.

#### Optimized solution

Window minima over the LCP array with a monotonic queue.

```python
from collections import deque

def suffix_array(s):
    n, k = len(s), 1
    sa, rank = list(range(n)), [ord(c) for c in s]
    while n > 1:
        key = [(rank[i], rank[i + k] if i + k < n else -1) for i in range(n)]
        sa.sort(key=lambda i: key[i])
        rank = [0] * n
        for a, b in zip(sa, sa[1:]):
            rank[b] = rank[a] + (key[a] != key[b])
        if rank[sa[-1]] == n - 1:
            break
        k *= 2
    return sa

def lcp_array(s, sa):
    n, h = len(s), 0
    rank, lcp = [0] * n, [0] * n
    for r, i in enumerate(sa):
        rank[i] = r
    for i in range(n):
        if rank[i] > 0:
            j = sa[rank[i] - 1]
            while i + h < n and j + h < n and s[i + h] == s[j + h]:
                h += 1
            lcp[rank[i]] = h
            h = max(h - 1, 0)
    return lcp

def repeated_k_times(s, k):
    if k == 1:
        return s
    sa = suffix_array(s)
    lcp = lcp_array(s, sa)
    best = start = 0
    queue = deque()                         # places with increasing lcp values
    for r in range(1, len(s)):
        while queue and lcp[queue[-1]] >= lcp[r]:
            queue.pop()
        queue.append(r)
        if queue[0] <= r - (k - 1):         # outside the last k - 1 values
            queue.popleft()
        if r >= k - 1 and lcp[queue[0]] > best:
            best, start = lcp[queue[0]], sa[r]
    return s[start:start + best]
```

Time: `O(n log² n)`. Space: `O(n)`.

#### Why it works

If `w` occurs at least `k` times, the suffixes that begin with `w` form a contiguous range of at least `k` places. Take `k` consecutive ones of them: their common prefix has at least the length `|w|`. Conversely, the common prefix of `k` consecutive suffixes occurs at `k` different positions. So the answer has the length of the largest common prefix of `k` consecutive suffixes, and this common prefix is the minimum of the `k − 1` LCP values between them.

**Ties:** the windows are visited in alphabetical order, and only a strictly longer prefix replaces the best one, so the smallest candidate stays. For `k = 1` the longest substring is `s` itself.

The [monotonic queue](https://sanoy24.github.io/dsa-academy-site/monotonic-queue/index.md) finds all window minima in `O(n)`, so the suffix array dominates.

### Two palindromes with the largest product

- Level: hard
- Patterns: Two pointers, Prefix sums
- On the page: https://sanoy24.github.io/dsa-academy-site/advanced-strings/#pr-advanced-strings-two-palindromes

Choose two **non-overlapping** substrings of `s` that are both palindromes of **odd** length. Return the largest possible product of their lengths.

#### Examples

```text
s = 'ababbb'
=> 9

s = 'zaaaxbbby'
=> 9
```

- "aba" and "bbb".
- "aaa" and "bbb".

#### Constraints

- `2 ≤ len(s) ≤ 10⁵`
- lowercase letters

#### Hints

1. Cut the string at every position. You need the longest odd palindrome in the left part and in the right part.
2. First: the longest odd palindrome that **ends** exactly at `e`. Which centre does it have?
3. The smallest centre whose palindrome reaches `e`. As `e` grows, this centre moves only to the right. The other direction follows by reversing the string.

#### Brute force

For each cut, expand around every centre inside the two parts.

```python
def max_product(s):
    def longest(t):
        best = 0
        for c in range(len(t)):
            k = 0
            while c - k - 1 >= 0 and c + k + 1 < len(t) and t[c - k - 1] == t[c + k + 1]:
                k += 1
            best = max(best, 2 * k + 1)
        return best

    return max(longest(s[:i]) * longest(s[i:]) for i in range(1, len(s)))
```

Time: `O(n³)`. Space: `O(n)`.

#### Optimized solution

Odd radii with Manacher, then a pointer over the centres and running maxima.

```python
def max_product(s):
    n = len(s)

    def best_until(s):
        """best[e] = longest odd palindrome inside s[:e + 1]."""
        half = [0] * n                      # s[c - half[c] : c + half[c] + 1] is a palindrome
        c = r = 0
        for i in range(n):
            k = min(half[2 * c - i], r - i) if i < r else 0
            while i - k - 1 >= 0 and i + k + 1 < n and s[i - k - 1] == s[i + k + 1]:
                k += 1
            half[i] = k
            if i + k > r:
                c, r = i, i + k
        best, c, longest = [], 0, 0
        for e in range(n):
            while c + half[c] < e:          # this centre does not reach e, nor anything later
                c += 1
            longest = max(longest, 2 * (e - c) + 1)
            best.append(longest)
        return best

    left = best_until(s)
    right = best_until(s[::-1])             # right[e]: inside the last e + 1 characters
    return max(left[i - 1] * right[n - i - 1] for i in range(1, n))
```

Time: `O(n)`. Space: `O(n)`.

#### Why it works

**Cuts.** Two non-overlapping substrings are separated by some cut `i`: one inside `s[:i]`, the other inside `s[i:]`. For a fixed cut the choices are independent, so take the longest on each side.

**Palindromes ending at `e`.** A centre `c ≤ e` has a palindrome that ends at `e` exactly when `c + half[c] ≥ e` (smaller palindromes around the same centre exist too). Its length is `2(e − c) + 1`, so the smallest such `c` is best. A centre that does not reach `e` does not reach `e + 1`, so the pointer never moves back; it stops at `c = e` at the latest. The longest palindrome inside `s[:e + 1]` ends somewhere at or before `e`: a running maximum.

**Only odd lengths** are needed, so Manacher runs on `s` itself, without separators. The proof is the same.

### Longest common substring of two texts

- Level: interview
- Patterns: String matching
- On the page: https://sanoy24.github.io/dsa-academy-site/advanced-strings/#pr-advanced-strings-common-substring

Return the longest string that is a substring of both `a` and `b`; if there are several, the alphabetically smallest. The result must be certain, and the time must be well below `O(len(a) · len(b))`.

#### Examples

```text
a = 'xabcyd', b = 'zabcd'
=> 'abc'

a = 'abc', b = 'xyz'
=> ''
```

#### Constraints

- `1 ≤ len(a), len(b) ≤ 5 · 10⁴`
- lowercase letters

#### Hints

1. The [DP over two strings](https://sanoy24.github.io/dsa-academy-site/string-dp/index.md) is quadratic. What do you know about the common prefixes of suffixes?
2. A common substring is a common prefix of a suffix of `a` and a suffix of `b`. Sort all suffixes of both together.
3. Look at neighbours from different texts only. Join the texts with a separator that occurs in neither.

#### Brute force

Compare the sets of substrings of each length, from long to short.

```python
def common_substring(a, b):
    for L in range(min(len(a), len(b)), 0, -1):
        shared = ({a[i:i + L] for i in range(len(a) - L + 1)}
                  & {b[i:i + L] for i in range(len(b) - L + 1)})
        if shared:
            return min(shared)
    return ''
```

Time: `O((n + m) · min(n, m)²)`. Space: `O((n + m) · min(n, m))`.

#### Optimized solution

Suffix array and LCP array of the joined string.

```python
def suffix_array(s):
    n, k = len(s), 1
    sa, rank = list(range(n)), [ord(c) for c in s]
    while n > 1:
        key = [(rank[i], rank[i + k] if i + k < n else -1) for i in range(n)]
        sa.sort(key=lambda i: key[i])
        rank = [0] * n
        for a, b in zip(sa, sa[1:]):
            rank[b] = rank[a] + (key[a] != key[b])
        if rank[sa[-1]] == n - 1:
            break
        k *= 2
    return sa

def lcp_array(s, sa):
    n, h = len(s), 0
    rank, lcp = [0] * n, [0] * n
    for r, i in enumerate(sa):
        rank[i] = r
    for i in range(n):
        if rank[i] > 0:
            j = sa[rank[i] - 1]
            while i + h < n and j + h < n and s[i + h] == s[j + h]:
                h += 1
            lcp[rank[i]] = h
            h = max(h - 1, 0)
    return lcp

def common_substring(a, b):
    s = a + '#' + b                         # '#' is smaller than every letter
    sa = suffix_array(s)
    lcp = lcp_array(s, sa)
    best = start = 0
    for r in range(1, len(s)):
        if (sa[r - 1] < len(a)) != (sa[r] < len(a)) and lcp[r] > best:
            best, start = lcp[r], sa[r]
    return s[start:start + best]
```

Time: `O(N log² N)` with `N = len(a) + len(b) + 1`. Space: `O(N)`.

#### Why it works

**Every candidate is a common substring.** Two neighbours from different texts share `lcp[r]` characters. The separator occurs only once in `s`, so no common prefix of two different suffixes contains it. Hence the shared characters lie completely inside `a` and inside `b`.

**The longest is found.** Let `w` be common to both. All suffixes that begin with `w` form a contiguous range of the suffix array, and this range contains suffixes from both texts. Somewhere in the range two **neighbours** come from different texts, and they share at least `|w|` characters.

**The separator suffix.** The suffix that starts with "#" has no common prefix with any other, so it does no harm, whichever text it is assigned to. **Ties:** the smallest candidate comes first and is replaced only by a longer one.

Next chapter: [Computational Geometry Basics](https://sanoy24.github.io/dsa-academy-site/geometry/index.md)
