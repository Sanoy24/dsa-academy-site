// Chapter 49 · Bit Manipulation. Data only (schema v1).
// Chapter 4 (math-foundations) taught powers of two, `bit_length` and the XOR version of "missing
// number"; chapter 40 (prefix-sums) listed prefix XOR as an invertible prefix operation; chapter 27
// (tries) previewed the binary trie for maximum XOR. This chapter teaches the machinery: binary and
// the six operators (with Python's floor shifts and the C/JS precedence trap), two's complement and
// how Python's unbounded ints differ (masking with 0xFFFFFFFF, converting back to signed), single-bit
// operations, x & (x − 1) and lowbit x & −x with proofs, XOR as a group (single number, two singles,
// XOR of 1..n by n % 4), integers as sets (subset enumeration, submask enumeration with the 3ⁿ
// bound), and [Advanced] Gosper's hack and when bit tricks are not faster in Python.

const A = (values, highlight = [], pointers = {}) => ({ kind: 'array', values, highlight, pointers });
const bits = (x, w = 8) => x.toString(2).padStart(w, '0').split('');

export default {
  schemaVersion: 1,
  id: 'bit-manipulation',

  // A — objectives
  objectives: [
    'Read and write integers in binary, and use the six bitwise operators (`&`, `|`, `^`, `~`, `<<`, `>>`) knowing exactly what each does in Python, including on negative numbers.',
    'Explain **two\'s complement**, why $−x = ~x + 1$, and how Python\'s arbitrary-precision integers differ from 32-bit machine integers; simulate 32-bit arithmetic with `& 0xFFFFFFFF` and convert the result back to a signed value.',
    'Test, set, clear and toggle bit $i$; prove that `x & (x - 1)` clears the lowest set bit and `x & -x` isolates it, and use them for power-of-two tests and popcount.',
    'Use the algebra of XOR ($x ^ x = 0$, $x ^ 0 = x$, associative and commutative) to find unpaired elements, range XORs and two unique numbers, with proofs.',
    'Represent subsets of $n$ items as integers: enumerate all $2ⁿ$ subsets and all submasks of a mask, and prove the $3ⁿ$ bound for "every submask of every mask".',
    'Judge when bit tricks actually help in Python and when a clear built-in (`int.bit_count`, `set`) is better.',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'math-foundations': 'You need powers of two ($k$ bits hold $2ᵏ$ values), `n.bit_length()` $= ⌊log₂ n⌋ + 1$, floor division `//` and Python\'s `%` (sign of the divisor), and the counting fact that $n$ items have $2ⁿ$ subsets.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'A hotel corridor has 8 rooms and a panel of 8 light switches by the lift, one per room: up means occupied. The whole state of the corridor is one row of 8 ups and downs, which is an 8-bit number. "Is room 5 occupied?" is a look at one switch. "Which rooms are occupied in both of two corridors?" is a switch-by-switch comparison, done on all 8 at once. That is what bitwise operators do: they treat an integer as a **row of independent switches** and act on every switch in one machine instruction.' },
    { t: 'p', text: 'Three things make this worth a chapter. Integers are stored in binary, so some questions (is $n$ a power of two? which bit is the lowest one set?) have one-line answers that are easy to get subtly wrong. **XOR** has an algebra that finds an unpaired element in $O(1)$ space. And a set of up to about 20 items fits in one integer, so "all subsets" becomes `for mask in range(1 << n)` and a set of chosen items becomes a dictionary key. Python adds one twist: its integers have no fixed width, so negative numbers behave as if they had **infinitely many** leading 1 bits, and code ported from Java or C++ can loop forever.' },
    { t: 'predict', prompt: 'In Python, what is `12 & 10`? (12 is `1100` in binary, 10 is `1010`.)', accept: ['8'], numeric: true, placeholder: 'a number', explain: '**8**. `&` keeps a bit only where **both** numbers have a 1: `1100 & 1010 = 1000`, which is 8. For comparison, `12 | 10 = 1110 = 14` and `12 ^ 10 = 0110 = 6`.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'binary', title: 'Binary and the six operators', label: 'essential',
      blocks: [
        { t: 'p', text: 'A non-negative integer is a sum of distinct powers of two: $104 = 64 + 32 + 8 = 2⁶ + 2⁵ + 2³$, written `1101000`. **Bit $i$** is the digit worth $2ⁱ$; bit 0 is the rightmost (least significant). In Python, `bin(104)` gives `\'0b1101000\'`, `0b1101000` is a literal, `int(\'1101000\', 2)` parses, and `format(104, \'08b\')` pads to 8 digits: `01101000`.' },
        { t: 'figure', diagram: A(bits(104), [1, 2, 4], { 'b6': 1, 'b3': 4 }), caption: '104 as 8 bits, most significant first. The set bits are bits 6, 5 and 3 (the highlighted cells): $64 + 32 + 8$. Index $j$ in the figure is bit $7 − j$.' },
        { t: 'table', head: ['operator', 'meaning, bit by bit', '`12` (`1100`) with `10` (`1010`)'], rows: [
          ['`a & b` (and)', '1 where both are 1', '`1000` = 8'],
          ['`a | b` (or)', '1 where at least one is 1', '`1110` = 14'],
          ['`a ^ b` (xor)', '1 where they differ', '`0110` = 6'],
          ['`~a` (not)', 'flip every bit; in Python $~a = −a − 1$', '`~12` = −13'],
          ['`a << k`', 'shift left $k$ places: $a · 2ᵏ$', '`12 << 2` = 48'],
          ['`a >> k`', 'shift right $k$ places: $⌊a / 2ᵏ⌋$', '`12 >> 2` = 3'],
        ], caption: 'Each operator works on every bit position independently (shifts move them). All six run in $O(1)$ on machine-sized integers; on Python\'s big integers they cost $O(number of bits)$.' },
        { t: 'p', text: '**Shifts are multiplication and floor division.** `x << k` is $x · 2ᵏ$ and `x >> k` is $⌊x / 2ᵏ⌋$, i.e. `x // 2**k`, **for negative $x$ too**: `-5 >> 1` is $−3$ (floor of $−2.5$), not $−2$. That matches Python\'s `//`, and differs from C\'s integer division, which rounds towards zero.' },
        { t: 'callout', tone: 'warning', title: 'Precedence: Python is safe here, C, Java and JavaScript are not', blocks: [
          { t: 'p', text: 'In Python, comparisons bind **more loosely** than `&`, `|`, `^`, so `x & 1 == 0` means `(x & 1) == 0`, as intended. In C, Java and JavaScript `==` binds **tighter**, so `x & 1 == 0` means `x & (1 == 0)`, which is `x & 0`: always 0 (Node prints `0` for both `5 & 1 == 0` and `4 & 1 == 0`). Shifts bind more loosely than arithmetic in all these languages: `1 << n - 1` is `1 << (n - 1)`. Parenthesise every mixed expression; it costs nothing and survives translation.' },
        ] },
      ],
    },
    {
      id: 'twos', title: 'Negative numbers: two\'s complement, and Python\'s infinite sign bits', label: 'essential',
      blocks: [
        { t: 'p', text: 'Hardware stores a $w$-bit signed integer in **two\'s complement**: the top bit is worth $−2^(w − 1)$ instead of $+2^(w − 1)$, and the others keep their usual weights. With $w = 8$, `11111011` is $−128 + 64 + 32 + 16 + 8 + 2 + 1 = −5$. The range is $−2^(w − 1) … 2^(w − 1) − 1$ ($−128 … 127$ for 8 bits, $−2³¹ … 2³¹ − 1$ for 32). Its great virtue: adding the bit patterns as if they were unsigned, and dropping the carry out of the top, gives the correct signed answer, so one adder circuit serves both.' },
        { t: 'callout', tone: 'proof', title: 'Why −x = ~x + 1', blocks: [
          { t: 'p', text: '$x$ and $~x$ have opposite bits in every position, so $x + ~x$ is the pattern of all 1s, which in two\'s complement is $−1$ (for 8 bits: $−128 + 127$). Hence $~x = −1 − x$ and $−x = ~x + 1$. Example: $5 = 00000101$, $~5 = 11111010$, plus 1 is $11111011 = −5$. ∎ Python uses the same identity by definition: `~x == -x - 1` for every integer.' },
        ] },
        { t: 'p', text: '**Python has no fixed width.** Its integers grow as needed, so `2**100` is exact and nothing overflows. For bitwise operations, Python behaves as if every integer were in two\'s complement with **infinitely many** bits: a non-negative number has infinitely many leading 0s, a negative one infinitely many leading 1s. So `-1` is `…1111`, `-5 & 0xFF` is `0b11111011` = 251, and `-1 >> 10` is still $−1$ (shifting in more 1s). One display trap: `bin(-5)` prints `-0b101`, a minus sign and the magnitude, **not** the bit pattern; use `bin(-5 & 0xFF)` to see the low 8 bits.' },
        { t: 'p', text: '**Simulating 32-bit integers** (listing 2). To get the 32-bit pattern of any integer as an unsigned value, keep the low 32 bits: `x & 0xFFFFFFFF` (for $−5$: 4294967291 = `0xfffffffb`). To read a 32-bit pattern $v$ back as a signed number, subtract $2³²$ if the top bit is set: `v - (1 << 32) if v >= 1 << 31 else v`. Problems that say "assume 32-bit integers" (reverse bits, sum without `+`, single number II with negatives) need exactly these two steps.' },
        { t: 'callout', tone: 'counterexample', title: 'A Java loop that never ends in Python', blocks: [
          { t: 'p', text: 'Adding with bit operations repeats `a, b = a ^ b, (a & b) << 1` until `b == 0`. In Java the carry eventually shifts out of bit 31 and the loop ends. In Python, with $a = −1$ and $b = 1$, the carry is $2, 4, 8, …$ forever: $−1$ has infinitely many 1s to carry through. Masking every intermediate result with `0xFFFFFFFF` restores the 32-bit behaviour (interview problem).' },
        ] },
        { t: 'code', lang: 'typescript', code: `// JavaScript/TypeScript: bitwise operators convert numbers to 32-bit signed integers.
console.log(1 << 31);           // -2147483648  (bit 31 is the sign bit)
console.log((1 << 31) >>> 0);   // 2147483648   (>>> 0 reinterprets as unsigned)
console.log(2 ** 32 | 0);       // 0            (only the low 32 bits survive)
console.log(-5 >> 1, -5 >>> 28);  // -3 15      (>> copies the sign bit, >>> shifts in zeros)`, caption: 'The same ideas in TypeScript, where the width is fixed at 32 and there are two right shifts. Python has only `>>` (arithmetic, sign-preserving); for an unsigned shift, mask first: `(x & 0xFFFFFFFF) >> k`.' },
      ],
    },
    {
      id: 'single', title: 'One bit at a time, and the lowest set bit', label: 'essential',
      blocks: [
        { t: 'table', head: ['task', 'expression', 'why'], rows: [
          ['test bit $i$', '`x >> i & 1` (or `x & (1 << i) != 0`)', 'moves bit $i$ to position 0, keeps only it'],
          ['set bit $i$', '`x | (1 << i)`', 'OR with 1 forces a 1, OR with 0 changes nothing'],
          ['clear bit $i$', '`x & ~(1 << i)`', 'the mask has a 0 only at $i$'],
          ['toggle bit $i$', '`x ^ (1 << i)`', 'XOR with 1 flips, with 0 keeps'],
          ['low $k$ bits', '`x & ((1 << k) - 1)`', '$2ᵏ − 1$ is $k$ ones: same as `x % 2**k` for $x ≥ 0$'],
        ], caption: 'The single-bit toolkit (listing 1). Note `x & (1 << i)` is $2ⁱ$ or 0, not 1 or 0; compare it with `!= 0`.' },
        { t: 'p', text: '**`x & (x - 1)` clears the lowest set bit.** Write $x > 0$ as $P 1 0ᵏ$: some prefix $P$, then the lowest 1, then $k$ zeros. Subtracting 1 borrows through the zeros: $x − 1 = P 0 1ᵏ$. The prefix is identical, and every lower position differs, so the AND is $P 0 0ᵏ$: the lowest 1 is gone and nothing else changed. ∎ Consequences:' },
        { t: 'list', items: [
          '**Power of two:** $x$ is a power of two exactly when it has one set bit, i.e. `x > 0 and x & (x - 1) == 0`. The `x > 0` matters: `0 & -1` is 0 too.',
          '**Popcount (Kernighan):** `while x: x &= x - 1; count += 1` runs once per **set** bit, not once per bit (listing 3). Python 3.10+ has `x.bit_count()`; older versions use `bin(x).count("1")`.',
        ] },
        { t: 'p', text: '**`x & -x` isolates the lowest set bit** ("lowbit"). With $x = P 1 0ᵏ$, $~x = P′ 0 1ᵏ$ (where $P′$ is $P$ with every bit flipped), and adding 1 carries through the $k$ ones: $−x = ~x + 1 = P′ 1 0ᵏ$. AND with $x$ keeps only the middle 1: $x & −x = 2ᵏ$. ∎ This is the engine of [Fenwick Trees](#fenwick-trees). In Python it works on any positive integer, with no width to choose, because negative numbers already behave as infinite two\'s complement. `(x & -x).bit_length() - 1` gives the index $k$ of that bit.' },
        { t: 'figure', diagram: A(bits(104 & -104), [4], { low: 4 }), caption: '$104 = 01101000$, $−104$ in 8 bits $= 10011000$, and $104 & −104 = 00001000 = 8$: only the lowest set bit (bit 3) survives. $104 & 103 = 01100000 = 96$ removes it instead.' },
      ],
    },
    {
      id: 'xor', title: 'The algebra of XOR', label: 'essential',
      blocks: [
        { t: 'p', text: 'XOR is addition of bits **without carry** (bit by bit, mod 2). That gives it the rules of addition, plus one more:' },
        { t: 'list', items: [
          '**Commutative and associative:** order and grouping do not matter, so the XOR of a list is well defined.',
          '**Identity:** $x ^ 0 = x$.',
          '**Self-inverse:** $x ^ x = 0$. So $x ^ y ^ y = x$: XOR-ing the same value twice undoes it.',
        ] },
        { t: 'callout', tone: 'proof', title: 'Single number: every value twice except one', blocks: [
          { t: 'p', text: 'Let the list contain $u$ once and every other value exactly twice. Rearrange the XOR of all elements (allowed by commutativity and associativity) so equal values are adjacent: $(v₁ ^ v₁) ^ (v₂ ^ v₂) ^ … ^ u = 0 ^ 0 ^ … ^ u = u$. One pass, $O(1)$ space (listing 4). The same argument handles any **even** number of copies; it fails if values can appear three times (mastery challenge).' },
        ] },
        { t: 'p', text: '**Range XOR with prefixes.** Because XOR is its own inverse, it works with the prefix method of [Prefix Sums](#prefix-sums): with $X[0] = 0$ and $X[i + 1] = X[i] ^ a[i]$, the XOR of `a[l..r]` is $X[r + 1] ^ X[l]$ (the common prefix cancels). Coding exercise 1 answers range-XOR queries this way.' },
        { t: 'callout', tone: 'proof', title: 'XOR of 0 … n in O(1)', blocks: [
          { t: 'p', text: 'For even $m$, $m$ and $m + 1$ differ only in bit 0, so $m ^ (m + 1) = 1$. Group $0 ^ 1 ^ … ^ n$ into such pairs from the start. If $n ≡ 3 (mod 4)$ there are $(n + 1)/2$ pairs, an even number of 1s: result 0. If $n ≡ 1$, an odd number of pairs: 1. If $n$ is even, the pairs up to $n − 1$ give 0 (for $n ≡ 0$, an even number of pairs) or 1 (for $n ≡ 2$), and then $n$ itself is XOR-ed in: $n$ or $n + 1$ (since $n$ is even, $n ^ 1 = n + 1$). So the XOR is $n, 1, n + 1, 0$ for $n % 4 = 0, 1, 2, 3$ (listing 5). ∎' },
        ] },
        { t: 'p', text: '**Two numbers appear once** (practice problem 3). XOR everything: the result is $d = u ^ v ≠ 0$. Any set bit of $d$ is a position where $u$ and $v$ differ; take the lowest, $d & −d$. It splits the list into two groups (that bit set or not); $u$ and $v$ fall into different groups, and every pair stays together, so XOR-ing each group separately gives $u$ and $v$.' },
        { t: 'callout', tone: 'warning', title: 'The XOR swap, and why not to use it', blocks: [
          { t: 'p', text: '`a ^= b; b ^= a; a ^= b` swaps two variables without a temporary. In Python, `a, b = b, a` is clearer and as fast. Worse, on array cells it breaks when both names are the same cell: with `i == j`, `x[i] ^= x[j]` sets the cell to 0 and the "swap" leaves 0.' },
        ] },
      ],
    },
    {
      id: 'masks', title: 'Integers as sets: masks, subsets and submasks', label: 'essential',
      blocks: [
        { t: 'p', text: 'A subset $S$ of the items $0, 1, …, n − 1$ is the integer with bit $i$ set exactly when $i ∈ S$. Then set algebra is bit algebra, each operation $O(1)$ for $n ≤ 64$ (and cheap in Python well beyond):' },
        { t: 'table', head: ['set operation', 'mask expression'], rows: [
          ['empty set / full set', '`0` / `(1 << n) - 1`'],
          ['$i ∈ S$', '`S >> i & 1`'],
          ['$S ∪ T$, $S ∩ T$, $S − T$', '`S | T`, `S & T`, `S & ~T`'],
          ['$|S|$', '`S.bit_count()`'],
          ['$S ⊆ T$', '`S & T == S` (or `S & ~T == 0`)'],
          ['complement in the universe', '`S ^ ((1 << n) - 1)`'],
        ], caption: 'A mask is also hashable and $O(1)$ to copy, so it is the natural state for memoized search over subsets ([Bitmask DP](#bitmask-dp)).' },
        { t: 'p', text: '**All subsets.** The integers $0, 1, …, 2ⁿ − 1$ are exactly the $n$-bit masks, so `for mask in range(1 << n)` visits every subset once, with no recursion (listing 6). Reading a subset bit by bit costs $O(n)$; when each subset\'s value can be built from a smaller one, use lowbit instead: `sums[mask] = sums[mask ^ low] + a[index of low]`. Measured on $n = 20$: scanning the bits of every mask took **5.57 s**, the lowbit recurrence **0.54 s**.' },
        { t: 'p', text: '**All submasks of a mask $m$.** Start with $s = m$ and repeat `s = (s - 1) & m` until after $s = 0$ (listing 7). It visits every submask of $m$ once, in decreasing order.' },
        { t: 'callout', tone: 'proof', title: 'Why (s − 1) & m is the next smaller submask, and why all of them cost 3ⁿ', blocks: [
          { t: 'p', text: '**Next submask.** Think of the bits of $m$ as a $|m|$-digit binary counter (squeeze out the positions where $m$ has 0). Subtracting 1 from $s$ clears its lowest 1 and sets all lower bits; AND with $m$ keeps only the lower bits that belong to $m$. In the squeezed counter that is exactly "subtract 1". So the loop counts down from $m$ through all $2^|m|$ submasks to 0.' },
          { t: 'p', text: '**Total over all masks.** Looping over every mask $m$ of $n$ bits and every submask $s ⊆ m$ visits each pair $(m, s)$ once. A pair is a choice, for each of the $n$ elements, of one of three states: not in $m$; in $m$ but not $s$; in both. So there are exactly $3ⁿ$ pairs, not $4ⁿ$ (measured: 59,049 for $n = 10$, $= 3¹⁰$). This is the cost of subset-over-subset DPs. ∎' },
        ] },
        { t: 'p', text: '**Letters as a mask.** A word over `a`–`z` becomes a 26-bit mask of the letters it contains; "do two words share a letter?" is `m1 & m2 != 0`. For all pairs of 2,000 random words this took **0.76 s**, against 1.54 s with Python sets (practice problem 4).' },
      ],
    },
    {
      id: 'beyond', title: 'Gosper\'s hack, the binary trie, and when not to bother', label: 'advanced',
      blocks: [
        { t: 'p', text: '**Gosper\'s hack** steps through all $n$-bit masks with exactly $k$ bits set, in increasing order: with $c = x & −x$ and $r = x + c$, the next mask is $(((r ^ x) >> 2) // c) | r$. Adding the lowbit carries the lowest block of 1s up by one position; the rest re-creates the remaining 1s at the bottom. It enumerates $C(n, k)$ masks with $O(1)$ arithmetic each.' },
        { t: 'p', text: '**Maximum XOR.** The best partner for $x$ from a set of numbers is found greedily from the top bit: at each bit, prefer the opposite of $x$\'s bit if some number allows it. A binary trie does that per query in $O(B)$ for $B$-bit numbers ([Tries](#tries)); practice problem 5 gets the same greedy with a set of prefixes per bit.' },
        { t: 'p', text: '**When bit tricks do not pay in Python.** Every Python operation goes through the interpreter, so a "clever" loop of bit operations is often slower than one built-in call. Popcount of $10⁶$ random 32-bit numbers: `int.bit_count` **0.046 s**, `bin(x).count("1")` 0.66 s, Kernighan\'s loop 2.41 s, a shift-and-test loop 3.77 s. Use bits where they change the **algorithm** (a set as one integer, an $O(1)$-space XOR, a $3ⁿ$ instead of $4ⁿ$ enumeration), and use built-ins for the micro-operations.' },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { diagram: A(bits(104), [4], { 'b3': 4 }), caption: '$x = 104 = 01101000$. The lowest set bit is bit 3 (highlighted). Static figures: no Stage 4 visualizer fits bit manipulation.' },
    { diagram: A(bits(103), [4, 5, 6, 7], {}), caption: '$x − 1 = 103 = 01100111$: the borrow turned bit 3 into 0 and the three bits below it into 1s; bits above are unchanged.' },
    { diagram: A(bits(96), [], {}), caption: '$x & (x − 1) = 96 = 01100000$: exactly the lowest set bit has been cleared. Repeating this until 0 takes popcount(104) $= 3$ steps.' },
    { diagram: A(bits(251), [0], { sign: 0 }), caption: '$−5$ as 8-bit two\'s complement: $11111011$, i.e. $−128 + 123$. In Python, `-5 & 0xFF` gives this pattern as the unsigned number 251.' },
  ],

  // F — code
  code: [
    {
      id: 'bit-ops', title: 'Test, set, clear and toggle a bit',
      code: `def get_bit(x, i):
    return x >> i & 1

def set_bit(x, i):
    return x | (1 << i)

def clear_bit(x, i):
    return x & ~(1 << i)

def toggle_bit(x, i):
    return x ^ (1 << i)

x = 0b1010                          # 10
print(get_bit(x, 1), get_bit(x, 2))                 # 1 0
print(bin(set_bit(x, 0)), bin(clear_bit(x, 3)))     # 0b1011 0b10
print(bin(toggle_bit(x, 2)), format(x, '08b'))      # 0b1110 00001010`,
      walkthrough: [
        { lines: [1, 2], text: '`>>` binds tighter than `&`, so this is `(x >> i) & 1`: bit $i$ moved to position 0, then everything else masked off. The result is 0 or 1.' },
        { lines: [7, 8], text: '`~(1 << i)` is all 1s except a 0 at $i$ (infinitely many 1s in Python, which is harmless: AND with them keeps $x$\'s bits).' },
        { lines: [10, 11], text: 'XOR with a single 1 flips exactly that bit.' },
      ],
      tests: [
        { input: 'get_bit(0, 5)', expected: '0' },
        { input: 'set_bit(0, 5)', expected: '32' },
        { input: 'clear_bit(255, 7)', expected: '127' },
        { input: 'toggle_bit(toggle_bit(77, 3), 3)', expected: '77' },
        { input: 'get_bit(-1, 100)', expected: '1' },
      ],
    },
    {
      id: 'int32', title: 'Simulating 32-bit integers in Python',
      code: `MASK = 0xFFFFFFFF          # 32 ones

def to_u32(x):
    """The 32-bit two's complement pattern of x, as a non-negative int."""
    return x & MASK

def to_i32(v):
    """Read a 32-bit pattern (0 <= v < 2**32) as a signed integer."""
    return v - (1 << 32) if v >= 1 << 31 else v

print(to_u32(-5), hex(to_u32(-5)))         # 4294967291 0xfffffffb
print(to_i32(0xFFFFFFFB), to_i32(0x7FFFFFFF))   # -5 2147483647
print(to_i32(to_u32(2**31)))               # -2147483648
print(bin(-5), bin(-5 & 0xFF))             # -0b101 0b11111011`,
      walkthrough: [
        { lines: [3, 5], text: 'AND with 32 ones keeps the low 32 bits. For a negative $x$ those bits are its two\'s complement pattern, because Python treats negatives as having infinitely many leading 1s.' },
        { lines: [7, 9], text: 'If the top bit (worth $2³¹$) is set, the signed value is the unsigned value minus $2³²$: the top bit counts $−2³¹$ instead of $+2³¹$.' },
        { lines: [13, 14], text: '$2³¹$ does not fit in a signed 32-bit integer: it wraps to the minimum, as in Java. `bin` of a negative number shows a minus sign, not the bit pattern.' },
      ],
      tests: [
        { input: 'to_i32(to_u32(-1))', expected: '-1' },
        { input: 'to_u32(-1)', expected: '4294967295' },
        { input: 'to_i32(to_u32(-(2**31)))', expected: '-2147483648' },
        { input: 'to_i32(to_u32(123))', expected: '123' },
      ],
    },
    {
      id: 'lowbit', title: 'Lowest set bit, power of two and popcount',
      code: `def lowbit(x):
    """The lowest set bit of x > 0, as a power of two."""
    return x & -x

def is_power_of_two(x):
    return x > 0 and x & (x - 1) == 0

def popcount(x):
    """Number of set bits of x >= 0 (Kernighan): one loop per set bit."""
    count = 0
    while x:
        x &= x - 1          # clear the lowest set bit
        count += 1
    return count

print(lowbit(104), lowbit(1), lowbit(96))            # 8 1 32
print([n for n in range(20) if is_power_of_two(n)])  # [1, 2, 4, 8, 16]
print(popcount(104), popcount(2**64 - 1), (104).bit_count())   # 3 64 3`,
      walkthrough: [
        { lines: [1, 3], text: '$−x = ~x + 1$ has the same lowest 1 as $x$ and the opposite bits above it, so the AND keeps only that 1 (proof in section D).' },
        { lines: [5, 6], text: 'Exactly one set bit means a power of two. Without `x > 0`, 0 would pass (0 & −1 = 0).' },
        { lines: [11, 13], text: 'Each iteration removes one set bit, so the loop runs popcount($x$) times. For a sparse 64-bit number that is a few iterations instead of 64, though in Python `int.bit_count` (3.10+) is far faster than any loop.' },
      ],
      tests: [
        { input: 'lowbit(12)', expected: '4' },
        { input: 'is_power_of_two(0)', expected: 'False' },
        { input: 'is_power_of_two(2**60)', expected: 'True' },
        { input: 'is_power_of_two(-8)', expected: 'False' },
        { input: 'popcount(0)', expected: '0' },
        { input: 'popcount(255)', expected: '8' },
      ],
    },
    {
      id: 'single-number', title: 'Single number with XOR',
      code: `from functools import reduce
from operator import xor

def single_number(nums):
    """Every value appears exactly twice except one: return that one."""
    acc = 0
    for x in nums:
        acc ^= x            # pairs cancel: v ^ v = 0
    return acc

print(single_number([4, 1, 2, 1, 2]))     # 4
print(single_number([-3, 7, 7]))          # -3
print(reduce(xor, [4, 1, 2, 1, 2], 0))    # 4`,
      walkthrough: [
        { lines: [6, 9], text: 'Start from 0, the identity. XOR is associative and commutative, so the order of the list does not matter and every pair cancels; what is left is the unpaired value. Negative numbers work unchanged.' },
        { lines: [13, 13], text: 'The same fold in one call. The explicit loop is clearer in an interview.' },
      ],
      tests: [
        { input: 'single_number([1])', expected: '1' },
        { input: 'single_number([2, 2, 1])', expected: '1' },
        { input: 'single_number([0, 5, 5])', expected: '0' },
      ],
    },
    {
      id: 'xor-range', title: 'XOR of 0..n and of any range l..r',
      code: `def xor_upto(n):
    """0 ^ 1 ^ ... ^ n for n >= 0, by the period-4 pattern."""
    return [n, 1, n + 1, 0][n % 4]

def xor_range(l, r):
    """l ^ (l + 1) ^ ... ^ r for 0 <= l <= r."""
    return xor_upto(r) ^ (xor_upto(l - 1) if l > 0 else 0)

print([xor_upto(n) for n in range(9)])   # [0, 1, 3, 0, 4, 1, 7, 0, 8]
print(xor_range(3, 9))                   # 2`,
      walkthrough: [
        { lines: [1, 3], text: 'The four cases from the proof in section D: pairs $(2k, 2k + 1)$ XOR to 1.' },
        { lines: [5, 7], text: 'A range is a difference of two prefixes, and XOR undoes itself: $(0 ^ … ^ r) ^ (0 ^ … ^ (l − 1))$ cancels the common part.' },
      ],
      tests: [
        { input: 'xor_upto(0)', expected: '0' },
        { input: 'xor_upto(10**18)', expected: '1000000000000000000' },
        { input: 'xor_range(5, 5)', expected: '5' },
        { input: 'xor_range(0, 3)', expected: '0' },
      ],
    },
    {
      id: 'all-subsets', title: 'All subsets as masks, and subset sums by lowbit',
      code: `def subsets_by_mask(a):
    n = len(a)
    return [[a[i] for i in range(n) if mask >> i & 1] for mask in range(1 << n)]

def all_subset_sums(a):
    """sums[mask] = sum of a[i] for the bits i of mask, in O(2^n) total."""
    n = len(a)
    sums = [0] * (1 << n)
    for mask in range(1, 1 << n):
        low = mask & -mask                     # lowest element of the subset
        i = low.bit_length() - 1               # its index
        sums[mask] = sums[mask ^ low] + a[i]   # a smaller subset, already computed
    return sums

print(subsets_by_mask([1, 2, 3]))    # [[], [1], [2], [1, 2], [3], [1, 3], [2, 3], [1, 2, 3]]
print(all_subset_sums([1, 2, 3]))    # [0, 1, 2, 3, 3, 4, 5, 6]`,
      walkthrough: [
        { lines: [1, 3], text: 'Mask $m$ stands for the set of indices whose bits are set. Every integer below $2ⁿ$ is a different subset, so this lists all $2ⁿ$, in "binary counting" order. Each costs $O(n)$ to read out.' },
        { lines: [9, 12], text: 'Removing the lowest element gives a smaller mask, which was filled earlier in the loop (it is numerically smaller). One addition per mask: $O(2ⁿ)$ instead of $O(n · 2ⁿ)$.' },
      ],
      tests: [
        { input: 'subsets_by_mask([])', expected: '[[]]' },
        { input: 'len(subsets_by_mask(list(range(10))))', expected: '1024' },
        { input: 'all_subset_sums([5])', expected: '[0, 5]' },
        { input: 'max(all_subset_sums([3, -1, 4]))', expected: '7' },
      ],
    },
    {
      id: 'submasks', title: 'Enumerate the submasks of a mask',
      code: `def submasks(m):
    """Every s with s & m == s, from m down to 0."""
    out = []
    s = m
    while True:
        out.append(s)
        if s == 0:
            break
        s = (s - 1) & m       # next smaller submask
    return out

subs = [format(s, '04b') for s in submasks(0b1011)]
print(subs[:5], len(subs))   # ['1011', '1010', '1001', '1000', '0011'] 8
print(sum(len(submasks(m)) for m in range(1 << 6)), 3 ** 6)   # 729 729`,
      walkthrough: [
        { lines: [5, 9], text: 'The test for 0 comes **after** recording it, so the empty set is included and the loop ends. Writing `while s:` would miss the empty submask; `(0 - 1) & m` would wrap around to $m$ and loop forever.' },
        { lines: [9, 9], text: 'Subtract 1, then drop the bits outside $m$: a binary countdown over only the positions of $m$ (proof in section D). $2^|m|$ iterations.' },
        { lines: [14, 14], text: 'Over all masks of 6 bits the submasks number $3⁶$: each element is outside $m$, in $m$ only, or in both.' },
      ],
      tests: [
        { input: 'submasks(0)', expected: '[0]' },
        { input: 'submasks(0b101)', expected: '[5, 4, 1, 0]' },
        { input: 'len(submasks(2**10 - 1))', expected: '1024' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: '`&`, `|`, `^`, `~`, shifts on machine-sized ints', best: '$O(1)$', worst: '$O(1)$', space: '$O(1)$', why: 'One instruction on all 64 bits at once. In Python, $O(b)$ for a $b$-bit integer, which is $O(1)$ for values below $2⁶⁴$ in practice.' },
      { operation: 'popcount (Kernighan)', worst: '$O(popcount)$ ≤ $O(b)$', space: '$O(1)$', why: 'Each iteration clears one set bit.' },
      { operation: 'single number, XOR of a list', worst: '$Θ(n)$', space: '$O(1)$', why: 'One pass; pairs cancel.' },
      { operation: 'XOR of $0 … n$', worst: '$O(1)$', space: '$O(1)$', why: 'Period-4 formula.' },
      { operation: 'all subsets as masks', worst: '$Θ(2ⁿ)$ masks, $Θ(n · 2ⁿ)$ to read them out', space: '$O(1)$ beyond the output', why: 'Every integer below $2ⁿ$ is one subset; reading the bits is $O(n)$ each, a lowbit recurrence makes per-mask work $O(1)$.' },
      { operation: 'submasks of one mask $m$', worst: '$Θ(2^|m|)$', space: '$O(1)$', why: 'A countdown over the $|m|$ positions of $m$.' },
      { operation: 'submasks of every mask', worst: '$Θ(3ⁿ)$', space: '$O(1)$', why: 'Each element is in neither, $m$ only, or both: $3ⁿ$ pairs.' },
    ],
    notes: [
      { t: 'p', text: '**Theory against practice.** "$O(1)$ bit operations" assumes machine words. Python integers are arbitrary precision: operations cost time proportional to the number of 30-bit digits, which is constant for everyday values but not for, say, a mask of $10⁶$ bits. Interpreter overhead also dominates micro-optimisations: `int.bit_count` counted bits of $10⁶$ numbers in 0.046 s, while Kernighan\'s "efficient" loop took 2.41 s. Bit manipulation pays in Python when it changes the algorithm or the memory, not when it replaces one built-in call.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'x & (x − 1) and x & −x on 104', level: 'beginner',
      problem: [{ t: 'p', text: 'Compute $104 & 103$ and $104 & −104$ by hand in 8 bits, and say what each tells you.' }],
      steps: [
        { text: '$104 = 01101000$. The lowest 1 is bit 3; below it, three 0s.', state: A(bits(104), [4]) },
        { text: '$103 = 104 − 1 = 01100111$: the borrow flips bit 3 to 0 and bits 2–0 to 1.', state: A(bits(103), [4, 5, 6, 7]) },
        { text: '$104 & 103 = 01100000 = 96$: bit 3 cleared. Since 96 is not 0, 104 is not a power of two.', state: A(bits(96)) },
        { text: '$−104 = ~104 + 1 = 10010111 + 1 = 10011000$. $104 & −104 = 00001000 = 8 = 2³$: the lowest set bit alone. Python agrees: `104 & -104` is 8.', state: A(bits(8), [4]) },
      ],
      takeaway: '`x - 1` flips the lowest 1 and everything below it; `-x` flips everything above it. AND with $x$ then removes or isolates that bit.',
    },
    {
      title: 'Two\'s complement of −5, and reading it back', level: 'easy',
      problem: [{ t: 'p', text: 'Write $−5$ as an 8-bit pattern and as a 32-bit pattern, and recover $−5$ from the 32-bit pattern with the formulas of listing 2.' }],
      steps: [
        { text: '$5 = 00000101$; invert: $11111010$; add 1: $11111011$. Check by weights: $−128 + 64 + 32 + 16 + 8 + 2 + 1 = −5$.', state: A(bits(251), [0]) },
        { text: 'In 32 bits the pattern is 29 ones followed by `011`: `0xFFFFFFFB`. Python: `-5 & 0xFFFFFFFF` $= 4294967291 = 2³² − 5$.' },
        { text: 'Back to signed: $4294967291 ≥ 2³¹$, so subtract $2³²$: $4294967291 − 4294967296 = −5$ ✓.' },
        { text: 'Why it is $2³² − 5$: the unsigned reading of a $w$-bit pattern of a negative $x$ is $x + 2ʷ$, because the top bit, worth $−2ʷ⁻¹$ in the signed reading, is worth $+2ʷ⁻¹$ in the unsigned one, a difference of $2ʷ$.' },
      ],
      takeaway: 'Signed and unsigned readings of the same $w$ bits differ by exactly $2ʷ$ when the top bit is set; masking and subtracting $2ʷ$ convert between them.',
    },
    {
      title: 'Two numbers that appear once', level: 'medium',
      problem: [{ t: 'p', text: 'In `[1, 2, 1, 3, 2, 5]` every value appears twice except two. Find them with XOR.' }],
      steps: [
        { text: 'XOR of everything: the pairs 1 and 2 cancel, leaving $3 ^ 5 = 011 ^ 101 = 110 = 6$.', state: A(bits(6, 3)) },
        { text: 'Lowest set bit of 6: $6 & −6 = 2$ (bit 1). The two unknowns differ in bit 1: one has it, one does not.', state: A(bits(2, 3), [1]) },
        { text: 'Group with bit 1 set: 2, 3, 2 → XOR 3. Group without: 1, 1, 5 → XOR 5. Pairs stay in one group (equal numbers have equal bits), so they cancel inside it.' },
        { text: 'Answer `[3, 5]`. One pass to get 6, one pass to split: $O(n)$ time, $O(1)$ space.' },
      ],
      takeaway: 'A set bit of $u ^ v$ is a property that separates $u$ from $v$ but never separates equal values.',
    },
    {
      title: 'Submasks of 1011 and the 3ⁿ count', level: 'hard',
      problem: [{ t: 'p', text: 'Trace listing 7 on $m = 1011$, and explain why looping over all submasks of all 4-bit masks makes 81 iterations.' }],
      steps: [
        { text: '$s = 1011$. $s − 1 = 1010$, AND $m$ = `1010`. $1010 − 1 = 1001$ → `1001`. $1001 − 1 = 1000$ → `1000`.', state: A(['1', '0', '1', '1']) },
        { text: '$1000 − 1 = 0111$, AND $1011$ = `0011`: the 1 in bit 2 is dropped because bit 2 is not in $m$. Then `0010`, `0001`, `0000`, stop. Eight submasks $= 2³$ for $|m| = 3$.' },
        { text: 'In the squeezed view (positions 3, 1, 0 of $m$) the sequence is $111, 110, 101, 100, 011, 010, 001, 000$: a countdown from 7 to 0.' },
        { text: 'All masks: $Σ 2^|m|$ over the 16 masks $= Σ C(4, j) 2ʲ = (1 + 2)⁴ = 81 = 3⁴$, by the binomial theorem; the "three states per element" argument gives the same count without algebra.' },
      ],
      takeaway: 'Submask enumeration is a binary counter restricted to the bits of $m$; nested over all masks it costs $3ⁿ$, which for $n = 15$ is about $1.4 × 10⁷$.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Porting fixed-width code to Python without masks', blocks: [
      { t: 'p', text: 'Java\'s `int` wraps at 32 bits; Python\'s never does. Loops that rely on bits falling off the top (adding with carries, `while (x != 0) x >>>= 1` on negatives, reversing bits) either loop forever or return huge numbers. Mask with `& 0xFFFFFFFF` at each step and convert back to signed at the end.' },
    ] },
    { kind: 'mistake', title: 'Precedence in other languages', blocks: [
      { t: 'p', text: '`if (x & 1 == 0)` in C, Java or JavaScript is `x & (1 == 0)` and is always false. Python parses it as intended, but code is often translated: write `(x & 1) == 0` everywhere.' },
    ] },
    { kind: 'misconception', title: '"bin(-5) shows the bits of −5"', blocks: [
      { t: 'p', text: 'It shows `-0b101`: a sign and the magnitude. Python has no fixed width, so there is no finite pattern to show. Use `format(x & 0xFF, "08b")` for a chosen width.' },
    ] },
    { kind: 'misconception', title: '"Bit tricks are always faster"', blocks: [
      { t: 'p', text: 'In compiled languages they often are; in Python a loop of bit operations is usually slower than a built-in (`bit_count`, `bin().count`, `set` operations). Measure; prefer the clear version unless bits change the algorithm.' },
    ] },
    { kind: 'edge-case', title: 'Zero, negatives, the top bit', blocks: [
      { t: 'list', items: [
        '`x & (x - 1) == 0` is true for $x = 0$: power-of-two tests need `x > 0`.',
        '`x & -x` of 0 is 0; `(0).bit_length()` is 0, so "index of the lowest bit" is undefined for 0.',
        'Right shift of a negative number rounds towards $−∞$: `-1 >> 5` is $−1$, never 0. A loop `while x: x >>= 1` never ends for negative `x`.',
        'In 32-bit problems, $−2³¹$ has no positive counterpart: `abs` of it does not fit in 32 bits.',
        'Submask loops must record 0 before stopping, or they either miss it or wrap around.',
      ] },
    ] },
    { kind: 'interview-pitfall', title: 'Using a trick without being able to justify it', blocks: [
      { t: 'p', text: 'Interviewers follow up with "why does that work?". Be ready to say: "$x − 1$ flips the lowest 1 and the zeros below it, so the AND clears exactly that bit", or "XOR is associative and commutative and $v ^ v = 0$, so pairs cancel". And state the assumption you need (32-bit, non-negative input) before using it.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'bit-manipulation', note: 'The chapter\'s pattern. Signals: "appears once / twice / three times", "without extra space", "power of two", "number of 1 bits", "without using + or −", 32-bit wording, and sets of at most about 20 items.' },
    { pattern: 'prefix-sum', note: 'Prefix XOR answers range-XOR queries because XOR is its own inverse ([Prefix Sums](#prefix-sums)).' },
    { pattern: 'backtracking', note: 'Subsets as masks are the iterative alternative to the subset tree ([Backtracking](#backtracking)); masks also make compact visited-states for searches.' },
    { pattern: 'dp-bitmask', note: 'A mask as the DP state ("which items are used") gives $O(2ⁿ · n)$ solutions for assignment and travelling-salesman problems ([Bitmask DP](#bitmask-dp)).' },
    { pattern: 'trie', note: 'Maximum XOR pairs and queries use a binary trie walked greedily from the top bit ([Tries](#tries)).' },
    { pattern: 'hash-counting', note: 'XOR finds the unpaired element in $O(1)$ space where a counter would use $O(n)$ ([Hash Map Patterns](#hash-map-patterns)).' },
  ],

  // K — problems
  problems: [
    {
      id: 'bit-manipulation/hamming-weight', title: 'Number of 1 bits', level: 'beginner', patterns: ['bit-manipulation'],
      statement: [{ t: 'p', text: 'Given a 32-bit integer as a Python `int` (possibly negative, meaning its two\'s complement pattern), return how many of its 32 bits are 1.' }],
      examples: [
        { input: 'n = 11', output: '3', explanation: '`1011`.' },
        { input: 'n = 128', output: '1' },
        { input: 'n = -3', output: '31', explanation: '`0xFFFFFFFD`: every bit but bit 1.' },
      ],
      constraints: ['$−2³¹ ≤ n < 2³²$'],
      hints: [
        'First reduce to the 32-bit pattern: `n & 0xFFFFFFFF`. Without it, a negative `n` has infinitely many 1 bits.',
        'Test each of the 32 bits, or clear the lowest set bit until nothing is left.',
      ],
      bruteForce: {
        idea: 'Check all 32 positions.',
        code: `def hamming_weight(n):
    n &= 0xFFFFFFFF
    return sum(n >> i & 1 for i in range(32))`,
        time: '$O(32)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'Kernighan: `n &= n - 1` removes one set bit per iteration.',
        code: `def hamming_weight(n):
    n &= 0xFFFFFFFF                # the 32-bit pattern, as a non-negative int
    count = 0
    while n:
        n &= n - 1
        count += 1
    return count`,
        time: '$O(popcount) ≤ O(32)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: 'After masking, $n$ is the non-negative number whose binary digits are the 32-bit pattern. Each `n &= n - 1` clears exactly the lowest set bit (section D) and leaves the others, so the loop runs once per set bit and stops at 0. Without the mask, $−3$ would never reach 0: clearing low bits of a number with infinitely many 1s goes on forever (`n` becomes $−4, −8, …$). In real Python code, `(n & 0xFFFFFFFF).bit_count()` is the fastest answer; the loop is what interviewers want explained.' },
      ],
      tests: [
        { input: 'hamming_weight(11)', expected: '3' },
        { input: 'hamming_weight(128)', expected: '1' },
        { input: 'hamming_weight(-3)', expected: '31' },
        { input: 'hamming_weight(0)', expected: '0' },
        { input: 'hamming_weight(-1)', expected: '32' },
      ],
    },
    {
      id: 'bit-manipulation/counting-bits', title: 'Counting bits for 0..n', level: 'easy', patterns: ['bit-manipulation', 'dp-1d'],
      statement: [{ t: 'p', text: 'Return a list `ans` of length $n + 1$ where `ans[i]` is the number of 1 bits of $i$, in $O(n)$ total time.' }],
      examples: [
        { input: 'n = 5', output: '[0, 1, 1, 2, 1, 2]' },
        { input: 'n = 0', output: '[0]' },
      ],
      constraints: ['$0 ≤ n ≤ 10⁵$'],
      hints: [
        'Counting each number separately is $O(n log n)$.',
        '$i >> 1$ is smaller than $i$ and has the same bits except the last one.',
        '`ans[i] = ans[i >> 1] + (i & 1)`.',
      ],
      bruteForce: {
        idea: 'Count the bits of every number independently.',
        code: `def count_bits(n):
    out = []
    for i in range(n + 1):
        c, x = 0, i
        while x:
            c += x & 1
            x >>= 1
        out.append(c)
    return out`,
        time: '$O(n log n)$', space: '$O(1)$ extra',
      },
      optimized: {
        idea: 'Reuse the answer for $i >> 1$, which is already computed.',
        code: `def count_bits(n):
    ans = [0] * (n + 1)
    for i in range(1, n + 1):
        ans[i] = ans[i >> 1] + (i & 1)   # drop the last bit, add it back
    return ans`,
        time: '$O(n)$', space: '$O(n)$ output',
      },
      whyItWorks: [
        { t: 'p', text: 'The binary digits of $i$ are those of $⌊i/2⌋ = i >> 1$ followed by its last bit $i & 1$. So popcount($i$) $=$ popcount($i >> 1$) $+ (i & 1)$, and since $i >> 1 < i$ for $i ≥ 1$, the value it needs is already in the table: a one-line dynamic program. Another valid recurrence is `ans[i] = ans[i & (i - 1)] + 1` (remove the lowest set bit).' },
      ],
      tests: [
        { input: 'count_bits(5)', expected: '[0, 1, 1, 2, 1, 2]' },
        { input: 'count_bits(0)', expected: '[0]' },
        { input: 'count_bits(8)', expected: '[0, 1, 1, 2, 1, 2, 2, 3, 1]' },
        { input: 'sum(count_bits(1023))', expected: '5120' },
      ],
    },
    {
      id: 'bit-manipulation/single-number-iii', title: 'Two numbers that appear once', level: 'medium', patterns: ['bit-manipulation'],
      statement: [{ t: 'p', text: 'In `nums`, exactly two values appear once and every other value appears exactly twice. Return the two values in increasing order, in $O(n)$ time and $O(1)$ extra space.' }],
      examples: [
        { input: 'nums = [1, 2, 1, 3, 2, 5]', output: '[3, 5]' },
        { input: 'nums = [-1, 0]', output: '[-1, 0]' },
      ],
      constraints: ['$2 ≤ n ≤ 3 × 10⁴$', '$−2³¹ ≤ nums[i] ≤ 2³¹ − 1$'],
      hints: [
        'XOR of everything is $u ^ v$, which is not 0 because $u ≠ v$.',
        'Pick a bit where $u$ and $v$ differ: the lowest set bit of $u ^ v$.',
        'Split the numbers by that bit and XOR each group.',
      ],
      bruteForce: {
        idea: 'Count with a dictionary and return the keys with count 1.',
        code: `from collections import Counter

def single_number_iii(nums):
    return sorted(x for x, c in Counter(nums).items() if c == 1)`,
        time: '$O(n)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'XOR all, isolate a differing bit with lowbit, XOR the two groups.',
        code: `def single_number_iii(nums):
    d = 0
    for x in nums:
        d ^= x                    # d = u ^ v, non-zero
    low = d & -d                  # a bit where u and v differ
    u = 0
    for x in nums:
        if x & low:
            u ^= x                # the group with that bit set
    v = d ^ u
    return sorted([u, v])`,
        time: '$O(n)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: 'All pairs cancel, so $d = u ^ v$; $d ≠ 0$ since $u ≠ v$. The lowest set bit of $d$ is a position where exactly one of $u, v$ has a 1. Equal numbers have equal bits, so each pair lies entirely in one group and cancels there; the group with the bit set contains exactly one of $u, v$, so its XOR is that number, and the other is $d ^ u$. Negative numbers work unchanged in Python: `d & -d` is a positive power of two even when $d < 0$ (infinite two\'s complement), and `x & low` tests that bit of any integer.' },
      ],
      tests: [
        { input: 'single_number_iii([1, 2, 1, 3, 2, 5])', expected: '[3, 5]' },
        { input: 'single_number_iii([-1, 0])', expected: '[-1, 0]' },
        { input: 'single_number_iii([0, 1])', expected: '[0, 1]' },
        { input: 'single_number_iii([-2147483648, 7, 7, 2147483647])', expected: '[-2147483648, 2147483647]' },
      ],
    },
    {
      id: 'bit-manipulation/max-word-product', title: 'Maximum product of word lengths', level: 'medium', patterns: ['bit-manipulation'],
      statement: [{ t: 'p', text: 'Return the largest `len(a) * len(b)` over pairs of words from `words` that share **no** letter, or 0 if no such pair exists.' }],
      examples: [
        { input: 'words = ["abcw", "baz", "foo", "bar", "xtfn", "abcdef"]', output: '16', explanation: '`"abcw"` and `"xtfn"`.' },
        { input: 'words = ["a", "aa", "aaa"]', output: '0' },
      ],
      constraints: ['$2 ≤ n ≤ 1000$', 'words have 1–1000 lowercase letters'],
      hints: [
        'Comparing two words letter by letter costs their lengths; you compare $O(n²)$ pairs.',
        'Only **which** letters a word contains matters. 26 letters fit in one integer.',
        'Two words share no letter exactly when their masks AND to 0.',
      ],
      bruteForce: {
        idea: 'For each pair, test for a common letter with sets built on the fly.',
        code: `def max_product(words):
    best = 0
    for i in range(len(words)):
        for j in range(i + 1, len(words)):
            if not set(words[i]) & set(words[j]):
                best = max(best, len(words[i]) * len(words[j]))
    return best`,
        time: '$O(n² · L)$', space: '$O(L)$',
      },
      optimized: {
        idea: 'Precompute a 26-bit letter mask per word; a pair is disjoint when the masks AND to 0. Keep only the longest word per mask.',
        code: `def max_product(words):
    longest = {}                                  # mask -> longest word length with that mask
    for w in words:
        m = 0
        for ch in w:
            m |= 1 << (ord(ch) - ord('a'))
        longest[m] = max(longest.get(m, 0), len(w))
    items = list(longest.items())
    best = 0
    for i in range(len(items)):
        for j in range(i + 1, len(items)):
            if items[i][0] & items[j][0] == 0:
                best = max(best, items[i][1] * items[j][1])
    return best`,
        time: '$O(total letters + K²)$ for $K ≤ min(n, 2²⁶)$ distinct masks', space: '$O(K)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Bit $c$ of a word\'s mask is set exactly when letter $c$ occurs in the word, so `m1 & m2 == 0` exactly when no letter is shared. Words with the same mask are interchangeable for the disjointness test, so only the longest one of each mask can be part of a best pair; keeping it does not lose the optimum. Two **different** words with the same mask always share a letter (each has at least one), so comparing distinct masks only is enough. Each pair test is one AND instead of building sets: measured 0.76 s against 1.54 s for 2,000 random words.' },
      ],
      tests: [
        { input: "max_product(['abcw', 'baz', 'foo', 'bar', 'xtfn', 'abcdef'])", expected: '16' },
        { input: "max_product(['a', 'ab', 'abc', 'd', 'cd', 'bcd', 'abcd'])", expected: '4' },
        { input: "max_product(['a', 'aa', 'aaa'])", expected: '0' },
        { input: "max_product(['ab', 'ba', 'cd'])", expected: '4' },
      ],
    },
    {
      id: 'bit-manipulation/maximum-xor', title: 'Maximum XOR of two numbers', level: 'hard', patterns: ['bit-manipulation', 'trie'],
      statement: [{ t: 'p', text: 'Given non-negative integers `nums`, return the maximum of `nums[i] ^ nums[j]` over all pairs (including $i = j$, which gives 0), in $O(n · B)$ for $B$-bit numbers.' }],
      examples: [
        { input: 'nums = [3, 10, 5, 25, 2, 8]', output: '28', explanation: '$5 ^ 25 = 00101 ^ 11001 = 11100$.' },
        { input: 'nums = [0]', output: '0' },
      ],
      constraints: ['$1 ≤ n ≤ 2 × 10⁵$', '$0 ≤ nums[i] < 2³¹$'],
      hints: [
        'All pairs is $O(n²)$.',
        'A higher bit is worth more than all lower bits together. Decide the answer\'s bits from the top, greedily.',
        'Having fixed the top bits of the answer as `best`, can the next bit be 1? It can if two numbers\' prefixes XOR to `best * 2 + 1`. With a set of prefixes $p$, test whether `candidate ^ p` is in the set.',
      ],
      bruteForce: {
        idea: 'Try every pair.',
        code: `def find_maximum_xor(nums):
    return max(a ^ b for a in nums for b in nums)`,
        time: '$O(n²)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'Greedy from the highest bit, checking each candidate prefix with a hash set of number prefixes.',
        code: `def find_maximum_xor(nums):
    best = 0
    for bit in range(max(nums).bit_length() - 1, -1, -1):
        prefixes = {x >> bit for x in nums}          # the top bits of every number
        candidate = (best << 1) | 1                  # try to set this bit of the answer
        if any(candidate ^ p in prefixes for p in prefixes):
            best = candidate
        else:
            best = best << 1
    return best`,
        time: '$O(n · B)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Greedy is safe:** bit $b$ is worth $2ᵇ$, more than all lower bits together ($2ᵇ − 1$). So an answer with a 1 at the highest possible position beats any answer with 0 there, whatever happens below: deciding bits from the top, always taking 1 when **some** pair achieves the prefix so far plus a 1, gives the maximum.' },
        { t: 'p', text: '**The test is exact.** Invariant: after processing bit $b$, `best` is the largest value of `(x ^ y) >> b` over all pairs. For the next bit, a pair achieves prefix `candidate` exactly when `(x >> b) ^ (y >> b) == candidate`, i.e. when `candidate ^ p` is a prefix for some prefix $p$ (XOR is its own inverse). If the bit cannot be 1, the best prefix is `best << 1` (the pair achieving `best` gives at least that). Each bit costs $O(n)$ with a set, so $O(n · B)$; a binary trie ([Tries](#tries)) reaches the same bound with one walk per number.' },
      ],
      tests: [
        { input: 'find_maximum_xor([3, 10, 5, 25, 2, 8])', expected: '28' },
        { input: 'find_maximum_xor([0])', expected: '0' },
        { input: 'find_maximum_xor([14, 70, 53, 83, 49, 91, 36, 80, 92, 51, 66, 70])', expected: '127' },
        { input: 'find_maximum_xor([8, 8])', expected: '0' },
        { input: 'find_maximum_xor([1, 2])', expected: '3' },
      ],
    },
    {
      id: 'bit-manipulation/sum-without-plus', title: 'Sum of two integers without + or −', level: 'interview', patterns: ['bit-manipulation'],
      statement: [{ t: 'p', text: 'Return $a + b$ for 32-bit signed integers without using `+`, `-` (binary or unary) or `sum`. Assume the result fits in 32 bits, as it would in Java. Your code must work for negative inputs in Python.' }],
      examples: [
        { input: 'a = 1, b = 2', output: '3' },
        { input: 'a = -1, b = 1', output: '0' },
        { input: 'a = -12, b = -8', output: '-20' },
      ],
      constraints: ['$−1000 ≤ a, b ≤ 1000$ (any 32-bit inputs whose sum fits in 32 bits)'],
      hints: [
        'Without carries, binary addition is XOR. Where do carries come from?',
        'Carries are generated where both bits are 1, and move one place left: `(a & b) << 1`. Then add the carries to the XOR, which is the same problem again.',
        'In Python, $−1$ has infinitely many 1 bits, so the carry can travel forever. Keep only 32 bits at every step, and convert the final pattern back to a signed value.',
      ],
      bruteForce: {
        idea: 'A ripple-carry adder: add bit by bit from bit 0 to bit 31 with an explicit carry, as hardware does.',
        code: `def get_sum(a, b):
    a &= 0xFFFFFFFF
    b &= 0xFFFFFFFF
    result, carry = 0, 0
    for i in range(32):
        x, y = a >> i & 1, b >> i & 1
        s = x ^ y ^ carry                          # the sum bit
        carry = (x & y) | (x & carry) | (y & carry)   # majority: carry out
        result |= s << i
    return result if result < 1 << 31 else ~(result ^ 0xFFFFFFFF)`,
        time: '$O(32)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'Add all carries in parallel: `a, b = a ^ b, (a & b) << 1`, masked to 32 bits, until there is no carry.',
        code: `def get_sum(a, b):
    MASK = 0xFFFFFFFF
    a &= MASK
    b &= MASK
    while b:
        carry = ((a & b) << 1) & MASK   # bits that carry, moved to where they land
        a = a ^ b                       # sum without the carries
        b = carry
    # a is a 32-bit pattern: read it as signed without using minus
    return a if a <= 0x7FFFFFFF else ~(a ^ MASK)`,
        time: '$O(32)$ iterations at most', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Invariant:** $a + b$ (mod $2³²$) never changes. Bit by bit, $x + y = (x ^ y) + 2(x & y)$: XOR is the sum digit and AND is the carry. So $a + b = (a ^ b) + ((a & b) << 1)$, and masking keeps it true mod $2³²$. **Termination:** after the $t$-th iteration the low $t$ bits of `b` are 0, because a carry produced from bits that are all 0 below position $t − 1$ lands at position $t$ or higher. So after at most 32 iterations `b` is masked to 0, and `a` holds $a + b$ mod $2³²$, which is the true sum since it fits in 32 bits.' },
        { t: 'p', text: '**Back to signed without minus.** If the top bit is set, the value is $a − 2³²$. Since $~y = −y − 1$, we have $~(a ^ MASK) = ~(MASK − a) = a − MASK − 1 = a − 2³²$ (for $0 ≤ a ≤ MASK$, $a ^ MASK = MASK − a$ because XOR with all ones subtracts from all ones without borrows). Without the masks, $a = −1$, $b = 1$ never terminates in Python: the carry runs through infinitely many 1s.' },
      ],
      tests: [
        { input: 'get_sum(1, 2)', expected: '3' },
        { input: 'get_sum(-1, 1)', expected: '0' },
        { input: 'get_sum(-12, -8)', expected: '-20' },
        { input: 'get_sum(0, 0)', expected: '0' },
        { input: 'get_sum(-1000, 999)', expected: '-1' },
        { input: 'get_sum(2147483647, -2147483648)', expected: '-1' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'trace', id: 'kc-trace', prompt: [{ t: 'p', text: 'What does this print?' }], code: `x = 44                # 101100
print(x & (x - 1), x & -x, x >> 2, x ^ 0b111, (x).bit_count())`, answer: '40 4 11 43 3',
        why: '`x & (x - 1)` clears bit 2: $101000 = 40$. `x & -x` keeps it: 4. `x >> 2` $= ⌊44/4⌋ = 11$. $101100 ^ 000111 = 101011 = 43$. Three set bits.' },
      { type: 'truefalse', id: 'kc-shift', prompt: [{ t: 'p', text: 'In Python, `-7 >> 1` equals `-3`.' }], answer: false, why: 'Right shift is floor division by 2: $⌊−3.5⌋ = −4$. C\'s `/` would give $−3$, but `>>` on negatives is floor in Python (and arithmetic shift in C).' },
      { type: 'mcq', id: 'kc-pow2', prompt: [{ t: 'p', text: 'Which expression is `True` exactly when `x` is a power of two?' }], options: [
        { text: '`x > 0 and x & (x - 1) == 0`', correct: true, why: 'A power of two has one set bit; clearing it leaves 0. `x > 0` excludes 0 and negatives.' },
        { text: '`x & (x - 1) == 0`', correct: false, why: 'True for 0 as well, which is not a power of two.' },
        { text: '`x & 1 == 0`', correct: false, why: 'That tests evenness: 6 is even but not a power of two, and 1 is a power of two but odd.' },
        { text: '`x % 2 == 0 and x > 0`', correct: false, why: 'Also only evenness.' },
      ] },
    ],
    mcqs: [
      { type: 'mcq', id: 'mcq-mask', prompt: [{ t: 'p', text: 'A 32-bit problem gives you the Python value `v = 0xFFFFFFFE` as a result pattern. What signed integer is it?' }], options: [
        { text: '$−2$', correct: true, why: 'The top bit is set, so subtract $2³²$: $4294967294 − 4294967296 = −2$.' },
        { text: '4294967294', correct: false, why: 'That is the unsigned reading; the problem asked for a signed 32-bit value.' },
        { text: '$−1$', correct: false, why: '$−1$ is all 32 ones, `0xFFFFFFFF`.' },
        { text: '$−4294967294$', correct: false, why: 'Negating the unsigned value is not how two\'s complement works.' },
      ] },
      { type: 'mcq', id: 'mcq-xor', prompt: [{ t: 'p', text: 'Every value of `nums` appears exactly **three** times except one, which appears once. What does XOR of all elements return?' }], options: [
        { text: 'The XOR of the single value with every tripled value (each tripled value counts once).', correct: true, why: '$v ^ v ^ v = v$, so triples do not cancel. XOR alone cannot solve this; count bits mod 3 instead (mastery challenge).' },
        { text: 'The single value.', correct: false, why: 'That needs every other value to appear an even number of times.' },
        { text: '0', correct: false, why: 'Only if the leftovers happen to cancel.' },
        { text: 'The tripled values only.', correct: false, why: 'The single value is included too.' },
      ] },
      { type: 'complexity', id: 'cx-submask', prompt: [{ t: 'p', text: '`for m in range(1 << n):` then enumerate every submask of `m` with `s = (s - 1) & m`. Total iterations:' }], options: [
        { text: '$3ⁿ$', correct: true, why: 'Each element is outside $m$, in $m$ but not $s$, or in both: $3ⁿ$ pairs $(m, s)$.' },
        { text: '$4ⁿ$', correct: false, why: 'That counts all pairs of masks, including $s ⊄ m$, which the loop never visits.' },
        { text: '$n · 2ⁿ$', correct: false, why: 'Too small: the full mask alone has $2ⁿ$ submasks, and the sum over all masks is $Σ C(n, j)2ʲ = 3ⁿ$.' },
        { text: '$2ⁿ$', correct: false, why: 'That is the number of masks, not of (mask, submask) pairs.' },
      ] },
      { type: 'mcq', id: 'mcq-lowbit', prompt: [{ t: 'p', text: 'Why does `x & -x` give the lowest set bit?' }], options: [
        { text: '$−x = ~x + 1$: the +1 carries through the zeros below the lowest 1, so $−x$ agrees with $x$ on that bit and the zeros below it and is opposite above.', correct: true, why: 'So the AND keeps only that bit.' },
        { text: 'Negation reverses the bit order.', correct: false, why: 'It complements and adds one; it never reverses.' },
        { text: 'It only works for powers of two.', correct: false, why: 'It works for every positive $x$; for a power of two it returns $x$.' },
        { text: '$−x$ has only its lowest bit set.', correct: false, why: '$−x$ has many bits set (infinitely many in Python).' },
      ] },
      { type: 'mcq', id: 'mcq-precedence', prompt: [{ t: 'p', text: 'A JavaScript solution has `if (x & 1 == 0) evens++;`. What happens?' }], options: [
        { text: '`evens` never increases: `==` binds tighter, so it is `x & (1 == 0)` = `x & 0` = 0.', correct: true, why: 'Write `(x & 1) === 0`. Python happens to parse the unparenthesised form as intended.' },
        { text: 'It counts even numbers correctly.', correct: false, why: 'Only in Python, whose comparisons bind more loosely than `&`.' },
        { text: 'It counts odd numbers.', correct: false, why: 'The expression is always 0, so the branch is never taken.' },
        { text: 'It is a syntax error.', correct: false, why: 'It is valid JavaScript; that is why the bug is silent.' },
      ] },
    ],
    conceptual: [
      { id: 'con-twos', question: 'Explain two\'s complement, prove −x = ~x + 1, and explain how Python integers differ from 32-bit integers and how to simulate the latter.',
        modelAnswer: [{ t: 'p', text: 'In $w$-bit two\'s complement the top bit has weight $−2^(w − 1)$ and the rest their usual positive weights, giving the range $−2^(w − 1) … 2^(w − 1) − 1$; unsigned addition with the carry dropped is correct signed addition. $x + ~x$ is all ones, which is $−1$, so $~x = −x − 1$ and $−x = ~x + 1$. Python integers have no width: they never overflow, and bitwise operators act as if negatives had infinitely many leading 1s. To simulate 32-bit behaviour, keep the low 32 bits with `& 0xFFFFFFFF` after each step (an unsigned pattern), and read the final pattern as signed by subtracting $2³²$ when it is at least $2³¹$.' }],
        rubric: ['Weights and range.', 'Proof of the negation identity.', 'Infinite sign bits in Python; masking and conversion back.'] },
      { id: 'con-lowbit', question: 'Prove that x & (x − 1) clears the lowest set bit of x > 0, and use it to justify the power-of-two test and Kernighan\'s popcount.',
        modelAnswer: [{ t: 'p', text: 'Write $x = P10ᵏ$. Subtracting 1 borrows through the $k$ zeros: $x − 1 = P01ᵏ$. They agree on $P$ and differ in every lower position, so the AND is $P00ᵏ$: the lowest 1 cleared, the rest unchanged. A positive $x$ is a power of two iff it has exactly one set bit iff clearing it leaves 0, hence `x > 0 and x & (x - 1) == 0`. Kernighan\'s loop applies the operation until 0; each step removes exactly one set bit, so the number of iterations is the popcount.' }],
        rubric: ['Borrow argument.', 'Power-of-two equivalence including $x > 0$.', 'One iteration per set bit.'] },
      { id: 'con-submask', question: 'Explain why s = (s − 1) & m enumerates all submasks of m, and why enumerating submasks of all n-bit masks costs 3ⁿ.',
        modelAnswer: [{ t: 'p', text: 'Restrict attention to the positions where $m$ has a 1; a submask is any pattern on those positions. Subtracting 1 from $s$ clears its lowest 1 and sets every lower bit; AND with $m$ keeps the lower bits that are positions of $m$. On the squeezed positions this is exactly subtracting 1, so starting from $m$ the loop counts down through all $2^|m|$ patterns to 0 (and must record 0 before stopping). Over all $m$, each pair $(m, s ⊆ m)$ assigns each element one of three states (not in $m$, in $m$ only, in both), so there are $3ⁿ$ pairs; equivalently $Σ C(n, j) 2ʲ = 3ⁿ$.' }],
        rubric: ['Squeezed-counter argument.', 'Correct stopping (record 0).', 'Three-state counting.'] },
    ],
    codingExercises: [
      { id: 'ex-xor-queries', prompt: [{ t: 'p', text: 'Write `xor_queries(arr, queries)`: for each `[l, r]` return `arr[l] ^ … ^ arr[r]`, in $O(n + q)$ total.' }],
        starterCode: `def xor_queries(arr, queries):
    # your code here
    pass`,
        solution: `def xor_queries(arr, queries):
    X = [0] * (len(arr) + 1)
    for i, x in enumerate(arr):
        X[i + 1] = X[i] ^ x               # X[i] = XOR of arr[:i]
    return [X[r + 1] ^ X[l] for l, r in queries]`,
        tests: [
          { input: 'xor_queries([1, 3, 4, 8], [[0, 1], [1, 2], [0, 3], [3, 3]])', expected: '[2, 7, 14, 8]' },
          { input: 'xor_queries([4, 8, 2, 10], [[2, 3], [1, 3], [0, 0], [0, 3]])', expected: '[8, 0, 4, 4]' },
          { input: 'xor_queries([5], [[0, 0]])', expected: '[5]' },
        ] },
      { id: 'ex-total-hamming', prompt: [{ t: 'p', text: 'The Hamming distance of two integers is the number of bit positions where they differ. Write `total_hamming_distance(nums)`: the sum over all pairs, in $O(32n)$ for non-negative 32-bit values. Hint: count, per bit, how many numbers have it set.' }],
        starterCode: `def total_hamming_distance(nums):
    # your code here
    pass`,
        solution: `def total_hamming_distance(nums):
    n, total = len(nums), 0
    for b in range(32):
        ones = sum(x >> b & 1 for x in nums)
        total += ones * (n - ones)        # pairs that differ in bit b
    return total`,
        tests: [
          { input: 'total_hamming_distance([4, 14, 2])', expected: '6' },
          { input: 'total_hamming_distance([4, 14, 4])', expected: '4' },
          { input: 'total_hamming_distance([7])', expected: '0' },
          { input: 'total_hamming_distance([0, 2**31])', expected: '1' },
        ] },
      { id: 'ex-power-of-four', prompt: [{ t: 'p', text: 'Write `is_power_of_four(n)` with bit operations only (no loops, no logarithms).' }],
        starterCode: `def is_power_of_four(n):
    # your code here
    pass`,
        solution: `def is_power_of_four(n):
    # one set bit, and it sits at an even position (bits 0, 2, 4, ...)
    return n > 0 and n & (n - 1) == 0 and n & 0x5555555555555555 == n`,
        tests: [
          { input: 'is_power_of_four(16)', expected: 'True' },
          { input: 'is_power_of_four(8)', expected: 'False' },
          { input: 'is_power_of_four(1)', expected: 'True' },
          { input: 'is_power_of_four(0)', expected: 'False' },
          { input: 'is_power_of_four(4**31)', expected: 'True' },
        ] },
    ],
    masteryChallenge: {
      id: 'bit-manipulation/single-number-ii', title: 'Single number among triples', level: 'interview', patterns: ['bit-manipulation'],
      statement: [{ t: 'p', text: 'Every value of `nums` appears exactly three times except one, which appears once. Values are 32-bit signed integers. Return the single value in $O(n)$ time and $O(1)$ extra space, and make sure negative answers come out right in Python.' }],
      examples: [
        { input: 'nums = [2, 2, 3, 2]', output: '3' },
        { input: 'nums = [0, 1, 0, 1, 0, 1, 99]', output: '99' },
        { input: 'nums = [-2, -2, 1, 1, 4, 1, 4, 4, -5, -2]', output: '-5' },
      ],
      constraints: ['$1 ≤ n ≤ 3 × 10⁴$', '$−2³¹ ≤ nums[i] ≤ 2³¹ − 1$'],
      hints: [
        'XOR fails: triples do not cancel. Look at one bit position at a time.',
        'In bit $b$, the tripled values contribute a multiple of 3 ones. What does `count % 3` tell you?',
        'Build the answer from the 32 bits `count_b % 3`. In Python the result is a 32-bit pattern; if bit 31 is set, convert to a negative number.',
      ],
      bruteForce: {
        idea: 'Count occurrences with a dictionary.',
        code: `from collections import Counter

def single_number_ii(nums):
    return next(x for x, c in Counter(nums).items() if c == 1)`,
        time: '$O(n)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'For each of the 32 bits, count the ones mod 3: the remainder is that bit of the answer. Then read the pattern as signed.',
        code: `def single_number_ii(nums):
    result = 0
    for b in range(32):
        count = 0
        for x in nums:
            count += x >> b & 1          # works for negatives: their low 32 bits
        if count % 3:
            result |= 1 << b
    # result is a 32-bit pattern; bit 31 set means negative
    return result - (1 << 32) if result >> 31 & 1 else result`,
        time: '$O(32n)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Per bit.** Fix a position $b < 32$. Each value appearing three times contributes 0 or 3 ones to the count of bit $b$, so those contribute a multiple of 3. The single value $u$ contributes its own bit. Hence `count % 3` is bit $b$ of $u$\'s 32-bit pattern (0 or 1, never 2). For negative inputs, `x >> b & 1` reads bit $b$ of the infinite two\'s complement form, which agrees with the 32-bit pattern for $b < 32$. So `result` is exactly $u$\'s 32-bit pattern, and subtracting $2³²$ when bit 31 is set recovers a negative $u$ (without it, the third example would return 4294967291).' },
        { t: 'p', text: '**A faster state machine [Advanced].** Two masks `ones` and `twos` hold, for every bit at once, the count mod 3 in a two-bit code: `ones = (ones ^ x) & ~twos`, then `twos = (twos ^ x) & ~ones`. After all elements, `ones` is the answer. In Python it needs no sign fix, because the masks inherit infinite sign bits from the inputs. It is $O(n)$ with 2 masks, and the generalisation (count mod $k$) is the bit-counting loop above.' },
      ],
      tests: [
        { input: 'single_number_ii([2, 2, 3, 2])', expected: '3' },
        { input: 'single_number_ii([0, 1, 0, 1, 0, 1, 99])', expected: '99' },
        { input: 'single_number_ii([-2, -2, 1, 1, 4, 1, 4, 4, -5, -2])', expected: '-5' },
        { input: 'single_number_ii([-2147483648])', expected: '-2147483648' },
        { input: 'single_number_ii([7, 7, 7, -1])', expected: '-1' },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      '**Operators:** `&` both, `|` either, `^` differ, `~x = −x − 1`, `x << k = x · 2ᵏ`, `x >> k = ⌊x / 2ᵏ⌋` (floor, also for negatives). Parenthesise: in C/Java/JS `x & 1 == 0` is `x & (1 == 0)`.',
      '**Two\'s complement:** top bit weighs $−2^(w − 1)$; $−x = ~x + 1$. **Python** ints are unbounded and act as if negatives had infinitely many 1s: use `x & 0xFFFFFFFF` for a 32-bit pattern and `v - (1 << 32) if v >= 1 << 31 else v` to read it back. `bin(-5)` is `-0b101`.',
      '**Single bits:** test `x >> i & 1`, set `x | 1 << i`, clear `x & ~(1 << i)`, toggle `x ^ 1 << i`.',
      '**`x & (x - 1)`** clears the lowest set bit (power of two: `x > 0 and x & (x - 1) == 0`; Kernighan popcount). **`x & -x`** isolates it (Fenwick trees).',
      '**XOR** is associative, commutative, $x ^ 0 = x$, $x ^ x = 0$: pairs cancel (single number), prefixes give range XOR, $0 ^ … ^ n = [n, 1, n + 1, 0][n % 4]$, a set bit of $u ^ v$ separates two singles.',
      '**Masks are sets:** `for mask in range(1 << n)` lists all subsets; `s = (s - 1) & m` lists submasks (record 0, then stop); all submasks of all masks cost $3ⁿ$.',
      'In Python, use bits to change the algorithm or the memory; for micro-operations the built-ins (`bit_count`, `bit_length`) are faster than tricks.',
    ],
    complexity: [
      { operation: 'bit operations (machine word)', worst: '$O(1)$', space: '$O(1)$', why: 'All bits in parallel.' },
      { operation: 'popcount / Kernighan', worst: '$O(set bits)$', space: '$O(1)$', why: 'One set bit cleared per step.' },
      { operation: 'all subsets / submasks of $m$ / all submasks', worst: '$2ⁿ$ / $2^|m|$ / $3ⁿ$', space: '$O(1)$', why: 'Counting arguments in section D.' },
    ],
    templates: [
      { id: 'tpl-bits', title: 'Bit toolkit', code: `bit = x >> i & 1
x |= 1 << i               # set
x &= ~(1 << i)            # clear
x ^= 1 << i               # toggle
low = x & -x              # lowest set bit
x &= x - 1                # clear lowest set bit
is_pow2 = x > 0 and x & (x - 1) == 0` },
      { id: 'tpl-int32', title: '32-bit simulation', code: `MASK = 0xFFFFFFFF
v = x & MASK                                   # 32-bit pattern
signed = v - (1 << 32) if v >= 1 << 31 else v  # back to a signed value` },
      { id: 'tpl-masks', title: 'Subsets and submasks', code: `for mask in range(1 << n):           # every subset of n items
    items = [a[i] for i in range(n) if mask >> i & 1]

s = m
while True:                          # every submask of m, m down to 0
    visit(s)
    if s == 0:
        break
    s = (s - 1) & m` },
    ],
  },

  flashcards: [
    { id: 'fc-ops', front: '`12 & 10`, `12 | 10`, `12 ^ 10`?', back: '8, 14, 6 (`1100` with `1010`).' },
    { id: 'fc-not', front: 'What is `~x` in Python?', back: '$−x − 1$ (flip every bit of the infinite two\'s complement form).' },
    { id: 'fc-shift', front: '`-5 >> 1` in Python?', back: '$−3$: right shift is floor division by 2.' },
    { id: 'fc-neg', front: 'Two\'s complement negation?', back: '$−x = ~x + 1$, because $x + ~x$ is all ones $= −1$.' },
    { id: 'fc-mask', front: 'Signed 32-bit value of a pattern $v$?', back: '`v - (1 << 32) if v >= 1 << 31 else v`; get the pattern with `x & 0xFFFFFFFF`.' },
    { id: 'fc-clear-low', front: 'What does `x & (x - 1)` do?', back: 'Clears the lowest set bit.' },
    { id: 'fc-lowbit', front: 'What does `x & -x` give?', back: 'The lowest set bit, as a power of two.' },
    { id: 'fc-pow2', front: 'Power-of-two test?', back: '`x > 0 and x & (x - 1) == 0`.' },
    { id: 'fc-xor', front: 'Why does XOR find the single number?', back: 'Associative + commutative, $v ^ v = 0$, $x ^ 0 = x$: every pair cancels.' },
    { id: 'fc-xor-n', front: '$0 ^ 1 ^ … ^ n$?', back: '$n, 1, n + 1, 0$ for $n % 4 = 0, 1, 2, 3$.' },
    { id: 'fc-submask', front: 'Next submask of $m$ below $s$?', back: '`(s - 1) & m`; record 0 before stopping.' },
    { id: 'fc-3n', front: 'Cost of all submasks of all $n$-bit masks?', back: '$3ⁿ$.' },
    { id: 'fc-prec', front: 'Why parenthesise `x & 1 == 0`?', back: 'In C/Java/JS it parses as `x & (1 == 0)`.' },
  ],
};
