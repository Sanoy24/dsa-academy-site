---
title: "String DP: LCS, Edit Distance, Palindromes"
description: "String dynamic programming: longest common subsequence, edit distance, palindromic subsequences and wildcard matching. 6 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/string-dp/
chapter: 72
part: "Dynamic Programming"
label: Essential
prerequisites: ["dp-2d","strings"]
updated: 2026-12-24
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# String DP: LCS, Edit Distance, Palindromes

Two-string and one-string table DP.

Chapter 72 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Set up a **two-string DP** over prefix pairs: state `(i, j)` = the first `i` characters of one string and the first `j` of the other, with the empty prefixes as base cases.
- Derive the **longest common subsequence** recurrence, prove it (two cases on the last characters), fill the table and **reconstruct** one LCS by walking back.
- Derive **edit distance** from the three operations, prove that the minimum over them is correct, and reconstruct the **edit script**.
- Distinguish the longest palindromic **subsequence** (an interval DP, also `LCS(s, reverse(s))`) from the longest palindromic **substring** (expand around centre in `O(n²)` time and `O(1)` space; Manacher in `O(n)`).
- Count **distinct subsequences** with a disjoint split, and solve **wildcard** and **regular-expression** matching with correct `*` semantics and empty-string base cases.
- Decide whether a string is an **interleaving** of two others, and explain why a greedy merge fails.

**Builds on:**

- [2D and Grid DP](https://sanoy24.github.io/dsa-academy-site/dp-2d/index.md): Two-index tables, filling them in an order that respects the arrows, the sentinel border (one extra row and column), and walking back through the table to reconstruct a solution. Here the two indices are prefix lengths of two strings (or the ends of a substring of one string).
- [Strings](https://sanoy24.github.io/dsa-academy-site/strings/index.md): Indexing and slicing (`s[i - 1]` is the `i`-th character), the cost of slicing, and the expand-around-centre method for the longest palindromic substring, which this chapter compares with the DP table.

## Introduction

Run `git diff` on two versions of a file and it shows which lines were kept, which were deleted and which were added. Type "recieve" and a spell checker suggests "receive", the dictionary word that needs the fewest changes. A biologist lines up two DNA sequences to see how closely the species are related. All three are the same computation: compare two sequences character by character and find the cheapest way to explain one in terms of the other.

The trick that makes it tractable is to never think about whole strings. Think about **prefixes**: how well does the first `i` characters of one string match the first `j` of the other? The answer for `(i, j)` depends only on the last two characters and on three slightly shorter prefix pairs. That gives an `(m + 1) × (n + 1)` table, filled row by row, in `O(m n)` time, where a brute force over subsequences or edit sequences would take exponential time. This chapter applies that one idea to six classic problems, and shows where each one hides a trap.

## The two-string state: prefix pairs

Let `a` have length `m` and `b` length `n`. Write `a[:i]` for the first `i` characters (the empty prefix when `i = 0`). A two-string DP defines

```text
f(i, j) = the answer for the prefixes a[:i] and b[:j],   0 ≤ i ≤ m,   0 ≤ j ≤ n
```

The answer to the whole problem is f(m, n).

**Why prefixes work.** Subsequences, alignments and edit scripts all process the characters in order. Fix the **last** decision, the one about `a[i − 1]` and `b[j − 1]` (the last characters of the two prefixes): either they are paired, or one of them is not used. What remains is a problem on shorter prefixes, so `f(i, j)` reads only `f(i − 1, j − 1)`, `f(i − 1, j)` and `f(i, j − 1)`. These three neighbours are up-left, up and left in the table, so filling row by row, left to right, computes every dependency first ([2D and Grid DP](https://sanoy24.github.io/dsa-academy-site/dp-2d/index.md)).

**The border.** Row 0 and column 0 are the empty prefixes. Their values are the base cases, and they are where most bugs live: the LCS with an empty string is 0, the edit distance from `a[:i]` to the empty string is `i` (delete everything), and in pattern matching the empty string can still match a non-empty pattern such as `a*`. Using a table with one extra row and column means the recurrence never reads outside the table.

> **Two index systems**
>
> The table is indexed by **prefix length** (0 … m) while the string is indexed by **position** (0 … m − 1). The last character of `a[:i]` is `a[i - 1]`. Mixing the two (writing `a[i]` inside the loop over table rows) is the most common off-by-one in this chapter; it either crashes at `i = m` or silently compares the wrong characters.

**Cost.** `(m + 1)(n + 1)` states and `O(1)` work per state: `Θ(m n)` time and space. Every cell is computed whatever the input, so best case equals worst case. [DP Space Optimization](https://sanoy24.github.io/dsa-academy-site/dp-space-optimization/index.md) reduces the space to `O(min(m, n))` when only the value is needed.

## Longest common subsequence

A **subsequence** of a string keeps some characters in their original order, not necessarily adjacent: "ace" is a subsequence of "abcde", "aec" is not. The **longest common subsequence** (LCS) of `a` and `b` is a longest string that is a subsequence of both. "ABCBDAB" and "BDCAB" have LCS length 4 (for example "BCAB"). A brute force tries all `2ᵐ` subsequences of `a` and checks each against `b`: exponential.

```text
L(i, j) = 0 if i = 0 or j = 0;   L(i − 1, j − 1) + 1 if a[i − 1] = b[j − 1];   max(L(i − 1, j), L(i, j − 1)) otherwise
```

> **Why the recurrence is right**
>
> Let `x = a[i − 1]` and `y = b[j − 1]` be the last characters, and let `Z` be any common subsequence of `a[:i]` and `b[:j]`.
>
> **Case `x = y`.** Claim: some *longest* common subsequence ends with this character, matched to both last positions. Take an LCS `Z`. If `Z` does not use `x` in `a` and does not use `y` in `b`, append `x`: still common, longer, a contradiction. If it uses exactly one of them, say `Z` ends with `x` matched at `a[i − 1]` and at some `b[k]` with `k < j − 1`, re-match that last character to `b[j − 1]` instead (it is the same character and lies after every other matched position): same length, now uses both. So an LCS is (an LCS of `a[:i − 1]` and `b[:j − 1]`) + `x`, of length `L(i − 1, j − 1) + 1`. Conversely any common subsequence of the shorter prefixes extended by `x` is common, so this is achievable.
>
> **Case `x ≠ y`.** `Z` cannot end with a character matched to both `a[i − 1]` and `b[j − 1]`, because they differ. So `Z` does not use `a[i − 1]` (it is a common subsequence of `a[:i − 1]` and `b[:j]`, length ≤ `L(i − 1, j)`) or does not use `b[j − 1]` (length ≤ `L(i, j − 1)`). Both bounds are achievable, so the maximum is exact. Induction on `i + j` finishes the proof.

The matching case does not need `max` with the other two: the proof shows that matching is always at least as good. Adding them does no harm, but dropping the `+ 1` case when the characters differ is essential (they cannot be paired).

**Overlapping subproblems, measured.** The plain recursion on two 12-character strings with no common character makes 5,408,311 calls (1.46 s) to compute a table of `13 × 13 = 169` cells; at length 10 it is 369,511 calls for 121 cells. Each extra character multiplies the work by about 3.8, while the table grows by one row and one column.

### Reconstruction

The table holds lengths, not strings. To recover one LCS, start at `(m, n)` and retrace the decision that produced each value: if the last characters are equal, that character is in the LCS, so record it and move diagonally; otherwise move to the neighbour (up or left) holding the larger value, which is the case the maximum came from. Stop at row or column 0 and reverse the recorded characters. The walk takes at most `m + n` steps. When up and left are equal, both lead to an LCS; the tie rule decides *which* one is reported ("BCAB" or "BDAB" here), so a problem asking for a specific one (the lexicographically smallest, say) needs a deliberate rule.

**Predict:** What is the LCS length of "abcde" and "ace"?

**Answer:** 3. "ace" itself is a subsequence of "abcde". It cannot be longer than the shorter string.

**Uses.** Line-based `diff` tools report the lines outside a longest common subsequence of the two files (production tools use Myers' `O((m + n) D)` algorithm, fast when the files differ in few lines `D`). The shortest common supersequence has length `m + n − LCS`, and the fewest deletions that make two strings equal is `m + n − 2 · LCS` (practice problems 1 and 6).

## Edit distance: three operations and the minimum

The **edit distance** (Levenshtein distance) from `a` to `b` is the fewest single-character operations that turn `a` into `b`, where an operation **inserts** a character, **deletes** one, or **replaces** one with another. "horse" → "ros" takes 3: replace h with r, delete r, delete e.

**State:** `d(i, j)` = edit distance from `a[:i]` to `b[:j]`. **Base cases:** `d(i, 0) = i` (delete all `i` characters) and `d(0, j) = j` (insert all `j`). **Last decision**, about the end of the target `b[:j]` and the end of the source `a[:i]`:

- `a[i - 1] == b[j - 1]`: keep it for free, `d(i − 1, j − 1)`.
- **replace** `a[i - 1]` by `b[j - 1]`: `1 + d(i − 1, j − 1)`.
- **delete** `a[i - 1]`: `1 + d(i − 1, j)` (the rest of `a` must still become all of `b[:j]`).
- **insert** `b[j - 1]` at the end: `1 + d(i, j − 1)` (all of `a[:i]` must become `b[:j − 1]`).

```text
d(i, j) = d(i − 1, j − 1) if a[i − 1] = b[j − 1];   otherwise 1 + min(d(i − 1, j), d(i, j − 1), d(i − 1, j − 1))
```

> **Why the minimum over three cases is correct**
>
> **Alignments.** Any edit sequence can be drawn as an **alignment**: write `a` above `b`, line up each surviving character of `a` with the character it ends up as, put a gap under deleted characters and above inserted ones. The cost of the alignment (columns that are not an equal pair) is at most the number of operations, because each non-free column needs at least one operation, and replacing a character twice, or inserting and then deleting, only wastes operations. Conversely every alignment is realised by exactly that many operations. So the edit distance is the cheapest alignment.
>
> **The last column** of an alignment of `a[:i]` with `b[:j]` is one of three kinds: (`a[i − 1]` over `b[j − 1]`), (`a[i − 1]` over a gap) or (a gap over `b[j − 1]`). Removing it leaves an alignment of `(i − 1, j − 1)`, `(i − 1, j)` or `(i, j − 1)`, and the cheapest alignment with a given last column is the cheapest alignment of the rest plus that column's cost (cut and paste). The three kinds are exhaustive, so the minimum over them is the optimum: exactly the recurrence.
>
> **Why an equal pair needs no minimum.** Neighbouring cells differ by at most 1: `d(i − 1, j − 1) ≤ d(i − 1, j) + 1` (turn `a[:i − 1]` into `b[:j]`, then delete its last character) and `d(i − 1, j − 1) ≤ d(i, j − 1) + 1` (insert `a[i − 1]` after `a[:i − 1]`, then edit `a[:i]` into `b[:j − 1]`). So when the last characters match, the free diagonal is never worse than the other two options.

> **Comparing position by position**
>
> A tempting shortcut replaces every mismatched position and adds or deletes the length difference at the end. For "abc" → "bc" it replaces a → b, b → c and deletes the last c: 3 operations. The edit distance is 1 (delete the first a). Position-wise comparison never considers shifting one string against the other, which is exactly what insertions and deletions do.

### Reconstructing the edit script

Walk back from `(m, n)`: at each cell, pick a case whose value plus its cost equals the cell. Prefer "keep" when the characters match and `d(i, j) = d(i − 1, j − 1)`; otherwise check replace (`d(i − 1, j − 1) + 1`), delete (`d(i − 1, j) + 1`), insert (`d(i, j − 1) + 1`). On the border only deletes (column 0) or inserts (row 0) remain. Each step follows an optimal choice, so the collected operations, read in reverse, cost exactly `d(m, n)`. For "horse" → "ros" the walk gives: replace h → r, keep o, delete r, keep s, delete e.

**Variants** change the costs, not the shape: different prices per operation (LCS-based deletion distance allows only deletes and inserts, so a replace costs 2), case-insensitive comparison, or the Damerau variant that also allows swapping two adjacent characters (one more case reading `d(i − 2, j − 2)`). Biologists use the same table with a scoring matrix (Needleman–Wunsch).

## Palindromes: subsequence vs substring

A palindrome reads the same backwards. Two different questions are asked about them, and they need different tools. In "bbbab" the longest palindromic **subsequence** is "bbbb" (length 4, skipping the a); the longest palindromic **substring** (contiguous) is "bbb" (length 3).

### Longest palindromic subsequence: an interval DP

One string, so the state is a **substring** `s[i … j]` given by its two ends. `p(i, j)` = the length of the longest palindromic subsequence of `s[i … j]`. Look at both ends:

```text
p(i, i) = 1;   p(i, j) = p(i + 1, j − 1) + 2 if s[i] = s[j];   otherwise max(p(i + 1, j), p(i, j − 1));   p(i + 1, i) = 0 (empty)
```

The proof is the LCS proof mirrored. If the end characters are equal, some longest palindromic subsequence uses both of them as its outer pair (an optimal one can be re-matched to the outermost equal pair without losing length). If they differ, they cannot both be the outer pair of a palindrome, so one end is unused. `p(i, j)` reads **shorter** intervals, so fill `i` from `n − 1` down to 0 and `j` upwards from `i`, or fill by increasing length. This is the first **interval DP** of the course; [Interval DP](https://sanoy24.github.io/dsa-academy-site/interval-dp/index.md) develops the family.

**The LCS shortcut.** The longest palindromic subsequence of `s` has the same **length** as `LCS(s, reverse(s))`. A palindromic subsequence is a subsequence of both strings, so the LCS is at least as long; the converse inequality takes an argument (an LCS can be transformed into a palindrome of the same length). But the particular string a reconstruction returns need not be a palindrome: the length-3 common subsequences of "abcab" and "bacba" include "acb". Use the shortcut for the length; reconstruct from the interval table.

### Longest palindromic substring: expand, do not tabulate

For substrings the DP state is a yes/no table: `P(i, j)` = "`s[i … j]` is a palindrome" = (`s[i] = s[j]` and (`j − i < 2` or `P(i + 1, j − 1)`)). It costs `Θ(n²)` time and `Θ(n²)` space whatever the input. **Expand around centre** ([Strings](https://sanoy24.github.io/dsa-academy-site/strings/index.md)) grows a palindrome from each of the `2n − 1` centres while the ends match: also `O(n²)` time in the worst case, but `O(1)` space, and on typical inputs each expansion stops after a few characters.

Both are quadratic on "aaaa…", where every expansion runs to an end; on random text expansion is over 100 times faster.

| n (CPython 3.13.5) | DP table | Expand around centre |
| --- | --- | --- |
| 1,000 random over {a, b} | 0.092 s | 0.0014 s |
| 3,000 random over {a, b} | 0.85 s | 0.0041 s |
| 1,000 all `a` | 0.19 s | 0.10 s |
| 3,000 all `a` | 1.74 s | 0.93 s |

The table is still worth knowing: it answers "is `s[i … j]` a palindrome?" for **every** pair in `O(1)` after `O(n²)` preprocessing, which is what [Interval DP](https://sanoy24.github.io/dsa-academy-site/interval-dp/index.md) needs for palindrome partitioning. Linear time is possible with **Manacher's algorithm**, which reuses the mirror image of palindromes already found ([Suffix Arrays and Manacher's Algorithm](https://sanoy24.github.io/dsa-academy-site/advanced-strings/index.md)).

## Counting: distinct subsequences

How many times does `t` occur in `s` as a subsequence, counting different sets of positions separately? "bag" occurs 5 times in "babgbag". **State:** `c(i, j)` = number of ways to pick positions in `s[:i]` that spell `t[:j]`. Split by whether the last character of `s[:i]` is used as the last character of `t[:j]`:

```text
c(i, j) = c(i − 1, j) + (c(i − 1, j − 1) if s[i − 1] = t[j − 1] else 0);   c(i, 0) = 1;   c(0, j) = 0 for j > 0
```

**Why it counts each occurrence once.** An occurrence of `t[:j]` in `s[:i]` is a set of increasing positions. Either it does not use position `i − 1` (then it is an occurrence in `s[:i − 1]`, counted by `c(i − 1, j)`), or it does, and then position `i − 1` must spell the last character `t[j − 1]` and the other positions form an occurrence of `t[:j − 1]` in `s[:i − 1]`. The two groups are disjoint and together exhaustive, and each is in bijection with what the term counts. The base cases: the empty `t` occurs once in any prefix (choose no positions), and a non-empty `t` never occurs in the empty prefix.

Unlike LCS, the "use it" branch is **added** to the "skip it" branch even when the characters match: skipping a matching character is a different set of positions. Counts grow quickly (`C(2k, k)` for `t = ` "a" × `k` in `s = ` "a" × `2k`); Python integers are exact, other languages need the problem's modulus or 64-bit integers.

## Pattern matching: wildcard and regular expressions

Both problems ask whether a pattern `p` matches the **whole** string `s`. State: `M(i, j)` = "`s[:i]` matches `p[:j]`". They differ in what `*` means, and that changes the recurrence.

|  | Wildcard (glob) | Regular expression (subset) |
| --- | --- | --- |
| single character | `?` matches any one character | `.` matches any one character |
| `*` | any sequence, including empty | zero or more copies of the **preceding** element |
| "abc" vs "a*" | True | False ("a*" is a, aa, …) |
| empty string matches | only `*`, `**`, … | `x*`, `x*y*`, `.*`, … (every `*` paired) |

### Wildcard matching

If `p[j − 1]` is a letter or `?`, it must match `s[i − 1]`: `M(i, j) = ` (match) and `M(i − 1, j − 1)`. If it is `*`, either the star matches the empty sequence, `M(i, j − 1)`, or it matches at least one character, and then it also swallows `s[i − 1]` and may continue: `M(i − 1, j)` (for `i ≥ 1`). Reading `M(i − 1, j)` (same `j`) is what lets one star cover any number of characters without a loop over lengths.

**Base cases.** `M(0, 0) = ` True. `M(i, 0) = ` False for `i > 0` (an empty pattern matches only the empty string). `M(0, j)` = True exactly when `p[:j]` consists only of stars: `M(0, j) = (p[j − 1] = *)` and `M(0, j − 1)`.

> **Getting row 0 wrong**
>
> Initialising the whole row 0 to False apart from `M(0, 0)` looks natural ("an empty string matches nothing"). It makes "" vs "*" False, and, because row 0 feeds the rest of the table, also "a" vs "*a": the `a` reads `M(0, 1)`, which should be True (the star matched nothing). Listing 6 prints both.

### Regular-expression matching with `.` and `*`

Here `*` belongs to the element before it, so the pattern is read in **units** (`x` or `x*`). If `p[j − 1]` is not `*`, as before: `M(i, j) = ` match(`s[i − 1]`, `p[j − 1]`) and `M(i − 1, j − 1)`. If `p[j − 1]` is `*`, the unit is `p[j − 2 … j − 1]` and:

- **zero copies:** drop the whole unit, `M(i, j − 2)`;
- **one or more copies:** `s[i − 1]` must match `p[j − 2]`, and then the unit can still match more of what comes before: `M(i − 1, j)`.

Row 0: `M(0, j) = (p[j − 1] = *)` and `M(0, j − 2)`, so "" matches "a*b*" but not "a*b". Getting it wrong breaks matches that start with an optional unit: "b" vs "a*b" must be True (zero a's), and with row 0 all False it is False.

> **A greedy star**
>
> Matching a star against as many characters as possible and never reconsidering fails: for "aaa" vs "a*a" the star takes all three a's and the final `a` has nothing left, so greedy says False; the answer is True (the star takes two). The DP tries every split implicitly, because `M(i, j)` combines "stop the star here" and "take one more".

**Cost:** `(m + 1)(n + 1)` cells, `O(1)` each: `Θ(m n)`. Plain backtracking without memoization is exponential on patterns like "a*a*a*a*b" against "aaaa…"; this is the "catastrophic backtracking" that makes some real regex engines hang. Real engines support far more syntax; the DP is the clean core of the problem.

## Interleaving strings: a state that drops a redundant index

Is `s₃` an interleaving of `s₁` and `s₂`, meaning all their characters merged with each string's order kept? "abaabc" interleaves "aab" and "abc" (a b from `s₂`, a a b from `s₁`, c from `s₂`).

**State.** A partial merge has used some prefix `s₁[:i]` and some prefix `s₂[:j]`, and it has produced `s₃[:i + j]`. The third index is determined by the other two, so `V(i, j)` = "`s₃[:i + j]` is an interleaving of `s₁[:i]` and `s₂[:j]`" suffices. The last character of `s₃[:i + j]` came from `s₁` or from `s₂`:

```text
V(i, j) = (V(i − 1, j) and s₁[i − 1] = s₃[i + j − 1]) or (V(i, j − 1) and s₂[j − 1] = s₃[i + j − 1]);   V(0, 0) = True
```

Check `len(s₃) = len(s₁) + len(s₂)` first; otherwise the answer is False and the formula would index past `s₃`. The border needs no special code if the two terms are guarded by `i > 0` and `j > 0`.

> **Two pointers and a preference**
>
> A greedy merge takes the next character from `s₁` whenever it matches, else from `s₂`. On `s₁ = ` "aab", `s₂ = ` "abc", `s₃ = ` "abaabc" it takes `a` from `s₁`, then needs `b`, but `s₁` offers `a` and `s₂` offers `a`: stuck, so it answers False. The correct merge takes the first `a` from `s₂`. When both strings offer the same character, the choice matters later, and only the DP keeps both options open.

## See it

*Interactive figure on the page: The LCS table and its walk back. Before each cell, decide: do the characters match, and so which cells matter?*

```text
 ∅ B D C A B
∅ 0 0 0 0 0 0
A 0 0 0 0 1 1
B 0 1 1 1 1 2
C 0 1 1 2 2 2
B 0 1 1 2 2 3
D 0 1 2 2 2 3
A 0 1 2 2 3 3
B 0 1 2 2 3 4
highlighted (row, column): (8, 6) (7, 5) (4, 4) (3, 2)
```

LCS table for a = "ABCBDAB" (rows) and b = "BDCAB" (columns). Highlighted: the matched cells on the walk back from the corner, spelling B, C, A, B. L(7, 5) = 4.

```text
 ∅ r o s
∅ 0 1 2 3
h 1 1 2 3
o 2 2 1 2
r 3 2 2 2
s 4 3 3 2
e 5 4 4 3
highlighted (row, column): (6, 4) (5, 4) (4, 3) (3, 3) (2, 2) (1, 1)
```

Edit distance "horse" → "ros". The walk back: (5, 3) delete e → (4, 3) keep s → (3, 2) delete r → (2, 2) keep o → (1, 1) replace h → r → (0, 0). Distance 3.

```text
 ∅ b a g
∅ 1 0 0 0
b 1 1 0 0
a 1 1 1 0
b 1 2 1 0
g 1 2 1 1
b 1 3 1 1
a 1 3 4 1
g 1 3 4 5
highlighted (row, column): (8, 4)
```

Distinct subsequences: c(i, j) = occurrences of "bag"[:j] in "babgbag"[:i]. Column ∅ is all 1 (the empty target occurs once). Answer 5.

```text
 ∅ c * a * b
∅ T F T F T F
a F F F T T F
a F F F F T F
b F F F F F T
highlighted (row, column): (4, 6)
```

Regex "aab" vs "c*a*b" (T = matches). Row ∅ is True under each star whose units can all vanish. Answer T.

## The code

### Listing 1: LCS: the table and one reconstructed subsequence

```python
def lcs_table(a, b):
    m, n = len(a), len(b)
    L = [[0] * (n + 1) for _ in range(m + 1)]   # row 0 and column 0: empty prefixes
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if a[i - 1] == b[j - 1]:
                L[i][j] = L[i - 1][j - 1] + 1     # pair the two last characters
            else:
                L[i][j] = max(L[i - 1][j], L[i][j - 1])   # drop one of them
    return L

def lcs(a, b):
    L = lcs_table(a, b)
    i, j, out = len(a), len(b), []
    while i > 0 and j > 0:
        if a[i - 1] == b[j - 1]:
            out.append(a[i - 1])
            i, j = i - 1, j - 1
        elif L[i - 1][j] >= L[i][j - 1]:          # tie: prefer moving up
            i -= 1
        else:
            j -= 1
    return ''.join(reversed(out))

print(lcs_table('ABCBDAB', 'BDCAB')[-1][-1], lcs('ABCBDAB', 'BDCAB'))
print(lcs('abcde', 'ace'), repr(lcs('abc', 'xyz')))
# 4 BCAB
# ace ''
```

- Line 3: A list of independent rows (never `[[0] * (n + 1)] * (m + 1)`, which repeats one row object). Row 0 and column 0 stay 0: the LCS with an empty prefix is empty.
- Lines 4–9: Row by row, left to right: each cell reads up-left, up and left, all computed already. `a[i - 1]` is the last character of the prefix of length `i`.
- Lines 14–22: Walk back. Equal characters were paired (by the proof, some LCS pairs them), so record and move diagonally; otherwise move towards the larger neighbour, the case the maximum came from.
- Line 23: Characters were collected from the end, so reverse them.

### Listing 2: Edit distance with the edit script

```python
def edit_distance(a, b):
    m, n = len(a), len(b)
    d = [[0] * (n + 1) for _ in range(m + 1)]
    for i in range(m + 1):
        d[i][0] = i                          # delete all of a[:i]
    for j in range(n + 1):
        d[0][j] = j                          # insert all of b[:j]
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if a[i - 1] == b[j - 1]:
                d[i][j] = d[i - 1][j - 1]    # keep for free
            else:
                d[i][j] = 1 + min(d[i - 1][j],       # delete a[i - 1]
                                  d[i][j - 1],       # insert b[j - 1]
                                  d[i - 1][j - 1])   # replace
    return d

def edit_script(a, b):
    d = edit_distance(a, b)
    i, j, ops = len(a), len(b), []
    while i > 0 or j > 0:
        if i and j and a[i - 1] == b[j - 1] and d[i][j] == d[i - 1][j - 1]:
            ops.append('keep ' + a[i - 1]); i, j = i - 1, j - 1
        elif i and j and d[i][j] == d[i - 1][j - 1] + 1:
            ops.append('sub ' + a[i - 1] + '>' + b[j - 1]); i, j = i - 1, j - 1
        elif i and d[i][j] == d[i - 1][j] + 1:
            ops.append('del ' + a[i - 1]); i -= 1
        else:
            ops.append('ins ' + b[j - 1]); j -= 1
    return d[-1][-1], ops[::-1]

print(edit_script('horse', 'ros'))
print(edit_script('intention', 'execution')[0], edit_script('', 'ab'), edit_script('abc', 'bc'))
# (3, ['sub h>r', 'keep o', 'del r', 'keep s', 'del e'])
# 5 (2, ['ins a', 'ins b']) (1, ['del a', 'keep b', 'keep c'])
```

- Lines 4–7: The border: turning a prefix into the empty string takes one delete per character; building `b[:j]` from nothing takes `j` inserts.
- Lines 10–15: Equal last characters cost nothing (and the proof shows the diagonal is then never worse). Otherwise one of three operations ends an optimal script, and the rest is a smaller instance.
- Lines 21–29: Walk back, choosing a case whose value plus its cost equals the cell, so every step lies on an optimal script. On the border only one move is possible (`i` or `j` is 0).
- Line 30: Operations were found from the end; reversing gives them in left-to-right order.

### Listing 3: Longest palindromic subsequence: interval table and the LCS shortcut

```python
def lps(s):
    n = len(s)
    if n == 0:
        return ''
    p = [[0] * n for _ in range(n)]
    for i in range(n - 1, -1, -1):           # i downwards: row i + 1 is ready
        p[i][i] = 1
        for j in range(i + 1, n):
            if s[i] == s[j]:
                p[i][j] = p[i + 1][j - 1] + 2      # an empty middle reads 0
            else:
                p[i][j] = max(p[i + 1][j], p[i][j - 1])
    left, right, i, j = [], [], 0, n - 1        # walk inwards from the full interval
    while i <= j:
        if i == j:
            left.append(s[i]); break
        if s[i] == s[j]:
            left.append(s[i]); right.append(s[j]); i, j = i + 1, j - 1
        elif p[i + 1][j] >= p[i][j - 1]:
            i += 1
        else:
            j -= 1
    return ''.join(left) + ''.join(reversed(right))

def lcs_len(a, b):
    prev = [0] * (len(b) + 1)
    for x in a:
        cur = [0]
        for j, y in enumerate(b, 1):
            cur.append(prev[j - 1] + 1 if x == y else max(prev[j], cur[j - 1]))
        prev = cur
    return prev[-1]

print(lps('bbbab'), lps('cbbd'), lps('character'))
print(len(lps('abcab')), lcs_len('abcab', 'bacba'))
# bbbb bb carac
# 3 3
```

- Lines 5–12: `p[i][j]` for the substring `s[i … j]`. It reads row `i + 1` and the cell to its left, so `i` goes downwards and `j` upwards. When `j = i + 1` and the ends match, `p[i + 1][j - 1]` is `p[i + 1][i]`, a cell below the diagonal that is still 0: the empty middle.
- Lines 13–23: Reconstruction walks inwards: equal ends are the outer pair; otherwise drop the end whose removal keeps the larger value. A lone middle character is added once.
- Lines 25–32: An LCS length with two rows (rolled as in [DP Space Optimization](https://sanoy24.github.io/dsa-academy-site/dp-space-optimization/index.md)), to compare `LCS(s, reverse(s))` with the palindrome length.

### Listing 4: Palindromic substrings: the yes/no table and expand around centre

```python
def longest_pal_table(s):
    n = len(s)
    P = [[False] * n for _ in range(n)]
    lo, hi = 0, 0                            # best is s[lo:hi]
    for i in range(n - 1, -1, -1):
        for j in range(i, n):
            if s[i] == s[j] and (j - i < 2 or P[i + 1][j - 1]):
                P[i][j] = True
                if j + 1 - i > hi - lo:
                    lo, hi = i, j + 1
    return s[lo:hi]

def longest_pal_expand(s):
    lo, hi = 0, 0
    for c in range(2 * len(s) - 1):          # centres: characters and gaps
        l, r = c // 2, c // 2 + c % 2
        while l >= 0 and r < len(s) and s[l] == s[r]:
            l, r = l - 1, r + 1
        if r - l - 1 > hi - lo:              # s[l + 1:r] is a palindrome
            lo, hi = l + 1, r
    return s[lo:hi]

for s in ('babad', 'cbbd', 'forgeeksskeegfor', 'a'):
    print(longest_pal_table(s), longest_pal_expand(s))
# aba bab
# bb bb
# geeksskeeg geeksskeeg
# a a
```

- Lines 5–10: `P(i, j)` is True when the ends match and the inside is a palindrome (or there is no inside: `j − i < 2`). `i` downwards so row `i + 1` is ready. `Θ(n²)` time and memory on every input.
- Lines 15–20: Centre `c` is character `c / 2` when `c` is even and the gap after it when odd. Expansion stops at the first mismatch; when the loop ends, `s[l + 1 : r]` is the palindrome found. `O(1)` extra memory.
- Line 9: Both use a strict `>`, so the first longest palindrome found is kept. They scan in different orders, so on ties they can report different palindromes of the same length: on "babad" the table (starting from the right) keeps "aba", expansion keeps "bab". Both are correct answers.

### Listing 5: Distinct subsequences

```python
def num_distinct(s, t):
    m, n = len(s), len(t)
    c = [[0] * (n + 1) for _ in range(m + 1)]
    for i in range(m + 1):
        c[i][0] = 1                          # the empty target: choose nothing
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            c[i][j] = c[i - 1][j]            # s[i - 1] not used
            if s[i - 1] == t[j - 1]:
                c[i][j] += c[i - 1][j - 1]   # s[i - 1] spells t[j - 1]
    return c[m][n]

print(num_distinct('rabbbit', 'rabbit'), num_distinct('babgbag', 'bag'))
print(num_distinct('abc', ''), num_distinct('', 'a'), num_distinct('aaaa', 'aa'))
# 3 5
# 1 0 6
```

- Lines 4–5: Column 0 is 1 in every row; row 0 is 0 elsewhere (a non-empty target cannot be spelled from nothing).
- Lines 8–10: Disjoint split on the last position of `s[:i]`: unused, or used as the last character of `t[:j]` (only possible if they are equal). The two counts add.

### Listing 6: Wildcard and regex matching, and the row-0 bug

```python
def wildcard_match(s, p, fill_row0=True):
    m, n = len(s), len(p)
    M = [[False] * (n + 1) for _ in range(m + 1)]
    M[0][0] = True
    if fill_row0:
        for j in range(1, n + 1):
            M[0][j] = p[j - 1] == '*' and M[0][j - 1]   # only stars match ""
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if p[j - 1] == '*':
                M[i][j] = M[i][j - 1] or M[i - 1][j]      # empty, or one more char
            else:
                M[i][j] = p[j - 1] in ('?', s[i - 1]) and M[i - 1][j - 1]
    return M[m][n]

def regex_match(s, p, fill_row0=True):
    m, n = len(s), len(p)
    M = [[False] * (n + 1) for _ in range(m + 1)]
    M[0][0] = True
    if fill_row0:
        for j in range(2, n + 1):
            M[0][j] = p[j - 1] == '*' and M[0][j - 2]   # every unit x* can vanish
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if p[j - 1] == '*':
                zero = M[i][j - 2]                        # drop the unit x*
                more = p[j - 2] in ('.', s[i - 1]) and M[i - 1][j]
                M[i][j] = zero or more
            else:
                M[i][j] = p[j - 1] in ('.', s[i - 1]) and M[i - 1][j - 1]
    return M[m][n]

print(wildcard_match('adceb', '*a*b'), wildcard_match('acdcb', 'a*c?b'), wildcard_match('abc', 'a*'))
print(regex_match('aab', 'c*a*b'), regex_match('mississippi', 'mis*is*p*.'), regex_match('abc', 'a*'))
print(wildcard_match('', '*'), wildcard_match('a', '*a'), wildcard_match('a', '*a', fill_row0=False))
print(regex_match('b', 'a*b'), regex_match('b', 'a*b', fill_row0=False), regex_match('aaa', 'a*a'))
# True False True
# True False False
# True True False
# True False True
```

- Lines 5–7: Wildcard row 0: the empty string matches `p[:j]` only if every character so far is a star. `fill_row0=False` reproduces the common bug.
- Lines 10–13: A star either matches nothing (`M[i][j - 1]`) or swallows `s[i − 1]` and stays available (`M[i - 1][j]`, same `j`). Any other character must match the last character of `s[:i]`.
- Lines 20–22: Regex row 0: a pattern prefix can match "" only if it is a sequence of units `x*`; each `*` looks two back, past its own letter.
- Lines 25–28: Star: zero copies (skip the two-character unit), or one more copy if `s[i − 1]` matches the starred element, staying on the same unit.
- Lines 35–36: The row-0 bug: "a" vs "*a" and "b" vs "a*b" become False although the leading unit can match nothing. "aaa" vs "a*a" is True: a greedy star would have failed.

### Listing 7: Interleaving strings, and why greedy fails

```python
def is_interleave(s1, s2, s3):
    m, n = len(s1), len(s2)
    if m + n != len(s3):
        return False
    V = [[False] * (n + 1) for _ in range(m + 1)]
    V[0][0] = True
    for i in range(m + 1):
        for j in range(n + 1):
            k = i + j - 1                    # the last character of s3[:i + j]
            if i > 0 and V[i - 1][j] and s1[i - 1] == s3[k]:
                V[i][j] = True               # it came from s1
            if j > 0 and V[i][j - 1] and s2[j - 1] == s3[k]:
                V[i][j] = True               # it came from s2
    return V[m][n]

def greedy_interleave(s1, s2, s3):           # wrong: prefers s1 on a tie
    i = j = 0
    for ch in s3:
        if i < len(s1) and s1[i] == ch:
            i += 1
        elif j < len(s2) and s2[j] == ch:
            j += 1
        else:
            return False
    return i == len(s1) and j == len(s2)

print(is_interleave('aabcc', 'dbbca', 'aadbbcbcac'), is_interleave('aabcc', 'dbbca', 'aadbbbaccc'))
print(is_interleave('aab', 'abc', 'abaabc'), greedy_interleave('aab', 'abc', 'abaabc'))
# True False
# True False
```

- Lines 3–4: Length check first: every character of `s₃` must come from exactly one of the two strings.
- Lines 7–13: The third index is `i + j`, so two indices suffice. `V[0][0]` is the seed; every other cell becomes True only from a True neighbour whose next character matches.
- Lines 16–25: Greedy commits to `s₁` whenever possible. On "abaabc" it takes the wrong `a` first and gets stuck at the `b`.

## What it costs

| Operation | Best | Worst | Space | Why |
| --- | --- | --- | --- | --- |
| LCS length / edit distance | `Θ(m n)` | `Θ(m n)` | `Θ(m n)`; `O(min(m, n))` rolled | `(m + 1)(n + 1)` cells, three neighbours each; every cell is filled whatever the input. |
| reconstruction (LCS, edit script) | – | `O(m + n)` | needs the full table | Each step decreases `i`, `j` or both; at most `m + n` steps. |
| longest palindromic subsequence | – | `Θ(n²)` | `Θ(n²)`; `O(n)` rolled | `n(n + 1)/2` intervals, `O(1)` each. |
| longest palindromic substring, table | – | `Θ(n²)` | `Θ(n²)` | One boolean per pair `i ≤ j`. |
| longest palindromic substring, expand | `Θ(n)` | `Θ(n²)` | `O(1)` | `2n − 1` centres; each expansion stops at a mismatch (best: all distinct characters) or runs to an end (worst: one repeated character). |
| distinct subsequences, matching, interleaving | – | `Θ(m n)` | `Θ(m n)` | Same table shape, `O(1)` per cell. |
| brute force (subsequences, scripts, backtracking) | – | exponential | `O(m + n)` depth | `2ᵐ` subsequences; plain LCS recursion made 5,408,311 calls for 169 states at length 12. |

**Theory vs practice.** `Θ(m n)` with `m = n = 10⁴` is `10⁸` cell updates: tens of seconds in CPython, well under a second in C. Interview constraints for these problems are usually `m, n ≤ 1000` (about `10⁶` cells, under a second in Python). The quadratic bound is believed to be essentially optimal for edit distance and LCS: a strongly subquadratic algorithm would refute the Strong Exponential Time Hypothesis.

## Worked examples

### Filling and reading an LCS table

Compute the LCS of "ABCBDAB" and "BDCAB", then recover one LCS.

**Step 1.** Row 0 and column 0 are 0. Row A: only column A (j = 4) matches, so `L(1, 4) = L(0, 3) + 1 = 1`, and the 1 carries to the right.

**Step 2.** Row B (i = 2): column B (j = 1) matches, `L(2, 1) = 1`; column B (j = 5) matches, `L(2, 5) = L(1, 4) + 1 = 2`. Elsewhere take the larger of up and left.

**Step 3.** Continue row by row. The last row ends with `L(7, 5) = 4`.

```text
 ∅ B D C A B
∅ 0 0 0 0 0 0
A 0 0 0 0 1 1
B 0 1 1 1 1 2
C 0 1 1 2 2 2
B 0 1 1 2 2 3
D 0 1 2 2 2 3
A 0 1 2 2 3 3
B 0 1 2 2 3 4
highlighted (row, column): (8, 6)
```

**Step 4.** Walk back: B = B, record B, go to (6, 4). A = A, record A, go to (5, 3). D ≠ C, up (3) vs left (2): up, (4, 3). B ≠ C: up 2 vs left 1, up to (3, 3). C = C, record, (2, 2). B ≠ D: up is 0, left is 1, so left to (2, 1). B = B, record. Reversed: B C A B.

```text
 ∅ B D C A B
∅ 0 0 0 0 0 0
A 0 0 0 0 1 1
B 0 1 1 1 1 2
C 0 1 1 2 2 2
B 0 1 1 2 2 3
D 0 1 2 2 2 3
A 0 1 2 2 3 3
B 0 1 2 2 3 4
highlighted (row, column): (8, 6) (7, 5) (4, 4) (3, 2)
```

**Takeaway:** Fill with the recurrence, then retrace which case produced each value; ties decide which of several LCSs is returned.

### Edit distance and its script

Turn "horse" into "ros" with the fewest operations, and list them.

**Step 1.** Border: column 0 is 0 … 5 (deletes), row 0 is 0 … 3 (inserts).

**Step 2.** Row o (i = 2): `d(2, 2)`: o = o, so `d(1, 1) = 1`. Row r: `d(3, 1)`: r = r, `d(2, 0) = 2`. Row s: `d(4, 3) = d(3, 2) = 2` (s = s). Row e: `d(5, 3) = 1 + min(d(4, 3), d(5, 2), d(4, 2)) = 1 + min(2, 4, 3) = 3`.

```text
 ∅ r o s
∅ 0 1 2 3
h 1 1 2 3
o 2 2 1 2
r 3 2 2 2
s 4 3 3 2
e 5 4 4 3
highlighted (row, column): (6, 4)
```

**Step 3.** Walk back from (5, 3): 3 = 2 + 1 from up: delete e. (4, 3): s = s with equal diagonal: keep. (3, 2): 2 = 1 + 1 from up (`d(2, 2) = 1`): delete r. (2, 2): keep o. (1, 1): `1 = d(0, 0) + 1`: replace h → r.

```text
 ∅ r o s
∅ 0 1 2 3
h 1 1 2 3
o 2 2 1 2
r 3 2 2 2
s 4 3 3 2
e 5 4 4 3
highlighted (row, column): (6, 4) (5, 4) (4, 3) (3, 3) (2, 2) (1, 1)
```

**Step 4.** Script in order: replace h → r, keep o, delete r, keep s, delete e. Cost 3, which equals `d(5, 3)`.

**Takeaway:** The table gives the distance; walking back through cases whose value matches gives an optimal script.

### Counting occurrences of "bag" in "babgbag"

Count the distinct subsequences of "babgbag" equal to "bag".

**Step 1.** Column ∅ is all 1. Row b (i = 1): `c(1, 1) = c(0, 1) + c(0, 0) = 1`.

**Step 2.** Row g (i = 4): `c(4, 3) = c(3, 3) + c(3, 2) = 0 + 1 = 1`: the first "bag" uses positions 0, 1, 3.

**Step 3.** Row a (i = 6): `c(6, 2) = c(5, 2) + c(5, 1) = 1 + 3 = 4`: four ways to spell "ba" ending at or before position 5.

**Step 4.** Row g (i = 7): `c(7, 3) = c(6, 3) + c(6, 2) = 1 + 4 = 5`. The occurrences either avoid the last g (1 of them) or end with it (4, one per "ba" before it).

```text
 ∅ b a g
∅ 1 0 0 0
b 1 1 0 0
a 1 1 1 0
b 1 2 1 0
g 1 2 1 1
b 1 3 1 1
a 1 3 4 1
g 1 3 4 5
highlighted (row, column): (8, 4) (7, 3) (7, 4)
```

**Takeaway:** Counting adds the "skip" and "use" branches; the two sets of positions are disjoint, so nothing is double counted.

### Regex "aab" vs "c*a*b"

Fill the matching table and decide whether "c*a*b" matches "aab".

**Step 1.** Row ∅: `M(0, 0) = T`. `j = 2` (`*` after c): `M(0, 0) = T`, so T. `j = 4` (`*` after a): `M(0, 2) = T`, so T. The letters c, a and b in row 0 are F.

```text
 ∅ c * a * b
∅ T F T F T F
a F F F T T F
a F F F F T F
b F F F F F T
highlighted (row, column): (1, 1) (1, 3) (1, 5)
```

**Step 2.** Row a (i = 1): `j = 3` (a): matches and `M(0, 2) = T`: T. `j = 4` (`*`): zero copies `M(1, 2) = F`; more: a matches a and `M(0, 4) = T`: T.

**Step 3.** Row a (i = 2): `j = 4`: more copies: `M(1, 4) = T`: T. `j = 3`: `M(1, 2) = F`: F. Row b (i = 3): `j = 5` (b): matches and `M(2, 4) = T`: T.

```text
 ∅ c * a * b
∅ T F T F T F
a F F F T T F
a F F F F T F
b F F F F F T
highlighted (row, column): (2, 4) (2, 5) (3, 5) (4, 6)
```

**Step 4.** Answer `M(3, 5) = T`: "c*" takes zero c's, "a*" takes two a's, b matches b.

**Takeaway:** A star unit either vanishes (two columns back) or eats one more character and stays (one row up); row 0 records which pattern prefixes can vanish.

### Interleaving: why two indices and no greedy

Is "abaabc" an interleaving of `s₁ = ` "aab" (rows) and `s₂ = ` "abc" (columns)?

**Step 1.** The cell `(i, j)` corresponds to having produced `s₃[:i + j]`; no third index is needed. `V(0, 0) = T`.

**Step 2.** Row 0: "a", "ab" come from `s₂`: `V(0, 1) = V(0, 2) = T`; "abc" ≠ "aba": `V(0, 3) = F`. Column 0: "a" from `s₁` T, "aa" ≠ "ab" F.

```text
 ∅ a b c
∅ T T T F
a T F T F
a F F T F
b F F T T
highlighted (row, column): (1, 1) (1, 2) (1, 3) (2, 1)
```

**Step 3.** `V(1, 2)`: `s₃[2] = a`; from above `V(0, 2) = T` with `s₁[0] = a`: T. `V(2, 2)`: `s₃[3] = a`, from `V(1, 2)` with `s₁[1] = a`: T. `V(3, 2)`: `s₃[4] = b = s₁[2]`: T. `V(3, 3)`: `s₃[5] = c = s₂[2]`, from `V(3, 2)`: T.

```text
 ∅ a b c
∅ T T T F
a T F T F
a F F T F
b F F T T
highlighted (row, column): (2, 3) (3, 3) (4, 3) (4, 4)
```

**Step 4.** True. The successful path starts with two steps along `s₂` (a, b). Greedy, which prefers `s₁` for the first `a`, is never on this path and fails at the `b`.

**Takeaway:** When a later index is determined by earlier ones, drop it from the state. When two choices look equal now, keep both: that is what the table does.

## Mistakes and edge cases

### Mixing prefix lengths with positions

The table has rows 0 … m; the last character of `a[:i]` is `a[i - 1]`. Writing `a[i]` either raises `IndexError` at `i = m` or compares the wrong characters and gives a plausible wrong number. Decide once that indices of the table are lengths and keep it.

### Subsequence vs substring

LCS allows gaps; the longest common **substring** does not. For a substring the state is "common suffix ending at `i` and `j`": `S(i, j) = S(i − 1, j − 1) + 1` on a match and **0** otherwise, answer = the maximum cell. Using the LCS `max` on a mismatch answers the wrong question ("abcde" vs "abfde": LCS 4, longest common substring 2).

### Wrong row 0 in pattern matching

The empty string matches "*" (wildcard) and "a*" (regex). With row 0 all False, "a" vs "*a" and "b" vs "a*b" both return False. Fill row 0 from the pattern: stars only (wildcard), units `x*` only (regex).

### Regex `*` is not the wildcard `*`

In a regular expression `*` repeats the element before it, so the star case looks two columns back (`M[i][j - 2]`) and checks `s[i − 1]` against `p[j − 2]`. Copying the wildcard recurrence accepts "abc" for "a*".

### Empty strings everywhere

LCS with "" is 0; edit distance from "" is the other length; "" occurs once as a subsequence of anything; "" vs "" matches; "", "", "" is an interleaving. A table with the empty-prefix border handles all of them if the base cases are right; test them explicitly.

### LCS(s, reverse s) returns a palindrome

Only its **length** equals the longest palindromic subsequence. "abcab" and "bacba" have "acb" among their longest common subsequences. Reconstruct the palindrome from the interval table.

### Greedy matching and merging

Greedy star ("aaa" vs "a*a" → False), greedy interleave ("aab", "abc", "abaabc" → False) and position-wise edit counting ("abc" → "bc": 3 instead of 1) all pass the first examples and fail later. Give a counterexample when you reject greedy; it shows the interviewer why the table is needed.

## Summary

- **Two-string state:** `f(i, j)` over prefixes `a[:i]`, `b[:j]`; decide on the last characters; read up-left, up, left; fill row by row. Border = empty prefixes. Last character of `a[:i]` is `a[i - 1]`.
- **LCS:** match → `L(i − 1, j − 1) + 1` (some LCS pairs equal last characters: re-pairing argument); else `max(L(i − 1, j), L(i, j − 1))`. Reconstruct by walking back; ties choose which LCS. Naive recursion: 5,408,311 calls for 169 cells.
- **Edit distance:** `d(i, 0) = i`, `d(0, j) = j`; equal → diagonal; else `1 + min`(delete up, insert left, replace diagonal). Proof by the last column of an alignment. Script: walk back through cases whose value matches.
- **Palindromes:** subsequence = interval DP `p(i, j)` (or `LCS(s, reverse s)` for the length only: "abcab" → "acb" is not a palindrome). Substring = expand around centre, `O(n²)` time, `O(1)` space (3,000 random: 0.85 s table vs 0.004 s); Manacher `O(n)`.
- **Counting:** distinct subsequences add "skip `s[i − 1]`" and "use it" (disjoint); `c(i, 0) = 1`.
- **Matching:** wildcard `*` = `M(i, j − 1)` or `M(i − 1, j)`; regex `x*` = `M(i, j − 2)` or (match and `M(i − 1, j)`). **Row 0** decides which pattern prefixes match "": stars only / `x*` units only.
- **Interleaving:** `V(i, j)`, third index `= i + j`; greedy merge fails on ("aab", "abc", "abaabc").
- **Cost:** `Θ(m n)` time and space; reconstruction `O(m + n)` but needs the table. Rolling to `O(min(m, n))` in [DP Space Optimization](https://sanoy24.github.io/dsa-academy-site/dp-space-optimization/index.md).

### Templates

#### Two-string table over prefixes

```python
def two_string_dp(a, b):
    m, n = len(a), len(b)
    f = [[0] * (n + 1) for _ in range(m + 1)]
    for i in range(m + 1):
        f[i][0] = i                          # base: column 0 (problem-specific)
    for j in range(n + 1):
        f[0][j] = j                          # base: row 0 (problem-specific)
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if a[i - 1] == b[j - 1]:
                f[i][j] = f[i - 1][j - 1]
            else:
                f[i][j] = 1 + min(f[i - 1][j], f[i][j - 1], f[i - 1][j - 1])
    return f[m][n]

print(two_string_dp('horse', 'ros'))
# 3
```

#### One-string interval table (palindromic subsequence)

```python
def lps_len(s):
    n = len(s)
    p = [[0] * n for _ in range(n)]
    for i in range(n - 1, -1, -1):
        p[i][i] = 1
        for j in range(i + 1, n):
            p[i][j] = p[i + 1][j - 1] + 2 if s[i] == s[j] else max(p[i + 1][j], p[i][j - 1])
    return p[0][n - 1] if n else 0

print(lps_len('bbbab'))
# 4
```

## Practice problems

### Delete operation for two strings

- Level: beginner
- Patterns: Subsequence DP
- On the page: https://sanoy24.github.io/dsa-academy-site/string-dp/#pr-string-dp-delete-operation

Given two words, return the minimum number of steps to make them equal, where one step deletes exactly one character from either word.

#### Examples

```text
word1 = "sea", word2 = "eat"
=> 2

word1 = "leetcode", word2 = "etco"
=> 4
```

- Delete s from "sea" and t from "eat": both become "ea".

#### Constraints

- `1 ≤ m, n ≤ 500`
- lowercase English letters

#### Hints

1. After the deletions, the common remaining string is a common subsequence of both words.
2. To delete as little as possible, keep as much as possible: the longest common subsequence.
3. Answer `= m + n − 2 · LCS`.

#### Brute force

Recurse on the last characters without memoization: equal → keep both; otherwise delete one of them.

```python
def min_distance(word1, word2):
    def f(i, j):
        if i == 0 or j == 0:
            return i + j                   # delete whatever is left
        if word1[i - 1] == word2[j - 1]:
            return f(i - 1, j - 1)
        return 1 + min(f(i - 1, j), f(i, j - 1))
    return f(len(word1), len(word2))
```

Time: exponential. Space: `O(m + n)` depth.

#### Optimized solution

LCS table, then `m + n − 2 · LCS`.

```python
def min_distance(word1, word2):
    m, n = len(word1), len(word2)
    L = [[0] * (n + 1) for _ in range(m + 1)]
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if word1[i - 1] == word2[j - 1]:
                L[i][j] = L[i - 1][j - 1] + 1
            else:
                L[i][j] = max(L[i - 1][j], L[i][j - 1])
    return m + n - 2 * L[m][n]
```

Time: `O(m n)`. Space: `O(m n)`.

#### Why it works

Deleting characters from both words until they are equal leaves a string `Z` that is a common subsequence; the number of deletions is `(m − |Z|) + (n − |Z|)`. Every common subsequence can be left this way, so the minimum is reached by the longest one. The brute force is the same decision on the last characters (an edit distance with only deletions), unmemoized. Fuzzed on 3,000 random pairs over {a, b, c}, lengths ≤ 8.

### Longest palindromic subsequence

- Level: easy
- Patterns: Subsequence DP, Interval DP
- On the page: https://sanoy24.github.io/dsa-academy-site/string-dp/#pr-string-dp-longest-palindromic-subsequence

Return the length of the longest palindromic subsequence of `s`.

#### Examples

```text
s = "bbbab"
=> 4

s = "cbbd"
=> 2
```

- "bbbb".
- "bb".

#### Constraints

- `1 ≤ n ≤ 1000`
- lowercase English letters

#### Hints

1. State over a substring: `p(i, j)` for `s[i … j]`.
2. Equal ends: both are the outer pair, `p(i + 1, j − 1) + 2`. Different ends: drop one.
3. Fill `i` from `n − 1` down, `j` from `i + 1` up. Or compute `LCS(s, reverse(s))`.

#### Brute force

Try every subsequence (bitmask) and keep the longest palindrome.

```python
def longest_palindrome_subseq(s):
    n, best = len(s), 0
    for mask in range(1, 1 << n):
        t = [s[i] for i in range(n) if mask >> i & 1]
        if t == t[::-1]:
            best = max(best, len(t))
    return best
```

Time: `O(2ⁿ · n)`. Space: `O(n)`.

#### Optimized solution

Interval table by decreasing `i`, two rows.

```python
def longest_palindrome_subseq(s):
    n = len(s)
    below = [0] * n                        # row i + 1
    for i in range(n - 1, -1, -1):
        row = [0] * n
        row[i] = 1
        for j in range(i + 1, n):
            if s[i] == s[j]:
                row[j] = below[j - 1] + 2  # p(i + 1, j - 1) + 2
            else:
                row[j] = max(below[j], row[j - 1])
        below = row
    return below[n - 1]
```

Time: `O(n²)`. Space: `O(n)`.

#### Why it works

If `s[i] = s[j]`, an optimal palindromic subsequence can be assumed to use them as its outer pair (replace its outer pair by them, or add them if it uses neither), so the inside is a best palindrome of `s[i + 1 … j − 1]`. Otherwise the two ends cannot both be used (a palindrome's ends are equal), so one is dropped. Row `i` reads only row `i + 1` and itself, so two rows suffice; `below[j - 1]` for `j = i + 1` is `below[i]`, which is 0 for the empty middle (it was never set in row `i + 1`). Fuzzed on 3,000 random strings over {a, b, c}, `n ≤ 12`.

### Minimum ASCII delete sum for two strings

- Level: medium
- Patterns: Subsequence DP
- On the page: https://sanoy24.github.io/dsa-academy-site/string-dp/#pr-string-dp-min-ascii-delete

Return the lowest total ASCII value (`ord`) of characters you must delete from `s1` and `s2` to make them equal.

#### Examples

```text
s1 = "sea", s2 = "eat"
=> 231

s1 = "delete", s2 = "leet"
=> 403
```

- Delete s (115) and t (116).
- Keep "let": delete d, e, e from "delete" (302) and one e from "leet" (101).

#### Constraints

- `1 ≤ m, n ≤ 1000`
- lowercase English letters

#### Hints

1. Like edit distance with only deletions, but each deletion costs the character's code.
2. Base cases are not `i` and `j` any more: `d(i, 0)` is the sum of codes of `s1[:i]`.
3. Equal last characters: keep both for free. Otherwise delete the last of one: `min(ord(s1[i − 1]) + d(i − 1, j), ord(s2[j − 1]) + d(i, j − 1))`.

#### Brute force

Plain recursion on the last characters.

```python
def minimum_delete_sum(s1, s2):
    def f(i, j):
        if i == 0:
            return sum(map(ord, s2[:j]))
        if j == 0:
            return sum(map(ord, s1[:i]))
        if s1[i - 1] == s2[j - 1]:
            return f(i - 1, j - 1)
        return min(ord(s1[i - 1]) + f(i - 1, j), ord(s2[j - 1]) + f(i, j - 1))
    return f(len(s1), len(s2))
```

Time: exponential. Space: `O(m + n)` depth.

#### Optimized solution

The deletion-only edit table with weights, border = prefix sums of codes.

```python
def minimum_delete_sum(s1, s2):
    m, n = len(s1), len(s2)
    d = [[0] * (n + 1) for _ in range(m + 1)]
    for i in range(1, m + 1):
        d[i][0] = d[i - 1][0] + ord(s1[i - 1])
    for j in range(1, n + 1):
        d[0][j] = d[0][j - 1] + ord(s2[j - 1])
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if s1[i - 1] == s2[j - 1]:
                d[i][j] = d[i - 1][j - 1]
            else:
                d[i][j] = min(ord(s1[i - 1]) + d[i - 1][j], ord(s2[j - 1]) + d[i][j - 1])
    return d[m][n]
```

Time: `O(m n)`. Space: `O(m n)`.

#### Why it works

The kept string is a common subsequence, and each character outside it is deleted once. On equal last characters keeping both is optimal: an optimal solution that deletes one of them can re-pair it (the exchange in the LCS proof), saving at least as much as it costs. On different last characters at least one of them is deleted, paying its code, and the rest is the smaller instance. This is **not** "maximise the LCS length": the best kept string maximises the sum of codes, which can be a shorter subsequence of larger letters. Fuzzed on 3,000 random pairs over {a, b, c, z}, lengths ≤ 8.

### Distinct subsequences

- Level: medium
- Patterns: Subsequence DP
- On the page: https://sanoy24.github.io/dsa-academy-site/string-dp/#pr-string-dp-distinct-subsequences

Given strings `s` and `t`, return the number of distinct subsequences of `s` equal to `t` (different sets of positions count separately).

#### Examples

```text
s = "rabbbit", t = "rabbit"
=> 3

s = "babgbag", t = "bag"
=> 5
```

- Choose which of the three b's to leave out.

#### Constraints

- `1 ≤ m, n ≤ 1000`
- the answer fits in a signed 32-bit integer

#### Hints

1. State `c(i, j)`: occurrences of `t[:j]` in `s[:i]`.
2. Split on whether position `i − 1` of `s` is used, as the last character of `t[:j]`.
3. Base: `c(i, 0) = 1`, `c(0, j) = 0` for `j > 0`. When the characters match, add both branches.

#### Brute force

Try every set of `|t|` positions in `s`.

```python
from itertools import combinations

def num_distinct(s, t):
    return sum(1 for pos in combinations(range(len(s)), len(t))
               if all(s[p] == ch for p, ch in zip(pos, t)))
```

Time: `O(C(m, n) · n)`. Space: `O(n)`.

#### Optimized solution

The disjoint-split table.

```python
def num_distinct(s, t):
    m, n = len(s), len(t)
    c = [[0] * (n + 1) for _ in range(m + 1)]
    for i in range(m + 1):
        c[i][0] = 1
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            c[i][j] = c[i - 1][j]
            if s[i - 1] == t[j - 1]:
                c[i][j] += c[i - 1][j - 1]
    return c[m][n]
```

Time: `O(m n)`. Space: `O(m n)`.

#### Why it works

Occurrences of `t[:j]` in `s[:i]` split into those avoiding position `i − 1` (counted by `c(i − 1, j)`) and those using it, which requires `s[i − 1] = t[j − 1]` and leaves an occurrence of `t[:j − 1]` in `s[:i − 1]`. Disjoint and exhaustive, so the counts add. The brute force counts position sets directly, an independent check. Fuzzed on 3,000 random pairs over {a, b}, `m ≤ 10`, `n ≤ 4`.

### Wildcard matching

- Level: hard
- Patterns: Subsequence DP, Backtracking
- On the page: https://sanoy24.github.io/dsa-academy-site/string-dp/#pr-string-dp-wildcard-matching

Implement matching of the whole string `s` against pattern `p`, where `?` matches any single character and `*` matches any sequence of characters (including the empty sequence).

#### Examples

```text
s = "aa", p = "a"
=> False

s = "aa", p = "*"
=> True

s = "cb", p = "?a"
=> False

s = "adceb", p = "*a*b"
=> True
```

#### Constraints

- `0 ≤ m, n ≤ 2000`
- `s`: lowercase letters; `p`: lowercase letters, `?`, `*`

#### Hints

1. State `M(i, j)` = "`s[:i]` matches `p[:j]`".
2. A star either matches nothing (`M(i, j − 1)`) or eats `s[i − 1]` and stays (`M(i − 1, j)`).
3. Row 0: True while the pattern prefix is all stars. Column 0: False except `M(0, 0)`.

#### Brute force

Backtracking: a star tries every possible length.

```python
def is_match(s, p):
    def go(i, j):
        if j == len(p):
            return i == len(s)
        if p[j] == '*':
            return any(go(k, j + 1) for k in range(i, len(s) + 1))
        return i < len(s) and p[j] in ('?', s[i]) and go(i + 1, j + 1)
    return go(0, 0)
```

Time: exponential in the number of stars. Space: `O(m + n)` depth.

#### Optimized solution

The `(m + 1) × (n + 1)` table with the star recurrence and the correct row 0.

```python
def is_match(s, p):
    m, n = len(s), len(p)
    M = [[False] * (n + 1) for _ in range(m + 1)]
    M[0][0] = True
    for j in range(1, n + 1):
        M[0][j] = p[j - 1] == '*' and M[0][j - 1]
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if p[j - 1] == '*':
                M[i][j] = M[i][j - 1] or M[i - 1][j]
            else:
                M[i][j] = p[j - 1] in ('?', s[i - 1]) and M[i - 1][j - 1]
    return M[m][n]
```

Time: `O(m n)`. Space: `O(m n)`.

#### Why it works

A match of `s[:i]` with `p[:j]` assigns the last pattern symbol a final piece of `s`. A letter or `?` gets exactly `s[i − 1]`. A star gets some suffix `s[k:i]`; if that suffix is empty the rest is a match of `p[:j − 1]` with `s[:i]`, otherwise removing `s[i − 1]` from the star's piece leaves a match of `s[:i − 1]` with `p[:j]` (the star now covering `s[k:i − 1]`). So "empty or one more" covers every length by induction, without a loop over `k`. Fuzzed against the backtracking brute force and Python's `fnmatch.fnmatchcase` on 5,000 random cases (alphabet {a, b}, patterns with `?` and `*`).

A linear-space greedy with one remembered star position also exists (`O(m n)` worst case, fast in practice); the table is the version whose correctness is easy to argue.

### Shortest common supersequence (return the string)

- Level: interview
- Patterns: Subsequence DP
- On the page: https://sanoy24.github.io/dsa-academy-site/string-dp/#pr-string-dp-shortest-common-supersequence

Return a shortest string that has both `a` and `b` as subsequences. If there are several, return any of them.

#### Examples

```text
a = "abac", b = "cab"
=> "cabac"

a = "aaaa", b = "aa"
=> "aaaa"
```

- Length 5 = 4 + 3 − LCS ("ab", length 2). Other answers of length 5 are accepted.

#### Constraints

- `1 ≤ m, n ≤ 1000`
- lowercase English letters

#### Hints

1. The characters of an LCS can be shared; every other character must appear on its own.
2. Length `= m + n − LCS`. To build the string, walk back through the LCS table.
3. On a match, emit the character once and go diagonally; otherwise emit the character of the side you leave, and move towards the larger LCS value. Emit the leftovers at the border.

#### Brute force

Plain recursion on the last characters, returning the shortest string.

```python
def shortest_common_supersequence(a, b):
    def f(i, j):
        if i == 0:
            return b[:j]
        if j == 0:
            return a[:i]
        if a[i - 1] == b[j - 1]:
            return f(i - 1, j - 1) + a[i - 1]
        return min(f(i - 1, j) + a[i - 1], f(i, j - 1) + b[j - 1], key=len)
    return f(len(a), len(b))
```

Time: exponential. Space: `O(m + n)` depth.

#### Optimized solution

LCS table, then a walk back that emits each LCS character once and every other character as it is passed.

```python
def shortest_common_supersequence(a, b):
    m, n = len(a), len(b)
    L = [[0] * (n + 1) for _ in range(m + 1)]
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if a[i - 1] == b[j - 1]:
                L[i][j] = L[i - 1][j - 1] + 1
            else:
                L[i][j] = max(L[i - 1][j], L[i][j - 1])
    out, i, j = [], m, n
    while i > 0 and j > 0:
        if a[i - 1] == b[j - 1]:
            out.append(a[i - 1]); i -= 1; j -= 1      # shared character
        elif L[i - 1][j] >= L[i][j - 1]:
            out.append(a[i - 1]); i -= 1              # a's character on its own
        else:
            out.append(b[j - 1]); j -= 1
    out.extend(reversed(a[:i]))
    out.extend(reversed(b[:j]))
    return ''.join(reversed(out))
```

Time: `O(m n)`. Space: `O(m n)`.

#### Why it works

**Lower bound.** In any common supersequence `S`, fix an embedding of `a` and one of `b`; positions used by both spell a common subsequence, so at most `LCS` positions are shared and `|S| ≥ m + n − LCS`. **Construction.** The walk follows the LCS reconstruction: each diagonal step emits one character serving both strings, each other step emits one character of the string being shortened, and the leftovers at the border are emitted once. Exactly `LCS` steps are diagonal, so the length is `m + n − LCS`, and reading the output forwards contains `a` (every character of `a` is emitted, in order) and `b`. Fuzzed on 2,000 random pairs: the output is a supersequence of both, and its length equals `m + n − ` (LCS by brute-force subsequence search).

Next chapter: [DP Space Optimization](https://sanoy24.github.io/dsa-academy-site/dp-space-optimization/index.md)
