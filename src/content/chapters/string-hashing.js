// Chapter 87 · Rolling Hash and Rabin-Karp [Advanced]. Data only (schema v1).
// Builds on hash-tables (hash first, compare on a hit), modular-arithmetic (residues, primes) and strings.
// Contents: polynomial hash and Horner's rule; O(1) substring hashes with proof; collision bound from
// polynomial roots; the birthday bound; random base, a birthday attack on a fixed one, and Thue–Morse
// strings against mod 2⁶⁴; Rabin–Karp with and without verification; binary search over hashes.
// Convention: H(s) = s[0]·Bᵐ⁻¹ + … + s[m−1] mod p; substrings are half-open s[l:r]; characters map to ord(c) ≥ 1.
// Static diagrams only.

const A = (values, highlight, pointers) => ({ kind: 'array', values, ...(highlight ? { highlight } : {}), ...(pointers ? { pointers } : {}) });

export default {
  schemaVersion: 1,
  id: 'string-hashing',

  // A — objectives
  objectives: [
    'Compute a **polynomial hash** of a string with Horner\'s rule, and explain every design choice in it.',
    'Prove that prefix hashes give the hash of **any substring in $O(1)$**.',
    'Prove the collision bound $(m − 1)/p$ for a random base by counting roots of a polynomial, and extend it to many comparisons with the **birthday bound**.',
    'Explain why a fixed, known base can be attacked and why arithmetic modulo $2⁶⁴$ is unsafe for every base.',
    'Implement **Rabin-Karp** and compare the versions with and without verification: what each one guarantees.',
    'Combine hashing with binary search to find longest common prefixes and longest repeated substrings.',
    'Decide when a hash is the right tool and when KMP, Z or a suffix array is better.',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'hash-tables': 'You need the principle "equal keys have equal hashes; equal hashes only **suggest** equal keys", and the birthday paradox.',
    'modular-arithmetic': 'You need that sums, differences and products may be reduced at every step, and that a product is 0 modulo a prime only if one factor is.',
    'strings': 'You need the naive search in $O(n · m)$, and that a slice copies its characters.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'Two offices hold copies of a 500-page contract. Are the copies identical? Reading both aloud over the phone takes a day. Instead, each office turns its text into a number by an agreed rule, and they compare the two numbers. If the numbers differ, the texts differ for certain. If they agree, the texts are the same, or a rare coincidence has happened.' },
    { t: 'p', text: 'Such a number is a **fingerprint**, or hash. This chapter builds one with a special ability: after a single pass over a text of length $n$, the fingerprint of **every** substring can be computed in $O(1)$. Comparing two substrings of a million characters then costs the same as comparing two numbers.' },
    { t: 'p', text: 'Measured on a text of 200,000 equal letters: 10,000 comparisons of substrings of 50,000 to 100,000 characters took 0.11 s with slices and 0.01 s with fingerprints, after 0.08 s of preparation.' },
    { t: 'predict', prompt: 'Read digits as a decimal number. You know that `31415` starts with `31`. Which number must you subtract from 31415 to be left with the number formed by the last three digits, 415?', accept: ['31000', '31,000', '31 000'], numeric: true, placeholder: 'a number', explain: '**31000**: the prefix 31, shifted by three places, that is $31 · 10³$. This is the whole trick of the chapter: (number of the long prefix) − (number of the short prefix) · (base to the power of the length).' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'polynomial', title: 'The polynomial hash', label: 'essential',
      blocks: [
        { t: 'p', text: 'Treat the characters as digits of a number in some large base $B$. For a string $s$ of length $m$, with each character replaced by its code `ord(c)`:' },
        { t: 'formula', text: 'H(s) = s[0] · Bᵐ⁻¹ + s[1] · Bᵐ⁻² + … + s[m − 1]   (mod p)', caption: 'A polynomial in B whose coefficients are the characters.' },
        { t: 'p', text: 'Without the modulus this would be a perfect fingerprint (for $B$ larger than every code), but a number as long as the string itself. Reducing modulo $p$ keeps it small enough for $O(1)$ arithmetic. The price is that different strings can share a value: a **collision**.' },
        { t: 'p', text: '**Horner\'s rule** computes it from left to right without powers. Appending a character $c$ shifts everything by one place and adds $c$:' },
        { t: 'formula', text: 'H(s + c) = H(s) · B + c   (mod p)' },
        { t: 'p', text: 'Each decision in this formula has a reason:' },
        { t: 'list', items: [
          '**Why powers of $B$ and not a plain sum of codes?** A sum ignores the order: "abc", "cab" and "bca" would all collide.',
          '**Why a prime $p$?** The collision proof below divides by differences, and this is only possible modulo a prime.',
          '**Why a large $p$?** The collision probability is proportional to $1/p$. We use the prime $2⁶¹ − 1 ≈ 2.3 · 10¹⁸$.',
          '**Why must no character have the value 0?** With a = 0, the strings "a", "aa" and "aaa" all get the hash 0, whatever $B$ is. `ord` never returns 0 for ordinary text; with `ord(c) - 96`, "a" becomes 1.',
          '**Why a random $B$?** So that nobody can prepare strings that collide. More on this below.',
        ] },
      ],
    },
    {
      id: 'substring', title: 'Every substring in O(1)', label: 'essential',
      blocks: [
        { t: 'p', text: 'Store the hash of every prefix: `P[0] = 0` and `P[i + 1] = P[i] * B + s[i]`, all modulo $p$. Also store the powers $B⁰, B¹, …, Bⁿ$. One pass, $O(n)$ time and memory.' },
        { t: 'formula', text: 'H(s[l:r]) = P[r] − P[l] · Bʳ⁻ˡ   (mod p)' },
        { t: 'callout', tone: 'proof', title: 'Why the formula is exact', blocks: [
          { t: 'p', text: 'Unrolling the recurrence, $P[r]$ is the sum of $s[i] · Bʳ⁻¹⁻ⁱ$ over all $i < r$. Split it at $l$.' },
          { t: 'p', text: 'The part with $i < l$: here $r − 1 − i = (l − 1 − i) + (r − l)$, so each term contains the factor $Bʳ⁻ˡ$. Taking it out leaves the sum of $s[i] · Bˡ⁻¹⁻ⁱ$ over $i < l$, which is $P[l]$. This part is $P[l] · Bʳ⁻ˡ$.' },
          { t: 'p', text: 'The part with $l ≤ i < r$ is the sum of $s[i] · Bʳ⁻¹⁻ⁱ$. In the substring, $s[i]$ stands at index $i − l$ of a string of length $r − l$, so its power there is $(r − l) − 1 − (i − l) = r − 1 − i$: the same. This part is $H(s[l:r])$.' },
          { t: 'p', text: 'So $P[r] = P[l] · Bʳ⁻ˡ + H(s[l:r])$. Sums, differences and products respect the modulus, so the equation also holds with reduced values. ∎' },
        ] },
        { t: 'figure', diagram: A([0, 3, 5, 2, 8, 7, 1], [2, 5], { l: 2, r: 5 }), caption: 'Prefix hashes of the digits 3 1 4 1 5 9 with $B = 10$, $p = 13$. The hash of 415 (digits 2 to 4) is $7 − 5 · 10³ ≡ 12$, and indeed $415 = 31 · 13 + 12$.' },
        { t: 'p', text: 'It is the [prefix sum](#prefix-sums) idea with one addition: the shorter prefix must be **shifted** before it is subtracted. That is why the same substring has the same hash wherever it stands.' },
        { t: 'p', text: '**Cost.** Two lookups in `P`, one power, one multiplication, one subtraction, one remainder. All numbers are below $p < 2⁶¹$, so this is $O(1)$ and independent of the length.' },
      ],
    },
    {
      id: 'collisions', title: 'How likely is a collision?', label: 'essential',
      blocks: [
        { t: 'p', text: 'Equal strings always have equal hashes. So a hash comparison can be wrong in one direction only: it may call two different strings equal. How often?' },
        { t: 'callout', tone: 'proof', title: 'Theorem: for two fixed different strings of length m and a random base, the collision probability is at most (m − 1)/p', blocks: [
          { t: 'p', text: 'Let $x ≠ y$ have length $m$, and let $B$ be chosen uniformly from $0 … p − 1$, independently of $x$ and $y$. Consider the difference $D(B) = H(x) − H(y)$. It is a polynomial in $B$ with the coefficients $x[i] − y[i]$ and degree at most $m − 1$.' },
          { t: 'p', text: '**It is not the zero polynomial.** At some $i$ the characters differ, and the difference of two codes is smaller than $p$ in absolute value, so it is not 0 modulo $p$.' },
          { t: 'p', text: '**It has at most $m − 1$ roots modulo a prime.** By induction on the degree $d$: a nonzero constant has no root. If $D$ has degree $d ≥ 1$ and a root $r$, division with remainder by $(B − r)$ gives $D(B) = (B − r) · E(B)$ with $E$ of degree $d − 1$ (the remainder is $D(r) = 0$). For any other root $r′$, $(r′ − r) · E(r′) ≡ 0$; as $p$ is **prime** and $r′ − r ≢ 0$, $E(r′) ≡ 0$. So all other roots are roots of $E$, and there are at most $d − 1$ of them.' },
          { t: 'p', text: 'The hashes collide exactly when $B$ is a root of $D$: at most $m − 1$ of the $p$ equally likely bases. ∎' },
        ] },
        { t: 'p', text: '**The bound can be reached.** For "abc" and "bca" the coefficients are $−1, −1, 2$, so $D(B) = −(B² + B − 2) = −(B − 1)(B + 2)$. The bad bases are $1$ and $p − 2$: two of them, exactly $m − 1$.' },
        { t: 'p', text: '**Different lengths.** Compare the lengths first. If you cannot (hashes in one set for all lengths), pad the shorter string with leading zeros in thought: since no character is 0, the strings still differ, and the bound holds with the larger length.' },
        { t: 'table', head: ['length $m$', '$p = 10⁹ + 7$', '$p = 2⁶¹ − 1$'], rows: [
          ['10', '$≤ 9 · 10⁻⁹$', '$≤ 4 · 10⁻¹⁸$'],
          ['$10³$', '$≤ 10⁻⁶$', '$≤ 5 · 10⁻¹⁶$'],
          ['$10⁶$', '$≤ 10⁻³$', '$≤ 5 · 10⁻¹³$'],
        ], caption: 'Upper bounds for one comparison of two different strings. The typical probability is about $1/p$.' },
      ],
    },
    {
      id: 'birthday', title: 'Many comparisons: the birthday bound', label: 'essential',
      blocks: [
        { t: 'p', text: 'Putting the hashes of $k$ different strings into a set compares **every pair**, not $k$ strings with one. There are $k(k − 1)/2$ pairs. The probability that at least one of several events happens is at most the sum of their probabilities (the **union bound**), so' },
        { t: 'formula', text: 'P(some collision among k strings) ≤ k(k − 1)/2 · (m − 1)/p' },
        { t: 'p', text: 'The quadratic factor is what makes $p ≈ 10⁹$ too small. In an experiment with 100,000 random words of 12 letters and a random base, $p = 10⁹ + 7$ lost 4.5 words per run to collisions on average (20 runs, between 1 and 7). The rule of thumb $k²/(2p)$ predicts 5. With $p = 2⁶¹ − 1$ there were none.' },
        { t: 'table', head: ['strings $k$', '$k²/(2p)$, $p = 10⁹ + 7$', '$k²/(2p)$, $p = 2⁶¹ − 1$'], rows: [
          ['$10³$', '0.0005', '$2 · 10⁻¹³$'],
          ['$10⁵$', '5', '$2 · 10⁻⁹$'],
          ['$10⁶$', '500', '$2 · 10⁻⁷$'],
        ], caption: 'Expected number of colliding pairs if the hashes behaved like random numbers. Collisions become likely near $k ≈ √p$.' },
        { t: 'p', text: '**In other languages.** Products of two 61-bit numbers need 128 bits. Python has them for free; Go has `bits.Mul64`, C++ `__int128`. The alternative is **double hashing**: two hashes with primes near $10⁹$ and two independent random bases. Two different strings collide only if both do, so the probabilities are multiplied.' },
      ],
    },
    {
      id: 'attack', title: 'Why the base must be random', label: 'essential',
      blocks: [
        { t: 'p', text: 'The theorem speaks about a random base and **fixed** strings. Turn it around: if the base is fixed and known, someone can choose the strings. Then the probability is no longer small. It is 1.' },
        { t: 'callout', tone: 'counterexample', title: 'Three attacks', blocks: [
          { t: 'p', text: '**Small base.** Java\'s `String.hashCode` uses $B = 31$. "Aa" gives $65 · 31 + 97 = 2112$ and "BB" gives $66 · 31 + 66 = 2112$. Since both have length 2, they can be exchanged anywhere: "AaAa", "AaBB", "BBAa" and "BBBB" collide too, and with $k$ blocks there are $2ᵏ$ strings with one hash.' },
          { t: 'p', text: '**Large prime, known base.** With $B = 31$ and $p = 10⁹ + 7$, hash random words and wait for a repetition. By the birthday effect about $√(πp/2) ≈ 40,000$ words are enough. In five runs it took 12,000 to 69,000 words and at most 0.13 s in Python. One result: "iiurxxwecy" and "nyajxiowgl".' },
          { t: 'p', text: '**Modulus $2⁶⁴$, any base, even a secret one.** Letting 64-bit integers overflow looks like a free modulus. But $2⁶⁴$ is not prime, and one fixed pair of strings of length 1024 collides for **every** odd base (next box).' },
        ] },
        { t: 'callout', tone: 'proof', title: 'The Thue–Morse strings break the modulus 2⁶⁴ [Advanced]', blocks: [
          { t: 'p', text: 'Let $u₀$ = "a", $v₀$ = "b", and $uₖ₊₁ = uₖ vₖ$, $vₖ₊₁ = vₖ uₖ$: "ab" and "ba", "abba" and "baab", … Their length is $2ᵏ$. Let $Dₖ = H(uₖ) − H(vₖ)$. The first half is shifted by $2ᵏ$ places, so' },
          { t: 'formula', text: 'Dₖ₊₁ = Dₖ · B^(2ᵏ) − Dₖ = Dₖ · (B^(2ᵏ) − 1)' },
          { t: 'p', text: 'So $D₁₀$ is, up to the sign, the product of $B^(2ⁱ) − 1$ for $i = 0 … 9$. Let $B$ be odd. $B − 1$ is even: one factor 2. $B² − 1 = (B − 1)(B + 1)$ is a product of two neighbouring even numbers, one of them divisible by 4: at least three factors 2. Every further squaring multiplies by the even number $B^(2ⁱ) + 1$: at least one more. Total: at least $1 + 3 + 4 + … + 11 = 64$ factors 2, so $D₁₀ ≡ 0$ modulo $2⁶⁴$ for every odd $B$.' },
          { t: 'p', text: 'An even base is worse: $B⁶⁴ ≡ 0$, so only the last 64 characters influence the hash. ∎' },
        ] },
        { t: 'p', text: '**The remedy costs one line:** choose $B$ at random when the program starts, and do not reveal hash values. An opponent who fixed the strings before is exactly in the situation of the theorem. Python protects its own `hash(str)` in the same way, with a random seed per process. A polynomial hash is still **not** a cryptographic hash: from a few published values the base can be computed.' },
      ],
    },
    {
      id: 'rabin-karp', title: 'Rabin-Karp: searching with a rolling hash', label: 'essential',
      blocks: [
        { t: 'p', text: 'To find a pattern of length $m$ in a text of length $n$, compare the hash of the pattern with the hash of each window of length $m$. Moving the window one step to the right is an $O(1)$ update that needs no prefix array:' },
        { t: 'formula', text: 'h′ = (h − t[i] · Bᵐ⁻¹) · B + t[i + m]   (mod p)', caption: 'Remove the leading character, shift, append the new one.' },
        { t: 'p', text: '**Correct** by the definition: removing the term of `t[i]` leaves the hash of the remaining $m − 1$ characters, and the rest is Horner\'s rule. Only a constant number of values is stored, so the method works on a stream that is too long for memory (keeping the last $m$ characters).' },
        { t: 'p', text: 'What should happen when the hashes agree? There are two honest answers:' },
        { t: 'table', head: ['', 'With verification', 'Without'], rows: [
          ['on equal hashes', 'compare the characters', 'report a match'],
          ['result', '**always correct**', 'wrong with probability $≤ (n − m + 1)(m − 1)/p$'],
          ['time', '$O(n + m + c · m)$ for $c$ hash hits; worst case $O(n · m)$', '**always** $O(n + m)$'],
          ['called', 'Las Vegas: right answer, random time', 'Monte Carlo: fixed time, small error'],
        ] },
        { t: 'p', text: '**Expected time with verification.** Let $occ$ be the number of true occurrences. Each causes a comparison of $m$ characters. The expected number of **false** hits is at most $(n − m + 1)(m − 1)/p$, which is far below 1 for $p = 2⁶¹ − 1$. So the expected time is $O(n + m + occ · m)$. If only the first occurrence is wanted, it is $O(n + m)$.' },
        { t: 'p', text: '**The worst case is not about bad luck.** Text "aaaa…a" and pattern "aa…a" with $m = n/2$ have $n/2 + 1$ true matches, so verification compares about $n²/4$ characters. Hash collisions play no part in it. If such inputs matter, use [KMP or Z](#kmp-and-z), or drop the verification and accept the error.' },
        { t: 'callout', tone: 'note', title: 'In practice', blocks: [
          { t: 'p', text: 'For **one** pattern, Python\'s `text.find(pattern)` is far better. With $n = 100,000$ and $m = 1000$ on random text over two letters, `find` took 0.4 ms, comparing slices 8 ms, and Rabin-Karp 24 ms. The rolling hash is worth writing when many strings of the same length take part: many patterns at once, or all windows of a text against each other.' },
        ] },
      ],
    },
    {
      id: 'search', title: 'Hashes and binary search', label: 'essential',
      blocks: [
        { t: 'p', text: '**Longest common prefix.** How many characters do the suffixes starting at $i$ and $j$ share? If the first $L$ characters agree, so do the first $L − 1$. The property "the prefixes of length $L$ are equal" is true up to the answer and false afterwards. That is what [binary search](#binary-search) needs, and each test is one hash comparison: $O(log n)$ in total.' },
        { t: 'p', text: '**Comparing two substrings lexicographically** follows at once: find the common prefix, then compare the next characters. $O(log n)$ instead of $O(n)$.' },
        { t: 'p', text: '**Longest repeated substring.** If some string of length $L$ occurs twice, so does its prefix of length $L − 1$. So binary search on $L$, and test each length by putting all windows of length $L$ into a set of hashes, $O(n)$ per test. In total $O(n log n)$, where a set of slices would copy $O(n · L)$ characters.' },
        { t: 'p', text: '**Palindromes.** Hash the string and its reverse. `s[l:r]` is a palindrome exactly when it equals its reverse, which is the substring of `s[::-1]` from $n − r$ to $n − l$. One comparison, $O(1)$.' },
      ],
    },
    {
      id: 'choose', title: 'When to use a hash, and when not', label: 'essential',
      blocks: [
        { t: 'table', head: ['Task', 'Tool', 'Why'], rows: [
          ['find one pattern', '`str.find`, or [KMP / Z](#kmp-and-z)', 'exact, $O(n + m)$ guaranteed for KMP / Z'],
          ['many patterns of one length', 'set of hashes', 'one pass over the text'],
          ['many patterns of any length', '[Aho–Corasick](#advanced-strings)', 'one pass for all lengths'],
          ['"are these two substrings equal?", many times', 'prefix hashes', '$O(1)$ after $O(n)$'],
          ['longest repeated substring', 'hash + binary search, or a [suffix array](#advanced-strings)', 'the suffix array is exact and answers more questions'],
          ['sequences of numbers, not text', 'prefix hashes', 'works for any list of nonnegative integers (add 1)'],
          ['security, integrity against attackers', 'SHA-256', 'polynomial hashes are easy to forge'],
        ] },
        { t: 'p', text: '**Strength:** one short idea replaces several specialised algorithms and combines well with binary search, sets and dynamic programming. **Weakness:** the answer is only probably right unless it is verified, and in Python the constant factor is large, because the loop runs in the interpreter.' },
        { t: 'p', text: '**Where it is used:** `rsync` finds unchanged blocks of a file with a rolling checksum and confirms them with a strong hash. Backup programs cut files where a rolling hash has a certain pattern, so that inserting one byte moves only one cut. Plagiarism detectors compare sets of window hashes.' },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { diagram: A([3, 1, 4, 1, 5, 9], [2, 3, 4]), caption: 'The digits 3 1 4 1 5 9. The marked substring 415 is the number $31415 − 31 · 10³$.' },
    { diagram: A([0, 3, 5, 2, 8, 7, 1], [2, 5], { l: 2, r: 5 }), caption: 'Their prefix hashes modulo 13. Only the two marked entries and one power of 10 are needed for the substring.' },
    { diagram: A([9, 3, 8, 4, 4, 4, 4], [6]), caption: 'Rabin-Karp for the pattern 26 in 31415926 with $p = 11$: the window hashes. The pattern has hash 4. Windows 3, 4 and 5 (15, 59, 92) are false hits, window 6 is the match.' },
  ],

  // F — code
  code: [
    {
      id: 'horner', title: 'The hash of one string',
      code: `P = (1 << 61) - 1                       # a prime

def poly_hash(s, base, p=P):
    h = 0
    for c in s:
        h = (h * base + ord(c)) % p     # shift by one place, append c
    return h

print(poly_hash('abc', 1000))           # 97098099
print(poly_hash('bca', 1000))           # 98099097
print(poly_hash('abc', 1), poly_hash('bca', 1))   # 294 294
print(poly_hash('Aa', 31), poly_hash('BB', 31))   # 2112 2112`,
      walkthrough: [
        { lines: [3, 7], text: 'Horner\'s rule. The remainder is taken at every step, so `h` stays below $p$ and each step is $O(1)$.' },
        { lines: [9, 10], text: 'With base 1000 the codes 97, 98, 99 are visible as "digits". The order of the characters matters.' },
        { lines: [11, 12], text: 'Two bad bases. With 1 the hash is the plain sum. With 31, "Aa" and "BB" collide.' },
      ],
      tests: [
        { input: "poly_hash('', 1000)", expected: '0' },
        { input: "poly_hash('b', 1000)", expected: '98' },
        { input: "poly_hash('abc', 10, 13) == (97 * 100 + 98 * 10 + 99) % 13", expected: 'True' },
      ],
    },
    {
      id: 'prefix-hash', title: 'Hash of any substring in O(1)',
      code: `import random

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
print(r.get(1, 4) == r.get(3, 6), r.get(0, 2) == r.get(2, 4))   # True False`,
      walkthrough: [
        { lines: [4, 5], text: 'The base is a class attribute: all objects share it. Hashes made with different bases cannot be compared.' },
        { lines: [9, 12], text: '`prefix[i]` is the hash of `s[:i]`, `power[i]` is $Bⁱ$.' },
        { lines: [14, 16], text: 'Shift the shorter prefix by $r − l$ places and subtract. Python\'s `%` returns a value in $0 … p − 1$ even if the difference is negative; in Java, Go or C you must add $p$ first.' },
        { lines: [20, 20], text: 'The same substring at two places has the same hash.' },
      ],
      tests: [
        { input: "SubstringHash('hello').get(2, 2)", expected: '0' },
        { input: "SubstringHash('abab').get(0, 2) == SubstringHash('xab').get(1, 3)", expected: 'True' },
        { input: "SubstringHash('abab').get(0, 2) == SubstringHash('abab').get(1, 3)", expected: 'False' },
      ],
    },
    {
      id: 'rabin-karp', title: 'Rabin-Karp',
      code: `import random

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
print(rabin_karp('aaaa', 'aa', verify=False))   # [0, 1, 2]`,
      walkthrough: [
        { lines: [6, 7], text: 'The empty pattern occurs at every position, as in `str.find`. A pattern longer than the text occurs nowhere.' },
        { lines: [8, 14], text: 'A fresh random base, and the hashes of the pattern and of the first window.' },
        { lines: [16, 18], text: 'The invariant is in the comment. The slice is compared only if the hashes agree; `and` stops early otherwise.' },
        { lines: [19, 20], text: 'Remove `text[i]` with its weight, shift, append `text[i + m]`. The last window has no successor.' },
      ],
      tests: [
        { input: "rabin_karp('abc', 'abcd')", expected: '[]' },
        { input: "rabin_karp('ab', '')", expected: '[0, 1, 2]' },
        { input: "rabin_karp('abc', 'c')", expected: '[2]' },
        { input: "rabin_karp('mississippi', 'issi')", expected: '[1, 4]' },
      ],
    },
    {
      id: 'lcp', title: 'Longest common prefix and comparison of suffixes',
      code: `import random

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
print(c.less(3, 1), c.less(0, 1))               # True False`,
      walkthrough: [
        { lines: [19, 25], text: 'Binary search for the last length at which the prefixes agree. `mid` is rounded up, so that `lo = mid` always makes progress.' },
        { lines: [28, 31], text: 'After $k$ common characters the next one decides. A slice of length 1 is the empty string at the end of the text, and the empty string is smaller than any character: a suffix that ends first is smaller.' },
      ],
      tests: [
        { input: "SuffixCompare('aaaa').lcp(0, 1)", expected: '3' },
        { input: "SuffixCompare('ab').lcp(0, 0)", expected: '2' },
        { input: "SuffixCompare('abcabd').lcp(0, 3)", expected: '2' },
        { input: "SuffixCompare('abcabd').less(0, 3)", expected: 'True' },
      ],
    },
    {
      id: 'thue-morse', title: 'Breaking the modulus 2⁶⁴ [Advanced]',
      code: `import random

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
print(sum(poly_hash(u, b, prime) == poly_hash(v, b, prime) for b in odd))       # 0`,
      walkthrough: [
        { lines: [9, 12], text: 'Two different strings of length 1024, built by the rule in the text.' },
        { lines: [14, 15], text: '100 random odd bases, 100 collisions: randomness does not help here.' },
        { lines: [16, 17], text: 'With a prime modulus the same strings are harmless: at most 1023 bases out of $2.3 · 10¹⁸$ are bad.' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'hash of one string', best: '$Θ(m)$', worst: '$Θ(m)$', space: '$O(1)$', why: 'One multiplication, addition and remainder of bounded numbers per character.' },
      { operation: 'prefix hashes and powers', best: '$Θ(n)$', worst: '$Θ(n)$', space: '$Θ(n)$', why: 'Two $O(1)$ updates per character.' },
      { operation: 'hash of a substring', best: '$O(1)$', worst: '$O(1)$', space: '$O(1)$', why: 'Two prefix values and one power, whatever the length.' },
      { operation: 'Rabin-Karp, verified', best: '$Θ(n + m)$', average: '$O(n + m + occ · m)$', worst: '$O(n · m)$', space: '$O(m)$ for the slice', why: 'Rolling is $O(1)$ per window; each hit costs $m$ comparisons; the expected number of false hits is at most $(n − m + 1)(m − 1)/p$.' },
      { operation: 'Rabin-Karp, not verified', best: '$Θ(n + m)$', worst: '$Θ(n + m)$', space: '$O(1)$', why: 'No character comparison at all; the answer may be wrong with the probability above.' },
      { operation: 'longest common prefix', worst: '$O(log n)$', space: '$O(1)$', why: 'Binary search over the length, one hash comparison per step.' },
      { operation: 'longest repeated substring', average: '$O(n log n)$', space: '$O(n)$', why: '$O(log n)$ lengths, each with $n$ rolling updates and expected $O(1)$ set operations.' },
    ],
    notes: [
      { t: 'p', text: '**The $O(1)$ of the arithmetic** relies on numbers below $p$. Without the remainder in every step, Python\'s integers would grow to $Θ(m)$ digits and one hash would cost $Θ(m²)$.' },
      { t: 'p', text: '**In CPython** one rolling step takes about 0.25 µs, while comparing two equal slices handles more than a thousand characters in that time. For short windows (up to some dozens of characters) a plain `set` of slices is often the better program.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Prefix hashes by hand', level: 'easy',
      problem: [{ t: 'p', text: 'Use the digits 3 1 4 1 5 9 themselves as character values, with $B = 10$ and $p = 13$. Compute the prefix hashes, and from them the hash of the substring 415 (indices 2 to 4).' }],
      steps: [
        { text: 'Horner: $0$; $0 · 10 + 3 = 3$; $3 · 10 + 1 = 31 ≡ 5$; $5 · 10 + 4 = 54 ≡ 2$; $2 · 10 + 1 = 21 ≡ 8$; $8 · 10 + 5 = 85 ≡ 7$; $7 · 10 + 9 = 79 ≡ 1$.', state: A([0, 3, 5, 2, 8, 7, 1]) },
        { text: 'The substring is `s[2:5]`: length 3. We need $10³ = 1000 = 76 · 13 + 12 ≡ 12$.' },
        { text: '$P[5] − P[2] · 10³ ≡ 7 − 5 · 12 = −53 ≡ −53 + 65 = 12$.', state: A([0, 3, 5, 2, 8, 7, 1], [2, 5], { l: 2, r: 5 }) },
        { text: 'Check: $415 = 31 · 13 + 12$. ✓ And without the modulus: $31415 − 31 · 1000 = 415$.' },
      ],
      takeaway: 'Prefix hashes are numbers read from the left. Shift the short prefix, then subtract.',
    },
    {
      title: 'Rabin-Karp with false hits', level: 'medium',
      problem: [{ t: 'p', text: 'Search the pattern 26 in the digits 3 1 4 1 5 9 2 6 with $B = 10$ and the (much too small) prime $p = 11$.' }],
      steps: [
        { text: 'Target: $26 ≡ 4$. First window: $31 ≡ 9$. The weight of the leading digit is $10¹ ≡ 10$.', state: A([3, 1, 4, 1, 5, 9, 2, 6], [0, 1]) },
        { text: 'Roll: remove 3, append 4: $(9 − 3 · 10) · 10 + 4 = −206$. Since $−206 + 19 · 11 = 3$, the hash is 3. Check: $14 ≡ 3$ ✓. Next: $41 ≡ 8$.', state: A([3, 1, 4, 1, 5, 9, 2, 6], [1, 2]) },
        { text: '$15 ≡ 4$: the hashes agree. Verification compares 15 with 26: a **false hit**. The same happens for $59 ≡ 4$ and $92 ≡ 4$.', state: A([3, 1, 4, 1, 5, 9, 2, 6], [3, 4]) },
        { text: '$26 ≡ 4$, and verification succeeds: match at index 6. Three of the six wrong windows were false hits.', state: A([3, 1, 4, 1, 5, 9, 2, 6], [6, 7]) },
        { text: 'Without verification the answer would have been $[3, 4, 5, 6]$. For a random base and $p = 11$ the bound for one comparison is $(m − 1)/p = 1/11$. With $p = 2⁶¹ − 1$ it is $4 · 10⁻¹⁹$.' },
      ],
      takeaway: 'A hash never misses a match. Verification removes the false ones; a large prime makes them so rare that they cost nothing.',
    },
    {
      title: 'Longest common prefix by binary search', level: 'medium',
      problem: [{ t: 'p', text: 'In "abracadabra", find the longest common prefix of the suffixes starting at 0 ("abracadabra") and at 7 ("abra"), using only hash comparisons.' }],
      steps: [
        { text: 'The shorter suffix has length $11 − 7 = 4$, so the answer lies in $0 … 4$.', state: A(['a', 'b', 'r', 'a', 'c', 'a', 'd', 'a', 'b', 'r', 'a'], [0, 7], { i: 0, j: 7 }) },
        { text: '`mid` = $(0 + 4 + 1) // 2 = 2$: compare the hashes of `s[0:2]` and `s[7:9]`: "ab" both times, equal. Now the answer lies in $2 … 4$.', state: A(['a', 'b', 'r', 'a', 'c', 'a', 'd', 'a', 'b', 'r', 'a'], [0, 1, 7, 8]) },
        { text: '`mid` = 3: "abr" both times, equal. Range $3 … 4$. `mid` = 4: "abra" both times, equal. Range $4 … 4$.', state: A(['a', 'b', 'r', 'a', 'c', 'a', 'd', 'a', 'b', 'r', 'a'], [0, 1, 2, 3, 7, 8, 9, 10]) },
        { text: 'The answer is 4 after three comparisons. The suffix at 7 ends there, so it is a prefix of the other one and therefore the smaller of the two.' },
      ],
      takeaway: 'Equality of prefixes is monotone in the length, so $log₂$ of the length many $O(1)$ tests suffice.',
    },
    {
      title: 'Longest repeated substring of "banana"', level: 'hard',
      problem: [{ t: 'p', text: 'Find the longest substring that occurs at least twice (occurrences may overlap) by binary search on the length.' }],
      steps: [
        { text: 'Lengths $0 … 5$ are possible: length 6 occurs only once. Length 0 always works.', state: A(['b', 'a', 'n', 'a', 'n', 'a']) },
        { text: '`mid` = 3: the windows are ban, ana, nan, ana. "ana" occurs at 1 and at 3: its hash is already in the set. Yes, so the answer is in $3 … 5$.', state: A(['b', 'a', 'n', 'a', 'n', 'a'], [1, 2, 3, 4, 5]) },
        { text: '`mid` = $(3 + 5 + 1) // 2 = 4$: bana, anan, nana: all different. The answer is in $3 … 3$.' },
        { text: 'Answer: length 3, "ana". Lengths 1, 2 and 5 were never tested. That is justified, because a repeated string of length $L$ contains a repeated string of every smaller length.' },
      ],
      takeaway: 'Binary search on the length, a set of rolling hashes as the test. The same frame solves the mastery challenge.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Subtracting prefixes without shifting', blocks: [
      { t: 'p', text: '`P[r] - P[l]` is the prefix **sum** formula. For hashes the short prefix must be multiplied by $Bʳ⁻ˡ$. Without it, the same substring gets different values at different places. Test: the two halves of "abcabc" must have equal hashes.' },
    ] },
    { kind: 'mistake', title: 'Giving a character the value 0', blocks: [
      { t: 'p', text: 'With `ord(c) - ord("a")`, "a", "aa" and "aaa" all have the hash 0. It does no harm while all compared strings have the same length, but it breaks a set with mixed lengths. Use `ord(c)` or add 1. The same holds for lists of numbers that may contain 0.' },
    ] },
    { kind: 'mistake', title: 'Different random bases for strings that are compared', blocks: [
      { t: 'p', text: 'If every object draws its own base, equal strings in two objects have different hashes, and the program misses matches. Draw the base once and share it.' },
    ] },
    { kind: 'mistake', title: 'A modulus that is too small, or no modulus at all', blocks: [
      { t: 'p', text: '$10⁹ + 7$ is fine for a few thousand comparisons, but 100,000 strings in a set collided 4.5 times on average. Use $2⁶¹ − 1$. Relying on 64-bit overflow is the modulus $2⁶⁴$, which one well-known pair of strings defeats for every odd base.' },
    ] },
    { kind: 'misconception', title: '"If the hashes are equal, the strings are equal"', blocks: [
      { t: 'p', text: 'There are infinitely many strings and only $p$ values. The correct statement: if the hashes **differ**, the strings differ; if they agree, the strings are equal except with a small probability that you can calculate, provided the base is random.' },
    ] },
    { kind: 'misconception', title: '"Rabin-Karp is quadratic only when there are collisions"', blocks: [
      { t: 'p', text: 'With verification, **true** matches cost $m$ comparisons each. "aaa…a" with a pattern of $n/2$ letters a is quadratic without a single collision.' },
    ] },
    { kind: 'edge-case', title: 'Boundaries', blocks: [
      { t: 'list', items: [
        'Pattern longer than the text: no windows. Without the check the initial loop reads past the end of the text.',
        'Empty pattern: decide what it should mean. $Bᵐ⁻¹$ would be a negative power.',
        'Negative remainders: outside Python, `(a - b) % p` can be negative. Add $p$ before comparing.',
        'Overflow: $p ≈ 2⁶¹$ needs 128-bit products; $p ≈ 10⁹$ needs 64-bit products.',
      ] },
    ] },
    { kind: 'interview-pitfall', title: 'Presenting a hash solution as certain', blocks: [
      { t: 'p', text: 'Interviewers wait for the word "collision". Say: "Equal hashes are a hint. With a random base and $p = 2⁶¹ − 1$, the error probability is at most the number of pairs times $m/p$; if we need certainty I verify the hits, or I use a suffix array." Also state the cost of the verification.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'string-matching', note: 'Rabin-Karp for one pattern, and above all for many patterns of the same length.' },
    { pattern: 'sliding-window', note: 'The rolling hash is a window whose summary is updated in $O(1)$ when one character leaves and one enters.' },
    { pattern: 'prefix-sum', note: 'Prefix hashes are prefix sums with a shift: precompute once, then any substring in $O(1)$.' },
    { pattern: 'binary-search-answer', note: 'Longest common prefix, longest repeated or common substring: the length is monotone, a set of hashes is the test.' },
    { pattern: 'hash-counting', note: 'Numbers stand for substrings as dictionary keys, without copying the substrings.' },
  ],

  // K — problems
  problems: [
    {
      id: 'string-hashing/equal-substrings', title: 'Equal substring queries', level: 'beginner', patterns: ['prefix-sum', 'string-matching'],
      statement: [{ t: 'p', text: 'Given a string `s` and queries `[a, b, L]`, decide for each query whether the substrings of length $L$ starting at $a$ and at $b$ are equal.' }],
      examples: [
        { input: "s = 'abcabcab', queries = [[0, 3, 5], [0, 1, 1], [1, 4, 3], [2, 2, 4]]", output: '[True, False, True, True]', explanation: '"abcab" occurs at 0 and at 3.' },
      ],
      constraints: ['$1 ≤ len(s), len(queries) ≤ 2 · 10⁵$', '$0 ≤ a, b$ and $a + L, b + L ≤ len(s)$'],
      hints: [
        'How long does one comparison of slices take in the worst case?',
        'Which numbers could you prepare so that each query compares two numbers?',
        'Prefix hashes. Remember the shift by $B^L$.',
      ],
      bruteForce: {
        idea: 'Compare the slices.',
        code: `def equal_substrings(s, queries):
    return [s[a:a + L] == s[b:b + L] for a, b, L in queries]`,
        time: '$O(q · n)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Compare the hashes of the substrings.',
        code: `import random

def equal_substrings(s, queries):
    p = (1 << 61) - 1
    base = random.randrange(p)
    prefix, power = [0], [1]
    for c in s:
        prefix.append((prefix[-1] * base + ord(c)) % p)
        power.append(power[-1] * base % p)

    def get(l, r):
        return (prefix[r] - prefix[l] * power[r - l]) % p

    return [get(a, a + L) == get(b, b + L) for a, b, L in queries]`,
        time: '$O(n + q)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '`get(l, r)` is exactly the polynomial hash of `s[l:r]`, so equal substrings always give `True`. Two different substrings of length $L$ give `True` with probability at most $(L − 1)/p$. For $2 · 10⁵$ queries of length at most $2 · 10⁵$, the union bound gives at most $4 · 10¹⁰ / (2.3 · 10¹⁸) < 2 · 10⁻⁸$ for an error anywhere.' },
      ],
      tests: [
        { input: "equal_substrings('abcabcab', [[0, 3, 5], [0, 1, 1], [1, 4, 3], [2, 2, 4]])", expected: '[True, False, True, True]' },
        { input: "equal_substrings('a', [[0, 0, 1]])", expected: '[True]' },
        { input: "equal_substrings('aaab', [[0, 1, 3], [0, 1, 2], [3, 0, 0]])", expected: '[False, True, True]' },
      ],
    },
    {
      id: 'string-hashing/repeated-dna', title: 'Repeated DNA sequences', level: 'easy', patterns: ['sliding-window', 'hash-counting', 'bit-manipulation'],
      statement: [{ t: 'p', text: 'A DNA string consists of the letters A, C, G and T. Return all substrings of length 10 that occur more than once (occurrences may overlap), sorted alphabetically.' }],
      examples: [
        { input: "s = 'AAAAACCCCCAAAAACCCCCCAAAAAGGGTTT'", output: "['AAAAACCCCC', 'CCCCCAAAAA']" },
        { input: "s = 'AAAAAAAAAAAAA'", output: "['AAAAAAAAAA']" },
      ],
      constraints: ['$1 ≤ len(s) ≤ 10⁵$'],
      hints: [
        'Slide a window of length 10 and remember what you have seen.',
        'There are only four letters. Which base is enough? How large is the largest value?',
        'Two bits per letter: 10 letters fit into 20 bits. No modulus, no collisions.',
      ],
      bruteForce: {
        idea: 'Compare every window with all others.',
        code: `def repeated_dna(s):
    n = len(s) - 9
    out = set()
    for i in range(n):
        for j in range(i + 1, n):
            if s[i:i + 10] == s[j:j + 10]:
                out.add(s[i:i + 10])
    return sorted(out)`,
        time: '$O(n²)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'A rolling code in base 4, which is exact.',
        code: `def repeated_dna(s):
    value = {'A': 0, 'C': 1, 'G': 2, 'T': 3}
    mask = (1 << 20) - 1                    # 10 letters of 2 bits
    code, seen, out = 0, set(), set()
    for i, c in enumerate(s):
        code = (code << 2 | value[c]) & mask    # shift, append, drop the oldest letter
        if i >= 9:
            if code in seen:
                out.add(s[i - 9:i + 1])
            seen.add(code)
    return sorted(out)`,
        time: '$O(n + r log r)$ for $r$ results', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'The code is the window read as a number in base 4, with $B = 4$ and the modulus $4¹⁰ = 2²⁰$: a shift by two bits is a multiplication by 4, and the mask removes the letter that left the window. All windows have length 10, and different windows are different numbers below $4¹⁰$. So the code is **injective**, there are no collisions, and nothing needs to be verified. The value 0 for A is harmless, because all lengths are equal.' },
        { t: 'p', text: 'A set of slices is also $O(n)$ here, as the length 10 is a constant. The rolling code is the version that generalises.' },
      ],
      tests: [
        { input: "repeated_dna('AAAAACCCCCAAAAACCCCCCAAAAAGGGTTT')", expected: "['AAAAACCCCC', 'CCCCCAAAAA']" },
        { input: "repeated_dna('AAAAAAAAAAAAA')", expected: "['AAAAAAAAAA']" },
        { input: "repeated_dna('ACGT')", expected: '[]' },
        { input: "repeated_dna('AAAAAAAAAA')", expected: '[]' },
      ],
    },
    {
      id: 'string-hashing/substring-with-hash', title: 'Find the substring with a given hash', level: 'medium', patterns: ['sliding-window', 'math'],
      statement: [
        { t: 'p', text: 'For lowercase strings let $val(a) = 1, …, val(z) = 26$. The hash of a string $t$ of length $k$ is $(val(t[0]) + val(t[1]) · power + … + val(t[k − 1]) · powerᵏ⁻¹)$ modulo `modulo`. Note that here the **first** character has the smallest weight.' },
        { t: 'p', text: 'Given `s`, `power`, `modulo`, `k` and `value`, return the **first** substring of length $k$ with this hash. It is guaranteed to exist. The modulus need not be prime.' },
      ],
      examples: [
        { input: "s = 'leetcode', power = 7, modulo = 20, k = 2, value = 0", output: "'ee'", explanation: '$5 + 5 · 7 = 40 ≡ 0$.' },
        { input: "s = 'fbxzaad', power = 31, modulo = 100, k = 3, value = 32", output: "'fbx'" },
      ],
      constraints: ['$1 ≤ k ≤ len(s) ≤ 2 · 10⁴$', '$1 ≤ power, modulo ≤ 10⁹$', '$0 ≤ value < modulo$'],
      hints: [
        'Moving the window to the right would require a division by `power`. Why is that a problem modulo `modulo`?',
        'Which direction turns the division into a multiplication?',
        'Go from right to left: multiply by `power`, add the new first character, subtract the one that leaves with its weight $powerᵏ$.',
      ],
      bruteForce: {
        idea: 'Compute the hash of each window from scratch.',
        code: `def sub_with_hash(s, power, modulo, k, value):
    for i in range(len(s) - k + 1):
        h, weight = 0, 1
        for c in s[i:i + k]:
            h = (h + (ord(c) - 96) * weight) % modulo
            weight = weight * power % modulo
        if h == value % modulo:
            return s[i:i + k]`,
        time: '$O(n · k)$', space: '$O(k)$',
      },
      optimized: {
        idea: 'Roll the window from right to left.',
        code: `def sub_with_hash(s, power, modulo, k, value):
    drop = pow(power, k, modulo)            # weight of the character that leaves
    h, best = 0, 0
    for i in range(len(s) - 1, -1, -1):
        h = h * power + ord(s[i]) - 96      # s[i] becomes the first character
        if i + k < len(s):
            h -= (ord(s[i + k]) - 96) * drop
        h %= modulo
        if i + k <= len(s) and h == value:
            best = i                        # the smallest such i is found last
    return s[best:best + k]`,
        time: '$O(n)$', space: '$O(k)$ for the result',
      },
      whyItWorks: [
        { t: 'p', text: 'Let $h$ be the hash of the window starting at $i + 1$. Putting $s[i]$ in front raises all weights by one power, so the hash of `s[i:i + k + 1]` is $h · power + val(s[i])$. Its last character has the weight $powerᵏ$; subtracting it leaves the window at $i$. Only multiplications, additions and subtractions are used, so any modulus works.' },
        { t: 'p', text: 'From left to right one would have to divide by `power`, and an inverse exists only if $gcd(power, modulo) = 1$ (see [Modular Arithmetic](#modular-arithmetic)). For power 2 and modulo 10 there is none.' },
        { t: 'p', text: 'The scan goes to the left, so the last hit it stores is the leftmost one. While fewer than $k$ characters have been read, nothing leaves and nothing is reported.' },
      ],
      tests: [
        { input: "sub_with_hash('leetcode', 7, 20, 2, 0)", expected: "'ee'" },
        { input: "sub_with_hash('fbxzaad', 31, 100, 3, 32)", expected: "'fbx'" },
        { input: "sub_with_hash('abab', 2, 10, 2, 5)", expected: "'ab'" },
        { input: "sub_with_hash('zz', 5, 1, 1, 0)", expected: "'z'" },
      ],
    },
    {
      id: 'string-hashing/echo-substrings', title: 'Distinct echo substrings', level: 'medium', patterns: ['string-matching', 'hash-counting'],
      statement: [{ t: 'p', text: 'An **echo** is a non-empty string of the form $w + w$. Return the number of different echo substrings of `text`.' }],
      examples: [
        { input: "text = 'abcabcabc'", output: '3', explanation: 'abcabc, bcabca and cabcab.' },
        { input: "text = 'leetcodeleetcode'", output: '2', explanation: 'ee and leetcodeleetcode.' },
      ],
      constraints: ['$1 ≤ len(text) ≤ 2000$', 'lowercase letters'],
      hints: [
        'An echo is determined by its start and the length of $w$. How many pairs are there?',
        'Comparing the two halves should be $O(1)$.',
        'To count different echoes, store something small that identifies $w$ instead of a copy of $w$.',
      ],
      bruteForce: {
        idea: 'Compare the halves as slices and store the echoes.',
        code: `def echo_substrings(text):
    n = len(text)
    out = set()
    for half in range(1, n // 2 + 1):
        for i in range(n - 2 * half + 1):
            if text[i:i + half] == text[i + half:i + 2 * half]:
                out.add(text[i:i + 2 * half])
    return len(out)`,
        time: '$O(n³)$', space: '$O(n²)$ characters (it is known that a string has fewer than $2n$ different echoes)',
      },
      optimized: {
        idea: 'Compare and store hashes, together with the length.',
        code: `import random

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
    return count`,
        time: '$O(n²)$ expected', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'All pairs (start, half length) are tested, about $n²/4$ of them. A pair is an echo exactly when its halves are equal. Two echoes of the same length are equal exactly when their first halves are, so the hash of the half identifies the echo within its length, and echoes of different lengths are different anyway.' },
        { t: 'p', text: '**Error.** There are at most $n²/4 = 10⁶$ comparisons of halves. In the sets there are at most $n$ values per length, so at most $n²/2$ pairs for each of the $n/2$ lengths, $2 · 10⁹$ in all. Each errs with probability at most $1000/p$: together below $10⁻⁶$.' },
      ],
      tests: [
        { input: "echo_substrings('abcabcabc')", expected: '3' },
        { input: "echo_substrings('leetcodeleetcode')", expected: '2' },
        { input: "echo_substrings('aaaa')", expected: '2' },
        { input: "echo_substrings('a')", expected: '0' },
      ],
    },
    {
      id: 'string-hashing/longest-duplicate', title: 'Longest duplicate substring', level: 'hard', patterns: ['binary-search-answer', 'string-matching'],
      statement: [{ t: 'p', text: 'Return the longest substring of `s` that occurs at least twice (occurrences may overlap). If there are several of the same length, return the one whose **second** occurrence begins first. If no character repeats, return the empty string. The answer must be certainly correct, not only probably.' }],
      examples: [
        { input: "s = 'banana'", output: "'ana'" },
        { input: "s = 'abcd'", output: "''" },
      ],
      constraints: ['$2 ≤ len(s) ≤ 3 · 10⁴$', 'lowercase letters'],
      hints: [
        'If a string of length 7 occurs twice, what about length 6?',
        'Binary search on the length. The test: do two windows of length $L$ agree? Use a rolling hash and a dictionary.',
        'For certainty, store the start positions for each hash and compare the characters when a hash repeats.',
      ],
      bruteForce: {
        idea: 'Try the lengths from long to short with a set of slices.',
        code: `def longest_duplicate(s):
    for L in range(len(s) - 1, 0, -1):
        seen = set()
        for i in range(len(s) - L + 1):
            w = s[i:i + L]
            if w in seen:
                return w
            seen.add(w)
    return ''`,
        time: '$O(n³)$', space: '$O(n²)$',
      },
      optimized: {
        idea: 'Binary search on the length with verified rolling hashes.',
        code: `import random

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
    return s[start:start + lo]`,
        time: '$O(n log n)$ expected', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Monotone:** if $w$ occurs at $i ≠ j$, then $w$ without its last character occurs at $i$ and $j$. So "some string of length $L$ repeats" is true up to a maximum and false beyond it.' },
        { t: 'p', text: '**Certain:** a window that occurred before has the same hash as its earlier copy, so its position is in the list and the comparison finds it: no repetition is missed. A false hit fails the comparison, and the search goes on. So every answer of `repeated` is right.' },
        { t: 'p', text: '**Cost:** the first true repetition ends the test, so at most one successful comparison of $L$ characters is made per length. By the pair bound, the expected number of false hits in a whole run is below $10⁻⁴$. That leaves $O(n)$ per length and $O(log n)$ lengths. `start` belongs to the last successful length, which is the final `lo`.' },
        { t: 'p', text: 'A [suffix array](#advanced-strings) with its LCP array solves the problem without any randomness.' },
      ],
      tests: [
        { input: "longest_duplicate('banana')", expected: "'ana'" },
        { input: "longest_duplicate('abcd')", expected: "''" },
        { input: "longest_duplicate('aaaaa')", expected: "'aaaa'" },
        { input: "longest_duplicate('abcxabdxabc')", expected: "'xab'" },
      ],
    },
    {
      id: 'string-hashing/chunked-palindrome', title: 'Longest chunked palindrome', level: 'interview', patterns: ['greedy', 'two-pointers', 'string-matching'],
      statement: [{ t: 'p', text: 'Split `text` into $k$ non-empty chunks $c₁, c₂, …, cₖ$ so that the sequence of chunks reads the same from both ends: $c₁ = cₖ$, $c₂ = cₖ₋₁$, and so on. Return the largest possible $k$.' }],
      examples: [
        { input: "text = 'ghiabcdefhelloadamhelloabcdefghi'", output: '7', explanation: '(ghi)(abcdef)(hello)(adam)(hello)(abcdef)(ghi)' },
        { input: "text = 'merchant'", output: '1' },
        { input: "text = 'antaprezatepzapreanta'", output: '11' },
      ],
      constraints: ['$1 ≤ len(text) ≤ 10⁵$', 'lowercase letters'],
      hints: [
        'Cut equal pieces from both ends. If several lengths are possible, which one should you take?',
        'Always the shortest. Try to prove it: what if an optimal solution starts with a longer chunk?',
        'Let a left piece and a right piece grow by one character each. Their hashes can both be updated in $O(1)$: one appends at the end, the other at the front.',
      ],
      bruteForce: {
        idea: 'Greedy with slices: the shortest equal prefix and suffix, again and again.',
        code: `def chunked_palindrome(text):
    count = 0
    while text:
        for L in range(1, len(text) // 2 + 1):
            if text[:L] == text[-L:]:
                count += 2
                text = text[L:-L]
                break
        else:
            return count + 1                # no equal ends: one chunk in the middle
    return count`,
        time: '$O(n²)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'The same greedy, with two growing hashes and verification.',
        code: `import random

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
    return count + 1 if 2 * start < n else count`,
        time: '$O(n)$ expected', space: '$O(n)$ for the slices',
      },
      whyItWorks: [
        { t: 'p', text: '**The shortest chunk is safe.** Let $a$ be the shortest string that is both a proper prefix and a suffix of the text. An optimal solution with at least two chunks starts and ends with some $x$, at least as long as $a$. If $x ≠ a$, then $a$ is a prefix of $x$ (both are prefixes of the text) and a suffix of $x$.' },
        { t: 'p', text: 'Can the two copies of $a$ inside $x$ overlap? Then the overlap would be a suffix of the first copy and a prefix of the second, so it would be a shorter string that is both a prefix and a suffix of $a$, and hence of the text. That contradicts the choice of $a$. So $x = a y a$ with $y$ possibly empty, and replacing $x$ by its parts at both ends gives **more** chunks. Hence an optimal solution starts with $a$. If the optimal solution were a single chunk although $a$ exists, the same argument with $x$ = the whole text gives a better one.' },
        { t: 'p', text: 'After removing $a$ from both ends the same question remains for the middle: induction. ∎' },
        { t: 'p', text: '**The hashes.** Appending is Horner\'s rule. Putting a character in front of a string of length $L$ adds its code times $Bᴸ$, which is `power`. Every accepted verification compares a chunk that is then removed, so all of them together cost $O(n)$. Characters that remain after the loop form one middle chunk.' },
      ],
      tests: [
        { input: "chunked_palindrome('ghiabcdefhelloadamhelloabcdefghi')", expected: '7' },
        { input: "chunked_palindrome('merchant')", expected: '1' },
        { input: "chunked_palindrome('antaprezatepzapreanta')", expected: '11' },
        { input: "chunked_palindrome('aaaa')", expected: '4' },
        { input: "chunked_palindrome('a')", expected: '1' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'trace', id: 'kc-prefix', prompt: [{ t: 'p', text: 'Digits are used directly as values. What does this print?' }], code: `s, B, p = [2, 7, 1, 8], 10, 7
P = [0]
for d in s:
    P.append((P[-1] * B + d) % p)
print(P, (P[3] - P[1] * B**2) % p, 71 % 7)`, answer: '[0, 2, 6, 5, 2] 1 1',
        why: '$2$; $27 ≡ 6$; $61 ≡ 5$; $58 ≡ 2$. The substring of indices 1 and 2 is 71: $5 − 2 · 100 = −195 ≡ 1$, because $−195 + 196 = 1$. Directly: $71 = 70 + 1$.' },
      { type: 'truefalse', id: 'kc-direction', prompt: [{ t: 'p', text: 'If two strings have different polynomial hashes (same base, same modulus), they are certainly different.' }], answer: true, why: 'Equal strings go through the same calculation and get equal hashes. Only the other conclusion, from equal hashes to equal strings, can be wrong.' },
      { type: 'mcq', id: 'kc-roll', prompt: [{ t: 'p', text: 'A window of length $m$ has the hash $h$. What is the hash of the window one step to the right, if $x$ leaves and $y$ enters?' }], options: [
        { text: '$(h − x · Bᵐ⁻¹) · B + y$', correct: true, why: 'Remove the leading term, shift by one place, append.' },
        { text: '$(h − x) · B + y$', correct: false, why: 'The leading character has the weight $Bᵐ⁻¹$, not 1.' },
        { text: '$(h − x · Bᵐ) · B + y$', correct: false, why: 'Off by one: in a window of length $m$ the first weight is $Bᵐ⁻¹$. (With the power $Bᵐ$ the subtraction must come **after** the shift.)' },
        { text: '$h · B + y − x$', correct: false, why: 'After the shift, $x$ has the weight $Bᵐ$ and would have to be removed with that weight.' },
      ] },
    ],
    mcqs: [
      { type: 'mcq', id: 'mcq-bound', prompt: [{ t: 'p', text: 'Why is the collision probability of two different strings of length $m$ at most $(m − 1)/p$?' }], options: [
        { text: 'The difference of the hashes is a nonzero polynomial in $B$ of degree at most $m − 1$, and it has at most $m − 1$ roots modulo a prime.', correct: true, why: 'A collision happens exactly when the random base is one of these roots.' },
        { text: 'There are $m − 1$ positions in which the strings can differ.', correct: false, why: 'They can differ in up to $m$ positions, and the number of different positions does not matter. The degree does.' },
        { text: 'The hash values are uniformly distributed over $0 … p − 1$ for every pair of strings.', correct: false, why: 'That would give $1/p$, and it is not true in general: "abc" and "bca" have two bad bases, not one.' },
        { text: 'By the birthday paradox.', correct: false, why: 'That concerns many strings. Here there is a single pair.' },
      ] },
      { type: 'mcq', id: 'mcq-fixed', prompt: [{ t: 'p', text: 'A web service hashes user strings with the fixed values $B = 131$, $p = 10⁹ + 7$, published in its source code. What is the problem?' }], options: [
        { text: 'Anyone can produce colliding strings: about 40,000 random strings contain a colliding pair.', correct: true, why: 'The theorem needs a base chosen independently of the strings. Here the strings can be chosen after the base is known.' },
        { text: '131 is too small; $B$ must be larger than $p$.', correct: false, why: 'Bases are residues modulo $p$, so larger ones add nothing. The problem is that the base is known.' },
        { text: '$10⁹ + 7$ is not prime.', correct: false, why: 'It is prime.' },
        { text: 'Nothing, because $1/p$ is only $10⁻⁹$.', correct: false, why: 'That is the probability for strings chosen without knowledge of the base, for one pair. An attacker chooses.' },
      ] },
      { type: 'complexity', id: 'cx-verify', prompt: [{ t: 'p', text: 'Rabin-Karp **with** verification reports all occurrences of "a" · $(n/2)$ in "a" · $n$. How long does it take?' }], options: [
        { text: '$Θ(n²)$', correct: true, why: '$n/2 + 1$ true matches with $n/2$ character comparisons each.' },
        { text: '$Θ(n)$', correct: false, why: 'True for the version without verification.' },
        { text: '$Θ(n log n)$', correct: false, why: 'Nothing is halved here.' },
        { text: '$Θ(n)$ expected, because collisions are rare', correct: false, why: 'Collisions are rare, but these are true matches, and they are verified as well.' },
      ] },
      { type: 'mcq', id: 'mcq-birthday', prompt: [{ t: 'p', text: 'You store the hashes of $10⁶$ different strings in a set. Hashes behave like random numbers modulo $p ≈ 10⁹$. About how many colliding pairs do you expect?' }], options: [
        { text: '500', correct: true, why: '$k²/(2p) = 10¹²/(2 · 10⁹)$.' },
        { text: '0.001', correct: false, why: 'That is $k/p$: the comparison of $10⁶$ strings with one other string.' },
        { text: '1', correct: false, why: 'That happens near $k ≈ √(2p) ≈ 45,000$.' },
        { text: '0, because $10⁶ < 10⁹$', correct: false, why: 'The pigeonhole principle only says when collisions are certain. The birthday paradox says that they appear much earlier.' },
      ] },
      { type: 'mcq', id: 'mcq-lcp', prompt: [{ t: 'p', text: 'Which property allows a binary search for the longest common prefix with hashes?' }], options: [
        { text: 'If the prefixes of length $L$ are equal, so are those of every smaller length.', correct: true, why: 'The tests are true up to the answer and false beyond it.' },
        { text: 'Hash values grow with the length of the prefix.', correct: false, why: 'Modulo $p$ they jump around, and no order of hash values is used.' },
        { text: 'The characters of the string are sorted.', correct: false, why: 'The search runs over lengths, not over characters.' },
        { text: 'Two different prefixes never collide.', correct: false, why: 'They may, with small probability. And without monotonicity this would not help.' },
      ] },
    ],
    conceptual: [
      { id: 'con-substring', question: 'Derive the formula for the hash of `s[l:r]` from prefix hashes, and explain why the shift is necessary.',
        modelAnswer: [{ t: 'p', text: '$P[r]$ is the sum of $s[i] · Bʳ⁻¹⁻ⁱ$ for $i < r$. The terms with $i < l$ are $s[i] · Bˡ⁻¹⁻ⁱ · Bʳ⁻ˡ$ and add up to $P[l] · Bʳ⁻ˡ$. The others are exactly the hash of `s[l:r]`, as the character at index $i$ has $r − 1 − i$ characters after it, both in the prefix and in the substring. So $H(s[l:r]) = P[r] − P[l] · Bʳ⁻ˡ$. Reading $r − l$ more characters multiplied the contribution of the first $l$ characters by $Bʳ⁻ˡ$; the shift makes the two contributions equal so that they cancel. As with digits: $31415 − 31 · 1000 = 415$.' }],
        rubric: ['Splits the sum at l.', 'Identifies the factor $Bʳ⁻ˡ$.', 'Matches the exponents of the substring.'] },
      { id: 'con-random', question: 'State the collision theorem precisely. What exactly is random, and what goes wrong with (1) a fixed base and (2) the modulus $2⁶⁴$?',
        modelAnswer: [{ t: 'p', text: 'For any two fixed different strings of length $m$ and a base drawn uniformly from $0 … p − 1$, with $p$ prime, independently of the strings, the hashes agree with probability at most $(m − 1)/p$, because a nonzero polynomial of degree $m − 1$ has at most $m − 1$ roots. Only the base is random; the strings may be the worst possible. (1) With a fixed known base, the strings can be chosen to fit: hashing about $√p$ random strings yields a collision, so the independence is lost. (2) Modulo $2⁶⁴$ the root bound fails, since a product can be 0 without a factor 0. The Thue–Morse strings of length 1024 collide for every odd base, so randomness does not help.' }],
        rubric: ['Base random, strings arbitrary but independent.', 'Root counting needs a prime.', 'Birthday attack.', 'Composite modulus breaks the root bound.'] },
      { id: 'con-verify', question: 'When would you verify hash hits, and when not? Compare guarantee and cost.',
        modelAnswer: [{ t: 'p', text: 'Verification makes the result certain and the time random: expected $O(n + m)$ plus $m$ per true match, up to $O(n · m)$ if there are many. It is right when hits are few or when we stop at the first, as in the longest duplicate substring. Without verification the time is always linear and the result wrong with probability at most (number of compared pairs) $· (m − 1)/p$. It is right when true matches are many and long, or when the original strings are no longer available, and when a computed error such as $10⁻⁸$ is acceptable. If both certainty and worst-case linear time are required, use KMP or Z.' }],
        rubric: ['Certain result vs certain time.', 'Cost of true matches.', 'Names an exact alternative.'] },
    ],
    codingExercises: [
      { id: 'ex-windows', prompt: [{ t: 'p', text: 'Write `common_window(a, b, m)`: return the smallest index $i$ such that `a[i:i + m]` occurs somewhere in `b`, or $−1$. Use rolling hashes with one shared random base ($1 ≤ m$; $m$ may be larger than the strings). Expected time $O(len(a) + len(b))$ without verification.' }],
        starterCode: `import random

def common_window(a, b, m):
    # your code here
    pass`,
        solution: `import random

def common_window(a, b, m):
    p = (1 << 61) - 1
    base = random.randrange(p)
    drop = pow(base, m, p)                  # weight of the leaving character after the shift

    def windows(s):
        h, out = 0, []
        for i, c in enumerate(s):
            h = h * base + ord(c)
            if i >= m:
                h -= ord(s[i - m]) * drop
            h %= p
            if i >= m - 1:
                out.append(h)
        return out

    known = set(windows(b))
    return next((i for i, h in enumerate(windows(a)) if h in known), -1)`,
        tests: [
          { input: "common_window('xxabcy', 'zabcz', 3)", expected: '2' },
          { input: "common_window('abc', 'def', 1)", expected: '-1' },
          { input: "common_window('ab', 'ab', 3)", expected: '-1' },
          { input: "common_window('ab', 'xab', 2)", expected: '0' },
        ] },
      { id: 'ex-rotation', prompt: [{ t: 'p', text: 'Write `least_rotation(s)`: return the lexicographically smallest rotation of a non-empty string, for example "ana" + "ban" for "banana" → "abanan". Keep the best start so far and compare it with each other start by hash and binary search on the doubled string: $O(n log n)$.' }],
        starterCode: `import random

def least_rotation(s):
    # your code here
    pass`,
        solution: `import random

def least_rotation(s):
    n, t, p = len(s), s + s, (1 << 61) - 1
    base = random.randrange(p)
    prefix, power = [0], [1]
    for c in t:
        prefix.append((prefix[-1] * base + ord(c)) % p)
        power.append(power[-1] * base % p)

    def get(l, r):
        return (prefix[r] - prefix[l] * power[r - l]) % p

    best = 0
    for i in range(1, n):
        lo, hi = 0, n                       # common prefix of the rotations best and i
        while lo < hi:
            mid = (lo + hi + 1) // 2
            if get(best, best + mid) == get(i, i + mid):
                lo = mid
            else:
                hi = mid - 1
        if lo < n and t[i + lo] < t[best + lo]:
            best = i
    return t[best:best + n]`,
        tests: [
          { input: "least_rotation('banana')", expected: "'abanan'" },
          { input: "least_rotation('aaaa')", expected: "'aaaa'" },
          { input: "least_rotation('z')", expected: "'z'" },
          { input: "least_rotation('cbabab')", expected: "'ababcb'" },
        ] },
      { id: 'ex-palindromes', prompt: [{ t: 'p', text: 'Write `palindrome_queries(s, queries)`: for each `[l, r]` (half-open, $l ≤ r$) decide in $O(1)$ whether `s[l:r]` is a palindrome. Hash `s` and its reverse with the **same** base.' }],
        starterCode: `import random

def palindrome_queries(s, queries):
    # your code here
    pass`,
        solution: `import random

def palindrome_queries(s, queries):
    n, p = len(s), (1 << 61) - 1
    base = random.randrange(p)
    power = [1]
    for _ in s:
        power.append(power[-1] * base % p)

    def prefixes(t):
        out = [0]
        for c in t:
            out.append((out[-1] * base + ord(c)) % p)
        return out

    forward, backward = prefixes(s), prefixes(s[::-1])

    def get(prefix, l, r):
        return (prefix[r] - prefix[l] * power[r - l]) % p

    return [get(forward, l, r) == get(backward, n - r, n - l) for l, r in queries]`,
        tests: [
          { input: "palindrome_queries('abacab', [[0, 3], [0, 6], [1, 6], [2, 4], [5, 5]])", expected: '[True, False, True, False, True]' },
          { input: "palindrome_queries('aa', [[0, 2], [0, 1]])", expected: '[True, True]' },
        ] },
    ],
    masteryChallenge: {
      id: 'string-hashing/common-subpath', title: 'Longest common subpath', level: 'interview', patterns: ['binary-search-answer', 'string-matching', 'hash-counting'],
      statement: [
        { t: 'p', text: 'There are $n$ cities, numbered from 0, and some friends. The $i$-th friend visited the cities in the list `paths[i]`, in this order (cities may repeat, but not twice in a row).' },
        { t: 'p', text: 'Return the length of the longest **contiguous** sequence of cities that occurs in the path of **every** friend, or 0. Give a bound for the probability that your answer is wrong.' },
      ],
      examples: [
        { input: 'n = 5, paths = [[0, 1, 2, 3, 4], [2, 3, 4], [4, 0, 1, 2, 3]]', output: '2', explanation: 'The common sequence is [2, 3].' },
        { input: 'n = 3, paths = [[0], [1], [2]]', output: '0' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁵$', '$2 ≤ len(paths) ≤ 10⁵$', 'the total length of all paths is at most $10⁵$'],
      hints: [
        'If a sequence of length $L$ is common to all, what about length $L − 1$?',
        'For a fixed length: one set of window hashes per path, and the intersection of the sets.',
        'All paths must use the same base. City 0 must not become the value 0 if lengths could be mixed; adding 1 is a good habit.',
      ],
      bruteForce: {
        idea: 'For each length from long to short, intersect the sets of windows as tuples.',
        code: `def longest_common_subpath(n, paths):
    for L in range(min(map(len, paths)), 0, -1):
        common = None
        for path in paths:
            windows = {tuple(path[i:i + L]) for i in range(len(path) - L + 1)}
            common = windows if common is None else common & windows
        if common:
            return L
    return 0`,
        time: '$O(S · M²)$ for total length $S$ and shortest path $M$', space: '$O(S · M)$',
      },
      optimized: {
        idea: 'Binary search on the length, sets of rolling hashes.',
        code: `import random

def longest_common_subpath(n, paths):
    p = (1 << 61) - 1
    base = random.randrange(p)
    paths = sorted(paths, key=len)          # the shortest path gives the smallest first set

    def windows(path, L, drop):
        h = 0
        for i, city in enumerate(path):
            h = h * base + city + 1
            if i >= L:
                h -= (path[i - L] + 1) * drop
            h %= p
            if i >= L - 1:
                yield h

    def common(L):
        drop = pow(base, L, p)
        shared = set(windows(paths[0], L, drop))
        for path in paths[1:]:
            shared = {h for h in windows(path, L, drop) if h in shared}
            if not shared:
                return False
        return True

    lo, hi = 0, len(paths[0])
    while lo < hi:
        mid = (lo + hi + 1) // 2
        if common(mid):
            lo = mid
        else:
            hi = mid - 1
    return lo`,
        time: '$O(S log M)$ expected', space: '$O(M)$ besides the input',
      },
      whyItWorks: [
        { t: 'p', text: '**Monotone.** A common sequence of length $L$ contains a common sequence of length $L − 1$. So the feasible lengths are $0, 1, …, answer$, and binary search finds the largest.' },
        { t: 'p', text: '**The test.** After each path, `shared` contains the hashes of windows that occurred in all paths so far. If a window is common to all paths, its hash is the same in each of them and survives. So a feasible length is **never** rejected. The only possible error is to accept an infeasible length, when windows with different contents share a hash.' },
        { t: 'p', text: '**Error bound.** For one length there are at most $S = 10⁵$ windows, so at most $S²/2 = 5 · 10⁹$ pairs. Each pair of different windows collides with probability at most $(L − 1)/p < 10⁵ / (2.3 · 10¹⁸)$. The union bound gives $2.2 · 10⁻⁴$ per length, and with at most 17 lengths less than $0.004$. This is a very careful bound: with the typical probability $1/p$ per pair it is about $4 · 10⁻⁸$. If more certainty is needed, remember a position per hash and verify the final answer, or use a second independent base: the probabilities multiply.' },
        { t: 'p', text: '**Cost.** Each length is $O(1)$ per city of input plus expected $O(1)$ per set operation, so $O(S)$, and there are $O(log M)$ lengths, where $M$ is the length of the shortest path. The first set has at most $M$ entries, and the sets never grow.' },
      ],
      tests: [
        { input: 'longest_common_subpath(5, [[0, 1, 2, 3, 4], [2, 3, 4], [4, 0, 1, 2, 3]])', expected: '2' },
        { input: 'longest_common_subpath(3, [[0], [1], [2]])', expected: '0' },
        { input: 'longest_common_subpath(5, [[0, 1, 2, 3, 4], [4, 3, 2, 1, 0]])', expected: '1' },
        { input: 'longest_common_subpath(2, [[0, 1, 0, 1], [1, 0, 1], [0, 1, 0, 1, 0]])', expected: '3' },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      '**Polynomial hash:** $H(s) = s[0] · Bᵐ⁻¹ + … + s[m − 1]$ modulo a prime $p$; Horner: $h = h · B + c$. No character gets the value 0.',
      '**Any substring in $O(1)$:** $H(s[l:r]) = P[r] − P[l] · Bʳ⁻ˡ$. Prefix sums with a shift.',
      '**One-sided error:** different hashes prove different strings. Equal hashes only suggest equality.',
      '**Collision bound:** for a random base, two different strings of length $m$ collide with probability at most $(m − 1)/p$, the number of roots of a polynomial of degree $m − 1$.',
      '**Birthday bound:** $k$ strings have $k²/2$ pairs. $p ≈ 10⁹$ fails near 40,000 strings; use $p = 2⁶¹ − 1$ or two hashes.',
      '**Random base:** a known base can be attacked in $√p$ steps; the modulus $2⁶⁴$ fails for every base (Thue–Morse).',
      '**Rabin-Karp:** roll with $(h − x · Bᵐ⁻¹) · B + y$. Verified: always right, expected $O(n + m + occ · m)$. Not verified: always $O(n + m)$, tiny error.',
      '**With binary search:** longest common prefix in $O(log n)$; longest repeated or common substring in $O(n log n)$.',
    ],
    complexity: [
      { operation: 'prefix hashes', worst: '$Θ(n)$', space: '$Θ(n)$', why: 'One step of Horner\'s rule per character.' },
      { operation: 'compare two substrings', worst: '$O(1)$', why: 'Two hashes from stored prefixes.' },
      { operation: 'Rabin-Karp', average: '$O(n + m + occ · m)$', worst: '$O(n · m)$', why: 'Every true match is verified; without verification $O(n + m)$.' },
      { operation: 'longest common prefix', worst: '$O(log n)$', why: 'Binary search over the length.' },
    ],
    templates: [
      { id: 'tpl-hash', title: 'Prefix hashes', code: `import random
P = (1 << 61) - 1
BASE = random.randrange(P)              # once, shared by all strings

def build(s):
    prefix, power = [0], [1]
    for c in s:
        prefix.append((prefix[-1] * BASE + ord(c)) % P)
        power.append(power[-1] * BASE % P)
    return prefix, power

def get(prefix, power, l, r):           # hash of s[l:r]
    return (prefix[r] - prefix[l] * power[r - l]) % P` },
      { id: 'tpl-roll', title: 'All window hashes of length m', code: `import random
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
            yield h                     # window s[i - m + 1:i + 1]` },
    ],
  },

  flashcards: [
    { id: 'fc-formula', front: 'Hash of `s[l:r]` from prefix hashes?', back: '$P[r] − P[l] · Bʳ⁻ˡ$ modulo $p$. Shift the short prefix, then subtract.' },
    { id: 'fc-roll', front: 'Rolling update: $x$ leaves, $y$ enters a window of length $m$?', back: '$h′ = (h − x · Bᵐ⁻¹) · B + y$ modulo $p$.' },
    { id: 'fc-bound', front: 'Collision probability of two different strings of length $m$?', back: 'At most $(m − 1)/p$ for a random base and prime $p$: the difference is a polynomial with at most $m − 1$ roots.' },
    { id: 'fc-birthday', front: 'Expected collisions among $k$ hashes modulo $p$?', back: 'About $k²/(2p)$. $k = 10⁵$: 5 for $p ≈ 10⁹$, $2 · 10⁻⁹$ for $2⁶¹ − 1$.' },
    { id: 'fc-base', front: 'Why a random base?', back: 'The bound holds for strings chosen independently of the base. With a known base, about $√p$ random strings give a collision.' },
    { id: 'fc-overflow', front: 'Why not let 64-bit integers overflow?', back: '$2⁶⁴$ is not prime. The Thue–Morse strings of length 1024 collide for every odd base.' },
    { id: 'fc-verify', front: 'Rabin-Karp with and without verification?', back: 'With: always correct, worst case $O(n · m)$ from many true matches. Without: always $O(n + m)$, error at most $(n − m + 1)(m − 1)/p$.' },
    { id: 'fc-dup', front: 'Longest repeated substring with hashes?', back: 'Binary search on the length (monotone); test with a set of window hashes; $O(n log n)$ expected.' },
  ],
};
