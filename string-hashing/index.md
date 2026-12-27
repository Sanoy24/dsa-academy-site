---
title: "Rolling Hash and Rabin-Karp"
description: "Compare substrings in O(1) with polynomial hashing, how likely collisions are, and Rabin-Karp string search. 6 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/string-hashing/
chapter: 87
part: "Advanced Topics"
label: Advanced/Optional
prerequisites: ["hash-tables","modular-arithmetic","strings"]
updated: 2026-12-24
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Rolling Hash and Rabin-Karp

Polynomial hashing for substring comparison.

Chapter 87 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Compute a **polynomial hash** of a string with Horner's rule, and explain every design choice in it.
- Prove that prefix hashes give the hash of **any substring in `O(1)`**.
- Prove the collision bound `(m − 1)/p` for a random base by counting roots of a polynomial, and extend it to many comparisons with the **birthday bound**.
- Explain why a fixed, known base can be attacked and why arithmetic modulo `2⁶⁴` is unsafe for every base.
- Implement **Rabin-Karp** and compare the versions with and without verification: what each one guarantees.
- Combine hashing with binary search to find longest common prefixes and longest repeated substrings.
- Decide when a hash is the right tool and when KMP, Z or a suffix array is better.

**Builds on:**

- [Hash Maps and Hash Sets](https://sanoy24.github.io/dsa-academy-site/hash-tables/index.md): You need the principle "equal keys have equal hashes; equal hashes only **suggest** equal keys", and the birthday paradox.
- [Modular Arithmetic and Fast Exponentiation](https://sanoy24.github.io/dsa-academy-site/modular-arithmetic/index.md): You need that sums, differences and products may be reduced at every step, and that a product is 0 modulo a prime only if one factor is.
- [Strings](https://sanoy24.github.io/dsa-academy-site/strings/index.md): You need the naive search in `O(n · m)`, and that a slice copies its characters.

## Introduction

Two offices hold copies of a 500-page contract. Are the copies identical? Reading both aloud over the phone takes a day. Instead, each office turns its text into a number by an agreed rule, and they compare the two numbers. If the numbers differ, the texts differ for certain. If they agree, the texts are the same, or a rare coincidence has happened.

Such a number is a **fingerprint**, or hash. This chapter builds one with a special ability: after a single pass over a text of length `n`, the fingerprint of **every** substring can be computed in `O(1)`. Comparing two substrings of a million characters then costs the same as comparing two numbers.

Measured on a text of 200,000 equal letters: 10,000 comparisons of substrings of 50,000 to 100,000 characters took 0.11 s with slices and 0.01 s with fingerprints, after 0.08 s of preparation.

**Predict:** Read digits as a decimal number. You know that `31415` starts with `31`. Which number must you subtract from 31415 to be left with the number formed by the last three digits, 415?

**Answer:** 31000. **31000**: the prefix 31, shifted by three places, that is `31 · 10³`. This is the whole trick of the chapter: (number of the long prefix) − (number of the short prefix) · (base to the power of the length).

## The polynomial hash

Treat the characters as digits of a number in some large base `B`. For a string `s` of length `m`, with each character replaced by its code `ord(c)`:

```text
H(s) = s[0] · Bᵐ⁻¹ + s[1] · Bᵐ⁻² + … + s[m − 1]   (mod p)
```

A polynomial in B whose coefficients are the characters.

Without the modulus this would be a perfect fingerprint (for `B` larger than every code), but a number as long as the string itself. Reducing modulo `p` keeps it small enough for `O(1)` arithmetic. The price is that different strings can share a value: a **collision**.

**Horner's rule** computes it from left to right without powers. Appending a character `c` shifts everything by one place and adds `c`:

```text
H(s + c) = H(s) · B + c   (mod p)
```

Each decision in this formula has a reason:

- **Why powers of `B` and not a plain sum of codes?** A sum ignores the order: "abc", "cab" and "bca" would all collide.
- **Why a prime `p`?** The collision proof below divides by differences, and this is only possible modulo a prime.
- **Why a large `p`?** The collision probability is proportional to `1/p`. We use the prime `2⁶¹ − 1 ≈ 2.3 · 10¹⁸`.
- **Why must no character have the value 0?** With a = 0, the strings "a", "aa" and "aaa" all get the hash 0, whatever `B` is. `ord` never returns 0 for ordinary text; with `ord(c) - 96`, "a" becomes 1.
- **Why a random `B`?** So that nobody can prepare strings that collide. More on this below.

## Every substring in O(1)

Store the hash of every prefix: `P[0] = 0` and `P[i + 1] = P[i] * B + s[i]`, all modulo `p`. Also store the powers `B⁰, B¹, …, Bⁿ`. One pass, `O(n)` time and memory.

```text
H(s[l:r]) = P[r] − P[l] · Bʳ⁻ˡ   (mod p)
```

> **Why the formula is exact**
>
> Unrolling the recurrence, `P[r]` is the sum of `s[i] · Bʳ⁻¹⁻ⁱ` over all `i < r`. Split it at `l`.
>
> The part with `i < l`: here `r − 1 − i = (l − 1 − i) + (r − l)`, so each term contains the factor `Bʳ⁻ˡ`. Taking it out leaves the sum of `s[i] · Bˡ⁻¹⁻ⁱ` over `i < l`, which is `P[l]`. This part is `P[l] · Bʳ⁻ˡ`.
>
> The part with `l ≤ i < r` is the sum of `s[i] · Bʳ⁻¹⁻ⁱ`. In the substring, `s[i]` stands at index `i − l` of a string of length `r − l`, so its power there is `(r − l) − 1 − (i − l) = r − 1 − i`: the same. This part is `H(s[l:r])`.
>
> So `P[r] = P[l] · Bʳ⁻ˡ + H(s[l:r])`. Sums, differences and products respect the modulus, so the equation also holds with reduced values. ∎

```text
array: [0, 3, 5, 2, 8, 7, 1]
l -> index 2
r -> index 5
highlighted indexes: 2, 5
```

Prefix hashes of the digits 3 1 4 1 5 9 with `B = 10`, `p = 13`. The hash of 415 (digits 2 to 4) is `7 − 5 · 10³ ≡ 12`, and indeed `415 = 31 · 13 + 12`.

It is the [prefix sum](https://sanoy24.github.io/dsa-academy-site/prefix-sums/index.md) idea with one addition: the shorter prefix must be **shifted** before it is subtracted. That is why the same substring has the same hash wherever it stands.

**Cost.** Two lookups in `P`, one power, one multiplication, one subtraction, one remainder. All numbers are below `p < 2⁶¹`, so this is `O(1)` and independent of the length.

## How likely is a collision?

Equal strings always have equal hashes. So a hash comparison can be wrong in one direction only: it may call two different strings equal. How often?

> **Theorem: for two fixed different strings of length m and a random base, the collision probability is at most (m − 1)/p**
>
> Let `x ≠ y` have length `m`, and let `B` be chosen uniformly from `0 … p − 1`, independently of `x` and `y`. Consider the difference `D(B) = H(x) − H(y)`. It is a polynomial in `B` with the coefficients `x[i] − y[i]` and degree at most `m − 1`.
>
> **It is not the zero polynomial.** At some `i` the characters differ, and the difference of two codes is smaller than `p` in absolute value, so it is not 0 modulo `p`.
>
> **It has at most `m − 1` roots modulo a prime.** By induction on the degree `d`: a nonzero constant has no root. If `D` has degree `d ≥ 1` and a root `r`, division with remainder by `(B − r)` gives `D(B) = (B − r) · E(B)` with `E` of degree `d − 1` (the remainder is `D(r) = 0`). For any other root `r′`, `(r′ − r) · E(r′) ≡ 0`; as `p` is **prime** and `r′ − r ≢ 0`, `E(r′) ≡ 0`. So all other roots are roots of `E`, and there are at most `d − 1` of them.
>
> The hashes collide exactly when `B` is a root of `D`: at most `m − 1` of the `p` equally likely bases. ∎

**The bound can be reached.** For "abc" and "bca" the coefficients are `−1, −1, 2`, so `D(B) = −(B² + B − 2) = −(B − 1)(B + 2)`. The bad bases are `1` and `p − 2`: two of them, exactly `m − 1`.

**Different lengths.** Compare the lengths first. If you cannot (hashes in one set for all lengths), pad the shorter string with leading zeros in thought: since no character is 0, the strings still differ, and the bound holds with the larger length.

Upper bounds for one comparison of two different strings. The typical probability is about `1/p`.

| length `m` | `p = 10⁹ + 7` | `p = 2⁶¹ − 1` |
| --- | --- | --- |
| 10 | `≤ 9 · 10⁻⁹` | `≤ 4 · 10⁻¹⁸` |
| `10³` | `≤ 10⁻⁶` | `≤ 5 · 10⁻¹⁶` |
| `10⁶` | `≤ 10⁻³` | `≤ 5 · 10⁻¹³` |

## Many comparisons: the birthday bound

Putting the hashes of `k` different strings into a set compares **every pair**, not `k` strings with one. There are `k(k − 1)/2` pairs. The probability that at least one of several events happens is at most the sum of their probabilities (the **union bound**), so

```text
P(some collision among k strings) ≤ k(k − 1)/2 · (m − 1)/p
```

The quadratic factor is what makes `p ≈ 10⁹` too small. In an experiment with 100,000 random words of 12 letters and a random base, `p = 10⁹ + 7` lost 4.5 words per run to collisions on average (20 runs, between 1 and 7). The rule of thumb `k²/(2p)` predicts 5. With `p = 2⁶¹ − 1` there were none.

Expected number of colliding pairs if the hashes behaved like random numbers. Collisions become likely near `k ≈ √p`.

| strings `k` | `k²/(2p)`, `p = 10⁹ + 7` | `k²/(2p)`, `p = 2⁶¹ − 1` |
| --- | --- | --- |
| `10³` | 0.0005 | `2 · 10⁻¹³` |
| `10⁵` | 5 | `2 · 10⁻⁹` |
| `10⁶` | 500 | `2 · 10⁻⁷` |

**In other languages.** Products of two 61-bit numbers need 128 bits. Python has them for free; Go has `bits.Mul64`, C++ `__int128`. The alternative is **double hashing**: two hashes with primes near `10⁹` and two independent random bases. Two different strings collide only if both do, so the probabilities are multiplied.

## Why the base must be random

The theorem speaks about a random base and **fixed** strings. Turn it around: if the base is fixed and known, someone can choose the strings. Then the probability is no longer small. It is 1.

> **Three attacks**
>
> **Small base.** Java's `String.hashCode` uses `B = 31`. "Aa" gives `65 · 31 + 97 = 2112` and "BB" gives `66 · 31 + 66 = 2112`. Since both have length 2, they can be exchanged anywhere: "AaAa", "AaBB", "BBAa" and "BBBB" collide too, and with `k` blocks there are `2ᵏ` strings with one hash.
>
> **Large prime, known base.** With `B = 31` and `p = 10⁹ + 7`, hash random words and wait for a repetition. By the birthday effect about `√(πp/2) ≈ 40,000` words are enough. In five runs it took 12,000 to 69,000 words and at most 0.13 s in Python. One result: "iiurxxwecy" and "nyajxiowgl".
>
> **Modulus `2⁶⁴`, any base, even a secret one.** Letting 64-bit integers overflow looks like a free modulus. But `2⁶⁴` is not prime, and one fixed pair of strings of length 1024 collides for **every** odd base (next box).

> **The Thue–Morse strings break the modulus 2⁶⁴ [Advanced]**
>
> Let `u₀` = "a", `v₀` = "b", and `uₖ₊₁ = uₖ vₖ`, `vₖ₊₁ = vₖ uₖ`: "ab" and "ba", "abba" and "baab", … Their length is `2ᵏ`. Let `Dₖ = H(uₖ) − H(vₖ)`. The first half is shifted by `2ᵏ` places, so
>
> ```text
> Dₖ₊₁ = Dₖ · B^(2ᵏ) − Dₖ = Dₖ · (B^(2ᵏ) − 1)
> ```
>
> So `D₁₀` is, up to the sign, the product of `B^(2ⁱ) − 1` for `i = 0 … 9`. Let `B` be odd. `B − 1` is even: one factor 2. `B² − 1 = (B − 1)(B + 1)` is a product of two neighbouring even numbers, one of them divisible by 4: at least three factors 2. Every further squaring multiplies by the even number `B^(2ⁱ) + 1`: at least one more. Total: at least `1 + 3 + 4 + … + 11 = 64` factors 2, so `D₁₀ ≡ 0` modulo `2⁶⁴` for every odd `B`.
>
> An even base is worse: `B⁶⁴ ≡ 0`, so only the last 64 characters influence the hash. ∎

**The remedy costs one line:** choose `B` at random when the program starts, and do not reveal hash values. An opponent who fixed the strings before is exactly in the situation of the theorem. Python protects its own `hash(str)` in the same way, with a random seed per process. A polynomial hash is still **not** a cryptographic hash: from a few published values the base can be computed.

## Rabin-Karp: searching with a rolling hash

To find a pattern of length `m` in a text of length `n`, compare the hash of the pattern with the hash of each window of length `m`. Moving the window one step to the right is an `O(1)` update that needs no prefix array:

```text
h′ = (h − t[i] · Bᵐ⁻¹) · B + t[i + m]   (mod p)
```

Remove the leading character, shift, append the new one.

**Correct** by the definition: removing the term of `t[i]` leaves the hash of the remaining `m − 1` characters, and the rest is Horner's rule. Only a constant number of values is stored, so the method works on a stream that is too long for memory (keeping the last `m` characters).

What should happen when the hashes agree? There are two honest answers:

|  | With verification | Without |
| --- | --- | --- |
| on equal hashes | compare the characters | report a match |
| result | **always correct** | wrong with probability `≤ (n − m + 1)(m − 1)/p` |
| time | `O(n + m + c · m)` for `c` hash hits; worst case `O(n · m)` | **always** `O(n + m)` |
| called | Las Vegas: right answer, random time | Monte Carlo: fixed time, small error |

**Expected time with verification.** Let `occ` be the number of true occurrences. Each causes a comparison of `m` characters. The expected number of **false** hits is at most `(n − m + 1)(m − 1)/p`, which is far below 1 for `p = 2⁶¹ − 1`. So the expected time is `O(n + m + occ · m)`. If only the first occurrence is wanted, it is `O(n + m)`.

**The worst case is not about bad luck.** Text "aaaa…a" and pattern "aa…a" with `m = n/2` have `n/2 + 1` true matches, so verification compares about `n²/4` characters. Hash collisions play no part in it. If such inputs matter, use [KMP or Z](https://sanoy24.github.io/dsa-academy-site/kmp-and-z/index.md), or drop the verification and accept the error.

> **In practice**
>
> For **one** pattern, Python's `text.find(pattern)` is far better. With `n = 100,000` and `m = 1000` on random text over two letters, `find` took 0.4 ms, comparing slices 8 ms, and Rabin-Karp 24 ms. The rolling hash is worth writing when many strings of the same length take part: many patterns at once, or all windows of a text against each other.

## Hashes and binary search

**Longest common prefix.** How many characters do the suffixes starting at `i` and `j` share? If the first `L` characters agree, so do the first `L − 1`. The property "the prefixes of length `L` are equal" is true up to the answer and false afterwards. That is what [binary search](https://sanoy24.github.io/dsa-academy-site/binary-search/index.md) needs, and each test is one hash comparison: `O(log n)` in total.

**Comparing two substrings lexicographically** follows at once: find the common prefix, then compare the next characters. `O(log n)` instead of `O(n)`.

**Longest repeated substring.** If some string of length `L` occurs twice, so does its prefix of length `L − 1`. So binary search on `L`, and test each length by putting all windows of length `L` into a set of hashes, `O(n)` per test. In total `O(n log n)`, where a set of slices would copy `O(n · L)` characters.

**Palindromes.** Hash the string and its reverse. `s[l:r]` is a palindrome exactly when it equals its reverse, which is the substring of `s[::-1]` from `n − r` to `n − l`. One comparison, `O(1)`.

## When to use a hash, and when not

| Task | Tool | Why |
| --- | --- | --- |
| find one pattern | `str.find`, or [KMP / Z](https://sanoy24.github.io/dsa-academy-site/kmp-and-z/index.md) | exact, `O(n + m)` guaranteed for KMP / Z |
| many patterns of one length | set of hashes | one pass over the text |
| many patterns of any length | [Aho–Corasick](https://sanoy24.github.io/dsa-academy-site/advanced-strings/index.md) | one pass for all lengths |
| "are these two substrings equal?", many times | prefix hashes | `O(1)` after `O(n)` |
| longest repeated substring | hash + binary search, or a [suffix array](https://sanoy24.github.io/dsa-academy-site/advanced-strings/index.md) | the suffix array is exact and answers more questions |
| sequences of numbers, not text | prefix hashes | works for any list of nonnegative integers (add 1) |
| security, integrity against attackers | SHA-256 | polynomial hashes are easy to forge |

**Strength:** one short idea replaces several specialised algorithms and combines well with binary search, sets and dynamic programming. **Weakness:** the answer is only probably right unless it is verified, and in Python the constant factor is large, because the loop runs in the interpreter.

**Where it is used:** `rsync` finds unchanged blocks of a file with a rolling checksum and confirms them with a strong hash. Backup programs cut files where a rolling hash has a certain pattern, so that inserting one byte moves only one cut. Plagiarism detectors compare sets of window hashes.

## See it

```text
array: [3, 1, 4, 1, 5, 9]
highlighted indexes: 2, 3, 4
```

The digits 3 1 4 1 5 9. The marked substring 415 is the number `31415 − 31 · 10³`.

```text
array: [0, 3, 5, 2, 8, 7, 1]
l -> index 2
r -> index 5
highlighted indexes: 2, 5
```

Their prefix hashes modulo 13. Only the two marked entries and one power of 10 are needed for the substring.

```text
array: [9, 3, 8, 4, 4, 4, 4]
highlighted indexes: 6
```

Rabin-Karp for the pattern 26 in 31415926 with `p = 11`: the window hashes. The pattern has hash 4. Windows 3, 4 and 5 (15, 59, 92) are false hits, window 6 is the match.

## The code

### Listing 1: The hash of one string

```python
P = (1 << 61) - 1                       # a prime

def poly_hash(s, base, p=P):
    h = 0
    for c in s:
        h = (h * base + ord(c)) % p     # shift by one place, append c
    return h

print(poly_hash('abc', 1000))           # 97098099
print(poly_hash('bca', 1000))           # 98099097
print(poly_hash('abc', 1), poly_hash('bca', 1))   # 294 294
print(poly_hash('Aa', 31), poly_hash('BB', 31))   # 2112 2112
```

- Lines 3–7: Horner's rule. The remainder is taken at every step, so `h` stays below `p` and each step is `O(1)`.
- Lines 9–10: With base 1000 the codes 97, 98, 99 are visible as "digits". The order of the characters matters.
- Lines 11–12: Two bad bases. With 1 the hash is the plain sum. With 31, "Aa" and "BB" collide.

### Listing 2: Hash of any substring in O(1)

```python
import random

class SubstringHash:
    P = (1 << 61) - 1
    BASE = random.randrange(P)          # one random base for the whole program

    def __init__(self, s, base=None):
        b = self.BASE if base is None else base
        self.prefix, self.power = [0], [1]
        for c in s:
            self.prefix.append((self.prefix[-1] * b + ord(c)) % self.P)
            self.power.append(self.power[-1] * b % self.P)

    def get(self, l, r):
        """Hash of s[l:r]."""
        return (self.prefix[r] - self.prefix[l] * self.power[r - l]) % self.P

h = SubstringHash('abcabc', base=1000)
print(h.prefix[:4])                     # [0, 97, 97098, 97098099]
print(h.get(0, 3), h.get(3, 6))         # 97098099 97098099
r = SubstringHash('banana')
print(r.get(1, 4) == r.get(3, 6), r.get(0, 2) == r.get(2, 4))   # True False
```

- Lines 4–5: The base is a class attribute: all objects share it. Hashes made with different bases cannot be compared.
- Lines 9–12: `prefix[i]` is the hash of `s[:i]`, `power[i]` is `Bⁱ`.
- Lines 14–16: Shift the shorter prefix by `r − l` places and subtract. Python's `%` returns a value in `0 … p − 1` even if the difference is negative; in Java, Go or C you must add `p` first.
- Line 20: The same substring at two places has the same hash.

### Listing 3: Rabin-Karp

```python
import random

def rabin_karp(text, pattern, verify=True):
    """All start indices of pattern in text."""
    n, m = len(text), len(pattern)
    if m == 0 or m > n:
        return list(range(n + 1)) if m == 0 else []
    p = (1 << 61) - 1
    base = random.randrange(p)
    lead = pow(base, m - 1, p)              # weight of the first character of a window
    target = h = 0
    for i in range(m):
        target = (target * base + ord(pattern[i])) % p
        h = (h * base + ord(text[i])) % p
    found = []
    for i in range(n - m + 1):              # h is the hash of text[i:i + m]
        if h == target and (not verify or text[i:i + m] == pattern):
            found.append(i)
        if i + m < n:
            h = ((h - ord(text[i]) * lead) * base + ord(text[i + m])) % p
    return found

print(rabin_karp('abracadabra', 'abra'))    # [0, 7]
print(rabin_karp('aaaa', 'aa'))             # [0, 1, 2]
print(rabin_karp('aaaa', 'aa', verify=False))   # [0, 1, 2]
```

- Lines 6–7: The empty pattern occurs at every position, as in `str.find`. A pattern longer than the text occurs nowhere.
- Lines 8–14: A fresh random base, and the hashes of the pattern and of the first window.
- Lines 16–18: The invariant is in the comment. The slice is compared only if the hashes agree; `and` stops early otherwise.
- Lines 19–20: Remove `text[i]` with its weight, shift, append `text[i + m]`. The last window has no successor.

### Listing 4: Longest common prefix and comparison of suffixes

```python
import random

class SuffixCompare:
    P = (1 << 61) - 1

    def __init__(self, s):
        self.s = s
        b = random.randrange(self.P)
        self.prefix, self.power = [0], [1]
        for c in s:
            self.prefix.append((self.prefix[-1] * b + ord(c)) % self.P)
            self.power.append(self.power[-1] * b % self.P)

    def get(self, l, r):
        return (self.prefix[r] - self.prefix[l] * self.power[r - l]) % self.P

    def lcp(self, i, j):
        """Length of the longest common prefix of s[i:] and s[j:]."""
        lo, hi = 0, len(self.s) - max(i, j)     # equal for lo; the answer is in lo..hi
        while lo < hi:
            mid = (lo + hi + 1) // 2
            if self.get(i, i + mid) == self.get(j, j + mid):
                lo = mid
            else:
                hi = mid - 1
        return lo

    def less(self, i, j):
        """Is s[i:] < s[j:]?"""
        k = self.lcp(i, j)
        return self.s[i + k:i + k + 1] < self.s[j + k:j + k + 1]

c = SuffixCompare('banana')
print(c.lcp(1, 3), c.lcp(0, 2), c.lcp(2, 4))    # 3 0 2
print(c.less(3, 1), c.less(0, 1))               # True False
```

- Lines 19–25: Binary search for the last length at which the prefixes agree. `mid` is rounded up, so that `lo = mid` always makes progress.
- Lines 28–31: After `k` common characters the next one decides. A slice of length 1 is the empty string at the end of the text, and the empty string is smaller than any character: a suffix that ends first is smaller.

### Listing 5: Breaking the modulus 2⁶⁴ [Advanced]

```python
import random

def poly_hash(s, base, p):
    h = 0
    for c in s:
        h = (h * base + ord(c)) % p
    return h

u, v = 'a', 'b'
for _ in range(10):
    u, v = u + v, v + u
print(u[:16], len(u), u == v)           # abbabaabbaababba 1024 False

odd = [random.randrange(1 << 64) | 1 for _ in range(100)]
print(sum(poly_hash(u, b, 1 << 64) == poly_hash(v, b, 1 << 64) for b in odd))   # 100
prime = (1 << 61) - 1
print(sum(poly_hash(u, b, prime) == poly_hash(v, b, prime) for b in odd))       # 0
```

- Lines 9–12: Two different strings of length 1024, built by the rule in the text.
- Lines 14–15: 100 random odd bases, 100 collisions: randomness does not help here.
- Lines 16–17: With a prime modulus the same strings are harmless: at most 1023 bases out of `2.3 · 10¹⁸` are bad.

## What it costs

| Operation | Best | Average | Worst | Space | Why |
| --- | --- | --- | --- | --- | --- |
| hash of one string | `Θ(m)` | – | `Θ(m)` | `O(1)` | One multiplication, addition and remainder of bounded numbers per character. |
| prefix hashes and powers | `Θ(n)` | – | `Θ(n)` | `Θ(n)` | Two `O(1)` updates per character. |
| hash of a substring | `O(1)` | – | `O(1)` | `O(1)` | Two prefix values and one power, whatever the length. |
| Rabin-Karp, verified | `Θ(n + m)` | `O(n + m + occ · m)` | `O(n · m)` | `O(m)` for the slice | Rolling is `O(1)` per window; each hit costs `m` comparisons; the expected number of false hits is at most `(n − m + 1)(m − 1)/p`. |
| Rabin-Karp, not verified | `Θ(n + m)` | – | `Θ(n + m)` | `O(1)` | No character comparison at all; the answer may be wrong with the probability above. |
| longest common prefix | – | – | `O(log n)` | `O(1)` | Binary search over the length, one hash comparison per step. |
| longest repeated substring | – | `O(n log n)` | – | `O(n)` | `O(log n)` lengths, each with `n` rolling updates and expected `O(1)` set operations. |

**The `O(1)` of the arithmetic** relies on numbers below `p`. Without the remainder in every step, Python's integers would grow to `Θ(m)` digits and one hash would cost `Θ(m²)`.

**In CPython** one rolling step takes about 0.25 µs, while comparing two equal slices handles more than a thousand characters in that time. For short windows (up to some dozens of characters) a plain `set` of slices is often the better program.

## Worked examples

### Prefix hashes by hand

Use the digits 3 1 4 1 5 9 themselves as character values, with `B = 10` and `p = 13`. Compute the prefix hashes, and from them the hash of the substring 415 (indices 2 to 4).

**Step 1.** Horner: `0`; `0 · 10 + 3 = 3`; `3 · 10 + 1 = 31 ≡ 5`; `5 · 10 + 4 = 54 ≡ 2`; `2 · 10 + 1 = 21 ≡ 8`; `8 · 10 + 5 = 85 ≡ 7`; `7 · 10 + 9 = 79 ≡ 1`.

```text
array: [0, 3, 5, 2, 8, 7, 1]
```

**Step 2.** The substring is `s[2:5]`: length 3. We need `10³ = 1000 = 76 · 13 + 12 ≡ 12`.

**Step 3.** `P[5] − P[2] · 10³ ≡ 7 − 5 · 12 = −53 ≡ −53 + 65 = 12`.

```text
array: [0, 3, 5, 2, 8, 7, 1]
l -> index 2
r -> index 5
highlighted indexes: 2, 5
```

**Step 4.** Check: `415 = 31 · 13 + 12`. ✓ And without the modulus: `31415 − 31 · 1000 = 415`.

**Takeaway:** Prefix hashes are numbers read from the left. Shift the short prefix, then subtract.

### Rabin-Karp with false hits

Search the pattern 26 in the digits 3 1 4 1 5 9 2 6 with `B = 10` and the (much too small) prime `p = 11`.

**Step 1.** Target: `26 ≡ 4`. First window: `31 ≡ 9`. The weight of the leading digit is `10¹ ≡ 10`.

```text
array: [3, 1, 4, 1, 5, 9, 2, 6]
highlighted indexes: 0, 1
```

**Step 2.** Roll: remove 3, append 4: `(9 − 3 · 10) · 10 + 4 = −206`. Since `−206 + 19 · 11 = 3`, the hash is 3. Check: `14 ≡ 3` ✓. Next: `41 ≡ 8`.

```text
array: [3, 1, 4, 1, 5, 9, 2, 6]
highlighted indexes: 1, 2
```

**Step 3.** `15 ≡ 4`: the hashes agree. Verification compares 15 with 26: a **false hit**. The same happens for `59 ≡ 4` and `92 ≡ 4`.

```text
array: [3, 1, 4, 1, 5, 9, 2, 6]
highlighted indexes: 3, 4
```

**Step 4.** `26 ≡ 4`, and verification succeeds: match at index 6. Three of the six wrong windows were false hits.

```text
array: [3, 1, 4, 1, 5, 9, 2, 6]
highlighted indexes: 6, 7
```

**Step 5.** Without verification the answer would have been `[3, 4, 5, 6]`. For a random base and `p = 11` the bound for one comparison is `(m − 1)/p = 1/11`. With `p = 2⁶¹ − 1` it is `4 · 10⁻¹⁹`.

**Takeaway:** A hash never misses a match. Verification removes the false ones; a large prime makes them so rare that they cost nothing.

### Longest common prefix by binary search

In "abracadabra", find the longest common prefix of the suffixes starting at 0 ("abracadabra") and at 7 ("abra"), using only hash comparisons.

**Step 1.** The shorter suffix has length `11 − 7 = 4`, so the answer lies in `0 … 4`.

```text
array: [a, b, r, a, c, a, d, a, b, r, a]
i -> index 0
j -> index 7
highlighted indexes: 0, 7
```

**Step 2.** `mid` = `(0 + 4 + 1) // 2 = 2`: compare the hashes of `s[0:2]` and `s[7:9]`: "ab" both times, equal. Now the answer lies in `2 … 4`.

```text
array: [a, b, r, a, c, a, d, a, b, r, a]
highlighted indexes: 0, 1, 7, 8
```

**Step 3.** `mid` = 3: "abr" both times, equal. Range `3 … 4`. `mid` = 4: "abra" both times, equal. Range `4 … 4`.

```text
array: [a, b, r, a, c, a, d, a, b, r, a]
highlighted indexes: 0, 1, 2, 3, 7, 8, 9, 10
```

**Step 4.** The answer is 4 after three comparisons. The suffix at 7 ends there, so it is a prefix of the other one and therefore the smaller of the two.

**Takeaway:** Equality of prefixes is monotone in the length, so `log₂` of the length many `O(1)` tests suffice.

### Longest repeated substring of "banana"

Find the longest substring that occurs at least twice (occurrences may overlap) by binary search on the length.

**Step 1.** Lengths `0 … 5` are possible: length 6 occurs only once. Length 0 always works.

```text
array: [b, a, n, a, n, a]
```

**Step 2.** `mid` = 3: the windows are ban, ana, nan, ana. "ana" occurs at 1 and at 3: its hash is already in the set. Yes, so the answer is in `3 … 5`.

```text
array: [b, a, n, a, n, a]
highlighted indexes: 1, 2, 3, 4, 5
```

**Step 3.** `mid` = `(3 + 5 + 1) // 2 = 4`: bana, anan, nana: all different. The answer is in `3 … 3`.

**Step 4.** Answer: length 3, "ana". Lengths 1, 2 and 5 were never tested. That is justified, because a repeated string of length `L` contains a repeated string of every smaller length.

**Takeaway:** Binary search on the length, a set of rolling hashes as the test. The same frame solves the mastery challenge.

## Mistakes and edge cases

### Subtracting prefixes without shifting

`P[r] - P[l]` is the prefix **sum** formula. For hashes the short prefix must be multiplied by `Bʳ⁻ˡ`. Without it, the same substring gets different values at different places. Test: the two halves of "abcabc" must have equal hashes.

### Giving a character the value 0

With `ord(c) - ord("a")`, "a", "aa" and "aaa" all have the hash 0. It does no harm while all compared strings have the same length, but it breaks a set with mixed lengths. Use `ord(c)` or add 1. The same holds for lists of numbers that may contain 0.

### Different random bases for strings that are compared

If every object draws its own base, equal strings in two objects have different hashes, and the program misses matches. Draw the base once and share it.

### A modulus that is too small, or no modulus at all

`10⁹ + 7` is fine for a few thousand comparisons, but 100,000 strings in a set collided 4.5 times on average. Use `2⁶¹ − 1`. Relying on 64-bit overflow is the modulus `2⁶⁴`, which one well-known pair of strings defeats for every odd base.

### "If the hashes are equal, the strings are equal"

There are infinitely many strings and only `p` values. The correct statement: if the hashes **differ**, the strings differ; if they agree, the strings are equal except with a small probability that you can calculate, provided the base is random.

### "Rabin-Karp is quadratic only when there are collisions"

With verification, **true** matches cost `m` comparisons each. "aaa…a" with a pattern of `n/2` letters a is quadratic without a single collision.

### Boundaries

- Pattern longer than the text: no windows. Without the check the initial loop reads past the end of the text.
- Empty pattern: decide what it should mean. `Bᵐ⁻¹` would be a negative power.
- Negative remainders: outside Python, `(a - b) % p` can be negative. Add `p` before comparing.
- Overflow: `p ≈ 2⁶¹` needs 128-bit products; `p ≈ 10⁹` needs 64-bit products.

### Presenting a hash solution as certain

Interviewers wait for the word "collision". Say: "Equal hashes are a hint. With a random base and `p = 2⁶¹ − 1`, the error probability is at most the number of pairs times `m/p`; if we need certainty I verify the hits, or I use a suffix array." Also state the cost of the verification.

## Summary

- **Polynomial hash:** `H(s) = s[0] · Bᵐ⁻¹ + … + s[m − 1]` modulo a prime `p`; Horner: `h = h · B + c`. No character gets the value 0.
- **Any substring in `O(1)`:** `H(s[l:r]) = P[r] − P[l] · Bʳ⁻ˡ`. Prefix sums with a shift.
- **One-sided error:** different hashes prove different strings. Equal hashes only suggest equality.
- **Collision bound:** for a random base, two different strings of length `m` collide with probability at most `(m − 1)/p`, the number of roots of a polynomial of degree `m − 1`.
- **Birthday bound:** `k` strings have `k²/2` pairs. `p ≈ 10⁹` fails near 40,000 strings; use `p = 2⁶¹ − 1` or two hashes.
- **Random base:** a known base can be attacked in `√p` steps; the modulus `2⁶⁴` fails for every base (Thue–Morse).
- **Rabin-Karp:** roll with `(h − x · Bᵐ⁻¹) · B + y`. Verified: always right, expected `O(n + m + occ · m)`. Not verified: always `O(n + m)`, tiny error.
- **With binary search:** longest common prefix in `O(log n)`; longest repeated or common substring in `O(n log n)`.

### Templates

#### Prefix hashes

```python
import random
P = (1 << 61) - 1
BASE = random.randrange(P)              # once, shared by all strings

def build(s):
    prefix, power = [0], [1]
    for c in s:
        prefix.append((prefix[-1] * BASE + ord(c)) % P)
        power.append(power[-1] * BASE % P)
    return prefix, power

def get(prefix, power, l, r):           # hash of s[l:r]
    return (prefix[r] - prefix[l] * power[r - l]) % P
```

#### All window hashes of length m

```python
import random
P = (1 << 61) - 1
BASE = random.randrange(P)

def windows(s, m):
    drop, h = pow(BASE, m, P), 0
    for i, c in enumerate(s):
        h = h * BASE + ord(c)           # shift and append
        if i >= m:
            h -= ord(s[i - m]) * drop   # its weight after the shift is BASE**m
        h %= P
        if i >= m - 1:
            yield h                     # window s[i - m + 1:i + 1]
```

## Practice problems

### Equal substring queries

- Level: beginner
- Patterns: Prefix sums, String matching
- On the page: https://sanoy24.github.io/dsa-academy-site/string-hashing/#pr-string-hashing-equal-substrings

Given a string `s` and queries `[a, b, L]`, decide for each query whether the substrings of length `L` starting at `a` and at `b` are equal.

#### Examples

```text
s = 'abcabcab', queries = [[0, 3, 5], [0, 1, 1], [1, 4, 3], [2, 2, 4]]
=> [True, False, True, True]
```

- "abcab" occurs at 0 and at 3.

#### Constraints

- `1 ≤ len(s), len(queries) ≤ 2 · 10⁵`
- `0 ≤ a, b` and `a + L, b + L ≤ len(s)`

#### Hints

1. How long does one comparison of slices take in the worst case?
2. Which numbers could you prepare so that each query compares two numbers?
3. Prefix hashes. Remember the shift by `B^L`.

#### Brute force

Compare the slices.

```python
def equal_substrings(s, queries):
    return [s[a:a + L] == s[b:b + L] for a, b, L in queries]
```

Time: `O(q · n)`. Space: `O(n)`.

#### Optimized solution

Compare the hashes of the substrings.

```python
import random

def equal_substrings(s, queries):
    p = (1 << 61) - 1
    base = random.randrange(p)
    prefix, power = [0], [1]
    for c in s:
        prefix.append((prefix[-1] * base + ord(c)) % p)
        power.append(power[-1] * base % p)

    def get(l, r):
        return (prefix[r] - prefix[l] * power[r - l]) % p

    return [get(a, a + L) == get(b, b + L) for a, b, L in queries]
```

Time: `O(n + q)`. Space: `O(n)`.

#### Why it works

`get(l, r)` is exactly the polynomial hash of `s[l:r]`, so equal substrings always give `True`. Two different substrings of length `L` give `True` with probability at most `(L − 1)/p`. For `2 · 10⁵` queries of length at most `2 · 10⁵`, the union bound gives at most `4 · 10¹⁰ / (2.3 · 10¹⁸) < 2 · 10⁻⁸` for an error anywhere.

### Repeated DNA sequences

- Level: easy
- Patterns: Sliding window, Hash map counting / lookup, Bit manipulation
- On the page: https://sanoy24.github.io/dsa-academy-site/string-hashing/#pr-string-hashing-repeated-dna

A DNA string consists of the letters A, C, G and T. Return all substrings of length 10 that occur more than once (occurrences may overlap), sorted alphabetically.

#### Examples

```text
s = 'AAAAACCCCCAAAAACCCCCCAAAAAGGGTTT'
=> ['AAAAACCCCC', 'CCCCCAAAAA']

s = 'AAAAAAAAAAAAA'
=> ['AAAAAAAAAA']
```

#### Constraints

- `1 ≤ len(s) ≤ 10⁵`

#### Hints

1. Slide a window of length 10 and remember what you have seen.
2. There are only four letters. Which base is enough? How large is the largest value?
3. Two bits per letter: 10 letters fit into 20 bits. No modulus, no collisions.

#### Brute force

Compare every window with all others.

```python
def repeated_dna(s):
    n = len(s) - 9
    out = set()
    for i in range(n):
        for j in range(i + 1, n):
            if s[i:i + 10] == s[j:j + 10]:
                out.add(s[i:i + 10])
    return sorted(out)
```

Time: `O(n²)`. Space: `O(n)`.

#### Optimized solution

A rolling code in base 4, which is exact.

```python
def repeated_dna(s):
    value = {'A': 0, 'C': 1, 'G': 2, 'T': 3}
    mask = (1 << 20) - 1                    # 10 letters of 2 bits
    code, seen, out = 0, set(), set()
    for i, c in enumerate(s):
        code = (code << 2 | value[c]) & mask    # shift, append, drop the oldest letter
        if i >= 9:
            if code in seen:
                out.add(s[i - 9:i + 1])
            seen.add(code)
    return sorted(out)
```

Time: `O(n + r log r)` for `r` results. Space: `O(n)`.

#### Why it works

The code is the window read as a number in base 4, with `B = 4` and the modulus `4¹⁰ = 2²⁰`: a shift by two bits is a multiplication by 4, and the mask removes the letter that left the window. All windows have length 10, and different windows are different numbers below `4¹⁰`. So the code is **injective**, there are no collisions, and nothing needs to be verified. The value 0 for A is harmless, because all lengths are equal.

A set of slices is also `O(n)` here, as the length 10 is a constant. The rolling code is the version that generalises.

### Find the substring with a given hash

- Level: medium
- Patterns: Sliding window, Math / number theory
- On the page: https://sanoy24.github.io/dsa-academy-site/string-hashing/#pr-string-hashing-substring-with-hash

For lowercase strings let `val(a) = 1, …, val(z) = 26`. The hash of a string `t` of length `k` is `(val(t[0]) + val(t[1]) · power + … + val(t[k − 1]) · powerᵏ⁻¹)` modulo `modulo`. Note that here the **first** character has the smallest weight.

Given `s`, `power`, `modulo`, `k` and `value`, return the **first** substring of length `k` with this hash. It is guaranteed to exist. The modulus need not be prime.

#### Examples

```text
s = 'leetcode', power = 7, modulo = 20, k = 2, value = 0
=> 'ee'

s = 'fbxzaad', power = 31, modulo = 100, k = 3, value = 32
=> 'fbx'
```

- `5 + 5 · 7 = 40 ≡ 0`.

#### Constraints

- `1 ≤ k ≤ len(s) ≤ 2 · 10⁴`
- `1 ≤ power, modulo ≤ 10⁹`
- `0 ≤ value < modulo`

#### Hints

1. Moving the window to the right would require a division by `power`. Why is that a problem modulo `modulo`?
2. Which direction turns the division into a multiplication?
3. Go from right to left: multiply by `power`, add the new first character, subtract the one that leaves with its weight `powerᵏ`.

#### Brute force

Compute the hash of each window from scratch.

```python
def sub_with_hash(s, power, modulo, k, value):
    for i in range(len(s) - k + 1):
        h, weight = 0, 1
        for c in s[i:i + k]:
            h = (h + (ord(c) - 96) * weight) % modulo
            weight = weight * power % modulo
        if h == value % modulo:
            return s[i:i + k]
```

Time: `O(n · k)`. Space: `O(k)`.

#### Optimized solution

Roll the window from right to left.

```python
def sub_with_hash(s, power, modulo, k, value):
    drop = pow(power, k, modulo)            # weight of the character that leaves
    h, best = 0, 0
    for i in range(len(s) - 1, -1, -1):
        h = h * power + ord(s[i]) - 96      # s[i] becomes the first character
        if i + k < len(s):
            h -= (ord(s[i + k]) - 96) * drop
        h %= modulo
        if i + k <= len(s) and h == value:
            best = i                        # the smallest such i is found last
    return s[best:best + k]
```

Time: `O(n)`. Space: `O(k)` for the result.

#### Why it works

Let `h` be the hash of the window starting at `i + 1`. Putting `s[i]` in front raises all weights by one power, so the hash of `s[i:i + k + 1]` is `h · power + val(s[i])`. Its last character has the weight `powerᵏ`; subtracting it leaves the window at `i`. Only multiplications, additions and subtractions are used, so any modulus works.

From left to right one would have to divide by `power`, and an inverse exists only if `gcd(power, modulo) = 1` (see [Modular Arithmetic](https://sanoy24.github.io/dsa-academy-site/modular-arithmetic/index.md)). For power 2 and modulo 10 there is none.

The scan goes to the left, so the last hit it stores is the leftmost one. While fewer than `k` characters have been read, nothing leaves and nothing is reported.

### Distinct echo substrings

- Level: medium
- Patterns: String matching, Hash map counting / lookup
- On the page: https://sanoy24.github.io/dsa-academy-site/string-hashing/#pr-string-hashing-echo-substrings

An **echo** is a non-empty string of the form `w + w`. Return the number of different echo substrings of `text`.

#### Examples

```text
text = 'abcabcabc'
=> 3

text = 'leetcodeleetcode'
=> 2
```

- abcabc, bcabca and cabcab.
- ee and leetcodeleetcode.

#### Constraints

- `1 ≤ len(text) ≤ 2000`
- lowercase letters

#### Hints

1. An echo is determined by its start and the length of `w`. How many pairs are there?
2. Comparing the two halves should be `O(1)`.
3. To count different echoes, store something small that identifies `w` instead of a copy of `w`.

#### Brute force

Compare the halves as slices and store the echoes.

```python
def echo_substrings(text):
    n = len(text)
    out = set()
    for half in range(1, n // 2 + 1):
        for i in range(n - 2 * half + 1):
            if text[i:i + half] == text[i + half:i + 2 * half]:
                out.add(text[i:i + 2 * half])
    return len(out)
```

Time: `O(n³)`. Space: `O(n²)` characters (it is known that a string has fewer than `2n` different echoes).

#### Optimized solution

Compare and store hashes, together with the length.

```python
import random

def echo_substrings(text):
    n, p = len(text), (1 << 61) - 1
    base = random.randrange(p)
    prefix, power = [0], [1]
    for c in text:
        prefix.append((prefix[-1] * base + ord(c)) % p)
        power.append(power[-1] * base % p)
    count = 0
    for half in range(1, n // 2 + 1):
        shift = power[half]
        echoes = set()
        for i in range(n - 2 * half + 1):
            first = (prefix[i + half] - prefix[i] * shift) % p
            second = (prefix[i + 2 * half] - prefix[i + half] * shift) % p
            if first == second:
                echoes.add(first)
        count += len(echoes)                # one set per length
    return count
```

Time: `O(n²)` expected. Space: `O(n)`.

#### Why it works

All pairs (start, half length) are tested, about `n²/4` of them. A pair is an echo exactly when its halves are equal. Two echoes of the same length are equal exactly when their first halves are, so the hash of the half identifies the echo within its length, and echoes of different lengths are different anyway.

**Error.** There are at most `n²/4 = 10⁶` comparisons of halves. In the sets there are at most `n` values per length, so at most `n²/2` pairs for each of the `n/2` lengths, `2 · 10⁹` in all. Each errs with probability at most `1000/p`: together below `10⁻⁶`.

### Longest duplicate substring

- Level: hard
- Patterns: Binary search on answer, String matching
- On the page: https://sanoy24.github.io/dsa-academy-site/string-hashing/#pr-string-hashing-longest-duplicate

Return the longest substring of `s` that occurs at least twice (occurrences may overlap). If there are several of the same length, return the one whose **second** occurrence begins first. If no character repeats, return the empty string. The answer must be certainly correct, not only probably.

#### Examples

```text
s = 'banana'
=> 'ana'

s = 'abcd'
=> ''
```

#### Constraints

- `2 ≤ len(s) ≤ 3 · 10⁴`
- lowercase letters

#### Hints

1. If a string of length 7 occurs twice, what about length 6?
2. Binary search on the length. The test: do two windows of length `L` agree? Use a rolling hash and a dictionary.
3. For certainty, store the start positions for each hash and compare the characters when a hash repeats.

#### Brute force

Try the lengths from long to short with a set of slices.

```python
def longest_duplicate(s):
    for L in range(len(s) - 1, 0, -1):
        seen = set()
        for i in range(len(s) - L + 1):
            w = s[i:i + L]
            if w in seen:
                return w
            seen.add(w)
    return ''
```

Time: `O(n³)`. Space: `O(n²)`.

#### Optimized solution

Binary search on the length with verified rolling hashes.

```python
import random

def longest_duplicate(s):
    n, p = len(s), (1 << 61) - 1
    base = random.randrange(p)

    def repeated(L):
        """Start of the first window of length L that occurred before, or -1."""
        lead = pow(base, L - 1, p)
        h = 0
        for c in s[:L]:
            h = (h * base + ord(c)) % p
        starts = {h: [0]}
        for i in range(1, n - L + 1):
            h = ((h - ord(s[i - 1]) * lead) * base + ord(s[i + L - 1])) % p
            for j in starts.get(h, ()):
                if s[j:j + L] == s[i:i + L]:     # verify
                    return i
            starts.setdefault(h, []).append(i)
        return -1

    lo, hi, start = 0, n - 1, 0
    while lo < hi:
        mid = (lo + hi + 1) // 2
        i = repeated(mid)
        if i >= 0:
            lo, start = mid, i
        else:
            hi = mid - 1
    return s[start:start + lo]
```

Time: `O(n log n)` expected. Space: `O(n)`.

#### Why it works

**Monotone:** if `w` occurs at `i ≠ j`, then `w` without its last character occurs at `i` and `j`. So "some string of length `L` repeats" is true up to a maximum and false beyond it.

**Certain:** a window that occurred before has the same hash as its earlier copy, so its position is in the list and the comparison finds it: no repetition is missed. A false hit fails the comparison, and the search goes on. So every answer of `repeated` is right.

**Cost:** the first true repetition ends the test, so at most one successful comparison of `L` characters is made per length. By the pair bound, the expected number of false hits in a whole run is below `10⁻⁴`. That leaves `O(n)` per length and `O(log n)` lengths. `start` belongs to the last successful length, which is the final `lo`.

A [suffix array](https://sanoy24.github.io/dsa-academy-site/advanced-strings/index.md) with its LCP array solves the problem without any randomness.

### Longest chunked palindrome

- Level: interview
- Patterns: Greedy, Two pointers, String matching
- On the page: https://sanoy24.github.io/dsa-academy-site/string-hashing/#pr-string-hashing-chunked-palindrome

Split `text` into `k` non-empty chunks `c₁, c₂, …, cₖ` so that the sequence of chunks reads the same from both ends: `c₁ = cₖ`, `c₂ = cₖ₋₁`, and so on. Return the largest possible `k`.

#### Examples

```text
text = 'ghiabcdefhelloadamhelloabcdefghi'
=> 7

text = 'merchant'
=> 1

text = 'antaprezatepzapreanta'
=> 11
```

- (ghi)(abcdef)(hello)(adam)(hello)(abcdef)(ghi)

#### Constraints

- `1 ≤ len(text) ≤ 10⁵`
- lowercase letters

#### Hints

1. Cut equal pieces from both ends. If several lengths are possible, which one should you take?
2. Always the shortest. Try to prove it: what if an optimal solution starts with a longer chunk?
3. Let a left piece and a right piece grow by one character each. Their hashes can both be updated in `O(1)`: one appends at the end, the other at the front.

#### Brute force

Greedy with slices: the shortest equal prefix and suffix, again and again.

```python
def chunked_palindrome(text):
    count = 0
    while text:
        for L in range(1, len(text) // 2 + 1):
            if text[:L] == text[-L:]:
                count += 2
                text = text[L:-L]
                break
        else:
            return count + 1                # no equal ends: one chunk in the middle
    return count
```

Time: `O(n²)`. Space: `O(n)`.

#### Optimized solution

The same greedy, with two growing hashes and verification.

```python
import random

def chunked_palindrome(text):
    n, p = len(text), (1 << 61) - 1
    base = random.randrange(p)
    count = start = 0                       # start: where the current left chunk begins
    left = right = 0
    power = 1
    for i in range(n // 2):
        j = n - 1 - i
        left = (left * base + ord(text[i])) % p         # append at the end
        right = (ord(text[j]) * power + right) % p      # put in front
        power = power * base % p
        if left == right and text[start:i + 1] == text[j:n - start]:
            count += 2
            start = i + 1
            left, right, power = 0, 0, 1
    return count + 1 if 2 * start < n else count
```

Time: `O(n)` expected. Space: `O(n)` for the slices.

#### Why it works

**The shortest chunk is safe.** Let `a` be the shortest string that is both a proper prefix and a suffix of the text. An optimal solution with at least two chunks starts and ends with some `x`, at least as long as `a`. If `x ≠ a`, then `a` is a prefix of `x` (both are prefixes of the text) and a suffix of `x`.

Can the two copies of `a` inside `x` overlap? Then the overlap would be a suffix of the first copy and a prefix of the second, so it would be a shorter string that is both a prefix and a suffix of `a`, and hence of the text. That contradicts the choice of `a`. So `x = a y a` with `y` possibly empty, and replacing `x` by its parts at both ends gives **more** chunks. Hence an optimal solution starts with `a`. If the optimal solution were a single chunk although `a` exists, the same argument with `x` = the whole text gives a better one.

After removing `a` from both ends the same question remains for the middle: induction. ∎

**The hashes.** Appending is Horner's rule. Putting a character in front of a string of length `L` adds its code times `Bᴸ`, which is `power`. Every accepted verification compares a chunk that is then removed, so all of them together cost `O(n)`. Characters that remain after the loop form one middle chunk.

Next chapter: [KMP and the Z-Algorithm](https://sanoy24.github.io/dsa-academy-site/kmp-and-z/index.md)
