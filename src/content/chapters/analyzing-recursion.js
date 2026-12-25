// Chapter 11 · Analyzing Recursion: Recurrences and the Master Theorem. Data only (schema v1): no functions, no markup.
export default {
  schemaVersion: 1,
  id: 'analyzing-recursion',

  // A — objectives
  objectives: [
    'Write the **recurrence** for a recursive function: the cost of one call\'s own work plus the cost of its recursive calls, with a base case.',
    'Solve simple recurrences by **unrolling** them into a sum, and evaluate the sum with the series from [Chapter 4](#math-foundations).',
    'Draw a **recursion tree**, compute the cost of each level, and recognize the three regimes: the root dominates, every level is equal, or the leaves dominate.',
    'Prove a guessed bound by **substitution** (induction), strengthen the hypothesis when the first attempt fails, and spot the classic invalid "proof" with Big-O inside the induction.',
    'State and apply the **Master Theorem** for $T(n) = aT(n/b) + f(n)$, explain why it holds, and recognize the recurrences it does not cover.',
    'Solve **subtract-and-conquer** recurrences such as $T(n) = 2T(n − 1) + 1$ and bound naive Fibonacci between $√2ⁿ$ and $2ⁿ$.',
    'Analyze the **space** of a recursive function with a recurrence that takes the maximum over children, not the sum.',
    'Handle unequal splits with the recursion tree or Akra–Bazzi, and change variables to solve $T(n) = 2T(√n) + log n$. [Advanced]',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'recursion': 'Base case, recursive case, the call tree and the difference between the number of calls (time) and the depth (stack space). This chapter turns those counts into formulas.',
    'asymptotic-notation': 'The definitions of $O$, $Ω$ and $Θ$ with a witness $(c, n₀)$. Substitution proofs are proofs of exactly these definitions, and the main trap in them is forgetting that $c$ must stay fixed.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'A manager receives a task, splits it into two halves, hands each half to an assistant, and then spends an hour combining their results. Each assistant does the same with their half, and so on, until a task is small enough to do alone. How long does the whole organization take? You cannot answer by looking at one person: each person\'s time depends on their assistants\' time, which depends on *their* assistants\'. The cost is defined in terms of itself.' },
    { t: 'p', text: 'Recursive code has the same problem. For a loop you counted iterations and multiplied by the cost of the body ([Chapter 6](#time-complexity)). For a recursive function, the "body" contains calls to the function itself, so its cost $T(n)$ is described by an equation in which $T$ appears on both sides, such as $T(n) = 2T(n/2) + n$. Such an equation is called a **recurrence**, and solving it means finding a formula for $T(n)$ without $T$ on the right.' },
    { t: 'p', text: 'This chapter teaches four ways to solve recurrences: unrolling, recursion trees, substitution and the Master Theorem. They are the analysis tools for everything recursive in this course: [Merge Sort](#merge-sort), [Quick Sort](#quick-sort), tree algorithms and [Divide and Conquer](#divide-and-conquer) in general.' },
    { t: 'predict', prompt: 'A function on $n$ items makes **two** recursive calls on halves ($n/2$ items each) and does **constant** extra work per call. Is its running time $Θ(log n)$, $Θ(n)$ or $Θ(n log n)$?', accept: ['θ(n)', 'theta(n)', 'o(n)', 'n', 'linear', 'Θ(n)'], placeholder: 'Θ(…)', explain: '**$Θ(n)$.** The calls form a tree: 1 call at the top, then 2, 4, …, down to $n$ calls on single items. In total about $2n$ calls, each doing constant work. "Divide in half" does not by itself mean a logarithm: one call on a half gives $Θ(log n)$ (binary search), two calls on halves with linear extra work give $Θ(n log n)$ (merge sort), and two calls with constant extra work give $Θ(n)$.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'from-code', title: 'From code to a recurrence', label: 'essential',
      blocks: [
        { t: 'p', text: 'Let $T(n)$ be the worst-case running time on an input of size $n$. Look at **one** call and split its work into two parts:' },
        { t: 'list', items: [
          '**the recursive calls**: for each one, write $T$ of its input size;',
          '**everything else** the call does itself: comparisons, arithmetic, loops, slicing, merging. Call it $f(n)$.',
        ] },
        { t: 'p', text: 'Then $T(n) = $ (sum of the recursive calls\' costs) $+ f(n)$, together with a **base case**, usually $T(n) = Θ(1)$ for $n$ below some constant. Some examples, with $c$ a constant:' },
        { t: 'table', head: ['Function', 'One call does', 'Recurrence'], rows: [
          ['`fact(n)`', 'one call on $n − 1$, one multiplication', '$T(n) = T(n − 1) + c$'],
          ['recursive binary search (indices)', 'one call on half, one comparison', '$T(n) = T(n/2) + c$'],
          ['binary search passing **slices**', 'one call on half, a slice of $n/2$ elements', '$T(n) = T(n/2) + cn$'],
          ['`max_halves` ([Recursion](#recursion))', 'two calls on halves, one comparison', '$T(n) = 2T(n/2) + c$'],
          ['merge sort', 'two calls on halves, a merge of $n$ elements', '$T(n) = 2T(n/2) + cn$'],
          ['recursive sum passing `a[1:]`', 'one call on $n − 1$, a slice of $n − 1$ elements', '$T(n) = T(n − 1) + cn$'],
          ['Tower of Hanoi', 'two calls on $n − 1$, one move', '$T(n) = 2T(n − 1) + c$'],
          ['naive Fibonacci', 'calls on $n − 1$ and $n − 2$, one addition', '$T(n) = T(n − 1) + T(n − 2) + c$'],
        ], caption: 'The number of recursive calls, their sizes, and the non-recursive work: those three facts are the whole recurrence.' },
        { t: 'p', text: 'Three rules keep recurrences honest. **Count every call actually made**: `power(x, n // 2) * power(x, n // 2)` is two calls, $2T(n/2)$, even though they compute the same thing. **Count the hidden work**: a slice, a `+` of lists, `in` on a list or a `sorted` call inside the function belongs to $f(n)$. **Write $n/2$ for $⌊n/2⌋$ or $⌈n/2⌉$**: for the recurrences in this course rounding does not change the $Θ$ answer (the advanced section explains why), and dropping it keeps the algebra readable. When exact values matter, we take $n$ to be a power of 2.' },
      ],
    },
    {
      id: 'unrolling', title: 'Method 1: unrolling', label: 'essential',
      blocks: [
        { t: 'p', text: '**Unrolling** (also called the iteration method) substitutes the recurrence into itself until a pattern appears, then follows the pattern down to the base case. It works best when there is one recursive call.' },
        { t: 'formula', text: 'T(n) = T(n − 1) + c = T(n − 2) + 2c = T(n − 3) + 3c = … = T(n − k) + kc', caption: 'After $k$ steps. The base case is reached at $k = n$: $T(n) = T(0) + cn = Θ(n)$. This is `fact`.' },
        { t: 'p', text: 'When the extra work depends on the size, the pattern is a sum. For $T(n) = T(n − 1) + cn$ (recursion passing slices):' },
        { t: 'formula', text: 'T(n) = cn + c(n − 1) + c(n − 2) + … + c · 1 + T(0) = c · n(n + 1)/2 + T(0) = Θ(n²)', caption: 'The arithmetic series from [Chapter 4](#math-foundations). One innocent slice turns a linear recursion quadratic.' },
        { t: 'p', text: 'For halving, the size after $k$ steps is $n/2ᵏ$, and the base case $n/2ᵏ = 1$ is reached at $k = log₂ n$:' },
        { t: 'formula', text: 'T(n) = T(n/2) + c = T(n/4) + 2c = … = T(n/2ᵏ) + kc = T(1) + c · log₂ n = Θ(log n)', caption: 'Binary search with indices.' },
        { t: 'formula', text: 'T(n) = T(n/2) + cn = cn + cn/2 + cn/4 + … + c · 1 ≤ 2cn  ⇒  T(n) = Θ(n)', caption: 'Binary search with slices: a geometric series with ratio 1/2 is less than twice its first term. Slicing makes a $Θ(log n)$ search $Θ(n)$.' },
        { t: 'formula', text: 'T(n) = 2T(n − 1) + c = 4T(n − 2) + 3c = 8T(n − 3) + 7c = … = 2ⁿ T(0) + (2ⁿ − 1)c = Θ(2ⁿ)', caption: 'Tower of Hanoi. Two calls on $n − 1$ double the work at every step.' },
        { t: 'callout', tone: 'tip', title: 'Check the guess on small values', blocks: [
          { t: 'p', text: 'Unrolling produces a *pattern*, and a pattern spotted after three steps can be wrong. Before trusting it, compute $T(1), T(2), T(4), T(8)$ directly from the recurrence and compare with the formula, or prove the formula by induction (method 3). *The code* section does the comparison by machine.' },
        ] },
      ],
    },
    {
      id: 'recursion-tree', title: 'Method 2: the recursion tree', label: 'essential',
      blocks: [
        { t: 'p', text: 'When a call makes several recursive calls, unrolling gets messy. Draw the calls instead. A **recursion tree** has one node per call, labelled with the non-recursive work of that call; the children of a node are the calls it makes. The total cost $T(n)$ is the sum of all labels. The trick is to add them **level by level**.' },
        { t: 'figure', diagram: { kind: 'tree', root: 'r', nodes: [
          { id: 'r', label: 'n', children: ['a', 'b'] },
          { id: 'a', label: 'n/2', children: ['c', 'd'] }, { id: 'b', label: 'n/2', children: ['e', 'f'] },
          { id: 'c', label: 'n/4' }, { id: 'd', label: 'n/4' }, { id: 'e', label: 'n/4' }, { id: 'f', label: 'n/4' },
        ] }, caption: 'The top of the recursion tree of $T(n) = 2T(n/2) + n$ (merge sort). Each node shows its own work. Level 0 costs $n$; level 1 costs $n/2 + n/2 = n$; level 2 costs $4 · n/4 = n$. Every level costs $n$.' },
        { t: 'p', text: 'For $T(n) = 2T(n/2) + cn$: level $j$ has $2ʲ$ nodes, each on an input of size $n/2ʲ$ doing $c · n/2ʲ$ work. The level costs $2ʲ · cn/2ʲ = cn$. Sizes halve until they reach 1, at level $log₂ n$, so there are $log₂ n + 1$ levels. Total: $cn(log₂ n + 1) = Θ(n log n)$.' },
        { t: 'p', text: 'The same tree shape with different labels gives different answers, and the reason is always the **ratio between consecutive levels**:' },
        { t: 'table', head: ['Recurrence', 'Cost of level $j$', 'Ratio', 'Sum', 'Who dominates'], rows: [
          ['$2T(n/2) + cn²$', '$2ʲ · c(n/2ʲ)² = cn²/2ʲ$', '$1/2$, shrinking', '$≤ 2cn²$', 'the **root**: $Θ(n²)$'],
          ['$2T(n/2) + cn$', '$2ʲ · cn/2ʲ = cn$', '$1$, equal', '$cn(log₂ n + 1)$', '**all levels**: $Θ(n log n)$'],
          ['$2T(n/2) + c$', '$2ʲ · c$', '$2$, growing', '$c(2n − 1)$', 'the **leaves**: $Θ(n)$'],
        ], caption: 'Three regimes. The levels form a geometric series, and a geometric series is dominated by its largest term, unless all terms are equal, in which case it is (number of levels) × (one term).' },
        { t: 'callout', tone: 'note', title: 'The one fact behind every recursion tree', blocks: [
          { t: 'p', text: 'For a geometric series $1 + r + r² + … + rᵏ$ with a constant ratio $r > 0$: if $r < 1$, the sum is less than $1/(1 − r)$, a constant, so $Θ(1)$ times the **first** term. If $r > 1$, the sum is less than $rᵏ · r/(r − 1)$, so $Θ$ of the **last** term. If $r = 1$, the sum is $k + 1$ times the common term. ([Chapter 4](#math-foundations) proved the formula.) A recursion tree is solved once you know the ratio between levels.' },
        ] },
        { t: 'p', text: 'Recursion trees are the most useful method in practice. They need no formula to memorize, they show *why* the answer is what it is, and they handle shapes the Master Theorem does not (worked example 4 has two calls of different sizes).' },
      ],
    },
    {
      id: 'substitution', title: 'Method 3: substitution (guess and prove)', label: 'essential',
      blocks: [
        { t: 'p', text: 'Unrolling and trees *find* an answer. **Substitution** *proves* one: guess a bound, then prove it by induction on $n$, substituting the guess for the recursive terms. Example: $T(1) = 1$ and $T(n) = 2T(n/2) + n$ for $n$ a power of 2. The tree suggested $n log₂ n + n$.' },
        { t: 'callout', tone: 'proof', title: 'T(n) = n log₂ n + n for every power of two n ≥ 1', blocks: [
          { t: 'p', text: '**Base**, $n = 1$: $T(1) = 1$ and $1 · log₂ 1 + 1 = 0 + 1 = 1$. ✓' },
          { t: 'p', text: '**Step.** Let $n ≥ 2$ be a power of 2 and assume the formula for $n/2$. Then $T(n) = 2T(n/2) + n = 2((n/2) log₂(n/2) + n/2) + n = n(log₂ n − 1) + n + n = n log₂ n + n$. ✓ ∎' },
        ] },
        { t: 'p', text: 'For a Big-O bound we prove an inequality $T(n) ≤ c · g(n)$ for one **fixed** constant $c$. That word *fixed* is where most mistakes happen.' },
        { t: 'callout', tone: 'counterexample', title: 'An invalid proof that 2T(n/2) + n is O(n)', blocks: [
          { t: 'p', text: '"Assume $T(n/2) = O(n/2)$. Then $T(n) = 2 · O(n/2) + n = O(n) + n = O(n)$." Every step looks plausible, and the conclusion is false: $T(n) = n log₂ n + n$ is not $O(n)$.' },
          { t: 'p', text: '**The flaw:** the statement being proved by induction is "$T(n) ≤ cn$" with a specific $c$. Substituting the hypothesis gives $T(n) ≤ 2c(n/2) + n = cn + n$, and $cn + n ≤ cn$ is false. Writing $O(·)$ instead of $c$ hid that the constant grew by 1 at every level: after $log₂ n$ levels it is $log₂ n$, not a constant. **Rule:** inside an induction, never write $O$; write the explicit constant and show the *same* constant comes out.' },
        ] },
        { t: 'p', text: 'Sometimes the right bound fails for a technical reason, and the fix is to prove something **stronger**. Take $T(1) = 1$, $T(n) = 2T(n/2) + 1$. The tree says $Θ(n)$. Try $T(n) ≤ cn$: the step gives $2c(n/2) + 1 = cn + 1$, which is not $≤ cn$. The leftover is a constant, one smaller term. Subtract a lower-order term from the guess: **$T(n) ≤ cn − 1$**. Step: $2(c · n/2 − 1) + 1 = cn − 1$. ✓ Base: $T(1) = 1 ≤ c − 1$ needs $c ≥ 2$. So $T(n) ≤ 2n − 1$, and in fact $T(n) = 2n − 1$ exactly. A stronger statement is easier to prove here because the hypothesis it gives you is stronger too.' },
      ],
    },
    {
      id: 'master', title: 'Method 4: the Master Theorem', label: 'essential',
      blocks: [
        { t: 'p', text: 'Most divide-and-conquer recurrences have the form $T(n) = aT(n/b) + f(n)$: $a$ calls, each on $1/b$ of the input, plus $f(n)$ work to divide and combine. The recursion tree of such a recurrence has $a$ children per node and depth $log_b n$, so the number of **leaves** is $a^(log_b n) = n^(log_b a)$ (both equal $e^(ln a · ln n / ln b)$). The Master Theorem compares the root\'s work $f(n)$ with the leaves\' total $n^(log_b a)$; the larger one wins.' },
        { t: 'callout', tone: 'note', title: 'Master Theorem, simplified form (polynomial f)', blocks: [
          { t: 'p', text: 'Let $a ≥ 1$ and $b > 1$ be constants, $d ≥ 0$, and $T(n) = aT(n/b) + Θ(nᵈ)$ with $T(n) = Θ(1)$ for small $n$. Compare $a$ with $bᵈ$:' },
          { t: 'list', items: [
            '$a < bᵈ$ (the root dominates): $T(n) = Θ(nᵈ)$.',
            '$a = bᵈ$ (every level equal): $T(n) = Θ(nᵈ log n)$.',
            '$a > bᵈ$ (the leaves dominate): $T(n) = Θ(n^(log_b a))$.',
          ] },
        ] },
        { t: 'callout', tone: 'proof', title: 'Why: the levels are a geometric series with ratio a / bᵈ', blocks: [
          { t: 'p', text: 'Level $j$ of the tree has $aʲ$ nodes, each of size $n/bʲ$ doing $c(n/bʲ)ᵈ$ work. The level costs $aʲ · c · nᵈ/bʲᵈ = cnᵈ · (a/bᵈ)ʲ$. So the levels form a geometric series with first term $cnᵈ$ and ratio $r = a/bᵈ$, over $log_b n + 1$ levels.' },
          { t: 'p', text: '**$r < 1$:** the sum is $Θ$ of the first term, $Θ(nᵈ)$. **$r = 1$:** every level costs $cnᵈ$, and there are $log_b n + 1$ of them: $Θ(nᵈ log n)$. **$r > 1$:** the sum is $Θ$ of the last term, $cnᵈ · r^(log_b n) = cnᵈ · a^(log_b n) / (bᵈ)^(log_b n) = cnᵈ · n^(log_b a) / nᵈ = c · n^(log_b a)$: the leaves. ∎' },
        ] },
        { t: 'table', head: ['Recurrence', '$a$, $b$, $d$', 'Compare', 'Solution', 'Example'], rows: [
          ['$T(n/2) + 1$', '1, 2, 0', '$1 = 2⁰$', '$Θ(log n)$', 'binary search'],
          ['$T(n/2) + n$', '1, 2, 1', '$1 < 2$', '$Θ(n)$', 'binary search with slices'],
          ['$2T(n/2) + 1$', '2, 2, 0', '$2 > 1$', '$Θ(n)$', '`max_halves`, tree traversal'],
          ['$2T(n/2) + n$', '2, 2, 1', '$2 = 2$', '$Θ(n log n)$', 'merge sort'],
          ['$2T(n/2) + n²$', '2, 2, 2', '$2 < 4$', '$Θ(n²)$', 'a quadratic combine step'],
          ['$3T(n/2) + n$', '3, 2, 1', '$3 > 2$', '$Θ(n^(log₂ 3)) ≈ Θ(n^1.585)$', 'Karatsuba multiplication'],
          ['$4T(n/2) + n$', '4, 2, 1', '$4 > 2$', '$Θ(n²)$', 'schoolbook multiplication split in halves'],
          ['$7T(n/2) + n²$', '7, 2, 2', '$7 > 4$', '$Θ(n^(log₂ 7)) ≈ Θ(n^2.807)$', 'Strassen matrix multiplication'],
        ], caption: 'Compare $a$ with $bᵈ$ as integers. The exponent $log_b a$ matters only in the third case.' },
        { t: 'p', text: 'The last three rows show why the theorem matters for algorithm design. Multiplying two $n$-digit numbers by splitting each in half needs four half-size products, $4T(n/2) + n = Θ(n²)$: no better than school. Karatsuba found a way to use **three**, and $3T(n/2) + n = Θ(n^1.585)$. Reducing $a$ by one changed the exponent. Python itself uses Karatsuba to multiply large integers.' },
        { t: 'h', text: 'The general form', label: 'advanced' },
        { t: 'p', text: 'For any $f(n)$, compare it with $n^(log_b a)$. (1) If $f(n) = O(n^(log_b a − ε))$ for some $ε > 0$, then $T(n) = Θ(n^(log_b a))$. (2) If $f(n) = Θ(n^(log_b a) logᵏ n)$ with $k ≥ 0$, then $T(n) = Θ(n^(log_b a) logᵏ⁺¹ n)$. (3) If $f(n) = Ω(n^(log_b a + ε))$ for some $ε > 0$ **and** $a f(n/b) ≤ k f(n)$ for some constant $k < 1$ and all large $n$ (the *regularity condition*: the root really is heavier than its children together), then $T(n) = Θ(f(n))$. Case 2 with $k ≥ 1$ covers, for example, $2T(n/2) + n log n = Θ(n log² n)$.' },
        { t: 'h', text: 'When the Master Theorem does not apply' },
        { t: 'list', items: [
          '**Subtract, not divide:** $T(n) = T(n − 1) + n$ or $2T(n − 1) + 1$. There is no $b$. Unroll instead (next section).',
          '**Unequal parts:** $T(n) = T(n/3) + T(2n/3) + n$. Use a recursion tree (worked example 4) or Akra–Bazzi.',
          '**$a$ not a constant, or $a < 1$:** $T(n) = √n · T(√n) + n$, or $T(n) = ½ T(n/2) + n$ (not a real recursion).',
          '**$f(n)$ in a gap between the cases:** $T(n) = 2T(n/2) + n / log n$. Here $f(n)$ is smaller than $n^(log₂ 2) = n$, but not by a polynomial factor $n^ε$, so case 1 does not apply; the tree gives $Θ(n log log n)$.',
        ] },
      ],
    },
    {
      id: 'subtract', title: 'Subtract-and-conquer recurrences', label: 'essential',
      blocks: [
        { t: 'p', text: 'Recurrences that shrink by subtraction, $T(n) = a T(n − b) + f(n)$, are solved by unrolling. There are two regimes, and the difference between them is enormous:' },
        { t: 'list', items: [
          '**One call ($a = 1$):** the recursion is a chain of $n/b$ calls, and $T(n)$ is the sum of $f$ along the chain. For $f(n) = Θ(nᵈ)$: $T(n) = Θ(nᵈ⁺¹)$. So $T(n − 1) + 1 = Θ(n)$ and $T(n − 1) + n = Θ(n²)$.',
          '**Several calls ($a > 1$):** the number of calls multiplies by $a$ every time the size drops by $b$, so it reaches $a^(n/b)$: exponential. $2T(n − 1) + 1 = Θ(2ⁿ)$ (Hanoi), $3T(n − 1) + 1 = Θ(3ⁿ)$. For $f(n) = O(nᵈ)$ the bound is $O(nᵈ a^(n/b))$.',
        ] },
        { t: 'p', text: '**Naive Fibonacci**, $T(n) = T(n − 1) + T(n − 2) + c$, has two calls of different sizes. It can be **sandwiched**. $T$ is increasing, so replacing $T(n − 2)$ by the larger $T(n − 1)$ gives an upper bound, and replacing $T(n − 1)$ by the smaller $T(n − 2)$ gives a lower bound:' },
        { t: 'formula', text: '2T(n − 2) + c  ≤  T(n)  ≤  2T(n − 1) + c    ⇒    Ω(2^(n/2))  ≤  T(n)  ≤  O(2ⁿ)', caption: 'The lower recurrence halves the depth: $2^(n/2) = √2ⁿ ≈ 1.414ⁿ$. The upper one is Hanoi.' },
        { t: 'p', text: 'So naive Fibonacci is exponential, with base between 1.414 and 2. The exact answer is $Θ(φⁿ)$ with $φ = (1 + √5)/2 ≈ 1.618$: with $c = 1$ and $T(0) = T(1) = 1$ (counting calls), $U(n) = T(n) + 1$ satisfies $U(n) = U(n − 1) + U(n − 2)$ with $U(0) = U(1) = 2$, so $U(n) = 2F(n + 1)$ and $T(n) = 2F(n + 1) − 1$, the call count found in [Recursion](#recursion). Sandwiching is the general tool when an exact solution is out of reach: two simpler recurrences, one above and one below.' },
      ],
    },
    {
      id: 'space', title: 'Space recurrences: a maximum, not a sum', label: 'essential',
      blocks: [
        { t: 'p', text: 'Time adds up over **all** calls. Space does not, because a call\'s recursive calls run **one after another**: when the second starts, the first has returned and its memory has been freed ([Chapter 8](#space-complexity)). So the peak space of a call is its own memory plus the **largest** peak among its children:' },
        { t: 'formula', text: 'S(n) = (memory held by this call while its children run) + max over children of S(child size)', caption: 'For constant-size frames this is just (maximum depth) × (frame size).' },
        { t: 'list', items: [
          '**Naive Fibonacci:** $S(n) = c + max(S(n − 1), S(n − 2)) = c + S(n − 1) = Θ(n)$, although $T(n)$ is exponential.',
          '**`max_halves`:** $S(n) = c + S(n/2) = Θ(log n)$, although $T(n) = Θ(n)$.',
          '**Merge sort with slices:** while the second recursive call runs, the call holds its two slices and the finished left half, $Θ(n)$ references. $S(n) = cn + S(n/2) = Θ(n)$, not $Θ(n log n)$: the slices along *one* path are $n + n/2 + n/4 + … ≤ 2n$.',
          '**Binary search with slices:** $S(n) = cn + S(n/2) = Θ(n)$, against $Θ(log n)$ stack (or $O(1)$ for the loop) with indices.',
        ] },
        { t: 'p', text: 'The common error is to multiply the space per call by the number of calls, which treats memory like time. Ask instead: *at the deepest moment, what is alive?* One root-to-leaf path of frames, plus whatever each frame on that path is still holding.' },
      ],
    },
    {
      id: 'checking', title: 'Theory versus practice: checking an analysis', label: 'essential',
      blocks: [
        { t: 'p', text: 'A recurrence solution predicts how cost **grows**, which you can test with the doubling ratio from [Chapter 6](#time-complexity): measure (or count) the cost at $n$ and $2n$ and divide.' },
        { t: 'table', head: ['Solution', 'Cost ratio when $n$ doubles', 'Why'], rows: [
          ['$Θ(log n)$', 'adds a constant (ratio → 1)', '$log(2n) = log n + 1$'],
          ['$Θ(n)$', '2', 'linear'],
          ['$Θ(n log n)$', 'slightly above 2, approaching 2', '$2n log(2n) / (n log n) = 2(1 + 1/log₂ n)$'],
          ['$Θ(n^1.585)$', 'about 3', '$2^(log₂ 3) = 3$: the number of subproblems'],
          ['$Θ(n²)$', '4', '$2² = 4$'],
          ['$Θ(2ⁿ)$', 'squares (adding 1 to $n$ doubles it)', 'exponential'],
        ], caption: 'For $T(n) = aT(n/2) + f(n)$ with the leaves dominating, the doubling ratio tends to $a$, the number of recursive calls.' },
        { t: 'p', text: 'Two cautions. First, the Master Theorem hides constants just as Big-O does. Strassen\'s $Θ(n^2.807)$ matrix multiplication beats the $Θ(n³)$ schoolbook method only for large matrices (practical crossovers are in the hundreds or thousands, depending on the machine), and CPython switches from schoolbook to Karatsuba multiplication only for integers above 70 internal 30-bit digits (about 630 decimal digits), because below that the simpler method is faster. Second, these analyses count arithmetic operations as $O(1)$ (the word-RAM model of [Chapter 6](#time-complexity)). When the numbers themselves grow, as in the mastery challenge, each operation\'s cost grows too, and the recurrence must include it.' },
      ],
    },
    {
      id: 'unequal', title: 'Unequal splits, rounding and Akra–Bazzi', label: 'advanced',
      blocks: [
        { t: 'p', text: '**Rounding.** Real code recurses on $⌊n/2⌋$ and $⌈n/2⌉$. For the recurrences here this does not change the answer: $T$ is non-decreasing, so $T(n)$ lies between its values at the powers of 2 just below and above $n$, which differ by at most a constant factor when $T$ grows polynomially (for $n log n$, the factor tends to 2). The answer for powers of 2 therefore holds, up to constants, for all $n$.' },
        { t: 'p', text: '**Akra–Bazzi** generalizes the Master Theorem to several calls of different fractions: $T(n) = Σ aᵢ T(bᵢ n) + f(n)$ with constants $aᵢ > 0$ and $0 < bᵢ < 1$. Find the number $p$ with $Σ aᵢ bᵢᵖ = 1$. Then' },
        { t: 'formula', text: 'T(n) = Θ( nᵖ · (1 + ∫₁ⁿ f(u) / u^(p+1) du) )', caption: 'For "nice" $f$, polynomial growth with small perturbations (rounding, $± O(n / log² n)$) allowed.' },
        { t: 'list', items: [
          '$T(n/3) + T(2n/3) + n$: $(1/3)ᵖ + (2/3)ᵖ = 1$ at $p = 1$; the integral is $∫ u/u² du = ln n$; so $Θ(n log n)$, as worked example 4 finds by hand.',
          '$T(n/5) + T(7n/10) + n$ (the median-of-medians selection algorithm): $1/5 + 7/10 = 0.9 < 1$, so $p < 1$ (about 0.84); the integral is $Θ(n^(1−p))$; so $T(n) = Θ(nᵖ · n^(1−p)) = Θ(n)$. Because the parts add up to less than the whole, the level costs shrink geometrically and the root dominates.',
        ] },
        { t: 'p', text: '**Changing variables.** $T(n) = 2T(√n) + log₂ n$ fits no form above. Substitute $m = log₂ n$, so $√n = 2^(m/2)$, and let $S(m) = T(2ᵐ)$: then $S(m) = 2S(m/2) + m = Θ(m log m)$ by the Master Theorem, so $T(n) = Θ(log n · log log n)$.' },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { diagram: { kind: 'tree', root: 'r', nodes: [
      { id: 'r', label: 'n', children: ['a', 'b'] },
      { id: 'a', label: 'n/2', children: ['c', 'd'] }, { id: 'b', label: 'n/2', children: ['e', 'f'] },
      { id: 'c', label: 'n/4' }, { id: 'd', label: 'n/4' }, { id: 'e', label: 'n/4' }, { id: 'f', label: 'n/4' },
    ] }, caption: '**Balanced:** $T(n) = 2T(n/2) + n$. Levels cost $n$, $n$, $n$, … for $log₂ n + 1$ levels: $Θ(n log n)$. With labels $n²$, $n²/4$, $n²/16$ instead (work $n²$ per call), the levels would cost $n²$, $n²/2$, $n²/4$: the root dominates, $Θ(n²)$.' },
    { diagram: { kind: 'tree', root: 'r', nodes: [
      { id: 'r', label: 'n', children: ['a', 'b', 'c'] },
      { id: 'a', label: 'n/2', children: ['a1', 'a2', 'a3'] }, { id: 'b', label: 'n/2', children: ['b1', 'b2', 'b3'] }, { id: 'c', label: 'n/2', children: ['c1', 'c2', 'c3'] },
      { id: 'a1', label: 'n/4' }, { id: 'a2', label: 'n/4' }, { id: 'a3', label: 'n/4' },
      { id: 'b1', label: 'n/4' }, { id: 'b2', label: 'n/4' }, { id: 'b3', label: 'n/4' },
      { id: 'c1', label: 'n/4' }, { id: 'c2', label: 'n/4' }, { id: 'c3', label: 'n/4' },
    ] }, caption: '**Leaf-heavy:** $T(n) = 3T(n/2) + n$ (Karatsuba). Levels cost $n$, $3n/2$, $9n/4$, …: ratio $3/2 > 1$, so the last level wins. It has $3^(log₂ n) = n^(log₂ 3) ≈ n^1.585$ leaves: $Θ(n^1.585)$.' },
    { diagram: { kind: 'tree', root: 'r', nodes: [
      { id: 'r', label: 'n', children: ['a', 'b'] },
      { id: 'a', label: 'n/3', children: ['c', 'd'] }, { id: 'b', label: '2n/3', children: ['e', 'f'] },
      { id: 'c', label: 'n/9' }, { id: 'd', label: '2n/9' }, { id: 'e', label: '2n/9' }, { id: 'f', label: '4n/9' },
    ] }, caption: '**Unequal split:** $T(n) = T(n/3) + T(2n/3) + n$. Full levels cost exactly $n$; the left side runs out after $log₃ n$ levels and the right side after $log_(3/2) n$. Every level costs at most $n$: $Θ(n log n)$ (worked example 4).' },
  ],

  // F — code
  code: [
    {
      id: 'count-work', title: 'Counting work to confirm three recurrences',
      code: `import math

def merge_sort(a, work):
    """Sorted copy of a. work[0] counts elements written by merges."""
    if len(a) <= 1:
        return a
    mid = len(a) // 2
    left = merge_sort(a[:mid], work)
    right = merge_sort(a[mid:], work)
    merged, i, j = [], 0, 0
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:
            merged.append(left[i])
            i += 1
        else:
            merged.append(right[j])
            j += 1
    merged.extend(left[i:])
    merged.extend(right[j:])
    work[0] += len(a)                  # this call's merge wrote n elements
    return merged

def max_halves(a, lo, hi, calls):
    calls[0] += 1
    if lo == hi:
        return a[lo]
    mid = (lo + hi) // 2
    return max(max_halves(a, lo, mid, calls), max_halves(a, mid + 1, hi, calls))

def search(a, x, lo, hi, calls):
    """Recursive binary search on a[lo..hi] with indices."""
    calls[0] += 1
    if lo > hi:
        return -1
    mid = (lo + hi) // 2
    if a[mid] == x:
        return mid
    if a[mid] < x:
        return search(a, x, mid + 1, hi, calls)
    return search(a, x, lo, mid - 1, calls)

for k in (4, 10, 16):
    n = 2 ** k
    a = list(range(n, 0, -1))
    w, c, s = [0], [0], [0]
    merge_sort(a, w)
    max_halves(a, 0, n - 1, c)
    search(sorted(a), n + 1, 0, n - 1, s)   # a missing value: worst case
    print(n, w[0], n * k, "|", c[0], 2 * n - 1, "|", s[0], k + 2)
# 16 64 64 | 31 31 | 6 6
# 1024 10240 10240 | 2047 2047 | 12 12
# 65536 1048576 1048576 | 131071 131071 | 18 18`,
      walkthrough: [
        { lines: [3, 21], text: 'Merge sort ([Merge Sort](#merge-sort) teaches it in full): sort each half, then merge the two sorted halves by repeatedly taking the smaller front element. Its merge writes exactly `len(a)` elements, so the merge work satisfies $W(n) = 2W(n/2) + n$, $W(1) = 0$, whose solution for $n = 2ᵏ$ is $nk = n log₂ n$.' },
        { lines: [23, 28], text: 'Two calls on halves and constant extra work: $C(n) = 2C(n/2) + 1$, $C(1) = 1$, solved by $C(n) = 2n − 1$ (the substitution proof in the deep dive).' },
        { lines: [30, 40], text: 'One call on half and constant work: $S(n) = S(n/2) + 1$. Searching for a value larger than everything always goes right; the sizes are $n, n/2, …, 1$, then the empty range: $k + 1$ calls with a range plus one that finds it empty, $log₂ n + 2$ in total.' },
        { lines: [42, 52], text: 'Each column pair is (measured, predicted). They agree exactly for powers of 2: the recurrences describe the code, and their solutions are right. Multiplying $n$ by 64 multiplies the merge work by 102.4 (that is $64 × 16/10$: the $n$ and the $log n$ both grow), the `max_halves` calls by 64, and adds 6 to the search calls.' },
      ],
      tests: [
        { input: 'merge_sort([3, 1, 2], [0])', expected: '[1, 2, 3]' },
        { input: 'search([1, 3, 5, 7], 5, 0, 3, [0])', expected: '2' },
        { input: 'max_halves([4, 9, 2], 0, 2, [0])', expected: '9' },
      ],
    },
    {
      id: 'eval-recurrence', title: 'Evaluating recurrences directly',
      code: `from functools import cache

def make_T(a, b, f):
    """T(n) = a*T(n // b) + f(n), with T(1) = 1."""
    @cache
    def T(n):
        if n <= 1:
            return 1
        return a * T(n // b) + f(n)
    return T

cases = {
    "T(n/2) + 1":    make_T(1, 2, lambda n: 1),
    "2T(n/2) + 1":   make_T(2, 2, lambda n: 1),
    "2T(n/2) + n":   make_T(2, 2, lambda n: n),
    "3T(n/2) + n":   make_T(3, 2, lambda n: n),
    "2T(n/2) + n^2": make_T(2, 2, lambda n: n * n),
}
n = 2 ** 20
for name, T in cases.items():
    print(f"{name:14} T(2n)/T(n) = {T(2 * n) / T(n):.3f}")
# T(n/2) + 1     T(2n)/T(n) = 1.048
# 2T(n/2) + 1    T(2n)/T(n) = 2.000
# 2T(n/2) + n    T(2n)/T(n) = 2.095
# 3T(n/2) + n    T(2n)/T(n) = 3.000
# 2T(n/2) + n^2  T(2n)/T(n) = 4.000`,
      walkthrough: [
        { lines: [3, 10], text: 'A recurrence is a recursive definition, so it can be evaluated by a recursive function. `@cache` stores each $T(n)$ once; only about $log₂ n$ distinct values are needed. `n // b` is the floor, as in real code.' },
        { lines: [12, 18], text: 'Five recurrences, one from each row of the Master Theorem table that matters most. `lambda n: 1` is a tiny function returning 1: the extra work $f(n)$.' },
        { lines: [19, 26], text: 'Doubling ratios at $n = 2²⁰$. $Θ(log n)$: the value grows by 1 out of 21, ratio 1.048. $Θ(n)$: 2. $Θ(n log n)$: $2 · 22/21 = 2.095$, a little above 2. $Θ(n^(log₂ 3))$: 3, the number of calls. $Θ(n²)$: 4. The recurrence alone, with no code to time, confirms each solution.' },
      ],
      tests: [
        { input: 'make_T(2, 2, lambda n: n)(8)', expected: '32' },
        { input: 'make_T(2, 2, lambda n: 1)(8)', expected: '15' },
        { input: 'make_T(1, 2, lambda n: 1)(1024)', expected: '11' },
      ],
    },
    {
      id: 'slice-cost', title: 'The cost of slicing in a halving recursion',
      code: `def search_slices(a, x, copied):
    """Binary search that passes slices: T(n) = T(n/2) + n."""
    if not a:
        return False
    mid = len(a) // 2
    if a[mid] == x:
        return True
    half = a[mid + 1:] if a[mid] < x else a[:mid]
    copied[0] += len(half)
    return search_slices(half, x, copied)

def search_indices(a, x, lo, hi, steps):
    """Binary search that passes indices: T(n) = T(n/2) + 1."""
    steps[0] += 1
    if lo > hi:
        return False
    mid = (lo + hi) // 2
    if a[mid] == x:
        return True
    if a[mid] < x:
        return search_indices(a, x, mid + 1, hi, steps)
    return search_indices(a, x, lo, mid - 1, steps)

for n in (1_000, 1_000_000):
    a = list(range(n))
    copied, steps = [0], [0]
    search_slices(a, n, copied)               # n is missing: worst case
    search_indices(a, n, 0, n - 1, steps)
    print(n, "elements copied:", copied[0], " calls:", steps[0])
# 1000 elements copied: 985  calls: 11
# 1000000 elements copied: 999974  calls: 21`,
      walkthrough: [
        { lines: [1, 10], text: 'Each call copies half of its list before recursing. The copies have sizes about $n/2, n/4, …, 1$, which sum to about $n$: this is $T(n) = T(n/2) + Θ(n) = Θ(n)$. A linear scan would have been as fast.' },
        { lines: [12, 22], text: 'The same algorithm with indices does $O(1)$ work per call: $T(n) = T(n/2) + Θ(1) = Θ(log n)$.' },
        { lines: [24, 31], text: 'For a million elements: about a million element copies against 21 calls. The recursion was logarithmic in both versions; the hidden $f(n)$ decided the cost. Space follows the same recurrences: the slicing version keeps up to $n$ copied references alive along the path, $Θ(n)$; the index version $Θ(log n)$ frames.' },
      ],
      tests: [
        { input: 'search_slices([1, 3, 5, 7], 5, [0])', expected: 'True' },
        { input: 'search_slices([], 5, [0])', expected: 'False' },
        { input: 'search_indices([1, 3, 5, 7], 4, 0, 3, [0])', expected: 'False' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: '$T(n) = T(n − 1) + Θ(1)$', worst: '$Θ(n)$', why: 'Unroll: $n$ steps of constant work. `fact`, linear recursion with indices.' },
      { operation: '$T(n) = T(n − 1) + Θ(n)$', worst: '$Θ(n²)$', why: 'Unroll: $n + (n − 1) + … + 1 = n(n + 1)/2$. Linear recursion that slices.' },
      { operation: '$T(n) = T(n/2) + Θ(1)$', worst: '$Θ(log n)$', why: '$log₂ n$ halvings, constant work each. Master: $a = 1 = 2⁰$. Binary search, fast power.' },
      { operation: '$T(n) = T(n/2) + Θ(n)$', worst: '$Θ(n)$', why: 'Geometric series $n + n/2 + … ≤ 2n$; the root dominates. Binary search with slices.' },
      { operation: '$T(n) = 2T(n/2) + Θ(1)$', worst: '$Θ(n)$', why: 'Levels cost $1, 2, 4, …, n$: the leaves dominate; exactly $2n − 1$ calls. Tree traversal, `max_halves`.' },
      { operation: '$T(n) = 2T(n/2) + Θ(n)$', worst: '$Θ(n log n)$', why: 'Every one of the $log₂ n + 1$ levels costs $n$. Merge sort.' },
      { operation: '$T(n) = 2T(n/2) + Θ(n²)$', worst: '$Θ(n²)$', why: 'Levels shrink by half: the root dominates.' },
      { operation: '$T(n) = 3T(n/2) + Θ(n)$', worst: '$Θ(n^(log₂ 3)) ≈ Θ(n^1.585)$', why: 'Levels grow by $3/2$: the $n^(log₂ 3)$ leaves dominate. Karatsuba.' },
      { operation: '$T(n) = 2T(n − 1) + Θ(1)$', worst: '$Θ(2ⁿ)$', why: 'Unroll: $1 + 2 + … + 2ⁿ⁻¹$. Tower of Hanoi.' },
      { operation: '$T(n) = T(n − 1) + T(n − 2) + Θ(1)$', worst: '$Θ(φⁿ)$, $φ ≈ 1.618$', why: 'Sandwiched between $2^(n/2)$ and $2ⁿ$; exactly $2F(n + 1) − 1$ calls. Naive Fibonacci.' },
      { operation: '$T(n) = T(n/3) + T(2n/3) + Θ(n)$', worst: '$Θ(n log n)$', why: 'Each level costs at most $n$; depth between $log₃ n$ and $log_(3/2) n$.' },
    ],
    notes: [
      { t: 'p', text: 'All with $T(n) = Θ(1)$ for small $n$. **Space** uses a different recurrence, with a maximum over the children in place of a sum: $S(n) = $ (memory held by one call) $+ S$(largest child).' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Code → recurrence → answer: two binary searches', level: 'beginner',
      problem: [
        { t: 'p', text: 'Write and solve the recurrence for each version, for a sorted list of length $n$, in the worst case.' },
        { t: 'code', call: 'bs([1, 3, 5, 7], 5, 0, 3)', code: `def bs(a, x, lo, hi):              # version A: indices
    if lo > hi:
        return -1
    mid = (lo + hi) // 2
    if a[mid] == x:
        return mid
    if a[mid] < x:
        return bs(a, x, mid + 1, hi)
    return bs(a, x, lo, mid - 1)

def contains(a, x):                # version B: slices
    if not a:
        return False
    mid = len(a) // 2
    if a[mid] == x:
        return True
    return contains(a[mid + 1:], x) if a[mid] < x else contains(a[:mid], x)` },
      ],
      steps: [
        { text: '**Version A, one call.** It makes at most **one** recursive call, on a range of at most $n/2$ elements (the range `lo..hi` loses its middle element and one half). Its own work is a few comparisons and an addition: constant.' },
        { text: '**Recurrence A:** $T(n) = T(n/2) + c$, $T(0) = c$. Unrolling: $T(n) = T(n/2ᵏ) + kc$, and after about $log₂ n + 1$ halvings the range is empty: $T(n) = Θ(log n)$.' },
        { text: '**Version B, one call.** Also one recursive call on about $n/2$ elements. But before the call, `a[mid + 1:]` or `a[:mid]` **copies** about $n/2$ references: the call\'s own work is $Θ(n)$, not constant.' },
        { text: '**Recurrence B:** $T(n) = T(n/2) + cn$. Unrolling: $cn + cn/2 + cn/4 + … ≤ 2cn$, so $T(n) = Θ(n)$. The Master Theorem agrees: $a = 1$, $b = 2$, $d = 1$, $1 < 2¹$, root dominates, $Θ(n¹)$.' },
        { text: '**Space.** A: $log₂ n$ frames, $Θ(log n)$ (the loop version is $O(1)$). B: the waiting frames keep their slices, $n/2 + n/4 + … ≤ n$ references, plus the frames: $Θ(n)$. Same algorithm, same number of calls; the slice changed both bounds.' },
      ],
      takeaway: 'The recurrence is: (number of calls) × $T$(their size) + (this call\'s own work). Getting the own-work term right is most of the job.',
    },
    {
      title: 'The recursion tree of merge sort, level by level', level: 'easy',
      problem: [
        { t: 'p', text: 'Solve $T(n) = 2T(n/2) + cn$ with $T(1) = c$, for $n$ a power of 2, using a recursion tree. Give the exact value, not only the order of growth.' },
      ],
      steps: [
        { text: '**Level 0** is the root: one call on $n$ elements, own work $cn$.' },
        { text: '**Level 1:** two calls on $n/2$ elements, each with own work $cn/2$. Level total: $cn$. **Level 2:** four calls on $n/4$, each $cn/4$: total $cn$.', state: { kind: 'tree', root: 'r', nodes: [
          { id: 'r', label: 'cn', children: ['a', 'b'] },
          { id: 'a', label: 'cn/2', children: ['c', 'd'] }, { id: 'b', label: 'cn/2', children: ['e', 'f'] },
          { id: 'c', label: 'cn/4' }, { id: 'd', label: 'cn/4' }, { id: 'e', label: 'cn/4' }, { id: 'f', label: 'cn/4' },
        ] } },
        { text: '**Level $j$** in general: $2ʲ$ calls on $n/2ʲ$ elements, each $c · n/2ʲ$: total $cn$. The pattern is exact because the number of calls doubles exactly as their size halves.' },
        { text: '**The leaves.** Sizes reach 1 when $n/2ʲ = 1$, at $j = log₂ n$. That level has $n$ leaves, each costing $T(1) = c$: total $cn$, the same as every other level.' },
        { text: '**Sum:** $log₂ n + 1$ levels (numbered $0$ to $log₂ n$), each costing $cn$. $T(n) = cn(log₂ n + 1) = cn log₂ n + cn = Θ(n log n)$. For $c = 1$ this is the formula proved by substitution in the deep dive, and the merge counts of *the code* match it ($n log₂ n$, since there the leaves do no merging).' },
      ],
      takeaway: 'Add the tree by levels: (calls on the level) × (work per call). When every level costs the same, the answer is (that cost) × (number of levels).',
    },
    {
      title: 'Master Theorem: five recurrences, one trap', level: 'medium',
      problem: [
        { t: 'p', text: 'Solve each, or explain why the Master Theorem does not apply: (a) $T(n) = 9T(n/3) + n$; (b) $T(n) = T(2n/3) + 1$; (c) $T(n) = 3T(n/4) + n²$; (d) $T(n) = 8T(n/2) + n³$; (e) $T(n) = 2T(n − 1) + n$.' },
      ],
      steps: [
        { text: '**(a)** $a = 9$, $b = 3$, $d = 1$. $bᵈ = 3 < 9$: the leaves dominate. $log₃ 9 = 2$, so $T(n) = Θ(n²)$. (Level costs grow by $9/3 = 3$ per level.)' },
        { text: '**(b)** $a = 1$, $b = 3/2$ (dividing by $3/2$ is multiplying by $2/3$), $d = 0$. $bᵈ = 1 = a$: balanced. $T(n) = Θ(n⁰ log n) = Θ(log n)$. The base of the logarithm, $3/2$, is a constant factor and disappears.' },
        { text: '**(c)** $a = 3$, $b = 4$, $d = 2$. $bᵈ = 16 > 3$: the root dominates. $T(n) = Θ(n²)$. Each level costs $3/16$ of the previous one.' },
        { text: '**(d)** $a = 8$, $b = 2$, $d = 3$. $bᵈ = 8 = a$: balanced, $T(n) = Θ(n³ log n)$. Compare $8T(n/2) + n²$: $4 < 8$, leaves, $Θ(n^(log₂ 8)) = Θ(n³)$. The combine step decides whether the log factor appears.' },
        { text: '**(e)** The input shrinks by **subtraction**, so there is no $b$ and the theorem does not apply. Unroll instead: $T(n) = n + 2(n − 1) + 4(n − 2) + … = Σ 2ⁱ (n − i)$, for $i$ from 0 to $n − 1$. Writing $j = n − i$: $2ⁿ Σ j/2ʲ ≤ 2ⁿ · 2$. So $T(n) = Θ(2ⁿ)$: the exponential number of calls swamps the linear work in each.' },
      ],
      takeaway: 'Identify $a$, $b$, $d$; compare $a$ with $bᵈ$; the larger side wins, and a tie adds a $log n$. First check the input is *divided* by a constant, not reduced by one.',
    },
    {
      title: 'An unequal split: T(n) = T(n/3) + T(2n/3) + n', level: 'hard',
      problem: [
        { t: 'p', text: 'A partition step splits $n$ items into parts of sizes $n/3$ and $2n/3$ in linear time, and recurses on both. The Master Theorem does not apply (two different sizes). Prove $T(n) = Θ(n log n)$ with a recursion tree, giving both bounds.' },
      ],
      steps: [
        { text: '**The tree.** The root costs $n$. Its children have sizes $n/3$ and $2n/3$: level 1 costs $n/3 + 2n/3 = n$. Their children have sizes $n/9, 2n/9, 2n/9, 4n/9$: level 2 costs $n$ again. As long as no branch has reached the base case, each level\'s sizes add up to exactly $n$.', state: { kind: 'tree', root: 'r', nodes: [
          { id: 'r', label: 'n', children: ['a', 'b'] },
          { id: 'a', label: 'n/3', children: ['c', 'd'] }, { id: 'b', label: '2n/3', children: ['e', 'f'] },
          { id: 'c', label: 'n/9' }, { id: 'd', label: '2n/9' }, { id: 'e', label: '2n/9' }, { id: 'f', label: '4n/9' },
        ] } },
        { text: '**Depth.** The fastest-shrinking path always takes $1/3$: it reaches size 1 after $log₃ n$ levels. The slowest path always takes $2/3$: it reaches size 1 after $log_(3/2) n$ levels. So the tree is **full** down to level $log₃ n$ and **ragged** between $log₃ n$ and $log_(3/2) n$.' },
        { text: '**Upper bound.** Every level costs **at most** $n$: once some branches stop, the remaining sizes add up to less than $n$. There are at most $log_(3/2) n + 1$ levels. So $T(n) ≤ n(log_(3/2) n + 1) = O(n log n)$, since $log_(3/2) n = log₂ n / log₂(3/2) ≈ 1.71 log₂ n$.' },
        { text: '**Lower bound.** The first $log₃ n$ levels are full, and each costs exactly $n$. Ignoring everything below them can only make the sum smaller: $T(n) ≥ n log₃ n = Ω(n log n)$, since $log₃ n ≈ 0.63 log₂ n$.' },
        { text: '**Conclusion:** $Ω(n log n)$ and $O(n log n)$, so $T(n) = Θ(n log n)$. ∎ This is why [Quick Sort](#quick-sort) is still $Θ(n log n)$ when its pivot always splits 1 : 2, or even 1 : 9; only a split that leaves a *constant* number of items on one side (like $0 : n − 1$) breaks it, giving $T(n) = T(n − 1) + n = Θ(n²)$.' },
      ],
      takeaway: 'When parts have different sizes, bound the tree twice: every level costs at most $n$ times the maximum depth (upper), and the full levels cost exactly $n$ times the minimum depth (lower). If both depths are $Θ(log n)$, so is the answer\'s log factor.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Big-O inside an induction', blocks: [
      { t: 'p', text: '"Assume $T(n/2) = O(n/2)$, so $T(n) = 2 · O(n/2) + n = O(n)$" proves a false statement. Induction must keep one explicit constant: assume $T(k) ≤ ck$, derive $T(n) ≤ c\'n$, and check $c\' = c$. If it comes out as $cn + n$, the guess is wrong (or needs strengthening).' },
    ] },
    { kind: 'mistake', title: 'Forgetting the hidden work in f(n)', blocks: [
      { t: 'p', text: 'A slice, a list concatenation, `x in some_list`, `sorted`, `max` of a sublist: all belong to the call\'s own work. Binary search is $T(n/2) + 1 = Θ(log n)$ with indices and $T(n/2) + n = Θ(n)$ with slices. Read every line of the function body, not just the recursive calls.' },
    ] },
    { kind: 'mistake', title: 'Counting distinct subproblems instead of calls', blocks: [
      { t: 'p', text: '`power(x, n // 2) * power(x, n // 2)` makes two calls: $a = 2$, $T(n) = 2T(n/2) + 1 = Θ(n)$, although both compute the same value. $a$ is the number of calls the code *makes*. (With memoization or a variable, it becomes $a = 1$ and $Θ(log n)$.)' },
    ] },
    { kind: 'misconception', title: '"Divide and conquer is always n log n"', blocks: [
      { t: 'p', text: 'It depends on $a$, $b$ and $f$: binary search is $Θ(log n)$, tree traversal $Θ(n)$, merge sort $Θ(n log n)$, Karatsuba $Θ(n^1.585)$, a quadratic combine $Θ(n²)$. Write the recurrence; do not guess from the shape.' },
    ] },
    { kind: 'misconception', title: '"Space is the sum over the recursion tree"', blocks: [
      { t: 'p', text: 'Sibling calls run one after another, so their memory is reused. Space is a **maximum** over children plus what the current call holds: merge sort with slices uses $Θ(n)$ space, not $Θ(n log n)$; naive Fibonacci uses $Θ(n)$, not exponential.' },
    ] },
    { kind: 'edge-case', title: 'Applying the Master Theorem where it does not fit', blocks: [
      { t: 'p', text: 'It needs $a ≥ 1$ constant, $b > 1$ constant, and one subproblem size. $T(n − 1) + n$, $T(n/3) + T(2n/3) + n$ and $√n · T(√n) + n$ are all outside it. Also check the gap: $2T(n/2) + n/log n$ is neither case 1 nor case 2.' },
    ] },
    { kind: 'edge-case', title: 'Deciding the case with floating-point logarithms', blocks: [
      { t: 'p', text: '`math.log(125, 5)` is `3.0000000000000004`, not 3, so code that compares `d == math.log(a, b)` misclassifies $125T(n/5) + n³$. Compare **integers**: $a$ against `b ** d` (the coding exercise).' },
    ] },
    { kind: 'interview-pitfall', title: 'Stating a bound without the recurrence', blocks: [
      { t: 'p', text: 'For any recursive solution, say the recurrence aloud: "two calls on halves plus a linear merge, $T(n) = 2T(n/2) + O(n)$, so $O(n log n)$; the recursion depth is $log n$, and the merge buffer makes the space $O(n)$." It shows the reasoning, and it catches your own mistakes before the interviewer does.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'divide-and-conquer', note: 'Every divide-and-conquer algorithm is analyzed with $T(n) = aT(n/b) + f(n)$. Designing one is choosing $a$, $b$ and a cheap combine step $f$; Karatsuba shows that lowering $a$ by one can change the exponent.' },
    { pattern: 'binary-search', note: 'Binary search is $T(n) = T(n/2) + O(1)$. Any recursion that discards half the input with constant work, such as the *interview* problem (find a peak), is $O(log n)$ for the same reason.' },
    { pattern: 'backtracking', note: 'Backtracking recurrences subtract, $T(n) = 2T(n − 1) + …$ for subsets, $T(n) = nT(n − 1) + …$ for permutations: exponential by the subtract-and-conquer rule. Pruning changes the constant or the base of the exponent, rarely the regime.' },
    { pattern: 'dp-1d', note: 'An exponential recurrence whose calls repeat (Fibonacci) is the signal for dynamic programming: memoization makes the cost (number of distinct subproblems) × (work per subproblem).' },
  ],

  // K — problems
  problems: [
    {
      id: 'analyzing-recursion/sum-halves', title: 'Sum by halves', level: 'beginner', patterns: ['divide-and-conquer'],
      statement: [
        { t: 'p', text: 'Write a recursive `total(a)` that sums a list by splitting it into two halves, summing each recursively, and adding the results. Give its recurrence and its running time. Then explain why the version that passes slices is slower.' },
      ],
      examples: [
        { input: 'a = [1, 2, 3, 4, 5]', output: '15' },
        { input: 'a = []', output: '0' },
        { input: 'a = [7]', output: '7' },
      ],
      constraints: ['$0 ≤ n ≤ 10⁵$'],
      hints: [
        'Use indices `lo` and `hi` for the current piece. What are the base cases?',
        'Each call makes two calls on halves and does one addition. What is the recurrence?',
        'For the slicing version, each call copies its whole piece into two halves. What does that add to $f(n)$?',
      ],
      bruteForce: {
        idea: 'Split with slices and recurse on the copies.',
        code: `def total(a):
    if not a:
        return 0
    if len(a) == 1:
        return a[0]
    mid = len(a) // 2
    return total(a[:mid]) + total(a[mid:])`,
        time: '$Θ(n log n)$: $T(n) = 2T(n/2) + Θ(n)$', space: '$Θ(n)$',
      },
      optimized: {
        idea: 'Split with indices; no copies.',
        code: `def total(a, lo=0, hi=None):
    if hi is None:
        hi = len(a)                 # half-open range a[lo:hi]
    if hi - lo == 0:
        return 0
    if hi - lo == 1:
        return a[lo]
    mid = (lo + hi) // 2
    return total(a, lo, mid) + total(a, mid, hi)`,
        time: '$Θ(n)$: $T(n) = 2T(n/2) + Θ(1)$', space: '$Θ(log n)$ stack',
      },
      whyItWorks: [
        { t: 'p', text: '**Correctness:** by strong induction on $hi − lo$. Empty and one-element ranges are the base cases. Otherwise $lo < mid < hi$, so both halves are non-empty and smaller, their sums are correct by hypothesis, and the sum of the whole is the sum of the halves. ∎' },
        { t: 'p', text: '**Cost with indices:** $T(n) = 2T(n/2) + c$. Master: $a = 2$, $b = 2$, $d = 0$; $2 > 2⁰$: leaves dominate, $Θ(n)$. Exactly, the tree has $n$ leaves and $n − 1$ internal calls. **With slices:** `a[:mid]` and `a[mid:]` copy $n$ references per call, so $T(n) = 2T(n/2) + cn = Θ(n log n)$: balanced levels, each copying $n$ in total. **Space:** depth $log₂ n$; with slices, the pieces held along one path total about $2n$: $Θ(n)$. A loop or `sum(a)` is $Θ(n)$ time and $O(1)$ space; the point of this problem is reading the recurrence, not beating `sum`.' },
      ],
      tests: [
        { input: 'total([1, 2, 3, 4, 5])', expected: '15' },
        { input: 'total([])', expected: '0' },
        { input: 'total([7])', expected: '7' },
        { input: 'total(list(range(1000)))', expected: '499500' },
      ],
    },
    {
      id: 'analyzing-recursion/recursive-bsearch', title: 'Recursive binary search that returns the index', level: 'easy', patterns: ['binary-search'],
      statement: [{ t: 'p', text: 'Given a sorted list `a` of **distinct** integers and a target `x`, return the index of `x` in `a`, or `-1`. Write it recursively in $O(log n)$ time, and state the recurrence.' }],
      examples: [
        { input: 'a = [1, 3, 5, 7, 9], x = 7', output: '3' },
        { input: 'a = [1, 3, 5, 7, 9], x = 4', output: '-1' },
        { input: 'a = [], x = 1', output: '-1' },
      ],
      constraints: ['$0 ≤ n ≤ 10⁶$', '`a` is sorted, values distinct.'],
      hints: [
        'A version that recurses on `a[mid + 1:]` must add an offset to the index it gets back. Is it still $O(log n)$?',
        'Pass `lo` and `hi` instead, so indices never need translating.',
        'Recurrence: one call on half the range, constant work.',
      ],
      bruteForce: {
        idea: 'Recurse on slices, translating indices from the right half.',
        code: `def index_of(a, x):
    if not a:
        return -1
    mid = len(a) // 2
    if a[mid] == x:
        return mid
    if a[mid] < x:
        r = index_of(a[mid + 1:], x)
        return -1 if r == -1 else mid + 1 + r
    return index_of(a[:mid], x)`,
        time: '$Θ(n)$: $T(n) = T(n/2) + Θ(n)$', space: '$Θ(n)$',
      },
      optimized: {
        idea: 'Recurse on an index range; each call does constant work.',
        code: `def index_of(a, x, lo=0, hi=None):
    if hi is None:
        hi = len(a) - 1
    if lo > hi:
        return -1
    mid = (lo + hi) // 2
    if a[mid] == x:
        return mid
    if a[mid] < x:
        return index_of(a, x, mid + 1, hi)
    return index_of(a, x, lo, mid - 1)`,
        time: '$Θ(log n)$: $T(n) = T(n/2) + Θ(1)$', space: '$Θ(log n)$ stack',
      },
      whyItWorks: [
        { t: 'p', text: '**Invariant:** if `x` is in `a`, it is in `a[lo..hi]`. Initially that is the whole list. If `a[mid] < x`, every element at or left of `mid` is smaller than `x` (the list is sorted), so `x` can only be in `a[mid+1..hi]`; symmetrically for `a[mid] > x`. When `lo > hi` the range is empty, so `x` is absent. **Variant:** $hi − lo + 1$, which at least halves. ∎' },
        { t: 'p', text: '**Cost:** one call on at most half the range plus constant work: Master with $a = 1$, $b = 2$, $d = 0$ gives $Θ(log n)$, about 21 calls for $n = 10⁶$. The slicing version has the same number of calls but copies $n/2 + n/4 + … ≈ n$ elements: $Θ(n)$, no better than `a.index(x)`. In production, use the loop of [Chapter 5](#correctness-and-invariants) or `bisect_left` ([Chapter 9](#python-toolkit)): $O(1)$ space.' },
      ],
      tests: [
        { input: 'index_of([1, 3, 5, 7, 9], 7)', expected: '3' },
        { input: 'index_of([1, 3, 5, 7, 9], 4)', expected: '-1' },
        { input: 'index_of([], 1)', expected: '-1' },
        { input: 'index_of([1, 3, 5, 7, 9], 1)', expected: '0' },
        { input: 'index_of([1, 3, 5, 7, 9], 9)', expected: '4' },
      ],
    },
    {
      id: 'analyzing-recursion/max-subarray-dc', title: 'Maximum subarray by divide and conquer', level: 'medium', patterns: ['divide-and-conquer'],
      statement: [
        { t: 'p', text: 'Return the largest sum of a non-empty contiguous subarray of `a`. Solve it by **divide and conquer** in $O(n log n)$, and justify the bound with a recurrence.' },
      ],
      examples: [
        { input: 'a = [-2, 1, -3, 4, -1, 2, 1, -5, 4]', output: '6', explanation: '`[4, -1, 2, 1]`.' },
        { input: 'a = [1]', output: '1' },
        { input: 'a = [-3, -1, -2]', output: '-1', explanation: 'The subarray must be non-empty, so the best is `[-1]`.' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁵$'],
      hints: [
        'The brute force tries every start and end, keeping a running sum: $O(n²)$.',
        'Split at the middle. The best subarray lies entirely in the left half, entirely in the right half, or **crosses** the middle.',
        'The best crossing subarray is (best sum ending at `mid`, scanning left) + (best sum starting at `mid + 1`, scanning right): $O(n)$. Recurrence?',
      ],
      bruteForce: {
        idea: 'Every start, with a running sum over every end.',
        code: `def max_subarray(a):
    best = a[0]
    for i in range(len(a)):
        s = 0
        for j in range(i, len(a)):
            s += a[j]
            best = max(best, s)
    return best`,
        time: '$O(n²)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'Best of: left half, right half, best crossing the middle.',
        code: `def max_subarray(a):
    def best(lo, hi):                  # a[lo..hi], non-empty
        if lo == hi:
            return a[lo]
        mid = (lo + hi) // 2
        s, left_best = 0, float("-inf")
        for i in range(mid, lo - 1, -1):   # sums ending at mid
            s += a[i]
            left_best = max(left_best, s)
        s, right_best = 0, float("-inf")
        for j in range(mid + 1, hi + 1):   # sums starting at mid + 1
            s += a[j]
            right_best = max(right_best, s)
        return max(best(lo, mid), best(mid + 1, hi), left_best + right_best)
    return best(0, len(a) - 1)`,
        time: '$Θ(n log n)$', space: '$Θ(log n)$ stack',
      },
      whyItWorks: [
        { t: 'p', text: '**Correctness** by strong induction on the length. One element: the only subarray. Otherwise every subarray of `a[lo..hi]` either ends at or before `mid` (inside the left half), starts at or after `mid + 1` (inside the right half), or contains both `mid` and `mid + 1`. The first two kinds are handled by the recursive calls (correct by hypothesis). A crossing subarray is `a[i..j]` with $i ≤ mid < j$, and its sum splits into `sum(a[i..mid]) + sum(a[mid+1..j])`; the two parts can be chosen independently, so the best crossing sum is the best left part plus the best right part, which the two scans compute. The maximum of the three is the answer. ∎' },
        { t: 'p', text: '**Cost:** two calls on halves, plus two scans covering the range once: $T(n) = 2T(n/2) + Θ(n)$. Master: $a = 2 = 2¹ = bᵈ$, balanced, $Θ(n log n)$. Space: depth $log₂ n$, constant per frame. **Not the best possible:** Kadane\'s algorithm, a one-pass dynamic program (`cur = max(x, cur + x)`; `best = max(best, cur)`), solves it in $Θ(n)$ and $O(1)$ space; see [1D DP](#dp-1d). Divide and conquer is the method to *know* here, because the same split-and-cross structure solves problems where no linear trick exists.' },
      ],
      tests: [
        { input: 'max_subarray([-2, 1, -3, 4, -1, 2, 1, -5, 4])', expected: '6' },
        { input: 'max_subarray([1])', expected: '1' },
        { input: 'max_subarray([-3, -1, -2])', expected: '-1' },
        { input: 'max_subarray([5, 4, -1, 7, 8])', expected: '23' },
      ],
    },
    {
      id: 'analyzing-recursion/count-inversions', title: 'Count inversions', level: 'hard', patterns: ['divide-and-conquer'],
      statement: [
        { t: 'p', text: 'An **inversion** in `a` is a pair of positions $i < j$ with `a[i] > a[j]`. Count the inversions of `a` in $O(n log n)$. (The count measures how far a list is from sorted: 0 when sorted, $n(n − 1)/2$ when reversed.)' },
      ],
      examples: [
        { input: 'a = [2, 4, 1, 3, 5]', output: '3', explanation: '$(2, 1)$, $(4, 1)$, $(4, 3)$.' },
        { input: 'a = [5, 4, 3, 2, 1]', output: '10' },
        { input: 'a = [1, 1, 1]', output: '0', explanation: 'Equal values are not inversions.' },
      ],
      constraints: ['$0 ≤ n ≤ 10⁵$'],
      hints: [
        'Checking every pair is $O(n²)$: 5 billion pairs for $n = 10⁵$.',
        'Split in halves. Inversions are inside the left half, inside the right half, or **split** (one element in each). Count split inversions while merging the two **sorted** halves.',
        'During the merge, when an element of the right half is taken before the remaining left elements, it is smaller than all of them: that is `len(left) - i` split inversions at once.',
      ],
      bruteForce: {
        idea: 'Check every pair.',
        code: `def count_inversions(a):
    n = len(a)
    return sum(1 for i in range(n) for j in range(i + 1, n) if a[i] > a[j])`,
        time: '$Θ(n²)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'Merge sort that counts split inversions during each merge.',
        code: `def count_inversions(a):
    def sort_count(b):
        """Return (sorted copy of b, number of inversions in b)."""
        if len(b) <= 1:
            return b, 0
        mid = len(b) // 2
        left, x = sort_count(b[:mid])
        right, y = sort_count(b[mid:])
        merged, i, j, split = [], 0, 0, 0
        while i < len(left) and j < len(right):
            if left[i] <= right[j]:
                merged.append(left[i])
                i += 1
            else:
                merged.append(right[j])
                j += 1
                split += len(left) - i     # right[j-1] < left[i:]
        merged.extend(left[i:])
        merged.extend(right[j:])
        return merged, x + y + split
    return sort_count(list(a))[1]`,
        time: '$Θ(n log n)$', space: '$Θ(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Split inversions are counted exactly once.** Sorting each half does not change which pairs are split inversions: a split pair is one element from the left half and one from the right, and its status depends only on the two values. While merging, suppose `right[j]` is taken while `left[i:]` remains. Since `left[i] > right[j]` (otherwise `left[i]` would have been taken; ties take the left element, so equal values are not counted) and `left` is sorted, **every** element of `left[i:]` is greater than `right[j]`: exactly `len(left) - i` split inversions involve `right[j]`, and all are counted at this moment. Left elements taken never add anything, because the right elements still waiting are all at least as large. So the total is (inversions in left) + (in right) + (split), correct by induction. ∎' },
        { t: 'p', text: '**Cost:** two calls on halves plus a merge and two slices, all $Θ(n)$: $T(n) = 2T(n/2) + Θ(n) = Θ(n log n)$, about $1.7 × 10⁶$ steps for $n = 10⁵$ instead of $5 × 10⁹$. **Space:** $S(n) = Θ(n) + S(n/2) = Θ(n)$. The idea, doing extra counting inside the combine step without changing its order of growth, is the general way divide and conquer answers questions about pairs.' },
      ],
      tests: [
        { input: 'count_inversions([2, 4, 1, 3, 5])', expected: '3' },
        { input: 'count_inversions([5, 4, 3, 2, 1])', expected: '10' },
        { input: 'count_inversions([1, 1, 1])', expected: '0' },
        { input: 'count_inversions([])', expected: '0' },
        { input: 'count_inversions([3, 1, 2])', expected: '2' },
      ],
    },
    {
      id: 'analyzing-recursion/find-peak', title: 'Find a peak element', level: 'interview', patterns: ['binary-search', 'divide-and-conquer'],
      statement: [
        { t: 'p', text: 'A **peak** is an element strictly greater than its neighbours; positions outside the list count as $−∞$, so an end element only needs to beat its one neighbour. In `a`, adjacent elements are never equal. Return the index of **any** peak in $O(log n)$, and prove that your method always finds one.' },
      ],
      examples: [
        { input: 'a = [1, 2, 3, 1]', output: '2' },
        { input: 'a = [1, 2, 1, 3, 5, 6, 4]', output: '1 or 5', explanation: 'Both 2 (index 1) and 6 (index 5) are peaks; either is accepted.' },
        { input: 'a = [7]', output: '0' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁵$', '`a[i] != a[i + 1]` for every $i$.'],
      hints: [
        'A linear scan for the first `i` with `a[i] > a[i + 1]` works. Why must such a peak exist?',
        'Look at the middle and its right neighbour. If `a[mid] < a[mid + 1]`, the values rise to the right. Can the right part be peak-free?',
        'Keep a range `lo..hi` that always contains a peak. Compare `a[mid]` with `a[mid + 1]` and keep the uphill side. The recurrence is the one for binary search.',
      ],
      bruteForce: {
        idea: 'Scan for the first position where the next value is smaller.',
        code: `def find_peak(a):
    for i in range(len(a) - 1):
        if a[i] > a[i + 1]:
            return i
    return len(a) - 1`,
        time: '$O(n)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'Binary search toward the uphill side.',
        code: `def find_peak(a, lo=0, hi=None):
    if hi is None:
        hi = len(a) - 1
    if lo == hi:
        return lo
    mid = (lo + hi) // 2               # mid < hi, so a[mid + 1] exists
    if a[mid] < a[mid + 1]:
        return find_peak(a, mid + 1, hi)
    return find_peak(a, lo, mid)`,
        time: '$Θ(log n)$', space: '$Θ(log n)$ stack',
      },
      whyItWorks: [
        { t: 'p', text: '**Invariant:** `a[lo..hi]` is non-empty, and either $lo = 0$ or `a[lo - 1] < a[lo]`, and either $hi = n − 1$ or `a[hi] > a[hi + 1]`. In words: the range is entered "uphill" from both sides. **Such a range contains a peak of the whole list:** take its largest element `a[m]`. Inside the range its neighbours are smaller. At $m = lo$, the outside neighbour `a[lo - 1]` (if it exists) is smaller by the invariant; likewise at $m = hi$. So `a[m]` is a peak.' },
        { t: 'p', text: '**Maintenance.** Initially $lo = 0$ and $hi = n − 1$. ✓ If `a[mid] < a[mid + 1]`, the new range `mid+1..hi` has `a[(mid+1) - 1] < a[mid+1]`: entered uphill from the left; the right side is unchanged. ✓ Otherwise `a[mid] > a[mid + 1]` (they are never equal), and `lo..mid` is entered uphill from the right. ✓ **Termination:** with $lo < hi$, $mid < hi$, so both new ranges are strictly smaller. When $lo = hi$, the single element is the largest in its range, hence a peak by the argument above. ∎' },
        { t: 'p', text: '**Cost:** one call on about half the range with $O(1)$ work: $T(n) = T(n/2) + O(1) = Θ(log n)$, at most 17 calls for $n = 10⁵$. The surprise is that a problem with no sorted input still allows binary search: what binary search really needs is a test that tells you which half **must** contain an answer. This is the idea behind [Binary Search on the Answer](#binary-search-on-answer).' },
      ],
      tests: [
        { input: 'find_peak([1, 2, 3, 1])', expected: '2' },
        { input: 'find_peak([7])', expected: '0' },
        { input: 'find_peak([3, 2, 1])', expected: '0' },
        { input: 'find_peak([1, 2, 3])', expected: '2' },
        { input: '(lambda a, i: (i == 0 or a[i - 1] < a[i]) and (i == len(a) - 1 or a[i] > a[i + 1]))([1, 2, 1, 3, 5, 6, 4], find_peak([1, 2, 1, 3, 5, 6, 4]))', expected: 'True' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'mcq', id: 'kc-abf', prompt: [{ t: 'p', text: 'In $T(n) = aT(n/b) + f(n)$, what do $a$, $b$ and $f(n)$ stand for?' }], options: [
        { text: '$a$: recursive calls per call; $n/b$: the size of each; $f(n)$: the call\'s own (non-recursive) work.', correct: true, why: 'Those are the three facts read off the code.' },
        { text: '$a$: the base case; $b$: the depth; $f(n)$: the total time.', correct: false, why: 'The base case is separate, depth is $log_b n$, and $f(n)$ is only one call\'s own work.' },
        { text: '$a$: distinct subproblems; $b$: calls per level; $f(n)$: the space.', correct: false, why: '$a$ counts calls actually made (two identical calls count twice); $f$ is time.' },
        { text: '$a$: the input size; $b$: the number of levels; $f(n)$: the leaves.', correct: false, why: 'The input size is $n$; the number of leaves is $n^(log_b a)$.' },
      ] },
      { type: 'short', id: 'kc-half-one', prompt: [{ t: 'p', text: 'Solve $T(n) = T(n/2) + 1$ in $Θ$ notation.' }], accept: ['θ(log n)', 'theta(log n)', 'o(log n)', 'log n', 'logn', 'θ(logn)', 'Θ(log n)', 'log(n)'],
        why: 'Halving reaches size 1 after $log₂ n$ steps, each costing 1. Master: $a = 1 = 2⁰$, balanced, $Θ(log n)$.' },
      { type: 'truefalse', id: 'kc-master-subtract', prompt: [{ t: 'p', text: 'The Master Theorem gives the solution of $T(n) = 2T(n − 1) + 1$.' }], answer: false,
        why: 'The size is reduced by subtraction, so there is no constant $b > 1$. Unrolling gives $Θ(2ⁿ)$.' },
    ],
    mcqs: [
      { type: 'complexity', id: 'cx-root', prompt: [{ t: 'p', text: 'Solve $T(n) = 2T(n/2) + n²$.' }], options: [
        { text: '$Θ(n²)$', correct: true, why: '$a = 2 < bᵈ = 4$: level costs halve, the root dominates.' },
        { text: '$Θ(n² log n)$', correct: false, why: 'That would need $a = bᵈ = 4$, as in $4T(n/2) + n²$.' },
        { text: '$Θ(n log n)$', correct: false, why: 'The root alone already costs $n²$.' },
        { text: '$Θ(n)$', correct: false, why: 'The leaves total only $n$, but the root costs $n²$.' },
      ] },
      { type: 'complexity', id: 'cx-three-thirds', prompt: [{ t: 'p', text: 'What is the running time of `f(a, 0, len(a))`?' }], code: `def f(a, lo, hi):
    if hi - lo <= 2:
        return
    third = (hi - lo) // 3
    f(a, lo, lo + third)
    f(a, lo + third, hi - third)
    f(a, hi - third, hi)`, options: [
        { text: '$Θ(n)$', correct: true, why: '$T(n) = 3T(n/3) + Θ(1)$: $a = 3 > 3⁰$, leaves dominate, $Θ(n^(log₃ 3)) = Θ(n)$.' },
        { text: '$Θ(n log n)$', correct: false, why: 'That needs $Θ(n)$ own work per call; here it is constant.' },
        { text: '$Θ(log n)$', correct: false, why: 'That would be one call on a third; there are three calls.' },
        { text: '$Θ(n²)$', correct: false, why: 'The tree has about $n$ leaves and fewer internal nodes; nothing is quadratic.' },
      ] },
      { type: 'short', id: 'sh-four-half', prompt: [{ t: 'p', text: 'Solve $T(n) = 4T(n/2) + n$ in $Θ$ notation.' }], accept: ['θ(n^2)', 'theta(n^2)', 'o(n^2)', 'n^2', 'n²', 'θ(n²)', 'Θ(n²)', 'Θ(n^2)', 'n*n'],
        why: '$a = 4 > bᵈ = 2$: the leaves dominate, $n^(log₂ 4) = n²$.' },
      { type: 'mcq', id: 'mcq-bogus', prompt: [{ t: 'p', text: 'What is wrong with: "Assume $T(n/2) = O(n/2)$. Then $T(n) = 2T(n/2) + n = O(n) + n = O(n)$"?' }], options: [
        { text: 'The induction must show $T(n) ≤ cn$ with the same constant $c$; it yields $cn + n$, so the constant grows each level.', correct: true, why: 'Hiding the constant inside $O$ makes a growing constant look fixed. The true solution is $Θ(n log n)$.' },
        { text: 'The base case is missing; with it the proof is fine.', correct: false, why: 'No base case can repair a step that fails: $cn + n ≤ cn$ is false.' },
        { text: '$O(n) + n$ is $O(n²)$, not $O(n)$.', correct: false, why: '$O(n) + n$ is $O(n)$ for one fixed function; the problem is applying this at every level of an induction.' },
        { text: 'Nothing: $T(n)$ is $O(n)$.', correct: false, why: '$T(n) = n log₂ n + n$ for $T(1) = 1$, which is not $O(n)$.' },
      ] },
      { type: 'mcq', id: 'mcq-not-master', prompt: [{ t: 'p', text: 'Which recurrence can the (simplified) Master Theorem solve?' }], options: [
        { text: '$T(n) = 5T(n/2) + n²$', correct: true, why: '$a = 5$, $b = 2$, $d = 2$: $5 > 4$, so the leaves dominate: $Θ(n^(log₂ 5)) ≈ Θ(n^2.32)$.' },
        { text: '$T(n) = T(n − 1) + n$', correct: false, why: 'Subtraction: no $b$. Unrolling gives $Θ(n²)$.' },
        { text: '$T(n) = T(n/3) + T(2n/3) + n$', correct: false, why: 'Two different sizes. The recursion tree gives $Θ(n log n)$.' },
        { text: '$T(n) = √n · T(√n) + n$', correct: false, why: 'Neither $a$ nor $b$ is a constant.' },
      ] },
      { type: 'complexity', id: 'cx-merge-space', prompt: [{ t: 'p', text: 'Merge sort with slices: each call holds $Θ(n)$ references while its recursive calls run. What is its peak auxiliary space?' }], options: [
        { text: '$Θ(n)$', correct: true, why: '$S(n) = Θ(n) + S(n/2)$: only one path is active at a time, and $n + n/2 + n/4 + … ≤ 2n$.' },
        { text: '$Θ(n log n)$', correct: false, why: 'That adds the memory of all calls on a level, but siblings never coexist.' },
        { text: '$Θ(log n)$', correct: false, why: 'That counts frames only, not the slices they hold.' },
        { text: '$Θ(n²)$', correct: false, why: 'The pieces shrink geometrically along a path.' },
      ] },
      { type: 'trace', id: 'trace-float-log', prompt: [{ t: 'p', text: 'What does this print?' }], code: `import math
print(math.log(8, 2) == 3, math.log(125, 5) == 3, 5 ** 3 == 125)`, answer: 'True False True',
        why: '`math.log(125, 5)` computes `log(125) / log(5)` in floating point and gets `3.0000000000000004`. Deciding a Master Theorem case by comparing floats can fail; compare $a$ with `b ** d` as integers.' },
      { type: 'mcq', id: 'mcq-unequal', prompt: [{ t: 'p', text: '[Advanced] A pivot always splits $n$ items into $n/10$ and $9n/10$, with $Θ(n)$ partitioning. The running time is:' }], options: [
        { text: '$Θ(n log n)$', correct: true, why: 'Every level costs at most $n$, full levels cost exactly $n$, and both the shortest ($log₁₀ n$) and longest ($log_(10/9) n$) paths are $Θ(log n)$.' },
        { text: '$Θ(n²)$', correct: false, why: 'Quadratic needs a constant-size side ($T(n − 1) + n$); a constant *fraction* keeps the depth logarithmic.' },
        { text: '$Θ(n)$', correct: false, why: 'The parts add up to all $n$ items, so the level costs do not shrink. (With parts adding to less than $n$, as in $T(n/5) + T(7n/10) + n$, they would, and the answer would be $Θ(n)$.)' },
        { text: '$Θ(n log² n)$', correct: false, why: 'There are $Θ(log n)$ levels of at most $n$ each: one log factor.' },
      ] },
      { type: 'mcq', id: 'mcq-fib-sandwich', prompt: [{ t: 'p', text: 'Why does $2T(n − 2) + c ≤ T(n) ≤ 2T(n − 1) + c$ hold for $T(n) = T(n − 1) + T(n − 2) + c$?' }], options: [
        { text: 'Because $T$ is non-decreasing, so $T(n − 2) ≤ T(n − 1)$; replace one term by the other in each direction.', correct: true, why: 'More input never costs less here. The two simpler recurrences give $Ω(√2ⁿ)$ and $O(2ⁿ)$.' },
        { text: 'Because the Master Theorem bounds both sides.', correct: false, why: 'These are subtract recurrences; the Master Theorem does not apply.' },
        { text: 'Because $T(n − 1) = 2T(n − 2)$ exactly.', correct: false, why: 'That is not true; $T(n − 1) / T(n − 2)$ tends to $φ ≈ 1.618$.' },
        { text: 'It does not hold; the bounds are reversed.', correct: false, why: 'Replacing the smaller term by the larger can only increase the right side.' },
      ] },
    ],
    conceptual: [
      { id: 'con-three-regimes', question: 'Explain, with a recursion tree, why $T(n) = aT(n/b) + nᵈ$ has three possible kinds of answer, and which recurrence of each kind appears in a real algorithm.',
        modelAnswer: [{ t: 'p', text: 'In the recursion tree, level $j$ has $aʲ$ calls on inputs of size $n/bʲ$, each doing $(n/bʲ)ᵈ$ work, so the level costs $nᵈ (a/bᵈ)ʲ$. The levels form a geometric series with ratio $r = a/bᵈ$ over $log_b n + 1$ levels, and a geometric series is dominated by its largest term unless all terms are equal. If $r < 1$ the costs shrink and the root dominates: $Θ(nᵈ)$, for example $2T(n/2) + n²$ or binary search with slices, $T(n/2) + n = Θ(n)$. If $r = 1$ all levels cost $nᵈ$ and there are about $log_b n$ of them: $Θ(nᵈ log n)$, for example merge sort $2T(n/2) + n = Θ(n log n)$ and binary search $T(n/2) + 1 = Θ(log n)$. If $r > 1$ the costs grow and the leaves dominate: there are $n^(log_b a)$ leaves, so $Θ(n^(log_b a))$, for example tree traversal $2T(n/2) + 1 = Θ(n)$ and Karatsuba $3T(n/2) + n = Θ(n^1.585)$. This is exactly the simplified Master Theorem: compare $a$ with $bᵈ$.' }],
        rubric: ['Computes the cost of level $j$ as $nᵈ (a/bᵈ)ʲ$.', 'Uses the geometric series fact for the three ratios.', 'Gives the leaf count $n^(log_b a)$.', 'Names a real algorithm for each regime.'] },
      { id: 'con-substitution', question: 'Describe the substitution method, show why the "proof" that $2T(n/2) + n = O(n)$ is invalid, and show how strengthening the hypothesis proves $2T(n/2) + 1 = O(n)$.',
        modelAnswer: [{ t: 'p', text: 'Substitution guesses a bound with explicit constants and proves it by induction: assume it for smaller inputs, substitute it for the recursive terms, and show the bound for $n$ with the same constants, plus base cases. For $2T(n/2) + n$, assuming $T(n/2) ≤ c · n/2$ gives $T(n) ≤ cn + n$, which is not $≤ cn$ for any constant $c$; writing $O(n)$ hides that the constant would have to grow by one at every level, and indeed the true answer is $n log₂ n + n$. For $2T(n/2) + 1$ with $T(1) = 1$, the guess $T(n) ≤ cn$ also fails, giving $cn + 1$, but here the excess is only a constant, so we prove the stronger $T(n) ≤ cn − 1$: then $T(n) ≤ 2(cn/2 − 1) + 1 = cn − 1$, and the base case $1 ≤ c − 1$ holds for $c = 2$. The stronger hypothesis gives more to work with in the step. So $T(n) ≤ 2n − 1 = O(n)$.' }],
        rubric: ['Explains guess, substitute, prove with explicit constants, base case.', 'Identifies $cn + n$ as the failure and the hidden growing constant.', 'Proves $T(n) ≤ cn − 1$ with a valid base case.', 'Explains why strengthening helps.'] },
    ],
    codingExercises: [
      { id: 'ex-master',
        prompt: [
          { t: 'p', text: 'Write `master(a, b, d)` for integers $a ≥ 1$, $b ≥ 2$, $d ≥ 0$, returning which part dominates $T(n) = aT(n/b) + Θ(nᵈ)$: `"root"`, `"balanced"` or `"leaves"`.' },
          { t: 'p', text: 'Do not use floating-point logarithms: `master(125, 5, 3)` must be `"balanced"`.' },
        ],
        starterCode: `def master(a, b, d):
    pass`,
        solution: `def master(a, b, d):
    if a < b ** d:
        return "root"         # Θ(n^d)
    if a == b ** d:
        return "balanced"     # Θ(n^d log n)
    return "leaves"           # Θ(n^(log_b a))`,
        tests: [
          { input: 'master(2, 2, 1)', expected: "'balanced'" },
          { input: 'master(1, 2, 0)', expected: "'balanced'" },
          { input: 'master(2, 2, 0)', expected: "'leaves'" },
          { input: 'master(2, 2, 2)', expected: "'root'" },
          { input: 'master(125, 5, 3)', expected: "'balanced'" },
          { input: 'master(3, 2, 1)', expected: "'leaves'" },
        ] },
      { id: 'ex-fib-calls',
        prompt: [{ t: 'p', text: 'Write `fib_calls(n)` returning the number of calls naive `fib(n)` makes (counting the first), using the recurrence $C(0) = C(1) = 1$, $C(n) = C(n − 1) + C(n − 2) + 1$, in $O(n)$ time with a loop.' }],
        starterCode: `def fib_calls(n):
    pass`,
        solution: `def fib_calls(n):
    prev, cur = 1, 1            # C(0), C(1)
    for _ in range(n - 1):
        prev, cur = cur, cur + prev + 1
    return cur if n >= 1 else prev`,
        tests: [
          { input: 'fib_calls(0)', expected: '1' },
          { input: 'fib_calls(1)', expected: '1' },
          { input: 'fib_calls(5)', expected: '15' },
          { input: 'fib_calls(20)', expected: '21891' },
          { input: 'fib_calls(30)', expected: '2692537' },
        ] },
    ],
    masteryChallenge: {
      id: 'analyzing-recursion/fast-fibonacci', title: 'Fibonacci in O(log n) arithmetic operations', level: 'interview', patterns: ['divide-and-conquer'],
      statement: [
        { t: 'p', text: 'Compute $F(n)$ ($F(0) = 0$, $F(1) = 1$, $F(n) = F(n − 1) + F(n − 2)$) using $O(log n)$ arithmetic operations, with the **fast doubling** identities' },
        { t: 'formula', text: 'F(2k) = F(k) · (2F(k + 1) − F(k))        F(2k + 1) = F(k)² + F(k + 1)²' },
        { t: 'p', text: 'Prove the identities, write the recurrence for your function and solve it, and explain why "$O(log n)$ time" needs a qualification for large $n$.' },
      ],
      examples: [
        { input: 'n = 10', output: '55' },
        { input: 'n = 0', output: '0' },
        { input: 'n = 90', output: '2880067194370816120' },
      ],
      constraints: ['$0 ≤ n ≤ 10⁶$'],
      hints: [
        'A loop computes $F(n)$ in $n$ additions. To do better, jump from $k$ to $2k$.',
        'Return the **pair** $(F(n), F(n + 1))$. From the pair for $k = ⌊n/2⌋$, the identities give $F(2k)$ and $F(2k + 1)$; for odd $n$ you also need $F(2k + 2) = F(2k) + F(2k + 1)$.',
        'To prove the identities, first prove $F(m + j) = F(m) F(j + 1) + F(m − 1) F(j)$ for $m ≥ 1$, by induction on $j$, then choose $m$ and $j$.',
      ],
      bruteForce: {
        idea: 'Iterate n times with two rolling values.',
        code: `def fib(n):
    a, b = 0, 1
    for _ in range(n):
        a, b = b, a + b
    return a`,
        time: '$Θ(n)$ additions', space: '$O(1)$ numbers',
      },
      optimized: {
        idea: 'Fast doubling: from (F(k), F(k+1)) compute (F(2k), F(2k+1)), recursing on n // 2.',
        code: `def fib(n):
    def pair(n):
        """Return (F(n), F(n + 1))."""
        if n == 0:
            return (0, 1)
        a, b = pair(n // 2)            # a = F(k), b = F(k + 1), k = n // 2
        c = a * (2 * b - a)            # F(2k)
        d = a * a + b * b              # F(2k + 1)
        if n % 2 == 0:
            return (c, d)
        return (d, c + d)              # (F(2k + 1), F(2k + 2))
    return pair(n)[0]`,
        time: '$Θ(log n)$ arithmetic operations', space: '$Θ(log n)$ stack',
      },
      whyItWorks: [
        { t: 'p', text: '**Lemma:** $F(m + j) = F(m) F(j + 1) + F(m − 1) F(j)$ for all $m ≥ 1$, $j ≥ 0$. Fix $m$ and induct on $j$. $j = 0$: $F(m) · 1 + F(m − 1) · 0 = F(m)$ ✓. $j = 1$: $F(m) · 1 + F(m − 1) · 1 = F(m + 1)$ ✓. Step ($j ≥ 1$, assuming $j$ and $j − 1$): $F(m + j + 1) = F(m + j) + F(m + j − 1) = F(m)[F(j + 1) + F(j)] + F(m − 1)[F(j) + F(j − 1)] = F(m) F(j + 2) + F(m − 1) F(j + 1)$ ✓.' },
        { t: 'p', text: '**Identities.** With $m = j = k ≥ 1$: $F(2k) = F(k) F(k + 1) + F(k − 1) F(k) = F(k)(F(k + 1) + F(k − 1))$, and $F(k − 1) = F(k + 1) − F(k)$, so $F(2k) = F(k)(2F(k + 1) − F(k))$; for $k = 0$ both sides are 0. With $m = k + 1$, $j = k$: $F(2k + 1) = F(k + 1)² + F(k)²$. **Correctness of `pair`** by strong induction on $n$: $n = 0$ returns $(F(0), F(1))$; otherwise `pair(n // 2)` returns $(F(k), F(k + 1))$ by hypothesis, the identities give $c = F(2k)$, $d = F(2k + 1)$, and $n = 2k$ or $2k + 1$ selects the right pair (using $F(2k + 2) = c + d$). ∎' },
        { t: 'p', text: '**Recurrence:** one call on $⌊n/2⌋$ plus a constant number of arithmetic operations: $T(n) = T(n/2) + Θ(1) = Θ(log n)$ operations, 20 levels for $n = 10⁶$ against a million additions. **The qualification:** $F(n)$ has about $0.694n$ bits, so for large $n$ the operations are not $O(1)$ (the word-RAM assumption fails). Counting bit cost, the last level multiplies two numbers of about $0.35n$ bits, and with Karatsuba multiplication $M(m) = Θ(m^1.585)$ the recurrence is $T(n) = T(n/2) + Θ(M(n)) = Θ(M(n))$: dominated by the root, like any $T(n/2) + f(n)$ with polynomial $f$. The loop, by contrast, performs $n$ additions of up to $0.694n$-bit numbers: $Θ(n²)$ bit operations. Fast doubling is still far faster: measured for $n = 10⁶$ on CPython 3.13, about 0.08 seconds against 14 seconds for the loop.' },
      ],
      tests: [
        { input: 'fib(10)', expected: '55' },
        { input: 'fib(0)', expected: '0' },
        { input: 'fib(1)', expected: '1' },
        { input: 'fib(90)', expected: '2880067194370816120' },
        { input: 'fib(1000) % 1_000_000_007', expected: '517691607' },
      ],
    },
  },

  // M — summary sheet
  summary: {
    keyIdeas: [
      '**Recurrence** = (calls made) × $T$(their sizes) + $f(n)$, the call\'s own work, plus a base case. Count every call made and every hidden cost (slices, scans, merges).',
      '**Unrolling:** substitute until a pattern appears, then sum. $T(n − 1) + c = Θ(n)$; $T(n − 1) + n = Θ(n²)$; $T(n/2) + c = Θ(log n)$; $T(n/2) + n = Θ(n)$.',
      '**Recursion tree:** add by levels. The levels are a geometric series: shrinking → the root dominates; equal → (level cost) × (levels); growing → the leaves dominate.',
      '**Substitution:** guess, then prove by induction with one explicit constant. Never write $O$ inside the induction. If the step leaves a lower-order excess, strengthen the guess (e.g. $cn − 1$).',
      '**Master Theorem** for $aT(n/b) + Θ(nᵈ)$: $a < bᵈ$ → $Θ(nᵈ)$; $a = bᵈ$ → $Θ(nᵈ log n)$; $a > bᵈ$ → $Θ(n^(log_b a))$. Leaves: $n^(log_b a)$. Compare as integers.',
      'Not covered by the Master Theorem: subtraction ($T(n − 1)$), unequal parts, non-constant $a$ or $b$, $f$ in a gap ($n/log n$).',
      '**Subtract and conquer:** one call sums $f$ along a chain ($T(n − 1) + Θ(nᵈ) = Θ(nᵈ⁺¹)$); $a > 1$ calls give exponential $Θ(a^(n/b))$. Fibonacci is sandwiched between $√2ⁿ$ and $2ⁿ$; exactly $Θ(φⁿ)$.',
      '**Space:** $S(n) = $ (memory one call holds) $+ S$(largest child). A maximum, not a sum: merge sort with slices is $Θ(n)$ space.',
      'Check an analysis by the **doubling ratio**: about 2 for $n$, slightly above 2 for $n log n$, 3 for $n^1.585$, 4 for $n²$; or evaluate the recurrence directly.',
      '[Advanced] Unequal splits: bound the tree above (max depth) and below (full levels), or use Akra–Bazzi. Change variables for $T(√n)$: $m = log n$.',
    ],
    complexity: [
      { operation: '$T(n/2) + O(1)$', worst: '$Θ(log n)$', why: 'Balanced; $log₂ n$ levels of constant work.' },
      { operation: '$T(n/2) + O(n)$', worst: '$Θ(n)$', why: 'Root dominates; geometric series.' },
      { operation: '$2T(n/2) + O(1)$', worst: '$Θ(n)$', why: 'Leaves dominate; $2n − 1$ calls.' },
      { operation: '$2T(n/2) + O(n)$', worst: '$Θ(n log n)$', why: 'Balanced; $n$ per level.' },
      { operation: '$T(n − 1) + O(n)$', worst: '$Θ(n²)$', why: 'Arithmetic series.' },
      { operation: '$2T(n − 1) + O(1)$', worst: '$Θ(2ⁿ)$', why: 'Doubling calls per level.' },
    ],
    templates: [
      { id: 'tpl-tree', title: 'Recursion-tree worksheet', lang: 'text', code: `Recurrence:  T(n) = a T(n/b) + f(n)
Level j:     a^j calls, each on size n / b^j
Level cost:  a^j * f(n / b^j)
Levels:      j = 0 .. log_b(n)
Ratio r between consecutive level costs:
  r < 1  -> root dominates:    T(n) = Θ(f(n))
  r = 1  -> all levels equal:  T(n) = Θ(f(n) * log n)
  r > 1  -> leaves dominate:   T(n) = Θ(n^(log_b a))` },
      { id: 'tpl-master', title: 'Master Theorem (polynomial f), as code', code: `def master(a, b, d):
    """T(n) = a*T(n/b) + Θ(n^d). Integers: avoid float logs."""
    if a < b ** d:
        return "Θ(n^d)"
    if a == b ** d:
        return "Θ(n^d log n)"
    return "Θ(n^(log_b a))"` },
      { id: 'tpl-check', title: 'Check a solution numerically', code: `from functools import cache

@cache
def T(n):
    return 1 if n <= 1 else 2 * T(n // 2) + n   # your recurrence

for k in (10, 15, 20):
    n = 2 ** k
    print(n, T(2 * n) / T(n))                    # compare with the predicted ratio` },
    ],
  },

  flashcards: [
    { id: 'fc-recurrence', front: 'How do you write the recurrence of a recursive function?', back: '$T(n) = $ sum of $T$(size) over the calls it makes $+ f(n)$, its own work; plus a base case.' },
    { id: 'fc-levels', front: 'Recursion tree: what decides the answer?', back: 'The ratio $r$ between consecutive level costs: $r < 1$ root, $r = 1$ (level cost) × (levels), $r > 1$ leaves.' },
    { id: 'fc-leaves', front: 'How many leaves does the tree of $aT(n/b) + f(n)$ have?', back: '$a^(log_b n) = n^(log_b a)$.' },
    { id: 'fc-master', front: 'Simplified Master Theorem for $aT(n/b) + Θ(nᵈ)$?', back: '$a < bᵈ$: $Θ(nᵈ)$. $a = bᵈ$: $Θ(nᵈ log n)$. $a > bᵈ$: $Θ(n^(log_b a))$.' },
    { id: 'fc-ms', front: 'Merge sort, binary search, tree traversal recurrences?', back: '$2T(n/2) + n = Θ(n log n)$; $T(n/2) + 1 = Θ(log n)$; $2T(n/2) + 1 = Θ(n)$.' },
    { id: 'fc-slices', front: 'Binary search passing slices?', back: '$T(n) = T(n/2) + Θ(n) = Θ(n)$: the copies dominate.' },
    { id: 'fc-karatsuba', front: 'Karatsuba recurrence and solution?', back: '$3T(n/2) + Θ(n) = Θ(n^(log₂ 3)) ≈ Θ(n^1.585)$.' },
    { id: 'fc-not-master', front: 'Four recurrence types the Master Theorem cannot solve?', back: 'Subtraction $T(n − 1)$; unequal sizes $T(n/3) + T(2n/3)$; non-constant $a$ or $b$; $f$ in a gap such as $n / log n$.' },
    { id: 'fc-subtract', front: '$T(n − 1) + n$ and $2T(n − 1) + 1$?', back: '$Θ(n²)$ and $Θ(2ⁿ)$.' },
    { id: 'fc-bogus', front: 'Why is "$T(n) = 2 · O(n/2) + n = O(n)$" invalid?', back: 'The induction must reproduce the same constant: $cn + n ≰ cn$. The constant grows each level; the truth is $Θ(n log n)$.' },
    { id: 'fc-strengthen', front: 'How do you prove $2T(n/2) + 1 = O(n)$ by substitution?', back: 'Prove the stronger $T(n) ≤ cn − 1$: $2(cn/2 − 1) + 1 = cn − 1$; base needs $c ≥ 2$.' },
    { id: 'fc-space-rec', front: 'Space recurrence of a recursive function?', back: '$S(n) = $ (memory one call holds) $+ S$(largest child): a maximum, because siblings run one after another.' },
    { id: 'fc-unequal', front: '$T(n/3) + T(2n/3) + n$?', back: '$Θ(n log n)$: each level ≤ $n$, full levels $= n$, depth $Θ(log n)$ on every path.' },
  ],
};
