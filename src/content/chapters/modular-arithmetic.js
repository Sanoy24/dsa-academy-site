// Chapter 82 · Modular Arithmetic and Fast Exponentiation. Data only (schema v1).
// Chapter 81 (gcd-and-primes) proved Euclid, Bézout and Euclid's lemma; chapter 5 proved binary
// exponentiation as an invariant example and chapter 10 had recursive pow, both without a modulus;
// chapter 40 (prefix-sums) used remainders and contrasted Python's % with Java's. This chapter
// builds the system: congruences and which operations respect them (with proofs), why division does
// not, % on negatives across languages, overflow and the choice of 10⁹ + 7, modular exponentiation,
// inverses by Fermat and by extended Euclid with their conditions, and [Advanced] Euler, CRT
// (including non-coprime moduli) and matrix powers. nCr mod p is left to chapter 83.

const G = (rows, highlight = []) => ({ kind: 'grid', cells: rows, highlight });
// Multiplication table of the non-zero residues mod m, with a header row and column.
const TABLE = (m) => {
  const k = Array.from({ length: m - 1 }, (_, i) => i + 1);
  const cells = [['×', ...k], ...k.map((a) => [a, ...k.map((b) => (a * b) % m)])];
  const highlight = [];
  k.forEach((a, i) => k.forEach((b, j) => { if ((a * b) % m === 1) highlight.push([i + 1, j + 1]); }));
  return G(cells, highlight);
};

export default {
  schemaVersion: 1,
  id: 'modular-arithmetic',

  // A — objectives
  objectives: [
    'State what $a ≡ b (mod m)$ means, and prove that addition, subtraction, multiplication and powers respect it, so you may reduce after every step.',
    'Give a counterexample to division under a modulus, and say exactly when cancelling a factor is allowed.',
    'Predict `%` on negative numbers in Python, JavaScript, Java and Go, and write code that is right in all of them.',
    'Implement **fast modular exponentiation**, prove it with an invariant, and count its multiplications.',
    'Compute **modular inverses** by Fermat\'s little theorem and by extended Euclid, and state the condition each one needs.',
    'Explain why answers are requested modulo $10⁹ + 7$, and where fixed-width integers overflow.',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'gcd-and-primes': 'You need division with remainder, extended Euclid ($ax + by = gcd(a, b)$), Euclid\'s lemma (a prime dividing $ab$ divides $a$ or $b$) and the word **coprime** (gcd equal to 1).',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'It is 9 o\'clock. What time will a 12-hour clock show in 100 hours? You do not count to 109. You notice that every 12 hours the clock returns to where it was, so only the remainder of 100 matters: $100 = 8 · 12 + 4$, and four hours after 9 is 1 o\'clock. You threw away 96 hours and the answer did not change.' },
    { t: 'p', text: 'Modular arithmetic is the study of what you may throw away. The answer turns out to be very generous: in any calculation made of additions, subtractions and multiplications, you may replace any intermediate number by its remainder, at any time, and the final remainder is still right. That is why a program can compute the remainder of a number with a million digits without ever storing it. It is also why so many counting problems end with "return the answer modulo $10⁹ + 7$": the true count has thousands of digits, and the remainder fits in one machine word.' },
    { t: 'p', text: 'One operation breaks the pattern: division. Knowing why, and what replaces it, is the difference between using this tool and being surprised by it.' },
    { t: 'predict', prompt: 'What is the last digit of 7 to the power 4? (Try it without computing 7⁴ in full: keep only the last digit after each multiplication.)', accept: ['1'], numeric: true, placeholder: 'a digit', explain: '**1**. $7 · 7 = 49 → 9$, then $9 · 7 = 63 → 3$, then $3 · 7 = 21 → 1$. Indeed $7⁴ = 2401$. The last digit is the remainder mod 10, and dropping the other digits along the way changed nothing.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'congruence', title: 'Congruence, and the operations that respect it', label: 'essential',
      blocks: [
        { t: 'p', text: 'Fix a **modulus** $m ≥ 1$. We write $a ≡ b (mod m)$, "$a$ is **congruent** to $b$ modulo $m$", when $m$ divides $a − b$. Equivalently, $a$ and $b$ leave the same remainder when divided by $m$. So $100 ≡ 4 (mod 12)$ and $−1 ≡ 11 (mod 12)$.' },
        { t: 'p', text: 'Two notations are easily confused. $a mod m$ (in code `a % m`) is an **operation** that returns a number, the remainder in $0 … m − 1$, also called the **residue**. $a ≡ b (mod m)$ is a **statement** about two numbers, true or false. Every integer is congruent to exactly one residue.' },
        { t: 'callout', tone: 'proof', title: 'Sums, differences, products and powers', blocks: [
          { t: 'p', text: 'Let $a ≡ a′$ and $b ≡ b′ (mod m)$, so $a − a′ = ms$ and $b − b′ = mt$ for some integers.' },
          { t: 'list', items: [
            '**Sum:** $(a + b) − (a′ + b′) = m(s + t)$, so $a + b ≡ a′ + b′$. The difference is the same with $s − t$.',
            '**Product:** $ab − a′b′ = a(b − b′) + b′(a − a′) = m(at + b′s)$, so $ab ≡ a′b′$.',
            '**Power:** $aᵏ ≡ a′ᵏ$ for $k ≥ 0$, by applying the product rule $k$ times (induction). ∎',
          ] },
        ] },
        { t: 'p', text: 'Since `x % m` is congruent to `x`, this proves the working rule: **in a computation built from `+`, `-` and `*`, you may insert `% m` anywhere, and the final `% m` is unchanged.**' },
        { t: 'formula', text: '(a + b) % m = ((a % m) + (b % m)) % m\n(a · b) % m = ((a % m) · (b % m)) % m', caption: 'The outer % is still needed: the sum of two residues can be as large as 2m − 2.' },
        { t: 'p', text: '**Exponents do not reduce this way.** The base may be reduced mod $m$, the exponent may not: $2⁷ = 128 ≡ 3 (mod 5)$, but replacing 7 by $7 mod 5 = 2$ gives $2² = 4$. An exponent counts multiplications; it is not one of the numbers being multiplied. (There is a correct rule for exponents, with a different modulus, in the section on inverses.)' },
        { t: 'p', text: '**Order and size are lost.** Residues cannot be compared: $13 > 11$, but mod 12 they are 1 and 11. So never take a `max` or `min` of reduced values, and never test "is the true answer 0?" on a residue, since 0 only says "divisible by $m$". Problems that ask for the maximum "modulo $10⁹ + 7$" mean: find the true maximum, then reduce once at the end.' },
      ],
    },
    {
      id: 'division', title: 'Why division is not allowed', label: 'essential',
      blocks: [
        { t: 'callout', tone: 'counterexample', title: 'Two ways it fails', blocks: [
          { t: 'p', text: '**Dividing residues.** $30 / 5 = 6$, and $6 mod 7 = 6$. Reduce first: $30 mod 7 = 2$ and $5 mod 7 = 5$, and `2 // 5` is 0. Reduction destroyed the fact that 30 is a multiple of 5.' },
          { t: 'p', text: '**Cancelling a factor.** $2 · 7 ≡ 2 · 4 (mod 6)$, because $14$ and $8$ both leave 2. Cancel the 2 and you get $7 ≡ 4 (mod 6)$, which is false: they leave 1 and 4.' },
        ] },
        { t: 'p', text: 'The second example shows the cause. Modulo 6, multiplying by 2 sends both 1 and 4 to 2. Information is lost, so the step cannot be undone. Modulo 5 multiplying by 2 sends 1, 2, 3, 4 to 2, 4, 1, 3, all different, so it can be undone. The difference is whether the factor shares a divisor with the modulus.' },
        { t: 'figure', diagram: TABLE(6), caption: 'Products mod 6. The rows of 2, 3 and 4 repeat values and contain 0, and never reach 1. Only the rows of 1 and 5 (coprime to 6) contain every residue once.' },
        { t: 'figure', diagram: TABLE(5), caption: 'Products mod 5, a prime. Every row is a rearrangement of 1–4, so every row contains a 1 (highlighted). Those pairs are **inverses**: 2 and 3, 4 and 4.' },
        { t: 'callout', tone: 'proof', title: 'The cancellation law', blocks: [
          { t: 'p', text: 'If $ac ≡ bc (mod m)$ and $gcd(c, m) = 1$, then $a ≡ b (mod m)$. Proof: $m | c(a − b)$ and $m$ is coprime to $c$, so $m | (a − b)$ by Euclid\'s lemma. ∎ In general, with $g = gcd(c, m)$, you may cancel $c$ only at the price of a smaller modulus: $a ≡ b (mod m/g)$. In the example, $7 ≡ 4 (mod 3)$ is true.' },
        ] },
        { t: 'p', text: 'So a formula with a division, such as $n(n − 1)/2$ or $n!/(k!(n − k)!)$, needs one of two treatments. Divide **exactly, before** reducing, when the full number is small enough. Or replace division by $c$ with multiplication by the **inverse** of $c$, when that exists.' },
      ],
    },
    {
      id: 'negatives', title: 'Remainders of negative numbers', label: 'essential',
      blocks: [
        { t: 'p', text: 'All languages satisfy $a = (a / b) · b + (a % b)$ with their own integer division. They differ in how that division rounds. Python floors, towards $−∞$. JavaScript, Java, C and Go truncate, towards 0. For a negative $a$ the remainders then differ.' },
        { t: 'table', head: ['expression', 'Python', 'JavaScript, Java, C, Go'], rows: [
          ['quotient of $−7$ and 3', '$−3$ (floor of $−2.33$)', '$−2$ (truncated; in JS `Math.trunc(-7 / 3)`)'],
          ['`-7 % 3`', '`2`', '`-1`'],
          ['`7 % -3`', '`-2`', '`1`'],
          ['sign of the remainder', 'sign of the divisor', 'sign of the dividend'],
        ], caption: 'For a positive modulus, Python always returns a residue in $0 … m − 1$. The others can return a value in $−(m − 1) … −1$.' },
        { t: 'p', text: 'Both $2$ and $−1$ are congruent to $−7$ mod 3, so neither is wrong. But a negative remainder is a bad array index and a bad hash key, and it is not the residue a judge expects. In truncating languages, normalize after every subtraction with `((a % m) + m) % m`. In Python plain `%` is enough: `(a - b) % m` is always in range.' },
        { t: 'code', lang: 'typescript', code: `// TypeScript / JavaScript: % keeps the sign of the dividend.
const mod = (a: number, m: number): number => ((a % m) + m) % m;
console.log(-7 % 3);         // -1
console.log(mod(-7, 3));     // 2
console.log(-3 % 3);         // -0   (negative zero; -0 === 0 is true)
console.log((2 - 5) % 7);    // -3   (a circular index computed this way is out of range)`, caption: 'The two-step normalization works for every sign of $a$ and every $m > 0$. Java also has `Math.floorMod(a, m)`.' },
      ],
    },
    {
      id: 'fast-power', title: 'Fast modular exponentiation', label: 'essential',
      blocks: [
        { t: 'p', text: 'To compute $bᵉ mod m$ for $e = 10¹⁸$, multiplying $e$ times is hopeless. Computing `b ** e` first is worse: the number itself would have about $10¹⁸$ digits. Combine two ideas: **reduce after every multiplication**, so numbers stay below $m²$, and **square repeatedly**, so few multiplications are needed.' },
        { t: 'p', text: 'Write the exponent in binary. For $e = 13 = 8 + 4 + 1$ we have $b¹³ = b⁸ · b⁴ · b¹$. The powers $b, b², b⁴, b⁸, …$ come from squaring the previous one. So walk through the bits of $e$ from the lowest, keep the current power `base`, and multiply it into `result` whenever the bit is 1 (listing 2).' },
        { t: 'callout', tone: 'proof', title: 'Correctness by a conserved quantity', blocks: [
          { t: 'p', text: '**Invariant:** at every loop test, $result · baseᵉ ≡ B^E (mod m)$, where $B$ and $E$ are the original inputs. Initially $result = 1$, $base = B$ and $e = E$.' },
          { t: 'p', text: '**Step.** If $e$ is odd, moving one factor `base` into `result` leaves the product unchanged and makes the exponent $e − 1$, which is even. Then $base^(2k) = (base²)ᵏ$, so squaring `base` and halving the exponent leaves it unchanged too. In code `e >>= 1` does both the $−1$ and the halving. Reducing mod $m$ respects congruence.' },
          { t: 'p', text: '**End.** $e$ halves (rounded down) each time, so it reaches 0, and then $result · base⁰ = result$ is the answer. ∎' },
        ] },
        { t: 'p', text: '**Cost.** The loop runs `e.bit_length()` times, which is $⌊log₂ e⌋ + 1$, with one squaring and at most one more multiplication each: at most 60 multiplications for $e ≈ 10⁹$ and 120 for $e = 10¹⁸$. Measured for $3^(10⁷) mod (10⁹ + 7)$: building the full power and then reducing took 6.2 s, ten million small multiplications took 1.1 s, and fast exponentiation about 0.00001 s.' },
        { t: 'p', text: 'Python has this built in: **`pow(b, e, m)`** with three arguments. Use it, but be able to write the loop. Never write `b ** e % m` or `pow(b, e) % m` for a large exponent, because both build the full power first.' },
      ],
    },
    {
      id: 'inverse', title: 'Modular inverses: what replaces division', label: 'essential',
      blocks: [
        { t: 'p', text: 'Dividing by $a$ is multiplying by $1/a$. Modulo $m$, the number that plays the role of $1/a$ is an integer $x$ with $a · x ≡ 1 (mod m)$. It is called the **modular inverse** of $a$ and written $a⁻¹$. For example $3 · 5 = 15 ≡ 1 (mod 7)$, so $3⁻¹ = 5$ modulo 7. And $12/3 = 4$ can be computed as $12 · 5 = 60 ≡ 4 (mod 7)$ ✓.' },
        { t: 'callout', tone: 'proof', title: 'The inverse exists exactly when gcd(a, m) = 1, and is unique', blocks: [
          { t: 'p', text: 'If $gcd(a, m) = 1$, Bézout gives $ax + my = 1$, so $ax ≡ 1 (mod m)$. Conversely, $ax ≡ 1$ means $ax − 1 = mk$, so any common divisor of $a$ and $m$ divides 1. If $x$ and $x′$ are both inverses, then $x ≡ x(ax′) = (xa)x′ ≡ x′$. ∎' },
          { t: 'p', text: '**Why it computes fractions.** If $c$ divides $n$ exactly, $n = c · q$, then $n · c⁻¹ ≡ c · q · c⁻¹ ≡ q$. So $(n mod m) · c⁻¹$ gives the residue of the true quotient, even though $n$ has been reduced.' },
        ] },
        { t: 'h', text: 'Method 1: extended Euclid (any modulus)' },
        { t: 'p', text: 'Run extended Euclid on $(a, m)$. If the gcd is 1, the coefficient $x$ of $a$, reduced mod $m$, is the inverse. Otherwise none exists. It takes $O(log m)$ steps and works for **every** modulus. In Python: `pow(a, -1, m)` (since 3.8), which raises `ValueError` if there is no inverse.' },
        { t: 'h', text: 'Method 2: Fermat\'s little theorem (prime modulus only)' },
        { t: 'formula', text: 'p prime, p ∤ a   ⇒   aᵖ⁻¹ ≡ 1 (mod p),   so   a⁻¹ ≡ aᵖ⁻² (mod p)' },
        { t: 'callout', tone: 'proof', title: 'Fermat\'s little theorem', blocks: [
          { t: 'p', text: 'Look at the $p − 1$ numbers $a, 2a, 3a, …, (p − 1)a$ modulo $p$. None is 0, because $p$ divides neither $a$ nor any $i < p$ (Euclid\'s lemma). They are all different: $ia ≡ ja$ implies $i ≡ j$ by cancellation. So they are the residues $1, 2, …, p − 1$ in some order, as each row of the mod 5 table shows. Multiply all of them:' },
          { t: 'formula', text: 'aᵖ⁻¹ · (p − 1)!  ≡  (p − 1)!   (mod p)' },
          { t: 'p', text: '$(p − 1)!$ is a product of numbers coprime to $p$, so it can be cancelled, leaving $a^(p − 1) ≡ 1$. Splitting off one factor, $a · a^(p − 2) ≡ 1$. ∎' },
        ] },
        { t: 'table', head: ['', 'extended Euclid', 'Fermat'], rows: [
          ['condition', '$gcd(a, m) = 1$', '$m$ **prime** and $m ∤ a$'],
          ['code', '`pow(a, -1, m)`', '`pow(a, m - 2, m)`'],
          ['time', '$O(log m)$', '$O(log m)$'],
          ['wrong use', 'reports it (gcd ≠ 1)', '**silent** wrong answer'],
          ['100,000 inverses mod $10⁹ + 7$', '0.16 s built-in, 0.23 s own loop', '0.25 s built-in, 0.67 s own loop'],
        ], caption: 'Fermat is the shortest to write in any language. Extended Euclid is more general and safer.' },
        { t: 'callout', tone: 'counterexample', title: 'Fermat with a composite modulus', blocks: [
          { t: 'p', text: 'Modulo 10, `pow(3, 8, 10)` is 1, but $3 · 1 = 3 ≢ 1$. The true inverse is 7, since $21 ≡ 1$. The formula $a^(m − 2)$ needs $m$ prime.' },
        ] },
        { t: 'p', text: '**Reducing exponents.** Fermat gives the correct rule: for a prime $p$ with $p ∤ a$, writing $e = q(p − 1) + r$ gives $aᵉ = (a^(p − 1))^q · aʳ ≡ aʳ$. Exponents may be reduced **mod $p − 1$**, not mod $p$.' },
        { t: 'p', text: '**All inverses of 1 … n in O(n)** for a prime $p > n$: with $q = ⌊p/i⌋$ and $r = p mod i$ we have $qi + r = p ≡ 0$. Multiply by $i⁻¹ · r⁻¹$: $q · r⁻¹ + i⁻¹ ≡ 0$, so $i⁻¹ ≡ −q · r⁻¹$. As $0 < r < i$ ($p$ is prime, so $r ≠ 0$), the inverse of $r$ is already known (listing 4).' },
      ],
    },
    {
      id: 'width', title: 'Overflow, and why 10⁹ + 7', label: 'essential',
      blocks: [
        { t: 'p', text: 'Python integers never overflow, so in Python the modulus only keeps numbers **small and fast**. Computing $80,000!$ in full and reducing at the end took 2.5 s, reducing after every multiplication 0.005 s. In most other languages the modulus is needed for **correctness**: a 64-bit integer holds values up to about $9.2 × 10¹⁸$ and silently wraps beyond that.' },
        { t: 'p', text: '$10⁹ + 7$ is chosen for three properties:' },
        { t: 'list', items: [
          '**It is prime**, so every residue except 0 has an inverse and Fermat\'s formula applies.',
          '**Sums fit in 32 bits.** $2 · (10⁹ + 6) = 2,000,000,012$ is below $2³¹ − 1 = 2,147,483,647$.',
          '**Products fit in 64 bits.** $(10⁹ + 6)² ≈ 1.0 × 10¹⁸$, below $2⁶³ − 1$. Up to nine such products can even be added before reducing.',
        ] },
        { t: 'p', text: 'It is also large, so a wrong answer has little chance of matching by accident. Another common choice is $998,244,353 = 119 · 2²³ + 1$, also prime, whose special form suits fast polynomial multiplication. Read the statement: the two are easy to mix up.' },
        { t: 'callout', tone: 'warning', title: 'The JavaScript trap', blocks: [
          { t: 'p', text: 'JavaScript numbers are 64-bit floats, exact only up to $2⁵³ ≈ 9 × 10¹⁵$. A product of two residues is about $10¹⁸$, so the low digits are rounded away **before** the `%`. No error appears.' },
          { t: 'code', lang: 'typescript', code: `const M = 1000000007;
console.log(((M - 1) * (M - 1)) % M);                       // 999999972   (wrong)
console.log((BigInt(M - 1) * BigInt(M - 1)) % BigInt(M));   // 1n          (right: (-1) * (-1) = 1)`, caption: 'Use `BigInt` for modular products in JavaScript and TypeScript. In Java and Go, use 64-bit `long` / `int64` and reduce after **every** multiplication.' },
        ] },
        { t: 'p', text: 'In Java, `int` operands overflow even when the result is stored in a `long`: `long x = a * b % M` multiplies in 32 bits first. Write `(long) a * b % M`. And reduce each product: `a * b * c % M` can reach $10²⁷$.' },
      ],
    },
    {
      id: 'euler', title: 'Euler\'s theorem', label: 'advanced',
      blocks: [
        { t: 'p', text: 'Let $φ(m)$ be the number of integers in $1 … m$ that are coprime to $m$. For a prime, $φ(p) = p − 1$. **Euler\'s theorem:** if $gcd(a, m) = 1$, then $a^φ(m) ≡ 1 (mod m)$. The proof is Fermat\'s, using only the residues coprime to $m$: multiplying them by $a$ permutes them, and their product can be cancelled. So the inverse is also $a^(φ(m) − 1)$, for composite moduli too.' },
        { t: 'p', text: 'The formula is $φ(m) = m · Π (1 − 1/p)$ over the distinct primes $p$ dividing $m$, for example $φ(12) = 12 · 1/2 · 2/3 = 4$ (1, 5, 7, 11). [Combinatorics](#combinatorics) proves it by inclusion–exclusion. Since $φ$ needs the factorization of $m$, extended Euclid remains the practical way to an inverse. That gap is the basis of RSA: with $m = pq$, whoever knows $p$ and $q$ can compute $φ(m) = (p − 1)(q − 1)$ and invert the exponent, and nobody knows a fast way without them.' },
      ],
    },
    {
      id: 'crt', title: 'The Chinese remainder theorem', label: 'advanced',
      blocks: [
        { t: 'p', text: 'A number leaves remainder 2 when divided by 3, and 3 when divided by 5. What is it? 8, or 23, or 38: the two remainders determine it modulo 15.' },
        { t: 'callout', tone: 'proof', title: 'Chinese remainder theorem', blocks: [
          { t: 'p', text: '**Claim.** If $gcd(m₁, m₂) = 1$, then for any $r₁, r₂$ there is exactly one $x$ in $0 … m₁m₂ − 1$ with $x ≡ r₁ (mod m₁)$ and $x ≡ r₂ (mod m₂)$.' },
          { t: 'p', text: '**Existence.** Numbers satisfying the first condition are $x = r₁ + m₁t$. The second then asks for $m₁t ≡ r₂ − r₁ (mod m₂)$. As $m₁$ has an inverse mod $m₂$, take $t = (r₂ − r₁) · m₁⁻¹ mod m₂$. Then $x < m₁ + m₁(m₂ − 1) = m₁m₂$.' },
          { t: 'p', text: '**Uniqueness.** The difference of two solutions is divisible by $m₁$ and by $m₂$, hence by their lcm, which is $m₁m₂$ for coprime moduli. Two numbers in $0 … m₁m₂ − 1$ that differ by a multiple of $m₁m₂$ are equal. ∎' },
        ] },
        { t: 'p', text: 'More conditions are merged one at a time, since each merge yields a single condition modulo the product (listing 5). If the moduli are **not** coprime, a solution may not exist: $x ≡ 0 (mod 4)$ and $x ≡ 1 (mod 6)$ demand an even and an odd number. With $g = gcd(m₁, m₂)$, a solution exists exactly when $g | (r₂ − r₁)$, and it is then unique modulo the lcm. The mastery challenge builds this version.' },
        { t: 'p', text: 'Uses: schedules that repeat with different periods, combining a hash modulo two primes into one, and recovering a large exact answer from its residues modulo several primes.' },
      ],
    },
    {
      id: 'matrix', title: 'Matrix powers for linear recurrences', label: 'advanced',
      blocks: [
        { t: 'p', text: 'Fast exponentiation needs only one property of the multiplication: associativity. So it also works for square matrices. If a recurrence computes the next value from the last few values linearly, one step is multiplication by a fixed matrix, and $n$ steps are its $n$-th power.' },
        { t: 'p', text: 'Example: count the strings of length $n$ over `a`, `b`, `c` without two adjacent `a`s. A valid string ends in `b` or `c` after any valid string of length $n − 1$, or in `a` preceded by `b` or `c` after any valid string of length $n − 2$. So $f(n) = 2f(n − 1) + 2f(n − 2)$ with $f(0) = 1$, $f(1) = 3$. The column $(f(n), f(n − 1))$ is the matrix with rows $(2, 2)$ and $(1, 0)$ applied to the previous column.' },
        { t: 'p', text: 'With $k$ remembered values, a matrix product costs $k³$, so the total is $O(k³ log n)$ instead of $O(kn)$ for the DP. It is worth it when $n$ is huge ($10⁹$ or more) and $k$ is small (listing 6). For $n = 10⁶$ the plain loop is simpler.' },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { diagram: G([[0, 1, 2, 3, 4, 5, 6], [7, 8, 9, 10, 11, 12, 13], [14, 15, 16, 17, 18, 19, 20], [21, 22, 23, 24, 25, 26, 27]], [[0, 3], [1, 3], [2, 3], [3, 3]]), caption: 'The integers in rows of 7. Each column is one residue class mod 7, and the highlighted one holds the numbers congruent to 3. Adding 7 moves down a row and stays in the column. Static figures: no Stage 4 visualizer fits this chapter.' },
    { diagram: TABLE(7), caption: 'Products of the non-zero residues mod 7. Every row is a permutation, and the highlighted 1s are the inverse pairs: 1–1, 2–4, 3–5, 6–6.' },
    { diagram: G([['e', 13, 6, 3, 1, 0], ['base', 3, 2, 4, 2, 4], ['result', 1, 3, 3, 5, 3]], [[2, 5]]), caption: 'Fast exponentiation for $3¹³ mod 7$, one column per loop test. In every column $result · baseᵉ ≡ 3 (mod 7)$. For example the third: $3 · 4³ = 192 = 27 · 7 + 3$.' },
  ],

  // F — code
  code: [
    {
      id: 'basics', title: 'Reducing along the way',
      code: `M = 10**9 + 7

def factorial_mod(n, m=M):
    result = 1
    for i in range(2, n + 1):
        result = result * i % m      # stays below m, whatever n is
    return result

def polynomial_mod(coeffs, x, m=M):
    """coeffs[0]*x^k + ... + coeffs[k], by Horner's rule."""
    value = 0
    for c in coeffs:
        value = (value * x + c) % m
    return value

print(factorial_mod(10), factorial_mod(100))    # 3628800 437918130
print(polynomial_mod([4, 0, 9, 6], 10, 7))      # 1
print((3 - 10) % 7, -7 // 3, -7 % 3)            # 0 -3 2
print(30 // 5 % 7, (30 % 7) // (5 % 7))         # 6 0`,
      walkthrough: [
        { lines: [5, 6], text: '`*` and `%` have equal precedence and group from the left, so this is `(result * i) % m`.' },
        { lines: [9, 14], text: 'Horner\'s rule evaluates a polynomial, or a number given by its digits, from the left. With $x = 10$ this is the remainder of 4096 mod 7, without needing the whole number at once.' },
        { lines: [18, 18], text: 'In Python a negative difference gives a proper residue directly.' },
        { lines: [19, 19], text: 'The division counterexample: 6 is right, 0 is what reducing too early gives.' },
      ],
      tests: [
        { input: 'factorial_mod(0)', expected: '1' },
        { input: 'factorial_mod(20, 23)', expected: '11' },
        { input: 'polynomial_mod([1, 0, 0, 0], 2)', expected: '8' },
        { input: 'polynomial_mod([], 5)', expected: '0' },
      ],
    },
    {
      id: 'fast-pow', title: 'Fast modular exponentiation',
      code: `def power_mod(base, exp, m):
    """base**exp % m for exp >= 0 and m >= 1, in O(log exp) multiplications."""
    result = 1 % m                      # 0 when m == 1
    base %= m
    while exp:                          # invariant: result * base**exp is constant mod m
        if exp & 1:                     # odd: move one factor into result
            result = result * base % m
        base = base * base % m          # base^(2k) = (base^2)^k
        exp >>= 1
    return result

print(power_mod(3, 13, 7), 3**13 % 7)                 # 3 3
print(power_mod(2, 10**18, 10**9 + 7))                # 719476260
print(pow(2, 10**18, 10**9 + 7), power_mod(5, 0, 1))  # 719476260 0`,
      walkthrough: [
        { lines: [3, 3], text: 'Everything is 0 modulo 1, including $b⁰ = 1$. The `% m` handles that corner.' },
        { lines: [6, 7], text: 'The lowest bit of `exp` decides whether the current power of two takes part.' },
        { lines: [8, 9], text: 'Square and halve. For an odd exponent, `>>` drops the 1 that the previous lines have already used.' },
      ],
      tests: [
        { input: 'power_mod(0, 0, 5)', expected: '1' },
        { input: 'power_mod(-2, 3, 5)', expected: '2' },
        { input: 'power_mod(10, 9, 6)', expected: '4' },
        { input: 'all(power_mod(b, e, m) == pow(b, e, m) for b in range(12) for e in range(12) for m in range(1, 12))', expected: 'True' },
      ],
    },
    {
      id: 'inverses', title: 'Modular inverse, two ways',
      code: `def inverse_fermat(a, p):
    """Inverse of a modulo p. Requires p PRIME and a % p != 0."""
    return pow(a, p - 2, p)

def inverse_euclid(a, m):
    """Inverse of a modulo any m >= 2, or None if gcd(a, m) != 1."""
    r0, r1 = a % m, m
    x0, x1 = 1, 0                       # r = a * x (mod m) for both rows
    while r1:
        q = r0 // r1
        r0, r1 = r1, r0 - q * r1
        x0, x1 = x1, x0 - q * x1
    return x0 % m if r0 == 1 else None

M = 10**9 + 7
print(inverse_fermat(3, 7), inverse_euclid(3, 7), pow(3, -1, 7))   # 5 5 5
print(inverse_euclid(3, 10), inverse_euclid(4, 10))                # 7 None
print(inverse_fermat(3, 10))                                       # 1
print(10**12 // 8 % M, 10**12 % M * inverse_euclid(8, M) % M)      # 999999132 999999132`,
      walkthrough: [
        { lines: [1, 3], text: 'One line, but the precondition is essential: nothing here checks that $p$ is prime.' },
        { lines: [7, 13], text: 'Extended Euclid without the column for $m$, which we do not need: a multiple of $m$ is 0 anyway. `x0` may be negative, hence `% m`.' },
        { lines: [18, 18], text: '10 is not prime, so Fermat\'s formula returns 1 for 3, which is wrong. No error is raised.' },
        { lines: [19, 19], text: 'Exact division by 8 agrees with multiplying the **reduced** number by $8⁻¹$.' },
      ],
      tests: [
        { input: 'inverse_euclid(1, 2)', expected: '1' },
        { input: 'inverse_euclid(0, 7)', expected: 'None' },
        { input: 'inverse_euclid(-1, 7)', expected: '6' },
        { input: 'all(a * inverse_fermat(a, 101) % 101 == 1 for a in range(1, 101))', expected: 'True' },
      ],
    },
    {
      id: 'inverse-table', title: 'All inverses of 1 … n in O(n)',
      code: `def inverse_table(n, p):
    """inv[i] = inverse of i mod p, for 1 <= i <= n < p, with p prime."""
    inv = [0, 1] + [0] * (n - 1)
    for i in range(2, n + 1):
        inv[i] = (p - p // i) * inv[p % i] % p     # -(p // i) * inv[p % i]
    return inv

print(inverse_table(6, 7))                      # [0, 1, 4, 5, 2, 3, 6]
inv = inverse_table(10, 10**9 + 7)
print(inv[2], 10 * inv[10] % (10**9 + 7))       # 500000004 1`,
      walkthrough: [
        { lines: [5, 5], text: 'From $p = q · i + r$: $i⁻¹ ≡ −q · r⁻¹$. Writing `p - p // i` avoids a negative number, which matters in languages that truncate. `p % i` is smaller than `i`, so its inverse is already in the table.' },
        { lines: [10, 10], text: '500,000,004 is the residue that stands for one half: twice it is $10⁹ + 8 ≡ 1$. Recognizing it helps when debugging.' },
      ],
      tests: [
        { input: 'all(i * v % 97 == 1 for i, v in enumerate(inverse_table(96, 97)) if i)', expected: 'True' },
        { input: 'inverse_table(1, 5)', expected: '[0, 1]' },
      ],
    },
    {
      id: 'crt-code', title: '[Advanced] Chinese remainder theorem, coprime moduli',
      code: `def crt(remainders, moduli):
    """Smallest x >= 0 with x % moduli[i] == remainders[i], for pairwise coprime moduli."""
    x, m = 0, 1                              # every integer satisfies x = 0 (mod 1)
    for r, k in zip(remainders, moduli):
        t = (r - x) * pow(m, -1, k) % k      # solve x + m*t = r (mod k)
        x += m * t
        m *= k                               # invariant: 0 <= x < m
    return x

print(crt([2, 3], [3, 5]))          # 8
print(crt([2, 3, 2], [3, 5, 7]))    # 23`,
      walkthrough: [
        { lines: [3, 3], text: 'Start with the condition that is always true, so the first merge needs no special case.' },
        { lines: [5, 7], text: 'All earlier conditions hold for $x + m · t$ with any $t$. Choose the $t$ that also satisfies the new one.' },
      ],
      tests: [
        { input: 'crt([], [])', expected: '0' },
        { input: 'crt([0, 0], [4, 9])', expected: '0' },
        { input: 'crt([3, 8], [4, 9])', expected: '35' },
        { input: 'crt([1, 2, 3, 4], [5, 7, 9, 11])', expected: '1731' },
      ],
    },
    {
      id: 'matrix-code', title: '[Advanced] Matrix power',
      code: `M = 10**9 + 7

def mat_mul(A, B):
    return [[sum(x * y for x, y in zip(row, col)) % M for col in zip(*B)] for row in A]

def mat_pow(A, e):
    size = len(A)
    result = [[int(i == j) for j in range(size)] for i in range(size)]   # identity
    while e:
        if e & 1:
            result = mat_mul(result, A)
        A = mat_mul(A, A)
        e >>= 1
    return result

def no_double_a(n):
    """Strings of length n over a, b, c without 'aa', mod M: f(n) = 2f(n-1) + 2f(n-2)."""
    if n == 0:
        return 1
    P = mat_pow([[2, 2], [1, 0]], n - 1)     # maps (f(1), f(0)) to (f(n), f(n-1))
    return (P[0][0] * 3 + P[0][1] * 1) % M

print([no_double_a(n) for n in range(7)])    # [1, 3, 8, 22, 60, 164, 448]
print(no_double_a(10**18))                   # 666138914`,
      walkthrough: [
        { lines: [3, 4], text: 'Entry $(i, j)$ is row $i$ of $A$ times column $j$ of $B$. `zip(*B)` yields the columns.' },
        { lines: [6, 14], text: 'The same loop as listing 2, with the identity matrix in the role of 1.' },
        { lines: [20, 21], text: '$n − 1$ steps from the column $(f(1), f(0)) = (3, 1)$. The first row of the product gives $f(n)$.' },
      ],
      tests: [
        { input: 'mat_pow([[1, 1], [1, 0]], 10)', expected: '[[89, 55], [55, 34]]' },
        { input: 'no_double_a(1)', expected: '3' },
        { input: 'mat_pow([[5]], 0)', expected: '[[1]]' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: '`+`, `-`, `*` of residues, then `%`', worst: '$O(1)$', space: '$O(1)$', why: 'Residues below $10⁹ + 7$ have products below $2⁶³$: a fixed number of machine operations.' },
      { operation: '`pow(b, e, m)`', best: '$Θ(log e)$', worst: '$Θ(log e)$ multiplications', space: '$O(1)$', why: 'One squaring per bit of $e$, plus one multiplication per 1-bit: between $log₂ e$ and $2 log₂ e$.' },
      { operation: '`b ** e % m`', worst: '$Ω(e)$', space: '$Θ(e)$', why: 'The full power has about $e log₂ b$ bits, and all of them must be produced and stored.' },
      { operation: 'inverse by extended Euclid', worst: '$O(log m)$', space: '$O(1)$', why: 'Euclid on $(a, m)$.' },
      { operation: 'inverse by Fermat', worst: '$O(log p)$', space: '$O(1)$', why: 'One exponentiation with exponent $p − 2$: 30 squarings for $10⁹ + 7$.' },
      { operation: 'inverses of $1 … n$', worst: '$Θ(n)$', space: '$Θ(n)$', why: 'One multiplication and one table lookup each.' },
      { operation: '[Advanced] CRT with $k$ moduli', worst: '$O(k log M)$ arithmetic operations', space: '$O(1)$', why: 'One inverse per merge, for moduli up to $M$. The numbers grow to the product of the moduli, so the operations are on big integers.' },
      { operation: '[Advanced] $k × k$ matrix power', worst: '$O(k³ log e)$', space: '$O(k²)$', why: 'At most two matrix products per bit of $e$, each $k³$ multiplications.' },
    ],
    notes: [
      { t: 'p', text: '**Theory against practice.** Without reduction, "one multiplication" is not $O(1)$: numbers grow with every step and each multiplication costs more. That is why $80,000!$ took 2.5 s without reduction and 0.005 s with it, although both run the same number of loop iterations. In Python, prefer the built-in three-argument `pow`; an inverse by the handwritten Fermat loop was about four times slower than `pow(a, -1, m)`.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Which weekday is it in 1,000 days?', level: 'beginner',
      problem: [{ t: 'p', text: 'Today is Tuesday. What day is it in 1,000 days, and what day was it 1,000 days ago? Number Monday 0 to Sunday 6.' }],
      steps: [
        { text: 'Weekdays repeat every 7 days, so work mod 7. Tuesday is 1.' },
        { text: '$1000 = 142 · 7 + 6$, so $1000 ≡ 6$. Forwards: $1 + 6 = 7 ≡ 0$: Monday.', state: G([['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], [0, 1, 2, 3, 4, 5, 6]], [[1, 0]]) },
        { text: 'Backwards: $1 − 6 = −5 ≡ 2$: Wednesday. In Python `(1 - 1000) % 7` is 2. In Java or JavaScript the same expression is $−5$, an invalid index, and needs the normalization step.', state: G([['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], [0, 1, 2, 3, 4, 5, 6]], [[1, 2]]) },
      ],
      takeaway: 'Anything periodic is arithmetic modulo the period. Subtractions are where languages differ.',
    },
    {
      title: '3¹³ mod 7 by repeated squaring', level: 'easy',
      problem: [{ t: 'p', text: 'Trace `power_mod(3, 13, 7)` and check the invariant.' }],
      steps: [
        { text: 'Start: $result = 1$, $base = 3$, $e = 13 = 1101₂$.', state: G([['e', 'base', 'result'], [13, 3, 1]], [[1, 0]]) },
        { text: '13 is odd: $result = 1 · 3 = 3$. Square: $base = 9 ≡ 2$. $e = 6$. Invariant: $3 · 2⁶ = 192 ≡ 3$.', state: G([['e', 'base', 'result'], [6, 2, 3]], [[1, 0]]) },
        { text: '6 is even: `result` stays 3. $base = 4$, $e = 3$. Invariant: $3 · 4³ = 192 ≡ 3$ ✓.', state: G([['e', 'base', 'result'], [3, 4, 3]], [[1, 0]]) },
        { text: '3 is odd: $result = 12 ≡ 5$. $base = 16 ≡ 2$, $e = 1$. Invariant: $5 · 2 = 10 ≡ 3$ ✓.', state: G([['e', 'base', 'result'], [1, 2, 5]], [[1, 0]]) },
        { text: '1 is odd: $result = 10 ≡ 3$. $base = 4$, $e = 0$: stop. The answer is 3.', state: G([['e', 'base', 'result'], [0, 4, 3]], [[1, 2]]) },
        { text: 'Check with Fermat: 7 is prime, so exponents reduce mod 6, and $13 ≡ 1$ gives $3¹ = 3$ ✓.' },
      ],
      takeaway: 'Four iterations, seven multiplications instead of twelve. At $e = 10¹⁸$ it is at most 120 instead of $10¹⁸$.',
    },
    {
      title: 'Inverse of 17 modulo 43, and what it is for', level: 'medium',
      problem: [{ t: 'p', text: 'Find $17⁻¹ mod 43$ with extended Euclid. Then compute $(51 · 100 / 17) mod 43$ using only residues.' }],
      steps: [
        { text: 'Rows are (remainder, $x$) with remainder $≡ 17x (mod 43)$. Start with $(43, 0)$ and $(17, 1)$.' },
        { text: '$43 = 2 · 17 + 9$: row $(9, −2)$. Check: $17 · (−2) = −34 ≡ 9$ ✓.' },
        { text: '$17 = 1 · 9 + 8$: row $(8, 3)$. $9 = 1 · 8 + 1$: row $(1, −5)$.' },
        { text: 'The gcd is 1, so the inverse is $−5 ≡ 38$. Check: $17 · 38 = 646 = 15 · 43 + 1$ ✓.' },
        { text: 'The true value is $5100/17 = 300 ≡ 42$ ($300 = 6 · 43 + 42$). With residues: $5100 ≡ 26$ ($118 · 43 = 5074$), and $26 · 38 = 988 = 22 · 43 + 42$ ✓.' },
        { text: 'Dividing 26 by 17 directly makes no sense. The inverse recovered the right residue without knowing 5100.' },
      ],
      takeaway: 'Find the coefficient, reduce it into range, and always verify $a · a⁻¹ ≡ 1$. The check takes seconds.',
    },
    {
      title: 'Three blinking lamps: Chinese remainder', level: 'hard',
      problem: [{ t: 'p', text: '[Advanced] Three lamps blink every 3, 5 and 7 seconds. They blink 2, 3 and 2 seconds from now, respectively. When do they first blink together?' }],
      steps: [
        { text: 'The conditions are $x ≡ 2 (mod 3)$, $x ≡ 3 (mod 5)$, $x ≡ 2 (mod 7)$. The moduli are pairwise coprime, so there is one solution below 105.' },
        { text: 'Merge the first two: $x = 2 + 3t$ with $3t ≡ 1 (mod 5)$. $3⁻¹ ≡ 2 (mod 5)$, so $t = 2$ and $x = 8$. Together: $x ≡ 8 (mod 15)$.' },
        { text: 'Merge the third: $x = 8 + 15t$ with $15t ≡ 2 − 8 = −6 ≡ 1 (mod 7)$. $15 ≡ 1$, so $t = 1$ and $x = 23$.' },
        { text: 'Check: $23 = 7 · 3 + 2 = 4 · 5 + 3 = 3 · 7 + 2$ ✓. After that they meet every 105 seconds.' },
      ],
      takeaway: 'Each merge turns two conditions into one, using one inverse. Stepping second by second would work here, but not for periods near $10⁹$.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Ordinary division after reducing', blocks: [
      { t: 'p', text: '`n * (n - 1) % M // 2` is wrong once $n(n − 1) ≥ M$. For $n = 10⁵$ it gives a different number from the correct `n * (n - 1) // 2 % M`. Either divide exactly before reducing, or multiply by the inverse of 2.' },
      { t: 'code', code: `M, n = 10**9 + 7, 10**5
print(n * (n - 1) // 2 % M)               # 999949972
print(n * (n - 1) % M // 2)               # 499949968
print(n * (n - 1) % M * pow(2, -1, M) % M)   # 999949972` },
    ] },
    { kind: 'mistake', title: 'Reducing the exponent by the wrong modulus', blocks: [
      { t: 'p', text: '`pow(a, e % M, M)` is wrong. For a prime $M$ not dividing $a$, the exponent may be reduced mod $M − 1$. For a composite modulus, use $φ(m)$ with $a$ coprime to $m$. When unsure, leave the exponent alone: $log e$ is cheap.' },
    ] },
    { kind: 'mistake', title: 'Forgetting the final reduction, or reducing only at the end', blocks: [
      { t: 'p', text: 'A sum of residues can exceed $M$, so the last operation must be `% M`. In fixed-width languages, on the other hand, waiting until the end overflows. Reduce at every multiplication **and** return a reduced value.' },
    ] },
    { kind: 'misconception', title: '"a % M == 0 means the count is zero"', blocks: [
      { t: 'p', text: 'It means the count is a multiple of $M$. A DP that uses "0 ways" as "unreachable" can go wrong after reduction, and so can one that compares two reduced counts. Track reachability or the maximum separately. A real case: the number of orderings of $10⁹ + 7$ or more items is a factorial containing the factor $M$, so its residue is 0 although the count is enormous.' },
    ] },
    { kind: 'misconception', title: '"Every non-zero number has an inverse"', blocks: [
      { t: 'p', text: 'Only modulo a prime. Modulo 10, the numbers 2, 4, 5, 6 and 8 have none. And even modulo $10⁹ + 7$, a **multiple of $M$** has residue 0 and no inverse: `pow(0, M - 2, M)` returns 0 without complaint.' },
    ] },
    { kind: 'edge-case', title: 'Corners worth a test', blocks: [
      { t: 'list', items: [
        'Modulus 1: every residue is 0, including $b⁰$.',
        'Exponent 0: the result is $1 mod m$. By convention $0⁰ = 1$, as in Python.',
        'Negative intermediate values in Java, Go, C or JavaScript: add $m$ after a subtraction.',
        'Products of three residues overflow 64 bits: reduce after each multiplication.',
        '$10⁹ + 7$ is `10**9 + 7` or `1_000_000_007`. In many languages `10^9` is an XOR.',
      ] },
    ] },
    { kind: 'interview-pitfall', title: 'Reaching for an inverse, or avoiding it, without saying why', blocks: [
      { t: 'p', text: 'State the condition aloud: "$M$ is prime and the denominator is not a multiple of $M$, because its factors are all smaller than $M$, so Fermat applies". If the modulus is **not** prime, such as 1337 or an arbitrary input, say that you will use extended Euclid or avoid the division altogether.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'math', note: 'The chapter\'s pattern. Signals: "modulo $10⁹ + 7$", exponents beyond $10⁹$, "last digit", things repeating with a period, and a number too long for its type, given as a string.' },
    { pattern: 'hash-counting', note: 'Group elements by remainder and look up the complementary one ([Hash Map Patterns](#hash-map-patterns), practice problem 2).' },
    { pattern: 'prefix-sum', note: 'Two prefixes with equal remainders enclose a subarray divisible by $m$ ([Prefix Sums](#prefix-sums)). Prefix **products** work too, if inverses exist (coding exercise 2).' },
    { pattern: 'dp-1d', note: 'Counting DPs reduce after every transition, because they only add and multiply ([1D DP](#dp-1d)).' },
    { pattern: 'design', note: 'Lazy "multiply all, add to all" structures undo operations with modular inverses (practice problem 6).' },
  ],

  // K — problems
  problems: [
    {
      id: 'modular-arithmetic/prefix-div-by-5', title: 'Binary prefixes divisible by 5', level: 'beginner', patterns: ['math'],
      statement: [{ t: 'p', text: '`bits` is a list of 0s and 1s. Let $xᵢ$ be the number whose binary representation is `bits[0..i]`. Return a list of booleans saying, for each $i$, whether $xᵢ$ is divisible by 5.' }],
      examples: [
        { input: 'bits = [0, 1, 1]', output: '[True, False, False]', explanation: 'The numbers are 0, 1 and 3.' },
        { input: 'bits = [1, 0, 1, 0]', output: '[False, False, True, True]', explanation: '1, 2, 5, 10.' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁵$'],
      hints: [
        'Appending a bit $b$ turns $x$ into $2x + b$.',
        'After $10⁵$ bits the number has about 30,000 digits. Do you need all of it?',
        'Keep only $x mod 5$.',
      ],
      bruteForce: {
        idea: 'Build the whole number and test it after every bit.',
        code: `def prefixes_div_by_5(bits):
    x, out = 0, []
    for b in bits:
        x = 2 * x + b
        out.append(x % 5 == 0)
    return out`,
        time: '$O(n²)$ bit operations: the number grows to $n$ bits', space: '$O(n)$',
      },
      optimized: {
        idea: 'Reduce after every step.',
        code: `def prefixes_div_by_5(bits):
    r, out = 0, []
    for b in bits:
        r = (2 * r + b) % 5
        out.append(r == 0)
    return out`,
        time: '$O(n)$', space: '$O(1)$ beyond the output',
      },
      whyItWorks: [
        { t: 'p', text: '**Invariant:** $r = xᵢ mod 5$. The step $x → 2x + b$ uses only multiplication and addition, so it respects congruence: if $r ≡ x$, then $2r + b ≡ 2x + b$. A number is divisible by 5 exactly when its residue is 0. In Python the brute force also gives correct answers, only slower. In Java or Go it overflows after 63 bits and is wrong.' },
      ],
      tests: [
        { input: 'prefixes_div_by_5([0, 1, 1])', expected: '[True, False, False]' },
        { input: 'prefixes_div_by_5([1, 0, 1, 0])', expected: '[False, False, True, True]' },
        { input: 'prefixes_div_by_5([1, 1, 1, 1])', expected: '[False, False, False, True]' },
        { input: 'sum(prefixes_div_by_5([1] * 1000))', expected: '250' },
      ],
    },
    {
      id: 'modular-arithmetic/pairs-divisible-by-60', title: 'Pairs of songs divisible by 60', level: 'easy', patterns: ['math', 'hash-counting'],
      statement: [{ t: 'p', text: '`time[i]` is the length of song $i$ in seconds. Return the number of pairs $i < j$ for which `time[i] + time[j]` is divisible by 60.' }],
      examples: [
        { input: 'time = [30, 20, 150, 100, 40]', output: '3', explanation: '30 + 150, 20 + 100 and 20 + 40.' },
        { input: 'time = [60, 60, 60]', output: '3' },
      ],
      constraints: ['$1 ≤ n ≤ 6 × 10⁴$', '$1 ≤ time[i] ≤ 500$'],
      hints: [
        'Only `t % 60` matters.',
        'A song with remainder $r$ needs a partner with remainder $60 − r$. What about $r = 0$?',
        'Go from left to right, count remainders seen so far, and look up `(-t) % 60`.',
      ],
      bruteForce: {
        idea: 'Check every pair.',
        code: `def num_pairs(time):
    n = len(time)
    return sum((time[i] + time[j]) % 60 == 0 for i in range(n) for j in range(i + 1, n))`,
        time: '$O(n²)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'Count earlier songs by remainder.',
        code: `def num_pairs(time):
    seen = [0] * 60                 # seen[r] = earlier songs with remainder r
    pairs = 0
    for t in time:
        pairs += seen[-t % 60]      # the remainder that completes t to a multiple of 60
        seen[t % 60] += 1
    return pairs`,
        time: '$O(n)$', space: '$O(1)$: 60 counters',
      },
      whyItWorks: [
        { t: 'p', text: '$a + b ≡ 0 (mod 60)$ exactly when $b ≡ −a$, so the partner\'s remainder is determined. In Python `-t % 60` means `(-t) % 60`, the residue of $−t$. It is 0 when $t ≡ 0$ and $60 − r$ otherwise, so remainder 0 needs no special case. In Java or JavaScript write `(60 - t % 60) % 60`. Looking up before inserting counts each pair once, at its later member.' },
      ],
      tests: [
        { input: 'num_pairs([30, 20, 150, 100, 40])', expected: '3' },
        { input: 'num_pairs([60, 60, 60])', expected: '3' },
        { input: 'num_pairs([30, 30])', expected: '1' },
        { input: 'num_pairs([1])', expected: '0' },
      ],
    },
    {
      id: 'modular-arithmetic/smallest-repunit', title: 'Smallest repunit divisible by k', level: 'medium', patterns: ['math'],
      statement: [{ t: 'p', text: 'A repunit is a number written only with the digit 1: 1, 11, 111, … Return the **length** of the smallest repunit divisible by `k`, or $−1$ if there is none.' }],
      examples: [
        { input: 'k = 3', output: '3', explanation: '$111 = 3 · 37$.' },
        { input: 'k = 2', output: '-1' },
        { input: 'k = 7', output: '6', explanation: '$111111 = 7 · 15873$.' },
      ],
      constraints: ['$1 ≤ k ≤ 10⁵$'],
      hints: [
        'The next repunit is $10N + 1$. Track only the remainder.',
        'There are only $k$ possible remainders. What happens after $k$ steps?',
        'For which $k$ is there never a solution? Look at the last digit.',
      ],
      bruteForce: {
        idea: 'Build the actual repunits, up to length $k$.',
        code: `def smallest_repunit(k):
    n = 0
    for length in range(1, k + 1):
        n = 10 * n + 1
        if n % k == 0:
            return length
    return -1`,
        time: '$O(k²)$: numbers of up to $k$ digits, $k$ times', space: '$O(k)$ digits',
      },
      optimized: {
        idea: 'Track the remainder, and stop at once if $k$ shares a factor with 10.',
        code: `def smallest_repunit(k):
    if k % 2 == 0 or k % 5 == 0:
        return -1                      # a repunit ends in 1
    r, length = 1 % k, 1
    while r:
        r = (10 * r + 1) % k
        length += 1
    return length`,
        time: '$O(k)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: 'A multiple of 2 or 5 ends in 0, 2, 4, 5, 6 or 8, never in 1, so those $k$ have no answer.' },
        { t: 'p', text: '**Otherwise the loop ends within $k$ steps.** Let $f(r) = (10r + 1) mod k$ and start at $r₀ = 0$ (the empty repunit). Since $gcd(10, k) = 1$, 10 has an inverse, so $f$ can be undone: different remainders have different images. Among $r₀, r₁, …, r_k$ there are $k + 1$ values and only $k$ remainders, so two are equal, say $rᵢ = rⱼ$ with $i < j$. Undo $f$ exactly $i$ times on both: $r₀ = rⱼ₋ᵢ$. So the remainder 0 comes back after $j − i ≤ k$ steps.' },
      ],
      tests: [
        { input: 'smallest_repunit(1)', expected: '1' },
        { input: 'smallest_repunit(2)', expected: '-1' },
        { input: 'smallest_repunit(3)', expected: '3' },
        { input: 'smallest_repunit(7)', expected: '6' },
        { input: 'smallest_repunit(9)', expected: '9' },
        { input: 'smallest_repunit(19927)', expected: '19926' },
      ],
    },
    {
      id: 'modular-arithmetic/super-pow', title: 'Super pow', level: 'medium', patterns: ['math'],
      statement: [{ t: 'p', text: 'Compute $aᵇ mod 1337$, where $b$ is a very large positive integer given as a list of its decimal digits. Do not convert the list into one big integer.' }],
      examples: [
        { input: 'a = 2, digits = [3]', output: '8' },
        { input: 'a = 2, digits = [1, 0]', output: '1024' },
      ],
      constraints: ['$1 ≤ a ≤ 2³¹ − 1$', '$1 ≤ |digits| ≤ 2000$', 'no leading zeros'],
      hints: [
        'If the digits so far form the exponent $q$, appending digit $d$ gives $10q + d$.',
        '$a^(10q + d) = (a^q)¹⁰ · a^d$.',
        'Process the digits from the left with one accumulator. Note that $1337 = 7 · 191$ is not prime, so Fermat does not apply directly.',
      ],
      bruteForce: {
        idea: 'Recover the exponent and multiply that many times.',
        code: `def super_pow(a, digits):
    e = 0
    for d in digits:
        e = 10 * e + d
    result = 1
    for _ in range(e):
        result = result * a % 1337
    return result`,
        time: '$O(b)$: exponential in the number of digits', space: '$O(|digits|)$ for the exponent',
      },
      optimized: {
        idea: 'Horner\'s rule in the exponent: raise to the 10th power, then multiply by $a^d$.',
        code: `def super_pow(a, digits):
    M = 1337
    result = 1                       # a^0, for the empty prefix of digits
    for d in digits:
        result = pow(result, 10, M) * pow(a, d, M) % M
    return result`,
        time: '$O(|digits|)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Invariant:** after reading a prefix of the digits that forms the number $q$, `result` $≡ a^q (mod 1337)$. For the empty prefix, $q = 0$ and $a⁰ = 1$. Reading $d$ changes $q$ to $10q + d$, and $(a^q)¹⁰ · a^d = a^(10q + d)$. Each step uses two powers with exponents of at most 10, hence constant work. Nothing here needs a prime modulus, because there is no division.' },
      ],
      tests: [
        { input: 'super_pow(2, [3])', expected: '8' },
        { input: 'super_pow(2, [1, 0])', expected: '1024' },
        { input: 'super_pow(1, [4, 3, 3, 8])', expected: '1' },
        { input: 'super_pow(2147483647, [2, 0, 0])', expected: '1198' },
        { input: 'super_pow(1337, [5])', expected: '0' },
      ],
    },
    {
      id: 'modular-arithmetic/linear-congruence', title: 'Solve a linear congruence', level: 'hard', patterns: ['math'],
      statement: [{ t: 'p', text: 'A robot stands at position 0 of a circular track with `m` cells and jumps `a` cells forward each time. Return the smallest number of jumps $x ≥ 0$ after which it is on cell `b`, or $−1$ if it never gets there. In other words, solve $ax ≡ b (mod m)$ for the smallest $x ≥ 0$.' }],
      examples: [
        { input: 'a = 4, b = 2, m = 6', output: '2', explanation: '$0 → 4 → 2$.' },
        { input: 'a = 4, b = 3, m = 6', output: '-1', explanation: 'It only visits 0, 4 and 2.' },
        { input: 'a = 7, b = 1, m = 10', output: '3' },
      ],
      constraints: ['$1 ≤ m ≤ 10¹⁸$', '$0 ≤ a, b < m$'],
      hints: [
        'After how many jumps must the robot repeat itself? That gives a brute force.',
        'If $gcd(a, m) = 1$, multiply both sides by $a⁻¹$.',
        'Otherwise let $g = gcd(a, m)$. Every reachable cell is a multiple of $g$. What if $g ∤ b$? If $g | b$, divide $a$, $b$ **and** $m$ by $g$.',
      ],
      bruteForce: {
        idea: 'Simulate at most $m$ jumps.',
        code: `def solve_congruence(a, b, m):
    position = 0
    for x in range(m):
        if position == b:
            return x
        position = (position + a) % m
    return -1`,
        time: '$O(m)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'Divide out the gcd, then multiply by the inverse.',
        code: `from math import gcd

def solve_congruence(a, b, m):
    g = gcd(a, m)                       # gcd(0, m) = m
    if b % g:
        return -1
    a, b, m = a // g, b // g, m // g    # now gcd(a, m) = 1
    return b * pow(a, -1, m) % m if m > 1 else 0`,
        time: '$O(log m)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: '$ax ≡ b (mod m)$ means $ax + my = b$ for some integer $y$. By Bézout this has a solution exactly when $g = gcd(a, m)$ divides $b$. If it does, divide the equation $ax − b = −my$ by $g$: with $a′ = a/g$, $b′ = b/g$, $m′ = m/g$, it becomes $a′x ≡ b′ (mod m′)$, an **equivalent** statement. Now $gcd(a′, m′) = 1$, so $x ≡ b′ · a′⁻¹ (mod m′)$ is the only solution modulo $m′$, and its residue in $0 … m′ − 1$ is the smallest non-negative one.' },
        { t: 'p', text: 'Dividing the modulus too is essential. For $4x ≡ 2 (mod 6)$, dividing gives $2x ≡ 1 (mod 3)$, so $x = 2$. Keeping the modulus 6 would give $2x ≡ 1 (mod 6)$, which has no solution. When $a = 0$, $g = m$ and only $b = 0$ works, with $x = 0$: that is the $m′ = 1$ case.' },
      ],
      tests: [
        { input: 'solve_congruence(4, 2, 6)', expected: '2' },
        { input: 'solve_congruence(4, 3, 6)', expected: '-1' },
        { input: 'solve_congruence(7, 1, 10)', expected: '3' },
        { input: 'solve_congruence(0, 0, 5)', expected: '0' },
        { input: 'solve_congruence(0, 2, 5)', expected: '-1' },
        { input: 'solve_congruence(0, 0, 1)', expected: '0' },
      ],
    },
    {
      id: 'modular-arithmetic/fancy-sequence', title: 'Fancy sequence', level: 'interview', patterns: ['design', 'math'],
      statement: [
        { t: 'p', text: 'Design a class `Fancy` with four operations: `append(val)` adds an integer to the end of the sequence; `add_all(inc)` adds `inc` to every existing value; `mult_all(m)` multiplies every existing value by `m`; `get_index(i)` returns the value at index $i$ modulo $10⁹ + 7$, or $−1$ if $i$ is out of range. Every operation should be $O(log M)$ or better.' },
        { t: 'p', text: 'The helper `run(ops)` in the solutions executes a list of `(name, argument)` pairs and collects the results of `get_index`.' },
      ],
      examples: [
        { input: 'append 2, add_all 3, append 7, mult_all 2, get_index 0, add_all 3, append 10, mult_all 2, get_index 0, 1, 2', output: '10, 26, 34, 20', explanation: '$(2 + 3) · 2 = 10$, then $(10 + 3) · 2 = 26$; $(7 · 2 + 3) · 2 = 34$; $10 · 2 = 20$.' },
      ],
      constraints: ['$1 ≤ val, inc, m ≤ 100$', 'at most $10⁵$ operations'],
      hints: [
        'Updating every element is $O(n)$ per call. All old elements undergo the same operations: can you record those once?',
        'Any sequence of "add" and "multiply" is $x → mul · x + add$. Keep one global `mul` and `add`.',
        'A new element must not feel earlier operations. Store a value $s$ that the current map sends to `val`: $mul · s + add ≡ val$. That needs a division.',
      ],
      bruteForce: {
        idea: 'Update every element on every call.',
        code: `class Fancy:
    def __init__(self):
        self.a = []
    def append(self, val):
        self.a.append(val)
    def add_all(self, inc):
        self.a = [x + inc for x in self.a]
    def mult_all(self, m):
        self.a = [x * m % (10**9 + 7) for x in self.a]
    def get_index(self, i):
        return self.a[i] % (10**9 + 7) if i < len(self.a) else -1

def run(ops):
    f = Fancy()
    results = [(name, getattr(f, name)(arg)) for name, arg in ops]
    return [r for name, r in results if name == 'get_index']`,
        time: '$O(n)$ per update', space: '$O(n)$',
      },
      optimized: {
        idea: 'One lazy global map $x → mul · x + add$; store each new value through the inverse of the map.',
        code: `class Fancy:
    M = 10**9 + 7

    def __init__(self):
        self.stored = []
        self.mul, self.add = 1, 0       # real value = mul * stored + add (mod M)

    def append(self, val):
        # choose s with mul * s + add = val, so later reads give val
        self.stored.append((val - self.add) * pow(self.mul, -1, self.M) % self.M)

    def add_all(self, inc):
        self.add = (self.add + inc) % self.M

    def mult_all(self, m):              # m * (mul*s + add) = (m*mul)*s + m*add
        self.mul = self.mul * m % self.M
        self.add = self.add * m % self.M

    def get_index(self, i):
        if i >= len(self.stored):
            return -1
        return (self.mul * self.stored[i] + self.add) % self.M

def run(ops):
    f = Fancy()
    results = [(name, getattr(f, name)(arg)) for name, arg in ops]
    return [r for name, r in results if name == 'get_index']`,
        time: '$O(log M)$ per `append`, $O(1)$ for the rest', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Invariant:** for every index $i$, the true value is congruent to $mul · stored[i] + add$. `add_all` and `mult_all` transform the right side exactly as they transform each true value, as the comment in the code shows. `append` picks $s = (val − add) · mul⁻¹$, so $mul · s + add ≡ val$, and older elements are untouched.' },
        { t: 'p', text: '**The inverse exists.** `mul` is a product of factors between 1 and 100. The prime $M$ divides none of them, so by Euclid\'s lemma it does not divide the product, and `mul` $≢ 0$. If `m = 0` were allowed, the inverse would fail. The fix is to restart the map at that point: remember that everything before index $j$ now equals a constant, then set `mul = 1, add = 0`.' },
      ],
      tests: [
        { input: "run([('append', 2), ('add_all', 3), ('append', 7), ('mult_all', 2), ('get_index', 0), ('add_all', 3), ('append', 10), ('mult_all', 2), ('get_index', 0), ('get_index', 1), ('get_index', 2)])", expected: '[10, 26, 34, 20]' },
        { input: "run([('get_index', 0), ('add_all', 5), ('append', 1), ('get_index', 0)])", expected: '[-1, 1]' },
        { input: "run([('append', 100)] + [('mult_all', 100)] * 9 + [('get_index', 0)])", expected: '[4900]' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'trace', id: 'kc-trace', prompt: [{ t: 'p', text: 'What does this Python program print?' }], code: `m = 7
print((5 + 6) % m, (3 - 5) % m, 6 * 6 % m, pow(3, -1, m), pow(2, 6, m))`, answer: '4 5 1 5 1',
        why: '$11 ≡ 4$. $−2 ≡ 5$: Python returns a non-negative residue. $36 ≡ 1$, as $6 ≡ −1$. $3 · 5 = 15 ≡ 1$. $2⁶ = 64 ≡ 1$, by Fermat.' },
      { type: 'truefalse', id: 'kc-cancel', prompt: [{ t: 'p', text: 'From $6x ≡ 6y (mod 9)$ it follows that $x ≡ y (mod 9)$.' }], answer: false, why: '$gcd(6, 9) = 3$, so only $x ≡ y (mod 3)$ follows. Example: $x = 0$, $y = 3$ gives $0 ≡ 18$, true mod 9.' },
      { type: 'short', id: 'kc-inverse', prompt: [{ t: 'p', text: 'What is the inverse of 4 modulo 11 (between 1 and 10)?' }], accept: ['3'], why: '$4 · 3 = 12 ≡ 1 (mod 11)$.' },
    ],
    mcqs: [
      { type: 'mcq', id: 'mcq-legal', prompt: [{ t: 'p', text: 'Let $M = 10⁹ + 7$. Which expression can differ from the residue of the true value?' }], options: [
        { text: '`(a % M) // (b % M)` for $a / b$, where $b$ divides $a$', correct: true, why: 'Division does not respect congruence. Use `a * pow(b, -1, M) % M`.' },
        { text: '`((a % M) * (b % M)) % M` for $ab$', correct: false, why: 'Multiplication respects congruence, so this is always right.' },
        { text: '`((a % M) - (b % M)) % M` for $a − b$, in Python', correct: false, why: 'Subtraction is fine, and Python returns a non-negative residue.' },
        { text: '`pow(a % M, e, M)` for $aᵉ$', correct: false, why: 'The base may be reduced. Only the exponent may not.' },
      ] },
      { type: 'complexity', id: 'cx-pow', prompt: [{ t: 'p', text: 'About how many multiplications does `power_mod(b, e, m)` need for $e = 10¹⁸$?' }], options: [
        { text: 'At most about 120', correct: true, why: '$10¹⁸$ has 60 bits: one squaring and at most one more multiplication per bit.' },
        { text: 'About $10⁹$', correct: false, why: 'That would be $√e$. Halving the exponent gives a logarithm.' },
        { text: 'About $10¹⁸$', correct: false, why: 'That is the naive loop.' },
        { text: 'About 18', correct: false, why: 'That is the number of decimal digits. The loop works in binary.' },
      ] },
      { type: 'mcq', id: 'mcq-fermat', prompt: [{ t: 'p', text: 'You need the inverse of 7 modulo 1000. Which is correct?' }], options: [
        { text: '`pow(7, -1, 1000)`, because $gcd(7, 1000) = 1$', correct: true, why: 'It uses the extended-Euclid condition and returns 143: $7 · 143 = 1001$.' },
        { text: '`pow(7, 998, 1000)`, by Fermat', correct: false, why: 'Fermat needs a prime modulus, and 1000 is composite. It returns 449, and $7 · 449 = 3143$ leaves 143, not 1.' },
        { text: 'There is no inverse, because 1000 is not prime.', correct: false, why: 'Existence depends on the gcd, not on whether the modulus is prime.' },
        { text: '`1000 // 7`', correct: false, why: 'Integer division gives 142, and $7 · 142 = 994$.' },
      ] },
      { type: 'mcq', id: 'mcq-negative', prompt: [{ t: 'p', text: 'A Go program computes `(prefix[r] - prefix[l]) % M` with residues and sometimes prints a negative number. The best fix is:' }], options: [
        { text: '`((prefix[r] - prefix[l]) % M + M) % M`', correct: true, why: 'Go\'s `%` keeps the sign of the dividend. Adding $M$ and reducing again gives a residue in $0 … M − 1$.' },
        { text: 'Take the absolute value.', correct: false, why: '$|−3| = 3$, but $−3 ≡ M − 3$. The result would be a different residue class.' },
        { text: 'Return 0 when it is negative.', correct: false, why: 'A negative remainder is a valid representative of a non-zero class, not zero.' },
        { text: 'Use a larger integer type.', correct: false, why: 'Nothing overflowed. The sign comes from the language\'s definition of `%`.' },
      ] },
      { type: 'mcq', id: 'mcq-prime', prompt: [{ t: 'p', text: 'Which property of $10⁹ + 7$ makes division by any $k$ with $1 ≤ k ≤ 10⁶$ possible?' }], options: [
        { text: 'It is prime, so it is coprime to every smaller positive number.', correct: true, why: 'An inverse exists exactly when the gcd is 1.' },
        { text: 'It is odd.', correct: false, why: 'Oddness only guarantees an inverse of 2 and its powers. Modulo 15, the number 3 has none.' },
        { text: 'Its square fits in 64 bits.', correct: false, why: 'That prevents overflow in products, and says nothing about inverses.' },
        { text: 'It is larger than $10⁶$.', correct: false, why: 'Size is not enough: modulo $10⁹$, the number 2 has no inverse.' },
      ] },
    ],
    conceptual: [
      { id: 'con-rules', question: 'Prove that you may reduce after every addition and multiplication, and show by example that division behaves differently.',
        modelAnswer: [{ t: 'p', text: 'If $a − a′ = ms$ and $b − b′ = mt$, then $(a + b) − (a′ + b′) = m(s + t)$ and $ab − a′b′ = a(b − b′) + b′(a − a′) = m(at + b′s)$. So replacing the operands by congruent numbers, in particular by their residues, leaves the residue of a sum or a product unchanged, and by induction this holds for any expression built from them. Division fails: $14 ≡ 8 (mod 6)$, but $14/2 = 7 ≡ 1$ and $8/2 = 4$. The factor 2 shares a divisor with 6, so multiplying by 2 maps different residues to the same one and cannot be undone. If the divisor is coprime to the modulus, multiplication by its inverse does the job.' }],
        rubric: ['Product rule with the added and subtracted middle term.', 'A concrete counterexample for division.', 'Names the gcd condition.'] },
      { id: 'con-inverse', question: 'When does a have an inverse modulo m? Compare finding it with Fermat and with extended Euclid.',
        modelAnswer: [{ t: 'p', text: 'Exactly when $gcd(a, m) = 1$. Bézout\'s $ax + my = 1$ gives $ax ≡ 1$, and conversely $ax − 1 = mk$ forces any common divisor to divide 1. Extended Euclid computes $x$ in $O(log m)$ for any modulus, and detects a missing inverse because the gcd is not 1. Fermat\'s theorem says $a^(p − 1) ≡ 1$ for a prime $p$ not dividing $a$, since multiplying $1 … p − 1$ by $a$ permutes them. So $a^(p − 2)$ is the inverse. It is also $O(log p)$ and very short, but it silently returns a wrong value if the modulus is composite or $a ≡ 0$.' }],
        rubric: ['Condition with both directions.', 'Sketch of Fermat\'s proof.', 'Prime requirement and silent failure.'] },
      { id: 'con-pow', question: 'Explain fast exponentiation with its invariant, and why `pow(b, e, m)` is so much faster than `b ** e % m`.',
        modelAnswer: [{ t: 'p', text: 'Keep $result · baseᵉ$ constant modulo $m$. If $e$ is odd, multiply `result` by `base`; then square `base` and halve $e$ rounding down. When $e = 0$, `result` is the answer. The exponent halves each time, so there are $⌊log₂ e⌋ + 1$ iterations with at most two multiplications of numbers below $m$. By contrast `b ** e` also uses few multiplications, but of enormous numbers: the result has about $e log₂ b$ bits. For $e = 10⁷$ that took seconds against microseconds, and for $e = 10¹⁸$ the number would not fit in any memory.' }],
        rubric: ['Invariant and both steps.', 'Logarithmic iteration count.', 'Size of the unreduced number.'] },
    ],
    codingExercises: [
      { id: 'ex-big-mod', prompt: [{ t: 'p', text: 'Write `big_mod(digits, m)`: the remainder of the decimal number in the string `digits` (possibly 100,000 characters long, possibly starting with `-`) divided by $m$, as a residue in $0 … m − 1$. Do not call `int` on the whole string.' }],
        starterCode: `def big_mod(digits, m):
    # your code here
    pass`,
        solution: `def big_mod(digits, m):
    negative = digits.startswith('-')
    r = 0
    for ch in digits.lstrip('-'):
        r = (r * 10 + int(ch)) % m       # Horner's rule, reduced
    return -r % m if negative else r`,
        tests: [
          { input: "big_mod('123456789', 97)", expected: '39' },
          { input: "big_mod('-7', 3)", expected: '2' },
          { input: "big_mod('-9', 3)", expected: '0' },
          { input: "big_mod('1' + '0' * 1000, 7)", expected: '4' },
          { input: "big_mod('5', 1)", expected: '0' },
        ] },
      { id: 'ex-range-product', prompt: [{ t: 'p', text: 'Write `range_products(a, queries)`: for each `(l, r)` return `a[l] * … * a[r]` modulo $M = 10⁹ + 7$, in $O(1)$ per query after $O(n + log M)$ preprocessing. No element is divisible by $M$. Hint: you need only one modular inverse in total.' }],
        starterCode: `def range_products(a, queries):
    # your code here
    pass`,
        solution: `def range_products(a, queries):
    M, n = 10**9 + 7, len(a)
    pre = [1] * (n + 1)                   # pre[i] = a[0] * ... * a[i - 1]
    for i, x in enumerate(a):
        pre[i + 1] = pre[i] * x % M
    inv = [1] * (n + 1)                   # inv[i] = inverse of pre[i]
    inv[n] = pow(pre[n], -1, M)
    for i in range(n, 0, -1):
        inv[i - 1] = inv[i] * a[i - 1] % M   # undo the factor a[i - 1]
    return [pre[r + 1] * inv[l] % M for l, r in queries]`,
        tests: [
          { input: 'range_products([2, 3, 4, 5], [(0, 3), (1, 2), (2, 2)])', expected: '[120, 12, 4]' },
          { input: 'range_products([10**9, 10**9, 10**9], [(0, 1), (0, 2)])', expected: '[49, 999999664]' },
          { input: 'range_products([-2, 5], [(0, 1), (0, 0)])', expected: '[999999997, 1000000005]' },
        ] },
      { id: 'ex-geometric', prompt: [{ t: 'p', text: 'Write `geometric(r, n, m)`: $1 + r + r² + … + r^(n − 1)$ modulo **any** $m ≥ 1$, for $n$ up to $10¹⁸$. The closed form divides by $r − 1$, which may have no inverse, so use $S(2k) = S(k) · (1 + rᵏ)$ and $S(n) = 1 + r · S(n − 1)$ instead.' }],
        starterCode: `def geometric(r, n, m):
    # your code here
    pass`,
        solution: `def geometric(r, n, m):
    if n == 0:
        return 0
    if n % 2 == 1:
        return (1 + r * geometric(r, n - 1, m)) % m
    k = n // 2                            # second half = r^k times the first half
    return geometric(r, k, m) * (1 + pow(r, k, m)) % m`,
        tests: [
          { input: 'geometric(2, 10, 1000)', expected: '23' },
          { input: 'geometric(1, 7, 5)', expected: '2' },
          { input: 'geometric(3, 0, 10)', expected: '0' },
          { input: 'geometric(5, 1, 1)', expected: '0' },
          { input: 'geometric(10, 10**18, 10**9)', expected: '111111111' },
        ] },
    ],
    masteryChallenge: {
      id: 'modular-arithmetic/first-alignment', title: 'First alignment of many cycles', level: 'interview', patterns: ['math'],
      statement: [
        { t: 'p', text: 'Machine $i$ beeps at every time $t ≥ 0$ with $t ≡ rᵢ (mod mᵢ)$. Given the list `machines` of pairs `(r, m)`, return the smallest $t ≥ 0$ at which **all** machines beep together, or $−1$ if that never happens.' },
        { t: 'p', text: 'The moduli are **not** necessarily coprime.' },
      ],
      examples: [
        { input: 'machines = [(2, 3), (3, 5), (2, 7)]', output: '23' },
        { input: 'machines = [(2, 4), (4, 6)]', output: '10', explanation: '10 leaves 2 mod 4 and 4 mod 6.' },
        { input: 'machines = [(0, 4), (1, 6)]', output: '-1', explanation: 'One beeps only at even times, the other only at odd times.' },
      ],
      constraints: ['$1 ≤ n ≤ 20$', '$0 ≤ rᵢ < mᵢ ≤ 10⁹$'],
      hints: [
        'Merge two machines into one "virtual machine" with a remainder and a period. What is its period?',
        'Times fitting the first are $t = r₁ + m₁k$. Put this into the second condition: a linear congruence for $k$.',
        'With $g = gcd(m₁, m₂)$ it is solvable exactly when $g | (r₂ − r₁)$. Divide everything, including the modulus $m₂$, by $g$.',
      ],
      bruteForce: {
        idea: 'The pattern repeats after the lcm of the periods, so test every time below it.',
        code: `from math import lcm

def first_alignment(machines):
    for t in range(lcm(*(m for _, m in machines))):
        if all(t % m == r for r, m in machines):
            return t
    return -1`,
        time: '$O(n · L)$ for $L = lcm$ of the periods', space: '$O(1)$',
      },
      optimized: {
        idea: 'General Chinese remaindering: merge the machines one by one, solving a linear congruence each time.',
        code: `from math import gcd

def first_alignment(machines):
    t, period = 0, 1                       # all times: t = 0 (mod 1)
    for r, m in machines:
        g = gcd(period, m)
        if (r - t) % g:
            return -1                      # contradiction modulo g
        step = m // g
        k = (r - t) // g * pow(period // g, -1, step) % step if step > 1 else 0
        t += period * k                    # keeps all earlier conditions
        period *= step                     # the lcm of the two periods
    return t`,
        time: '$O(n log M)$ arithmetic operations', space: '$O(1)$ numbers of up to $n log M$ bits',
      },
      whyItWorks: [
        { t: 'p', text: '**Invariant:** the times fitting all machines so far are exactly those congruent to $t$ modulo `period`, and $0 ≤ t < period$. It holds at the start with period 1.' },
        { t: 'p', text: '**One merge.** Fitting times are $t + period · k$. The new machine asks for $period · k ≡ r − t (mod m)$. By Bézout this is solvable exactly when $g | (r − t)$. If so, dividing by $g$ gives $(period/g) · k ≡ (r − t)/g (mod m/g)$. As $period/g$ and $m/g$ are coprime, $k$ is unique modulo $step = m/g$. So the fitting times are those congruent to the new $t$ modulo $period · step = lcm(period, m)$, and since $k ≤ step − 1$, the new $t$ is at most $(period − 1) + period · (step − 1) < period · step$. At the end, $t$ is therefore the **smallest** non-negative solution.' },
        { t: 'p', text: 'If some merge fails, two requirements already contradict each other modulo $g$, and no further machine can repair that. For coprime moduli $g = 1$ and this is listing 5.' },
      ],
      tests: [
        { input: 'first_alignment([(2, 3), (3, 5), (2, 7)])', expected: '23' },
        { input: 'first_alignment([(2, 4), (4, 6)])', expected: '10' },
        { input: 'first_alignment([(0, 4), (1, 6)])', expected: '-1' },
        { input: 'first_alignment([(0, 1)])', expected: '0' },
        { input: 'first_alignment([(5, 12), (5, 12), (1, 4)])', expected: '5' },
        { input: 'first_alignment([(3, 4), (5, 6), (8, 9)])', expected: '35' },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      '**$a ≡ b (mod m)$** means $m | (a − b)$. Sums, differences, products and powers respect it, so reduce after every step. Residues cannot be compared, and exponents do not reduce mod $m$.',
      '**Division is not allowed:** $14 ≡ 8 (mod 6)$, but $7 ≢ 4$. A factor $c$ cancels only if $gcd(c, m) = 1$; otherwise the modulus shrinks to $m/gcd(c, m)$.',
      '**Negatives:** Python\'s `%` returns $0 … m − 1$ for $m > 0$. Java, Go, C and JavaScript keep the sign of the dividend: use `((a % m) + m) % m`.',
      '**Fast exponentiation:** invariant $result · baseᵉ$; $O(log e)$ multiplications. In Python `pow(b, e, m)`, never `b ** e % m`.',
      '**Inverse** $a⁻¹$ exists exactly when $gcd(a, m) = 1$. Extended Euclid, `pow(a, -1, m)`, works for any modulus. Fermat, $a^(p − 2)$, needs a **prime** modulus and $p ∤ a$.',
      '**Fermat:** $a^(p − 1) ≡ 1 (mod p)$, because multiplying by $a$ permutes $1 … p − 1$. Exponents reduce mod $p − 1$.',
      '**$10⁹ + 7$:** prime, sums of two residues fit in 32 bits, products in 64. JavaScript needs `BigInt` for products.',
      '[Advanced] CRT: remainders modulo coprime $m₁, m₂$ determine $x$ mod $m₁m₂$. In general solvable exactly when $gcd(m₁, m₂) | (r₂ − r₁)$, unique modulo the lcm. Linear recurrences: matrix power in $O(k³ log n)$.',
    ],
    complexity: [
      { operation: 'modular `+ - *`', worst: '$O(1)$', space: '$O(1)$', why: 'Operands stay below $m$.' },
      { operation: '`pow(b, e, m)`', worst: '$O(log e)$', space: '$O(1)$', why: 'The exponent halves each step.' },
      { operation: 'inverse (Fermat or Euclid)', worst: '$O(log m)$', space: '$O(1)$', why: 'One power, or one Euclid run.' },
      { operation: 'all inverses $1 … n$', worst: '$O(n)$', space: '$O(n)$', why: '$i⁻¹ ≡ −⌊p/i⌋ · (p mod i)⁻¹$.' },
    ],
    templates: [
      { id: 'tpl-pow', title: 'Fast modular exponentiation', code: `def power_mod(base, exp, m):
    result = 1 % m
    base %= m
    while exp:
        if exp & 1:
            result = result * base % m
        base = base * base % m
        exp >>= 1
    return result` },
      { id: 'tpl-inv', title: 'Division modulo a prime', code: `M = 10**9 + 7
quotient = a % M * pow(b, M - 2, M) % M    # M prime, b % M != 0
quotient = a % M * pow(b, -1, M) % M       # any M with gcd(b, M) == 1` },
      { id: 'tpl-crt', title: '[Advanced] Merge t ≡ t₀ (mod P) with t ≡ r (mod m)', code: `def merge(t, period, r, m):
    g = gcd(period, m)
    if (r - t) % g:
        return None                        # no solution
    step = m // g
    k = (r - t) // g * pow(period // g, -1, step) % step if step > 1 else 0
    return t + period * k, period * step` },
    ],
  },

  flashcards: [
    { id: 'fc-def', front: 'What does $a ≡ b (mod m)$ mean?', back: '$m$ divides $a − b$: both leave the same remainder.' },
    { id: 'fc-ops', front: 'Which operations respect congruence?', back: '$+$, $−$, $·$ and powers with a fixed exponent. Not division, comparison, or reducing an exponent mod $m$.' },
    { id: 'fc-div', front: 'Counterexample to division mod $m$?', back: '$14 ≡ 8 (mod 6)$, but halving gives $7 ≢ 4$.' },
    { id: 'fc-neg', front: '`-7 % 3` in Python and in JavaScript?', back: '2 and $−1$. Python takes the sign of the divisor, JavaScript that of the dividend.' },
    { id: 'fc-pow', front: 'Invariant of fast exponentiation?', back: '$result · baseᵉ$ stays constant mod $m$. Odd $e$: multiply into `result`; then square and halve.' },
    { id: 'fc-inv', front: 'When does $a$ have an inverse mod $m$?', back: 'Exactly when $gcd(a, m) = 1$.' },
    { id: 'fc-fermat', front: 'Fermat\'s little theorem, and the inverse it gives?', back: '$a^(p − 1) ≡ 1 (mod p)$ for a prime $p ∤ a$. So $a⁻¹ ≡ a^(p − 2)$.' },
    { id: 'fc-composite', front: 'Inverse modulo a composite number?', back: 'Extended Euclid: `pow(a, -1, m)`. Fermat\'s formula gives wrong values silently.' },
    { id: 'fc-expo', front: 'How may an exponent be reduced modulo a prime $p$?', back: 'Mod $p − 1$, if $p ∤ a$.' },
    { id: 'fc-1e97', front: 'Why $10⁹ + 7$?', back: 'It is prime (inverses exist), sums of two residues fit in 32 bits, and products fit in 64 bits.' },
    { id: 'fc-js', front: 'Why is `(a * b) % M` wrong in JavaScript for residues mod $10⁹ + 7$?', back: 'Products reach $10¹⁸$, but doubles are exact only up to $2⁵³$. Use `BigInt`.' },
    { id: 'fc-crt', front: '[Advanced] Chinese remainder theorem?', back: 'For coprime $m₁, m₂$, the two remainders determine $x$ uniquely modulo $m₁m₂$.' },
  ],
};
