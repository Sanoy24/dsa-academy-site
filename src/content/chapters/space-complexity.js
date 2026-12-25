// Chapter 8 · Space Complexity. Data only (schema v1): no functions, no markup.
export default {
  schemaVersion: 1,
  id: 'space-complexity',

  // A — objectives
  objectives: [
    'Define **space complexity** as the peak amount of memory in use at any one time, as a function of the input size $n$.',
    'Separate **input space**, **auxiliary space** and **output space**, and say which one a stated complexity refers to.',
    'Identify what uses space in Python: new lists, dicts, sets and strings, slices and copies, `sorted`, comprehensions, and the **call stack**.',
    'Explain why space is a *peak*, not a running total: memory that is released can be reused, and CPython frees an object as soon as its last reference disappears.',
    'Count the call-stack space of nested and recursive calls as (maximum depth) × (space per frame), and recognize the recursion limit.',
    'Write **in-place** algorithms with $O(1)$ auxiliary space, and say when modifying the input is acceptable.',
    'Recognize **time–space trade-offs** (sets for lookups, prefix sums, caches) and choose deliberately between them.',
    'Estimate real memory use of Python objects, and explain streaming algorithms and the word-size assumption behind "$O(1)$ space". [Advanced]',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'time-complexity': 'Counting as a function of $n$, dropping constants and lower-order terms, and the habit of pricing each line by what it causes. Space is counted the same way, with memory cells in place of steps.',
    'memory-and-references': 'Names refer to objects; assignment never copies; slices and `list(a)` do copy (shallow); mutating an object is seen through every alias. These decide what a line of Python allocates.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'You are doing a long calculation on paper. One way is to write every intermediate result on a new sheet and keep all the sheets. Another is to keep one scratch sheet, cross out what you no longer need, and write over it. Both reach the same answer in about the same time. The first needs a stack of paper that grows with the problem; the second needs one sheet. That difference is **space complexity**.' },
    { t: 'p', text: 'Memory is cheaper than time, so space is often treated as an afterthought. It should not be. A program that needs $O(n²)$ memory runs out of it at sizes where an $O(n²)$-time program merely runs slowly: a $10⁵ × 10⁵$ table of 8-byte numbers is 80 gigabytes. Interviewers ask "and the space?" after almost every answer, and a recursive solution that looks memory-free can crash on a long input because of a resource you cannot see in the code: the call stack.' },
    { t: 'p', text: 'This chapter counts memory with the same tools [Chapter 6](#time-complexity) used for steps, and adds the two ideas that are special to space: memory is measured at its **peak**, because it can be reused, and every active function call holds memory of its own.' },
    { t: 'predict', prompt: 'A loop runs $n$ times. On every iteration it builds a new list of $n$ zeros, `row = [0] * n`, and discards the previous one. Is its space complexity $O(n)$ or $O(n²)$?', accept: ['o(n)', 'n', 'on', 'linear'], placeholder: 'O(n) or O(n²)', explain: '**$O(n)$.** It allocates $n²$ cells *in total*, but only one row exists at a time: when `row` is rebound, the previous list loses its last reference and Python frees it. Space is the peak in use at once, not the sum of everything ever allocated. (Its time is $O(n²)$.)' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'what-is-space', title: 'What space complexity measures', label: 'essential',
      blocks: [
        { t: 'p', text: '**Space complexity** $S(n)$ is the largest amount of memory an algorithm has in use **at any one moment** during its run, on an input of size $n$, counted in *memory cells* (one cell holds a number of fixed size, a reference, or a character). As with time, we keep the order of growth and, by default, the worst case over inputs of size $n$.' },
        { t: 'p', text: 'Not all of that memory is the algorithm\'s doing. Three parts are usually distinguished:' },
        { t: 'table', head: ['Part', 'What it is', 'Example for `sorted(a)`'], rows: [
          ['**Input space**', 'the memory holding the input', 'the list `a`: $n$ cells'],
          ['**Output space**', 'the memory holding the result returned', 'the new sorted list: $n$ cells'],
          ['**Auxiliary space**', 'everything else the algorithm uses while running: variables, temporary containers, the call stack', 'temporary buffers of the sort: up to about $n/2$ cells'],
        ], caption: 'Total space = input + auxiliary (+ output). Interview answers usually mean auxiliary space.' },
        { t: 'p', text: 'When someone says "this uses $O(1)$ space", they almost always mean **auxiliary space**: the input is given and does not count. Whether the **output** counts varies. An algorithm that must return a list of $n$ items needs $Θ(n)$ space for it no matter how clever it is, so many problems say explicitly "the output array does not count as extra space" (the mastery challenge is one). When it is not said, state your convention: "$O(1)$ extra space besides the output".' },
        { t: 'callout', tone: 'note', title: 'Space can never exceed time', blocks: [
          { t: 'p', text: 'In the RAM model, each memory cell an algorithm uses has to be written at least once, and each write is a step. So an algorithm that runs in $O(T(n))$ time uses $O(T(n))$ space at most (beyond the input). In Python this is especially clear: creating a list of $n$ elements takes $O(n)$ time. A useful sanity check: if your time analysis says $O(n)$ and your space analysis says $O(n²)$, one of them is wrong.' },
        ] },
      ],
    },
    {
      id: 'what-uses-space', title: 'What uses space in Python', label: 'essential',
      blocks: [
        { t: 'p', text: 'From [Chapter 3](#memory-and-references): assigning a name creates a reference, not a copy. So `b = a` costs $O(1)$ space whatever `a` is. Space is used when a line **creates new objects**. Learn to see these:' },
        { t: 'table', head: ['Code', 'Auxiliary space', 'Why'], rows: [
          ['`x = 0`, `i, j = 0, n - 1`, `best = a[0]`', '$O(1)$', 'a fixed number of names and small values'],
          ['`b = a`', '$O(1)$', 'a second reference to the same list'],
          ['`a[i:j]`, `a[:]`, `list(a)`, `a.copy()`, `a[::-1]`', '$O(j − i)$ or $O(n)$', 'a new list of references (a shallow copy)'],
          ['`a + b`, `[0] * n`, `[f(x) for x in a]`', '$O(n + m)$, $O(n)$, $O(n)$', 'a new list is built'],
          ['`set(a)`, `dict.fromkeys(a)`, `Counter(a)`', '$O(n)$ (number of distinct items)', 'one entry per distinct item'],
          ['`sorted(a)`', '$O(n)$', 'a new list, plus the sort\'s buffers'],
          ['`a.sort()`', '$O(n)$ worst case', 'in place, but Python\'s merge-based sort uses a buffer of up to $n/2$ references'],
          ['`" ".join(words)`, `s + t`, `s.split()`', '$O(length)$', 'strings are immutable: every result is a new string'],
          ['`range(n)`, `enumerate(a)`, `zip(a, b)`, `(x * x for x in a)`', '$O(1)$', 'lazy: they produce one item at a time instead of storing all of them'],
          ['`list(range(n))`', '$O(n)$', 'storing all the items is what costs'],
          ['a call nested $d$ levels deep', '$O(d)$ frames', 'every active call keeps its own frame (below)'],
        ], caption: 'A price list for memory. "$O(1)$ space" code uses only rows of the first, second and lazy kinds.' },
        { t: 'p', text: 'The lazy row deserves attention. `sum([i * i for i in range(n)])` first builds a list of $n$ squares, then adds them: $O(n)$ space. `sum(i * i for i in range(n))` (a **generator expression**, no square brackets) hands `sum` one square at a time: $O(1)$ space, same result, same $O(n)$ time. *The code* measures both: about 39 MB against nothing at all for $n = 10⁶$.' },
        { t: 'note', text: '`a.sort()` is often called "in place", and it is: it rearranges `a` itself, and every alias sees the change. But "in place" (no copy of the input is returned) and "$O(1)$ auxiliary space" are different claims. Python\'s sort needs up to $n/2$ extra references while merging.' },
      ],
    },
    {
      id: 'peak', title: 'Space is a peak, not a total', label: 'essential',
      blocks: [
        { t: 'p', text: 'Time accumulates: every step ever taken counts. Memory does not: once an object is no longer reachable, its memory is released and can be reused. In CPython this happens immediately, through **reference counting**: every object counts the references to it, and when that count drops to zero the object is freed on the spot. So what matters is the largest amount alive **at the same time**.' },
        { t: 'code', call: 'row_sums(3)', code: `def row_sums(n):
    best = 0
    for i in range(n):
        row = [i * j for j in range(n)]   # a new list of n numbers
        best = max(best, sum(row))
    return best` },
        { t: 'p', text: 'Over the whole run this allocates $n$ lists of $n$ numbers, $n²$ cells in total. But when `row` is rebound on the next iteration, the previous list loses its only reference and is freed. At any moment at most one row (and briefly a second while the new one is being built) is alive. **Space: $O(n)$. Time: $O(n²)$.** Compare with storing every row in a grid, `rows.append(row)`: then all $n$ rows stay reachable and the space becomes $O(n²)$.' },
        { t: 'p', text: 'The rule for analysis: **find the moment when the most memory is alive, and count it.** Usually that is the deepest point of recursion, or the point just before a big container is discarded, or the end of the run if nothing is ever discarded.' },
        { t: 'callout', tone: 'warning', title: 'Unreachable is not the same as unused', blocks: [
          { t: 'p', text: 'An object stays alive while *anything* refers to it: a variable in an outer function, an element of a list, a default argument, a closure, a cached result. A list you "no longer need" but still hold in a variable counts toward the peak. If memory matters, drop the reference (`big = None`) or keep the data in a narrower scope.' },
        ] },
      ],
    },
    {
      id: 'call-stack', title: 'The call stack: memory you cannot see', label: 'essential',
      blocks: [
        { t: 'p', text: '[Chapter 2](#how-programs-run) described the **call stack**: each function call gets a **frame** holding its local variables and where to return to, the frame is pushed when the call starts and popped when it returns. A function calling another keeps its own frame while it waits. So the memory used by calls is' },
        { t: 'formula', text: 'stack space  =  (maximum number of calls active at once)  ×  (space per frame)', caption: 'The maximum number of active calls is the depth of nesting.' },
        { t: 'p', text: 'Most of the time the depth is a small constant (`main` calls `solve`, which calls `helper`), and the stack can be ignored. It matters when a function calls **itself**, which is called **recursion**. [Recursion](#recursion) teaches it properly; here we only need one example, to count its frames:' },
        { t: 'code', call: 'sum_to(5)', code: `def sum_to(n):
    """1 + 2 + ... + n, computed by calling itself on a smaller n."""
    if n == 0:
        return 0
    return n + sum_to(n - 1)    # this frame waits for sum_to(n - 1)` },
        { t: 'p', text: '`sum_to(3)` cannot finish until `sum_to(2)` returns, which waits for `sum_to(1)`, which waits for `sum_to(0)`. At the deepest point, four frames are alive at once: one for each of $n = 3, 2, 1, 0$. In general $n + 1$ frames, each holding a constant amount ($n$ and a return address). **Space: $O(n)$**, although the code never creates a list. The loop version (`total = 0; for k in range(1, n + 1): total += k`) uses $O(1)$.' },
        { t: 'figure', diagram: { kind: 'stack', values: ['sum_to(3)', 'sum_to(2)', 'sum_to(1)', 'sum_to(0)'] }, caption: 'The call stack at the deepest point of `sum_to(3)`. Each frame waits for the one above it. Depth $n + 1$, so $O(n)$ stack space.' },
        { t: 'p', text: 'Depth depends on how fast the argument shrinks. A function that calls itself on $n − 1$ has depth about $n$. One that calls itself on $n // 2$ has depth about $log₂ n$, so $O(log n)$ stack space: this is why recursive binary search uses $O(log n)$ space while the loop version uses $O(1)$.' },
        { t: 'callout', tone: 'warning', title: 'Python\'s recursion limit', blocks: [
          { t: 'p', text: 'Python refuses to nest more than about **1,000 calls** by default (`sys.getrecursionlimit()`) and raises `RecursionError` beyond it. So an $O(n)$-depth recursion fails for $n$ in the low thousands, long before memory runs out. `sys.setrecursionlimit` can raise the limit, but each frame really does use memory, and a very deep stack can crash the interpreter. For deep linear recursion, prefer a loop.' },
        ] },
      ],
    },
    {
      id: 'in-place', title: 'In-place algorithms', label: 'essential',
      blocks: [
        { t: 'p', text: 'An **in-place** algorithm transforms its input using only $O(1)$ auxiliary space (some authors allow $O(log n)$, for a recursion stack). It rearranges or overwrites the input instead of building a new structure. Reversing a list is the standard example:' },
        { t: 'code', call: 'reverse_in_place([1, 2, 3])', code: `def reverse_in_place(a):
    i, j = 0, len(a) - 1
    while i < j:
        a[i], a[j] = a[j], a[i]     # swap the two ends
        i += 1
        j -= 1
    return a` },
        { t: 'p', text: 'Two indices and a swap: $O(1)$ auxiliary space. `a[::-1]` gives the same values in $O(n)$ space, as a new list. Three things to keep in mind:' },
        { t: 'list', items: [
          '**In place changes the caller\'s data.** Every alias of the list sees the change ([Chapter 3](#memory-and-references)). If the caller still needs the original, in place is wrong. In an interview, ask: "May I modify the input?"',
          '**`a[:] = something` is not $O(1)$ space.** It keeps the identity of `a` (aliases see the new contents), but the right-hand side is built first as a whole new list: $O(n)$ auxiliary space.',
          '**In place often costs time or clarity.** Building a new list is sometimes simpler and just as fast. Choose in place when memory is the constraint, or when the problem demands it.',
        ] },
      ],
    },
    {
      id: 'tradeoffs', title: 'Time–space trade-offs', label: 'essential',
      blocks: [
        { t: 'p', text: 'Many speed-ups are paid for in memory: you store something so you do not have to recompute or search for it. And many memory savings are paid for in time. Recognizing the trade-off, and saying it out loud, is part of every good complexity discussion.' },
        { t: 'table', head: ['Technique', 'Time gained', 'Space paid', 'Seen in'], rows: [
          ['a **set** or **dict** for "seen before?"', 'each lookup $O(n)$ → $O(1)$ average', '$O(n)$', 'Two sum ([Chapter 6](#time-complexity))'],
          ['**prefix sums**', 'each range sum $O(n)$ → $O(1)$', '$O(n)$', 'Range sum queries'],
          ['**caching** results (memoization)', 'repeated work removed, often exponential → polynomial', 'one entry per distinct subproblem', '[Memoization and Tabulation](#memoization-and-tabulation)'],
          ['**sorting a copy** to keep the original', 'nothing; safety', '$O(n)$', '`sorted(a)` versus `a.sort()`'],
          ['**recomputing** instead of storing', 'slower', 'saves the table', 'rolling variables in place of a full DP table'],
          ['**streaming**: one pass, keep a summary', 'one pass only', '$O(1)$', 'running max, majority vote (below)'],
        ], caption: 'Neither side is free. State which one you are buying.' },
        { t: 'p', text: 'A typical interview dialogue: "The brute force is $O(n²)$ time and $O(1)$ space. With a hash set it becomes $O(n)$ time and $O(n)$ space. If memory is tight, sorting in place gives $O(n log n)$ time and $O(1)$ extra space, if I may modify the input." Three points on the trade-off curve, each correct for some constraints.' },
      ],
    },
    {
      id: 'theory-practice', title: 'Theory versus practice: what an object really costs', label: 'essential',
      blocks: [
        { t: 'p', text: 'Big-O counts cells; real memory counts bytes, and Python objects are large. On 64-bit CPython (3.12 and 3.13), `sys.getsizeof` reports:' },
        { t: 'table', head: ['Object', 'Size', 'Note'], rows: [
          ['empty list', '56 bytes', 'header'],
          ['list of 1,000 elements', '8,056 bytes', '8 bytes per reference, plus the header; the elements themselves are separate'],
          ['an `int` such as $10⁶$', '28 bytes', 'every int is a full object; up to about $2³⁰$ fits in 28 bytes'],
          ['a string of 100 ASCII characters', '141 bytes', 'about 1 byte per character plus a 41-byte header'],
          ['`range(10**6)`', '48 bytes', 'lazy: it stores only start, stop and step'],
        ], caption: 'Sizes for 64-bit CPython. Python compiled to 32-bit WebAssembly (as when it runs in a browser) uses 4-byte references, so most sizes are smaller.' },
        { t: 'p', text: 'So a list of a million distinct integers takes about **36 MB**: 8 MB of references plus 28 MB of int objects, roughly 36 bytes per number where C would use 4 or 8. (Small integers from −5 to 256 are cached and shared, so `[0] * 10**6` costs only the 8 MB of references.) Two practical consequences:' },
        { t: 'list', items: [
          'Online judges often allow 256 MB. An $O(n)$-space Python solution with $n = 10⁷$ objects can exceed that even though its Big-O is fine. The constant factor is real.',
          'When memory is tight, compact containers help without changing the algorithm: the `array` module or `bytearray` store raw numbers (1–8 bytes each) instead of references to objects.',
        ] },
        { t: 'p', text: 'As with time, use the order of growth to choose the approach, and the constants to check that it fits.' },
      ],
    },
    {
      id: 'streaming', title: 'Streaming algorithms and O(1) space', label: 'advanced',
      blocks: [
        { t: 'p', text: 'Some data is too large to store, or arrives one item at a time: log lines, sensor readings, network packets. A **streaming algorithm** reads the input once, in order, and keeps only a small summary. Many statistics have $O(1)$-space streaming versions: the count, sum, mean, minimum and maximum (keep a running value), and the second largest (keep two values; the *easy* problem).' },
        { t: 'p', text: 'Some are more surprising. If one value occupies **more than half** of a stream, the **Boyer–Moore majority vote** finds it with two variables: a candidate and a counter. Each time a different value arrives, it "cancels" one copy of the candidate; a majority value cannot be cancelled out completely. The *hard* problem proves it.' },
        { t: 'p', text: 'And some statistics provably need more memory: an exact count of distinct values, or the exact median, cannot be computed in one pass with $o(n)$ memory in general. Approximate answers in small memory (sketches such as HyperLogLog for distinct counts) are a field of their own.' },
      ],
    },
    {
      id: 'word-size', title: 'What "O(1) space" assumes', label: 'advanced',
      blocks: [
        { t: 'p', text: 'A counter that goes up to $n$ needs about $log₂ n$ **bits**. So strictly, "$O(1)$ space" means $O(1)$ memory **words**, where a word is big enough to hold an index or a count for inputs of size $n$, about $log n$ bits. This is the same **word-RAM** assumption as "arithmetic costs one step" in [Chapter 6](#time-complexity), and it is what everyone means in practice.' },
        { t: 'p', text: 'Python hides the word size: its integers grow as needed. A loop that keeps a product like `p *= x` over $n$ numbers can build an integer with $Θ(n)$ digits, so the "$O(1)$ space" algorithm actually uses $Θ(n)$ bits. Watch for values that grow with $n$ (products, factorials, powers); counts and indices are fine.' },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { diagram: { kind: 'stack', values: ['sum_to(4)', 'sum_to(3)', 'sum_to(2)', 'sum_to(1)', 'sum_to(0)'] }, caption: 'Recursion depth is stack space. `sum_to(4)` has five frames alive at its deepest point, one per value from 4 down to 0. No list is ever created, yet the space is $O(n)$.' },
    { diagram: { kind: 'array', values: [7, 6, 5, 4, 3, 2, 1], pointers: { 'first k': 0 }, highlight: [0, 1, 2] }, caption: 'Rotating `[1, 2, 3, 4, 5, 6, 7]` right by 3, in place. Step 1: reverse the whole list (shown). Step 2: reverse the first 3 → `5, 6, 7`. Step 3: reverse the remaining 4 → `1, 2, 3, 4`. Three in-place reversals, $O(1)$ extra space.' },
    { diagram: { kind: 'array', values: [1, 2, 3, 0, 5, 6], pointers: { i: 2, k: 3 }, highlight: [4, 5] }, caption: 'Merging `b = [2, 5, 6]` into `a = [1, 2, 3, _, _, _]` from the back (interview problem). The highlighted tail already holds the largest values in order; the write position `k` is always to the right of the next unread element `i`, so nothing unread is overwritten.' },
  ],

  // F — code
  code: [
    {
      id: 'measure-peak', title: 'Measuring peak memory: list versus generator',
      code: `import tracemalloc

def peak_kib(fn, n):
    """Peak memory (in KiB) newly allocated while fn(n) runs."""
    tracemalloc.start()
    fn(n)
    _, peak = tracemalloc.get_traced_memory()
    tracemalloc.stop()
    return peak // 1024

def with_list(n):
    return sum([i * i for i in range(n)])    # builds all n squares first

def with_generator(n):
    return sum(i * i for i in range(n))      # one square at a time

def with_loop(n):
    total = 0
    for i in range(n):
        total += i * i
    return total

for fn in (with_list, with_generator, with_loop):
    print(fn.__name__, peak_kib(fn, 1_000_000), "KiB")
# On 64-bit CPython 3.13:
# with_list 39500 KiB
# with_generator 0 KiB
# with_loop 0 KiB`,
      walkthrough: [
        { lines: [1, 9], text: '`tracemalloc` (standard library) records memory allocations. `get_traced_memory()` returns the current and the **peak** amount allocated since `start()`. The peak is exactly what space complexity measures.' },
        { lines: [11, 12], text: 'The square brackets build a list of all $n$ squares before `sum` starts: $n$ references (8 MB) plus $n$ int objects (about 32 bytes each for numbers this large). About 39 MB for a million squares: $O(n)$.' },
        { lines: [14, 15], text: 'Without brackets this is a generator expression: `sum` pulls one square at a time and each is freed after it is added. $O(1)$ space; the reported peak rounds down to 0 KiB.' },
        { lines: [17, 21], text: 'The explicit loop is the same as the generator: one running total. All three take $O(n)$ time; only their space differs.' },
        { lines: [23, 28], text: 'Your numbers will differ by Python version and platform (in the browser, Python runs as 32-bit WebAssembly and objects are smaller). The **ratio** between the versions is the point.' },
      ],
      tests: [
        { input: 'with_list(10) == with_generator(10) == with_loop(10)', expected: 'True' },
        { input: 'with_loop(4)', expected: '14' },
      ],
    },
    {
      id: 'recursion-space', title: 'Recursion, slices and the call stack',
      code: `import sys
import tracemalloc

def sum_slices(a):
    """Recursive sum that passes a slice: O(n^2) time and O(n^2) space."""
    if not a:
        return 0
    return a[0] + sum_slices(a[1:])

def sum_from(a, i=0):
    """Recursive sum that passes an index: O(n) time, O(n) stack space."""
    if i == len(a):
        return 0
    return a[i] + sum_from(a, i + 1)

def sum_loop(a):
    """The loop: O(n) time, O(1) auxiliary space."""
    total = 0
    for x in a:
        total += x
    return total

def peak_kib(fn, a):
    tracemalloc.start()
    fn(a)
    _, peak = tracemalloc.get_traced_memory()
    tracemalloc.stop()
    return peak // 1024

a = list(range(900))
for fn in (sum_slices, sum_from, sum_loop):
    print(fn.__name__, fn(a), peak_kib(fn, a), "KiB")
# sum_slices 404550 3205 KiB
# sum_from 404550 20 KiB
# sum_loop 404550 0 KiB

print(sys.getrecursionlimit())         # 1000 by default
try:
    sum_from(list(range(5000)))
except RecursionError:
    print("RecursionError: 5000 nested calls is too deep")`,
      walkthrough: [
        { lines: [4, 8], text: '`a[1:]` copies all but the first element into a new list, and the copy is passed down. Every frame keeps its own slice alive while it waits, so at the deepest point the slices have lengths $n, n − 1, …, 1, 0$ all at once: $n(n + 1)/2$ references, $O(n²)$ space. Making the copies also takes $O(n²)$ time.' },
        { lines: [10, 14], text: 'Passing the list and an index shares one list among all frames. The frames still pile up ($n + 1$ of them, $O(n)$ stack space), but nothing is copied.' },
        { lines: [16, 21], text: 'A loop needs no frames beyond its own: $O(1)$ auxiliary space.' },
        { lines: [30, 35], text: 'Measured for $n = 900$ (below the recursion limit): about 3.2 MB for the slicing version, which matches $900 × 901 / 2$ references of 8 bytes, against almost nothing for the others. `tracemalloc` sees the slices clearly; most of the frames\' own memory is managed separately by the interpreter, so `sum_from`\'s $O(n)$ stack shows up only partly.' },
        { lines: [37, 41], text: 'The stack is limited by count, not just by bytes: 5,000 nested calls exceed Python\'s default limit of 1,000 and raise `RecursionError`, while `sum_loop` handles any length.' },
      ],
      tests: [
        { input: 'sum_slices([1, 2, 3, 4])', expected: '10' },
        { input: 'sum_from([1, 2, 3, 4])', expected: '10' },
        { input: 'sum_loop([])', expected: '0' },
      ],
    },
    {
      id: 'in-place-vs-copy', title: 'In place versus a copy',
      code: `def reversed_copy(a):
    return a[::-1]                   # O(n) auxiliary: a brand-new list

def reverse_in_place(a):
    i, j = 0, len(a) - 1
    while i < j:                     # O(1) auxiliary: two indices
        a[i], a[j] = a[j], a[i]
        i += 1
        j -= 1
    return a

a = [1, 2, 3, 4]
alias = a
b = reversed_copy(a)
print(b, a, b is a)                  # [4, 3, 2, 1] [1, 2, 3, 4] False
reverse_in_place(a)
print(a, alias, alias is a)          # [4, 3, 2, 1] [4, 3, 2, 1] True`,
      walkthrough: [
        { lines: [1, 2], text: 'A slice with step −1 builds a new reversed list. The original is untouched: safe, but $O(n)$ extra memory.' },
        { lines: [4, 10], text: 'Swap the two ends and move inward. Only `i` and `j` are stored: $O(1)$ auxiliary space, $O(n)$ time. The invariant (from [Chapter 5](#correctness-and-invariants)): `a[:i]` and `a[j+1:]` already hold their final values.' },
        { lines: [12, 15], text: 'The copy is a different object (`b is a` is `False`), and `a` is unchanged.' },
        { lines: [16, 17], text: 'In place modifies the one list that both `a` and `alias` refer to. That is the price of $O(1)$ space: the caller\'s data changes. Ask before doing it to someone else\'s list.' },
      ],
      tests: [
        { input: 'reverse_in_place([1, 2, 3])', expected: '[3, 2, 1]' },
        { input: 'reverse_in_place([])', expected: '[]' },
        { input: 'reversed_copy([1, 2])', expected: '[2, 1]' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'Loop with a few variables (`total`, `best`, indices)', worst: '$O(n)$ time', space: '$O(1)$', why: 'A fixed number of names, each holding one value or reference, regardless of $n$.' },
      { operation: 'Building a list of results (`[f(x) for x in a]`)', worst: '$O(n)$ time', space: '$O(n)$ (output)', why: 'One new element per input element. Often counted as output, not auxiliary, space.' },
      { operation: 'Storing all pairs', worst: '$O(n²)$ time', space: '$O(n²)$', why: '$n(n − 1)/2$ tuples alive at the end.' },
      { operation: 'A temporary list rebuilt each iteration', worst: '$O(n²)$ time', space: '$O(n)$', why: 'Only one (briefly two) alive at a time; the old one is freed when its name is rebound.' },
      { operation: '`set(a)` / dict of counts', worst: '$O(n)$ average time', space: '$O(d)$, $d ≤ n$ distinct', why: 'One entry per distinct value.' },
      { operation: '`sorted(a)`; `a.sort()`', worst: '$O(n log n)$ time', space: '$O(n)$; up to $n/2$ buffer', why: '`sorted` returns a new list; Python\'s sort merges runs using a temporary buffer.' },
      { operation: 'Recursion on $n − 1$ (`sum_to`)', worst: '$O(n)$ time', space: '$O(n)$ stack', why: '$n + 1$ frames alive at the deepest point, each of constant size.' },
      { operation: 'Recursion on $n // 2$', worst: '$O(log n)$ time', space: '$O(log n)$ stack', why: 'The depth is the number of halvings, $⌊log₂ n⌋ + 1$.' },
      { operation: 'Recursion passing slices `a[1:]`', worst: '$O(n²)$ time', space: '$O(n²)$', why: 'Each of the $n$ waiting frames keeps its own slice; lengths $n, n − 1, …, 0$.' },
      { operation: 'In-place reverse / rotate / two-pointer partition', worst: '$O(n)$ time', space: '$O(1)$', why: 'Only indices and one temporary for swaps.' },
    ],
    notes: [
      { t: 'p', text: 'All space figures are auxiliary space, the convention used in interviews, unless marked "output". Space is the peak alive at once, so it never exceeds the time (each cell must be written at least once).' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Four functions, four space bounds', level: 'beginner',
      problem: [
        { t: 'p', text: 'Give the auxiliary space of each function for a list `a` of length $n$, and say whether the output should count.' },
        { t: 'code', call: 'all_pairs([1, 2, 3])', code: `def total(a):
    s = 0
    for x in a:
        s += x
    return s

def squares(a):
    return [x * x for x in a]

def all_pairs(a):
    return [(a[i], a[j]) for i in range(len(a)) for j in range(i + 1, len(a))]

def median(a):
    b = sorted(a)
    return b[len(b) // 2]` },
      ],
      steps: [
        { text: '**`total`**: two names, `s` and `x`, whatever $n$ is. Auxiliary space $O(1)$. (The integer `s` could in principle grow large; for normal values it is one cell.)' },
        { text: '**`squares`**: builds a list of $n$ results and returns it. Apart from the output, it uses $O(1)$. Counting the output, $O(n)$. Say which: "$O(n)$ for the output, $O(1)$ extra".' },
        { text: '**`all_pairs`**: the output has $n(n − 1)/2$ tuples, so its space is $Θ(n²)$, and here it is hard to call that "just output": it is the dominating cost, and for $n = 10⁵$ it is $5 × 10⁹$ tuples, far more than any computer\'s memory.' },
        { text: '**`median`**: `sorted(a)` builds a full copy, $O(n)$ auxiliary space, although the function only returns one number. Sorting `a` in place with `a.sort()` would avoid the copy (though not the sort\'s own buffer) and would change the caller\'s list.' },
        { text: '**Pattern.** Space comes from *new containers*. Read each line and ask "does this create a new list, set, dict or string, and how big can it get?"' },
      ],
      takeaway: 'Auxiliary space is what the function allocates besides input and output. Always say whether you are counting the output; when the output itself is huge, it is the real cost.',
    },
    {
      title: 'Peak versus total allocation', level: 'easy',
      problem: [
        { t: 'p', text: '`lines` is a list of $n$ strings, with $L$ characters in total and at most $k$ characters per line. What is the auxiliary space of this function?' },
        { t: 'code', call: 'longest_word(["a bb", "ccc d"])', code: `def longest_word(lines):
    best = ""
    for line in lines:
        words = line.split()        # a new list of new strings
        for w in words:
            if len(w) > len(best):
                best = w
    return best` },
      ],
      steps: [
        { text: '**Total allocation.** Every line is split once, so over the whole run the function creates word strings with up to $L$ characters in total. If we added everything up we would say $O(L)$.' },
        { text: '**But space is a peak.** On each iteration `words` is rebound to the new line\'s list. The previous list loses its last reference and is freed, along with every word in it **except** the one `best` still refers to.' },
        { text: '**At the peak**, the live objects are: the current line\'s `words` (at most $k$ characters of words, plus one reference per word), the previous list for a moment while the new one is built, and `best` (at most $k$ characters). That is $O(k)$.' },
        { text: '**Answer: $O(k)$ auxiliary space**, the length of the longest line, not $O(L)$. For a 10 GB log file read line by line with lines under 1 KB, this function needs about a kilobyte of working memory.' },
        { text: '**What would change it.** Collecting all words first (`all_words = [w for line in lines for w in line.split()]`) keeps everything reachable: $O(L)$. The algorithm is the same; the space is not.' },
      ],
      takeaway: 'Find the moment with the most memory alive. Objects that are rebound or go out of scope are freed; only what is still referenced counts.',
    },
    {
      title: 'Counting stack frames', level: 'medium',
      problem: [
        { t: 'p', text: 'Find the stack space of each function. Which one fails with `RecursionError` for $n = 10⁶$?' },
        { t: 'code', call: 'bits(10)', code: `def sum_to(n):
    if n == 0:
        return 0
    return n + sum_to(n - 1)

def bits(n):
    """Number of binary digits of n >= 1."""
    if n == 1:
        return 1
    return 1 + bits(n // 2)` },
      ],
      steps: [
        { text: '**`sum_to(4)`.** It calls `sum_to(3)` and must wait for its result before it can add 4, so its frame stays on the stack. Likewise for 3, 2, 1. At the moment `sum_to(0)` runs, five frames are alive.', state: { kind: 'stack', values: ['sum_to(4)', 'sum_to(3)', 'sum_to(2)', 'sum_to(1)', 'sum_to(0)'] } },
        { text: '**In general**, `sum_to(n)` reaches depth $n + 1$, and each frame stores a constant amount (the value of `n` and where to return). Stack space $Θ(n)$. For $n = 10⁶$ that is a million frames: far beyond the default limit of 1,000, so `RecursionError`.' },
        { text: '**`bits(16)`.** The argument halves each time: 16, 8, 4, 2, 1. Five frames at the deepest point.', state: { kind: 'stack', values: ['bits(16)', 'bits(8)', 'bits(4)', 'bits(2)', 'bits(1)'] } },
        { text: '**In general**, `bits(n)` has depth $⌊log₂ n⌋ + 1$ (the number of halvings, plus the base call): $Θ(log n)$ stack space. For $n = 10⁶$ only 20 frames; for $n = 10¹⁸$, 60. No limit is ever reached.' },
        { text: '**Both are linear-time in their depth** (constant work per frame), so `sum_to` is $O(n)$ time and $O(n)$ space, `bits` is $O(log n)$ time and $O(log n)$ space. The loop versions use $O(1)$ space; for `sum_to` the loop is the right choice in Python.' },
      ],
      takeaway: 'Recursion space = maximum depth × frame size. Shrinking by 1 gives linear depth (and hits Python\'s limit near 1,000); halving gives logarithmic depth.',
    },
    {
      title: 'The hidden quadratic: slices in recursion', level: 'hard',
      problem: [
        { t: 'p', text: 'Analyse the time and space of this recursive maximum, then fix it so that it uses $O(n)$ time and no copies.' },
        { t: 'code', call: 'rmax([3, 9, 2])', code: `def rmax(a):
    """Largest element of a non-empty list."""
    if len(a) == 1:
        return a[0]
    rest = rmax(a[1:])
    return a[0] if a[0] > rest else rest` },
      ],
      steps: [
        { text: '**Depth.** Each call recurses on a list one shorter, so for a list of length $n$ the recursion has $n$ levels: calls on lengths $n, n − 1, …, 1$.' },
        { text: '**What each frame holds.** The frame for length $m$ keeps its parameter `a`, a list of $m$ references. That list was created by the caller\'s slice `a[1:]`, and it stays alive as long as this frame is waiting for its own recursive call.' },
        { text: '**The peak.** At the deepest point all $n$ frames are waiting, holding lists of lengths $n, n − 1, …, 1$ (the outermost one is the caller\'s original list, which is input). Auxiliary: $(n − 1) + (n − 2) + … + 1 = n(n − 1)/2$ references, **$Θ(n²)$ space**, plus $Θ(n)$ frames.' },
        { text: '**Time.** Creating a slice of length $m − 1$ costs $Θ(m)$, so the copies alone cost $Θ(n²)$ time. A function that does one comparison per element runs in quadratic time and memory because of one innocent-looking `a[1:]`.' },
        { text: '**The fix: pass an index instead of a slice.** All frames share one list, so nothing is copied:' },
        { text: '`def rmax(a, i=0):` / `if i == len(a) - 1: return a[i]` / `rest = rmax(a, i + 1)` / `return a[i] if a[i] > rest else rest`. Time $Θ(n)$, auxiliary space $Θ(n)$ for the frames. And since the depth is still $n$, Python fails above about 1,000 elements; the loop `best = a[0]; for x in a: …` is $Θ(n)$ time and $O(1)$ space with no limit.' },
      ],
      takeaway: 'A slice inside recursion multiplies: depth $n$ × a copy of size up to $n$ = $O(n²)$ time and space. Pass indices, and prefer a loop when the recursion is linear.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Forgetting the call stack', blocks: [
      { t: 'p', text: '"My recursive solution uses no extra data structures, so it is $O(1)$ space" is wrong: $d$ nested calls use $O(d)$ frames. Recursive DFS on a path-shaped tree or graph of $n$ nodes has depth $n$. State the stack space explicitly, and remember Python\'s 1,000-call limit.' },
    ] },
    { kind: 'mistake', title: 'Slices in loops and recursion', blocks: [
      { t: 'p', text: '`a[1:]`, `s[i:]`, `a[:mid]` each copy. Inside a loop or recursion they add $O(n)$ per use, often turning $O(n)$ into $O(n²)$ for both time and space. Pass `lo` and `hi` indices instead.' },
    ] },
    { kind: 'misconception', title: '"Space is the total memory allocated"', blocks: [
      { t: 'p', text: 'Space is the peak in use at once. A loop that builds and discards an $n$-element list $n$ times is $O(n)$ space. Conversely, a list that is never discarded keeps counting, even if the code never reads it again.' },
    ] },
    { kind: 'misconception', title: '"In place" means "O(1) space"', blocks: [
      { t: 'p', text: '`a.sort()` sorts in place but uses up to $n/2$ extra references; `a[:] = sorted(a)` keeps the same list object but builds a full copy first. "In place" describes *where the result ends up*; "$O(1)$ auxiliary space" describes *how much extra memory is used*. Claim the one you mean.' },
    ] },
    { kind: 'mistake', title: 'Not saying whether the output counts', blocks: [
      { t: 'p', text: 'A function returning $n$ items cannot use less than $Θ(n)$ total space. If you call it "$O(1)$ space", say "auxiliary, excluding the output". If you call it "$O(n)$", an interviewer may ask whether you could do better; the precise answer is "$O(1)$ beyond the output".' },
    ] },
    { kind: 'edge-case', title: 'Generators can only be used once', blocks: [
      { t: 'p', text: 'Replacing a list with a generator saves memory, but a generator is consumed by one pass: `g = (x * x for x in a); sum(g); max(g)` fails on the second use (`max` of an empty sequence). If you need several passes, either store a list or recreate the generator.' },
    ] },
    { kind: 'edge-case', title: 'O(n) can still be too much memory', blocks: [
      { t: 'p', text: 'At about 36 bytes per Python int in a list, $10⁷$ numbers take about 360 MB. Big-O says the space is linear; the memory limit says it does not fit. Use `array`/`bytearray`, process in chunks, or stream.' },
    ] },
    { kind: 'interview-pitfall', title: 'Answering only the time question', blocks: [
      { t: 'p', text: 'Always give both: "$O(n)$ time, $O(n)$ extra space for the set". Then offer the trade-off if one exists: "or $O(n log n)$ time and $O(1)$ extra space by sorting in place, if I may modify the input." Asking whether the input may be modified is itself a good signal.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'two-pointers', note: 'Two pointers are the main tool for $O(1)$-space array algorithms: reversing, partitioning, merging from the back (interview problem) and removing elements in place.' },
    { pattern: 'hash-counting', note: 'A set or dict trades $O(n)$ memory for $O(1)$ average lookups. Know both sides: when memory is tight, sorting in place is the usual alternative.' },
    { pattern: 'prefix-sum', note: 'Prefix sums store $n + 1$ running totals to answer range queries in $O(1)$; the mastery challenge reuses the idea with products, keeping only one running value to stay at $O(1)$ extra space.' },
    { pattern: 'dp-1d', note: 'Dynamic programming tables are a time–space trade-off. When each state depends only on the previous one or two, the table can be replaced by rolling variables: $O(n)$ space becomes $O(1)$ (the Fibonacci exercise).' },
    { pattern: 'dfs', note: 'Recursive DFS uses stack space equal to the depth of the search, up to $O(V)$ on a long path. Iterative DFS with an explicit stack avoids Python\'s recursion limit, though not the memory.' },
  ],

  // K — problems
  problems: [
    {
      id: 'space-complexity/sum-of-squares', title: 'Sum of squares without a list', level: 'beginner', patterns: [],
      statement: [{ t: 'p', text: 'Write `sum_of_squares(n)` that returns $1² + 2² + … + n²$ for $n ≥ 0$, using $O(1)$ auxiliary space. State the space of the obvious list-based version.' }],
      examples: [
        { input: 'n = 3', output: '14', explanation: '$1 + 4 + 9$.' },
        { input: 'n = 0', output: '0' },
        { input: 'n = 10', output: '385' },
      ],
      constraints: ['$0 ≤ n ≤ 10⁶$'],
      hints: [
        'The one-liner `sum([i * i for i in range(1, n + 1)])` works. What does the list inside it cost?',
        'Remove the square brackets: a generator expression feeds `sum` one value at a time.',
        'Optional: there is also a closed formula, $n(n + 1)(2n + 1)/6$, which is $O(1)$ time as well.',
      ],
      bruteForce: {
        idea: 'Build the list of squares, then sum it.',
        code: `def sum_of_squares(n):
    squares = [i * i for i in range(1, n + 1)]
    return sum(squares)`,
        time: '$O(n)$', space: '$O(n)$ for the list',
      },
      optimized: {
        idea: 'Keep a running total; never store the squares.',
        code: `def sum_of_squares(n):
    total = 0
    for i in range(1, n + 1):
        total += i * i
    return total`,
        time: '$O(n)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Both versions add the same numbers in the same order, so they return the same value. The difference is *when* each square exists: the list version keeps all $n$ alive until `sum` finishes (about 39 MB for $n = 10⁶$ on 64-bit CPython), while the loop keeps only `total` and the current `i`. `range` is lazy, so it adds nothing. `sum(i * i for i in range(1, n + 1))` is the same $O(1)$-space idea as a one-liner.' },
        { t: 'p', text: 'The formula $n(n + 1)(2n + 1)/6$ is even better, $O(1)$ time and space; it can be proved by induction exactly as in [Chapter 5](#correctness-and-invariants).' },
      ],
      tests: [
        { input: 'sum_of_squares(3)', expected: '14' },
        { input: 'sum_of_squares(0)', expected: '0' },
        { input: 'sum_of_squares(1)', expected: '1' },
        { input: 'sum_of_squares(10)', expected: '385' },
      ],
    },
    {
      id: 'space-complexity/second-largest', title: 'Second largest in one pass', level: 'easy', patterns: [],
      statement: [{ t: 'p', text: 'Return the second largest **distinct** value in `a`, or `None` if there are fewer than two distinct values. Use one pass and $O(1)$ auxiliary space.' }],
      examples: [
        { input: 'a = [3, 1, 4, 1, 5]', output: '4' },
        { input: 'a = [2, 9, 9, 4]', output: '4', explanation: 'Distinct values: 9 is the largest, 4 the second.' },
        { input: 'a = [5, 5]', output: 'None' },
      ],
      constraints: ['$0 ≤ len(a) ≤ 10⁶$', 'Values may be negative.'],
      hints: [
        '`sorted(set(a))[-2]` is short. What does it allocate?',
        'Keep two variables: `first` (largest so far) and `second` (largest so far that is strictly below `first`).',
        'A new maximum pushes the old `first` down into `second`. A value equal to `first` changes nothing. Start both as `None`, not 0: values can be negative.',
      ],
      bruteForce: {
        idea: 'Deduplicate with a set, sort, and take the second from the end.',
        code: `def second_largest(a):
    values = sorted(set(a))
    return values[-2] if len(values) >= 2 else None`,
        time: '$O(n log n)$', space: '$O(n)$ for the set and the sorted list',
      },
      optimized: {
        idea: 'One pass keeping the top two distinct values.',
        code: `def second_largest(a):
    first = second = None
    for x in a:
        if first is None or x > first:
            first, second = x, first
        elif x != first and (second is None or x > second):
            second = x
    return second`,
        time: '$O(n)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Invariant:** after processing a prefix, `first` is its largest value and `second` is its largest value strictly less than `first` (`None` if there is none). **A new maximum** `x > first`: the old `first` is now the largest value below `x`, because every other earlier value was at most `first`. **`x == first`**: neither changes (distinct values). **`x < first`**: only `second` can change, to `x` if it is larger. At the end, `second` is the answer.' },
        { t: 'p', text: 'Starting with `None` rather than 0 matters: `[-1, -2]` must give `-2`. The brute force answers correctly too, but holds a set and a sorted list of up to $n$ values; for a stream too large to store, only the two-variable version works.' },
      ],
      tests: [
        { input: 'second_largest([3, 1, 4, 1, 5])', expected: '4' },
        { input: 'second_largest([2, 9, 9, 4])', expected: '4' },
        { input: 'second_largest([5, 5])', expected: 'None' },
        { input: 'second_largest([])', expected: 'None' },
        { input: 'second_largest([-1, -2])', expected: '-2' },
      ],
    },
    {
      id: 'space-complexity/rotate', title: 'Rotate a list in place', level: 'medium', patterns: ['two-pointers'],
      statement: [{ t: 'p', text: 'Rotate `a` to the right by `k` steps **in place** (the last `k` elements move to the front, in order) with $O(1)$ auxiliary space, and return `a`. `k` may be larger than `len(a)`.' }],
      examples: [
        { input: 'a = [1, 2, 3, 4, 5, 6, 7], k = 3', output: '[5, 6, 7, 1, 2, 3, 4]' },
        { input: 'a = [1, 2], k = 3', output: '[2, 1]', explanation: 'Rotating by 3 is the same as rotating by $3 mod 2 = 1$.' },
        { input: 'a = [], k = 2', output: '[]' },
      ],
      constraints: ['$0 ≤ len(a) ≤ 10⁵$', '$0 ≤ k ≤ 10⁹$'],
      hints: [
        'First reduce `k`: rotating by `len(a)` changes nothing, so use `k % len(a)` (careful with an empty list).',
        '`a[:] = a[-k:] + a[:-k]` works, but builds new lists. Can reversals do the job, since reversing in place is $O(1)$ space?',
        'Reverse the whole list, then reverse the first `k` elements, then reverse the rest.',
      ],
      bruteForce: {
        idea: 'Build the rotated list from two slices and copy it back.',
        code: `def rotate(a, k):
    if a:
        k %= len(a)
        a[:] = a[len(a) - k:] + a[:len(a) - k]
    return a`,
        time: '$O(n)$', space: '$O(n)$ for the slices and their concatenation',
      },
      optimized: {
        idea: 'Three in-place reversals.',
        code: `def rotate(a, k):
    def reverse(lo, hi):            # reverse a[lo..hi] in place
        while lo < hi:
            a[lo], a[hi] = a[hi], a[lo]
            lo += 1
            hi -= 1

    n = len(a)
    if n == 0:
        return a
    k %= n
    reverse(0, n - 1)               # whole list
    reverse(0, k - 1)               # the first k
    reverse(k, n - 1)               # the rest
    return a`,
        time: '$O(n)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Write the list as $A B$, where $B$ is the last $k$ elements and $A$ the first $n − k$. The goal is $B A$. Reversing the whole list gives $Bᴿ Aᴿ$ (reversal flips the order of the blocks *and* each block). The first $k$ positions now hold $Bᴿ$; reversing them gives $B$. The remaining positions hold $Aᴿ$; reversing them gives $A$. Result: $B A$. ∎' },
        { t: 'p', text: 'Each element is swapped at most twice, so $O(n)$ time; only `lo`, `hi` and the swap use memory, so $O(1)$ auxiliary space. `k %= n` handles $k ≥ n$, and when $k = 0$ the two inner reversals undo the first one. The brute force has the same $O(n)$ time; it differs only in space, which is exactly the point of the problem.' },
      ],
      tests: [
        { input: 'rotate([1, 2, 3, 4, 5, 6, 7], 3)', expected: '[5, 6, 7, 1, 2, 3, 4]' },
        { input: 'rotate([1, 2], 3)', expected: '[2, 1]' },
        { input: 'rotate([], 2)', expected: '[]' },
        { input: 'rotate([1, 2, 3], 0)', expected: '[1, 2, 3]' },
        { input: 'rotate([1], 5)', expected: '[1]' },
      ],
    },
    {
      id: 'space-complexity/majority', title: 'Majority element in O(1) space', level: 'hard', patterns: [],
      statement: [{ t: 'p', text: 'A list `a` contains a value that occurs **more than** `len(a) // 2` times. Return it, in one pass, with $O(1)$ auxiliary space.' }],
      examples: [
        { input: 'a = [3, 2, 3]', output: '3' },
        { input: 'a = [2, 2, 1, 1, 1, 2, 2]', output: '2' },
        { input: 'a = [1]', output: '1' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁶$', 'A majority value is guaranteed to exist.'],
      hints: [
        'Counting every value in a dictionary is $O(n)$ time but $O(n)$ space. With only two variables, what could you track?',
        'Imagine pairing up two *different* values and throwing both away. Can the majority value disappear completely?',
        'Keep a `candidate` and a `count`. A value equal to the candidate adds one; a different value cancels one. When `count` is 0, the next value becomes the candidate.',
      ],
      bruteForce: {
        idea: 'Count every value, return the one with the largest count.',
        code: `def majority(a):
    counts = {}
    for x in a:
        counts[x] = counts.get(x, 0) + 1
    return max(counts, key=counts.get)`,
        time: '$O(n)$ average', space: '$O(d)$ for $d$ distinct values, up to $O(n)$',
      },
      optimized: {
        idea: 'Boyer–Moore majority vote: cancel pairs of different values.',
        code: `def majority(a):
    candidate, count = None, 0
    for x in a:
        if count == 0:
            candidate = x
        count += 1 if x == candidate else -1
    return candidate`,
        time: '$O(n)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Invariant:** the processed prefix can be split into $P$ *cancelled pairs*, each made of two different values, plus `count` leftover elements that all equal `candidate`. Initially $P = 0$ and `count = 0`. ✓ When `count == 0` a new element becomes the candidate with count 1. When `count > 0` and `x == candidate`, `x` joins the leftovers. When `x` differs, it is paired with one leftover copy of the candidate (two different values), `count` drops by 1 and $P$ grows by 1. Each case keeps the invariant.' },
        { t: 'p', text: '**At the end**, $n = 2P + count$. Let $m$ be the majority value, occurring more than $n/2 = P + count/2$ times. A cancelled pair holds two different values, so it contains at most one copy of $m$: at most $P$ copies are in pairs. So more than $count/2 ≥ 0$ copies of $m$ are among the leftovers. In particular there is at least one, so `count > 0`, and since all leftovers equal `candidate`, `candidate` $= m$. ∎' },
        { t: 'p', text: 'The guarantee matters: on `[1, 2, 3]` (no majority) the algorithm returns 3, a meaningless answer. If a majority is not guaranteed, a second pass counting `candidate` checks it, still $O(1)$ space. The dictionary version is simpler and also linear in time; Boyer–Moore wins only on memory, which is why it is a streaming classic.' },
      ],
      tests: [
        { input: 'majority([3, 2, 3])', expected: '3' },
        { input: 'majority([2, 2, 1, 1, 1, 2, 2])', expected: '2' },
        { input: 'majority([1])', expected: '1' },
        { input: 'majority([5, 5, 5, 1, 2])', expected: '5' },
      ],
    },
    {
      id: 'space-complexity/merge-in-place', title: 'Merge two sorted lists in place', level: 'interview', patterns: ['two-pointers'],
      statement: [
        { t: 'p', text: '`a` has length $m + n$: its first $m$ elements are sorted, and its last $n$ slots are placeholders (zeros). `b` is a sorted list of length $n$. Merge `b` into `a` so that `a` becomes one sorted list of length $m + n$, using $O(1)$ auxiliary space, and return `a`.' },
      ],
      examples: [
        { input: 'a = [1, 2, 3, 0, 0, 0], m = 3, b = [2, 5, 6], n = 3', output: '[1, 2, 2, 3, 5, 6]' },
        { input: 'a = [1], m = 1, b = [], n = 0', output: '[1]' },
        { input: 'a = [0], m = 0, b = [1], n = 1', output: '[1]' },
      ],
      constraints: ['$0 ≤ m, n ≤ 200$', '$len(a) = m + n$'],
      hints: [
        'Merging from the front would overwrite elements of `a` that have not been read yet. Where is there free space?',
        'The free space is at the back. The largest remaining element of the merged list is the larger of `a[i]` and `b[j]`, the last unread elements.',
        'Fill position `k = m + n - 1` downward. Stop when `b` is used up: whatever is left of `a` is already in place.',
      ],
      bruteForce: {
        idea: 'Concatenate the valid parts, sort, and copy back.',
        code: `def merge(a, m, b, n):
    a[:] = sorted(a[:m] + b)
    return a`,
        time: '$O((m + n) log(m + n))$', space: '$O(m + n)$',
      },
      optimized: {
        idea: 'Merge from the back, writing the largest remaining element into the last free slot.',
        code: `def merge(a, m, b, n):
    i, j, k = m - 1, n - 1, m + n - 1
    # Invariant: a[k+1:] holds the largest m+n-1-k elements, sorted,
    #            and k == i + j + 1
    while j >= 0:
        if i >= 0 and a[i] > b[j]:
            a[k] = a[i]
            i -= 1
        else:
            a[k] = b[j]
            j -= 1
        k -= 1
    return a`,
        time: '$O(m + n)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Nothing unread is overwritten.** Initially $k = (m − 1) + (n − 1) + 1 = i + j + 1$, and every iteration decreases $k$ and exactly one of $i$, $j$ by 1, so $k = i + j + 1$ always. Inside the loop $j ≥ 0$, so $k ≥ i + 1 > i$: the write position is strictly to the right of every unread element of `a`.' },
        { t: 'p', text: '**Each write is correct.** `a[i]` and `b[j]` are the largest unread elements of their (sorted) lists, so the larger of them is the largest of everything unread, and it belongs at position `k`, just left of the larger elements already placed. **Termination:** when $j < 0$, `b` is used up, $k = i$, and `a[:i+1]` holds the remaining elements of `a`, already sorted and already in their final positions. ∎' },
        { t: 'p', text: '**In the interview:** the key observation is *where the free space is*. Merging from the front needs a buffer ($O(m)$ space) to save the elements of `a` it would overwrite; merging from the back needs none. Using strict `>` takes `b[j]` on ties, which keeps equal elements of `a` before those of `b` (a stable merge).' },
      ],
      tests: [
        { input: 'merge([1, 2, 3, 0, 0, 0], 3, [2, 5, 6], 3)', expected: '[1, 2, 2, 3, 5, 6]' },
        { input: 'merge([1], 1, [], 0)', expected: '[1]' },
        { input: 'merge([0], 0, [1], 1)', expected: '[1]' },
        { input: 'merge([4, 5, 6, 0, 0, 0], 3, [1, 2, 3], 3)', expected: '[1, 2, 3, 4, 5, 6]' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'mcq', id: 'kc-auxiliary', prompt: [{ t: 'p', text: 'What is **auxiliary** space?' }], options: [
        { text: 'The memory an algorithm uses besides its input (and, by convention, often besides its output).', correct: true, why: 'Temporary variables, containers and the call stack: what the algorithm itself adds while running.' },
        { text: 'All memory used, including the input.', correct: false, why: 'That is total space. The input is usually excluded because every algorithm needs it.' },
        { text: 'The memory used by the output only.', correct: false, why: 'That is output space, a separate part.' },
        { text: 'The total memory allocated over the whole run.', correct: false, why: 'Space is a peak: memory that is freed and reused is not counted twice.' },
      ] },
      { type: 'truefalse', id: 'kc-recursion-free', prompt: [{ t: 'p', text: 'A recursive function that creates no lists, sets or dicts uses $O(1)$ space.' }], answer: false,
        why: 'Each active call keeps a frame on the call stack. A recursion of depth $d$ uses $O(d)$ space: `sum_to(n)` is $O(n)$ space although it allocates no containers.' },
      { type: 'short', id: 'kc-sorted-space', prompt: [{ t: 'p', text: 'What is the auxiliary space of `b = sorted(a)` for a list of length $n$, in Big-O?' }], accept: ['o(n)', 'n', 'θ(n)', 'theta(n)', 'linear'],
        why: '`sorted` returns a new list of $n$ references (and its merge buffer is at most $n/2$ more): $O(n)$.' },
    ],
    mcqs: [
      { type: 'complexity', id: 'cx-pairs-list', prompt: [{ t: 'p', text: 'What is the space complexity?' }], code: `pairs = []
for i in range(n):
    for j in range(i + 1, n):
        pairs.append((i, j))`, options: [
        { text: '$O(n²)$', correct: true, why: 'All $n(n − 1)/2$ tuples stay in `pairs`: nothing is discarded.' },
        { text: '$O(n)$', correct: false, why: 'That would be true if each tuple were discarded after use. Here every one is kept.' },
        { text: '$O(1)$', correct: false, why: 'The list grows with every inner iteration.' },
        { text: '$O(n log n)$', correct: false, why: 'Nothing halves; the count is the pair count, quadratic.' },
      ] },
      { type: 'complexity', id: 'cx-rebuilt', prompt: [{ t: 'p', text: 'What is the auxiliary space complexity?' }], code: `best = 0
for i in range(n):
    row = [i * j for j in range(n)]
    best = max(best, sum(row))`, options: [
        { text: '$O(n)$', correct: true, why: 'Only the current `row` (and briefly the one being replaced) is alive; old rows are freed when `row` is rebound.' },
        { text: '$O(n²)$', correct: false, why: 'That is the total allocated (and the time), not the peak alive at once.' },
        { text: '$O(1)$', correct: false, why: 'Each row has $n$ elements and exists in full before `sum` runs.' },
        { text: '$O(n log n)$', correct: false, why: 'There is no logarithmic structure here.' },
      ] },
      { type: 'mcq', id: 'mcq-generator', prompt: [{ t: 'p', text: 'Which computes the sum of the squares of `range(n)` in $O(1)$ auxiliary space?' }], options: [
        { text: '`sum(i * i for i in range(n))`', correct: true, why: 'A generator expression produces one square at a time; `range` is lazy too.' },
        { text: '`sum([i * i for i in range(n)])`', correct: false, why: 'The square brackets build a list of $n$ squares first: $O(n)$.' },
        { text: '`sum(list(map(lambda i: i * i, range(n))))`', correct: false, why: '`list(...)` stores every value: $O(n)$. (`map` alone would be lazy.)' },
        { text: '`sum(sorted(i * i for i in range(n)))`', correct: false, why: '`sorted` must collect all values into a new list: $O(n)$.' },
      ] },
      { type: 'complexity', id: 'cx-slice-recursion', prompt: [{ t: 'p', text: 'What is the auxiliary space of `count(a)` for a list of length $n$?' }], code: `def count(a):
    if not a:
        return 0
    return 1 + count(a[1:])`, options: [
        { text: '$O(n²)$', correct: true, why: '$n$ frames are alive at the deepest point, each holding its own slice of lengths $n − 1, n − 2, …, 0$: $n(n − 1)/2$ references.' },
        { text: '$O(n)$', correct: false, why: 'That counts the frames but not the slices they keep alive. With an index parameter instead of a slice it would be $O(n)$.' },
        { text: '$O(1)$', correct: false, why: 'Both the recursion depth and the slices grow with $n$.' },
        { text: '$O(log n)$', correct: false, why: 'The list shrinks by one element per call, not by half.' },
      ] },
      { type: 'trace', id: 'trace-depth', prompt: [{ t: 'p', text: 'What does this print? (It returns the maximum number of frames alive at once.)' }], code: `def depth(n):
    if n <= 1:
        return 1
    return 1 + depth(n // 2)

print(depth(16))`, answer: '5',
        why: 'The calls are `depth(16)`, `depth(8)`, `depth(4)`, `depth(2)`, `depth(1)`: five frames at the deepest point, $⌊log₂ 16⌋ + 1 = 5$. Halving recursion has logarithmic depth.' },
      { type: 'mcq', id: 'mcq-slice-assign', prompt: [{ t: 'p', text: 'Is `a[:] = a[::-1]` an $O(1)$-auxiliary-space reversal?' }], options: [
        { text: 'No: `a[::-1]` builds a full reversed copy first, $O(n)$ extra, even though `a` keeps its identity.', correct: true, why: 'Slice assignment preserves the list object (aliases see the change), but the right-hand side is a new list of $n$ references.' },
        { text: 'Yes: it modifies `a` in place.', correct: false, why: 'Modifying in place says where the result goes, not how much memory was needed on the way.' },
        { text: 'Yes: slices are views and do not copy.', correct: false, why: 'Python list slices copy. (NumPy array slices are views; lists are not.)' },
        { text: 'No: it raises an error because `a` is read and written at once.', correct: false, why: 'It works: the right side is fully built before the assignment starts.' },
      ] },
      { type: 'truefalse', id: 'tf-time-space', prompt: [{ t: 'p', text: 'An algorithm that runs in $O(n)$ time can use $O(n²)$ auxiliary space.' }], answer: false,
        why: 'Each memory cell used must be written at least once, and each write is a step. So space is at most time (in Python, building an $n$-element list costs $O(n)$ time). $O(n)$ time allows at most $O(n)$ space.' },
      { type: 'mcq', id: 'mcq-tradeoff', prompt: [{ t: 'p', text: 'You must check whether a list of $n$ numbers has a duplicate, memory is very tight, and you may modify the list. Which approach fits best?' }], options: [
        { text: 'Sort in place, then compare neighbours: $O(n log n)$ time, small extra space.', correct: true, why: 'After sorting, duplicates are adjacent. `a.sort()` avoids a copy (its buffer is at most $n/2$ references, far less than a set of $n$ objects).' },
        { text: 'Put every element in a set: $O(n)$ time.', correct: false, why: 'Fastest, but the set costs $O(n)$ memory with a large constant, the one resource you are short of.' },
        { text: '`len(set(a)) != len(a)`', correct: false, why: 'The same set, in one line: $O(n)$ extra memory.' },
        { text: 'Compare every pair: $O(1)$ space, $O(n²)$ time.', correct: false, why: 'Minimal memory, but for large $n$ it is far too slow; sorting in place gives nearly the same memory at $O(n log n)$.' },
      ] },
      { type: 'mcq', id: 'mcq-word-size', prompt: [{ t: 'p', text: '[Advanced] A loop computes `p = 1; for x in a: p *= x` over $n$ integers between 2 and 10. Why is calling its space "$O(1)$" questionable in Python?' }], options: [
        { text: '`p` grows to about $n$ digits, so it occupies $Θ(n)$ bits, not one machine word.', correct: true, why: '"$O(1)$ space" assumes each variable fits in a word. Python integers grow without limit, so a product of $n$ numbers needs $Θ(n)$ digits.' },
        { text: 'Because `for x in a` copies `a`.', correct: false, why: 'Iterating over a list does not copy it.' },
        { text: 'Because multiplication uses the call stack.', correct: false, why: 'Multiplication is not a recursive Python call.' },
        { text: 'It is not questionable: one variable is always $O(1)$.', correct: false, why: 'Only if its value fits in a fixed number of bits. Counters and indices do; products and powers usually do not.' },
      ] },
    ],
    conceptual: [
      { id: 'con-three-parts', question: 'Explain input, auxiliary and output space, and why space is measured as a peak rather than a total. Use `sorted(a)` and a loop that rebuilds a temporary list as examples.',
        modelAnswer: [{ t: 'p', text: 'Input space holds the input, output space holds the result, and auxiliary space is everything else the algorithm uses while running: variables, temporary containers and call-stack frames. Stated space complexities usually mean auxiliary space, and the output is often excluded because any algorithm must produce it; the convention should be said aloud. `sorted(a)` takes $n$ cells of input, returns $n$ cells of output and uses a merge buffer of up to $n/2$ cells as auxiliary space. Space is a peak because memory can be reused: CPython frees an object as soon as its last reference disappears. A loop that builds a new $n$-element list on each of $n$ iterations allocates $n²$ cells in total, but only one list is alive at a time, so its space is $O(n)$ while its time is $O(n²)$. Only what is reachable at the same moment counts.' }],
        rubric: ['Defines input, auxiliary and output space correctly.', 'Notes that auxiliary space is the usual meaning and the output convention must be stated.', 'Explains reuse/freeing (reference counting) and the peak definition.', 'Gives the rebuilt-list example with $O(n)$ space but $O(n²)$ time.'] },
      { id: 'con-tradeoff', question: 'Describe a time–space trade-off with a concrete problem, and explain how you would present it in an interview.',
        modelAnswer: [{ t: 'p', text: 'Checking a list for duplicates: comparing every pair takes $O(n²)$ time and $O(1)$ extra space; storing seen values in a set takes $O(n)$ average time but $O(n)$ extra space; sorting in place and comparing neighbours takes $O(n log n)$ time and only the sort\'s small buffer, but modifies the input. None is best in general: the set wins when memory is plentiful, in-place sorting when memory is tight and the input may be changed, and the pair check only for tiny inputs. In an interview I would state the brute force with both complexities, propose the set version and name its memory cost, then mention the in-place alternative and ask whether modifying the input is allowed. Prefix sums (store $O(n)$ totals to answer range queries in $O(1)$) and caching recursive results are other common examples of buying time with memory.' }],
        rubric: ['Gives a concrete problem with at least two approaches and their time and space.', 'Explains which constraints favour each approach.', 'Mentions input modification as a factor.', 'Describes stating both complexities and the trade-off explicitly.'] },
    ],
    codingExercises: [
      { id: 'ex-is-palindrome',
        prompt: [{ t: 'p', text: 'Write `is_palindrome(s)` that returns whether the string `s` reads the same forwards and backwards, using $O(1)$ auxiliary space: no reversed copy (`s[::-1]`), no list of characters.' }],
        starterCode: `def is_palindrome(s):
    pass`,
        solution: `def is_palindrome(s):
    i, j = 0, len(s) - 1
    while i < j:
        if s[i] != s[j]:
            return False
        i += 1
        j -= 1
    return True`,
        tests: [
          { input: 'is_palindrome("racecar")', expected: 'True' },
          { input: 'is_palindrome("ab")', expected: 'False' },
          { input: 'is_palindrome("")', expected: 'True' },
          { input: 'is_palindrome("a")', expected: 'True' },
          { input: 'is_palindrome("abba")', expected: 'True' },
        ] },
      { id: 'ex-fib',
        prompt: [{ t: 'p', text: 'Write `fib(n)` returning the $n$-th Fibonacci number ($F₀ = 0$, $F₁ = 1$, $Fₙ = Fₙ₋₁ + Fₙ₋₂$) in $O(n)$ time and $O(1)$ auxiliary space: no list of all values, no recursion.' }],
        starterCode: `def fib(n):
    pass`,
        solution: `def fib(n):
    prev, cur = 0, 1          # F(0), F(1)
    for _ in range(n):
        prev, cur = cur, prev + cur
    return prev               # after n steps, prev == F(n)`,
        tests: [
          { input: 'fib(0)', expected: '0' },
          { input: 'fib(1)', expected: '1' },
          { input: 'fib(2)', expected: '1' },
          { input: 'fib(10)', expected: '55' },
          { input: 'fib(50)', expected: '12586269025' },
        ] },
    ],
    masteryChallenge: {
      id: 'space-complexity/product-except-self', title: 'Product of everything except yourself', level: 'interview', patterns: ['prefix-sum'],
      statement: [
        { t: 'p', text: 'Given a list of integers `a`, return a list `out` where `out[i]` is the product of every element of `a` **except** `a[i]`. Do not use division. Run in $O(n)$ time with $O(1)$ auxiliary space; the output list does not count as extra space.' },
        { t: 'p', text: 'Explain the space of each of your versions precisely, including whether the output is counted.' },
      ],
      examples: [
        { input: 'a = [1, 2, 3, 4]', output: '[24, 12, 8, 6]' },
        { input: 'a = [-1, 1, 0, -3, 3]', output: '[0, 0, 9, 0, 0]' },
        { input: 'a = [2, 3]', output: '[3, 2]' },
      ],
      constraints: ['$2 ≤ n ≤ 10⁵$', '$−30 ≤ a[i] ≤ 30$'],
      hints: [
        'Why not divide the total product by `a[i]`? Think about zeros. The problem forbids it anyway.',
        '`out[i]` is (product of everything left of `i`) × (product of everything right of `i`). Two lists, `left` and `right`, give an $O(n)$-time, $O(n)$-extra-space solution.',
        'Store the left products directly in `out`. Then sweep from the right with a single running variable for the right products.',
      ],
      bruteForce: {
        idea: 'For each index, multiply all the other elements.',
        code: `def product_except_self(a):
    n = len(a)
    out = []
    for i in range(n):
        p = 1
        for j in range(n):
            if j != i:
                p *= a[j]
        out.append(p)
    return out`,
        time: '$O(n²)$', space: '$O(1)$ auxiliary (the output is $O(n)$)',
      },
      optimized: {
        idea: 'Left products in the output list; right products in one running variable.',
        code: `def product_except_self(a):
    n = len(a)
    out = [1] * n
    left = 1
    for i in range(n):               # out[i] = product of a[:i]
        out[i] = left
        left *= a[i]
    right = 1
    for i in range(n - 1, -1, -1):   # multiply in the product of a[i+1:]
        out[i] *= right
        right *= a[i]
    return out`,
        time: '$O(n)$', space: '$O(1)$ auxiliary (the output is $O(n)$)',
      },
      whyItWorks: [
        { t: 'p', text: '**First loop. Invariant:** at the start of iteration `i`, `left` is the product of `a[:i]` (empty product 1 at $i = 0$). The loop writes it to `out[i]` and multiplies in `a[i]`. So afterwards `out[i]` = product of `a[:i]` for every `i`.' },
        { t: 'p', text: '**Second loop. Invariant:** at the start of iteration `i` (going down from $n − 1$), `right` is the product of `a[i+1:]`. Multiplying it into `out[i]` makes `out[i]` = product of `a[:i]` × product of `a[i+1:]` = the product of every element except `a[i]`. Then `right *= a[i]` restores the invariant for `i - 1`. ∎' },
        { t: 'p', text: '**Space, precisely.** Version with separate `left` and `right` lists: $O(n)$ auxiliary plus $O(n)$ output. This version: the output list (required by the problem, not counted) plus two integers, so $O(1)$ auxiliary. The brute force is also $O(1)$ auxiliary but $O(n²)$ time. Division would fail with zeros (`[-1, 1, 0, -3, 3]`: the total product is 0, yet `out[2]` is 9), which is one reason the problem forbids it. With values bounded by 30 in absolute value, the products here can still grow to many digits; in a fixed-width language the problem would also promise that answers fit in 32 bits.' },
      ],
      tests: [
        { input: 'product_except_self([1, 2, 3, 4])', expected: '[24, 12, 8, 6]' },
        { input: 'product_except_self([-1, 1, 0, -3, 3])', expected: '[0, 0, 9, 0, 0]' },
        { input: 'product_except_self([2, 3])', expected: '[3, 2]' },
        { input: 'product_except_self([0, 0])', expected: '[0, 0]' },
      ],
    },
  },

  // M — summary sheet
  summary: {
    keyIdeas: [
      '**Space complexity** = the peak memory in use at any one moment, as a function of $n$, in cells (numbers, references, characters). Default: worst case, order of growth.',
      'Input + **auxiliary** + output. "$O(1)$ space" normally means auxiliary; say whether the output counts.',
      'Space comes from **new objects**: slices, copies, `a + b`, comprehensions, `set`/`dict`, `sorted`, string building. Assignment (`b = a`) copies nothing. `range`, generators, `enumerate` and `zip` are lazy: $O(1)$.',
      '**Peak, not total:** CPython frees an object when its last reference goes. A list rebuilt each iteration is $O(n)$ space even after $n²$ total allocation. Anything still referenced keeps counting.',
      '**Call stack:** space = max depth × frame size. Recursion on $n − 1$: $O(n)$ (and `RecursionError` past about 1,000). Recursion on $n // 2$: $O(log n)$.',
      'Slices inside recursion multiply: `f(a[1:])` is $O(n²)$ time *and* space. Pass indices.',
      '**In place** = transform the input with $O(1)$ (sometimes $O(log n)$) extra. It changes the caller\'s data; ask first. `a.sort()` is in place but not $O(1)$; `a[:] = …` builds a copy first.',
      '**Time–space trade-offs:** sets and dicts, prefix sums and caches buy time with memory; streaming and rolling variables buy memory with passes or recomputation. State both complexities.',
      'Space ≤ time: every cell used must be written. Real Python costs: about 36 bytes per int in a list, 8 bytes per reference, 56-byte list header (64-bit CPython).',
      '[Advanced] "$O(1)$ space" means $O(1)$ words of about $log n$ bits; growing Python integers (products, powers) can break it. Streaming algorithms such as Boyer–Moore use $O(1)$ space in one pass.',
    ],
    complexity: [
      { operation: 'Few variables', space: '$O(1)$', why: 'Fixed number of cells.' },
      { operation: 'Set / dict of seen values', space: '$O(n)$', why: 'One entry per distinct value.' },
      { operation: 'Recursion on $n − 1$ / on $n // 2$', space: '$O(n)$ / $O(log n)$', why: 'Depth × constant frame.' },
      { operation: 'Recursion with slices', space: '$O(n²)$', why: 'Every waiting frame holds its own copy.' },
      { operation: 'In-place reverse, rotate, merge from the back', space: '$O(1)$', why: 'Indices and a swap.' },
    ],
    templates: [
      { id: 'tpl-measure', title: 'Measure peak memory', code: `import tracemalloc

tracemalloc.start()
result = solve(data)
current, peak = tracemalloc.get_traced_memory()
tracemalloc.stop()
print(f"peak: {peak / 1024:.0f} KiB")` },
      { id: 'tpl-rolling', title: 'Replace a table by rolling variables', code: `# Before: O(n) space
# f = [0] * (n + 1); f[1] = 1
# for i in range(2, n + 1): f[i] = f[i - 1] + f[i - 2]

# After: O(1) space, because each value needs only the previous two
prev, cur = 0, 1
for _ in range(n):
    prev, cur = cur, prev + cur
# prev is the n-th value` },
      { id: 'tpl-index-recursion', title: 'Recursion with indices instead of slices', code: `def solve(a, lo, hi):        # work on a[lo..hi] without copying
    if lo > hi:
        return base_value
    mid = (lo + hi) // 2
    left = solve(a, lo, mid - 1)
    right = solve(a, mid + 1, hi)
    return combine(left, a[mid], right)` },
    ],
  },

  flashcards: [
    { id: 'fc-space-def', front: 'What does space complexity measure?', back: 'The peak memory in use at any one moment, as a function of input size $n$.' },
    { id: 'fc-three-parts', front: 'Input, auxiliary, output space?', back: 'The input itself; everything extra used while running (variables, containers, stack); the result returned. "$O(1)$ space" usually means auxiliary.' },
    { id: 'fc-peak', front: 'A loop rebuilds an $n$-element list on each of $n$ iterations. Space?', back: '$O(n)$: only one list is alive at a time. ($O(n²)$ time.)' },
    { id: 'fc-assign', front: 'Space of `b = a` for a list `a`?', back: '$O(1)$: a new reference to the same list, no copy.' },
    { id: 'fc-lazy', front: 'Which of `range(n)`, `list(range(n))`, `(x for x in a)`, `[x for x in a]` use $O(1)$ space?', back: '`range(n)` and the generator expression. The other two store $n$ items.' },
    { id: 'fc-stack', front: 'Stack space of recursion?', back: 'Maximum depth × frame size. On $n − 1$: $O(n)$. On $n // 2$: $O(log n)$.' },
    { id: 'fc-limit', front: 'Python\'s default recursion limit?', back: 'About 1,000 nested calls (`sys.getrecursionlimit()`); beyond it, `RecursionError`.' },
    { id: 'fc-slice-rec', front: 'Space of `def f(a): … f(a[1:])`?', back: '$O(n²)$: each of $n$ waiting frames holds its own slice.' },
    { id: 'fc-in-place', front: 'What does "in place" mean, and what does it cost?', back: 'Transforming the input with $O(1)$ (sometimes $O(log n)$) extra space. The caller\'s data changes.' },
    { id: 'fc-sort-space', front: 'Auxiliary space of `sorted(a)` and `a.sort()`?', back: '`sorted`: $O(n)$ new list. `a.sort()`: in place, but up to $n/2$ buffer references.' },
    { id: 'fc-space-time', front: 'Can an $O(n)$-time algorithm use $O(n²)$ space?', back: 'No: every cell used must be written, and each write is a step.' },
    { id: 'fc-int-size', front: 'About how much memory does a list of $10⁶$ distinct ints take in 64-bit CPython?', back: 'About 36 MB: 8 bytes per reference + about 28 bytes per int object.' },
    { id: 'fc-boyer-moore', front: 'Boyer–Moore majority vote: state and space?', back: 'A candidate and a counter; equal values add, different values cancel. $O(1)$ space, one pass; needs a guaranteed majority (or a check pass).' },
  ],
};
