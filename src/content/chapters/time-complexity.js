// Chapter 6 · Time Complexity: Counting Work. Data only (schema v1): no functions, no markup.
export default {
  schemaVersion: 1,
  id: 'time-complexity',

  // A — objectives
  objectives: [
    'Explain why algorithms are compared by **counting steps** as a function of input size $n$, not by timing them with a stopwatch.',
    'Say what the **input size** is for a given problem: the length of a list, the number of digits of a number, or several sizes at once ($n$ and $m$).',
    'Count the steps of straight-line code, loops, nested loops and function calls with four rules: sequences add, loops sum, branches take the worse side, calls cost their body.',
    'Reduce an exact count such as $3n² + 5n + 2$ to its **order of growth** ($n²$), and justify dropping constants and smaller terms with the doubling test.',
    'Recognize the common loop shapes and their counts: linear, all pairs, distinct pairs, halving, square root, shrinking ranges, and nested loops that are secretly linear.',
    'Spot the **hidden costs** of single Python lines (`in` on a list, slicing, `insert(0, x)`, string `+`) that turn $O(n)$ code into $O(n²)$.',
    'Use the input constraints to predict which growth rates are fast enough, and check a prediction with a doubling experiment.',
    'Measure the size of a numeric input in digits, and see why trial division is slow for large numbers. [Advanced]',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'how-programs-run': 'The **RAM model**: simple operations (arithmetic, comparison, assignment, one memory access) cost one step each, and a loop costs the sum of its iterations. Also the fact that a single Python line can hide a loop (slices, `in`, `+` on lists).',
    'math-foundations': 'The arithmetic series $1 + 2 + … + n = n(n + 1)/2$, the geometric series (halving sums stay below twice the first term), $log₂ n$ as a halving count, and the growth ladder $1 < log n < √n < n < n log n < n² < 2ⁿ$.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'Two friends each write a program to find duplicates in a list. One runs it on her laptop: 0.2 seconds. The other runs his on an old netbook: 0.9 seconds. Whose algorithm is faster? You cannot tell. The machines differ, the inputs might differ, and a background download might have slowed one of them down. A stopwatch measures the algorithm, the language, the computer and the moment all at once.' },
    { t: 'p', text: 'A recipe gives a better model. "Crack each egg into the bowl" takes twice as long for 12 eggs as for 6, whoever is cooking. "Compare every egg with every other egg" takes about *four* times as long for 12 eggs as for 6, even in the fastest kitchen in the world. The *shape* of the instructions decides how the work grows, and that shape is a property of the recipe, not the cook.' },
    { t: 'p', text: 'This chapter turns that idea into a method. You will count the steps an algorithm takes as a formula in the input size $n$, keep only the part of the formula that matters when $n$ is large, and read off the result directly from the shape of the code. That single skill is what interviewers mean by "what is the time complexity?", and it is the tool you will use in every chapter from here on.' },
    { t: 'predict', prompt: 'A function compares every element of a list with every other element. On a list of 1,000 items it takes 2 seconds. Roughly how many seconds will it take on 2,000 items?', accept: ['8', '8s', '8 seconds', '~8', 'about 8'], numeric: true, placeholder: 'seconds', explain: '**About 8 seconds.** Every-pair work grows with $n²$. Doubling $n$ multiplies $n²$ by $2² = 4$, so 2 seconds becomes about 8. A single pass over the list would only double (4 seconds). Recognizing this from the code alone is what this chapter teaches.' },
    { t: 'p', text: 'To watch this happen on your own machine, run both kinds of program on [the page with two correct programs](#both-correct). One of them needs hours.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'what-to-measure', title: 'What we measure, and in terms of what', label: 'essential',
      blocks: [
        { t: 'p', text: 'We want a measure of an algorithm\'s speed that does not depend on the computer, the language or the moment. The standard choice is the **number of basic steps** the algorithm performs, counted in the RAM model from [Chapter 2](#how-programs-run): each arithmetic operation, comparison, assignment, or single memory access costs one step.' },
        { t: 'p', text: 'The count depends on the input. Summing 10 numbers takes fewer steps than summing a million. So the answer is not a number but a **function** of the input size, written $T(n)$: "the number of steps on an input of size $n$". *Time complexity* is the study of how $T(n)$ grows as $n$ grows.' },
        { t: 'h', text: 'What counts as "input size"?' },
        { t: 'p', text: 'The **input size** is a measure of how big the input is, chosen so that it captures what the work depends on. For most problems the choice is obvious, but it must always be stated:' },
        { t: 'table', head: ['Input', 'Usual size measure', 'Notation'], rows: [
          ['a list or string', 'its length', '$n$'],
          ['two lists', 'both lengths, kept separate', '$n$ and $m$'],
          ['a grid', 'rows and columns', '$r$ and $c$ (or $n × m$)'],
          ['a list of words', 'number of words *and* total characters', '$n$ and $L$'],
          ['a graph', 'vertices and edges', '$V$ and $E$'],
          ['a single integer $N$', 'its number of digits (or bits), not its value', '$d ≈ log₁₀ N$'],
        ], caption: 'Input size is a modelling choice. When the work depends on two quantities, keep both.' },
        { t: 'p', text: 'The last row surprises people and is revisited in the advanced section below: for a number, the input is its *digits*, so an algorithm that loops up to $N$ itself does an amount of work that is exponential in the input size.' },
        { t: 'callout', tone: 'note', title: 'Why not just time it?', blocks: [
          { t: 'p', text: 'Timing is useful, and the end of this chapter shows how to do it properly. But a timing answers "how long did this run take here", while a step count answers "how does the work grow", which is the question that decides whether a program survives a 1,000× larger input. The two complement each other: theory predicts the growth, measurement checks it and reveals the constant factors theory hides.' },
        ] },
      ],
    },
    {
      id: 'counting-rules', title: 'Counting steps: four rules', label: 'essential',
      blocks: [
        { t: 'p', text: 'You do not need to count every machine instruction. Four rules cover all the code in this course:' },
        { t: 'list', ordered: true, items: [
          '**Sequence: add.** Statements one after another cost the sum of their costs.',
          '**Loop: sum over the iterations.** A loop costs the sum of the costs of its iterations, plus the cost of the loop tests. If every iteration costs the same, that is (number of iterations) × (cost of one iteration).',
          '**Branch: take the worse side.** An `if`/`else` costs the test plus the branch that runs. When we do not know which runs, we take the more expensive one (an upper estimate; [Chapter 7](#asymptotic-notation) makes "worst case" precise).',
          '**Call: cost of the body.** Calling a function costs what its body costs on those arguments, plus a constant for the call itself. This includes built-ins: `sum(a)` is a loop over `a`, even though you cannot see it.',
        ] },
        { t: 'p', text: 'Here is a complete count for summing a list of length $n$, one step per simple operation:' },
        { t: 'code', call: 'total([1, 2, 3])', code: `def total(a):
    s = 0              # 1 step
    for x in a:        # n + 1 steps: n times "get the next x", once "no more items"
        s += x         # n steps (once per iteration)
    return s           # 1 step` },
        { t: 'formula', text: 'T(n)  =  1 + (n + 1) + n + 1  =  2n + 3', caption: 'The exact count, under one reasonable convention.' },
        { t: 'p', text: 'Is $2n + 3$ "the" answer? Not really. If we decided `s += x` costs two steps (an addition and an assignment), we would get $3n + 3$. If we counted the call itself, $2n + 4$. The exact constants depend on conventions that nobody agrees on, and on the machine anyway. What every convention agrees on is the **shape**: a constant amount of work per element, plus a constant amount of setup. Double $n$ and the work roughly doubles. That shape is what we keep.' },
        { t: 'note', text: 'A common shortcut is to count only one **key operation**, such as the comparisons in a search or the loop-body executions. As long as every other step happens at most a constant number of times per key operation, the growth is the same.' },
      ],
    },
    {
      id: 'growth', title: 'From exact counts to growth rates', label: 'essential',
      blocks: [
        { t: 'p', text: 'Suppose one algorithm takes $T(n) = 2n + 3$ steps and another takes $Q(n) = 3n² + 5n + 2$. Watch what happens to each when $n$ doubles:' },
        { t: 'table', head: ['$n$', '$T(n) = 2n + 3$', 'ratio to previous', '$Q(n) = 3n² + 5n + 2$', 'ratio to previous'], rows: [
          ['10', '23', '—', '352', '—'],
          ['20', '43', '1.87', '1,302', '3.70'],
          ['1,000', '2,003', '—', '3,005,002', '—'],
          ['2,000', '4,003', '1.9985', '12,010,002', '3.9967'],
        ], caption: 'The doubling test. As $n$ grows, the ratio for $T$ approaches 2 and the ratio for $Q$ approaches 4.' },
        { t: 'p', text: 'Two things are visible. First, for large $n$ the **largest term dominates**: at $n = 1000$, the $3n²$ part of $Q$ is 3,000,000 out of 3,005,002, more than 99.8% of the total. The $5n + 2$ is noise. Second, the **constant factor** in front of the largest term does not change the ratio: $3n²$ and $n²$ both quadruple when $n$ doubles. So for describing growth, we drop:' },
        { t: 'list', items: [
          '**lower-order terms**, because their share of the total shrinks towards zero as $n$ grows;',
          '**constant factors**, because they depend on the machine and the counting convention, and do not change how the work grows.',
        ] },
        { t: 'p', text: 'What is left is the **order of growth**: $T$ is *linear*, order $n$; $Q$ is *quadratic*, order $n²$. In this chapter we write this with the familiar shorthand $O(n)$ and $O(n²)$, read "order $n$" and "order $n²$", and use it to mean exactly this: *the count, with constant factors and smaller terms dropped*.' },
        { t: 'callout', tone: 'warning', title: 'A promise about notation', blocks: [
          { t: 'p', text: 'Big-O has a precise mathematical definition, and it is subtly different from "drop the constants": strictly, $O$ is an *upper bound*, so $n$ is also $O(n²)$. [Chapter 7](#asymptotic-notation) gives the definitions of $O$, $Ω$ and $Θ$ and proves the rules used here. Until then, read $O(f)$ as "grows like $f$".' },
        ] },
        { t: 'p', text: 'Why is order of growth the right thing to compare? Because for large enough inputs, it decides everything. An algorithm doing $100n$ steps beats one doing $n²$ steps as soon as $n > 100$, whatever the machines. Constant factors can be won back with a faster computer; a worse growth rate cannot, because the gap itself grows with $n$.' },
        { t: 'predict', prompt: 'An algorithm does $T(n) = 5n³ + 1000n²$ steps. As $n$ doubles from one million to two million, by roughly what factor does $T$ grow?', accept: ['8', '8x', '×8', 'about 8', '~8'], numeric: true, placeholder: 'factor', explain: '**About 8.** For $n$ in the millions, $5n³$ is thousands of times larger than $1000n²$ (their ratio is $5n/1000 = n/200$), so $T$ behaves like $5n³$, and doubling $n$ multiplies $n³$ by $2³ = 8$.' },
      ],
    },
    {
      id: 'loop-shapes', title: 'Reading growth from the shape of loops', label: 'essential',
      blocks: [
        { t: 'p', text: 'Almost all time complexity comes from loops (and, later, recursion). With constant-cost loop bodies, the question is always the same: **how many times does the innermost body run?** The answer depends only on how the loop variables move. Here are the shapes you will meet constantly, each with its count.' },
        { t: 'h', text: '1. One pass: linear' },
        { t: 'code', run: false, code: `for i in range(n):
    work()                # runs n times` },
        { t: 'p', text: 'Count: exactly $n$. Order $O(n)$. Any loop whose variable moves by a constant amount through a range of length proportional to $n$ (`range(0, n, 2)` runs $⌈n/2⌉$ times) is linear.' },
        { t: 'h', text: '2. Independent nested loops: multiply' },
        { t: 'code', run: false, code: `for i in range(n):
    for j in range(m):
        work()            # runs n × m times` },
        { t: 'p', text: 'The inner loop runs $m$ times for *each* of the $n$ outer iterations, so the body runs $n · m$ times: $O(nm)$. With $m = n$ that is $O(n²)$: every ordered pair `(i, j)`.' },
        { t: 'h', text: '3. Dependent nested loops: sum the inner counts' },
        { t: 'code', run: false, code: `for i in range(n):
    for j in range(i + 1, n):
        work()            # every pair i < j` },
        { t: 'p', text: 'Now the inner count depends on `i`: it is $n − 1 − i$. So the total is the sum of the inner counts:' },
        { t: 'formula', text: '(n − 1) + (n − 2) + … + 1 + 0  =  n(n − 1)/2', caption: 'The arithmetic series from Chapter 4, summed backwards.' },
        { t: 'p', text: 'That is about $n²/2$: half of the independent version, but the same order, $O(n²)$. Halving does not change growth: doubling $n$ still multiplies the work by about 4. This is the "compare every pair" loop, and its count $n(n − 1)/2$ is the number of pairs you met in [Chapter 4](#math-foundations).' },
        { t: 'h', text: '4. Halving or doubling: logarithmic' },
        { t: 'code', run: false, code: `while n > 1:
    n //= 2               # runs floor(log2 n) times

i = 1
while i < n:
    i *= 2                # runs ceil(log2 n) times` },
        { t: 'p', text: 'Each iteration halves (or doubles) the variable, so the number of iterations is the number of halvings from $n$ down to 1: $⌊log₂ n⌋$, or $⌈log₂ n⌉$ doublings to reach $n$. For $n = 1000$ that is 9 and 10. Order $O(log n)$, and the base does not matter for growth because $log₂ n$ and $log₁₀ n$ differ only by a constant factor ([Chapter 4](#math-foundations)). This is the shape of binary search.' },
        { t: 'h', text: '5. Square-root loops' },
        { t: 'code', run: false, code: `i = 1
while i * i <= n:
    i += 1                # runs floor(sqrt(n)) times` },
        { t: 'p', text: 'The loop continues while $i² ≤ n$, that is while $i ≤ √n$, and `i` goes up by one each time, so it runs $⌊√n⌋$ times: $O(√n)$. For $n = 10⁶$ it is 1,000 iterations. Checking divisors only up to $√n$ is the classic use.' },
        { t: 'h', text: '6. Linear work inside a logarithmic loop: n log n' },
        { t: 'code', run: false, code: `for i in range(n):
    j = n
    while j > 1:
        j //= 2           # floor(log2 n) times for each i` },
        { t: 'p', text: 'The inner loop is the halving loop, independent of `i`, so the total is $n · ⌊log₂ n⌋$: $O(n log n)$. This is the growth rate of good sorting algorithms, and it is only slightly worse than linear: for $n = 10⁶$, $log₂ n ≈ 20$.' },
        { t: 'h', text: '7. Shrinking ranges: add, do not multiply' },
        { t: 'code', run: false, code: `while n >= 1:
    for _ in range(n):
        work()            # n, then n/2, then n/4, ...
    n //= 2` },
        { t: 'p', text: 'A quick look says "a log loop around a linear loop, so $n log n$". That is wrong, because the inner loop does not always run $n$ times: it runs over a range that halves each time. Adding the actual counts gives a geometric series:' },
        { t: 'formula', text: 'n + n/2 + n/4 + … + 1  <  2n', caption: 'Each term is half the previous one, so the sum stays below twice the first term (Chapter 4).' },
        { t: 'p', text: 'So the total is $O(n)$. The lesson generalizes: **multiply only when every inner run has the same length.** When the inner length changes, add up the real lengths.' },
        { t: 'h', text: '8. Sequential loops: add' },
        { t: 'code', run: false, code: `for x in a:               # n iterations
    work()
for y in b:               # m iterations
    work()` },
        { t: 'p', text: 'One loop after another costs $n + m$, not $n · m$: $O(n + m)$. If both lists have length $n$, that is $2n$, still $O(n)$. When a function does a linear pass and then a quadratic pass, the total is $O(n + n²) = O(n²)$: the most expensive phase decides.' },
        { t: 'h', text: '9. A nested loop that is secretly linear', label: 'essential' },
        { t: 'p', text: 'The most important exception to "two nested loops means $n²$". Consider finding the length of the longest block of equal neighbours:' },
        { t: 'code', run: false, code: `i = 0
while i < n:
    j = i
    while j < n and a[j] == a[i]:
        j += 1            # j only ever moves forward
    best = max(best, j - i)
    i = j                 # the outer loop jumps to where j stopped` },
        { t: 'p', text: 'Asking "how many times does the inner loop run per outer iteration?" gives a different answer each time. Ask a better question instead: **how many times can `j += 1` run in total?** `j` starts at 0, only increases, and never exceeds $n$. And `i` jumps to `j`, so the next inner loop continues where the last one stopped. So `j += 1` runs at most $n$ times across the *whole* execution, and the total work is $O(n)$. Worked example 4 checks this step by step.' },
        { t: 'callout', tone: 'tip', title: 'Count the total, not the per-iteration maximum', blocks: [
          { t: 'p', text: 'When an inner loop advances a variable that is never reset, bound the **total** number of advances over the whole run. This is the argument behind two pointers and sliding windows, which look quadratic but are linear. It is a first taste of [amortized analysis](#amortized-analysis).' },
        ] },
        { t: 'h', text: 'The harmonic loop', label: 'advanced' },
        { t: 'code', run: false, code: `for i in range(1, n + 1):
    for j in range(i, n + 1, i):
        work()            # floor(n / i) times: the multiples of i up to n` },
        { t: 'p', text: 'The inner loop visits the multiples of `i`, so it runs $⌊n/i⌋$ times. The total is $⌊n/1⌋ + ⌊n/2⌋ + … + ⌊n/n⌋ ≤ n(1 + 1/2 + … + 1/n) = n Hₙ$, and the harmonic number $Hₙ$ is about $ln n$ ([Chapter 4](#math-foundations)). So the total is $O(n log n)$, not $O(n²)$. The Sieve of Eratosthenes has this shape.' },
      ],
    },
    {
      id: 'hidden-costs', title: 'Hidden costs: one line is not one step', label: 'essential',
      blocks: [
        { t: 'p', text: 'The four rules work only if you charge each line its true cost. Many single Python lines are loops written in C, and their cost grows with their arguments. The rule from [Chapter 2](#how-programs-run): **a line costs what it causes.** The ones that catch people most often:' },
        { t: 'table', head: ['Line (`a` is a list of length $n$, `s` a string)', 'Cost', 'Why'], rows: [
          ['`len(a)`, `a[i]`, `a[i] = x`, `a.append(x)`, `a.pop()`', '$O(1)$', 'the length is stored; indexing is address arithmetic; appending is amortized constant ([Dynamic Arrays](#dynamic-arrays))'],
          ['`x in a`, `a.index(x)`, `a.count(x)`, `a.remove(x)`', '$O(n)$', 'a scan from the front, element by element'],
          ['`a.insert(0, x)`, `a.pop(0)`', '$O(n)$', 'every later element shifts one slot'],
          ['`a[i:j]`, `a[:]`, `list(a)`, `a.copy()`', '$O(j − i)$ or $O(n)$', 'a new list is built by copying references'],
          ['`a + b`', '$O(n + m)$', 'a new list holding both'],
          ['`sum(a)`, `max(a)`, `min(a)`', '$O(n)$', 'a loop over every element'],
          ['`sorted(a)`, `a.sort()`', '$O(n log n)$', 'comparison sorting ([Sorting Fundamentals](#sorting-fundamentals))'],
          ['`s + t`, `s[i:j]`, `s.replace(…)`', '$O(len(s) + len(t))$, $O(j − i)$, $O(len(s))$', 'strings are immutable, so every change builds a new string'],
          ['`x in some_set`, `d[key]`', '$O(1)$ on average', 'hashing ([Python\'s Built-ins](#python-toolkit) and [Inside a Hash Table](#hashing-internals))'],
        ], caption: 'A first price list. Chapter 9 gives the complete one.' },
        { t: 'callout', tone: 'counterexample', title: 'One loop, quadratic time', blocks: [
          { t: 'code', call: 'unique_slow([1, 2, 1])', code: `def unique_slow(a):
    out = []
    for x in a:            # n iterations
        if x not in out:   # scans out: up to n steps
            out.append(x)
    return out` },
          { t: 'p', text: 'There is only one `for`, but the `in` hides a second loop. When all $n$ elements are distinct, `out` has $k$ elements during the $(k + 1)$-th iteration, so the scans cost $0 + 1 + … + (n − 1) = n(n − 1)/2$: $O(n²)$. Replacing the list `out` with a `set` for the membership test makes each check $O(1)$ on average and the function $O(n)$ (see *The code*).' },
        ] },
        { t: 'p', text: 'The same trap appears with slices inside loops (`for i in range(n): process(a[i:])` copies $n + (n − 1) + … + 1$ elements, $O(n²)$), with `pop(0)` used as a queue, and with string building (`result = result + piece` in a loop can copy the growing string every time). The fixes are always the same: an index instead of a slice, a `deque` instead of `pop(0)`, a list of pieces and one `"".join(pieces)` at the end.' },
        { t: 'note', text: 'CPython sometimes optimizes `s += t` on a string to avoid the copy, when no other name refers to `s`. That is an implementation detail, not a guarantee; `"".join` is reliably linear.' },
      ],
    },
    {
      id: 'input-dependence', title: 'The same n, different amounts of work', label: 'essential',
      blocks: [
        { t: 'p', text: 'Not every input of size $n$ takes the same number of steps. A loop with an early exit stops as soon as it has its answer:' },
        { t: 'code', call: 'index_of([3, 9, 2], 9)', code: `def index_of(a, target):
    for i in range(len(a)):
        if a[i] == target:
            return i       # stops early
    return -1` },
        { t: 'p', text: 'If the target is first, this does one comparison. If it is last or absent, it does $n$. So "the number of steps on an input of size $n$" is not one number. There are three standard ways to turn it into one function of $n$: the **worst case** (the maximum over all inputs of size $n$), the **best case** (the minimum) and the **average case** (the mean, under some assumption about which inputs are likely).' },
        { t: 'p', text: 'Unless stated otherwise, **complexity means the worst case**. It is a guarantee: no input of size $n$ is slower. In this chapter, when a loop might exit early, count it as if it does not. [Chapter 7](#asymptotic-notation) defines the three cases precisely and shows why "worst case" and "Big-O" are two different ideas that are often confused.' },
      ],
    },
    {
      id: 'practice', title: 'Theory meets the clock: constraints and experiments', label: 'essential',
      blocks: [
        { t: 'p', text: 'Order of growth is useful because it lets you predict, before writing any code, whether an approach is fast enough. A useful figure for planning: plain Python executes roughly $10⁷$ simple steps per second (compiled languages such as C++ or Go manage 10 to 100 times more). Plug the largest allowed $n$ into the growth rate and compare:' },
        { t: 'table', head: ['Largest $n$', 'Growth that fits in about a second (Python)', 'Typical approach'], rows: [
          ['about 10', '$O(n!)$', 'try every ordering'],
          ['about 20', '$O(2ⁿ)$ or $O(n · 2ⁿ)$', 'try every subset'],
          ['about 200', '$O(n³)$', 'three nested loops'],
          ['about 3,000', '$O(n²)$', 'every pair'],
          ['about $10⁶$', '$O(n log n)$', 'sort, then a linear pass; binary search per element'],
          ['about $10⁷$', '$O(n)$', 'one pass, with hashing or two pointers'],
          ['$10⁹$ and beyond', '$O(log n)$ or $O(1)$', 'binary search on the answer, or a formula'],
        ], caption: 'Read constraints as hints. $n ≤ 10⁵$ almost always means "something better than $O(n²)$ exists".' },
        { t: 'p', text: 'To check a prediction, use a **doubling experiment**: time the code on an input of size $n$, then on $2n$, and look at the ratio. About 2 means linear, about 4 quadratic, about 8 cubic, and a little over 2 means $n log n$. Ratios are much more reliable than raw times, because the machine-dependent constant cancels out. *The code* below runs one.' },
        { t: 'h', text: 'What theory leaves out' },
        { t: 'list', items: [
          '**Constant factors.** A built-in such as `sum(a)` or `sorted(a)` loops in C and can be 10 to 50 times faster than the same loop written in Python. Same growth, very different constant.',
          '**Small inputs.** For small $n$ the lower-order terms and constants dominate. A simple $O(n²)$ algorithm often beats a clever $O(n log n)$ one below a few dozen elements, which is why Python\'s own sort switches to a simple method for short runs.',
          '**Memory effects.** Reading memory in order is much faster than jumping around (caches, [Chapter 2](#how-programs-run)). This changes the constant, never the growth.',
          '**Measurement noise.** Other programs, warm-up and garbage collection all disturb timings. Repeat each measurement and keep the best time.',
        ] },
        { t: 'p', text: 'So the practical workflow is: predict from the growth rate, choose the algorithm whose growth fits the constraints, and only then let measurements choose between algorithms with the *same* growth.' },
      ],
    },
    {
      id: 'number-size', title: 'When the input is a number', label: 'advanced',
      blocks: [
        { t: 'p', text: 'Consider testing whether $N$ is prime by trying divisors up to $√N$:' },
        { t: 'code', call: 'is_prime(29)', code: `def is_prime(N):
    if N < 2:
        return False
    d = 2
    while d * d <= N:      # about sqrt(N) iterations
        if N % d == 0:
            return False
        d += 1
    return True` },
        { t: 'p', text: 'This runs about $√N$ iterations in the worst case (when $N$ is prime). Is that fast? It depends on what you call the input size. The input is a number written with $d$ digits, and $N ≈ 10ᵈ$, so $√N ≈ 10^(d/2)$: **exponential in the number of digits**. A 12-digit number needs about a million iterations; a 24-digit number about a trillion, far beyond any time limit. Adding digits to the input multiplies the work.' },
        { t: 'p', text: 'Algorithms whose running time is polynomial in the *value* of a number but exponential in its *length* are called **pseudo-polynomial**. They are fine when the value is small (as in many interview constraints, "$N ≤ 10⁶$") and hopeless when it is large. The 0/1 knapsack DP in [Knapsack](#knapsack) is the most famous example.' },
        { t: 'p', text: 'A related fact: Python integers have no fixed size, so arithmetic on huge numbers is not one step. Adding two $d$-digit numbers takes $O(d)$ work, and multiplying them more. The RAM model\'s "one step per arithmetic operation" assumes numbers that fit in a machine word (up to about $2⁶³$), which is true for indices and counters but not for, say, $3¹⁰⁰⁰$.' },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { diagram: { kind: 'grid', cells: [['·', '✓', '✓', '✓', '✓'], ['·', '·', '✓', '✓', '✓'], ['·', '·', '·', '✓', '✓'], ['·', '·', '·', '·', '✓'], ['·', '·', '·', '·', '·']], highlight: [[0, 1], [0, 2], [0, 3], [0, 4], [1, 2], [1, 3], [1, 4], [2, 3], [2, 4], [3, 4]] }, caption: 'The dependent loop `for i in range(5): for j in range(i + 1, 5)`: row `i`, column `j`. It visits the 10 cells above the diagonal, $5 × 4 / 2$. That is half the square, so still order $n²$.' },
    { viz: 'halving-scale', state: { exp: 6 }, caption: 'A halving loop at scale. A linear loop over $n$ items runs $n$ times; a halving loop runs about $log₂ n$ times. Drag $n$ up to a billion and the halving count only reaches 30.' },
    { diagram: { kind: 'array', values: [4, 4, 4, 7, 7, 2], pointers: { i: 3, j: 5 }, highlight: [3, 4] }, caption: 'The secretly linear nested loop (longest block of equal values) in the middle of its run. `j` has scanned the block of 7s and stopped at index 5; next, `i` jumps to `j`. Neither pointer ever moves back, so together they take at most $n$ steps forward.' },
  ],

  // F — code
  code: [
    {
      id: 'loop-shapes', title: 'Loop shapes, counted by the computer',
      code: `def single(n):
    count = 0
    for i in range(n):
        count += 1
    return count

def all_pairs(n):              # every ordered pair (i, j)
    count = 0
    for i in range(n):
        for j in range(n):
            count += 1
    return count

def distinct_pairs(n):         # every pair with i < j
    count = 0
    for i in range(n):
        for j in range(i + 1, n):
            count += 1
    return count

def halving(n):
    count = 0
    while n > 1:
        n //= 2
        count += 1
    return count

def square_root(n):
    count = 0
    i = 1
    while i * i <= n:
        i += 1
        count += 1
    return count

def shrink(n):                 # a linear loop over a halving range
    count = 0
    while n >= 1:
        for _ in range(n):
            count += 1
        n //= 2
    return count

n = 1000
print(single(n), all_pairs(n), distinct_pairs(n))   # 1000 1000000 499500
print(halving(n), square_root(n), shrink(n))        # 9 31 1994`,
      walkthrough: [
        { lines: [1, 5], text: 'The baseline: one increment per iteration of a loop over `range(n)`, so the count is exactly $n$. Each function below returns how many times its innermost body ran, so you can compare the count with the formula.' },
        { lines: [7, 12], text: 'Independent nested loops: the inner loop runs `n` times for each of the `n` outer iterations, $n² = 1,000,000$.' },
        { lines: [14, 19], text: 'The inner range starts at `i + 1`, so it runs $n − 1 − i$ times. Summed over `i`, that is $n(n − 1)/2 = 499,500$: half the square, still quadratic.' },
        { lines: [21, 26], text: 'Each iteration halves `n` (rounding down). From 1000: 500, 250, 125, 62, 31, 15, 7, 3, 1. Nine halvings, which is $⌊log₂ 1000⌋$.' },
        { lines: [28, 34], text: 'The loop runs while $i² ≤ n$. The last `i` that passes is $⌊√1000⌋ = 31$ ($31² = 961$, $32² = 1024$), so 31 iterations.' },
        { lines: [36, 42], text: 'The inner loop runs 1000, 500, 250, 125, 62, 31, 15, 7, 3, 1 times: 1994 in total, below $2n = 2000$. A log loop around a linear loop, but the work is linear because the inner ranges shrink geometrically.' },
        { lines: [44, 46], text: 'Try other values of `n`. Doubling `n` doubles `single` and `shrink`, quadruples the two pair counts, and adds just 1 to `halving`.' },
      ],
      tests: [
        { input: 'distinct_pairs(10)', expected: '45' },
        { input: 'halving(1024)', expected: '10' },
        { input: 'square_root(99)', expected: '9' },
        { input: 'shrink(16)', expected: '31' },
      ],
    },
    {
      id: 'doubling-experiment', title: 'A doubling experiment',
      code: `import time

def total(a):
    s = 0
    for x in a:
        s += x
    return s

def count_equal_pairs(a):
    count = 0
    for i in range(len(a)):
        for j in range(i + 1, len(a)):
            if a[i] == a[j]:
                count += 1
    return count

def seconds(fn, n, repeats=5):
    """Best time of a few runs of fn on a list of n numbers."""
    a = list(range(n))
    best = float("inf")
    for _ in range(repeats):
        start = time.perf_counter()
        fn(a)
        best = min(best, time.perf_counter() - start)
    return best

for fn, n in [(total, 1_000_000), (count_equal_pairs, 1_500)]:
    t1 = seconds(fn, n)
    t2 = seconds(fn, 2 * n)
    print(f"{fn.__name__}: {t1:.4f}s at n, {t2:.4f}s at 2n, ratio {t2 / t1:.1f}")
# One run on a laptop (your times will differ; the ratios land near 2 and 4):
# total: 0.0534s at n, 0.1057s at 2n, ratio 2.0
# count_equal_pairs: 0.0790s at n, 0.3321s at 2n, ratio 4.2`,
      walkthrough: [
        { lines: [3, 7], text: 'A linear function: one pass, constant work per element.' },
        { lines: [9, 15], text: 'A quadratic function: every pair `i < j` is compared, $n(n − 1)/2$ comparisons.' },
        { lines: [17, 25], text: '`time.perf_counter()` is the most precise clock Python offers. Running several times and keeping the **minimum** filters out interruptions by other programs: noise can only make a run slower, never faster.' },
        { lines: [27, 30], text: 'Time each function at $n$ and $2n$ and print the ratio. The absolute times depend on your computer; the ratio mostly does not, because the constant factor cancels. Expect about 2 for `total` and about 4 for `count_equal_pairs`.' },
        { lines: [31, 33], text: 'Real ratios wobble. On a laptop that changes its clock speed to save power, repeated runs of this listing gave ratios from 1.6 to 2.4 and from 3.9 to 6.2. That is why you compare *ratios*, repeat the experiment, and use theory to tell you which number the noise is wobbling around. Larger inputs (longer runs) reduce the noise.' },
      ],
    },
    {
      id: 'hidden-quadratic', title: 'A hidden loop, and the fix',
      code: `def unique_slow(a):
    """Distinct values of a, in first-seen order. O(n^2) in the worst case."""
    out = []
    for x in a:
        if x not in out:       # a scan of out: up to len(out) steps
            out.append(x)
    return out

def unique_fast(a):
    """Same result in O(n) on average."""
    out = []
    seen = set()
    for x in a:
        if x not in seen:      # a hash lookup: O(1) on average
            seen.add(x)
            out.append(x)
    return out

print(unique_slow([3, 1, 3, 2, 1]))    # [3, 1, 2]
print(unique_fast([3, 1, 3, 2, 1]))    # [3, 1, 2]`,
      walkthrough: [
        { lines: [3, 7], text: 'The loop runs $n$ times, but `x not in out` scans the list `out`. In the worst case (all values distinct) `out` grows by one each iteration, so the scans cost $0 + 1 + … + (n − 1) = n(n − 1)/2$ steps.' },
        { lines: [11, 12], text: 'Keep the list for the output order, and add a `set` used only for the "seen before?" question.' },
        { lines: [14, 16], text: 'Membership in a set uses hashing: it jumps straight to where `x` would be stored instead of scanning. That is $O(1)$ on average (why "on average" is explained in [Inside a Hash Table](#hashing-internals)), so the function is $O(n)$. The price is extra memory for the set: a time–space trade-off ([Chapter 8](#space-complexity)).' },
      ],
      tests: [
        { input: 'unique_slow([3, 1, 3, 2, 1])', expected: '[3, 1, 2]' },
        { input: 'unique_fast([3, 1, 3, 2, 1])', expected: '[3, 1, 2]' },
        { input: 'unique_fast([])', expected: '[]' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'One pass: `for i in range(n)`', worst: '$O(n)$', space: '$O(1)$', why: 'The body runs exactly $n$ times; constant work each time.' },
      { operation: 'Independent nested loops over $n$ and $m$', worst: '$O(nm)$', space: '$O(1)$', why: '$m$ inner iterations for each of $n$ outer ones: $n · m$ in total.' },
      { operation: 'All pairs `i < j`', worst: '$O(n²)$', space: '$O(1)$', why: 'Inner counts $n − 1, n − 2, …, 0$ sum to $n(n − 1)/2$, about $n²/2$.' },
      { operation: 'Halving or doubling loop', worst: '$O(log n)$', space: '$O(1)$', why: '$⌊log₂ n⌋$ halvings take $n$ to 1; $⌈log₂ n⌉$ doublings take 1 to $n$.' },
      { operation: '`while i * i <= n: i += 1`', worst: '$O(√n)$', space: '$O(1)$', why: 'The last value that passes is $⌊√n⌋$, and `i` grows by 1 each time.' },
      { operation: 'Linear loop around a halving loop', worst: '$O(n log n)$', space: '$O(1)$', why: '$n$ outer iterations, each running the full $⌊log₂ n⌋$-step inner loop.' },
      { operation: 'Linear loop over a halving range', worst: '$O(n)$', space: '$O(1)$', why: '$n + n/2 + n/4 + … < 2n$: a geometric series, so add the real lengths instead of multiplying.' },
      { operation: 'Inner pointer that never moves back (longest run, two pointers)', worst: '$O(n)$', space: '$O(1)$', why: 'The inner pointer advances at most $n$ times in total over the whole run, and each outer iteration does constant extra work.' },
      { operation: 'Harmonic loop over multiples of `i` [Advanced]', worst: '$O(n log n)$', space: '$O(1)$', why: '$Σ ⌊n/i⌋ ≤ n Hₙ ≈ n ln n$.' },
      { operation: '`x in lst` inside a loop over $n$ items', worst: '$O(n²)$', space: '$O(1)$', why: 'Each membership test scans up to $n$ elements; $n$ tests.' },
      { operation: 'Trial division `is_prime(N)` [Advanced]', best: '$O(1)$ (even $N$)', worst: '$O(√N)$', space: '$O(1)$', why: 'Up to $√N$ candidate divisors. In terms of the $d$ digits of $N$, that is $10^(d/2)$: exponential in the input length.' },
    ],
    notes: [
      { t: 'p', text: 'Every row lists the worst case. Several of these loops (searches with an early `return`) can finish sooner on lucky inputs; [Chapter 7](#asymptotic-notation) separates best, worst and average cases properly.' },
      { t: 'p', text: 'The space column is the extra memory used besides the input. All the loops here keep only a few counters, so it is constant; [Chapter 8](#space-complexity) counts space as carefully as this chapter counts time.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'An exact count, and why its constants do not matter', level: 'beginner',
      problem: [
        { t: 'p', text: 'Count the steps of this function exactly for a list of length $n$, then find its order of growth.' },
        { t: 'code', call: 'count_negatives([-1, 2, -3])', code: `def count_negatives(a):
    count = 0
    for x in a:
        if x < 0:
            count += 1
    return count` },
      ],
      steps: [
        { text: '**Line by line.** `count = 0`: 1 step. The `for` header: $n + 1$ steps ($n$ times it fetches the next element, once it finds none left). The comparison `x < 0`: $n$ steps, once per element. `return`: 1 step.' },
        { text: '**The branch.** `count += 1` runs only for negative elements, between 0 and $n$ times depending on the input. Take the worse side (rule 3): all negative, $n$ steps.' },
        { text: '**Add (rule 1).** Worst case: $1 + (n + 1) + n + n + 1 = 3n + 3$. Best case (no negatives): $2n + 3$.' },
        { text: '**Reduce to growth.** Drop the constant term 3 and the factor 3 (or 2): both cases are **linear, $O(n)$**. Check with doubling: from $n = 1000$ to $2000$, $3n + 3$ goes from 3,003 to 6,003, a ratio of 1.999.' },
        { text: '**Why dropping was safe.** Had we charged 2 steps for `count += 1`, the worst case would be $4n + 3$. Different constant, same conclusion. The constants carry information about conventions and machines; the growth carries information about the algorithm.' },
      ],
      takeaway: 'Count exactly once or twice to see where the numbers come from; after that, count only how often the innermost line runs. The answer is the same.',
    },
    {
      title: 'Counting a dependent nested loop', level: 'easy',
      problem: [
        { t: 'p', text: 'How many times does `print` run, as an exact formula in $n$? What is the order of growth?' },
        { t: 'code', run: false, code: `for i in range(n):
    for j in range(i + 1, n):
        print(i, j)` },
      ],
      steps: [
        { text: '**Make a table for a small case**, $n = 5$. For `i = 0`, `j` runs over 1, 2, 3, 4: 4 times. For `i = 1`: 3 times. Then 2, 1 and 0. Total $4 + 3 + 2 + 1 + 0 = 10$.', state: { kind: 'grid', cells: [['·', '✓', '✓', '✓', '✓'], ['·', '·', '✓', '✓', '✓'], ['·', '·', '·', '✓', '✓'], ['·', '·', '·', '·', '✓'], ['·', '·', '·', '·', '·']], highlight: [[0, 1], [0, 2], [0, 3], [0, 4], [1, 2], [1, 3], [1, 4], [2, 3], [2, 4], [3, 4]] } },
        { text: '**Generalize the inner count.** For a given `i`, `range(i + 1, n)` has $n − (i + 1) = n − 1 − i$ values ([Chapter 4](#math-foundations): `range(a, b)` has $b − a$).' },
        { text: '**Sum over `i` from 0 to $n − 1$.** The inner counts are $n − 1, n − 2, …, 1, 0$. That is the arithmetic series $1 + 2 + … + (n − 1) = (n − 1)n/2$. Check: $n = 5$ gives $4 × 5 / 2 = 10$. ✓' },
        { text: '**Order of growth.** $n(n − 1)/2 = n²/2 − n/2$. Drop the lower-order $n/2$ and the factor $½$: **$O(n²)$**. Doubling test: $n = 1000$ gives 499,500; $n = 2000$ gives 1,999,000. Ratio 4.002.' },
        { text: '**A common wrong answer**: "the inner loop runs fewer times, so it is $O(n log n)$" or "$O(n)$". Shrinking linearly (by one each time) still leaves half the square. Only shrinking *geometrically* (halving) changes the growth, as the next example shows.' },
      ],
      takeaway: 'For a dependent inner loop, write the inner count as a function of the outer variable and sum it. Linear shrinking gives an arithmetic series: still quadratic.',
    },
    {
      title: 'A loop that looks like n log n but is linear', level: 'medium',
      problem: [
        { t: 'p', text: 'Find the exact count for $n = 16$ and a bound for every $n$. Is this $O(n log n)$?' },
        { t: 'code', call: 'shrink(100)', code: `def shrink(n):
    count = 0
    while n >= 1:
        for _ in range(n):
            count += 1
        n //= 2
    return count` },
      ],
      steps: [
        { text: '**The tempting answer.** The outer loop halves `n`, so it runs about $log₂ n$ times; the inner loop is "a loop over `n`". Multiply: $n log n$. The flaw: the inner loop runs over the *current* `n`, which is not the original $n$ after the first round.' },
        { text: '**List the real inner lengths** for $n = 16$: 16, 8, 4, 2, 1, then `n` becomes 0 and the outer loop stops. Total $16 + 8 + 4 + 2 + 1 = 31 = 2 × 16 − 1$.' },
        { text: '**Bound it for every $n$.** After $k$ halvings the value is $⌊n/2ᵏ⌋ ≤ n/2ᵏ$. So the total is at most $n + n/2 + n/4 + … $, a geometric series with ratio $½$, whose sum is less than $n/(1 − ½) = 2n$ ([Chapter 4](#math-foundations)).' },
        { text: '**And from below:** the first round alone is $n$. So the count is between $n$ and $2n$: **$O(n)$**, linear. For $n = 1000$ the count is 1,994; the $n log n$ guess would predict about 10,000.' },
        { text: '**Contrast** with the loop that recomputes the full range each time (`j = n` inside, shape 6 in the deep dive): there every inner run has length $n$, and $n log n$ is correct. The difference is whether the inner length shrinks.' },
      ],
      takeaway: 'Multiply only when every inner run has the same length. When inner lengths shrink geometrically, the first (largest) run dominates and the total is a constant multiple of it.',
    },
    {
      title: 'Nested loops that are linear: count the total moves', level: 'hard',
      problem: [
        { t: 'p', text: 'Trace this on `[4, 4, 4, 7, 7, 2]` and prove that it is $O(n)$ for every input, although it has a loop inside a loop.' },
        { t: 'code', call: 'longest_run([1, 1, 2])', code: `def longest_run(a):
    best = 0
    i = 0
    while i < len(a):
        j = i
        while j < len(a) and a[j] == a[i]:
            j += 1
        best = max(best, j - i)
        i = j
    return best` },
      ],
      steps: [
        { text: '**Round 1**, `i = 0`. `j` moves 0 → 1 → 2 → 3 (three moves); `a[3] = 7 ≠ 4` stops it. `best = 3`, and `i` jumps to 3.', state: { kind: 'array', values: [4, 4, 4, 7, 7, 2], pointers: { i: 0, j: 3 }, highlight: [0, 1, 2] } },
        { text: '**Round 2**, `i = 3`. `j` moves 3 → 4 → 5 (two moves); `a[5] = 2 ≠ 7`. `best` stays 3; `i = 5`.', state: { kind: 'array', values: [4, 4, 4, 7, 7, 2], pointers: { i: 3, j: 5 }, highlight: [3, 4] } },
        { text: '**Round 3**, `i = 5`. `j` moves 5 → 6 (one move) and stops at the end. `i = 6`, the outer loop ends. Answer 3. Total moves of `j`: $3 + 2 + 1 = 6 = n$.', state: { kind: 'array', values: [4, 4, 4, 7, 7, 2], pointers: { i: 5 }, highlight: [5] } },
        { text: '**The proof for any input.** `j` starts each round where the previous round ended (because `i = j`), so across the whole run `j` only moves forward, from 0 to at most $n$. Hence `j += 1` executes **at most $n$ times in total**.' },
        { text: '**Count the rest.** Each round does constant work besides its moves: one failed inner test, the `max`, the jump. And each round moves `j` at least once (`a[i] == a[i]`, so the first test always passes), so there are at most $n$ rounds. Total: at most $n$ moves + $n$ rounds × constant = $O(n)$.' },
        { text: '**Contrast** with a version that restarts the scan from `i + 1` instead of jumping to `j`: then `j` moves back, the block of length $k$ is rescanned $k$ times, and an all-equal list costs $n + (n − 1) + … + 1 = O(n²)$. One line decides the growth.' },
      ],
      takeaway: 'When an inner pointer is never reset, bound its total number of moves over the whole execution. This "total work" argument is why two pointers and sliding windows are linear.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'misconception', title: '"Two nested loops means O(n²)"', blocks: [
      { t: 'p', text: 'Nesting tells you to *think*, not what the answer is. `longest_run` and two-pointer loops are $O(n)$ because the inner pointer never moves back; `shrink` is $O(n)$ because the inner range halves; a loop around a halving loop is $O(n log n)$. Always ask how many times the innermost line runs in total.' },
    ] },
    { kind: 'mistake', title: '"One loop means O(n)"', blocks: [
      { t: 'p', text: 'A single loop with `x in some_list`, `a.index(x)`, `a.insert(0, x)`, a slice or `s = s + t` inside it is usually $O(n²)$. Price every line by what it does, not by how short it looks.' },
    ] },
    { kind: 'mistake', title: 'Multiplying loops that run one after another', blocks: [
      { t: 'p', text: 'Two loops in sequence cost the *sum*: $O(n + m)$, not $O(nm)$. Multiplication is only for nesting. Conversely, do not merge different sizes: a loop over `a` (length $n$) nested in a loop over `b` (length $m$) is $O(nm)$, and calling it $O(n²)$ hides that $m$ might be tiny or huge.' },
    ] },
    { kind: 'misconception', title: '"Constant factors never matter"', blocks: [
      { t: 'p', text: 'They do not change *growth*, which is what decides large inputs. But between two algorithms with the same growth, or for small $n$, constants decide everything: a C built-in can be 30× faster than the same loop in Python. Use growth to rule approaches in or out, then constants (and measurements) to choose among the survivors.' },
    ] },
    { kind: 'mistake', title: 'Timing once, on a tiny input', blocks: [
      { t: 'p', text: 'A single run on 100 elements measures mostly noise and start-up cost. Time at least two sizes that differ by a factor of 2 or more, repeat each, keep the minimum, and compare the ratio.' },
    ] },
    { kind: 'edge-case', title: 'Loops that run zero times', blocks: [
      { t: 'p', text: '`while n > 1` runs 0 times for $n = 1$, and `range(i + 1, n)` is empty for the last `i`. Exact formulas such as $⌊log₂ n⌋$ and $n(n − 1)/2$ already include these cases (both give 0 for $n = 1$), which is a good way to check a formula: try $n = 0$, $1$, $2$.' },
    ] },
    { kind: 'edge-case', title: 'The size of a number is its length', blocks: [
      { t: 'p', text: 'A loop up to the *value* $N$, or up to $√N$, is exponential in the number of digits. Fine for $N ≤ 10⁷$, hopeless for an 18-digit $N$. When the input is a number, ask how big it can be before choosing a loop over its value. [Advanced]' },
    ] },
    { kind: 'interview-pitfall', title: 'A complexity without its variables', blocks: [
      { t: 'p', text: 'Saying "it is $O(n)$" is incomplete if the interviewer does not know what $n$ is. Say "$O(n + m)$ where $n$ and $m$ are the two list lengths", or "$O(L)$ where $L$ is the total number of characters". Also state time *and* space, and mention when a bound is average rather than worst case (hash maps).' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'two-pointers', note: 'Two pointers turn an $O(n²)$ pair search into $O(n)$, and the proof is the "total moves" argument from worked example 4: each pointer only moves inward, so together they move at most $n$ times. See the *Pairs with sum at most t* problem.' },
    { pattern: 'sliding-window', note: 'A window `[left, right)` where both ends only move forward is linear for the same reason, although its code has a loop inside a loop.' },
    { pattern: 'prefix-sum', note: 'Precomputing running totals once ($O(n)$) makes every range-sum query $O(1)$, turning $O(n · q)$ into $O(n + q)$. See the *Range sum queries* problem.' },
    { pattern: 'hash-counting', note: 'Replacing a scan (`x in list`) with a hash lookup (`x in set`, `d[key]`) removes the hidden inner loop: the standard way to go from $O(n²)$ to $O(n)$ on average. See *Two sum* and the mastery challenge.' },
    { pattern: 'binary-search', note: 'The halving loop, $O(log n)$, is binary search\'s shape. Constraints like $N ≤ 10¹⁸$ are a strong hint that the solution halves something.' },
  ],

  // K — problems
  problems: [
    {
      id: 'time-complexity/body-count', title: 'How many times does the body run?', level: 'beginner', patterns: [],
      statement: [
        { t: 'p', text: 'Write `body_count(n)` that returns exactly how many times `work()` runs in this loop, **without running the loop**. Then state the order of growth.' },
        { t: 'code', run: false, code: `for i in range(n):
    for j in range(i):
        work()` },
      ],
      examples: [
        { input: 'n = 4', output: '6', explanation: '`i = 0, 1, 2, 3` give inner counts 0, 1, 2, 3.' },
        { input: 'n = 1', output: '0' },
        { input: 'n = 10', output: '45' },
      ],
      constraints: ['$0 ≤ n ≤ 10¹⁸$ (so simulating the loop is not an option for large $n$)'],
      hints: [
        'For a fixed `i`, how many values does `range(i)` have?',
        'Write the total as a sum over `i` from 0 to $n − 1$ and recognize the series.',
        '$0 + 1 + … + (n − 1) = n(n − 1)/2$. Use integer division `//` so the answer is an exact integer.',
      ],
      bruteForce: {
        idea: 'Simulate the loop and count. Correct, but it does $n(n − 1)/2$ increments: hopeless for large $n$.',
        code: `def body_count(n):
    count = 0
    for i in range(n):
        for j in range(i):
            count += 1
    return count`,
        time: '$O(n²)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'The inner loop runs `i` times, so the total is the arithmetic series $0 + 1 + … + (n − 1)$.',
        code: `def body_count(n):
    return n * (n - 1) // 2`,
        time: '$O(1)$ arithmetic operations', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: '`range(i)` has exactly `i` values, so iteration `i` of the outer loop runs the body `i` times. Summing over `i = 0, …, n − 1` gives $0 + 1 + … + (n − 1)$, which is the formula $k(k + 1)/2$ from [Chapter 4](#math-foundations) with $k = n − 1$: $(n − 1)n/2$. One of $n$ and $n − 1$ is even, so the product is even and `//` is exact. It also gives 0 for $n = 0$ and $n = 1$, where the loop does nothing.' },
        { t: 'p', text: 'The order of growth is $O(n²)$: $n²/2 − n/2$ with the constant and the lower-order term dropped. (For $n$ near $10¹⁸$, Python\'s big integers make the multiplication itself take a few steps more than a machine word would; still constant for practical purposes.)' },
      ],
      tests: [
        { input: 'body_count(4)', expected: '6' },
        { input: 'body_count(0)', expected: '0' },
        { input: 'body_count(1)', expected: '0' },
        { input: 'body_count(10)', expected: '45' },
        { input: 'body_count(10**18)', expected: '499999999999999999500000000000000000' },
      ],
    },
    {
      id: 'time-complexity/missing-number', title: 'The missing number', level: 'easy', patterns: ['math'],
      statement: [{ t: 'p', text: 'A list `a` contains $n$ distinct numbers taken from $0, 1, …, n$, so exactly one number in that range is missing. Return it. Aim for $O(n)$ time and $O(1)$ extra space.' }],
      examples: [
        { input: 'a = [3, 0, 1]', output: '2' },
        { input: 'a = [0, 1]', output: '2', explanation: '$n = 2$, range $0 … 2$: the missing one is the largest.' },
        { input: 'a = [9, 6, 4, 2, 3, 5, 7, 0, 1]', output: '8' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁵$', 'All values distinct, each in $0 … n$.'],
      hints: [
        'The obvious approach checks each candidate `v` with `v not in a`. What does each check cost?',
        'You know exactly which numbers *should* be there. What is their total?',
        'The sum of $0 … n$ is $n(n + 1)/2$. Subtract the actual sum.',
      ],
      bruteForce: {
        idea: 'Try each candidate in order and return the first one that is not in the list. The `in` is a hidden scan.',
        code: `def missing_number(a):
    n = len(a)
    for v in range(n + 1):
        if v not in a:
            return v`,
        time: '$O(n²)$: up to $n + 1$ candidates, each checked with an $O(n)$ scan', space: '$O(1)$',
      },
      optimized: {
        idea: 'The expected total minus the actual total is the missing number.',
        code: `def missing_number(a):
    n = len(a)
    return n * (n + 1) // 2 - sum(a)`,
        time: '$O(n)$: one pass inside `sum`', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: 'The list holds every number of $0 … n$ except one, call it $m$. So `sum(a)` $= (0 + 1 + … + n) − m = n(n + 1)/2 − m$, and rearranging gives $m = n(n + 1)/2 − $ `sum(a)`. Python integers do not overflow, so the subtraction is exact. (In a language with fixed-size integers, XOR-ing all indices and values is the overflow-free alternative.)' },
        { t: 'p', text: 'The brute force has one visible loop, but each `v not in a` scans up to $n$ elements; in the worst case (missing number $n$) that is $n + 1$ scans of $n$ elements. For $n = 10⁵$, about $10¹⁰$ steps against $10⁵$.' },
      ],
      tests: [
        { input: 'missing_number([3, 0, 1])', expected: '2' },
        { input: 'missing_number([0, 1])', expected: '2' },
        { input: 'missing_number([1])', expected: '0' },
        { input: 'missing_number([9, 6, 4, 2, 3, 5, 7, 0, 1])', expected: '8' },
      ],
    },
    {
      id: 'time-complexity/range-sums', title: 'Range sum queries', level: 'medium', patterns: ['prefix-sum'],
      statement: [{ t: 'p', text: 'Given a list `a` of $n$ integers and a list of $q$ queries, each a pair `(l, r)` with $0 ≤ l ≤ r < n$, return a list with the sum of `a[l..r]` (inclusive) for each query, in order.' }],
      examples: [
        { input: 'a = [2, -1, 3, 5], queries = [(0, 3), (1, 2), (2, 2)]', output: '[9, 2, 3]' },
        { input: 'a = [7], queries = [(0, 0), (0, 0)]', output: '[7, 7]' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁵$', '$1 ≤ q ≤ 10⁵$', '$−10⁴ ≤ a[i] ≤ 10⁴$'],
      hints: [
        'Summing each range directly costs up to $n$ per query. What is the worst-case total for $n = q = 10⁵$?',
        'Many queries share work. Can you precompute something once so that each query is cheap?',
        'Let `prefix[k]` be the sum of the first `k` elements, `a[:k]`. Then the sum of `a[l..r]` is `prefix[r + 1] - prefix[l]`.',
      ],
      bruteForce: {
        idea: 'Sum each requested slice directly.',
        code: `def range_sums(a, queries):
    return [sum(a[l:r + 1]) for l, r in queries]`,
        time: '$O(n · q)$ in the worst case (every query covers the whole list)', space: '$O(n)$ for each temporary slice, plus the output',
      },
      optimized: {
        idea: 'Build the prefix sums in one pass; answer each query with one subtraction.',
        code: `def range_sums(a, queries):
    prefix = [0] * (len(a) + 1)
    for i, x in enumerate(a):
        prefix[i + 1] = prefix[i] + x      # prefix[k] = sum(a[:k])
    return [prefix[r + 1] - prefix[l] for l, r in queries]`,
        time: '$O(n + q)$', space: '$O(n)$ for the prefix list, plus the output',
      },
      whyItWorks: [
        { t: 'p', text: '**The table is right.** By induction on `i` (the loop invariant from [Chapter 5](#correctness-and-invariants)): `prefix[0] = 0` is the sum of the empty prefix, and if `prefix[i]` is the sum of `a[:i]`, then `prefix[i] + a[i]` is the sum of `a[:i+1]`.' },
        { t: 'p', text: '**Each answer is right.** `a[:r+1]` consists of `a[:l]` followed by `a[l..r]`, so `prefix[r + 1] = prefix[l] + sum(a[l..r])`. Subtracting gives the range sum. The case $l = 0$ works because `prefix[0] = 0`.' },
        { t: 'p', text: '**The cost.** The brute force is $O(n · q)$: up to $10¹⁰$ steps at the limits. The prefix version pays $O(n)$ once, then $O(1)$ per query: about $2 × 10⁵$. This is the general move "precompute once, answer many times cheaply", and it costs $O(n)$ extra memory: a time–space trade-off. See [Prefix Sums](#prefix-sums) for the full pattern.' },
      ],
      tests: [
        { input: 'range_sums([2, -1, 3, 5], [(0, 3), (1, 2), (2, 2)])', expected: '[9, 2, 3]' },
        { input: 'range_sums([7], [(0, 0), (0, 0)])', expected: '[7, 7]' },
        { input: 'range_sums([1, 2, 3, 4, 5], [(1, 3), (0, 4)])', expected: '[9, 15]' },
      ],
    },
    {
      id: 'time-complexity/pairs-at-most', title: 'Pairs with sum at most t', level: 'hard', patterns: ['two-pointers', 'sorting'],
      statement: [{ t: 'p', text: 'Given a list of integers `a` and an integer `t`, return the number of index pairs $i < j$ with `a[i] + a[j] <= t`. The order of `a` does not matter for the answer.' }],
      examples: [
        { input: 'a = [1, 2, 3, 4], t = 5', output: '4', explanation: '1+2, 1+3, 1+4, 2+3.' },
        { input: 'a = [3, 1, 2], t = 4', output: '2', explanation: '3+1 and 1+2.' },
        { input: 'a = [5, 5, 5], t = 9', output: '0' },
      ],
      constraints: ['$0 ≤ len(a) ≤ 10⁵$', '$−10⁹ ≤ a[i], t ≤ 10⁹$'],
      hints: [
        'Checking every pair is $n(n − 1)/2$, about $5 × 10⁹$ for $n = 10⁵$. Too slow. The answer does not depend on the order, so you may sort.',
        'In a sorted list, fix the smallest remaining value `b[lo]` and the largest `b[hi]`. If their sum is at most `t`, what can you say about `b[lo]` paired with *every* element between them?',
        'If `b[lo] + b[hi] <= t`, all `hi - lo` pairs `(lo, j)` with `lo < j <= hi` are valid: count them and move `lo` up. Otherwise `b[hi]` is too big to pair with anything left: move `hi` down.',
        'Each step moves one pointer inward, so there are fewer than $n$ steps after sorting.',
      ],
      bruteForce: {
        idea: 'Check every pair `i < j`.',
        code: `def count_pairs_at_most(a, t):
    count = 0
    for i in range(len(a)):
        for j in range(i + 1, len(a)):
            if a[i] + a[j] <= t:
                count += 1
    return count`,
        time: '$O(n²)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'Sort, then move two pointers inward; each step settles every pair involving one index.',
        code: `def count_pairs_at_most(a, t):
    b = sorted(a)
    lo, hi = 0, len(b) - 1
    count = 0
    while lo < hi:
        if b[lo] + b[hi] <= t:
            count += hi - lo      # b[lo] pairs with every b[j], lo < j <= hi
            lo += 1
        else:
            hi -= 1               # b[hi] is too big for every remaining partner
    return count`,
        time: '$O(n log n)$: the sort; the loop is $O(n)$', space: '$O(n)$ for the sorted copy',
      },
      whyItWorks: [
        { t: 'p', text: '**Invariant:** `count` equals the number of valid pairs that use at least one index outside `lo..hi`, and no pair inside `lo..hi` has been counted. Initially `lo..hi` is everything and `count = 0`. ✓' },
        { t: 'p', text: '**Case `b[lo] + b[hi] <= t`.** For every `j` with $lo < j ≤ hi$, `b[j] ≤ b[hi]` (sorted), so `b[lo] + b[j] ≤ t`: all `hi - lo` pairs of `lo` with the remaining indices are valid, and they are added exactly once. Pairs of `lo` with indices already removed were counted when those were removed. So discarding `lo` keeps the invariant.' },
        { t: 'p', text: '**Case `b[lo] + b[hi] > t`.** For every remaining `i` with $lo ≤ i < hi$, `b[i] ≥ b[lo]`, so `b[i] + b[hi] > t`: `hi` forms no valid pair with any remaining index. Discarding it adds nothing, correctly.' },
        { t: 'p', text: '**Termination and cost.** $hi − lo$ drops by 1 each step, so the loop runs fewer than $n$ times. When `lo >= hi`, at most one index remains, which forms no pair, so `count` is the total. The loop looks like it might need nested work, but the total-moves argument makes it linear; the sort ($O(n log n)$) dominates. See [Two Pointers](#two-pointers).' },
      ],
      tests: [
        { input: 'count_pairs_at_most([1, 2, 3, 4], 5)', expected: '4' },
        { input: 'count_pairs_at_most([3, 1, 2], 4)', expected: '2' },
        { input: 'count_pairs_at_most([5, 5, 5], 9)', expected: '0' },
        { input: 'count_pairs_at_most([], 3)', expected: '0' },
        { input: 'count_pairs_at_most([-1, 0, 2, 3], 2)', expected: '4' },
      ],
    },
    {
      id: 'time-complexity/two-sum', title: 'Two sum, sized by the constraints', level: 'interview', patterns: ['hash-counting'],
      statement: [
        { t: 'p', text: 'Given a list of integers `a` and an integer `target`, return the indices `[i, j]` with $i < j$ such that `a[i] + a[j] == target`. Exactly one such pair exists. $n$ can be up to $10⁵$.' },
        { t: 'p', text: 'In an interview, also say *why* the obvious solution is not enough for these constraints.' },
      ],
      examples: [
        { input: 'a = [2, 7, 11, 15], target = 9', output: '[0, 1]' },
        { input: 'a = [3, 2, 4], target = 6', output: '[1, 2]' },
        { input: 'a = [3, 3], target = 6', output: '[0, 1]' },
      ],
      constraints: ['$2 ≤ n ≤ 10⁵$', '$−10⁹ ≤ a[i], target ≤ 10⁹$', 'Exactly one valid answer.'],
      hints: [
        'The pair loop is $n(n − 1)/2 ≈ 5 × 10⁹$ checks at $n = 10⁵$. At about $10⁷$ steps per second, that is minutes. You need roughly $O(n)$ or $O(n log n)$.',
        'For each `a[j]`, the partner you need is exactly `target - a[j]`. The question becomes "have I already seen that value, and where?"',
        'A dictionary from value to index answers "seen before, and where?" in $O(1)$ on average. Check *before* inserting `a[j]`, so an element is never paired with itself.',
      ],
      bruteForce: {
        idea: 'Try every pair `i < j`.',
        code: `def two_sum(a, target):
    for i in range(len(a)):
        for j in range(i + 1, len(a)):
            if a[i] + a[j] == target:
                return [i, j]`,
        time: '$O(n²)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'One pass. For each value, look up its complement among the values already seen.',
        code: `def two_sum(a, target):
    seen = {}                       # value -> index where it appeared
    for j, x in enumerate(a):
        if target - x in seen:
            return [seen[target - x], j]
        seen[x] = j`,
        time: '$O(n)$ on average', space: '$O(n)$ for the dictionary',
      },
      whyItWorks: [
        { t: 'p', text: '**Invariant:** at the start of iteration `j`, `seen` maps every value of `a[:j]` to an index where it occurs. If the answer is the pair $(i, j)$, then when the loop reaches `j`, `a[i] = target - a[j]` is already in `seen` (because $i < j$), so the function returns. It cannot return a wrong pair, because it only returns when the two values really add to `target`, and `seen` only holds earlier indices, so $i < j$ and $i ≠ j$.' },
        { t: 'p', text: 'The duplicate case `[3, 3]` works because of the order of the two lines: at `j = 0` the lookup fails and 3 is stored; at `j = 1` the lookup finds index 0. Inserting first would pair an element with itself when `target = 2 × a[j]`.' },
        { t: 'p', text: '**What to say in the interview:** "The brute force is $O(n²)$, around $5 × 10⁹$ operations here, so it would time out. A hash map turns the inner search into an average $O(1)$ lookup: $O(n)$ time and $O(n)$ space. Alternatively, sorting with original indices and using two pointers gives $O(n log n)$ time." Naming the trade-off and the constraint that forces it is what scores.' },
      ],
      tests: [
        { input: 'two_sum([2, 7, 11, 15], 9)', expected: '[0, 1]' },
        { input: 'two_sum([3, 2, 4], 6)', expected: '[1, 2]' },
        { input: 'two_sum([3, 3], 6)', expected: '[0, 1]' },
        { input: 'two_sum([-4, 8, 1, 10], 6)', expected: '[0, 3]' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'mcq', id: 'kc-what-t', prompt: [{ t: 'p', text: 'What does $T(n)$ describe in time-complexity analysis?' }], options: [
        { text: 'The number of basic steps the algorithm performs on an input of size $n$.', correct: true, why: 'A count of steps, as a function of input size: independent of the machine, so it describes the algorithm itself.' },
        { text: 'The number of seconds the program takes on input $n$.', correct: false, why: 'Seconds depend on the machine, the language and background load. Step counts remove those factors.' },
        { text: 'The number of lines of code.', correct: false, why: 'One line can be a whole loop (`sum(a)`, `x in lst`), and a short program can run for a very long time.' },
        { text: 'The memory used on input $n$.', correct: false, why: 'That is space complexity, the subject of Chapter 8.' },
      ] },
      { type: 'truefalse', id: 'kc-nested', prompt: [{ t: 'p', text: 'Any function with a loop nested inside another loop is $O(n²)$.' }], answer: false,
        why: 'Nesting alone decides nothing. If the inner pointer never resets (longest run, two pointers) the total is $O(n)$; if the inner range halves each round it is $O(n)$; if the inner loop is a halving loop it is $O(n log n)$. Count the total runs of the innermost line.' },
      { type: 'short', id: 'kc-halvings', prompt: [{ t: 'p', text: 'How many times does the body of `while n > 1: n //= 2` run when `n` starts at 1000?' }], accept: ['9'],
        why: '1000 → 500 → 250 → 125 → 62 → 31 → 15 → 7 → 3 → 1: nine halvings, which is $⌊log₂ 1000⌋ = 9$ ($2⁹ = 512 ≤ 1000 < 1024$).' },
    ],
    mcqs: [
      { type: 'mcq', id: 'mcq-doubling', prompt: [{ t: 'p', text: 'A program\'s running time is dominated by a term in $n³$. Going from $n = 1000$ to $n = 3000$, roughly how much longer does it take?' }], options: [
        { text: 'About 27 times longer.', correct: true, why: '$(3n)³ = 27n³$: tripling $n$ multiplies a cubic by $3³$.' },
        { text: 'About 3 times longer.', correct: false, why: 'That would be linear growth.' },
        { text: 'About 9 times longer.', correct: false, why: 'That would be quadratic growth, $3²$.' },
        { text: 'It cannot be estimated without knowing the computer.', correct: false, why: 'The computer sets the constant factor, which cancels in the ratio. Growth alone gives the factor.' },
      ] },
      { type: 'complexity', id: 'cx-inner-doubling', prompt: [{ t: 'p', text: 'What is the time complexity?' }], code: `for i in range(n):
    j = 1
    while j < n:
        j *= 2`, options: [
        { text: '$O(n log n)$', correct: true, why: 'The inner doubling loop runs $⌈log₂ n⌉$ times, the same for every `i`, and the outer loop runs $n$ times.' },
        { text: '$O(n²)$', correct: false, why: 'The inner loop does not step through all of `range(n)`; it doubles, so it takes only about $log₂ n$ steps.' },
        { text: '$O(n)$', correct: false, why: 'That would require the inner loop to be constant work, or its total over all `i` to be $O(n)$. Here every inner run has the full $log n$ length.' },
        { text: '$O(log n)$', correct: false, why: 'The outer loop multiplies the inner cost by $n$.' },
      ] },
      { type: 'complexity', id: 'cx-sequential', prompt: [{ t: 'p', text: '`a` has length $n$ and `b` has length $m$. What is the time complexity?' }], code: `total = 0
for x in a:
    total += x
for y in b:
    total += y`, options: [
        { text: '$O(n + m)$', correct: true, why: 'Sequential loops add: $n$ iterations, then $m$ iterations.' },
        { text: '$O(nm)$', correct: false, why: 'Multiplication is for nested loops. These run one after the other.' },
        { text: '$O(n)$', correct: false, why: 'This drops $m$. If $b$ is much longer than $a$, the second loop dominates.' },
        { text: '$O(max(n, m)²)$', correct: false, why: 'Nothing here is quadratic. (Note that $O(n + m)$ and $O(max(n, m))$ are the same growth, since $max ≤ n + m ≤ 2 max$.)' },
      ] },
      { type: 'complexity', id: 'cx-hidden-in', prompt: [{ t: 'p', text: '`a` and `b` are lists of length $n$. What is the worst-case time complexity?' }], code: `common = 0
for x in a:
    if x in b:
        common += 1`, options: [
        { text: '$O(n²)$', correct: true, why: '`x in b` scans the list `b`, up to $n$ comparisons, and it runs $n$ times.' },
        { text: '$O(n)$', correct: false, why: 'Only one loop is visible, but `in` on a list is a hidden loop. With `b` converted to a set first, it would be $O(n)$ on average.' },
        { text: '$O(n log n)$', correct: false, why: 'Membership in an unsorted list has no halving shortcut; it is a linear scan.' },
        { text: '$O(1)$', correct: false, why: 'Even ignoring the `in`, the loop over `a` alone is $n$ iterations.' },
      ] },
      { type: 'complexity', id: 'cx-shrink', prompt: [{ t: 'p', text: 'What is the time complexity?' }], code: `while n > 0:
    for i in range(n):
        print(i)
    n //= 2`, options: [
        { text: '$O(n)$', correct: true, why: 'The inner loop runs $n, n/2, n/4, …$ times; the geometric sum is less than $2n$.' },
        { text: '$O(n log n)$', correct: false, why: 'That treats every inner run as length $n$. Only the first one is; they halve, so the total is a geometric series.' },
        { text: '$O(log n)$', correct: false, why: 'That counts only the outer iterations, ignoring the work inside them.' },
        { text: '$O(n²)$', correct: false, why: 'There are only about $log n$ outer iterations, and their lengths halve.' },
      ] },
      { type: 'trace', id: 'trace-count', prompt: [{ t: 'p', text: 'What does this print?' }], code: `count = 0
for i in range(5):
    for j in range(i, 5):
        count += 1
print(count)`, answer: '15',
        why: 'The inner range `range(i, 5)` has $5 − i$ values: 5, 4, 3, 2, 1 for `i = 0 … 4`. Their sum is 15, which is $n(n + 1)/2$ with $n = 5$ (pairs $i ≤ j$, including $i = j$).' },
      { type: 'complexity', id: 'cx-two-pointer', prompt: [{ t: 'p', text: 'What is the time complexity, for a list `a` of length $n$?' }], code: `j = 0
for i in range(len(a)):
    while j < len(a) and a[j] - a[i] < 10:
        j += 1`, options: [
        { text: '$O(n)$', correct: true, why: '`j` is never reset, so `j += 1` runs at most $n$ times in total, and each of the $n$ outer iterations does constant extra work (one failing test).' },
        { text: '$O(n²)$', correct: false, why: 'That assumes the inner loop can run $n$ times for every `i`. But `j` keeps its value between iterations; once it reaches $n$ the inner loop never runs again.' },
        { text: '$O(n log n)$', correct: false, why: 'Nothing halves here. The total-moves argument gives a linear bound.' },
        { text: 'It depends on the values in `a`, so it has no complexity.', correct: false, why: 'The values decide *when* `j` moves, but not how far: at most $n$ moves in total for any values. A worst-case bound exists.' },
      ] },
      { type: 'mcq', id: 'mcq-constraints', prompt: [{ t: 'p', text: 'A problem says $n ≤ 2 × 10⁵$ and you are writing Python. Which approach is the slowest one you should still expect to pass?' }], options: [
        { text: '$O(n log n)$: about $3.5 × 10⁶$ steps.', correct: true, why: '$n log₂ n ≈ 2 × 10⁵ × 17.6$, a few million: comfortably under a second. $O(n)$ also passes, but it is faster, not slower.' },
        { text: '$O(n²)$: about $4 × 10¹⁰$ steps.', correct: false, why: 'At about $10⁷$ simple steps per second, that is over an hour.' },
        { text: '$O(n √n)$: about $9 × 10⁷$ steps.', correct: false, why: 'Around 9 seconds in plain Python, too slow for typical limits (sometimes acceptable in C++).' },
        { text: '$O(2ⁿ)$', correct: false, why: 'Exponential time is only viable for $n$ around 20.' },
      ] },
      { type: 'mcq', id: 'mcq-prime-digits', prompt: [{ t: 'p', text: '[Advanced] Trial division tests divisors up to $√N$. For an $N$ with $d$ decimal digits, how does the worst-case work grow with $d$?' }], options: [
        { text: 'Exponentially: about $10^(d/2)$ iterations.', correct: true, why: '$N ≈ 10ᵈ$, so $√N ≈ 10^(d/2)$. Each extra two digits multiply the work by 10.' },
        { text: 'Linearly in $d$.', correct: false, why: 'That would be true for an algorithm that processes each digit once. Trial division loops over values, not digits.' },
        { text: 'As $√d$.', correct: false, why: 'The square root applies to the value $N$, not to the number of digits.' },
        { text: 'It is $O(√N)$, which is polynomial, so it is fast.', correct: false, why: 'Polynomial in the *value*, but exponential in the *length* of the input: "pseudo-polynomial". For 24-digit numbers, about $10¹²$ iterations.' },
      ] },
    ],
    conceptual: [
      { id: 'con-why-count', question: 'Why do we analyze algorithms by counting steps as a function of $n$, and then drop constant factors and lower-order terms? When do the dropped parts still matter?',
        modelAnswer: [{ t: 'p', text: 'Timing measures the algorithm together with the machine, language, input and background load, so it cannot compare algorithms in general. Counting basic steps as a function of the input size $n$ describes the algorithm itself. The exact constants in the count depend on arbitrary conventions (is `s += x` one step or two?) and on the machine, so they carry no information about the algorithm; the lower-order terms become a vanishing share of the total as $n$ grows (at $n = 1000$, $3n²$ is over 99.8% of $3n² + 5n + 2$). What remains, the order of growth, decides how the work scales: doubling $n$ doubles a linear algorithm and quadruples a quadratic one, regardless of hardware. The dropped parts still matter when $n$ is small, and when comparing algorithms with the same growth: then constant factors (for example a C built-in versus a Python loop) decide which is faster, and measurement is the right tool.' }],
        rubric: ['Explains that timings mix the algorithm with the machine and conditions.', 'Justifies dropping constants (conventions, hardware) and lower-order terms (vanishing share).', 'Connects growth to scaling, e.g. the doubling ratio.', 'Names small inputs and equal-growth comparisons as cases where constants matter.'] },
      { id: 'con-total-moves', question: 'The function `longest_run` has a `while` loop inside a `while` loop, yet it is $O(n)$. Explain why, and describe a small change that would make it $O(n²)$.',
        modelAnswer: [{ t: 'p', text: 'Instead of bounding the inner loop per outer iteration, bound the total number of times its body runs over the whole execution. The inner loop only increments `j`, and each outer iteration sets `i = j`, so the next inner loop continues where the previous one stopped: `j` moves forward from 0 to at most $n$ and never back. So `j += 1` runs at most $n$ times in total. Each outer iteration also does constant extra work, and there are at most $n$ outer iterations because each moves `j` at least once. The total is $O(n)$. If the outer loop advanced by one (`i += 1`) instead of jumping to `j`, a block of $k$ equal values would be rescanned from each of its positions, and an all-equal list would cost $n + (n − 1) + … + 1 = O(n²)$.' }],
        rubric: ['Bounds the total number of inner-loop steps, not the per-iteration maximum.', 'Points out that `j` never moves backwards because `i` jumps to `j`.', 'Accounts for the constant work per outer iteration.', 'Gives a change (such as `i += 1`) that causes rescanning, with the quadratic count.'] },
    ],
    codingExercises: [
      { id: 'ex-halvings',
        prompt: [{ t: 'p', text: 'Write `halvings(n)` that returns how many times the body of `while n > 1: n //= 2` runs, for $n ≥ 1$, **without a loop**. (Hint: [Chapter 4](#math-foundations) related the number of halvings to the number of bits.)' }],
        starterCode: `def halvings(n):
    pass`,
        solution: `def halvings(n):
    # floor(log2 n) = (number of bits of n) - 1; exact for any size of n,
    # unlike math.log2, which uses floating point.
    return n.bit_length() - 1`,
        tests: [
          { input: 'halvings(1)', expected: '0' },
          { input: 'halvings(2)', expected: '1' },
          { input: 'halvings(3)', expected: '1' },
          { input: 'halvings(1000)', expected: '9' },
          { input: 'halvings(1024)', expected: '10' },
          { input: 'halvings(2**60 - 1)', expected: '59' },
        ] },
      { id: 'ex-first-repeat',
        prompt: [{ t: 'p', text: 'Write `first_repeat(a)` that scans `a` from left to right and returns the first value that has already appeared earlier, or `None` if no value repeats. It must be $O(n)$ on average: no `in` on a list.' }],
        starterCode: `def first_repeat(a):
    pass`,
        solution: `def first_repeat(a):
    seen = set()
    for x in a:
        if x in seen:          # average O(1)
            return x
        seen.add(x)
    return None`,
        tests: [
          { input: 'first_repeat([3, 1, 4, 1, 5, 3])', expected: '1' },
          { input: 'first_repeat([1, 2, 3])', expected: 'None' },
          { input: 'first_repeat([])', expected: 'None' },
          { input: 'first_repeat([7, 7])', expected: '7' },
        ] },
    ],
    masteryChallenge: {
      id: 'time-complexity/subarray-sum-k', title: 'Count subarrays that sum to k', level: 'interview', patterns: ['prefix-sum', 'hash-counting'],
      statement: [
        { t: 'p', text: 'Given a list of integers `a` (which may contain negative numbers and zeros) and an integer `k`, return the number of **contiguous, non-empty** subarrays `a[l..r]` whose sum is exactly `k`.' },
        { t: 'p', text: 'Your solution must be $O(n)$ on average. Justify the complexity of each version you write, from the naive one up.' },
      ],
      examples: [
        { input: 'a = [1, 1, 1], k = 2', output: '2', explanation: '`a[0..1]` and `a[1..2]`.' },
        { input: 'a = [1, 2, 3], k = 3', output: '2', explanation: '`[1, 2]` and `[3]`.' },
        { input: 'a = [1, -1, 0], k = 0', output: '3', explanation: '`[1, -1]`, `[0]` and `[1, -1, 0]`.' },
      ],
      constraints: ['$1 ≤ n ≤ 2 × 10⁴$', '$−1000 ≤ a[i] ≤ 1000$', '$−10⁷ ≤ k ≤ 10⁷$'],
      hints: [
        'The most naive version loops over every `(l, r)` and calls `sum(a[l:r+1])`. That is three levels of work: count them. Then remove one level by extending a running sum as `r` grows.',
        'With prefix sums, the sum of `a[l..r]` is `P[r + 1] - P[l]`. So for a fixed end `r`, you need the number of earlier prefix values equal to `P[r + 1] - k`.',
        'Keep a dictionary counting how many times each prefix value has occurred so far. Start it with `{0: 1}`: the empty prefix, so that subarrays starting at index 0 are counted.',
        'Negative numbers rule out a sliding window (the sum does not grow monotonically as the window grows). The prefix-count method does not care.',
      ],
      bruteForce: {
        idea: 'For each start `l`, extend the end `r` and keep a running sum, so each subarray sum costs $O(1)$ instead of $O(length)$. (Calling `sum` on every slice would be $O(n³)$.)',
        code: `def subarray_sum(a, k):
    count = 0
    for l in range(len(a)):
        s = 0
        for r in range(l, len(a)):
            s += a[r]              # s == sum(a[l..r])
            if s == k:
                count += 1
    return count`,
        time: '$O(n²)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'One pass with a running prefix sum and a dictionary counting the prefix sums seen so far.',
        code: `def subarray_sum(a, k):
    count = 0
    prefix = 0
    seen = {0: 1}                  # prefix value -> how many times seen
    for x in a:
        prefix += x                # prefix == sum of a up to and including x
        count += seen.get(prefix - k, 0)
        seen[prefix] = seen.get(prefix, 0) + 1
    return count`,
        time: '$O(n)$ on average', space: '$O(n)$ for the dictionary',
      },
      whyItWorks: [
        { t: 'p', text: '**The three versions.** Summing every slice: $n(n + 1)/2$ subarrays, each summed in $O(n)$: $O(n³)$, about $10¹²$ steps at $n = 2 × 10⁴$. The running sum removes the inner `sum`: $O(n²)$, about $2 × 10⁸$, still too slow in Python. The prefix-count version does constant average work per element: $O(n)$.' },
        { t: 'p', text: '**Correctness.** Let $P[0] = 0$ and $P[i] = a[0] + … + a[i − 1]$. A subarray `a[l..r]` sums to `k` exactly when $P[r + 1] − P[l] = k$, that is $P[l] = P[r + 1] − k$, for some $0 ≤ l ≤ r$. **Invariant:** when the loop is processing element `a[r]`, after `prefix += x` we have `prefix` $= P[r + 1]$, and `seen` counts the values $P[0], …, P[r]$. So `seen.get(prefix - k, 0)` is exactly the number of valid starts `l` for this end `r`. Each subarray is counted once, at its end `r`. Then $P[r + 1]$ is added to `seen`, restoring the invariant for $r + 1$.' },
        { t: 'p', text: '**Two details that the proof forces.** `seen` must start as `{0: 1}` because $P[0] = 0$ is a valid start (`l = 0`); without it, `[3]` with $k = 3$ gives 0. And the lookup must come *before* the insertion, otherwise $k = 0$ would count the empty subarray $l = r + 1$. A sliding window cannot solve this problem, because with negative numbers extending a window can decrease its sum, so there is no monotone rule for moving the ends.' },
      ],
      tests: [
        { input: 'subarray_sum([1, 1, 1], 2)', expected: '2' },
        { input: 'subarray_sum([1, 2, 3], 3)', expected: '2' },
        { input: 'subarray_sum([1, -1, 0], 0)', expected: '3' },
        { input: 'subarray_sum([3], 3)', expected: '1' },
        { input: 'subarray_sum([0, 0, 0], 0)', expected: '6' },
      ],
    },
  },

  // M — summary sheet
  summary: {
    keyIdeas: [
      'Compare algorithms by **counting basic steps** as a function $T(n)$ of the input size, not by timing: counts describe the algorithm, timings describe the algorithm plus the machine.',
      'State the input size: list length $n$; two sizes $n$ and $m$ kept separate; for a number, its **digits**, not its value.',
      'Four rules: **sequences add**, **loops sum over their iterations**, **branches take the worse side**, **calls cost their body** (built-ins included).',
      'Keep the **order of growth**: drop constant factors (conventions and hardware) and lower-order terms (a vanishing share). Doubling $n$: linear ×2, $n log n$ a bit over ×2, quadratic ×4, cubic ×8.',
      'Loop shapes: one pass $O(n)$; nested independent $O(nm)$; pairs $i < j$: $n(n − 1)/2 = O(n²)$; halving/doubling $O(log n)$; `i * i <= n`: $O(√n)$; linear around halving $O(n log n)$.',
      '**Multiply only when every inner run has the same length.** Shrinking-by-half ranges sum to under $2n$; a pointer that never resets moves at most $n$ times in total.',
      '**A line costs what it causes**: `x in list`, `index`, `insert(0, x)`, `pop(0)`, slices, `a + b` and string `+` are $O(n)$. Hidden scans turn one loop into $O(n²)$.',
      'Default to the **worst case** when the work depends on the input (early exits).',
      'Constraints predict the target: $n ≤ 20$ → $2ⁿ$, $≈ 3000$ → $n²$, $≈ 10⁶$ → $n log n$, $≈ 10⁷$ → $n$, larger → $log n$. Python does about $10⁷$ simple steps per second. Check with a doubling experiment.',
      '[Advanced] Loops over a number\'s value are exponential in its digits (pseudo-polynomial); big-integer arithmetic is not one step.',
    ],
    complexity: [
      { operation: 'Pairs `i < j`', worst: '$O(n²)$', why: '$n(n − 1)/2$ iterations.' },
      { operation: 'Halving or doubling loop', worst: '$O(log n)$', why: '$⌊log₂ n⌋$ or $⌈log₂ n⌉$ iterations.' },
      { operation: 'Pointer that never moves back', worst: '$O(n)$ total', why: 'At most $n$ forward moves over the whole run.' },
      { operation: 'Linear loop over halving ranges', worst: '$O(n)$', why: '$n + n/2 + … < 2n$.' },
      { operation: '`x in list` inside a loop', worst: '$O(n²)$', why: 'Each test is a scan.' },
    ],
    templates: [
      { id: 'tpl-count', title: 'Let the computer check your count', code: `def count_body_runs(n):
    count = 0
    # paste the loop structure here, with the body replaced by:
    #     count += 1
    return count

for n in [10, 20, 40, 80]:
    print(n, count_body_runs(n))   # compare with your formula; check the ratios` },
      { id: 'tpl-doubling', title: 'Doubling experiment', code: `import time

def best_time(fn, arg, repeats=5):
    best = float("inf")
    for _ in range(repeats):
        start = time.perf_counter()
        fn(arg)
        best = min(best, time.perf_counter() - start)
    return best

t1 = best_time(f, make_input(n))
t2 = best_time(f, make_input(2 * n))
print(t2 / t1)    # ~2 linear, ~4 quadratic, ~8 cubic` },
    ],
  },

  flashcards: [
    { id: 'fc-t-of-n', front: 'What is $T(n)$?', back: 'The number of basic steps an algorithm takes on an input of size $n$ (usually the worst case).' },
    { id: 'fc-input-size', front: 'What is the input size for a single integer $N$?', back: 'Its number of digits (or bits), about $log N$, not its value.' },
    { id: 'fc-four-rules', front: 'The four counting rules?', back: 'Sequences add; loops sum over iterations; branches take the worse side; calls cost their body.' },
    { id: 'fc-drop', front: 'Why drop constants and lower-order terms?', back: 'Constants depend on conventions and hardware; lower-order terms become a vanishing share as $n$ grows. Neither changes how the work scales.' },
    { id: 'fc-doubling', front: 'Doubling $n$: what happens to linear, quadratic, cubic and logarithmic work?', back: '×2, ×4, ×8, and +1 step (for $log₂ n$).' },
    { id: 'fc-pairs', front: 'How many times does the body of `for i in range(n): for j in range(i + 1, n)` run?', back: '$n(n − 1)/2$: $O(n²)$.' },
    { id: 'fc-halving', front: 'Iterations of `while n > 1: n //= 2`?', back: '$⌊log₂ n⌋$, which is `n.bit_length() - 1`.' },
    { id: 'fc-sqrt', front: 'Iterations of `i = 1; while i * i <= n: i += 1`?', back: '$⌊√n⌋$.' },
    { id: 'fc-shrink', front: 'A loop over `range(n)`, then `n //= 2`, repeated: total work?', back: '$n + n/2 + n/4 + … < 2n$: $O(n)$, not $O(n log n)$.' },
    { id: 'fc-never-reset', front: 'How do you analyze an inner loop whose pointer is never reset?', back: 'Bound its total moves over the whole run (at most $n$), not per outer iteration.' },
    { id: 'fc-hidden', front: 'Name four single Python lines that cost $O(n)$ on a list.', back: '`x in a`, `a.index(x)`, `a.insert(0, x)` / `a.pop(0)`, `a[i:j]` / `a + b` (also `sum`, `max`, `min`).' },
    { id: 'fc-constraints', front: 'Which growth rate fits $n ≤ 10⁵$ in Python?', back: '$O(n log n)$ or $O(n)$. $O(n²)$ is about $10¹⁰$ steps: far too slow.' },
    { id: 'fc-pseudo', front: 'What is a pseudo-polynomial algorithm?', back: 'Polynomial in the numeric value of the input but exponential in its length (digits), e.g. trial division up to $√N$.' },
  ],
};
