---
title: "KMP and the Z-Algorithm"
description: "Linear-time string matching: borders, the prefix function, KMP search, and how the Z-function gives the same information. 6 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/kmp-and-z/
chapter: 88
part: "Advanced Topics"
label: Advanced/Optional
prerequisites: ["strings","two-pointers"]
updated: 2026-12-24
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# KMP and the Z-Algorithm

Linear-time pattern matching with prefix functions.

Chapter 88 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Define **borders** and prove that all borders of a string are found by taking the longest border again and again.
- Compute the **prefix function** in `O(m)`, with a proof of correctness and an amortized proof of the running time.
- Show with counterexamples why resetting to 0, decreasing by 1, and falling back only once are all wrong.
- Search a text with **KMP** in `O(n + m)` without ever moving back in the text.
- Read the smallest **period** and the repeated unit of a string from its longest border.
- Compute the **Z-function** in `O(n)` and prove why values may be copied inside the Z-box.
- Convert between the two views, and build the **prefix automaton** for streams and counting problems.

**Builds on:**

- [Strings](https://sanoy24.github.io/dsa-academy-site/strings/index.md): You need the naive search: try every start, compare up to `m` characters, `O(n · m)` in the worst case. This chapter removes the repeated comparisons.
- [Two Pointers](https://sanoy24.github.io/dsa-academy-site/two-pointers/index.md): You need the argument "this pointer only moves forward, so the inner loop is `O(n)` in total". Both algorithms rest on it.

## Introduction

You are listening for a melody of eight notes in a long recording. Seven notes have matched; the eighth is wrong. The naive listener rewinds the tape to the second note and starts again. But you **know** the last seven notes: they are the first seven notes of the melody. Whatever can be learned by rewinding is already in your memory. So do not rewind. Ask instead: how much of the melody's beginning have I just heard at the **end** of those seven notes?

This question depends only on the melody, not on the recording, so it can be answered in advance. That is the idea of Knuth, Morris and Pratt (KMP). The text is read once from left to right.

Measured on a text of 10,000 letters a and the pattern of 999 letters a followed by b: the naive search makes 9,001,000 character comparisons and takes 0.45 s in Python. KMP makes 19,001 and takes 0.0014 s.

**Predict:** The pattern is "abacabab". The first seven characters "abacaba" have matched, the eighth does not. How many characters at the end of "abacaba" are also a beginning of the pattern (fewer than all seven)?

**Answer:** 3. **3**: "aba" stands at the end and at the beginning of "abacaba". The search continues as if three characters had matched. Longer candidates fail: "caba", "acaba" and "bacaba" are not beginnings of the pattern.

## Borders

A **border** of a string `s` is a string that is both a prefix and a suffix of `s`, but not `s` itself. The empty string is always a border of a non-empty string. The borders of "abacaba" are "aba", "a" and "". Prefix and suffix may overlap: "aaaa" has the borders "aaa", "aa", "a" and "".

```text
array: [a, b, a, c, a, b, a]
highlighted indexes: 0, 1, 2, 4, 5, 6
```

The longest border of "abacaba" is "aba", at both ends.

> **Lemma 1: the borders of s are its longest border b and the borders of b**
>
> **Every border of `b` is a border of `s`.** It is a prefix of `b`, which is a prefix of `s`; and a suffix of `b`, which is a suffix of `s`.
>
> **Every other border `c` of `s` is a border of `b`.** It is shorter than `b`. Both `c` and `b` are prefixes of `s`, so the shorter one, `c`, is a prefix of `b`. Both are suffixes of `s`, so `c` is also a suffix of `b`. ∎

So all borders form a **chain**: longest border, its longest border, and so on down to the empty string. For "abacaba": 7 → 3 → 1 → 0. Knowing one number per prefix, the length of its longest border, is enough to list them all in decreasing order.

## The prefix function

For a pattern `p` let `pi[i]` be the length of the longest border of the prefix `p[:i + 1]`. This array is called the **prefix function** or failure function.

```text
array: [0, 0, 1, 0, 1, 2, 3, 2]
highlighted indexes: 7
```

`pi` for "abacabab". The last value: "abacabab" ends with "ab", which is also its beginning.

How does `pi[i]` follow from the earlier values? Remove the last character from both ends of the argument:

> **Lemma 2: one step**
>
> `p[:i + 1]` has a border of length `k + 1` if and only if `p[:i]` has a border of length `k` **and** `p[k] == p[i]`.
>
> The border of length `k + 1` consists of the prefix `p[:k]` followed by `p[k]`, and also of the last `k` characters of `p[:i]` followed by `p[i]`. The two agree exactly when the first `k` characters agree and the last ones do. ∎

So we look for the **longest** border of `p[:i]` that can be extended by `p[i]`. Lemma 1 lists the candidates in decreasing order: `k = pi[i − 1]`, then `pi[k − 1]`, and so on. The first one with `p[k] == p[i]` wins. If not even `k = 0` can be extended, `pi[i] = 0`.

```python
def prefix_function(p):
    pi = [0] * len(p)
    k = 0                               # longest border of p[:i]
    for i in range(1, len(p)):
        while k > 0 and p[k] != p[i]:
            k = pi[k - 1]               # next shorter border
        if p[k] == p[i]:
            k += 1
        pi[i] = k
    return pi

print(prefix_function('abacabab'))      # [0, 0, 1, 0, 1, 2, 3, 2]
```

> **Running time: O(m), although there is a loop in a loop**
>
> Watch the value of `k`. It starts at 0 and is never negative. It increases by at most 1 per value of `i`, so by at most `m − 1` in total. Every pass of the `while` body **decreases** `k` by at least 1, because a border is shorter than its string. A quantity that rises by at most `m − 1` in total and never falls below 0 can be decreased at most `m − 1` times. So the `while` body runs at most `m − 1` times over the whole algorithm. Everything else is `O(1)` per `i`. ∎
>
> A single character can still cost many steps: in "aaaaab" the last character walks down the whole chain 4, 3, 2, 1, 0. The earlier characters have paid for it by raising `k`. This is an [amortized](https://sanoy24.github.io/dsa-academy-site/amortized-analysis/index.md) bound with `k` as the potential.

## Three wrong fallbacks

The line `k = pi[k - 1]` is where most implementations go wrong. Each shortcut below looks plausible, and each fails on a pattern of four to six letters.

| Shortcut | Pattern | It computes | Correct | What goes wrong |
| --- | --- | --- | --- | --- |
| reset: `k = 0` | "aabaaa" | 0 1 0 1 2 **1** | 0 1 0 1 2 **2** | skips the border "a", which could be extended to "aa" |
| decrease: `k -= 1` | "ababb" | 0 0 1 2 **2** | 0 0 1 2 **0** | tests `k = 1`, but "a" is not a suffix of "abab" |
| `if` instead of `while` | "aaab" | 0 1 2 **1** | 0 1 2 **0** | stops at the border "a", which does not fit either, and keeps it |

> **The same mistakes in the search**
>
> **Reset loses matches.** Search "aab" in "aaab". After "aa" we have `k = 2`, and the third a does not match b. Correct: fall back to `k = 1` and extend to 2; then b completes the match at index 1. With a reset to 0, the third a gives only `k = 1`, the b does not fit, and the match is **missed**.
>
> **Decreasing by 1 invents matches.** Search "ab" in "abb". After the match at index 0 we have `k = 2`. Decreasing gives `k = 1`, which claims "the last character read was a". It was b. The next b then "completes" a match at index 1, where the text is "bb".

The first shortcut skips borders, the second one uses lengths that are not borders. The chain of Lemma 1 contains **exactly** the borders, so it does neither.

## KMP search

Now read the text. Keep one number `k`: the length of the longest prefix of the pattern that is a **suffix of the text read so far**. The update is the same as in the prefix function, only that the new character comes from the text:

```python
def kmp_search(text, p):
    pi, k, found = prefix_function(p), 0, []
    for i, c in enumerate(text):
        while k > 0 and p[k] != c:
            k = pi[k - 1]
        if p[k] == c:
            k += 1
        if k == len(p):                 # a match ends at i
            found.append(i - k + 1)
            k = pi[k - 1]               # overlapping matches stay possible
    return found

def prefix_function(p):
    pi, k = [0] * len(p), 0
    for i in range(1, len(p)):
        while k > 0 and p[k] != p[i]:
            k = pi[k - 1]
        if p[k] == p[i]:
            k += 1
        pi[i] = k
    return pi

print(kmp_search('abacabacabab', 'abacabab'))   # [4]
print(kmp_search('aaaa', 'aa'))                 # [0, 1, 2]
```

> **Theorem: every occurrence is reported, and nothing else, in O(n + m)**
>
> **Invariant.** At the start of each round, `k` is the largest length `< m` such that `p[:k]` is a suffix of `text[:i]`. It holds at the start with `k = 0`.
>
> **One round.** A prefix of `p` of length `j + 1` is a suffix of `text[:i + 1]` exactly when `p[:j]` is a suffix of `text[:i]` and `p[j] == text[i]` (as in Lemma 2). Which `j < m` satisfy the first condition? The largest is `k`. The others are shorter suffixes of the text, so they are suffixes and prefixes of `p[:k]`, which makes them its borders. The `while` loop goes through exactly these in decreasing order, so it finds the longest prefix that can be extended.
>
> **Matches.** A match ends at `i` exactly when the new length is `m`, and then it is reported. Setting `k` to the longest border of `p` gives the largest length below `m`, so the invariant holds again.
>
> **Time.** `k` rises by at most 1 per character of the text and falls with every fallback, so there are at most `n` fallbacks in total, plus `O(m)` for the prefix function. ∎

The index `i` never moves back. So KMP can search a **stream** (network data, a file larger than memory) and needs only the pattern, `pi` and `k`.

**Shortcut for interviews.** The prefix function alone solves the search: compute it for `p + "#" + text`, where the separator occurs in neither string. A value of `m` marks the end of a match. The separator prevents values larger than `m`. The price is `O(n + m)` memory.

## Periods and repeated units

A number `q` with `1 ≤ q ≤ n` is a **period** of `s` if `s[i] = s[i − q]` for all `i ≥ q`: shifting the string by `q` makes it fit on itself. "abaabaab" has period 3: aba aba ab. The last copy may be cut off.

> **Lemma 3: q is a period exactly when s has a border of length n − q**
>
> The condition `s[i] = s[i − q]` for `q ≤ i < n` says that `s[q:]` and `s[:n - q]` are equal character by character. The first is the suffix of length `n − q`, the second the prefix of the same length. ∎ So the **smallest period is `n − pi[n − 1]`**.

Is `s` a whole number of copies of a shorter string `u`? With the smallest period `q`, the rule is: yes, if and only if `q < n` and `q` divides `n`. Then `s[:q]` is the shortest unit. The direction "if" is clear. The other one needs an argument:

> **If s consists of at least two copies of a string of length d, then q divides d**
>
> `d` is a period, so `q ≤ d ≤ n/2` and `q + d ≤ n`. **Claim: if `q < d`, then `d − q` is a period too.** We must show `s[i] = s[i + d − q]` whenever both indices exist. If `i ≥ q`, step back first: `s[i] = s[i − q] = s[i − q + d]`. If `i < q`, step forward first: `i + d < q + d ≤ n`, so `s[i] = s[i + d] = s[i + d − q]`.
>
> The claim can be repeated with `q` and `d − q` (their sum is even smaller). This is Euclid's algorithm by subtraction, so `gcd(q, d)` is a period. It is at most `q`, and `q` is the smallest period, so `gcd(q, d) = q`: `q` divides `d`, and `d` divides `n`. ∎

> **A period alone is not enough**
>
> "abaabaab" has `n = 8` and `pi[7] = 5`, so the smallest period is 3. But 3 does not divide 8, and the string is not a repetition. The test `pi[n − 1] > 0` is wrong as well: "aba" has the border "a" and no repeated unit.

## The Z-function

The second approach asks a more direct question for each position: how far does the string starting here agree with the **beginning** of the string? `z[i]` is the length of the longest common prefix of `s` and `s[i:]`. We set `z[0] = n`.

```text
array: [8, 0, 1, 0, 3, 0, 2, 0]
highlighted indexes: 4
```

`z` for "abacabab". From index 4 on, "aba" agrees with the beginning; then b meets c.

**Search:** in `p + "#" + text`, the pattern occurs in the text exactly where `z = m`. No proof is needed beyond the definition, which is why many people find Z easier to use.

**Computing it in linear time.** Remember the stretch `s[l:r]` that agrees with the beginning, `s[l:r] == s[:r - l]`, and reaches **furthest to the right**: the Z-box. For a new index `i < r` inside the box, the box is a copy of the beginning, so position `i` corresponds to position `i − l`, whose value is known:

> **Why the copy is right**
>
> Let `l < i < r`. From the box, `s[i:r] == s[i - l:r - l]`. Let `v = z[i − l]` and let `w = r − i` be what is left of the box.
>
> **Case `v < w`.** At `i − l` the agreement with the beginning ends after `v` characters, and the first mismatch lies still inside the copied stretch. The same `v` characters and the same mismatch appear at `i`. So `z[i] = v` exactly.
>
> **Case `v ≥ w`.** The first `w` characters agree for certain. What comes at index `r` and beyond has not been seen yet: compare directly from there.
>
> In both cases `min(v, w)` characters are certain, and continuing with direct comparisons is correct (in the first case the first comparison fails at once). For `i ≥ r` nothing is known, so start at 0. ∎

**Time.** Every **successful** direct comparison looks at a character at index `r` or beyond and moves `r` to the right. `r` only grows, up to `n`: at most `n` successes. Each `i` has at most one failed comparison. Together at most `2n`: `O(n)`. The argument is the one from [Two Pointers](https://sanoy24.github.io/dsa-academy-site/two-pointers/index.md).

> **Forgetting the minimum**
>
> With `k = z[i - l]` alone, "aaab" fails. At `i = 1`: "aa" agrees, `z[1] = 2`, box `[1, 3)`. At `i = 2`: `z[1] = 2`, but only 1 character of the box is left, and the character behind it is b. The right value is 1.

## Two views of the same information

*Advanced/Optional*

`pi` looks **back**: which prefix **ends** here? `z` looks **forward**: how long is the prefix that **starts** here? If `z[i] = L`, then the prefix of length `L` occupies the positions `i … i + L − 1`, and at every position `j` among them a prefix of length `j − i + 1` ends. So:

```text
pi[j] = max of j − i + 1 over all i ≥ 1 with i + z[i] > j
```

…and 0 if there is no such i. The smallest such i gives the maximum.

Because the **smallest** `i` wins, one pass from left to right fills each `pi[j]` when it is covered for the first time: `O(n)` (it is a coding exercise). The other direction is possible in linear time too, but computing `z` directly is simpler.

|  | Prefix function / KMP | Z-function |
| --- | --- | --- |
| question at a position | longest prefix **ending** here | longest prefix **starting** here |
| streams | yes, one character at a time | needs the text behind the position |
| memory for a search | `O(m)` | `O(n + m)` in the simple version |
| natural for | periods, borders, automata, deleting while reading | comparing a suffix or a shifted copy with the beginning, "match with one error" |
| time | `O(n + m)` | `O(n + m)` |

## The prefix automaton

*Advanced/Optional*

The state of KMP is one number `k` from 0 to `m`. The next state depends only on `k` and the next character. So all transitions can be put into a table `go[k][c]`: the longest prefix of `p` that is a suffix of `p[:k] + c`. This is the **prefix automaton** (or KMP automaton).

**Building it in `O(m · σ)`** for an alphabet of `σ` characters. From state `k` with the right character `p[k]` go to `k + 1`. With any other character, KMP would fall back to the border `x` of `p[:k]` and act as from there, so the row of `k` is a **copy of the row of `x`** with one entry changed. As `x < k`, that row is finished.

The automaton for "abac". Row 3 is row 1 (the border "a" of "aba") with the entry for c changed to 4. Row 4 is row 0, since "abac" has only the empty border.

| state | read so far | a | b | c |
| --- | --- | --- | --- | --- |
| 0 | "" | 1 | 0 | 0 |
| 1 | "a" | 1 | 2 | 0 |
| 2 | "ab" | 3 | 0 | 0 |
| 3 | "aba" | 1 | 2 | 4 |
| 4 | "abac" | 1 | 0 | 0 |

**What it is good for.** First, a worst case of `O(1)` **per character**: plain KMP is `O(1)` only on average over the text, and one character can cost `O(m)` (or `O(log m)` with a refined failure function). Second, dynamic programming: "count the strings of length `n` that do not contain `p`" has `k` as its state, as in [State-Machine DP](https://sanoy24.github.io/dsa-academy-site/dp-state-machine/index.md). The mastery challenge combines this with [digit DP](https://sanoy24.github.io/dsa-academy-site/digit-dp/index.md).

## When to use what

| Situation | Use |
| --- | --- |
| one search in real code | `text.find(p)`, `p in text`: compiled code, 0.3 ms where a Python loop needs 20 ms |
| guaranteed `O(n + m)`, or a stream | KMP |
| periods, repeated units, borders | prefix function |
| a suffix or a shift compared with the beginning | Z-function |
| many comparisons of arbitrary substrings | [prefix hashes](https://sanoy24.github.io/dsa-academy-site/string-hashing/index.md) |
| many patterns at once | [Aho–Corasick](https://sanoy24.github.io/dsa-academy-site/advanced-strings/index.md): KMP on a trie |
| many different patterns over time, one fixed text | [suffix array](https://sanoy24.github.io/dsa-academy-site/advanced-strings/index.md) |

**Strengths:** exact, deterministic, linear in the worst case, a dozen lines. **Weaknesses:** every character of the text is read. Practical tools often use methods that compare from the **end** of the pattern and can skip text (Boyer–Moore, used by GNU `grep`); they are faster on ordinary text.

**Where it is used:** searching in data streams, detecting periodic patterns in signals and DNA, and as a building block of Aho–Corasick, which scans network traffic for thousands of signatures. In interviews the prefix function appears mostly in disguise: "smallest repeating unit", "shortest palindrome", "remove all occurrences".

## See it

```text
array: [a, b, a, c, a, b, a, b]
highlighted indexes: 0, 1, 6, 7
```

The pattern "abacabab" with its longest border "ab".

```text
array: [0, 0, 1, 0, 1, 2, 3, 2]
```

Its prefix function: which prefix ends here?

```text
array: [8, 0, 1, 0, 3, 0, 2, 0]
```

Its Z-function: how long is the prefix that starts here? The 3 at index 4 covers the positions 4 to 6, where `pi` counts 1, 2, 3.

```text
array: [1, 2, 3, 4, 5, 6, 7, 4, 5, 6, 7, 8]
highlighted indexes: 6, 7, 11
```

The value of `k` while KMP searches "abacabab" in "abacabacabab". At index 7 it falls from 7 to 3 and then rises to 4. The match ends at index 11.

## The code

### Listing 1: Prefix function and KMP search

```python
def prefix_function(p):
    """pi[i] = length of the longest proper border of p[:i + 1]."""
    pi = [0] * len(p)
    k = 0
    for i in range(1, len(p)):
        while k > 0 and p[k] != p[i]:   # p[:k] is a border but cannot be extended
            k = pi[k - 1]               # try the next shorter border
        if p[k] == p[i]:
            k += 1
        pi[i] = k
    return pi

def kmp_search(text, p):
    """All start indices of p in text, overlaps included."""
    if not p:
        return list(range(len(text) + 1))
    pi = prefix_function(p)
    k, found = 0, []                    # p[:k] is a suffix of the text read so far
    for i, c in enumerate(text):
        while k > 0 and p[k] != c:
            k = pi[k - 1]
        if p[k] == c:
            k += 1
        if k == len(p):
            found.append(i - k + 1)
            k = pi[k - 1]
    return found

print(prefix_function('abacabab'))              # [0, 0, 1, 0, 1, 2, 3, 2]
print(kmp_search('abacabacabab', 'abacabab'))   # [4]
print(kmp_search('aaab', 'aab'))                # [1]
print(kmp_search('abababa', 'aba'))             # [0, 2, 4]
```

- Lines 3–5: `pi[0] = 0`: a single character has only the empty border. The loop therefore starts at 1.
- Lines 6–7: Walk down the chain of borders. Note the index: the longest border of the prefix of **length** `k` is stored at index `k − 1`.
- Lines 8–10: Either `p[k]` fits and the border grows by one, or `k` is 0 and stays 0.
- Lines 15–16: Without this check `p[0]` would fail for an empty pattern. The empty string occurs at every position.
- Lines 18–23: The same three steps with the text character `c`. Here `k < m` always holds, so `p[k]` exists.
- Lines 24–26: A match. Falling back to the longest border allows overlaps and restores `k < m`. With `k = 0` the third search would find only 0 and 4.

### Listing 2: Z-function and Z search

```python
def z_function(s):
    """z[i] = length of the longest common prefix of s and s[i:]; z[0] = len(s)."""
    n = len(s)
    z = [n] * n
    l = r = 0                           # s[l:r] == s[:r - l], r as large as possible
    for i in range(1, n):
        k = min(z[i - l], r - i) if i < r else 0
        while i + k < n and s[k] == s[i + k]:
            k += 1
        z[i] = k
        if i + k > r:
            l, r = i, i + k
    return z

def z_search(text, p, sep='#'):
    """All start indices of p in text; sep must not occur in p or text."""
    m = len(p)
    z = z_function(p + sep + text)
    return [i - m - 1 for i in range(m + 1, len(z)) if z[i] == m]

print(z_function('abacabab'))                   # [8, 0, 1, 0, 3, 0, 2, 0]
print(z_function('aaab'))                       # [4, 2, 1, 0]
print(z_search('abacabacabab', 'abacabab'))     # [4]
```

- Line 5: The box is half-open. At the beginning it is empty.
- Line 7: Inside the box: copy the value from the corresponding position, but at most up to the end of the box. Outside: start with 0. As `i > l ≥ 1` for a non-empty box, `i − l` is an index between 1 and `i − 1`, whose value is known.
- Lines 8–9: Compare directly. If the copied value was smaller than the rest of the box, the first comparison fails.
- Lines 11–12: Keep the box that reaches furthest to the right. The time bound depends on this.
- Lines 15–19: Position `i` of the joined string is position `i − m − 1` of the text. The separator stops every agreement after `m` characters, so `== m` suffices.

### Listing 3: All borders, smallest period, repeated unit

```python
def prefix_function(p):
    pi, k = [0] * len(p), 0
    for i in range(1, len(p)):
        while k > 0 and p[k] != p[i]:
            k = pi[k - 1]
        if p[k] == p[i]:
            k += 1
        pi[i] = k
    return pi

def border_lengths(s):
    """Lengths of all non-empty borders, longest first."""
    pi, out = prefix_function(s), []
    k = pi[-1] if s else 0
    while k > 0:
        out.append(k)
        k = pi[k - 1]
    return out

def unit(s):
    """Shortest u with s == u * k (k = 1 if s is not a repetition); s non-empty."""
    n = len(s)
    q = n - prefix_function(s)[-1]      # smallest period
    return s[:q] if n % q == 0 else s

print(border_lengths('abacaba'), border_lengths('aaaa'))    # [3, 1] [3, 2, 1]
print(unit('abcabcabc'), unit('abaabaab'), unit('aba'))     # abc abaabaab aba
```

- Lines 11–18: Lemma 1 as code: follow the chain. Together with Lemma 3, `n − k` for each `k` gives all periods smaller than `n`.
- Lines 20–24: If the smallest period does not divide `n`, no unit exists. If the string has no border, `q = n` and the unit is the whole string.

### Listing 4: Prefix automaton [Advanced]

```python
def build_automaton(p, alphabet):
    """go[k][c] = longest prefix of p that is a suffix of p[:k] + c, for k = 0..len(p)."""
    go = [{c: 0 for c in alphabet}]
    go[0][p[0]] = 1
    x = 0                               # state of the longest proper border of p[:k]
    for k in range(1, len(p) + 1):
        row = go[x].copy()              # a wrong character acts as from the border
        if k < len(p):
            row[p[k]] = k + 1           # the right character
            go.append(row)
            x = go[x][p[k]]             # border of p[:k + 1]
        else:
            go.append(row)              # after a full match: continue from the border
    return go

def find_all(text, p, alphabet):
    go, k, found = build_automaton(p, alphabet), 0, []
    for i, c in enumerate(text):
        k = go[k].get(c, 0)             # a character outside the alphabet resets
        if k == len(p):
            found.append(i - k + 1)
    return found

go = build_automaton('abac', 'abc')
print([list(row.values()) for row in go[:3]])       # [[1, 0, 0], [1, 2, 0], [3, 0, 0]]
print([list(row.values()) for row in go[3:]])       # [[1, 2, 4], [1, 0, 0]]
print(find_all('ababacabac', 'abac', 'abc'))        # [2, 6]
```

- Lines 3–5: State 0: only the first character of the pattern leads on.
- Lines 7–10: Copy the row of the border state, then set the one entry that differs.
- Line 11: The border of `p[:k + 1]` is where the automaton gets from `x` with `p[k]`. This is Lemma 2, and it replaces the prefix function. As `x < k`, the row of `x` is not the one that was just changed.
- Lines 16–22: One dictionary lookup per character, without an inner loop. The rows printed below are those of the table in the text.

## What it costs

| Operation | Best | Average | Worst | Space | Why |
| --- | --- | --- | --- | --- | --- |
| naive search | `O(n)` | `O(n)` on random text | `Θ(n · m)` | `O(1)` | On random text most starts fail after a few characters; "aaa…ab" in "aaa…a" fails only at the last one. |
| prefix function | `Θ(m)` | – | `Θ(m)` | `Θ(m)` | `k` rises at most `m − 1` times by 1, and every fallback lowers it: at most `m − 1` fallbacks. |
| KMP search | `Θ(n + m)` | – | `Θ(n + m)` | `Θ(m)` | The same argument over the text: at most `n` fallbacks. Only `pi` and `k` are stored. |
| one character in KMP | `O(1)` | `O(1)` amortized | `O(m)` | – | One character can walk down the whole chain of borders. |
| Z-function | `Θ(n)` | – | `Θ(n)` | `Θ(n)` | Each successful comparison moves the right end of the box; each index has at most one failed comparison. |
| prefix automaton | – | – | build `Θ(m · σ)`, `O(1)` per character | `Θ(m · σ)` | One row of `σ` entries per state, each a copy with one change. |

**In practice** the naive method is hard to beat on ordinary text. On random text over two letters (`n = 100,000`, `m = 1000`), KMP in Python took 10 ms and the Z-function 21 ms, a naive Python loop about 8 ms, and the compiled `find` 0.3 ms. The point of KMP is the guarantee.

**The joined string** `p + "#" + text` costs `O(n + m)` extra memory, for the string and for the array.

## Worked examples

### The prefix function of "abacabab"

Compute `pi` by hand, with every comparison.

**Step 1.** `pi[0] = 0`. `i = 1`: b against `p[0]` = a: no, 0. `i = 2`: a against a: yes, `k = 1`. `i = 3`: c against `p[1]` = b: no; fall back to `pi[0]` = 0; c against a: no, 0.

```text
array: [0, 0, 1, 0, ·, ·, ·, ·]
highlighted indexes: 2
```

**Step 2.** `i = 4, 5, 6`: a, b, a agree with `p[0]`, `p[1]`, `p[2]`: `k = 1, 2, 3`.

```text
array: [0, 0, 1, 0, 1, 2, 3, ·]
highlighted indexes: 4, 5, 6
```

**Step 3.** `i = 7`: b against `p[3]` = c: no. Fall back to `pi[2]` = 1: the longest border of "aba" is "a".

```text
array: [a, b, a, c, a, b, a, b]
k -> index 3
i -> index 7
highlighted indexes: 3, 7
```

**Step 4.** b against `p[1]` = b: yes, `k = 2`. So `pi[7] = 2`. A reset to 0 would have given 0 here: b against `p[0]` = a.

```text
array: [a, b, a, c, a, b, a, b]
k -> index 1
i -> index 7
highlighted indexes: 1, 7
```

**Step 5.** Result: 0 0 1 0 1 2 3 2. The value of `k` rose five times and fell twice.

```text
array: [0, 0, 1, 0, 1, 2, 3, 2]
```

**Takeaway:** Compare `p[k]` with `p[i]`. On a mismatch replace `k` by the border of the border and compare again.

### KMP search without going back

Search "abacabab" in "abacabacabab" with `pi` = 0 0 1 0 1 2 3 2.

**Step 1.** The first seven characters match: `k = 7` after index 6.

```text
array: [a, b, a, c, a, b, a, c, a, b, a, b]
highlighted indexes: 0, 1, 2, 3, 4, 5, 6
```

**Step 2.** Index 7 is c, but `p[7]` = b. Fall back to `pi[6]` = 3: the last three characters read, "aba", are a beginning of the pattern. `p[3]` = c fits: `k = 4`.

```text
array: [a, b, a, c, a, b, a, c, a, b, a, b]
highlighted indexes: 4, 5, 6, 7
```

**Step 3.** This means a shift of the pattern by 4 positions. The starts 1, 2 and 3 were excluded without looking at the text again.

**Step 4.** Indices 8 to 11 are a, b, a, b: `k = 5, 6, 7, 8`. A match ends at 11 and starts at `11 − 8 + 1 = 4`.

```text
array: [a, b, a, c, a, b, a, c, a, b, a, b]
highlighted indexes: 4, 5, 6, 7, 8, 9, 10, 11
```

**Step 5.** Afterwards `k` = `pi[7]` = 2, ready for an overlapping match. In total 13 character comparisons for 12 characters.

**Takeaway:** The text index only moves forward. A mismatch shifts the pattern by `k − pi[k − 1]`.

### The Z-function of the same string

Compute `z` for "abacabab" and mark where a value is copied.

**Step 1.** `i = 1`: b against a: `z[1] = 0`. `i = 2`: a fits, then c against b: `z[2] = 1`, box `[2, 3)`. `i = 3`: outside the box; c against a: 0.

```text
array: [8, 0, 1, 0, ·, ·, ·, ·]
highlighted indexes: 2
```

**Step 2.** `i = 4`: outside. a, b, a fit, then b against c: `z[4] = 3`, box `[4, 7)`.

```text
array: [a, b, a, c, a, b, a, b]
l -> index 4
r -> index 7
highlighted indexes: 4, 5, 6
```

**Step 3.** `i = 5`: inside the box. It corresponds to `5 − 4 = 1` with `z[1] = 0`, and `0 < 7 − 5`: exactly 0, copied.

**Step 4.** `i = 6`: corresponds to 2 with `z[2] = 1`, and `r − i = 1`. The copied stretch ends at the border of the box, so compare further: `s[1]` = b against `s[7]` = b fits. The string ends: `z[6] = 2`, box `[6, 8)`.

```text
array: [a, b, a, c, a, b, a, b]
l -> index 6
i -> index 6
highlighted indexes: 6, 7
```

**Step 5.** `i = 7`: corresponds to 1 with value 0: copied. Result: 8 0 1 0 3 0 2 0.

```text
array: [8, 0, 1, 0, 3, 0, 2, 0]
```

**Step 6.** Compare with `pi`: `z[4] = 3` covers positions 4, 5, 6 with 1, 2, 3; `z[6] = 2` gives position 7 the value `7 − 6 + 1 = 2`. ✓

**Takeaway:** A value inside the box is final. A value that touches the end of the box is a starting point for direct comparisons.

### Is it a repetition?

Find the smallest period of "abcabcabc" and of "abaabaab", and decide whether they are repetitions of a shorter string.

**Step 1.** "abcabcabc": `pi` = 0 0 0 1 2 3 4 5 6. Longest border 6, smallest period `9 − 6 = 3`.

```text
array: [a, b, c, a, b, c, a, b, c]
highlighted indexes: 3, 4, 5, 6, 7, 8
```

**Step 2.** 3 divides 9: it is "abc" three times.

**Step 3.** "abaabaab": `pi` = 0 0 1 1 2 3 4 5. Longest border "abaab", smallest period `8 − 5 = 3`.

```text
array: [a, b, a, a, b, a, a, b]
highlighted indexes: 3, 4, 5, 6, 7
```

**Step 4.** 3 does not divide 8. By the theorem, no unit exists: if the string consisted of two or more copies of a string of length `d`, then 3 would divide `d` and `d` would divide 8.

**Step 5.** The chain of borders gives all periods: borders 5, 2 (and 0), so the periods are 3, 6 and 8. None below 8 divides 8. ✓

**Takeaway:** Period = length − border. A repetition needs a period that divides the length, and testing the smallest one is enough.

## Mistakes and edge cases

### Falling back to `pi[k]` instead of `pi[k - 1]`

`k` is a length; the prefix of length `k` ends at index `k − 1`. `pi[k]` describes the prefix including the character that has just failed. In the worst case the loop does not end: for "aab…" with `k = 1`, `pi[1] = 1`, so `k` never changes.

### Resetting k to 0 after a match

This misses overlapping occurrences: "aba" in "abababa" occurs at 0, 2 and 4, and a reset finds only 0 and 4. It is right only if the task asks for **non-overlapping** matches.

### Joining pattern and text without a separator

In `p + text`, values can exceed `m`, and borders can reach across the seam. For "aa" + "aaa" the Z-values at the text positions are 3, 2, 1: a test for `== m` misses the first match. With a separator that occurs in neither string the values are 2, 2, 1.

### "The loop in the loop makes it O(m²)"

Count the total number of fallbacks, not the maximum per character. Every fallback lowers `k`, and `k` is raised at most once per character. This explanation is asked for in almost every interview about KMP.

### "A border longer than half the string means that the string is a repetition"

"abaabaab" has a border of length 5 out of 8 and is not a repetition. A long border means a small **period**; for a repetition the period must also divide the length.

### Boundaries

- Empty pattern: `p[0]` fails. Treat it separately.
- Pattern longer than the text: nothing special, `k` never reaches `m`.
- A pattern of length 1: `pi = [0]`, and after every match `k` = 0.
- `z[0]`: some sources use 0, others `n`. Decide, and check formulas such as `i + z[i] = n` at `i = 0`.
- A string of length 1 has the smallest period 1, which divides 1: "is it a repetition of a **shorter** string?" also needs `q < n`.

### Writing KMP when `in` is enough, or being unable to write it when asked

For a sub-step such as "check whether t is a rotation of s", `t in s + s` is a good answer; mention that a linear guarantee needs KMP. If the interviewer asks for KMP itself, define the border first, state the invariant for `k`, then write the three lines of the loop. Someone who knows the invariant can rebuild the code; someone who memorised the code usually loses the `− 1`.

## Summary

- **Border:** a proper prefix that is also a suffix. The borders of `s` are the longest one and its borders: a chain.
- **Prefix function:** `pi[i]` = longest border of `p[:i + 1]`. Extend with `p[k] == p[i]`, otherwise `k = pi[k - 1]`, and test again.
- **Linear by amortization:** `k` rises at most once per character, and every fallback lowers it.
- **Wrong fallbacks:** reset to 0 misses matches ("aab" in "aaab"), decreasing by 1 invents them ("ab" in "abb").
- **KMP:** `k` = longest prefix of the pattern that ends here. The text index never moves back; after a match continue with `pi[m - 1]`. `O(n + m)` time, `O(m)` memory.
- **Periods:** smallest period `q = n − pi[n − 1]`. The string is a repetition exactly when `q < n` and `q` divides `n`.
- **Z-function:** `z[i]` = common prefix of `s` and `s[i:]`. Inside the box copy `min(z[i − l], r − i)`, then compare further; successes move `r`, so `O(n)`.
- **Automaton:** `go[k][c]` = row of the border state with one entry changed. `O(1)` per character, and the state for "avoid a pattern" DP.

### Templates

#### KMP

```python
def prefix_function(p):
    pi, k = [0] * len(p), 0
    for i in range(1, len(p)):
        while k > 0 and p[k] != p[i]:
            k = pi[k - 1]
        if p[k] == p[i]:
            k += 1
        pi[i] = k
    return pi

def kmp_search(text, p):                # p non-empty
    pi, k, found = prefix_function(p), 0, []
    for i, c in enumerate(text):
        while k > 0 and p[k] != c:
            k = pi[k - 1]
        if p[k] == c:
            k += 1
        if k == len(p):
            found.append(i - k + 1)
            k = pi[k - 1]
    return found
```

#### Z-function

```python
def z_function(s):
    n = len(s)
    z, l, r = [n] * n, 0, 0
    for i in range(1, n):
        k = min(z[i - l], r - i) if i < r else 0
        while i + k < n and s[k] == s[i + k]:
            k += 1
        z[i] = k
        if i + k > r:
            l, r = i, i + k
    return z                            # search: z of p + '#' + text, values == len(p)
```

## Practice problems

### Count overlapping occurrences

- Level: beginner
- Patterns: String matching
- On the page: https://sanoy24.github.io/dsa-academy-site/kmp-and-z/#pr-kmp-and-z-count-occurrences

Return how often the non-empty string `pattern` occurs in `text`. Occurrences may overlap. The running time must be `O(n + m)` in the worst case. (`text.count` does not count overlaps.)

#### Examples

```text
text = 'abababa', pattern = 'aba'
=> 3

text = 'aaaa', pattern = 'aa'
=> 3
```

- `"aaaa".count("aa")` gives 2.

#### Constraints

- `1 ≤ m ≤ n ≤ 10⁶`

#### Hints

1. After a mismatch, what do you already know about the last characters of the text?
2. Keep the length of the longest prefix of the pattern that ends at the current character.
3. After a match, continue with the longest border of the pattern, not with 0.

#### Brute force

Compare at every start.

```python
def count_occurrences(text, pattern):
    m = len(pattern)
    return sum(text[i:i + m] == pattern for i in range(len(text) - m + 1))
```

Time: `O(n · m)`. Space: `O(m)`.

#### Optimized solution

KMP with a counter.

```python
def count_occurrences(text, pattern):
    pi, k = [0] * len(pattern), 0
    for i in range(1, len(pattern)):
        while k > 0 and pattern[k] != pattern[i]:
            k = pi[k - 1]
        if pattern[k] == pattern[i]:
            k += 1
        pi[i] = k
    count = k = 0
    for c in text:
        while k > 0 and pattern[k] != c:
            k = pi[k - 1]
        if pattern[k] == c:
            k += 1
        if k == len(pattern):
            count += 1
            k = pi[k - 1]
    return count
```

Time: `O(n + m)`. Space: `O(m)`.

#### Why it works

Before each character, `k` is the length of the longest prefix of the pattern, shorter than the pattern, that is a suffix of the text read so far. The next character can only extend a border of this prefix (or the prefix itself), and the loop tries them from long to short. So `k` reaches `m` exactly when an occurrence ends here. Falling back to the longest border afterwards keeps the invariant, so overlapping occurrences are found.

Every fallback lowers `k`, and `k` rises at most once per character: at most `n` fallbacks.

### Repeated substring

- Level: easy
- Patterns: String matching
- On the page: https://sanoy24.github.io/dsa-academy-site/kmp-and-z/#pr-kmp-and-z-repeated-unit

Return the largest `k` such that the non-empty string `s` consists of `k` copies of one string. (`k = 1` means that `s` is not a repetition.)

#### Examples

```text
s = 'abcabcabcabc'
=> 4

s = 'aba'
=> 1
```

#### Constraints

- `1 ≤ len(s) ≤ 10⁶`

#### Hints

1. The length of the unit divides the length of the string. How long does it take to test all divisors?
2. If the string is a repetition with a unit of length `d`, it fits on itself after a shift by `d`. What does that say about borders?
3. The smallest shift is `n` minus the longest border.

#### Brute force

Test every divisor of `n` as the length of the unit.

```python
def copies(s):
    n = len(s)
    for d in range(1, n + 1):
        if n % d == 0 and s[:d] * (n // d) == s:
            return n // d
```

Time: `O(n · d(n))`, `d(n)` = number of divisors. Space: `O(n)`.

#### Optimized solution

Smallest period from the prefix function.

```python
def copies(s):
    n, k = len(s), 0
    pi = [0] * n
    for i in range(1, n):
        while k > 0 and s[k] != s[i]:
            k = pi[k - 1]
        if s[k] == s[i]:
            k += 1
        pi[i] = k
    q = n - pi[-1]                          # smallest period
    return n // q if n % q == 0 else 1
```

Time: `O(n)`. Space: `O(n)`.

#### Why it works

A border of length `b` is the same as a period `n − b`, so `q = n − pi[n − 1]` is the smallest period. If `q` divides `n`, the string consists of `n/q` copies of `s[:q]`. More copies are impossible, since their length would be a smaller period.

If `q` does not divide `n`, there is no repetition: a unit of length `d ≤ n/2` would be a period with `q + d ≤ n`, and then `gcd(q, d)` is a period too, as shown in the text. It cannot be smaller than `q`, so `q` divides `d` and therefore `n`, a contradiction.

A trick with library functions: the first index `> 0` at which `s` occurs in `s + s` is the length of the unit.

### Occurrences of every prefix

- Level: medium
- Patterns: String matching, 1D DP
- On the page: https://sanoy24.github.io/dsa-academy-site/kmp-and-z/#pr-kmp-and-z-prefix-occurrences

For the string `s`, return a list `c` in which `c[k - 1]` is the number of occurrences of the prefix `s[:k]` in `s`, for `k = 1 … n`.

#### Examples

```text
s = 'abacaba'
=> [4, 2, 2, 1, 1, 1, 1]
```

- "a" occurs 4 times, "ab" and "aba" twice each.

#### Constraints

- `1 ≤ len(s) ≤ 10⁵`

#### Hints

1. Count occurrences by the position at which they **end**. Which prefixes end at position `i`?
2. The one of length `i + 1`, then the one of length `pi[i]`, its border, and so on. Walking each chain may be too slow for "aaaa…".
3. Count only the longest one at each position. Then hand the counts down the chain, from long prefixes to short ones.

#### Brute force

Count each prefix separately.

```python
def prefix_occurrences(s):
    n = len(s)
    return [sum(s.startswith(s[:k], i) for i in range(n - k + 1))
            for k in range(1, n + 1)]
```

Time: `O(n³)`. Space: `O(n)`.

#### Optimized solution

Prefix function, then add up along the border links.

```python
def prefix_occurrences(s):
    n, k = len(s), 0
    pi = [0] * n
    for i in range(1, n):
        while k > 0 and s[k] != s[i]:
            k = pi[k - 1]
        if s[k] == s[i]:
            k += 1
        pi[i] = k
    count = [1] * (n + 1)                   # the prefix itself ends once at its own end
    for length in range(n, 0, -1):          # long prefixes first
        count[pi[length - 1]] += count[length]
    return count[1:]
```

Time: `O(n)`. Space: `O(n)`.

#### Why it works

At position `i` the prefixes that end there are the one of length `i + 1` and all borders of it, which form the chain `i + 1 → pi[i] → …` by Lemma 1. So the number of occurrences of the prefix of length `k` is the number of lengths whose chain contains `k`.

Read the links as a tree: the parent of length `L` is `pi[L - 1]`, a smaller number. The answer for `k` is the size of its subtree. Going from long to short, the count of `L` is complete when it is added to its parent, because all children are longer. (`count[0]` collects the empty prefix and is dropped.)

With the Z-function: the prefix of length `k` starts at every `i` with `z[i] ≥ k`. Count the values and add them up from the largest.

### Remove all occurrences

- Level: medium
- Patterns: String matching, Stack simulation
- On the page: https://sanoy24.github.io/dsa-academy-site/kmp-and-z/#pr-kmp-and-z-remove-occurrences

While the string `part` occurs in `s`, remove its **leftmost** occurrence. Return what is left.

#### Examples

```text
s = 'daabcbaabcbc', part = 'abc'
=> 'dab'

s = 'axxxxyyyyb', part = 'xy'
=> 'ab'
```

- dabaabcbc → dababc → dab

#### Constraints

- `1 ≤ len(part) ≤ len(s) ≤ 10⁵`

#### Hints

1. After a removal, a new occurrence can only appear across the seam. Must the search start again from the beginning?
2. Build the result character by character on a stack. An occurrence always appears at its end.
3. After popping an occurrence, which KMP state applies? The one that belonged to the character now on top.

#### Brute force

Do what the statement says.

```python
def remove_occurrences(s, part):
    while part in s:
        s = s.replace(part, '', 1)
    return s
```

Time: `O(n²/m)` copies plus the searches. Space: `O(n)`.

#### Optimized solution

A stack of characters with the KMP state after each of them.

```python
def remove_occurrences(s, part):
    m, k = len(part), 0
    pi = [0] * m
    for i in range(1, m):
        while k > 0 and part[k] != part[i]:
            k = pi[k - 1]
        if part[k] == part[i]:
            k += 1
        pi[i] = k

    chars, states = [], [0]                 # states[j]: state after chars[:j]
    for c in s:
        k = states[-1]
        while k > 0 and part[k] != c:
            k = pi[k - 1]
        if part[k] == c:
            k += 1
        chars.append(c)
        states.append(k)
        if k == m:
            del chars[-m:], states[-m:]     # back to the situation before the match
    return ''.join(chars)
```

Time: `O(n + m)`. Space: `O(n + m)`.

#### Why it works

**Order.** All occurrences have the same length, so the leftmost one is the one that **ends** first. While reading, the stack never contains a complete occurrence, so the first one to appear ends at the current character. Removing it is what the statement asks for. The stack is then the string without it, up to the current position, and again free of occurrences.

**State.** `states[j]` depends only on the first `j` characters on the stack. After popping `m` characters, the state on top is the right one for what is left. No comparison is repeated.

**Time.** A pop can restore a large state, so the usual argument needs care. Look at the `m` characters of one removed occurrence. The state was `s₀ < m` before them and `m` after them. It rose by at most 1 per character, at most `m` in total, and ended at `m ≥ s₀`, so it fell by at most `s₀ < m`: at most one fallback per removed character on average. Each character is removed at most once. For the characters that stay, the usual argument holds. Together at most `n` fallbacks.

### Shortest palindrome by adding in front

- Level: hard
- Patterns: String matching
- On the page: https://sanoy24.github.io/dsa-academy-site/kmp-and-z/#pr-kmp-and-z-shortest-palindrome

You may add characters **in front of** `s`. Return the shortest palindrome that can be obtained.

#### Examples

```text
s = 'aacecaaa'
=> 'aaacecaaa'

s = 'abcd'
=> 'dcbabcd'
```

#### Constraints

- `0 ≤ len(s) ≤ 5 · 10⁴`
- lowercase letters

#### Hints

1. Which part of `s` can stay as the middle of the palindrome? It must be a palindrome itself and stand at the beginning.
2. So find the longest palindromic **prefix**. What does its reverse look like in the reversed string?
3. It is a prefix of `s` and a suffix of `s[::-1]`: a border of `s + "#" + s[::-1]`.

#### Brute force

Test the prefixes from long to short.

```python
def shortest_palindrome(s):
    for k in range(len(s), 0, -1):
        if s[:k] == s[:k][::-1]:
            return s[k:][::-1] + s
    return s
```

Time: `O(n²)`. Space: `O(n)`.

#### Optimized solution

The longest border of the string joined with its reverse.

```python
def shortest_palindrome(s):
    t = s + '#' + s[::-1]
    pi, k = [0] * len(t), 0
    for i in range(1, len(t)):
        while k > 0 and t[k] != t[i]:
            k = pi[k - 1]
        if t[k] == t[i]:
            k += 1
        pi[i] = k
    return s[pi[-1]:][::-1] + s
```

Time: `O(n)`. Space: `O(n)`.

#### Why it works

**Reduction.** Let the result be `x + s` with `|x| ≤ |s|` (never more than `n − 1` characters are needed: mirror everything around the first character). A palindrome starts with the reverse of its end, so `x` is the reverse of the last `|x|` characters of `s`, and what remains of `s`, a prefix, must be a palindrome. So the shortest `x` belongs to the longest palindromic prefix.

**As a border.** The suffix of length `k` of the reversed string is the reverse of `s[:k]`. It equals `s[:k]` exactly when `s[:k]` is a palindrome. The borders of `s + "#" + reverse` have length at most `n`, because the separator occurs only once. So they are exactly the palindromic prefixes, and the last value of `pi` is the longest. For `s` empty, `t` = "#" gives 0. ∎

### First match with at most one error

- Level: interview
- Patterns: String matching
- On the page: https://sanoy24.github.io/dsa-academy-site/kmp-and-z/#pr-kmp-and-z-one-mismatch

Return the smallest index `i` such that `text[i:i + m]` differs from `pattern` (of length `m`) in **at most one** position, or `−1`.

#### Examples

```text
text = 'abcdefg', pattern = 'bcdffg'
=> 1

text = 'ababbababa', pattern = 'bacaba'
=> 4

text = 'abcd', pattern = 'dba'
=> -1
```

- "bcdefg" differs in one position.

#### Constraints

- `1 ≤ m ≤ n ≤ 10⁵`
- lowercase letters

#### Hints

1. Suppose there is exactly one error. What do the parts before and after it look like?
2. How long is the agreement from the left at start `i`? And from the right, at end `i + m`?
3. The Z-function of `pattern + "#" + text`, and of the two reversed strings. The agreements must add up to at least `m − 1`.

#### Brute force

Count the differences at every start.

```python
def one_mismatch(text, pattern):
    m = len(pattern)
    for i in range(len(text) - m + 1):
        if sum(a != b for a, b in zip(text[i:i + m], pattern)) <= 1:
            return i
    return -1
```

Time: `O(n · m)`. Space: `O(m)`.

#### Optimized solution

Longest agreement from the left and from the right with two Z-functions.

```python
def one_mismatch(text, pattern):
    def z_function(s):
        z, l, r = [0] * len(s), 0, 0
        for i in range(1, len(s)):
            k = min(z[i - l], r - i) if i < r else 0
            while i + k < len(s) and s[k] == s[i + k]:
                k += 1
            z[i] = k
            if i + k > r:
                l, r = i, i + k
        return z

    n, m = len(text), len(pattern)
    before = z_function(pattern + '#' + text)[m + 1:]
    after = z_function(pattern[::-1] + '#' + text[::-1])[m + 1:]
    for i in range(n - m + 1):
        # after[n - i - m]: agreement of the ends of text[:i + m] and pattern
        if before[i] + after[n - i - m] >= m - 1:
            return i
    return -1
```

Time: `O(n + m)`. Space: `O(n + m)`.

#### Why it works

Let `a` be the number of characters that agree from the left at start `i`, and `b` the number that agree from the right at end `i + m`, both at most `m`. If the window equals the pattern, `a = b = m`. Otherwise the first difference is at position `a` of the pattern and the last one at position `m − 1 − b`. There is exactly one difference if and only if these are the same position: `a + b = m − 1`. With two or more, `a < m − 1 − b`, so `a + b < m − 1`. Hence the condition `a + b ≥ m − 1` is exact.

**The index.** Position `e` of the text (exclusive end) corresponds to start `n − e` in the reversed text, with `e = i + m`. The value `z[0]` is never used, so 0 is fine for it.

Next chapter: [Suffix Arrays and Manacher's Algorithm](https://sanoy24.github.io/dsa-academy-site/advanced-strings/index.md)
