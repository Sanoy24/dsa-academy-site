// Chapter 7 · Big O, Ω and Θ, and Best/Average/Worst Case. Data only (schema v1): no functions, no markup.
export default {
  schemaVersion: 1,
  id: 'asymptotic-notation',

  // A — objectives
  objectives: [
    'State the precise definitions of $O$, $Ω$ and $Θ$, including the roles of the constant $c$ and the threshold $n₀$.',
    'Prove that a function belongs to $O(g)$, $Ω(g)$ or $Θ(g)$ by exhibiting a **witness** pair $(c, n₀)$, and prove that it does *not* by contradiction.',
    'Use the rules (constant factors, sums, products, transitivity, polynomials, logarithm bases) and prove each from the definitions.',
    'Define the **best**, **worst** and **average case** of an algorithm as three different functions of $n$, and compute them for linear search.',
    'Keep **bounds** ($O$, $Ω$, $Θ$) and **cases** (best, worst, average) apart: decide which combinations of the two are true for a given algorithm.',
    'State complexities precisely in interviews, with all variables ($O(n + m)$, $O(n log m)$) and the case being described.',
    'Explain what asymptotic notation hides: constant factors, the threshold $n₀$ and crossover points.',
    'Use limits to compare growth rates, define little-$o$ and little-$ω$, and distinguish average-case, expected and amortized time. [Advanced]',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'time-complexity': 'Counting steps as a function $T(n)$, dropping constants and lower-order terms informally, the common loop shapes, and the idea that early exits make the count depend on the input. This chapter makes all of that precise.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'A friend asks how long the drive to the coast takes. You could say "at most three hours" (an **upper bound**), "at least an hour, even with no traffic" (a **lower bound**), or "between an hour and a half and two hours" (both at once, a **tight** bound). Those are three different *kinds* of statement.' },
    { t: 'p', text: 'There is a second, separate question: *which trip* are you describing? The trip at 3 a.m. with empty roads (the **best case**), the Friday-evening trip (the **worst case**), or a typical trip (the **average case**)? You can give an upper bound on the Friday trip, a lower bound on the 3 a.m. trip, or a tight bound on either. The kind of bound and the choice of trip are independent.' },
    { t: 'p', text: 'Running times work exactly the same way. $O$, $Ω$ and $Θ$ are kinds of bound; best, worst and average are choices of case. Most confusion about Big-O, in textbooks, in code reviews and in interviews, comes from mixing those two up. This chapter defines each one precisely, proves the rules you used informally in [Chapter 6](#time-complexity), and then keeps the two ideas apart for good.' },
    { t: 'predict', prompt: 'Is the statement "$n ∈ O(n²)$" true or false? (Read it as "$n$ grows no faster than $n²$, up to a constant factor".)', accept: ['true', 't', 'yes'], placeholder: 'true or false', explain: '**True.** $O$ is an upper bound, and $n ≤ n²$ for every $n ≥ 1$. It is a *loose* bound (the tight statement is $n ∈ Θ(n)$), but a true one. Many people answer "false" because they use $O$ to mean "exactly". This chapter shows why that habit causes trouble.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'why-precise', title: 'Why "drop the constants" needs a definition', label: 'essential',
      blocks: [
        { t: 'p', text: 'In [Chapter 6](#time-complexity) we reduced exact counts to growth rates by dropping constant factors and lower-order terms. That rule works for polynomials, but it leaves real questions unanswered:' },
        { t: 'list', items: [
          'Is $2ⁿ⁺¹$ the same growth as $2ⁿ$? It is $2 · 2ⁿ$, a constant factor, so yes. Then is $2²ⁿ$ the same as $2ⁿ$? It is $2ⁿ · 2ⁿ$, and $2ⁿ$ is not a constant. So no. The informal rule cannot tell these apart without care.',
          'Is $log₂ n$ the same growth as $log₁₀ n$? Is $n log n$ "less than" $n^1.5$?',
          'A function that does $n$ steps on odd sizes and $n²$ steps on even sizes: what is its growth?',
        ] },
        { t: 'p', text: 'To answer such questions, and to *prove* claims rather than eyeball them, we need definitions. All three definitions below share two ideas:' },
        { t: 'list', items: [
          '**Up to a constant factor.** We compare $f(n)$ with $c · g(n)$ for some fixed constant $c > 0$, so that machine speed and counting conventions are irrelevant.',
          '**Eventually.** The comparison only has to hold for all $n ≥ n₀$, some threshold. Small inputs are allowed to misbehave, because we care about how the work grows.',
        ] },
        { t: 'p', text: 'Throughout, $f$ and $g$ are functions from non-negative integers to non-negative numbers, such as running times and step counts.' },
      ],
    },
    {
      id: 'big-o', title: 'Big O: an upper bound', label: 'essential',
      blocks: [
        { t: 'callout', tone: 'note', title: 'Definition (Big O)', blocks: [
          { t: 'p', text: '$f(n) ∈ O(g(n))$ if there exist constants $c > 0$ and $n₀ ≥ 0$ such that' },
          { t: 'formula', text: '0 ≤ f(n) ≤ c · g(n)    for every n ≥ n₀' },
          { t: 'p', text: 'Read: "from some point on, $f$ is at most a constant multiple of $g$". The pair $(c, n₀)$ is called a **witness**.' },
        ] },
        { t: 'p', text: '$O(g)$ is a **set** of functions: all the functions that $g$ bounds from above in this sense. So $f ∈ O(g)$ ("$f$ is in big O of $g$") is the honest notation. Everyone also writes $f = O(g)$; read that "=" as "is", a one-way statement. $n = O(n²)$ is fine, but "$O(n²) = n$" is meaningless.' },
        { t: 'viz', id: 'growth-plot', state: { bound: 'O', g: 'n2', c: 2, n0: 1 }, caption: 'Look for a witness. With $g(n) = n²$, find a $c$ and $n₀$ so that $f(n) = 3n² + 10n + 5$ stays on or below $c · n²$ for every $n ≥ n₀$ (no red dots in the shaded region). Then switch to $g = n$ and try to find one.' },
        { t: 'h', text: 'Proving a Big-O claim: exhibit a witness' },
        { t: 'callout', tone: 'proof', title: 'Claim: 3n² + 10n + 5 ∈ O(n²)', blocks: [
          { t: 'p', text: 'We need $c$ and $n₀$ with $3n² + 10n + 5 ≤ c · n²$ for all $n ≥ n₀$. **Bound each term by a multiple of $n²$.** For $n ≥ 1$ we have $n ≤ n²$ and $1 ≤ n²$, so $10n ≤ 10n²$ and $5 ≤ 5n²$. Adding:' },
          { t: 'formula', text: '3n² + 10n + 5  ≤  3n² + 10n² + 5n²  =  18n²    for every n ≥ 1' },
          { t: 'p', text: 'So $c = 18$, $n₀ = 1$ is a witness, and the claim holds. ∎' },
        ] },
        { t: 'p', text: 'The witness is **not unique**. A larger $n₀$ allows a smaller $c$: with $c = 4$ we need $3n² + 10n + 5 ≤ 4n²$, that is $n² ≥ 10n + 5$. That fails at $n = 10$ ($100 < 105$) and holds at $n = 11$ ($121 ≥ 115$), and for larger $n$ the left side grows faster ($n² − 10n − 5 = n(n − 10) − 5$ increases with $n$ once $n ≥ 5$). So $(4, 11)$ is a witness too. Any witness proves the claim; there is no prize for the smallest constants.' },
        { t: 'p', text: 'And the same function is also in $O(n³)$ (since $n² ≤ n³$ for $n ≥ 1$, the witness $(18, 1)$ still works), and in $O(2ⁿ)$. Upper bounds can be loose. $O(n²)$ is the most informative of these, which is why we usually state it, but the others are not false.' },
        { t: 'h', text: 'Disproving a Big-O claim: contradiction' },
        { t: 'callout', tone: 'proof', title: 'Claim: n² ∉ O(n)', blocks: [
          { t: 'p', text: 'Suppose, for contradiction, that some witness $(c, n₀)$ exists: $n² ≤ c · n$ for every $n ≥ n₀$. For $n ≥ 1$ we can divide by $n$, giving $n ≤ c$ for every $n ≥ max(n₀, 1)$. But take $n = max(n₀, ⌊c⌋ + 1)$: then $n ≥ n₀$ and $n > c$. Contradiction. So no witness exists. ∎' },
        ] },
        { t: 'p', text: 'The pattern for every disproof: assume a witness, simplify to "some unbounded quantity is at most a constant", and pick an $n$ that breaks it. The quantity here is $n² / n = n$. In general it is the ratio $f(n)/g(n)$: **$f ∈ O(g)$ fails exactly when $f/g$ is not eventually bounded**.' },
        { t: 'callout', tone: 'warning', title: 'The constant must not depend on n', blocks: [
          { t: 'p', text: '"$n² ≤ c · n$ with $c = n$" is not a witness: $c$ must be one fixed number chosen before $n$. If $c$ could grow with $n$, every function would be $O(1)$, and the notation would say nothing.' },
        ] },
      ],
    },
    {
      id: 'omega-theta', title: 'Big Omega and Big Theta: lower and tight bounds', label: 'essential',
      blocks: [
        { t: 'callout', tone: 'note', title: 'Definitions (Ω and Θ)', blocks: [
          { t: 'p', text: '$f(n) ∈ Ω(g(n))$ if there exist $c > 0$ and $n₀$ such that $f(n) ≥ c · g(n) ≥ 0$ for every $n ≥ n₀$. *From some point on, $f$ is at least a constant multiple of $g$.*' },
          { t: 'p', text: '$f(n) ∈ Θ(g(n))$ if there exist $c₁ > 0$, $c₂ > 0$ and $n₀$ such that $c₁ · g(n) ≤ f(n) ≤ c₂ · g(n)$ for every $n ≥ n₀$. *From some point on, $f$ is sandwiched between two constant multiples of $g$.*' },
        ] },
        { t: 'p', text: 'Directly from the definitions: $f ∈ Θ(g)$ **if and only if** $f ∈ O(g)$ and $f ∈ Ω(g)$. (Given both, take $n₀$ as the larger of the two thresholds.) $Θ$ is what people usually *mean* when they say "the running time is $n²$": same growth rate, up to constants, in both directions.' },
        { t: 'p', text: 'There is also a symmetry: $f ∈ O(g)$ if and only if $g ∈ Ω(f)$. If $f ≤ c · g$ then $g ≥ (1/c) · f$, and $1/c$ is a positive constant.' },
        { t: 'callout', tone: 'proof', title: 'Claim: 3n² + 10n + 5 ∈ Θ(n²)', blocks: [
          { t: 'p', text: '**Upper bound:** shown above with $c₂ = 18$, $n ≥ 1$. **Lower bound:** $10n + 5 ≥ 0$, so $3n² + 10n + 5 ≥ 3n²$ for all $n ≥ 0$: $c₁ = 3$. Together, $3n² ≤ f(n) ≤ 18n²$ for all $n ≥ 1$. ∎' },
        ] },
        { t: 'callout', tone: 'proof', title: 'Claim: n(n − 1)/2 ∈ Θ(n²) (the number of pairs)', blocks: [
          { t: 'p', text: '**Upper:** $n(n − 1)/2 ≤ n · n / 2 = ½ n²$ for all $n ≥ 0$. **Lower:** here dropping a term goes the wrong way, so use a threshold. For $n ≥ 2$, $n − 1 ≥ n/2$ (equivalent to $n ≥ 2$), hence $n(n − 1)/2 ≥ n · (n/2)/2 = ¼ n²$. So $c₁ = ¼$, $c₂ = ½$, $n₀ = 2$. ∎' },
        ] },
        { t: 'p', text: 'Note the asymmetry in technique: for an **upper** bound you may *increase* the function (replace $10n$ by $10n²$, drop a negative term); for a **lower** bound you may *decrease* it (drop a positive term, replace $n − 1$ by $n/2$ when $n$ is large enough). Each step must keep the inequality pointing the right way.' },
        { t: 'table', head: ['Notation', 'Meaning', 'Analogy', 'Witness'], rows: [
          ['$f ∈ O(g)$', 'eventually $f ≤ c · g$', '$f ≤ g$, growth-wise', 'one constant $c$ and $n₀$'],
          ['$f ∈ Ω(g)$', 'eventually $f ≥ c · g$', '$f ≥ g$, growth-wise', 'one constant $c$ and $n₀$'],
          ['$f ∈ Θ(g)$', 'eventually $c₁ g ≤ f ≤ c₂ g$', '$f = g$, growth-wise', 'two constants and $n₀$'],
          ['$f ∈ o(g)$ [Advanced]', '$f/g → 0$', '$f < g$, growth-wise', 'for *every* $c > 0$, some $n₀$'],
          ['$f ∈ ω(g)$ [Advanced]', '$f/g → ∞$', '$f > g$, growth-wise', 'for *every* $c > 0$, some $n₀$'],
        ], caption: 'The five asymptotic relations. Interviews use the first three; the last two appear in proofs.' },
      ],
    },
    {
      id: 'rules', title: 'The rules, proved', label: 'essential',
      blocks: [
        { t: 'p', text: 'Chapter 6 used these rules informally. Each follows in two or three lines from the definitions, and knowing the proof tells you exactly when a rule applies. All functions are non-negative.' },
        { t: 'list', ordered: true, items: [
          '**Constant factors vanish.** For any constant $k > 0$, $k · f ∈ Θ(f)$. *Proof:* $c₁ = c₂ = k$.',
          '**Sum = maximum.** $f + g ∈ Θ(max(f, g))$. *Proof:* $max(f, g) ≤ f + g ≤ 2 · max(f, g)$ for every $n$, because both are non-negative. This is why sequential phases cost the most expensive phase: $O(n) + O(n²) = O(n²)$, and why $O(n + m)$ and $O(max(n, m))$ are the same thing.',
          '**Products multiply.** If $f₁ ∈ O(g₁)$ and $f₂ ∈ O(g₂)$ then $f₁ f₂ ∈ O(g₁ g₂)$. *Proof:* $f₁ ≤ c₁ g₁$ for $n ≥ n₁$ and $f₂ ≤ c₂ g₂$ for $n ≥ n₂$; multiply (both sides non-negative) to get $f₁ f₂ ≤ c₁ c₂ · g₁ g₂$ for $n ≥ max(n₁, n₂)$. This is the nested-loop rule. The same holds with $Ω$ and $Θ$ in place of $O$.',
          '**Transitivity.** If $f ∈ O(g)$ and $g ∈ O(h)$ then $f ∈ O(h)$. *Proof:* $f ≤ c₁ g ≤ c₁ c₂ h$ for $n ≥ max(n₁, n₂)$. Same for $Ω$ and $Θ$.',
          '**Polynomials.** If $p(n) = a_d nᵈ + … + a₁ n + a₀$ with $a_d > 0$, then $p ∈ Θ(nᵈ)$. *Proof of the upper bound:* for $n ≥ 1$ every $nⁱ ≤ nᵈ$, so $p(n) ≤ (|a_d| + … + |a₀|) · nᵈ$. *Lower bound:* the other terms total at most $A · nᵈ⁻¹$ in absolute value, where $A = |a_{d−1}| + … + |a₀|$; once $n ≥ 2A / a_d$ that is at most $½ a_d nᵈ$, so $p(n) ≥ ½ a_d nᵈ$.',
          '**Log bases do not matter.** For constants $a, b > 1$: $log_a n = log_b n / log_b a$, a constant multiple ([Chapter 4](#math-foundations)). So $log_a n ∈ Θ(log_b n)$, and we write just $O(log n)$.',
          '**Exponential bases do matter.** For $1 < a < b$: $aⁿ ∈ O(bⁿ)$ but $bⁿ ∉ O(aⁿ)$, because $bⁿ/aⁿ = (b/a)ⁿ$ is unbounded. In particular $4ⁿ = 2ⁿ · 2ⁿ ∉ O(2ⁿ)$, while $2ⁿ⁺¹ = 2 · 2ⁿ ∈ Θ(2ⁿ)$. A constant *added* to the exponent is a constant factor; a constant *multiplying* the exponent is not.',
        ] },
        { t: 'h', text: 'The growth hierarchy' },
        { t: 'p', text: 'For any constants $k > 0$, $ε > 0$ and $b > 1$, each function below is in $O$ of the next, and not the other way around:' },
        { t: 'formula', text: '1  <  log n  <  (log n)ᵏ  <  n^ε  <  n  <  n log n  <  nᵏ⁺¹  <  bⁿ  <  n!  <  nⁿ', caption: '"$<$" here means "is in $O$ of, but not $Ω$ of". Proofs use limits (advanced section).' },
        { t: 'p', text: 'Two consequences that surprise people. **Any power beats any log**: even $√n = n^0.5$ eventually exceeds $(log₂ n)³$, although not until $n$ passes about $6 × 10⁸$. **Any exponential beats any polynomial**: $1.01ⁿ$ eventually exceeds $n¹⁰⁰$, from about $n = 117,000$ on, where both are near $10⁵⁰⁷$. Asymptotic statements are true, but "eventually" can be late, or arrive only where the numbers are absurd; the *Theory versus practice* section returns to this.' },
        { t: 'callout', tone: 'tip', title: 'How the rules map to code', blocks: [
          { t: 'table', head: ['Code shape', 'Rule'], rows: [
            ['statements in sequence', 'sum = maximum'],
            ['a loop of $n$ iterations, each $O(g)$', 'product: $O(n · g)$'],
            ['nested loops', 'repeated product'],
            ['a call inside a loop', 'product with the call\'s cost'],
            ['"$5n² + 3n log n + 7$"', 'polynomial-style: keep the dominant term, $Θ(n²)$'],
          ] },
        ] },
      ],
    },
    {
      id: 'cases', title: 'Best, worst and average case', label: 'essential',
      blocks: [
        { t: 'p', text: 'An algorithm does not have *one* running time for each $n$; it has one for each *input*. Let $I_n$ be the set of all inputs of size $n$ and $T(x)$ the steps taken on input $x$. Then there are three standard functions of $n$:' },
        { t: 'table', head: ['Case', 'Definition', 'What it tells you'], rows: [
          ['**Worst case**', '$T_worst(n) = max { T(x) : x ∈ I_n }$', 'a guarantee: no input of size $n$ takes longer'],
          ['**Best case**', '$T_best(n) = min { T(x) : x ∈ I_n }$', 'what lucky inputs cost; rarely useful alone'],
          ['**Average case**', '$T_avg(n) = Σ Pr(x) · T(x)$ over $x ∈ I_n$', 'the typical cost, *under an assumed distribution of inputs*'],
        ], caption: 'Three functions of $n$. Each is a perfectly ordinary function that can be bounded with $O$, $Ω$ or $Θ$.' },
        { t: 'h', text: 'Linear search, all three cases' },
        { t: 'code', call: 'index_of([3, 9, 2], 9)', code: `def index_of(a, target):
    for i in range(len(a)):
        if a[i] == target:      # count these comparisons
            return i
    return -1` },
        { t: 'list', items: [
          '**Best case:** the target is at index 0. One comparison. $T_best(n) = 1 ∈ Θ(1)$.',
          '**Worst case:** the target is last, or absent. $n$ comparisons. $T_worst(n) = n ∈ Θ(n)$.',
          '**Average case**, assuming the target is present and equally likely to be at each of the $n$ positions: at position $i$ (0-based) the search makes $i + 1$ comparisons, each with probability $1/n$, so',
        ] },
        { t: 'formula', text: 'T_avg(n)  =  (1/n)(1 + 2 + … + n)  =  (1/n) · n(n + 1)/2  =  (n + 1)/2', caption: 'Half the list on average, using the arithmetic series.' },
        { t: 'p', text: 'Change the assumption and the answer changes. If the target is absent with probability $½$ (and otherwise uniform), the average is $½ · (n + 1)/2 + ½ · n = (3n + 1)/4$. Both are $Θ(n)$, but the constants differ. **An average case is meaningless until you say what is being averaged over.** Real inputs are rarely uniformly random, which is why the worst case is the default.' },
        { t: 'callout', tone: 'interview', title: 'Which case to state', blocks: [
          { t: 'p', text: 'Default to the worst case, and say so when it matters: "$O(n)$ worst case; $O(1)$ if the element is near the front." For hash tables and randomized algorithms, the standard figure is an average or expected one, and you must say so: "$O(1)$ average per lookup, $O(n)$ worst case."' },
        ] },
      ],
    },
    {
      id: 'bounds-vs-cases', title: 'Bounds and cases are independent', label: 'essential',
      blocks: [
        { t: 'p', text: 'Here is the most common confusion in the whole subject: "Big O is the worst case, Omega is the best case, Theta is the average case." **This is false.** $O$, $Ω$, $Θ$ are *kinds of bound*; best, worst, average are *functions being bounded*. Every combination makes sense. Take a function with very different best and worst cases:' },
        { t: 'code', call: 'has_duplicate([1, 2, 1])', code: `def has_duplicate(a):
    for i in range(len(a)):
        for j in range(i + 1, len(a)):
            if a[i] == a[j]:        # count these comparisons
                return True
    return False` },
        { t: 'p', text: 'For $n ≥ 2$: the **best case** is `a[0] == a[1]`, one comparison: $T_best(n) = 1$. The **worst case** is a list with no duplicates, every pair compared: $T_worst(n) = n(n − 1)/2$. Now judge each statement:' },
        { t: 'table', head: ['Statement', 'True?', 'Why'], rows: [
          ['The worst case is $O(n²)$', 'yes', '$n(n − 1)/2 ≤ n²$'],
          ['The worst case is $Ω(n²)$', 'yes', '$n(n − 1)/2 ≥ n²/4$ for $n ≥ 2$'],
          ['The worst case is $Θ(n²)$', 'yes', 'both of the above: the tight worst-case bound'],
          ['The best case is $Θ(1)$', 'yes', 'exactly one comparison'],
          ['The best case is $O(n²)$', 'yes, but useless', 'an upper bound need not be tight'],
          ['The worst case is $O(n³)$', 'yes, but loose', '$n²$ grows no faster than $n³$'],
          ['The running time is $O(n²)$', 'yes', 'every input costs at most the worst case'],
          ['The running time is $Ω(n²)$', '**no**', 'the best case is constant, so not *every* input costs $n²$'],
          ['The running time is $Θ(n²)$', '**no**', 'it would need $Ω(n²)$ for every input'],
          ['The running time is $Ω(1)$', 'yes', 'every input costs at least one step (for $n ≥ 2$)'],
        ], caption: 'Nine statements, one algorithm. "The running time" with no case named means: for every input of size $n$.' },
        { t: 'p', text: 'Read the last four rows carefully. A statement about "the running time" with no case named is a statement about **all inputs**. "$O(f)$" then means *no input* is slower than $f$, so it is the same as "the worst case is $O(f)$". "$Ω(f)$" means *no input* is faster than $f$: the same as "the best case is $Ω(f)$". So the algorithm has a single $Θ$ running time only when its best and worst cases have the same growth. `find_max` (always $n − 1$ comparisons) is $Θ(n)$; `has_duplicate` is not $Θ$ of anything.' },
        { t: 'callout', tone: 'counterexample', title: 'Why "O = worst case" breaks', blocks: [
          { t: 'p', text: 'If $O$ meant "worst case", then "the best case of `has_duplicate` is $O(1)$" would be a contradiction in terms. It is a true and useful statement. And "linear search\'s worst case is $Ω(n)$" is a lower bound on a worst case: it says that some input of each size really does force $n$ comparisons. Lower bounds on worst cases are how we prove an algorithm cannot be improved.' },
        ] },
        { t: 'p', text: 'So when someone says "binary search is $O(log n)$", they mean "its worst case is $Θ(log n)$" (and therefore every input is $O(log n)$). In industry, "$O$" is very often used to mean $Θ$ of the worst case. That usage is fine in conversation; just be ready to be precise when precision is asked for.' },
      ],
    },
    {
      id: 'multi-var', title: 'Several variables', label: 'essential',
      blocks: [
        { t: 'p', text: 'When the work depends on several sizes, the definitions extend naturally: $f(n, m) ∈ O(g(n, m))$ if $f ≤ c · g$ whenever *all* the variables are at least some threshold. In practice you just keep every variable that matters:' },
        { t: 'table', head: ['Code', 'Complexity', 'Why not simpler?'], rows: [
          ['loop over `a`, then loop over `b`', '$O(n + m)$', 'either list can be the long one'],
          ['for each of $n$ queries, scan a list of $m$', '$O(nm)$', '$m$ might be 5 or $10⁶$'],
          ['for each of $n$ items, binary search a sorted list of $m$', '$O(n log m)$', 'the log is of the *searched* size'],
          ['sort $n$ strings, each of length at most $k$', '$O(k · n log n)$', '$O(n log n)$ comparisons, and comparing two strings can take up to $k$ character checks'],
          ['BFS over a graph', '$O(V + E)$', 'sparse and dense graphs differ hugely'],
        ], caption: 'Do not collapse $n$ and $m$ into one variable unless the problem says they are equal.' },
        { t: 'p', text: 'Writing $O(n²)$ for a nested loop over two different lists is a common interview slip: it hides the fact that making one list small makes the algorithm fast.' },
      ],
    },
    {
      id: 'theory-practice', title: 'Theory versus practice: what the notation hides', label: 'essential',
      blocks: [
        { t: 'p', text: 'Asymptotic notation deliberately throws away two things, the constant $c$ and the threshold $n₀$, and both can matter in practice.' },
        { t: 'p', text: '**Constants and crossovers.** Suppose a simple algorithm does $n²$ steps and a clever one does $100 n log₂ n$. The clever one is asymptotically better: $n log n ∈ o(n²)$. But it only does less work once $n² > 100 n log₂ n$, which first happens at $n = 997$ (*The code* computes it). Below that, the "worse" algorithm is faster. This is why real sorting libraries, Python\'s included, switch to a simple quadratic method for short runs of a few dozen elements.' },
        { t: 'p', text: '**Late thresholds.** "Eventually" can mean "beyond any input you will see". $(log₂ n)³ ∈ o(√n)$, yet $(log₂ n)³$ is the *larger* of the two for every $n$ from about 10 up to $6 × 10⁸$. And comparing $n¹⁰⁰$ with $1.01ⁿ$ is meaningless in practice: the crossover is at $n ≈ 117,000$, where both are about $10⁵⁰⁷$ steps and neither would ever finish. Some algorithms with the best known asymptotic bounds (for multiplying matrices, for instance) have constants so large that they are never used; they are sometimes called *galactic* algorithms.' },
        { t: 'p', text: '**What stays true.** For the input sizes of interview problems and most real systems ($10⁵$ and up), growth rate dominates: no constant factor rescues $n²$ against $n log n$ at $n = 10⁶$. The practical rule: use asymptotics to choose the *family* of algorithm, then constants, measurements and memory behaviour to choose within it.' },
      ],
    },
    {
      id: 'limits', title: 'Comparing growth with limits; little o and little ω', label: 'advanced',
      blocks: [
        { t: 'p', text: 'Finding witnesses by hand gets tedious for functions like $n log n$ against $n^1.5$. Limits do it mechanically. If the limit $L = lim (n→∞) f(n)/g(n)$ exists (possibly $∞$), then:' },
        { t: 'table', head: ['Limit of $f/g$', 'Conclusion'], rows: [
          ['$L = 0$', '$f ∈ o(g)$: so $f ∈ O(g)$ but $f ∉ Ω(g)$'],
          ['$0 < L < ∞$', '$f ∈ Θ(g)$'],
          ['$L = ∞$', '$f ∈ ω(g)$: so $f ∈ Ω(g)$ but $f ∉ O(g)$'],
        ] },
        { t: 'callout', tone: 'proof', title: 'Why the middle row holds', blocks: [
          { t: 'p', text: 'If $f/g → L$ with $0 < L < ∞$, then by the definition of a limit (with tolerance $L/2$) there is an $n₀$ such that $L/2 ≤ f(n)/g(n) ≤ 3L/2$ for all $n ≥ n₀$. Multiply by $g(n)$: $(L/2) g ≤ f ≤ (3L/2) g$. That is $Θ$ with $c₁ = L/2$, $c₂ = 3L/2$. ∎ The other rows are similar.' },
        ] },
        { t: 'p', text: '**Little o** is the strict version of $O$: $f ∈ o(g)$ if for **every** $c > 0$ there is an $n₀$ with $f(n) ≤ c · g(n)$ for all $n ≥ n₀$, which (for positive $g$) is the same as $f/g → 0$. "$f$ grows strictly slower than $g$." **Little ω** is the strict version of $Ω$. Note the change of quantifier: $O$ needs *some* $c$, $o$ needs *every* $c$.' },
        { t: 'p', text: '**Examples.** $lim (log n)/n = 0$ by L\'Hôpital\'s rule (differentiate both: $(1/(n ln 2))/1 → 0$), so $log n ∈ o(n)$, and multiplying by $n$, $n log n ∈ o(n²)$. Similarly $nᵏ / bⁿ → 0$ for $b > 1$ (apply L\'Hôpital $k$ times; the numerator becomes a constant while the denominator stays $bⁿ (ln b)ᵏ$), which proves "any exponential beats any polynomial".' },
        { t: 'callout', tone: 'counterexample', title: 'When the limit does not exist', blocks: [
          { t: 'p', text: 'The test is sufficient, not necessary. $f(n) = n(2 + sin n)$ oscillates, so $f(n)/n = 2 + sin n$ has no limit; yet $n ≤ f(n) ≤ 3n$, so $f ∈ Θ(n)$ by the definition directly.' },
          { t: 'p', text: 'Worse, some pairs are not comparable at all. Let $f(n) = n$ for odd $n$ and $n²$ for even $n$. Then $f ∈ O(n²)$ and $f ∈ Ω(n)$, but $f ∉ O(n)$ (the even values) and $f ∉ Ω(n²)$ (the odd values). So $f$ is not $Θ$ of $n$, of $n²$, or of anything in between. Unlike numbers, growth rates are not totally ordered.' },
        ] },
      ],
    },
    {
      id: 'average-expected-amortized', title: 'Average, expected and amortized time', label: 'advanced',
      blocks: [
        { t: 'p', text: 'Three different ideas sound alike. Each answers "what does it usually cost?" in a different sense:' },
        { t: 'table', head: ['Term', 'Averaged over', 'Guarantee', 'Example'], rows: [
          ['**Average case**', 'a probability distribution of *inputs*', 'only if real inputs follow that distribution', 'linear search with a uniformly placed target: $(n + 1)/2$'],
          ['**Expected time**', 'the algorithm\'s own *random choices*, for each fixed input', 'for **every** input, the mean over coin flips', 'quicksort with a random pivot: expected $O(n log n)$ on any input ([Quick Sort](#quick-sort))'],
          ['**Amortized time**', 'a *sequence of operations*, no probability at all', 'the total for any $m$ operations is at most $m ×$ the amortized cost', '`list.append`: amortized $O(1)$, although one append occasionally costs $O(n)$ ([Amortized Analysis](#amortized-analysis))'],
        ], caption: 'Only amortized bounds are worst-case guarantees; expected bounds hold for every input but only on average over randomness.' },
        { t: 'p', text: 'Hash-table lookups are usually quoted as "$O(1)$ average": that is an average over the hash function\'s behaviour on the keys, and adversarial keys can push it to $O(n)$. [Inside a Hash Table](#hashing-internals) treats this carefully.' },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { viz: 'growth-plot', state: { bound: 'Ω', g: 'n2', c: 4, n0: 1 }, caption: 'A lower bound. $f(n) = 3n² + 10n + 5$ must stay **on or above** $c · n²$ for every $n ≥ n₀$. With $c = 4$ it fails from $n = 11$ on, however large $n₀$ is; lower $c$ to 3 and it holds everywhere. Then try $g = n³$: no $c$ works, because $f/n³ → 0$.' },
    { diagram: { kind: 'array', values: [1, 2, 1, 3, 5, 6, 4], pointers: { lo: 4, mid: 4, hi: 5 }, highlight: [4, 5] }, caption: 'The mastery challenge (find a peak in $O(log n)$) midway: the search has narrowed to indices 4..5. Because `a[4] = 5 < a[5] = 6`, a peak must lie to the right of `mid`. Each step halves the range: $Θ(log n)$ in the worst case.' },
  ],

  // F — code
  code: [
    {
      id: 'check-witness', title: 'Searching for a counterexample to a witness',
      code: `def first_violation(f, g, c, n0, up_to=100_000):
    """First n in n0..up_to with f(n) > c * g(n), or None.
    A finite check: evidence for f in O(g), never a proof."""
    for n in range(n0, up_to + 1):
        if f(n) > c * g(n):
            return n
    return None

def f(n):
    return 3 * n * n + 10 * n + 5

def square(n):
    return n * n

def linear(n):
    return n

print(first_violation(f, square, 18, 1))     # None: (c, n0) = (18, 1) works
print(first_violation(f, square, 4, 1))      # 1: 4n^2 is too small at first
print(first_violation(f, square, 4, 11))     # None: (4, 11) works too
print(first_violation(f, linear, 1000, 1))   # 330: no c works for g(n) = n`,
      walkthrough: [
        { lines: [1, 7], text: 'The definition of $O$ says "$f(n) ≤ c · g(n)$ for **every** $n ≥ n₀$". A computer can only check finitely many $n$, so this function looks for a counterexample up to a limit. Finding one disproves the witness; finding none is only evidence. The proof must come from algebra, as in the deep dive ([Chapter 5](#correctness-and-invariants): tests find bugs, arguments rule them out).' },
        { lines: [9, 16], text: 'The functions being compared, written as ordinary functions so they can be passed as arguments.' },
        { lines: [18, 20], text: 'The two witnesses proved in the text: $(18, 1)$ and $(4, 11)$. With $c = 4$ and $n₀ = 1$, the check fails immediately: $f(1) = 18 > 4$.' },
        { lines: [21, 21], text: 'Against $g(n) = n$, even $c = 1000$ fails, at $n = 330$: $f(330) = 330,005 > 330,000$. A bigger $c$ only moves the failure further out, because $f(n)/n = 3n + 10 + 5/n$ grows without bound.' },
      ],
      tests: [
        { input: 'first_violation(f, square, 18, 1)', expected: 'None' },
        { input: 'first_violation(f, square, 4, 1)', expected: '1' },
        { input: 'first_violation(f, linear, 1000, 1)', expected: '330' },
      ],
    },
    {
      id: 'cases-measured', title: 'Best, worst and average case, measured',
      code: `def index_of(a, target):
    """Linear search that also reports its number of comparisons."""
    comparisons = 0
    for i in range(len(a)):
        comparisons += 1
        if a[i] == target:
            return i, comparisons
    return -1, comparisons

def has_duplicate(a):
    comparisons = 0
    for i in range(len(a)):
        for j in range(i + 1, len(a)):
            comparisons += 1
            if a[i] == a[j]:
                return True, comparisons
    return False, comparisons

n = 1000
a = list(range(n))
costs = [index_of(a, t)[1] for t in a]          # the target at every position
print(min(costs), max(costs), sum(costs) / n)    # 1 1000 500.5
print(index_of(a, -7)[1])                        # 1000: absent is a worst case too

print(has_duplicate([5, 5] + list(range(n - 2))))   # (True, 1): best case
print(has_duplicate(list(range(n))))                # (False, 499500): worst case`,
      walkthrough: [
        { lines: [1, 8], text: 'Linear search, instrumented: it returns the comparison count with the answer, so we can measure each case instead of arguing about it.' },
        { lines: [10, 17], text: 'The pair search from the deep dive, instrumented the same way.' },
        { lines: [19, 22], text: 'Put the target at each of the $n$ positions in turn. The minimum over positions is the best case (1), the maximum is the worst case ($n$), and the plain mean is the average case **under the uniform assumption**: $500.5 = (n + 1)/2$, matching the formula.' },
        { lines: [23, 23], text: 'An absent target also costs $n$ comparisons. The worst case is a maximum over *all* inputs of size $n$, including these.' },
        { lines: [25, 26], text: 'Same $n$, wildly different costs: 1 comparison when the first two elements match, $n(n − 1)/2 = 499,500$ when nothing matches. This algorithm has no single $Θ$ running time, only a $Θ(1)$ best case and a $Θ(n²)$ worst case.' },
      ],
      tests: [
        { input: 'index_of([4, 8, 15], 15)', expected: '(2, 3)' },
        { input: 'has_duplicate([1, 2, 3, 4])', expected: '(False, 6)' },
      ],
    },
    {
      id: 'crossover', title: 'Where asymptotically better becomes actually better',
      code: `import math

def cost_simple(n):
    return n * n                      # a quadratic algorithm, small constant

def cost_clever(n):
    return 100 * n * math.log2(n)     # an n log n algorithm, big constant

n = 2
while cost_simple(n) <= cost_clever(n):
    n += 1
print(n)                              # 997

for size in [10, 100, 1000, 10**6]:
    print(size, round(cost_clever(size) / cost_simple(size), 3))
# 10 33.219       the clever one does 33x more work
# 100 6.644
# 1000 0.997      about even
# 1000000 0.002   the clever one does 500x less work`,
      walkthrough: [
        { lines: [3, 7], text: 'Two cost models. Asymptotically, $100 n log₂ n ∈ o(n²)$: the second is strictly better. The factor 100 stands for everything the notation ignores: more complicated code, more memory traffic, function-call overhead.' },
        { lines: [9, 12], text: 'Find the first size where the quadratic algorithm does more work. It is 997: for every smaller $n ≥ 2$, the "worse" algorithm wins.' },
        { lines: [14, 19], text: 'The ratio of the two costs. At $n = 10$ the clever algorithm is 33 times slower; at a million it is 500 times faster, and the gap keeps growing. Asymptotics tell you who wins for large $n$; the constants tell you where "large" starts.' },
      ],
      tests: [{ input: 'cost_simple(1000) > cost_clever(1000)', expected: 'True' }, { input: 'cost_simple(996) > cost_clever(996)', expected: 'False' }],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'Linear search', best: '$Θ(1)$', average: '$Θ(n)$: $(n + 1)/2$ if present and uniform', worst: '$Θ(n)$', space: '$O(1)$', why: 'Best: target first. Worst: last or absent, $n$ comparisons. Average: the arithmetic series over $n$ equally likely positions.' },
      { operation: '`has_duplicate` (all pairs, early exit)', best: '$Θ(1)$', worst: '$Θ(n²)$', space: '$O(1)$', why: 'Best: `a[0] == a[1]`. Worst: no duplicates, all $n(n − 1)/2$ pairs. So the running time is $O(n²)$ and $Ω(1)$, but not $Θ$ of anything.' },
      { operation: 'Binary search', best: '$Θ(1)$', average: '$Θ(log n)$', worst: '$Θ(log n)$', space: '$O(1)$', why: 'Best: the first middle element matches. Worst: the range halves until empty, $⌊log₂ n⌋ + 1$ steps ([Chapter 5](#correctness-and-invariants)).' },
      { operation: '`find_max`', best: '$Θ(n)$', average: '$Θ(n)$', worst: '$Θ(n)$', space: '$O(1)$', why: 'Always exactly $n − 1$ comparisons: no early exit. Best = worst, so the running time is simply $Θ(n)$.' },
      { operation: '`is_sorted` with early exit', best: '$Θ(1)$', worst: '$Θ(n)$', space: '$O(1)$', why: 'Stops at the first descent (`a[0] > a[1]` costs one comparison); a sorted list needs all $n − 1$.' },
      { operation: 'Min and max by pairs (hard problem)', best: '$Θ(n)$', worst: '$Θ(n)$', space: '$O(1)$', why: 'About $3n/2$ comparisons on every input, against $2n − 2$ for two separate scans: same $Θ$, different constant.' },
      { operation: 'Staircase search in a sorted $r × c$ matrix', best: '$Θ(1)$', worst: '$Θ(r + c)$', space: '$O(1)$', why: 'Each step discards a whole row or column, so at most $r + c − 1$ steps.' },
    ],
    notes: [
      { t: 'p', text: 'Every entry is a tight bound on one *case*. To state the running time of an algorithm in one breath, give the worst case: "$O(n²)$ worst case". To claim $Θ$ for the algorithm as a whole, best and worst must match, as for `find_max`.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Proving 5n + 20 ∈ Θ(n)', level: 'beginner',
      problem: [{ t: 'p', text: 'Give witnesses showing $5n + 20 ∈ O(n)$ and $5n + 20 ∈ Ω(n)$, and conclude.' }],
      steps: [
        { text: '**Write down what is needed.** Upper: $c$, $n₀$ with $5n + 20 ≤ c · n$ for all $n ≥ n₀$. Lower: $c$, $n₀$ with $5n + 20 ≥ c · n$ for all $n ≥ n₀$.' },
        { text: '**Upper bound, first witness.** For $n ≥ 1$, $20 ≤ 20n$, so $5n + 20 ≤ 25n$. Witness $(25, 1)$.' },
        { text: '**Upper bound, second witness.** Trade a smaller $c$ for a larger $n₀$: for $n ≥ 20$, $20 ≤ n$, so $5n + 20 ≤ 6n$. Witness $(6, 20)$. Both are valid; either proves the claim.' },
        { text: '**Lower bound.** $20 ≥ 0$, so $5n + 20 ≥ 5n$ for all $n ≥ 0$. Witness $(5, 0)$.' },
        { text: '**Conclude.** $5n ≤ 5n + 20 ≤ 25n$ for all $n ≥ 1$, so $5n + 20 ∈ Θ(n)$ with $c₁ = 5$, $c₂ = 25$, $n₀ = 1$. ∎' },
      ],
      takeaway: 'For an upper bound, enlarge each term to a multiple of $g$; for a lower bound, drop non-negative terms. Then read off $c$ and $n₀$.',
    },
    {
      title: 'A lower bound that needs a threshold', level: 'easy',
      problem: [{ t: 'p', text: 'Prove that $n²/2 − 3n ∈ Θ(n²)$. (The negative term makes the lower bound the interesting half.)' }],
      steps: [
        { text: '**Upper bound.** Dropping the negative term only increases the value: $n²/2 − 3n ≤ n²/2$ for all $n ≥ 0$. So $c₂ = ½$.' },
        { text: '**Lower bound: what goes wrong without a threshold.** At $n = 4$ the function is $8 − 12 = −4$. No positive $c$ makes $−4 ≥ c · 16$. So the bound can only hold *eventually*: we need $n₀$.' },
        { text: '**Make the negative term small relative to $n²$.** Aim for $n²/2 − 3n ≥ n²/4$. Rearranging: $n²/4 ≥ 3n$, that is $n ≥ 12$ (dividing by $n > 0$).' },
        { text: '**Conclude.** For every $n ≥ 12$: $¼ n² ≤ n²/2 − 3n ≤ ½ n²$. Witness $c₁ = ¼$, $c₂ = ½$, $n₀ = 12$. Check at $n = 12$: $72 − 36 = 36 = 144/4$. ✓ ∎' },
        { text: '**Why the function was negative at all.** Running times are never negative, but formulas from analysis can be for tiny $n$ (or describe something else, like a profit). The definitions only care about $n ≥ n₀$, which is exactly what lets us ignore such small cases.' },
      ],
      takeaway: 'To lower-bound a sum with negative terms, give up part of the leading term (here half of it) to absorb them, and solve for the $n₀$ where that works.',
    },
    {
      title: 'Six claims: true or false, with proof', level: 'medium',
      problem: [{ t: 'p', text: 'Decide each, with a witness or a disproof: (a) $n log₂ n ∈ O(n²)$; (b) $2ⁿ⁺¹ ∈ Θ(2ⁿ)$; (c) $4ⁿ ∈ O(2ⁿ)$; (d) $log₂(n²) ∈ Θ(log₂ n)$; (e) $√n ∈ O(log₂ n)$; (f) $2ⁿ ∈ Ω(n³)$.' }],
      steps: [
        { text: '**(a) True.** $log₂ n ≤ n$ for all $n ≥ 1$ (a number is larger than its number of halvings). Multiply by $n$: $n log₂ n ≤ n²$. Witness $(1, 1)$. It is not tight: $n log n ∈ o(n²)$.' },
        { text: '**(b) True.** $2ⁿ⁺¹ = 2 · 2ⁿ$, a constant multiple: $c₁ = c₂ = 2$. A constant *added* to an exponent is a constant factor.' },
        { text: '**(c) False.** Suppose $4ⁿ ≤ c · 2ⁿ$ for all $n ≥ n₀$. Divide by $2ⁿ$: $2ⁿ ≤ c$ for all $n ≥ n₀$, impossible since $2ⁿ$ is unbounded. A constant *multiplying* the exponent ($4ⁿ = 2²ⁿ$) is not a constant factor.' },
        { text: '**(d) True.** $log₂(n²) = 2 log₂ n$ by the power rule ([Chapter 4](#math-foundations)), a constant multiple. Squaring inside a log only doubles it.' },
        { text: '**(e) False.** Suppose $√n ≤ c · log₂ n$ for all $n ≥ n₀$. Try $n = 4ᵏ$: $√n = 2ᵏ$ and $log₂ n = 2k$, so we would need $2ᵏ ≤ 2ck$ for all large $k$. But $2ᵏ/k$ is unbounded (exponential beats linear), so some large $k$ breaks it. Any power of $n$ beats any log.' },
        { text: '**(f) True**, although small cases disagree: $2ⁿ < n³$ for $2 ≤ n ≤ 9$ ($2⁹ = 512 < 729$), but $2¹⁰ = 1024 ≥ 1000$, and from $n = 10$ on, $2ⁿ$ doubles while $n³$ grows by the factor $((n + 1)/n)³ ≤ 1.1³ < 2$. So $2ⁿ ≥ n³$ for all $n ≥ 10$ (by induction): witness $(1, 10)$.' },
      ],
      takeaway: 'Disproofs divide by $g$ and show the ratio is unbounded; proofs bound the ratio. Exponents and logs need care: constants added to an exponent are factors, constants multiplying it are not, and powers inside a log become factors.',
    },
    {
      title: 'Untangling bounds and cases for binary search', level: 'hard',
      problem: [
        { t: 'p', text: 'Binary search on a sorted list of length $n$ makes between 1 and $⌊log₂ n⌋ + 1$ loop iterations. For each statement, decide whether it is true, and why: (1) binary search is $O(log n)$; (2) binary search is $Θ(log n)$; (3) its best case is $Θ(1)$; (4) its worst case is $Ω(log n)$; (5) its running time is $Ω(log n)$; (6) no algorithm that only compares elements can beat its worst case.' },
      ],
      steps: [
        { text: '**(1) True.** With no case named, it means every input. Every input takes at most $⌊log₂ n⌋ + 1 ≤ 2 log₂ n$ iterations for $n ≥ 2$, so the running time is $O(log n)$.' },
        { text: '**(2) False as stated, true for the worst case.** "The running time is $Θ(log n)$" would require every input to take at least $c · log n$ steps, but finding the target at the first middle takes 1. The correct statement is "its worst case is $Θ(log n)$". In conversation people say (2) and mean exactly that, which is acceptable once you know the difference.' },
        { text: '**(3) True.** The target is at the first middle position: one iteration, for every $n$.' },
        { text: '**(4) True.** For each $n$ there is an input (an absent target, for example) that forces $⌊log₂ n⌋ + 1$ iterations, since each iteration only halves the candidate range. So $T_worst(n) ≥ log₂ n$: a lower bound on the worst case.' },
        { text: '**(5) False.** The best case is constant, so not every input costs $Ω(log n)$. Compare with (4): a lower bound on the *worst* case says *some* input is slow; a lower bound on the *running time* says *every* input is slow.' },
        { text: '**(6) True** (proof sketch). Each comparison has at most three outcomes ($<$, $=$, $>$), so $k$ comparisons distinguish at most $3ᵏ$ outcomes. An algorithm must distinguish $n + 1$ answers (each index or "absent"), so some input needs $k ≥ log₃(n + 1)$ comparisons. That is a lower bound $Ω(log n)$ on the worst case of **every** comparison-based search: a lower bound on a *problem*, not on one algorithm. [Sorting Fundamentals](#sorting-fundamentals) uses the same counting argument to prove that comparison sorting needs $Ω(n log n)$.' },
      ],
      takeaway: 'Ask two questions about every complexity claim: which function is being bounded (best, worst, average, or all inputs), and what kind of bound it is ($O$, $Ω$, $Θ$). Lower bounds on worst cases are what prove optimality.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'misconception', title: '"Big O means worst case; Ω means best case"', blocks: [
      { t: 'p', text: 'Bounds and cases are independent. The best case of linear search is $O(1)$; the worst case of linear search is $Ω(n)$. $O$/$Ω$/$Θ$ say *how* you bound a function; best/worst/average say *which* function. Mixing them up leads to statements like "insertion sort is $Ω(n²)$", which is false (its best case is linear).' },
    ] },
    { kind: 'misconception', title: '"O(f) means exactly f"', blocks: [
      { t: 'p', text: '$O$ is an upper bound, so $n ∈ O(n²)$ and $n ∈ O(2ⁿ)$ are both true. For "exactly this growth", the symbol is $Θ$. In casual talk $O$ is often used for $Θ$; in proofs, exams and precise discussions, use the right one.' },
    ] },
    { kind: 'mistake', title: 'Letting the constant depend on n', blocks: [
      { t: 'p', text: '"$n² ≤ c · n$, take $c = n$" proves nothing: $c$ must be a single number fixed before $n$ varies. The same mistake hides in "each iteration is $O(1)$, and there are $O(n)$ of them, so $O(1) · O(n) …$" when the "constant" per iteration secretly grows with $n$.' },
    ] },
    { kind: 'mistake', title: 'Treating "=" in f = O(g) as equality', blocks: [
      { t: 'p', text: '$n = O(n²)$ and $n² = O(n²)$ do not imply $n = n²$. The "=" is a one-way "is a member of". Write $∈$ when it matters, and never flip the sides: "$O(n²) = n$" is meaningless.' },
    ] },
    { kind: 'mistake', title: 'Dropping constants inside exponents', blocks: [
      { t: 'p', text: '$2²ⁿ = 4ⁿ$ is not $Θ(2ⁿ)$, and $n^(2k)$ is not $Θ(nᵏ)$. Constants can be dropped as *factors* (and log bases are factors), but not from inside an exponent. Adding a constant to an exponent ($2ⁿ⁺³ = 8 · 2ⁿ$) is fine.' },
    ] },
    { kind: 'misconception', title: '"Average case" means "expected time"', blocks: [
      { t: 'p', text: 'Average case averages over an assumed *input distribution*; expected time averages over the algorithm\'s *own random choices* and holds for every input. Randomized quicksort is expected $O(n log n)$ on every input; deterministic quicksort is average $O(n log n)$ only if inputs are random orderings. [Advanced]' },
    ] },
    { kind: 'edge-case', title: 'Small n and the threshold', blocks: [
      { t: 'p', text: 'Asymptotic claims say nothing about $n < n₀$. $2ⁿ < n³$ for $2 ≤ n ≤ 9$; $n²$ beats $100 n log n$ below 997. For tiny inputs, measure; do not argue from Big-O.' },
    ] },
    { kind: 'interview-pitfall', title: 'Not saying which case, or which variables', blocks: [
      { t: 'p', text: 'Say "$O(n log n)$ worst case, $O(n)$ extra space", "$O(1)$ average, $O(n)$ worst case for the hash lookups", "$O(r + c)$ for an $r × c$ matrix". Precision costs a few words and prevents the follow-up question "is that the worst case?"' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'binary-search', note: 'Binary search is the standard example of a $Θ(log n)$ worst case with a $Θ(1)$ best case, and of a matching lower bound: no comparison-based search beats $Ω(log n)$ in the worst case. The mastery challenge applies it to an unsorted list.' },
    { pattern: 'matrix-traversal', note: 'The staircase search (interview problem) is $O(r + c)$: a two-variable bound that beats both $O(rc)$ and $O(r log c)$, and the reason to keep both dimensions in the answer.' },
    { pattern: 'sliding-window', note: 'The *Nearby duplicate* problem improves $O(nk)$ to $O(n)$ with a window of the last $k$ values: a case where keeping the second variable in the bound shows exactly what the optimization removed.' },
    { pattern: 'two-pointers', note: 'Staircase search is a two-pointer method on a grid: one index only moves down, the other only left, so together they take at most $r + c$ steps.' },
  ],

  // K — problems
  problems: [
    {
      id: 'asymptotic-notation/search-stats', title: 'Best, worst and average of linear search', level: 'beginner', patterns: [],
      statement: [{ t: 'p', text: 'Linear search scans a list of $n$ distinct items from the front and makes one comparison per item until it finds the target. Write `search_stats(n)` that returns a tuple `(best, worst, average)`: the fewest, the most and the mean number of comparisons, over the $n$ equally likely positions of a target that is present. $n ≥ 1$.' }],
      examples: [
        { input: 'n = 4', output: '(1, 4, 2.5)', explanation: 'Positions 0..3 cost 1, 2, 3, 4 comparisons; the mean is 10/4.' },
        { input: 'n = 1', output: '(1, 1, 1.0)' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁹$'],
      hints: [
        'How many comparisons does a target at index `i` (0-based) cost?',
        'The costs are $1, 2, …, n$. Which series gives their sum?',
        'The mean is $(1 + … + n)/n = (n + 1)/2$.',
      ],
      bruteForce: {
        idea: 'Simulate a search for every position and collect the counts.',
        code: `def search_stats(n):
    costs = []
    for target in range(n):          # the target is at index target
        comparisons = 0
        for i in range(n):
            comparisons += 1
            if i == target:
                break
        costs.append(comparisons)
    return (min(costs), max(costs), sum(costs) / n)`,
        time: '$O(n²)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Use the formulas: best 1, worst $n$, average $(n + 1)/2$.',
        code: `def search_stats(n):
    return (1, n, (n + 1) / 2)`,
        time: '$O(1)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: 'A target at index $i$ is found on the $(i + 1)$-th comparison, so the costs over the $n$ positions are exactly $1, 2, …, n$. The minimum is 1 (index 0), the maximum is $n$ (the last index), and with each position having probability $1/n$ the mean is $(1/n) · n(n + 1)/2 = (n + 1)/2$.' },
        { t: 'p', text: 'So $T_best(n) ∈ Θ(1)$, $T_worst(n) ∈ Θ(n)$ and $T_avg(n) ∈ Θ(n)$: the average is half the worst case, the same growth. The average depends on the assumption; if the target might be absent, it changes (to $(3n + 1)/4$ when absence has probability ½).' },
      ],
      tests: [
        { input: 'search_stats(4)', expected: '(1, 4, 2.5)' },
        { input: 'search_stats(1)', expected: '(1, 1, 1.0)' },
        { input: 'search_stats(5)', expected: '(1, 5, 3.0)' },
      ],
    },
    {
      id: 'asymptotic-notation/is-sorted', title: 'Is it sorted? Bound each case', level: 'easy', patterns: [],
      statement: [{ t: 'p', text: 'Write `is_sorted(a)` that returns whether `a` is in non-decreasing order. Then give a tight bound for its best case and for its worst case, and compare with the one-liner `a == sorted(a)`.' }],
      examples: [
        { input: 'a = [1, 2, 2, 5]', output: 'True' },
        { input: 'a = [9, 1, 2, 3]', output: 'False', explanation: 'An early-exit version answers after one comparison.' },
        { input: 'a = []', output: 'True' },
      ],
      constraints: ['$0 ≤ len(a) ≤ 10⁶$'],
      hints: [
        'A list is sorted exactly when every adjacent pair is in order.',
        'As soon as one pair `a[i - 1] > a[i]` is out of order, the answer is known.',
        'Best case: the first pair is out of order. Worst case: the list is sorted, so every pair must be checked.',
      ],
      bruteForce: {
        idea: 'Sort a copy and compare.',
        code: `def is_sorted(a):
    return a == sorted(a)`,
        time: '$O(n log n)$ worst case (Python\'s sort is $O(n)$ on already-sorted input); always $Ω(n)$, because it copies the whole list', space: '$O(n)$ for the sorted copy',
      },
      optimized: {
        idea: 'Check adjacent pairs and stop at the first one out of order.',
        code: `def is_sorted(a):
    for i in range(1, len(a)):
        if a[i - 1] > a[i]:
            return False
    return True`,
        time: 'best $Θ(1)$, worst $Θ(n)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Correctness.** Non-decreasing order is defined by the adjacent pairs: if every `a[i - 1] <= a[i]`, chaining the inequalities gives `a[i] <= a[j]` for all $i < j$. The loop invariant is "`a[:i]` is sorted" ([Chapter 5](#correctness-and-invariants)); the first out-of-order pair is a counterexample, so returning `False` there is right.' },
        { t: 'p', text: '**Cases.** Best case ($n ≥ 2$, `a[0] > a[1]`): one comparison, $Θ(1)$. Worst case (a sorted list): $n − 1$ comparisons, $Θ(n)$. So the running time is $O(n)$ and $Ω(1)$; it is not $Θ(n)$ as a statement about all inputs.' },
        { t: 'p', text: '**The one-liner** is never better: it copies and sorts even when the first two elements already decide the answer, so even its best case is $Ω(n)$, and it uses $O(n)$ extra memory. Same answer, worse best case, worse worst case.' },
      ],
      tests: [
        { input: 'is_sorted([1, 2, 2, 5])', expected: 'True' },
        { input: 'is_sorted([9, 1, 2, 3])', expected: 'False' },
        { input: 'is_sorted([])', expected: 'True' },
        { input: 'is_sorted([1, 3, 2])', expected: 'False' },
      ],
    },
    {
      id: 'asymptotic-notation/nearby-duplicate', title: 'Duplicate within distance k', level: 'medium', patterns: ['sliding-window', 'hash-counting'],
      statement: [{ t: 'p', text: 'Return `True` if there are two indices $i ≠ j$ with `a[i] == a[j]` and $|i − j| ≤ k$, and `False` otherwise. State the complexity of your solutions in terms of **both** $n$ and $k$.' }],
      examples: [
        { input: 'a = [1, 2, 3, 1], k = 3', output: 'True', explanation: 'Indices 0 and 3.' },
        { input: 'a = [1, 0, 1, 1], k = 1', output: 'True', explanation: 'Indices 2 and 3.' },
        { input: 'a = [1, 2, 3, 1, 2, 3], k = 2', output: 'False', explanation: 'Equal values are always 3 apart.' },
      ],
      constraints: ['$0 ≤ n ≤ 10⁵$', '$0 ≤ k ≤ 10⁵$'],
      hints: [
        'The direct method compares each index with the next $k$ indices. What is its cost, as a function of $n$ and $k$? When is that fine, and when is it not?',
        'At index `i`, the only partners that matter are the previous $k$ values. Keep exactly those in a set.',
        'After adding `a[i]`, if the set holds more than `k` values, remove `a[i - k]`, the one that just left the window.',
      ],
      bruteForce: {
        idea: 'Compare each element with the next `k` elements.',
        code: `def contains_nearby_duplicate(a, k):
    n = len(a)
    for i in range(n):
        for j in range(i + 1, min(i + k, n - 1) + 1):
            if a[i] == a[j]:
                return True
    return False`,
        time: '$O(n · min(n, k))$', space: '$O(1)$',
      },
      optimized: {
        idea: 'Slide a window of the last `k` values, stored in a set.',
        code: `def contains_nearby_duplicate(a, k):
    window = set()                 # the values a[i-k .. i-1]
    for i, x in enumerate(a):
        if x in window:
            return True
        window.add(x)
        if len(window) > k:
            window.remove(a[i - k])
    return False`,
        time: '$O(n)$ on average, independent of $k$', space: '$O(min(n, k))$',
      },
      whyItWorks: [
        { t: 'p', text: '**Invariant:** at the start of iteration `i`, `window` is exactly the set of values in `a[max(0, i − k) : i]`, and they are all distinct. A duplicate within distance $k$ that ends at `i` exists exactly when `a[i]` is in that range, which the `in` test checks. If it is absent, `a[i]` is added; the window then covers `a[max(0, i − k) : i + 1]`, which has more than $k$ elements only when `a[i - k]` is in it, so removing `a[i - k]` restores the invariant for `i + 1`. (Distinctness is what makes `len(window)` the window length.)' },
        { t: 'p', text: '**Two variables.** The brute force is $O(n · min(n, k))$. For $k = 3$ that is linear and perfectly fine; for $k = n$ it is quadratic. Writing just "$O(n²)$" would hide that. The window version is $O(n)$ average for every $k$, at the price of $O(min(n, k))$ memory. With $k = 0$, the set is emptied every step and the answer is always `False`, as it should be ($i ≠ j$ is impossible at distance 0).' },
      ],
      tests: [
        { input: 'contains_nearby_duplicate([1, 2, 3, 1], 3)', expected: 'True' },
        { input: 'contains_nearby_duplicate([1, 0, 1, 1], 1)', expected: 'True' },
        { input: 'contains_nearby_duplicate([1, 2, 3, 1, 2, 3], 2)', expected: 'False' },
        { input: 'contains_nearby_duplicate([], 0)', expected: 'False' },
        { input: 'contains_nearby_duplicate([5, 5], 0)', expected: 'False' },
      ],
    },
    {
      id: 'asymptotic-notation/min-max', title: 'Minimum and maximum in 3n/2 comparisons', level: 'hard', patterns: [],
      statement: [
        { t: 'p', text: 'Write `min_max(a)` that returns `(smallest, largest)` for a non-empty list, using at most $⌈3n/2⌉ − 2$ comparisons between elements (two separate scans use $2n − 2$).' },
        { t: 'p', text: 'Both versions are $Θ(n)$. Explain why the improvement is still worth something, and why no algorithm can be $o(n)$.' },
      ],
      examples: [
        { input: 'a = [3, 1, 4, 1, 5]', output: '(1, 5)' },
        { input: 'a = [7]', output: '(7, 7)' },
        { input: 'a = [9, 2, 8, 3]', output: '(2, 9)' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁶$'],
      hints: [
        'Two scans compare every element with the current minimum *and* the current maximum: 2 comparisons per element.',
        'Take the elements two at a time. One comparison tells you which of the pair is smaller.',
        'The smaller of a pair can only be the new minimum, and the larger can only be the new maximum. That is 3 comparisons per 2 elements.',
        'Start with the first element (odd $n$) or the first pair (even $n$) so the rest splits into pairs.',
      ],
      bruteForce: {
        idea: 'One scan for the minimum, one for the maximum.',
        code: `def min_max(a):
    lo = hi = a[0]
    for x in a[1:]:
        if x < lo:
            lo = x
    for x in a[1:]:
        if x > hi:
            hi = x
    return lo, hi`,
        time: '$Θ(n)$: $2n − 2$ comparisons', space: '$O(n)$ for the slices (use indices to make it $O(1)$)',
      },
      optimized: {
        idea: 'Process pairs: order the pair with one comparison, then compare the smaller with the minimum and the larger with the maximum.',
        code: `def min_max(a):
    n = len(a)
    if n % 2 == 1:
        lo = hi = a[0]
        start = 1
    else:
        lo, hi = (a[0], a[1]) if a[0] < a[1] else (a[1], a[0])
        start = 2
    for i in range(start, n - 1, 2):
        x, y = a[i], a[i + 1]
        if x > y:
            x, y = y, x            # now x <= y
        if x < lo:
            lo = x
        if y > hi:
            hi = y
    return lo, hi`,
        time: '$Θ(n)$: $⌈3n/2⌉ − 2$ comparisons', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Correctness. Invariant:** before each pair, `lo` and `hi` are the minimum and maximum of `a[:i]`. Initialization covers `a[:1]` or `a[:2]`. For a pair with $x ≤ y$: the new minimum of `a[:i+2]` is `min(lo, x, y) = min(lo, x)` because $x ≤ y$, and the new maximum is `max(hi, y)` for the same reason. After the loop, $i$ has reached $n$ (the starts were chosen so that $n − start$ is even), so `a[:n]` is covered.' },
        { t: 'p', text: '**Counting.** Odd $n$: $(n − 1)/2$ pairs × 3 = $(3n − 3)/2$. Even $n$: 1 for the first pair plus $(n − 2)/2 × 3$ = $3n/2 − 2$. Both equal $⌈3n/2⌉ − 2$. For $n = 10⁶$ that is $1.5 × 10⁶$ comparisons against $2 × 10⁶$: 25% fewer. Same $Θ(n)$, better constant. When comparisons are expensive (comparing long strings, or a network call), constants are money.' },
        { t: 'p', text: '**Lower bounds.** No algorithm is $o(n)$: an element that is never examined could be the maximum (an adversary can make it so), so every element must be looked at, $Ω(n)$. In fact a sharper adversary argument shows that $⌈3n/2⌉ − 2$ comparisons are necessary, so this algorithm is exactly optimal; that proof is beyond this chapter.' },
      ],
      tests: [
        { input: 'min_max([3, 1, 4, 1, 5])', expected: '(1, 5)' },
        { input: 'min_max([7])', expected: '(7, 7)' },
        { input: 'min_max([2, 9])', expected: '(2, 9)' },
        { input: 'min_max([9, 2, 8, 3])', expected: '(2, 9)' },
        { input: 'min_max([-1, -1])', expected: '(-1, -1)' },
      ],
    },
    {
      id: 'asymptotic-notation/sorted-matrix', title: 'Search a row- and column-sorted matrix', level: 'interview', patterns: ['matrix-traversal', 'two-pointers'],
      statement: [
        { t: 'p', text: 'An $r × c$ matrix has each row sorted left to right and each column sorted top to bottom. Return whether `target` occurs in it. Compare three approaches by their complexity in $r$ and $c$.' },
      ],
      examples: [
        { input: 'matrix = [[1, 4, 7, 11], [2, 5, 8, 12], [3, 6, 9, 16], [10, 13, 14, 17]], target = 5', output: 'True' },
        { input: 'same matrix, target = 15', output: 'False' },
      ],
      constraints: ['$0 ≤ r, c ≤ 300$', 'Rows and columns non-decreasing.'],
      hints: [
        'Scanning every cell is $O(rc)$. Binary searching every row is $O(r log c)$. Can you use the column order too?',
        'Look at the top-right corner. Everything to its left in that row is smaller; everything below it in that column is larger.',
        'If the corner is larger than the target, the whole column can be discarded. If smaller, the whole row. Each step discards a row or a column.',
      ],
      bruteForce: {
        idea: 'Check every cell.',
        code: `def search_matrix(matrix, target):
    for row in matrix:
        for x in row:
            if x == target:
                return True
    return False`,
        time: '$O(rc)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'Staircase search from the top-right corner: each comparison discards a row or a column.',
        code: `def search_matrix(matrix, target):
    if not matrix or not matrix[0]:
        return False
    row, col = 0, len(matrix[0]) - 1
    while row < len(matrix) and col >= 0:
        x = matrix[row][col]
        if x == target:
            return True
        if x > target:
            col -= 1        # everything below x in this column is >= x > target
        else:
            row += 1        # everything left of x in this row is <= x < target
    return False`,
        time: '$O(r + c)$ worst case', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Invariant:** if the target is in the matrix, it lies in rows `row..r-1` and columns `0..col`. Initially that is the whole matrix. If `x > target`, every entry below `x` in column `col` is $≥ x >$ target (columns sorted), so column `col` can be dropped. If `x < target`, every entry left of `x` in row `row` is $≤ x <$ target (rows sorted), so the row can be dropped. When the region is empty, the target is absent.' },
        { t: 'p', text: '**Complexity.** `row` only increases (at most $r$ times) and `col` only decreases (at most $c$ times), so there are at most $r + c − 1$ iterations: $O(r + c)$. For $r = c = 300$: about 600 steps, against 90,000 for the scan and about $300 × 9 = 2,700$ for row-by-row binary search.' },
        { t: 'p', text: '**Which is best depends on the shape.** If $r = 1$ and $c = 10⁶$, the staircase is $O(c)$ but one binary search is $O(log c)$; then $O(r log c)$ wins. Saying "$O(r + c)$ versus $O(r log c)$" in the interview, and noting that the better one depends on whether $r$ is much smaller than $c$, is exactly the kind of precision this chapter is about.' },
      ],
      tests: [
        { input: 'search_matrix([[1, 4, 7, 11], [2, 5, 8, 12], [3, 6, 9, 16], [10, 13, 14, 17]], 5)', expected: 'True' },
        { input: 'search_matrix([[1, 4, 7, 11], [2, 5, 8, 12], [3, 6, 9, 16], [10, 13, 14, 17]], 15)', expected: 'False' },
        { input: 'search_matrix([], 1)', expected: 'False' },
        { input: 'search_matrix([[5]], 5)', expected: 'True' },
        { input: 'search_matrix([[1, 3, 5]], 4)', expected: 'False' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'mcq', id: 'kc-def-o', prompt: [{ t: 'p', text: 'Which is the definition of $f(n) ∈ O(g(n))$?' }], options: [
        { text: 'There exist $c > 0$ and $n₀$ such that $f(n) ≤ c · g(n)$ for every $n ≥ n₀$.', correct: true, why: 'Some constant multiple of $g$ bounds $f$ from above, from some point on.' },
        { text: '$f(n) ≤ g(n)$ for every $n$.', correct: false, why: 'Too strict: it allows no constant factor and no threshold. $2n ∈ O(n)$ but $2n > n$.' },
        { text: 'For every $c > 0$ there is an $n₀$ with $f(n) ≤ c · g(n)$ for $n ≥ n₀$.', correct: false, why: 'That is little-o, a strictly stronger statement: $n ∈ O(n)$ but $n ∉ o(n)$.' },
        { text: '$f(n) = c · g(n)$ for some constant $c$.', correct: false, why: '$O$ is an inequality, an upper bound. $n ∈ O(n²)$, yet $n$ is no constant multiple of $n²$.' },
      ] },
      { type: 'truefalse', id: 'kc-o-worst', prompt: [{ t: 'p', text: 'Big O notation means "the worst-case running time".' }], answer: false,
        why: '$O$ is a kind of bound (an upper bound) and can be applied to any function: the best case, the average case or the worst case. "The best case of linear search is $O(1)$" is a correct use of $O$ that has nothing to do with the worst case.' },
      { type: 'short', id: 'kc-n0', prompt: [{ t: 'p', text: 'What is the smallest integer $n₀$ such that $2n + 10 ≤ 3n$ for every $n ≥ n₀$?' }], accept: ['10'],
        why: '$2n + 10 ≤ 3n$ is equivalent to $n ≥ 10$. So $(c, n₀) = (3, 10)$ is a witness for $2n + 10 ∈ O(n)$.' },
    ],
    mcqs: [
      { type: 'mcq', id: 'mcq-which-true', prompt: [{ t: 'p', text: 'Which statement is true?' }], options: [
        { text: '$n ∈ O(n²)$', correct: true, why: '$n ≤ n²$ for all $n ≥ 1$: witness $(1, 1)$. A loose but valid upper bound.' },
        { text: '$n² ∈ O(n)$', correct: false, why: '$n²/n = n$ is unbounded, so no constant $c$ works.' },
        { text: '$n ∈ Ω(n²)$', correct: false, why: 'That would need $n ≥ c · n²$, i.e. $n ≤ 1/c$, for all large $n$: false.' },
        { text: '$n ∈ Θ(n²)$', correct: false, why: '$Θ$ needs both $O$ and $Ω$, and the $Ω$ part fails.' },
      ] },
      { type: 'mcq', id: 'mcq-exponent', prompt: [{ t: 'p', text: 'Which of these is in $Θ(2ⁿ)$?' }], options: [
        { text: '$2ⁿ⁺⁵$', correct: true, why: '$2ⁿ⁺⁵ = 32 · 2ⁿ$, a constant multiple.' },
        { text: '$2²ⁿ$', correct: false, why: '$2²ⁿ = 4ⁿ$, and $4ⁿ/2ⁿ = 2ⁿ$ is unbounded. A constant multiplying the exponent is not a constant factor.' },
        { text: '$3ⁿ$', correct: false, why: '$(3/2)ⁿ$ is unbounded: exponential bases matter.' },
        { text: '$n · 2ⁿ$', correct: false, why: 'The extra factor $n$ is unbounded, so it is $ω(2ⁿ)$.' },
      ] },
      { type: 'mcq', id: 'mcq-has-dup', prompt: [{ t: 'p', text: '`has_duplicate` compares all pairs and returns at the first match. Which statement is **false**?' }], options: [
        { text: 'Its running time is $Ω(n²)$.', correct: true, why: 'This is the false one: with no case named it claims *every* input costs $Ω(n²)$, but `a[0] == a[1]` costs one comparison.' },
        { text: 'Its worst case is $Θ(n²)$.', correct: false, why: 'True: with no duplicates it makes $n(n − 1)/2$ comparisons, which is between $n²/4$ and $n²/2$ for $n ≥ 2$.' },
        { text: 'Its running time is $O(n²)$.', correct: false, why: 'True: every input costs at most the worst case.' },
        { text: 'Its best case is $O(n²)$.', correct: false, why: 'True, though loose: the best case is 1, and $1 ≤ n²$. Upper bounds need not be tight.' },
      ] },
      { type: 'mcq', id: 'mcq-average', prompt: [{ t: 'p', text: 'The target is present in a list of $n$ distinct items, equally likely at each position. How many comparisons does linear search make on average?' }], options: [
        { text: '$(n + 1)/2$', correct: true, why: 'Position $i$ costs $i + 1$; the mean of $1, …, n$ is $(n + 1)/2$.' },
        { text: '$n/2$', correct: false, why: 'Close, but the costs are $1 … n$, not $0 … n − 1$: the first position already costs one comparison.' },
        { text: '$log₂ n$', correct: false, why: 'That is binary search on sorted data. Linear search cannot skip elements.' },
        { text: '$n$', correct: false, why: 'That is the worst case. On average the target is found halfway.' },
      ] },
      { type: 'truefalse', id: 'tf-duality', prompt: [{ t: 'p', text: 'For non-negative functions, $f ∈ O(g)$ if and only if $g ∈ Ω(f)$.' }], answer: true,
        why: 'If $f ≤ c · g$ for $n ≥ n₀$, then $g ≥ (1/c) · f$ for the same $n$, and $1/c > 0$. The converse is the same argument backwards.' },
      { type: 'mcq', id: 'mcq-hierarchy', prompt: [{ t: 'p', text: 'Compare $n¹⁰⁰$ and $1.01ⁿ$ asymptotically.' }], options: [
        { text: '$n¹⁰⁰ ∈ O(1.01ⁿ)$, but not the other way round.', correct: true, why: 'Every exponential with base above 1 eventually beats every polynomial ($n¹⁰⁰/1.01ⁿ → 0$). Here $1.01ⁿ$ is larger from about $n = 117,000$ on; before that, $n¹⁰⁰$ is. Small cases do not decide asymptotic questions.' },
        { text: '$1.01ⁿ ∈ O(n¹⁰⁰)$, because $1.01$ is so close to 1.', correct: false, why: 'Closeness to 1 only delays the crossover. $1.01ⁿ$ multiplies by 1.01 each step forever; $n¹⁰⁰$ grows by a factor that tends to 1.' },
        { text: 'They are $Θ$ of each other.', correct: false, why: 'Their ratio tends to 0, not to a positive constant.' },
        { text: 'They cannot be compared.', correct: false, why: 'The limit of the ratio exists and is 0, which settles it.' },
      ] },
      { type: 'complexity', id: 'cx-two-var', prompt: [{ t: 'p', text: '`queries` has $n$ items and `sorted_list` has $m$ items. `bisect_left` is a binary search. What is the time complexity?' }], code: `from bisect import bisect_left

for q in queries:
    i = bisect_left(sorted_list, q)`, options: [
        { text: '$O(n log m)$', correct: true, why: '$n$ binary searches, each over $m$ items: $O(log m)$ each.' },
        { text: '$O(n log n)$', correct: false, why: 'The log is of the size being searched, which is $m$, not $n$.' },
        { text: '$O(nm)$', correct: false, why: 'That would be a linear scan per query. Binary search halves the range.' },
        { text: '$O(log(nm))$', correct: false, why: 'Each of the $n$ queries does its own search; the costs add up.' },
      ] },
      { type: 'trace', id: 'trace-crossover', prompt: [{ t: 'p', text: 'What does this print?' }], code: `n = 2
while 2 ** n <= n ** 3:
    n += 1
print(n)`, answer: '10',
        why: '$2ⁿ ≤ n³$ holds from $n = 2$ ($4 ≤ 8$) through $n = 9$ ($512 ≤ 729$), and fails at $n = 10$ ($1024 > 1000$). The exponential is smaller for a while and then wins for good: $n³ ∈ O(2ⁿ)$ with $n₀ = 10$.' },
      { type: 'mcq', id: 'mcq-expected', prompt: [{ t: 'p', text: '[Advanced] "Quicksort with a random pivot runs in expected $O(n log n)$ time." What is the expectation taken over?' }], options: [
        { text: 'The algorithm\'s random pivot choices, for every fixed input.', correct: true, why: 'Expected time averages over the algorithm\'s own coin flips; the bound holds for every input, even adversarial ones.' },
        { text: 'A random distribution of input orderings.', correct: false, why: 'That is average-case analysis, which is what deterministic quicksort needs and why it can be attacked with bad inputs.' },
        { text: 'A long sequence of sort calls, with no probability.', correct: false, why: 'That describes amortized analysis.' },
        { text: 'Nothing: "expected" means worst case.', correct: false, why: 'A single run can still be quadratic; it is just very unlikely.' },
      ] },
    ],
    conceptual: [
      { id: 'con-bounds-cases', question: 'Explain the difference between a bound ($O$, $Ω$, $Θ$) and a case (best, worst, average), using linear search. Why is "Big O means worst case" wrong?',
        modelAnswer: [{ t: 'p', text: 'A case picks *which function of $n$* we are talking about: the worst case is the maximum cost over all inputs of size $n$, the best case the minimum, the average case the mean under an assumed distribution. A bound says *how* we describe a function: $O$ bounds it from above up to a constant, eventually; $Ω$ from below; $Θ$ both. The two choices are independent. For linear search, the best case is 1 comparison, so it is $Θ(1)$, and also $O(1)$ and, loosely, $O(n)$; the worst case is $n$, so $Θ(n)$, and in particular $Ω(n)$; the average (target present, uniform) is $(n + 1)/2$, also $Θ(n)$. "Big O means worst case" is wrong because $O$ can bound any of these functions ("the best case is $O(1)$" is a correct statement), and because a worst case can be bounded from below with $Ω$ too. The confusion arises because "the running time is $O(f)$", with no case named, is equivalent to "the worst case is $O(f)$".' }],
        rubric: ['Defines cases as different functions of $n$ (max, min, mean over inputs).', 'Defines $O$/$Ω$/$Θ$ as upper/lower/tight bounds up to constants, eventually.', 'Gives correct best, worst and average for linear search with bounds.', 'Explains that bounds and cases are independent, with an example like "best case is $O(1)$".'] },
      { id: 'con-quantifiers', question: 'In the definition of $O$, why must $c$ be a fixed constant chosen before $n$, and why is the threshold $n₀$ allowed? What would go wrong without each restriction?',
        modelAnswer: [{ t: 'p', text: 'The definition says: there exist $c$ and $n₀$ such that for every $n ≥ n₀$, $f(n) ≤ c · g(n)$. The order matters: $c$ is chosen once and must work for all large $n$. If $c$ could depend on $n$, then any positive $f$ would satisfy $f(n) ≤ c(n) · 1$ with $c(n) = f(n)$, so everything would be $O(1)$ and the notation would carry no information. The constant exists to absorb machine speed and counting conventions, which do not change with $n$. The threshold $n₀$ is allowed because we care about growth for large inputs: small cases can violate the inequality for irrelevant reasons (for example $3n² + 10n + 5 > 4n²$ for $n ≤ 10$, or a formula like $n²/2 − 3n$ being negative for small $n$). Without $n₀$ we would have to pick larger, uglier constants, and some true statements (lower bounds such as $n²/2 − 3n ∈ Ω(n²)$) would become false.' }],
        rubric: ['States the quantifier order (exists $c$, $n₀$; for all $n ≥ n₀$).', 'Explains that $n$-dependent $c$ makes every function $O(1)$.', 'Explains that $n₀$ ignores small cases because only growth matters.', 'Gives an example where a small-$n$ violation or a negative value makes $n₀$ necessary.'] },
    ],
    codingExercises: [
      { id: 'ex-is-witness',
        prompt: [{ t: 'p', text: 'Write `is_witness(f, g, c, n0, up_to)` that returns `True` if $f(n) ≤ c · g(n)$ for every integer $n$ from `n0` to `up_to` inclusive, and `False` otherwise. (Remember: `True` is evidence, not a proof.)' }],
        starterCode: `def is_witness(f, g, c, n0, up_to):
    pass`,
        solution: `def is_witness(f, g, c, n0, up_to):
    return all(f(n) <= c * g(n) for n in range(n0, up_to + 1))`,
        tests: [
          { input: 'is_witness(lambda n: 3*n*n + 10*n + 5, lambda n: n*n, 4, 11, 10000)', expected: 'True' },
          { input: 'is_witness(lambda n: 3*n*n + 10*n + 5, lambda n: n*n, 4, 10, 10000)', expected: 'False' },
          { input: 'is_witness(lambda n: 5*n + 20, lambda n: n, 6, 20, 10000)', expected: 'True' },
          { input: 'is_witness(lambda n: n*n, lambda n: n, 1000, 1, 10000)', expected: 'False' },
        ] },
      { id: 'ex-crossover',
        prompt: [{ t: 'p', text: 'Write `crossover(cost_a, cost_b, limit)` that returns the smallest $n₀$ in $1 … limit$ such that `cost_a(n) > cost_b(n)` for **every** $n$ from $n₀$ to `limit`, or `None` if `cost_a(limit) <= cost_b(limit)`. ("From which size on is algorithm A always the more expensive one?")' }],
        starterCode: `def crossover(cost_a, cost_b, limit):
    pass`,
        solution: `def crossover(cost_a, cost_b, limit):
    if cost_a(limit) <= cost_b(limit):
        return None
    n = limit
    # Invariant: cost_a(m) > cost_b(m) for every m in n..limit
    while n > 1 and cost_a(n - 1) > cost_b(n - 1):
        n -= 1
    return n`,
        tests: [
          { input: 'crossover(lambda n: n * n, lambda n: 100 * n, 1000)', expected: '101' },
          { input: 'crossover(lambda n: 2 ** n, lambda n: n ** 3, 100)', expected: '10' },
          { input: 'crossover(lambda n: n, lambda n: 2 * n, 50)', expected: 'None' },
          { input: 'crossover(lambda n: n + 1, lambda n: n, 30)', expected: '1' },
        ] },
    ],
    masteryChallenge: {
      id: 'asymptotic-notation/find-peak', title: 'Find a peak in O(log n)', level: 'interview', patterns: ['binary-search'],
      statement: [
        { t: 'p', text: 'A **peak** is an index `i` whose value is larger than its neighbours: `a[i] > a[i - 1]` and `a[i] > a[i + 1]`, where positions outside the list count as $−∞$. Adjacent elements are never equal. Return the index of **any** peak.' },
        { t: 'p', text: 'The list is *not* sorted, yet your solution must have a worst case of $O(log n)$. Give the best and worst case of both your solutions, and prove that the fast one is correct.' },
      ],
      examples: [
        { input: 'a = [1, 2, 3, 1]', output: '2' },
        { input: 'a = [1, 2, 1, 3, 5, 6, 4]', output: '1 or 5', explanation: 'Both are peaks; either answer is accepted.' },
        { input: 'a = [5]', output: '0' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁶$', '`a[i] != a[i + 1]` for all valid `i`.'],
      hints: [
        'The linear scan returns the first `i` with `a[i] > a[i + 1]`. Why must that be a peak? What are its best and worst cases?',
        'Look at a middle index `mid` and its right neighbour. If `a[mid] < a[mid + 1]`, the values go *up* to the right. Must there be a peak somewhere to the right?',
        'Walking right from `mid + 1`, the values either keep rising until the end (the last element is then a peak, because $−∞$ follows it) or they fall at some point (the top before the first fall is a peak).',
        'Keep the invariant "there is a peak in `lo..hi`". Move `lo = mid + 1` when going up, `hi = mid` otherwise. Stop when `lo == hi`.',
      ],
      bruteForce: {
        idea: 'Scan for the first index whose right neighbour is smaller (or which is the last index).',
        code: `def find_peak(a):
    for i in range(len(a) - 1):
        if a[i] > a[i + 1]:
            return i
    return len(a) - 1`,
        time: 'best $Θ(1)$, worst $Θ(n)$ (a strictly increasing list)', space: '$O(1)$',
      },
      optimized: {
        idea: 'Binary search on the slope: always move towards the higher neighbour.',
        code: `def find_peak(a):
    lo, hi = 0, len(a) - 1
    # Invariant: a peak of a lies in lo..hi, and
    #            (lo == 0 or a[lo - 1] < a[lo]) and (hi == n - 1 or a[hi] > a[hi + 1])
    while lo < hi:
        mid = (lo + hi) // 2
        if a[mid] < a[mid + 1]:
            lo = mid + 1        # rising: a peak exists to the right of mid
        else:
            hi = mid            # falling: mid itself or something to its left
    return lo`,
        time: 'best and worst $Θ(log n)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Brute force.** The first `i` with `a[i] > a[i + 1]` has `a[i - 1] < a[i]` (otherwise `i - 1` would have been returned), so it is a peak; if no fall exists the list rises throughout and the last element is a peak. Best case $Θ(1)$ (`a[0] > a[1]`), worst $Θ(n)$ (increasing list). So it is $O(n)$, and not $Θ(n)$ for all inputs.' },
        { t: 'p', text: '**Invariant of the fast version:** the range `lo..hi` has a "wall" on each side: either it touches the end of the list ($−∞$ beyond) or the outside neighbour is smaller than the boundary element. *Any range with walls on both sides contains a peak*: its largest element is larger than its neighbours inside the range (it is the maximum, and values are distinct neighbours) and larger than the outside neighbours (the walls). Initially `0..n-1` touches both ends. ✓' },
        { t: 'p', text: '**Maintenance.** In the loop $lo ≤ mid < hi$, so `mid + 1` is in range. If `a[mid] < a[mid + 1]`, set `lo = mid + 1`: the new left wall is exactly `a[mid] < a[mid + 1]`, and the right wall is unchanged. Otherwise `a[mid] > a[mid + 1]` (no equal neighbours): set `hi = mid`, and the new right wall is `a[mid] > a[mid + 1]`. **Termination:** $hi − lo$ strictly decreases (both updates move past or onto `mid`, and `mid < hi`), and at least halves. At exit `lo == hi`: a one-element range with walls on both sides, so `a[lo]` is a peak. ∎' },
        { t: 'p', text: '**Cases.** The range halves every iteration whatever the values are, so every input takes $⌈log₂ n⌉$ iterations: best and worst case are both $Θ(log n)$, and the running time is $Θ(log n)$ outright. Binary search needs a reason to discard half, not sortedness; here the reason is the slope.' },
      ],
      tests: [
        { input: 'find_peak([1, 2, 3, 1])', expected: '2' },
        { input: 'find_peak([1, 2, 1, 3, 5, 6, 4]) in (1, 5)', expected: 'True' },
        { input: 'find_peak([5])', expected: '0' },
        { input: 'find_peak([1, 2, 3, 4])', expected: '3' },
        { input: 'find_peak([4, 3, 2, 1])', expected: '0' },
      ],
    },
  },

  // M — summary sheet
  summary: {
    keyIdeas: [
      '$f ∈ O(g)$: **exists** $c > 0$, $n₀$ with $f(n) ≤ c · g(n)$ for all $n ≥ n₀$. Upper bound, up to a constant, eventually. $(c, n₀)$ is a **witness**; it is not unique.',
      '$f ∈ Ω(g)$: eventually $f ≥ c · g$. $f ∈ Θ(g)$: eventually $c₁ g ≤ f ≤ c₂ g$, i.e. both $O$ and $Ω$. $f ∈ O(g) ⟺ g ∈ Ω(f)$.',
      'Prove with a witness (enlarge terms for $O$, drop non-negative terms for $Ω$); disprove by contradiction: $f/g$ unbounded means no $c$ works. $c$ may never depend on $n$.',
      'Rules: constant factors vanish; $f + g ∈ Θ(max(f, g))$; products multiply; transitivity; degree-$d$ polynomial $∈ Θ(nᵈ)$; log bases are constant factors; exponential bases are not ($4ⁿ ∉ O(2ⁿ)$, $2ⁿ⁺¹ ∈ Θ(2ⁿ)$).',
      'Hierarchy: $1 < log n < (log n)ᵏ < n^ε < n < n log n < nᵏ < bⁿ < n! $. Every power beats every log; every exponential beats every polynomial, eventually.',
      '**Cases** are functions: worst = max over inputs of size $n$, best = min, average = mean under a stated distribution. Linear search: 1, $n$, $(n + 1)/2$.',
      '**Bounds and cases are independent.** "The running time is $O(f)$" = worst case $O(f)$; "is $Ω(f)$" = best case $Ω(f)$; a single $Θ$ only when best and worst match.',
      'Keep every variable: $O(n + m)$, $O(n log m)$, $O(r + c)$. Do not collapse to $n$.',
      'Notation hides $c$ and $n₀$: $n²$ beats $100 n log n$ below $n = 997$. Use growth to pick the family, measurements to pick within it.',
      '[Advanced] Limit test: $f/g → 0$ ⇒ $o$; positive constant ⇒ $Θ$; $∞$ ⇒ $ω$. Growth rates are not totally ordered. Average (inputs) ≠ expected (coin flips) ≠ amortized (sequences).',
    ],
    complexity: [
      { operation: 'Linear search', best: '$Θ(1)$', average: '$(n + 1)/2$', worst: '$Θ(n)$', why: 'Target first; target last or absent; uniform position.' },
      { operation: 'Binary search', best: '$Θ(1)$', worst: '$Θ(log n)$', why: 'Halving range; $Ω(log n)$ is optimal for comparison search.' },
      { operation: 'All-pairs check with early exit', best: '$Θ(1)$', worst: '$Θ(n²)$', why: 'First pair matches; no pair matches.' },
      { operation: 'Find a peak (binary search on slope)', best: '$Θ(log n)$', worst: '$Θ(log n)$', why: 'The range halves regardless of values.' },
    ],
    templates: [
      { id: 'tpl-proof-o', title: 'Shape of a Big-O proof', lang: 'text', code: `Claim:   f(n) in O(g(n))
Choose:  n0 = ...        (often 1)
Bound:   for n >= n0, each term of f is <= (constant) * g(n)
Add:     f(n) <= (sum of constants) * g(n) = c * g(n)
So (c, n0) is a witness.` },
      { id: 'tpl-disproof-o', title: 'Shape of a disproof', lang: 'text', code: `Claim:   f(n) not in O(g(n))
Assume:  f(n) <= c * g(n) for all n >= n0
Divide:  f(n) / g(n) <= c for all n >= n0
Break:   f(n) / g(n) is unbounded, so pick n >= n0 with f(n) / g(n) > c
Contradiction.` },
    ],
  },

  flashcards: [
    { id: 'fc-def-o', front: 'Definition of $f ∈ O(g)$?', back: 'There exist $c > 0$ and $n₀$ with $f(n) ≤ c · g(n)$ for every $n ≥ n₀$.' },
    { id: 'fc-def-omega', front: 'Definition of $f ∈ Ω(g)$?', back: 'There exist $c > 0$ and $n₀$ with $f(n) ≥ c · g(n)$ for every $n ≥ n₀$.' },
    { id: 'fc-def-theta', front: 'Definition of $f ∈ Θ(g)$?', back: 'There exist $c₁, c₂ > 0$ and $n₀$ with $c₁ g(n) ≤ f(n) ≤ c₂ g(n)$ for every $n ≥ n₀$. Equivalently, $O$ and $Ω$.' },
    { id: 'fc-witness', front: 'A witness for $3n² + 10n + 5 ∈ O(n²)$?', back: '$(c, n₀) = (18, 1)$, or $(4, 11)$.' },
    { id: 'fc-disprove', front: 'How do you prove $f ∉ O(g)$?', back: 'Assume a witness, divide by $g$, and show $f/g$ is unbounded, so some $n ≥ n₀$ exceeds $c$.' },
    { id: 'fc-sum-rule', front: 'Why is $f + g ∈ Θ(max(f, g))$?', back: '$max ≤ f + g ≤ 2 · max$ for non-negative functions.' },
    { id: 'fc-exponents', front: 'Is $2ⁿ⁺¹ ∈ Θ(2ⁿ)$? Is $2²ⁿ ∈ O(2ⁿ)$?', back: 'Yes ($2 · 2ⁿ$). No ($4ⁿ/2ⁿ = 2ⁿ$ is unbounded).' },
    { id: 'fc-logbase', front: 'Why is the log base irrelevant in Big O?', back: '$log_a n = log_b n / log_b a$: a constant factor.' },
    { id: 'fc-cases', front: 'Define best, worst and average case.', back: 'Min, max and (distribution-weighted) mean of the cost over all inputs of size $n$.' },
    { id: 'fc-bounds-cases', front: 'Are "Big O" and "worst case" the same?', back: 'No. $O$ is a kind of bound; worst case is a function. Any case can be bounded with $O$, $Ω$ or $Θ$.' },
    { id: 'fc-running-time', front: '"The running time is $Ω(f)$" (no case named) means?', back: 'Every input of size $n$ costs $Ω(f)$, i.e. the best case is $Ω(f)$.' },
    { id: 'fc-linear-avg', front: 'Average comparisons of linear search (present, uniform)?', back: '$(n + 1)/2$.' },
    { id: 'fc-crossover', front: 'Below which $n$ does $n²$ beat $100 n log₂ n$?', back: '997: constants and thresholds are what the notation hides.' },
    { id: 'fc-little-o', front: 'Little o versus big O?', back: '$O$: *some* $c$ works. $o$: *every* $c > 0$ works eventually, i.e. $f/g → 0$.' },
    { id: 'fc-expected', front: 'Average case vs expected vs amortized?', back: 'Average: over input distribution. Expected: over the algorithm\'s random choices, every input. Amortized: over a sequence of operations, worst case.' },
  ],
};
