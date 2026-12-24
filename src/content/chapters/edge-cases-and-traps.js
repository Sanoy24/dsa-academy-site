// Chapter · Edge Cases and Common Traps [Essential]. Data only (schema v1).
// Builds on interview-code.
// Contents: an edge-case checklist by input type; off-by-one reasoning from half-open intervals and
// loop invariants; duplicates; fixed-width overflow versus Python integers; Python-specific traps,
// each with a runnable failing example and a fix. Static diagrams only.

const A = (values, highlight, pointers) => ({ kind: 'array', values, ...(highlight ? { highlight } : {}), ...(pointers ? { pointers } : {}) });
const p = (text) => ({ t: 'p', text });
const h = (text) => ({ t: 'h', text });
const code = (src, caption) => ({ t: 'code', code: src, ...(caption ? { caption } : {}) });
const table = (head, rows, caption) => ({ t: 'table', head, rows, ...(caption ? { caption } : {}) });
const call = (tone, title, blocks) => ({ t: 'callout', tone, title, blocks });
const list = (items, ordered) => ({ t: 'list', items, ...(ordered ? { ordered: true } : {}) });
const no = (text, why) => ({ text, correct: false, why });
const yes = (text, why) => ({ text, correct: true, why });

export default {
  schemaVersion: 1,
  id: 'edge-cases-and-traps',

  // A — objectives
  objectives: [
    'Go through a fixed **checklist by input type** and turn each item into a test.',
    'Decide loop bounds from **half-open intervals** and invariants instead of adjusting them by trial.',
    'State what your solution does with **duplicates**, ties and repeated answers.',
    'Explain **overflow** in fixed-width languages, why Python integers do not overflow, and what that hides.',
    'Recognise and fix the Python traps: aliasing, mutable defaults, recursion depth, negative `//` and `%`, float comparison, mutation during iteration.',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'interview-code': 'You need dry runs, a small targeted test set and the debugging procedure.',
  },

  // C — intro
  intro: [
    p('A lift that works with one to seven passengers is not finished. What happens with none, with eight, or when two buttons are pressed at once? These are **edge cases**: inputs at the boundary of what is allowed, where the ordinary reasoning stops applying.'),
    p('A **trap** is slightly different: a line that looks right but means something else in this language. Both are cheap to prevent when you have a list to walk through, and expensive to discover when someone else finds them.'),
    { t: 'predict', prompt: 'In Python, what does `-7 // 2` evaluate to?', accept: ['-4'], numeric: true, explain: 'It is **−4**. `//` rounds **down** (towards minus infinity), not towards zero. Code ported from C, Java or Go, where −7 / 2 is −3, silently changes meaning.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'checklist', title: 'The checklist, by input type', label: 'essential',
      blocks: [
        p('Do this after you have restated the problem and **before** you write code: walk the row for each input type, and for each entry either say what should happen or ask.'),
        table(['Input', 'Check', 'Typical failure'], [
          ['any list', 'empty; one item; two items', '`values[0]` on an empty list'],
          ['any list', 'all equal; already sorted; reversed', 'ties lose or duplicate an answer'],
          ['integers', 'zero, negative, very large', '"best = 0" when all values are negative'],
          ['index or `k`', '0, 1, `n`, larger than `n`', 'slice silently shorter than expected'],
          ['string', 'empty; one character; spaces; upper/lower case; non-letters', 'splitting gives empty pieces'],
          ['grid', 'no rows; one row; one column; not square', 'swapping rows and columns'],
          ['linked list', 'empty; one node; change at the head', 'losing the head'],
          ['tree', 'empty; one node; a single long chain', 'recursion depth'],
          ['graph', 'no edges; disconnected; self-loop; cycle; repeated edge', 'infinite loop, unvisited parts'],
          ['intervals', 'touching ends; nested; unsorted; zero length', '`<` versus `<=`'],
        ]),
        p('Two further questions apply to every problem: **can there be no answer** (and what do you return then), and **can there be several** (and which do you return)?'),
        call('counterexample', 'The sentinel that is also a value', [
          p('A function returns the largest value and starts with `best = 0`:'),
          code(`def largest(values):
    best = 0
    for value in values:
        best = max(best, value)
    return best

print(largest([-5, -2, -9]))                   # 0`),
          p('0 is not in the list. Start from the first element, or from `float("-inf")` when the list may be empty and that is a meaningful result, or return `None`. The rule: a sentinel must be a value that **cannot occur** as data, or must be tested for explicitly.'),
        ]),
      ],
    },
    {
      id: 'off-by-one', title: 'Off-by-one: think in half-open ranges', label: 'essential',
      blocks: [
        p('An **off-by-one error** is a bound that is wrong by one: one element too few, too many, or an index one past the end. The cure is one convention used everywhere. A **half-open** range `[lo, hi)` includes `lo` and excludes `hi`; Python’s `range(lo, hi)` and `values[lo:hi]` already follow it.'),
        table(['Fact about [lo, hi)', 'Why it helps'], [
          ['it has `hi − lo` items', 'no `+1` to remember'],
          ['it is empty exactly when `lo == hi`', 'the loop condition is `lo < hi`'],
          ['`[lo, mid)` + `[mid, hi)` = `[lo, hi)`', 'splits lose and repeat nothing'],
          ['the whole list is `[0, n)`', 'one convention for start and end'],
        ]),
        figureIntervals(),
        p('Count things with the same care. There are `n − k + 1` windows of size `k` in a list of `n` (start positions `0 … n − k`), `n − 1` gaps between `n` items, and `b − a + 1` integers from `a` to `b` **inclusive**. When unsure, test the smallest case: for `n = 3, k = 3` there is exactly one window.'),
        h('Bounds from the invariant: first position with value ≥ x'),
        p('State it first: "everything in `values[0 … lo)` is less than x, and everything in `values[hi … n)` is at least x". Start with `lo = 0, hi = n`: both claimed ranges are empty, so it is true. The loop ends when `lo == hi`, and then the two ranges cover the list.'),
        code(`def first_at_least(values, x):
    lo, hi = 0, len(values)
    while lo < hi:
        mid = (lo + hi) // 2          # lo <= mid < hi
        if values[mid] < x:
            lo = mid + 1              # mid belongs to the small side
        else:
            hi = mid                  # mid belongs to the large side
    return lo

data = [2, 4, 4, 4, 7]
print(first_at_least(data, 4), first_at_least(data, 5), first_at_least(data, 9))   # 1 4 5
print(first_at_least([], 1))                                                       # 0`),
        list([
          '**Termination:** `mid < hi`, so `hi = mid` shrinks the range, and `lo = mid + 1` does too.',
          '**Correct update:** `mid` itself is moved to a side only when its value proves it belongs there.',
          '**No special cases:** the empty list and "x larger than everything" (answer `n`) come out of the same lines.',
        ]),
        p('`hi = mid - 1` would be wrong here. It claims that `values[mid - 1]` is also at least x, which nobody has checked. For [1, 3] and x = 3, `mid` is 1, `hi` becomes 0 and the function returns 0 instead of 1. With `hi = mid`, position `mid` is already outside the unknown range and can still be returned, because the answer is `lo == hi`.'),
      ],
    },
    {
      id: 'duplicates', title: 'Duplicates and ties', label: 'essential',
      blocks: [
        p('A **duplicate** is a value that occurs more than once. Many solutions are correct only for distinct values, and interviewers often ask "what if there are repeats?" Decide each of these:'),
        list([
          'Does an answer count **positions** or **distinct values**? "Third largest" of [2, 2, 1] is different under the two readings.',
          'Must results be **unique**? Two-sum pairs or subsets from a list with repeats need a skip rule.',
          'May the **same element** be used twice? `values[i] + values[i]` is often forbidden.',
          'Which of **equal** candidates wins: first, last, any? This decides `<` versus `<=`.',
        ]),
        code(`def two_sum_wrong(values, target):
    index_of = {v: i for i, v in enumerate(values)}
    for i, v in enumerate(values):
        if target - v in index_of:
            return [i, index_of[target - v]]

def two_sum(values, target):
    index_of = {}
    for i, v in enumerate(values):
        if target - v in index_of:          # only earlier positions
            return [index_of[target - v], i]
        index_of[v] = i

print(two_sum_wrong([3, 2, 4], 6))          # [0, 0]
print(two_sum([3, 2, 4], 6), two_sum([3, 3], 6))     # [1, 2] [0, 1]`),
        p('The wrong version uses index 0 twice, because the lookup table already contains the element itself. Looking up **before** inserting makes "a different, earlier element" true by construction.'),
      ],
    },
    {
      id: 'overflow', title: 'Overflow: fixed-width integers and Python', label: 'essential',
      blocks: [
        p('In Java, C++ and Go, an `int` or `int64` occupies a fixed number of bits. A signed 32-bit integer holds −2³¹ … 2³¹ − 1, about ±2.1 billion. A result outside that range does not grow: in Java and Go it **wraps around** to the other end; in C++ signed overflow is undefined behaviour, so nothing is promised.'),
        p('Python’s `int` has arbitrary precision: it grows as needed, limited by memory. So overflow cannot make your Python answer wrong. It can still matter: the problem may say "assume a 32-bit machine", the interviewer may ask about Java, and huge integers make arithmetic slower than O(1).'),
        p('We can imitate 32-bit signed wrap-around to see what a Java program would compute:'),
        code(`def to_int32(x):
    return (x + 2**31) % 2**32 - 2**31

lo, hi = 1_500_000_000, 2_000_000_000
print((lo + hi) // 2)                              # 1750000000
print(to_int32(lo + hi) // 2)                      # -397483648
print(to_int32(lo + (hi - lo) // 2))               # 1750000000
print(to_int32(-(-2**31)))                         # -2147483648`),
        list([
          '**Midpoint:** `(lo + hi) / 2` overflows for large indices; `lo + (hi - lo) / 2` cannot, since the difference fits.',
          '**Products and sums:** the area of two 10⁵ sides is 10¹⁰: use a 64-bit type before multiplying.',
          '**Negating or `abs` of the minimum:** 2³¹ does not exist in 32 bits, so `-(-2147483648)` stays negative.',
          '**Check before, not after:** to see whether `value * 10 + d` will exceed the maximum `M`, test `value > (M - d) // 10`. After the overflow, the information is gone.',
        ]),
        call('interview', 'What to say', [
          p('"Python integers do not overflow. In Java I would compute this sum in a `long`, because n can be 10⁵ and each value 10⁹, so the total can reach 10¹⁴."'),
        ]),
      ],
    },
    {
      id: 'aliasing', title: 'Python trap: two names, one object', label: 'essential',
      blocks: [
        p('Assignment binds a name to an object; it never copies (see [references](#memory-and-references)). `*` on a list repeats **references**.'),
        code(`grid = [[0] * 3] * 3          # three references to ONE row
grid[0][0] = 1
print(grid)                    # [[1, 0, 0], [1, 0, 0], [1, 0, 0]]

good = [[0] * 3 for _ in range(3)]
good[0][0] = 1
print(good)                    # [[1, 0, 0], [0, 0, 0], [0, 0, 0]]

path, results = [], []
for x in (1, 2):
    path.append(x)
    results.append(path)       # the same list, twice
print(results)                 # [[1, 2], [1, 2]]`),
        p('In the last loop, both entries of `results` are the one list `path`. In backtracking, store a copy: `results.append(path[:])`. A shallow copy copies the outer list only, so for nested lists copy each row (`[row[:] for row in grid]`).'),
        h('Mutable default arguments'),
        p('A default value is evaluated **once**, when the `def` statement runs, and shared by every later call that omits it.'),
        code(`def add(item, box=[]):
    box.append(item)
    return box

first = add('a')
second = add('b')
print(first, second, first is second)     # ['a', 'b'] ['a', 'b'] True

def add_fixed(item, box=None):
    if box is None:
        box = []
    box.append(item)
    return box

print(add_fixed('a'), add_fixed('b'))     # ['a'] ['b']`),
        p('This bites memoised helpers written as `def solve(i, memo={})`: the memo survives into the next test with a different input, and returns answers from the previous one.'),
      ],
    },
    {
      id: 'recursion', title: 'Python trap: recursion depth', label: 'essential',
      blocks: [
        p('Each call uses a stack frame, and CPython refuses to go deeper than a **recursion limit** (1,000 by default, see [recursion](#recursion)). A solution that is correct on small tests raises `RecursionError` on a chain of 10⁵ nodes.'),
        code(`def depth(n):
    return 0 if n == 0 else 1 + depth(n - 1)

def depth_loop(n):
    stack, total = [n], 0
    while stack:
        k = stack.pop()
        if k:
            total += 1
            stack.append(k - 1)
    return total

try:
    depth(100_000)
    print('ok')
except RecursionError:
    print('RecursionError')                # RecursionError
print(depth_loop(100_000))                 # 100000`),
        p('Fixes, in order of preference: rewrite with an explicit stack; or raise the limit with `sys.setrecursionlimit`, which does not enlarge the thread’s memory and can then crash the interpreter. Say which you would do when the input size allows deep recursion: a degenerate tree, a long linked list, a grid flood fill of 10⁶ cells.'),
      ],
    },
    {
      id: 'numbers', title: 'Python trap: negative division and floats', label: 'essential',
      blocks: [
        p('`a // b` is the **floor** of the quotient, and `a % b` has the sign of **b**, so that `a == (a // b) * b + a % b` always holds. C, Java and Go truncate towards zero instead, and their remainder has the sign of a.'),
        table(['Expression', 'Python', 'C / Java / Go'], [
          ['`7 // 2`, `7 % 2`', '3, 1', '3, 1'],
          ['`-7 // 2`, `-7 % 2`', '−4, 1', '−3, −1'],
          ['`7 // -2`, `7 % -2`', '−4, −1', '−3, 1'],
        ]),
        code(`def trunc_div(a, b):                  # like C: round towards zero
    q = abs(a) // abs(b)
    return q if (a < 0) == (b < 0) else -q

print(-7 // 2, -7 % 2)                  # -4 1
print(int(-7 / 2), trunc_div(-7, 2))    # -3 -3
print((-1 - 1) % 5)                     # 3
n = 10**18 + 1
print(int(n / 1), n)                    # 1000000000000000000 1000000000000000001`),
        p('Python’s `%` is convenient for circular indices: `(i - 1) % n` is never negative for `n > 0`. But `int(a / b)` is wrong for large integers, as the last line shows: `/` converts to a float, which holds only 53 bits of precision. Use `trunc_div` or `//`.'),
        h('Comparing floats'),
        p('A binary float cannot represent most decimal fractions exactly, so equal-looking results differ in the last bits.'),
        code(`import math

print(0.1 + 0.2 == 0.3)                              # False
print(0.1 + 0.2)                                     # 0.30000000000000004
print(math.isclose(0.1 + 0.2, 0.3))                  # True
print(math.isclose(1e-12, 0.0))                      # False
print(math.isclose(1e-12, 0.0, abs_tol=1e-9))        # True`),
        p('Compare with a tolerance. `math.isclose` uses a **relative** tolerance, which is useless near zero, so pass `abs_tol` there. Better, avoid floats: compare `a * d == c * b` instead of `a / b == c / d` (for nonzero denominators), use `math.isqrt` instead of `int(n ** 0.5)`, and keep money in cents.'),
      ],
    },
    {
      id: 'iteration', title: 'Python trap: changing a collection while looping over it', label: 'essential',
      blocks: [
        p('A list iterator only remembers an index. Removing an item shifts the rest left, so the next one is skipped.'),
        code(`def drop_evens_wrong(values):
    for v in values:
        if v % 2 == 0:
            values.remove(v)
    return values

def drop_evens(values):
    return [v for v in values if v % 2]

print(drop_evens_wrong([2, 4, 5, 6, 8]))    # [4, 5, 8]
print(drop_evens([2, 4, 5, 6, 8]))          # [5]

seen = {1: 'a', 2: 'b'}
try:
    for key in seen:
        del seen[key]
except RuntimeError as error:
    print(error)                            # dictionary changed size during iteration`),
        p('Fixes: build a new list; iterate over a copy (`for key in list(seen)`); or use the read/write-index loop from [writing code under pressure](#interview-code). Dicts and sets raise an error, lists fail silently, which is worse.'),
        h('Three smaller ones'),
        list([
          '`values.sort()` and `values.reverse()` return `None`; `sorted(values)` returns a new list.',
          '`is` compares identity, not value. Use `==` for numbers and strings; keep `is` for `None`.',
          'Truthiness: `if not x` is true for `None`, 0, `""` and `[]`. When 0 is a valid value, write `if x is None`.',
        ]),
      ],
    },
  ],

  // E — visuals
  visuals: [
    { diagram: A([2, 4, 4, 4, 7], [1, 2, 3, 4], { lo: 1, hi: 4 }), caption: 'The invariant of first_at_least for x = 4: cells before lo are smaller, cells from hi on are at least x. Unknown: indices lo … hi − 1.' },
    { diagram: A([0, 1, 2, 3, 4], [0, 1, 2], { lo: 0, hi: 3 }), caption: 'The half-open range [0, 3) holds 3 − 0 = 3 cells; cell 3 is outside.' },
    { diagram: { kind: 'grid', cells: [[1, 0, 0], [1, 0, 0], [1, 0, 0]], highlight: [[0, 0], [1, 0], [2, 0]] }, caption: 'After grid = [[0] * 3] * 3 and one assignment, grid[0][0] = 1: all three rows show the 1, because they are the same list.' },
  ],

  // F — code
  code: [
    {
      id: 'window', title: 'Guarding every boundary: best window sum',
      code: `def best_window_sum(values, k):
    n = len(values)
    if k <= 0 or k > n:
        return None                        # no window exists
    window = sum(values[:k])
    best = window                          # a real window, not 0
    for right in range(k, n):              # windows end at k .. n-1
        window += values[right] - values[right - k]
        best = max(best, window)
    return best

print(best_window_sum([-5, -2, -9], 2))    # -7
print(best_window_sum([4, 1], 2))          # 5
print(best_window_sum([4, 1], 3))          # None
print(best_window_sum([], 1))              # None`,
      walkthrough: [
        { lines: [3, 4], text: 'The cases without an answer are decided first, and the return value says so. `None` cannot be confused with a sum.' },
        { lines: [5, 6], text: 'The best starts as the first real window, so negative data works.' },
        { lines: [7, 9], text: 'There are n − k further windows, ending at indices k … n − 1. Each step adds the entering value and removes the leaving one.' },
      ],
      tests: [
        { input: 'best_window_sum([1], 1)', expected: '1' },
        { input: 'best_window_sum([1, 2, 3], 0)', expected: 'None' },
        { input: 'best_window_sum([3, -1, 3], 3)', expected: '5' },
      ],
    },
    {
      id: 'probe', title: 'An edge-input probe you can reuse',
      code: `def probe(function, inputs):
    report = []
    for data in inputs:
        try:
            outcome = function(list(data))     # copy: the function may mutate
        except Exception as error:
            outcome = type(error).__name__
        report.append(f'{data} -> {outcome}')
    return report

def average(values):
    return sum(values) / len(values)

LIST_EDGES = [[], [5], [2, 2, 2], [-3, -1]]

print(probe(average, LIST_EDGES[:2]))   # ['[] -> ZeroDivisionError', '[5] -> 5.0']`,
      walkthrough: [
        { lines: [1, 9], text: 'Each input is run on a copy and the outcome, a value or an exception name, is recorded next to it. Read the report and ask of each line: is that what the specification wants?' },
        { lines: [11, 16], text: 'The empty list is the first case to fail. Decide what an average of nothing means: raise a clear error, or return `None`.' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: '`first_at_least`', worst: '$O(log n)$', space: '$O(1)$', why: 'The range [lo, hi) at least halves each iteration.' },
      { operation: '`best_window_sum`', worst: '$O(n)$', space: '$O(k)$ for the first slice', why: 'One pass after summing k items; the slice copies k references. `sum(values[i] for i in range(k))` avoids it.' },
      { operation: '`values.remove(v)` in a loop', worst: '$O(n²)$', space: '$O(1)$', why: 'Each removal searches and shifts up to n items; a comprehension is $O(n)$.' },
      { operation: 'arithmetic on a b-bit Python int', worst: 'add $O(b)$, multiply more than $O(b)$', space: '$O(b)$', why: 'A big integer is stored in pieces that are processed one by one. For values that fit a machine word, treat it as constant.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Walking the checklist: "find the two smallest values"', level: 'easy',
      problem: [p('Return the two smallest values of a list, in ascending order.')],
      steps: [
        { text: '**Empty or one item:** there are not two values. Ask: raise, or return what exists? Say you return `None`.' },
        { text: '**Duplicates:** for [3, 3, 5] is the answer (3, 3) or (3, 5)? "Two smallest **values**" suggests positions; "distinct" would not. Ask.', state: A([3, 3, 5], [0, 1]) },
        { text: '**Negatives:** do not start with 0. Start with infinity or with the sorted first two items.' },
        { text: '**Code:** `if len(values) < 2: return None` and then `a, b = sorted(values[:2])`, followed by a loop over `values[2:]` updating a and b. `sorted(values)[:2]` is $O(n log n)$ but shorter; offer it.' },
        { text: '**Tests:** [], [1], [2, 1], [3, 3, 5], [-4, -9, 0].' },
      ],
      takeaway: 'The checklist produces questions before code and tests after it.',
    },
    {
      title: 'An off-by-one, settled by counting', level: 'medium',
      problem: [p('Print every substring of length k. The loop `for i in range(len(s) - k)` loses the last one. Why?')],
      steps: [
        { text: '**Count:** start positions are 0 … n − k inclusive, that is `n − k + 1` of them.', state: A(['a', 'b', 'c', 'd'], [2, 3]) },
        { text: '`range(n − k)` yields only `n − k` positions, so the window "cd" (n = 4, k = 2) is missed.' },
        { text: '**Fix:** `range(n - k + 1)`. **Boundary:** if k = n there is one window (start 0). If k > n, `range` of a non-positive number is empty, which is correct.' },
        { text: '**Test** "abcd", k = 2: ab, bc, cd. k = 4: abcd. k = 5: nothing.' },
      ],
      takeaway: 'Count the valid start positions, then write the range to produce that many.',
    },
    {
      title: 'Negative remainders in a prefix-sum problem', level: 'interview',
      problem: [p('Count subarrays whose sum is divisible by k, using prefix sums modulo k. A colleague’s Java solution fails on negative input, while the same lines in Python work. Explain.')],
      steps: [
        { text: 'Two prefixes with the **same remainder** differ by a multiple of k, so their subarray counts.' },
        { text: 'For prefix sums −1 and 4 with k = 5: Python gives −1 % 5 = 4 and 4 % 5 = 4, the same group.' },
        { text: 'Java gives −1 % 5 = −1, a different key from 4, so the pair is lost.' },
        { text: '**Fix in Java:** `((s % k) + k) % k`, which always lands in 0 … k − 1. Python needs nothing.' },
      ],
      takeaway: 'When a solution uses `%` as a key, ask what the language does with negatives.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'interview-pitfall', title: 'Listing edge cases but never testing them', blocks: [p('Saying "empty input" is not handling it. Run it through the code, out loud, and state the result.')] },
    { kind: 'misconception', title: '"More special cases make safer code"', blocks: [p('A special case is a second program to test. Prefer conventions (half-open ranges, sentinels that cannot be data) that make the edge case fall out of the general code, as in `first_at_least`.')] },
    { kind: 'mistake', title: 'Slices that hide an error', blocks: [p('`values[5:]` on a list of 3 is `[]`, not an error, and `values[-1]` on a non-empty list is the last item. A negative index computed by mistake silently reads from the end.')] },
    { kind: 'edge-case', title: 'Input order and mutation', blocks: [p('If you sort the input, the caller’s list changes and original indices are lost. Use `sorted(values)` or remember positions, and say which you do.')] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'binary-search', note: 'Half-open bounds and a stated invariant remove nearly all boundary guesswork.' },
    { pattern: 'intervals', note: 'Decide whether touching intervals overlap before choosing `<` or `<=`.' },
    { pattern: 'backtracking', note: 'Copy the path when you store it; otherwise every result is the same list.' },
    { pattern: 'prefix-sum', note: 'Seed the count of the empty prefix, and check the sign of remainders.' },
    { pattern: 'math', note: 'Overflow, negative division and float precision are its usual traps.' },
  ],

  // K — problems
  problems: [
    {
      id: 'edge-cases-and-traps/third-max', title: 'Third largest distinct value', level: 'beginner', patterns: ['math'],
      statement: [p('Return the third largest **distinct** value of a non-empty list; if there are fewer than three distinct values, return the largest.')],
      examples: [{ input: 'values = [2, 2, 3, 1]', output: '1' }],
      constraints: ['$1 ≤ n ≤ 10⁴$', 'Any 32-bit integers, including −2³¹.'],
      hints: [
        'What should a repeat of the current largest do?',
        'Keep three variables: first, second, third, starting as "nothing".',
        'Do not use a number as "nothing": `None` can never be data.',
      ],
      bruteForce: {
        idea: 'Remove duplicates, sort, index from the end.',
        code: `def third_max(values):
    distinct = sorted(set(values), reverse=True)
    return distinct[2] if len(distinct) >= 3 else distinct[0]`,
        time: '$O(n log n)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Keep the three best distinct values seen.',
        code: `def third_max(values):
    first = second = third = None
    for v in values:
        if v in (first, second, third):
            continue
        if first is None or v > first:
            first, second, third = v, first, second
        elif second is None or v > second:
            second, third = v, second
        elif third is None or v > third:
            third = v
    return first if third is None else third`,
        time: '$O(n)$', space: '$O(1)$',
      },
      whyItWorks: [p('**Invariant:** first > second > third are the largest distinct values seen (missing ones are `None`). A repeat of one of them is skipped, so it cannot occupy two places. A new value slides in at its rank, pushing the smaller ones down. Testing `third is None` instead of truthiness matters when the third value is 0.')],
      tests: [
        { input: 'third_max([2, 2, 3, 1])', expected: '1' },
        { input: 'third_max([1, 2])', expected: '2' },
        { input: 'third_max([3, 3, 3])', expected: '3' },
        { input: 'third_max([2, 1, 0])', expected: '0' },
        { input: 'third_max([-2147483648, 1, 2])', expected: '-2147483648' },
      ],
    },
    {
      id: 'edge-cases-and-traps/perfect-square', title: 'Is it a perfect square?', level: 'easy', patterns: ['binary-search', 'math'],
      statement: [p('Return `True` if the positive integer `num` is the square of an integer, without using any square-root function. Aim for $O(log num)$.')],
      examples: [{ input: 'num = 16', output: 'True' }],
      constraints: ['$1 ≤ num ≤ 2³¹ − 1$'],
      hints: [
        'Which integers can be the root?',
        'Binary search the root in an inclusive range, or find the largest `r` with `r * r <= num`.',
        'Include `num = 1` in the range: the root can equal `num`.',
      ],
      bruteForce: {
        idea: 'Try every root in turn.',
        code: `def is_square(num):
    root = 1
    while root * root < num:
        root += 1
    return root * root == num`,
        time: '$O(√num)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'Binary search over the inclusive range of roots.',
        code: `def is_square(num):
    lo, hi = 1, num                     # the root, if any, is in [lo, hi]
    while lo <= hi:
        mid = (lo + hi) // 2
        square = mid * mid
        if square == num:
            return True
        if square < num:
            lo = mid + 1
        else:
            hi = mid - 1
    return False`,
        time: '$O(log num)$', space: '$O(1)$',
      },
      whyItWorks: [p('Squares increase with the root, so comparing `mid²` with `num` discards all roots on one side. The range is inclusive, matching `lo <= hi` and `mid ± 1`. It shrinks every step, so the loop ends. In a 32-bit language `mid * mid` overflows: compare `mid` with `num / mid` or use a 64-bit type; `int(num ** 0.5)` is not safe for very large integers because it goes through a float.')],
      tests: [
        { input: 'is_square(1)', expected: 'True' },
        { input: 'is_square(2)', expected: 'False' },
        { input: 'is_square(16)', expected: 'True' },
        { input: 'is_square(2147395600)', expected: 'True' },
        { input: 'is_square(2147483647)', expected: 'False' },
      ],
    },
    {
      id: 'edge-cases-and-traps/reverse-integer', title: 'Reverse the digits of a 32-bit integer', level: 'medium', patterns: ['math'],
      statement: [p('Reverse the digits of a signed 32-bit integer `x`, keeping the sign. Return 0 if the result leaves the signed 32-bit range. Assume the machine cannot store wider integers: check **before** the number gets too big.')],
      examples: [{ input: 'x = -120', output: '-21' }],
      constraints: ['$−2³¹ ≤ x ≤ 2³¹ − 1$'],
      hints: [
        'Work with `abs(x)` and restore the sign; Python’s `%` of a negative number would surprise you.',
        'Append digits: `result = result * 10 + digit`.',
        'Before appending, compare `result` with `(limit − digit) // 10`.',
      ],
      bruteForce: {
        idea: 'Reverse the decimal string, then range-check.',
        code: `def reverse_int(x):
    sign = -1 if x < 0 else 1
    result = sign * int(str(abs(x))[::-1])
    return result if -2**31 <= result <= 2**31 - 1 else 0`,
        time: '$O(d)$ for d digits', space: '$O(d)$',
      },
      optimized: {
        idea: 'Take digits one at a time and refuse the step that would overflow.',
        code: `def reverse_int(x):
    sign = -1 if x < 0 else 1
    limit = 2**31 - 1 if sign == 1 else 2**31
    x, result = abs(x), 0
    while x:
        x, digit = divmod(x, 10)
        if result > (limit - digit) // 10:
            return 0
        result = result * 10 + digit
    return sign * result`,
        time: '$O(d)$', space: '$O(1)$',
      },
      whyItWorks: [p('For integers, `result * 10 + digit > limit` is equivalent to `result > (limit − digit) // 10`, so the test is exact and no intermediate value exceeds the limit. The negative side gets the larger limit 2³¹. Trailing zeros of `x` become leading zeros and vanish.')],
      tests: [
        { input: 'reverse_int(123)', expected: '321' },
        { input: 'reverse_int(-120)', expected: '-21' },
        { input: 'reverse_int(0)', expected: '0' },
        { input: 'reverse_int(1534236469)', expected: '0' },
        { input: 'reverse_int(-2147483648)', expected: '0' },
        { input: 'reverse_int(1463847412)', expected: '2147483641' },
      ],
    },
    {
      id: 'edge-cases-and-traps/divide-integers', title: 'Divide without multiply, divide or modulo', level: 'hard', patterns: ['bit-manipulation', 'math'],
      statement: [p('Return `dividend / divisor` truncated towards zero, using only addition, subtraction and shifts. Clamp the result to the signed 32-bit range (only one input pair can leave it).')],
      examples: [{ input: 'dividend = -7, divisor = 3', output: '-2' }],
      constraints: ['$−2³¹ ≤ dividend, divisor ≤ 2³¹ − 1$', '`divisor` is not 0.'],
      hints: [
        'Decide the sign first and divide absolute values.',
        'Subtracting the divisor once per step is too slow for a quotient of 2³¹.',
        'Subtract the largest shifted divisor `divisor << k` that still fits, for k from high to low; add `1 << k` to the quotient.',
      ],
      bruteForce: {
        idea: 'Subtract repeatedly. Its running time is proportional to the quotient, so it is only usable for small quotients (the tests avoid −2³¹ / −1).',
        code: `def divide(dividend, divisor):
    negative = (dividend < 0) != (divisor < 0)
    a, b, q = abs(dividend), abs(divisor), 0
    while a >= b:
        a -= b
        q += 1
    q = -q if negative else q
    return max(-2**31, min(q, 2**31 - 1))`,
        time: '$O(|quotient|)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'Binary long division: try the powers of two from largest to smallest.',
        code: `def divide(dividend, divisor):
    negative = (dividend < 0) != (divisor < 0)
    a, b, q = abs(dividend), abs(divisor), 0
    for k in range(31, -1, -1):
        if (b << k) <= a:
            a -= b << k
            q += 1 << k
    q = -q if negative else q
    return max(-2**31, min(q, 2**31 - 1))`,
        time: '$O(32)$, that is $O(1)$ for 32-bit inputs', space: '$O(1)$',
      },
      whyItWorks: [p('The quotient `|dividend| // |divisor|` is at most 2³¹, so it has a binary form using bits 0 … 31. Going from high to low, bit k is set exactly when the remaining `a` still holds `b · 2ᵏ`; after processing bit k, `a < b · 2ᵏ`, so at the end `a < b`. Truncation towards zero comes from dividing magnitudes and then applying the sign, which `//` would not do. In a 32-bit language, `abs(−2³¹)` and `b << k` overflow: implementations work with negative values or a 64-bit type.')],
      tests: [
        { input: 'divide(10, 3)', expected: '3' },
        { input: 'divide(-7, 3)', expected: '-2' },
        { input: 'divide(7, -3)', expected: '-2' },
        { input: 'divide(0, 5)', expected: '0' },
        { input: 'divide(1000000, 1)', expected: '1000000' },
        { input: 'divide(-2147483648, -2147483648)', expected: '1' },
        { input: 'divide(2147483647, -1000000)', expected: '-2147' },
      ],
    },
    {
      id: 'edge-cases-and-traps/fraction-to-decimal', title: 'Fraction to recurring decimal', level: 'interview', patterns: ['hash-counting', 'math'],
      statement: [p('Return the decimal form of `numerator / denominator` as a string. If the fraction part repeats, enclose the repeating block in parentheses.')],
      examples: [
        { input: 'numerator = 4, denominator = 333', output: "'0.(012)'" },
        { input: 'numerator = -50, denominator = 8', output: "'-6.25'" },
      ],
      constraints: ['$−2³¹ ≤ numerator, denominator ≤ 2³¹ − 1$', '`denominator` ≠ 0', 'The answer is shorter than 10⁴ characters.'],
      hints: [
        'List the edge cases first: zero numerator, negative operands, no fraction part.',
        'Long division: the next digit depends only on the current remainder.',
        'So the digits repeat exactly when a remainder returns. Record where each remainder first appeared.',
      ],
      bruteForce: {
        idea: 'Long division, searching a list of earlier remainders for a repeat.',
        code: `def fraction_to_decimal(numerator, denominator):
    sign = '-' if numerator * denominator < 0 else ''
    n, d = abs(numerator), abs(denominator)
    whole, r = divmod(n, d)
    result, seen, digits = sign + str(whole), [], []
    if r == 0:
        return result
    while r and r not in seen:
        seen.append(r)
        digit, r = divmod(r * 10, d)
        digits.append(str(digit))
    if r:
        i = seen.index(r)
        digits.insert(i, '(')
        digits.append(')')
    return result + '.' + ''.join(digits)`,
        time: '$O(L²)$ for L digits', space: '$O(L)$',
      },
      optimized: {
        idea: 'The same, with a dict from remainder to digit position.',
        code: `def fraction_to_decimal(numerator, denominator):
    sign = '-' if numerator * denominator < 0 else ''
    n, d = abs(numerator), abs(denominator)
    whole, r = divmod(n, d)
    result = sign + str(whole)
    if r == 0:
        return result
    first_at, digits = {}, []
    while r and r not in first_at:
        first_at[r] = len(digits)
        digit, r = divmod(r * 10, d)
        digits.append(str(digit))
    if r:
        digits.insert(first_at[r], '(')
        digits.append(')')
    return result + '.' + ''.join(digits)`,
        time: '$O(L)$ expected, L ≤ |denominator| before a repeat', space: '$O(L)$',
      },
      whyItWorks: [p('Each digit and next remainder are a function of the current remainder alone. Remainders lie in 0 … d − 1, so within d steps one is 0 (the expansion ends) or one repeats, and from then on the digits cycle from the first position of that remainder. Edge cases: a zero numerator gives product 0, so no minus sign ("0", not "-0"); dividing magnitudes avoids floor behaviour on negatives.')],
      tests: [
        { input: 'fraction_to_decimal(1, 2)', expected: "'0.5'" },
        { input: 'fraction_to_decimal(2, 1)', expected: "'2'" },
        { input: 'fraction_to_decimal(4, 333)', expected: "'0.(012)'" },
        { input: 'fraction_to_decimal(1, 6)', expected: "'0.1(6)'" },
        { input: 'fraction_to_decimal(-50, 8)', expected: "'-6.25'" },
        { input: 'fraction_to_decimal(0, -3)', expected: "'0'" },
        { input: 'fraction_to_decimal(-1, -3)', expected: "'0.(3)'" },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'trace', id: 'kc-alias', prompt: [p('What does this print?')], code: `a = [[]] * 2
a[0].append(1)
print(a)`, answer: '[[1], [1]]', why: 'Both entries refer to the same inner list, so appending through one is visible through the other.' },
      { type: 'short', id: 'kc-mod', prompt: [p('In Python, what is `-13 % 5`?')], accept: ['2'], why: '−13 // 5 = −3 (floor), and −13 − (−3 · 5) = 2.' },
      { type: 'truefalse', id: 'kc-over', prompt: [p('Because Python integers do not overflow, a solution that sums 10⁵ values of size 10⁹ needs no comment about overflow in an interview.')], answer: false, why: 'The answer is right in Python, but saying that the total reaches 10¹⁴ and would need 64 bits elsewhere shows you know the range.' },
    ],
    mcqs: [
      { type: 'mcq', id: 'mcq-range', prompt: [p('How many start positions are there for windows of size k in a list of length n (1 ≤ k ≤ n)?')], options: [
        yes('$n − k + 1$', 'Starts run from 0 to n − k inclusive.'),
        no('$n − k$', 'That loses the last window; check n = k, which would give none.'),
        no('$n − 1$', 'That is the count of adjacent pairs, the case k = 2.'),
        no('$n − k − 1$', 'Two windows too few; n = k would be negative.'),
      ] },
      { type: 'mcq', id: 'mcq-default', prompt: [p('A memoised helper is declared `def best(i, memo={})`. What can go wrong?')], options: [
        yes('The memo is kept between calls on different inputs, returning stale answers.', 'The default dict is created once, at definition time.'),
        no('The dict is created anew at every call, so nothing is memoised.', 'It is the opposite: the same object is reused.'),
        no('Python rejects mutable defaults.', 'It accepts them without warning.'),
        no('Lookups in the dict become O(n).', 'A shared dict is still a hash table with expected O(1) lookups.'),
      ] },
      { type: 'mcq', id: 'mcq-remove', prompt: [p('Why does `for v in values: values.remove(v)` leave items behind?')], options: [
        yes('The iterator keeps an index; removal shifts the next item into the current slot, which is then skipped.', 'Each removal moves the remaining items one to the left.'),
        no('`remove` deletes only the last equal value.', 'It deletes the first equal value.'),
        no('Python copies the list before looping, so removals affect a copy.', 'It loops over the list itself.'),
        no('`remove` raises an error that is silently ignored.', 'No error occurs for a list.'),
      ] },
      { type: 'complexity', id: 'cx-remove', prompt: [p('Cost of removing all even numbers from a list of n with `while` loop calling `values.remove` for each?')], options: [
        yes('$O(n²)$', 'Each removal is a linear search plus a linear shift, and there can be n of them.'),
        no('$O(n)$', 'That is the cost of a comprehension, not of repeated `remove`.'),
        no('$O(n log n)$', 'No step is logarithmic.'),
        no('$O(1)$ per removal', 'Removal from the middle of a list must shift elements.'),
      ] },
    ],
    conceptual: [
      { id: 'con-half', question: 'Why do half-open ranges reduce off-by-one errors? Give three properties.',
        modelAnswer: [p('The length is hi − lo with no adjustment; the range is empty exactly when lo == hi, which gives the loop condition; splitting at mid gives [lo, mid) and [mid, hi) with no overlap and no gap; the whole list is [0, n). One convention for all bounds means fewer places to add or subtract one.')],
        rubric: ['Three correct properties.', 'Connects them to fewer adjustments.'] },
      { id: 'con-overflow', question: 'Your interviewer asks: "Would this binary search be correct in Java?" for `mid = (lo + hi) / 2` on an array of up to 2³⁰ elements. Answer.',
        modelAnswer: [p('With 2³⁰ elements, lo + hi can be nearly 2³¹ − 2, which still fits, so it is safe at that size. With up to 2³¹ − 1 elements, lo + hi can exceed the maximum and wrap to a negative number, giving a bad index. lo + (hi − lo) / 2 is safe at every size, so I would write that.')],
        rubric: ['States the actual limit rather than saying "it overflows" without looking.', 'Gives the safe form.'] },
      { id: 'con-sentinel', question: 'When is a sentinel value safe, and when is it a bug?',
        modelAnswer: [p('It is safe when it cannot occur in the data and the code never confuses it with data: None for "no value yet", or infinity for a minimum when all data are finite numbers. It is a bug when a legal input can equal it, such as 0 or −1 with negative numbers, or when a truthiness test treats a valid 0 as missing.')],
        rubric: ['The "cannot occur" rule.', 'An example of each.'] },
    ],
    codingExercises: [
      { id: 'ex-rotate', prompt: [p('Write `rotate(values, k)`: a new list rotated right by `k` positions. `k` may be negative, zero or larger than the length; the list may be empty.')],
        starterCode: `def rotate(values, k):
    pass  # your code here`,
        solution: `def rotate(values, k):
    n = len(values)
    if n == 0:
        return []
    k %= n                       # 0 <= k < n, also for negative k
    return values[n - k:] + values[:n - k]`,
        tests: [{ input: 'rotate([1, 2, 3], 1)', expected: '[3, 1, 2]' }, { input: 'rotate([1, 2, 3], -1)', expected: '[2, 3, 1]' }, { input: 'rotate([1, 2, 3], 3)', expected: '[1, 2, 3]' }, { input: 'rotate([1, 2], 0)', expected: '[1, 2]' }, { input: 'rotate([], 4)', expected: '[]' }] },
      { id: 'ex-grid', prompt: [p('Write `make_grid(rows, cols)` returning a zero-filled grid whose rows are independent lists. `rows` or `cols` may be 0.')],
        starterCode: `def make_grid(rows, cols):
    return [[0] * cols] * rows   # wrong: fix it`,
        solution: `def make_grid(rows, cols):
    return [[0] * cols for _ in range(rows)]`,
        tests: [{ input: 'make_grid(0, 3)', expected: '[]' }, { input: 'make_grid(2, 0)', expected: '[[], []]' }, { input: '(lambda g: (g[0].__setitem__(0, 1), g)[1])(make_grid(2, 2))', expected: '[[1, 0], [0, 0]]' }] },
    ],
    masteryChallenge: {
      id: 'edge-cases-and-traps/valid-number', title: 'Validate a number string', level: 'interview', patterns: ['two-pointers'],
      statement: [p('Return whether `s` is a number: an optional sign; then digits with at most one `.` and at least one digit; then optionally `e` or `E`, an optional sign, and at least one digit. Nothing else, and no spaces. **Challenge:** before writing code, list twelve strings you will test, half of them invalid.')],
      examples: [{ input: "s = '-.9e+3'", output: 'True' }],
      constraints: ['$1 ≤ len(s) ≤ 20$', 'Letters, digits, `+`, `-`, `.`, spaces.'],
      hints: [
        'List the pieces of the grammar and which are optional.',
        'Split at the exponent marker: the left part may have a dot, the right part must be an integer.',
        'Watch ".", "e3", "1e", "+-1" and "1.e2".',
      ],
      bruteForce: {
        idea: 'Split at the exponent marker and validate each part with helpers.',
        code: `def all_digits(text):
    return len(text) > 0 and all(c in '0123456789' for c in text)

def unsigned(text):
    return text[1:] if text[:1] in ('+', '-') else text

def is_number(s):
    lowered = s.replace('E', 'e')
    mantissa, marker, exponent = lowered.partition('e')
    body = unsigned(mantissa)
    if not all_digits(body.replace('.', '', 1)):
        return False
    return not marker or all_digits(unsigned(exponent))`,
        time: '$O(n)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'One pass with a few flags, no copies.',
        code: `def is_number(s):
    digits = dot = exponent = False
    for i, c in enumerate(s):
        if c in '0123456789':
            digits = True
        elif c in '+-':
            if i > 0 and s[i - 1] not in 'eE':
                return False
        elif c == '.':
            if dot or exponent:
                return False
            dot = True
        elif c in 'eE':
            if exponent or not digits:
                return False
            exponent, digits = True, False
        else:
            return False
    return digits`,
        time: '$O(n)$', space: '$O(1)$',
      },
      whyItWorks: [p('A sign is legal only at the start or right after the marker. A dot is legal once and only before the marker. The marker is legal once and only after a digit; it resets `digits`, so the final `return digits` demands a digit in the exponent, or in the mantissa when there is no marker. This covers "." (no digit), "1." and ".5" (legal), "e3" and "1e" (rejected).')],
      tests: [
        { input: "is_number('0')", expected: 'True' },
        { input: "is_number('-.9e+3')", expected: 'True' },
        { input: "is_number('1.')", expected: 'True' },
        { input: "is_number('2E10')", expected: 'True' },
        { input: "is_number('.')", expected: 'False' },
        { input: "is_number('e3')", expected: 'False' },
        { input: "is_number('1e')", expected: 'False' },
        { input: "is_number('+-1')", expected: 'False' },
        { input: "is_number('99e2.5')", expected: 'False' },
        { input: "is_number('1a')", expected: 'False' },
        { input: "is_number(' 1')", expected: 'False' },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      'Walk the checklist by input type; for each item decide the behaviour, then test it.',
      'Use half-open ranges: length `hi − lo`, empty when `lo == hi`, splits `[lo, mid)` and `[mid, hi)`.',
      'Choose loop bounds from a stated invariant, not by trial.',
      'Decide about duplicates, ties and "no answer" explicitly.',
      'Fixed-width integers wrap or are undefined; Python integers grow. Check limits **before** the operation.',
      'Python: copy when storing, `None` for mutable defaults, explicit stacks for deep recursion, `//` floors, compare floats with a tolerance, never mutate what you iterate over.',
    ],
    complexity: [
      { operation: 'half-open binary search', worst: '$O(log n)$', space: '$O(1)$', why: 'The range halves.' },
      { operation: 'filter by comprehension', worst: '$O(n)$', space: '$O(n)$', why: 'One pass, new list.' },
    ],
    templates: [
      { id: 'tpl-lower', title: 'First index with value ≥ x (half-open)', code: `def first_at_least(values, x):
    lo, hi = 0, len(values)
    while lo < hi:
        mid = (lo + hi) // 2
        if values[mid] < x:
            lo = mid + 1
        else:
            hi = mid
    return lo` },
      { id: 'tpl-div', title: 'C-style division and safe midpoint', code: `def trunc_div(a, b):
    q = abs(a) // abs(b)
    return q if (a < 0) == (b < 0) else -q

def mid_of(lo, hi):
    return lo + (hi - lo) // 2` },
    ],
  },

  flashcards: [
    { id: 'fc-half', front: 'Items in [lo, hi)?', back: '`hi − lo`; empty when `lo == hi`.' },
    { id: 'fc-windows', front: 'Windows of size k in n items?', back: '`n − k + 1`.' },
    { id: 'fc-floor', front: '`-7 // 2` and `-7 % 2` in Python?', back: '−4 and 1.' },
    { id: 'fc-default', front: 'Mutable default argument bug?', back: 'One object shared by all calls; use `None` and create inside.' },
    { id: 'fc-grid', front: 'Correct way to build a grid?', back: '`[[0] * cols for _ in range(rows)]`.' },
    { id: 'fc-float', front: 'Comparing floats?', back: '`math.isclose`, with `abs_tol` near zero; or avoid floats.' },
    { id: 'fc-mid', front: 'Overflow-safe midpoint?', back: '`lo + (hi - lo) // 2`.' },
  ],
};

function figureIntervals() {
  return { t: 'figure', diagram: { kind: 'array', values: [0, 1, 2, 3, 4, 5], highlight: [2, 3, 4], pointers: { lo: 2, hi: 5 } }, caption: 'The half-open range [2, 5) holds the three cells 2, 3, 4. Cell 5 is the first one outside.' };
}
