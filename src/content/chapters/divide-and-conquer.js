// Chapter 31 · Divide and Conquer. Data only (schema v1).
// Chapter 11 (analyzing-recursion) owns recurrences and the Master Theorem, and already has the
// max-subarray and count-inversions problems; this chapter is about DESIGNING divide-and-conquer
// algorithms: splitting, the combine step, strengthening the return value, and when not to use it.

import { TREE } from '../snippets.js';

const A = (values, highlight = [], pointers = {}) => ({ kind: 'array', values, highlight, pointers });

// Recursion tree of max-subarray with four return values on [2, −5, 3, 1].
const MS_TREE = {
  kind: 'tree', root: 'r', highlight: ['r'], nodes: [
    { id: 'r', label: 'b=4', children: ['L', 'R'] },
    { id: 'L', label: 'b=2', children: ['a', 'b'] },
    { id: 'R', label: 'b=4', children: ['c', 'd'] },
    { id: 'a', label: '2' }, { id: 'b', label: '−5' }, { id: 'c', label: '3' }, { id: 'd', label: '1' },
  ],
};

// Karatsuba: three half-size products instead of four.
const KARA = {
  kind: 'tree', root: 'r', highlight: ['m'], nodes: [
    { id: 'r', label: 'x·y', children: ['ac', 'm', 'bd'] },
    { id: 'ac', label: 'ac' }, { id: 'm', label: 'mid' }, { id: 'bd', label: 'bd' },
  ],
};

export default {
  schemaVersion: 1,
  id: 'divide-and-conquer',

  // A — objectives
  objectives: [
    'Recognise the three steps of divide and conquer (divide, conquer, combine), write the recursive skeleton, and prove a divide-and-conquer algorithm correct by strong induction.',
    'Turn a divide-and-conquer design into a recurrence and predict its running time, including what unbalanced splits and an expensive combine step cost.',
    'Design the combine step: find the answers that "cross" the split, and **strengthen the return value** so the combine becomes cheap.',
    'Explain how Karatsuba multiplication and the closest-pair algorithm beat the obvious method by changing the number of subproblems or bounding the combine work. [Advanced]',
    'Tell when divide and conquer is the wrong tool: overlapping subproblems (use dynamic programming), a simple linear scan, or splits that do not shrink the problem.',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'recursion': 'You need base cases, trusting the recursive call, strong induction as the proof method, and passing indices instead of slices.',
    'analyzing-recursion': 'You need to write a recurrence from code and solve it with the recursion tree or the Master Theorem: $aT(n/b) + Θ(nᵈ)$ compares $a$ with $bᵈ$.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'A teacher has 600 exam papers to rank. Alone, comparing everyone with everyone, it would take weeks. Instead she splits the pile between two assistants, who split theirs again, until each helper holds a single paper. Then the ranked piles come back up: each helper merges two ranked piles into one. Nobody ever does much work, and the whole job takes a day. The plan has three steps: **divide** the problem into smaller ones of the same kind, **conquer** them recursively, and **combine** their answers.' },
    { t: 'p', text: 'That is divide and conquer, the design idea behind merge sort, quick sort, binary search, fast multiplication of huge numbers, the fast Fourier transform and many geometry algorithms. Chapter 11 taught how to **analyze** such algorithms with recurrences. This chapter is about **designing** them: how to split, what the combine step must handle, and the trick of returning more than the question asks so that combining becomes cheap.' },
    { t: 'predict', prompt: 'An algorithm splits a problem of size $n$ into a piece of size 1 and a piece of size $n − 1$, solves both recursively, and combines them with $n$ steps of work. Is its running time $Θ(n log n)$ or $Θ(n²)$?', accept: ['n^2', 'n²', 'θ(n^2)', 'Θ(n²)', 'theta(n^2)', 'n2', 'quadratic'], placeholder: 'Θ(…)', explain: '**$Θ(n²)$.** The recursion goes $n$ levels deep and the combine costs $n + (n − 1) + … + 2 ≈ n²/2$. Splitting only helps when the pieces are a constant fraction of $n$: with halves the same combine gives $Θ(n log n)$. This is exactly why quick sort with a bad pivot is quadratic.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'paradigm', title: 'Divide, conquer, combine', label: 'essential',
      blocks: [
        { t: 'p', text: 'A divide-and-conquer algorithm for a problem on input $P$:' },
        { t: 'list', ordered: true, items: [
          '**Base case:** if $P$ is small enough (often one item or none), solve it directly.',
          '**Divide:** split $P$ into subproblems $P₁, …, P_a$ of the **same kind**, each a constant fraction smaller (often two halves).',
          '**Conquer:** solve each subproblem recursively.',
          '**Combine:** build the answer for $P$ from the subproblems\' answers.',
        ] },
        { t: 'p', text: 'Different algorithms put the work in different steps. **Merge sort** divides trivially (cut in the middle) and does its work in the combine (merging). **Quick sort** does its work in the divide (partitioning around a pivot) and its combine is empty. **Binary search** discards one half, so it has a single subproblem; algorithms with one subproblem are often called **decrease and conquer**, and they are the special case $a = 1$.' },
        { t: 'callout', tone: 'proof', title: 'How to prove a divide-and-conquer algorithm correct', blocks: [
          { t: 'p', text: 'Use **strong induction on the input size** (chapter 10). (1) The base cases return correct answers. (2) Assume the algorithm is correct on every input smaller than $n$. The subproblems are smaller, so their answers are correct; show that the combine step turns correct sub-answers into a correct answer for $P$. (3) Termination: every subproblem is strictly smaller, and sizes are non-negative integers. The work of the proof is almost always step 2, and it usually comes down to one question: **does the combine account for every possible answer, including those that use pieces from more than one subproblem?**' },
        ] },
        { t: 'p', text: 'Listing 1 shows the skeleton on the simplest example, the maximum of a list. It makes $n − 1$ comparisons, exactly as many as a loop: divide and conquer does not always save work. What it buys here is **independence**: the two halves can be computed in parallel, so with enough processors the time is the recursion depth, $⌈log₂ n⌉$ rounds. Parallel reductions, MapReduce and GPU sums all use this shape.' },
      ],
    },
    {
      id: 'analysis', title: 'From design to running time', label: 'essential',
      blocks: [
        { t: 'p', text: 'The design fixes the recurrence: $a$ subproblems of size $n/b$ plus $f(n)$ for dividing and combining gives $T(n) = aT(n/b) + f(n)$, and the Master Theorem ([Analyzing Recursion](#analyzing-recursion)) solves it by comparing $a$ with $bᵈ$ for $f(n) = Θ(nᵈ)$.' },
        { t: 'table', head: ['Algorithm', 'Subproblems', 'Divide + combine', 'Recurrence', 'Time'], rows: [
          ['binary search', '1 of size $n/2$', '$O(1)$', '$T(n/2) + 1$', '$Θ(log n)$'],
          ['maximum by halves', '2 of size $n/2$', '$O(1)$', '$2T(n/2) + 1$', '$Θ(n)$'],
          ['merge sort', '2 of size $n/2$', '$Θ(n)$ merge', '$2T(n/2) + n$', '$Θ(n log n)$'],
          ['max subarray, crossing scan', '2 of size $n/2$', '$Θ(n)$ scan', '$2T(n/2) + n$', '$Θ(n log n)$'],
          ['max subarray, 4 return values', '2 of size $n/2$', '$O(1)$', '$2T(n/2) + 1$', '$Θ(n)$'],
          ['closest pair of points', '2 of size $n/2$', '$Θ(n)$ strip', '$2T(n/2) + n$', '$Θ(n log n)$'],
          ['schoolbook split multiplication', '4 of size $n/2$', '$Θ(n)$ additions', '$4T(n/2) + n$', '$Θ(n²)$'],
          ['Karatsuba multiplication', '3 of size $n/2$', '$Θ(n)$ additions', '$3T(n/2) + n$', '$Θ(n^1.585)$'],
          ['Strassen matrix multiplication', '7 of size $n/2$', '$Θ(n²)$ additions', '$7T(n/2) + n²$', '$Θ(n^2.807)$'],
        ], caption: 'Three levers change the running time: how many subproblems ($a$), how fast they shrink ($b$), and what dividing and combining cost ($f$).' },
        { t: 'p', text: '**Balance matters.** If a split produces pieces of size $1$ and $n − 1$, the recursion is $n$ levels deep, and a linear combine costs $n + (n − 1) + … = Θ(n²)$. Any split into constant fractions keeps the depth logarithmic: with pieces $n/10$ and $9n/10$ the depth is $log_(10/9) n ≈ 6.6 log₂ n$ and the total is still $Θ(n log n)$, just with a larger constant. Listing 2 counts it: for $n = 512$ and combine cost $n$, halves cost 4,608 steps, a $1 : 9$ split 9,811, and a $1 : n − 1$ split 131,327.' },
        { t: 'p', text: '**Space** is the recursion depth times the memory each frame holds, plus any buffers ([Analyzing Recursion](#analyzing-recursion): a maximum, not a sum). Balanced splits give $O(log n)$ depth, which Python\'s recursion limit (about 1,000) handles easily; a $1 : n − 1$ split can hit the limit at $n ≈ 1000$. Slicing (`a[:mid]`) copies $Θ(n)$ items per level: harmless when the combine is already linear, but it turns an $O(log n)$ binary search into $Θ(n)$. Pass indices `lo, hi`.' },
      ],
    },
    {
      id: 'combine', title: 'Designing the combine step: answers that cross the split', label: 'essential',
      blocks: [
        { t: 'p', text: 'The recursive calls answer the question for each half. The combine must also find answers that **use both halves**: a subarray that crosses the middle, an inversion with one item on each side, a pair of points on opposite sides of the dividing line. Designing a divide-and-conquer algorithm is mostly designing this crossing step and making it cheap.' },
        { t: 'p', text: '**Example: maximum subarray sum.** The best subarray of `a[lo:hi]` lies entirely in the left half, entirely in the right half, or crosses the middle. A crossing subarray is a **suffix of the left half** joined to a **prefix of the right half**, and the two parts can be chosen independently: take the best suffix sum on the left and the best prefix sum on the right. Scanning for them costs $Θ(n)$, so $T(n) = 2T(n/2) + Θ(n) = Θ(n log n)$. (Chapter 11\'s practice problem built this version.)' },
        { t: 'callout', tone: 'tip', title: 'Strengthen the return value', blocks: [
          { t: 'p', text: 'The crossing scan recomputes what the halves could have reported. If each call returns **four** numbers about its range, namely the total sum, the best prefix sum, the best suffix sum and the best subarray sum, then the parent computes its own four in $O(1)$:' },
          { t: 'list', items: [
            '`total = L.total + R.total`',
            '`prefix = max(L.prefix, L.total + R.prefix)`: a best prefix stays in the left half or covers all of it.',
            '`suffix = max(R.suffix, R.total + L.suffix)`',
            '`best = max(L.best, R.best, L.suffix + R.prefix)`',
          ] },
          { t: 'p', text: 'Now $T(n) = 2T(n/2) + Θ(1) = Θ(n)$. **Measured** on $10⁶$ random integers: crossing scan 3.4 s, four return values 0.45 s, and Kadane\'s single loop (chapter 5) 0.11 s. The same trick, "return what your parent needs, not just the answer", is the heart of tree DP and of segment trees, where each node stores exactly these four values so that range queries combine in $O(1)$ ([Segment Trees](#segment-trees)).' },
        ] },
        { t: 'figure', diagram: MS_TREE, caption: 'Four return values on `[2, −5, 3, 1]` (nodes show each call\'s best, b): the left half reports (total −3, prefix 2, suffix −3, best 2), the right half (4, 4, 4, 4). The root\'s best is $max(2, 4, −3 + 4) = 4$, the subarray `[3, 1]` (worked example 3).' },
        { t: 'p', text: '**Other crossing steps you will meet.** Counting inversions: while merging two sorted halves, each time an item from the right is output, it is smaller than every item still waiting on the left, which counts those crossing inversions in one step ([Merge Sort](#merge-sort)). Closest pair: only points near the dividing line can form a closer crossing pair, and a packing argument bounds how many need checking (below). In every case, the recursive calls must return enough structure (a sorted order, a prefix sum) for the crossing step to be fast.' },
      ],
    },
    {
      id: 'karatsuba', title: 'Fewer subproblems: Karatsuba multiplication', label: 'advanced',
      blocks: [
        { t: 'p', text: 'Multiplying two $n$-digit numbers the school way costs $n²$ digit products. Split each number in half: $x = a · 10^m + b$, $y = c · 10^m + d$ with $m = n/2$. Then $xy = ac · 10^(2m) + (ad + bc) · 10^m + bd$: four half-size products and some additions, $T(n) = 4T(n/2) + Θ(n) = Θ(n²)$. No gain.' },
        { t: 'p', text: '**Karatsuba\'s trick (1960):** $(a + b)(c + d) = ac + ad + bc + bd$, so $ad + bc = (a + b)(c + d) − ac − bd$. Three products ($ac$, $bd$ and $(a + b)(c + d)$) suffice, at the price of a few more additions: $T(n) = 3T(n/2) + Θ(n) = Θ(n^(log₂ 3)) ≈ Θ(n^1.585)$.' },
        { t: 'figure', diagram: KARA, caption: 'Each Karatsuba call makes three half-size multiplications: $ac$, $bd$ and mid $= (a + b)(c + d)$, which replaces the two cross products $ad$ and $bc$.' },
        { t: 'list', items: [
          '**Counted** (listing 3): for two random 1,024-digit numbers, the four-product version made 895,093 single-digit products and Karatsuba 85,945, about 10 times fewer. (Idealized, $4¹⁰ = 1,048,576$ against $3¹⁰ = 59,049$; parts with leading zeros stop early and sums like $a + b$ can gain a digit.) The gap widens with $n$: the ratio is $(4/3)^(log₂ n)$.',
          '**CPython uses Karatsuba** for large integers (above about 70 machine digits of 30 bits). **Measured:** multiplying two 100,000-digit numbers takes 0.041 s, 200,000 digits 0.123 s, 400,000 digits 0.374 s: a factor of 3.0 per doubling, exactly $2^1.585$.',
          'Faster methods exist: Toom–Cook splits into 3 or more parts ($Θ(n^1.465)$ for 3), FFT-based methods are $O(n log n log log n)$, and Harvey and van der Hoeven reached $O(n log n)$ in 2019. Libraries such as GMP switch between them by size.',
          'The same idea, saving one recursive product with extra additions, gives **Strassen\'s** matrix multiplication: 7 half-size products instead of 8, $Θ(n^2.807)$.',
        ] },
      ],
    },
    {
      id: 'closest-pair', title: 'Bounding the combine: the closest pair of points', label: 'advanced',
      blocks: [
        { t: 'p', text: '**Problem:** given $n$ points in the plane, find the smallest distance between two of them. Checking all pairs is $Θ(n²)$. **Divide and conquer:** sort the points by $x$, split at the median $x$-coordinate $x_m$ into a left and a right half, and recursively find the closest distances $d_L$ and $d_R$. Let $d = min(d_L, d_R)$. A closer pair must cross the line, with both points within $d$ of it horizontally: keep only the points of the **strip** $|x − x_m| < d$.' },
        { t: 'p', text: 'The strip could still hold all $n$ points. The key is that its points are **sparse**: sort the strip by $y$, and for each point $p$ only compare it with the following points whose $y$ is less than $p.y + d$.' },
        { t: 'callout', tone: 'proof', title: 'Each strip point needs at most 7 comparisons', blocks: [
          { t: 'p', text: 'Every point $q$ that could be within $d$ of $p$ and comes after it in $y$ order lies in the rectangle of width $2d$ (centred on the line) and height $d$ above $p$. Cut the left half of that rectangle ($d × d$) into four squares of side $d/2$. Each square has diameter $d/√2 < d$, and all left-half points are at least $d$ apart, so each square holds at most one left-half point: at most 4 left points. Likewise at most 4 right points in the right half. So the rectangle holds at most 8 points including $p$, and the inner loop visits at most 7 others before the $y$ gap reaches $d$. ∎' },
        ] },
        { t: 'p', text: 'So the strip costs $O(n)$ once it is sorted by $y$. Re-sorting it at every level would give $O(n log² n)$; instead each call returns its points **sorted by $y$**, and the parent merges the two lists in $O(n)$ (the merge sort merge, strengthening the return value again). Total: $T(n) = 2T(n/2) + Θ(n) = Θ(n log n)$. **Measured** (pure Python, random points): 4,000 points, all pairs 1.18 s vs divide and conquer 0.017 s; $10⁵$ points 0.67 s, where all pairs would take about 12 minutes.' },
      ],
    },
    {
      id: 'when-not', title: 'When divide and conquer is the wrong tool', label: 'essential',
      blocks: [
        { t: 'list', items: [
          '**Overlapping subproblems.** If the same subproblem is solved many times, as in naive Fibonacci ($F(n) = F(n − 1) + F(n − 2)$) or in splitting an expression at every operator, plain recursion is exponential. Remember each subproblem\'s answer (memoization) or fill a table bottom-up: that is **dynamic programming** ([1D Dynamic Programming](#dp-1d)). Divide and conquer assumes the subproblems are **disjoint**.',
          '**A linear scan exists.** Maximum subarray has an $O(n)$ loop (Kadane) that is 4 times faster than the best divide-and-conquer version, and the maximum of a list is just a loop. Divide and conquer is a design tool, not a goal.',
          '**The split does not shrink the problem by a constant fraction.** Size $n − 1$ subproblems with a linear combine give $Θ(n²)$, and in Python they also hit the recursion limit.',
          '**Tiny subproblems are expensive.** A recursive call costs far more than a loop iteration, so practical implementations stop at a **cutoff** (16 to 64 items) and finish with a simple method, like insertion sort inside merge sort ([Bubble, Selection and Insertion Sort](#elementary-sorts)) or schoolbook multiplication inside Karatsuba.',
        ] },
        { t: 'p', text: '**Where it shines:** when the combine is cheap relative to the work saved (sorting, multiplication, geometry), when subproblems are independent and can run **in parallel** or on different machines (parallel sorting, MapReduce), and when the data is recursive itself (trees, where the left and right subtrees are the natural subproblems). Many tree algorithms in [Tree Traversals](#tree-traversals) are divide and conquer: compute an answer for each subtree, then combine at the root.' },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { diagram: MS_TREE, caption: 'Maximum subarray with four return values: each node combines its children\'s (total, prefix, suffix, best) in $O(1)$, so the whole tree costs $Θ(n)$.' },
    { diagram: KARA, caption: 'Karatsuba: three recursive products per call, so level $k$ of the recursion tree has $3ᵏ$ calls on numbers of $n/2ᵏ$ digits; the leaves dominate, $3^(log₂ n) = n^1.585$.' },
    { diagram: A([1, 3, 4, 8, '|', 9, 12, 13, 17], [3, 5], { 'max L': 3, 'min R': 5 }), caption: 'Closest pair on a line (exercise 3): the closest crossing pair is always the largest left point with the smallest right point, so the 1D combine is $O(1)$ on sorted input. In 2D the strip plays this role.' },
  ],

  // F — code
  code: [
    {
      id: 'skeleton', title: 'The skeleton: maximum by halves',
      code: `def dc_max(a, lo, hi):
    """Maximum of a[lo:hi], for hi - lo >= 1."""
    if hi - lo == 1:                   # base case: one item
        return a[lo]
    mid = (lo + hi) // 2               # divide
    left = dc_max(a, lo, mid)          # conquer
    right = dc_max(a, mid, hi)
    return left if left >= right else right   # combine: O(1)

nums = [3, 9, 2, 7, 5]
print(dc_max(nums, 0, len(nums)))      # 9`,
      walkthrough: [
        { lines: [1, 2], text: 'Half-open range `a[lo:hi]`, the same convention as slices and as the binary search template of chapter 28. Indices, not slices, so no copying.' },
        { lines: [3, 4], text: 'Base case. A one-item range is its own maximum. (An empty range has no maximum; the precondition excludes it, and `mid` is always strictly between `lo` and `hi` when `hi - lo >= 2`, so both halves are non-empty.)' },
        { lines: [5, 7], text: 'Divide in the middle and solve both halves. By the induction hypothesis (smaller ranges), `left` and `right` are correct.' },
        { lines: [8, 8], text: 'Combine. The maximum of the whole range is in one of the halves, so it is the larger of the two maxima: the crossing case is trivial here. One comparison per internal call, $n − 1$ in total.' },
      ],
      tests: [
        { input: 'dc_max([4], 0, 1)', expected: '4' },
        { input: 'dc_max([-5, -2, -9], 0, 3)', expected: '-2' },
        { input: 'dc_max([1, 2, 3, 4, 5, 6, 7, 8], 0, 8)', expected: '8' },
      ],
    },
    {
      id: 'split-balance', title: 'Why the split must be balanced',
      code: `def work(n, split):
    """Total combine cost when a size-n problem costs n to combine
    and is split into pieces of size k = split(n) and n - k."""
    if n <= 1:
        return 0
    k = split(n)
    return n + work(k, split) + work(n - k, split)

n = 512
print(work(n, lambda m: m // 2))                  # halves:   4608
print(work(n, lambda m: max(1, m // 10)))         # 1 : 9:    9811
print(work(n, lambda m: 1))                       # 1 : n-1:  131327`,
      walkthrough: [
        { lines: [1, 7], text: 'A model of any divide-and-conquer algorithm with a linear combine: the cost of a call is its size plus the cost of its pieces.' },
        { lines: [9, 10], text: 'Halves: $log₂ 512 = 9$ levels, each costing 512: $9 × 512 = 4,608 = n log₂ n$.' },
        { lines: [11, 11], text: 'A lopsided but proportional split, one tenth and nine tenths: deeper ($≈ 6.6 log₂ n$ in the worst branch), but still $Θ(n log n)$, here 2.1 times the balanced cost.' },
        { lines: [12, 12], text: 'Peeling off one item: $512 + 511 + … + 2 = 131,327 ≈ n²/2$, 28 times the balanced cost. The recursion is also 511 calls deep; at $n = 1,100$ it would exceed Python\'s recursion limit.' },
      ],
      tests: [
        { input: 'work(8, lambda m: m // 2)', expected: '24' },
        { input: 'work(4, lambda m: 1)', expected: '9' },
      ],
    },
    {
      id: 'karatsuba', title: 'Karatsuba multiplication, with a product counter',
      code: `def karatsuba(x, y, count):
    """x * y for non-negative ints, using 3 half-size products.
    count[0] counts single-digit multiplications."""
    if x < 10 or y < 10:
        count[0] += 1
        return x * y                   # base case: a digit times a number
    m = max(len(str(x)), len(str(y))) // 2
    p = 10 ** m
    a, b = divmod(x, p)                # x = a * 10^m + b
    c, d = divmod(y, p)                # y = c * 10^m + d
    ac = karatsuba(a, c, count)
    bd = karatsuba(b, d, count)
    mid = karatsuba(a + b, c + d, count) - ac - bd   # = ad + bc
    return ac * p * p + mid * p + bd

def four_products(x, y, count):
    """The same split with all four products: Theta(n^2)."""
    if x < 10 or y < 10:
        count[0] += 1
        return x * y
    m = max(len(str(x)), len(str(y))) // 2
    p = 10 ** m
    a, b = divmod(x, p)
    c, d = divmod(y, p)
    return (four_products(a, c, count) * p * p
            + (four_products(a, d, count) + four_products(b, c, count)) * p
            + four_products(b, d, count))

print(karatsuba(1234, 5678, [0]))      # 7006652

import random
random.seed(3)
x = random.randrange(10 ** 1023, 10 ** 1024)
y = random.randrange(10 ** 1023, 10 ** 1024)
k, f = [0], [0]
print(karatsuba(x, y, k) == x * y == four_products(x, y, f))   # True
print(f[0], k[0])                       # 895093 85945`,
      walkthrough: [
        { lines: [4, 6], text: 'Base case: when one factor is a single digit, multiply directly and count it. (Real implementations stop much earlier, at about 70 machine words, because schoolbook multiplication is faster for small numbers.)' },
        { lines: [7, 10], text: 'Split both numbers at $m$ digits from the right. `divmod(x, 10**m)` gives the high part `a` and the low part `b`. (Python uses `divmod` by a power of 10 for clarity; real code splits binary words, which is free.)' },
        { lines: [11, 13], text: 'The three recursive products. $(a + b)(c + d) − ac − bd = ad + bc$, the middle coefficient, without computing $ad$ or $bc$.' },
        { lines: [14, 14], text: 'Recombine: $xy = ac · 10^(2m) + (ad + bc) · 10^m + bd$. Shifts and additions are $Θ(n)$.' },
        { lines: [16, 27], text: 'The four-product version for comparison: the same split, $T(n) = 4T(n/2) + Θ(n) = Θ(n²)$.' },
        { lines: [31, 37], text: 'On two 1,024-digit numbers both agree with Python\'s `*`. The four-product version made 895,093 single-digit products and Karatsuba 85,945, 10 times fewer. The idealized counts for $n = 2¹⁰$ digits are $4¹⁰ = 1,048,576$ and $3¹⁰ = 59,049$; real counts differ because parts with leading zeros reach the base case early and sums like $a + b$ can gain a digit.' },
      ],
      tests: [
        { input: 'karatsuba(1234, 5678, [0])', expected: '7006652' },
        { input: 'karatsuba(0, 98765, [0])', expected: '0' },
        { input: 'karatsuba(99999999, 99999999, [0]) == 99999999 ** 2', expected: 'True' },
        { input: 'four_products(1234, 5678, [0])', expected: '7006652' },
      ],
    },
    {
      id: 'closest-pair', title: 'Closest pair of points in O(n log n) [Advanced]',
      code: `import math

def brute(pts):
    """Smallest pairwise distance by checking all pairs: Theta(n^2)."""
    return min((math.dist(p, q) for i, p in enumerate(pts) for q in pts[i + 1:]),
               default=math.inf)

def closest_pair(points):
    def solve(px):
        """px sorted by x. Returns (smallest distance, px sorted by y)."""
        n = len(px)
        if n <= 3:
            return brute(px), sorted(px, key=lambda p: p[1])
        mid = n // 2
        xm = px[mid][0]                          # dividing line x = xm
        dl, left_y = solve(px[:mid])
        dr, right_y = solve(px[mid:])
        d = min(dl, dr)
        by_y, i, j = [], 0, 0                    # merge the two y-orders
        while i < len(left_y) and j < len(right_y):
            if left_y[i][1] <= right_y[j][1]:
                by_y.append(left_y[i]); i += 1
            else:
                by_y.append(right_y[j]); j += 1
        by_y += left_y[i:] + right_y[j:]
        strip = [p for p in by_y if abs(p[0] - xm) < d]
        for i in range(len(strip)):
            for j in range(i + 1, len(strip)):   # at most 7 iterations
                if strip[j][1] - strip[i][1] >= d:
                    break
                d = min(d, math.dist(strip[i], strip[j]))
        return d, by_y
    return solve(sorted(points))[0]

import random
random.seed(4)
pts = [(random.random(), random.random()) for _ in range(2000)]
print(closest_pair(pts) == brute(pts))                    # True
print(closest_pair([(0, 0), (5, 5), (1, 1), (9, 0)]))     # 1.4142135623730951`,
      walkthrough: [
        { lines: [3, 6], text: 'The brute force: used for the base case (at most 3 points) and as a checker. `default=math.inf` handles fewer than two points.' },
        { lines: [9, 13], text: '`solve` receives the points sorted by $x$ and returns **two** things: the answer, and the same points sorted by $y$. The second return value is what keeps the combine linear.' },
        { lines: [14, 18], text: 'Divide at the median $x$ and solve each half. $d$ is the best distance that does not cross the line.' },
        { lines: [19, 25], text: 'Merge the halves\' $y$-orders in $O(n)$, the merge step of merge sort. Sorting the strip from scratch at every level would add a $log n$ factor.' },
        { lines: [26, 31], text: 'The crossing step. Only points closer than $d$ to the line can be in a closer crossing pair. For each strip point, scan forward in $y$ order and stop once the vertical gap reaches $d$; the packing argument shows the inner loop runs at most 7 times.' },
        { lines: [33, 33], text: 'Sort by $x$ once at the start ($O(n log n)$); the recursion is $T(n) = 2T(n/2) + Θ(n)$. Slicing `px[:mid]` copies $Θ(n)$ per level, within the same budget.' },
      ],
      tests: [
        { input: 'closest_pair([(0, 0), (3, 4)])', expected: '5.0' },
        { input: 'closest_pair([(0, 0), (10, 0), (10, 1), (20, 20), (0, 3)])', expected: '1.0' },
        { input: 'closest_pair([(1, 1), (1, 1), (5, 5)])', expected: '0.0' },
        { input: 'closest_pair([(0, 0), (0, 2), (0, 5), (0, 6)])', expected: '1.0' },
      ],
    },
    {
      id: 'max-subarray-four', title: 'Strengthening the return value: maximum subarray in Θ(n)',
      code: `def max_subarray(a):
    """Largest sum of a non-empty contiguous subarray."""
    def solve(lo, hi):
        """(total, best prefix, best suffix, best) of a[lo:hi]."""
        if hi - lo == 1:
            v = a[lo]
            return v, v, v, v
        mid = (lo + hi) // 2
        lt, lp, ls, lb = solve(lo, mid)
        rt, rp, rs, rb = solve(mid, hi)
        total = lt + rt
        prefix = max(lp, lt + rp)      # stays left, or covers all of the left
        suffix = max(rs, rt + ls)      # stays right, or covers all of the right
        best = max(lb, rb, ls + rp)    # left, right, or crossing the middle
        return total, prefix, suffix, best
    return solve(0, len(a))[3]

print(max_subarray([2, -5, 3, 1]))                        # 4
print(max_subarray([-2, 1, -3, 4, -1, 2, 1, -5, 4]))      # 6`,
      walkthrough: [
        { lines: [3, 7], text: 'Each call returns four facts about its range. For one item all four are that item (subarrays are non-empty).' },
        { lines: [11, 11], text: 'Sums add.' },
        { lines: [12, 13], text: 'A best prefix of the whole range either ends inside the left half (then it is the left\'s best prefix) or covers the whole left half and continues into the right (left total plus the right\'s best prefix). Suffixes are symmetric.' },
        { lines: [14, 14], text: 'The crossing case in $O(1)$: a crossing subarray is a left suffix plus a right prefix, and the best of each is already known.' },
        { lines: [16, 16], text: '$T(n) = 2T(n/2) + O(1) = Θ(n)$, recursion depth $⌈log₂ n⌉$.' },
      ],
      tests: [
        { input: 'max_subarray([-3, -1, -2])', expected: '-1' },
        { input: 'max_subarray([5])', expected: '5' },
        { input: 'max_subarray([1, 2, 3])', expected: '6' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'maximum by halves', best: '$Θ(n)$', worst: '$Θ(n)$', space: '$O(log n)$ stack', why: '$T(n) = 2T(n/2) + O(1)$: one comparison per internal call, $n − 1$ in total; depth $⌈log₂ n⌉$.' },
      { operation: 'balanced split, linear combine', worst: '$Θ(n log n)$', space: '$O(log n)$ stack, plus buffers', why: '$log₂ n$ levels each costing $Θ(n)$ (Master Theorem, $a = bᵈ = 2$).' },
      { operation: 'split $1 : n − 1$, linear combine', worst: '$Θ(n²)$', space: '$O(n)$ stack', why: '$n + (n − 1) + … + 2$; depth $n$.' },
      { operation: 'split $1 : 9$, linear combine', worst: '$Θ(n log n)$', space: '$O(log n)$', why: 'Each level costs at most $n$; depth $log_(10/9) n$.' },
      { operation: 'max subarray, crossing scan / four values', worst: '$Θ(n log n)$ / $Θ(n)$', space: '$O(log n)$', why: 'Linear versus constant combine with two halves.' },
      { operation: 'Karatsuba multiplication of $n$-digit numbers', worst: '$Θ(n^(log₂ 3)) ≈ Θ(n^1.585)$', space: '$O(n)$', why: '$3T(n/2) + Θ(n)$: $a = 3 > bᵈ = 2$, the leaves dominate.' },
      { operation: 'closest pair of $n$ points', worst: '$Θ(n log n)$', space: '$O(n)$', why: 'Sort by $x$ once; $2T(n/2) + Θ(n)$ with the $y$-order merged and at most 7 checks per strip point.' },
      { operation: 'plain recursion with overlapping subproblems', worst: 'often exponential', space: 'depth', why: 'The same subproblem is solved many times; memoize (dynamic programming).' },
    ],
    notes: [
      { t: 'p', text: '**Theory against practice.** The recurrence counts operations, but the constant per call is large in Python. Measured on $10⁶$ integers, the $Θ(n)$ divide-and-conquer maximum subarray (0.45 s) is still 4 times slower than the $Θ(n)$ loop (0.11 s). Asymptotic wins are real when the exponent changes: Karatsuba ($n^1.585$) against $n²$, or $n log n$ against $n²$ for closest pair, where 4,000 points took 0.017 s instead of 1.18 s.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Maximum by halves, call by call', level: 'beginner',
      problem: [{ t: 'p', text: 'Trace `dc_max` (listing 1) on `[3, 9, 2, 7, 5]`. How many calls and how many comparisons does it make?' }],
      steps: [
        { text: '**Root `[0:5]`**, mid 2: left `[3, 9]`, right `[2, 7, 5]`.', state: A([3, 9, '|', 2, 7, 5]) },
        { text: '**Left `[0:2]`**, mid 1: `3` and `9` are base cases; combine → 9 (1 comparison).' },
        { text: '**Right `[2:5]`**, mid 3: base case `2`; `[3:5]` splits into `7` and `5` → 7 (1 comparison); combine `2, 7` → 7 (1 comparison).' },
        { text: '**Root combine:** $max(9, 7) = 9$ (1 comparison).', state: A([3, 9, 2, 7, 5], [1]) },
        { text: '**Count:** 5 base-case calls (one per item) and 4 internal calls, 9 calls in all ($2n − 1$); 4 comparisons ($n − 1$), the same as a loop. With 4 processors the depth, 3 rounds of comparisons, is what would matter.' },
      ],
      takeaway: 'The skeleton: base case, split, two recursive calls, combine. A recursion tree on $n$ items has $n$ leaves and $n − 1$ internal nodes.',
    },
    {
      title: 'Predicting cost from the design', level: 'easy',
      problem: [{ t: 'p', text: 'Give the recurrence and running time of each design: (a) split into halves, combine with a sort of the whole range ($Θ(n log n)$); (b) split into **three** thirds, $O(1)$ combine; (c) split into halves, but both recursive calls receive slices `a[:mid]`, `a[mid:]`, combine $O(1)$; (d) one recursive call on $n − 1$ items, linear combine.' }],
      steps: [
        { text: '**(a)** $T(n) = 2T(n/2) + Θ(n log n)$. Level $k$ costs $2ᵏ · (n/2ᵏ) log(n/2ᵏ) = n(log n − k)$; summing over $log n$ levels gives $Θ(n log² n)$. (The Master Theorem\'s polynomial form does not cover $n log n$; the recursion tree does.)' },
        { text: '**(b)** $T(n) = 3T(n/3) + Θ(1)$: $a = 3 > b⁰ = 1$, leaves dominate, $Θ(n^(log₃ 3)) = Θ(n)$.' },
        { text: '**(c)** The slices copy $n$ items: $T(n) = 2T(n/2) + Θ(n) = Θ(n log n)$. A design that "should be" linear became $n log n$ by copying. With indices it is $Θ(n)$.' },
        { text: '**(d)** $T(n) = T(n − 1) + Θ(n) = Θ(n²)$, recursion depth $n$: subtract-and-conquer, not divide-and-conquer.' },
      ],
      takeaway: 'Write the recurrence before coding: count the subproblems, their sizes, and every cost of dividing and combining, including copies.',
    },
    {
      title: 'Strengthening the return value for maximum subarray', level: 'medium',
      problem: [{ t: 'p', text: 'Trace listing 5 on `[2, −5, 3, 1]`, writing each call\'s (total, prefix, suffix, best).' }],
      steps: [
        { text: '**Leaves:** `2` → (2, 2, 2, 2); `−5` → (−5, −5, −5, −5); `3` → (3, 3, 3, 3); `1` → (1, 1, 1, 1).' },
        { text: '**`[2, −5]`:** total −3; prefix $max(2, 2 − 5) = 2$; suffix $max(−5, −5 + 2) = −3$; best $max(2, −5, 2 + (−5)) = 2$.' },
        { text: '**`[3, 1]`:** total 4; prefix $max(3, 3 + 1) = 4$; suffix $max(1, 1 + 3) = 4$; best $max(3, 1, 3 + 1) = 4$.' },
        { text: '**Root:** total 1; prefix $max(2, −3 + 4) = 2$; suffix $max(4, 4 + (−3)) = 4$; best $max(2, 4, −3 + 4) = 4$.', state: MS_TREE },
        { text: '**Check:** the best subarray is `[3, 1]` with sum 4. The crossing candidate (left suffix −3 + right prefix 4 = 1, the whole list) lost. Every combine was $O(1)$, so the algorithm is $Θ(n)$.' },
      ],
      takeaway: 'When the combine needs information about the halves, make the halves return it. Prove each returned field correct by the same case split (inside one half, or spanning both).',
    },
    {
      title: 'Karatsuba by hand', level: 'hard',
      problem: [{ t: 'p', text: 'Multiply $1234 × 5678$ with one level of Karatsuba, and count how many two-digit products it uses compared with the four-product split.' }],
      steps: [
        { text: '**Split** at $m = 2$: $a = 12$, $b = 34$, $c = 56$, $d = 78$, so $x = 12 · 100 + 34$ and $y = 56 · 100 + 78$.' },
        { text: '**Three products:** $ac = 12 × 56 = 672$; $bd = 34 × 78 = 2652$; $(a + b)(c + d) = 46 × 134 = 6164$.' },
        { text: '**Middle coefficient:** $6164 − 672 − 2652 = 2840$. Check: $ad + bc = 12 × 78 + 34 × 56 = 936 + 1904 = 2840$. ✓' },
        { text: '**Recombine:** $672 · 10⁴ + 2840 · 10² + 2652 = 6,720,000 + 284,000 + 2,652 = 7,006,652$. Indeed $1234 × 5678 = 7,006,652$.' },
        { text: '**Cost:** 3 products instead of 4 at this level. Applied recursively over $log₂ n$ levels, $3^(log₂ n) = n^(log₂ 3)$ digit products instead of $4^(log₂ n) = n²$: for $n = 2¹⁰$ digits, idealized, 59,049 instead of 1,048,576 (listing 3 counted 85,945 against 895,093 on real numbers).' },
      ],
      takeaway: 'Saving one subproblem changes the exponent, because the number of subproblems ($a$) is multiplied at every level. That beats any constant-factor speed-up of the combine.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Forgetting the crossing case', blocks: [
      { t: 'p', text: 'Returning `max(left_answer, right_answer)` for maximum subarray, inversions or closest pair misses every answer that uses both halves. For `[−1, 3, 4, −1]`, the halves\' best subarrays are `[3]` and `[4]` with sum 4, but the answer is `[3, 4]` = 7. Ask of every combine: what about answers that straddle the split?' },
    ] },
    { kind: 'mistake', title: 'A split that can produce an empty or full piece', blocks: [
      { t: 'p', text: 'With `mid = (lo + hi) // 2` on a range of size 1, one half is empty and the other is the same range: infinite recursion. Make the base case cover every size where the split would not shrink both pieces (`hi - lo <= 1`), and check that `lo < mid < hi` whenever you recurse.' },
    ] },
    { kind: 'mistake', title: 'Slicing in the recursive calls', blocks: [
      { t: 'p', text: 'Passing `a[:mid]` copies $Θ(n)$ items per call. With a linear combine it only changes constants; with an $O(1)$ combine it changes $Θ(n)$ into $Θ(n log n)$, and with one subproblem (binary search) it changes $Θ(log n)$ into $Θ(n)$. Pass `lo, hi`.' },
    ] },
    { kind: 'misconception', title: '"Divide and conquer is always faster than a loop"', blocks: [
      { t: 'p', text: 'Maximum by halves makes exactly as many comparisons as a loop, and the $Θ(n)$ divide-and-conquer maximum subarray was measured 4 times slower than Kadane\'s loop. Divide and conquer wins when the recurrence has a smaller solution than the direct method (sorting, multiplication, closest pair) or when the halves can run in parallel.' },
    ] },
    { kind: 'misconception', title: '"Any split is fine as long as it recurses"', blocks: [
      { t: 'p', text: 'Peeling off one item per call gives depth $n$ and $Θ(n²)$ with a linear combine (listing 2: 131,327 steps against 4,608 for halves at $n = 512$). Pieces must shrink by a constant **factor** for logarithmic depth.' },
    ] },
    { kind: 'edge-case', title: 'Empty input, one item, odd sizes and duplicates', blocks: [
      { t: 'p', text: 'Decide what the empty input returns before writing the base case (no maximum exists; closest pair of fewer than two points is infinite). Test sizes 1, 2, 3 and odd sizes, where the halves differ by one. For geometry, test duplicate points (distance 0) and many points on the dividing line.' },
    ] },
    { kind: 'interview-pitfall', title: 'Missing that subproblems overlap', blocks: [
      { t: 'p', text: 'If the recursion splits at every possible position (every operator of an expression, every cut of a rod), the same subranges are solved over and over. Say so, add `@cache` on `(lo, hi)`, and you have turned divide and conquer into dynamic programming; the interviewer is usually waiting for exactly that remark.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'divide-and-conquer', note: 'Signals: "split in halves and combine", problems on ranges where the answer for a range is built from the answers for its two halves, counting pairs with one item on each side, or an input that is naturally a tree. Write the recurrence first.' },
    { pattern: 'binary-search', note: 'Binary search is decrease and conquer: one subproblem of half the size, $T(n) = T(n/2) + O(1)$ ([Linear and Binary Search](#binary-search)).' },
    { pattern: 'tree-traversal', note: 'Most binary-tree recursions are divide and conquer on the two subtrees; strengthening the return value (height and diameter, or a value and a validity flag) is the same trick as the four-value maximum subarray.' },
    { pattern: 'dp-interval', note: 'Splitting at every position of a range creates overlapping subproblems: memoize on `(lo, hi)` and it becomes interval DP ([Interval DP](#interval-dp)), as in practice problem 3.' },
    { pattern: 'sorting', note: 'Merge sort and quick sort are the two canonical divide-and-conquer sorts: work in the combine versus work in the divide ([Merge Sort](#merge-sort), [Quick Sort and Quickselect](#quick-sort)).' },
  ],

  // K — problems
  problems: [
    {
      id: 'divide-and-conquer/sorted-to-bst', title: 'Sorted array to a height-balanced BST', level: 'beginner', patterns: ['divide-and-conquer', 'bst'],
      statement: [{ t: 'p', text: 'Given a sorted list `nums` of distinct integers, build a binary search tree containing exactly these keys whose height is as small as possible, and return its root. Use the `TreeNode` class provided. Any minimum-height BST is accepted: the tests check the inorder keys and the height (in edges, an empty tree has height −1).' }],
      examples: [
        { input: 'nums = [-10, -3, 0, 5, 9]', output: 'a BST of height 2, e.g. root 0, children -10 and 5' },
        { input: 'nums = [1, 3]', output: 'a BST of height 1' },
      ],
      constraints: ['$0 ≤ n ≤ 10⁴$', '`nums` is strictly increasing.'],
      hints: [
        'Which key should be the root so that the two subtrees are as equal in size as possible?',
        'The middle key. Everything left of it forms the left subtree; everything right of it, the right subtree. Both are again sorted lists.',
        'Pass index bounds instead of slicing.',
      ],
      bruteForce: {
        idea: 'The same recursion with slices: the middle key is the root, and the two halves are built from copied sublists.',
        code: TREE + `
def sorted_array_to_bst(nums):
    if not nums:
        return None
    mid = len(nums) // 2
    root = TreeNode(nums[mid])
    root.left = sorted_array_to_bst(nums[:mid])
    root.right = sorted_array_to_bst(nums[mid + 1:])
    return root`,
        time: '$Θ(n log n)$: each level of recursion copies about $n$ keys', space: '$Θ(n)$',
      },
      optimized: {
        idea: 'Recurse on index ranges: build `nums[lo:hi]` by making `nums[mid]` the root, with `mid = (lo + hi) // 2`.',
        code: TREE + `
def sorted_array_to_bst(nums):
    def build_range(lo, hi):           # keys nums[lo:hi]
        if lo >= hi:
            return None
        mid = (lo + hi) // 2
        root = TreeNode(nums[mid])
        root.left = build_range(lo, mid)
        root.right = build_range(mid + 1, hi)
        return root
    return build_range(0, len(nums))`,
        time: '$Θ(n)$: one node per call, $O(1)$ work each', space: '$O(log n)$ recursion depth (plus the tree itself)',
      },
      whyItWorks: [
        { t: 'p', text: '**BST property** (strong induction on $n$): the left subtree is built from keys before `mid`, all smaller than `nums[mid]`, and the right subtree from keys after it, all larger; by induction both subtrees are BSTs, so the whole tree is.' },
        { t: 'p', text: '**Minimum height.** A binary tree of height $h$ has at most $2^(h + 1) − 1$ nodes, so $n$ keys need height at least $⌈log₂(n + 1)⌉ − 1$. Splitting at the middle gives subtrees of sizes $⌊(n − 1)/2⌋$ and $⌈(n − 1)/2⌉$; by induction their heights are minimal for those sizes, and the larger one, $⌈(n − 1)/2⌉$, needs height at most $⌈log₂(n + 1)⌉ − 2$, so the whole tree reaches the lower bound. The recurrence is $T(n) = 2T(n/2) + O(1) = Θ(n)$.' },
      ],
      tests: [
        { input: 'keys_inorder(sorted_array_to_bst([-10, -3, 0, 5, 9]))', expected: '[-10, -3, 0, 5, 9]' },
        { input: 'tree_height(sorted_array_to_bst([-10, -3, 0, 5, 9]))', expected: '2' },
        { input: 'tree_height(sorted_array_to_bst([1, 3]))', expected: '1' },
        { input: 'sorted_array_to_bst([]) is None', expected: 'True' },
        { input: 'tree_height(sorted_array_to_bst(list(range(15))))', expected: '3' },
        { input: 'tree_height(sorted_array_to_bst(list(range(16))))', expected: '4' },
      ],
    },
    {
      id: 'divide-and-conquer/majority', title: 'Majority element by divide and conquer', level: 'easy', patterns: ['divide-and-conquer'],
      statement: [{ t: 'p', text: 'The list `nums` has a **majority element**, one that appears more than $n/2$ times. Return it using divide and conquer. (Chapter 5 found it in $O(n)$ time and $O(1)$ space with Boyer–Moore voting; here the point is the combine argument.)' }],
      examples: [
        { input: 'nums = [3, 2, 3]', output: '3' },
        { input: 'nums = [2, 2, 1, 1, 1, 2, 2]', output: '2' },
      ],
      constraints: ['$1 ≤ n ≤ 5 × 10⁴$', 'A majority element always exists.'],
      hints: [
        'If $x$ is a majority of the whole list, must it be a majority of the left half or of the right half?',
        'Suppose it were a majority of neither: it appears at most $n₁/2$ times on the left and $n₂/2$ on the right. Add those up.',
        'So the answer is one of the two halves\' majorities (if they have one). Count both candidates in the whole range and keep the one that wins.',
      ],
      bruteForce: {
        idea: 'For each item, count its occurrences.',
        code: `def majority_element(nums):
    n = len(nums)
    for x in nums:
        if sum(1 for y in nums if y == x) > n // 2:
            return x`,
        time: '$O(n²)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'Recursively find a candidate for each half; if they agree, return it; otherwise count both in the range and return the more frequent.',
        code: `def majority_element(nums):
    def solve(lo, hi):                 # a candidate for nums[lo:hi]
        if hi - lo == 1:
            return nums[lo]
        mid = (lo + hi) // 2
        left, right = solve(lo, mid), solve(mid, hi)
        if left == right:
            return left
        left_count = sum(1 for i in range(lo, hi) if nums[i] == left)
        right_count = sum(1 for i in range(lo, hi) if nums[i] == right)
        return left if left_count >= right_count else right
    return solve(0, len(nums))`,
        time: '$Θ(n log n)$: $T(n) = 2T(n/2) + Θ(n)$ counting', space: '$O(log n)$ stack',
      },
      whyItWorks: [
        { t: 'p', text: '**Key lemma:** if $x$ occurs more than half the time in a range split into parts of sizes $n₁$ and $n₂$, it is a majority of at least one part. Otherwise it occurs at most $n₁/2 + n₂/2 = n/2$ times, a contradiction.' },
        { t: 'p', text: '**Claim:** `solve(lo, hi)` returns the majority of `nums[lo:hi]` whenever that range has one. Base case: one item is its own majority. Step: if the range has a majority $x$, by the lemma $x$ is a majority of some half, and by induction that half returns $x$. So $x$ is one of the two candidates; it occurs more than half the time in the range, so it outnumbers the other candidate and is returned. (When the range has no majority, `solve` returns some value, and the claim says nothing about it; the parent re-counts, so that is harmless.) The whole list has a majority by the precondition, so the result is correct.' },
      ],
      tests: [
        { input: 'majority_element([3, 2, 3])', expected: '3' },
        { input: 'majority_element([2, 2, 1, 1, 1, 2, 2])', expected: '2' },
        { input: 'majority_element([7])', expected: '7' },
        { input: 'majority_element([1, 2, 1, 2, 1])', expected: '1' },
        { input: 'majority_element([5, 5, 5, 1, 2, 3, 5])', expected: '5' },
      ],
    },
    {
      id: 'divide-and-conquer/add-parentheses', title: 'All results of adding parentheses', level: 'medium', patterns: ['divide-and-conquer', 'dp-interval'],
      statement: [{ t: 'p', text: 'Given an expression of non-negative integers and the operators `+`, `-` and `*` (no spaces), return every value obtainable by fully parenthesising it, one per way of parenthesising, **in ascending order** (duplicates kept).' }],
      examples: [
        { input: 'expression = "2-1-1"', output: '[0, 2]', explanation: '((2 − 1) − 1) = 0 and (2 − (1 − 1)) = 2.' },
        { input: 'expression = "2*3-4*5"', output: '[-34, -14, -10, -10, 10]' },
      ],
      constraints: ['At most 20 characters; at most 10 operators.', 'Numbers are in $0 … 99$.'],
      hints: [
        'Every full parenthesisation has a **last** operator applied, the one at the root of the expression tree.',
        'Split at each operator: every value of the left part combined with every value of the right part.',
        'The same sub-expression (for example `3-4`) is evaluated many times. Remember its results by its position range.',
      ],
      bruteForce: {
        idea: 'Plain divide and conquer: for each operator, recursively compute all values of the left and right substrings and combine every pair.',
        code: `def diff_ways(expression):
    def solve(expr):
        if expr.isdigit():
            return [int(expr)]
        out = []
        for i, ch in enumerate(expr):
            if ch in '+-*':
                for x in solve(expr[:i]):
                    for y in solve(expr[i + 1:]):
                        out.append(x + y if ch == '+' else x - y if ch == '-' else x * y)
        return out
    return sorted(solve(expression))`,
        time: 'exponential: sub-expressions are recomputed, beyond the unavoidable Catalan-sized output', space: '$O(n)$ depth plus the output',
      },
      optimized: {
        idea: 'Tokenize once, then memoize the list of values for each token range `(lo, hi)`: each sub-expression is solved once.',
        code: `from functools import cache

def diff_ways(expression):
    tokens, num = [], 0
    for ch in expression:
        if ch.isdigit():
            num = num * 10 + int(ch)
        else:
            tokens += [num, ch]
            num = 0
    tokens.append(num)                 # numbers at even, operators at odd indices

    @cache
    def solve(lo, hi):                 # all values of tokens[lo..hi], numbers at both ends
        if lo == hi:
            return (tokens[lo],)
        out = []
        for k in range(lo + 1, hi, 2):     # the operator applied last
            op = tokens[k]
            for x in solve(lo, k - 1):
                for y in solve(k + 1, hi):
                    out.append(x + y if op == '+' else x - y if op == '-' else x * y)
        return tuple(out)
    return sorted(solve(0, len(tokens) - 1))`,
        time: 'each of the $O(m²)$ ranges is solved once; the total is dominated by the output size, the Catalan number $C_m ≈ 4ᵐ/(m^1.5 √π)$ for $m$ operators', space: 'the memo table of all ranges\' value lists',
      },
      whyItWorks: [
        { t: 'p', text: '**Correctness.** Every full parenthesisation of a range with at least one operator has exactly one operator applied last; to its left and right are full parenthesisations of the two sub-ranges, chosen independently. So the multiset of values of a range is the union, over each operator $k$, of all values $x ∘ y$ with $x$ a value of the left part and $y$ a value of the right part, which is what `solve` computes. Different choices of $k$, left parenthesisation and right parenthesisation give different parenthesisations, so each appears exactly once. By strong induction on the range length, `solve` returns every value with the right multiplicity.' },
        { t: 'p', text: '**Why memoization matters.** The number of parenthesisations of $m$ operators is the Catalan number $C_m$ (1, 1, 2, 5, 14, 42, …; $C₁₀ = 16,796$), so the output itself is exponential. But plain recursion also **recomputes** inner ranges: for 10 operators the short range in the middle is solved once for every way of parenthesising around it. With the cache, each of the $O(m²)$ ranges is computed once. Splitting at every position with overlapping subranges is the signature of interval DP ([Interval DP](#interval-dp)).' },
      ],
      tests: [
        { input: 'diff_ways("2-1-1")', expected: '[0, 2]' },
        { input: 'diff_ways("2*3-4*5")', expected: '[-34, -14, -10, -10, 10]' },
        { input: 'diff_ways("11")', expected: '[11]' },
        { input: 'diff_ways("1+2")', expected: '[3]' },
        { input: 'len(diff_ways("1+1+1+1+1+1"))', expected: '42' },
      ],
    },
    {
      id: 'divide-and-conquer/skyline', title: 'The skyline problem', level: 'hard', patterns: ['divide-and-conquer'],
      statement: [
        { t: 'p', text: 'Each building is `[left, right, height]`: a rectangle on the ground from $x = $ `left` to `right`. Return the **skyline**: the outline of the union, as key points `[x, h]` sorted by `x`, where each key point is the left end of a horizontal segment of height `h`. The last point always has height 0. Consecutive key points must have different heights.' },
      ],
      examples: [
        { input: 'buildings = [[2, 9, 10], [3, 7, 15], [5, 12, 12], [15, 20, 10], [19, 24, 8]]', output: '[[2, 10], [3, 15], [7, 12], [12, 0], [15, 10], [20, 8], [24, 0]]' },
        { input: 'buildings = [[0, 2, 3], [2, 5, 3]]', output: '[[0, 3], [5, 0]]', explanation: 'Touching buildings of equal height form one segment.' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁴$', '$0 ≤ left < right$, $height ≥ 1$', 'Buildings may be given in any order.'],
      hints: [
        'The skyline of one building is `[[left, h], [right, 0]]`.',
        'Split the buildings into two halves, compute each half\'s skyline, then **merge** two skylines. What does the merge look like?',
        'Sweep both key-point lists from left to right like the merge in merge sort, tracking the current height of each skyline. At every $x$ where either changes, the merged height is the maximum of the two current heights.',
        'Only output a point when the merged height actually changes, and handle equal $x$ in both lists together.',
      ],
      bruteForce: {
        idea: 'Every key point is at some building edge. For each edge $x$ (sorted), the height just to the right of $x$ is the tallest building with `left <= x < right`; output it when it changes.',
        code: `def get_skyline(buildings):
    xs = sorted({x for l, r, h in buildings for x in (l, r)})
    out = []
    for x in xs:
        h = max((hb for l, r, hb in buildings if l <= x < r), default=0)
        if not out or out[-1][1] != h:
            out.append([x, h])
    return out`,
        time: '$O(n²)$: $2n$ edges, each scanning all buildings', space: '$O(n)$',
      },
      optimized: {
        idea: 'Divide and conquer: the skyline of a group is the merge of its halves\' skylines; merging is a two-pointer sweep taking the maximum of the two current heights.',
        code: `def get_skyline(buildings):
    def merge(a, b):
        out, i, j, ha, hb = [], 0, 0, 0, 0
        while i < len(a) or j < len(b):
            if j == len(b) or (i < len(a) and a[i][0] < b[j][0]):
                x, ha = a[i]; i += 1
            elif i == len(a) or b[j][0] < a[i][0]:
                x, hb = b[j]; j += 1
            else:                                  # same x in both
                x, ha = a[i]; hb = b[j][1]; i += 1; j += 1
            h = max(ha, hb)                        # merged height right of x
            if not out or out[-1][1] != h:
                out.append([x, h])
        return out

    def solve(lo, hi):                             # skyline of buildings[lo:hi]
        if hi - lo == 1:
            l, r, h = buildings[lo]
            return [[l, h], [r, 0]]
        mid = (lo + hi) // 2
        return merge(solve(lo, mid), solve(mid, hi))

    return solve(0, len(buildings)) if buildings else []`,
        time: '$Θ(n log n)$: $T(n) = 2T(n/2) + Θ(n)$, a skyline of $k$ buildings has at most $2k$ points', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**A skyline is a step function** $S(x)$ = the tallest building over $x$ (0 if none), written as the points where it changes. For a union of two groups, $S(x) = max(S_A(x), S_B(x))$. Both step functions change only at their own key points, so the maximum changes only at the union of those $x$ values. The merge visits them in increasing order (the same two-pointer walk as merging sorted lists), maintains $S_A$ and $S_B$ just to the right of the current $x$ (`ha`, `hb`), and emits $max$ whenever it changes. Equal $x$ in both lists are consumed together so that no zero-width step is emitted.' },
        { t: 'p', text: '**Correctness** follows by strong induction on the number of buildings: one building is correct by the base case, and the merge of two correct skylines is correct by the argument above. **Cost:** the skyline of $k$ buildings has at most $2k$ points (each building contributes at most its two edges), so a merge is linear and $T(n) = 2T(n/2) + Θ(n) = Θ(n log n)$. A heap-based sweep line achieves the same bound and is the other standard solution ([Intervals](#intervals)).' },
      ],
      tests: [
        { input: 'get_skyline([[2, 9, 10], [3, 7, 15], [5, 12, 12], [15, 20, 10], [19, 24, 8]])', expected: '[[2, 10], [3, 15], [7, 12], [12, 0], [15, 10], [20, 8], [24, 0]]' },
        { input: 'get_skyline([[0, 2, 3], [2, 5, 3]])', expected: '[[0, 3], [5, 0]]' },
        { input: 'get_skyline([[1, 5, 4]])', expected: '[[1, 4], [5, 0]]' },
        { input: 'get_skyline([[1, 10, 5], [2, 3, 5], [4, 6, 2]])', expected: '[[1, 5], [10, 0]]' },
        { input: 'get_skyline([[1, 3, 2], [1, 3, 4], [5, 6, 1]])', expected: '[[1, 4], [3, 0], [5, 1], [6, 0]]' },
      ],
    },
    {
      id: 'divide-and-conquer/at-least-k', title: 'Longest substring with every character repeated at least k times', level: 'interview', patterns: ['divide-and-conquer'],
      statement: [{ t: 'p', text: 'Given a string `s` of lowercase letters and an integer `k`, return the length of the longest substring in which **every** character that appears, appears at least `k` times.' }],
      examples: [
        { input: 's = "aaabb", k = 3', output: '3', explanation: '"aaa".' },
        { input: 's = "ababbc", k = 2', output: '5', explanation: '"ababb": a twice, b three times.' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁴$', '$1 ≤ k ≤ 10⁵$', 'Lowercase English letters only.'],
      hints: [
        'Count the letters of the whole string. Can a valid substring contain a letter that occurs fewer than $k$ times in the whole string?',
        'No. Such letters split the string into pieces, and every valid substring lies inside one piece.',
        'Recurse on each piece (counting its own letters). If a piece has no rare letter, the whole piece is valid.',
      ],
      bruteForce: {
        idea: 'For each start, extend the end one letter at a time with running counts, and check validity in $O(26)$.',
        code: `def longest_substring(s, k):
    best = 0
    for i in range(len(s)):
        count = [0] * 26
        for j in range(i, len(s)):
            count[ord(s[j]) - 97] += 1
            if all(c == 0 or c >= k for c in count):
                best = max(best, j - i + 1)
    return best`,
        time: '$O(26 n²)$', space: '$O(26)$',
      },
      optimized: {
        idea: 'Divide at the letters that are rare (count < k) in the current range; the answer is the best over the pieces. A range with no rare letter is entirely valid.',
        code: `from collections import Counter

def longest_substring(s, k):
    def solve(lo, hi):                 # answer within s[lo:hi]
        if hi - lo < k:
            return 0
        count = Counter(s[lo:hi])
        best, start, split = 0, lo, False
        for i in range(lo, hi):
            if count[s[i]] < k:        # s[i] can be in no valid substring here
                split = True
                best = max(best, solve(start, i))
                start = i + 1
        if not split:
            return hi - lo             # every letter occurs >= k times
        return max(best, solve(start, hi))
    return solve(0, len(s))`,
        time: '$O(26 n)$: at most 26 levels of recursion, each scanning every letter at most once', space: '$O(n)$ for the counts and slices, $O(26)$ depth',
      },
      whyItWorks: [
        { t: 'p', text: '**Splitting is safe.** If letter $c$ occurs fewer than $k$ times in `s[lo:hi]`, it occurs fewer than $k$ times in every substring of that range, so no valid substring contains a position holding $c$. Every valid substring therefore lies inside one of the pieces between such positions, and the answer for the range is the maximum over the pieces. If there is no rare letter, the whole range is valid and is trivially the longest. Strong induction on the length gives correctness.' },
        { t: 'p', text: '**Why it is $O(26n)$, not $O(n²)$.** A piece never contains the letter it was split at, and within a piece every recursive level removes at least one more distinct letter (any further split is at a letter rare in that piece, which then disappears from the sub-pieces). With 26 letters the recursion is at most 26 levels deep, and the pieces at one level are disjoint, so each level scans at most $n$ letters. This is a divide and conquer where the split points are chosen by the data rather than at the middle; a sliding-window solution that fixes the number of distinct letters (1 to 26) also runs in $O(26n)$ ([Sliding Window](#sliding-window)).' },
      ],
      tests: [
        { input: 'longest_substring("aaabb", 3)', expected: '3' },
        { input: 'longest_substring("ababbc", 2)', expected: '5' },
        { input: 'longest_substring("abc", 2)', expected: '0' },
        { input: 'longest_substring("aaa", 1)', expected: '3' },
        { input: 'longest_substring("bbaaacbd", 3)', expected: '3' },
        { input: 'longest_substring("weitong", 2)', expected: '0' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'mcq', id: 'kc-steps', prompt: [{ t: 'p', text: 'In merge sort, which step does the real work?' }], options: [
        { text: 'Combine: merging the two sorted halves.', correct: true, why: 'Dividing is just computing the middle index; merging does $Θ(n)$ work per call.' },
        { text: 'Divide: splitting the list.', correct: false, why: 'That is quick sort, whose partition step does the work and whose combine is empty.' },
        { text: 'The base case.', correct: false, why: 'Base cases are single items, which are already sorted.' },
        { text: 'All steps do equal work.', correct: false, why: 'Dividing is $O(1)$ (with indices); merging is $Θ(n)$.' },
      ] },
      { type: 'short', id: 'kc-unbalanced', prompt: [{ t: 'p', text: 'Solve $T(n) = T(n − 1) + T(1) + n$ with $T(1) = 1$ in $Θ$ notation.' }], accept: ['θ(n^2)', 'Θ(n²)', 'n^2', 'n²', 'theta(n^2)', 'Θ(n^2)'],
        why: 'Depth $n$, and the level costs are $n, n − 1, …$: about $n²/2$.' },
      { type: 'truefalse', id: 'kc-same-work', prompt: [{ t: 'p', text: 'Finding the maximum of a list by divide and conquer makes fewer comparisons than a simple loop.' }], answer: false,
        why: 'Both make exactly $n − 1$ comparisons: one per internal node of the recursion tree. The benefit is parallel depth $⌈log₂ n⌉$.' },
    ],
    mcqs: [
      { type: 'complexity', id: 'cx-three-halves', prompt: [{ t: 'p', text: 'An algorithm makes 3 recursive calls on halves and does linear extra work. What is its running time?' }], options: [
        { text: '$Θ(n^(log₂ 3)) ≈ Θ(n^1.585)$', correct: true, why: '$a = 3 > bᵈ = 2$: the leaves dominate. This is Karatsuba.' },
        { text: '$Θ(n log n)$', correct: false, why: 'That needs $a = bᵈ$, i.e. 2 calls on halves with linear work.' },
        { text: '$Θ(n)$', correct: false, why: 'The number of calls grows by 3 per level while sizes only halve.' },
        { text: '$Θ(n²)$', correct: false, why: 'That is 4 calls on halves; the fourth call is exactly what Karatsuba saves.' },
      ] },
      { type: 'mcq', id: 'mcq-crossing', prompt: [{ t: 'p', text: 'A divide-and-conquer maximum subarray returns `max(best(left), best(right))`. On which input is it wrong?' }], options: [
        { text: '`[−1, 3, 4, −1]`', correct: true, why: 'Halves give 3 and 4, but `[3, 4]` crosses the middle with sum 7.' },
        { text: '`[5, −10, 1, 2]`', correct: false, why: 'The best subarray `[5]` lies in the left half, so the answer happens to be right.' },
        { text: '`[−3, −1, −2, −4]`', correct: false, why: 'The best is `[−1]`, inside the left half.' },
        { text: 'It is always right.', correct: false, why: 'It ignores every subarray that crosses the middle.' },
      ] },
      { type: 'mcq', id: 'mcq-strengthen', prompt: [{ t: 'p', text: 'Why does returning (total, best prefix, best suffix, best) make divide-and-conquer maximum subarray $Θ(n)$?' }], options: [
        { text: 'The crossing case and the new fields are computed in $O(1)$ from the children\'s fields, so $T(n) = 2T(n/2) + O(1)$.', correct: true, why: 'No scan of the range is needed any more.' },
        { text: 'Fewer recursive calls are made.', correct: false, why: 'It still makes two calls on halves.' },
        { text: 'The recursion depth becomes constant.', correct: false, why: 'The depth is still $⌈log₂ n⌉$.' },
        { text: 'It skips negative numbers.', correct: false, why: 'Every item is still visited; negatives are handled by the max formulas.' },
      ] },
      { type: 'mcq', id: 'mcq-dp', prompt: [{ t: 'p', text: 'A recursion splits a range at every position and recurses on both sides. Calls on the same subrange happen many times. What should you do?' }], options: [
        { text: 'Memoize on `(lo, hi)`: the subproblems overlap, so this is dynamic programming.', correct: true, why: 'Each subrange is then solved once: $O(n²)$ ranges instead of exponentially many calls.' },
        { text: 'Split only at the middle.', correct: false, why: 'That changes the problem: the answer may require splitting elsewhere.' },
        { text: 'Increase the recursion limit.', correct: false, why: 'The depth is not the problem; the number of repeated calls is.' },
        { text: 'Nothing: divide and conquer is already optimal.', correct: false, why: 'Divide and conquer assumes disjoint subproblems; overlapping ones waste exponential work.' },
      ] },
      { type: 'trace', id: 'trace-dc', prompt: [{ t: 'p', text: 'What does this print?' }], code: `def f(a, lo, hi):
    if hi - lo == 1:
        return a[lo]
    mid = (lo + hi) // 2
    return f(a, lo, mid) + f(a, mid, hi)

calls = 0
def g(a, lo, hi):
    global calls
    calls += 1
    if hi - lo == 1:
        return a[lo]
    mid = (lo + hi) // 2
    return g(a, lo, mid) + g(a, mid, hi)

print(f([1, 2, 3, 4, 5, 6], 0, 6), g([1, 2, 3, 4, 5, 6], 0, 6), calls)`, answer: '21 21 11',
        why: 'Both sum the list. A recursion tree with 6 leaves (one per item) has 5 internal nodes: $2n − 1 = 11$ calls.' },
      { type: 'mcq', id: 'mcq-strip', prompt: [{ t: 'p', text: 'In the closest-pair algorithm, why does each strip point need to be compared with only about 7 others?' }], options: [
        { text: 'Points within $d$ above it fit in a $2d × d$ rectangle, which holds at most 8 points because points on each side are at least $d$ apart.', correct: true, why: 'Each $d/2$ square holds at most one point from its own half.' },
        { text: 'The strip has at most 7 points.', correct: false, why: 'The strip can contain all $n$ points; it is sparse locally, not small.' },
        { text: 'Points are sorted by $x$.', correct: false, why: 'The scan is in $y$ order; sorting by $x$ alone gives no bound.' },
        { text: 'It is a heuristic that works on random data.', correct: false, why: 'It is a worst-case packing bound, true for every input.' },
      ] },
      { type: 'complexity', id: 'cx-slice', prompt: [{ t: 'p', text: 'This function returns the maximum of a list. What is its running time?' }], code: `def m(a):
    if len(a) == 1:
        return a[0]
    mid = len(a) // 2
    return max(m(a[:mid]), m(a[mid:]))`, options: [
        { text: '$Θ(n log n)$', correct: true, why: 'Slicing copies $n$ items per level: $T(n) = 2T(n/2) + Θ(n)$.' },
        { text: '$Θ(n)$', correct: false, why: 'That holds with index bounds; the slices add linear work per call.' },
        { text: '$Θ(log n)$', correct: false, why: 'Both halves are explored; this is not binary search.' },
        { text: '$Θ(n²)$', correct: false, why: 'Copies total $n$ per level over $log n$ levels, not $n$ per item.' },
      ] },
    ],
    conceptual: [
      { id: 'con-prove', question: 'Explain how to prove a divide-and-conquer algorithm correct, using the majority-element algorithm (two halves, keep the candidate that occurs more often in the range) as the example.',
        modelAnswer: [{ t: 'p', text: 'Use strong induction on the range size, with the claim "if the range has a majority element, `solve` returns it". Base case: a one-item range returns its only item, its majority. Inductive step: assume the claim for all smaller ranges. If the range has a majority $x$, then $x$ is a majority of at least one half: otherwise it occurs at most $n₁/2 + n₂/2 = n/2$ times. By the hypothesis that half returns $x$, so $x$ is one of the two candidates. Counting both in the range, $x$ occurs more than $n/2$ times, so strictly more than the other candidate, and it is returned. Termination: halves are strictly smaller when the size is at least 2. The general pattern: base cases correct, sub-answers correct by induction, and the combine accounts for every possible answer, here by the lemma that the global answer must be a local answer of some part.' }],
        rubric: ['States the claim precisely (including the "if a majority exists" condition).', 'Proves the lemma about halves.', 'Shows the combine selects the right candidate.', 'Mentions termination and the general pattern.'] },
      { id: 'con-karatsuba', question: 'Explain why reducing four half-size multiplications to three changes the running time from $Θ(n²)$ to $Θ(n^1.585)$, and why the extra additions do not cancel the gain.',
        modelAnswer: [{ t: 'p', text: 'With $a$ half-size subproblems, level $k$ of the recursion tree has $aᵏ$ calls on numbers of $n/2ᵏ$ digits, and there are $log₂ n$ levels, so there are $a^(log₂ n) = n^(log₂ a)$ leaves (single-digit products). With $a = 4$ that is $n²$; with $a = 3$ it is $n^(log₂ 3) ≈ n^1.585$. The additions cost $Θ(n)$ per call, so level $k$ costs $aᵏ · Θ(n/2ᵏ) = Θ(n(a/2)ᵏ)$: a geometric series growing by $a/2 = 1.5$ per level, dominated by the leaves, so the total stays $Θ(n^1.585)$. The extra additions change only the constant factor at each level, while the saved product shrinks the number of calls at every level multiplicatively. This is why, in practice, Karatsuba only wins above a cutoff (CPython: about 70 machine words) and schoolbook multiplication handles small numbers.' }],
        rubric: ['Counts leaves as $a^(log₂ n) = n^(log₂ a)$.', 'Shows additions form a geometric series dominated by the leaves.', 'Distinguishes constant-factor costs from multiplicative savings.', 'Mentions a practical cutoff.'] },
      { id: 'con-when', question: 'Give two situations in which divide and conquer is the wrong approach, and say what to use instead.',
        modelAnswer: [{ t: 'p', text: 'First, overlapping subproblems: if the recursion solves the same subproblem many times (naive Fibonacci, splitting an expression at every operator, cutting a rod at every position), plain divide and conquer is exponential. Memoize the subproblem\'s answer or fill a table bottom-up: dynamic programming. Second, when a simple linear algorithm exists and the combine cannot beat it: maximum of a list or maximum subarray (Kadane\'s loop is $O(n)$ and measured 4 times faster than the best divide-and-conquer version in Python). A third case is a split that does not shrink by a constant factor (size $n − 1$ subproblems): depth $n$, quadratic time with a linear combine, and recursion-limit errors; restructure the split or use a loop.' }],
        rubric: ['Overlapping subproblems → dynamic programming, with an example.', 'A linear-scan alternative, with an example.', 'Optionally: unbalanced splits.', 'Explains why each fails.'] },
    ],
    codingExercises: [
      { id: 'ex-four-values', prompt: [{ t: 'p', text: 'Write `min_subarray(a)`: the **smallest** sum of a non-empty contiguous subarray, by divide and conquer with four return values (total, smallest prefix, smallest suffix, smallest), in $Θ(n)$.' }],
        starterCode: `def min_subarray(a):
    def solve(lo, hi):
        # return (total, min prefix, min suffix, min subarray) of a[lo:hi]
        pass
    return solve(0, len(a))[3]`,
        solution: `def min_subarray(a):
    def solve(lo, hi):
        if hi - lo == 1:
            v = a[lo]
            return v, v, v, v
        mid = (lo + hi) // 2
        lt, lp, ls, lb = solve(lo, mid)
        rt, rp, rs, rb = solve(mid, hi)
        return (lt + rt, min(lp, lt + rp), min(rs, rt + ls), min(lb, rb, ls + rp))
    return solve(0, len(a))[3]`,
        tests: [
          { input: 'min_subarray([3, -4, 2, -3, -1, 7, -5])', expected: '-6' },
          { input: 'min_subarray([2, 3, 1])', expected: '1' },
          { input: 'min_subarray([-1])', expected: '-1' },
        ] },
      { id: 'ex-karatsuba', prompt: [{ t: 'p', text: 'Write `kmul(x, y)` for non-negative integers using Karatsuba\'s three products, splitting in **binary**: $x = a · 2^m + b$ with `a, b = x >> m, x & ((1 << m) - 1)`. Use Python\'s `*` only when one factor is below 16.' }],
        starterCode: `def kmul(x, y):
    # your code here
    pass`,
        solution: `def kmul(x, y):
    if x < 16 or y < 16:
        return x * y
    m = max(x.bit_length(), y.bit_length()) // 2
    mask = (1 << m) - 1
    a, b = x >> m, x & mask
    c, d = y >> m, y & mask
    ac, bd = kmul(a, c), kmul(b, d)
    mid = kmul(a + b, c + d) - ac - bd
    return (ac << (2 * m)) + (mid << m) + bd`,
        tests: [
          { input: 'kmul(1234, 5678)', expected: '7006652' },
          { input: 'kmul(0, 10 ** 30)', expected: '0' },
          { input: 'kmul(3 ** 200, 7 ** 150) == 3 ** 200 * 7 ** 150', expected: 'True' },
        ] },
      { id: 'ex-closest-1d', prompt: [{ t: 'p', text: 'Write `closest_gap(xs)`: the smallest difference between two numbers of the **sorted** list `xs` (at least 2 items), by divide and conquer on halves. The crossing candidate is the first item of the right half minus the last item of the left half.' }],
        starterCode: `def closest_gap(xs):
    # xs is sorted, len(xs) >= 2
    pass`,
        solution: `import math

def closest_gap(xs):
    def solve(lo, hi):                 # xs[lo:hi], may have one item
        if hi - lo < 2:
            return math.inf
        mid = (lo + hi) // 2
        cross = xs[mid] - xs[mid - 1]  # largest left vs smallest right
        return min(solve(lo, mid), solve(mid, hi), cross)
    return solve(0, len(xs))`,
        tests: [
          { input: 'closest_gap([1, 3, 4, 8, 9, 12, 13, 17])', expected: '1' },
          { input: 'closest_gap([2, 10])', expected: '8' },
          { input: 'closest_gap([1, 5, 9, 9])', expected: '0' },
        ] },
    ],
    masteryChallenge: {
      id: 'divide-and-conquer/beautiful-array', title: 'Beautiful array', level: 'interview', patterns: ['divide-and-conquer'],
      statement: [
        { t: 'p', text: 'A permutation `A` of `1, 2, …, n` is **beautiful** if there are no indices $i < k < j$ with $2 · A[k] = A[i] + A[j]$: no number sits between two numbers it is the average of. Return any beautiful array for the given $n$. The tests check your answer with `is_beautiful`.' },
      ],
      examples: [
        { input: 'n = 4', output: '[1, 3, 2, 4] (one valid answer)', explanation: 'Check the triples: (1, 3, 2): 2·3 ≠ 3; (1, 3, 4): 6 ≠ 5; (1, 2, 4): 4 ≠ 5; (3, 2, 4): 4 ≠ 7.' },
        { input: 'n = 5', output: '[1, 5, 3, 2, 4] (one valid answer)' },
      ],
      constraints: ['$1 ≤ n ≤ 1000$'],
      hints: [
        'If $A[i]$ is odd and $A[j]$ is even, their sum is odd, so it cannot equal $2 · A[k]$. Put all odd numbers before all even numbers.',
        'Now the only bad triples lie entirely within the odd part or entirely within the even part.',
        'Beauty survives affine maps: if $A$ is beautiful, so are $2A − 1$ (all odd) and $2A$ (all even), because $2x_k = x_i + x_j$ holds after the map exactly when it held before.',
        'Odd numbers up to $n$ are $2x − 1$ for $x ≤ ⌈n/2⌉$; even numbers are $2x$ for $x ≤ ⌊n/2⌋$. Build both from smaller beautiful arrays.',
      ],
      bruteForce: {
        idea: 'Backtracking: build the permutation left to right, rejecting a new number $v$ if some earlier pair $A[i], A[k]$ has $2A[k] = A[i] + v$. Fine for small $n$, exponential in general.',
        code: `def beautiful_array(n):
    out, used = [], [False] * (n + 1)
    def extend():
        if len(out) == n:
            return True
        for v in range(1, n + 1):
            if used[v]:
                continue
            if any(2 * out[k] == out[i] + v
                   for k in range(len(out)) for i in range(k)):
                continue
            used[v] = True; out.append(v)
            if extend():
                return True
            used[v] = False; out.pop()
        return False
    extend()
    return out

def is_beautiful(a):                   # test helper, O(n^2)
    n = len(a)
    if sorted(a) != list(range(1, n + 1)):
        return False
    pos = {v: i for i, v in enumerate(a)}
    for i in range(n):
        for j in range(i + 2, n):
            s = a[i] + a[j]
            if s % 2 == 0 and i < pos[s // 2] < j:
                return False
    return True`,
        time: 'exponential in the worst case', space: '$O(n)$',
      },
      optimized: {
        idea: '`beautiful(n) = [2x − 1 for x in beautiful(⌈n/2⌉)] + [2x for x in beautiful(⌊n/2⌋)]`, with `beautiful(1) = [1]`.',
        code: `from functools import cache

def beautiful_array(n):
    @cache
    def solve(m):
        if m == 1:
            return (1,)
        odds = [2 * x - 1 for x in solve((m + 1) // 2)]
        evens = [2 * x for x in solve(m // 2)]
        return tuple(odds + evens)
    return list(solve(n))

def is_beautiful(a):                   # test helper, O(n^2)
    n = len(a)
    if sorted(a) != list(range(1, n + 1)):
        return False
    pos = {v: i for i, v in enumerate(a)}
    for i in range(n):
        for j in range(i + 2, n):
            s = a[i] + a[j]
            if s % 2 == 0 and i < pos[s // 2] < j:
                return False
    return True`,
        time: '$Θ(n log n)$ without the cache ($T(n) = 2T(n/2) + Θ(n)$); $Θ(n)$ with it (at most two distinct sizes per level, sizes halving)', space: '$O(n)$ (cached tuples sum to $O(n)$)',
      },
      whyItWorks: [
        { t: 'p', text: '**It is a permutation.** $2x − 1$ for $x = 1 … ⌈n/2⌉$ gives exactly the odd numbers $1 … n$, and $2x$ for $x = 1 … ⌊n/2⌋$ the even ones; by induction `solve(⌈n/2⌉)` and `solve(⌊n/2⌋)` are permutations, so their images are too.' },
        { t: 'p', text: '**Affine maps preserve beauty.** For $f(x) = 2x + c$: $2f(x_k) = f(x_i) + f(x_j)$ means $4x_k + 2c = 2x_i + 2x_j + 2c$, that is $2x_k = x_i + x_j$. So the odd part and the even part contain a bad triple only if the smaller arrays did, and by induction they do not.' },
        { t: 'p', text: '**No bad triple crosses the parts.** A triple $i < k < j$ with $A[i]$ in the odd part and $A[j]$ in the even part has $A[i] + A[j]$ odd, which never equals the even number $2A[k]$. A triple with $A[i]$ even and $A[j]$ odd is impossible because every odd number comes first. So every bad triple would lie inside one part, which we excluded. By strong induction on $n$ (base: `[1]`), the result is beautiful. ∎' },
        { t: 'p', text: '**The divide-and-conquer lesson:** the split is by **value parity**, not by position, and the combine is concatenation; the proof shows that no "crossing" bad triple can exist, so the combine needs no work at all. Without the cache the sizes $⌈n/2⌉$ and $⌊n/2⌋$ give $T(n) = 2T(n/2) + Θ(n) = Θ(n log n)$; with it, each level has at most two distinct sizes, and the work is $n + n/2 + n/4 + … = Θ(n)$.' },
      ],
      tests: [
        { input: 'is_beautiful(beautiful_array(4))', expected: 'True' },
        { input: 'is_beautiful(beautiful_array(5))', expected: 'True' },
        { input: 'beautiful_array(1)', expected: '[1]' },
        { input: 'is_beautiful(beautiful_array(10))', expected: 'True' },
        { input: 'is_beautiful(beautiful_array(3))', expected: 'True' },
        { input: 'is_beautiful([1, 2, 3])', expected: 'False' },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      '**Divide and conquer:** base case; divide into smaller subproblems of the same kind (a constant fraction smaller); conquer them recursively; combine. With one subproblem it is decrease and conquer (binary search).',
      '**Correctness:** strong induction on the size. The base cases are right, the sub-answers are right by induction, and the combine must account for every answer, especially those that **cross** the split.',
      '**Cost:** $T(n) = aT(n/b) + f(n)$, solved by the recursion tree or the Master Theorem. Fewer subproblems change the exponent (Karatsuba: 3 instead of 4 → $n^1.585$); the combine decides the rest.',
      '**Balance:** constant-fraction splits give $O(log n)$ depth; peeling one item gives depth $n$ and $Θ(n²)$ with a linear combine (listing 2: 131,327 vs 4,608 at $n = 512$). Pass indices, not slices.',
      '**Strengthen the return value** so the combine is cheap: four values make maximum subarray $Θ(n)$; returning a $y$-sorted list keeps closest pair at $Θ(n log n)$.',
      '**Closest pair** [Advanced]: split by $x$, recurse, check a strip of width $2d$ in $y$ order; packing gives at most 7 checks per point. Measured 0.017 s vs 1.18 s (all pairs) at 4,000 points.',
      '**Not the right tool** when subproblems overlap (memoize: dynamic programming), when a linear scan exists (Kadane was 4× faster than the $Θ(n)$ D&C version), or when splits do not shrink by a constant factor. Use a cutoff to a simple method for small pieces.',
    ],
    complexity: [
      { operation: '$2T(n/2) + O(1)$', worst: '$Θ(n)$', why: 'Maximum by halves, four-value maximum subarray, building a balanced BST.' },
      { operation: '$2T(n/2) + Θ(n)$', worst: '$Θ(n log n)$', why: 'Merge sort, skyline, closest pair, majority by halves.' },
      { operation: '$3T(n/2) + Θ(n)$', worst: '$Θ(n^1.585)$', why: 'Karatsuba: leaves dominate.' },
      { operation: '$T(n − 1) + Θ(n)$', worst: '$Θ(n²)$', why: 'Unbalanced split: depth $n$.' },
    ],
    templates: [
      { id: 'tpl-dc', title: 'Divide and conquer on a range', code: `def solve(lo, hi):                 # answer for a[lo:hi]
    if hi - lo <= 1:                   # base case(s)
        return base(lo, hi)
    mid = (lo + hi) // 2
    left = solve(lo, mid)
    right = solve(mid, hi)
    return combine(left, right)        # include answers that cross mid` },
      { id: 'tpl-strengthen', title: 'Strengthened return value', code: `def solve(lo, hi):
    if hi - lo == 1:
        v = a[lo]
        return v, v, v, v              # total, prefix, suffix, best
    mid = (lo + hi) // 2
    lt, lp, ls, lb = solve(lo, mid)
    rt, rp, rs, rb = solve(mid, hi)
    return lt + rt, max(lp, lt + rp), max(rs, rt + ls), max(lb, rb, ls + rp)` },
      { id: 'tpl-memo', title: 'When subproblems overlap: memoize', code: `from functools import cache

@cache
def solve(lo, hi):                     # each range solved once
    if lo == hi:
        return base(lo)
    return best(combine(solve(lo, k), solve(k + 1, hi)) for k in range(lo, hi))` },
    ],
  },

  flashcards: [
    { id: 'fc-steps', front: 'Three steps of divide and conquer?', back: 'Divide into smaller subproblems of the same kind, conquer them recursively, combine the answers (plus a base case).' },
    { id: 'fc-proof', front: 'How do you prove a D&C algorithm correct?', back: 'Strong induction on size: base cases, sub-answers correct by induction, and the combine covers every answer, including crossing ones.' },
    { id: 'fc-crossing', front: 'The question to ask of every combine step?', back: 'What about answers that use both halves (cross the split)?' },
    { id: 'fc-strengthen', front: 'Strengthening the return value?', back: 'Return extra facts (total, best prefix, best suffix) so the parent combines in $O(1)$: max subarray becomes $Θ(n)$.' },
    { id: 'fc-balance', front: 'Split 1 : n − 1 with linear combine?', back: '$Θ(n²)$, depth $n$. Constant-fraction splits (even 1 : 9) keep $Θ(n log n)$.' },
    { id: 'fc-karatsuba', front: 'Karatsuba identity?', back: '$ad + bc = (a + b)(c + d) − ac − bd$: 3 products, $Θ(n^1.585)$. CPython uses it for big ints.' },
    { id: 'fc-strassen', front: 'Strassen?', back: '7 half-size matrix products instead of 8: $Θ(n^(log₂ 7)) ≈ Θ(n^2.807)$.' },
    { id: 'fc-closest', front: 'Closest pair: why O(n log n)?', back: 'Split by $x$; strip of width $2d$; at most 7 checks per strip point (packing); merge $y$-orders: $2T(n/2) + Θ(n)$.' },
    { id: 'fc-overlap', front: 'Subproblems overlap?', back: 'Memoize or tabulate: dynamic programming. D&C assumes disjoint subproblems.' },
    { id: 'fc-dc-vs-loop', front: 'Is D&C maximum faster than a loop?', back: 'No: both make $n − 1$ comparisons. D&C gives parallel depth $log₂ n$.' },
    { id: 'fc-majority', front: 'Why is a majority of the whole a majority of some half?', back: 'Otherwise it occurs at most $n₁/2 + n₂/2 = n/2$ times.' },
    { id: 'fc-beautiful', front: 'Beautiful array construction?', back: 'Odds $2A − 1$ from beautiful($⌈n/2⌉$), then evens $2A$ from beautiful($⌊n/2⌋$): odd + even can never be twice anything.' },
  ],
};
