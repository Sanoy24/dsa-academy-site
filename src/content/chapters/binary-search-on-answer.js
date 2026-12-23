// Chapter 42 · Binary Search on the Answer. Data only (schema v1).
// Chapter 28 (binary-search) owns the half-open `first_true(lo, hi, pred)` template and its invariant
// proof, and already searched values (integer square root, real-valued bisection). This chapter does
// not repeat that proof: it applies the template to *answers*. The feasibility predicate, the
// three proof obligations (monotone, bounds, exact check), greedy checks with their exchange
// arguments, minimise-the-maximum vs maximise-the-minimum (`last_true`), counting predicates for
// k-th smallest (multiplication table, sorted matrix, pair distances, duplicate in 1..n as promised by
// chapter 39), real-valued answers with a fixed iteration count [Advanced], and when not to use it.

const A = (values, highlight = [], pointers = {}) => ({ kind: 'array', values, highlight, pointers });
const G = (cells, highlight = []) => ({ kind: 'grid', cells, highlight });

// Shared code string: every listing that needs the template prepends it, so each runs on its own.
const FIRST_TRUE = `def first_true(lo, hi, pred):
    """Smallest v in [lo, hi) with pred(v) True, or hi if there is none.
    pred must be monotone on [lo, hi): False ... False, True ... True."""
    while lo < hi:
        mid = (lo + hi) // 2
        if pred(mid):
            hi = mid
        else:
            lo = mid + 1
    return lo`;

const KOKO_HOURS = ['27', '15', '10', '8', '8', '6', '5', '5', '5', '5', '4'];

export default {
  schemaVersion: 1,
  id: 'binary-search-on-answer',

  // A — objectives
  objectives: [
    'Recognise problems whose **answer is a number in a known range** and whose yes/no question "can it be done with value $v$?" is **monotone** in $v$: "minimum speed", "smallest capacity", "minimise the largest part", "maximise the smallest gap", "k-th smallest".',
    'Turn such a problem into `first_true(lo, hi, feasible)` from [Linear and Binary Search](#binary-search), and choose `lo` and `hi` so that the range is guaranteed to contain the answer.',
    'Prove an answer search correct with **three obligations**: the predicate is monotone, the range contains the optimum, and the check is exact (often a greedy with its own proof).',
    'Handle both directions: **minimise** (first feasible value) and **maximise** (last feasible value, found as the first infeasible value minus one).',
    'Find the **k-th smallest** of a huge implicit collection by binary searching on a value with a **counting** predicate, and prove the result is a real element.',
    'State the cost $O(C · log S)$ for a check of cost $C$ over a range of size $S$, search real-valued answers with a fixed number of iterations [Advanced], and know when a direct method is better.',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'binary-search': 'You need the half-open template `first_true(lo, hi, pred)`: it returns the first index in `[lo, hi)` where a monotone predicate is `True`, or `hi` if there is none, and its invariant (`False` on `[L, lo)`, `True` on `[hi, H)`). You also saw that the "index" can be any integer, such as a candidate square root, and that real-valued bisection needs a fixed iteration count.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'A shop sells a shelf in heights of 1 to 200 cm, and you want the **lowest** shelf your tallest vase fits on. You do not try every height in order. You try 100 cm: the vase fits, so anything taller fits too, and the answer is at most 100. You try 50: it does not fit, so nothing shorter fits either. Each try settles a whole half of the remaining heights, because "does it fit?" switches from *no* to *yes* exactly once as the height grows.' },
    { t: 'p', text: 'Many interview problems hide this structure. "What is the slowest eating speed that finishes in $h$ hours?", "What is the smallest ship that delivers everything in $d$ days?", "How far apart can three routers be placed?" None of them gives you a sorted array, but each has a range of candidate answers and a test that, once it says yes, keeps saying yes. **Binary search on the answer** searches that range with the `first_true` template from [Linear and Binary Search](#binary-search). Measured in CPython on $10⁴$ piles of up to $10⁴$ bananas: trying speeds $1, 2, 3, …$ needed **3,301 checks (4.8 s)**; binary search needed **13 checks (0.025 s)**. With piles up to $10⁹$, binary search still needs only **30 checks (0.066 s)**, while the linear scan would need hundreds of millions.' },
    { t: 'predict', prompt: 'At speed $k$ a pile of $p$ bananas takes $⌈p / k⌉$ hours. For piles `[3, 6, 7, 11]` and $h = 8$ hours, what is the smallest integer speed that finishes in time?', accept: ['4'], numeric: true, placeholder: 'a speed', explain: '**4**: at speed 4 the piles take $1 + 2 + 2 + 3 = 8$ hours; at speed 3 they take $1 + 2 + 3 + 4 = 10$. Any speed above 4 also finishes, which is exactly why binary search applies.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'idea', title: 'From indices to answers: the feasibility predicate', label: 'essential',
      blocks: [
        { t: 'p', text: 'In [Linear and Binary Search](#binary-search), `first_true(lo, hi, pred)` found the first **index** where a monotone predicate became true. Nothing in the template needs an array: `mid` is just an integer, and `pred(mid)` can compute anything. Binary search on the answer applies it to the **candidate answers** of an optimisation problem.' },
        { t: 'list', ordered: true, items: [
          '**Name the answer** and its type: an integer speed, capacity, distance, day, or a real number.',
          '**Write the feasibility predicate** `feasible(v)`: "can the task be done if the answer is allowed to be $v$?" It must be answerable directly, usually by one greedy pass.',
          '**Check monotonicity**: if $v$ is feasible, is every larger $v$ feasible (for "minimise"), or every smaller one (for "maximise")?',
          '**Pick bounds** `lo` (no smaller answer can work) and `hi` (a value known to work), and run `first_true`.',
        ] },
        { t: 'p', text: '**Koko eats bananas** (listing 1). Piles $p₁, …, pₙ$; at speed $k$ a pile takes $⌈pᵢ / k⌉$ hours, and you have $h ≥ n$ hours. The answer is the smallest $k$ with $hours(k) = Σ ⌈pᵢ / k⌉ ≤ h$. Speeds below 1 make no sense, and at $k = max(p)$ every pile takes one hour, so $hours ≤ n ≤ h$: the answer lies in $[1, max(p)]$.' },
        { t: 'figure', diagram: A(KOKO_HOURS, [3, 4, 5, 6, 7, 8, 9, 10], { 'k = 4': 3 }), caption: 'Hours needed at speeds $k = 1 … 11$ (slot $i$ is speed $i + 1$) for piles `[3, 6, 7, 11]`. The values never increase as $k$ grows, so "hours ≤ 8" (highlighted) is false, false, false, then true from $k = 4$ on.' },
        { t: 'p', text: '**Why `hi` can be the known-feasible value.** With the half-open range `[1, max(p))`, `first_true` returns `max(p)` when no smaller speed works, and `max(p)` is feasible by the argument above. So the template never evaluates the predicate at `hi`; `hi` is the guaranteed fallback. The same trick works whenever you know one value that always works.' },
        { t: 'table', head: ['approach', 'checks', 'measured ($n = 10⁴$, piles ≤ $10⁴$, $h = 2n$)'], rows: [
          ['try $k = 1, 2, 3, …$', 'answer (3,301 here)', '4.8 s'],
          ['binary search on $k$', '$⌈log₂ max(p)⌉$ (13 here)', '0.025 s'],
          ['binary search, piles ≤ $10⁹$', '30', '0.066 s'],
        ], caption: 'Each check is one $O(n)$ pass. The linear scan is $O(n · answer)$; binary search is $O(n log max(p))$, about 30 passes for any 32-bit input.' },
      ],
    },
    {
      id: 'proof', title: 'Why it is correct: three obligations', label: 'essential',
      blocks: [
        { t: 'p', text: 'Chapter 28 proved that `first_true` returns the first `True` of a predicate that is `False … False, True … True` on the range. So an answer search is correct as soon as three things are shown. Say them out loud in an interview; together they are the proof.' },
        { t: 'callout', tone: 'proof', title: 'Theorem (binary search on the answer)', blocks: [
          { t: 'p', text: 'Let `feasible` be defined on the integers $lo … hi$. Suppose (1) **monotone**: if `feasible(v)` and $v < w ≤ hi$ then `feasible(w)`; (2) **bounds**: no $v < lo$ is feasible, and $hi$ is feasible; (3) **exact check**: `feasible(v)` is `True` exactly when value $v$ can be achieved. Then `first_true(lo, hi, feasible)` returns the optimum $v* = min{v : v feasible}$.' },
          { t: 'p', text: '*Proof.* By (2), $v*$ exists and $lo ≤ v* ≤ hi$. By (1), every $v$ in $[lo, v*)$ is infeasible (if one were feasible, $v*$ would not be the minimum) and every $v$ in $[v*, hi]$ is feasible. So on `[lo, hi)` the predicate is `False` before $v*$ and `True` from $v*$ on, which is exactly the shape `first_true` needs; it returns $v*$ if $v* < hi$, and `hi` $= v*$ otherwise. By (3), what the code computes is the real feasibility. ∎' },
        ] },
        { t: 'p', text: '**Proving monotonicity** is usually one sentence: "a plan that works for $v$ also works for any larger $v$, unchanged". For Koko, $⌈p / k⌉$ never increases when $k$ grows (eating faster cannot take more hours on any pile), so $hours(k)$ is non-increasing and $hours(k) ≤ h$ stays true. For shipping, a schedule that fits a ship of capacity $c$ fits a ship of capacity $c + 1$.' },
        { t: 'callout', tone: 'counterexample', title: 'A predicate that is not monotone', blocks: [
          { t: 'p', text: '"The smallest $k$ with $k mod 5 = 4$" over `[1, 20)`. The predicate is `True` at 4, 9, 14, 19 and `False` in between. `first_true(1, 20, …)` tries 10, 15 and 18 (all false, so `lo` moves past them) and then 19 (true), and returns **19**, although 4 is the answer. The template only finds *a* boundary between a false and a true; without monotonicity there are many boundaries and it can land on any of them. If you cannot argue monotonicity, you cannot binary search.' },
        ] },
        { t: 'p', text: '**The check must be exact in both directions.** A check that sometimes says "feasible" for an infeasible value breaks (3) and makes the search return something too small. A check that misses feasible values returns something too large. The greedy checks in the next section come with their own short proofs for this reason.' },
      ],
    },
    {
      id: 'greedy', title: 'Greedy feasibility checks: ship packages, split arrays', label: 'essential',
      blocks: [
        { t: 'p', text: '**Capacity to ship packages within $d$ days** (listing 2). Packages with weights $w₁, …, wₙ$ must ship in the given order; each day the ship carries a contiguous run of them, at most capacity $c$ in total. Find the smallest $c$ that ships everything in $d$ days. The direct question "best capacity?" is hard; the yes/no question "can capacity $c$ do it in $d$ days?" is easy: load each day greedily until the next package would overflow, and count the days.' },
        { t: 'callout', tone: 'proof', title: 'The greedy uses the fewest days for capacity c (stays ahead)', blocks: [
          { t: 'p', text: 'Assume $c ≥ max(w)$, so every package fits on some day. Let $g₁ < g₂ < …$ be the indices of the last package of each greedy day, and $o₁ < o₂ < …$ the same for any valid schedule. Claim: $gⱼ ≥ oⱼ$ for every $j$ (after $j$ days, greedy has shipped at least as many packages). For $j = 1$: greedy takes the longest prefix that fits, and the other schedule\'s first day is a prefix that fits, so $g₁ ≥ o₁$. For $j > 1$: day $j$ of the other schedule carries packages $oⱼ₋₁ + 1 … oⱼ$, which fit. Greedy\'s day $j$ starts at $gⱼ₋₁ + 1 ≥ oⱼ₋₁ + 1$, so the packages $gⱼ₋₁ + 1 … oⱼ$ are a sub-run of a run that fits, and fit too; greedy takes at least them, so $gⱼ ≥ oⱼ$. Hence when the other schedule finishes after $m$ days, greedy has also finished: greedy uses at most $m$ days. ∎' },
        ] },
        { t: 'p', text: '**Bounds.** `lo = max(w)`, because a smaller ship cannot carry the heaviest package at all; `hi = sum(w)`, which ships everything on day one. **Monotone:** the greedy day count never increases when $c$ grows (any schedule for $c$ is valid for $c + 1$, and greedy is optimal for each). Cost $O(n log(sum(w)))$.' },
        { t: 'callout', tone: 'warning', title: 'The lower bound is part of the check', blocks: [
          { t: 'p', text: 'The greedy assumes every package fits. With `lo = 1`, a capacity below the heaviest package puts that package on a day of its own, over capacity, and the count can still come out small: for weights `[1, 10]` and $d = 2$, capacity 1 "needs" 2 days, so the search returns **1** instead of 10. Either start at `max(w)` or make the check return `False` when a package is too heavy.' },
        ] },
        { t: 'p', text: '**Split array largest sum** (interview problem) is the same problem in different words: split `nums` into $k$ contiguous non-empty parts so that the largest part sum is as small as possible. "Minimise the maximum" is the signal. The dynamic-programming solution is $O(k n²)$; the answer search is $O(n log(sum))$.' },
      ],
    },
    {
      id: 'maximise', title: 'Maximise the minimum: searching for the last feasible value', label: 'essential',
      blocks: [
        { t: 'p', text: '**Magnetic force between balls** (listing 3): place $m$ balls at $m$ of the given distinct positions so that the **smallest** distance between two balls is as **large** as possible. Here `feasible(d)` = "$m$ balls can be placed with every gap at least $d$", and it is monotone the other way: if gaps of at least $d$ are possible, gaps of at least $d − 1$ are too (the same placement works). So the predicate reads `True … True, False … False` as $d$ grows, and the answer is the **last** `True`.' },
        { t: 'formula', text: 'last feasible d  =  first_true(lo, hi, lambda d: not feasible(d)) − 1', caption: '`not feasible` is `False … False, True … True`: the template finds the first infeasible $d$, and the answer is one less. The alternative is a mirrored loop with `mid = (lo + hi + 1) // 2` (coding exercise 2), which is easy to get wrong.' },
        { t: 'callout', tone: 'proof', title: 'The greedy placement is exact', blocks: [
          { t: 'p', text: 'Sort the positions. Greedy places the first ball at the smallest position and each next ball at the first position at least $d$ beyond the previous ball. Stays-ahead again: if any placement with gaps ≥ $d$ puts its balls at $q₁ < q₂ < … < qₘ$, greedy\'s $j$-th ball $bⱼ$ satisfies $bⱼ ≤ qⱼ$. True for $j = 1$ ($b₁$ is the smallest position). If $bⱼ₋₁ ≤ qⱼ₋₁$, then $qⱼ ≥ qⱼ₋₁ + d ≥ bⱼ₋₁ + d$, so $qⱼ$ is a candidate for greedy\'s $j$-th ball and greedy chooses one at most $qⱼ$. So greedy places at least $m$ balls whenever any placement does. ∎' },
        ] },
        { t: 'p', text: '**Which direction?** Ask what happens to feasibility when the candidate grows. Capacities, speeds and "largest part" bounds become easier as they grow (minimise: first `True`). Gaps, sizes of equal pieces and "smallest part" guarantees become harder as they grow (maximise: last `True`). Getting this wrong flips the predicate and returns an endpoint of the range.' },
      ],
    },
    {
      id: 'counting', title: 'k-th smallest by counting', label: 'essential',
      blocks: [
        { t: 'p', text: 'To find the $k$-th smallest element of a collection too large to sort, binary search on the **value** $v$ with the predicate `count(≤ v) >= k`. Counting how many elements are at most $v$ is monotone in $v$ automatically (a larger $v$ counts at least the same elements), so obligation (1) is free; the work is a fast `count`.' },
        { t: 'callout', tone: 'proof', title: 'The answer is always an element', blocks: [
          { t: 'p', text: 'Let $v*$ be the smallest integer with $count(≤ v*) ≥ k$. Then $count(≤ v* − 1) < k ≤ count(≤ v*)$, so the count increases at $v*$, which means at least one element **equals** $v*$. Fewer than $k$ elements are below $v*$ and at least $k$ are at most $v*$, so in sorted order position $k$ holds $v*$. The search never returns a value "between" elements, even though it tries such values along the way. ∎' },
        ] },
        { t: 'list', items: [
          '**Multiplication table** (listing 4): the $m × n$ table $T[i][j] = i · j$. Row $i$ contains $min(⌊v / i⌋, n)$ entries $≤ v$, so `count` is $O(m)$ and the search is $O(m log(mn))$. Measured: the median of a $3 × 10⁴ × 3 × 10⁴$ table ($9 × 10⁸$ entries, too many to build) took **0.15 s**.',
          '**Sorted matrix** (practice problem 4): rows and columns sorted; count by walking a staircase from the bottom-left corner in $O(n)$.',
          '**Pair distances** (practice problem 5): after sorting, the number of pairs with distance $≤ d$ is a two-pointer count in $O(n)$.',
          '**The duplicate in $1 … n$** (listing 5). $n + 1$ values from $1 … n$ with one value repeated. Let $c(m)$ be the number of items $≤ m$. If $m$ is below the duplicate $x$, the items $≤ m$ are distinct values from $1 … m$, so $c(m) ≤ m$. If $m ≥ x$, the items $> m$ are distinct values from $m + 1 … n$, at most $n − m$ of them, so $c(m) ≥ (n + 1) − (n − m) = m + 1$. So "$c(m) > m$" is false below $x$ and true from $x$ on: **the duplicate is `first_true`**. $O(n log n)$ time and $O(1)$ extra space without modifying the input; [Fast and Slow Pointers](#fast-slow-pointers) gets $O(n)$ with Floyd\'s cycle detection.',
        ] },
      ],
    },
    {
      id: 'cost', title: 'Cost, bounds and when not to use it', label: 'essential',
      blocks: [
        { t: 'p', text: 'If the range has $S = hi − lo$ candidates and one check costs $C$, the search makes $⌈log₂(S + 1)⌉$ checks or fewer: $O(C log S)$. With 64-bit answers that is at most 64 checks, and $10⁹$ needs 30. The range barely matters; the check dominates. So spend your effort on making the check $O(n)$, not on squeezing the bounds.' },
        { t: 'table', head: ['problem', 'answer range', 'check', 'total'], rows: [
          ['Koko', '$[1, max(p)]$', 'sum of ceilings, $O(n)$', '$O(n log max(p))$'],
          ['ship / split array', '$[max(w), sum(w)]$', 'greedy days, $O(n)$', '$O(n log sum(w))$'],
          ['magnetic force', '$[1, span]$', 'greedy placement, $O(n)$', '$O(n log n + n log span)$ (sort once)'],
          ['k-th in multiplication table', '$[1, mn]$', 'row counts, $O(m)$', '$O(m log(mn))$'],
          ['k-th pair distance', '$[0, max − min]$', 'two pointers, $O(n)$', '$O(n log n + n log W)$'],
          ['real-valued answer', '$[lo, hi]$ real', 'any', '$O(C · iterations)$'],
        ] },
        { t: 'p', text: '**When not to use it.** If the answer has a formula, use the formula (a single pile at speed $⌈p / h⌉$ needs no search). If the check costs as much as solving the problem directly, the search only adds a $log$ factor. If feasibility is not monotone (the counterexample above), the method is simply wrong; problems with a "sweet spot" in the middle need ternary search on a unimodal function or a different idea. And if the answer must be one of a few given values, sorting those values and binary searching the sorted list (practice problem 3 brute force) is the same idea with fewer checks.' },
      ],
    },
    {
      id: 'real', title: 'Real-valued answers: a fixed number of iterations', label: 'advanced',
      blocks: [
        { t: 'p', text: 'When the answer is a real number, there is no "next value", so the loop keeps an interval $[lo, hi]$ with the invariant **$lo$ is feasible and the optimum lies in $[lo, hi]$**, and halves it a fixed number of times. As chapter 28 showed, `while hi - lo > eps` can loop forever when `eps` is below the spacing of floats at that magnitude; 100 iterations shrink any double-precision interval to the spacing of adjacent floats.' },
        { t: 'p', text: '**Maximum average subarray of length at least $k$** (listing 6). "Is there a subarray of length $≥ k$ with average $≥ x$?" is monotone (a smaller $x$ is easier), and it has an exact $O(n)$ check: the average of a subarray is $≥ x$ iff the sum of $(aᵢ − x)$ over it is $≥ 0$. With prefix sums $P$ of $aᵢ − x$, the best subarray ending at $j$ with length $≥ k$ is $P[j] − min(P[0 … j − k])$, the minimum-prefix idea from [Prefix Sums](#prefix-sums). Direct methods for this problem are much harder; the answer search reduces it to a check you already know.' },
        { t: 'p', text: 'Floating-point checks can misjudge values extremely close to the optimum, so the result is accurate to roughly the rounding error of the sums, not exactly. Round when printing and compare with a tolerance in tests. When exact answers are needed (fractions), search over the finitely many candidate fractions or use exact arithmetic.' },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { diagram: A(['F', 'F', 'F', 'T', 'T', 'T', 'T', 'T', 'T', 'T', 'T'], [3], { first_true: 3 }), caption: 'Koko\'s predicate "hours ≤ 8" over speeds 1–11 (slot $i$ is speed $i + 1$) for piles `[3, 6, 7, 11]`. One switch from F to T: the answer is the first T, speed 4. Static figures: the planned `binary-search` visualizer steps through arrays, not answer ranges.' },
    { diagram: A([1, 2, 3, 4, 7], [0, 3, 4], { 'ball 1': 0, 'ball 2': 3, 'ball 3': 4 }), caption: 'Magnetic force, positions `[1, 2, 3, 4, 7]`, $m = 3$. With $d = 3$ greedy places balls at 1, 4 and 7 (highlighted): feasible. With $d = 4$ it places 1 and 7 only, so the answer is 3, the **last** feasible $d$.' },
    { diagram: G([[1, 2, 3], [2, 4, 6], [3, 6, 9]], [[0, 0], [0, 1], [0, 2], [1, 0], [2, 0]]), caption: 'The $3 × 3$ multiplication table. Five entries are $≤ 3$ (highlighted) and only three are $≤ 2$, so for $k = 5$ the first $v$ with $count(≤ v) ≥ 5$ is $v = 3$, the 5th smallest entry.' },
    { diagram: A([1, 2, 4, 5], [2, 3], { x: 2 }), caption: 'Counts $c(m)$ of items $≤ m$ in `[3, 1, 3, 4, 2]` for $m = 1 … 4$. The test $c(m) > m$ first holds at $m = 3$ (slot 2): 3 is the duplicate.' },
  ],

  // F — code
  code: [
    {
      id: 'koko', title: 'The template on an answer range: Koko eating bananas',
      code: `${FIRST_TRUE}

def min_eating_speed(piles, h):
    """Smallest integer speed k that eats every pile within h hours (h >= len(piles))."""
    def hours(k):
        return sum((p + k - 1) // k for p in piles)   # ceil(p / k) for each pile
    # Speed max(piles) always works (one hour per pile), so it is the fallback hi.
    return first_true(1, max(piles), lambda k: hours(k) <= h)

print(min_eating_speed([3, 6, 7, 11], 8))          # 4
print(min_eating_speed([30, 11, 23, 4, 20], 5))    # 30
print(min_eating_speed([30, 11, 23, 4, 20], 6))    # 23`,
      walkthrough: [
        { lines: [1, 10], text: 'The chapter 28 template, unchanged: half-open `[lo, hi)`, `hi = mid` on `True`, `lo = mid + 1` on `False`. It returns `hi` if no value in the range passes.' },
        { lines: [14, 15], text: 'The check. `(p + k - 1) // k` is the integer ceiling of $p / k$ without floats. One $O(n)$ pass per call.' },
        { lines: [16, 17], text: 'Range `[1, max(piles))` with `max(piles)` as the known-feasible fallback: the template never evaluates `hours(max(piles))`, and returns it if nothing smaller works (the second example).' },
      ],
      tests: [
        { input: 'min_eating_speed([1], 1)', expected: '1' },
        { input: 'min_eating_speed([1000000000], 2)', expected: '500000000' },
        { input: 'min_eating_speed([312884470], 968709470)', expected: '1' },
        { input: 'min_eating_speed([5, 5, 5], 3)', expected: '5' },
      ],
    },
    {
      id: 'ship', title: 'Greedy check: capacity to ship packages within d days',
      code: `${FIRST_TRUE}

def days_needed(weights, cap):
    """Fewest days to ship weights in order with capacity cap (cap >= max(weights))."""
    days, load = 1, 0
    for w in weights:
        if load + w > cap:       # w does not fit today: start a new day
            days += 1
            load = 0
        load += w
    return days

def ship_within_days(weights, days):
    lo = max(weights)            # a smaller ship cannot carry the heaviest package
    hi = sum(weights)            # everything in one day: always feasible
    return first_true(lo, hi, lambda c: days_needed(weights, c) <= days)

print(ship_within_days([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 5))   # 15
print(ship_within_days([3, 2, 2, 4, 1, 4], 3))                # 6
print(ship_within_days([1, 2, 3, 1, 1], 4))                   # 3`,
      walkthrough: [
        { lines: [12, 20], text: 'Greedy: keep loading today until the next package would overflow. Section D proves this uses the fewest possible days for this capacity, so the check is exact.' },
        { lines: [23, 24], text: 'The bounds are part of correctness, not just speed: below `max(weights)` the greedy would put an over-heavy package on its own day and report a wrong (too small) count.' },
        { lines: [25, 25], text: 'Monotone: a bigger ship never needs more days. Cost: $O(n)$ per check, $O(n log(sum))$ in total.' },
      ],
      tests: [
        { input: 'ship_within_days([10], 1)', expected: '10' },
        { input: 'ship_within_days([1, 10], 2)', expected: '10' },
        { input: 'ship_within_days([1, 1, 1, 1], 4)', expected: '1' },
        { input: 'ship_within_days([5, 5, 5, 5], 2)', expected: '10' },
      ],
    },
    {
      id: 'max-min', title: 'Maximise the minimum: magnetic force between balls',
      code: `${FIRST_TRUE}

def can_place(pos, m, d):
    """Greedy: can m balls go on the sorted positions pos with every gap >= d?"""
    count, last = 1, pos[0]          # first ball at the smallest position
    for p in pos[1:]:
        if p - last >= d:
            count += 1
            last = p
    return count >= m

def max_min_distance(position, m):
    """Largest possible smallest gap for m >= 2 balls on distinct positions."""
    pos = sorted(position)
    # can_place is True ... True, False ... False as d grows: find the first False.
    first_bad = first_true(1, pos[-1] - pos[0] + 1, lambda d: not can_place(pos, m, d))
    return first_bad - 1

print(max_min_distance([1, 2, 3, 4, 7], 3))                    # 3
print(max_min_distance([5, 4, 3, 2, 1, 1000000000], 2))        # 999999999
print(max_min_distance([1, 2, 8, 4, 9], 3))                    # 3`,
      walkthrough: [
        { lines: [12, 19], text: 'Greedy placement: always the first position far enough from the previous ball. Section D proves it places as many balls as any placement can.' },
        { lines: [23, 23], text: 'Sort once, $O(n log n)$; every check reuses the sorted list.' },
        { lines: [24, 26], text: 'Feasibility is decreasing in $d$, so search for the first **infeasible** gap and subtract one. The range ends at $span + 1$, where 2 balls already cannot fit; if every $d ≤ span$ works ($m = 2$), the template returns $span + 1$ and the answer is the span.' },
      ],
      tests: [
        { input: 'max_min_distance([1, 2], 2)', expected: '1' },
        { input: 'max_min_distance([1, 2, 3], 3)', expected: '1' },
        { input: 'max_min_distance([10, 1, 4, 7], 4)', expected: '3' },
        { input: 'max_min_distance([1, 100], 2)', expected: '99' },
      ],
    },
    {
      id: 'kth-table', title: 'k-th smallest by counting: the multiplication table',
      code: `${FIRST_TRUE}

def kth_in_table(m, n, k):
    """k-th smallest entry of the m x n table T[i][j] = i * j (1-based rows and columns)."""
    def count_at_most(v):
        return sum(min(v // i, n) for i in range(1, m + 1))   # row i: i, 2i, ..., ni
    # count_at_most(m * n) = m * n >= k, so m * n is a safe fallback.
    return first_true(1, m * n, lambda v: count_at_most(v) >= k)

print(kth_in_table(3, 3, 5))                     # 3
print(kth_in_table(2, 3, 6))                     # 6
print(kth_in_table(30000, 30000, 450000000))     # 168028638`,
      walkthrough: [
        { lines: [14, 15], text: 'Row $i$ holds $i, 2i, …, ni$; the ones $≤ v$ are the first $min(⌊v / i⌋, n)$. So counting is $O(m)$ and never builds the table.' },
        { lines: [16, 17], text: 'Counting is monotone in $v$ for free. The proof in section D shows the first $v$ with $count ≥ k$ is an actual entry. The last line is the median of $9 × 10⁸$ entries in about 0.15 s.' },
      ],
      tests: [
        { input: 'kth_in_table(1, 1, 1)', expected: '1' },
        { input: 'kth_in_table(1, 5, 4)', expected: '4' },
        { input: 'kth_in_table(4, 4, 16)', expected: '16' },
        { input: 'kth_in_table(3, 4, 7)', expected: '4' },
      ],
    },
    {
      id: 'duplicate', title: 'The duplicate in 1..n by counting',
      code: `${FIRST_TRUE}

def find_duplicate(nums):
    """nums holds n + 1 values from 1..n with exactly one value repeated (possibly many times).
    O(n log n) time, O(1) extra space, nums is not modified."""
    n = len(nums) - 1
    def too_many(m):                 # more than m items are <= m
        return sum(1 for x in nums if x <= m) > m
    return first_true(1, n, too_many)

print(find_duplicate([1, 3, 4, 2, 2]))   # 2
print(find_duplicate([3, 1, 3, 4, 2]))   # 3
print(find_duplicate([2, 2, 2, 2, 2]))   # 2`,
      walkthrough: [
        { lines: [16, 17], text: '`too_many(m)` is false below the duplicate and true from it on (the pigeonhole argument in section D), so the duplicate is the first `True`.' },
        { lines: [18, 18], text: 'If nothing in `[1, n)` passes, the duplicate is $n$, which is exactly the fallback `hi`.' },
      ],
      tests: [
        { input: 'find_duplicate([1, 1])', expected: '1' },
        { input: 'find_duplicate([1, 4, 4, 2, 4])', expected: '4' },
        { input: 'find_duplicate([3, 3, 3, 3])', expected: '3' },
        { input: 'find_duplicate([1, 2, 3, 4, 4])', expected: '4' },
      ],
    },
    {
      id: 'max-average', title: 'Real-valued answer: maximum average of length at least k [Advanced]',
      code: `def max_average_at_least_k(nums, k):
    """Largest average of a contiguous subarray of length >= k (to about 1e-9)."""
    def some_average_at_least(x):
        # average >= x  <=>  sum of (a - x) >= 0. Best such sum with length >= k:
        # P[j] - min(P[0..j-k]) over prefix sums P of (a - x).
        P = [0.0]
        for a in nums:
            P.append(P[-1] + a - x)
        min_left = float('inf')
        for j in range(k, len(nums) + 1):
            min_left = min(min_left, P[j - k])
            if P[j] - min_left >= 0:
                return True
        return False

    lo, hi = min(nums), max(nums)    # invariant: lo is feasible, the answer is in [lo, hi]
    for _ in range(100):             # fixed count, never "while hi - lo > eps"
        mid = (lo + hi) / 2
        if some_average_at_least(mid):
            lo = mid
        else:
            hi = mid
    return lo

print(round(max_average_at_least_k([1, 12, -5, -6, 50, 3], 4), 5))   # 12.75
print(round(max_average_at_least_k([5], 1), 5))                      # 5.0
print(round(max_average_at_least_k([0, 4, 0, 3, 2], 1), 5))          # 4.0`,
      walkthrough: [
        { lines: [3, 14], text: 'The exact $O(n)$ check: subtract $x$ from every item, then ask whether some window of length $≥ k$ has a non-negative sum, using the running minimum of prefixes that end at least $k$ earlier.' },
        { lines: [16, 16], text: 'Every subarray\'s average is at least `min(nums)`, so `lo` is feasible; no average exceeds `max(nums)`.' },
        { lines: [17, 22], text: 'A fixed 100 halvings. A feasible `mid` raises `lo`, an infeasible one lowers `hi`, and the invariant holds throughout.' },
      ],
      tests: [
        { input: 'round(max_average_at_least_k([1, 2, 3], 3), 6)', expected: '2.0' },
        { input: 'round(max_average_at_least_k([-1, -2, -3], 2), 6)', expected: '-1.5' },
        { input: 'round(max_average_at_least_k([4, 2, 1, 3, 3], 2), 6)', expected: '3.0' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'answer search, range of size $S$, check cost $C$', best: '$O(C log S)$', average: '$O(C log S)$', worst: '$O(C log S)$', space: 'the check\'s space', why: 'The template halves the range every step, $⌈log₂(S + 1)⌉$ checks at most; its own bookkeeping is $O(1)$.' },
      { operation: 'Koko eating bananas', worst: '$O(n log max(p))$', space: '$O(1)$', why: '$O(n)$ sum of ceilings per check; about 30 checks for values up to $10⁹$.' },
      { operation: 'ship within $d$ days / split array', worst: '$O(n log sum(w))$', space: '$O(1)$', why: 'One greedy pass per check over the range $[max(w), sum(w)]$.' },
      { operation: 'maximise the minimum gap', worst: '$O(n log n + n log span)$', space: '$O(n)$ for the sorted copy', why: 'Sort once, then one greedy pass per check.' },
      { operation: 'k-th smallest by counting', worst: '$O(C · log(value range))$ for a count costing $C$', space: 'depends on the count', why: 'Multiplication table: $O(m)$ count; sorted matrix: $O(n)$ staircase; pair distances: $O(n)$ two pointers after an $O(n log n)$ sort.' },
      { operation: 'duplicate in $1 … n$ by counting', worst: '$O(n log n)$', space: '$O(1)$', why: '$⌈log₂ n⌉$ counting passes of $O(n)$, nothing stored. Floyd\'s method is $O(n)$; a set is $O(n)$ time and space.' },
      { operation: 'real-valued answer', worst: '$O(C · iterations)$', space: 'the check\'s space', why: 'A fixed number of halvings (100 here), each one check.' },
    ],
    notes: [
      { t: 'p', text: '**Theory against practice.** The logarithm is tiny in practice: 13 checks for answers up to $10⁴$, 30 up to $10⁹$, 64 up to $10¹⁹$. So the total is "a few dozen passes of the check". Measured on $10⁴$ piles: 0.025 s versus 4.8 s for the linear scan over speeds. The check usually allocates nothing, so the space is $O(1)$ beyond the input, except where the check needs a sorted copy or prefix sums.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Koko, step by step', level: 'beginner',
      problem: [{ t: 'p', text: 'Run listing 1 on piles `[3, 6, 7, 11]`, $h = 8$. Range `[1, 11)`, fallback 11.' }],
      steps: [
        { text: '`lo = 1`, `hi = 11`, `mid = 6`: hours $1 + 1 + 2 + 2 = 6 ≤ 8$, feasible. The answer is at most 6: `hi = 6`.', state: A(KOKO_HOURS, [5], { lo: 0, mid: 5, hi: 10 }) },
        { text: '`mid = (1 + 6) // 2 = 3`: hours $1 + 2 + 3 + 4 = 10 > 8$, infeasible, and so is every slower speed: `lo = 4`.', state: A(KOKO_HOURS, [2], { lo: 0, mid: 2, hi: 5 }) },
        { text: '`mid = (4 + 6) // 2 = 5`: hours $1 + 2 + 2 + 3 = 8$, feasible: `hi = 5`.', state: A(KOKO_HOURS, [4], { lo: 3, mid: 4, hi: 5 }) },
        { text: '`mid = (4 + 5) // 2 = 4`: hours $1 + 2 + 2 + 3 = 8$, feasible: `hi = 4`. Now `lo == hi == 4`: return **4**. Four checks instead of trying 1, 2, 3, 4 in order; for answers near $10⁹$ it would be 30 checks instead of $10⁹$.', state: A(KOKO_HOURS, [3], { 'lo = hi': 3 }) },
      ],
      takeaway: 'The template is unchanged from chapter 28; only the predicate is new. Every check discards a whole half of the remaining speeds because feasibility is monotone.',
    },
    {
      title: 'Ship packages: the greedy check and the search', level: 'easy',
      problem: [{ t: 'p', text: 'Weights `[1, 2, 3, 4, 5, 6, 7, 8, 9, 10]`, $d = 5$ days. Range `[10, 55)`.' }],
      steps: [
        { text: '`mid = 32`: greedy days `[1..7]` (28), `[8, 9, 10]` (27): 2 days ≤ 5, `hi = 32`. `mid = 21`: `[1..6]` (21), `[7, 8]`, `[9, 10]`: 3 days, `hi = 21`.' },
        { text: '`mid = 15`: `[1..5]` (15), `[6, 7]` (13), `[8]`, `[9]`, `[10]`: 5 days, `hi = 15`. `mid = 12`: `[1..4]` (10), `[5, 6]`, `[7]`, `[8]`, `[9]`, `[10]`: 6 days, `lo = 13`.', state: A([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], [0, 1, 2, 3, 4], { 'day 1': 0, 'day 2': 5 }) },
        { text: '`mid = 14`: `[1..4]` (10, adding 5 would make 15), `[5, 6]` (11), `[7]` (7, adding 8 makes 15), `[8]`, `[9]`, `[10]`: 6 days, `lo = 15`. Now `lo == hi`: answer **15**.' },
        { text: 'Why 14 fails although the total weight is $55 ≤ 5 · 14 = 70$: packages must stay in order and cannot be split, so averages do not decide feasibility. The greedy check accounts for that exactly.' },
      ],
      takeaway: 'Write the check first, test it on two capacities by hand, then wrap it in the template. The search is the easy part.',
    },
    {
      title: 'Maximise the minimum gap', level: 'medium',
      problem: [{ t: 'p', text: 'Positions `[1, 2, 3, 4, 7]`, $m = 3$ balls. Listing 3 searches for the first infeasible $d$ in `[1, 7)`.' }],
      steps: [
        { text: '`mid = 4`: greedy puts balls at 1, then the first position ≥ 5, which is 7: only 2 balls. Infeasible, so `not can_place` is `True`: `hi = 4`.', state: A([1, 2, 3, 4, 7], [0, 4]) },
        { text: '`mid = 2`: balls at 1, 3, 7: feasible, `not can_place` is `False`: `lo = 3`.', state: A([1, 2, 3, 4, 7], [0, 2, 4]) },
        { text: '`mid = 3`: balls at 1, 4, 7: feasible: `lo = 4`. Now `lo == hi == 4`: the first infeasible gap is 4.', state: A([1, 2, 3, 4, 7], [0, 3, 4]) },
        { text: 'Answer $4 − 1 = $ **3**. Returning `first_bad` itself (4) is the classic off-by-one: it is the smallest gap that does **not** work.' },
      ],
      takeaway: 'For "maximise", feasibility decreases as the candidate grows: search for the first failure and step back one.',
    },
    {
      title: 'The duplicate by counting', level: 'hard',
      problem: [{ t: 'p', text: 'Run listing 5 on `[3, 1, 3, 4, 2]` ($n = 4$), and explain why the predicate is monotone even though the array is not sorted.' }],
      steps: [
        { text: 'Counts of items $≤ m$: $c(1) = 1$, $c(2) = 2$, $c(3) = 4$, $c(4) = 5$. The test $c(m) > m$: F, F, T, T.', state: A([1, 2, 4, 5], [2, 3]) },
        { text: 'Search `[1, 4)`: `mid = 2`, $c(2) = 2$, not $> 2$: `lo = 3`. `mid = 3`, $c(3) = 4 > 3$: `hi = 3`. Return **3**.' },
        { text: 'Monotone by pigeonhole: below the duplicate $x$, the items $≤ m$ are distinct values from $1 … m$, so at most $m$ of them. From $x$ on, the items $> m$ are distinct values from $m + 1 … n$, at most $n − m$, so at least $m + 1$ items are $≤ m$.' },
        { text: 'Same answer, different trade-offs: a set finds it in $O(n)$ with $O(n)$ memory; sorting a copy uses $O(n)$ memory; this search uses $O(1)$ memory and leaves the input untouched, at $O(n log n)$; Floyd\'s cycle method ([Fast and Slow Pointers](#fast-slow-pointers)) gets both $O(n)$ time and $O(1)$ space.' },
      ],
      takeaway: 'The array need not be sorted: monotonicity lives in the predicate over values, not in the input.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Binary searching a predicate that is not monotone', blocks: [
      { t: 'p', text: 'The template finds *a* place where false turns into true. If the predicate can turn back to false, the answer it returns is arbitrary (section D: 19 instead of 4). Before writing the loop, write the sentence "if $v$ works then $v + 1$ works because …". If you cannot finish the sentence, stop.' },
    ] },
    { kind: 'mistake', title: 'A lower bound that the check silently relies on', blocks: [
      { t: 'p', text: 'Greedy checks often assume something about the candidate, such as "every package fits". Starting the ship search at `lo = 1` returns 1 for `[1, 10]` in 2 days. Either derive `lo` from the assumption (`max(weights)`), or make the check reject candidates that break it.' },
    ] },
    { kind: 'mistake', title: 'Off by one in "maximise" problems', blocks: [
      { t: 'p', text: 'Searching for the first infeasible value and returning it, instead of it minus one, gives an answer that does not work. Mirrored loops (`lo = mid`, `hi = mid - 1`) need `mid = (lo + hi + 1) // 2`; with the usual floor, `lo = mid` never moves when `hi = lo + 1` and the loop never ends. Reusing `first_true` on `not feasible` avoids both.' },
    ] },
    { kind: 'edge-case', title: 'No feasible answer, or a range of one', blocks: [
      { t: 'list', items: [
        'Bouquets (practice problem 3): if $m · k > n$ no day works; return $−1$ before searching instead of trusting the fallback.',
        'If `lo == hi`, the template returns `lo` without a single check, so `hi` must really be feasible.',
        'Negative ranges: Python\'s `//` floors, so `(lo + hi) // 2` stays inside `[lo, hi)` even for negative values (practice problem 4).',
      ] },
    ] },
    { kind: 'misconception', title: '"Binary search needs a sorted array"', blocks: [
      { t: 'p', text: 'It needs a monotone predicate over an ordered range. Koko\'s piles, the shipping weights and the duplicate array are all unsorted. Some checks sort a copy (magnetic force, pair distances), but that is part of the check, not a requirement of the search.' },
    ] },
    { kind: 'edge-case', title: 'Floating-point answers', blocks: [
      { t: 'p', text: 'Use a fixed number of iterations (100 is plenty for doubles) and round only at the end. Comparing `hi - lo > 1e-9` can loop forever for large magnitudes, and an `eps` that is too large returns an answer that fails the required precision.' },
    ] },
    { kind: 'interview-pitfall', title: 'Writing the loop before the check', blocks: [
      { t: 'p', text: 'Interviewers grade the reasoning. Say: "the answer is a capacity between `max(w)` and `sum(w)`; feasibility is monotone because a bigger ship can follow the same schedule; the greedy check is exact by a stays-ahead argument; so binary search gives $O(n log sum)$." Then code the check, test it on two values, and only then add the six-line template.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'binary-search-answer', note: 'The chapter\'s pattern. Signals: "minimum speed / capacity / time", "minimise the maximum", "maximise the minimum", "k-th smallest" of something too large to list, and constraints with huge values (up to $10⁹$) but a cheap yes/no check.' },
    { pattern: 'binary-search', note: 'The same `first_true` template ([Linear and Binary Search](#binary-search)); only the meaning of the index changes.' },
    { pattern: 'greedy', note: 'Most checks are greedy passes with a stays-ahead proof (ship packages, split array, ball placement, bouquets). [Greedy](#greedy) develops these proofs.' },
    { pattern: 'two-pointers', note: 'Counting pairs with distance $≤ d$ in a sorted array is a two-pointer count ([Two Pointers](#two-pointers)).' },
    { pattern: 'prefix-sum', note: 'Real-valued checks over subarray averages reduce to prefix sums and a running minimum ([Prefix Sums](#prefix-sums)).' },
    { pattern: 'fast-slow', note: 'The duplicate in $1 … n$: counting search is $O(n log n)$, Floyd\'s cycle detection is $O(n)$ ([Fast and Slow Pointers](#fast-slow-pointers)).' },
  ],

  // K — problems
  problems: [
    {
      id: 'binary-search-on-answer/smallest-divisor', title: 'Smallest divisor under a threshold', level: 'beginner', patterns: ['binary-search-answer'],
      statement: [{ t: 'p', text: 'Given positive integers `nums` and `threshold` (with `threshold >= len(nums)`), find the smallest positive integer $d$ such that $Σ ⌈nums[i] / d⌉ ≤ threshold$.' }],
      examples: [
        { input: 'nums = [1, 2, 5, 9], threshold = 6', output: '5', explanation: 'With $d = 5$: $1 + 1 + 1 + 2 = 5 ≤ 6$; with $d = 4$: $1 + 1 + 2 + 3 = 7$.' },
        { input: 'nums = [44, 22, 33, 11, 1], threshold = 5', output: '44' },
      ],
      constraints: ['$1 ≤ n ≤ 5 × 10⁴$', '$1 ≤ nums[i] ≤ 10⁶$', '$n ≤ threshold ≤ 10⁶$'],
      hints: [
        'Does a larger divisor ever make the sum larger?',
        'With $d = max(nums)$ every term is 1, so the sum is $n ≤ threshold$.',
        'Binary search $d$ in `[1, max(nums))` with `max(nums)` as the fallback.',
      ],
      bruteForce: {
        idea: 'Try $d = 1, 2, 3, …$ until the sum fits.',
        code: `def smallest_divisor(nums, threshold):
    d = 1
    while sum((x + d - 1) // d for x in nums) > threshold:
        d += 1
    return d`,
        time: '$O(n · answer)$, up to $O(n · max(nums))$', space: '$O(1)$',
      },
      optimized: {
        idea: 'The sum of ceilings is non-increasing in $d$: binary search the first $d$ that fits.',
        code: `def smallest_divisor(nums, threshold):
    def fits(d):
        return sum((x + d - 1) // d for x in nums) <= threshold
    lo, hi = 1, max(nums)            # max(nums) always fits
    while lo < hi:
        mid = (lo + hi) // 2
        if fits(mid):
            hi = mid
        else:
            lo = mid + 1
    return lo`,
        time: '$O(n log max(nums))$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Monotone:** for each $x$, $⌈x / d⌉$ is non-increasing in $d$, so the sum is too, and "sum ≤ threshold" stays true once true. **Bounds:** $d ≥ 1$ by definition; $d = max(nums)$ gives the sum $n ≤ threshold$. **Exact:** `fits` computes the sum itself. By the theorem in section D, the loop returns the smallest fitting $d$.' },
      ],
      tests: [
        { input: 'smallest_divisor([1, 2, 5, 9], 6)', expected: '5' },
        { input: 'smallest_divisor([44, 22, 33, 11, 1], 5)', expected: '44' },
        { input: 'smallest_divisor([21212, 10101, 12121], 1000000)', expected: '1' },
        { input: 'smallest_divisor([2, 3, 5, 7, 11], 11)', expected: '3' },
        { input: 'smallest_divisor([1], 1)', expected: '1' },
      ],
    },
    {
      id: 'binary-search-on-answer/trips', title: 'Minimum time to complete trips', level: 'easy', patterns: ['binary-search-answer'],
      statement: [{ t: 'p', text: 'Bus $i$ takes `time[i]` minutes per trip and starts a new trip as soon as one ends; buses run independently. Return the minimum number of minutes after which all buses together have completed at least `total_trips` trips.' }],
      examples: [
        { input: 'time = [1, 2, 3], total_trips = 5', output: '3', explanation: 'At $t = 3$: $3 + 1 + 1 = 5$ trips. At $t = 2$: $2 + 1 + 0 = 3$.' },
        { input: 'time = [2], total_trips = 1', output: '2' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁵$', '$1 ≤ time[i], total_trips ≤ 10⁷$'],
      hints: [
        'How many trips are complete at time $t$? Each bus contributes $⌊t / time[i]⌋$.',
        'That count only grows with $t$.',
        'An upper bound: the fastest bus alone finishes `total_trips` trips by `min(time) * total_trips`.',
      ],
      bruteForce: {
        idea: 'Advance the clock one minute at a time and count trips.',
        code: `def minimum_time(time, total_trips):
    t = 1
    while sum(t // x for x in time) < total_trips:
        t += 1
    return t`,
        time: '$O(n · answer)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'Binary search the first $t$ with $Σ ⌊t / time[i]⌋ ≥ total_trips$.',
        code: `def minimum_time(time, total_trips):
    def enough(t):
        return sum(t // x for x in time) >= total_trips
    lo, hi = 1, min(time) * total_trips   # the fastest bus alone gets there by hi
    while lo < hi:
        mid = (lo + hi) // 2
        if enough(mid):
            hi = mid
        else:
            lo = mid + 1
    return lo`,
        time: '$O(n log(min(time) · total_trips))$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Bus $i$ completes exactly $⌊t / time[i]⌋$ trips by time $t$, so the check is exact. Each term is non-decreasing in $t$, so "enough" is monotone. The fastest bus alone completes `total_trips` trips by `min(time) * total_trips`, so `hi` is feasible, and no $t < 1$ completes anything. The search returns the first feasible minute. With $10⁷ × 10⁷ = 10¹⁴$ as the largest `hi`, that is at most 47 checks.' },
      ],
      tests: [
        { input: 'minimum_time([1, 2, 3], 5)', expected: '3' },
        { input: 'minimum_time([2], 1)', expected: '2' },
        { input: 'minimum_time([5, 10, 10], 9)', expected: '25' },
        { input: 'minimum_time([3, 3, 3], 3)', expected: '3' },
      ],
    },
    {
      id: 'binary-search-on-answer/bouquets', title: 'Minimum number of days to make m bouquets', level: 'medium', patterns: ['binary-search-answer', 'greedy'],
      statement: [{ t: 'p', text: 'Flower $i$ blooms on day `bloom_day[i]` and stays bloomed. A bouquet needs $k$ **adjacent** bloomed flowers, and each flower can be in at most one bouquet. Return the minimum day on which $m$ bouquets can be made, or $−1$ if it is never possible.' }],
      examples: [
        { input: 'bloom_day = [1, 10, 3, 10, 2], m = 3, k = 1', output: '3' },
        { input: 'bloom_day = [1, 10, 3, 10, 2], m = 3, k = 2', output: '-1', explanation: '$m · k = 6 > 5$ flowers.' },
        { input: 'bloom_day = [7, 7, 7, 7, 12, 7, 7], m = 2, k = 3', output: '12', explanation: 'On day 7 only the first run of four gives one bouquet; on day 12 all seven flowers are one run of seven: two bouquets.' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁵$', '$1 ≤ bloom_day[i] ≤ 10⁹$', '$1 ≤ m ≤ 10⁶$, $1 ≤ k ≤ n$'],
      hints: [
        'If $m · k > n$, return $−1$ at once. Otherwise the last bloom day always works.',
        'For a fixed day, how many bouquets can you make? Scan left to right and count runs of bloomed flowers.',
        'A run of $L$ consecutive bloomed flowers gives $⌊L / k⌋$ bouquets; greedily cutting a bouquet as soon as the run reaches $k$ achieves that.',
      ],
      bruteForce: {
        idea: 'Try each distinct bloom day in increasing order with the greedy count.',
        code: `def min_days(bloom_day, m, k):
    if m * k > len(bloom_day):
        return -1
    for day in sorted(set(bloom_day)):
        bouquets = run = 0
        for b in bloom_day:
            run = run + 1 if b <= day else 0
            if run == k:
                bouquets += 1
                run = 0
        if bouquets >= m:
            return day
    return -1`,
        time: '$O(n · d)$ for $d$ distinct days, up to $O(n²)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Binary search the day over `[min(bloom_day), max(bloom_day)]` with the greedy count.',
        code: `def min_days(bloom_day, m, k):
    if m * k > len(bloom_day):
        return -1
    def can_make(day):
        bouquets = run = 0
        for b in bloom_day:
            run = run + 1 if b <= day else 0     # length of the current bloomed run
            if run == k:                         # cut a bouquet as soon as possible
                bouquets += 1
                run = 0
        return bouquets >= m
    lo, hi = min(bloom_day), max(bloom_day)      # on day max(...) everything has bloomed
    while lo < hi:
        mid = (lo + hi) // 2
        if can_make(mid):
            hi = mid
        else:
            lo = mid + 1
    return lo`,
        time: '$O(n log max(bloom_day))$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Exact check.** Bouquets cannot cross an unbloomed flower, so each maximal run of $L$ bloomed flowers is independent and holds at most $⌊L / k⌋$ disjoint blocks of $k$; the greedy cut achieves exactly that by cutting at $k, 2k, …$ along the run. **Monotone:** a flower bloomed on day $d$ is still bloomed on $d + 1$, so runs only merge and grow, and the count never drops. **Bounds:** before `min(bloom_day)` nothing has bloomed; on `max(bloom_day)` the whole array is one run of $n ≥ m · k$, giving $⌊n / k⌋ ≥ m$ bouquets. The search therefore returns the first feasible day, and the answer is always an actual bloom day (the count only changes on bloom days).' },
      ],
      tests: [
        { input: 'min_days([1, 10, 3, 10, 2], 3, 1)', expected: '3' },
        { input: 'min_days([1, 10, 3, 10, 2], 3, 2)', expected: '-1' },
        { input: 'min_days([7, 7, 7, 7, 12, 7, 7], 2, 3)', expected: '12' },
        { input: 'min_days([1000000000, 1000000000], 1, 1)', expected: '1000000000' },
        { input: 'min_days([1, 10, 2, 9, 3, 8, 4, 7, 5, 6], 4, 2)', expected: '9' },
      ],
    },
    {
      id: 'binary-search-on-answer/kth-sorted-matrix', title: 'k-th smallest element in a sorted matrix', level: 'medium', patterns: ['binary-search-answer', 'matrix-traversal'],
      statement: [{ t: 'p', text: 'Every row and every column of an $n × n$ matrix is sorted in non-decreasing order. Return the $k$-th smallest element (counting duplicates). Use less than $O(n²)$ memory.' }],
      examples: [
        { input: 'matrix = [[1, 5, 9], [10, 11, 13], [12, 13, 15]], k = 8', output: '13', explanation: 'Sorted: 1, 5, 9, 10, 11, 12, 13, 13, 15.' },
        { input: 'matrix = [[-5]], k = 1', output: '-5' },
      ],
      constraints: ['$1 ≤ n ≤ 300$', '$−10⁹ ≤ matrix[i][j] ≤ 10⁹$', '$1 ≤ k ≤ n²$'],
      hints: [
        'Flattening and sorting is $O(n² log n)$ time and $O(n²)$ memory.',
        'Search on the value $v$: the answer is the smallest $v$ with at least $k$ entries $≤ v$.',
        'Count entries $≤ v$ in $O(n)$: start at the bottom-left; if the entry is $≤ v$, the whole column above it is too (add `row + 1`, move right); otherwise move up.',
      ],
      bruteForce: {
        idea: 'Flatten and sort.',
        code: `def kth_smallest(matrix, k):
    return sorted(x for row in matrix for x in row)[k - 1]`,
        time: '$O(n² log n)$', space: '$O(n²)$',
      },
      optimized: {
        idea: 'Binary search on the value with an $O(n)$ staircase count.',
        code: `def kth_smallest(matrix, k):
    n = len(matrix)
    def count_at_most(v):
        count, row, col = 0, n - 1, 0          # start at the bottom-left corner
        while row >= 0 and col < n:
            if matrix[row][col] <= v:
                count += row + 1               # this entry and everything above it
                col += 1
            else:
                row -= 1
        return count
    lo, hi = matrix[0][0], matrix[n - 1][n - 1]   # hi has all n * n entries below it
    while lo < hi:
        mid = (lo + hi) // 2                   # floors correctly for negatives too
        if count_at_most(mid) >= k:
            hi = mid
        else:
            lo = mid + 1
    return lo`,
        time: '$O(n log(max − min))$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: '**The count.** Invariant: every column left of `col` has been counted, and in columns `col` and later every entry below row `row` is $> v$. If `matrix[row][col]` $≤ v$, the entries above it in that column are no larger (columns are sorted), so exactly `row + 1` entries of column `col` are $≤ v$; add them and move right. If it is $> v$, every entry to its right in that row is at least as large (rows are sorted), so the whole row is $> v$ from `col` on; move up. Both moves keep the invariant, and each step moves up or right, so there are at most $2n$ steps.' },
        { t: 'p', text: '**The search.** $count(≤ v)$ is monotone, `lo` = the minimum has count ≥ 1 and `hi` = the maximum has count $n² ≥ k$. The first $v$ with $count(≤ v) ≥ k$ is the $k$-th smallest, and it is an element of the matrix (section D\'s argument). Python\'s `//` floors, so `mid` stays in `[lo, hi)` when values are negative.' },
      ],
      tests: [
        { input: 'kth_smallest([[1, 5, 9], [10, 11, 13], [12, 13, 15]], 8)', expected: '13' },
        { input: 'kth_smallest([[-5]], 1)', expected: '-5' },
        { input: 'kth_smallest([[1, 2], [1, 3]], 2)', expected: '1' },
        { input: 'kth_smallest([[-5, -4], [-5, -4]], 3)', expected: '-4' },
        { input: 'kth_smallest([[1, 3, 5], [6, 7, 12], [11, 14, 14]], 9)', expected: '14' },
      ],
    },
    {
      id: 'binary-search-on-answer/kth-pair-distance', title: 'k-th smallest pair distance', level: 'hard', patterns: ['binary-search-answer', 'two-pointers', 'sorting'],
      statement: [{ t: 'p', text: 'The distance of a pair $i < j$ is $|nums[i] − nums[j]|$. Return the $k$-th smallest distance among all $n(n − 1)/2$ pairs.' }],
      examples: [
        { input: 'nums = [1, 3, 1], k = 1', output: '0', explanation: 'Distances 2, 0, 2.' },
        { input: 'nums = [1, 6, 1], k = 3', output: '5' },
      ],
      constraints: ['$2 ≤ n ≤ 10⁴$', '$0 ≤ nums[i] ≤ 10⁶$', '$1 ≤ k ≤ n(n − 1)/2$'],
      hints: [
        'All pairs is $5 × 10⁷$ distances for $n = 10⁴$: too slow and too big.',
        'After sorting, how many pairs have distance $≤ d$? For each right end $j$, the valid left ends form a contiguous block ending at $j − 1$.',
        'That left boundary only moves right as $j$ grows: a two-pointer count in $O(n)$. Binary search $d$ in $[0, max − min]$.',
      ],
      bruteForce: {
        idea: 'List every pair distance and sort.',
        code: `def smallest_distance_pair(nums, k):
    n = len(nums)
    dists = sorted(abs(nums[i] - nums[j]) for i in range(n) for j in range(i + 1, n))
    return dists[k - 1]`,
        time: '$O(n² log n)$', space: '$O(n²)$',
      },
      optimized: {
        idea: 'Sort, then binary search $d$ with a two-pointer count of pairs at distance $≤ d$.',
        code: `def smallest_distance_pair(nums, k):
    a = sorted(nums)
    n = len(a)
    def pairs_at_most(d):
        count = left = 0
        for right in range(n):
            while a[right] - a[left] > d:   # shrink until the block fits
                left += 1
            count += right - left            # pairs (left..right-1, right)
        return count
    lo, hi = 0, a[-1] - a[0]
    while lo < hi:
        mid = (lo + hi) // 2
        if pairs_at_most(mid) >= k:
            hi = mid
        else:
            lo = mid + 1
    return lo`,
        time: '$O(n log n + n log W)$ for $W = max − min$', space: '$O(n)$ for the sorted copy',
      },
      whyItWorks: [
        { t: 'p', text: '**The count is exact.** In sorted order, for a fixed `right`, the pairs with distance $≤ d$ are exactly those whose left index is in `[left, right)`, where `left` is the first index with $a[right] − a[left] ≤ d$ (all later indices are closer). As `right` grows, $a[right]$ grows, so that first index never moves left: `left` only advances, $O(n)$ moves in total per count (the [Sliding Window](#sliding-window) argument).' },
        { t: 'p', text: '**The search.** The count is monotone in $d$; $d = 0$ is the smallest possible distance and $d = max − min$ counts every pair, so the range contains the answer, and the first $d$ with $count ≥ k$ is an actual distance by the counting argument in section D. Total $O(n log n)$ for sorting plus $O(n)$ per check over about 20 checks for $W ≤ 10⁶$.' },
      ],
      tests: [
        { input: 'smallest_distance_pair([1, 3, 1], 1)', expected: '0' },
        { input: 'smallest_distance_pair([1, 1, 1], 2)', expected: '0' },
        { input: 'smallest_distance_pair([1, 6, 1], 3)', expected: '5' },
        { input: 'smallest_distance_pair([62, 100, 4], 2)', expected: '58' },
        { input: 'smallest_distance_pair([9, 10, 7, 10, 6, 1, 5, 4, 9, 8], 18)', expected: '2' },
      ],
    },
    {
      id: 'binary-search-on-answer/split-array', title: 'Split array largest sum', level: 'interview', patterns: ['binary-search-answer', 'greedy'],
      statement: [{ t: 'p', text: 'Split the non-negative integers `nums` into $k$ non-empty contiguous parts so that the largest part sum is as small as possible, and return that sum. Explain why your method is correct.' }],
      examples: [
        { input: 'nums = [7, 2, 5, 10, 8], k = 2', output: '18', explanation: '`[7, 2, 5]` and `[10, 8]`.' },
        { input: 'nums = [1, 2, 3, 4, 5], k = 2', output: '9' },
        { input: 'nums = [1, 4, 4], k = 3', output: '4' },
      ],
      constraints: ['$1 ≤ n ≤ 1000$', '$0 ≤ nums[i] ≤ 10⁶$', '$1 ≤ k ≤ min(50, n)$'],
      hints: [
        '"Minimise the largest" is the signal. Fix a bound $s$: can the array be split into at most $k$ parts with every part sum $≤ s$?',
        'Greedy: extend the current part while it stays $≤ s$. It uses the fewest parts (the shipping proof).',
        'If greedy needs fewer than $k$ parts, can you still make exactly $k$? Splitting a part never increases a part sum.',
      ],
      bruteForce: {
        idea: 'Dynamic programming over (start index, parts left), trying every end of the first part.',
        code: `from functools import lru_cache

def split_array(nums, k):
    n = len(nums)
    P = [0]
    for x in nums:
        P.append(P[-1] + x)
    @lru_cache(maxsize=None)
    def best(i, parts):              # nums[i:] into exactly 'parts' non-empty parts
        if parts == 1:
            return P[n] - P[i]
        result = float('inf')
        for j in range(i + 1, n - parts + 2):    # first part is nums[i:j]
            result = min(result, max(P[j] - P[i], best(j, parts - 1)))
        return result
    return best(0, k)`,
        time: '$O(k n²)$', space: '$O(k n)$',
      },
      optimized: {
        idea: 'Binary search the bound $s$ in $[max(nums), sum(nums)]$ with the greedy part count.',
        code: `def split_array(nums, k):
    def parts_needed(s):             # greedy, assumes s >= max(nums)
        parts, current = 1, 0
        for x in nums:
            if current + x > s:
                parts += 1
                current = 0
            current += x
        return parts
    lo, hi = max(nums), sum(nums)
    while lo < hi:
        mid = (lo + hi) // 2
        if parts_needed(mid) <= k:
            hi = mid
        else:
            lo = mid + 1
    return lo`,
        time: '$O(n log sum(nums))$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Define `feasible(s)`: "`nums` can be split into exactly $k$ non-empty parts, each with sum $≤ s$". **Exact check:** by the stays-ahead proof of section D, greedy uses the fewest parts $g(s)$ among all splits with part sums $≤ s$. If $g(s) > k$, no split into $k$ parts works. If $g(s) ≤ k$, split some greedy parts further until there are exactly $k$ (possible because $k ≤ n$, so there are enough items); splitting never increases a part sum. So `feasible(s)` ⇔ $g(s) ≤ k$.' },
        { t: 'p', text: '**Monotone:** a split valid for $s$ is valid for $s + 1$. **Bounds:** the part containing the largest item has sum $≥ max(nums)$, so no smaller $s$ works; $s = sum(nums)$ always works. By the theorem, the search returns the minimum feasible $s$, which is the answer. Compare: the DP is $O(k n²) = 5 × 10⁷$ for $n = 1000$, $k = 50$; the search is about 30 passes of $O(n)$.' },
      ],
      tests: [
        { input: 'split_array([7, 2, 5, 10, 8], 2)', expected: '18' },
        { input: 'split_array([1, 2, 3, 4, 5], 2)', expected: '9' },
        { input: 'split_array([1, 4, 4], 3)', expected: '4' },
        { input: 'split_array([0, 0, 0], 2)', expected: '0' },
        { input: 'split_array([10], 1)', expected: '10' },
        { input: 'split_array([2, 3, 1, 2, 4, 3], 5)', expected: '4' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'short', id: 'kc-hours', prompt: [{ t: 'p', text: 'Piles `[3, 6, 7, 11]`, speed $k = 5$. How many hours does Koko need? (Each pile takes $⌈p / k⌉$ hours.)' }], accept: ['8'], why: '$1 + 2 + 2 + 3 = 8$.' },
      { type: 'truefalse', id: 'kc-direction', prompt: [{ t: 'p', text: 'In a "maximise the minimum gap" problem, `feasible(d)` is `True … True, False … False` as $d$ grows.' }], answer: true, why: 'A placement with gaps $≥ d$ also has gaps $≥ d − 1$, so feasibility can only be lost as $d$ grows. The answer is the last `True`.' },
      { type: 'mcq', id: 'kc-obligations', prompt: [{ t: 'p', text: 'Which of these is **not** needed to prove an answer search correct?' }], options: [
        { text: 'The input array is sorted.', correct: true, why: 'Koko\'s piles and the shipping weights are unsorted; monotonicity lives in the predicate over candidate answers.' },
        { text: 'If $v$ is feasible then every larger $v$ is (for "minimise").', correct: false, why: 'That is monotonicity, which `first_true` requires.' },
        { text: '`hi` is feasible and nothing below `lo` is.', correct: false, why: 'Without it the optimum may be outside the range, and the fallback `hi` may be wrong.' },
        { text: 'The check returns `True` exactly for feasible values.', correct: false, why: 'A check that lies in either direction shifts the answer.' },
      ] },
    ],
    mcqs: [
      { type: 'mcq', id: 'mcq-lo', prompt: [{ t: 'p', text: 'In listing 2 someone changes `lo = max(weights)` to `lo = 1`. What does `ship_within_days([1, 10], 2)` return?' }], options: [
        { text: '1: the greedy puts the 10 on a day of its own and counts 2 days even at capacity 1, so capacity 1 looks feasible.', correct: true, why: 'The check assumes every package fits; below `max(weights)` it reports wrong (too small) day counts.' },
        { text: '10, the same as before: the bound only affects speed.', correct: false, why: 'Here the bound also protects the check\'s assumption.' },
        { text: 'An infinite loop.', correct: false, why: 'The template always terminates on integers.' },
        { text: '11.', correct: false, why: 'Results above the true answer happen when a check misses feasible values, not when it accepts infeasible ones.' },
      ] },
      { type: 'complexity', id: 'cx-split', prompt: [{ t: 'p', text: 'Split array largest sum with the greedy check, for $n$ items with total $S$:' }], options: [
        { text: '$O(n log S)$', correct: true, why: 'About $log₂ S$ checks of one $O(n)$ greedy pass each.' },
        { text: '$O(k n²)$', correct: false, why: 'That is the dynamic-programming solution.' },
        { text: '$O(n log n)$', correct: false, why: 'Nothing is sorted, and the number of checks depends on $S$, not $n$.' },
        { text: '$O(S · n)$', correct: false, why: 'That is a linear scan over every candidate sum.' },
      ] },
      { type: 'mcq', id: 'mcq-not-monotone', prompt: [{ t: 'p', text: 'Why can\'t you binary search "the smallest $k$ with $k mod 5 = 4$" over `[1, 20)`?' }], options: [
        { text: 'The predicate is true at 4, 9, 14, 19 and false in between, so the template can stop at any false-to-true boundary (it returns 19).', correct: true, why: '`first_true` needs a single switch from false to true.' },
        { text: 'The range is too small for binary search.', correct: false, why: 'Size does not matter; any range works with a monotone predicate.' },
        { text: 'Modulo is too slow to evaluate.', correct: false, why: 'It is $O(1)$; the problem is the shape of the predicate.' },
        { text: 'It works if `hi` is made exclusive.', correct: false, why: '`hi` is already exclusive; the predicate still switches several times.' },
      ] },
      { type: 'mcq', id: 'mcq-maximise', prompt: [{ t: 'p', text: '`feasible(d)` is `True` for $d ≤ 7$ and `False` above, on the range `[1, 20)`. Which expression gives 7?' }], options: [
        { text: '`first_true(1, 20, lambda d: not feasible(d)) - 1`', correct: true, why: 'The first infeasible $d$ is 8; one less is the last feasible.' },
        { text: '`first_true(1, 20, feasible)`', correct: false, why: '`feasible` is true at the start, so this returns 1.' },
        { text: '`first_true(1, 20, lambda d: not feasible(d))`', correct: false, why: 'That is 8, the first value that does not work.' },
        { text: '`first_true(1, 20, feasible) - 1`', correct: false, why: 'That returns 0.' },
      ] },
      { type: 'trace', id: 'trace-koko', prompt: [{ t: 'p', text: 'What does this print?' }], code: `piles, h = [3, 6, 7, 11], 8
lo, hi = 1, 11
while lo < hi:
    mid = (lo + hi) // 2
    if sum((p + mid - 1) // mid for p in piles) <= h:
        hi = mid
    else:
        lo = mid + 1
    print(mid, end=' ')
print(lo)`, answer: '6 3 5 4 4',
        why: 'Speed 6 needs 6 hours (feasible, `hi = 6`); 3 needs 10 (`lo = 4`); 5 needs 8 (`hi = 5`); 4 needs 8 (`hi = 4`); then `lo == hi == 4`.' },
      { type: 'mcq', id: 'mcq-count', prompt: [{ t: 'p', text: 'The search for the $k$-th smallest in a sorted matrix tries values that are not in the matrix. Why is the returned value always an element?' }], options: [
        { text: 'At the first $v$ with $count(≤ v) ≥ k$, the count is larger than at $v − 1$, so some element equals $v$.', correct: true, why: 'A count over integers only increases at values that occur.' },
        { text: 'Because `mid` is always chosen from the matrix.', correct: false, why: '`mid` is an arbitrary integer between `lo` and `hi`.' },
        { text: 'It is not; you must round to the nearest element afterwards.', correct: false, why: 'The minimality argument guarantees it is an element.' },
        { text: 'Because the matrix has no duplicates.', correct: false, why: 'Duplicates are allowed; the argument does not need distinct values.' },
      ] },
    ],
    conceptual: [
      { id: 'con-proof', question: 'State and justify the three obligations that make `first_true(lo, hi, feasible)` return the optimum, using capacity to ship packages as the example.',
        modelAnswer: [{ t: 'p', text: '(1) **Monotone:** a schedule that works with capacity $c$ also works with $c + 1$, so once feasible, always feasible; the predicate is `False … False, True … True`. (2) **Bounds:** no capacity below `max(w)` can carry the heaviest package, and `sum(w)` ships everything in one day, so the optimum lies in `[max(w), sum(w)]` and the fallback `hi` is feasible. (3) **Exact check:** the greedy day count is the minimum number of days for capacity $c$ (stays-ahead: after $j$ days greedy has shipped at least as many packages as any valid schedule), so "greedy days ≤ $d$" is true exactly when capacity $c$ works. With these, the predicate on `[lo, hi)` has exactly one switch, at the optimum, and chapter 28\'s template returns the first `True`.' }],
        rubric: ['Monotonicity argued from the problem, not assumed.', 'Both bounds justified.', 'Exactness of the greedy check (stays ahead).'] },
      { id: 'con-greedy', question: 'Why does the greedy placement for "maximise the minimum gap" place the most balls possible for a given d? Why does that make the answer the last feasible d?',
        modelAnswer: [{ t: 'p', text: 'Greedy puts the first ball at the smallest position and each next one at the first position at least $d$ beyond the previous. By induction its $j$-th ball is at or before the $j$-th ball of any valid placement: if $bⱼ₋₁ ≤ qⱼ₋₁$, then $qⱼ ≥ qⱼ₋₁ + d ≥ bⱼ₋₁ + d$, so $qⱼ$ is available to greedy and greedy picks something no later. So whenever any placement fits $m$ balls, greedy does too: the check is exact. Feasibility decreases with $d$ (a placement with gaps $≥ d$ has gaps $≥ d − 1$), so the feasible values are $1 … d*$ and the answer is the last `True`, i.e. the first infeasible value minus one.' }],
        rubric: ['Stays-ahead induction.', 'Monotone decreasing.', 'Last true = first false − 1.'] },
      { id: 'con-when', question: 'Give two situations where binary search on the answer is the wrong tool, and what to do instead.',
        modelAnswer: [{ t: 'p', text: '(a) **The predicate is not monotone**, for example a cost that first falls and then rises with the candidate: binary search can return any boundary. If the function is unimodal, use ternary search; otherwise a different method. (b) **A direct method exists or the check is as expensive as solving the problem**: a single pile needs speed $⌈p / h⌉$, a formula; if checking a candidate requires the full answer, the search adds a $log$ factor for nothing. (c) **The candidates are a small explicit set**: sort them and binary search the list (or scan). Also, for real-valued answers the method still works but needs a fixed iteration count and a tolerance.' }],
        rubric: ['Non-monotone case with an alternative.', 'Direct formula or expensive check.', 'Mentions precision or explicit candidates.'] },
    ],
    codingExercises: [
      { id: 'ex-store', prompt: [{ t: 'p', text: '`quantities[i]` items of product type $i$ must all be distributed to `n` stores. A store may receive items of **at most one** type, in any amount (some stores may get nothing). Write `minimized_maximum(n, quantities)`: the smallest possible value of the largest amount any store receives. Assume `len(quantities) <= n`.' }],
        starterCode: `def minimized_maximum(n, quantities):
    # your code here
    pass`,
        solution: `def minimized_maximum(n, quantities):
    def fits(x):                     # each type q needs ceil(q / x) stores
        return sum((q + x - 1) // x for q in quantities) <= n
    lo, hi = 1, max(quantities)      # x = max: one store per type, len <= n
    while lo < hi:
        mid = (lo + hi) // 2
        if fits(mid):
            hi = mid
        else:
            lo = mid + 1
    return lo`,
        tests: [
          { input: 'minimized_maximum(6, [11, 6])', expected: '3' },
          { input: 'minimized_maximum(7, [15, 10, 10])', expected: '5' },
          { input: 'minimized_maximum(1, [100000])', expected: '100000' },
          { input: 'minimized_maximum(5, [1, 1])', expected: '1' },
        ] },
      { id: 'ex-last-true', prompt: [{ t: 'p', text: 'Write `last_true(lo, hi, pred)` for a predicate that is `True … True, False … False` on the integers `lo..hi` (inclusive): return the largest $v$ with `pred(v)`, or `lo - 1` if there is none. Write the loop directly (do not call `first_true`), and make sure it terminates.' }],
        starterCode: `def last_true(lo, hi, pred):
    # your code here
    pass`,
        solution: `def last_true(lo, hi, pred):
    lo -= 1                          # lo - 1 means "none"; invariant: pred true at lo or lo is the sentinel
    while lo < hi:
        mid = (lo + hi + 1) // 2     # round up, or lo = mid would never move when hi = lo + 1
        if pred(mid):
            lo = mid
        else:
            hi = mid - 1
    return lo`,
        tests: [
          { input: 'last_true(1, 20, lambda d: d <= 7)', expected: '7' },
          { input: 'last_true(1, 20, lambda d: d <= 25)', expected: '20' },
          { input: 'last_true(1, 20, lambda d: False)', expected: '0' },
          { input: 'last_true(5, 5, lambda d: True)', expected: '5' },
          { input: 'last_true(-10, 10, lambda d: d * d * d <= -8)', expected: '-2' },
        ] },
      { id: 'ex-candies', prompt: [{ t: 'p', text: 'Piles of candies `candies` and `k` children. You may split a pile into smaller piles but never merge piles. Each child gets one pile, and all children must get the same amount. Write `maximum_candies(candies, k)`: the largest amount each child can get (0 if not even 1 each is possible).' }],
        starterCode: `def maximum_candies(candies, k):
    # your code here
    pass`,
        solution: `def maximum_candies(candies, k):
    def can_give(x):                 # piles of exactly x: sum of c // x
        return sum(c // x for c in candies) >= k
    # can_give is True ... True, False ... False; find the first False in [1, max + 1).
    lo, hi = 1, max(candies) + 1     # nobody can get more than the largest pile
    while lo < hi:
        mid = (lo + hi) // 2
        if not can_give(mid):
            hi = mid
        else:
            lo = mid + 1
    return lo - 1`,
        tests: [
          { input: 'maximum_candies([5, 8, 6], 3)', expected: '5' },
          { input: 'maximum_candies([2, 5], 11)', expected: '0' },
          { input: 'maximum_candies([4, 7, 5], 4)', expected: '3' },
          { input: 'maximum_candies([1000000], 1)', expected: '1000000' },
        ] },
    ],
    masteryChallenge: {
      id: 'binary-search-on-answer/max-run-time', title: 'Maximum running time of n computers', level: 'interview', patterns: ['binary-search-answer', 'greedy'],
      statement: [{ t: 'p', text: 'You have $n$ computers and batteries with `batteries[i]` minutes of charge. Each computer needs one battery at a time. At any integer minute you may swap batteries between computers freely and instantly (a battery can be moved again later; batteries do not recharge). Return the maximum number of minutes all $n$ computers can run **simultaneously**. Prove your feasibility test.' }],
      examples: [
        { input: 'n = 2, batteries = [3, 3, 3]', output: '4', explanation: 'Minutes 1–2: batteries 1 and 2. Minute 3: batteries 1 and 3. Minute 4: batteries 2 and 3 (battery 3 moved to the other computer).' },
        { input: 'n = 2, batteries = [1, 1, 1, 1]', output: '2' },
        { input: 'n = 3, batteries = [10, 10, 3, 5]', output: '8' },
      ],
      constraints: ['$1 ≤ n ≤ len(batteries) ≤ 10⁵$', '$1 ≤ batteries[i] ≤ 10⁹$'],
      hints: [
        'Fix a target $T$. How many useful minutes can one battery contribute to a run of $T$ minutes? It can power only one computer at a time.',
        'A battery contributes at most $min(b, T)$ minutes. So $Σ min(bᵢ, T) ≥ n · T$ is necessary.',
        'It is also sufficient: lay the contributions end to end along $n$ strips of length $T$ (one per computer). Why can a battery that is cut between two strips never be needed by both computers at the same minute?',
        'Feasibility is monotone in $T$; search $T$ in $[0, sum // n]$ for the last feasible value.',
      ],
      bruteForce: {
        idea: 'Simulate minute by minute, always running the $n$ batteries with the most charge left. (Small inputs only.)',
        code: `def max_run_time(n, batteries):
    charge = sorted(batteries, reverse=True)
    minutes = 0
    while True:
        charge.sort(reverse=True)
        if charge[n - 1] == 0:       # fewer than n batteries have charge left
            return minutes
        for i in range(n):
            charge[i] -= 1
        minutes += 1`,
        time: '$O(T · m log m)$ for answer $T$ and $m$ batteries', space: '$O(m)$',
      },
      optimized: {
        idea: 'Binary search $T$ with the test $Σ min(bᵢ, T) ≥ n · T$.',
        code: `def max_run_time(n, batteries):
    def feasible(T):
        return sum(min(b, T) for b in batteries) >= n * T
    lo, hi = 0, sum(batteries) // n          # feasible(0) holds; more than sum // n is impossible
    while lo < hi:
        mid = (lo + hi + 1) // 2             # last-true loop: round up
        if feasible(mid):
            lo = mid
        else:
            hi = mid - 1
    return lo`,
        time: '$O(m log(sum / n))$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Necessary.** In $T$ minutes, battery $i$ can be in at most one computer per minute and has only $bᵢ$ minutes of charge, so it supplies at most $min(bᵢ, T)$ computer-minutes. Running $n$ computers for $T$ minutes needs $n · T$ computer-minutes, so $Σ min(bᵢ, T) ≥ n · T$.' },
        { t: 'p', text: '**Sufficient (wrap-around schedule).** Suppose the sum is at least $n · T$. Take a line of length $n · T$ cut into $n$ strips $[0, T)$, one per computer. Lay the batteries end to end, battery $i$ occupying a segment of length $min(bᵢ, T)$ (dropping any excess beyond $n · T$). A segment inside one strip powers that computer during those minutes. A segment cut at a strip boundary powers computer $c$ during $[x, T)$ and computer $c + 1$ during $[0, y)$ with $(T − x) + y ≤ T$, so $y ≤ x$: the two time intervals do not overlap, and the battery is never needed in two places at once. Every strip is fully covered, so every computer runs all $T$ minutes. With integer charges and integer $T$, every cut is at an integer minute, so the swaps happen at integer times as required. ∎' },
        { t: 'p', text: '**Search.** Feasibility is monotone: a schedule for $T + 1$ minutes, stopped after $T$ minutes, is a schedule for $T$. $T = 0$ is always feasible, and $T > sum // n$ is impossible because $n · T$ computer-minutes need at least that much charge. So the last-true loop over `[0, sum // n]` (rounding `mid` up, as in coding exercise 2) returns the optimum. $O(m)$ per check, about 47 checks for $sum ≤ 10¹⁴$.' },
      ],
      tests: [
        { input: 'max_run_time(2, [3, 3, 3])', expected: '4' },
        { input: 'max_run_time(2, [1, 1, 1, 1])', expected: '2' },
        { input: 'max_run_time(3, [10, 10, 3, 5])', expected: '8' },
        { input: 'max_run_time(1, [5])', expected: '5' },
        { input: 'max_run_time(2, [100, 1])', expected: '1' },
        { input: 'max_run_time(3, [1, 2, 3, 4, 5, 6])', expected: '7' },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      '**Recipe:** name the answer, write `feasible(v)`, prove it **monotone**, choose `lo` (nothing smaller works) and `hi` (known to work), run `first_true(lo, hi, feasible)`.',
      '**Proof = three obligations:** monotone predicate, bounds that contain the optimum, and an exact check (often greedy with a stays-ahead proof). Non-monotone predicates give arbitrary answers (19 instead of 4).',
      '**Minimise** (speeds, capacities, largest part): first `True`. **Maximise** (gaps, equal shares, smallest part): first `False` minus one, or a last-true loop with `mid = (lo + hi + 1) // 2`.',
      '**Bounds protect the check:** shipping must start at `max(w)`; the half-open `hi` can be the known-feasible fallback that is never evaluated.',
      '**k-th smallest by counting:** first $v$ with $count(≤ v) ≥ k$; it is always an element. Multiplication table, sorted matrix (staircase), pair distances (two pointers), duplicate in $1 … n$ ($c(m) > m$, pigeonhole).',
      '**Cost $O(C log S)$:** about 30 checks for $10⁹$, 64 for 64-bit; the check dominates (measured 13 checks / 0.025 s vs 3,301 / 4.8 s for the linear scan).',
      '**Real-valued answers** [Advanced]: keep "lo feasible, optimum in [lo, hi]", run a fixed 100 iterations, round at the end.',
    ],
    complexity: [
      { operation: 'answer search', worst: '$O(C log S)$', space: 'the check\'s', why: 'Halving $S$ candidates, one check each.' },
      { operation: 'greedy checks (ship, split, place)', worst: '$O(n)$ per check', space: '$O(1)$', why: 'One pass.' },
      { operation: 'k-th smallest by counting', worst: '$O(C · log(range))$', space: '$O(1)$ to $O(n)$', why: 'Count is monotone in the value.' },
    ],
    templates: [
      { id: 'tpl-min', title: 'Minimise: first feasible value', code: `def first_true(lo, hi, pred):       # hi = a value known to be feasible
    while lo < hi:
        mid = (lo + hi) // 2
        if pred(mid):
            hi = mid
        else:
            lo = mid + 1
    return lo

answer = first_true(lo, hi, feasible)` },
      { id: 'tpl-max', title: 'Maximise: last feasible value', code: `# feasible is True ... True, False ... False on [lo, hi)
first_bad = first_true(lo, hi, lambda v: not feasible(v))
answer = first_bad - 1` },
      { id: 'tpl-greedy', title: 'Greedy part count (ship / split)', code: `def parts_needed(a, cap):             # assumes cap >= max(a)
    parts, current = 1, 0
    for x in a:
        if current + x > cap:
            parts += 1
            current = 0
        current += x
    return parts` },
      { id: 'tpl-kth', title: 'k-th smallest by counting', code: `answer = first_true(min_value, max_value, lambda v: count_at_most(v) >= k)` },
      { id: 'tpl-real', title: 'Real-valued answer', code: `lo, hi = low_feasible, high_bound
for _ in range(100):
    mid = (lo + hi) / 2
    if feasible(mid):
        lo = mid
    else:
        hi = mid
answer = lo` },
    ],
  },

  flashcards: [
    { id: 'fc-signal', front: 'Signals for binary search on the answer?', back: '"Minimum speed/capacity/time", "minimise the maximum", "maximise the minimum", k-th smallest of a huge set; a cheap monotone yes/no check.' },
    { id: 'fc-obligations', front: 'Three proof obligations?', back: 'Monotone predicate; bounds contain the optimum (`hi` feasible); exact check.' },
    { id: 'fc-koko', front: 'Koko\'s check?', back: '$Σ ⌈p / k⌉ ≤ h$, with `(p + k - 1) // k`; range $[1, max(p)]$.' },
    { id: 'fc-ship-bounds', front: 'Ship-packages bounds?', back: '`lo = max(w)` (the greedy needs every package to fit), `hi = sum(w)`.' },
    { id: 'fc-greedy-proof', front: 'Why is the greedy day count minimal?', back: 'Stays ahead: after $j$ days greedy has shipped at least as many packages as any valid schedule.' },
    { id: 'fc-maximise', front: 'Maximise the minimum?', back: 'Feasible decreases with $d$: answer = `first_true(lo, hi, not feasible) − 1`.' },
    { id: 'fc-last-true', front: 'Last-true loop pitfall?', back: 'Use `mid = (lo + hi + 1) // 2` with `lo = mid`, or it never ends when `hi = lo + 1`.' },
    { id: 'fc-kth', front: 'k-th smallest by counting?', back: 'First $v$ with $count(≤ v) ≥ k$; always an element because the count jumps at $v$.' },
    { id: 'fc-dup', front: 'Duplicate in 1..n by binary search?', back: 'The first $m$ with more than $m$ items $≤ m$ (pigeonhole); $O(n log n)$ time, $O(1)$ space.' },
    { id: 'fc-cost', front: 'Cost of an answer search?', back: '$O(C log S)$: about 30 checks for values up to $10⁹$.' },
    { id: 'fc-real', front: 'Real-valued answer search?', back: 'Fixed iteration count (100), invariant lo feasible; never `while hi − lo > eps`.' },
  ],
};
