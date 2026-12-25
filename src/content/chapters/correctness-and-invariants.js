// Chapter 5 · Proving Code Correct: Invariants and Induction. Data only (schema v1): no functions, no markup.
export default {
  schemaVersion: 1,
  id: 'correctness-and-invariants',

  // A — objectives
  objectives: [
    'State what it means for code to be **correct**: a specification made of a **precondition** and a **postcondition**, plus **termination**.',
    'Explain why tests can show a bug but never its absence, and use a **counterexample** to refute a claim.',
    'Write a proof by **mathematical induction**: base case, inductive hypothesis, inductive step.',
    'Prove a loop correct with a **loop invariant** in three parts: initialization, maintenance and termination.',
    'Prove a loop **terminates** with a **variant**: a non-negative integer that strictly decreases on every iteration.',
    'Design loops *from* an invariant (the meaning of each pointer first, the code second), and so avoid off-by-one errors.',
    'Check invariants in practice with `assert` and **stress testing** against a brute-force solution.',
    'Use strong induction and the smallest-counterexample argument, and see how they prove recursive code correct. [Advanced]',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'math-foundations': 'The arithmetic and geometric series (proved again here by induction), floors and the count $b − a + 1$ of an inclusive range (used for the variant of binary search), and $log₂ n$ as a halving count.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'A bridge engineer does not build a bridge, drive 50 trucks over it and declare it safe. They *calculate* that every beam can carry its load, for every load the bridge is designed for. The trucks are a check on the calculation, not a replacement for it.' },
    { t: 'p', text: 'Programmers usually stop at the trucks. We run a few examples, they pass, and we move on, until an input nobody tried (an empty list, a negative number, the target in the very last position) breaks the code in production or in an interview. This chapter gives you the calculation: short, practical arguments that a piece of code is right for **every** valid input.' },
    { t: 'p', text: 'There are only two tools, and they are really one. **Induction** proves that a statement holds for $n = 0, 1, 2, …$ by showing the first case and showing that each case carries over to the next, like dominoes. A **loop invariant** is induction applied to a loop: a fact that is true before the first iteration and that every iteration keeps true. Used well, they do more than prove code correct after the fact. They tell you how to write it, and they make off-by-one errors almost impossible.' },
    { t: 'predict', prompt: 'The formula $n² + n + 41$ gives a prime number for $n = 0, 1, 2, …, 39$: forty cases in a row. Is it prime for every $n ≥ 0$? Answer yes or no.', accept: ['no', 'n', 'false'], placeholder: 'yes or no', explain: '**No.** At $n = 40$ it gives $1600 + 40 + 41 = 1681 = 41 × 41$. Forty passing cases proved nothing; one counterexample settles it. Code is the same: passing tests is evidence, not proof.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'specs', title: 'What "correct" means: specifications', label: 'essential',
      blocks: [
        { t: 'p', text: 'Code can only be correct *with respect to* something: a statement of what it is supposed to do. That statement is a **specification**, and it has two halves.' },
        { t: 'list', items: [
          '**Precondition:** what the caller promises about the input. *"`a` is a non-empty list of numbers."*',
          '**Postcondition:** what the function promises about the result, whenever the precondition held. *"The return value is an element of `a`, and no element of `a` is larger."*',
        ] },
        { t: 'p', text: 'A function is **correct** if, for *every* input that satisfies the precondition, it finishes and the postcondition holds. That splits into two separate claims, proved in different ways:' },
        { t: 'table', head: ['Claim', 'Meaning', 'Proved with'], rows: [
          ['**Partial correctness**', 'if the function returns, the answer satisfies the postcondition', 'invariants and induction'],
          ['**Termination**', 'the function does return, on every valid input', 'a variant: something that shrinks'],
          ['**Total correctness**', 'both together', 'both together'],
        ], caption: 'Correctness has two halves. A loop that never stops is "partially correct" but useless.' },
        { t: 'p', text: 'Writing the specification down is half the work, because most bugs are disagreements about it. Does "find the maximum" accept an empty list? If two elements tie, which index is returned? Is the list allowed to contain duplicates? A function cannot be right or wrong until these questions are answered.' },
        { t: 'callout', tone: 'interview', title: 'Clarify the specification first', blocks: [
          { t: 'p', text: 'Before writing code in an interview, ask about the precondition and postcondition out loud: "Can the list be empty? Can values be negative? If there are several answers, which one do you want?" Interviewers deliberately leave these open, and asking is part of what they score.' },
        ] },
        { t: 'p', text: 'What about inputs that break the precondition? The specification says nothing about them, so the function may do anything. In practice, good code either rejects them clearly (raise a `ValueError`) or the docstring says plainly what is assumed. Silently returning a wrong value is the one bad choice.' },
      ],
    },
    {
      id: 'tests-vs-proofs', title: 'Tests find bugs; arguments rule them out', label: 'essential',
      blocks: [
        { t: 'p', text: 'A test checks one input. A function on lists has infinitely many possible inputs. So no finite number of passing tests can show that the function is right for all of them, as $n² + n + 41$ showed above. But a single failing input proves the function is wrong. That asymmetry is the whole story:' },
        { t: 'list', items: [
          'To show a claim is **false**, one **counterexample** is enough: an input that satisfies the precondition but breaks the postcondition.',
          'To show a claim is **true** for all inputs, you need an **argument**: a reason that does not depend on which input you picked.',
        ] },
        { t: 'callout', tone: 'counterexample', title: 'A function that passes every obvious test', blocks: [
          { t: 'code', call: 'find_max([3, 9, 2])', code: `def find_max(a):
    best = 0
    for x in a:
        if x > best:
            best = x
    return best` },
          { t: 'p', text: '`find_max([3, 1, 4])` is 4, `find_max([7])` is 7, `find_max([2, 9, 9])` is 9. All correct. But `find_max([-5, -2])` returns 0, which is not even in the list. The bug is the assumption, hidden in `best = 0`, that some element is at least 0. The precondition never promised that.' },
        ] },
        { t: 'p', text: 'Testing still matters: arguments can contain mistakes, and tests catch them. The practical method is both. Reason about why the code works, then test the inputs where that reasoning is most likely to be wrong:' },
        { t: 'table', head: ['Edge case', 'Typical bug it exposes'], rows: [
          ['empty input', 'reading `a[0]`, dividing by `len(a)`'],
          ['one element; two elements', 'loops that run zero times, pointers that start equal'],
          ['all elements equal; duplicates', '`<` versus `<=`, which index is returned'],
          ['negative numbers, zero', 'starting values like `best = 0`'],
          ['already sorted; reverse sorted', 'the best or worst case of the algorithm'],
          ['answer at the first or last position', 'off-by-one loop bounds'],
          ['largest allowed input', 'too slow, or (in other languages) overflow'],
        ], caption: 'Where to aim your tests: the places reasoning most often goes wrong.' },
      ],
    },
    {
      id: 'induction', title: 'Mathematical induction', label: 'essential',
      blocks: [
        { t: 'p', text: 'Induction proves that a statement $P(n)$ is true for every integer $n ≥ n₀$. Think of an infinite row of dominoes, one for each $n$. To be sure they all fall, you need exactly two facts:' },
        { t: 'list', ordered: true, items: [
          '**Base case:** the first domino falls. Prove $P(n₀)$ directly.',
          '**Inductive step:** whenever one domino falls, the next one falls too. Prove that for every $k ≥ n₀$, *if* $P(k)$ is true *then* $P(k + 1)$ is true. The assumption "$P(k)$ is true" is called the **inductive hypothesis**.',
        ] },
        { t: 'p', text: 'Why is that enough? $P(n₀)$ holds by the base case. The step with $k = n₀$ turns it into $P(n₀ + 1)$. The step with $k = n₀ + 1$ gives $P(n₀ + 2)$, and so on: every $n$ is reached after finitely many steps. Notice what the step does *not* do: it does not assume what we want to prove. It proves an implication, "if $k$ then $k + 1$", for an arbitrary $k$.' },
        { t: 'callout', tone: 'proof', title: 'Proof: 1 + 2 + … + n = n(n + 1)/2 for every n ≥ 1', blocks: [
          { t: 'p', text: '**Base case** $n = 1$: the left side is 1 and the right side is $1 × 2 / 2 = 1$. Equal.' },
          { t: 'p', text: '**Inductive step.** Assume, for some $k ≥ 1$, that $1 + … + k = k(k + 1)/2$ (the inductive hypothesis). Then' },
          { t: 'formula', text: '1 + … + k + (k + 1)  =  k(k + 1)/2 + (k + 1)  =  (k + 1)(k/2 + 1)  =  (k + 1)(k + 2)/2' },
          { t: 'p', text: 'The first equality uses the hypothesis; the rest is algebra (factor out $k + 1$). The result is the formula with $n = k + 1$. So $P(k)$ implies $P(k + 1)$, and by induction the formula holds for all $n ≥ 1$. ∎' },
        ] },
        { t: 'p', text: 'This is a second proof of the formula from [Chapter 4](#math-foundations), and it shows a typical feature of induction: it *verifies* a formula you already have, but it does not tell you how to find one. Gauss\'s pairing found it; induction checks it with no cleverness at all.' },
        { t: 'callout', tone: 'proof', title: 'Proof: 1 + 2 + 4 + … + 2ᵏ = 2ᵏ⁺¹ − 1 for every k ≥ 0', blocks: [
          { t: 'p', text: '**Base** $k = 0$: $1 = 2¹ − 1$. **Step:** assume $1 + … + 2ᵏ = 2ᵏ⁺¹ − 1$. Adding the next term, $2ᵏ⁺¹ − 1 + 2ᵏ⁺¹ = 2 × 2ᵏ⁺¹ − 1 = 2ᵏ⁺² − 1$, which is the claim for $k + 1$. ∎' },
        ] },
        { t: 'p', text: 'An induction proof has a fixed shape, and writing out that shape is most of the work: state $P(n)$ precisely, prove the base, write "assume $P(k)$", and aim at $P(k + 1)$. If you cannot say exactly what $P(n)$ is, the proof will not go through.' },
      ],
    },
    {
      id: 'loop-invariants', title: 'Loop invariants', label: 'essential',
      blocks: [
        { t: 'p', text: 'A **loop invariant** is a statement about the program\'s variables that is true every time execution reaches the top of the loop, just before the loop condition is checked. Proving a loop correct with an invariant takes three steps, and they are an induction on the number of iterations:' },
        { t: 'table', head: ['Step', 'What you show', 'Induction equivalent'], rows: [
          ['**Initialization**', 'the invariant is true before the first iteration', 'base case'],
          ['**Maintenance**', 'if it is true before an iteration, it is still true before the next', 'inductive step'],
          ['**Termination**', 'when the loop stops, the invariant *plus the reason it stopped* gives the postcondition', 'using the result'],
        ], caption: 'The three parts of an invariant proof. The third is the reason for choosing that invariant.' },
        { t: 'p', text: 'Here is a correct maximum function, with the invariant as a comment:' },
        { t: 'code', call: 'find_max([3, 9, 2])', code: `def find_max(a):            # precondition: a is non-empty
    best = a[0]
    for i in range(1, len(a)):
        # Invariant: best == max(a[0..i-1])
        if a[i] > best:
            best = a[i]
    return best` },
        { t: 'list', items: [
          '**Initialization.** Before the first iteration $i = 1$, and `best` is `a[0]`, the maximum of the one-element prefix `a[0..0]`. True.',
          '**Maintenance.** Suppose `best` is the maximum of `a[0..i-1]`. The maximum of `a[0..i]` is the larger of that and `a[i]`. The `if` sets `best` to exactly that: it changes only when `a[i]` is larger. So before the next iteration ($i + 1$), `best` is the maximum of `a[0..i]`. True.',
          '**Termination.** The loop ends when $i$ has run through `len(a) - 1`, so the next value would be $i = len(a)$. The invariant then says `best` is the maximum of `a[0..len(a)-1]`, the whole list. That is the postcondition. ∎',
        ] },
        { t: 'p', text: 'Compare the broken version with `best = 0`: its maintenance step is fine, but **initialization fails**. Before the loop, 0 is not the maximum of anything in the list. The proof shows exactly where the bug is, and it points straight at the counterexample: a list whose elements are all below 0.' },
        { t: 'h', text: 'Choosing an invariant' },
        { t: 'p', text: 'Almost every useful invariant has the same form: *it says what the loop has achieved on the part of the input it has already processed.* "`total` is the sum of the first `i` elements." "Everything left of `lo` is smaller than the target." "`a[:w]` holds the kept elements, in order." Two tests tell you whether a candidate is good:' },
        { t: 'list', items: [
          '**Strong enough?** At exit, together with the stopping condition, does it imply the postcondition? "`best` is an element of the list" is a true invariant of `find_max`, but too weak to prove anything useful.',
          '**Maintainable?** Can one iteration restore it using only the invariant itself? If you need to know more than it says, strengthen it.',
        ] },
        { t: 'note', text: 'Indices in invariants are where off-by-one errors hide. This course writes `a[0..i-1]` for an inclusive range and `a[:i]` (Python slice notation) for the half-open one; they mean the same elements.' },
      ],
    },
    {
      id: 'termination', title: 'Termination: something must shrink', label: 'essential',
      blocks: [
        { t: 'p', text: 'A `for` loop over a list or a `range` stops by itself: it has a fixed number of iterations. A `while` loop needs a proof. The standard one is a **variant** (also called a measure or bound function): an expression in the program\'s variables that' },
        { t: 'list', ordered: true, items: [
          'is an **integer**,',
          'is **at least 0** whenever the loop is about to run another iteration, and',
          '**strictly decreases** (by at least 1) on every iteration.',
        ] },
        { t: 'p', text: 'If a variant exists, the loop terminates: a non-negative integer cannot decrease forever, so after at most (its starting value) iterations the loop must stop. As a bonus, the starting value is an upper bound on the number of iterations, which is often the first step of a running-time analysis.' },
        { t: 'table', head: ['Loop', 'Variant', 'Why it shrinks'], rows: [
          ['`while i < n: … i += 1`', '$n − i$', '`i` grows by 1, so $n − i$ falls by 1'],
          ['`while n > 1: n //= 2`', '$n$', '$⌊n/2⌋ < n$ for $n ≥ 1$: at least 1 smaller'],
          ['binary search `while lo <= hi`', '$hi − lo + 1$, the number of candidates', 'each step moves `lo` above `mid` or `hi` below it'],
          ['`while b > 0: a, b = b, a % b` (Euclid)', '$b$', '`a % b` is always less than $b$'],
        ], caption: 'Variants for common loops. Finding one is usually a matter of asking "what gets smaller?"' },
        { t: 'callout', tone: 'counterexample', title: 'A loop nobody can prove terminates', blocks: [
          { t: 'code', call: 'collatz_steps(6)', code: `def collatz_steps(n):
    steps = 0
    while n != 1:
        n = n // 2 if n % 2 == 0 else 3 * n + 1
        steps += 1
    return steps` },
          { t: 'p', text: '`n` sometimes goes up ($3n + 1$) and sometimes down, so it is not a variant. Every number anyone has tried reaches 1 (`collatz_steps(27)` is 111, after climbing as high as 9,232), but whether this loop stops for *every* $n ≥ 1$ is the **Collatz conjecture**, open since 1937. Without a variant, testing billions of cases still proves nothing.' },
        ] },
        { t: 'p', text: 'Most infinite loops in practice come from an update that sometimes fails to shrink the variant. The classic one is `lo = mid` in a binary search: when `hi = lo + 1`, `mid` equals `lo`, so `lo = mid` changes nothing and the loop spins forever. Checking that every branch strictly decreases the variant catches this before running anything.' },
      ],
    },
    {
      id: 'designing', title: 'Designing with invariants', label: 'essential',
      blocks: [
        { t: 'p', text: 'Invariants are most useful *before* the code exists. Decide what each variable means, write that down as the invariant, and the code is nearly forced: the initial values must make the invariant true, each update must keep it true, and the loop must stop exactly when the invariant implies the answer.' },
        { t: 'p', text: '**Example: put every even number before every odd number, in place.** Picture the list split into three regions by two indices `w` (write) and `i` (read):' },
        { t: 'formula', text: 'a[0 .. w−1] all even   |   a[w .. i−1] all odd   |   a[i .. n−1] not yet seen', caption: 'The invariant, as a picture. Each iteration moves one element out of the "not seen" region.' },
        { t: 'list', items: [
          '**Initialization** forces `w = 0` and `i = 0`: the even and odd regions are then empty, and an empty region satisfies any "all" statement.',
          '**Maintenance** forces the body. Look at `a[i]`. If it is odd, it already belongs at the end of the odd region: just advance `i`. If it is even, swap it with `a[w]` (the first odd element, or `a[i]` itself if the odd region is empty), then advance both `w` and `i`.',
          '**Termination** forces the loop bound: stop when the unseen region is empty, $i = n$. The invariant then says the list is evens followed by odds.',
        ] },
        { t: 'code', call: 'evens_first([1, 2, 3, 4])', code: `def evens_first(a):
    w = 0
    for i in range(len(a)):
        # Invariant: a[:w] all even, a[w:i] all odd
        if a[i] % 2 == 0:
            a[w], a[i] = a[i], a[w]
            w += 1
    return a` },
        { t: 'p', text: 'Nothing here was guessed. Even the subtle case, an empty odd region where `w == i` and the swap exchanges an element with itself, is covered by the maintenance argument. The same three-region idea, with one more region, solves the Dutch national flag problem in Practice, and it is the heart of the partition step of [Quick Sort and Quickselect](#quick-sort).' },
        { t: 'h', text: 'Inclusive or half-open: pick one and say it' },
        { t: 'p', text: 'For two pointers that fence in a range, the single most important design decision is whether the range is **inclusive** (`a[lo..hi]`, loop `while lo <= hi`, empty when `lo > hi`) or **half-open** (`a[lo:hi]`, loop `while lo < hi`, empty when `lo == hi`). Either works. Mixing them, such as an inclusive `hi = len(a) - 1` with a half-open loop test `lo < hi`, is the most common binary-search bug of all: it silently skips the last candidate. Write the choice in a comment.' },
      ],
    },
    {
      id: 'checking', title: 'Checking in practice: assertions and stress tests', label: 'essential',
      blocks: [
        { t: 'p', text: 'A proof on paper can have a mistake, and code can drift from its proof. Two cheap tools connect them.' },
        { t: 'h', text: 'Assertions' },
        { t: 'p', text: '`assert condition, message` raises `AssertionError` if the condition is false. Putting the invariant in an `assert` at the top of the loop turns your proof into a check that runs on every iteration of every test:' },
        { t: 'code', run: false, code: `for i in range(1, len(a)):
    assert best == max(a[:i]), (i, best)     # the invariant, checked
    if a[i] > best:
        best = a[i]` },
        { t: 'p', text: 'Keep two costs in mind. The check `max(a[:i])` is $O(i)$, so it turns an $O(n)$ loop into $O(n²)$: use it while developing, then delete or comment it out. And Python skips every `assert` when run with `python -O`, so never use one to validate user input; raise an exception for that.' },
        { t: 'h', text: 'Stress testing' },
        { t: 'p', text: 'A **stress test** compares the fast solution with a slow solution that is obviously correct (usually the brute force), on thousands of small random inputs, and stops at the first disagreement. Small inputs matter: a counterexample of length 3 is easy to trace by hand, while one of length 10,000 is not. When you are unsure whether an idea is right, five minutes of stress testing is the quickest way to find out. The listing *Stress-testing a binary search* in The code shows the whole method.' },
        { t: 'callout', tone: 'interview', blocks: [
          { t: 'p', text: 'You cannot stress test in an interview, but you can do the same thing by hand: state the invariant, then trace the code on the smallest edge cases (empty, one element, target at either end). Saying "the invariant is that the answer, if it exists, is in `a[lo..hi]`" is one of the clearest signals of strong reasoning you can give.' },
        ] },
      ],
    },
    {
      id: 'strong-induction', title: 'Strong induction, smallest counterexamples and recursion', label: 'advanced',
      blocks: [
        { t: 'p', text: 'In ordinary induction the step uses only $P(k)$ to prove $P(k + 1)$. Sometimes the next case depends on a case further back. **Strong induction** allows the step to assume *all* earlier cases: prove $P(k + 1)$ from $P(n₀), P(n₀ + 1), …, P(k)$. It is no stronger logically (the dominoes still fall in order), just more convenient.' },
        { t: 'callout', tone: 'proof', title: 'Every integer n ≥ 2 is a product of primes', blocks: [
          { t: 'p', text: '**Base:** 2 is prime, so it is a product of one prime. **Step:** take $k + 1 ≥ 3$ and assume every integer from 2 to $k$ is a product of primes. If $k + 1$ is prime, done. Otherwise $k + 1 = a × b$ with $2 ≤ a, b ≤ k$. By the hypothesis, $a$ and $b$ are each products of primes, so their product is too. ∎ Ordinary induction would not work: knowing about $k$ says nothing about $k + 1$, but knowing about $a$ and $b$ (which can be anything below $k + 1$) does.' },
        ] },
        { t: 'h', text: 'The smallest counterexample' },
        { t: 'p', text: 'An equivalent way to run an induction is by contradiction. Suppose the claim fails for some $n$. Then there is a *smallest* failing $n$ (every non-empty set of non-negative integers has a smallest member: the **well-ordering principle**). Show that this smallest failure implies a smaller one, which is impossible. This form is especially natural for greedy algorithms and is how many proofs in [Greedy Algorithms and Their Proofs](#greedy) are written.' },
        { t: 'h', text: 'Recursion is induction' },
        { t: 'p', text: 'A recursive function is proved correct by strong induction on the size of its input. Base case: the function\'s base case returns the right answer. Step: assuming every recursive call on a *smaller* input returns the right answer (the inductive hypothesis), show the function combines them into the right answer. This is what "trust the recursive call" means in [Chapter 10](#recursion): it is not faith, it is the inductive hypothesis. Termination needs a variant too: the input size must shrink on every call and the base case must catch the smallest sizes.' },
        { t: 'note', text: 'In the research literature a specification is often written as a **Hoare triple** `{P} S {Q}`: if precondition `P` holds before statement `S` runs, then postcondition `Q` holds after it. The loop-invariant method is the rule for proving triples about `while` loops.' },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { viz: 'bs-stepper', caption: 'Step through binary search and watch the invariant: **if the target is in the list, it is inside `lo..hi`**. Every step discards only positions that cannot hold the target, and $hi − lo + 1$ strictly shrinks, so the search ends.' },
    { diagram: { kind: 'array', values: [2, 4, 7, 5, 6, 3], pointers: { w: 2, i: 4 }, highlight: [0, 1] }, caption: '`evens_first` midway. `a[:w]` (highlighted) is all even, `a[w:i]` = 7, 5 is all odd, and `a[i:]` has not been looked at. Next, 6 is even: swap it with `a[w]` = 7 and advance both pointers.' },
    { diagram: { kind: 'array', values: [0, 0, 1, 1, 2, 0, 1, 2, 2], pointers: { lo: 2, i: 4, hi: 6 }, highlight: [4, 5, 6] }, caption: 'The Dutch national flag invariant: `a[:lo]` are 0, `a[lo:i]` are 1, `a[i..hi]` (highlighted) is unsorted, and `a[hi+1:]` are 2. Each step shrinks the unsorted middle by one.' },
  ],

  // F — code
  code: [
    {
      id: 'find-max', title: 'An invariant, stated and checked',
      code: `def find_max(a):
    """Largest element of a non-empty list."""
    if not a:
        raise ValueError("find_max needs a non-empty list")
    best = a[0]
    for i in range(1, len(a)):
        # Invariant: best == max(a[:i])
        if a[i] > best:
            best = a[i]
    # Exit: i reached len(a) - 1, so best == max(a[:len(a)])
    return best

def find_max_checked(a):
    """Same function with its invariant asserted: O(n^2), for testing only."""
    best = a[0]
    for i in range(1, len(a)):
        assert best == max(a[:i]), (i, best)
        if a[i] > best:
            best = a[i]
    assert best == max(a)
    return best

print(find_max([3, 1, 4, 1, 5]))     # 5
print(find_max([-5, -2]))            # -2
print(find_max_checked([2, 9, 9]))   # 9`,
      walkthrough: [
        { lines: [3, 4], text: 'The precondition, enforced. Reading `a[0]` on an empty list would raise a confusing `IndexError`; a clear `ValueError` states which promise the caller broke.' },
        { lines: [5, 5], text: '**Initialization:** `best` starts as the maximum of the prefix `a[:1]`. Starting from 0 instead would break the invariant before the loop even begins.' },
        { lines: [6, 9], text: '**Maintenance:** the maximum of `a[:i+1]` is the larger of `max(a[:i])` (that is `best`) and `a[i]`. The `if` computes exactly that.' },
        { lines: [10, 11], text: '**Termination:** the loop has covered every index, so the invariant now describes the whole list: the postcondition.' },
        { lines: [13, 21], text: 'The same loop with its invariant asserted on every iteration. If a later edit breaks the reasoning, the first failing test pinpoints the iteration and the value.' },
      ],
      tests: [{ input: 'find_max([3, 1, 4, 1, 5])', expected: '5' }, { input: 'find_max([-5, -2])', expected: '-2' }, { input: 'find_max([7])', expected: '7' }],
    },
    {
      id: 'binary-search', title: 'Binary search, with its invariant and variant',
      code: `def binary_search(a, target):
    """Index of target in the sorted list a, or -1 if it is absent."""
    lo, hi = 0, len(a) - 1
    # Invariant: if target is in a, its index is in lo..hi (inclusive).
    # Variant:   hi - lo + 1, the number of remaining candidates.
    while lo <= hi:
        mid = (lo + hi) // 2
        if a[mid] == target:
            return mid
        if a[mid] < target:
            lo = mid + 1     # a[lo..mid] are all < target: none can be it
        else:
            hi = mid - 1     # a[mid..hi] are all > target: none can be it
    return -1                # lo > hi: no candidates left

print(binary_search([3, 8, 12, 17, 21], 17))   # 3
print(binary_search([3, 8, 12, 17, 21], 10))   # -1
print(binary_search([], 5))                    # -1`,
      walkthrough: [
        { lines: [3, 5], text: '`lo..hi` starts as the whole list (`0..len(a)-1`), so the invariant holds trivially: every index is a candidate. For an empty list, `hi = -1` and the range is already empty.' },
        { lines: [6, 7], text: 'Inclusive range, so the loop runs while it is non-empty: `lo <= hi`. Then `lo ≤ mid ≤ hi`, so `mid` is always a real candidate.' },
        { lines: [10, 11], text: 'If `a[mid] < target`, the list is sorted, so `a[lo..mid]` are all `≤ a[mid] < target`. Discarding them keeps the invariant. `lo = mid + 1` strictly increases `lo`, so the variant falls.' },
        { lines: [12, 13], text: 'The mirror case: `a[mid..hi]` are all `> target`. `hi = mid - 1` strictly decreases `hi`.' },
        { lines: [14, 14], text: '**Termination:** the loop stops when `lo > hi`, so `lo..hi` is empty. By the invariant, if the target were in the list its index would be in an empty range: impossible. So returning -1 is correct.' },
      ],
      tests: [{ input: 'binary_search([3, 8, 12, 17, 21], 17)', expected: '3' }, { input: 'binary_search([3, 8, 12, 17, 21], 21)', expected: '4' }, { input: 'binary_search([3, 8, 12, 17, 21], 10)', expected: '-1' }, { input: 'binary_search([], 5)', expected: '-1' }],
    },
    {
      id: 'fast-power', title: 'Fast exponentiation, proved by its invariant',
      code: `def power(x, n):
    """x ** n for an integer n >= 0, using O(log n) multiplications."""
    result, base, e = 1, x, n
    # Invariant: result * base ** e == x ** n
    # Variant:   e
    while e > 0:
        if e % 2 == 1:
            result *= base       # use up one factor of base
            e -= 1
        else:
            base *= base         # base**e == (base*base)**(e//2) when e is even
            e //= 2
    return result                # e == 0, so result == x ** n

print(power(3, 13))     # 1594323
print(power(2, 10))     # 1024
print(power(5, 0))      # 1`,
      walkthrough: [
        { lines: [3, 4], text: '**Initialization:** with `result = 1`, `base = x`, `e = n`, the invariant reads $1 × xⁿ = xⁿ$. True.' },
        { lines: [7, 9], text: '**Odd `e`:** $base^e = base × base^(e−1)$, so moving one factor of `base` into `result` and lowering `e` by 1 leaves `result * base ** e` unchanged.' },
        { lines: [10, 12], text: '**Even `e`:** $base^e = (base²)^(e/2)$. Squaring the base and halving `e` leaves `base ** e`, and so the invariant, unchanged.' },
        { lines: [6, 6], text: '**Termination:** `e` is a non-negative integer that strictly decreases in both branches (by 1, or from $e$ to $e/2$ with $e ≥ 2$). An odd step makes `e` even, so at least every second step halves it: at most about $2 log₂ n$ iterations.' },
        { lines: [13, 13], text: 'At exit `e == 0`, so the invariant becomes `result * base ** 0 == x ** n`, that is, `result == x ** n`. The postcondition.' },
      ],
      tests: [{ input: 'power(3, 13)', expected: '1594323' }, { input: 'power(2, 10)', expected: '1024' }, { input: 'power(5, 0)', expected: '1' }, { input: 'power(7, 1)', expected: '7' }],
    },
    {
      id: 'stress-test', title: 'Stress-testing a binary search',
      code: `import random

def linear_search(a, target):          # slow but obviously correct
    for i, x in enumerate(a):
        if x == target:
            return i
    return -1

def binary_search(a, target):          # inclusive lo..hi
    lo, hi = 0, len(a) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if a[mid] == target:
            return mid
        if a[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1

def buggy_search(a, target):           # one character different: lo < hi
    lo, hi = 0, len(a) - 1
    while lo < hi:
        mid = (lo + hi) // 2
        if a[mid] == target:
            return mid
        if a[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1

def stress(fast, slow, trials=10_000):
    """Return the smallest input where fast and slow disagree, or None."""
    random.seed(1)
    found = []
    for _ in range(trials):
        a = sorted(random.sample(range(20), random.randint(0, 6)))   # distinct values
        target = random.randint(-1, 20)
        if fast(a, target) != slow(a, target):
            found.append((a, target))
    return min(found, key=lambda case: len(case[0])) if found else None

print(stress(binary_search, linear_search))   # None
print(stress(buggy_search, linear_search))    # ([12], 12): one candidate, never checked`,
      walkthrough: [
        { lines: [3, 7], text: 'The reference solution: so simple that its correctness is obvious. It is slow, which does not matter on lists of length 6.' },
        { lines: [21, 31], text: 'A plausible bug: the inclusive range `lo..hi` is paired with the half-open test `lo < hi`. When one candidate is left (`lo == hi`), the loop stops without looking at it.' },
        { lines: [33, 42], text: 'Ten thousand random small cases. Values are distinct, so the correct index is unique and the two answers can be compared directly. Keeping the *shortest* disagreement makes it easy to trace by hand.' },
        { lines: [44, 45], text: 'The correct search agrees on every case. The buggy one fails on a tiny list, exactly as the invariant analysis predicts: the target is the last remaining candidate, and the loop never checks it.' },
      ],
    },
    {
      id: 'evens-first', title: 'Designing a partition from its invariant',
      code: `def evens_first(a):
    """Rearrange a in place: every even number before every odd one."""
    w = 0
    for i in range(len(a)):
        # Invariant: a[:w] all even, a[w:i] all odd
        if a[i] % 2 == 0:
            a[w], a[i] = a[i], a[w]
            w += 1
    # Exit: i == len(a), so a[:w] even and a[w:] odd
    return a

print(evens_first([3, 2, 5, 4]))         # [2, 4, 5, 3]
print(evens_first([1, 3, 5]))            # [1, 3, 5]
print(evens_first([2, 4, 1, 6, 7, 8]))   # [2, 4, 6, 8, 7, 1]`,
      walkthrough: [
        { lines: [3, 4], text: 'Both regions start empty (`w = i = 0`), so the invariant holds: there is nothing in them to be wrong.' },
        { lines: [6, 8], text: 'An even `a[i]` swaps with `a[w]`, the first element of the odd region. The even region grows by one, and the odd region shifts one place right. If the odd region is empty, `w == i` and the swap is harmless.' },
        { lines: [9, 10], text: 'An odd `a[i]` needs no work: advancing `i` extends the odd region. At exit, the unseen region is empty and the invariant is the postcondition.' },
        { lines: [12, 14], text: 'The odd elements do not keep their original order (5, 3 from 3, 5): the specification did not ask for that. Practice problem 2 (*Move zeros*) needs a stronger invariant, because it does.' },
      ],
      tests: [{ input: 'evens_first([3, 2, 5, 4])', expected: '[2, 4, 5, 3]' }, { input: 'evens_first([])', expected: '[]' }],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: '`find_max` (one pass with an invariant)', best: '$O(n)$', average: '$O(n)$', worst: '$O(n)$', space: '$O(1)$', why: 'Exactly $n − 1$ comparisons for every input: the loop has no early exit, and each iteration does constant work.' },
      { operation: 'Binary search', best: '$O(1)$', average: '$O(log n)$', worst: '$O(log n)$', space: '$O(1)$', why: 'Best: the first `mid` is the target. Worst: the variant $hi − lo + 1$ at least halves each step (the new range is at most $⌊(hi − lo + 1)/2⌋$), so after $⌊log₂ n⌋ + 1$ steps it reaches 0.' },
      { operation: 'Fast exponentiation `power(x, n)`', best: '$O(log n)$ multiplications', worst: '$O(log n)$ multiplications', space: '$O(1)$ numbers', why: 'Every even step halves `e` and an odd step is always followed by an even one (or the end), so there are at most $2⌊log₂ n⌋ + 1$ steps. With big Python integers each multiplication itself costs more as the numbers grow.' },
      { operation: '`evens_first` partition', best: '$O(n)$', worst: '$O(n)$', space: '$O(1)$', why: 'One pass; each iteration does at most one swap. In place: only two indices are stored.' },
      { operation: 'Checking an invariant with `assert` each iteration', best: 'adds $O(cost of check)$ per iteration', worst: '$O(n²)$ for `max(a[:i])`', space: '$O(n)$ for the slice', why: 'The check recomputes what the loop maintains incrementally. That is why checked versions are for testing only.' },
      { operation: 'Stress test', best: '—', worst: '$O(T × (cost of slow + cost of fast))$', space: 'one input at a time', why: '$T$ random trials, each running both solutions on a small input. Small inputs keep even a brute force cheap.' },
    ],
    notes: [
      { t: 'p', text: 'A variant does double duty: proving termination and bounding the number of iterations. For binary search, the variant halving each time is the whole running-time analysis; for `power`, the variant is `e` itself. [Chapter 6](#time-complexity) builds on this habit of counting iterations through what shrinks.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Writing an induction proof from scratch', level: 'beginner',
      problem: [{ t: 'p', text: 'Prove that $1 + 3 + 5 + … + (2n − 1) = n²$ for every $n ≥ 1$. (The sum of the first $n$ odd numbers.)' }],
      steps: [
        { text: '**State $P(n)$ precisely.** $P(n)$: "the sum of the first $n$ odd numbers, $1 + 3 + … + (2n − 1)$, equals $n²$." Check a few cases first: $1 = 1$, $1 + 3 = 4$, $1 + 3 + 5 = 9$. Plausible.' },
        { text: '**Base case, $n = 1$.** The sum has one term, 1, and $1² = 1$. True.' },
        { text: '**Inductive hypothesis.** Assume $P(k)$ for some $k ≥ 1$: $1 + 3 + … + (2k − 1) = k²$.' },
        { text: '**Inductive step.** The sum for $k + 1$ has one more term, the $(k + 1)$-th odd number $2(k + 1) − 1 = 2k + 1$. So it equals $k² + (2k + 1)$, using the hypothesis for the first $k$ terms. And $k² + 2k + 1 = (k + 1)²$. That is $P(k + 1)$.' },
        { text: '**Conclude.** $P(1)$ holds and $P(k)$ implies $P(k + 1)$ for every $k ≥ 1$, so $P(n)$ holds for all $n ≥ 1$. ∎' },
      ],
      takeaway: 'Write $P(n)$, check small cases, prove the base, then rewrite the $(k + 1)$ case so that the $k$ case appears inside it. The hypothesis is used exactly once, to replace that inner part.',
    },
    {
      title: 'A loop invariant for summing a list', level: 'easy',
      problem: [
        { t: 'p', text: 'Prove that this returns the sum of `a` for every list `a`, including the empty list.' },
        { t: 'code', call: 'total([1, 2, 3])', code: `def total(a):
    s = 0
    i = 0
    while i < len(a):
        s += a[i]
        i += 1
    return s` },
      ],
      steps: [
        { text: '**Choose the invariant** by asking what the loop has achieved so far: "`s` is the sum of `a[:i]`, and $0 ≤ i ≤ len(a)$." (The sum of an empty slice is 0.)' },
        { text: '**Initialization.** Before the first test, $i = 0$ and $s = 0$, the sum of the empty slice `a[:0]`. And $0 ≤ 0 ≤ len(a)$. True, also when `a` is empty.' },
        { text: '**Maintenance.** Suppose the invariant holds and the test `i < len(a)` passes. The body adds `a[i]`, so `s` becomes the sum of `a[:i]` plus `a[i]`, the sum of `a[:i+1]`; then `i` becomes $i + 1 ≤ len(a)$. The invariant holds for the new `i`.' },
        { text: '**Termination.** Variant $len(a) − i$: an integer, non-negative by the invariant, decreasing by 1 per iteration. So the loop stops, and it stops when `i < len(a)` is false. Together with $i ≤ len(a)$ from the invariant, that means $i = len(a)$ exactly.' },
        { text: '**Postcondition.** With $i = len(a)$, the invariant says `s` is the sum of `a[:len(a)]`, the whole list. ∎ Note why the invariant included $i ≤ len(a)$: without it, "the loop stopped" would only give $i ≥ len(a)$, not equality.' },
      ],
      takeaway: 'An invariant sometimes needs a "bookkeeping" part (here $0 ≤ i ≤ len(a)$) so that the stopping condition pins down the variables exactly at exit.',
    },
    {
      title: 'Proving binary search, and breaking it on purpose', level: 'medium',
      problem: [
        { t: 'p', text: 'Prove that the binary search in *The code* is correct and terminates. Then show, with counterexamples, what goes wrong if the loop test is `lo < hi`, or if the update is `lo = mid` instead of `lo = mid + 1`.' },
      ],
      steps: [
        { text: '**Invariant:** "if `target` is in `a`, its index is in `lo..hi`." **Initialization:** `lo..hi` is `0..len(a)-1`, every index. True.' },
        { text: '**Maintenance.** In the loop, $lo ≤ mid ≤ hi$. If `a[mid] == target`, we return a correct index. If `a[mid] < target`, then since `a` is sorted, every `a[j]` with $j ≤ mid$ is $≤ a[mid] < target$, so the target is not at any index in `lo..mid`; setting `lo = mid + 1` keeps every index it could be at. The `else` case is symmetric.' },
        { text: '**Termination.** Variant $hi − lo + 1$: it is $≥ 1$ inside the loop, and both updates move a bound strictly past `mid`, removing at least one candidate. At exit `lo > hi`, the range is empty, so by the invariant the target is not in `a`, and -1 is correct. ∎' },
        { text: '**Break it: `while lo < hi`.** Take `a = [5]`, `target = 5`. Then `lo = hi = 0`, the test `0 < 0` fails at once, and the function returns -1. The invariant was fine, but the termination step fails: exiting with `lo == hi` leaves one candidate unchecked, so "range empty" does not follow.', state: { kind: 'array', values: [5], pointers: { 'lo=hi': 0 }, highlight: [0] } },
        { text: '**Break it: `lo = mid`.** Take `a = [1, 3]`, `target = 3`. `lo = 0`, `hi = 1`, `mid = 0`, `a[0] = 1 < 3`, so `lo = mid = 0`: nothing changed, and the loop repeats forever. The invariant survives, but the **variant does not decrease** when `mid == lo`, which happens whenever `hi = lo + 1`.', state: { kind: 'array', values: [1, 3], pointers: { 'lo=mid': 0, hi: 1 }, highlight: [0] } },
      ],
      takeaway: 'Each bug breaks exactly one part of the proof: `lo < hi` breaks termination-implies-postcondition, `lo = mid` breaks the variant. Checking all three parts finds both bugs without running anything.',
    },
    {
      title: 'An invariant that is not about a prefix: fast exponentiation', level: 'hard',
      problem: [
        { t: 'p', text: 'Trace `power(3, 13)` from *The code*, check the invariant `result * base ** e == x ** n` at every step, and count the multiplications. Compare with the naive loop that multiplies 13 times.' },
      ],
      steps: [
        { text: 'Start: `result = 1`, `base = 3`, `e = 13`. Invariant: $1 × 3¹³ = 3¹³$. ✓' },
        { text: '`e` odd → `result = 3`, `e = 12`. Check: $3 × 3¹² = 3¹³$. ✓ Then `e` even → `base = 9`, `e = 6`. Check: $3 × 9⁶ = 3 × 3¹² = 3¹³$. ✓' },
        { text: '`e` even → `base = 81`, `e = 3`. Check: $3 × 81³ = 3 × 3¹² = 3¹³$. ✓ Then `e` odd → `result = 243`, `e = 2`. Check: $243 × 81² = 3⁵ × 3⁸ = 3¹³$. ✓' },
        { text: '`e` even → `base = 6561`, `e = 1`. Check: $243 × 6561 = 3⁵ × 3⁸$. ✓ Then `e` odd → `result = 243 × 6561 = 1,594,323`, `e = 0`. The loop stops.' },
        { text: 'At exit $e = 0$, so the invariant reads `result == 3 ** 13`: 1,594,323. Six multiplications instead of 12 (the naive loop multiplies 13 times starting from 1, or 12 starting from 3). For $n = 10⁶$ it is about 30 against a million: $O(log n)$ against $O(n)$.' },
        { text: 'Notice the invariant is not "`result` is the answer so far". Neither `result` nor `base` alone means anything simple; only the combination `result * base ** e` stays fixed. Invariants of this kind, "this quantity never changes", are common in mathematical algorithms (Euclid\'s algorithm keeps $gcd(a, b)$ fixed).' },
      ],
      takeaway: 'An invariant can be a conserved quantity rather than a statement about a processed prefix. Choose one that equals the answer once the loop variable reaches its final value.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Initializing with a "safe" value like 0', blocks: [
      { t: 'p', text: '`best = 0` for a maximum, `smallest = 0` for a minimum, `best = 10**9` for a minimum: each one secretly adds a precondition about the values. Initialize from the data (`best = a[0]`) or with a true identity (`float("-inf")`, or `None` handled explicitly). The invariant\'s initialization step exposes the problem immediately.' },
    ] },
    { kind: 'misconception', title: '"It passes all my tests, so it is correct"', blocks: [
      { t: 'p', text: '$n² + n + 41$ is prime for 40 cases in a row and then fails. Tests sample a few inputs; a proof covers all of them. Use tests to look for counterexamples, especially on the edge cases, and an argument to be sure.' },
    ] },
    { kind: 'misconception', title: 'An induction that "proves" all horses are the same colour', blocks: [
      { t: 'p', text: '*Claim:* in any group of $n ≥ 1$ horses, all have the same colour. *Base:* one horse, trivially. *"Step":* given $k + 1$ horses, the first $k$ are one colour by hypothesis, and so are the last $k$; the two groups overlap, so all $k + 1$ match.' },
      { t: 'p', text: 'The step is false for $k = 1$: with two horses, "the first 1" and "the last 1" are different horses and do not overlap, so nothing links their colours. The inductive step must work for **every** $k ≥ n₀$, including the smallest; check it there explicitly.' },
    ] },
    { kind: 'mistake', title: 'An invariant that is true but too weak', blocks: [
      { t: 'p', text: '"`lo ≤ hi + 1`" is a true invariant of binary search, and so is "`best` is some element of `a`" for `find_max`. Neither, combined with the exit condition, gives the postcondition. If the termination step does not go through, the invariant is missing information: strengthen it until it says what the loop has achieved.' },
    ] },
    { kind: 'mistake', title: 'Mixing inclusive and half-open ranges', blocks: [
      { t: 'p', text: '`hi = len(a) - 1` (inclusive) with `while lo < hi` (half-open) skips the last candidate: `binary_search([5], 5)` returns -1. `hi = len(a)` (half-open) with `while lo <= hi` reads `a[len(a)]` and crashes. Decide the range type, write it next to the initialization, and derive the loop test and every update from it.' },
    ] },
    { kind: 'mistake', title: 'An update that does not shrink the variant', blocks: [
      { t: 'p', text: 'If any branch can leave the variant unchanged, the loop can run forever: `lo = mid` when `mid == lo`, a two-pointer loop where neither pointer moves on some input, or a `while` loop that `continue`s before its increment. Check each branch separately.' },
    ] },
    { kind: 'edge-case', title: 'Empty input and the first iteration', blocks: [
      { t: 'p', text: 'Initialization is where empty inputs bite: `best = a[0]` crashes on `[]`. Either state "non-empty" as a precondition and check it, or choose an initialization that is valid for the empty case too (as `total` does with `s = 0`). The loop proof is not complete until you have said which.' },
    ] },
    { kind: 'interview-pitfall', title: 'Not saying what your pointers mean', blocks: [
      { t: 'p', text: 'Most two-pointer and binary-search bugs in interviews come from pointers whose meaning drifts halfway through the code. Say the invariant before you write the loop ("everything left of `lo` is smaller than the target, everything from `hi` on is at least the target"), and check each line against it. Interviewers notice, and the code comes out right.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'binary-search', note: 'Every binary search is defined by its invariant: what is known about `a[:lo]` and `a[hi:]` (or `a[hi+1:]`). Write it first and the loop test, the updates and the return value follow. [Linear and Binary Search](#binary-search) does this for every variant.' },
    { pattern: 'two-pointers', note: 'Partition-style two-pointer loops keep regions with fixed meanings (`a[:w]` kept, `a[w:i]` rejected). The Dutch flag and *Move zeros* problems below are pure invariant design.' },
    { pattern: 'sliding-window', note: 'The invariant of a sliding window is "the window `a[left:right]` satisfies the constraint" (or is the best such window ending at `right`). Each step restores it by moving `left`.' },
    { pattern: 'greedy', note: 'Greedy algorithms are proved by invariants of the form "the choices so far can be extended to an optimal solution", often argued by a smallest counterexample.' },
  ],

  // K — problems
  problems: [
    {
      id: 'correctness-and-invariants/index-of-min', title: 'Index of the first minimum', level: 'beginner', patterns: [],
      statement: [{ t: 'p', text: 'Write `index_of_min(a)` that returns the index of the smallest element of a non-empty list. If the smallest value appears more than once, return the **first** index. State the loop invariant you use.' }],
      examples: [
        { input: 'a = [4, 2, 7, 2]', output: '1', explanation: '2 is the minimum; its first occurrence is at index 1.' },
        { input: 'a = [5]', output: '0' },
        { input: 'a = [-1, -3, -3, 0]', output: '1' },
      ],
      constraints: ['$1 ≤ len(a) ≤ 10⁵$', 'Values are any integers.'],
      hints: [
        'Keep the index of the best element seen so far. What should it start as?',
        'Invariant: "`best` is the first index of the minimum of `a[:i]`." What comparison keeps the *first* index when there is a tie?',
        'With `<`, a later equal value does not replace the earlier one. With `<=`, it would.',
      ],
      bruteForce: {
        idea: 'For each index in order, check whether its value is at most every value; return the first that is.',
        code: `def index_of_min(a):
    for i in range(len(a)):
        if all(a[i] <= x for x in a):
            return i`,
        time: '$O(n²)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'One pass, keeping the index of the first minimum of the prefix seen so far.',
        code: `def index_of_min(a):
    best = 0
    for i in range(1, len(a)):
        # Invariant: best is the first index of min(a[:i])
        if a[i] < a[best]:
            best = i
    return best`,
        time: '$O(n)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Initialization:** for the prefix `a[:1]`, index 0 is the first (and only) index of its minimum. **Maintenance:** if `a[i] < a[best]`, then `a[i]` is the new strict minimum of `a[:i+1]` and `i` is its first occurrence (no earlier element equals it, since all were $≥ a[best] > a[i]$). Otherwise `a[i] ≥ a[best]`, so the minimum of `a[:i+1]` is unchanged and its first index is still `best`. **Termination:** after the last index the prefix is the whole list. ∎' },
        { t: 'p', text: 'The tie rule is decided by one character: replacing `<` with `<=` gives the *last* index of the minimum, and the maintenance argument would need to change accordingly. This is why the invariant should name which index it tracks.' },
      ],
      tests: [
        { input: 'index_of_min([4, 2, 7, 2])', expected: '1' },
        { input: 'index_of_min([5])', expected: '0' },
        { input: 'index_of_min([-1, -3, -3, 0])', expected: '1' },
      ],
    },
    {
      id: 'correctness-and-invariants/move-zeros', title: 'Move zeros to the end', level: 'easy', patterns: ['two-pointers'],
      statement: [{ t: 'p', text: 'Write `move_zeros(a)` that moves every `0` in `a` to the end **in place**, keeping the non-zero elements in their original order, and returns `a`. Use $O(1)$ extra space.' }],
      examples: [
        { input: 'a = [0, 1, 0, 3, 12]', output: '[1, 3, 12, 0, 0]' },
        { input: 'a = [0]', output: '[0]' },
        { input: 'a = [4, 5]', output: '[4, 5]', explanation: 'No zeros: nothing moves.' },
      ],
      constraints: ['$0 ≤ len(a) ≤ 10⁵$'],
      hints: [
        'Building a new list of the non-zeros and padding with zeros is easy but uses $O(n)$ space. Can you write the non-zeros into the front of the same list?',
        'Use a write index `w` and a read index `i`. What should `a[:w]` contain after reading `a[:i]`?',
        'Invariant: `a[:w]` is the non-zeros of the original `a[:i]`, in order, and `a[w:i]` are all zeros. Swapping `a[w]` and `a[i]` when `a[i] != 0` maintains it.',
      ],
      bruteForce: {
        idea: 'Collect the non-zeros, count the zeros, and copy the result back into `a`.',
        code: `def move_zeros(a):
    kept = [x for x in a if x != 0]
    a[:] = kept + [0] * (len(a) - len(kept))
    return a`,
        time: '$O(n)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Read every element once; swap each non-zero into the next write position.',
        code: `def move_zeros(a):
    w = 0
    for i in range(len(a)):
        # Invariant: a[:w] = non-zeros of the original a[:i], in order;
        #            a[w:i] are all zeros
        if a[i] != 0:
            a[w], a[i] = a[i], a[w]
            w += 1
    return a`,
        time: '$O(n)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Initialization:** both regions are empty. **Maintenance:** if `a[i]` is 0, advancing `i` extends the zero region `a[w:i]`. If `a[i]` is non-zero, it is the next non-zero in original order; `a[w]` is either a zero (the first of the zero region) or `a[i]` itself (when the zero region is empty and `w == i`). The swap puts `a[i]` at position `w`, right after the earlier non-zeros, and moves the zero to position `i`, the end of the zero region. Both parts hold for `w + 1` and `i + 1`. **Termination:** with `i == len(a)`, the list is the non-zeros in order followed by zeros. ∎' },
        { t: 'p', text: 'Why the invariant needs "in order": `evens_first` from The code uses the same swap and does *not* preserve order among the odds. Here the order of the non-zeros is preserved because they are only ever moved left, past zeros, never past each other. The element moved right is always a zero, so its order does not matter.' },
      ],
      tests: [
        { input: 'move_zeros([0, 1, 0, 3, 12])', expected: '[1, 3, 12, 0, 0]' },
        { input: 'move_zeros([0])', expected: '[0]' },
        { input: 'move_zeros([4, 5])', expected: '[4, 5]' },
        { input: 'move_zeros([])', expected: '[]' },
      ],
    },
    {
      id: 'correctness-and-invariants/dutch-flag', title: 'Sort three colours in one pass (Dutch national flag)', level: 'medium', patterns: ['two-pointers', 'sorting'],
      statement: [{ t: 'p', text: 'A list contains only the values 0, 1 and 2. Write `sort_colors(a)` that sorts it **in place, in one pass**, with $O(1)$ extra space, and returns `a`.' }],
      examples: [
        { input: 'a = [2, 0, 2, 1, 1, 0]', output: '[0, 0, 1, 1, 2, 2]' },
        { input: 'a = [2, 0, 1]', output: '[0, 1, 2]' },
        { input: 'a = [1]', output: '[1]' },
      ],
      constraints: ['$0 ≤ len(a) ≤ 10⁵$', 'Every value is 0, 1 or 2.'],
      hints: [
        'Counting the 0s, 1s and 2s and then overwriting takes two passes. For one pass, keep four regions: 0s, 1s, unknown, 2s.',
        'Use `lo`, `i` and `hi`. Invariant: `a[:lo]` are 0, `a[lo:i]` are 1, `a[i..hi]` unknown, `a[hi+1:]` are 2. When does the loop stop?',
        'If `a[i]` is 2, swap it with `a[hi]` and decrease `hi`, but do **not** advance `i`: the element swapped in has not been examined yet.',
      ],
      bruteForce: {
        idea: 'Use a general sort.',
        code: `def sort_colors(a):
    a.sort()
    return a`,
        time: '$O(n log n)$', space: '$O(n)$ (Python\'s sort may use extra memory)',
      },
      optimized: {
        idea: 'Three pointers maintaining four regions. Each step classifies one unknown element.',
        code: `def sort_colors(a):
    lo, i, hi = 0, 0, len(a) - 1
    # Invariant: a[:lo] == 0s, a[lo:i] == 1s, a[i..hi] unknown, a[hi+1:] == 2s
    while i <= hi:
        if a[i] == 0:
            a[lo], a[i] = a[i], a[lo]
            lo += 1
            i += 1
        elif a[i] == 1:
            i += 1
        else:
            a[i], a[hi] = a[hi], a[i]
            hi -= 1
    return a`,
        time: '$O(n)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Initialization:** `lo = i = 0` and `hi = len(a) - 1` make the 0, 1 and 2 regions empty and everything unknown.' },
        { t: 'p', text: '**Maintenance**, by the value of `a[i]` (the first unknown): **0**: `a[lo]` is the first 1 if the 1-region is non-empty, or `a[i]` itself if it is empty. Swapping puts the 0 at the end of the 0-region and the 1 at the end of the 1-region; advance `lo` and `i`. **1**: it already extends the 1-region; advance `i`. **2**: swap it with `a[hi]`, the last unknown, which makes it the first element of the 2-region; decrease `hi`. The element now at `i` came from the unknown region, so `i` must not advance.' },
        { t: 'p', text: '**Termination:** the variant $hi − i + 1$ (the number of unknowns) falls by exactly 1 in every branch. The loop stops when it is 0, that is `i == hi + 1`: no unknowns remain, so the list is 0s, then 1s, then 2s. ∎' },
        { t: 'p', text: '**Counterexample to a tempting bug:** also advancing `i` in the 2-branch. On `[1, 2, 0]`: the 1 extends the 1-region (`i = 1`); the 2 swaps with the 0 at the end, giving `[1, 0, 2]` and `hi = 1`; if `i` now advances to 2, the loop stops (`i > hi`) without ever examining the 0. The result `[1, 0, 2]` is unsorted. The invariant says why: the element swapped in from `hi` is still unknown.' },
      ],
      tests: [
        { input: 'sort_colors([2, 0, 2, 1, 1, 0])', expected: '[0, 0, 1, 1, 2, 2]' },
        { input: 'sort_colors([2, 0, 1])', expected: '[0, 1, 2]' },
        { input: 'sort_colors([1])', expected: '[1]' },
        { input: 'sort_colors([])', expected: '[]' },
        { input: 'sort_colors([1, 2, 0])', expected: '[0, 1, 2]' },
      ],
    },
    {
      id: 'correctness-and-invariants/majority', title: 'Majority element in constant space', level: 'hard', patterns: ['hash-counting'],
      statement: [{ t: 'p', text: 'A list `a` of length $n$ has a **majority element**: a value that appears more than $n/2$ times. Write `majority(a)` that returns it, in $O(n)$ time and $O(1)$ extra space, and prove your algorithm correct.' }],
      examples: [
        { input: 'a = [3, 2, 3]', output: '3' },
        { input: 'a = [2, 2, 1, 1, 1, 2, 2]', output: '2' },
        { input: 'a = [7]', output: '7' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁵$', 'A majority element is guaranteed to exist.'],
      hints: [
        'A dictionary of counts solves it in $O(n)$ time but $O(n)$ space. To use $O(1)$ space you can only keep a few variables.',
        'Imagine pairing up two *different* values and throwing both away. Can the majority element be eliminated completely?',
        'Keep a `candidate` and a `count`. A new value equal to the candidate adds 1; a different value cancels one copy (subtracts 1). When `count` is 0, the next value becomes the candidate.',
        'For the proof, find an invariant about how the prefix `a[:i]` splits into cancelled pairs and uncancelled copies of the candidate.',
      ],
      bruteForce: {
        idea: 'Count every value with a dictionary and return the one with count above $n/2$.',
        code: `def majority(a):
    counts = {}
    for x in a:
        counts[x] = counts.get(x, 0) + 1
    for x, c in counts.items():
        if c > len(a) // 2:
            return x`,
        time: '$O(n)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Boyer–Moore voting: cancel pairs of different values; the survivor is the majority.',
        code: `def majority(a):
    candidate, count = None, 0
    for x in a:
        # Invariant: the elements seen so far split into pairs of
        # different values, plus count copies of candidate.
        if count == 0:
            candidate, count = x, 1
        elif x == candidate:
            count += 1
        else:
            count -= 1
    return candidate`,
        time: '$O(n)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Invariant:** after processing `a[:i]`, its elements can be split into some number $p$ of *pairs of unequal values*, plus exactly `count` copies of `candidate` that are not paired. **Initialization:** the empty prefix is 0 pairs and 0 copies. **Maintenance:** if `count == 0`, the prefix is all pairs, and the new element starts a pile of 1 copy of itself. If `x == candidate`, it joins the pile. Otherwise `x` differs from the candidate, so pair `x` with one copy from the pile: still a pair of unequal values, and the pile shrinks by 1.' },
        { t: 'p', text: '**Termination: why the survivor is the majority.** At the end, $n = 2p + count$. Let $m$ be the majority value, appearing more than $n/2$ times. Each pair holds two *different* values, so at most one copy of $m$. Suppose the final candidate were not $m$ (or `count` were 0). Then every copy of $m$ is inside a pair, so $m$ appears at most $p ≤ n/2$ times, contradicting "more than $n/2$". So the candidate is $m$. ∎' },
        { t: 'p', text: '**The precondition matters.** On `[1, 2, 3]`, which has no majority, the function returns 3, a value that appears once. If a majority is not guaranteed, add a second pass that counts the candidate and checks it exceeds $n/2$; that keeps $O(n)$ time and $O(1)$ space. This is a good example of an invariant that is easy to state but whose *use* at termination needs a separate counting argument.' },
      ],
      tests: [
        { input: 'majority([3, 2, 3])', expected: '3' },
        { input: 'majority([2, 2, 1, 1, 1, 2, 2])', expected: '2' },
        { input: 'majority([7])', expected: '7' },
        { input: 'majority([1, 1, 2, 2, 2])', expected: '2' },
      ],
    },
    {
      id: 'correctness-and-invariants/search-insert', title: 'Search insert position', level: 'interview', patterns: ['binary-search'],
      statement: [{ t: 'p', text: 'Given a sorted list of **distinct** integers `a` and a `target`, return the index of `target` if it is present; otherwise return the index where it would be inserted to keep `a` sorted. Run in $O(log n)$ time. In other words, return the number of elements smaller than `target`.' }],
      examples: [
        { input: 'a = [1, 3, 5, 6], target = 5', output: '2' },
        { input: 'a = [1, 3, 5, 6], target = 2', output: '1' },
        { input: 'a = [1, 3, 5, 6], target = 7', output: '4', explanation: 'After every element: the answer can be `len(a)`.' },
        { input: 'a = [], target = 3', output: '0' },
      ],
      constraints: ['$0 ≤ len(a) ≤ 10⁴$', 'Values are distinct and sorted ascending.'],
      hints: [
        'The answer can be `len(a)`, one past the last index. An inclusive range `0..len(a)-1` cannot hold that answer. Try a half-open range.',
        'Use `lo = 0`, `hi = len(a)` with the invariant: everything in `a[:lo]` is `< target`, and everything in `a[hi:]` is `>= target`.',
        'If `a[mid] < target`, which side does `mid` belong to? If `a[mid] >= target`? Stop when `lo == hi`: the answer is then forced.',
      ],
      bruteForce: {
        idea: 'Scan from the left for the first element that is at least `target`.',
        code: `def search_insert(a, target):
    for i, x in enumerate(a):
        if x >= target:
            return i
    return len(a)`,
        time: '$O(n)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'Binary search on a half-open range whose invariant separates "smaller than target" from "at least target".',
        code: `def search_insert(a, target):
    lo, hi = 0, len(a)
    # Invariant: a[:lo] all < target, a[hi:] all >= target
    while lo < hi:
        mid = (lo + hi) // 2
        if a[mid] < target:
            lo = mid + 1
        else:
            hi = mid
    return lo`,
        time: '$O(log n)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Initialization:** `a[:0]` and `a[len(a):]` are empty, so both halves of the invariant hold. **Maintenance:** in the loop $lo ≤ mid < hi$ (because $lo < hi$ and the division rounds down). If `a[mid] < target`, sortedness gives `a[:mid+1]` all `< target`, so `lo = mid + 1` keeps the first half. Otherwise `a[mid] >= target`, so `a[mid:]` are all `>= target` and `hi = mid` keeps the second half.' },
        { t: 'p', text: '**Termination:** the variant $hi − lo$ strictly decreases in both branches, because `mid + 1 > lo` and `mid < hi`. Note that `hi = mid` is safe here precisely because $mid < hi$; it is the half-open range that makes it so. At exit $lo = hi$, so the invariant says `a[:lo]` are all smaller and `a[lo:]` are all at least the target: `lo` is the number of smaller elements, which is both the index of `target` if present and its insertion point. ∎' },
        { t: 'p', text: '**What to say in the interview:** name the range type and the invariant before coding, point out that the answer can be `len(a)` (which is why `hi` starts there), and test `[]`, a target below everything and a target above everything. Python\'s `bisect.bisect_left(a, target)` computes exactly this.' },
      ],
      tests: [
        { input: 'search_insert([1, 3, 5, 6], 5)', expected: '2' },
        { input: 'search_insert([1, 3, 5, 6], 2)', expected: '1' },
        { input: 'search_insert([1, 3, 5, 6], 7)', expected: '4' },
        { input: 'search_insert([1, 3, 5, 6], 0)', expected: '0' },
        { input: 'search_insert([], 3)', expected: '0' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'mcq', id: 'kc-three-parts', prompt: [{ t: 'p', text: 'What are the three parts of a loop-invariant proof?' }], options: [
        { text: 'Initialization, maintenance, termination.', correct: true, why: 'True before the loop; kept true by each iteration; and at exit, together with the stopping condition, it gives the postcondition.' },
        { text: 'Base case, worst case, average case.', correct: false, why: 'Those mix induction with running-time analysis. Correctness does not depend on cases of running time.' },
        { text: 'Precondition, postcondition, test cases.', correct: false, why: 'The first two make up the specification the proof aims at; test cases are not part of a proof.' },
        { text: 'Initialization, maintenance, and enough passing tests.', correct: false, why: 'Tests cannot replace the termination step: it is what connects the invariant to the answer.' },
      ] },
      { type: 'truefalse', id: 'kc-tests-prove', prompt: [{ t: 'p', text: 'If a function passes 1,000 random tests, it is proved correct.' }], answer: false,
        why: 'Tests check only the inputs tried. $n² + n + 41$ is prime for 40 consecutive $n$ and then fails. A single counterexample disproves; only an argument proves.' },
      { type: 'short', id: 'kc-variant', prompt: [{ t: 'p', text: 'Give a variant (an expression in `lo` and `hi`) that proves the inclusive-range binary search `while lo <= hi` terminates.' }], accept: ['hi - lo + 1', 'hi-lo+1', 'hi - lo', 'hi-lo', '(hi - lo + 1)', 'hi + 1 - lo'],
        why: '$hi − lo + 1$ is the number of remaining candidates: a non-negative integer inside the loop, and each update moves `lo` above `mid` or `hi` below it, so it falls by at least 1. ($hi − lo$ also works: it is at least −1 and decreases, so shift it by one.)' },
    ],
    mcqs: [
      { type: 'mcq', id: 'mcq-sum-invariant', prompt: [{ t: 'p', text: 'Which invariant proves this returns the sum of `a`?' }, { t: 'code', run: false, code: `s = 0
for i in range(len(a)):
    s += a[i]` }], options: [
        { text: 'At the start of each iteration, `s == sum(a[:i])`.', correct: true, why: 'True initially ($i = 0$, `s = 0`), kept by each `s += a[i]`, and at exit ($i = len(a)$) it is the sum of the whole list.' },
        { text: '`s` is always at least 0.', correct: false, why: 'False for negative numbers, and too weak anyway: it says nothing about which number `s` is.' },
        { text: '`s == sum(a)`.', correct: false, why: 'Not true until the very end, so it fails initialization.' },
        { text: '`i < len(a)`.', correct: false, why: 'True inside the loop, but it says nothing about `s`, so it cannot prove anything about the result.' },
      ] },
      { type: 'mcq', id: 'mcq-horses', prompt: [{ t: 'p', text: 'A "proof" claims all horses are the same colour: base case 1 horse; step: the first $k$ and the last $k$ of $k + 1$ horses each share a colour and overlap. Where does it fail?' }], options: [
        { text: 'The step from $k = 1$ to $k = 2$: the two groups of one horse do not overlap.', correct: true, why: 'The step must hold for every $k ≥ 1$. At $k = 1$ there is no shared horse to link the colours, so the chain of dominoes breaks at the second one.' },
        { text: 'The base case is false.', correct: false, why: 'One horse is trivially one colour; the base case is fine.' },
        { text: 'Induction cannot be used for statements about groups.', correct: false, why: 'It can; induction applies to any statement indexed by an integer. The fault is in this particular step.' },
        { text: 'The step fails for large $k$.', correct: false, why: 'For $k ≥ 2$ the groups do overlap and the argument works. Only the smallest case breaks.' },
      ] },
      { type: 'mcq', id: 'mcq-max-zero', prompt: [{ t: 'p', text: 'This `find_max` starts with `best = 0`. Which input is a counterexample?' }], options: [
        { text: '`[-4, -9]`', correct: true, why: 'It returns 0, which is not in the list. Every element is below the starting value, so the invariant fails at initialization.' },
        { text: '`[0, 5]`', correct: false, why: 'It returns 5, which is correct.' },
        { text: '`[3]`', correct: false, why: 'It returns 3, which is correct.' },
        { text: '`[2, 2, 2]`', correct: false, why: 'It returns 2, which is correct; duplicates are not the issue here.' },
      ] },
      { type: 'mcq', id: 'mcq-lo-mid', prompt: [{ t: 'p', text: 'An inclusive binary search uses `lo = mid` instead of `lo = mid + 1`. What happens on `a = [1, 3]`, `target = 3`?' }], options: [
        { text: 'It loops forever, because `mid == lo` and the update changes nothing.', correct: true, why: '`lo = 0`, `hi = 1`, `mid = 0`, `a[0] < 3` so `lo = 0` again. The variant $hi − lo + 1$ never decreases.' },
        { text: 'It returns -1.', correct: false, why: 'It never returns at all: the loop state repeats exactly.' },
        { text: 'It returns 1 after one more step.', correct: false, why: '`mid` is recomputed as 0 every time, so index 1 is never examined.' },
        { text: 'It raises an `IndexError`.', correct: false, why: 'All indices used stay in range; the problem is non-termination, not a bad index.' },
      ] },
      { type: 'trace', id: 'trace-evens-first', prompt: [{ t: 'p', text: 'What does this print?' }],
        code: `def evens_first(a):
    w = 0
    for i in range(len(a)):
        if a[i] % 2 == 0:
            a[w], a[i] = a[i], a[w]
            w += 1
    return a

print(evens_first([3, 2, 5, 4]))`, answer: '[2, 4, 5, 3]',
        why: '`i = 1`: 2 is even, swap with `a[0]` → `[2, 3, 5, 4]`, `w = 1`. `i = 3`: 4 is even, swap with `a[1]` → `[2, 4, 5, 3]`, `w = 2`. The odds are not kept in order: the specification only asked for evens first.' },
      { type: 'mcq', id: 'mcq-variant-def', prompt: [{ t: 'p', text: 'Which property of an expression $V$ proves a `while` loop terminates?' }], options: [
        { text: '$V$ is an integer, is $≥ 0$ whenever the loop runs, and strictly decreases every iteration.', correct: true, why: 'A non-negative integer can only decrease finitely many times, so the loop must stop.' },
        { text: '$V$ decreases on most iterations.', correct: false, why: 'One iteration that leaves it unchanged can repeat forever (`lo = mid`).' },
        { text: '$V$ strictly decreases every iteration.', correct: false, why: 'Without a lower bound it can decrease forever: $0, −1, −2, …$. And real numbers can decrease forever while staying positive ($1, ½, ¼, …$). It must be a non-negative integer.' },
        { text: '$V$ stays the same every iteration.', correct: false, why: 'That describes an invariant, which proves correctness, not termination.' },
      ] },
      { type: 'mcq', id: 'mcq-strong-induction', prompt: [{ t: 'p', text: '[Advanced] When is strong induction the natural choice?' }], options: [
        { text: 'When proving case $k + 1$ needs a case smaller than $k$, not just $k$ itself.', correct: true, why: 'For example, factoring $k + 1 = a × b$ needs the claim for $a$ and $b$, which can be any smaller numbers. Recursive functions on halves are the same.' },
        { text: 'When the base case is hard to prove.', correct: false, why: 'Strong induction still needs a base case; it only changes what the step may assume.' },
        { text: 'When the statement is false for small $n$.', correct: false, why: 'Then you start the induction at a larger $n₀$; that is unrelated to strong induction.' },
        { text: 'When ordinary induction would be circular.', correct: false, why: 'Ordinary induction is not circular, and strong induction is not more rigorous; they are equivalent.' },
      ] },
    ],
    conceptual: [
      { id: 'con-tests-vs-proof', question: 'Why can testing show that code is wrong but never that it is right? How do tests and correctness arguments work together in practice?',
        modelAnswer: [{ t: 'p', text: 'A test checks one input, while the set of valid inputs is usually infinite, so any finite set of passing tests leaves inputs unchecked, and a claim can hold for many cases and then fail (for example $n² + n + 41$ is prime for $n < 40$ but not $n = 40$). A single failing input, on the other hand, is a counterexample that disproves correctness outright. A correctness argument, such as an invariant proof, covers every input at once because it does not depend on which input was chosen. In practice you reason first (state the invariant and variant), then test the places where the reasoning is most likely wrong: empty and one-element inputs, duplicates, negative values, answers at the boundaries, and random inputs compared against a brute force.' }],
        rubric: ['Tests check finitely many inputs out of infinitely many.', 'One counterexample disproves; an argument is needed to prove.', 'Gives an example of a pattern that holds for many cases and then fails.', 'Describes combining proofs with targeted edge-case or stress testing.'] },
      { id: 'con-invariant', question: 'Explain what a loop invariant is and the three steps of proving a loop correct with one, using `find_max` (starting from `best = a[0]`) as the example. Why does `best = 0` fail?',
        modelAnswer: [{ t: 'p', text: 'A loop invariant is a statement about the variables that holds every time the loop condition is about to be tested. For `find_max`, it is "`best` is the maximum of `a[:i]`". Initialization: before the first iteration $i = 1$ and `best = a[0]`, the maximum of `a[:1]`. Maintenance: the maximum of `a[:i+1]` is the larger of `best` and `a[i]`, which is what the `if` computes. Termination: when the loop ends `i` has covered every index, so `best` is the maximum of the whole list. With `best = 0`, initialization fails: 0 need not be the maximum of `a[:1]`, or even an element of `a`, and a list of negative numbers is a counterexample.' }],
        rubric: ['Defines the invariant as true at each loop test.', 'Gives correct initialization, maintenance and termination for `find_max`.', 'Termination uses the invariant plus the exit condition to reach the postcondition.', 'Identifies that `best = 0` breaks initialization, with a negative-number counterexample.'] },
    ],
    codingExercises: [
      { id: 'ex-is-sorted',
        prompt: [{ t: 'p', text: 'Write `is_sorted(a)` that returns `True` if `a` is in non-decreasing order and `False` otherwise, in one pass. Write the loop invariant as a comment.' }],
        starterCode: `def is_sorted(a):
    # Invariant: ...
    pass`,
        solution: `def is_sorted(a):
    for i in range(1, len(a)):
        # Invariant: a[:i] is in non-decreasing order
        if a[i - 1] > a[i]:
            return False
    return True`,
        tests: [
          { input: 'is_sorted([1, 2, 2, 5])', expected: 'True' },
          { input: 'is_sorted([3, 1])', expected: 'False' },
          { input: 'is_sorted([])', expected: 'True' },
          { input: 'is_sorted([4])', expected: 'True' },
          { input: 'is_sorted([1, 3, 2, 4])', expected: 'False' },
        ] },
      { id: 'ex-reverse',
        prompt: [{ t: 'p', text: 'Write `reverse_in_place(a)` that reverses `a` in place using two indices that move towards each other, and returns `a`. State the invariant and the variant.' }],
        starterCode: `def reverse_in_place(a):
    # Invariant: ...
    # Variant: ...
    pass`,
        solution: `def reverse_in_place(a):
    i, j = 0, len(a) - 1
    # Invariant: a[:i] and a[j+1:] already hold their final (reversed) values
    # Variant:   j - i + 1, the number of elements not yet placed
    while i < j:
        a[i], a[j] = a[j], a[i]
        i += 1
        j -= 1
    return a`,
        tests: [
          { input: 'reverse_in_place([1, 2, 3, 4])', expected: '[4, 3, 2, 1]' },
          { input: 'reverse_in_place([1, 2, 3])', expected: '[3, 2, 1]' },
          { input: 'reverse_in_place([])', expected: '[]' },
          { input: 'reverse_in_place([9])', expected: '[9]' },
        ] },
    ],
    masteryChallenge: {
      id: 'correctness-and-invariants/max-subarray', title: 'Maximum subarray sum, proved', level: 'interview', patterns: [],
      statement: [
        { t: 'p', text: 'Given a non-empty list of integers `a`, return the largest sum of any **contiguous, non-empty** subarray `a[l..r]`.' },
        { t: 'p', text: 'Your solution must run in $O(n)$ time. Then write down the loop invariant and prove all three parts: this is the real challenge.' },
      ],
      examples: [
        { input: 'a = [-2, 1, -3, 4, -1, 2, 1, -5, 4]', output: '6', explanation: '`[4, -1, 2, 1]`.' },
        { input: 'a = [5, 4, -1, 7, 8]', output: '23', explanation: 'The whole list.' },
        { input: 'a = [-3, -1, -2]', output: '-1', explanation: 'All negative: the best non-empty subarray is the single largest element.' },
      ],
      constraints: ['$1 ≤ len(a) ≤ 10⁵$', '$−10⁴ ≤ a[i] ≤ 10⁴$'],
      hints: [
        'The brute force tries every start `l` and extends to every end `r`, keeping a running sum: $O(n²)$. What would you need to know about subarrays ending at `r − 1` to handle those ending at `r`?',
        'A subarray ending at index `r` is either `[a[r]]` alone or a subarray ending at `r − 1` with `a[r]` appended. Which subarray ending at `r − 1` is the best one to extend?',
        'Keep two numbers: `cur`, the best sum of a subarray ending exactly at the current index, and `best`, the best sum seen anywhere so far.',
        'Initialize both from `a[0]`, not from 0: the all-negative example shows why.',
      ],
      bruteForce: {
        idea: 'Try every start; extend the end one element at a time, keeping the running sum.',
        code: `def max_subarray(a):
    best = a[0]
    for l in range(len(a)):
        s = 0
        for r in range(l, len(a)):
            s += a[r]              # s == sum(a[l..r])
            best = max(best, s)
    return best`,
        time: '$O(n²)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'Kadane\'s algorithm: the best subarray ending at `i` either starts fresh at `i` or extends the best one ending at `i − 1`.',
        code: `def max_subarray(a):
    cur = best = a[0]
    for i in range(1, len(a)):
        # Invariant: cur  = max sum of a subarray ending exactly at i - 1
        #            best = max sum of any subarray inside a[:i]
        cur = max(a[i], cur + a[i])
        best = max(best, cur)
    return best`,
        time: '$O(n)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Initialization** ($i = 1$): the only subarray ending at index 0 is `[a[0]]`, and the only subarray inside `a[:1]` is the same one. Both `cur` and `best` equal `a[0]`. Starting from 0 instead would claim an empty subarray, which the problem forbids, and gives 0 on `[-3, -1, -2]`.' },
        { t: 'p', text: '**Maintenance, `cur`.** Every non-empty subarray ending at $i$ is either `[a[i]]` (sum `a[i]`) or `a[l..i-1]` followed by `a[i]` for some $l ≤ i − 1$ (sum $S + a[i]$, where $S$ is the sum of `a[l..i-1]`). The second kind is largest when $S$ is largest, and by the invariant the largest $S$ is `cur`. So the best sum ending at $i$ is `max(a[i], cur + a[i])`, exactly the new `cur`.' },
        { t: 'p', text: '**Maintenance, `best`.** A subarray inside `a[:i+1]` either ends at $i$ (its sum is at most the new `cur`) or lies inside `a[:i]` (at most the old `best`). Both bounds are achieved by some subarray, so the new maximum is `max(best, cur)`. Note the order: `cur` must be updated *before* `best` uses it.' },
        { t: 'p', text: '**Termination.** The `for` loop ends after $i = len(a) − 1$, so the invariant holds with $i = len(a)$: `best` is the maximum sum of any subarray of the whole list. ∎ Each iteration is constant work, so $O(n)$ time and $O(1)$ space. The same "best ending here" idea is the simplest example of the state design used throughout [What Dynamic Programming Is](#dp-foundations).' },
      ],
      tests: [
        { input: 'max_subarray([-2, 1, -3, 4, -1, 2, 1, -5, 4])', expected: '6' },
        { input: 'max_subarray([5, 4, -1, 7, 8])', expected: '23' },
        { input: 'max_subarray([-3, -1, -2])', expected: '-1' },
        { input: 'max_subarray([1])', expected: '1' },
      ],
    },
  },

  // M — summary sheet
  summary: {
    keyIdeas: [
      'A **specification** = precondition (what the caller promises) + postcondition (what the function promises). **Correct** = for every valid input, it terminates and the postcondition holds.',
      'Tests can only find bugs: one **counterexample** disproves, no number of passing tests proves. Aim tests at edge cases; use an argument for certainty.',
      '**Induction:** prove the base case $P(n₀)$, then prove $P(k) ⇒ P(k + 1)$ for every $k ≥ n₀$. The step must work for the smallest $k$ too.',
      '**Loop invariant:** true at every loop test. Prove *initialization*, *maintenance*, and *termination* (invariant + exit condition ⇒ postcondition).',
      'Good invariants describe what has been achieved on the processed part of the input, or a quantity the loop conserves. Too weak = the termination step fails.',
      '**Variant:** a non-negative integer that strictly decreases every iteration. It proves termination and bounds the iteration count.',
      'Design from the invariant: decide what each pointer means (inclusive `a[lo..hi]` or half-open `a[lo:hi]`) and derive initialization, loop test and updates from it.',
      'Check with `assert` while developing and **stress test** against a brute force on many small random inputs.',
      '[Advanced] Strong induction assumes all smaller cases; recursion is proved correct by strong induction on input size.',
    ],
    complexity: [
      { operation: 'Binary search (inclusive or half-open)', worst: '$O(log n)$', space: '$O(1)$', why: 'The variant at least halves each step.' },
      { operation: 'Fast exponentiation', worst: '$O(log n)$ multiplications', space: '$O(1)$', why: '`e` halves at least every second step.' },
      { operation: 'Partition with regions (two or three pointers)', worst: '$O(n)$', space: '$O(1)$', why: 'Each step shrinks the unknown region by one.' },
    ],
    templates: [
      { id: 'tpl-invariant-loop', title: 'A loop with its proof in comments', code: `# Precondition:  ...
# Postcondition: ...
state = initial_value            # makes the invariant true
i = 0
while i < n:                     # variant: n - i
    # Invariant: state describes a[:i]
    state = update(state, a[i])  # restores the invariant for i + 1
    i += 1
# Exit: i == n, so the invariant describes all of a` },
      { id: 'tpl-lower-bound', title: 'Half-open binary search (first index with a[i] >= target)', code: `lo, hi = 0, len(a)
# Invariant: a[:lo] < target, a[hi:] >= target
while lo < hi:
    mid = (lo + hi) // 2
    if a[mid] < target:
        lo = mid + 1
    else:
        hi = mid
# lo == hi == number of elements < target` },
      { id: 'tpl-stress', title: 'Stress test against a brute force', code: `import random
for trial in range(10_000):
    case = make_random_small_input()
    if fast(case) != slow(case):
        print("counterexample:", case)
        break` },
    ],
  },

  flashcards: [
    { id: 'fc-spec', front: 'What is a specification?', back: 'A precondition (what the caller guarantees) and a postcondition (what the function guarantees when the precondition held).' },
    { id: 'fc-total', front: 'Partial versus total correctness?', back: 'Partial: if it returns, the answer is right. Total: partial correctness plus termination.' },
    { id: 'fc-counterexample', front: 'What does one failing input prove? A thousand passing ones?', back: 'One failure disproves correctness. Passing tests prove nothing about untested inputs.' },
    { id: 'fc-induction', front: 'The two parts of a proof by induction?', back: 'Base case $P(n₀)$; inductive step: for every $k ≥ n₀$, $P(k)$ implies $P(k + 1)$.' },
    { id: 'fc-invariant', front: 'What is a loop invariant?', back: 'A statement about the variables that is true every time the loop condition is about to be tested.' },
    { id: 'fc-three-parts', front: 'Three parts of an invariant proof?', back: 'Initialization (true before), maintenance (each iteration keeps it), termination (invariant + exit condition ⇒ postcondition).' },
    { id: 'fc-variant', front: 'What proves a `while` loop terminates?', back: 'A variant: an integer, ≥ 0 while the loop runs, strictly decreasing every iteration.' },
    { id: 'fc-bs-invariant', front: 'Inclusive binary search invariant and variant?', back: 'If the target is in `a`, it is in `a[lo..hi]`. Variant $hi − lo + 1$.' },
    { id: 'fc-ranges', front: 'Inclusive versus half-open search ranges?', back: 'Inclusive: `hi = len(a) - 1`, `while lo <= hi`, `hi = mid - 1`. Half-open: `hi = len(a)`, `while lo < hi`, `hi = mid`.' },
    { id: 'fc-power-invariant', front: 'Invariant of fast exponentiation?', back: '`result * base ** e == x ** n`; at `e == 0` it gives `result == x ** n`.' },
    { id: 'fc-stress', front: 'What is a stress test?', back: 'Compare a fast solution with an obviously correct slow one on many small random inputs; keep the smallest disagreement.' },
    { id: 'fc-recursion-induction', front: 'How is a recursive function proved correct?', back: 'Strong induction on input size: base case right; assuming smaller calls are right, the combination is right. Plus a shrinking size for termination.' },
  ],
};
