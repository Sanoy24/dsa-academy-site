// Chapter 81 · GCD, LCM, Primes and Sieves. Data only (schema v1).
// Chapter 4 (math-foundations) taught floors, logs and the harmonic series; chapter 5 used Euclid's
// loop as a variant example; chapter 10 (recursion) had gcd as an exercise without proof. This
// chapter proves things: Euclid's invariant and the Fibonacci worst case (Lamé), extended Euclid and
// Bézout, Euclid's lemma and unique factorization, trial division to √n, the sieve (why p², a full
// elementary proof of O(n log log n)), smallest-prime-factor sieve, divisor count and sum, and
// [Advanced] segmented sieve and Miller–Rabin. Modular inverses belong to chapter 82.

const A = (values, highlight = [], pointers = {}) => ({ kind: 'array', values, highlight, pointers });
const isP = (n) => { if (n < 2) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true; };
// Numbers 1..48 in rows of 8. `gone` decides which are shown crossed out (as ·); `hl` which are ringed.
const SIEVE = (gone, hl) => {
  const cells = [], highlight = [];
  for (let r = 0; r < 6; r++) {
    cells.push([]);
    for (let c = 0; c < 8; c++) {
      const n = r * 8 + c + 1;
      cells[r].push(gone(n) ? '·' : n);
      if (hl(n)) highlight.push([r, c]);
    }
  }
  return { kind: 'grid', cells, highlight };
};

export default {
  schemaVersion: 1,
  id: 'gcd-and-primes',

  // A — objectives
  objectives: [
    'Compute gcd with **Euclid\'s algorithm**, prove it correct with an invariant, and prove that it takes $O(log min(a, b))$ steps, with consecutive Fibonacci numbers as the exact worst case.',
    'Run **extended Euclid** to write $gcd(a, b) = ax + by$, and use Bézout\'s identity to decide when $ax + by = c$ has integer solutions.',
    'Test primality and factorize by **trial division up to √n**, and prove why stopping there is safe.',
    'Implement the **Sieve of Eratosthenes**, explain why crossing out starts at $p²$, and justify $O(n log log n)$.',
    'Build a **smallest-prime-factor** table and use it to factorize many numbers in $O(log n)$ each; compute the number and the sum of divisors from a factorization.',
    'Choose the right tool from the constraints: one number or many, up to $10⁶$, $10¹²$ or $10¹⁸$.',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'math-foundations': 'You need floor division and `%`, the fact that $1 … n$ contains $⌊n/d⌋$ multiples of $d$, logarithms as a count of halvings, and the harmonic sum $1 + 1/2 + … + 1/n ≈ ln n$.',
    'asymptotic-notation': 'You need $O$ and $Θ$, and the habit of naming the variable: here $n$ is often the **value** of a number, not the length of an input.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'You want to tile a floor of 252 by 105 centimetres with identical square tiles, as large as possible, without cutting any. The side must divide both 252 and 105, so you are looking for their **greatest common divisor**. Here is a way to find it without listing divisors: lay 105 × 105 squares along the floor. Two fit, and a strip of 42 × 105 is left. Whatever tile works for the whole floor must also work for that strip, so solve the strip instead. Two 42 × 42 squares fit, leaving 42 × 21. Two 21 × 21 squares fill that exactly. The answer is 21, after three steps.' },
    { t: 'p', text: 'That is Euclid\'s algorithm, about 2,300 years old and still what `math.gcd` is based on. It is fast for a reason we will prove: the numbers at least halve every two steps, so gcd of two 9-digit numbers takes a few dozen steps, never millions.' },
    { t: 'p', text: 'The second half of the chapter is about **primes**, the numbers from which all others are built by multiplication. Three questions cover almost every interview use: is this number prime, what are its prime factors, and which numbers up to $n$ are prime? Each has an obvious slow answer and a short fast one.' },
    { t: 'predict', prompt: 'You test whether 101 is prime by trying divisors 2, 3, 4, … What is the largest divisor you need to try before you can be certain?', accept: ['10'], numeric: true, placeholder: 'a number', explain: '**10**. If $101 = a · b$ with $a ≤ b$, then $a² ≤ 101$, so $a ≤ 10$. If nothing from 2 to 10 divides 101, no factorization exists. Stopping at $√n$ turns 99 trials into 9.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'divisibility', title: 'Divisibility: the three facts everything rests on', label: 'essential',
      blocks: [
        { t: 'p', text: 'For integers $d ≠ 0$ and $a$, we say **$d$ divides $a$**, written $d | a$, when $a = d · k$ for some integer $k$. In code: `a % d == 0`. Then $d$ is a **divisor** (or factor) of $a$, and $a$ is a **multiple** of $d$. Every $d$ divides 0, because $0 = d · 0$. That one convention explains most edge cases in this chapter.' },
        { t: 'list', items: [
          '**Combination rule.** If $d | a$ and $d | b$, then $d | (ax + by)$ for all integers $x, y$. Proof: $a = dk$ and $b = dm$ give $ax + by = d(kx + my)$. In particular $d$ divides the sum and the difference.',
          '**Size rule.** If $d | a$ and $a ≠ 0$, then $|d| ≤ |a|$. So a non-zero number has finitely many divisors.',
          '**Division with remainder.** For $b > 0$ there are unique $q$ and $r$ with $a = bq + r$ and $0 ≤ r < b$. These are `a // b` and `a % b`.',
        ] },
        { t: 'p', text: 'The **greatest common divisor** $gcd(a, b)$ is the largest integer dividing both, for $a$ and $b$ not both 0. Since everything divides 0, $gcd(a, 0) = a$ for $a > 0$. By convention $gcd(0, 0) = 0$, which is what `math.gcd(0, 0)` returns. If $gcd(a, b) = 1$, the numbers are **coprime**: 8 and 15 are coprime although neither is prime.' },
        { t: 'p', text: 'The **least common multiple** $lcm(a, b)$ is the smallest positive number divisible by both.' },
      ],
    },
    {
      id: 'euclid', title: 'Euclid\'s algorithm and why it is correct', label: 'essential',
      blocks: [
        { t: 'p', text: 'Trying every candidate from $min(a, b)$ down costs $O(min(a, b))$ steps, hopeless for $10¹⁸$. Euclid replaces the pair by a smaller pair with the **same** gcd:' },
        { t: 'formula', text: 'gcd(a, b) = gcd(b, a mod b)   for b > 0,     gcd(a, 0) = a', caption: 'Listing 1 repeats the left rule until the right rule applies.' },
        { t: 'callout', tone: 'proof', title: 'Correctness: the set of common divisors never changes', blocks: [
          { t: 'p', text: 'Let $r = a mod b = a − bq$. If $d$ divides $a$ and $b$, then by the combination rule it divides $a − bq = r$, so it divides $b$ and $r$. Conversely, if $d$ divides $b$ and $r$, it divides $bq + r = a$, so it divides $a$ and $b$. The pairs $(a, b)$ and $(b, r)$ therefore have **exactly the same common divisors**, hence the same greatest one.' },
          { t: 'p', text: '**Loop invariant:** $gcd(a, b)$ equals the gcd of the original inputs. It holds at the start, and each iteration preserves it by the argument above. **Termination:** $b$ is a non-negative integer and `a % b < b`, so it strictly decreases to 0. At exit, $gcd(a, 0) = a$ is returned. ∎' },
        ] },
        { t: 'p', text: 'If $a < b$ at the start, nothing special is needed: `a % b` is $a$, so the first iteration simply swaps the two.' },
        { t: 'h', text: 'How many steps? Logarithmically many' },
        { t: 'callout', tone: 'proof', title: 'The simple bound: halving every two steps', blocks: [
          { t: 'p', text: 'Claim: if $a ≥ b > 0$ then $a mod b < a/2$. If $b ≤ a/2$, the remainder is smaller than $b$, so smaller than $a/2$. If $b > a/2$, then $b$ fits exactly once and the remainder is $a − b < a/2$. After two iterations the first number has become $a mod b$, less than half of what it was. A positive integer $a$ can be halved at most $log₂ a$ times before it drops below 1, so there are at most about $2 log₂ a$ iterations. Because the first iteration already reduces the pair to $(b, a mod b)$, the count is $O(log min(a, b))$. ∎' },
        ] },
        { t: 'p', text: 'Which inputs are the worst? The quotient $q$ should be as small as possible every time, namely 1, because then the numbers shrink as slowly as they can. Running $a = b + r$ backwards gives each number as the sum of the previous two: the **Fibonacci numbers** ($F₁ = F₂ = 1$, then 2, 3, 5, 8, 13, …).' },
        { t: 'callout', tone: 'proof', title: 'The exact worst case (Lamé, 1844)', blocks: [
          { t: 'p', text: 'Claim: if $a > b ≥ 1$ and Euclid\'s loop runs $k ≥ 1$ times, then $a ≥ F(k + 2)$ and $b ≥ F(k + 1)$. Induction on $k$. For $k = 1$: $b ≥ 1 = F(2)$ and $a ≥ 2 = F(3)$. For $k ≥ 2$: the pair $(b, r)$ takes $k − 1$ iterations with $b > r ≥ 1$, so $b ≥ F(k + 1)$ and $r ≥ F(k)$. Then $a = bq + r ≥ b + r ≥ F(k + 1) + F(k) = F(k + 2)$. ∎' },
          { t: 'p', text: 'The bound is reached by $(F(k + 2), F(k + 1))$. Exhaustive check: among all pairs below 1,000 the maximum is 14 iterations, first reached at $(987, 610) = (F(16), F(15))$. Since $F(k)$ grows like $1.618ᵏ$, the count is at most about $1.44 log₂ b$. For $b ≤ 10⁹$ and $a > b$, that means at most 43 iterations, because $F(44) = 701,408,733$ is the largest Fibonacci number up to $10⁹$. Random pairs below $10⁹$ averaged 17.5 (100,000 pairs, measured).' },
        ] },
        { t: 'p', text: '**Real cost.** Each iteration is one division, $O(1)$ for machine-sized numbers. For 100,000 random pairs below $10⁹$, the Python loop took 0.26 s and `math.gcd` 0.03 s. Use `math.gcd` in production and in interviews once you have shown you can write the loop. It accepts any number of arguments and negative inputs, and always returns a non-negative result.' },
        { t: 'h', text: 'LCM from GCD' },
        { t: 'formula', text: 'lcm(a, b) = a / gcd(a, b) · b   (a, b > 0)' },
        { t: 'callout', tone: 'proof', title: 'Why', blocks: [
          { t: 'p', text: 'Write $g = gcd(a, b)$, $a = g · a′$, $b = g · b′$. Then $a′$ and $b′$ are coprime (a common divisor $d > 1$ would make $gd$ a larger common divisor of $a$ and $b$). A common multiple has the form $a · m = g · a′ · m$ and must be divisible by $g · b′$, so $b′ | a′ · m$. As $b′$ is coprime to $a′$, it must divide $m$ (Euclid\'s lemma, proved in the next section). The smallest such $m$ is $b′$, giving $g · a′ · b′ = ab/g$. ∎' },
        ] },
        { t: 'p', text: 'Divide **before** multiplying: `a // gcd(a, b) * b`. In Python the order is only a matter of taste, but in a fixed-width language $a · b$ can overflow even when the lcm fits. For a whole list, fold: `gcd(a, b, c) = gcd(gcd(a, b), c)`, and the same for lcm. Beware that the shortcut `a * b * c // gcd(a, b, c)` is wrong for three numbers: for 2, 2, 2 it gives 4, and the lcm is 2.' },
      ],
    },
    {
      id: 'bezout', title: 'Extended Euclid and Bézout\'s identity', label: 'essential',
      blocks: [
        { t: 'p', text: '**Bézout\'s identity.** For integers $a, b$ not both 0, there are integers $x, y$ with $ax + by = gcd(a, b)$. One of them is usually negative. For example $gcd(240, 46) = 2 = 240 · (−9) + 46 · 47$.' },
        { t: 'p', text: 'Euclid\'s algorithm finds them if you carry two extra numbers along. Every remainder it produces is a combination of the original $a$ and $b$: the first two are $a = a · 1 + b · 0$ and $b = a · 0 + b · 1$, and each new remainder is $r₀ − q · r₁$, a combination of two combinations. So keep the coefficients next to the remainders and apply the same update to all three columns (listing 2).' },
        { t: 'table', head: ['$q$', '$r$', '$x$', '$y$', 'check $240x + 46y$'], rows: [
          ['', '240', '1', '0', '240'],
          ['', '46', '0', '1', '46'],
          ['5', '10', '1', '−5', '240 − 230 = 10'],
          ['4', '6', '−4', '21', '−960 + 966 = 6'],
          ['1', '4', '5', '−26', '1200 − 1196 = 4'],
          ['1', '2', '−9', '47', '−2160 + 2162 = 2'],
          ['2', '0', '23', '−120', '5520 − 5520 = 0'],
        ], caption: 'Each row is (row two above) − $q$ · (row above), in every column. The last non-zero remainder is the gcd, and its row holds $x$ and $y$.' },
        { t: 'callout', tone: 'proof', title: 'Why it works', blocks: [
          { t: 'p', text: '**Invariant:** every row satisfies $r = ax + by$. It holds for the first two rows. If it holds for rows $(r₀, x₀, y₀)$ and $(r₁, x₁, y₁)$, then $r₀ − q r₁ = a(x₀ − q x₁) + b(y₀ − q y₁)$, so it holds for the new row. The remainder column is plain Euclid, so it ends at the gcd, and that row is Bézout\'s identity. This is also a proof that $x$ and $y$ **exist**. ∎' },
        ] },
        { t: 'p', text: '**Which numbers are combinations of $a$ and $b$?** Exactly the multiples of $g = gcd(a, b)$. Every combination is a multiple of $g$ by the combination rule, and scaling Bézout\'s identity by $c/g$ produces any multiple $c$. So $ax + by = c$ has an integer solution **if and only if $g | c$**. With stamps of 6 and 10 cents you can never reach an odd total, even if you may also subtract stamps. (Requiring $x, y ≥ 0$ is a different, harder question: that is coin change, in [1D DP](#dp-1d).)' },
        { t: 'p', text: 'If $(x, y)$ solves $ax + by = c$, all solutions are $(x + t · b/g, y − t · a/g)$ for integer $t$: the two changes cancel, and Euclid\'s lemma shows there are no others.' },
        { t: 'callout', tone: 'proof', title: 'Euclid\'s lemma', blocks: [
          { t: 'p', text: 'If $d | ab$ and $gcd(d, a) = 1$, then $d | b$. Proof: by Bézout $dx + ay = 1$. Multiply by $b$: $d(bx) + (ab)y = b$. Both terms on the left are divisible by $d$, so $b$ is. In particular, **if a prime $p$ divides $ab$, it divides $a$ or $b$**: if $p$ does not divide $a$, then $gcd(p, a) = 1$, since the only divisors of $p$ are 1 and $p$. ∎' },
          { t: 'p', text: 'The coprimality condition matters: $6 | 4 · 3$, but 6 divides neither 4 nor 3.' },
        ] },
      ],
    },
    {
      id: 'primes', title: 'Primes, trial division and unique factorization', label: 'essential',
      blocks: [
        { t: 'p', text: 'A **prime** is an integer greater than 1 whose only positive divisors are 1 and itself: 2, 3, 5, 7, 11, 13, … A larger integer that is not prime is **composite**. The number 1 is neither: it has just one divisor, and calling it prime would break uniqueness below ($6 = 2 · 3 = 1 · 2 · 3 = …$).' },
        { t: 'callout', tone: 'proof', title: 'Why √n is far enough', blocks: [
          { t: 'p', text: 'Let $n > 1$ be composite, $n = a · b$ with $1 < a ≤ b$. Then $a · a ≤ a · b = n$, so $a ≤ √n$. So **every composite $n$ has a divisor between 2 and $⌊√n⌋$**, and if there is none, $n$ is prime. Moreover the smallest divisor $d > 1$ of $n$ is prime: a proper divisor of $d$ would be an even smaller divisor of $n$. ∎' },
        ] },
        { t: 'p', text: 'The gain is large. For the prime 10,000,019, trying all smaller numbers took 1.21 s; stopping at the square root took 0.0003 s. For $10⁹ + 7$ the loop stops after about 31,600 trials, 0.011 s. Write the condition as `d * d <= n`, or use `math.isqrt(n)`. Avoid `int(n ** 0.5)`: floats carry about 16 significant digits, and the result can be off by one for large $n$.' },
        { t: 'callout', tone: 'counterexample', title: 'Stopping one too early', blocks: [
          { t: 'p', text: '`while d * d < n` calls 4, 9, 25 and 49 prime: the only non-trivial divisor of $p²$ is $p$ itself, exactly at the square root. Squares of primes are the test cases to try first.' },
        ] },
        { t: 'h', text: 'Factorization' },
        { t: 'p', text: 'To factorize $n$, divide out each divisor as often as it goes, then move on (listing 3). Two details make it correct and fast. A composite $d$ is never recorded, because its prime factors were divided out earlier. And the loop condition uses the **shrinking** $n$: once $d² > n$, what remains has no divisor from 2 to its square root, so it is 1 or a single prime. That prime can be larger than the original $√n$, but there is at most one of these, since two would multiply to more than $n$.' },
        { t: 'callout', tone: 'proof', title: 'Unique factorization (the fundamental theorem of arithmetic)', blocks: [
          { t: 'p', text: '**Claim:** every integer $n > 1$ is a product of primes in exactly one way, apart from order.' },
          { t: 'p', text: '**Existence** (strong induction): if $n$ is prime, done. Otherwise $n = ab$ with $1 < a, b < n$, both are products of primes, so $n$ is.' },
          { t: 'p', text: '**Uniqueness:** suppose $n = p₁ p₂ … pₛ = q₁ q₂ … qₜ$. The prime $p₁$ divides the right side, so by Euclid\'s lemma it divides some $qⱼ$, and since $qⱼ$ is prime, $p₁ = qⱼ$. Cancel it on both sides and repeat. The two lists run out together, so they are the same. ∎' },
        ] },
        { t: 'p', text: 'So we can write $n = p₁^e₁ · p₂^e₂ · … · pₖ^eₖ$ with exponents, for example $360 = 2³ · 3² · 5$. Divisibility becomes a comparison of exponents: $d | n$ exactly when every prime\'s exponent in $d$ is at most its exponent in $n$. Hence **gcd takes the minimum of each exponent and lcm the maximum**. As $min(e, f) + max(e, f) = e + f$, this gives $gcd(a, b) · lcm(a, b) = ab$ a second time.' },
        { t: 'h', text: 'Counting and summing divisors' },
        { t: 'p', text: 'A divisor of $n = p₁^e₁ … pₖ^eₖ$ is a free choice of an exponent from 0 to $eᵢ$ for each prime, and by uniqueness different choices give different divisors. So:' },
        { t: 'formula', text: 'number of divisors   d(n) = (e₁ + 1)(e₂ + 1) … (eₖ + 1)\nsum of divisors      σ(n) = Π (1 + pᵢ + pᵢ² + … + pᵢ^eᵢ)', caption: 'Expanding the product for σ gives one term per choice of exponents, i.e. each divisor exactly once.' },
        { t: 'p', text: 'For $360 = 2³ · 3² · 5$: $d = 4 · 3 · 2 = 24$ and $σ = 15 · 13 · 6 = 1170$. Without a factorization you can list divisors directly: they come in pairs $(d, n/d)$ with the smaller one at most $√n$, so a loop to $√n$ finds them all (exercise). A number has an **odd** number of divisors exactly when some pair is $(d, d)$, that is, when $n$ is a perfect square.' },
        { t: 'p', text: 'Divisors are few. Among the numbers up to $10⁶$ the maximum is 240, at 720,720, and the average is about 14 (measured total: 13,970,034). That average is the harmonic sum: $d$ divides $⌊n/d⌋$ numbers up to $n$, and $n/1 + n/2 + … + n/n ≈ n ln n$. It is why "for every $d$, loop over the multiples of $d$" is affordable, a move the mastery challenge uses.' },
      ],
    },
    {
      id: 'sieve', title: 'The Sieve of Eratosthenes', label: 'essential',
      blocks: [
        { t: 'p', text: 'Finding **all** primes up to $n$ by testing each number repeats work. Turn it around: instead of asking each number for its divisors, let each prime announce its multiples. Write down $2 … n$. Take the smallest number not crossed out, which must be prime, and cross out its multiples. Repeat. What survives is prime (listing 4).' },
        { t: 'figure', diagram: SIEVE((n) => n === 1 || (n % 2 === 0 && n > 2) || (n % 3 === 0 && n > 3), (n) => n === 2 || n === 3), caption: 'Numbers 1–48 after crossing out the multiples of 2 and of 3 (shown as ·). The next survivor is 5, so 5 is prime. Its multiples 10, 15 and 20 are already gone, so crossing out can start at 25.' },
        { t: 'callout', tone: 'proof', title: 'Why start at p², and why stop when p² > n', blocks: [
          { t: 'p', text: 'Take a multiple $m · p$ with $2 ≤ m < p$. The number $m$ has a prime factor $q ≤ m < p$, so $m · p$ is a multiple of $q$ and was crossed out when $q$ was processed. The first multiple of $p$ that may still stand is $p · p$. If $p² > n$, prime $p$ has nothing left to do, so the outer loop ends at $√n$.' },
          { t: 'p', text: '**Correctness.** A prime is never crossed out, since only multiples $m · p$ with $m ≥ 2$ are. A composite $c ≤ n$ has a smallest prime factor $p ≤ √c ≤ √n$, and $c = p · m$ with $m ≥ p$ (all prime factors of $m$ are at least $p$), so $c ≥ p²$ is crossed out in $p$\'s turn. When the loop reaches $i$, every composite up to $i$ is therefore already marked, so the test `if is_prime[i]` is right. ∎' },
        ] },
        { t: 'p', text: '**How much work?** Prime $p$ crosses out at most $n/p$ numbers, so the total is at most $n · (1/2 + 1/3 + 1/5 + 1/7 + …)$ over the primes up to $n$. If the sum ran over all integers it would be harmonic, about $ln n$. Primes are sparse enough that it is only about $ln ln n$.' },
        { t: 'callout', tone: 'proof', title: 'The sum of 1/p over primes up to n is O(log log n)', blocks: [
          { t: 'p', text: 'Group the primes in blocks between consecutive powers of two. Let $m = 2ᵏ$ and let $c$ be the number of primes in $m + 1 … 2m$. Each such prime divides $(2m)!$ but not $m!$, so their product divides $C(2m, m) = (2m)!/(m! · m!)$. That binomial is less than $2^(2m) = 4ᵐ$, because all binomials $C(2m, j)$ together sum to $2^(2m)$. Every one of these primes is larger than $m$, so $mᶜ < 4ᵐ$. Taking $log₂$ gives $c · k < 2m$, that is, $c < 2m/k$.' },
          { t: 'p', text: 'Each prime in the block contributes less than $1/m$ to the sum, so the block contributes less than $(2m/k) · (1/m) = 2/k$. There are about $log₂ n$ blocks. Adding $2/k$ over $k = 1 … log₂ n$ gives a harmonic sum of **length $log₂ n$**, which is $O(log log n)$. The block $k = 0$ holds only the prime 2 and adds $1/2$. ∎' },
        ] },
        { t: 'p', text: 'So the sieve takes $O(n log log n)$ time, which in practice looks linear. Counted: 2,122,048 cross-outs for $n = 10⁶$ (2.1 per number) and 22,850,051 for $n = 10⁷$ (2.3 per number). Starting at $2p$ instead of $p²$ is also correct and costs only about 4% more here (2,197,839); the large saving is stopping the outer loop at $√n$ and skipping composites.' },
        { t: 'p', text: '**Practice in Python.** For $n = 10⁶$ the plain double loop took 0.14 s. Replacing the inner loop by a slice assignment on a `bytearray` took 0.005 s, about 26 times faster, because the crossing out runs in C (listing 4, second function). By contrast, trial division on every number up to $10⁶$ took 8.4 s. The number of primes up to $10⁶$ is 78,498, and up to $10⁷$ it is 664,579. In general there are about $n / ln n$ of them (the prime number theorem, stated without proof).' },
      ],
    },
    {
      id: 'spf', title: 'Smallest-prime-factor sieve: factorize many numbers', label: 'essential',
      blocks: [
        { t: 'p', text: 'A small change makes the sieve remember **why** each number was crossed out. Let `spf[x]` be the smallest prime factor of $x$. Start with `spf[x] = x`. When prime $p$ visits a multiple that still has `spf[j] == j`, set it to $p$. Primes are visited in increasing order, so the first one to arrive is the smallest (listing 5).' },
        { t: 'figure', diagram: A([2, 3, 2, 5, 2, 7, 2, 3, 2, 11, 2], [10], { x12: 10 }), caption: '`spf[2..12]`. To factorize 12: `spf[12] = 2`, then $12/2 = 6$, `spf[6] = 2`, then 3, `spf[3] = 3`, then 1. So $12 = 2 · 2 · 3$.' },
        { t: 'p', text: 'To factorize $x$, repeatedly record `spf[x]` and divide by it. Every division at least halves $x$, so there are at most $log₂ x$ steps. The table costs $O(n log log n)$ time and $O(n)$ memory once. Measured: building it to $10⁶$ took 0.31 s, then factorizing 100,000 numbers just below $10⁶$ took 0.08 s. Trial division on the same kind of numbers took 4.5 s.' },
        { t: 'table', head: ['task', 'tool', 'cost'], rows: [
          ['gcd or lcm', 'Euclid', '$O(log min(a, b))$'],
          ['one number up to about $10¹²$: prime? factors?', 'trial division', '$O(√n)$, up to $10⁶$ trials'],
          ['all primes up to about $10⁷$', 'sieve', '$O(n log log n)$'],
          ['factorize many numbers up to about $10⁶$', 'smallest-prime-factor table', '$O(log x)$ each'],
          ['primes in a window near $10¹²$', 'segmented sieve [Advanced]', '$O((√R + W) log log R)$'],
          ['one number up to $10¹⁸$: prime?', 'Miller–Rabin [Advanced]', '$O(log n)$ multiplications per base'],
          ['for every $d$, all its multiples up to $n$', 'harmonic loop', '$O(n log n)$'],
        ], caption: 'Read the constraints first: they usually name the tool.' },
        { t: 'p', text: '**Input size, honestly.** $O(√n)$ sounds sublinear, but $n$ is a value. A number with $k$ bits is about $2ᵏ$, so trial division takes about $2^(k/2)$ steps: exponential in the length of the input. Euclid is polynomial in the number of digits. Factorizing numbers of several hundred digits is believed to be infeasible on ordinary computers, and RSA encryption relies on that, while computing their gcd takes microseconds.' },
      ],
    },
    {
      id: 'segmented', title: 'Segmented sieve', label: 'advanced',
      blocks: [
        { t: 'p', text: 'To find the primes in $[L, R]$ with $R$ near $10¹²$ and a window of a million, a full sieve would need $10¹²$ cells. But a composite $c ≤ R$ has a prime factor at most $√R ≤ 10⁶$. So sieve normally up to $√R$, then use those primes to cross out multiples inside an array that covers **only the window**, with cell $i$ standing for $L + i$ (listing 6).' },
        { t: 'p', text: 'For prime $p$ the first number to cross out is $max(p², first multiple of p that is at least L)$, and that multiple is `(L + p - 1) // p * p`. The $p²$ part protects $p$ itself when it lies in the window. Time is $O(√R log log R + W log log R + √R)$, where the last term is the start-up cost of each prime, and memory is $O(√R + W)$. Measured: the 36,249 primes in $[10¹², 10¹² + 10⁶]$ in 0.17 s.' },
      ],
    },
    {
      id: 'miller-rabin', title: 'Miller–Rabin primality test', label: 'advanced',
      blocks: [
        { t: 'p', text: 'This section uses the notation $x ≡ y (mod n)$ ("$x$ and $y$ leave the same remainder"), taught properly in [Modular Arithmetic](#modular-arithmetic). Fermat\'s little theorem, proved there, says: if $n$ is prime and does not divide $a$, then $a^(n − 1) ≡ 1 (mod n)$. So if some $a$ in $2 … n − 1$ gives another value, $n$ is **certainly composite**, without knowing a factor. The converse fails: $341 = 11 · 31$, yet $2^340 mod 341 = 1$. Some composites, such as 561, fool the test for every base coprime to them.' },
        { t: 'p', text: 'Miller–Rabin adds a second fact. If $n$ is prime and $x² ≡ 1 (mod n)$, then $n$ divides $x² − 1 = (x − 1)(x + 1)$, so by Euclid\'s lemma $x ≡ 1$ or $x ≡ −1$. Write $n − 1 = 2ˢ · d$ with $d$ odd, compute $aᵈ$, and square it $s$ times to reach $a^(n − 1)$. For a prime, the sequence must start at 1, or reach $−1$ just before the first 1. If a 1 appears after anything else, or never, $n$ is composite.' },
        { t: 'callout', tone: 'counterexample', title: 'Catching 561', blocks: [
          { t: 'p', text: '$560 = 2⁴ · 35$. With $a = 2$: $2³⁵ mod 561 = 263$, and squaring gives 166, 67, 1. The value 67 squares to 1 but is neither 1 nor 560, impossible for a prime. So 561 $= 3 · 11 · 17$ is composite, although $2^560 mod 561 = 1$.' },
        ] },
        { t: 'p', text: 'For a composite odd $n$, at most a quarter of the bases fail to expose it (a theorem we state without proof), so $k$ random bases err with probability at most $4^(−k)$. For $n < 2⁶⁴$ no randomness is needed: testing the first twelve primes (2 to 37) as bases is known to be exact. Listing 7 does that. It agreed with the sieve on every number up to $10⁶$, and confirmed the prime $2⁶¹ − 1$ in about 0.1 ms, where trial division would need over $10⁹$ steps.' },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { diagram: A([252, 105, 42, 21, 0], [3], { gcd: 3 }), caption: 'The remainder sequence of Euclid on 252 and 105: each entry is the remainder of the two before it. The last non-zero entry is the gcd. Static figures: no Stage 4 visualizer fits this chapter.' },
    { diagram: A([13, 8, 5, 3, 2, 1, 0], [5], { gcd: 5 }), caption: 'The slowest possible descent: consecutive Fibonacci numbers. Every quotient is 1 until the last step, so each division removes as little as possible. Five divisions for $(13, 8)$.' },
    { diagram: SIEVE((n) => n === 1 || (n % 2 === 0 && n > 2), (n) => n === 2), caption: 'Sieve, step 1: prime 2 crosses out 4, 6, 8, …' },
    { diagram: SIEVE((n) => !isP(n), isP), caption: 'Finished for $n = 48$: only the primes 2, 3 and 5 had to cross anything out, because $7² = 49 > 48$. The 15 survivors are the primes.' },
  ],

  // F — code
  code: [
    {
      id: 'gcd', title: 'Euclid\'s algorithm and lcm',
      code: `import math

def gcd(a, b):
    """Greatest common divisor of a, b >= 0."""
    while b:                    # invariant: gcd(a, b) never changes
        a, b = b, a % b
    return a                    # gcd(a, 0) = a

def lcm(a, b):
    """Least common multiple of a, b >= 0 (0 if either is 0)."""
    if a == 0 or b == 0:
        return 0
    return a // gcd(a, b) * b   # divide first: no huge intermediate value

print(gcd(252, 105), gcd(105, 252), gcd(7, 0))       # 21 21 7
print(lcm(4, 6), lcm(21, 6))                         # 12 42
print(math.gcd(252, 105, 14), math.lcm(4, 6, 10))    # 7 60
print(math.gcd(-12, 18))                             # 6`,
      walkthrough: [
        { lines: [5, 6], text: 'The tuple assignment evaluates `a % b` with the old values, then stores both. If `a < b`, this first pass just swaps them.' },
        { lines: [7, 7], text: 'When $b$ is 0 every divisor of $a$ is a common divisor, so the greatest is $a$ itself.' },
        { lines: [11, 13], text: 'Without the guard, `lcm(0, 0)` would divide by 0. The division is exact, because the gcd divides $a$.' },
        { lines: [17, 18], text: '`math.gcd` and `math.lcm` take any number of arguments since Python 3.9, and ignore signs.' },
      ],
      tests: [
        { input: 'gcd(0, 0)', expected: '0' },
        { input: 'gcd(1000000007, 998244353)', expected: '1' },
        { input: 'gcd(2**60, 6**20)', expected: '1048576' },
        { input: 'lcm(0, 5)', expected: '0' },
        { input: 'lcm(10**9, 10**9 - 1)', expected: '999999999000000000' },
      ],
    },
    {
      id: 'ext-gcd', title: 'Extended Euclid: gcd with Bézout coefficients',
      code: `def ext_gcd(a, b):
    """Return (g, x, y) with a*x + b*y == g == gcd(a, b), for a, b >= 0."""
    r0, x0, y0 = a, 1, 0        # a = a*1 + b*0
    r1, x1, y1 = b, 0, 1        # b = a*0 + b*1
    while r1:                   # invariant: r = a*x + b*y in both rows
        q = r0 // r1
        r0, r1 = r1, r0 - q * r1
        x0, x1 = x1, x0 - q * x1
        y0, y1 = y1, y0 - q * y1
    return r0, x0, y0

print(ext_gcd(240, 46))                 # (2, -9, 47)
g, x, y = ext_gcd(240, 46)
print(240 * x + 46 * y == g)            # True
print(ext_gcd(7, 0), ext_gcd(5, 5))     # (7, 1, 0) (5, 0, 1)`,
      walkthrough: [
        { lines: [3, 4], text: 'Two rows of the table in section D: a remainder and the coefficients that produce it.' },
        { lines: [6, 9], text: '`r0 - q * r1` is `r0 % r1`. The same operation is applied to the $x$ and $y$ columns, so each row stays a true equation.' },
        { lines: [10, 10], text: 'When the lower row reaches remainder 0, the upper row is $gcd = ax + by$.' },
      ],
      tests: [
        { input: 'ext_gcd(35, 15)', expected: '(5, 1, -2)' },
        { input: 'ext_gcd(0, 4)', expected: '(4, 0, 1)' },
        { input: 'all(a*x + b*y == g for a in range(40) for b in range(40) for g, x, y in [ext_gcd(a, b)])', expected: 'True' },
      ],
    },
    {
      id: 'trial', title: 'Primality and factorization by trial division',
      code: `def is_prime(n):
    if n < 2:
        return False
    d = 2
    while d * d <= n:           # a composite n has a divisor <= sqrt(n)
        if n % d == 0:
            return False
        d += 1
    return True

def factorize(n):
    """Prime factorization of n >= 1 as {prime: exponent}."""
    factors = {}
    d = 2
    while d * d <= n:           # n shrinks as factors are removed
        while n % d == 0:
            factors[d] = factors.get(d, 0) + 1
            n //= d
        d += 1
    if n > 1:                   # one prime is left over
        factors[n] = factors.get(n, 0) + 1
    return factors

print([n for n in range(30) if is_prime(n)])   # [2, 3, 5, 7, 11, 13, 17, 19, 23, 29]
print(factorize(360), factorize(97))           # {2: 3, 3: 2, 5: 1} {97: 1}
print(factorize(2 * 999983), factorize(1))     # {2: 1, 999983: 1} {}`,
      walkthrough: [
        { lines: [2, 3], text: '0, 1 and negative numbers are not prime. Forgetting this line is the most common bug.' },
        { lines: [5, 5], text: '`<=`, so that squares of primes are caught.' },
        { lines: [16, 18], text: 'Divide $d$ out completely. A composite $d$ can never divide the remaining $n$, because its prime factors are already gone.' },
        { lines: [20, 21], text: 'What is left has no divisor up to its square root, so it is prime. Without these lines `factorize(97)` would return an empty dictionary.' },
      ],
      tests: [
        { input: 'is_prime(1)', expected: 'False' },
        { input: 'is_prime(49)', expected: 'False' },
        { input: 'is_prime(10**9 + 7)', expected: 'True' },
        { input: 'factorize(2**10)', expected: '{2: 10}' },
        { input: 'factorize(600851475143)', expected: '{71: 1, 839: 1, 1471: 1, 6857: 1}' },
      ],
    },
    {
      id: 'sieve-code', title: 'Sieve of Eratosthenes, plain and fast',
      code: `from math import isqrt

def sieve(n):
    """is_prime[0..n] as a list of booleans."""
    is_prime = [True] * (n + 1)
    is_prime[0:2] = [False] * min(2, n + 1)     # 0 and 1 are not prime
    for p in range(2, isqrt(n) + 1):
        if is_prime[p]:
            for multiple in range(p * p, n + 1, p):
                is_prime[multiple] = False
    return is_prime

def primes_upto(n):
    """List of the primes <= n; the crossing out runs in C."""
    if n < 2:
        return []
    flags = bytearray([1]) * (n + 1)
    flags[0] = flags[1] = 0
    for p in range(2, isqrt(n) + 1):
        if flags[p]:
            flags[p * p :: p] = bytes(len(range(p * p, n + 1, p)))   # that many zeros
    return [i for i, f in enumerate(flags) if f]

print(primes_upto(40))         # [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37]
print(sum(sieve(100)))         # 25
print(len(primes_upto(10**6)))   # 78498`,
      walkthrough: [
        { lines: [6, 6], text: 'The slice assignment also works for $n = 0$, where index 1 does not exist.' },
        { lines: [7, 8], text: 'Only primes up to $√n$ need a turn. If `is_prime[p]` is still true here, $p$ really is prime.' },
        { lines: [9, 10], text: 'Start at $p²$: smaller multiples of $p$ have a smaller prime factor and are already crossed out.' },
        { lines: [21, 21], text: '`bytes(k)` is $k$ zero bytes. An extended slice must be assigned exactly as many items as it has, which is `len(range(p * p, n + 1, p))`.' },
      ],
      tests: [
        { input: 'sieve(0)', expected: '[False]' },
        { input: 'sieve(3)', expected: '[False, False, True, True]' },
        { input: 'primes_upto(1)', expected: '[]' },
        { input: 'primes_upto(49)[-1]', expected: '47' },
        { input: '[i for i, f in enumerate(sieve(500)) if f] == primes_upto(500)', expected: 'True' },
      ],
    },
    {
      id: 'spf-code', title: 'Smallest prime factors, divisor count and divisor sum',
      code: `from math import isqrt

def smallest_prime_factors(n):
    """spf[x] = smallest prime factor of x, for 2 <= x <= n."""
    spf = list(range(n + 1))
    for p in range(2, isqrt(n) + 1):
        if spf[p] == p:                         # p is prime
            for j in range(p * p, n + 1, p):
                if spf[j] == j:                 # not claimed by a smaller prime
                    spf[j] = p
    return spf

def factorize_with(spf, x):
    factors = {}
    while x > 1:
        p = spf[x]
        factors[p] = factors.get(p, 0) + 1
        x //= p
    return factors

def divisor_count_and_sum(factors):
    count, total = 1, 1
    for p, e in factors.items():
        count *= e + 1                          # exponent 0, 1, ..., e
        total *= (p ** (e + 1) - 1) // (p - 1)  # 1 + p + ... + p^e
    return count, total

spf = smallest_prime_factors(1000)
print(spf[2:13])                                    # [2, 3, 2, 5, 2, 7, 2, 3, 2, 11, 2]
print(factorize_with(spf, 360))                     # {2: 3, 3: 2, 5: 1}
print(divisor_count_and_sum({2: 3, 3: 2, 5: 1}))    # (24, 1170)`,
      walkthrough: [
        { lines: [5, 10], text: 'The sieve again, but it stores the first prime that reaches each number instead of a boolean. `spf[p] == p` identifies the primes.' },
        { lines: [13, 19], text: 'Follow the table down to 1. Each step divides by at least 2, so at most $log₂ x$ steps.' },
        { lines: [24, 25], text: 'The two product formulas. The sum of the powers of $p$ is a geometric series.' },
      ],
      tests: [
        { input: 'factorize_with(spf, 1)', expected: '{}' },
        { input: 'factorize_with(spf, 997)', expected: '{997: 1}' },
        { input: 'divisor_count_and_sum({})', expected: '(1, 1)' },
        { input: 'all(divisor_count_and_sum(factorize_with(spf, x)) == (len(D), sum(D)) for x in range(1, 300) for D in [[d for d in range(1, x + 1) if x % d == 0]])', expected: 'True' },
      ],
    },
    {
      id: 'segmented-code', title: '[Advanced] Segmented sieve',
      code: `from math import isqrt

def primes_in_range(lo, hi):
    """All primes p with lo <= p <= hi, using O(sqrt(hi) + hi - lo) memory."""
    lo = max(lo, 2)
    if hi < lo:
        return []
    root = isqrt(hi)
    small = bytearray([1]) * (root + 1)          # ordinary sieve up to sqrt(hi)
    window = bytearray([1]) * (hi - lo + 1)      # window[i] stands for lo + i
    for p in range(2, root + 1):
        if small[p]:
            small[p * p :: p] = bytes(len(range(p * p, root + 1, p)))
            start = max(p * p, (lo + p - 1) // p * p)
            window[start - lo :: p] = bytes(len(range(start, hi + 1, p)))
    return [lo + i for i, f in enumerate(window) if f]

print(primes_in_range(90, 120))                # [97, 101, 103, 107, 109, 113]
print(primes_in_range(10**12, 10**12 + 100))   # [1000000000039, 1000000000061, 1000000000063, 1000000000091]`,
      walkthrough: [
        { lines: [8, 10], text: 'Two arrays: a small sieve to $√hi$ and the window itself.' },
        { lines: [14, 14], text: '`(lo + p - 1) // p * p` rounds `lo` up to a multiple of $p$. Taking the maximum with $p²$ keeps $p$ itself when it is inside the window.' },
      ],
      tests: [
        { input: 'primes_in_range(0, 10)', expected: '[2, 3, 5, 7]' },
        { input: 'primes_in_range(24, 28)', expected: '[]' },
        { input: 'primes_in_range(7, 7)', expected: '[7]' },
        { input: 'primes_in_range(1, 1)', expected: '[]' },
      ],
    },
    {
      id: 'miller-rabin-code', title: '[Advanced] Miller–Rabin, exact below 2⁶⁴',
      code: `BASES = (2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37)

def is_prime_big(n):
    """Exact for n < 2**64."""
    if n < 2:
        return False
    for p in BASES:
        if n % p == 0:
            return n == p
    d, s = n - 1, 0
    while d % 2 == 0:               # n - 1 = 2^s * d with d odd
        d //= 2
        s += 1
    for a in BASES:
        x = pow(a, d, n)            # a^d mod n, by fast exponentiation
        if x == 1 or x == n - 1:
            continue
        for _ in range(s - 1):
            x = x * x % n
            if x == n - 1:
                break               # reached -1: consistent with n prime
        else:
            return False            # never reached -1: n is composite
    return True

print(is_prime_big(2**61 - 1), is_prime_big(561), is_prime_big(341))   # True False False
print(is_prime_big(1000000007 * 998244353))                            # False`,
      walkthrough: [
        { lines: [7, 9], text: 'Small divisors first. Afterwards $n$ is odd and coprime to every base.' },
        { lines: [15, 17], text: 'The sequence starts at 1 or $−1$: nothing suspicious for this base.' },
        { lines: [18, 23], text: 'Python\'s `for … else`: the `else` branch runs only if the loop was not broken. It means the squarings never passed through $−1$, so either 1 appeared after something other than $±1$, or $a^(n − 1)$ is not 1. Both are impossible for a prime.' },
      ],
      tests: [
        { input: '[n for n in range(50) if is_prime_big(n)]', expected: '[2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47]' },
        { input: 'is_prime_big(3215031751)', expected: 'False' },
        { input: 'is_prime_big(10**18 + 9)', expected: 'True' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: '`gcd(a, b)`, extended Euclid', best: '$O(1)$ when $b | a$', average: '$Θ(log min(a, b))$', worst: '$Θ(log min(a, b))$', space: '$O(1)$', why: 'The first number more than halves every two iterations. Consecutive Fibonacci numbers force about $1.44 log₂ b$ iterations, so the bound is tight.' },
      { operation: '`is_prime(n)` by trial division', best: '$O(1)$ for even $n$', worst: '$Θ(√n)$ when $n$ is prime', space: '$O(1)$', why: 'It stops at the smallest divisor. A prime, or the square of a prime, runs to $√n$.' },
      { operation: '`factorize(n)` by trial division', best: '$O(log n)$ for a power of 2', worst: '$Θ(√n)$ when $n$ is prime', space: '$O(log n)$', why: 'The loop ends when $d²$ exceeds what remains of $n$. There are at most $log₂ n$ prime factors.' },
      { operation: 'sieve up to $n$', worst: '$Θ(n log log n)$', space: '$Θ(n)$', why: 'Prime $p$ crosses out about $n/p$ numbers, and $1/p$ summed over primes up to $n$ is $Θ(log log n)$ (upper bound proved in section D).' },
      { operation: 'smallest-prime-factor table', worst: '$Θ(n log log n)$', space: '$Θ(n)$', why: 'The same loops as the sieve.' },
      { operation: 'factorize $x$ with the table', best: '$O(1)$ for a prime', worst: '$O(log x)$', space: '$O(log x)$', why: 'Each lookup divides $x$ by at least 2.' },
      { operation: 'all divisors of one $n$', worst: '$Θ(√n)$', space: '$O(d(n))$', why: 'Divisors pair up as $(d, n/d)$ with $d ≤ √n$.' },
      { operation: 'loop over multiples of every $d ≤ n$', worst: '$Θ(n log n)$', space: '$O(1)$ extra', why: 'Harmonic sum $n/1 + n/2 + … + n/n$.' },
      { operation: '[Advanced] Miller–Rabin, 12 bases', best: '$O(1)$ with a small factor', worst: '$O(log n)$ modular multiplications', space: '$O(1)$', why: 'One fast exponentiation per base, then at most $s ≤ log₂ n$ squarings, with a constant number of bases.' },
    ],
    notes: [
      { t: 'p', text: '**Theory against practice.** The sieve is $O(n log log n)$ and trial division on all numbers up to $n$ is $O(n√n)$ in the worst case. At $n = 10⁶$ that was 0.14 s against 8.4 s. The factor hidden inside the sieve, a Python loop or a C slice, mattered just as much: 0.14 s against 0.005 s. At $10⁷$ a list of booleans takes about 80 MB of pointers, and a `bytearray` takes 10 MB.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'gcd and lcm of 252 and 105', level: 'beginner',
      problem: [{ t: 'p', text: 'Run Euclid\'s algorithm on $(252, 105)$, compute the lcm, and check both against the prime factorizations.' }],
      steps: [
        { text: '$252 = 105 · 2 + 42$. The pair becomes $(105, 42)$.', state: A([252, 105, 42], [2], { r: 2 }) },
        { text: '$105 = 42 · 2 + 21$. The pair becomes $(42, 21)$.', state: A([252, 105, 42, 21], [3], { r: 3 }) },
        { text: '$42 = 21 · 2 + 0$. The pair becomes $(21, 0)$, so the gcd is 21.', state: A([252, 105, 42, 21, 0], [3], { gcd: 3 }) },
        { text: '$lcm = 252 / 21 · 105 = 12 · 105 = 1260$.' },
        { text: 'Check: $252 = 2² · 3² · 7$ and $105 = 3 · 5 · 7$. Minimum exponents: $3 · 7 = 21$ ✓. Maximum exponents: $2² · 3² · 5 · 7 = 1260$ ✓.' },
      ],
      takeaway: 'Euclid needed three divisions and no factorization. Never factorize just to get a gcd.',
    },
    {
      title: 'Can you measure exactly 1 minute with a 7- and an 11-minute timer?', level: 'easy',
      problem: [{ t: 'p', text: 'Find integers $x, y$ with $7x + 11y = 1$, and interpret them.' }],
      steps: [
        { text: '$gcd(7, 11) = 1$ divides 1, so a solution exists. Start the table with rows $(11: x = 0, y = 1)$ and $(7: x = 1, y = 0)$.' },
        { text: '$11 = 7 · 1 + 4$: row $4$: $x = 0 − 1 = −1$, $y = 1$. Check: $−7 + 11 = 4$ ✓.' },
        { text: '$7 = 4 · 1 + 3$: row $3$: $x = 1 − (−1) = 2$, $y = 0 − 1 = −1$. Check: $14 − 11 = 3$ ✓.' },
        { text: '$4 = 3 · 1 + 1$: row $1$: $x = −1 − 2 = −3$, $y = 1 − (−1) = 2$. Check: $−21 + 22 = 1$ ✓.' },
        { text: 'So $11 · 2 − 7 · 3 = 1$: start both timers together, and the minute between the end of the third 7-minute run (21) and the second 11-minute run (22) is exactly 1 minute. All other solutions are $x = −3 + 11t$, $y = 2 − 7t$; for example $t = 1$ gives $x = 8, y = −5$: $56 − 55 = 1$.' },
      ],
      takeaway: 'Keep the check column. One arithmetic slip in a coefficient shows up immediately, and it is the standard way to debug extended Euclid by hand.',
    },
    {
      title: 'Sieve up to 48', level: 'easy',
      problem: [{ t: 'p', text: 'List all primes up to 48 with the sieve and count the cross-outs, starting each prime at $p²$.' }],
      steps: [
        { text: '$p = 2$: cross out 4, 6, …, 48. That is 23 numbers.', state: SIEVE((n) => n === 1 || (n % 2 === 0 && n > 2), (n) => n === 2) },
        { text: '$p = 3$: start at 9: 9, 12, 15, …, 48. That is 14 visits, of which 12, 18, …, 48 were already crossed out.', state: SIEVE((n) => n === 1 || (n % 2 === 0 && n > 2) || (n % 3 === 0 && n > 3), (n) => n === 2 || n === 3) },
        { text: '4 is crossed out, so it is skipped: its multiples are multiples of 2.' },
        { text: '$p = 5$: start at 25: 25, 30, 35, 40, 45. Five visits, and only 25 and 35 are new.', state: SIEVE((n) => !isP(n), isP) },
        { text: '6 is crossed out, and $7² = 49 > 48$, so stop. $23 + 14 + 5 = 42$ visits. The survivors are 2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47: 15 primes.' },
      ],
      takeaway: 'A number is visited once per distinct prime factor $p$ with $p²$ at most the number. That repetition is the $log log n$, and it is tiny.',
    },
    {
      title: 'Factorize 5,040 and count its divisors', level: 'medium',
      problem: [{ t: 'p', text: 'Find the number of divisors of 5,040 and their sum by hand, then find the smallest number to multiply it by to get a perfect square.' }],
      steps: [
        { text: 'Divide by 2 while possible: $5040 → 2520 → 1260 → 630 → 315$. So $2⁴$.' },
        { text: 'By 3: $315 → 105 → 35$. So $3²$. The loop tries 4: it does not divide 35, as expected for a composite.' },
        { text: 'By 5: $35 → 7$. Now $d = 6$ and $6² = 36 > 7$: stop. The leftover 7 is prime. $5040 = 2⁴ · 3² · 5 · 7$.' },
        { text: '$d(5040) = 5 · 3 · 2 · 2 = 60$ divisors. $σ(5040) = 31 · 13 · 6 · 8 = 19,344$.' },
        { text: 'A perfect square has only even exponents. The odd ones here belong to 5 and 7, so multiply by 35: $5040 · 35 = 176,400 = 420²$ ✓. Any other multiplier must also contain a 5 and a 7, so 35 is the smallest.' },
      ],
      takeaway: 'Many divisor questions (counts, sums, squares, common multiples) become questions about exponents once the number is factorized.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Off by one at the square root', blocks: [
      { t: 'p', text: '`while d * d < n` or `range(2, isqrt(n))` misses the divisor $p$ of $p²$, so 4, 9 and 25 pass as primes. Use `d * d <= n` or `range(2, isqrt(n) + 1)`.' },
    ] },
    { kind: 'mistake', title: 'Dropping the leftover prime', blocks: [
      { t: 'p', text: 'After trial division, `if n > 1` must record what remains. Forget it and `factorize(14)` returns only `{2: 1}`: after removing 2, $n = 7$ and $3² > 7$ ends the loop.' },
    ] },
    { kind: 'mistake', title: 'Computing √n with floats', blocks: [
      { t: 'p', text: '`int((10**16 - 1) ** 0.5)` is $10⁸$, but the integer square root is 99,999,999. Use `math.isqrt`, which is exact for integers of any size.' },
      { t: 'code', code: `from math import isqrt
n = 10**16 - 1
print(int(n ** 0.5), isqrt(n))    # 100000000 99999999` },
    ] },
    { kind: 'misconception', title: '"1 is prime", "coprime means both are prime"', blocks: [
      { t: 'p', text: '1 is neither prime nor composite. Coprime means the gcd is 1, a property of a **pair**: 8 and 9 are coprime and both composite, while 3 and 6 are not coprime although 3 is prime.' },
    ] },
    { kind: 'misconception', title: '"lcm(a, b, c) = abc / gcd(a, b, c)"', blocks: [
      { t: 'p', text: 'True for two numbers only. For 2, 2, 2 it gives 4 instead of 2. Fold pairwise instead: `lcm(lcm(a, b), c)`.' },
    ] },
    { kind: 'edge-case', title: 'Zero, one, two, squares', blocks: [
      { t: 'list', items: [
        '$gcd(a, 0) = a$ and $gcd(0, 0) = 0$, which makes 0 the right start value when folding gcd over a list. For lcm the start value is 1.',
        'A sieve for $n = 0$ or $n = 1$: the array may be too short for index 1.',
        '2 is the only even prime. Loops that try only odd divisors must handle it separately.',
        'A perfect square has a divisor paired with itself: count $√n$ once, not twice.',
        '"Primes less than $n$" and "primes up to $n$" differ exactly when $n$ is prime.',
      ] },
    ] },
    { kind: 'interview-pitfall', title: 'Not translating the constraint', blocks: [
      { t: 'p', text: 'Primality for one $n ≤ 10⁹$ needs about 31,600 trials, so a sieve is wasteful, and at $10⁹$ cells it does not fit in memory. Primality for all $n ≤ 10⁶$ should not call `is_prime` a million times. Say which of the two situations you are in before writing code, and state the cost: "$√n$ is about 30,000 here, fine for a single query".' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'math', note: 'The chapter\'s pattern. Signals: "divides", "common divisor", "simplest form", "repeating every $a$ and $b$ steps" (lcm), "reach a total by adding and subtracting" (Bézout), and any mention of primes.' },
    { pattern: 'union-find', note: 'Numbers that share a factor form groups: connect each number to its prime factors instead of comparing all pairs ([Union-Find](#union-find), practice problem 5).' },
    { pattern: 'hash-counting', note: 'Reduced fractions $(a/g, b/g)$ are canonical keys for ratios and slopes, exact where floats are not ([Hash Map Patterns](#hash-map-patterns)).' },
    { pattern: 'prefix-sum', note: 'Prefix counts over a sieve answer "how many primes in $[l, r]$?" in $O(1)$ per query ([Prefix Sums](#prefix-sums)).' },
    { pattern: 'binary-search-answer', note: '"The $k$-th number divisible by $a$ or $b$" combines counting multiples with the lcm and a search over the answer ([Binary Search on the Answer](#binary-search-on-answer)).' },
  ],

  // K — problems
  problems: [
    {
      id: 'gcd-and-primes/exactly-three-divisors', title: 'Exactly three divisors', level: 'beginner', patterns: ['math'],
      statement: [{ t: 'p', text: 'Return `True` if the positive integer `n` has exactly three positive divisors.' }],
      examples: [
        { input: 'n = 4', output: 'True', explanation: '1, 2 and 4.' },
        { input: 'n = 12', output: 'False', explanation: 'Six divisors.' },
        { input: 'n = 1', output: 'False' },
      ],
      constraints: ['$1 ≤ n ≤ 10¹²$'],
      hints: [
        'Divisors come in pairs $(d, n/d)$. When is their number odd?',
        'So $n = r²$. What must be true of $r$ for 1, $r$ and $r²$ to be all the divisors?',
        'Test whether $r = √n$ is an integer and prime.',
      ],
      bruteForce: {
        idea: 'Count all divisors.',
        code: `def is_three(n):
    return sum(n % d == 0 for d in range(1, n + 1)) == 3`,
        time: '$O(n)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'Exactly the squares of primes qualify, so test the primality of $√n$.',
        code: `from math import isqrt

def is_three(n):
    r = isqrt(n)
    if r * r != n or r < 2:
        return False
    d = 2
    while d * d <= r:           # is r prime?
        if r % d == 0:
            return False
        d += 1
    return True`,
        time: '$O(n^(1/4))$: trial division on $√n$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: 'With $n = p₁^e₁ … pₖ^eₖ$, the number of divisors is the product of the $(eᵢ + 1)$. Since 3 is prime, the product is 3 only if there is a single factor equal to 3: one prime with exponent 2, so $n = p²$. For $n ≤ 10¹²$ we have $r ≤ 10⁶$ and at most 1,000 trial divisions.' },
      ],
      tests: [
        { input: 'is_three(4)', expected: 'True' },
        { input: 'is_three(12)', expected: 'False' },
        { input: 'is_three(1)', expected: 'False' },
        { input: 'is_three(16)', expected: 'False' },
        { input: 'is_three(10201)', expected: 'True' },
      ],
    },
    {
      id: 'gcd-and-primes/gcd-of-strings', title: 'Greatest common divisor of strings', level: 'easy', patterns: ['math'],
      statement: [{ t: 'p', text: 'A string `t` divides a string `s` if `s` is `t` repeated one or more times. Return the longest string that divides both `s1` and `s2`, or `""` if there is none.' }],
      examples: [
        { input: 's1 = "ABCABC", s2 = "ABC"', output: '"ABC"' },
        { input: 's1 = "ABABAB", s2 = "ABAB"', output: '"AB"' },
        { input: 's1 = "LEET", s2 = "CODE"', output: '""' },
      ],
      constraints: ['$1 ≤ |s1|, |s2| ≤ 1000$', 'uppercase English letters'],
      hints: [
        'The length of a common divisor string must divide both lengths.',
        'If both strings are repetitions of the same `t`, what do `s1 + s2` and `s2 + s1` look like?',
        'If those two concatenations are equal, the answer is the prefix of length $gcd(|s1|, |s2|)$.',
      ],
      bruteForce: {
        idea: 'Try every prefix length, from the longest down.',
        code: `def gcd_of_strings(s1, s2):
    for k in range(min(len(s1), len(s2)), 0, -1):
        if len(s1) % k == 0 and len(s2) % k == 0:
            t = s1[:k]
            if t * (len(s1) // k) == s1 and t * (len(s2) // k) == s2:
                return t
    return ""`,
        time: '$O(D · (m + n))$ for $D$ common divisors of the lengths', space: '$O(m + n)$',
      },
      optimized: {
        idea: 'A common divisor exists exactly when `s1 + s2 == s2 + s1`, and then the length is the gcd of the lengths.',
        code: `from math import gcd

def gcd_of_strings(s1, s2):
    if s1 + s2 != s2 + s1:
        return ""
    return s1[:gcd(len(s1), len(s2))]`,
        time: '$O(m + n)$', space: '$O(m + n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Necessary.** If $s1 = tⁱ$ and $s2 = tʲ$, both concatenations are $t^(i + j)$.' },
        { t: 'p', text: '**Sufficient,** by strong induction on the total length. If the lengths are equal, comparing first halves gives $s1 = s2$, and the string itself divides both. Otherwise let $s1$ be longer. From $s1 · s2 = s2 · s1$, $s1$ starts with $s2$, so $s1 = s2 · u$ with $u$ non-empty. Substituting and removing the leading $s2$ gives $u · s2 = s2 · u$, a shorter commuting pair, so $u$ and $s2$ are powers of a common $w$, and so is $s1$. This is Euclid\'s subtraction step performed on strings.' },
        { t: 'p', text: '**Length.** $|w|$ divides both lengths, so it divides their gcd $g$. The prefix of length $g$ is therefore $w$ repeated $g/|w|$ times, and it divides both strings. No longer string can, because its length would be a common divisor larger than $g$.' },
      ],
      tests: [
        { input: 'gcd_of_strings("ABCABC", "ABC")', expected: "'ABC'" },
        { input: 'gcd_of_strings("ABABAB", "ABAB")', expected: "'AB'" },
        { input: 'gcd_of_strings("LEET", "CODE")', expected: "''" },
        { input: 'gcd_of_strings("AAAAAA", "AAAA")', expected: "'AA'" },
      ],
    },
    {
      id: 'gcd-and-primes/count-primes', title: 'Count primes', level: 'medium', patterns: ['math'],
      statement: [{ t: 'p', text: 'Return the number of primes **strictly less than** `n`.' }],
      examples: [
        { input: 'n = 10', output: '4', explanation: '2, 3, 5, 7.' },
        { input: 'n = 2', output: '0' },
      ],
      constraints: ['$0 ≤ n ≤ 5 × 10⁶$'],
      hints: [
        'Testing each number separately repeats the same divisions.',
        'Let each prime cross out its multiples.',
        'Start at $p²$, stop when $p² ≥ n$, and be careful with "strictly less".',
      ],
      bruteForce: {
        idea: 'Trial division for every number.',
        code: `def count_primes(n):
    def is_prime(x):
        d = 2
        while d * d <= x:
            if x % d == 0:
                return False
            d += 1
        return True
    return sum(is_prime(x) for x in range(2, n))`,
        time: '$O(n√n)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'Sieve of Eratosthenes on indices $0 … n − 1$, crossing out with slices.',
        code: `def count_primes(n):
    if n < 3:
        return 0
    flags = bytearray([1]) * n              # indices 0 .. n - 1
    flags[0] = flags[1] = 0
    p = 2
    while p * p < n:
        if flags[p]:
            flags[p * p :: p] = bytes(len(range(p * p, n, p)))
        p += 1
    return sum(flags)`,
        time: '$O(n log log n)$', space: '$O(n)$ bytes',
      },
      whyItWorks: [
        { t: 'p', text: 'Section D proves that after processing all primes $p$ with $p² < n$, exactly the primes below $n$ remain. Every composite $c < n$ has a prime factor $p$ with $p² ≤ c < n$, and is crossed out at or after $p²$. The array has $n$ cells and never contains $n$ itself, which implements "strictly less".' },
      ],
      tests: [
        { input: 'count_primes(10)', expected: '4' },
        { input: 'count_primes(0)', expected: '0' },
        { input: 'count_primes(2)', expected: '0' },
        { input: 'count_primes(3)', expected: '1' },
        { input: 'count_primes(25)', expected: '9' },
        { input: 'count_primes(26)', expected: '9' },
        { input: 'count_primes(10000)', expected: '1229' },
      ],
    },
    {
      id: 'gcd-and-primes/water-jugs', title: 'Water and jugs', level: 'medium', patterns: ['math', 'bfs'],
      statement: [{ t: 'p', text: 'You have two jugs holding exactly `x` and `y` litres, and unlimited water. You may fill a jug completely, empty it, or pour one into the other until the source is empty or the target is full. Return `True` if you can reach a state where the two jugs **together** contain exactly `target` litres.' }],
      examples: [
        { input: 'x = 3, y = 5, target = 4', output: 'True' },
        { input: 'x = 2, y = 6, target = 5', output: 'False' },
        { input: 'x = 1, y = 2, target = 3', output: 'True' },
      ],
      constraints: ['$1 ≤ x, y ≤ 10⁹$', '$0 ≤ target ≤ 2 × 10⁹$'],
      hints: [
        'The states are pairs of amounts. A search works for small jugs.',
        'Look at the total. A fill or an empty of a full jug changes it by $±x$ or $±y$, and pouring does not change it.',
        'Which totals are combinations $ax + by$? Bézout answers that. Do not forget that the total cannot exceed $x + y$.',
      ],
      bruteForce: {
        idea: 'Breadth-first search over the states (amount in jug 1, amount in jug 2).',
        code: `from collections import deque

def can_measure(x, y, target):
    seen = {(0, 0)}
    queue = deque([(0, 0)])
    while queue:
        a, b = queue.popleft()
        if a + b == target:
            return True
        to_b = min(a, y - b)
        to_a = min(b, x - a)
        for state in ((x, b), (a, y), (0, b), (a, 0),
                      (a - to_b, b + to_b), (a + to_a, b - to_a)):
            if state not in seen:
                seen.add(state)
                queue.append(state)
    return False`,
        time: '$O(x + y)$ reachable states, since one jug is always empty or full', space: '$O(x + y)$',
      },
      optimized: {
        idea: 'The target is reachable exactly when it is at most $x + y$ and divisible by $gcd(x, y)$.',
        code: `from math import gcd

def can_measure(x, y, target):
    return target <= x + y and target % gcd(x, y) == 0`,
        time: '$O(log min(x, y))$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Necessary.** Let $g = gcd(x, y)$. Both amounts are always multiples of $g$: they start at 0, filling and emptying set a jug to $x$, $y$ or 0, and a pour moves either everything in the source or the free space of the target, a difference of multiples of $g$. So the total is a multiple of $g$, and it is at most $x + y$.' },
        { t: 'p', text: '**Sufficient.** Let $x ≤ y$. Repeat: fill the small jug and pour it into the big one, emptying the big jug whenever it is full, until the small jug is empty. After $k$ rounds the big jug holds $kx mod y$. By Bézout, $g = xs + yt$, so $k ≡ s · c/g$ gives $kx mod y = c$ for every multiple $c$ of $g$ below $y$. Hence every multiple $c < y$ is reachable with the small jug empty, and $c = y$ by filling the big one. For $y < c ≤ x + y$, first reach $c − x$, a multiple of $g$ that is at most $y$, in the big jug, then fill the small one.' },
      ],
      tests: [
        { input: 'can_measure(3, 5, 4)', expected: 'True' },
        { input: 'can_measure(2, 6, 5)', expected: 'False' },
        { input: 'can_measure(1, 2, 3)', expected: 'True' },
        { input: 'can_measure(4, 6, 12)', expected: 'False' },
        { input: 'can_measure(4, 6, 0)', expected: 'True' },
        { input: 'can_measure(104, 21, 125)', expected: 'True' },
      ],
    },
    {
      id: 'gcd-and-primes/largest-factor-component', title: 'Largest component by common factor', level: 'hard', patterns: ['math', 'union-find'],
      statement: [{ t: 'p', text: '`nums` holds distinct positive integers. Two of them are connected if they share a common factor greater than 1. Return the size of the largest connected component of this graph.' }],
      examples: [
        { input: 'nums = [4, 6, 15, 35]', output: '4', explanation: '4–6 share 2, 6–15 share 3, 15–35 share 5.' },
        { input: 'nums = [20, 50, 9, 63]', output: '2' },
      ],
      constraints: ['$1 ≤ n ≤ 2 × 10⁴$', '$1 ≤ nums[i] ≤ 10⁵$'],
      hints: [
        'All pairs with a gcd each is about $2 × 10⁸$ gcd computations.',
        'Two numbers share a factor exactly when they share a **prime** factor.',
        'Make the primes nodes too: union each number with its prime factors, found quickly with a smallest-prime-factor table.',
      ],
      bruteForce: {
        idea: 'Compute the gcd of every pair and search the resulting graph.',
        code: `from math import gcd

def largest_component(nums):
    unseen, best = set(nums), 0
    while unseen:
        stack, size = [unseen.pop()], 0
        while stack:
            x = stack.pop()
            size += 1
            near = [y for y in unseen if gcd(x, y) > 1]
            unseen.difference_update(near)
            stack.extend(near)
        best = max(best, size)
    return best`,
        time: '$O(n² log M)$ for values up to $M$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Union-find over values and primes, with factors from a smallest-prime-factor table.',
        code: `from collections import Counter
from math import isqrt

def largest_component(nums):
    top = max(nums)
    spf = list(range(top + 1))
    for p in range(2, isqrt(top) + 1):
        if spf[p] == p:
            for j in range(p * p, top + 1, p):
                if spf[j] == j:
                    spf[j] = p

    parent = list(range(top + 1))
    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]     # path halving
            x = parent[x]
        return x

    for v in nums:
        x = v
        while x > 1:
            p = spf[x]
            parent[find(v)] = find(p)         # v belongs to p's group
            while x % p == 0:
                x //= p
    return max(Counter(find(v) for v in nums).values())`,
        time: '$O(M log log M + n log M · log M)$, near-linear in practice', space: '$O(M)$',
      },
      whyItWorks: [
        { t: 'p', text: 'If two numbers share a factor $d > 1$, any prime factor of $d$ divides both, so both are united with that prime and end up in one set. Conversely, every union joins a number to a prime dividing it, so numbers in one set are linked by a chain number – prime – number – …, in which neighbouring numbers share the prime between them and are connected in the original graph. The sets are therefore exactly the components. A prime value $p$ in `nums` and the node for the prime $p$ are the same index, which is right: a number divisible by $p$ shares the factor $p$ with it.' },
        { t: 'p', text: 'A number up to $10⁵$ has at most 6 distinct prime factors ($2 · 3 · 5 · 7 · 11 · 13 = 30,030$), so there are at most $6n$ unions instead of $n²/2$ pairs. Only members of `nums` are counted, not the helper primes. Path halving alone gives $O(log M)$ amortized per find; adding union by size, as in [Union-Find](#union-find), would make it near-constant.' },
      ],
      tests: [
        { input: 'largest_component([4, 6, 15, 35])', expected: '4' },
        { input: 'largest_component([20, 50, 9, 63])', expected: '2' },
        { input: 'largest_component([2, 3, 6, 7, 4, 12, 21, 39])', expected: '8' },
        { input: 'largest_component([1])', expected: '1' },
        { input: 'largest_component([1, 2, 3, 5])', expected: '1' },
      ],
    },
    {
      id: 'gcd-and-primes/closest-primes', title: 'Closest primes in a range', level: 'interview', patterns: ['math'],
      statement: [{ t: 'p', text: 'Given `left ≤ right`, find two primes $p < q$ in `[left, right]` with the smallest difference $q − p$. If several pairs tie, return the one with the smallest $p$. Return `[-1, -1]` if the range has fewer than two primes.' }],
      examples: [
        { input: 'left = 10, right = 19', output: '[11, 13]', explanation: '17 and 19 are equally close, but 11 is smaller.' },
        { input: 'left = 4, right = 6', output: '[-1, -1]' },
      ],
      constraints: ['$1 ≤ left ≤ right ≤ 10⁶$'],
      hints: [
        'Can the closest pair be two primes with another prime between them?',
        'You need all the primes in the range: one sieve up to `right`.',
        'Scan consecutive primes and update only on a **strictly** smaller gap.',
      ],
      bruteForce: {
        idea: 'Collect the primes by trial division and compare all pairs.',
        code: `def closest_primes(left, right):
    def is_prime(x):
        return x > 1 and all(x % d for d in range(2, int(x ** 0.5) + 1))
    primes = [x for x in range(left, right + 1) if is_prime(x)]
    pairs = [(q - p, p, q) for i, p in enumerate(primes) for q in primes[i + 1:]]
    return list(min(pairs)[1:]) if pairs else [-1, -1]`,
        time: '$O(n√n + P²)$ for $P$ primes in the range', space: '$O(P²)$',
      },
      optimized: {
        idea: 'Sieve up to `right`, then compare each prime with the previous one.',
        code: `def closest_primes(left, right):
    flags = bytearray([1]) * (right + 1)
    flags[0:2] = bytes(2)                       # right >= 1, so both cells exist
    p = 2
    while p * p <= right:
        if flags[p]:
            flags[p * p :: p] = bytes(len(range(p * p, right + 1, p)))
        p += 1

    best, prev = [-1, -1], None
    for x in range(left, right + 1):
        if flags[x]:
            if prev is not None and (best[0] == -1 or x - prev < best[1] - best[0]):
                best = [prev, x]
                if x - prev <= 2:
                    break                       # nothing later can be closer
            prev = x
    return best`,
        time: '$O(n log log n)$ for $n$ = `right`', space: '$O(n)$ bytes',
      },
      whyItWorks: [
        { t: 'p', text: 'If a prime $r$ lies between $p$ and $q$, the pair $(p, r)$ is closer, so an optimal pair is always consecutive and one scan suffices. Updating only on a strictly smaller gap keeps the earliest pair among ties.' },
        { t: 'p', text: '**The early exit.** The only primes at distance 1 are 2 and 3, since one of two consecutive integers is even. That pair, if present, is the first one scanned. So once a gap of at most 2 is found, no later pair can be strictly better. A likely **follow-up** is a window near $10¹²$: replace the sieve by the segmented one (listing 6) and keep the scan.' },
      ],
      tests: [
        { input: 'closest_primes(10, 19)', expected: '[11, 13]' },
        { input: 'closest_primes(4, 6)', expected: '[-1, -1]' },
        { input: 'closest_primes(1, 10)', expected: '[2, 3]' },
        { input: 'closest_primes(1, 1)', expected: '[-1, -1]' },
        { input: 'closest_primes(19, 31)', expected: '[29, 31]' },
        { input: 'closest_primes(84, 100)', expected: '[89, 97]' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'trace', id: 'kc-trace', prompt: [{ t: 'p', text: 'What does this print? (All values on one line.)' }], code: `a, b, steps = 55, 34, 0
while b:
    a, b = b, a % b
    steps += 1
print(a, steps)`, answer: '1 8',
        why: '55 and 34 are consecutive Fibonacci numbers, $F(10)$ and $F(9)$. The remainders are 21, 13, 8, 5, 3, 2, 1, 0: eight iterations, the most possible for a smaller number of 34 or less. The gcd is 1.' },
      { type: 'truefalse', id: 'kc-loop', prompt: [{ t: 'p', text: 'If $n$ has no divisor $d$ with $2 ≤ d ≤ √n$ and $n > 1$, then $n$ is prime.' }], answer: true, why: 'A composite $n = ab$ with $a ≤ b$ has $a² ≤ n$, so its smaller factor would be in that range.' },
      { type: 'short', id: 'kc-divisors', prompt: [{ t: 'p', text: 'How many positive divisors does $72 = 2³ · 3²$ have?' }], accept: ['12'], why: '$(3 + 1)(2 + 1) = 12$: choose an exponent from 0 to 3 for the prime 2 and from 0 to 2 for the prime 3.' },
    ],
    mcqs: [
      { type: 'mcq', id: 'mcq-psquare', prompt: [{ t: 'p', text: 'Why may the sieve start crossing out multiples of $p$ at $p²$?' }], options: [
        { text: 'Every smaller multiple $mp$ with $2 ≤ m < p$ has a prime factor below $p$ and is already crossed out.', correct: true, why: '$m$ has a prime factor $q ≤ m < p$, and $q$ was processed earlier.' },
        { text: 'Smaller multiples of $p$ are prime.', correct: false, why: 'A multiple $mp$ with $m ≥ 2$ is never prime. It is skipped because it is already marked.' },
        { text: 'It is an approximation that misses a few composites.', correct: false, why: 'Nothing is missed. The proof covers every multiple.' },
        { text: 'Because $p²$ is the first composite number after $p$.', correct: false, why: 'For $p = 5$ the first composite after 5 is 6. What matters is the first multiple of $p$ without a smaller prime factor.' },
      ] },
      { type: 'complexity', id: 'cx-gcd', prompt: [{ t: 'p', text: 'How many iterations does Euclid\'s loop make on $(a, b)$ with $a > b$ in the worst case?' }], options: [
        { text: '$Θ(log b)$', correct: true, why: 'The numbers at least halve every two steps, and Fibonacci pairs reach the order of that bound.' },
        { text: '$Θ(b)$', correct: false, why: 'That is the subtraction version `a -= b` on a pair such as $(b, 1)$, or testing every candidate divisor.' },
        { text: '$Θ(√b)$', correct: false, why: 'Square roots belong to trial division. Euclid never looks for factors.' },
        { text: '$O(1)$', correct: false, why: 'Fibonacci pairs need more steps as they grow: 14 for $(987, 610)$.' },
      ] },
      { type: 'mcq', id: 'mcq-bezout', prompt: [{ t: 'p', text: 'For which $c$ does $12x + 18y = c$ have integer solutions $x, y$ (negative values allowed)?' }], options: [
        { text: 'Exactly the multiples of 6.', correct: true, why: '$gcd(12, 18) = 6$. Every combination is a multiple of 6, and Bézout gives 6 itself: $12 · (−1) + 18 · 1$.' },
        { text: 'Every integer.', correct: false, why: 'Both terms are always divisible by 6, so 1 is impossible.' },
        { text: 'Only multiples of 36.', correct: false, why: '36 is the lcm. For example $c = 6$ works.' },
        { text: 'Every even number.', correct: false, why: 'A combination is even, but also divisible by 3: $c = 2$ is impossible.' },
      ] },
      { type: 'mcq', id: 'mcq-tool', prompt: [{ t: 'p', text: 'You must factorize 200,000 numbers, each at most $10⁶$. Which plan is best?' }], options: [
        { text: 'Build a smallest-prime-factor table up to $10⁶$, then follow it for each number.', correct: true, why: 'One $O(n log log n)$ precomputation, then at most 19 divisions per number.' },
        { text: 'Trial division up to $√x$ for each number.', correct: false, why: 'Up to 1,000 trials each, about $2 × 10⁸$ in total: tens of seconds or more in Python.' },
        { text: 'Run a fresh sieve up to $√x$ for each number.', correct: false, why: 'It repeats the same sieve 200,000 times.' },
        { text: 'Use Miller–Rabin on each number.', correct: false, why: 'It decides primality only and produces no factors.' },
      ] },
      { type: 'mcq', id: 'mcq-lcm', prompt: [{ t: 'p', text: 'In a language with 64-bit integers, why write `a / gcd(a, b) * b` rather than `a * b / gcd(a, b)`?' }], options: [
        { text: 'The product $ab$ may overflow although the lcm fits.', correct: true, why: 'For $a = b = 10¹⁰$ the lcm is $10¹⁰$ but the product is $10²⁰$, beyond 64 bits.' },
        { text: 'The second form is mathematically wrong.', correct: false, why: 'With unbounded integers both are equal.' },
        { text: 'The first form avoids computing the gcd.', correct: false, why: 'Both compute it once.' },
        { text: 'Integer division would round in the second form.', correct: false, why: 'Both divisions are exact: the gcd divides $a$, so it also divides $ab$.' },
      ] },
    ],
    conceptual: [
      { id: 'con-euclid', question: 'Prove that Euclid\'s algorithm is correct and takes logarithmically many steps.',
        modelAnswer: [{ t: 'p', text: 'Let $r = a mod b = a − bq$. Any $d$ dividing $a$ and $b$ divides $r$, and any $d$ dividing $b$ and $r$ divides $a = bq + r$. So $(a, b)$ and $(b, r)$ have the same common divisors and the same gcd: that is the loop invariant. Since $0 ≤ r < b$, the second number strictly decreases, so the loop ends with $(g, 0)$ and returns $g$. For the bound, $a mod b < a/2$ whenever $a ≥ b$: if $b ≤ a/2$ then $r < b ≤ a/2$, otherwise $r = a − b < a/2$. So the first number more than halves every two iterations, giving at most about $2 log₂ a$ iterations. Fibonacci pairs show the order is tight, because all their quotients are 1.' }],
        rubric: ['Both directions of the common-divisor argument.', 'Termination.', 'The two cases for $a mod b < a/2$.', 'Names the Fibonacci worst case.'] },
      { id: 'con-sieve', question: 'Explain why the sieve is correct, why it can stop at √n, and why its running time is far below n log n.',
        modelAnswer: [{ t: 'p', text: 'Primes are never crossed out, because only proper multiples are. A composite $c ≤ n$ has a smallest prime factor $p$ with $p² ≤ c ≤ n$, so it is crossed out when $p$ is processed, even if $p$ starts at $p²$. Primes above $√n$ have $p² > n$ and nothing to do. Prime $p$ crosses out at most $n/p$ numbers. Summed over all integers this would be the harmonic sum, $n ln n$, but only primes contribute, and the sum of $1/p$ over primes up to $n$ grows like $ln ln n$: between $2ᵏ$ and $2ᵏ⁺¹$ there are fewer than $2 · 2ᵏ/k$ primes, each contributing less than $1/2ᵏ$, so each block adds less than $2/k$, and there are $log₂ n$ blocks.' }],
        rubric: ['Primes survive; composites are caught by the smallest prime factor.', 'The $√n$ stop.', 'Total $n · Σ 1/p$, with a reason why it is $log log n$.'] },
      { id: 'con-lemma', question: 'State Euclid\'s lemma, prove it with Bézout\'s identity, and explain its role in unique factorization.',
        modelAnswer: [{ t: 'p', text: 'If a prime $p$ divides $ab$, it divides $a$ or $b$. Suppose $p$ does not divide $a$. Then $gcd(p, a) = 1$, so $px + ay = 1$ for some integers. Multiplying by $b$ gives $b = p(bx) + (ab)y$, and $p$ divides both terms. In unique factorization, given two factorizations of $n$, a prime of the first divides the product of the second, so by the lemma it divides one of its primes and equals it. Cancel and repeat. The lemma fails for composites: $6 | 4 · 3$.' }],
        rubric: ['Correct statement with $p$ prime.', 'Bézout multiplied by $b$.', 'Matching and cancelling primes.'] },
    ],
    codingExercises: [
      { id: 'ex-divisors', prompt: [{ t: 'p', text: 'Write `divisors(n)`: the sorted list of all positive divisors of $n ≥ 1$, in $O(√n)$ time plus the output.' }],
        starterCode: `def divisors(n):
    # your code here
    pass`,
        solution: `def divisors(n):
    small, large = [], []
    d = 1
    while d * d <= n:
        if n % d == 0:
            small.append(d)
            if d != n // d:           # do not count a square root twice
                large.append(n // d)
        d += 1
    return small + large[::-1]        # partners decrease as d increases`,
        tests: [
          { input: 'divisors(36)', expected: '[1, 2, 3, 4, 6, 9, 12, 18, 36]' },
          { input: 'divisors(1)', expected: '[1]' },
          { input: 'divisors(13)', expected: '[1, 13]' },
          { input: 'len(divisors(720720))', expected: '240' },
        ] },
      { id: 'ex-diophantine', prompt: [{ t: 'p', text: 'Write `solve(a, b, c)` for $a, b ≥ 1$ and any integer $c$: return a tuple `(x, y)` with $ax + by = c$, or `None` if there is none. To make the answer unique, return the solution with the smallest $x ≥ 0$.' }],
        starterCode: `def solve(a, b, c):
    # your code here
    pass`,
        solution: `def solve(a, b, c):
    r0, r1, x0, x1 = a, b, 1, 0
    while r1:
        q = r0 // r1
        r0, r1 = r1, r0 - q * r1
        x0, x1 = x1, x0 - q * x1
    g = r0
    if c % g:
        return None
    x = x0 * (c // g) % (b // g)      # x may move in steps of b/g
    return x, (c - a * x) // b`,
        tests: [
          { input: 'solve(240, 46, 2)', expected: '(14, -73)' },
          { input: 'solve(6, 10, 7)', expected: 'None' },
          { input: 'solve(3, 5, 4)', expected: '(3, -1)' },
          { input: 'solve(7, 7, 21)', expected: '(0, 3)' },
          { input: 'solve(4, 6, -2)', expected: '(1, -1)' },
        ] },
      { id: 'ex-prime-ranges', prompt: [{ t: 'p', text: 'Write `count_in_ranges(queries)`: for each `[l, r]` with $0 ≤ l ≤ r ≤ 10⁶$, return the number of primes in it, in $O(1)$ per query after one sieve.' }],
        starterCode: `def count_in_ranges(queries):
    # your code here
    pass`,
        solution: `from itertools import accumulate

def count_in_ranges(queries):
    n = max((r for _, r in queries), default=0)
    flags = bytearray([1]) * (n + 2)
    flags[0] = flags[1] = 0
    p = 2
    while p * p <= n:
        if flags[p]:
            flags[p * p :: p] = bytes(len(range(p * p, n + 2, p)))
        p += 1
    upto = list(accumulate(flags))    # upto[x] = number of primes <= x
    return [upto[r] - (upto[l - 1] if l else 0) for l, r in queries]`,
        tests: [
          { input: 'count_in_ranges([[1, 10], [10, 20], [14, 16]])', expected: '[4, 4, 0]' },
          { input: 'count_in_ranges([[0, 0], [0, 2], [2, 2]])', expected: '[0, 1, 1]' },
          { input: 'count_in_ranges([[0, 1000000]])', expected: '[78498]' },
          { input: 'count_in_ranges([])', expected: '[]' },
        ] },
    ],
    masteryChallenge: {
      id: 'gcd-and-primes/gcd-pair-queries', title: 'Sorted GCD pair queries', level: 'interview', patterns: ['math', 'prefix-sum', 'binary-search'],
      statement: [
        { t: 'p', text: 'Take the gcd of every pair $(nums[i], nums[j])$ with $i < j$ and sort these values in ascending order. For each index `k` in `queries`, return the value at position `k` (from 0) of that sorted list.' },
        { t: 'p', text: 'There can be about $5 × 10⁹$ pairs, so the list cannot be built.' },
      ],
      examples: [
        { input: 'nums = [2, 3, 4], queries = [0, 2, 2]', output: '[1, 2, 2]', explanation: 'The gcds are 1, 2, 1, sorted 1, 1, 2.' },
        { input: 'nums = [4, 4, 2, 1], queries = [5, 3, 1, 0]', output: '[4, 2, 1, 1]' },
      ],
      constraints: ['$2 ≤ n ≤ 10⁵$', '$1 ≤ nums[i] ≤ 5 × 10⁴$', '$1 ≤ |queries| ≤ 10⁵$', '$0 ≤ queries[i] < n(n − 1)/2$'],
      hints: [
        'The gcds are at most $5 × 10⁴$. It is enough to know, for each $g$, how many pairs have gcd exactly $g$.',
        'How many pairs have a gcd **divisible by** $g$? Both numbers must be multiples of $g$: count those.',
        'Go through $g$ from large to small, and subtract the pairs whose gcd is $2g, 3g, …$ from the pairs divisible by $g$.',
        'Prefix sums over $g$ turn "position $k$" into a binary search.',
      ],
      bruteForce: {
        idea: 'Build and sort the full list.',
        code: `from math import gcd

def gcd_values(nums, queries):
    n = len(nums)
    values = sorted(gcd(nums[i], nums[j]) for i in range(n) for j in range(i + 1, n))
    return [values[k] for k in queries]`,
        time: '$O(n² log M + n² log n)$', space: '$O(n²)$',
      },
      optimized: {
        idea: 'Count pairs by exact gcd with a harmonic loop over multiples, take prefix sums, and binary-search each query.',
        code: `from bisect import bisect_right
from itertools import accumulate

def gcd_values(nums, queries):
    top = max(nums)
    freq = [0] * (top + 1)
    for x in nums:
        freq[x] += 1
    exact = [0] * (top + 1)                       # exact[g] = pairs with gcd exactly g
    for g in range(top, 0, -1):
        m = sum(freq[g::g])                       # numbers divisible by g
        exact[g] = m * (m - 1) // 2 - sum(exact[2 * g :: g])
    upto = list(accumulate(exact))                # upto[g] = pairs with gcd <= g
    return [bisect_right(upto, k) for k in queries]`,
        time: '$O(n + M log M + q log M)$ for values up to $M$', space: '$O(M)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Exact counts.** A pair\'s gcd is a multiple of $g$ exactly when $g$ divides both numbers (every common divisor divides the gcd, because by Bézout the gcd is a combination of the two). So $m(m − 1)/2$ counts the pairs with gcd in ${g, 2g, 3g, …}$, where $m$ is the number of multiples of $g$ in `nums`. Subtracting the pairs with gcd exactly $2g, 3g, …$, already known because $g$ runs downwards, leaves those with gcd exactly $g$.' },
        { t: 'p', text: '**Queries.** Position $k$ holds the value $g$ exactly when at most $k$ pairs have a gcd below $g$ and more than $k$ have a gcd of at most $g$. So $g$ is the first index with `upto[g] > k`, which is `bisect_right(upto, k)`.' },
        { t: 'p', text: '**Cost.** For each $g$ the two slices have about $M/g$ elements, and $M/1 + M/2 + … + M/M$ is about $M ln M$: roughly $1.1 × 10⁶$ elements for $M = 5 × 10⁴$. It is the sieve\'s idea once more: loop over the multiples instead of searching for divisors.' },
      ],
      tests: [
        { input: 'gcd_values([2, 3, 4], [0, 2, 2])', expected: '[1, 2, 2]' },
        { input: 'gcd_values([4, 4, 2, 1], [5, 3, 1, 0])', expected: '[4, 2, 1, 1]' },
        { input: 'gcd_values([2, 2], [0, 0])', expected: '[2, 2]' },
        { input: 'gcd_values([6, 10, 15, 30], [0, 1, 2, 3, 4, 5])', expected: '[2, 3, 5, 6, 10, 15]' },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      '**Divisibility:** $d | a$ and $d | b$ imply $d | (ax + by)$. Everything divides 0, so $gcd(a, 0) = a$.',
      '**Euclid:** $gcd(a, b) = gcd(b, a mod b)$, because both pairs have the same common divisors. The first number more than halves every two steps: $O(log min(a, b))$, with Fibonacci pairs as the worst case. $lcm = a / gcd · b$ (divide first; fold for more than two numbers).',
      '**Bézout:** extended Euclid gives $ax + by = gcd(a, b)$. So $ax + by = c$ is solvable in integers exactly when $gcd(a, b) | c$. **Euclid\'s lemma:** a prime dividing $ab$ divides $a$ or $b$.',
      '**√n:** a composite $n$ has a divisor $d$ with $d² ≤ n$. Trial division tests primality or factorizes in $O(√n)$; loop while `d * d <= n` and keep the leftover prime.',
      '**Unique factorization:** $n = p₁^e₁ … pₖ^eₖ$. Number of divisors $Π (eᵢ + 1)$; sum of divisors $Π (1 + pᵢ + … + pᵢ^eᵢ)$; gcd takes minimum exponents, lcm maximum.',
      '**Sieve:** each prime $p ≤ √n$ crosses out $p², p² + p, …$. Time $O(n log log n)$, since $Σ 1/p$ over primes is $O(log log n)$. Use a `bytearray` with slice assignment.',
      '**Smallest-prime-factor table:** same cost as the sieve, then any $x ≤ n$ factorizes in $O(log x)$.',
      '**Multiples loop:** visiting all multiples of every $d ≤ n$ costs $O(n log n)$ (harmonic sum).',
      '[Advanced] Segmented sieve for a window near $10¹²$; Miller–Rabin for one number up to $10¹⁸$ (bases 2 to 37 are exact below $2⁶⁴$).',
    ],
    complexity: [
      { operation: 'gcd, extended gcd', worst: '$O(log min(a, b))$', space: '$O(1)$', why: 'Halving every two steps.' },
      { operation: 'trial division (prime? factorize)', worst: '$O(√n)$', space: '$O(1)$ / $O(log n)$', why: 'The smaller factor is at most $√n$.' },
      { operation: 'sieve, smallest-prime-factor table', worst: '$O(n log log n)$', space: '$O(n)$', why: '$n$ times the sum of $1/p$ over primes.' },
      { operation: 'factorize with the table', worst: '$O(log x)$', space: '$O(log x)$', why: 'Each step divides by at least 2.' },
    ],
    templates: [
      { id: 'tpl-gcd', title: 'gcd and extended gcd', code: `def gcd(a, b):
    while b:
        a, b = b, a % b
    return a

def ext_gcd(a, b):              # (g, x, y) with a*x + b*y == g
    r0, r1, x0, x1, y0, y1 = a, b, 1, 0, 0, 1
    while r1:
        q = r0 // r1
        r0, r1 = r1, r0 - q * r1
        x0, x1 = x1, x0 - q * x1
        y0, y1 = y1, y0 - q * y1
    return r0, x0, y0` },
      { id: 'tpl-trial', title: 'Factorize one number', code: `def factorize(n):
    factors, d = {}, 2
    while d * d <= n:
        while n % d == 0:
            factors[d] = factors.get(d, 0) + 1
            n //= d
        d += 1
    if n > 1:
        factors[n] = 1
    return factors` },
      { id: 'tpl-sieve', title: 'Sieve (n ≥ 1)', code: `flags = bytearray([1]) * (n + 1)
flags[0] = flags[1] = 0
p = 2
while p * p <= n:
    if flags[p]:
        flags[p * p :: p] = bytes(len(range(p * p, n + 1, p)))
    p += 1` },
    ],
  },

  flashcards: [
    { id: 'fc-euclid', front: 'Why is $gcd(a, b) = gcd(b, a mod b)$?', back: 'With $r = a − bq$, a number divides $a$ and $b$ exactly when it divides $b$ and $r$: the common divisors are the same.' },
    { id: 'fc-steps', front: 'Euclid: number of steps and worst case?', back: '$O(log min(a, b))$. Consecutive Fibonacci numbers, because every quotient is 1.' },
    { id: 'fc-zero', front: '$gcd(a, 0)$? $gcd(0, 0)$?', back: '$a$, since everything divides 0. $0$ by convention.' },
    { id: 'fc-lcm', front: 'lcm from gcd, safely?', back: '`a // gcd(a, b) * b`: divide first. For three or more numbers, fold pairwise.' },
    { id: 'fc-bezout', front: 'When does $ax + by = c$ have integer solutions?', back: 'Exactly when $gcd(a, b)$ divides $c$. Extended Euclid finds one.' },
    { id: 'fc-lemma', front: 'Euclid\'s lemma?', back: 'If a prime $p$ divides $ab$, then $p | a$ or $p | b$. Proof: multiply $px + ay = 1$ by $b$.' },
    { id: 'fc-sqrt', front: 'Why is trial division up to $√n$ enough?', back: 'If $n = ab$ with $a ≤ b$, then $a² ≤ n$. So a composite has a divisor at most $√n$.' },
    { id: 'fc-p2', front: 'Why does the sieve start at $p²$?', back: 'A multiple $mp$ with $m < p$ has a smaller prime factor and is already crossed out.' },
    { id: 'fc-sieve-cost', front: 'Sieve complexity, and why?', back: '$O(n log log n)$: $n · Σ 1/p$ over the primes up to $n$. Memory $O(n)$.' },
    { id: 'fc-spf', front: 'How do you factorize many numbers up to $10⁶$?', back: 'Smallest-prime-factor sieve, then divide by `spf[x]` until 1: $O(log x)$ each.' },
    { id: 'fc-divcount', front: 'Number of divisors of $p₁^e₁ … pₖ^eₖ$?', back: '$(e₁ + 1) … (eₖ + 1)$. It is odd exactly for perfect squares.' },
    { id: 'fc-harmonic', front: 'Cost of looping over all multiples of every $d ≤ n$?', back: '$n/1 + n/2 + … + n/n = O(n log n)$.' },
  ],
};
