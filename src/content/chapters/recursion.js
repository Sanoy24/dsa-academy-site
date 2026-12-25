// Chapter 10 · Recursion. Data only (schema v1): no functions, no markup.
export default {
  schemaVersion: 1,
  id: 'recursion',

  // A — objectives
  objectives: [
    'Define a **recursive function** by its three parts: a base case, a recursive case, and progress toward the base case.',
    'Trace a recursive call on the call stack: which frames exist, what each one is waiting for, and in what order results come back.',
    'Design recursive functions with three questions (smallest input, how to shrink, how to combine), and **trust the recursive call** instead of tracing it.',
    'Prove a recursive function correct by **strong induction** and prove it terminates with a **variant** that decreases on every call.',
    'Recognize the shapes of recursion: linear, halving, two-ended, branching (tree) and mutual, and recursion over recursive data such as nested lists.',
    'Count the calls and the stack depth of a recursive function, and explain why naive Fibonacci makes $2F(n+1) − 1$ calls but uses only $O(n)$ stack.',
    'Convert recursion to iteration with an explicit stack, and decide between them given Python\'s recursion limit and lack of tail-call optimization.',
    'Use memoization to remove repeated work, and explain why Python does not optimize tail calls. [Advanced]',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'how-programs-run': 'The call stack: each call gets a frame with its own local variables and a return address; the caller waits until the call returns. Recursion is nothing more than this rule applied to a function calling itself.',
    'correctness-and-invariants': 'Induction (base case, then $P(k) ⇒ P(k + 1)$) and variants (a non-negative integer that strictly decreases). Recursive functions are proved correct with exactly these tools; strong induction, which assumes all smaller cases, is the form used here.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'You are in a queue at a cinema and want to know your position. You cannot see the front. So you ask the person ahead of you: "What is your position?" They do not know either, so they ask the person ahead of *them*, and so on, until the question reaches the person at the front, who simply says "1". The answers then travel back: "2", "3", …, until the person ahead of you says, say, "41", and you know you are 42.' },
    { t: 'p', text: 'Nobody in the queue solved the whole problem. Each person solved a **smaller version** of it (by asking), added one, and passed the answer back. Only the person at the front answered directly. That is **recursion**: a function that solves a problem by calling itself on a smaller version of the same problem, with one case small enough to answer directly.' },
    { t: 'p', text: 'Recursion is the natural way to work with anything defined in terms of itself: nested lists, folders inside folders, trees, expressions inside parentheses. It is how [Divide and Conquer](#divide-and-conquer), [Backtracking](#backtracking), tree and graph search and dynamic programming are all expressed. This chapter teaches it from the machine up: what happens on the call stack, how to design a recursive function without tracing every call, how to prove it correct, and what it costs.' },
    { t: 'predict', prompt: 'In the cinema queue, the person at position 1,000 asks the question. How many people are *waiting for an answer* at the moment the question reaches the front?', accept: ['999', '1000', '1,000', '999 people'], placeholder: 'a number', explain: '**999** people are waiting (positions 2 to 1,000), and the person at the front is answering: 1,000 people involved at once. In a program, each waiting person is a **stack frame**. A recursion that shrinks by one has as many frames alive as the size of the problem, and Python refuses to go past about 1,000 of them by default.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'what-is-recursion', title: 'What recursion is: base case, recursive case, progress', label: 'essential',
      blocks: [
        { t: 'p', text: 'A **recursive function** is a function that calls itself. To terminate and be correct it needs three things:' },
        { t: 'list', ordered: true, items: [
          'A **base case**: an input small enough to answer directly, without a recursive call.',
          'A **recursive case**: for any other input, the answer is computed from the answer to one or more **smaller** inputs of the same problem, obtained by calling the function itself.',
          '**Progress**: every recursive call is on an input strictly closer to a base case, so the chain of calls must reach one.',
        ] },
        { t: 'p', text: 'The factorial $n! = 1 × 2 × … × n$ (with $0! = 1$) has a recursive description: $0! = 1$, and $n! = n × (n − 1)!$ for $n ≥ 1$. The code says the same thing:' },
        { t: 'code', call: 'fact(5)', code: `def fact(n):
    """n! for an integer n >= 0."""
    if n == 0:                  # base case
        return 1
    return n * fact(n - 1)      # recursive case: n - 1 is smaller` },
        { t: 'p', text: 'Each part has a job. Remove the base case and the calls never stop (Python raises `RecursionError` after about 1,000 of them). Remove progress, for example by writing `fact(n)` instead of `fact(n - 1)`, and the same thing happens. Make the base case unreachable, for example `if n == 1` when someone calls `fact(0)`, and the argument goes $0, −1, −2, …$ forever. Every recursive bug you will write breaks one of these three.' },
        { t: 'callout', tone: 'note', title: 'Recursion is not a loop that restarts', blocks: [
          { t: 'p', text: 'A common mental model is "the function starts over with a new `n`". That is wrong in an important way: the outer call does **not** end when the inner one starts. It *pauses*, keeping its own `n`, and continues after the inner call returns, with the inner call\'s result. `fact(3)` really does compute `3 * (whatever fact(2) returns)`, and it still knows its `n` is 3 when the answer arrives.' },
        ] },
      ],
    },
    {
      id: 'call-stack', title: 'How recursion runs: the call stack', label: 'essential',
      blocks: [
        { t: 'p', text: 'Recall from [Chapter 2](#how-programs-run): every call creates a **frame** holding its parameters, its local variables and the place to return to. Frames are stored on the **call stack**: a call pushes a frame, a return pops it, and only the top frame is running. Nothing special happens when a function calls itself: each call gets its own frame with its own `n`.' },
        { t: 'p', text: 'Tracing `fact(3)`:' },
        { t: 'list', ordered: true, items: [
          '`fact(3)` runs, reaches `3 * fact(2)`, and pauses. Stack: `fact(3)`.',
          '`fact(2)` runs, reaches `2 * fact(1)`, pauses. Stack: `fact(3)`, `fact(2)`.',
          '`fact(1)` pauses at `1 * fact(0)`. Stack: three frames.',
          '`fact(0)` hits the base case and returns 1. This is the **deepest point**: four frames were alive at once.',
          '`fact(1)` resumes: `1 * 1 = 1`, returns. `fact(2)` resumes: `2 * 1 = 2`, returns. `fact(3)` resumes: `3 * 2 = 6`, returns.',
        ] },
        { t: 'figure', diagram: { kind: 'stack', values: ['fact(3): 3 * ?', 'fact(2): 2 * ?', 'fact(1): 1 * ?', 'fact(0) → 1'] }, caption: 'The call stack at the deepest point of `fact(3)`. Each frame waits for the one above it. The calls go *down* (winding); the results come back *up* (unwinding) in reverse order.' },
        { t: 'p', text: 'Two consequences follow directly. **Work done before the recursive call happens on the way down; work after it happens on the way back up.** (The *trace* question in the assessment shows this.) And **the stack holds one frame per pending call**: `fact(n)` reaches depth $n + 1$, so it uses $O(n)$ space ([Chapter 8](#space-complexity)) even though it creates no lists.' },
        { t: 'callout', tone: 'warning', title: 'The recursion limit', blocks: [
          { t: 'p', text: 'CPython stops at about **1,000** nested calls (`sys.getrecursionlimit()`) and raises `RecursionError: maximum recursion depth exceeded`. So `fact(5000)` fails although $5000!$ is a perfectly good number. `sys.setrecursionlimit(10_000)` raises the limit, but frames really use memory and a very deep stack can crash the interpreter outright. **Rule of thumb:** recursion whose depth grows linearly with $n$ is fine for small inputs and wrong for large ones in Python; recursion whose depth is $O(log n)$ (halving) or bounded by a tree\'s height is fine.' },
        ] },
      ],
    },
    {
      id: 'designing', title: 'Designing recursive functions: trust the recursive call', label: 'essential',
      blocks: [
        { t: 'p', text: 'Tracing every call is how you *check* a recursive function on a small input. It is not how you *write* one: a recursive call on a list of a thousand items is not something to follow by hand. Instead, design with three questions:' },
        { t: 'list', ordered: true, items: [
          '**What is the smallest input, and its answer?** An empty list, $n = 0$, a single character. This is the base case.',
          '**How do I make the input smaller?** Drop the first element, drop a digit, take the inside of a string, halve a range.',
          '**If someone handed me the answer for the smaller input, how would I build the answer for this input?** This is the recursive case.',
        ] },
        { t: 'p', text: 'The third question contains the key idea, sometimes called the **recursive leap of faith**: when you write the recursive call, **assume it returns the correct answer for the smaller input**, and only check that you combine it correctly. This is not faith at all; it is the induction hypothesis, and the next section shows why it is legitimate.' },
        { t: 'p', text: 'Example: the number of digits of a non-negative integer.' },
        { t: 'list', items: [
          '**Smallest:** a one-digit number ($n < 10$) has 1 digit.',
          '**Smaller:** `n // 10` drops the last digit (`4071 // 10 = 407`).',
          '**Combine:** if `count_digits(n // 10)` correctly returns the digits of `407`, which is 3, then `4071` has one more: `1 + count_digits(n // 10)`.',
        ] },
        { t: 'code', call: 'count_digits(4096)', code: `def count_digits(n):
    """Number of decimal digits of an integer n >= 0."""
    if n < 10:
        return 1
    return 1 + count_digits(n // 10)` },
        { t: 'p', text: 'Notice what was *not* needed: following the calls down to the single-digit number. If the base case is right and each step is right, the whole is right.' },
        { t: 'callout', tone: 'tip', title: 'Pass indices, not slices', blocks: [
          { t: 'p', text: 'For lists and strings, "make it smaller" is tempting to write as `a[1:]`. Each slice copies, so a recursion of depth $n$ that slices costs $O(n²)$ time and space ([Chapter 8](#space-complexity)). Pass the original sequence plus an index (or `lo` and `hi`) instead, usually through a helper function or a default parameter: `def total(a, i=0)`.' },
        ] },
      ],
    },
    {
      id: 'proving', title: 'Why it works: strong induction and termination', label: 'essential',
      blocks: [
        { t: 'p', text: 'A recursive function is proved correct by **strong induction** on the size of the input ([Chapter 5](#correctness-and-invariants)). Strong induction proves $P(n)$ for all $n ≥ n₀$ by showing: the base cases hold, and *if $P$ holds for every size smaller than $n$, then it holds for $n$*. That second step is precisely the leap of faith: while proving the call on size $n$ correct, you may assume every call on a smaller size is correct.' },
        { t: 'callout', tone: 'proof', title: 'fact(n) returns n! for every integer n ≥ 0', blocks: [
          { t: 'p', text: '**Claim** $P(n)$: `fact(n)` returns $n!$.' },
          { t: 'p', text: '**Base case**, $n = 0$: the `if` branch returns 1, and $0! = 1$. ✓' },
          { t: 'p', text: '**Inductive step.** Let $n ≥ 1$ and assume $P(m)$ for every $0 ≤ m < n$. `fact(n)` returns `n * fact(n - 1)`. Since $0 ≤ n − 1 < n$, the hypothesis says `fact(n - 1)` returns $(n − 1)!$. So `fact(n)` returns $n × (n − 1)! = n!$. ✓' },
          { t: 'p', text: 'By strong induction, $P(n)$ holds for all $n ≥ 0$. ∎' },
        ] },
        { t: 'p', text: '**Termination** is a separate obligation, and the induction above quietly relies on it: it is proved with a **variant**, a non-negative integer measure of the input that strictly decreases on every recursive call. For `fact` the variant is $n$ itself: it starts at some value $≥ 0$ and drops by 1 per call, so after at most $n$ calls it reaches the base case. A non-negative integer cannot decrease forever. For `count_digits` the variant is the number of digits; for a function on `a[lo..hi]` it is the length $hi − lo + 1$.' },
        { t: 'callout', tone: 'counterexample', title: 'A decreasing argument is not enough', blocks: [
          { t: 'p', text: '`def half_count(n): return 0 if n == 0 else 1 + half_count(n / 2)` has an argument that strictly decreases, yet it never terminates for $n = 1$: `1, 0.5, 0.25, …` approaches 0 but never equals it (until the float underflows, after about 1,075 calls, long past the recursion limit). The variant must be a **non-negative integer**, or more generally take values in a set with no infinite decreasing chain. Using `n // 2` fixes it.' },
        ] },
        { t: 'p', text: 'In short: **base case correct + each step correct assuming smaller calls are correct + a decreasing non-negative integer variant = a correct, terminating recursive function.** This is the template for every correctness argument about recursion in this course, from [Merge Sort](#merge-sort) to tree algorithms.' },
      ],
    },
    {
      id: 'shapes', title: 'Shapes of recursion', label: 'essential',
      blocks: [
        { t: 'p', text: 'Recursive functions differ in **how many** recursive calls each call makes and **how much smaller** each one is. Those two facts determine the cost, which the [next chapter](#analyzing-recursion) turns into formulas.' },
        { t: 'table', head: ['Shape', 'Calls per call, and size', 'Example', 'Depth', 'Total calls'], rows: [
          ['**Linear**', 'one call on $n − 1$', '`fact`, sum of `a[i:]`', '$n$', '$n$'],
          ['**Two-ended**', 'one call on $n − 2$ (both ends removed)', 'palindrome check on `s[lo..hi]`', '$n/2$', '$n/2$'],
          ['**Halving**', 'one call on $n/2$', 'fast power, binary search', '$log₂ n$', '$log₂ n$'],
          ['**Divide and conquer**', 'two calls on $n/2$', 'maximum by halves, merge sort', '$log₂ n$', 'about $2n$'],
          ['**Branching** (tree)', 'two calls on $n − 1$ and $n − 2$', 'naive Fibonacci', '$n$', 'exponential'],
          ['**Mutual**', '`f` calls `g`, `g` calls `f`', '`is_even` / `is_odd`, parsers', 'varies', 'varies'],
        ], caption: 'Depth sets the stack space; total calls set (roughly) the time.' },
        { t: 'p', text: 'The branching row is the dangerous one. `fib(n) = fib(n - 1) + fib(n - 2)` looks as simple as `fact`, but each call makes two more, and the same subproblems are recomputed again and again: `fib(5)` computes `fib(3)` twice and `fib(2)` three times. The number of calls is $2F(n + 1) − 1$ (proved in the worked examples), which grows like $1.618ⁿ$: `fib(30)` makes about 2.7 million calls, `fib(50)` about 40 billion. Yet the **depth** is only $n$, because the calls are made one at a time: the stack holds one path from the top call down, never the whole tree.' },
        { t: 'figure', diagram: { kind: 'tree', root: 'a', highlight: ['c', 'e2'], nodes: [
          { id: 'a', label: 'f5', children: ['b', 'c'] },
          { id: 'b', label: 'f4', children: ['e2', 'd'] }, { id: 'c', label: 'f3', children: ['f', 'g'] },
          { id: 'e2', label: 'f3', children: ['h', 'i'] }, { id: 'd', label: 'f2', children: ['j', 'k'] },
          { id: 'f', label: 'f2', children: ['l', 'm'] }, { id: 'g', label: 'f1' },
          { id: 'h', label: 'f2', children: ['n', 'o'] }, { id: 'i', label: 'f1' },
          { id: 'j', label: 'f1' }, { id: 'k', label: 'f0' }, { id: 'l', label: 'f1' }, { id: 'm', label: 'f0' },
          { id: 'n', label: 'f1' }, { id: 'o', label: 'f0' },
        ] }, caption: 'The calls made by naive `fib(5)` (`f3` means `fib(3)`): 15 calls. The two highlighted `f3` subtrees are identical work done twice. Depth is 5; the number of calls roughly multiplies by 1.6 with each increase of $n$.' },
        { t: 'p', text: '**Mutual recursion** is two or more functions that call each other. It follows the same rules; the variant must decrease across the cycle. A toy example: `is_even(n)` returns `True` if $n = 0$ and otherwise `is_odd(n - 1)`; `is_odd(n)` returns `False` if $n = 0$ and otherwise `is_even(n - 1)`. Real uses are parsers, where "expression" is defined in terms of "term", which is defined in terms of "expression" in parentheses.' },
      ],
    },
    {
      id: 'recursive-data', title: 'Recursion on recursive data', label: 'essential',
      blocks: [
        { t: 'p', text: 'Some data is defined in terms of itself. A **nested list** is a list whose elements are numbers or nested lists. A folder contains files and folders. A [tree](#trees) is a node with subtrees. For such data, recursion is not a trick: the shape of the function follows the shape of the data. The base case is the simplest element; the recursive case handles each part that has the same type as the whole.' },
        { t: 'code', code: `def nested_sum(x):
    """Sum of all numbers in x, a number or an arbitrarily nested list."""
    if not isinstance(x, list):        # base case: a plain number
        return x
    return sum(nested_sum(item) for item in x)

print(nested_sum([1, [2, [3, 4]], [], 5]))   # 15` },
        { t: 'p', text: 'Writing this with loops alone is awkward because you do not know in advance how deep the nesting goes: you would need one loop per level. Recursion handles any depth with one function. **Correctness** is by induction on the nesting structure: a number is handled by the base case, and a list is correct if every element is (each element is a smaller structure). **Cost:** every number and every list is visited once, so the time is linear in the total number of items and lists; the stack depth is the nesting depth.' },
      ],
    },
    {
      id: 'vs-iteration', title: 'Recursion versus iteration', label: 'essential',
      blocks: [
        { t: 'p', text: 'Every recursive function can be rewritten with a loop, and every loop with recursion. The question is which is clearer and which is safe.' },
        { t: 'list', items: [
          '**Linear recursion that only accumulates** (sum of a list, factorial, counting down) is clearer as a loop, and the loop has no depth limit. In Python, write these as loops.',
          '**Recursion on recursive data or with branching** (nested lists, trees, subsets, divide and conquer) is usually much clearer recursively. Its depth is the nesting depth or the tree height, often small.',
          '**When the depth can be large** (a deeply nested input, a long path in a graph), convert to an **explicit stack**: keep the pending work in a list, push instead of calling, pop instead of returning. This is exactly what the call stack was doing, now under your control and limited only by memory.',
        ] },
        { t: 'table', head: ['', 'Recursion', 'Loop / explicit stack'], rows: [
          ['Clarity for self-similar problems', 'high: mirrors the definition', 'lower: the bookkeeping is visible'],
          ['Space', '$O(depth)$ frames', '$O(1)$ for a loop; $O(depth)$ for an explicit stack'],
          ['Depth limit in Python', 'about 1,000 by default', 'none (memory only)'],
          ['Speed in CPython', 'a call costs more than a loop iteration', 'faster by a constant factor'],
        ], caption: 'Same order of growth either way; the differences are constant factors and the depth limit.' },
        { t: 'note', text: 'Some languages turn a **tail call** (a recursive call that is the very last action, with nothing left to do after it) into a jump, so tail recursion uses $O(1)$ stack. Python deliberately does not; see the advanced section. In Python, tail recursion is no safer than any other recursion.' },
      ],
    },
    {
      id: 'memoization', title: 'Memoization: remembering answers', label: 'advanced',
      blocks: [
        { t: 'p', text: 'Naive `fib` is slow only because it solves the same subproblems over and over. **Memoization** stores each answer the first time it is computed and looks it up afterwards. `fib(n)` has only $n + 1$ distinct subproblems, `fib(0)` to `fib(n)`, so with a memo each is computed once: $O(n)$ calls instead of about $1.618ⁿ$.' },
        { t: 'code', code: `from functools import cache

@cache                      # remembers fib(k) for every k it has seen
def fib(n):
    if n < 2:
        return n
    return fib(n - 1) + fib(n - 2)

print(fib(90))              # 2880067194370816120, instantly` },
        { t: 'p', text: '`functools.cache` (Python 3.9+; `lru_cache(maxsize=None)` before that) wraps the function with a dict from arguments to results, so arguments must be hashable. This one decorator is the first step of dynamic programming, the subject of Part V: [What Dynamic Programming Is](#dp-foundations) and [Memoization and Tabulation](#memoization-and-tabulation) build on exactly this observation. The depth is still $n$, so `fib(5000)` with `@cache` still raises `RecursionError` unless smaller values are computed first.' },
      ],
    },
    {
      id: 'tail-calls', title: 'Why Python has no tail-call optimization', label: 'advanced',
      blocks: [
        { t: 'p', text: 'A function is **tail recursive** if the recursive call is its final action: `def total(a, i=0, acc=0): return acc if i == len(a) else total(a, i + 1, acc + a[i])`. Nothing remains to be done in the caller after the call, so its frame is not really needed, and languages such as Scheme are required to reuse it (**tail-call optimization**, TCO), giving $O(1)$ stack.' },
        { t: 'p', text: 'CPython does not do this, by design. Guido van Rossum\'s reasons (2009): reused frames would disappear from tracebacks, making errors harder to debug; and once programmers relied on it, code would break on Python implementations without it. The practical conclusion is the one already given: in Python, a tail-recursive function has the same $O(depth)$ stack as any other, and the idiomatic fix is to write the loop, which a tail-recursive function always translates into directly (the accumulator parameters become loop variables).' },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { diagram: { kind: 'stack', values: ['fact(4): 4 * ?', 'fact(3): 3 * ?', 'fact(2): 2 * ?', 'fact(1): 1 * ?', 'fact(0) → 1'] }, caption: 'The stack at the deepest point of `fact(4)`: five frames, each paused at its multiplication, waiting for the frame above. Unwinding then returns 1, 1, 2, 6, 24.' },
    { diagram: { kind: 'tree', root: 'a', nodes: [
      { id: 'a', label: 'h3', children: ['b', 'c'] },
      { id: 'b', label: 'h2', children: ['d', 'e'] }, { id: 'c', label: 'h2', children: ['f', 'g'] },
      { id: 'd', label: 'h1' }, { id: 'e', label: 'h1' }, { id: 'f', label: 'h1' }, { id: 'g', label: 'h1' },
    ] }, caption: 'The calls of `hanoi(3)` (Tower of Hanoi, worked example 4). Each call on $n$ disks makes two calls on $n − 1$ and one move of its own: $1 + 2 + 4 = 7 = 2³ − 1$ moves. Depth 3, but $2ⁿ − 1$ calls.' },
    { diagram: { kind: 'stack', values: ['power(2, 13)', 'power(2, 6)', 'power(2, 3)', 'power(2, 1)', 'power(2, 0) → 1'] }, caption: 'Fast power halves the exponent: 13 → 6 → 3 → 1 → 0. Five frames for $n = 13$; for $n = 10⁹$ only 31. Halving recursion is always shallow.' },
  ],

  // F — code
  code: [
    {
      id: 'traced-fact', title: 'Watching the stack: a traced factorial',
      code: `def fact(n, depth=0):
    indent = "    " * depth
    print(f"{indent}fact({n}) called")
    if n == 0:
        print(f"{indent}fact(0) returns 1")
        return 1
    result = n * fact(n - 1, depth + 1)
    print(f"{indent}fact({n}) returns {result}")
    return result

print(fact(3))
# fact(3) called
#     fact(2) called
#         fact(1) called
#             fact(0) called
#             fact(0) returns 1
#         fact(1) returns 1
#     fact(2) returns 2
# fact(3) returns 6
# 6`,
      walkthrough: [
        { lines: [1, 3], text: '`depth` is only for display: it counts how many frames are below this one, and the indentation makes the nesting visible. Each call has its *own* `n`, `depth` and `indent`: they live in its frame.' },
        { lines: [4, 6], text: 'The base case answers directly and starts the unwinding. This is the deepest point: four frames are on the stack.' },
        { lines: [7, 9], text: 'Line 7 is where a frame pauses. Its `print` on line 8 runs only after the inner call has returned, which is why the "returns" lines appear in reverse order of the "called" lines.' },
        { lines: [11, 20], text: 'The output is the stack made visible: calls go in (indent grows), returns come out (indent shrinks), last called is first to return.' },
      ],
      tests: [
        { input: 'fact(0)', expected: '1' },
        { input: 'fact(5)', expected: '120' },
      ],
    },
    {
      id: 'three-shrinks', title: 'Three ways to shrink a problem',
      code: `def count_digits(n):
    """Digits of n >= 0. Shrink: drop the last digit."""
    if n < 10:
        return 1
    return 1 + count_digits(n // 10)

def is_palindrome(s, lo=0, hi=None):
    """Does s[lo..hi] read the same both ways? Shrink: drop both ends."""
    if hi is None:
        hi = len(s) - 1
    if lo >= hi:                       # 0 or 1 characters left
        return True
    if s[lo] != s[hi]:
        return False
    return is_palindrome(s, lo + 1, hi - 1)

def max_halves(a, lo=0, hi=None):
    """Largest element of non-empty a[lo..hi]. Shrink: split in two."""
    if hi is None:
        hi = len(a) - 1
    if lo == hi:                       # one element
        return a[lo]
    mid = (lo + hi) // 2
    left = max_halves(a, lo, mid)
    right = max_halves(a, mid + 1, hi)
    return left if left >= right else right

print(count_digits(4071), is_palindrome("racecar"), max_halves([3, 9, 2, 7]))
# 4 True 9`,
      walkthrough: [
        { lines: [1, 5], text: '**Drop a digit.** Variant: the number of digits, which falls by 1 per call. Depth = number of digits, about $log₁₀ n$: tiny.' },
        { lines: [7, 15], text: '**Drop both ends.** The indices `lo` and `hi` describe the current piece; nothing is copied. Two base cases: an empty or one-character piece is a palindrome (`lo >= hi`), and mismatched ends mean it is not. Variant: $hi − lo$, which falls by 2. Depth about $n/2$, so very long strings hit the recursion limit; the loop version in [Chapter 8](#space-complexity) does not.' },
        { lines: [9, 10], text: 'A default of `None` and a check inside is the standard way to give a recursive helper a default that depends on another argument. (A default like `hi=len(s) - 1` is impossible: defaults are evaluated once, when the function is defined, and `s` does not exist then.)' },
        { lines: [17, 26], text: '**Split in two.** The piece `a[lo..hi]` is split at `mid` into `a[lo..mid]` and `a[mid+1..hi]`, both non-empty and strictly smaller when $lo < hi$. Each half\'s maximum is trusted; the larger of the two is the answer. Depth $⌈log₂ n⌉ + 1$; total calls $2n − 1$ (every call either is a leaf, one per element, or splits). This is the shape of [Divide and Conquer](#divide-and-conquer).' },
      ],
      tests: [
        { input: 'count_digits(0)', expected: '1' },
        { input: 'count_digits(4071)', expected: '4' },
        { input: 'is_palindrome("racecar")', expected: 'True' },
        { input: 'is_palindrome("ab")', expected: 'False' },
        { input: 'is_palindrome("")', expected: 'True' },
        { input: 'max_halves([3, 9, 2, 7])', expected: '9' },
        { input: 'max_halves([-5])', expected: '-5' },
      ],
    },
    {
      id: 'nested', title: 'Recursion on nested lists',
      code: `def flatten(x):
    """All numbers in a nested list, left to right."""
    out = []
    for item in x:
        if isinstance(item, list):
            out.extend(flatten(item))   # trust: flatten(item) is correct
        else:
            out.append(item)
    return out

def depth(x):
    """Nesting depth: a plain number is 0, [] and [1, 2] are 1."""
    if not isinstance(x, list):
        return 0
    return 1 + max((depth(item) for item in x), default=0)

data = [1, [2, [3, 4]], [], 5]
print(flatten(data))   # [1, 2, 3, 4, 5]
print(depth(data))     # 3`,
      walkthrough: [
        { lines: [1, 9], text: 'The loop handles the *breadth* of one list; recursion handles the *depth*. A number goes straight to the output; a sublist is flattened by the same function, which we trust, and its numbers are added in order.' },
        { lines: [11, 15], text: 'A list is one level deeper than its deepest element. `max(..., default=0)` handles the empty list, which has depth 1 (one level of brackets, nothing inside). `depth(data)` is 3 because `[3, 4]` sits inside `[2, …]` inside `data`.' },
        { lines: [17, 19], text: 'Each number and each list is visited once. `extend` copies each sublist\'s result into the parent\'s, so a number nested $d$ levels deep is copied $d$ times: $O(N · d)$ for $N$ numbers in the worst case. Passing one shared `out` list down to a helper avoids the copies and makes it $O(N + L)$ for $L$ lists.' },
      ],
      tests: [
        { input: 'flatten([1, [2, [3, 4]], [], 5])', expected: '[1, 2, 3, 4, 5]' },
        { input: 'flatten([])', expected: '[]' },
        { input: 'flatten([[[[]]]])', expected: '[]' },
        { input: 'depth([1, [2, [3, 4]], [], 5])', expected: '3' },
        { input: 'depth([])', expected: '1' },
        { input: 'depth(7)', expected: '0' },
      ],
    },
    {
      id: 'fib-calls', title: 'Counting calls: naive versus memoized Fibonacci',
      code: `calls = 0

def fib(n):
    global calls
    calls += 1
    if n < 2:
        return n
    return fib(n - 1) + fib(n - 2)

def fib_memo(n, memo):
    global calls
    calls += 1
    if n in memo:
        return memo[n]
    if n < 2:
        result = n
    else:
        result = fib_memo(n - 1, memo) + fib_memo(n - 2, memo)
    memo[n] = result
    return result

for n in (10, 20, 25):
    calls = 0
    value = fib(n)
    naive = calls
    calls = 0
    fib_memo(n, {})
    print(n, value, "naive calls:", naive, "memo calls:", calls)
# 10 55 naive calls: 177 memo calls: 19
# 20 6765 naive calls: 21891 memo calls: 39
# 25 75025 naive calls: 242785 memo calls: 49`,
      walkthrough: [
        { lines: [1, 8], text: 'A global counter records every call. `global calls` is needed because the function assigns to `calls`; without it, Python would treat `calls` as a new local variable.' },
        { lines: [10, 20], text: 'The memoized version checks the dictionary first. Each $k$ from 0 to $n$ is computed once; every other call is a lookup that returns at once. The memo is passed explicitly: a default argument `memo={}` would be shared across *all* calls of the function forever, a classic Python trap (see the pitfalls).' },
        { lines: [22, 31], text: 'The naive count is $2F(n + 1) − 1$: for $n = 20$, $2 × 10,946 − 1 = 21,891$. Each step of 5 in $n$ multiplies it by about 11 ($1.618⁵ ≈ 11.1$). The memoized count is $2n − 1$: $n + 1$ calls that compute (one per $k$ from 0 to $n$), plus $n − 2$ calls that find $k = 1, …, n − 2$ already in the memo, which is exactly what the output shows.' },
      ],
      tests: [
        { input: 'fib(10)', expected: '55' },
        { input: 'fib_memo(50, {})', expected: '12586269025' },
        { input: 'fib(0)', expected: '0' },
      ],
    },
    {
      id: 'explicit-stack', title: 'From recursion to an explicit stack',
      code: `def flatten_recursive(x):
    out = []
    for item in x:
        if isinstance(item, list):
            out.extend(flatten_recursive(item))
        else:
            out.append(item)
    return out

def flatten_iterative(x):
    out = []
    stack = list(reversed(x))           # pending items; next one on top
    while stack:
        item = stack.pop()
        if isinstance(item, list):
            stack.extend(reversed(item))  # its items come next, in order
        else:
            out.append(item)
    return out

deep = [1]
for _ in range(5000):                   # 5000 levels of nesting
    deep = [deep]

print(flatten_iterative(deep))          # [1]
try:
    flatten_recursive(deep)
except RecursionError:
    print("recursive version: RecursionError")`,
      walkthrough: [
        { lines: [10, 12], text: 'The explicit stack holds the items still to be processed. Pushing a list\'s items **reversed** puts its first item on top, so items are popped in left-to-right order, exactly the order the recursive version visits them.' },
        { lines: [13, 19], text: 'Each pop is one step of the recursion: a number is output; a list is "called" by pushing its contents. The call stack used to remember "where was I in this list?"; now the remaining items on `stack` remember it.' },
        { lines: [21, 23], text: 'A list nested 5,000 levels deep. Inputs like this come from untrusted data (deeply nested JSON) or from long chains in a graph.' },
        { lines: [25, 29], text: 'The iterative version is limited only by memory. The recursive one needs 5,000 frames and stops at the default limit of about 1,000.' },
      ],
      tests: [
        { input: 'flatten_iterative([1, [2, [3, 4]], [], 5])', expected: '[1, 2, 3, 4, 5]' },
        { input: 'flatten_iterative([])', expected: '[]' },
        { input: 'flatten_recursive([[1], 2])', expected: '[1, 2]' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: '`fact(n)`, `count_digits` (linear recursion)', worst: '$O(n)$; $O(log n)$ for digits', space: '$O(n)$; $O(log n)$ stack', why: 'One call per unit of the variant, constant work each. Depth = number of calls. (For large $n$, the multiplications in `fact` themselves grow: the numbers get long.)' },
      { operation: '`is_palindrome(s, lo, hi)`', best: '$O(1)$ (first pair differs)', worst: '$O(n)$', space: '$O(n)$ stack worst', why: 'Up to $n/2$ calls, each $O(1)$ thanks to indices instead of slices.' },
      { operation: 'Same recursion passing slices `s[1:-1]`', worst: '$O(n²)$', space: '$O(n²)$', why: 'Each of the $n/2$ calls copies a slice of length up to $n$, and every waiting frame keeps its slice alive.' },
      { operation: '`max_halves(a)` (two calls on halves)', worst: '$O(n)$', space: '$O(log n)$ stack', why: '$2n − 1$ calls in total (each element is one leaf; each split adds one internal call). Depth $⌈log₂ n⌉ + 1$, since only one path is on the stack at a time.' },
      { operation: 'Fast power `power(x, n)`', worst: '$O(log n)$', space: '$O(log n)$ stack', why: 'The exponent halves each call: $⌊log₂ n⌋ + 2$ calls for $n ≥ 1$.' },
      { operation: 'Naive `fib(n)`', worst: '$Θ(φⁿ)$, $φ ≈ 1.618$', space: '$O(n)$ stack', why: 'Exactly $2F(n + 1) − 1$ calls, and $F(n + 1) ≈ φⁿ⁺¹/√5$. Depth only $n$: the stack holds one root-to-leaf path of the call tree.' },
      { operation: 'Memoized `fib(n)`', worst: '$O(n)$', space: '$O(n)$ memo + $O(n)$ stack', why: 'Each of the $n + 1$ subproblems is computed once; other calls are $O(1)$ lookups.' },
      { operation: '`hanoi(n)`', worst: '$Θ(2ⁿ)$', space: '$O(n)$ stack', why: '$2ⁿ − 1$ moves, and no algorithm can use fewer (worked example 4). Depth $n$.' },
      { operation: '`flatten` / `nested_sum` on $N$ numbers in $L$ lists, depth $d$', worst: '$O(N + L)$ (`nested_sum`); up to $O(N · d)$ for `flatten` with `extend`', space: '$O(d)$ stack', why: 'Every element is visited once; `extend` re-copies results at each level unless one output list is shared.' },
    ],
    notes: [
      { t: 'p', text: '**How to read these:** time ≈ (number of calls) × (work per call, excluding the recursive calls); stack space = (maximum depth) × (frame size). [Analyzing Recursion](#analyzing-recursion) turns this into recurrences such as $T(n) = 2T(n/2) + O(1)$ and solves them systematically.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Tracing fact(4) on the stack', level: 'beginner',
      problem: [
        { t: 'p', text: 'Trace `fact(4)` (the version in the deep dive): list the frames on the stack at the deepest point, then the value each call returns, in order.' },
      ],
      steps: [
        { text: '**Winding.** `fact(4)` evaluates `4 * fact(3)`: it must call `fact(3)` before it can multiply, so it pauses. `fact(3)` pauses at `3 * fact(2)`, `fact(2)` at `2 * fact(1)`, `fact(1)` at `1 * fact(0)`.' },
        { text: '**The deepest point.** `fact(0)` matches the base case. Five frames are alive, one for each $n$ from 4 down to 0.', state: { kind: 'stack', values: ['fact(4): 4 * ?', 'fact(3): 3 * ?', 'fact(2): 2 * ?', 'fact(1): 1 * ?', 'fact(0) → 1'] } },
        { text: '**Unwinding.** `fact(0)` returns 1 and its frame is popped. `fact(1)` resumes with `1 * 1` and returns 1.', state: { kind: 'stack', values: ['fact(4): 4 * ?', 'fact(3): 3 * ?', 'fact(2): 2 * 1'] } },
        { text: '`fact(2)` returns `2 * 1 = 2`; `fact(3)` returns `3 * 2 = 6`; `fact(4)` returns `4 * 6 = 24`. Return order: 1, 1, 2, 6, 24, the reverse of the call order.', state: { kind: 'stack', values: ['fact(4): 4 * 6 → 24'] } },
        { text: '**Cost.** 5 calls, each doing a comparison and at most one multiplication: $O(n)$ time. 5 frames at once: $O(n)$ space.' },
      ],
      takeaway: 'Calls stack up until a base case answers; then results flow back in reverse order. The deepest point decides the space.',
    },
    {
      title: 'Designing with three questions: counting occurrences', level: 'easy',
      problem: [
        { t: 'p', text: 'Write a recursive `count(a, x)` that returns how many times `x` occurs in the list `a`, without slicing. Then argue that it is correct.' },
      ],
      steps: [
        { text: '**Make it smaller.** Without slices, "the rest of the list" is described by an index: `count(a, x, i)` counts occurrences in `a[i:]`, the suffix starting at `i`. The original question is `count(a, x, 0)`.' },
        { text: '**Smallest input.** The empty suffix, `i == len(a)`, contains no occurrences: return 0.' },
        { text: '**Combine.** Trust that `count(a, x, i + 1)` correctly counts occurrences in `a[i+1:]`. Then `a[i:]` has those plus one more if `a[i] == x`: `(1 if a[i] == x else 0) + count(a, x, i + 1)`.' },
        { text: '`def count(a, x, i=0):` / `if i == len(a): return 0` / `return (1 if a[i] == x else 0) + count(a, x, i + 1)`.' },
        { text: '**Proof.** Induct on the suffix length $m = len(a) − i$. Base $m = 0$: returns 0, and an empty suffix has no occurrences. Step: for $m ≥ 1$, the hypothesis gives the count in `a[i+1:]` (length $m − 1$); adding the indicator of `a[i] == x` gives the count in `a[i:]`. **Variant:** $m$ falls by 1 each call, so it terminates. Cost: $O(n)$ time, $O(n)$ stack (so in practice `a.count(x)` or a loop for long lists).' },
      ],
      takeaway: 'Define the subproblem precisely ("occurrences in `a[i:]`"), and the base case, recursive case and proof all follow from that one sentence.',
    },
    {
      title: 'Fast power by halving', level: 'medium',
      problem: [
        { t: 'p', text: 'Compute $xⁿ$ for an integer $n ≥ 0$ using $O(log n)$ multiplications, and prove it correct.' },
      ],
      steps: [
        { text: '**Idea.** $x¹³$ by repeated multiplication takes 12 multiplications. But $x¹³ = x⁶ · x⁶ · x$, and $x⁶ = x³ · x³$, and $x³ = x¹ · x¹ · x$. If we compute $x^⌊n/2⌋$ once and square it, the exponent halves at every step.' },
        { text: '**Three questions.** Smallest: $n = 0$, answer 1. Smaller: $⌊n/2⌋$. Combine: let $h = x^⌊n/2⌋$ (trusted). If $n$ is even, $n = 2⌊n/2⌋$ and $xⁿ = h · h$. If $n$ is odd, $n = 2⌊n/2⌋ + 1$ and $xⁿ = h · h · x$.' },
        { text: '`def power(x, n):` / `if n == 0: return 1` / `h = power(x, n // 2)` / `return h * h if n % 2 == 0 else h * h * x`. Computing `h` **once** and reusing it is essential: writing `power(x, n // 2) * power(x, n // 2)` makes two calls per level and brings back $O(n)$ multiplications.' },
        { text: '**Trace** $n = 13$: calls on 13, 6, 3, 1, 0. Returns: 1; then $1 · 1 · x = x$; then $x · x · x = x³$; then $x³ · x³ = x⁶$; then $x⁶ · x⁶ · x = x¹³$. Five calls, at most 2 multiplications each.', state: { kind: 'stack', values: ['power(x, 13)', 'power(x, 6)', 'power(x, 3)', 'power(x, 1)', 'power(x, 0) → 1'] } },
        { text: '**Proof** by strong induction on $n$. Base $n = 0$: returns $1 = x⁰$. Step $n ≥ 1$: $⌊n/2⌋ < n$, so by hypothesis $h = x^⌊n/2⌋$; the two cases above give $xⁿ$. **Variant:** $n$ itself; $⌊n/2⌋ < n$ for $n ≥ 1$. **Cost:** the exponent halves, so there are $⌊log₂ n⌋ + 2$ calls for $n ≥ 1$ (31 for $n = 10⁹$), each with at most 2 multiplications: $O(log n)$ multiplications and $O(log n)$ stack.' },
      ],
      takeaway: 'Halving recursion is fast and shallow. Compute the half once; calling it twice silently turns $O(log n)$ into $O(n)$.',
    },
    {
      title: 'Tower of Hanoi: recursion, a count and an optimality proof', level: 'hard',
      problem: [
        { t: 'p', text: 'Three pegs A, B, C. Peg A holds $n$ disks of different sizes, largest at the bottom. Move them all to C, one disk at a time, never placing a larger disk on a smaller one. Write a recursive solution, count its moves, and prove that no solution uses fewer.' },
      ],
      steps: [
        { text: '**The key observation.** The largest disk must move from A to C at some point. At that moment it must be the only disk on A, and C must be empty (anything on C would be smaller and end up underneath it). So all $n − 1$ other disks must be on B.' },
        { text: '**The recursion.** That dictates the plan: move the top $n − 1$ disks from A to B (using C as the spare), move the largest from A to C, then move the $n − 1$ disks from B to C (using A as the spare). Moving $n − 1$ disks is the same problem, smaller. Base case: $n = 0$, do nothing.' },
        { text: '`def hanoi(n, src="A", dst="C", spare="B", moves=None):` / `if moves is None: moves = []` / `if n > 0:` / `hanoi(n - 1, src, spare, dst, moves)` / `moves.append((src, dst))` / `hanoi(n - 1, spare, dst, src, moves)` / `return moves`. For $n = 3$ it produces A→C, A→B, C→B, A→C, B→A, B→C, A→C: 7 moves. The recursive calls never violate the size rule because the $n − 1$ disks being moved are all smaller than everything below them.' },
        { text: '**Counting.** Let $M(n)$ be the number of moves made. $M(0) = 0$ and $M(n) = 2M(n − 1) + 1$. Claim: $M(n) = 2ⁿ − 1$. Base: $2⁰ − 1 = 0$ ✓. Step: $M(n) = 2(2ⁿ⁻¹ − 1) + 1 = 2ⁿ − 1$ ✓. So 3 disks take 7 moves, 10 take 1,023, and 64 take about $1.8 × 10¹⁹$.' },
        { text: '**Optimality.** Let $L(n)$ be the fewest moves of *any* valid solution. $L(0) = 0$. For $n ≥ 1$, by the key observation, before the largest disk first moves, the other $n − 1$ disks have been moved off it onto one peg: a complete $(n − 1)$-disk transfer, at least $L(n − 1)$ moves. The largest disk moves at least once. After its last move it sits on C, and the $n − 1$ disks, wherever they are, must still all be moved onto it: at least $L(n − 1)$ more. So $L(n) ≥ 2L(n − 1) + 1$, and by the same induction $L(n) ≥ 2ⁿ − 1$. The recursive solution achieves it, so it is **optimal**. ∎' },
      ],
      takeaway: 'Recursion often comes straight from asking "what must happen to the biggest piece?" The move count satisfies a recurrence, solved and proved by induction; the same reasoning gives a matching lower bound.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Missing or unreachable base case', blocks: [
      { t: 'p', text: '`def f(n): return n * f(n - 1)` never stops. Subtler: `if n == 1: return 1` with a call `f(0)`, or a recursion on `n - 2` with base case `n == 0` called on an odd `n`, skips the base case and runs to `RecursionError`. Make the base case cover **every** smallest input the recursion can reach: `if n <= 1`, `if lo >= hi`, `if not a`.' },
    ] },
    { kind: 'mistake', title: 'Forgetting to return the recursive result', blocks: [
      { t: 'p', text: '`def find(a, x, i=0): … else: find(a, x, i + 1)` computes the answer in the inner call and then throws it away: the outer call falls off the end and returns `None`. Every path through a value-returning recursive function must `return` something, usually the recursive call\'s result or something built from it.' },
    ] },
    { kind: 'mistake', title: 'A mutable default argument as accumulator', blocks: [
      { t: 'p', text: '`def collect(x, out=[]):` creates **one** list when the function is defined, shared by every call that does not pass `out`. The first top-level call works; the second starts with the first one\'s results still inside. Use `out=None` and `if out is None: out = []`, as `hanoi` does.' },
    ] },
    { kind: 'mistake', title: 'Recomputing the same call', blocks: [
      { t: 'p', text: '`power(x, n // 2) * power(x, n // 2)` is correct and $O(n)$; storing the half in a variable makes it $O(log n)$. More generally, if two branches solve the same subproblem, either compute it once or memoize. Naive Fibonacci is the extreme case: exponential instead of linear.' },
    ] },
    { kind: 'misconception', title: '"Recursion uses no memory if it builds no lists"', blocks: [
      { t: 'p', text: 'Every pending call keeps a frame. Depth $d$ means $O(d)$ space, and in Python, failure beyond about 1,000. State the stack space whenever you state the space of a recursive solution.' },
    ] },
    { kind: 'misconception', title: '"Exponentially many calls means exponential stack"', blocks: [
      { t: 'p', text: 'Naive `fib(n)` makes about $1.618ⁿ$ calls but only $n$ are ever on the stack at once: calls are made one at a time, and each returns before its sibling starts. Stack space is the **depth** of the call tree, not its size.' },
    ] },
    { kind: 'edge-case', title: 'Slices in the recursive call', blocks: [
      { t: 'p', text: '`f(a[1:])` and `f(s[1:-1])` copy on every call: $O(n²)$ time and space for a linear recursion. Pass indices. (For halving recursion, slicing costs $O(n)$ per level but levels shrink, so it is $O(n)$ extra rather than $O(n²)$, still wasteful for binary search, which becomes $O(n)$ instead of $O(log n)$.)' },
    ] },
    { kind: 'interview-pitfall', title: 'Recursion that is too deep for the input', blocks: [
      { t: 'p', text: 'An interviewer who sees `n ≤ 10⁵` and a linear-depth recursion will ask what happens. Have an answer: "In Python this exceeds the recursion limit; I would convert it to a loop or an explicit stack", or raise the limit knowingly for a tree known to be balanced. Mentioning it before being asked is a strong signal.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'divide-and-conquer', note: 'Split the input into halves, solve each recursively, combine: `max_halves` here; [Merge Sort](#merge-sort) and [Quick Sort](#quick-sort) later. Correctness is strong induction; cost is analyzed in the next chapter.' },
    { pattern: 'backtracking', note: 'Recursion that builds a candidate one choice at a time and undoes the choice on return: the *interview* problem (all subsets) is the template. [Backtracking](#backtracking) adds pruning.' },
    { pattern: 'tree-traversal', note: 'A tree is recursive data: "solve for the left subtree, solve for the right, combine at the node" is the shape of nearly every binary-tree question ([Tree Traversals](#tree-traversals)).' },
    { pattern: 'dfs', note: 'Depth-first search is recursion over a graph, with a visited set to stop cycles. Its stack depth can reach the number of vertices, so the explicit-stack conversion of this chapter matters there.' },
    { pattern: 'dp-1d', note: 'Memoizing a recursive function whose calls repeat (Fibonacci) is top-down dynamic programming. Naive recursion + "same subproblem twice" is the signal.' },
  ],

  // K — problems
  problems: [
    {
      id: 'recursion/sum-digits', title: 'Sum of digits', level: 'beginner', patterns: [],
      statement: [{ t: 'p', text: 'Write a recursive `sum_digits(n)` that returns the sum of the decimal digits of an integer $n ≥ 0$. Do not convert `n` to a string.' }],
      examples: [
        { input: 'n = 4071', output: '12', explanation: '$4 + 0 + 7 + 1$.' },
        { input: 'n = 0', output: '0' },
        { input: 'n = 9', output: '9' },
      ],
      constraints: ['$0 ≤ n ≤ 10¹⁸$'],
      hints: [
        'What is the last digit of `n`, using arithmetic? What number is left when it is removed?',
        '`n % 10` is the last digit; `n // 10` is the rest.',
        'Base case: a one-digit number is its own digit sum (this includes 0).',
      ],
      bruteForce: {
        idea: 'Convert to a string and add the digits (allowed here only for comparison).',
        code: `def sum_digits(n):
    return sum(int(c) for c in str(n))`,
        time: '$O(d)$ for $d$ digits (plus the conversion)', space: '$O(d)$ for the string',
      },
      optimized: {
        idea: 'Last digit plus the digit sum of the rest.',
        code: `def sum_digits(n):
    if n < 10:
        return n
    return n % 10 + sum_digits(n // 10)`,
        time: '$O(d)$, $d = ⌊log₁₀ n⌋ + 1$', space: '$O(d)$ stack',
      },
      whyItWorks: [
        { t: 'p', text: '**Base:** for $0 ≤ n < 10$, `n` is a single digit, and its digit sum is itself. **Step:** for $n ≥ 10$, write $n = 10q + r$ with $q = n // 10 ≥ 1$ and $r = n % 10$. The digits of $n$ are the digits of $q$ followed by $r$, so the digit sum is `sum_digits(q) + r`; by the induction hypothesis on the smaller $q$, the recursive call returns the digit sum of $q$. **Variant:** the number of digits, which drops by 1 per call. ∎' },
        { t: 'p', text: 'The depth is the number of digits, at most 19 for $n ≤ 10¹⁸$, so the recursion limit is no concern. Converting to a string is also $O(d)$; the arithmetic version is the one to know because the same `% 10` / `// 10` decomposition appears in many digit problems.' },
      ],
      tests: [
        { input: 'sum_digits(4071)', expected: '12' },
        { input: 'sum_digits(0)', expected: '0' },
        { input: 'sum_digits(9)', expected: '9' },
        { input: 'sum_digits(10**18)', expected: '1' },
      ],
    },
    {
      id: 'recursion/reverse-in-place', title: 'Reverse a list recursively, in place', level: 'easy', patterns: ['two-pointers'],
      statement: [{ t: 'p', text: 'Write a recursive `reverse(a)` that reverses the list `a` **in place** and returns it. Do not slice and do not build a new list.' }],
      examples: [
        { input: 'a = [1, 2, 3, 4, 5]', output: '[5, 4, 3, 2, 1]' },
        { input: 'a = []', output: '[]' },
        { input: 'a = [7, 8]', output: '[8, 7]' },
      ],
      constraints: ['$0 ≤ n ≤ 900$ (below the recursion limit)'],
      hints: [
        'The tempting version is `reverse(a[1:]) + [a[0]]`. What does each call copy?',
        'Describe the piece still to be reversed by two indices, `lo` and `hi`.',
        'Swap `a[lo]` and `a[hi]`, then reverse the inside `a[lo+1..hi-1]`. Stop when `lo >= hi`.',
      ],
      bruteForce: {
        idea: 'Reverse the tail recursively, then append the head (builds new lists).',
        code: `def reverse(a):
    if len(a) <= 1:
        return a[:]
    return reverse(a[1:]) + [a[0]]`,
        time: '$O(n²)$', space: '$O(n²)$ (slices kept by waiting frames)',
      },
      optimized: {
        idea: 'Swap the two ends, recurse on the inside, with indices.',
        code: `def reverse(a, lo=0, hi=None):
    if hi is None:
        hi = len(a) - 1
    if lo >= hi:
        return a
    a[lo], a[hi] = a[hi], a[lo]
    return reverse(a, lo + 1, hi - 1)`,
        time: '$O(n)$', space: '$O(n)$ stack',
      },
      whyItWorks: [
        { t: 'p', text: '**Claim:** `reverse(a, lo, hi)` reverses the piece `a[lo..hi]` in place and leaves the rest of `a` unchanged. **Base:** if `lo >= hi` the piece has 0 or 1 elements and is its own reverse. **Step:** the reverse of $x₀ x₁ … x_k$ is $x_k$ followed by the reverse of $x₁ … x_{k−1}$ followed by $x₀$. The swap puts $x_k$ and $x₀$ at the two ends; the recursive call, trusted, reverses the inside. **Variant:** $hi − lo$, which drops by 2. ∎' },
        { t: 'p', text: '$n/2$ calls, each one swap: $O(n)$ time. The stack holds up to $n/2$ frames, which is why the constraint keeps $n$ small; the loop version from [Chapter 8](#space-complexity) does the same swaps in $O(1)$ space. The brute force does not even modify `a` in place: it returns a new list, and each of its slices costs $O(n)$.' },
      ],
      tests: [
        { input: 'reverse([1, 2, 3, 4, 5])', expected: '[5, 4, 3, 2, 1]' },
        { input: 'reverse([])', expected: '[]' },
        { input: 'reverse([7, 8])', expected: '[8, 7]' },
        { input: 'reverse([1])', expected: '[1]' },
      ],
    },
    {
      id: 'recursion/pow', title: 'Power with negative exponents', level: 'medium', patterns: ['divide-and-conquer'],
      statement: [{ t: 'p', text: 'Implement `my_pow(x, n)` returning $xⁿ$ as a float for a float `x` and any integer `n` (possibly negative). Use $O(log |n|)$ multiplications; do not use `**` or `pow`.' }],
      examples: [
        { input: 'x = 2.0, n = 10', output: '1024.0' },
        { input: 'x = 2.0, n = -2', output: '0.25', explanation: '$2⁻² = 1/2² = 1/4$.' },
        { input: 'x = 0.5, n = 0', output: '1.0' },
      ],
      constraints: ['$−2³¹ ≤ n ≤ 2³¹ − 1$', '$x ≠ 0$ when $n < 0$'],
      hints: [
        'Multiplying $x$ by itself $|n|$ times is correct. How many multiplications for $n = 2³¹ − 1$, and how deep would a recursive version go?',
        'Negative exponents: $xⁿ = (1/x)^(−n)$. Handle the sign once, then solve for a non-negative exponent.',
        'Halve the exponent: compute $h = x^⌊n/2⌋$ once, then return $h · h$ or $h · h · x$.',
      ],
      bruteForce: {
        idea: 'Multiply |n| times, then invert for negative n.',
        code: `def my_pow(x, n):
    result = 1.0
    for _ in range(abs(n)):
        result *= x
    return result if n >= 0 else 1.0 / result`,
        time: '$O(|n|)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'Fast power by halving, after moving the sign into the base.',
        code: `def my_pow(x, n):
    if n < 0:
        x, n = 1.0 / x, -n
    def power(n):
        if n == 0:
            return 1.0
        h = power(n // 2)
        return h * h if n % 2 == 0 else h * h * x
    return power(n)`,
        time: '$O(log |n|)$', space: '$O(log |n|)$ stack',
      },
      whyItWorks: [
        { t: 'p', text: '**Sign:** for $n < 0$, $xⁿ = 1/x^(−n) = (1/x)^(−n)$, so replacing $(x, n)$ with $(1/x, −n)$ keeps the answer and makes the exponent positive. **Power:** the proof of worked example 3 applies unchanged: base $n = 0$ gives 1; for $n ≥ 1$, $h = x^⌊n/2⌋$ by the hypothesis, and $h · h$ or $h · h · x$ equals $xⁿ$ by parity. ∎' },
        { t: 'p', text: '**Cost:** at most $⌊log₂ |n|⌋ + 2 ≤ 33$ calls for $|n| ≤ 2³¹$, each with at most 2 multiplications. The brute force needs up to about 2 billion multiplications, minutes in Python, and a recursive version of it would need 2 billion frames. **Floating point:** both versions round after each multiplication, and they multiply in different orders, so for non-representable values like `x = 2.1` their last digits can differ slightly; the tests use values that are exact in binary. In Python, $−n$ never overflows; in languages with 32-bit ints, negating $−2³¹$ does, a classic trap in this problem.' },
      ],
      tests: [
        { input: 'my_pow(2.0, 10)', expected: '1024.0' },
        { input: 'my_pow(2.0, -2)', expected: '0.25' },
        { input: 'my_pow(0.5, 0)', expected: '1.0' },
        { input: 'my_pow(-2.0, 3)', expected: '-8.0' },
        { input: 'my_pow(0.5, 3)', expected: '0.125' },
      ],
    },
    {
      id: 'recursion/decode-string', title: 'Decode a nested string', level: 'hard', patterns: ['stack'],
      statement: [
        { t: 'p', text: 'An encoded string uses the rule `k[text]`, meaning `text` repeated `k` times, where `k` is a positive integer and `text` may itself contain encoded parts. Letters outside brackets stand for themselves. Return the decoded string.' },
      ],
      examples: [
        { input: 's = "3[a]2[bc]"', output: '"aaabcbc"' },
        { input: 's = "3[a2[c]]"', output: '"accaccacc"', explanation: '`2[c]` is `cc`, so `a2[c]` is `acc`, repeated 3 times.' },
        { input: 's = "2[abc]3[cd]ef"', output: '"abcabccdcdcdef"' },
      ],
      constraints: ['$1 ≤ len(s) ≤ 30$', '`s` is valid: brackets match, every `[` follows a number, letters are lowercase.', 'The decoded string has at most $10⁵$ characters.'],
      hints: [
        'The inside of a bracket is itself an encoded string. Which function decodes an encoded string?',
        'Write a helper `parse(i)` that decodes from position `i` until it reaches a `]` or the end, and returns both the decoded text and the position where it stopped.',
        'In the helper: accumulate digits into a number; on `[`, call `parse` for the inside, repeat its result `k` times, and continue after the matching `]`; on a letter, append it.',
      ],
      bruteForce: {
        idea: 'Repeatedly expand the innermost brackets with a regular expression until none remain.',
        code: `import re

def decode(s):
    innermost = re.compile(r"(\\d+)\\[([a-z]*)\\]")
    while "[" in s:
        s = innermost.sub(lambda m: int(m.group(1)) * m.group(2), s)
    return s`,
        time: '$O(d · S)$ for nesting depth $d$ and output length $S$', space: '$O(S)$',
      },
      optimized: {
        idea: 'Recursive descent: decode the inside of each bracket with the same function.',
        code: `def decode(s):
    def parse(i):
        """Decode s from index i up to a ']' or the end.
        Returns (decoded text, index just past the ']')."""
        parts = []
        k = 0
        while i < len(s) and s[i] != "]":
            c = s[i]
            if c.isdigit():
                k = k * 10 + int(c)
                i += 1
            elif c == "[":
                inner, i = parse(i + 1)     # i is now past the matching ']'
                parts.append(inner * k)
                k = 0
            else:
                parts.append(c)
                i += 1
        return "".join(parts), i + 1
    return parse(0)[0]`,
        time: '$O(n + d · S)$ worst case, usually about $O(n + S)$', space: '$O(d)$ stack + $O(S)$ output',
      },
      whyItWorks: [
        { t: 'p', text: '**Claim:** if `s[i:]` begins with a valid encoded string followed by `]` or the end of `s`, then `parse(i)` returns its decoding and the index just past that `]`. **Induction on the nesting depth** of the part being parsed. Letters are copied as they are; digits build `k` (multi-digit counts like `12[a]` work because `k = k * 10 + digit`). On `[`, the inside is an encoded string of smaller depth followed by its matching `]`, so by the hypothesis `parse(i + 1)` returns its decoding and the position just past that `]`; repeating it `k` times is the rule. The loop stops at the `]` that closes the current level (or the end), and returns past it. **Termination:** `i` increases on every step. ∎' },
        { t: 'p', text: '**Cost:** each input character is read once: $O(n)$. Output characters are copied once by `inner * k` and once by each enclosing `join`, so a character inside $d$ brackets is copied about $d$ times: $O(d · S)$ in the worst case. **The regex version** is correct too (an innermost group `k[letters]` contains no brackets), but each pass rewrites the whole string and needs one pass per nesting level. This problem is usually also solved with an explicit stack of `(text so far, k)` pairs: the same algorithm with the call stack made visible.' },
      ],
      tests: [
        { input: 'decode("3[a]2[bc]")', expected: "'aaabcbc'" },
        { input: 'decode("3[a2[c]]")', expected: "'accaccacc'" },
        { input: 'decode("2[abc]3[cd]ef")', expected: "'abcabccdcdcdef'" },
        { input: 'decode("abc")', expected: "'abc'" },
        { input: 'decode("10[a]")', expected: "'aaaaaaaaaa'" },
      ],
    },
    {
      id: 'recursion/subsets', title: 'All subsets', level: 'interview', patterns: ['backtracking'],
      statement: [
        { t: 'p', text: 'Given a list `nums` of **distinct** integers, return all its subsets (the power set). Each subset lists its elements in the same order as `nums`; the subsets themselves may be returned in any order.' },
      ],
      examples: [
        { input: 'nums = [1, 2, 3]', output: '[[], [1], [2], [1, 2], [3], [1, 3], [2, 3], [1, 2, 3]] (any order)' },
        { input: 'nums = [0]', output: '[[], [0]]' },
        { input: 'nums = []', output: '[[]]' },
      ],
      constraints: ['$0 ≤ n ≤ 10$', 'Elements are distinct.'],
      hints: [
        'How many subsets are there? Each element is either in or out.',
        'Recursive view: the subsets of `nums[i:]` are the subsets of `nums[i+1:]`, each with and without `nums[i]`.',
        'Build one subset in a list `path` as you go. At index `i`, recurse once without `nums[i]`, then append it, recurse again, and pop it (undo the choice). At `i == n`, record a copy of `path`.',
      ],
      bruteForce: {
        idea: 'Count from 0 to 2ⁿ − 1 and read each number\'s bits as in/out choices.',
        code: `def subsets(nums):
    n = len(nums)
    out = []
    for mask in range(1 << n):
        out.append([nums[i] for i in range(n) if mask >> i & 1])
    return out`,
        time: '$O(n · 2ⁿ)$', space: '$O(n · 2ⁿ)$ output',
      },
      optimized: {
        idea: 'Recursion with one decision per element (exclude, then include), undoing each choice.',
        code: `def subsets(nums):
    out = []
    path = []
    def choose(i):
        if i == len(nums):
            out.append(path[:])          # record a copy
            return
        choose(i + 1)                    # without nums[i]
        path.append(nums[i])
        choose(i + 1)                    # with nums[i]
        path.pop()                       # undo the choice
    choose(0)
    return out`,
        time: '$O(n · 2ⁿ)$', space: '$O(n)$ besides the output',
      },
      whyItWorks: [
        { t: 'p', text: '**Claim:** if `path` holds a subset $P$ of `nums[:i]` when `choose(i)` is called, then it appends exactly the $2^(n−i)$ subsets $P ∪ Q$ for every subset $Q$ of `nums[i:]` (each once), and returns with `path` unchanged. **Induction on $n − i$.** Base $i = n$: the only $Q$ is empty, and one copy of $P$ is appended. Step: every $Q$ either excludes `nums[i]` (produced by the first call, with `path` still $P$) or includes it (produced by the second call, with `path` $= P + [nums[i]]$); by the hypothesis each call produces its half exactly once and restores `path`, and the final `pop` restores $P$. With $i = 0$ and $P$ empty, all $2ⁿ$ subsets are produced. ∎' },
        { t: 'p', text: '**Cost:** the output has $2ⁿ$ subsets of average length $n/2$, so any algorithm needs $Ω(n · 2ⁿ)$ just to write it; both versions match that. There are $2ⁿ⁺¹ − 1$ calls. **`path[:]` is essential**: appending `path` itself would store $2ⁿ$ references to *one* list, which is empty at the end. This append-recurse-pop shape is the template of [Backtracking](#backtracking); its depth is $n$, so the recursion limit never matters for inputs whose output fits in memory.' },
      ],
      tests: [
        { input: 'sorted(subsets([1, 2, 3]))', expected: '[[], [1], [1, 2], [1, 2, 3], [1, 3], [2], [2, 3], [3]]' },
        { input: 'sorted(subsets([0]))', expected: '[[], [0]]' },
        { input: 'subsets([])', expected: '[[]]' },
        { input: 'len(subsets(list(range(10))))', expected: '1024' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'mcq', id: 'kc-three-parts', prompt: [{ t: 'p', text: 'Which set of properties guarantees that a recursive function terminates?' }], options: [
        { text: 'A base case that is always reached, because every call is on an input closer to it by a non-negative integer measure.', correct: true, why: 'A non-negative integer variant that strictly decreases cannot decrease forever, so a base case is reached.' },
        { text: 'A base case somewhere in the function.', correct: false, why: 'Having one is not enough if the calls can skip it (`n - 2` on odd $n$ with base `n == 0`).' },
        { text: 'An argument that gets smaller on every call.', correct: false, why: 'Smaller is not enough: `n / 2` approaches 0 without reaching it. The measure must be a non-negative integer.' },
        { text: 'Fewer than 1,000 calls.', correct: false, why: 'That is Python\'s recursion limit, a safety net, not a property of the function.' },
      ] },
      { type: 'truefalse', id: 'kc-tco', prompt: [{ t: 'p', text: 'Python optimizes tail-recursive functions so that they use $O(1)$ stack space.' }], answer: false,
        why: 'CPython has no tail-call optimization, by design (it would remove frames from tracebacks). A tail-recursive function still uses one frame per call; write a loop instead.' },
      { type: 'short', id: 'kc-fact-frames', prompt: [{ t: 'p', text: 'How many frames of `fact` are on the stack at the deepest point of `fact(6)` (with base case `n == 0`)?' }], accept: ['7', 'seven'],
        why: 'One frame for each of $n = 6, 5, 4, 3, 2, 1, 0$: seven frames, $n + 1$ in general.' },
    ],
    mcqs: [
      { type: 'trace', id: 'trace-before-after', prompt: [{ t: 'p', text: 'What does this print?' }], code: `out = []
def f(n):
    if n == 0:
        return
    out.append(n)
    f(n - 1)
    out.append(n)

f(3)
print(out)`, answer: '[3, 2, 1, 1, 2, 3]',
        why: 'The first `append` runs on the way down (3, 2, 1); the second runs as each call resumes on the way back up, innermost first (1, 2, 3).' },
      { type: 'trace', id: 'trace-mutual', prompt: [{ t: 'p', text: 'What does this print?' }], code: `def is_even(n):
    return True if n == 0 else is_odd(n - 1)

def is_odd(n):
    return False if n == 0 else is_even(n - 1)

print(is_even(4), is_odd(4), is_even(7))`, answer: 'True False False',
        why: 'Each call passes $n − 1$ to the other function, flipping the question. `is_even(4)` → `is_odd(3)` → `is_even(2)` → `is_odd(1)` → `is_even(0)` = `True`. `is_odd(4)` ends at `is_odd(0)` = `False`. `is_even(7)` ends at `is_odd(0)` = `False`.' },
      { type: 'complexity', id: 'cx-fib', prompt: [{ t: 'p', text: 'What is the time complexity of this function?' }], code: `def fib(n):
    if n < 2:
        return n
    return fib(n - 1) + fib(n - 2)`, options: [
        { text: 'Exponential: $Θ(φⁿ)$ with $φ ≈ 1.618$', correct: true, why: 'It makes $2F(n + 1) − 1$ calls, and Fibonacci numbers grow like $φⁿ$.' },
        { text: '$O(n)$', correct: false, why: 'That is the depth (and the stack space), not the number of calls. Memoization would make the time $O(n)$.' },
        { text: '$O(n²)$', correct: false, why: 'The number of calls grows by a constant *factor* per step of $n$, which is exponential, faster than any polynomial.' },
        { text: '$O(2ⁿ)$ and also $Θ(2ⁿ)$', correct: false, why: '$O(2ⁿ)$ is a true upper bound, but not tight: $φⁿ/2ⁿ → 0$, so it is not $Θ(2ⁿ)$.' },
      ] },
      { type: 'complexity', id: 'cx-fib-space', prompt: [{ t: 'p', text: 'What is the stack space of the same naive `fib(n)`?' }], options: [
        { text: '$O(n)$', correct: true, why: 'Only one path of the call tree is on the stack at a time, and the longest path is `fib(n)`, `fib(n - 1)`, …, `fib(1)`: $n$ frames.' },
        { text: '$O(φⁿ)$', correct: false, why: 'That is the total number of calls, but calls are not all alive at once: each returns before its sibling starts.' },
        { text: '$O(log n)$', correct: false, why: 'The argument shrinks by 1 or 2, not by half.' },
        { text: '$O(1)$', correct: false, why: 'Every pending call holds a frame.' },
      ] },
      { type: 'complexity', id: 'cx-double-call', prompt: [{ t: 'p', text: 'How many multiplications does this make, as a function of $n$?' }], code: `def power(x, n):
    if n == 0:
        return 1
    if n % 2 == 0:
        return power(x, n // 2) * power(x, n // 2)
    return x * power(x, n - 1)`, options: [
        { text: '$Θ(n)$', correct: true, why: 'Two calls on $n/2$ double the work at each of $log₂ n$ levels: about $2^(log₂ n) = n$ calls. Computing the half once would give $Θ(log n)$.' },
        { text: '$Θ(log n)$', correct: false, why: 'That is the version that stores `power(x, n // 2)` in a variable and squares it.' },
        { text: '$Θ(n log n)$', correct: false, why: 'Each call does $O(1)$ multiplications; the number of calls is $Θ(n)$, not $n log n$.' },
        { text: '$Θ(n²)$', correct: false, why: 'The recursion tree has about $n$ nodes in total, each doing constant work.' },
      ] },
      { type: 'mcq', id: 'mcq-missing-return', prompt: [{ t: 'p', text: 'What does `find([4, 7, 9], 9)` return?' }, { t: 'code', run: false, code: `def find(a, x, i=0):
    if i == len(a):
        return -1
    if a[i] == x:
        return i
    find(a, x, i + 1)` }], options: [
        { text: '`None`', correct: true, why: 'The inner calls do find index 2, but the outer calls do not return the result: they fall off the end, which returns `None`. The last line must be `return find(a, x, i + 1)`.' },
        { text: '`2`', correct: false, why: 'Only the innermost call returns 2; its caller ignores it.' },
        { text: '`-1`', correct: false, why: '`-1` is returned only when the search reaches the end without a match, and even then the outer calls discard it.' },
        { text: 'It raises `RecursionError`.', correct: false, why: 'The recursion terminates: `i` increases toward `len(a)`.' },
      ] },
      { type: 'mcq', id: 'mcq-default-list', prompt: [{ t: 'p', text: 'Why does `collect` misbehave on its second top-level call?' }, { t: 'code', run: false, code: `def collect(x, out=[]):
    if isinstance(x, list):
        for item in x:
            collect(item, out)
    else:
        out.append(x)
    return out

print(collect([1, [2]]))   # [1, 2]
print(collect([3]))        # ?` }], options: [
        { text: 'The default list is created once and shared, so the second call prints `[1, 2, 3]`.', correct: true, why: 'Default values are evaluated when the function is defined. Use `out=None` and create a new list inside.' },
        { text: 'It raises `RecursionError`.', correct: false, why: 'The nesting is shallow; the problem is shared state, not depth.' },
        { text: 'It prints `[3]`; there is no problem.', correct: false, why: 'That would be true with `out=None` and `if out is None: out = []`.' },
        { text: 'It prints `[]` because `out` is reset.', correct: false, why: 'Nothing resets it; the same list object persists between calls.' },
      ] },
      { type: 'mcq', id: 'mcq-induction', prompt: [{ t: 'p', text: 'When proving a recursive function correct by strong induction, what may you assume in the inductive step for input size $n$?' }], options: [
        { text: 'That the function returns the correct answer for every input smaller than $n$ (in the measure used).', correct: true, why: 'That is the strong induction hypothesis, and it covers every recursive call because each is on a smaller input.' },
        { text: 'That the function returns the correct answer for input size $n$.', correct: false, why: 'That is what you are proving; assuming it is circular.' },
        { text: 'Only that it is correct for size $n − 1$.', correct: false, why: 'That is ordinary induction; it is not enough for calls on $n // 2$ or on several smaller sizes. Strong induction assumes all smaller sizes.' },
        { text: 'Nothing: each call must be traced by hand.', correct: false, why: 'Tracing checks examples; the hypothesis is what makes a proof possible for every $n$.' },
      ] },
      { type: 'mcq', id: 'mcq-explicit-stack', prompt: [{ t: 'p', text: 'Why convert a recursive DFS on a graph with $10⁶$ nodes into a loop with an explicit stack in Python?' }], options: [
        { text: 'The recursion depth can reach the number of nodes, far beyond the recursion limit; an explicit stack is limited only by memory.', correct: true, why: 'Same algorithm, same $O(V)$ stack memory, but no `RecursionError` and no interpreter crash.' },
        { text: 'The explicit stack makes the algorithm asymptotically faster.', correct: false, why: 'Both visit each node and edge once; the order of growth is the same.' },
        { text: 'The explicit stack uses $O(1)$ space.', correct: false, why: 'It holds the pending work, up to $O(V)$ items: the same order as the call stack.' },
        { text: 'Python cannot call a function recursively more than once per line.', correct: false, why: 'There is no such rule; the issue is the total depth.' },
      ] },
    ],
    conceptual: [
      { id: 'con-leap', question: 'Explain the "recursive leap of faith": what you assume when you write a recursive call, why the assumption is legitimate, and what you must still check.',
        modelAnswer: [{ t: 'p', text: 'When writing the recursive case, you assume the recursive call returns the correct answer for its smaller input, and you only check that you combine that answer correctly into the answer for the current input. This is legitimate because it is exactly the hypothesis of strong induction: if the base cases are correct, and each input\'s answer is correct whenever all smaller inputs\' answers are, then every input\'s answer is correct. What you must still check: that the base cases are right and cover every smallest input the recursion can reach; that every recursive call really is on a smaller input under some non-negative integer measure (the variant), which guarantees termination; and that the combination step is correct. For example, `count_digits(n)` trusts `count_digits(n // 10)` and adds 1; the base case is $n < 10$ and the variant is the number of digits.' }],
        rubric: ['States the assumption: recursive calls on smaller inputs are correct.', 'Connects it to strong induction.', 'Names the three checks: base cases, decreasing variant (termination), correct combination.', 'Gives a concrete example.'] },
      { id: 'con-calls-depth', question: 'Using naive Fibonacci, explain the difference between the number of calls a recursive function makes and its stack depth, and say which determines time and which determines space.',
        modelAnswer: [{ t: 'p', text: 'Each call to `fib(n)` with $n ≥ 2$ makes two calls, so the calls form a tree whose root is `fib(n)`. The number of calls is the size of that tree, $2F(n + 1) − 1$, which grows exponentially, about $1.618ⁿ$; since each call does constant work besides its recursive calls, this determines the time. But the calls run one at a time: `fib(n - 1)` finishes completely, and its frames are popped, before `fib(n - 2)` starts. So the frames alive at any moment form one path from the root, and the longest path, `fib(n)` down to `fib(1)`, has $n$ frames. The depth determines the stack space: $O(n)$. The general rule: time ≈ total calls × work per call; stack space = maximum depth × frame size.' }],
        rubric: ['Describes the call tree and its exponential size.', 'Explains that only one root-to-leaf path is on the stack at a time.', 'Gives depth $n$ and $O(n)$ space.', 'States the general rule for time and space.'] },
    ],
    codingExercises: [
      { id: 'ex-list-max',
        prompt: [{ t: 'p', text: 'Write a recursive `list_max(a, i=0)` that returns the largest element of the non-empty list `a`, without slicing and without calling `max`.' }],
        starterCode: `def list_max(a, i=0):
    pass`,
        solution: `def list_max(a, i=0):
    if i == len(a) - 1:              # last element: the suffix has one item
        return a[i]
    rest = list_max(a, i + 1)        # largest of a[i+1:]
    return a[i] if a[i] > rest else rest`,
        tests: [
          { input: 'list_max([3, 9, 2, 7])', expected: '9' },
          { input: 'list_max([5])', expected: '5' },
          { input: 'list_max([-4, -2, -8])', expected: '-2' },
          { input: 'list_max([1, 1, 1])', expected: '1' },
        ] },
      { id: 'ex-gcd',
        prompt: [{ t: 'p', text: 'Write a recursive `gcd(a, b)` for integers $a, b ≥ 0$, not both 0, using Euclid\'s rule: $gcd(a, 0) = a$, and $gcd(a, b) = gcd(b, a mod b)$ for $b > 0$. (What is the variant?)' }],
        starterCode: `def gcd(a, b):
    pass`,
        solution: `def gcd(a, b):
    if b == 0:
        return a
    return gcd(b, a % b)      # variant: b, since 0 <= a % b < b`,
        tests: [
          { input: 'gcd(48, 18)', expected: '6' },
          { input: 'gcd(7, 0)', expected: '7' },
          { input: 'gcd(0, 5)', expected: '5' },
          { input: 'gcd(17, 5)', expected: '1' },
          { input: 'gcd(10**18, 10**9)', expected: '1000000000' },
        ] },
    ],
    masteryChallenge: {
      id: 'recursion/kth-symbol', title: 'K-th symbol in a self-similar grammar', level: 'interview', patterns: [],
      statement: [
        { t: 'p', text: 'Row 1 is the string `"0"`. Each next row is built from the previous one by replacing every `0` with `01` and every `1` with `10`. So row 2 is `"01"`, row 3 is `"0110"`, row 4 is `"01101001"`. Given `n` and `k` (1-indexed), return the `k`-th symbol of row `n` as an integer.' },
        { t: 'p', text: 'Row 30 has more than 500 million symbols, so building it is not an option. Find an $O(n)$ solution and prove it correct.' },
      ],
      examples: [
        { input: 'n = 1, k = 1', output: '0' },
        { input: 'n = 2, k = 2', output: '1' },
        { input: 'n = 4, k = 5', output: '1', explanation: 'Row 4 is `01101001`; its 5th symbol is `1`.' },
      ],
      constraints: ['$1 ≤ n ≤ 30$', '$1 ≤ k ≤ 2ⁿ⁻¹$'],
      hints: [
        'Building the rows works for small $n$. How long is row $n$?',
        'Each symbol of row $n − 1$ produces two symbols of row $n$. Which symbol of row $n − 1$ is the *parent* of position $k$ in row $n$?',
        'The parent is at position $⌈k/2⌉$ = `(k + 1) // 2`. An odd $k$ is the first child, which equals its parent ($0 → 0$1, $1 → 1$0); an even $k$ is the second child, which is the opposite.',
      ],
      bruteForce: {
        idea: 'Build every row up to n and index into the last one.',
        code: `def kth_symbol(n, k):
    row = "0"
    for _ in range(n - 1):
        row = "".join("01" if c == "0" else "10" for c in row)
    return int(row[k - 1])`,
        time: '$O(2ⁿ)$', space: '$O(2ⁿ)$',
      },
      optimized: {
        idea: 'Recurse to the parent symbol in the previous row; flip it for a second child.',
        code: `def kth_symbol(n, k):
    if n == 1:
        return 0
    parent = kth_symbol(n - 1, (k + 1) // 2)
    if k % 2 == 1:           # first child: same as the parent
        return parent
    return 1 - parent        # second child: the opposite`,
        time: '$O(n)$', space: '$O(n)$ stack',
      },
      whyItWorks: [
        { t: 'p', text: '**Structure.** Row $n$ is produced by replacing each symbol of row $n − 1$ by two symbols, in order. So the symbol at position $j$ of row $n − 1$ produces positions $2j − 1$ and $2j$ of row $n$. Inverting: position $k$ of row $n$ comes from position $⌈k/2⌉ = (k + 1) // 2$ of row $n − 1$. It is the first child when $k$ is odd and the second when $k$ is even. The rules $0 → 01$ and $1 → 10$ say: the first child equals the parent, and the second child is $1 −$ parent.' },
        { t: 'p', text: '**Proof** by induction on $n$. Base: row 1 is `"0"`, so the only valid $k = 1$ gives 0. ✓ Step: for $n ≥ 2$ and $1 ≤ k ≤ 2ⁿ⁻¹$, the parent position $(k + 1) // 2$ lies in $1..2ⁿ⁻²$, a valid position of row $n − 1$, so by the hypothesis `kth_symbol(n - 1, (k + 1) // 2)` is the parent symbol; the structure above turns it into the answer. **Variant:** $n$. ∎' },
        { t: 'p', text: '**Cost:** $n$ calls of $O(1)$ work, so $O(n)$ time and depth $n ≤ 30$. The brute force is exponential: row 30 has $2²⁹ ≈ 5.4 × 10⁸$ symbols. **[Advanced] A closed form:** going from position $k$ up to row 1, each even position on the way flips the symbol once; those flips correspond to the 1-bits of $k − 1$, so the answer is the parity of the number of 1-bits of $k − 1$: `bin(k - 1).count("1") % 2`. Row $n$ is a prefix of the Thue–Morse sequence.' },
      ],
      tests: [
        { input: 'kth_symbol(1, 1)', expected: '0' },
        { input: 'kth_symbol(2, 2)', expected: '1' },
        { input: 'kth_symbol(4, 5)', expected: '1' },
        { input: 'kth_symbol(3, 3)', expected: '1' },
        { input: '[kth_symbol(4, k) for k in range(1, 9)]', expected: '[0, 1, 1, 0, 1, 0, 0, 1]' },
      ],
    },
  },

  // M — summary sheet
  summary: {
    keyIdeas: [
      'A recursive function needs a **base case**, a **recursive case** on a smaller input, and **progress** (a non-negative integer variant that strictly decreases). Every recursion bug breaks one of the three.',
      'Each call has its own frame. Calls **pause**, not restart: work before the recursive call happens on the way down, work after it on the way back up, in reverse order.',
      '**Design:** smallest input and its answer? How to shrink? How to build this answer from the smaller one? Then **trust the recursive call**.',
      '**Proof:** strong induction on input size (base cases + correct step assuming all smaller calls are correct) + a decreasing variant for termination.',
      '**Shapes:** linear ($n − 1$, depth $n$), halving ($n/2$, depth $log n$), divide and conquer (two halves, about $2n$ calls), branching (naive Fibonacci, exponential calls).',
      '**Time** ≈ number of calls × work per call. **Stack space** = maximum depth × frame size. Exponentially many calls can still have linear depth.',
      'Naive `fib(n)` makes $2F(n + 1) − 1$ calls. Repeated subproblems + recursion → memoize (`functools.cache`): $O(n)$.',
      'Pass **indices**, not slices; compute a shared subresult **once** (`h = power(x, n // 2)`); use `None` instead of a mutable default; always `return` the recursive result.',
      'Python: recursion limit about 1,000, **no tail-call optimization**. Linear-depth recursion on large inputs → loop or explicit stack.',
      'Recursion fits **recursive data** (nested lists, trees) and branching search (subsets, backtracking). Simple accumulation fits a loop.',
    ],
    complexity: [
      { operation: 'Linear recursion (`fact`)', worst: '$O(n)$', space: '$O(n)$ stack', why: '$n + 1$ calls, all pending at the deepest point.' },
      { operation: 'Halving recursion (fast power)', worst: '$O(log n)$', space: '$O(log n)$', why: 'The argument halves each call.' },
      { operation: 'Two calls on halves (`max_halves`)', worst: '$O(n)$', space: '$O(log n)$', why: '$2n − 1$ calls; depth $log n$.' },
      { operation: 'Naive Fibonacci', worst: '$Θ(φⁿ)$', space: '$O(n)$', why: '$2F(n + 1) − 1$ calls; one path on the stack.' },
      { operation: 'All subsets / Hanoi', worst: '$Θ(n · 2ⁿ)$ / $Θ(2ⁿ)$', space: '$O(n)$', why: 'Output size / move count; depth $n$.' },
    ],
    templates: [
      { id: 'tpl-recursion', title: 'Recursive function with an index', code: `def solve(a, i=0):
    if i == len(a):              # base case: empty suffix
        return BASE_ANSWER
    rest = solve(a, i + 1)       # trust: the answer for a[i+1:]
    return combine(a[i], rest)` },
      { id: 'tpl-halves', title: 'Recursion on halves of a range', code: `def solve(a, lo, hi):             # works on a[lo..hi], inclusive
    if lo == hi:
        return answer_for_one(a[lo])
    mid = (lo + hi) // 2
    return combine(solve(a, lo, mid), solve(a, mid + 1, hi))` },
      { id: 'tpl-choose', title: 'Choose / recurse / undo', code: `path, out = [], []
def choose(i):
    if i == len(items):
        out.append(path[:])          # copy!
        return
    choose(i + 1)                    # skip items[i]
    path.append(items[i])
    choose(i + 1)                    # take items[i]
    path.pop()                       # undo` },
      { id: 'tpl-explicit-stack', title: 'Recursion → explicit stack', code: `stack = [start]
while stack:
    item = stack.pop()
    if is_base(item):
        handle(item)
    else:
        stack.extend(reversed(parts_of(item)))   # first part on top` },
    ],
  },

  flashcards: [
    { id: 'fc-three', front: 'The three parts of a correct recursive function?', back: 'Base case; recursive case on a smaller input; progress (a non-negative integer variant that decreases every call).' },
    { id: 'fc-pause', front: 'What happens to the caller when a function calls itself?', back: 'It pauses with its own frame and locals, and resumes when the inner call returns.' },
    { id: 'fc-leap', front: 'What is the "recursive leap of faith"?', back: 'Assume the recursive call is correct for the smaller input; check only the base case and the combination. Justified by strong induction.' },
    { id: 'fc-proof', front: 'How do you prove a recursive function correct?', back: 'Strong induction on input size (base cases, then the step assuming all smaller inputs are correct), plus a decreasing variant for termination.' },
    { id: 'fc-depth', front: 'Stack space of a recursive function?', back: 'Maximum depth × frame size. Recursion on $n − 1$: $O(n)$; on $n/2$: $O(log n)$.' },
    { id: 'fc-limit', front: 'Python\'s recursion limit and TCO?', back: 'About 1,000 frames by default (`RecursionError` beyond). No tail-call optimization.' },
    { id: 'fc-fib-calls', front: 'How many calls does naive `fib(n)` make, and how deep does it go?', back: '$2F(n + 1) − 1$ calls (exponential, about $1.618ⁿ$); depth only $n$.' },
    { id: 'fc-memo', front: 'What does memoization do to naive Fibonacci?', back: 'Each `fib(k)` is computed once: $O(n)$ time, $O(n)$ memo and stack.' },
    { id: 'fc-power', front: 'Fast power recurrence and cost?', back: '$xⁿ = h · h$ or $h · h · x$ with $h = x^⌊n/2⌋$ computed once: $O(log n)$ multiplications.' },
    { id: 'fc-hanoi', front: 'Moves for Tower of Hanoi with $n$ disks?', back: '$2ⁿ − 1$, from $M(n) = 2M(n − 1) + 1$; and no solution can do better.' },
    { id: 'fc-slices', front: 'Why pass indices instead of slices in recursion?', back: 'Each slice copies; a depth-$n$ recursion with slices costs $O(n²)$ time and space.' },
    { id: 'fc-default', front: 'Why not `def f(x, out=[])`?', back: 'The default list is created once and shared by every call. Use `out=None` and create it inside.' },
    { id: 'fc-explicit', front: 'When should recursion become an explicit stack in Python?', back: 'When the depth can be large (long chains, deep nesting, big graphs): the explicit stack is limited only by memory.' },
  ],
};
