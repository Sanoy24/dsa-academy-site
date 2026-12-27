---
title: "Strings"
description: "Why strings are immutable, why += in a loop can be quadratic, and the counting and two-pointer techniques interviews use. 5 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/strings/
chapter: 15
part: "Data Structures"
label: Essential
prerequisites: ["arrays"]
updated: 2026-12-24
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Strings

Immutability, building strings efficiently and character encodings.

Chapter 15 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Describe a string as an array of characters, and predict the cost of indexing, slicing, comparison, hashing and search from that layout.
- Explain what immutability means for Python `str`, what it buys (safe sharing, hashing, dict keys) and what it costs (every "change" builds a new string).
- Prove that building a string by repeated concatenation is `Θ(n²)` in the worst case, build strings in `Θ(n)` with a list and `"".join`, and explain why CPython's `+=` is often fast anyway and why you must not rely on it.
- Distinguish characters, code points and bytes; encode and decode UTF-8 by hand; and explain why `len` counts code points, not bytes or visible characters.
- Apply the core string techniques: character counting with an array or `Counter`, two pointers from both ends, and building output as a list of parts.
- Explain how CPython stores `str` (1, 2 or 4 bytes per code point, chosen per string) and why that keeps indexing `O(1)`, and handle combining characters and normalization. [Advanced]

**Builds on:**

- [Arrays](https://sanoy24.github.io/dsa-academy-site/arrays/index.md): A string is an array of characters, so everything from Arrays carries over: `O(1)` indexing by the address formula, `O(k)` slicing, `O(n)` search by value, and in-place techniques such as reversal by swapping from both ends. The difference this chapter adds: Python strings cannot be modified in place.

## Introduction

A printed book is a long row of characters. You can open it at page 200 instantly, read any line, and compare two books word by word. What you cannot do is change a printed page. To fix a typo you print a new edition, and if you fix one typo at a time, reprinting the whole book after each one, the printer does a huge amount of work for a few small corrections.

A Python **string** behaves like that book. It is an array of characters, so reading position `i` is instant, but it is **immutable**: no operation changes it. `s.upper()`, `s.replace(…)` and `s + t` all print a new edition. That is a deliberate design choice with real benefits, and it has one famous trap: building a long string one piece at a time can reprint the whole string at every step.

Strings also hide a second question that arrays of numbers do not have: what is a "character"? The letter `é`, the euro sign `€` and an emoji each count as one character in Python, yet they take 2, 3 and 4 bytes when saved to a file. This chapter makes both the cost model and the character model precise, because interview string problems test both.

**Predict:** A loop runs `s = s + "x"` 10,000 times starting from an empty string, and suppose every `+` builds a brand-new string by copying both sides. Roughly how many characters are copied in total?

**Answer:** 50000000. About **50 million**. Step `k` builds a string of length `k`, so the total is `1 + 2 + … + 10,000 = 10,000 × 10,001 / 2 = 50,005,000`. That is `Θ(n²)` work to build a string of length `n`. A list of parts joined once copies each character once: 10,000 copies.

## What a string is

A **string** is a finite sequence of characters. Every mainstream language stores it as an **array**: the characters sit in one contiguous block, in order, so the costs from [Arrays](https://sanoy24.github.io/dsa-academy-site/arrays/index.md) apply directly. Reading `s[i]` is `O(1)`, the length is stored and `len(s)` is `O(1)`, and a slice `s[i:j]` copies `j − i` characters into a new string.

```text
array: [h, e, l, l, o]
s[1] -> index 1
s[-1] -> index 4
highlighted indexes: 1, 2, 3
```

The string `"hello"` as an array of five characters. The highlighted slice `s[1:4]` is `"ell"`: it starts at index 1 and stops *before* index 4, so it has `4 − 1 = 3` characters. Negative indices count from the end, as for lists.

Python has two string-like types, and keeping them apart prevents a whole class of bugs:

Both are immutable. `bytearray` is the mutable version of `bytes`. Converting between them is called **encoding** (`str` → `bytes`) and **decoding** (`bytes` → `str`), covered below.

| Type | A sequence of | Literal | Indexing gives | Use for |
| --- | --- | --- | --- | --- |
| `str` | Unicode code points (characters) | `"héllo"` | a `str` of length 1 | text |
| `bytes` | bytes, values 0–255 | `b"hello"` | an `int` 0–255 | files, network data, encoded text |

Python has no separate character type: a character is just a `str` of length 1. The built-ins `ord(c)` and `chr(n)` convert between a character and its number (its **code point**): `ord("a")` is 97 and `chr(97)` is `"a"`. Because the lowercase letters `a` to `z` have consecutive code points 97 to 122, `ord(c) − ord("a")` turns a letter into an index 0–25. That one expression powers most counting tricks in this chapter.

## Immutability: what it buys and what it costs

A Python `str` cannot be changed after it is created. `s[0] = "J"` raises `TypeError: 'str' object does not support item assignment`. Every method that seems to modify a string returns a new one and leaves the original alone:

```python
s = "hello"
t = s.upper()
print(s, t)          # hello HELLO   s is unchanged
s.replace("l", "L")  # returns "heLLo" ... and the result is thrown away
print(s)             # hello
s = s.replace("l", "L")
print(s)             # heLLo   the NAME s now refers to a new string
```

The last line is the point to understand. `s = s.replace(…)` does not modify the string; it builds a new string and **rebinds the name** `s` to it ([Memory and References](https://sanoy24.github.io/dsa-academy-site/memory-and-references/index.md)). Any other name that referred to the old string still sees `"hello"`.

### Why make strings immutable?

- **Hashing and dict keys.** A dict finds a key by its hash, computed from the characters. If a key could change after insertion, its hash would change and the dict could never find it again. Immutable strings can be hashed once; CPython stores the hash inside the string object, so later lookups do not recompute it.
- **Safe sharing.** Since nobody can change a string, many names, lists and dicts can share one string object without copying it and without any risk that one holder's change surprises another. Passing a string to a function never needs a defensive copy.
- **Cheap slices of the whole and reuse.** `s[:]` and `str(s)` can return `s` itself, and the interpreter may reuse one object for equal short strings (**interning**), because no one can observe the difference by mutation.

### What it costs

Every edit is a copy. Changing one character of an `n`-character string costs `Θ(n)`, because the whole new string must be built. When a problem needs many edits (reversing in place, swapping characters, building output piece by piece), convert to a **list of characters**, which is mutable, do the edits there in `O(1)` each, and convert back once with `"".join(chars)`:

```python
chars = list("hello")       # ['h', 'e', 'l', 'l', 'o']: O(n), once
chars[0] = "J"              # O(1)
chars[1], chars[4] = chars[4], chars[1]
print("".join(chars))       # Jolle   (o and e swapped)
```

> **Other languages**
>
> Java, C#, JavaScript and Go also make strings immutable, for the same reasons, and each offers a builder (`StringBuilder`, `strings.Builder`, an array plus `join`). C and C++ strings are mutable arrays of bytes. In an interview, say which model you are assuming when it matters, for example "in Python I will build a list of characters and join it".

## Building strings: why `+=` in a loop can be quadratic

Many problems build an output string piece by piece. The direct way is `result = result + piece` in a loop. Because strings are immutable, each `+` must allocate a new string of length `len(result) + len(piece)` and copy **both** parts into it.

**Claim:** building a string of `n` one-character pieces with `s = s + c` copies `Θ(n²)` characters when every concatenation builds a fresh string. **Proof:** the `k`-th concatenation produces a string of length `k`, copying `k` characters. The total is `1 + 2 + … + n = n(n + 1)/2`, which is `Θ(n²)` ([Math Foundations](https://sanoy24.github.io/dsa-academy-site/math-foundations/index.md)). With longer pieces it is no better: if the final length is `L` and there are `m` pieces of similar size, the copies sum to about `L × m / 2`. ∎

```text
1 + 2 + 3 + … + n = n(n + 1)/2 = Θ(n²)
```

Characters copied by `n` fresh concatenations of one character each.

### The linear way: collect the parts, join once

Append each piece to a **list** (`O(1)` amortized per append, [Dynamic Arrays](https://sanoy24.github.io/dsa-academy-site/dynamic-arrays/index.md)) and call `"".join(parts)` once at the end. `join` makes two passes: the first adds up the lengths of all the parts, the second allocates exactly one string of that total length and copies each part into place. Every character is copied once, so `join` is `Θ(L)` for a total length `L`, and the whole build is `Θ(L)`.

```python
def build_slow(n):
    s = ""
    for i in range(n):
        s = s + str(i % 10)       # may copy the whole string every time
    return s

def build_fast(n):
    parts = []
    for i in range(n):
        parts.append(str(i % 10)) # O(1) amortized
    return "".join(parts)         # one allocation, each character copied once

print(build_slow(12) == build_fast(12) == "012345678901")   # True
```

### Theory versus practice: CPython's `+=` trick

If you time `s += c` in CPython you will often find it fast. CPython has an optimization: when the string on the left has **no other reference** anywhere, nobody can observe a change, so the interpreter grows it in place (with `realloc`, which can often extend the block without moving it) instead of copying it. Measured on CPython 3.13, building a string of one-character pieces:

Doubling `n` doubles the linear rows and roughly quadruples the quadratic ones (the jump to 7.1 s also includes memory effects). The only difference between rows 2 and 3 is one extra name pointing at the old string.

| Method | `n = 10⁵` | `n = 2 × 10⁵` | `n = 4 × 10⁵` | Growth |
| --- | --- | --- | --- | --- |
| `parts.append(c)` + `"".join(parts)` | 0.005 s | 0.017 s | 0.035 s | linear |
| `s += c` (no other reference) | 0.015 s | 0.030 s | 0.062 s | linear (the trick applies) |
| `t = s; s = s + c` (a second reference) | 0.27 s | 1.10 s | 7.1 s | quadratic |
| `s = c + s` (prepend) | 0.27 s | 1.29 s | 4.4 s | quadratic |

The trick is an implementation detail: other Pythons (PyPy) do not promise it, it is defeated by any second reference (a list that holds the string, a debugger, a variable kept for logging), and it never helps when you **prepend**, because new characters at the front force every old character to move. Write `"".join` and you get linear time by design, not by luck. In an interview, say exactly this: "concatenation in a loop is quadratic in general, so I will collect the parts and join them."

> **Other builders that are linear**
>
> - `"".join(generator)` works too; `join` first turns the generator into a list, then joins it.
> - `io.StringIO` gives a writable text buffer: `buf.write(piece)` in a loop, then `buf.getvalue()`.
> - An f-string or `"{} {}".format(a, b)` builds one string from a fixed number of parts in one go.

## Operations and their costs

Every cost below follows from "an immutable array of characters". Let `n` = `len(s)`, `m` = `len(p)` for a second string or pattern, and `k` the length of a result.

Costs for Python `str`. All "modifying" methods return new strings.

| Operation | Cost | Why |
| --- | --- | --- |
| `s[i]`, `len(s)` | `O(1)` | address formula; the length is stored in the object |
| `s[i:j]` | `O(j − i)` | copies the characters into a new string |
| `s + t` | `O(n + m)` | a new string; both sides are copied |
| `s == t` | `O(1)` if the lengths differ, else up to `O(n)` | CPython compares lengths first, then characters until the first difference |
| `s < t` (lexicographic) | `O(min(n, m))` | compares character by character until they differ or one ends |
| `hash(s)` | `O(n)` the first time, then `O(1)` | the hash is computed from every character, then cached inside the object |
| `c in s`, `s.find(p)`, `s.count(p)` | `O(n × m)` worst for the naive method; much faster in practice | see the note below |
| `s.split()`, `s.replace(a, b)`, `s.lower()`, `s.strip()` | `O(n)` plus the size of the output | one scan; the result is new |
| `"".join(parts)` | `O(L)` | one allocation of the total length `L`, each part copied once |
| `sorted(s)` | `O(n log n)` | returns a **list** of characters, not a string |
| `s[::-1]` | `O(n)` | a reversed copy |

### Lexicographic order

`s < t` compares **lexicographically**, the dictionary order: find the first position where the strings differ and compare those two characters by code point; if one string runs out first, the shorter one is smaller. So `"apple" < "apricot"` (`p` < `r` at index 2), `"ab" < "abc"` (prefix), but also `"Z" < "a"` (code point 90 < 97) and `"10" < "9"` (`1` < `9`). The last two surprise people: string order is not alphabetical-ignoring-case and not numeric. Compare `s.lower()`, or convert to `int`, when that is what you mean.

### Substring search

The **naive** search tries every starting position `i` in the text and compares up to `m` characters there: `O(n × m)` in the worst case. The worst case is real: searching for `"aaab"` in `"aaaa…a"` matches three characters at every position before failing. Linear-time algorithms exist ([KMP and the Z-Algorithm](https://sanoy24.github.io/dsa-academy-site/kmp-and-z/index.md), [Rolling Hash and Rabin-Karp](https://sanoy24.github.io/dsa-academy-site/string-hashing/index.md)). CPython's `in` and `find` use a tuned hybrid that skips ahead on mismatches, and since Python 3.10 long patterns use the Two-Way algorithm, which is linear in the worst case. In interviews, treat `in` as fast but quote `O(n × m)` for any search you write by hand.

> **`split()` and `split(" ")` are different**
>
> `"a b  c".split()` gives `["a", "b", "c"]`: with no argument it splits on **runs** of whitespace and drops empty pieces. `"a b  c".split(" ")` gives `["a", "b", "", "c"]`: with an explicit separator, two spaces in a row produce an empty string between them. Use the no-argument form for "words".

## Core techniques: counting, two pointers and building parts

Most string interview problems are built from three moves. Recognising which one a problem needs is most of the work.

### 1. Count characters

Two strings are **anagrams** (the same letters, rearranged) exactly when every character occurs the same number of times in both. Counting is `O(n)`, against `O(n log n)` for sorting both strings and comparing. For lowercase English letters, a **26-slot array** indexed by `ord(c) − ord("a")` is the fastest map there is; for arbitrary characters, use a dict or `collections.Counter`. The counts use `O(σ)` space for an alphabet of `σ` characters, which is `O(1)` when the alphabet is fixed (26 letters, 128 ASCII codes).

```text
array: [1, 0, 0, 0, 1, 0, …, 1, 0, 1, 0, 0, 0, 0, 1]
a -> index 0
e -> index 4
l -> index 7
n -> index 9
s -> index 14
```

Letter counts for `"lanes"` in a 26-slot array (the middle letters are elided). Slot `ord(c) − ord("a")` holds the count of `c`. `"elans"` produces the same array, so the two are anagrams.

### 2. Two pointers from both ends

A **palindrome** reads the same forwards and backwards. Checking it means comparing `s[0]` with `s[n − 1]`, `s[1]` with `s[n − 2]`, and so on, which is the same pair of indices moving towards each other that reversed an array in [Arrays](https://sanoy24.github.io/dsa-academy-site/arrays/index.md). It runs in `O(n)` time and `O(1)` extra space, while `s == s[::-1]` is also `O(n)` but builds an `O(n)` copy. The two-pointer form wins when the problem adds rules, such as "ignore punctuation and case", because the pointers can skip characters without building a cleaned copy first.

### 3. Build output as a list of parts

Whenever the answer is a new string assembled in a loop (compressing runs, reversing words, encoding), append pieces to a list and join once. When the edits happen *inside* the string (swap, reverse a range), convert to `list(s)` first, edit in place, and join at the end.

> **Say the alphabet out loud**
>
> Before choosing a 26-slot array, ask or state the alphabet: "Are the inputs lowercase English letters only?" If the answer is "any Unicode", a dict is the safe choice, and the space bound becomes `O(
> umber of distinct characters)` rather than `O(1)`. Interviewers listen for this question.

## Characters, code points and bytes: Unicode and UTF-8

Computers store bytes, numbers from 0 to 255. Text needs an agreed mapping from characters to numbers and from numbers to bytes. Three words keep the layers apart:

| Term | Meaning | Example |
| --- | --- | --- |
| **Character** | an abstract unit of text | the letter e with an acute accent |
| **Code point** | the number Unicode assigns to a character, written `U+` and hex | `U+00E9` (decimal 233) |
| **Encoding** | a rule turning code points into bytes | UTF-8 turns `U+00E9` into the two bytes `C3 A9` |

**ASCII** (1963) assigned the numbers 0–127 to English letters, digits, punctuation and control codes: `A` is 65, `a` is 97, `0` is 48. It fits in 7 bits and has nothing for `é`, `€` or `漢`. **Unicode** assigns a code point to every character of every writing system, plus symbols and emoji, in the range `U+0000` to `U+10FFFF` (about 1.1 million slots). Its first 128 code points are ASCII, so `ord("a")` is 97 in both.

### UTF-8: a variable-length encoding

**UTF-8**, the encoding of almost every file and web page today, uses 1 to 4 bytes per code point. Small code points get short encodings:

Verified with `str.encode("utf-8")` in CPython 3.13. Every continuation byte starts with the bits `10`, so a reader can always tell where a character begins.

| Code point range | Bytes | Byte pattern (x = payload bit) | Example |
| --- | --- | --- | --- |
| `U+0000`–`U+007F` | 1 | `0xxxxxxx` | `A` → `41` |
| `U+0080`–`U+07FF` | 2 | `110xxxxx 10xxxxxx` | `é` → `C3 A9` |
| `U+0800`–`U+FFFF` | 3 | `1110xxxx 10xxxxxx 10xxxxxx` | `€` → `E2 82 AC` |
| `U+10000`–`U+10FFFF` | 4 | `11110xxx 10xxxxxx 10xxxxxx 10xxxxxx` | 😀 → `F0 9F 98 80` |

Three properties made UTF-8 win. It is **ASCII-compatible**: an ASCII file is already valid UTF-8, byte for byte. It is **self-synchronizing**: from any byte you can find the start of its character by skipping back over continuation bytes (`10xxxxxx`). And it never produces a zero byte except for `U+0000` itself, so old C code that ends strings at a zero byte keeps working.

The cost of variable length: in a UTF-8 **byte** buffer, the `i`-th character is not at byte `i`. Finding it means scanning from the start and counting character starts: `O(n)`, not `O(1)`. The address formula only works when every slot has the same size.

```python
word = "héllo"
data = word.encode("utf-8")      # str -> bytes
print(len(word), len(data))      # 5 6   five code points, six bytes
print(data)                      # b'h\xc3\xa9llo'
print(data.decode("utf-8"))      # héllo  bytes -> str
print(data[1])                   # 195   indexing bytes gives an int (0xC3)
```

**Decode at the edges.** Read bytes from a file or socket, decode them to `str` once, work with `str` inside the program, and encode once when writing out. `open(path, encoding="utf-8")` does both for you. Mixing `str` and `bytes` (`"a" + b"b"`) raises `TypeError` on purpose.

## Inside CPython: why indexing a str stays O(1)

*Advanced/Optional*

If Python stored `str` as UTF-8, `s[i]` would be `O(i)`. Instead (since Python 3.3, PEP 393) each string is stored with a **fixed width per code point, chosen for that string**: 1 byte if every code point is below 256, 2 bytes if every one is below 65,536, otherwise 4 bytes. Within one string every slot has the same size, so the address formula works and indexing is `O(1)`.

Measured on 64-bit CPython 3.13. The extra 40–60 bytes are the object header (length, hash, flags). One emoji makes the whole string four times larger.

| String (1,000 code points) | Largest code point | Bytes per code point | `sys.getsizeof` |
| --- | --- | --- | --- |
| `"a" * 1000` | `U+0061` | 1 | 1,041 |
| `"é" * 1000` | `U+00E9` | 1 (still below 256) | 1,057 |
| `"€" * 1000` | `U+20AC` | 2 | 2,058 |
| `"😀" * 1000` | `U+1F600` | 4 | 4,060 |
| `"a" * 999 + "😀"` | `U+1F600` | 4 for **every** character | 4,060 |

The trade: constant-time indexing in exchange for memory that depends on the widest character. Other languages chose differently. Go strings are UTF-8 bytes, and `s[i]` gives a **byte**; iterating with `for _, r := range s` decodes characters one by one. Java and JavaScript use UTF-16, two bytes per unit, so characters outside `U+FFFF` (most emoji) take **two** units and `"😀".length` is 2 in JavaScript.

### What the user sees is not always one code point

What a reader perceives as one character, a **grapheme cluster**, can be several code points. `é` can be the single code point `U+00E9`, or `e` followed by the **combining** acute accent `U+0301`. Both display identically, but they are different strings:

```python
import unicodedata
a = "\u00e9"               # é as one code point
b = "e\u0301"              # e + combining acute accent
print(len(a), len(b), a == b)                         # 1 2 False
print(unicodedata.normalize("NFC", b) == a)           # True
print(len("\U0001F44D\U0001F3FD"))                  # 2  thumbs up + skin tone
```

**Normalization** rewrites equivalent sequences into one canonical form: NFC composes (`e` + accent → `é`), NFD decomposes. Normalize user input before comparing or hashing it. A flag emoji is two "regional indicator" code points, and a thumbs-up with a skin tone is two code points as well. Interview problems almost always say "ASCII" or "lowercase English letters" precisely to avoid this; in production code that handles names or messages, it matters.

## Strengths, weaknesses, alternatives and real uses

| Strengths of immutable `str` | Weaknesses |
| --- | --- |
| `O(1)` indexing and length | Every edit builds a new string: `Θ(n)` per change |
| Hashable: usable as dict keys and set members | Loops of `+` can be `Θ(n²)` |
| Safe to share; no defensive copies | Slices copy; passing `s[1:]` down a recursion is `Θ(n²)` in total |
| Rich, fast C methods (`split`, `find`, `join`, `replace`) | Memory grows with the widest character in the string |

| If you need… | Use |
| --- | --- |
| many in-place edits to the characters | `list(s)`, edit, then `"".join(chars)` |
| to build a long string from pieces | a list of parts and `"".join`, or `io.StringIO` |
| mutable binary data | `bytearray` |
| fast prefix lookups over many words | a trie ([Tries](https://sanoy24.github.io/dsa-academy-site/tries/index.md)) |
| substring search in guaranteed linear time | KMP or the Z-algorithm ([KMP and the Z-Algorithm](https://sanoy24.github.io/dsa-academy-site/kmp-and-z/index.md)) |
| the longest substring with some property | a sliding window ([Sliding Window](https://sanoy24.github.io/dsa-academy-site/sliding-window/index.md)) |

**Real uses:** parsing (log lines, CSV, JSON, URLs), search engines and editors, DNA sequences (strings over the alphabet A, C, G, T), file paths, identifiers used as dict keys, and every protocol that sends text over a network as UTF-8 bytes.

## See it

*Interactive figure on the page: Reversal with two pointers. A Python `str` cannot change, so this works on a list of its characters, as `list(s)` would give.*

```text
array: [h, e, l, l, o]
lo -> index 0
hi -> index 4
```

Two pointers from both ends on `"hello"`: compare `s[lo]` with `s[hi]`, then move both inwards. Here `h ≠ o`, so it is not a palindrome.

```text
array: [h, C3, A9, l, l, o]
é -> index 1
highlighted indexes: 1, 2
```

The UTF-8 bytes of `"héllo"`: six bytes for five characters. `é` takes two bytes (`C3 A9`, highlighted), so the character at index 2 (`l`) starts at byte 3, not byte 2.

```text
array: [s, k, y,  , i, s,  , b, l, u, e]
highlighted indexes: 7, 8, 9, 10
```

Reversing the words of `"sky is blue"` in a list of characters (worked example 4): reverse the whole list, then reverse each word back. The last word, highlighted, must end up first.

## The code

### Listing 1: Counting the copies: repeated concatenation versus join

```python
def concat_copies(pieces):
    """Characters copied if every s = s + piece builds a fresh string."""
    copied = 0
    length = 0
    for p in pieces:
        length += len(p)
        copied += length          # the new string is copied in full
    return copied

def join_copies(pieces):
    """Characters copied by one "".join(pieces)."""
    return sum(len(p) for p in pieces)

def build(pieces):
    parts = []
    for p in pieces:
        parts.append(p)           # O(1) amortized: only a reference is stored
    return "".join(parts)         # one allocation, each character copied once

pieces = ["x"] * 1000
print(concat_copies(pieces))      # 500500  = 1000 * 1001 / 2
print(join_copies(pieces))        # 1000
print(build(["ab", "c", "de"]))   # abcde
```

- Lines 1–8: A model of the cost, not a real builder. After adding piece `k` the string has length `L_k`, and a fresh concatenation copies all `L_k` characters. The sum of `L_1 + L_2 + … + L_m` is the total work. For `n` one-character pieces it is `n(n + 1)/2`.
- Lines 10–12: `join` copies each character exactly once, so its cost is the total length. (It also reads each piece's length once in a first pass, which is `O(m)` for `m` pieces.)
- Lines 14–18: The real builder. Appending to a list stores only a reference to each piece, never copying characters, and the single `join` at the end does all the copying. Total `Θ(L + m)`.
- Lines 20–23: For 1,000 single characters: 500,500 copies against 1,000. At `10⁵` pieces the ratio is 50,000 to one.

### Listing 2: Counting characters and two pointers

```python
def is_anagram(s, t):
    """True if t is a rearrangement of s. Lowercase a-z only."""
    if len(s) != len(t):
        return False
    counts = [0] * 26
    for c in s:
        counts[ord(c) - ord("a")] += 1
    for c in t:
        i = ord(c) - ord("a")
        counts[i] -= 1
        if counts[i] < 0:          # t has more of c than s
            return False
    return True

def is_palindrome(s):
    """True if s reads the same both ways, ignoring case and non-alphanumerics."""
    lo, hi = 0, len(s) - 1
    while lo < hi:
        if not s[lo].isalnum():
            lo += 1
        elif not s[hi].isalnum():
            hi -= 1
        elif s[lo].lower() != s[hi].lower():
            return False
        else:
            lo += 1
            hi -= 1
    return True

print(is_anagram("lanes", "elans"), is_anagram("rat", "car"))    # True False
print(is_palindrome("A man, a plan, a canal: Panama"))           # True
print(is_palindrome("race a car"))                               # False
```

- Lines 3–4: Different lengths can never be anagrams. Checking first is `O(1)` and makes the later loop's early exit correct: with equal lengths, if no count goes negative, every count ends at exactly zero.
- Lines 5–7: A 26-slot array: slot `ord(c) − ord("a")` counts letter `c`. This is `O(1)` space because the alphabet is fixed. For arbitrary characters, use `collections.Counter(s) == Counter(t)` instead.
- Lines 8–13: Subtract `t`'s letters. A count below zero means `t` uses some letter more often than `s` does. **Why no final check is needed:** both strings have length `n`, so the counts start summing to `n` and end summing to `0`. If none is negative and they sum to zero, all are zero.
- Lines 15–18: Two indices from both ends, as in array reversal. The loop stops when they meet: a middle character, if any, is equal to itself.
- Lines 19–22: Skip characters that do not count, one pointer at a time. Each branch moves at least one pointer, so the loop runs at most `n` times in total.
- Lines 23–27: Compare case-insensitively. A mismatch proves it is not a palindrome; a match means this pair is fine and both pointers move in.

### Listing 3: UTF-8 encoding by hand

```python
def utf8_encode(cp):
    """Bytes (as ints) of code point cp in UTF-8. Uses only // and %."""
    if cp < 0x80:                                   # 1 byte: 0xxxxxxx
        return [cp]
    if cp < 0x800:                                  # 2 bytes: 110xxxxx 10xxxxxx
        return [0xC0 + cp // 64, 0x80 + cp % 64]
    if cp < 0x10000:                                # 3 bytes
        return [0xE0 + cp // 4096,
                0x80 + cp // 64 % 64,
                0x80 + cp % 64]
    return [0xF0 + cp // 262144,                    # 4 bytes
            0x80 + cp // 4096 % 64,
            0x80 + cp // 64 % 64,
            0x80 + cp % 64]

def utf8_length(s):
    """How many bytes s takes in UTF-8, without encoding it."""
    total = 0
    for c in s:
        cp = ord(c)
        total += 1 if cp < 0x80 else 2 if cp < 0x800 else 3 if cp < 0x10000 else 4
    return total

for ch in ["A", "é", "€", "😀"]:
    mine = bytes(utf8_encode(ord(ch)))
    print(ch, mine.hex(" "), mine == ch.encode("utf-8"))
# A 41 True
# é c3 a9 True
# € e2 82 ac True
# 😀 f0 9f 98 80 True
print(utf8_length("héllo"))   # 6
```

- Lines 3–4: ASCII code points (below 128) are their own single byte. This is why ASCII text is already valid UTF-8.
- Lines 5–6: Two bytes carry 5 + 6 = 11 payload bits. `cp % 64` is the low 6 bits (64 = 2⁶) and `cp // 64` the rest. The markers are added as numbers: `0xC0` is `11000000` and `0x80` is `10000000`.
- Lines 7–10: Three bytes carry 4 + 6 + 6 = 16 bits: divide by `64² = 4096` for the top part, take `cp // 64 % 64` for the middle 6 bits, `cp % 64` for the low 6. (Code points `U+D800`–`U+DFFF` are reserved "surrogates" and are never encoded; this sketch does not check for them.)
- Lines 11–14: Four bytes: 3 + 6 + 6 + 6 = 21 bits, enough for `U+10FFFF`. `262,144 = 64³`.
- Lines 16–22: The byte length depends only on each code point's range, so it can be computed in one `O(n)` pass without building the bytes. Useful when a database column or a message has a byte limit.

## What it costs

| Operation | Best | Worst | Space | Why |
| --- | --- | --- | --- | --- |
| `s[i]`, `len(s)` | – | `O(1)` | `O(1)` | CPython stores a fixed width per code point within each string, so the address formula applies; the length is a stored field. |
| Slice `s[i:j]` | – | `O(j − i)` | `O(j − i)` | A new string; each character in the range is copied. |
| Concatenate `s + t` | – | `O(n + m)` | `O(n + m)` | Immutability forces a new string holding copies of both. |
| Build from `m` pieces with `+` in a loop | `O(L)` when CPython's in-place trick applies | `Θ(L × m)`; `Θ(n²)` for `n` single characters | `O(L)` | Each fresh concatenation copies the whole string so far: `1 + 2 + … + n`. The trick needs the string to have no other reference and never helps a prepend. |
| Build with a list and `"".join` | – | `O(L + m)` | `O(L + m)` | Appends store references only; `join` sums the lengths, allocates once and copies each character once. |
| `s == t` | `O(1)` (lengths differ) | `O(n)` | `O(1)` | Lengths are compared first, then characters until the first difference. Equal strings are fully scanned. |
| Lexicographic `s < t` | – | `O(min(n, m))` | `O(1)` | Stops at the first differing position or at the end of the shorter string. |
| `hash(s)` | `O(1)` (cached) | `O(n)` first time | `O(1)` | Computed from every character once, then stored in the immutable object. |
| Naive substring search | `O(n)` | `O(n × m)` | `O(1)` | Up to `m` comparisons at each of `n − m + 1` starting positions; `"aaab"` in `"aaa…a"` hits the worst case. CPython's built-in search is much faster in practice. |
| Anagram check by counting | – | `O(n)` | `O(σ)` | One pass over each string; `σ` is the alphabet size (26 for lowercase letters, so `O(1)`). |
| Palindrome check, two pointers | – | `O(n)` | `O(1)` | Each step moves at least one pointer inwards; at most `n` steps. |
| Encode or decode UTF-8 | – | `O(n)` | `O(n)` | Each code point becomes 1–4 bytes (or back) independently. |

`n` and `m` are string lengths in code points, `L` is the length of a built string, `m` (in the building rows) the number of pieces. Space is the extra space of the result or working storage; the inputs themselves are not counted.

## Worked examples

### Tracing the cost of building a string

Build `"abcd"` from the pieces `"a"`, `"b"`, `"c"`, `"d"` with `s = s + piece`, assuming each `+` builds a fresh string. Count the characters copied, then do the same with a list and `join`.

**Step 1.** **s = "" + "a"** → `"a"`. A new string of length 1: 1 character copied. Running total 1.

```text
array: [a]
```

**Step 2.** **s = "a" + "b"** → `"ab"`. The old `"a"` is copied into a new block of length 2, then `b`: 2 copied. Total 3. The old string `"a"` is now garbage.

```text
array: [a, b]
highlighted indexes: 0
```

**Step 3.** **s = "ab" + "c"** → 3 copied, total 6. **s = "abc" + "d"** → 4 copied, total 10.

```text
array: [a, b, c, d]
highlighted indexes: 0, 1, 2
```

**Step 4.** **Pattern.** The totals are `1, 3, 6, 10`: the triangular numbers `k(k + 1)/2`. For `n` pieces the total is `n(n + 1)/2 = Θ(n²)`. The highlighted cells are the re-copied old characters, which is the waste.

**Step 5.** **With a list.** `parts.append` four times stores four references; no characters move. `"".join(parts)` adds up the lengths (`4`), allocates one string of length 4 and copies each character once: 4 copies in total, `Θ(n)`.

**Takeaway:** Repeated concatenation re-copies everything built so far, so its cost is a triangular number. Join copies each character once. Choose the method whose cost does not depend on luck.

### Valid anagram with a 26-slot count array

Decide whether `t = "silent"` is an anagram of `s = "listen"` using the count array from listing 2. Then check `s = "aab"`, `t = "abb"`. Explain why the counting method is `O(n)` while sorting is `O(n log n)`, and when sorting is still a reasonable choice.

**Step 1.** **Lengths.** Both have length 6, so continue. If they differed, the answer is immediately `False`.

**Step 2.** **Count `s = "listen"`.** Each letter appears once: `l`, `i`, `s`, `t`, `e`, `n` each have count 1; the other 20 slots are 0.

```text
array: [e:1, i:1, l:1, n:1, s:1, t:1]
```

**Step 3.** **Subtract `t = "silent"`.** `s` → 0, `i` → 0, `l` → 0, `e` → 0, `n` → 0, `t` → 0. No count went below zero, and the lengths are equal, so every count is zero: anagrams.

```text
array: [e:0, i:0, l:0, n:0, s:0, t:0]
```

**Step 4.** **Second pair, `"aab"` and `"abb"`.** Counts after `s`: `a:2, b:1`. Subtracting `t`: `a` → 1, `b` → 0, `b` → −1. Negative: `t` has more `b`s than `s`, return `False` without reading further.

```text
array: [a:1, b:-1]
highlighted indexes: 1
```

**Step 5.** **Cost.** Two passes of `n` steps, each an `O(1)` array update: `O(n)` time, 26 slots: `O(1)` space. Sorting both (`sorted(s) == sorted(t)`) is `O(n log n)` and builds two lists of `n` characters. Sorting is still fine when `n` is small or the alphabet is huge and unknown, and it is the easiest correct answer to state first; then improve.

**Takeaway:** Anagram, permutation and "same multiset of characters" questions are counting questions. Fixed small alphabet: an array. Unknown alphabet: a dict or `Counter`.

### Valid palindrome, ignoring case and punctuation

Trace `is_palindrome("No 'x' in Nixon")` from listing 2, and prove that skipping characters inside the loop gives the same answer as cleaning the string first and comparing it with its reverse.

**Step 1.** **Start.** `lo = 0` (`N`), `hi = 14` (`n`). Both are letters; `n == n` after lowercasing. Move both: `lo = 1`, `hi = 13`.

```text
array: [N, o, ␣, ', x, ', ␣, i, n, ␣, N, i, x, o, n]
lo -> index 0
hi -> index 14
```

**Step 2.** **`o` vs `o`:** match, `lo = 2`, `hi = 12`. `s[2]` is a space: skip, `lo = 3`. `s[3]` is a quote: skip, `lo = 4`. Now `x` vs `x` (at 12): match, `lo = 5`, `hi = 11`.

```text
array: [N, o, ␣, ', x, ', ␣, i, n, ␣, N, i, x, o, n]
lo -> index 4
hi -> index 12
highlighted indexes: 2, 3
```

**Step 3.** **Skip** the quote at 5 and the space at 6: `lo = 7` (`i`). Compare with `hi = 11` (`i`): match, `lo = 8`, `hi = 10`. `n` vs `N`: match after lowercasing, `lo = 9`, `hi = 9`. The pointers meet: return `True`.

```text
array: [N, o, ␣, ', x, ', ␣, i, n, ␣, N, i, x, o, n]
lo -> index 9
hi -> index 9
```

**Step 4.** **Why it equals the cleaned version.** Let `c` be the cleaned, lowercased string of alphanumerics, of length `k`. **Invariant:** at the top of the loop, the alphanumerics strictly left of `lo` are `c[0..p − 1]` and those strictly right of `hi` are `c[k − p..k − 1]` for some `p`, and each pair `c[j], c[k − 1 − j]` for `j < p` has been compared equal. Skipping a non-alphanumeric does not change `p`. A comparison extends `p` by one. So the loop compares exactly the pairs that `c == c[::-1]` compares, stopping early at the first mismatch. ∎

**Step 5.** **Cost.** Every iteration moves `lo` right or `hi` left (or both), and they start `n − 1` apart, so there are at most `n` iterations: `O(n)` time, `O(1)` space. The cleaning version is also `O(n)` time but `O(n)` space for the copy and its reverse.

**Takeaway:** Two pointers can apply a filter on the fly. The proof is an invariant that relates the pointers to the filtered string you did not build.

### Reverse the words of a sentence

Given `"  the sky  is blue "`, return `"blue is sky the"`: words in reverse order, separated by single spaces, no leading or trailing spaces. First solve it with built-ins, then solve it on a **list of characters** with `O(1)` extra space beyond the list, as a C or C++ interview would demand.

**Step 1.** **With built-ins.** `" ".join(reversed(s.split()))`. `split()` with no argument splits on runs of whitespace and drops empty pieces, which handles the extra spaces; `reversed` gives the words backwards; `join` builds the answer once. `O(n)` time, `O(n)` space. In Python this is the answer to give first.

**Step 2.** **In place: the idea.** It is the rotation trick from [Arrays](https://sanoy24.github.io/dsa-academy-site/arrays/index.md). Reverse the **whole** character list: the words come out in the right order, but each word is spelled backwards. Then reverse **each word** back.

**Step 3.** **Normalise spaces first** with a read/write pass: copy characters down, writing a single space only between words. `"  the sky  is blue "` becomes `"the sky is blue"` (length 15) in the first 15 slots; delete the tail.

```text
array: [t, h, e, ␣, s, k, y, ␣, i, s, ␣, b, l, u, e]
```

**Step 4.** **Reverse everything:** `"eulb si yks eht"`. The word order is now right.

```text
array: [e, u, l, b, ␣, s, i, ␣, y, k, s, ␣, e, h, t]
highlighted indexes: 0, 1, 2, 3
```

**Step 5.** **Reverse each word** (scan for runs of non-spaces): `eulb` → `blue`, `si` → `is`, `yks` → `sky`, `eht` → `the`. Result `"blue is sky the"`.

```text
array: [b, l, u, e, ␣, i, s, ␣, s, k, y, ␣, t, h, e]
```

**Step 6.** **Why it is correct.** Write the sentence as `w_1 ␣ w_2 ␣ … ␣ w_k`. Reversal of a concatenation reverses the order and each part: `rev(w_1 ␣ … ␣ w_k) = rev(w_k) ␣ … ␣ rev(w_1)`. Reversing each `rev(w_i)` gives `w_i`, so the result is `w_k ␣ … ␣ w_1`. **Cost:** the space pass, the full reversal and the per-word reversals each touch every character a constant number of times: `O(n)` time, `O(1)` extra.

**Takeaway:** Word-order problems are block-swap problems: reverse the whole, then reverse each block. In Python, `split` and `join` are the clear first answer; know the in-place version for the follow-up.

## Mistakes and edge cases

### Concatenating in a loop

`result += piece` in a loop is `Θ(n²)` in general and only sometimes rescued by CPython. Prepending (`result = piece + result`) is always quadratic. Collect parts in a list and `"".join` them.

### Calling a method and dropping the result

`s.strip()`, `s.replace(…)` and `s.lower()` return new strings. Writing `s.lower()` on its own line does nothing. Assign it: `s = s.lower()`.

### Trying to assign to a character

`s[i] = "x"` raises `TypeError`. Build `s[:i] + "x" + s[i + 1:]` for one change (`O(n)`), or convert to `list(s)` when you need many.

### "`len(s)` is the number of bytes" or "the number of visible characters"

`len` counts code points. `len("héllo")` is 5, but its UTF-8 encoding is 6 bytes; `len("e\u0301")` is 2 though it displays as one `é`. Use `len(s.encode("utf-8"))` for bytes, and normalize before comparing user text.

### "String comparison is alphabetical"

It compares code points: `"Z" < "a"` and `"10" < "9"` are both `True`. Lowercase first for case-insensitive order (`sorted(words, key=str.lower)`); convert to `int` for numeric order.

### Comparing strings with `is`

`is` tests whether two names refer to the same object. Interning makes `"abc" is "abc"` often `True` for short literals, and false for equal strings built at run time, such as `"".join(["a", "b"]) is "ab"`. Always compare text with `==`.

### Empty strings, single characters, spaces and case

Test `""`, a single character, a string of only spaces or punctuation, mixed case and repeated characters. `split(" ")` produces empty strings for repeated spaces; `split()` does not. `"".join([])` is `""`, not an error.

### Slicing in a loop or a recursion

Passing `s[1:]` to a recursive call copies `n − 1` characters at each level: `Θ(n²)` in total, as with lists. Pass an index instead.

### Assuming the alphabet

A 26-slot array silently breaks on uppercase, digits or Unicode (`ord("Z") − ord("a")` is −7, which Python accepts as a negative index and silently counts in the slot for `t`; `"A"` gives −32 and raises `IndexError`). State the assumption or ask; use a `Counter` when the alphabet is open.

## Summary

- A **string** is an array of characters: `s[i]` and `len(s)` are `O(1)`, a slice copies its characters, search by content is a scan.
- Python `str` is **immutable**. Methods return new strings; `s = s.method()` rebinds the name. Immutability makes strings hashable (dict keys) and safe to share.
- **Building** with `s = s + piece` in a loop copies `1 + 2 + … + n = Θ(n²)` characters in general. Use a list of parts and `"".join` once: `Θ(L)`. CPython's in-place `+=` trick is luck, not a guarantee, and never helps prepending.
- For many in-place edits: `chars = list(s)`, edit, `"".join(chars)`.
- Comparison is **lexicographic by code point**: `"Z" < "a"`, `"10" < "9"`. Equality checks lengths first.
- **Three techniques:** count characters (26-slot array or `Counter`), two pointers from both ends, build output as parts.
- **Character → code point → bytes.** Unicode numbers characters up to `U+10FFFF`; UTF-8 encodes them in 1–4 bytes, ASCII-compatible. `len` counts code points. Decode at input, encode at output.
- CPython stores 1, 2 or 4 bytes per code point, chosen per string, so indexing stays `O(1)`; one emoji widens the whole string. [Advanced]
- Visible characters can be several code points (combining accents, flags); **normalize** (NFC) before comparing user text. [Advanced]

### Templates

#### Build a string in linear time

```python
parts = []
for item in items:
    parts.append(piece_for(item))
result = "".join(parts)
```

#### Count lowercase letters

```python
counts = [0] * 26
for c in s:
    counts[ord(c) - ord("a")] += 1
# any alphabet: from collections import Counter; counts = Counter(s)
```

#### Two pointers from both ends

```python
lo, hi = 0, len(s) - 1
while lo < hi:
    if skip(s[lo]):   lo += 1
    elif skip(s[hi]): hi -= 1
    elif s[lo] != s[hi]: return False
    else: lo += 1; hi -= 1
return True
```

#### Edit characters in place

```python
chars = list(s)
chars[i], chars[j] = chars[j], chars[i]
s = "".join(chars)
```

## Practice problems

### Caesar shift

- Level: beginner
- Patterns: Math / number theory
- On the page: https://sanoy24.github.io/dsa-academy-site/strings/#pr-strings-caesar-shift

Shift every lowercase letter of `s` forward by `k` positions in the alphabet, wrapping from `z` back to `a`. Leave every other character unchanged. Return the new string.

#### Examples

```text
s = "abc xyz", k = 3
=> "def abc"

s = "hello, world!", k = 13
=> "uryyb, jbeyq!"

s = "a", k = 52
=> "a"
```

- Shifting by 26 (or any multiple) returns to the same letter.

#### Constraints

- `0 ≤ n ≤ 10⁵`
- `0 ≤ k ≤ 10⁹`

#### Hints

1. Turn a letter into a number 0–25, shift the number, and turn it back.
2. `ord(c) − ord("a")` gives the number; `chr(ord("a") + x)` turns it back. How do you wrap past 25?
3. Use `% 26`. Build the output in a list and join it, so the whole thing is `O(n)`.

#### Brute force

Shift each letter one step at a time, k times, building the result with +=.

```python
def caesar(s, k):
    out = ""
    for c in s:
        if "a" <= c <= "z":
            for _ in range(k % 26):
                c = "a" if c == "z" else chr(ord(c) + 1)
        out += c
    return out
```

Time: `O(n × 26)` for the steps, plus up to `Θ(n²)` for the concatenation in general. Space: `O(n)`.

#### Optimized solution

Map each letter to 0–25, add k modulo 26, map back; collect characters in a list and join once.

```python
def caesar(s, k):
    out = []
    for c in s:
        if "a" <= c <= "z":
            x = (ord(c) - ord("a") + k) % 26
            out.append(chr(ord("a") + x))
        else:
            out.append(c)
    return "".join(out)
```

Time: `O(n)`. Space: `O(n)` for the output.

#### Why it works

The letters `a`–`z` have consecutive code points, so `ord(c) − ord("a")` is the letter's position `x ∈ [0, 25]`. Shifting forward by `k` with wrap-around is addition modulo 26: `(x + k) mod 26` is again in `[0, 25]`, and `chr(ord("a") + …)` turns it back into a letter. Non-letters fail the range test and are copied as they are. Each character costs `O(1)`, and `join` copies the output once: `O(n)`.

`"a" <= c <= "z"` compares code points, which is exactly the right test here. A huge `k` costs nothing extra, because the modulo reduces it.

### First unique character

- Level: easy
- Patterns: Hash map counting / lookup
- On the page: https://sanoy24.github.io/dsa-academy-site/strings/#pr-strings-first-unique

Return the index of the first character in `s` that appears exactly once. If there is none, return −1.

#### Examples

```text
s = "leetcode"
=> 0

s = "loveleetcode"
=> 2

s = "aabb"
=> -1
```

- `l` appears once.
- `l` and `o` repeat; `v` at index 2 is the first that does not.

#### Constraints

- `0 ≤ n ≤ 10⁵`
- `s` contains lowercase English letters

#### Hints

1. For each position, you could count how often its character appears. What does that cost?
2. Count every character once, up front.
3. Two passes: count, then scan from the left for the first character whose count is 1.

#### Brute force

For each index, count its character with s.count (a full scan).

```python
def first_unique(s):
    for i, c in enumerate(s):
        if s.count(c) == 1:
            return i
    return -1
```

Time: `O(n²)`. Space: `O(1)`.

#### Optimized solution

Count all characters in one pass, then return the first index whose character has count 1.

```python
def first_unique(s):
    counts = [0] * 26
    for c in s:
        counts[ord(c) - ord("a")] += 1
    for i, c in enumerate(s):
        if counts[ord(c) - ord("a")] == 1:
            return i
    return -1
```

Time: `O(n)`. Space: `O(1)` (26 counters).

#### Why it works

After the first pass, `counts[c]` is the number of occurrences of `c` in the whole string. The second pass visits indices in increasing order and returns the first whose character has count exactly 1, which is by definition the first unique character. If none has count 1, it returns −1. Two passes of `n` `O(1)` steps: `O(n)`. The brute force is correct too, but `s.count` scans the whole string for each of up to `n` positions.

### Run-length compression

- Level: medium
- Patterns: Two pointers
- On the page: https://sanoy24.github.io/dsa-academy-site/strings/#pr-strings-compress-runs

Compress `s` by replacing each maximal run of a repeated character with the character followed by the run length: `"aaabccdddd"` becomes `"a3b1c2d4"`. If the compressed string is not **shorter** than `s`, return `s` unchanged.

#### Examples

```text
s = "aaabccdddd"
=> "a3b1c2d4"

s = "abc"
=> "abc"

s = "aaaaaaaaaaaa"
=> "a12"
```

- `"a1b1c1"` is longer.
- Run lengths can have several digits.

#### Constraints

- `0 ≤ n ≤ 10⁵`
- `s` contains letters only

#### Hints

1. A run starts at index `i`. How do you find where it ends?
2. Move a second index `j` forward while `s[j] == s[i]`. The run length is `j − i`.
3. Append the character and `str(j − i)` to a list, set `i = j`, repeat. Join once at the end, then compare lengths.

#### Brute force

Same scan, but build the output with += and count each run by re-scanning from its start.

```python
def compress(s):
    out = ""
    i = 0
    while i < len(s):
        run = 1
        while i + run < len(s) and s[i + run] == s[i]:
            run += 1
        out += s[i] + str(run)
        i += run
    return out if len(out) < len(s) else s
```

Time: `O(n)` scanning, but up to `Θ(n²)` for the concatenation in general. Space: `O(n)`.

#### Optimized solution

Two indices mark each run; parts go into a list joined once.

```python
def compress(s):
    parts = []
    i = 0
    while i < len(s):
        j = i
        while j < len(s) and s[j] == s[i]:
            j += 1
        parts.append(s[i])
        parts.append(str(j - i))
        i = j
    out = "".join(parts)
    return out if len(out) < len(s) else s
```

Time: `O(n)`. Space: `O(n)`.

#### Why it works

**Each run is found exactly once.** Invariant at the top of the outer loop: `parts` encodes `s[0:i]` and `i` is the start of a run (or `len(s)`). The inner loop advances `j` to the first index whose character differs from `s[i]`, so `s[i:j]` is a maximal run; it is encoded and `i = j` restores the invariant. **Cost:** `j` only increases, from 0 to `n` in total, and `i` jumps to `j`, so the two loops together do `O(n)` steps. The output has at most `2n` characters plus digits, joined once.

**Edge cases:** the empty string gives `""` (not shorter than itself, so `s` is returned, also `""`); a run of 12 writes `"12"`, two digits, which `str(j − i)` handles automatically.

### Longest palindromic substring

- Level: hard
- Patterns: Two pointers
- On the page: https://sanoy24.github.io/dsa-academy-site/strings/#pr-strings-longest-palindrome

Return the longest substring of `s` that is a palindrome. If several have the maximum length, return the one that starts first.

#### Examples

```text
s = "babad"
=> "bab"

s = "cbbd"
=> "bb"

s = "a"
=> "a"
```

- `"aba"` is also length 3 but starts later.

#### Constraints

- `1 ≤ n ≤ 1000`

#### Hints

1. Checking every substring is `O(n²)` substrings × `O(n)` per check. Can you avoid re-checking?
2. Every palindrome has a centre. If you know the centre, how do you find the longest palindrome around it?
3. Expand two pointers outwards from each centre while the characters match. There are `2n − 1` centres: each character, and each gap between two characters (for even lengths).

#### Brute force

Try every substring from longest to shortest; return the first palindrome.

```python
def longest_palindrome(s):
    n = len(s)
    for length in range(n, 0, -1):
        for i in range(n - length + 1):
            sub = s[i:i + length]
            if sub == sub[::-1]:
                return sub
    return ""
```

Time: `O(n³)`. Space: `O(n)`.

#### Optimized solution

Expand around each of the 2n − 1 centres; keep the longest (earliest on ties).

```python
def longest_palindrome(s):
    best_lo, best_hi = 0, 0                # s[best_lo:best_hi]
    for centre in range(2 * len(s) - 1):
        lo = centre // 2
        hi = lo + centre % 2               # odd centre: lo == hi; even: hi = lo + 1
        while lo >= 0 and hi < len(s) and s[lo] == s[hi]:
            lo -= 1
            hi += 1
        # the palindrome is s[lo + 1 : hi]
        if hi - lo - 1 > best_hi - best_lo:
            best_lo, best_hi = lo + 1, hi
    return s[best_lo:best_hi]
```

Time: `O(n²)`. Space: `O(1)` (plus the answer).

#### Why it works

**Every palindrome is found.** A palindrome `s[a:b]` is symmetric about its centre: a character (odd length) or the gap between two characters (even length). The expansion from that centre compares exactly the pairs `s[a + t], s[b − 1 − t]` from the inside out; all of them match, so the expansion reaches at least `s[a:b]`. Hence the longest palindrome around each centre is found, and the maximum over all centres is the overall longest.

**Ties.** Centres are visited left to right and the update uses a strict `>`, so a later palindrome of equal length never replaces an earlier one. Two palindromes of equal maximal length have their centres in the same order as their start positions, so the earliest start wins.

**Cost.** `2n − 1` centres, each expanding at most `n/2` steps: `O(n²)` time, `O(1)` extra space. The brute force does `O(n²)` substrings with an `O(n)` copy and check each: `O(n³)`. A linear-time method exists (Manacher's algorithm, [Advanced Strings](https://sanoy24.github.io/dsa-academy-site/advanced-strings/index.md)); a DP table also gives `O(n²)` but with `O(n²)` space ([String DP](https://sanoy24.github.io/dsa-academy-site/string-dp/index.md)).

### Group anagrams

- Level: interview
- Patterns: Hash map counting / lookup, Sort first
- On the page: https://sanoy24.github.io/dsa-academy-site/strings/#pr-strings-group-anagrams

Given a list of lowercase words, group the words that are anagrams of each other. Return the groups in order of each group's first appearance, with the words of each group in input order.

#### Examples

```text
words = ["eat", "tea", "tan", "ate", "nat", "bat"]
=> [["eat", "tea", "ate"], ["tan", "nat"], ["bat"]]

words = [""]
=> [[""]]

words = ["a"]
=> [["a"]]
```

#### Constraints

- Between 1 and 10⁴ words
- each word has length `0 ≤ k ≤ 100`
- lowercase English letters

#### Hints

1. Comparing every pair of words with an anagram check works. How many pairs are there?
2. Can you compute, from a word alone, a **key** that is the same for all its anagrams and different for everything else?
3. Two candidate keys: the sorted letters (`"".join(sorted(w))`) or the tuple of 26 counts. Use the key in a dict that maps key → list of words.

#### Brute force

For each word, compare it with the first word of every existing group using a sorted comparison.

```python
def group_anagrams(words):
    groups = []
    for w in words:
        for g in groups:
            if sorted(g[0]) == sorted(w):
                g.append(w)
                break
        else:
            groups.append([w])
    return groups
```

Time: `O(N × G × k log k)` for `N` words in `G` groups; `O(N² k log k)` worst. Space: `O(Nk)`.

#### Optimized solution

Canonical key per word (the tuple of 26 letter counts) in a dict; dicts keep insertion order.

```python
def group_anagrams(words):
    groups = {}
    for w in words:
        counts = [0] * 26
        for c in w:
            counts[ord(c) - ord("a")] += 1
        key = tuple(counts)            # lists are not hashable; tuples are
        groups.setdefault(key, []).append(w)
    return list(groups.values())
```

Time: `O(N × k)` (plus `O(26)` per word for the key). Space: `O(N × k)`.

#### Why it works

**The key is canonical.** Two words are anagrams exactly when every letter has the same count in both, which is exactly when their count tuples are equal. So equal keys mean same group, and different keys mean different groups: the dict partitions the words correctly.

**Order.** Python dicts preserve insertion order, so groups appear in order of their first word, and `append` keeps each group in input order.

**Cost.** Each word of length `k` costs `O(k)` to count and `O(26)` to build and hash the key, then one `O(1)` average dict operation: `O(N(k + 26))` in total. Using `"".join(sorted(w))` as the key is also correct and is `O(N × k log k)`; for `k ≤ 100` both are fine, and the sorted key is shorter to write. Say both and their costs.

Next chapter: [Linked Lists: Singly and Doubly](https://sanoy24.github.io/dsa-academy-site/linked-lists/index.md)
