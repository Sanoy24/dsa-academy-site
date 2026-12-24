// Chapter 15 · Strings. Data only (schema v1): no functions, no markup.
export default {
  schemaVersion: 1,
  id: 'strings',

  // A — objectives
  objectives: [
    'Describe a string as an array of characters, and predict the cost of indexing, slicing, comparison, hashing and search from that layout.',
    'Explain what immutability means for Python `str`, what it buys (safe sharing, hashing, dict keys) and what it costs (every "change" builds a new string).',
    'Prove that building a string by repeated concatenation is $Θ(n²)$ in the worst case, build strings in $Θ(n)$ with a list and `"".join`, and explain why CPython\'s `+=` is often fast anyway and why you must not rely on it.',
    'Distinguish characters, code points and bytes; encode and decode UTF-8 by hand; and explain why `len` counts code points, not bytes or visible characters.',
    'Apply the core string techniques: character counting with an array or `Counter`, two pointers from both ends, and building output as a list of parts.',
    'Explain how CPython stores `str` (1, 2 or 4 bytes per code point, chosen per string) and why that keeps indexing $O(1)$, and handle combining characters and normalization. [Advanced]',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    arrays: 'A string is an array of characters, so everything from Arrays carries over: $O(1)$ indexing by the address formula, $O(k)$ slicing, $O(n)$ search by value, and in-place techniques such as reversal by swapping from both ends. The difference this chapter adds: Python strings cannot be modified in place.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'A printed book is a long row of characters. You can open it at page 200 instantly, read any line, and compare two books word by word. What you cannot do is change a printed page. To fix a typo you print a new edition, and if you fix one typo at a time, reprinting the whole book after each one, the printer does a huge amount of work for a few small corrections.' },
    { t: 'p', text: 'A Python **string** behaves like that book. It is an array of characters, so reading position $i$ is instant, but it is **immutable**: no operation changes it. `s.upper()`, `s.replace(…)` and `s + t` all print a new edition. That is a deliberate design choice with real benefits, and it has one famous trap: building a long string one piece at a time can reprint the whole string at every step.' },
    { t: 'p', text: 'Strings also hide a second question that arrays of numbers do not have: what is a "character"? The letter `é`, the euro sign `€` and an emoji each count as one character in Python, yet they take 2, 3 and 4 bytes when saved to a file. This chapter makes both the cost model and the character model precise, because interview string problems test both.' },
    { t: 'predict', prompt: 'A loop runs `s = s + "x"` 10,000 times starting from an empty string, and suppose every `+` builds a brand-new string by copying both sides. Roughly how many characters are copied in total?', accept: ['50000000', '50,000,000', '50 million', '5*10^7', '5e7', '50005000', 'about 50 million', 'n^2/2', 'n²/2'], placeholder: 'total characters copied', explain: 'About **50 million**. Step $k$ builds a string of length $k$, so the total is $1 + 2 + … + 10,000 = 10,000 × 10,001 / 2 = 50,005,000$. That is $Θ(n²)$ work to build a string of length $n$. A list of parts joined once copies each character once: 10,000 copies.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'what', title: 'What a string is', label: 'essential',
      blocks: [
        { t: 'p', text: 'A **string** is a finite sequence of characters. Every mainstream language stores it as an **array**: the characters sit in one contiguous block, in order, so the costs from [Arrays](#arrays) apply directly. Reading `s[i]` is $O(1)$, the length is stored and `len(s)` is $O(1)$, and a slice `s[i:j]` copies $j − i$ characters into a new string.' },
        { t: 'figure', diagram: { kind: 'array', values: ['h', 'e', 'l', 'l', 'o'], pointers: { 's[1]': 1, 's[-1]': 4 }, highlight: [1, 2, 3] }, caption: 'The string `"hello"` as an array of five characters. The highlighted slice `s[1:4]` is `"ell"`: it starts at index 1 and stops *before* index 4, so it has $4 − 1 = 3$ characters. Negative indices count from the end, as for lists.' },
        { t: 'p', text: 'Python has two string-like types, and keeping them apart prevents a whole class of bugs:' },
        { t: 'table', head: ['Type', 'A sequence of', 'Literal', 'Indexing gives', 'Use for'], rows: [
          ['`str`', 'Unicode code points (characters)', '`"héllo"`', 'a `str` of length 1', 'text'],
          ['`bytes`', 'bytes, values 0–255', '`b"hello"`', 'an `int` 0–255', 'files, network data, encoded text'],
        ], caption: 'Both are immutable. `bytearray` is the mutable version of `bytes`. Converting between them is called **encoding** (`str` → `bytes`) and **decoding** (`bytes` → `str`), covered below.' },
        { t: 'p', text: 'Python has no separate character type: a character is just a `str` of length 1. The built-ins `ord(c)` and `chr(n)` convert between a character and its number (its **code point**): `ord("a")` is 97 and `chr(97)` is `"a"`. Because the lowercase letters `a` to `z` have consecutive code points 97 to 122, `ord(c) − ord("a")` turns a letter into an index 0–25. That one expression powers most counting tricks in this chapter.' },
      ],
    },
    {
      id: 'immutability', title: 'Immutability: what it buys and what it costs', label: 'essential',
      blocks: [
        { t: 'p', text: 'A Python `str` cannot be changed after it is created. `s[0] = "J"` raises `TypeError: \'str\' object does not support item assignment`. Every method that seems to modify a string returns a new one and leaves the original alone:' },
        { t: 'code', code: `s = "hello"
t = s.upper()
print(s, t)          # hello HELLO   s is unchanged
s.replace("l", "L")  # returns "heLLo" ... and the result is thrown away
print(s)             # hello
s = s.replace("l", "L")
print(s)             # heLLo   the NAME s now refers to a new string` },
        { t: 'p', text: 'The last line is the point to understand. `s = s.replace(…)` does not modify the string; it builds a new string and **rebinds the name** `s` to it ([Memory and References](#memory-and-references)). Any other name that referred to the old string still sees `"hello"`.' },
        { t: 'h', text: 'Why make strings immutable?' },
        { t: 'list', items: [
          '**Hashing and dict keys.** A dict finds a key by its hash, computed from the characters. If a key could change after insertion, its hash would change and the dict could never find it again. Immutable strings can be hashed once; CPython stores the hash inside the string object, so later lookups do not recompute it.',
          '**Safe sharing.** Since nobody can change a string, many names, lists and dicts can share one string object without copying it and without any risk that one holder\'s change surprises another. Passing a string to a function never needs a defensive copy.',
          '**Cheap slices of the whole and reuse.** `s[:]` and `str(s)` can return `s` itself, and the interpreter may reuse one object for equal short strings (**interning**), because no one can observe the difference by mutation.',
        ] },
        { t: 'h', text: 'What it costs' },
        { t: 'p', text: 'Every edit is a copy. Changing one character of an $n$-character string costs $Θ(n)$, because the whole new string must be built. When a problem needs many edits (reversing in place, swapping characters, building output piece by piece), convert to a **list of characters**, which is mutable, do the edits there in $O(1)$ each, and convert back once with `"".join(chars)`:' },
        { t: 'code', code: `chars = list("hello")       # ['h', 'e', 'l', 'l', 'o']: O(n), once
chars[0] = "J"              # O(1)
chars[1], chars[4] = chars[4], chars[1]
print("".join(chars))       # Jolle   (o and e swapped)` },
        { t: 'callout', tone: 'note', title: 'Other languages', blocks: [
          { t: 'p', text: 'Java, C#, JavaScript and Go also make strings immutable, for the same reasons, and each offers a builder (`StringBuilder`, `strings.Builder`, an array plus `join`). C and C++ strings are mutable arrays of bytes. In an interview, say which model you are assuming when it matters, for example "in Python I will build a list of characters and join it".' },
        ] },
      ],
    },
    {
      id: 'building', title: 'Building strings: why `+=` in a loop can be quadratic', label: 'essential',
      blocks: [
        { t: 'p', text: 'Many problems build an output string piece by piece. The direct way is `result = result + piece` in a loop. Because strings are immutable, each `+` must allocate a new string of length `len(result) + len(piece)` and copy **both** parts into it.' },
        { t: 'p', text: '**Claim:** building a string of $n$ one-character pieces with `s = s + c` copies $Θ(n²)$ characters when every concatenation builds a fresh string. **Proof:** the $k$-th concatenation produces a string of length $k$, copying $k$ characters. The total is $1 + 2 + … + n = n(n + 1)/2$, which is $Θ(n²)$ ([Math Foundations](#math-foundations)). With longer pieces it is no better: if the final length is $L$ and there are $m$ pieces of similar size, the copies sum to about $L × m / 2$. ∎' },
        { t: 'formula', text: '1 + 2 + 3 + … + n = n(n + 1)/2 = Θ(n²)', caption: 'Characters copied by $n$ fresh concatenations of one character each.' },
        { t: 'h', text: 'The linear way: collect the parts, join once' },
        { t: 'p', text: 'Append each piece to a **list** ($O(1)$ amortized per append, [Dynamic Arrays](#dynamic-arrays)) and call `"".join(parts)` once at the end. `join` makes two passes: the first adds up the lengths of all the parts, the second allocates exactly one string of that total length and copies each part into place. Every character is copied once, so `join` is $Θ(L)$ for a total length $L$, and the whole build is $Θ(L)$.' },
        { t: 'code', code: `def build_slow(n):
    s = ""
    for i in range(n):
        s = s + str(i % 10)       # may copy the whole string every time
    return s

def build_fast(n):
    parts = []
    for i in range(n):
        parts.append(str(i % 10)) # O(1) amortized
    return "".join(parts)         # one allocation, each character copied once

print(build_slow(12) == build_fast(12) == "012345678901")   # True` },
        { t: 'h', text: 'Theory versus practice: CPython\'s `+=` trick' },
        { t: 'p', text: 'If you time `s += c` in CPython you will often find it fast. CPython has an optimization: when the string on the left has **no other reference** anywhere, nobody can observe a change, so the interpreter grows it in place (with `realloc`, which can often extend the block without moving it) instead of copying it. Measured on CPython 3.13, building a string of one-character pieces:' },
        { t: 'table', head: ['Method', '$n = 10⁵$', '$n = 2 × 10⁵$', '$n = 4 × 10⁵$', 'Growth'], rows: [
          ['`parts.append(c)` + `"".join(parts)`', '0.005 s', '0.017 s', '0.035 s', 'linear'],
          ['`s += c` (no other reference)', '0.015 s', '0.030 s', '0.062 s', 'linear (the trick applies)'],
          ['`t = s; s = s + c` (a second reference)', '0.27 s', '1.10 s', '7.1 s', 'quadratic'],
          ['`s = c + s` (prepend)', '0.27 s', '1.29 s', '4.4 s', 'quadratic'],
        ], caption: 'Doubling $n$ doubles the linear rows and roughly quadruples the quadratic ones (the jump to 7.1 s also includes memory effects). The only difference between rows 2 and 3 is one extra name pointing at the old string.' },
        { t: 'p', text: 'The trick is an implementation detail: other Pythons (PyPy) do not promise it, it is defeated by any second reference (a list that holds the string, a debugger, a variable kept for logging), and it never helps when you **prepend**, because new characters at the front force every old character to move. Write `"".join` and you get linear time by design, not by luck. In an interview, say exactly this: "concatenation in a loop is quadratic in general, so I will collect the parts and join them."' },
        { t: 'callout', tone: 'tip', title: 'Other builders that are linear', blocks: [
          { t: 'list', items: [
            '`"".join(generator)` works too; `join` first turns the generator into a list, then joins it.',
            '`io.StringIO` gives a writable text buffer: `buf.write(piece)` in a loop, then `buf.getvalue()`.',
            'An f-string or `"{} {}".format(a, b)` builds one string from a fixed number of parts in one go.',
          ] },
        ] },
      ],
    },
    {
      id: 'operations', title: 'Operations and their costs', label: 'essential',
      blocks: [
        { t: 'p', text: 'Every cost below follows from "an immutable array of characters". Let $n$ = `len(s)`, $m$ = `len(p)` for a second string or pattern, and $k$ the length of a result.' },
        { t: 'table', head: ['Operation', 'Cost', 'Why'], rows: [
          ['`s[i]`, `len(s)`', '$O(1)$', 'address formula; the length is stored in the object'],
          ['`s[i:j]`', '$O(j − i)$', 'copies the characters into a new string'],
          ['`s + t`', '$O(n + m)$', 'a new string; both sides are copied'],
          ['`s == t`', '$O(1)$ if the lengths differ, else up to $O(n)$', 'CPython compares lengths first, then characters until the first difference'],
          ['`s < t` (lexicographic)', '$O(min(n, m))$', 'compares character by character until they differ or one ends'],
          ['`hash(s)`', '$O(n)$ the first time, then $O(1)$', 'the hash is computed from every character, then cached inside the object'],
          ['`c in s`, `s.find(p)`, `s.count(p)`', '$O(n × m)$ worst for the naive method; much faster in practice', 'see the note below'],
          ['`s.split()`, `s.replace(a, b)`, `s.lower()`, `s.strip()`', '$O(n)$ plus the size of the output', 'one scan; the result is new'],
          ['`"".join(parts)`', '$O(L)$', 'one allocation of the total length $L$, each part copied once'],
          ['`sorted(s)`', '$O(n log n)$', 'returns a **list** of characters, not a string'],
          ['`s[::-1]`', '$O(n)$', 'a reversed copy'],
        ], caption: 'Costs for Python `str`. All "modifying" methods return new strings.' },
        { t: 'h', text: 'Lexicographic order' },
        { t: 'p', text: '`s < t` compares **lexicographically**, the dictionary order: find the first position where the strings differ and compare those two characters by code point; if one string runs out first, the shorter one is smaller. So `"apple" < "apricot"` (`p` < `r` at index 2), `"ab" < "abc"` (prefix), but also `"Z" < "a"` (code point 90 < 97) and `"10" < "9"` (`1` < `9`). The last two surprise people: string order is not alphabetical-ignoring-case and not numeric. Compare `s.lower()`, or convert to `int`, when that is what you mean.' },
        { t: 'h', text: 'Substring search' },
        { t: 'p', text: 'The **naive** search tries every starting position $i$ in the text and compares up to $m$ characters there: $O(n × m)$ in the worst case. The worst case is real: searching for `"aaab"` in `"aaaa…a"` matches three characters at every position before failing. Linear-time algorithms exist ([KMP and the Z-Algorithm](#kmp-and-z), [Rolling Hash and Rabin-Karp](#string-hashing)). CPython\'s `in` and `find` use a tuned hybrid that skips ahead on mismatches, and since Python 3.10 long patterns use the Two-Way algorithm, which is linear in the worst case. In interviews, treat `in` as fast but quote $O(n × m)$ for any search you write by hand.' },
        { t: 'callout', tone: 'warning', title: '`split()` and `split(" ")` are different', blocks: [
          { t: 'p', text: '`"a b  c".split()` gives `["a", "b", "c"]`: with no argument it splits on **runs** of whitespace and drops empty pieces. `"a b  c".split(" ")` gives `["a", "b", "", "c"]`: with an explicit separator, two spaces in a row produce an empty string between them. Use the no-argument form for "words".' },
        ] },
      ],
    },
    {
      id: 'techniques', title: 'Core techniques: counting, two pointers and building parts', label: 'essential',
      blocks: [
        { t: 'p', text: 'Most string interview problems are built from three moves. Recognising which one a problem needs is most of the work.' },
        { t: 'h', text: '1. Count characters' },
        { t: 'p', text: 'Two strings are **anagrams** (the same letters, rearranged) exactly when every character occurs the same number of times in both. Counting is $O(n)$, against $O(n log n)$ for sorting both strings and comparing. For lowercase English letters, a **26-slot array** indexed by `ord(c) − ord("a")` is the fastest map there is; for arbitrary characters, use a dict or `collections.Counter`. The counts use $O(σ)$ space for an alphabet of $σ$ characters, which is $O(1)$ when the alphabet is fixed (26 letters, 128 ASCII codes).' },
        { t: 'figure', diagram: { kind: 'array', values: [1, 0, 0, 0, 1, 0, '…', 1, 0, 1, 0, 0, 0, 0, 1], pointers: { a: 0, e: 4, l: 7, n: 9, s: 14 } }, caption: 'Letter counts for `"lanes"` in a 26-slot array (the middle letters are elided). Slot `ord(c) − ord("a")` holds the count of `c`. `"elans"` produces the same array, so the two are anagrams.' },
        { t: 'h', text: '2. Two pointers from both ends' },
        { t: 'p', text: 'A **palindrome** reads the same forwards and backwards. Checking it means comparing `s[0]` with `s[n − 1]`, `s[1]` with `s[n − 2]`, and so on, which is the same pair of indices moving towards each other that reversed an array in [Arrays](#arrays). It runs in $O(n)$ time and $O(1)$ extra space, while `s == s[::-1]` is also $O(n)$ but builds an $O(n)$ copy. The two-pointer form wins when the problem adds rules, such as "ignore punctuation and case", because the pointers can skip characters without building a cleaned copy first.' },
        { t: 'h', text: '3. Build output as a list of parts' },
        { t: 'p', text: 'Whenever the answer is a new string assembled in a loop (compressing runs, reversing words, encoding), append pieces to a list and join once. When the edits happen *inside* the string (swap, reverse a range), convert to `list(s)` first, edit in place, and join at the end.' },
        { t: 'callout', tone: 'interview', title: 'Say the alphabet out loud', blocks: [
          { t: 'p', text: 'Before choosing a 26-slot array, ask or state the alphabet: "Are the inputs lowercase English letters only?" If the answer is "any Unicode", a dict is the safe choice, and the space bound becomes $O(\number of distinct characters)$ rather than $O(1)$. Interviewers listen for this question.' },
        ] },
      ],
    },
    {
      id: 'encoding', title: 'Characters, code points and bytes: Unicode and UTF-8', label: 'essential',
      blocks: [
        { t: 'p', text: 'Computers store bytes, numbers from 0 to 255. Text needs an agreed mapping from characters to numbers and from numbers to bytes. Three words keep the layers apart:' },
        { t: 'table', head: ['Term', 'Meaning', 'Example'], rows: [
          ['**Character**', 'an abstract unit of text', 'the letter e with an acute accent'],
          ['**Code point**', 'the number Unicode assigns to a character, written `U+` and hex', '`U+00E9` (decimal 233)'],
          ['**Encoding**', 'a rule turning code points into bytes', 'UTF-8 turns `U+00E9` into the two bytes `C3 A9`'],
        ] },
        { t: 'p', text: '**ASCII** (1963) assigned the numbers 0–127 to English letters, digits, punctuation and control codes: `A` is 65, `a` is 97, `0` is 48. It fits in 7 bits and has nothing for `é`, `€` or `漢`. **Unicode** assigns a code point to every character of every writing system, plus symbols and emoji, in the range `U+0000` to `U+10FFFF` (about 1.1 million slots). Its first 128 code points are ASCII, so `ord("a")` is 97 in both.' },
        { t: 'h', text: 'UTF-8: a variable-length encoding' },
        { t: 'p', text: '**UTF-8**, the encoding of almost every file and web page today, uses 1 to 4 bytes per code point. Small code points get short encodings:' },
        { t: 'table', head: ['Code point range', 'Bytes', 'Byte pattern (x = payload bit)', 'Example'], rows: [
          ['`U+0000`–`U+007F`', '1', '`0xxxxxxx`', '`A` → `41`'],
          ['`U+0080`–`U+07FF`', '2', '`110xxxxx 10xxxxxx`', '`é` → `C3 A9`'],
          ['`U+0800`–`U+FFFF`', '3', '`1110xxxx 10xxxxxx 10xxxxxx`', '`€` → `E2 82 AC`'],
          ['`U+10000`–`U+10FFFF`', '4', '`11110xxx 10xxxxxx 10xxxxxx 10xxxxxx`', '😀 → `F0 9F 98 80`'],
        ], caption: 'Verified with `str.encode("utf-8")` in CPython 3.13. Every continuation byte starts with the bits `10`, so a reader can always tell where a character begins.' },
        { t: 'p', text: 'Three properties made UTF-8 win. It is **ASCII-compatible**: an ASCII file is already valid UTF-8, byte for byte. It is **self-synchronizing**: from any byte you can find the start of its character by skipping back over continuation bytes (`10xxxxxx`). And it never produces a zero byte except for `U+0000` itself, so old C code that ends strings at a zero byte keeps working.' },
        { t: 'p', text: 'The cost of variable length: in a UTF-8 **byte** buffer, the $i$-th character is not at byte $i$. Finding it means scanning from the start and counting character starts: $O(n)$, not $O(1)$. The address formula only works when every slot has the same size.' },
        { t: 'code', code: `word = "héllo"
data = word.encode("utf-8")      # str -> bytes
print(len(word), len(data))      # 5 6   five code points, six bytes
print(data)                      # b'h\\xc3\\xa9llo'
print(data.decode("utf-8"))      # héllo  bytes -> str
print(data[1])                   # 195   indexing bytes gives an int (0xC3)` },
        { t: 'p', text: '**Decode at the edges.** Read bytes from a file or socket, decode them to `str` once, work with `str` inside the program, and encode once when writing out. `open(path, encoding="utf-8")` does both for you. Mixing `str` and `bytes` (`"a" + b"b"`) raises `TypeError` on purpose.' },
      ],
    },
    {
      id: 'python-internals', title: 'Inside CPython: why indexing a str stays O(1)', label: 'advanced',
      blocks: [
        { t: 'p', text: 'If Python stored `str` as UTF-8, `s[i]` would be $O(i)$. Instead (since Python 3.3, PEP 393) each string is stored with a **fixed width per code point, chosen for that string**: 1 byte if every code point is below 256, 2 bytes if every one is below 65,536, otherwise 4 bytes. Within one string every slot has the same size, so the address formula works and indexing is $O(1)$.' },
        { t: 'table', head: ['String (1,000 code points)', 'Largest code point', 'Bytes per code point', '`sys.getsizeof`'], rows: [
          ['`"a" * 1000`', '`U+0061`', '1', '1,041'],
          ['`"é" * 1000`', '`U+00E9`', '1 (still below 256)', '1,057'],
          ['`"€" * 1000`', '`U+20AC`', '2', '2,058'],
          ['`"😀" * 1000`', '`U+1F600`', '4', '4,060'],
          ['`"a" * 999 + "😀"`', '`U+1F600`', '4 for **every** character', '4,060'],
        ], caption: 'Measured on 64-bit CPython 3.13. The extra 40–60 bytes are the object header (length, hash, flags). One emoji makes the whole string four times larger.' },
        { t: 'p', text: 'The trade: constant-time indexing in exchange for memory that depends on the widest character. Other languages chose differently. Go strings are UTF-8 bytes, and `s[i]` gives a **byte**; iterating with `for _, r := range s` decodes characters one by one. Java and JavaScript use UTF-16, two bytes per unit, so characters outside `U+FFFF` (most emoji) take **two** units and `"😀".length` is 2 in JavaScript.' },
        { t: 'h', text: 'What the user sees is not always one code point' },
        { t: 'p', text: 'What a reader perceives as one character, a **grapheme cluster**, can be several code points. `é` can be the single code point `U+00E9`, or `e` followed by the **combining** acute accent `U+0301`. Both display identically, but they are different strings:' },
        { t: 'code', code: `import unicodedata
a = "\\u00e9"               # é as one code point
b = "e\\u0301"              # e + combining acute accent
print(len(a), len(b), a == b)                         # 1 2 False
print(unicodedata.normalize("NFC", b) == a)           # True
print(len("\\U0001F44D\\U0001F3FD"))                  # 2  thumbs up + skin tone` },
        { t: 'p', text: '**Normalization** rewrites equivalent sequences into one canonical form: NFC composes (`e` + accent → `é`), NFD decomposes. Normalize user input before comparing or hashing it. A flag emoji is two "regional indicator" code points, and a thumbs-up with a skin tone is two code points as well. Interview problems almost always say "ASCII" or "lowercase English letters" precisely to avoid this; in production code that handles names or messages, it matters.' },
      ],
    },
    {
      id: 'when', title: 'Strengths, weaknesses, alternatives and real uses', label: 'essential',
      blocks: [
        { t: 'table', head: ['Strengths of immutable `str`', 'Weaknesses'], rows: [
          ['$O(1)$ indexing and length', 'Every edit builds a new string: $Θ(n)$ per change'],
          ['Hashable: usable as dict keys and set members', 'Loops of `+` can be $Θ(n²)$'],
          ['Safe to share; no defensive copies', 'Slices copy; passing `s[1:]` down a recursion is $Θ(n²)$ in total'],
          ['Rich, fast C methods (`split`, `find`, `join`, `replace`)', 'Memory grows with the widest character in the string'],
        ] },
        { t: 'table', head: ['If you need…', 'Use'], rows: [
          ['many in-place edits to the characters', '`list(s)`, edit, then `"".join(chars)`'],
          ['to build a long string from pieces', 'a list of parts and `"".join`, or `io.StringIO`'],
          ['mutable binary data', '`bytearray`'],
          ['fast prefix lookups over many words', 'a trie ([Tries](#tries))'],
          ['substring search in guaranteed linear time', 'KMP or the Z-algorithm ([KMP and the Z-Algorithm](#kmp-and-z))'],
          ['the longest substring with some property', 'a sliding window ([Sliding Window](#sliding-window))'],
        ] },
        { t: 'p', text: '**Real uses:** parsing (log lines, CSV, JSON, URLs), search engines and editors, DNA sequences (strings over the alphabet A, C, G, T), file paths, identifiers used as dict keys, and every protocol that sends text over a network as UTF-8 bytes.' },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { viz: 'array-pointers', state: { mode: 'reverse', values: { a: 'hello' } }, caption: 'Reversal with two pointers. A Python `str` cannot change, so this works on a list of its characters, as `list(s)` would give.' },
    { diagram: { kind: 'array', values: ['h', 'e', 'l', 'l', 'o'], pointers: { lo: 0, hi: 4 } }, caption: 'Two pointers from both ends on `"hello"`: compare `s[lo]` with `s[hi]`, then move both inwards. Here `h ≠ o`, so it is not a palindrome.' },
    { diagram: { kind: 'array', values: ['h', 'C3', 'A9', 'l', 'l', 'o'], pointers: { 'é': 1 }, highlight: [1, 2] }, caption: 'The UTF-8 bytes of `"héllo"`: six bytes for five characters. `é` takes two bytes (`C3 A9`, highlighted), so the character at index 2 (`l`) starts at byte 3, not byte 2.' },
    { diagram: { kind: 'array', values: ['s', 'k', 'y', ' ', 'i', 's', ' ', 'b', 'l', 'u', 'e'], highlight: [7, 8, 9, 10] }, caption: 'Reversing the words of `"sky is blue"` in a list of characters (worked example 4): reverse the whole list, then reverse each word back. The last word, highlighted, must end up first.' },
  ],

  // F — code
  code: [
    {
      id: 'concat-cost', title: 'Counting the copies: repeated concatenation versus join',
      code: `def concat_copies(pieces):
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
print(build(["ab", "c", "de"]))   # abcde`,
      walkthrough: [
        { lines: [1, 8], text: 'A model of the cost, not a real builder. After adding piece $k$ the string has length $L_k$, and a fresh concatenation copies all $L_k$ characters. The sum of $L_1 + L_2 + … + L_m$ is the total work. For $n$ one-character pieces it is $n(n + 1)/2$.' },
        { lines: [10, 12], text: '`join` copies each character exactly once, so its cost is the total length. (It also reads each piece\'s length once in a first pass, which is $O(m)$ for $m$ pieces.)' },
        { lines: [14, 18], text: 'The real builder. Appending to a list stores only a reference to each piece, never copying characters, and the single `join` at the end does all the copying. Total $Θ(L + m)$.' },
        { lines: [20, 23], text: 'For 1,000 single characters: 500,500 copies against 1,000. At $10⁵$ pieces the ratio is 50,000 to one.' },
      ],
      tests: [
        { input: 'concat_copies(["x"] * 1000)', expected: '500500' },
        { input: 'concat_copies(["ab", "c", "de"])', expected: '10' },
        { input: 'join_copies(["ab", "c", "de"])', expected: '5' },
        { input: 'build([])', expected: "''" },
        { input: 'build(["ab", "c", "de"])', expected: "'abcde'" },
      ],
    },
    {
      id: 'anagram-palindrome', title: 'Counting characters and two pointers',
      code: `def is_anagram(s, t):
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
print(is_palindrome("race a car"))                               # False`,
      walkthrough: [
        { lines: [3, 4], text: 'Different lengths can never be anagrams. Checking first is $O(1)$ and makes the later loop\'s early exit correct: with equal lengths, if no count goes negative, every count ends at exactly zero.' },
        { lines: [5, 7], text: 'A 26-slot array: slot `ord(c) − ord("a")` counts letter `c`. This is $O(1)$ space because the alphabet is fixed. For arbitrary characters, use `collections.Counter(s) == Counter(t)` instead.' },
        { lines: [8, 13], text: 'Subtract `t`\'s letters. A count below zero means `t` uses some letter more often than `s` does. **Why no final check is needed:** both strings have length $n$, so the counts start summing to $n$ and end summing to $0$. If none is negative and they sum to zero, all are zero.' },
        { lines: [15, 18], text: 'Two indices from both ends, as in array reversal. The loop stops when they meet: a middle character, if any, is equal to itself.' },
        { lines: [19, 22], text: 'Skip characters that do not count, one pointer at a time. Each branch moves at least one pointer, so the loop runs at most $n$ times in total.' },
        { lines: [23, 27], text: 'Compare case-insensitively. A mismatch proves it is not a palindrome; a match means this pair is fine and both pointers move in.' },
      ],
      tests: [
        { input: 'is_anagram("lanes", "elans")', expected: 'True' },
        { input: 'is_anagram("rat", "car")', expected: 'False' },
        { input: 'is_anagram("aab", "abb")', expected: 'False' },
        { input: 'is_anagram("", "")', expected: 'True' },
        { input: 'is_palindrome("A man, a plan, a canal: Panama")', expected: 'True' },
        { input: 'is_palindrome("race a car")', expected: 'False' },
        { input: 'is_palindrome(" ,.")', expected: 'True' },
        { input: 'is_palindrome("0P")', expected: 'False' },
      ],
    },
    {
      id: 'utf8-by-hand', title: 'UTF-8 encoding by hand',
      code: `def utf8_encode(cp):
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
print(utf8_length("héllo"))   # 6`,
      walkthrough: [
        { lines: [3, 4], text: 'ASCII code points (below 128) are their own single byte. This is why ASCII text is already valid UTF-8.' },
        { lines: [5, 6], text: 'Two bytes carry 5 + 6 = 11 payload bits. `cp % 64` is the low 6 bits (64 = 2⁶) and `cp // 64` the rest. The markers are added as numbers: `0xC0` is `11000000` and `0x80` is `10000000`.' },
        { lines: [7, 10], text: 'Three bytes carry 4 + 6 + 6 = 16 bits: divide by $64² = 4096$ for the top part, take `cp // 64 % 64` for the middle 6 bits, `cp % 64` for the low 6. (Code points `U+D800`–`U+DFFF` are reserved "surrogates" and are never encoded; this sketch does not check for them.)' },
        { lines: [11, 14], text: 'Four bytes: 3 + 6 + 6 + 6 = 21 bits, enough for `U+10FFFF`. $262,144 = 64³$.' },
        { lines: [16, 22], text: 'The byte length depends only on each code point\'s range, so it can be computed in one $O(n)$ pass without building the bytes. Useful when a database column or a message has a byte limit.' },
      ],
      tests: [
        { input: 'utf8_encode(ord("A"))', expected: '[65]' },
        { input: 'utf8_encode(0xE9)', expected: '[195, 169]' },
        { input: 'utf8_encode(0x20AC)', expected: '[226, 130, 172]' },
        { input: 'utf8_encode(0x1F600)', expected: '[240, 159, 152, 128]' },
        { input: 'all(bytes(utf8_encode(cp)) == chr(cp).encode("utf-8") for cp in list(range(0, 0xD800, 7)) + list(range(0xE000, 0x110000, 97)))', expected: 'True' },
        { input: 'utf8_length("héllo")', expected: '6' },
        { input: 'utf8_length("")', expected: '0' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: '`s[i]`, `len(s)`', worst: '$O(1)$', space: '$O(1)$', why: 'CPython stores a fixed width per code point within each string, so the address formula applies; the length is a stored field.' },
      { operation: 'Slice `s[i:j]`', worst: '$O(j − i)$', space: '$O(j − i)$', why: 'A new string; each character in the range is copied.' },
      { operation: 'Concatenate `s + t`', worst: '$O(n + m)$', space: '$O(n + m)$', why: 'Immutability forces a new string holding copies of both.' },
      { operation: 'Build from $m$ pieces with `+` in a loop', best: '$O(L)$ when CPython\'s in-place trick applies', worst: '$Θ(L × m)$; $Θ(n²)$ for $n$ single characters', space: '$O(L)$', why: 'Each fresh concatenation copies the whole string so far: $1 + 2 + … + n$. The trick needs the string to have no other reference and never helps a prepend.' },
      { operation: 'Build with a list and `"".join`', worst: '$O(L + m)$', space: '$O(L + m)$', why: 'Appends store references only; `join` sums the lengths, allocates once and copies each character once.' },
      { operation: '`s == t`', best: '$O(1)$ (lengths differ)', worst: '$O(n)$', space: '$O(1)$', why: 'Lengths are compared first, then characters until the first difference. Equal strings are fully scanned.' },
      { operation: 'Lexicographic `s < t`', worst: '$O(min(n, m))$', space: '$O(1)$', why: 'Stops at the first differing position or at the end of the shorter string.' },
      { operation: '`hash(s)`', best: '$O(1)$ (cached)', worst: '$O(n)$ first time', space: '$O(1)$', why: 'Computed from every character once, then stored in the immutable object.' },
      { operation: 'Naive substring search', best: '$O(n)$', worst: '$O(n × m)$', space: '$O(1)$', why: 'Up to $m$ comparisons at each of $n − m + 1$ starting positions; `"aaab"` in `"aaa…a"` hits the worst case. CPython\'s built-in search is much faster in practice.' },
      { operation: 'Anagram check by counting', worst: '$O(n)$', space: '$O(σ)$', why: 'One pass over each string; $σ$ is the alphabet size (26 for lowercase letters, so $O(1)$).' },
      { operation: 'Palindrome check, two pointers', worst: '$O(n)$', space: '$O(1)$', why: 'Each step moves at least one pointer inwards; at most $n$ steps.' },
      { operation: 'Encode or decode UTF-8', worst: '$O(n)$', space: '$O(n)$', why: 'Each code point becomes 1–4 bytes (or back) independently.' },
    ],
    notes: [
      { t: 'p', text: '$n$ and $m$ are string lengths in code points, $L$ is the length of a built string, $m$ (in the building rows) the number of pieces. Space is the extra space of the result or working storage; the inputs themselves are not counted.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Tracing the cost of building a string', level: 'beginner',
      problem: [
        { t: 'p', text: 'Build `"abcd"` from the pieces `"a"`, `"b"`, `"c"`, `"d"` with `s = s + piece`, assuming each `+` builds a fresh string. Count the characters copied, then do the same with a list and `join`.' },
      ],
      steps: [
        { text: '**s = "" + "a"** → `"a"`. A new string of length 1: 1 character copied. Running total 1.', state: { kind: 'array', values: ['a'] } },
        { text: '**s = "a" + "b"** → `"ab"`. The old `"a"` is copied into a new block of length 2, then `b`: 2 copied. Total 3. The old string `"a"` is now garbage.', state: { kind: 'array', values: ['a', 'b'], highlight: [0] } },
        { text: '**s = "ab" + "c"** → 3 copied, total 6. **s = "abc" + "d"** → 4 copied, total 10.', state: { kind: 'array', values: ['a', 'b', 'c', 'd'], highlight: [0, 1, 2] } },
        { text: '**Pattern.** The totals are $1, 3, 6, 10$: the triangular numbers $k(k + 1)/2$. For $n$ pieces the total is $n(n + 1)/2 = Θ(n²)$. The highlighted cells are the re-copied old characters, which is the waste.' },
        { text: '**With a list.** `parts.append` four times stores four references; no characters move. `"".join(parts)` adds up the lengths ($4$), allocates one string of length 4 and copies each character once: 4 copies in total, $Θ(n)$.' },
      ],
      takeaway: 'Repeated concatenation re-copies everything built so far, so its cost is a triangular number. Join copies each character once. Choose the method whose cost does not depend on luck.',
    },
    {
      title: 'Valid anagram with a 26-slot count array', level: 'easy',
      problem: [
        { t: 'p', text: 'Decide whether `t = "silent"` is an anagram of `s = "listen"` using the count array from listing 2. Then check `s = "aab"`, `t = "abb"`. Explain why the counting method is $O(n)$ while sorting is $O(n log n)$, and when sorting is still a reasonable choice.' },
      ],
      steps: [
        { text: '**Lengths.** Both have length 6, so continue. If they differed, the answer is immediately `False`.' },
        { text: '**Count `s = "listen"`.** Each letter appears once: `l`, `i`, `s`, `t`, `e`, `n` each have count 1; the other 20 slots are 0.', state: { kind: 'array', values: ['e:1', 'i:1', 'l:1', 'n:1', 's:1', 't:1'] } },
        { text: '**Subtract `t = "silent"`.** `s` → 0, `i` → 0, `l` → 0, `e` → 0, `n` → 0, `t` → 0. No count went below zero, and the lengths are equal, so every count is zero: anagrams.', state: { kind: 'array', values: ['e:0', 'i:0', 'l:0', 'n:0', 's:0', 't:0'] } },
        { text: '**Second pair, `"aab"` and `"abb"`.** Counts after `s`: `a:2, b:1`. Subtracting `t`: `a` → 1, `b` → 0, `b` → −1. Negative: `t` has more `b`s than `s`, return `False` without reading further.', state: { kind: 'array', values: ['a:1', 'b:-1'], highlight: [1] } },
        { text: '**Cost.** Two passes of $n$ steps, each an $O(1)$ array update: $O(n)$ time, 26 slots: $O(1)$ space. Sorting both (`sorted(s) == sorted(t)`) is $O(n log n)$ and builds two lists of $n$ characters. Sorting is still fine when $n$ is small or the alphabet is huge and unknown, and it is the easiest correct answer to state first; then improve.' },
      ],
      takeaway: 'Anagram, permutation and "same multiset of characters" questions are counting questions. Fixed small alphabet: an array. Unknown alphabet: a dict or `Counter`.',
    },
    {
      title: 'Valid palindrome, ignoring case and punctuation', level: 'medium',
      problem: [
        { t: 'p', text: 'Trace `is_palindrome("No \'x\' in Nixon")` from listing 2, and prove that skipping characters inside the loop gives the same answer as cleaning the string first and comparing it with its reverse.' },
      ],
      steps: [
        { text: '**Start.** `lo = 0` (`N`), `hi = 14` (`n`). Both are letters; `n == n` after lowercasing. Move both: `lo = 1`, `hi = 13`.', state: { kind: 'array', values: ['N', 'o', '␣', '\'', 'x', '\'', '␣', 'i', 'n', '␣', 'N', 'i', 'x', 'o', 'n'], pointers: { lo: 0, hi: 14 } } },
        { text: '**`o` vs `o`:** match, `lo = 2`, `hi = 12`. `s[2]` is a space: skip, `lo = 3`. `s[3]` is a quote: skip, `lo = 4`. Now `x` vs `x` (at 12): match, `lo = 5`, `hi = 11`.', state: { kind: 'array', values: ['N', 'o', '␣', '\'', 'x', '\'', '␣', 'i', 'n', '␣', 'N', 'i', 'x', 'o', 'n'], pointers: { lo: 4, hi: 12 }, highlight: [2, 3] } },
        { text: '**Skip** the quote at 5 and the space at 6: `lo = 7` (`i`). Compare with `hi = 11` (`i`): match, `lo = 8`, `hi = 10`. `n` vs `N`: match after lowercasing, `lo = 9`, `hi = 9`. The pointers meet: return `True`.', state: { kind: 'array', values: ['N', 'o', '␣', '\'', 'x', '\'', '␣', 'i', 'n', '␣', 'N', 'i', 'x', 'o', 'n'], pointers: { lo: 9, hi: 9 } } },
        { text: '**Why it equals the cleaned version.** Let $c$ be the cleaned, lowercased string of alphanumerics, of length $k$. **Invariant:** at the top of the loop, the alphanumerics strictly left of `lo` are $c[0..p − 1]$ and those strictly right of `hi` are $c[k − p..k − 1]$ for some $p$, and each pair $c[j], c[k − 1 − j]$ for $j < p$ has been compared equal. Skipping a non-alphanumeric does not change $p$. A comparison extends $p$ by one. So the loop compares exactly the pairs that `c == c[::-1]` compares, stopping early at the first mismatch. ∎' },
        { text: '**Cost.** Every iteration moves `lo` right or `hi` left (or both), and they start $n − 1$ apart, so there are at most $n$ iterations: $O(n)$ time, $O(1)$ space. The cleaning version is also $O(n)$ time but $O(n)$ space for the copy and its reverse.' },
      ],
      takeaway: 'Two pointers can apply a filter on the fly. The proof is an invariant that relates the pointers to the filtered string you did not build.',
    },
    {
      title: 'Reverse the words of a sentence', level: 'hard',
      problem: [
        { t: 'p', text: 'Given `"  the sky  is blue "`, return `"blue is sky the"`: words in reverse order, separated by single spaces, no leading or trailing spaces. First solve it with built-ins, then solve it on a **list of characters** with $O(1)$ extra space beyond the list, as a C or C++ interview would demand.' },
      ],
      steps: [
        { text: '**With built-ins.** `" ".join(reversed(s.split()))`. `split()` with no argument splits on runs of whitespace and drops empty pieces, which handles the extra spaces; `reversed` gives the words backwards; `join` builds the answer once. $O(n)$ time, $O(n)$ space. In Python this is the answer to give first.' },
        { text: '**In place: the idea.** It is the rotation trick from [Arrays](#arrays). Reverse the **whole** character list: the words come out in the right order, but each word is spelled backwards. Then reverse **each word** back.' },
        { text: '**Normalise spaces first** with a read/write pass: copy characters down, writing a single space only between words. `"  the sky  is blue "` becomes `"the sky is blue"` (length 15) in the first 15 slots; delete the tail.', state: { kind: 'array', values: ['t', 'h', 'e', '␣', 's', 'k', 'y', '␣', 'i', 's', '␣', 'b', 'l', 'u', 'e'] } },
        { text: '**Reverse everything:** `"eulb si yks eht"`. The word order is now right.', state: { kind: 'array', values: ['e', 'u', 'l', 'b', '␣', 's', 'i', '␣', 'y', 'k', 's', '␣', 'e', 'h', 't'], highlight: [0, 1, 2, 3] } },
        { text: '**Reverse each word** (scan for runs of non-spaces): `eulb` → `blue`, `si` → `is`, `yks` → `sky`, `eht` → `the`. Result `"blue is sky the"`.', state: { kind: 'array', values: ['b', 'l', 'u', 'e', '␣', 'i', 's', '␣', 's', 'k', 'y', '␣', 't', 'h', 'e'] } },
        { text: '**Why it is correct.** Write the sentence as $w_1 ␣ w_2 ␣ … ␣ w_k$. Reversal of a concatenation reverses the order and each part: $rev(w_1 ␣ … ␣ w_k) = rev(w_k) ␣ … ␣ rev(w_1)$. Reversing each $rev(w_i)$ gives $w_i$, so the result is $w_k ␣ … ␣ w_1$. **Cost:** the space pass, the full reversal and the per-word reversals each touch every character a constant number of times: $O(n)$ time, $O(1)$ extra.' },
      ],
      takeaway: 'Word-order problems are block-swap problems: reverse the whole, then reverse each block. In Python, `split` and `join` are the clear first answer; know the in-place version for the follow-up.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Concatenating in a loop', blocks: [
      { t: 'p', text: '`result += piece` in a loop is $Θ(n²)$ in general and only sometimes rescued by CPython. Prepending (`result = piece + result`) is always quadratic. Collect parts in a list and `"".join` them.' },
    ] },
    { kind: 'mistake', title: 'Calling a method and dropping the result', blocks: [
      { t: 'p', text: '`s.strip()`, `s.replace(…)` and `s.lower()` return new strings. Writing `s.lower()` on its own line does nothing. Assign it: `s = s.lower()`.' },
    ] },
    { kind: 'mistake', title: 'Trying to assign to a character', blocks: [
      { t: 'p', text: '`s[i] = "x"` raises `TypeError`. Build `s[:i] + "x" + s[i + 1:]` for one change ($O(n)$), or convert to `list(s)` when you need many.' },
    ] },
    { kind: 'misconception', title: '"`len(s)` is the number of bytes" or "the number of visible characters"', blocks: [
      { t: 'p', text: '`len` counts code points. `len("héllo")` is 5, but its UTF-8 encoding is 6 bytes; `len("e\\u0301")` is 2 though it displays as one `é`. Use `len(s.encode("utf-8"))` for bytes, and normalize before comparing user text.' },
    ] },
    { kind: 'misconception', title: '"String comparison is alphabetical"', blocks: [
      { t: 'p', text: 'It compares code points: `"Z" < "a"` and `"10" < "9"` are both `True`. Lowercase first for case-insensitive order (`sorted(words, key=str.lower)`); convert to `int` for numeric order.' },
    ] },
    { kind: 'mistake', title: 'Comparing strings with `is`', blocks: [
      { t: 'p', text: '`is` tests whether two names refer to the same object. Interning makes `"abc" is "abc"` often `True` for short literals, and false for equal strings built at run time, such as `"".join(["a", "b"]) is "ab"`. Always compare text with `==`.' },
    ] },
    { kind: 'edge-case', title: 'Empty strings, single characters, spaces and case', blocks: [
      { t: 'p', text: 'Test `""`, a single character, a string of only spaces or punctuation, mixed case and repeated characters. `split(" ")` produces empty strings for repeated spaces; `split()` does not. `"".join([])` is `""`, not an error.' },
    ] },
    { kind: 'mistake', title: 'Slicing in a loop or a recursion', blocks: [
      { t: 'p', text: 'Passing `s[1:]` to a recursive call copies $n − 1$ characters at each level: $Θ(n²)$ in total, as with lists. Pass an index instead.' },
    ] },
    { kind: 'interview-pitfall', title: 'Assuming the alphabet', blocks: [
      { t: 'p', text: 'A 26-slot array silently breaks on uppercase, digits or Unicode (`ord("Z") − ord("a")` is −7, which Python accepts as a negative index and silently counts in the slot for `t`; `"A"` gives −32 and raises `IndexError`). State the assumption or ask; use a `Counter` when the alphabet is open.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'hash-counting', note: 'Anagrams, permutations, "first unique character" and "can this be rearranged into…" are all frequency-count problems. The count array is a hash map whose keys are small integers.' },
    { pattern: 'two-pointers', note: 'Palindrome checks, reversing in place and comparing from both ends. [Two Pointers](#two-pointers) generalizes the opposite-ends form.' },
    { pattern: 'sliding-window', note: 'The next big string family: "longest substring without repeating characters", "smallest window containing all of `t`". A window is two pointers moving in the same direction with a count map inside ([Sliding Window](#sliding-window)).' },
    { pattern: 'string-matching', note: 'Finding a pattern in a text. The naive $O(n × m)$ method here is the baseline that [KMP and the Z-Algorithm](#kmp-and-z) improves to $O(n + m)$.' },
    { pattern: 'sorting', note: 'Sorting the characters of a word gives a canonical key: all anagrams share it. The interview problem uses it to group words.' },
  ],

  // K — problems
  problems: [
    {
      id: 'strings/caesar-shift', title: 'Caesar shift', level: 'beginner', patterns: ['math'],
      statement: [{ t: 'p', text: 'Shift every lowercase letter of `s` forward by `k` positions in the alphabet, wrapping from `z` back to `a`. Leave every other character unchanged. Return the new string.' }],
      examples: [
        { input: 's = "abc xyz", k = 3', output: '"def abc"' },
        { input: 's = "hello, world!", k = 13', output: '"uryyb, jbeyq!"' },
        { input: 's = "a", k = 52', output: '"a"', explanation: 'Shifting by 26 (or any multiple) returns to the same letter.' },
      ],
      constraints: ['$0 ≤ n ≤ 10⁵$', '$0 ≤ k ≤ 10⁹$'],
      hints: [
        'Turn a letter into a number 0–25, shift the number, and turn it back.',
        '`ord(c) − ord("a")` gives the number; `chr(ord("a") + x)` turns it back. How do you wrap past 25?',
        'Use `% 26`. Build the output in a list and join it, so the whole thing is $O(n)$.',
      ],
      bruteForce: {
        idea: 'Shift each letter one step at a time, k times, building the result with +=.',
        code: `def caesar(s, k):
    out = ""
    for c in s:
        if "a" <= c <= "z":
            for _ in range(k % 26):
                c = "a" if c == "z" else chr(ord(c) + 1)
        out += c
    return out`,
        time: '$O(n × 26)$ for the steps, plus up to $Θ(n²)$ for the concatenation in general', space: '$O(n)$',
      },
      optimized: {
        idea: 'Map each letter to 0–25, add k modulo 26, map back; collect characters in a list and join once.',
        code: `def caesar(s, k):
    out = []
    for c in s:
        if "a" <= c <= "z":
            x = (ord(c) - ord("a") + k) % 26
            out.append(chr(ord("a") + x))
        else:
            out.append(c)
    return "".join(out)`,
        time: '$O(n)$', space: '$O(n)$ for the output',
      },
      whyItWorks: [
        { t: 'p', text: 'The letters `a`–`z` have consecutive code points, so `ord(c) − ord("a")` is the letter\'s position $x ∈ [0, 25]$. Shifting forward by $k$ with wrap-around is addition modulo 26: $(x + k) \mod 26$ is again in $[0, 25]$, and `chr(ord("a") + …)` turns it back into a letter. Non-letters fail the range test and are copied as they are. Each character costs $O(1)$, and `join` copies the output once: $O(n)$.' },
        { t: 'p', text: '`"a" <= c <= "z"` compares code points, which is exactly the right test here. A huge $k$ costs nothing extra, because the modulo reduces it.' },
      ],
      tests: [
        { input: 'caesar("abc xyz", 3)', expected: "'def abc'" },
        { input: 'caesar("hello, world!", 13)', expected: "'uryyb, jbeyq!'" },
        { input: 'caesar("a", 52)', expected: "'a'" },
        { input: 'caesar("", 5)', expected: "''" },
        { input: 'caesar("Zz", 1)', expected: "'Za'" },
      ],
    },
    {
      id: 'strings/first-unique', title: 'First unique character', level: 'easy', patterns: ['hash-counting'],
      statement: [{ t: 'p', text: 'Return the index of the first character in `s` that appears exactly once. If there is none, return −1.' }],
      examples: [
        { input: 's = "leetcode"', output: '0', explanation: '`l` appears once.' },
        { input: 's = "loveleetcode"', output: '2', explanation: '`l` and `o` repeat; `v` at index 2 is the first that does not.' },
        { input: 's = "aabb"', output: '-1' },
      ],
      constraints: ['$0 ≤ n ≤ 10⁵$', '`s` contains lowercase English letters'],
      hints: [
        'For each position, you could count how often its character appears. What does that cost?',
        'Count every character once, up front.',
        'Two passes: count, then scan from the left for the first character whose count is 1.',
      ],
      bruteForce: {
        idea: 'For each index, count its character with s.count (a full scan).',
        code: `def first_unique(s):
    for i, c in enumerate(s):
        if s.count(c) == 1:
            return i
    return -1`,
        time: '$O(n²)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'Count all characters in one pass, then return the first index whose character has count 1.',
        code: `def first_unique(s):
    counts = [0] * 26
    for c in s:
        counts[ord(c) - ord("a")] += 1
    for i, c in enumerate(s):
        if counts[ord(c) - ord("a")] == 1:
            return i
    return -1`,
        time: '$O(n)$', space: '$O(1)$ (26 counters)',
      },
      whyItWorks: [
        { t: 'p', text: 'After the first pass, `counts[c]` is the number of occurrences of `c` in the whole string. The second pass visits indices in increasing order and returns the first whose character has count exactly 1, which is by definition the first unique character. If none has count 1, it returns −1. Two passes of $n$ $O(1)$ steps: $O(n)$. The brute force is correct too, but `s.count` scans the whole string for each of up to $n$ positions.' },
      ],
      tests: [
        { input: 'first_unique("leetcode")', expected: '0' },
        { input: 'first_unique("loveleetcode")', expected: '2' },
        { input: 'first_unique("aabb")', expected: '-1' },
        { input: 'first_unique("")', expected: '-1' },
        { input: 'first_unique("z")', expected: '0' },
      ],
    },
    {
      id: 'strings/compress-runs', title: 'Run-length compression', level: 'medium', patterns: ['two-pointers'],
      statement: [{ t: 'p', text: 'Compress `s` by replacing each maximal run of a repeated character with the character followed by the run length: `"aaabccdddd"` becomes `"a3b1c2d4"`. If the compressed string is not **shorter** than `s`, return `s` unchanged.' }],
      examples: [
        { input: 's = "aaabccdddd"', output: '"a3b1c2d4"' },
        { input: 's = "abc"', output: '"abc"', explanation: '`"a1b1c1"` is longer.' },
        { input: 's = "aaaaaaaaaaaa"', output: '"a12"', explanation: 'Run lengths can have several digits.' },
      ],
      constraints: ['$0 ≤ n ≤ 10⁵$', '`s` contains letters only'],
      hints: [
        'A run starts at index `i`. How do you find where it ends?',
        'Move a second index `j` forward while `s[j] == s[i]`. The run length is `j − i`.',
        'Append the character and `str(j − i)` to a list, set `i = j`, repeat. Join once at the end, then compare lengths.',
      ],
      bruteForce: {
        idea: 'Same scan, but build the output with += and count each run by re-scanning from its start.',
        code: `def compress(s):
    out = ""
    i = 0
    while i < len(s):
        run = 1
        while i + run < len(s) and s[i + run] == s[i]:
            run += 1
        out += s[i] + str(run)
        i += run
    return out if len(out) < len(s) else s`,
        time: '$O(n)$ scanning, but up to $Θ(n²)$ for the concatenation in general', space: '$O(n)$',
      },
      optimized: {
        idea: 'Two indices mark each run; parts go into a list joined once.',
        code: `def compress(s):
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
    return out if len(out) < len(s) else s`,
        time: '$O(n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Each run is found exactly once.** Invariant at the top of the outer loop: `parts` encodes `s[0:i]` and `i` is the start of a run (or `len(s)`). The inner loop advances `j` to the first index whose character differs from `s[i]`, so `s[i:j]` is a maximal run; it is encoded and `i = j` restores the invariant. **Cost:** `j` only increases, from 0 to $n$ in total, and `i` jumps to `j`, so the two loops together do $O(n)$ steps. The output has at most $2n$ characters plus digits, joined once.' },
        { t: 'p', text: '**Edge cases:** the empty string gives `""` (not shorter than itself, so `s` is returned, also `""`); a run of 12 writes `"12"`, two digits, which `str(j − i)` handles automatically.' },
      ],
      tests: [
        { input: 'compress("aaabccdddd")', expected: "'a3b1c2d4'" },
        { input: 'compress("abc")', expected: "'abc'" },
        { input: 'compress("aaaaaaaaaaaa")', expected: "'a12'" },
        { input: 'compress("")', expected: "''" },
        { input: 'compress("aabb")', expected: "'aabb'" },
      ],
    },
    {
      id: 'strings/longest-palindrome', title: 'Longest palindromic substring', level: 'hard', patterns: ['two-pointers'],
      statement: [{ t: 'p', text: 'Return the longest substring of `s` that is a palindrome. If several have the maximum length, return the one that starts first.' }],
      examples: [
        { input: 's = "babad"', output: '"bab"', explanation: '`"aba"` is also length 3 but starts later.' },
        { input: 's = "cbbd"', output: '"bb"' },
        { input: 's = "a"', output: '"a"' },
      ],
      constraints: ['$1 ≤ n ≤ 1000$'],
      hints: [
        'Checking every substring is $O(n²)$ substrings × $O(n)$ per check. Can you avoid re-checking?',
        'Every palindrome has a centre. If you know the centre, how do you find the longest palindrome around it?',
        'Expand two pointers outwards from each centre while the characters match. There are $2n − 1$ centres: each character, and each gap between two characters (for even lengths).',
      ],
      bruteForce: {
        idea: 'Try every substring from longest to shortest; return the first palindrome.',
        code: `def longest_palindrome(s):
    n = len(s)
    for length in range(n, 0, -1):
        for i in range(n - length + 1):
            sub = s[i:i + length]
            if sub == sub[::-1]:
                return sub
    return ""`,
        time: '$O(n³)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Expand around each of the 2n − 1 centres; keep the longest (earliest on ties).',
        code: `def longest_palindrome(s):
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
    return s[best_lo:best_hi]`,
        time: '$O(n²)$', space: '$O(1)$ (plus the answer)',
      },
      whyItWorks: [
        { t: 'p', text: '**Every palindrome is found.** A palindrome `s[a:b]` is symmetric about its centre: a character (odd length) or the gap between two characters (even length). The expansion from that centre compares exactly the pairs `s[a + t], s[b − 1 − t]` from the inside out; all of them match, so the expansion reaches at least `s[a:b]`. Hence the longest palindrome around each centre is found, and the maximum over all centres is the overall longest.' },
        { t: 'p', text: '**Ties.** Centres are visited left to right and the update uses a strict `>`, so a later palindrome of equal length never replaces an earlier one. Two palindromes of equal maximal length have their centres in the same order as their start positions, so the earliest start wins.' },
        { t: 'p', text: '**Cost.** $2n − 1$ centres, each expanding at most $n/2$ steps: $O(n²)$ time, $O(1)$ extra space. The brute force does $O(n²)$ substrings with an $O(n)$ copy and check each: $O(n³)$. A linear-time method exists (Manacher\'s algorithm, [Advanced Strings](#advanced-strings)); a DP table also gives $O(n²)$ but with $O(n²)$ space ([String DP](#string-dp)).' },
      ],
      tests: [
        { input: 'longest_palindrome("babad")', expected: "'bab'" },
        { input: 'longest_palindrome("cbbd")', expected: "'bb'" },
        { input: 'longest_palindrome("a")', expected: "'a'" },
        { input: 'longest_palindrome("forgeeksskeegfor")', expected: "'geeksskeeg'" },
        { input: 'longest_palindrome("abcd")', expected: "'a'" },
      ],
    },
    {
      id: 'strings/group-anagrams', title: 'Group anagrams', level: 'interview', patterns: ['hash-counting', 'sorting'],
      statement: [{ t: 'p', text: 'Given a list of lowercase words, group the words that are anagrams of each other. Return the groups in order of each group\'s first appearance, with the words of each group in input order.' }],
      examples: [
        { input: 'words = ["eat", "tea", "tan", "ate", "nat", "bat"]', output: '[["eat", "tea", "ate"], ["tan", "nat"], ["bat"]]' },
        { input: 'words = [""]', output: '[[""]]' },
        { input: 'words = ["a"]', output: '[["a"]]' },
      ],
      constraints: ['Between 1 and 10⁴ words', 'each word has length $0 ≤ k ≤ 100$', 'lowercase English letters'],
      hints: [
        'Comparing every pair of words with an anagram check works. How many pairs are there?',
        'Can you compute, from a word alone, a **key** that is the same for all its anagrams and different for everything else?',
        'Two candidate keys: the sorted letters (`"".join(sorted(w))`) or the tuple of 26 counts. Use the key in a dict that maps key → list of words.',
      ],
      bruteForce: {
        idea: 'For each word, compare it with the first word of every existing group using a sorted comparison.',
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
        time: '$O(N × G × k log k)$ for $N$ words in $G$ groups; $O(N² k log k)$ worst', space: '$O(Nk)$',
      },
      optimized: {
        idea: 'Canonical key per word (the tuple of 26 letter counts) in a dict; dicts keep insertion order.',
        code: `def group_anagrams(words):
    groups = {}
    for w in words:
        counts = [0] * 26
        for c in w:
            counts[ord(c) - ord("a")] += 1
        key = tuple(counts)            # lists are not hashable; tuples are
        groups.setdefault(key, []).append(w)
    return list(groups.values())`,
        time: '$O(N × k)$ (plus $O(26)$ per word for the key)', space: '$O(N × k)$',
      },
      whyItWorks: [
        { t: 'p', text: '**The key is canonical.** Two words are anagrams exactly when every letter has the same count in both, which is exactly when their count tuples are equal. So equal keys mean same group, and different keys mean different groups: the dict partitions the words correctly.' },
        { t: 'p', text: '**Order.** Python dicts preserve insertion order, so groups appear in order of their first word, and `append` keeps each group in input order.' },
        { t: 'p', text: '**Cost.** Each word of length $k$ costs $O(k)$ to count and $O(26)$ to build and hash the key, then one $O(1)$ average dict operation: $O(N(k + 26))$ in total. Using `"".join(sorted(w))` as the key is also correct and is $O(N × k log k)$; for $k ≤ 100$ both are fine, and the sorted key is shorter to write. Say both and their costs.' },
      ],
      tests: [
        { input: 'group_anagrams(["eat", "tea", "tan", "ate", "nat", "bat"])', expected: "[['eat', 'tea', 'ate'], ['tan', 'nat'], ['bat']]" },
        { input: 'group_anagrams([""])', expected: "[['']]" },
        { input: 'group_anagrams(["a"])', expected: "[['a']]" },
        { input: 'group_anagrams(["ab", "ba", "abc", "cab", "x"])', expected: "[['ab', 'ba'], ['abc', 'cab'], ['x']]" },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'mcq', id: 'kc-immutable', prompt: [{ t: 'p', text: 'After `s = "cat"; t = s; s = s.upper()`, what are `s` and `t`?' }], options: [
        { text: '`s` is `"CAT"`, `t` is `"cat"`', correct: true, why: '`upper` returns a new string and `s` is rebound to it; `t` still refers to the original, which cannot change.' },
        { text: 'Both are `"CAT"`', correct: false, why: 'That would need the string object itself to change, and strings are immutable.' },
        { text: 'Both are `"cat"`', correct: false, why: '`s = s.upper()` rebinds `s` to the new string.' },
        { text: '`TypeError`', correct: false, why: 'Nothing is assigned into the string; calling a method and rebinding a name is fine.' },
      ] },
      { type: 'short', id: 'kc-utf8-bytes', prompt: [{ t: 'p', text: 'How many bytes does the string `"a€"` take in UTF-8?' }], accept: ['4', 'four'],
        why: '`a` is ASCII (1 byte); `€` is `U+20AC`, in the 3-byte range `U+0800`–`U+FFFF`. $1 + 3 = 4$.' },
      { type: 'truefalse', id: 'kc-join', prompt: [{ t: 'p', text: 'Building a string of length $n$ from $n$ single characters with a list and one `"".join` copies each character once, so it is $Θ(n)$.' }], answer: true,
        why: 'Appends store references only; `join` allocates one string of the total length and copies each character into it once.' },
    ],
    mcqs: [
      { type: 'complexity', id: 'cx-prepend', prompt: [{ t: 'p', text: 'What is the time complexity of this loop in CPython, for $n$ items?' }], code: `s = ""
for c in items:        # n one-character strings
    s = c + s`, options: [
        { text: '$Θ(n²)$', correct: true, why: 'Prepending moves every existing character on each step: $1 + 2 + … + n$. CPython\'s in-place trick only extends the end of the left operand, and here the old `s` is on the right.' },
        { text: '$Θ(n)$, because CPython optimizes string concatenation', correct: false, why: 'The optimization grows the left-hand string in place. A new character at the front still requires shifting or copying all old characters.' },
        { text: '$Θ(n log n)$', correct: false, why: 'Nothing halves; each step costs time proportional to the current length.' },
        { text: '$Θ(1)$ per step, so $Θ(n)$', correct: false, why: 'Strings are immutable: each `c + s` builds a new string of length $k$.' },
      ] },
      { type: 'mcq', id: 'mcq-compare', prompt: [{ t: 'p', text: 'Which of these is `False` in Python?' }], options: [
        { text: '`"apple" < "Apple"`', correct: true, why: '`a` is 97 and `A` is 65, so `"Apple"` is smaller; `"apple" < "Apple"` is `False`.' },
        { text: '`"10" < "9"`', correct: false, why: 'It is `True`: the first characters differ and `1` (49) < `9` (57). Strings are not compared as numbers.' },
        { text: '`"ab" < "abc"`', correct: false, why: 'It is `True`: a proper prefix is smaller.' },
        { text: '`"Z" < "a"`', correct: false, why: 'It is `True`: 90 < 97. Upper-case letters come before lower-case ones.' },
      ] },
      { type: 'trace', id: 'trace-split', prompt: [{ t: 'p', text: 'What does this print?' }], code: `print(len("a  b".split(" ")), len("a  b".split()))`, answer: '3 2',
        why: 'With an explicit `" "` separator, two adjacent spaces produce an empty string between them: `["a", "", "b"]`. With no argument, runs of whitespace are one separator: `["a", "b"]`.' },
      { type: 'trace', id: 'trace-len-bytes', prompt: [{ t: 'p', text: 'What does this print?' }], code: `s = "naïve"
print(len(s), len(s.encode("utf-8")))`, answer: '5 6',
        why: 'Five code points. `ï` is `U+00EF`, in the 2-byte range, so the encoding has $4 × 1 + 2 = 6$ bytes.' },
      { type: 'mcq', id: 'mcq-hash-key', prompt: [{ t: 'p', text: 'Why can a `str` be a dict key while a `list` cannot?' }], options: [
        { text: 'A key\'s hash must never change; strings are immutable, lists can be modified.', correct: true, why: 'If a key changed after insertion, its hash would change and the dict would look in the wrong place. Immutability rules that out.' },
        { text: 'Strings are shorter than lists.', correct: false, why: 'Length has nothing to do with it; a million-character string is a fine key.' },
        { text: 'Lists contain references, strings do not.', correct: false, why: 'Tuples contain references and are hashable (if their elements are). The issue is mutability.' },
        { text: 'Dicts only accept text keys.', correct: false, why: 'Ints, tuples, frozensets and many other immutable types are valid keys.' },
      ] },
      { type: 'complexity', id: 'cx-naive-search', prompt: [{ t: 'p', text: 'A hand-written search tries every start position in a text of length $n$ and compares up to $m$ characters of the pattern there. What is its worst case, and which input shows it?' }], options: [
        { text: '$O(n × m)$: pattern `"aa…ab"` in text `"aaa…a"`', correct: true, why: 'At almost every start, $m − 1$ characters match before the final `b` fails.' },
        { text: '$O(n + m)$: any input', correct: false, why: 'That is KMP or the Z-algorithm, which reuse information from earlier comparisons. The naive method does not.' },
        { text: '$O(n log m)$', correct: false, why: 'Nothing is halved; each start position can cost up to $m$ comparisons.' },
        { text: '$O(m)$: the pattern is short', correct: false, why: 'Every start position in the text must be tried, so it is at least $Ω(n)$.' },
      ] },
      { type: 'mcq', id: 'mcq-pep393', prompt: [{ t: 'p', text: '[Advanced] Why does CPython not store `str` internally as UTF-8?' }], options: [
        { text: 'In UTF-8, characters have different byte lengths, so `s[i]` would need a scan from the start: $O(i)$ instead of $O(1)$.', correct: true, why: 'CPython picks 1, 2 or 4 bytes per code point for each string so that all slots in that string have equal size.' },
        { text: 'UTF-8 cannot represent emoji.', correct: false, why: 'UTF-8 encodes every code point up to `U+10FFFF`, emoji included, in at most 4 bytes.' },
        { text: 'UTF-8 always uses more memory.', correct: false, why: 'For ASCII text UTF-8 uses 1 byte per character, the same as CPython\'s narrowest form.' },
        { text: 'It does store UTF-8.', correct: false, why: 'Since Python 3.3 (PEP 393) the internal form is fixed-width per string. A UTF-8 copy may be cached on demand, but indexing does not use it.' },
      ] },
      { type: 'mcq', id: 'mcq-anagram-alphabet', prompt: [{ t: 'p', text: 'An anagram checker uses `counts = [0] * 26` and `counts[ord(c) - ord("a")] += 1`. The input is `"Ab"` and `"bA"`. What happens?' }], options: [
        { text: 'It silently counts `A` in the slot of another letter and returns a wrong answer.', correct: false, why: 'That does happen for characters whose offset is between −26 and −1 (for example `"Z"`, offset −7, lands in the slot for `t`). `"A"` is −32, beyond −26, so Python raises instead.' },
        { text: '`ord("A") − ord("a")` is −32, out of range for 26 slots, so it raises `IndexError`.', correct: true, why: 'Negative indices only wrap down to −26. Uppercase letters break the 26-slot assumption; lowercase first, or use a `Counter`.' },
        { text: 'It returns `True` correctly.', correct: false, why: 'The array assumes lowercase letters; uppercase letters fall outside it.' },
        { text: 'It returns `False`.', correct: false, why: 'It never gets that far: the first uppercase letter raises.' },
      ] },
    ],
    conceptual: [
      { id: 'con-immutability', question: 'Explain why Python strings are immutable, what that costs, and how you would apply 1,000 single-character edits to a 1,000,000-character string efficiently.',
        modelAnswer: [{ t: 'p', text: 'Immutability lets strings be hashed once and used safely as dict keys and set members (a key whose content changed would be lost in the table), lets any number of variables and containers share one string without defensive copies, and lets the interpreter reuse objects (interning, `s[:]` returning `s`). The cost is that every edit builds a new string: changing one character of an $n$-character string is $Θ(n)$, so 1,000 edits done one by one on a million characters copy about a billion characters. Instead, convert once with `chars = list(s)` ($O(n)$), apply each edit as `chars[i] = c` ($O(1)$ each), and join once with `"".join(chars)` ($O(n)$): about $2n + 1000$ operations in total, $Θ(n + k)$ for $k$ edits.' }],
        rubric: ['Gives at least two reasons: hashing / dict keys, safe sharing, reuse.', 'States that each edit of an immutable string is $Θ(n)$.', 'Proposes list conversion, in-place edits and one join.', 'States the total cost $Θ(n + k)$ versus $Θ(nk)$.'] },
      { id: 'con-len', question: 'A user types their name into a form with a "maximum 20 characters" rule, and the database column holds 20 bytes. Explain three different things "length" can mean here and which can make a 15-character name fail.',
        modelAnswer: [{ t: 'p', text: '(1) **Code points**, what `len(s)` returns in Python. (2) **Bytes** in an encoding: in UTF-8, ASCII letters take 1 byte but `é` takes 2, Chinese characters 3 and emoji 4, so a name of 15 code points can easily exceed 20 bytes and be rejected or truncated by the column. (3) **Grapheme clusters**, what the user perceives as characters: `é` written as `e` plus a combining accent is one visible character but two code points, and a flag emoji is two code points. A 15-character name can therefore be more than 20 bytes, and even more than 20 code points if it uses combining marks. The fix is to decide which length the rule means, normalize input (NFC), and check the byte length (`len(s.encode("utf-8"))`) against the column.' }],
        rubric: ['Distinguishes code points, bytes and grapheme clusters.', 'Explains that UTF-8 uses 1–4 bytes per code point.', 'Gives combining characters or emoji as a code-point-versus-visible example.', 'Mentions normalization or checking the encoded byte length.'] },
    ],
    codingExercises: [
      { id: 'ex-reverse-words',
        prompt: [{ t: 'p', text: 'Write `reverse_words(s)` returning the words of `s` in reverse order, separated by single spaces, with no leading or trailing spaces (worked example 4). Words are runs of non-space characters.' }],
        starterCode: `def reverse_words(s):
    pass`,
        solution: `def reverse_words(s):
    return " ".join(reversed(s.split()))`,
        tests: [
          { input: 'reverse_words("  the sky  is blue ")', expected: "'blue is sky the'" },
          { input: 'reverse_words("hello")', expected: "'hello'" },
          { input: 'reverse_words("   ")', expected: "''" },
          { input: 'reverse_words("a b")', expected: "'b a'" },
        ] },
      { id: 'ex-is-subsequence',
        prompt: [{ t: 'p', text: 'Write `is_subsequence(p, s)`: `True` if the characters of `p` appear in `s` in the same order, not necessarily next to each other. `"ace"` is a subsequence of `"abcde"`; `"aec"` is not. Use $O(len(s))$ time and $O(1)$ extra space.' }],
        starterCode: `def is_subsequence(p, s):
    pass`,
        solution: `def is_subsequence(p, s):
    i = 0                       # next character of p to match
    for c in s:
        if i < len(p) and c == p[i]:
            i += 1
    return i == len(p)`,
        tests: [
          { input: 'is_subsequence("ace", "abcde")', expected: 'True' },
          { input: 'is_subsequence("aec", "abcde")', expected: 'False' },
          { input: 'is_subsequence("", "abc")', expected: 'True' },
          { input: 'is_subsequence("a", "")', expected: 'False' },
          { input: 'is_subsequence("aaa", "aa")', expected: 'False' },
        ] },
    ],
    masteryChallenge: {
      id: 'strings/encode-decode', title: 'Encode and decode a list of strings', level: 'interview', patterns: ['design'],
      statement: [
        { t: 'p', text: 'Design `encode(words)`, which turns a list of strings into **one** string, and `decode(s)`, which turns that string back into the original list. The strings may contain **any** characters, including commas, spaces, digits, `#` and the empty string. `decode(encode(words)) == words` must hold for every list.' },
        { t: 'p', text: 'Both functions must run in $O(L)$ time, where $L$ is the total length of all the strings. Explain why joining with a delimiter such as `","` fails, and prove your format decodes uniquely.' },
      ],
      examples: [
        { input: 'words = ["lint", "code"]', output: '["lint", "code"]', explanation: '`decode(encode(words))` returns the original list.' },
        { input: 'words = ["a,b", "", "4#x"]', output: '["a,b", "", "4#x"]', explanation: 'Commas, empty strings and `#` survive the round trip.' },
        { input: 'words = []', output: '[]' },
      ],
      constraints: ['$0 ≤$ number of strings $≤ 10⁴$', 'each string has length $0 ≤ k ≤ 10⁴$ and may contain any character'],
      hints: [
        'Try `",".join(words)` and `s.split(",")`. Which input breaks it? What about an empty list versus `[""]`?',
        'Any delimiter character can appear inside a word. Instead of marking where a word *ends*, can you say up front how long it is?',
        'Write each word as `<length>#<word>`. When decoding, read digits up to the `#`, then take exactly that many characters, whatever they are.',
        'Build the encoding with a list and `join`. Decode with an index, not by slicing off the front repeatedly.',
      ],
      bruteForce: {
        idea: 'Join with a delimiter and split on it. Simple, and wrong whenever a word contains the delimiter.',
        code: `def encode(words):
    return ",".join(words)

def decode(s):
    return s.split(",") if s else []`,
        time: '$O(L)$', space: '$O(L)$',
      },
      optimized: {
        idea: 'Length-prefix each word as "<length>#<word>"; decode by reading the length, then exactly that many characters.',
        code: `def encode(words):
    parts = []
    for w in words:
        parts.append(str(len(w)))
        parts.append("#")
        parts.append(w)
    return "".join(parts)

def decode(s):
    words = []
    i = 0
    while i < len(s):
        j = i
        while s[j] != "#":          # digits of the length
            j += 1
        length = int(s[i:j])
        start = j + 1
        words.append(s[start:start + length])
        i = start + length          # jump past the word, whatever it contains
    return words`,
        time: '$O(L + N)$ for $N$ strings, i.e. $O(L)$ plus the digits', space: '$O(L + N)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Why a delimiter fails.** `["a,b"]` encodes to `"a,b"` and decodes to `["a", "b"]`: the comma inside the word is indistinguishable from the separator. Escaping can fix it but is easy to get wrong. Also `[]` and `[""]` both encode to `""` with a plain join, so they cannot both decode correctly.' },
        { t: 'p', text: '**Unique decoding, by induction on the number of words.** Claim: if `s = encode(words)` and `i` is the start of the encoding of `words[t]`, one iteration of `decode` appends exactly `words[t]` and sets `i` to the start of `words[t + 1]`\'s encoding. The encoding of a word starts with the decimal digits of its length, which contain no `#`, so the first `#` at or after `i` is the one written right after those digits; `int(s[i:j])` recovers the length $k$ exactly. The next $k$ characters are the word, whatever they contain, because the decoder never looks inside them for structure. Then `i` lands just after the word, which is where the next encoding begins. Initially `i = 0` is the start of `words[0]`; when all words are consumed, `i == len(s)` and the loop stops. ∎ The empty list encodes to `""` and decodes to `[]`; `[""]` encodes to `"0#"` and decodes to `[""]`.' },
        { t: 'p', text: '**Cost.** Encoding writes each word once plus a few characters per word, joined once: $O(L + N)$. Decoding moves `j` over the digits and slices each word once; `i` only moves forward, so every character is visited a constant number of times: $O(L + N)$. Slicing `s = s[start + length:]` instead of moving an index would recopy the rest of the string for every word, $Θ(L × N)$.' },
      ],
      tests: [
        { input: 'decode(encode(["lint", "code", "love", "you"]))', expected: "['lint', 'code', 'love', 'you']" },
        { input: 'decode(encode(["a,b", "", "4#x"]))', expected: "['a,b', '', '4#x']" },
        { input: 'decode(encode([]))', expected: '[]' },
        { input: 'decode(encode([""]))', expected: "['']" },
        { input: 'encode(["ab", "#"])', expected: "'2#ab1##'" },
        { input: 'decode(encode(["x" * 12, "12#"]))', expected: "['xxxxxxxxxxxx', '12#']" },
      ],
    },
  },

  // M — summary sheet
  summary: {
    keyIdeas: [
      'A **string** is an array of characters: `s[i]` and `len(s)` are $O(1)$, a slice copies its characters, search by content is a scan.',
      'Python `str` is **immutable**. Methods return new strings; `s = s.method()` rebinds the name. Immutability makes strings hashable (dict keys) and safe to share.',
      '**Building** with `s = s + piece` in a loop copies $1 + 2 + … + n = Θ(n²)$ characters in general. Use a list of parts and `"".join` once: $Θ(L)$. CPython\'s in-place `+=` trick is luck, not a guarantee, and never helps prepending.',
      'For many in-place edits: `chars = list(s)`, edit, `"".join(chars)`.',
      'Comparison is **lexicographic by code point**: `"Z" < "a"`, `"10" < "9"`. Equality checks lengths first.',
      '**Three techniques:** count characters (26-slot array or `Counter`), two pointers from both ends, build output as parts.',
      '**Character → code point → bytes.** Unicode numbers characters up to `U+10FFFF`; UTF-8 encodes them in 1–4 bytes, ASCII-compatible. `len` counts code points. Decode at input, encode at output.',
      'CPython stores 1, 2 or 4 bytes per code point, chosen per string, so indexing stays $O(1)$; one emoji widens the whole string. [Advanced]',
      'Visible characters can be several code points (combining accents, flags); **normalize** (NFC) before comparing user text. [Advanced]',
    ],
    complexity: [
      { operation: '`s[i]`, `len(s)`', worst: '$O(1)$', why: 'Fixed width within each string.' },
      { operation: 'Slice, `+`, `upper`, `replace`, `split`', worst: '$O(n)$', why: 'A new string or list is built.' },
      { operation: '`+` in a loop / `join`', worst: '$Θ(n²)$ / $Θ(n)$', why: 'Re-copying versus one allocation.' },
      { operation: '`==`, `<`', worst: '$O(n)$', why: 'Character by character; stops at the first difference.' },
      { operation: 'Anagram count / palindrome two pointers', worst: '$O(n)$', space: '$O(1)$', why: 'One pass; fixed alphabet.' },
    ],
    templates: [
      { id: 'tpl-build', title: 'Build a string in linear time', code: `parts = []
for item in items:
    parts.append(piece_for(item))
result = "".join(parts)` },
      { id: 'tpl-count', title: 'Count lowercase letters', code: `counts = [0] * 26
for c in s:
    counts[ord(c) - ord("a")] += 1
# any alphabet: from collections import Counter; counts = Counter(s)` },
      { id: 'tpl-two-ends', title: 'Two pointers from both ends', code: `lo, hi = 0, len(s) - 1
while lo < hi:
    if skip(s[lo]):   lo += 1
    elif skip(s[hi]): hi -= 1
    elif s[lo] != s[hi]: return False
    else: lo += 1; hi -= 1
return True` },
      { id: 'tpl-edit', title: 'Edit characters in place', code: `chars = list(s)
chars[i], chars[j] = chars[j], chars[i]
s = "".join(chars)` },
    ],
  },

  flashcards: [
    { id: 'fc-immutable', front: 'What happens on `s[0] = "x"` for a Python `str`?', back: '`TypeError`: strings are immutable. Build a new string or edit `list(s)`.' },
    { id: 'fc-why-immutable', front: 'Two reasons Python strings are immutable?', back: 'They can be hashed once and used as dict keys; they can be shared safely without copies.' },
    { id: 'fc-concat-loop', front: 'Cost of `s = s + c` for $n$ characters, in general?', back: '$1 + 2 + … + n = Θ(n²)$ characters copied.' },
    { id: 'fc-join', front: 'Why is `"".join(parts)` linear?', back: 'It sums the lengths, allocates one string and copies each character once.' },
    { id: 'fc-cpython-trick', front: 'When is CPython\'s `s += c` fast, and why not rely on it?', back: 'When `s` has no other reference, it is grown in place. Any alias, another Python, or prepending makes it quadratic.' },
    { id: 'fc-lex', front: 'Is `"Z" < "a"`? Is `"10" < "9"`?', back: 'Both `True`: comparison is by code point, character by character.' },
    { id: 'fc-code-point', front: 'Character, code point, encoding?', back: 'Abstract symbol; its Unicode number (`U+00E9`); the rule turning numbers into bytes (UTF-8).' },
    { id: 'fc-utf8', front: 'UTF-8 byte lengths?', back: '1 byte below `U+0080`, 2 below `U+0800`, 3 below `U+10000`, 4 up to `U+10FFFF`.' },
    { id: 'fc-len', front: 'What does `len(s)` count?', back: 'Code points: not bytes, not visible characters.' },
    { id: 'fc-ord', front: 'Letter to 0–25 and back?', back: '`ord(c) − ord("a")`; `chr(ord("a") + x)`.' },
    { id: 'fc-anagram', front: 'Anagram check in $O(n)$?', back: 'Equal lengths, then count letters of one and subtract the other; no count may go negative.' },
    { id: 'fc-split', front: '`split()` versus `split(" ")`?', back: 'No argument: runs of whitespace, no empty pieces. `" "`: every single space separates, so empties appear.' },
    { id: 'fc-pep393', front: 'How does CPython keep `s[i]` $O(1)$ for Unicode?', back: '1, 2 or 4 bytes per code point, chosen per string by its widest character (PEP 393).' },
  ],
};
