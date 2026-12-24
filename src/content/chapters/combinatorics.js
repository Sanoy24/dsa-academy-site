// Chapter 83 · Combinatorics for Counting Problems. Data only (schema v1).
// Chapter 4 (math-foundations) counted pairs, subsets and orderings; chapter 48 (backtracking)
// listed permutations and combinations and quoted Catalan numbers; chapter 65 computed C(n, k) as a
// DP; chapter 82 (modular-arithmetic) proved Fermat and inverses, and left the formula for φ(m) to
// this chapter. Here: sum/product/division rules and overcounting, binomials and Pascal, C(n, k)
// mod p by factorial tables, stars and bars, inclusion–exclusion with proof (φ, bounded sums),
// pigeonhole, derangements, Catalan numbers by reflection, and [Advanced] Lucas's theorem.
// Catalan numbers are written Cat(n) so they cannot be confused with C(n, k).

const A = (values, highlight = [], pointers = {}) => ({ kind: 'array', values, highlight, pointers });
const G = (cells, highlight = []) => ({ kind: 'grid', cells, highlight });
const binom = (n, k) => { let r = 1; for (let i = 0; i < k; i++) r = (r * (n - i)) / (i + 1); return r; };
const PASCAL = (rows, highlight = []) => G(Array.from({ length: rows }, (_, n) => Array.from({ length: rows }, (_, k) => (k <= n ? binom(n, k) : ''))), highlight);

export default {
  schemaVersion: 1,
  id: 'combinatorics',

  // A — objectives
  objectives: [
    'Count with the **sum, product and division rules**, and detect overcounting by asking how many times each object is produced.',
    'Derive permutations, combinations and multiset arrangements, and prove **Pascal\'s identity**.',
    'Compute $C(n, k)$ modulo a prime with factorials and inverse factorials in $O(1)$ per query, and know when another method is better.',
    'Apply **stars and bars** to "distribute identical items" problems, with lower and upper limits.',
    'State, prove and use **inclusion–exclusion**, including for Euler\'s $φ$ and for derangements.',
    'Recognize **Catalan numbers**, prove their formula by reflection, and use the **pigeonhole principle** to prove that something must exist.',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'modular-arithmetic': 'You need reduction after every step, the modular inverse, and Fermat\'s $a⁻¹ ≡ a^(p − 2)$ for a prime $p$ not dividing $a$. Division of counts modulo $p$ is done with inverses.',
    'backtracking': 'You need to have seen subsets, permutations and combinations being **listed**. This chapter counts them without listing. The recursion trees there are the product rule in action.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'A robot stands in the corner of a grid and walks to the opposite corner, 10 steps right and 10 steps down in some order. How many routes are there? You could write a search and wait while it lists them. Or you could notice that a route is a sequence of 20 steps, fixed completely by **which 10 of the 20** go right. So the answer is the number of ways to choose 10 things out of 20: 184,756. No search, no table, one formula.' },
    { t: 'p', text: 'That is the move this chapter teaches: describe the objects by a sequence of independent choices, and count the choices. Interview problems signal it with "how many ways" plus a constraint so large that not even a DP is fast enough, usually together with "modulo $10⁹ + 7$".' },
    { t: 'p', text: 'Counting has one characteristic danger. A wrong program usually crashes or fails a test, while a wrong count looks just as convincing as a right one. The most frequent error is counting some objects **more than once**. So every formula below comes with an argument for why each object is counted exactly once, and you should check every formula of your own on a tiny case by brute force.' },
    { t: 'predict', prompt: 'Five friends each shake hands once with every other friend. How many handshakes are there?', accept: ['10'], numeric: true, placeholder: 'a number', explain: '**10**. Each of 5 people shakes 4 hands, which makes 20, but every handshake was counted by **both** participants. So divide by 2. This is $C(5, 2)$, and "count with repetition, then divide by the repetition" is the division rule.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'rules', title: 'Three rules: sum, product, division', label: 'essential',
      blocks: [
        { t: 'list', items: [
          '**Sum rule.** If the objects split into cases that do **not overlap**, add the counts of the cases. Overlap needs inclusion–exclusion (below).',
          '**Product rule.** If an object is built by a sequence of choices, with $a$ options for the first, then $b$ options for the second **whatever the first was**, and so on, there are $a · b · …$ objects, provided different choice sequences give different objects.',
          '**Division rule.** If a procedure produces every object exactly $d$ times, divide its count by $d$.',
          '**Complement.** Count everything and subtract what you do not want. This is often the way to handle "at least one".',
        ] },
        { t: 'figure', diagram: { kind: 'tree', root: 'r', nodes: [
          { id: 'r', label: '·', children: ['a', 'b', 'c'] },
          { id: 'a', label: '1', children: ['a2', 'a3'] }, { id: 'b', label: '2', children: ['b1', 'b3'] }, { id: 'c', label: '3', children: ['c1', 'c2'] },
          { id: 'a2', label: '2' }, { id: 'a3', label: '3' }, { id: 'b1', label: '1' }, { id: 'b3', label: '3' }, { id: 'c1', label: '1' }, { id: 'c2', label: '2' },
        ] }, caption: 'Two-digit numbers with different digits from {1, 2, 3}: three choices, then two whatever came first. The options differ (after 1 they are 2 and 3, after 2 they are 1 and 3), but their **number** does not, and that is all the product rule needs.' },
        { t: 'callout', tone: 'counterexample', title: 'Overcounting that looks reasonable', blocks: [
          { t: 'p', text: 'Choose a committee of 3 from 4 women and 3 men, with at least one man. Tempting: pick a man (3 ways), then any 2 of the remaining 6 people (15 ways), total 45. But there are only $C(7, 3) = 35$ committees in all! The committee {Ali, Ben, Eve} was built twice: with Ali as "the man" and Ben among the others, and the other way round. Committees with three men are built three times, so not even a division repairs it.' },
          { t: 'p', text: 'Use the complement: all committees minus those without men, $35 − C(4, 3) = 31$. **Test for any product count:** given a finished object, can you tell which choice was made at each step? If not, you are overcounting.' },
        ] },
      ],
    },
    {
      id: 'binomials', title: 'Permutations, combinations and Pascal\'s triangle', label: 'essential',
      blocks: [
        { t: 'p', text: '**Ordered, without repetition.** The first of $k$ positions has $n$ options, the next $n − 1$, and so on: $P(n, k) = n(n − 1) … (n − k + 1) = n!/(n − k)!$. With $k = n$ this is $n!$, and $0! = 1$, as there is exactly one way to arrange nothing.' },
        { t: 'p', text: '**Unordered, without repetition.** Each set of $k$ elements appears $k!$ times among the ordered selections, once per order. The division rule gives' },
        { t: 'formula', text: 'C(n, k) = n! / (k! · (n − k)!)     for 0 ≤ k ≤ n,   and 0 otherwise', caption: 'Read "n choose k", the binomial coefficient. Taking 0 outside the range keeps later formulas free of special cases.' },
        { t: 'table', head: ['choose $k$ from $n$', 'order matters', 'order does not matter'], rows: [
          ['without repetition', '$n!/(n − k)!$', '$C(n, k)$'],
          ['with repetition', '$nᵏ$', '$C(n + k − 1, k)$ (stars and bars)'],
        ], caption: 'Ask two questions of any selection problem: does order matter, and may an item be chosen again?' },
        { t: 'p', text: '**Arrangements with equal items.** The letters of `MISSISSIPPI` (4 I, 4 S, 2 P, 1 M) can be permuted in $11!$ ways if we label equal letters. Each visible word arises $4! · 4! · 2!$ times, so there are $11!/(4! · 4! · 2!) = 34,650$ words. In general it is $n!/(c₁! · c₂! · …)$ for multiplicities $cᵢ$, the **multinomial coefficient**.' },
        { t: 'h', text: 'Identities, each proved by counting one thing in two ways' },
        { t: 'list', items: [
          '**Symmetry:** $C(n, k) = C(n, n − k)$. Choosing who comes is choosing who stays.',
          '**Row sum:** $C(n, 0) + C(n, 1) + … + C(n, n) = 2ⁿ$. Both sides count all subsets: by size, or by one yes/no decision per element.',
          '**Pascal\'s identity:** $C(n, k) = C(n − 1, k − 1) + C(n − 1, k)$ for $1 ≤ k ≤ n$. Look at one fixed element: the $k$-sets containing it need $k − 1$ more from the other $n − 1$, those without it need $k$. The two cases do not overlap and cover everything.',
          '**Binomial theorem:** $(x + y)ⁿ = Σ C(n, k) · xᵏ · yⁿ⁻ᵏ$. Expanding $n$ brackets, a term $xᵏyⁿ⁻ᵏ$ arises for every choice of the $k$ brackets that supply $x$. With $x = −1$, $y = 1$ and $n ≥ 1$ it says $C(n, 0) − C(n, 1) + C(n, 2) − … = 0$, which we need shortly.',
        ] },
        { t: 'figure', diagram: PASCAL(7, [[4, 1], [4, 2], [5, 2]]), caption: 'Pascal\'s triangle, row $n$, column $k$, both from 0. Highlighted: $C(5, 2) = C(4, 1) + C(4, 2) = 4 + 6 = 10$.' },
      ],
    },
    {
      id: 'ncr-mod', title: 'Computing C(n, k), exactly and modulo a prime', label: 'essential',
      blocks: [
        { t: 'p', text: 'Binomials get large quickly: $C(1000, 500)$ has 300 digits. Which method fits depends on how many you need and whether there is a modulus.' },
        { t: 'p', text: '**One exact value: multiply and divide alternately.** Start with 1 and for $i = 0, 1, …, k − 1$ do `result = result * (n - i) // (i + 1)`. After step $i$ the result is $C(n, i + 1)$, an integer, so every division is exact. Replace $k$ by $min(k, n − k)$ first. Python\'s `math.comb` does this faster. Do **not** reduce modulo $M$ inside this loop: the `//` would then divide a residue, which is meaningless.' },
        { t: 'p', text: '**Pascal\'s triangle.** Only additions, so it works for **every** modulus, prime or not. It costs $O(n²)$ time and memory for all values up to row $n$ (0.87 s for $n = 2000$ in Python, about 2 million cells).' },
        { t: 'p', text: '**Factorial tables, for a prime $p > n$.** Precompute `fact[i]` $= i! mod p$ and `inv_fact[i]` $= (i!)⁻¹ mod p$. Then' },
        { t: 'formula', text: 'C(n, k) ≡ fact[n] · inv_fact[k] · inv_fact[n − k]   (mod p)' },
        { t: 'p', text: 'A single inverse is enough for the whole table. Compute `inv_fact[N]` by Fermat, then go **down** with $(i − 1)!⁻¹ = i!⁻¹ · i$, because $i! = (i − 1)! · i$ (listing 2). Measured for $N = 10⁶$ and $p = 10⁹ + 7$: tables in 0.32 s, then 100,000 queries in 0.02 s. By comparison, `math.comb(10**5, 5 * 10**4) % p` took 0.22 s for **one** value, since it builds a number of 99,992 bits first.' },
        { t: 'callout', tone: 'warning', title: 'The condition n < p', blocks: [
          { t: 'p', text: 'If $n ≥ p$, then $n!$ contains the factor $p$, so `fact[n]` is 0, and the inverse of a factorial that is 0 does not exist. With $p = 10⁹ + 7$ and tables of size $10⁶$ this never happens. For small primes such as 7 or 13, use Lucas\'s theorem (last section) or Pascal\'s triangle.' },
        ] },
        { t: 'table', head: ['situation', 'method', 'cost'], rows: [
          ['a few exact values', '`math.comb`, or multiply/divide', '$O(k)$ big-integer steps'],
          ['$n ≤$ about 2000, any modulus', 'Pascal\'s triangle', '$O(n²)$ once'],
          ['many queries, $n$ up to about $10⁶$–$10⁷$, prime $p > n$', 'factorial tables', '$O(n + log p)$ once, $O(1)$ each'],
          ['huge $n$, small $k$, prime $p > k$', '$n(n − 1) … (n − k + 1)$ times `inv_fact[k]`', '$O(k + log p)$'],
          ['$n ≥ p$, small prime $p$', 'Lucas [Advanced]', '$O(p)$ once, $O(log n)$ each (base $p$)'],
        ] },
      ],
    },
    {
      id: 'stars-bars', title: 'Stars and bars: distributing identical items', label: 'essential',
      blocks: [
        { t: 'p', text: 'How many ways are there to give 5 identical sweets to 3 children, if a child may get none? In other words: how many solutions has $x₁ + x₂ + x₃ = 5$ in integers $xᵢ ≥ 0$?' },
        { t: 'figure', diagram: A(['★', '★', '|', '|', '★', '★', '★'], [2, 3]), caption: 'The distribution (2, 0, 3): stars are sweets, bars are borders between children. Two neighbouring bars mean that the middle child gets nothing.' },
        { t: 'callout', tone: 'proof', title: 'n items, k boxes: C(n + k − 1, k − 1)', blocks: [
          { t: 'p', text: 'Write the solution as $x₁$ stars, a bar, $x₂$ stars, a bar, …, $xₖ$ stars. This is a row of $n + k − 1$ symbols containing exactly $k − 1$ bars. Conversely, every row with $n$ stars and $k − 1$ bars gives one solution: read off the group sizes. So solutions and rows correspond one to one, and a row is fixed by the positions of its bars. ∎ For the sweets: $C(7, 2) = 21$.' },
        ] },
        { t: 'p', text: '**Lower limits.** If everyone must get at least 1, hand out one each first and distribute the remaining $n − k$ freely: $C(n − 1, k − 1)$. In general, with $xᵢ ≥ aᵢ$, substitute $yᵢ = xᵢ − aᵢ ≥ 0$ and reduce $n$ by the sum of the $aᵢ$.' },
        { t: 'p', text: '**At most $n$ in total** ($x₁ + … + xₖ ≤ n$): add one extra box for the unused items and get $C(n + k, k)$.' },
        { t: 'p', text: '**Upper limits** ($xᵢ ≤ L$) cannot be substituted away. They are the standard use of inclusion–exclusion, next.' },
        { t: 'callout', tone: 'warning', title: 'Identical or distinct?', blocks: [
          { t: 'p', text: 'Stars and bars needs **identical** items and **distinct** boxes. With 5 *different* books for 3 children, each book chooses its child, giving $3⁵ = 243$ ways. The word "identical", or only the amounts being mentioned, is the signal.' },
        ] },
      ],
    },
    {
      id: 'inclusion-exclusion', title: 'Inclusion–exclusion', label: 'essential',
      blocks: [
        { t: 'p', text: 'How many numbers from 1 to 100 are divisible by 2 or by 3? There are 50 multiples of 2 and 33 multiples of 3, but adding them counts the 16 multiples of 6 twice. So $50 + 33 − 16 = 67$. For three sets, subtracting the pairwise overlaps removes the triple overlap once too often, and you add it back. The pattern continues:' },
        { t: 'formula', text: '|A₁ ∪ … ∪ Aₙ|  =  Σ |Aᵢ|  −  Σ |Aᵢ ∩ Aⱼ|  +  Σ |Aᵢ ∩ Aⱼ ∩ Aₖ|  −  …', caption: 'One term for every non-empty choice of sets: plus for an odd number of sets, minus for an even number.' },
        { t: 'callout', tone: 'proof', title: 'Proof: every element is counted exactly once', blocks: [
          { t: 'p', text: 'Take an element that lies in exactly $t ≥ 1$ of the sets. An intersection of $j$ sets contains it exactly when all $j$ are among those $t$, so it is counted in $C(t, j)$ of the terms with $j$ sets. Its total contribution is $C(t, 1) − C(t, 2) + C(t, 3) − …$. By the binomial theorem, $C(t, 0) − C(t, 1) + C(t, 2) − … = 0$, so the contribution equals $C(t, 0) = 1$. An element in none of the sets contributes 0 everywhere. ∎' },
        ] },
        { t: 'p', text: 'It is most useful in the complementary form. Let $Aᵢ$ be the objects that violate condition $i$. The number of objects violating **none** is' },
        { t: 'formula', text: 'Σ over all sets S of conditions   (−1)^|S| · (objects violating at least every condition in S)', caption: 'The empty set S contributes the total number of objects.' },
        { t: 'p', text: 'It helps when "violating at least these" is easy to count while "violating exactly these" is not. There are $2ⁿ$ terms, fine for up to about 20 conditions. If all intersections of the same size have equal counts, the terms collapse to $n + 1$, each multiplied by $C(n, j)$.' },
        { t: 'h', text: 'Use 1: upper limits in stars and bars' },
        { t: 'p', text: 'Count the solutions of $x₁ + … + xₖ = n$ with $0 ≤ xᵢ ≤ L$. "Violating condition $i$" means $xᵢ ≥ L + 1$, a lower limit, and those can be substituted. If $j$ given variables violate, $n − j(L + 1)$ items remain. The answer is $Σ (−1)ʲ · C(k, j) · C(n − j(L + 1) + k − 1, k − 1)$ over all $j$ with $j(L + 1) ≤ n$ (listing 3).' },
        { t: 'h', text: 'Use 2: Euler\'s φ' },
        { t: 'p', text: '[Modular Arithmetic](#modular-arithmetic) promised a proof of $φ(m) = m · Π (1 − 1/p)$. A number in $1 … m$ is coprime to $m$ when no prime factor $p₁, …, pₜ$ of $m$ divides it. For a set $S$ of these primes with product $d$, there are exactly $m/d$ multiples of $d$ up to $m$, because $d | m$. So $φ(m) = Σ (−1)^|S| · m/d$. Expanding the product $m(1 − 1/p₁)(1 − 1/p₂) …$ gives the same terms: each bracket contributes either 1 or $−1/pᵢ$. ∎ For $m = 12$: $12 − 6 − 4 + 2 = 4$.' },
      ],
    },
    {
      id: 'pigeonhole', title: 'The pigeonhole principle', label: 'essential',
      blocks: [
        { t: 'p', text: '**If $n + 1$ objects are put into $n$ boxes, some box holds at least two.** Otherwise there would be at most $n$ objects. More generally, $N$ objects in $k$ boxes force a box with at least $⌈N/k⌉$. It counts nothing, but it proves that something **exists**, which is often the key step of an algorithm. The skill lies in choosing the boxes.' },
        { t: 'callout', tone: 'proof', title: 'A block with a sum divisible by n', blocks: [
          { t: 'p', text: '**Claim:** every list of $n$ integers has a non-empty contiguous block whose sum is divisible by $n$. Take the $n + 1$ prefix sums $X[0], …, X[n]$ (objects) and their remainders mod $n$ (boxes). Two prefixes, $X[i]$ and $X[j]$ with $i < j$, share a remainder. So the block `a[i..j-1]`, with sum $X[j] − X[i]$, is divisible by $n$. ∎' },
        ] },
        { t: 'p', text: 'You have already used it: a sequence $x → f(x)$ on a finite set must repeat ([Fast and Slow Pointers](#fast-slow-pointers)); a list of $n + 1$ numbers from $1 … n$ contains a duplicate; the remainders of repunits must return ([Modular Arithmetic](#modular-arithmetic)); and a hash function with more keys than buckets must have collisions ([Inside a Hash Table](#hashing-internals)).' },
        { t: 'p', text: 'Do not confuse it with likelihood. A **guaranteed** shared birthday takes 367 people (366 possible days). But with 23 people the probability already exceeds one half (0.507, for 365 equally likely days), because there are $C(23, 2) = 253$ pairs. That "birthday paradox" is why hash collisions appear long before a table is full.' },
      ],
    },
    {
      id: 'derangements', title: 'Derangements', label: 'essential',
      blocks: [
        { t: 'p', text: '$n$ people put their hats in a box and each draws one at random. In how many ways does **nobody** get their own hat? Such a permutation without fixed points is called a **derangement**; the number is written $D(n)$.' },
        { t: 'callout', tone: 'proof', title: 'Formula by inclusion–exclusion', blocks: [
          { t: 'p', text: 'Condition $i$ is violated if person $i$ gets their own hat. If $j$ given people get their own hats, the others can be permuted freely: $(n − j)!$ ways. There are $C(n, j)$ such groups, and $C(n, j) · (n − j)! = n!/j!$. So' },
          { t: 'formula', text: 'D(n) = n! · (1 − 1/1! + 1/2! − 1/3! + … ± 1/n!)' },
          { t: 'p', text: 'The bracket is the beginning of the series for $1/e ≈ 0.3679$. So the chance that nobody gets their own hat is about 37%, almost independent of $n$. ∎' },
        ] },
        { t: 'callout', tone: 'proof', title: 'Recurrence: D(n) = (n − 1) · (D(n − 1) + D(n − 2))', blocks: [
          { t: 'p', text: 'Person 1 gets the hat of some person $i ≠ 1$: $n − 1$ options. **Case A:** person $i$ gets hat 1. The other $n − 2$ people derange among themselves: $D(n − 2)$. **Case B:** person $i$ does not get hat 1. Then everyone except person 1 still has exactly one forbidden hat among the $n − 1$ remaining: their own, or for person $i$ hat 1. That is a derangement of $n − 1$: $D(n − 1)$. ∎ With $D(0) = 1$ and $D(1) = 0$ the sequence is 1, 0, 1, 2, 9, 44, 265, 1854, …' },
        ] },
        { t: 'p', text: 'The recurrence needs no division and works for every modulus. **Exactly $k$ fixed points:** choose them and derange the rest, $C(n, k) · D(n − k)$.' },
      ],
    },
    {
      id: 'catalan', title: 'Catalan numbers and the reflection trick', label: 'essential',
      blocks: [
        { t: 'p', text: 'How many correct bracket strings are there with $n$ pairs? For $n = 3$ there are 5: `((()))`, `(()())`, `(())()`, `()(())`, `()()()`. Read `(` as a step up and `)` as a step down. The string is correct exactly when the path starts and ends at height 0 and **never goes below 0**.' },
        { t: 'callout', tone: 'proof', title: 'Cat(n) = C(2n, n) − C(2n, n + 1) = C(2n, n) / (n + 1)', blocks: [
          { t: 'p', text: '**All paths** with $n$ ups and $n$ downs: $C(2n, n)$. Subtract the **bad** ones, which reach height $−1$ at some point.' },
          { t: 'p', text: '**Reflect.** Take a bad path and the first moment it touches $−1$. After that moment swap every up with down. Before the swap the rest led from $−1$ to 0, a net $+1$; now it has net $−1$, so the new path ends at $−2$ and has $n − 1$ ups and $n + 1$ downs.' },
          { t: 'p', text: '**This is a one-to-one correspondence** between the bad paths and **all** paths ending at $−2$. Any path from 0 to $−2$ must touch $−1$, as it moves in steps of 1. Swapping after its first touch gives back a bad path, and swapping twice changes nothing. So there are $C(2n, n + 1)$ bad paths.' },
          { t: 'p', text: '**Simplify:** $C(2n, n + 1) = C(2n, n) · n/(n + 1)$, so the difference is $C(2n, n) · (1 − n/(n + 1)) = C(2n, n)/(n + 1)$. ∎' },
        ] },
        { t: 'figure', diagram: A([0, 1, 0, -1, 0, 1, 0], [3], { hit: 3 }), caption: 'Heights of the bad string `())(()`, which first touches $−1$ after three symbols. Swapping the remaining `(()` gives `))(`, and the path continues $−2, −3, −2$. It ends at $−2$, as the proof says.' },
        { t: 'p', text: '**Recurrence.** In a non-empty correct string the first `(` closes somewhere: the string is `(` $X$ `)` $Y$ with $X$ and $Y$ correct. If $X$ has $i$ pairs, $Y$ has $n − 1 − i$. So $Cat(n) = Σ Cat(i) · Cat(n − 1 − i)$ over $i = 0 … n − 1$, with $Cat(0) = 1$. The sequence is 1, 1, 2, 5, 14, 42, 132, 429, 1430, …, growing like $4ⁿ/n^1.5$.' },
        { t: 'p', text: 'Whenever a structure splits into "one piece inside, the rest after", the same recurrence appears, and so do the same numbers:' },
        { t: 'list', items: [
          'binary trees with $n$ nodes, hence binary search trees on the keys $1 … n$ (left subtree, right subtree);',
          'ways to parenthesize a product of $n + 1$ factors ([Interval DP](#interval-dp) optimizes over exactly these);',
          'triangulations of a convex polygon with $n + 2$ sides;',
          'orders in which $n$ items can leave a stack if they enter as $1, 2, …, n$;',
          'grid paths from corner to corner of an $n × n$ square that never cross the diagonal.',
        ] },
      ],
    },
    {
      id: 'lucas', title: 'Lucas\'s theorem', label: 'advanced',
      blocks: [
        { t: 'p', text: 'For a small prime $p ≤ n$ the factorial tables break down. **Lucas\'s theorem** computes $C(n, k) mod p$ from the base-$p$ digits $nᵢ$ and $kᵢ$ of $n$ and $k$:' },
        { t: 'formula', text: 'C(n, k)  ≡  C(n₀, k₀) · C(n₁, k₁) · C(n₂, k₂) · …   (mod p)' },
        { t: 'callout', tone: 'proof', title: 'Proof with polynomials', blocks: [
          { t: 'p', text: 'For $0 < j < p$ the prime $p$ divides $C(p, j) = p!/(j!(p − j)!)$: it divides the numerator, but none of the factors in the denominator. So $(1 + x)ᵖ ≡ 1 + xᵖ (mod p)$. Applying this repeatedly, $(1 + x)^(pⁱ) ≡ 1 + x^(pⁱ)$.' },
          { t: 'p', text: 'Write $n = Σ nᵢpⁱ$. Then $(1 + x)ⁿ ≡ Π (1 + x^(pⁱ))^nᵢ$. Compare the coefficients of $xᵏ$. On the left it is $C(n, k)$. On the right, the $i$-th bracket contributes $x^(jᵢpⁱ)$ with coefficient $C(nᵢ, jᵢ)$, where $0 ≤ jᵢ ≤ nᵢ < p$. The exponents must add up to $k = Σ jᵢpⁱ$, and base-$p$ representations are unique, so $jᵢ = kᵢ$. Only one term remains, the product of the $C(nᵢ, kᵢ)$. ∎' },
        ] },
        { t: 'p', text: 'Example: $C(10, 3) = 120 ≡ 1 (mod 7)$. In base 7, $10 = 13₇$ and $3 = 03₇$, and $C(1, 0) · C(3, 3) = 1$ ✓. If some digit $kᵢ > nᵢ$, that factor is 0, and so is the whole product.' },
        { t: 'p', text: 'For $p = 2$ this gives a neat test: $C(n, k)$ is **odd exactly when every binary 1 of $k$ is also a 1 of $n$**, that is, `n & k == k`. With precomputed factorials below $p$ (listing 5), a query takes one step per digit, $O(log n)$ in base $p$.' },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { diagram: PASCAL(7), caption: 'Rows 0–6 of Pascal\'s triangle. Every entry is the sum of the one above and the one above-left. Row 6 adds up to 64. Static figures: no Stage 4 visualizer fits this chapter.' },
    { diagram: A(['★', '|', '★', '★', '★', '|', '★'], [1, 5]), caption: 'Stars and bars for $x₁ + x₂ + x₃ = 5$: this row means $(1, 3, 1)$. There are $C(7, 2) = 21$ ways to place the two bars.' },
    { diagram: A([0, 1, 2, 1, 2, 1, 0], [0, 6]), caption: 'Heights of the correct string `(()())`: never below 0, and back at 0. There are $Cat(3) = 5$ such paths among the $C(6, 3) = 20$ paths with three ups and three downs.' },
    { diagram: G([['n', 0, 1, 2, 3, 4, 5, 6], ['D(n)', 1, 0, 1, 2, 9, 44, 265], ['Cat(n)', 1, 1, 2, 5, 14, 42, 132]]), caption: 'Two sequences worth recognizing when your brute force prints them.' },
  ],

  // F — code
  code: [
    {
      id: 'exact', title: 'Exact binomials, and checking formulas by listing',
      code: `from itertools import combinations, permutations
from math import comb, factorial, perm

def choose(n, k):
    """Exact C(n, k), without huge factorials."""
    if k < 0 or k > n:
        return 0
    k = min(k, n - k)
    result = 1
    for i in range(k):
        result = result * (n - i) // (i + 1)    # now result == C(n, i + 1): exact
    return result

print(choose(20, 10), comb(20, 10), choose(3, 5))                    # 184756 184756 0
print(perm(5, 2), len(list(permutations(range(5), 2))))              # 20 20
print(comb(5, 2), len(list(combinations(range(5), 2))))              # 10 10
print(factorial(11) // (factorial(4) * factorial(4) * factorial(2)))   # 34650
print(len(set(permutations("AABB"))), factorial(4) // (2 * 2))       # 6 6`,
      walkthrough: [
        { lines: [6, 7], text: 'Out of range means 0 ways, not an error.' },
        { lines: [8, 8], text: 'Symmetry: at most $n/2$ iterations.' },
        { lines: [11, 11], text: 'Multiply **before** dividing. $C(n, i) · (n − i)/(i + 1) = C(n, i + 1)$ is an integer, so `//` loses nothing. `result // (i + 1) * (n - i)` would.' },
        { lines: [15, 18], text: 'The habit to copy: compare every formula with `itertools` on a small case.' },
      ],
      tests: [
        { input: 'choose(0, 0)', expected: '1' },
        { input: 'choose(5, -1)', expected: '0' },
        { input: 'all(choose(n, k) == comb(n, k) for n in range(40) for k in range(n + 3))', expected: 'True' },
      ],
    },
    {
      id: 'ncr-table', title: 'C(n, k) modulo a prime with factorial tables',
      code: `M = 10**9 + 7

def build_factorials(n, p=M):
    """fact[i] = i! and inv_fact[i] = 1/i! modulo the prime p, for 0 <= i <= n < p."""
    fact = [1] * (n + 1)
    for i in range(1, n + 1):
        fact[i] = fact[i - 1] * i % p
    inv_fact = [1] * (n + 1)
    inv_fact[n] = pow(fact[n], p - 2, p)          # the only exponentiation
    for i in range(n, 0, -1):
        inv_fact[i - 1] = inv_fact[i] * i % p     # 1/(i-1)! = i / i!
    return fact, inv_fact

FACT, INV_FACT = build_factorials(2000)

def ncr(n, k):
    if k < 0 or k > n:
        return 0
    return FACT[n] * INV_FACT[k] % M * INV_FACT[n - k] % M

print(ncr(5, 2), ncr(20, 10), ncr(3, 4))     # 10 184756 0
print(ncr(1000, 500))                        # 159835829`,
      walkthrough: [
        { lines: [5, 7], text: 'Factorials going up. None is 0 modulo $p$, since every factor is below the prime $p$.' },
        { lines: [9, 11], text: 'One inverse at the top, then back down with one multiplication each: $O(n + log p)$ instead of $O(n log p)$.' },
        { lines: [17, 18], text: 'This guard is essential in Python: `INV_FACT[n - k]` with a negative index would silently read from the end of the list.' },
        { lines: [19, 19], text: 'Reduce between the multiplications. Python would tolerate one large product, a 64-bit language would not.' },
      ],
      tests: [
        { input: 'ncr(0, 0)', expected: '1' },
        { input: 'ncr(2000, 1000) == __import__("math").comb(2000, 1000) % M', expected: 'True' },
        { input: 'sum(ncr(30, k) for k in range(31)) == 2**30 % M', expected: 'False' },
        { input: 'sum(ncr(30, k) for k in range(31)) % M == 2**30 % M', expected: 'True' },
      ],
    },
    {
      id: 'inclusion', title: 'Stars and bars with upper limits, and counting multiples',
      code: `from math import comb, lcm

def distribute(n, boxes, limit):
    """Solutions of x1 + ... + x_boxes = n with 0 <= xi <= limit (boxes >= 1)."""
    total = 0
    for j in range(boxes + 1):                    # j boxes are forced over the limit
        rest = n - j * (limit + 1)
        if rest < 0:
            break
        total += (-1) ** j * comb(boxes, j) * comb(rest + boxes - 1, boxes - 1)
    return total

def divisible_by_any(n, divisors):
    """How many x in 1..n are divisible by at least one of the divisors."""
    total = 0
    for mask in range(1, 1 << len(divisors)):
        common = lcm(*(d for i, d in enumerate(divisors) if mask >> i & 1))
        sign = 1 if mask.bit_count() % 2 else -1
        total += sign * (n // common)
    return total

print(distribute(5, 3, 5), distribute(5, 3, 2))     # 21 3
print(divisible_by_any(100, [2, 3]))                # 67
print(100 - divisible_by_any(100, [2, 3, 5]))       # 26`,
      walkthrough: [
        { lines: [6, 10], text: 'Terms with the same number $j$ of violated limits are equal, so there are only $boxes + 1$ of them, weighted by $C(boxes, j)$.' },
        { lines: [16, 19], text: 'Here the terms differ, so all non-empty subsets are visited as masks. The numbers divisible by all chosen divisors are the multiples of their **lcm**, not of their product.' },
        { lines: [22, 24], text: 'With limit 2, the three solutions are the arrangements of 2, 2, 1.' },
      ],
      tests: [
        { input: 'distribute(0, 4, 3)', expected: '1' },
        { input: 'distribute(10, 3, 3)', expected: '0' },
        { input: 'divisible_by_any(12, [4, 6])', expected: '4' },
        { input: 'divisible_by_any(10, [])', expected: '0' },
      ],
    },
    {
      id: 'special', title: 'Derangements and Catalan numbers',
      code: `from math import comb

def derangements(n):
    """[D(0), ..., D(n)] by D(i) = (i - 1) * (D(i - 1) + D(i - 2))."""
    d = [1, 0] + [0] * (n - 1)
    for i in range(2, n + 1):
        d[i] = (i - 1) * (d[i - 1] + d[i - 2])
    return d[: n + 1]

def catalan(n):
    return comb(2 * n, n) // (n + 1)

def catalans_by_recurrence(n):
    cat = [1] + [0] * n
    for size in range(1, n + 1):
        cat[size] = sum(cat[i] * cat[size - 1 - i] for i in range(size))
    return cat

print(derangements(7))                     # [1, 0, 1, 2, 9, 44, 265, 1854]
print([catalan(n) for n in range(9)])      # [1, 1, 2, 5, 14, 42, 132, 429, 1430]
print(catalans_by_recurrence(8))           # [1, 1, 2, 5, 14, 42, 132, 429, 1430]`,
      walkthrough: [
        { lines: [5, 8], text: 'The final slice handles $n = 0$. Only additions and multiplications, so you may reduce modulo anything after each step.' },
        { lines: [10, 11], text: 'Exact arithmetic. Modulo a prime use `ncr(2n, n) - ncr(2n, n + 1)`, which avoids the division altogether.' },
        { lines: [13, 17], text: 'The split `(X)Y`: $O(n²)$, but this form generalizes to problems with extra conditions.' },
      ],
      tests: [
        { input: 'derangements(0)', expected: '[1]' },
        { input: 'derangements(1)', expected: '[1, 0]' },
        { input: 'catalan(19)', expected: '1767263190' },
        { input: 'all(catalan(n) == comb(2 * n, n) - comb(2 * n, n + 1) for n in range(50))', expected: 'True' },
      ],
    },
    {
      id: 'lucas-code', title: '[Advanced] Lucas\'s theorem',
      code: `def lucas(n, k, p):
    """C(n, k) mod p for a (small) prime p and any n, k >= 0."""
    fact = [1] * p
    for i in range(1, p):
        fact[i] = fact[i - 1] * i % p
    result = 1
    while n or k:
        a, b = n % p, k % p                 # lowest base-p digits
        if b > a:
            return 0
        result = result * fact[a] * pow(fact[b] * fact[a - b], p - 2, p) % p
        n //= p
        k //= p
    return result

print(lucas(10, 3, 7), 120 % 7)                                 # 1 1
print(lucas(10**18, 10**17, 13))                                # 0
print(["".join(".#"[lucas(n, k, 2)] for k in range(n + 1)) for n in range(4)])   # ['#', '##', '#.#', '####']`,
      walkthrough: [
        { lines: [3, 5], text: 'Digits are below $p$, so factorials up to $(p − 1)!$ suffice, and none of them is 0 mod $p$.' },
        { lines: [9, 10], text: 'A digit of $k$ exceeding the digit of $n$ makes one factor, hence the product, 0. This also covers $k > n$.' },
        { lines: [11, 11], text: '$C(a, b)$ with Fermat\'s inverse. For $p = 2$ the exponent is 0 and the value 1, which is right: the only non-zero residue is its own inverse.' },
      ],
      tests: [
        { input: 'lucas(5, 6, 3)', expected: '0' },
        { input: 'all(lucas(n, k, p) == __import__("math").comb(n, k) % p for p in (2, 3, 5, 7) for n in range(60) for k in range(n + 2))', expected: 'True' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: '`choose(n, k)`, exact', best: '$O(1)$ for $k = 0$ or $n$', worst: '$Θ(min(k, n − k))$ multiplications', space: '$O(1)$ big numbers', why: 'One multiplication and one division per step, on numbers of up to $n$ bits (since $C(n, k) ≤ 2ⁿ$).' },
      { operation: 'Pascal\'s triangle to row $n$', worst: '$Θ(n²)$', space: '$Θ(n²)$, or $Θ(n)$ for one row', why: 'One addition for each of about $n²/2$ entries.' },
      { operation: 'factorial tables', worst: '$Θ(n + log p)$', space: '$Θ(n)$', why: 'Two passes with one multiplication per entry, and one exponentiation.' },
      { operation: '`ncr(n, k)` from the tables', worst: '$O(1)$', space: '$O(1)$', why: 'Two modular multiplications.' },
      { operation: 'inclusion–exclusion, general', worst: '$Θ(2ᵏ)$ terms for $k$ conditions', space: '$O(1)$', why: 'One term for every subset of the conditions.' },
      { operation: 'inclusion–exclusion, symmetric', worst: '$Θ(k)$ terms', space: '$O(1)$', why: 'All $C(k, j)$ terms with $j$ conditions are equal.' },
      { operation: 'derangements $D(0) … D(n)$', worst: '$Θ(n)$', space: '$O(n)$, or $O(1)$', why: 'The recurrence looks back two values.' },
      { operation: '$Cat(n)$: formula / recurrence', worst: '$O(1)$ with tables to $2n$ / $Θ(n²)$', space: '$O(1)$ / $Θ(n)$', why: 'Two binomials, against a sum of length $i$ for every $i ≤ n$.' },
      { operation: '[Advanced] `lucas(n, k, p)`', worst: '$O(p + log n)$', space: '$O(p)$', why: 'A factorial table below $p$, then one step per base-$p$ digit. Each step has one inverse of cost $O(log p)$, and digits times $log p$ is $O(log n + log p)$.' },
    ],
    notes: [
      { t: 'p', text: '**Theory against practice.** "Counting" rows treat a multiplication as $O(1)$, which holds modulo $p$ but not for exact values: `math.comb(10**5, 5 * 10**4)` works on numbers of about 100,000 bits and took 0.22 s, while a table lookup takes about 0.2 µs. If you need exact values and many of them, reuse neighbours, as listing 1 does along a row. If you need only one binomial, building tables of size $10⁶$ is a waste.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Poker hands: full house and two pairs', level: 'easy',
      problem: [{ t: 'p', text: 'From a deck of 52 cards (13 ranks, 4 suits), how many 5-card hands are a full house (three of one rank, two of another)? How many are exactly two pairs (two of one rank, two of another, one of a third)?' }],
      steps: [
        { text: '**Full house.** Rank of the triple: 13. Its suits: $C(4, 3) = 4$. Rank of the pair: 12. Its suits: $C(4, 2) = 6$. Product: $13 · 4 · 12 · 6 = 3744$.' },
        { text: 'Overcounting test: given a hand such as K K K 5 5, the triple is the kings and the pair the fives. Every choice can be read off, so each hand is counted once ✓.' },
        { text: '**Two pairs, first attempt.** First pair: $13 · 6$; second pair: $12 · 6$; last card: 44 (the 11 other ranks). Product: 247,104.' },
        { text: 'Test: given K K 5 5 2, which pair was "first"? It cannot be told: the hand is built twice. Divide by 2: 123,552.' },
        { text: 'Or avoid the order from the start: choose the **set** of two pair ranks, $C(13, 2) = 78$, so $78 · 6 · 6 · 44 = 123,552$ ✓.' },
      ],
      takeaway: 'In the full house the two ranks have different roles, so order matters. The two pairs have the same role, so it does not. Same shape, different count.',
    },
    {
      title: 'C(10, 3) modulo 13 with inverse factorials', level: 'medium',
      problem: [{ t: 'p', text: 'Compute $C(10, 3) mod 13$ from factorials mod 13 only, and check the result against the exact value.' }],
      steps: [
        { text: 'Factorials mod 13: $3! = 6$. $7! = 5040 = 387 · 13 + 9 ≡ 9$. $8! ≡ 72 ≡ 7$, $9! ≡ 63 ≡ 11$, $10! ≡ 110 ≡ 6$.', state: A([1, 1, 2, 6, 11, 3, 5, 9, 7, 11, 6], [3, 7, 10], { k: 3, 'n-k': 7, n: 10 }) },
        { text: 'Inverse of 6: $6 · 11 = 66 = 5 · 13 + 1$, so 11. Inverse of 9: $9 · 3 = 27 ≡ 1$, so 3.' },
        { text: '$6 · 11 · 3 = 198 = 15 · 13 + 3$. So $C(10, 3) ≡ 3 (mod 13)$.' },
        { text: 'Exactly: $C(10, 3) = 120 = 9 · 13 + 3$ ✓.' },
        { text: 'With modulus 7 the method fails: $10! ≡ 0$ and $7! ≡ 0$ has no inverse. Lucas: digits $13₇$ and $03₇$, $C(1, 0) · C(3, 3) = 1$, and $120 = 17 · 7 + 1$ ✓.' },
      ],
      takeaway: 'Residues of factorials replace numbers of any size, as long as the prime is larger than $n$.',
    },
    {
      title: 'Numbers up to 100 not divisible by 2, 3 or 5', level: 'medium',
      problem: [{ t: 'p', text: 'Count them with inclusion–exclusion, and follow the number 60 through the calculation.' }],
      steps: [
        { text: 'Single conditions: $⌊100/2⌋ + ⌊100/3⌋ + ⌊100/5⌋ = 50 + 33 + 20 = 103$. That is already more than 100: many numbers are counted twice.' },
        { text: 'Pairs: $⌊100/6⌋ + ⌊100/10⌋ + ⌊100/15⌋ = 16 + 10 + 6 = 32$. Triple: $⌊100/30⌋ = 3$.' },
        { text: 'Union: $103 − 32 + 3 = 74$. Not divisible by any: $100 − 74 = 26$.' },
        { text: '60 is divisible by 2, 3 and 5. It is counted 3 times in the first sum, subtracted 3 times in the second, and added once in the third: $3 − 3 + 1 = 1$ ✓. The number 10 has $2 − 1 = 1$ ✓.' },
        { text: 'Why not $100 · (1/2) · (2/3) · (4/5) = 26.67$, the formula for $φ$? 100 is not a multiple of 30, so the divisions leave remainders. The product form is exact only for multiples of $2 · 3 · 5$: up to 90 it gives 24 exactly.' },
      ],
      takeaway: 'Alternate the signs, use floors, and test one element with several properties: its contributions must add up to 1.',
    },
    {
      title: 'Reflection by hand for n = 3', level: 'hard',
      problem: [{ t: 'p', text: 'Of the 20 strings with three `(` and three `)`, how many are incorrect? Trace the bijection for `())(()`, and count.' }],
      steps: [
        { text: 'Heights of `())(()`: 0, 1, 0, −1, 0, 1, 0. The first touch of $−1$ is after the third symbol.', state: A([0, 1, 0, -1, 0, 1, 0], [3], { hit: 3 }) },
        { text: 'Keep the first three symbols `())` and swap the rest: `(()` becomes `))(`. The new string `())))(` has two `(` and four `)`, and ends at $−2$.', state: A([0, 1, 0, -1, -2, -3, -2], [3, 6], { hit: 3, end: 6 }) },
        { text: 'Back again: in `())))(` the first touch of $−1$ is still after the third symbol, because the first three symbols did not change. Swapping the rest restores the original.' },
        { text: 'So the bad strings are as many as the strings with two `(` and four `)`: $C(6, 2) = 15$. Correct strings: $20 − 15 = 5$ ✓, the five listed in section D. The formula gives $20/4 = 5$ ✓.' },
      ],
      takeaway: 'A bijection turns a condition on the whole path ("never below 0") into a condition on its end point, which a single binomial counts. The trick also solves "candidate A stays ahead during the whole count".',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Counting "at least one" by picking one first', blocks: [
      { t: 'p', text: '"Pick one required item, then fill up freely" counts an object once for **every** required item it contains. Use the complement, or split by the exact number of required items: $C(3, 1) · C(4, 2) + C(3, 2) · C(4, 1) + C(3, 3) = 18 + 12 + 1 = 31$, the same as for the committees in section D.' },
    ] },
    { kind: 'mistake', title: 'Reducing before an exact division', blocks: [
      { t: 'p', text: '`comb(2 * n, n) % M // (n + 1)` is not $Cat(n) mod M$. Divide the exact value first, use `pow(n + 1, -1, M)`, or subtract two binomials.' },
    ] },
    { kind: 'mistake', title: 'Missing the range check in ncr', blocks: [
      { t: 'p', text: 'With $k > n$, `INV_FACT[n - k]` has a negative index. Python reads an element from the end of the list and returns a plausible non-zero number. Return 0 for $k < 0$ or $k > n$ first.' },
    ] },
    { kind: 'misconception', title: '"C(n, k) mod p always works with factorials"', blocks: [
      { t: 'p', text: 'Only if $n < p$ and $p$ is prime. For $n ≥ p$ the table contains zeros and the formula always yields 0: $C(10, 3) mod 7$ is 1, but the tables give 0.' },
    ] },
    { kind: 'misconception', title: '"Stars and bars works for any distribution"', blocks: [
      { t: 'p', text: 'It needs identical items and distinguishable boxes. Distinct items into distinct boxes: $kⁿ$. If the boxes are identical as well, you are counting **partitions**, which have no simple formula and are computed by DP, like coin change.' },
    ] },
    { kind: 'edge-case', title: 'Zero and one', blocks: [
      { t: 'list', items: [
        '$0! = 1$, $C(n, 0) = 1$, $C(0, 0) = 1$: there is one way to do nothing.',
        '$D(0) = 1$ but $D(1) = 0$. $Cat(0) = 1$, the empty string.',
        'Stars and bars with zero boxes: 1 solution if $n = 0$, otherwise none. The formula has to be guarded.',
        'Tables for $Cat(n)$ or $C(n + k, k)$ need size $2n$ or $n + k$, not $n$.',
        'After subtracting residues, the final `% M` brings the value back into range (and in Java or Go, add $M$ first).',
      ] },
    ] },
    { kind: 'interview-pitfall', title: 'Presenting a formula without a check', blocks: [
      { t: 'p', text: 'State the bijection in one sentence ("a route is fixed by which steps go right"), then verify the smallest interesting case aloud: "for a 2 × 2 grid that gives $C(4, 2) = 6$, and I can list them". If you have a computer, print the brute force for $n = 1 … 6$ and compare. The sequences 1, 2, 5, 14, 42 and 1, 2, 9, 44 are worth recognizing.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'math', note: 'The chapter\'s pattern. Signals: "number of ways", $n$ beyond the reach of an $O(n²)$ DP, "modulo $10⁹ + 7$", and an answer that does not depend on the values, only on the counts.' },
    { pattern: 'backtracking', note: 'Counting instead of listing: if a problem asks only for the number of subsets or arrangements, look for a formula before enumerating ([Backtracking](#backtracking)). The enumeration is still the best test of the formula.' },
    { pattern: 'dp-2d', note: 'Grid-path DPs without obstacles are binomials, and Pascal\'s triangle is itself a 2D DP ([2D and Grid DP](#dp-2d)).' },
    { pattern: 'dp-tree', note: 'Interleaving independent subtrees multiplies by a binomial (practice problem 7).' },
    { pattern: 'bit-manipulation', note: 'General inclusion–exclusion visits all subsets of the conditions as masks, with the sign given by the popcount ([Bit Manipulation](#bit-manipulation)).' },
    { pattern: 'hash-counting', note: 'Arrangements with equal items depend only on the frequencies: count first, then apply the multinomial.' },
  ],

  // K — problems
  problems: [
    {
      id: 'combinatorics/unique-digits', title: 'Numbers with unique digits', level: 'beginner', patterns: ['math', 'backtracking'],
      statement: [{ t: 'p', text: 'Return how many integers $x$ with $0 ≤ x < 10ⁿ$ have no repeated digit in their decimal representation.' }],
      examples: [
        { input: 'n = 2', output: '91', explanation: 'All 100 numbers except 11, 22, …, 99.' },
        { input: 'n = 0', output: '1', explanation: 'Only 0.' },
      ],
      constraints: ['$0 ≤ n ≤ 8$'],
      hints: [
        'Split by the number of digits. These cases do not overlap.',
        'For a number with $d$ digits: how many options has the first digit? The second?',
        '9 for the first (not 0), then 9 (0 is allowed now, the first digit is not), then 8, 7, …',
      ],
      bruteForce: {
        idea: 'Test every number.',
        code: `def count_unique_digits(n):
    return sum(len(set(str(x))) == len(str(x)) for x in range(10 ** n))`,
        time: '$O(n · 10ⁿ)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Sum rule over lengths, product rule within a length.',
        code: `def count_unique_digits(n):
    total, ways = 1, 9              # x = 0; one-digit numbers 1..9
    for length in range(1, n + 1):
        total += ways               # numbers with exactly this many digits
        ways *= 10 - length         # options for one more digit
    return total`,
        time: '$O(n)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: 'A number with exactly $d ≥ 1$ digits (0 is counted separately) has 9 options for the leading digit. Position $i + 1$ must avoid the $i$ different digits already used, which leaves $10 − i$ options, however they were chosen. So the product rule applies, and the digits of a number reveal each choice, so nothing is counted twice. For $d > 10$ a factor is 0, which is right: eleven digits cannot all differ (pigeonhole).' },
      ],
      tests: [
        { input: 'count_unique_digits(2)', expected: '91' },
        { input: 'count_unique_digits(0)', expected: '1' },
        { input: 'count_unique_digits(1)', expected: '10' },
        { input: 'count_unique_digits(3)', expected: '739' },
        { input: 'count_unique_digits(4)', expected: '5275' },
      ],
    },
    {
      id: 'combinatorics/pascal-row', title: 'One row of Pascal\'s triangle', level: 'easy', patterns: ['math'],
      statement: [{ t: 'p', text: 'Return row $n$ (from 0) of Pascal\'s triangle, $[C(n, 0), …, C(n, n)]$, in $O(n)$ arithmetic operations and without `math.comb`.' }],
      examples: [
        { input: 'n = 4', output: '[1, 4, 6, 4, 1]' },
        { input: 'n = 0', output: '[1]' },
      ],
      constraints: ['$0 ≤ n ≤ 500$'],
      hints: [
        'Building all rows costs $O(n²)$.',
        'What is the ratio $C(n, k + 1) / C(n, k)$?',
        'Multiply by $n − k$ first, then divide by $k + 1$.',
      ],
      bruteForce: {
        idea: 'Build every row from the previous one.',
        code: `def pascal_row(n):
    row = [1]
    for _ in range(n):
        row = [a + b for a, b in zip([0] + row, row + [0])]
    return row`,
        time: '$O(n²)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Walk along the row with the ratio of neighbours.',
        code: `def pascal_row(n):
    row = [1]
    for k in range(n):
        row.append(row[-1] * (n - k) // (k + 1))
    return row`,
        time: '$O(n)$ arithmetic operations', space: '$O(n)$ output',
      },
      whyItWorks: [
        { t: 'p', text: 'From the factorial formula, $C(n, k + 1)/C(n, k) = (k! (n − k)!)/((k + 1)! (n − k − 1)!) = (n − k)/(k + 1)$. So `row[-1] * (n - k)` equals $(k + 1) · C(n, k + 1)$, a multiple of $k + 1$, and the integer division is exact. The brute force uses only additions. That makes it the version to use modulo a number that is not prime.' },
      ],
      tests: [
        { input: 'pascal_row(4)', expected: '[1, 4, 6, 4, 1]' },
        { input: 'pascal_row(0)', expected: '[1]' },
        { input: 'pascal_row(1)', expected: '[1, 1]' },
        { input: 'sum(pascal_row(100)) == 2**100', expected: 'True' },
      ],
    },
    {
      id: 'combinatorics/reach-position', title: 'Reach a position in exactly k steps', level: 'medium', patterns: ['math'],
      statement: [{ t: 'p', text: 'On the integer line you start at `start`. Each step moves 1 left or 1 right. Return the number of different step sequences of length exactly `k` that finish at `end`, modulo $10⁹ + 7$.' }],
      examples: [
        { input: 'start = 1, end = 2, k = 3', output: '3', explanation: 'RRL, RLR, LRR.' },
        { input: 'start = 2, end = 5, k = 10', output: '0', explanation: 'Parity: 10 steps change the position by an even amount.' },
      ],
      constraints: ['$1 ≤ start, end ≤ 1000$', '$1 ≤ k ≤ 10⁶$'],
      hints: [
        'Let $r$ be the number of steps to the right and $l$ to the left. Which two equations hold?',
        '$r + l = k$ and $r − l = end − start$. So $r$ is determined.',
        'A sequence is fixed by which $r$ of the $k$ steps go right.',
      ],
      bruteForce: {
        idea: 'A DP over positions, step by step.',
        code: `def ways_to_reach(start, end, k):
    M = 10**9 + 7
    ways = {start: 1}
    for _ in range(k):
        after = {}
        for x, w in ways.items():
            for y in (x - 1, x + 1):
                after[y] = (after.get(y, 0) + w) % M
        ways = after
    return ways.get(end, 0)`,
        time: '$O(k²)$', space: '$O(k)$',
      },
      optimized: {
        idea: 'One binomial, computed modulo a prime with a single inverse.',
        code: `def ways_to_reach(start, end, k):
    M = 10**9 + 7
    d = abs(end - start)
    if d > k or (k - d) % 2:
        return 0
    r = (k - d) // 2                    # steps away from the target: the smaller side
    top = bottom = 1
    for i in range(1, r + 1):           # C(k, r) = k(k-1)...(k-r+1) / r!
        top = top * (k - r + i) % M
        bottom = bottom * i % M
    return top * pow(bottom, M - 2, M) % M`,
        time: '$O(k + log M)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: 'By symmetry assume $end ≥ start$, and let $d$ be the distance. From $r + l = k$ and $r − l = d$ we get $l = (k − d)/2$. That is a non-negative integer exactly when $d ≤ k$ and $k − d$ is even; otherwise no sequence exists. If it is, **every** arrangement of $l$ left and $r$ right steps ends at the target, and different arrangements are different sequences. So there are $C(k, l)$ of them. The denominator $l!$ has only factors below the prime $M$, so it has an inverse.' },
      ],
      tests: [
        { input: 'ways_to_reach(1, 2, 3)', expected: '3' },
        { input: 'ways_to_reach(2, 5, 10)', expected: '0' },
        { input: 'ways_to_reach(5, 5, 2)', expected: '2' },
        { input: 'ways_to_reach(9, 1, 8)', expected: '1' },
        { input: 'ways_to_reach(1, 1, 200)', expected: '407336795' },
        { input: 'ways_to_reach(1, 9, 3)', expected: '0' },
      ],
    },
    {
      id: 'combinatorics/kth-permutation', title: 'k-th permutation', level: 'medium', patterns: ['math', 'backtracking'],
      statement: [{ t: 'p', text: 'List all permutations of the digits $1 … n$ in lexicographic order. Return the $k$-th one (counting from 1) as a string.' }],
      examples: [
        { input: 'n = 3, k = 3', output: '"213"', explanation: '123, 132, 213, …' },
        { input: 'n = 4, k = 9', output: '"2314"' },
      ],
      constraints: ['$1 ≤ n ≤ 9$', '$1 ≤ k ≤ n!$'],
      hints: [
        'How many permutations begin with 1? With 2?',
        'The permutations form blocks of $(n − 1)!$ by their first digit. In which block is index $k − 1$?',
        'Use quotient and remainder, remove the chosen digit, and repeat with the next smaller factorial.',
      ],
      bruteForce: {
        idea: 'Generate the permutations in order and take the $k$-th.',
        code: `from itertools import islice, permutations

def get_permutation(n, k):
    digits = "123456789"[:n]
    return "".join(next(islice(permutations(digits), k - 1, None)))`,
        time: '$O(n · k)$, up to $O(n · n!)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Skip whole blocks: each digit is the quotient by the next factorial.',
        code: `from math import factorial

def get_permutation(n, k):
    digits = list("123456789"[:n])
    k -= 1                                   # 0-based index
    out = []
    for remaining in range(n - 1, -1, -1):
        block = factorial(remaining)         # permutations per choice of this digit
        i, k = divmod(k, block)
        out.append(digits.pop(i))
    return "".join(out)`,
        time: '$O(n²)$ because of `pop`', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Invariant:** $k$ is the 0-based position of the answer among all arrangements of the remaining digits, in lexicographic order. These arrangements come in blocks with the same first digit, in increasing order of that digit, each with $(m − 1)!$ members for $m$ remaining digits. So the first digit has index $⌊k/(m − 1)!⌋$ in the sorted list of remaining digits, and $k mod (m − 1)!$ is the position within the block. `digits` stays sorted after `pop`, so the argument applies again.' },
        { t: 'p', text: 'The quotients are the digits of $k$ in the **factorial number system**. Computing them in the other direction gives the rank of a permutation: the sum of (number of smaller unused digits) times $(m − 1)!$.' },
      ],
      tests: [
        { input: 'get_permutation(3, 3)', expected: "'213'" },
        { input: 'get_permutation(4, 9)', expected: "'2314'" },
        { input: 'get_permutation(1, 1)', expected: "'1'" },
        { input: 'get_permutation(5, 120)', expected: "'54321'" },
        { input: 'get_permutation(9, 100000)', expected: "'358926471'" },
      ],
    },
    {
      id: 'combinatorics/candies-with-limit', title: 'Distribute candies among children', level: 'medium', patterns: ['math'],
      statement: [{ t: 'p', text: 'Return the number of ways to distribute `n` identical candies among 3 children so that no child gets more than `limit` candies. A child may get none.' }],
      examples: [
        { input: 'n = 5, limit = 2', output: '3', explanation: '(1, 2, 2), (2, 1, 2), (2, 2, 1).' },
        { input: 'n = 3, limit = 3', output: '10' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁸$', '$1 ≤ limit ≤ 10⁸$'],
      hints: [
        'Without the limit it is stars and bars: $C(n + 2, 2)$.',
        'Count the distributions in which a given child gets **more** than the limit: hand that child `limit + 1` candies first.',
        'Two children over the limit are subtracted twice. Add them back.',
      ],
      bruteForce: {
        idea: 'Try all amounts for the first two children.',
        code: `def distribute_candies(n, limit):
    ways = 0
    for a in range(min(n, limit) + 1):
        for b in range(min(n - a, limit) + 1):
            if n - a - b <= limit:
                ways += 1
    return ways`,
        time: '$O(min(n, limit)²)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'Inclusion–exclusion over the number of children forced over the limit.',
        code: `def distribute_candies(n, limit):
    def free(m):                             # x + y + z = m without upper limits
        return (m + 2) * (m + 1) // 2 if m >= 0 else 0
    over = limit + 1
    return free(n) - 3 * free(n - over) + 3 * free(n - 2 * over) - free(n - 3 * over)`,
        time: '$O(1)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Let $Aᵢ$ be the distributions in which child $i$ gets at least $limit + 1$. Give those candies to child $i$ first. The rest is distributed freely, so $|Aᵢ| = free(n − over)$, and likewise two or three given children leave $n − 2 · over$ or $n − 3 · over$. There are 3 single sets, 3 pairs and 1 triple. Inclusion–exclusion gives the number of distributions in none of the sets, which are the allowed ones.' },
        { t: 'p', text: '**The guard `m >= 0` is necessary.** For $m = −1$ and $m = −2$ the polynomial happens to be 0, but for $m = −3$ it gives $(−1)(−2)/2 = 1$, a phantom solution.' },
      ],
      tests: [
        { input: 'distribute_candies(5, 2)', expected: '3' },
        { input: 'distribute_candies(3, 3)', expected: '10' },
        { input: 'distribute_candies(7, 2)', expected: '0' },
        { input: 'distribute_candies(6, 2)', expected: '1' },
        { input: 'distribute_candies(1, 1)', expected: '3' },
      ],
    },
    {
      id: 'combinatorics/count-anagrams', title: 'Count anagrams of a sentence', level: 'hard', patterns: ['math', 'hash-counting'],
      statement: [{ t: 'p', text: '`s` consists of words separated by single spaces. A string is an anagram of `s` if its $i$-th word is a permutation of the $i$-th word of `s`, for every $i$. Return the number of **distinct** anagrams of `s`, modulo $10⁹ + 7$.' }],
      examples: [
        { input: 's = "too hot"', output: '18', explanation: '3 arrangements of "too" times 6 of "hot".' },
        { input: 's = "aa"', output: '1' },
      ],
      constraints: ['$1 ≤ |s| ≤ 10⁵$', 'lowercase letters and single spaces'],
      hints: [
        'The words are independent. Which rule combines them?',
        'A word of length $L$ has $L!$ arrangements if all its letters differ. What do equal letters change?',
        'Multiply all numerators and all denominators separately. One inverse at the end is enough.',
      ],
      bruteForce: {
        idea: 'Generate the set of permutations of every word.',
        code: `from itertools import permutations

def count_anagrams(s):
    result = 1
    for word in s.split():
        result = result * len(set(permutations(word))) % (10**9 + 7)
    return result`,
        time: '$O(L · L!)$ for the longest word length $L$', space: '$O(L · L!)$',
      },
      optimized: {
        idea: 'Multinomial per word, built letter by letter; one modular inverse in total.',
        code: `def count_anagrams(s):
    M = 10**9 + 7
    top = bottom = 1
    for word in s.split():
        count = {}
        for i, ch in enumerate(word, 1):
            count[ch] = count.get(ch, 0) + 1
            top = top * i % M                  # ends as len(word)!
            bottom = bottom * count[ch] % M    # ends as the product of count! per letter
    return top * pow(bottom, M - 2, M) % M`,
        time: '$O(|s| + log M)$', space: '$O(1)$: at most 26 counters',
      },
      whyItWorks: [
        { t: 'p', text: '**One word.** Label equal letters to make them different: $L!$ arrangements. Permuting the labels of equal letters does not change the visible word, so each visible word arises exactly $c₁! · c₂! · …$ times. By the division rule there are $L!/(c₁! c₂! …)$ words. When a letter appears for the $j$-th time, the loop multiplies `bottom` by $j$, which builds $c!$ for each letter.' },
        { t: 'p', text: '**The sentence.** The words are chosen independently: product rule. `bottom` is a product of numbers of at most $10⁵$, none divisible by the prime $M$, so its inverse exists. The product of all quotients is the quotient of the products, so a single inverse is enough.' },
      ],
      tests: [
        { input: 'count_anagrams("too hot")', expected: '18' },
        { input: 'count_anagrams("aa")', expected: '1' },
        { input: 'count_anagrams("a")', expected: '1' },
        { input: 'count_anagrams("abab ccd e")', expected: '18' },
        { input: 'count_anagrams("banana")', expected: '60' },
      ],
    },
    {
      id: 'combinatorics/same-bst', title: 'Reorder an array to get the same BST', level: 'interview', patterns: ['math', 'dp-tree', 'bst'],
      statement: [{ t: 'p', text: '`nums` is a permutation of $1 … n$. Inserting its elements in order into an empty binary search tree gives some tree. Return the number of **other** orders of `nums` that give the same tree, modulo $10⁹ + 7$.' }],
      examples: [
        { input: 'nums = [2, 1, 3]', output: '1', explanation: '[2, 3, 1] gives the same tree.' },
        { input: 'nums = [3, 4, 5, 1, 2]', output: '5' },
        { input: 'nums = [1, 2, 3]', output: '0' },
      ],
      constraints: ['$1 ≤ n ≤ 1000$'],
      hints: [
        'Which element must be first in every such order?',
        'The smaller elements go to the left subtree and the larger ones to the right. Do they influence each other?',
        'If the left part can be ordered in $a$ ways and the right part in $b$ ways, in how many ways can the two sequences be interleaved?',
      ],
      bruteForce: {
        idea: 'Build the tree for every permutation and compare.',
        code: `from itertools import permutations

def num_of_ways(nums):
    def shape(order):
        if not order:
            return None
        root = order[0]
        return (root, shape([x for x in order if x < root]),
                      shape([x for x in order if x > root]))
    target = shape(nums)
    return (sum(shape(p) == target for p in permutations(nums)) - 1) % (10**9 + 7)`,
        time: '$O(n! · n²)$', space: '$O(n²)$',
      },
      optimized: {
        idea: 'Every node contributes a factor $C(size − 1, left size)$, the number of ways to interleave its two subtrees.',
        code: `def num_of_ways(nums):
    M, n = 10**9 + 7, len(nums)
    fact = [1] * (n + 1)
    for i in range(1, n + 1):
        fact[i] = fact[i - 1] * i % M
    inv = [1] * (n + 1)
    inv[n] = pow(fact[n], M - 2, M)
    for i in range(n, 0, -1):
        inv[i - 1] = inv[i] * i % M

    ways, stack = 1, [nums]                  # explicit stack: a sorted input has depth n
    while stack:
        order = stack.pop()
        if len(order) <= 2:                  # only one order possible
            continue
        root = order[0]
        left = [x for x in order if x < root]
        right = [x for x in order if x > root]
        a, b = len(left), len(right)
        ways = ways * fact[a + b] % M * inv[a] % M * inv[b] % M   # C(a + b, a)
        stack += [left, right]
    return (ways - 1) % M`,
        time: '$O(n²)$ worst case for a chain, $O(n log n)$ for a balanced tree', space: '$O(n)$ to $O(n²)$ for the partial lists on the stack',
      },
      whyItWorks: [
        { t: 'p', text: 'The first element becomes the root, so it is fixed. An order of the rest gives the same tree exactly when its smaller elements, read in order, build the same left subtree and its larger elements build the same right subtree: an insertion on one side never looks at the other side. So an order is described uniquely by three independent choices: a valid left order, a valid right order, and the set of positions among the $a + b$ remaining ones that belong to the left elements. That gives $f = C(a + b, a) · f(left) · f(right)$.' },
        { t: 'p', text: 'Unrolling the recursion, $f$ is the product of $C(a + b, a)$ over all nodes, in any sequence, so a stack replaces recursion. Recursion would exceed Python\'s default limit for a sorted array of 1,000 elements. A part with at most 2 elements has one order: with two, the second is a child of the first. Subtract 1 for the given order. The `% M` makes the result non-negative even if `ways` is reduced to 0.' },
      ],
      tests: [
        { input: 'num_of_ways([2, 1, 3])', expected: '1' },
        { input: 'num_of_ways([3, 4, 5, 1, 2])', expected: '5' },
        { input: 'num_of_ways([1, 2, 3])', expected: '0' },
        { input: 'num_of_ways([1])', expected: '0' },
        { input: 'num_of_ways([4, 2, 6, 1, 3, 5, 7])', expected: '79' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'trace', id: 'kc-trace', prompt: [{ t: 'p', text: 'What does this print?' }], code: `from math import comb
print(comb(6, 2), comb(6, 4), comb(5, 1) + comb(5, 2), comb(4, 7), comb(8, 4) // 5)`, answer: '15 15 15 0 14',
        why: 'Symmetry gives $C(6, 2) = C(6, 4)$, and Pascal\'s identity gives $C(5, 1) + C(5, 2) = C(6, 2)$. There is no way to choose 7 from 4. The last value is $Cat(4) = 70/5 = 14$.' },
      { type: 'short', id: 'kc-stars', prompt: [{ t: 'p', text: 'In how many ways can 4 identical coins be put into 3 different pockets (pockets may stay empty)?' }], accept: ['15'], why: '$C(4 + 3 − 1, 3 − 1) = C(6, 2) = 15$.' },
      { type: 'truefalse', id: 'kc-pigeon', prompt: [{ t: 'p', text: 'Among any 8 integers there are two whose difference is divisible by 7.' }], answer: true, why: 'Eight integers, seven possible remainders mod 7: two share a remainder, and their difference is a multiple of 7.' },
    ],
    mcqs: [
      { type: 'mcq', id: 'mcq-model', prompt: [{ t: 'p', text: 'A team has 10 players. How many ways are there to pick a captain and a different vice-captain?' }], options: [
        { text: '90', correct: true, why: 'Two different roles: $10 · 9$ ordered choices.' },
        { text: '45', correct: false, why: '$C(10, 2)$ counts pairs without roles. Swapping captain and vice-captain is a different outcome here.' },
        { text: '100', correct: false, why: '$10 · 10$ would allow one player to hold both roles.' },
        { text: '19', correct: false, why: '$10 + 9$ is the sum rule, for alternatives. These are successive choices.' },
      ] },
      { type: 'mcq', id: 'mcq-table', prompt: [{ t: 'p', text: 'You must answer $10⁵$ queries for $C(n, k) mod (10⁹ + 7)$ with $n ≤ 10⁶$. Which method fits?' }], options: [
        { text: 'Factorials and inverse factorials up to $10⁶$', correct: true, why: '$O(n)$ preprocessing, two multiplications per query, and $n < p$ holds.' },
        { text: 'Pascal\'s triangle', correct: false, why: 'About $5 × 10¹¹$ entries.' },
        { text: '`math.comb(n, k) % p` for each query', correct: false, why: 'Every call builds an exact number of up to a million bits. Even at $n = 10⁵$ one call took 0.22 s.' },
        { text: 'Lucas\'s theorem', correct: false, why: 'It is for $n ≥ p$ with a small $p$. Here it would need a table of size $p ≈ 10⁹$.' },
      ] },
      { type: 'mcq', id: 'mcq-ie', prompt: [{ t: 'p', text: 'An element lies in exactly 4 of the sets $A₁, …, A₁₀$. How often is it added and subtracted in total by inclusion–exclusion?' }], options: [
        { text: '$4 − 6 + 4 − 1 = 1$: net once', correct: true, why: 'It is in $C(4, j)$ intersections of $j$ sets, with alternating signs.' },
        { text: '4 times, once per set', correct: false, why: 'That is only the first sum. The later sums correct it.' },
        { text: '$10 − 45 + 120 − … $', correct: false, why: 'Intersections with a set not containing the element do not count it.' },
        { text: '0 times', correct: false, why: 'The full alternating sum including $C(4, 0) = 1$ is 0. The formula leaves that term out.' },
      ] },
      { type: 'complexity', id: 'cx-inv', prompt: [{ t: 'p', text: 'What does it cost to build all inverse factorials up to $n$ modulo a prime $p$, done well?' }], options: [
        { text: '$O(n + log p)$', correct: true, why: 'One exponentiation for $1/n!$, then $1/(i − 1)! = i · 1/i!$ going down.' },
        { text: '$O(n log p)$', correct: false, why: 'That is a separate exponentiation per entry. It is correct, but wasteful by a factor of about 30.' },
        { text: '$O(n²)$', correct: false, why: 'That is Pascal\'s triangle.' },
        { text: '$O(log p)$', correct: false, why: 'All $n$ entries must be written.' },
      ] },
      { type: 'mcq', id: 'mcq-catalan', prompt: [{ t: 'p', text: 'Which count is **not** given by the Catalan number $Cat(n)$?' }], options: [
        { text: 'Subsets of an $n$-element set', correct: true, why: 'That is $2ⁿ$. For $n = 3$: 8 subsets, but $Cat(3) = 5$.' },
        { text: 'Shapes of binary trees with $n$ nodes', correct: false, why: 'Root, left subtree with $i$ nodes, right with $n − 1 − i$: the Catalan recurrence.' },
        { text: 'Correct strings of $n$ bracket pairs', correct: false, why: 'The standard example, proved by reflection.' },
        { text: 'Ways to parenthesize a product of $n + 1$ factors', correct: false, why: 'Each way is a binary tree with $n$ internal nodes.' },
      ] },
    ],
    conceptual: [
      { id: 'con-ie', question: 'Prove inclusion–exclusion, and explain when it is a good choice.',
        modelAnswer: [{ t: 'p', text: 'Let an element lie in exactly $t ≥ 1$ of the sets. It belongs to an intersection of $j$ sets exactly when all $j$ are among its $t$ sets, so the formula counts it $C(t, 1) − C(t, 2) + C(t, 3) − …$ times. The binomial theorem with $(1 − 1)^t = 0$ gives $1 − C(t, 1) + C(t, 2) − … = 0$, so it is counted exactly once. Elements in no set are never counted. It is a good choice when it is easy to count the objects violating **at least** a given set of conditions, and the number of conditions is small (at most about 20, $2ᵏ$ terms) or the conditions are symmetric (then only $k + 1$ different terms). Examples: upper limits in stars and bars, numbers coprime to $m$, derangements.' }],
        rubric: ['Counts one element\'s contribution $C(t, j)$.', 'Uses the alternating binomial sum.', 'Mentions the number of terms or symmetry.'] },
      { id: 'con-reflection', question: 'Derive the Catalan formula with the reflection argument.',
        modelAnswer: [{ t: 'p', text: 'Correct bracket strings are paths of $n$ up and $n$ down steps that never reach $−1$. There are $C(2n, n)$ paths in total. For a bad path take the first time it reaches $−1$ and swap up and down in everything after it. The rest had net $+1$ and now has net $−1$, so the new path ends at $−2$, with $n + 1$ downs. Conversely, every path to $−2$ passes $−1$, and swapping after the first visit gives a bad path; both operations undo each other. Hence there are $C(2n, n + 1)$ bad paths, and $Cat(n) = C(2n, n) − C(2n, n + 1) = C(2n, n)/(n + 1)$.' }],
        rubric: ['Bad = touches $−1$.', 'End point $−2$ after the swap.', 'Why it is a bijection.', 'Final simplification.'] },
      { id: 'con-mod', question: 'Why does the factorial method for C(n, k) mod p require a prime p > n, and what can you do otherwise?',
        modelAnswer: [{ t: 'p', text: 'It divides by $k!$ and $(n − k)!$, which means multiplying by inverses. An inverse exists only if the number is coprime to the modulus. For a prime $p > n$ no factor up to $n$ is divisible by $p$, so by Euclid\'s lemma neither are the factorials. If $n ≥ p$, $n!$ is 0 mod $p$ and the information is lost, although $C(n, k)$ itself need not be divisible by $p$: $C(10, 3) = 120 ≡ 1 (mod 7)$. For a small prime, Lucas\'s theorem multiplies the binomials of the base-$p$ digits. For a composite modulus and moderate $n$, Pascal\'s triangle needs only additions. For few values, compute exactly and reduce at the end.' }],
        rubric: ['Inverse needs coprimality.', '$n! ≡ 0$ for $n ≥ p$.', 'At least two alternatives.'] },
    ],
    codingExercises: [
      { id: 'ex-coprime', prompt: [{ t: 'p', text: 'Write `count_coprime(n, m)`: how many integers in $1 … n$ are coprime to $m$, for $n ≤ 10¹⁸$ and $1 ≤ m ≤ 10⁹$. Factorize $m$, then use inclusion–exclusion over its distinct primes.' }],
        starterCode: `def count_coprime(n, m):
    # your code here
    pass`,
        solution: `def count_coprime(n, m):
    primes, d = [], 2
    while d * d <= m:
        if m % d == 0:
            primes.append(d)
            while m % d == 0:
                m //= d
        d += 1
    if m > 1:
        primes.append(m)
    total = 0
    for mask in range(1 << len(primes)):       # at most 9 distinct primes below 10^9
        product, sign = 1, 1
        for i, p in enumerate(primes):
            if mask >> i & 1:
                product *= p
                sign = -sign
        total += sign * (n // product)
    return total`,
        tests: [
          { input: 'count_coprime(12, 12)', expected: '4' },
          { input: 'count_coprime(100, 30)', expected: '26' },
          { input: 'count_coprime(10, 1)', expected: '10' },
          { input: 'count_coprime(10**18, 10)', expected: '400000000000000000' },
          { input: 'count_coprime(20, 7)', expected: '18' },
        ] },
      { id: 'ex-fixed-points', prompt: [{ t: 'p', text: 'Write `fixed_points(n, k)`: the number of permutations of $n$ items with **exactly** $k$ items in their original place, modulo $10⁹ + 7$, for $0 ≤ k ≤ n ≤ 10⁵$.' }],
        starterCode: `def fixed_points(n, k):
    # your code here
    pass`,
        solution: `def fixed_points(n, k):
    M = 10**9 + 7
    before, d = 0, 1                      # D(-1) is never used; D(0) = 1
    for i in range(1, n - k + 1):
        before, d = d, (i - 1) * (d + before) % M
    top = bottom = 1
    for i in range(1, k + 1):             # C(n, k)
        top = top * (n - k + i) % M
        bottom = bottom * i % M
    return top * pow(bottom, M - 2, M) % M * d % M`,
        tests: [
          { input: '[fixed_points(4, k) for k in range(5)]', expected: '[9, 8, 6, 0, 1]' },
          { input: 'fixed_points(0, 0)', expected: '1' },
          { input: 'fixed_points(5, 0)', expected: '44' },
          { input: 'sum(fixed_points(8, k) for k in range(9))', expected: '40320' },
        ] },
      { id: 'ex-block', prompt: [{ t: 'p', text: 'Turn the pigeonhole proof into code. Write `divisible_block(a)`: for a non-empty list of $n$ integers (negative values allowed), return `[i, j]` with $i ≤ j$ such that $a[i] + … + a[j]$ is divisible by $n$. Return the block with the smallest $j$; for that $j$, the shortest one.' }],
        starterCode: `def divisible_block(a):
    # your code here
    pass`,
        solution: `def divisible_block(a):
    n = len(a)
    seen = {0: 0}                  # remainder of a prefix -> its length
    total = 0
    for j, x in enumerate(a):
        total = (total + x) % n
        if total in seen:
            return [seen[total], j]
        seen[total] = j + 1
    # never reached: n + 1 prefixes, only n remainders`,
        tests: [
          { input: 'divisible_block([1, 2, 4])', expected: '[0, 1]' },
          { input: 'divisible_block([5])', expected: '[0, 0]' },
          { input: 'divisible_block([1, 1, 1, 1])', expected: '[0, 3]' },
          { input: 'divisible_block([3, 4, -1, 7])', expected: '[1, 1]' },
        ] },
    ],
    masteryChallenge: {
      id: 'combinatorics/music-playlists', title: 'Number of music playlists', level: 'interview', patterns: ['math', 'dp-2d'],
      statement: [
        { t: 'p', text: 'You have `n` different songs and want a playlist of `goal` songs such that every song is played at least once, and a song may be played again only after at least `k` other songs have been played in between. Return the number of playlists modulo $10⁹ + 7$.' },
        { t: 'p', text: 'A DP over (playlist length, songs used) takes $O(goal · n)$. Find a solution in $O(goal + n log goal)$ or better.' },
      ],
      examples: [
        { input: 'n = 3, goal = 3, k = 1', output: '6' },
        { input: 'n = 2, goal = 3, k = 0', output: '6', explanation: 'All 8 strings over two songs, except the two constant ones.' },
        { input: 'n = 2, goal = 3, k = 1', output: '2', explanation: 'ABA and BAB.' },
      ],
      constraints: ['$0 ≤ k < n ≤ goal ≤ 10⁵$'],
      hints: [
        'Drop the condition "every song at least once" for a moment. How many playlists use only songs from a fixed set of $m$ songs and respect the gap $k$?',
        'The first song has $m$ options, the next $m − 1$, …, until $k$ songs are blocked. From then on there are always $m − k$ options.',
        '"Every song appears" means that no song is missing. Apply inclusion–exclusion over the set of missing songs. All sets of equal size give the same count.',
      ],
      bruteForce: {
        idea: 'Enumerate all $n^goal$ sequences and test both conditions.',
        code: `from itertools import product

def num_playlists(n, goal, k):
    count = 0
    for p in product(range(n), repeat=goal):
        if len(set(p)) == n and all(p[i] not in p[max(0, i - k):i] for i in range(goal)):
            count += 1
    return count % (10**9 + 7)`,
        time: '$O(n^goal · goal · k)$', space: '$O(goal)$',
      },
      optimized: {
        idea: 'Inclusion–exclusion over the missing songs, with a closed formula for playlists from $m$ songs.',
        code: `def num_playlists(n, goal, k):
    M = 10**9 + 7
    fact = [1] * (n + 1)
    for i in range(1, n + 1):
        fact[i] = fact[i - 1] * i % M
    inv = [1] * (n + 1)
    inv[n] = pow(fact[n], M - 2, M)
    for i in range(n, 0, -1):
        inv[i - 1] = inv[i] * i % M

    total = 0
    for m in range(k + 1, n + 1):                  # songs allowed; n - m are excluded
        choose = fact[n] * inv[m] % M * inv[n - m] % M
        lists = fact[m] * inv[m - k] % M * pow(m - k, goal - k, M) % M
        total += choose * lists if (n - m) % 2 == 0 else -choose * lists
    return total % M`,
        time: '$O(n log goal)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Playlists from $m$ allowed songs, $m > k$.** The gap condition says that every song differs from the $k$ songs before it (or from all before it, if there are fewer). So any $k$ consecutive songs are different. Position $i ≤ k$ (from 1) has $i − 1$ different predecessors to avoid: $m − i + 1$ options. Every later position avoids exactly $k$ different songs: $m − k$ options. The number of options never depends on **which** songs were chosen, so the product rule gives $F(m) = m!/(m − k)! · (m − k)^(goal − k)$. For $m ≤ k$ we have $goal ≥ n > k$, so position $k + 1$ exists and would need $k + 1$ different songs: $F(m) = 0$, and the sum may start at $k + 1$.' },
        { t: 'p', text: '**Every song appears.** Let $Aₛ$ be the playlists missing song $s$. The playlists missing at least a given set of $j$ songs are those from the other $m = n − j$ songs: $F(n − j)$ of them. Inclusion–exclusion over all $C(n, j)$ sets gives $Σ (−1)ʲ · C(n, j) · F(n − j)$. With $m = n − j$ and $C(n, j) = C(n, m)$ this is the loop.' },
        { t: 'p', text: '**Check:** $n = 2$, $goal = 3$, $k = 0$: $F(2) − 2 · F(1) = 8 − 2 = 6$ ✓. For $k = 0$ the formula counts the ways to map `goal` positions **onto** $n$ songs (surjections). Python reduces the possibly negative total correctly at the end; in Java or Go, add $M$ after each subtraction.' },
      ],
      tests: [
        { input: 'num_playlists(3, 3, 1)', expected: '6' },
        { input: 'num_playlists(2, 3, 0)', expected: '6' },
        { input: 'num_playlists(2, 3, 1)', expected: '2' },
        { input: 'num_playlists(1, 1, 0)', expected: '1' },
        { input: 'num_playlists(3, 6, 1)', expected: '90' },
        { input: 'num_playlists(4, 6, 2)', expected: '168' },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      '**Rules:** add over disjoint cases, multiply along independent choices, divide by a **uniform** repetition, or subtract the complement. Test: can each choice be read off the finished object? If not, you overcount.',
      '**Binomial** $C(n, k) = n!/(k!(n − k)!)$, 0 outside $0 ≤ k ≤ n$. Pascal: $C(n, k) = C(n − 1, k − 1) + C(n − 1, k)$. Row sum $2ⁿ$, alternating sum 0. With equal items: $n!/(c₁! c₂! …)$.',
      '**Modulo a prime $p > n$:** tables of $i!$ and $1/i!$, with a single inverse at the top, then $1/(i − 1)! = i/i!$. $O(n)$ once, $O(1)$ per query. Check $k > n$ first.',
      '**Stars and bars:** $n$ identical items into $k$ distinct boxes: $C(n + k − 1, k − 1)$. Lower limits: hand out first. Upper limits: inclusion–exclusion.',
      '**Inclusion–exclusion:** objects violating no condition $= Σ (−1)^|S| · $ (violating at least $S$). An element in $t$ sets contributes $C(t, 1) − C(t, 2) + … = 1$. $2ᵏ$ terms, or $k + 1$ if symmetric.',
      '**Pigeonhole:** more objects than boxes means two share a box. Use it with remainders to prove existence.',
      '**Derangements:** $D(n) = (n − 1)(D(n − 1) + D(n − 2))$, about $n!/e$. 1, 0, 1, 2, 9, 44.',
      '**Catalan:** $Cat(n) = C(2n, n) − C(2n, n + 1) = C(2n, n)/(n + 1)$: 1, 1, 2, 5, 14, 42. Bracket strings, binary trees, triangulations, stack orders.',
      '[Advanced] **Lucas:** $C(n, k) mod p$ is the product of the binomials of the base-$p$ digits.',
    ],
    complexity: [
      { operation: 'factorial tables / query', worst: '$O(n + log p)$ / $O(1)$', space: '$O(n)$', why: 'One inverse, then multiplications.' },
      { operation: 'Pascal\'s triangle', worst: '$O(n²)$', space: '$O(n²)$ or $O(n)$', why: 'One addition per entry; any modulus.' },
      { operation: 'inclusion–exclusion', worst: '$O(2ᵏ)$, symmetric $O(k)$', space: '$O(1)$', why: 'One term per subset, or per subset size.' },
      { operation: 'Catalan / derangements', worst: '$O(1)$ with tables / $O(n)$', space: '$O(1)$', why: 'Closed form / two-term recurrence.' },
    ],
    templates: [
      { id: 'tpl-ncr', title: 'C(n, k) modulo a prime', code: `M = 10**9 + 7
fact = [1] * (N + 1)
for i in range(1, N + 1):
    fact[i] = fact[i - 1] * i % M
inv_fact = [1] * (N + 1)
inv_fact[N] = pow(fact[N], M - 2, M)
for i in range(N, 0, -1):
    inv_fact[i - 1] = inv_fact[i] * i % M

def ncr(n, k):
    if k < 0 or k > n:
        return 0
    return fact[n] * inv_fact[k] % M * inv_fact[n - k] % M` },
      { id: 'tpl-stars', title: 'Stars and bars, with an upper limit', code: `def distribute(n, boxes, limit):
    total = 0
    for j in range(boxes + 1):
        rest = n - j * (limit + 1)
        if rest < 0:
            break
        total += (-1) ** j * comb(boxes, j) * comb(rest + boxes - 1, boxes - 1)
    return total` },
      { id: 'tpl-ie', title: 'General inclusion–exclusion', code: `none_violated = 0
for mask in range(1 << k):                 # sets of violated conditions
    sign = -1 if mask.bit_count() % 2 else 1
    none_violated += sign * count_violating_at_least(mask)` },
    ],
  },

  flashcards: [
    { id: 'fc-product', front: 'How do you test a product-rule count for overcounting?', back: 'Take a finished object: can you tell which choice was made at each step? If several sequences give the same object, you overcount.' },
    { id: 'fc-choose', front: 'Why does $C(n, k)$ divide by $k!$?', back: 'Each $k$-set appears once per order, $k!$ times, among the $n!/(n − k)!$ ordered selections.' },
    { id: 'fc-pascal', front: 'Pascal\'s identity, and its proof?', back: '$C(n, k) = C(n − 1, k − 1) + C(n − 1, k)$: sets with a fixed element, plus sets without it.' },
    { id: 'fc-multi', front: 'Distinct arrangements of a word with letter counts $c₁, c₂, …$?', back: '$n!/(c₁! · c₂! · …)$. `MISSISSIPPI`: 34,650.' },
    { id: 'fc-table', front: 'How do you get all inverse factorials with one exponentiation?', back: 'Invert $N!$ by Fermat, then go down: $1/(i − 1)! = i · (1/i!)$.' },
    { id: 'fc-stars', front: '$n$ identical items into $k$ distinct boxes?', back: '$C(n + k − 1, k − 1)$. With at least one in each box: $C(n − 1, k − 1)$.' },
    { id: 'fc-ie', front: 'Why does inclusion–exclusion count an element of $t$ sets once?', back: '$C(t, 1) − C(t, 2) + C(t, 3) − … = 1$, because $(1 − 1)^t = 0$.' },
    { id: 'fc-pigeon', front: 'Pigeonhole principle?', back: '$N$ objects in $k$ boxes: some box holds at least $⌈N/k⌉$.' },
    { id: 'fc-derange', front: 'Derangements: recurrence and size?', back: '$D(n) = (n − 1)(D(n − 1) + D(n − 2))$, with $D(0) = 1$, $D(1) = 0$. About $n!/e$.' },
    { id: 'fc-catalan', front: 'Catalan formula and first values?', back: '$C(2n, n)/(n + 1) = C(2n, n) − C(2n, n + 1)$: 1, 1, 2, 5, 14, 42, 132.' },
    { id: 'fc-reflect', front: 'Idea of the reflection proof?', back: 'Swap ups and downs after the first touch of $−1$: bad paths correspond one to one to all paths ending at $−2$.' },
    { id: 'fc-lucas', front: '[Advanced] When is $C(n, k)$ odd?', back: 'When `n & k == k`: every binary 1 of $k$ is a 1 of $n$ (Lucas for $p = 2$).' },
  ],
};
