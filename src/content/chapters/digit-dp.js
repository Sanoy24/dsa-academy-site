// Chapter 78 · Digit DP [Advanced]. Data only (schema v1).
// Counting integers in a range by building them digit by digit. Convention: C(N) counts integers in
// 0..N (or 1..N, stated each time); ranges by subtraction. Flags: tight (prefix equals the bound's
// prefix) and started (a non-zero digit has been placed). Counterexamples, all computed: no digit 4
// up to 25 is 23 (81 without tight, 15 with every digit capped separately); distinct digits up to 100
// is 90 (72 without started); a cache shared across bounds returns 23 for C(14) and C(300)
// (true 13 and 244). Exactly one tight and one not-started state per level.
// Problems used: skipping odometer, digit set (LC 902), rotated digits (788), stepping numbers (2801),
// digit occurrences (233 generalised), beautiful integers (2827); exercises 2719, 600, k-th number.

const G = (cells, highlight = []) => ({ kind: 'grid', cells, highlight });

const TIGHT_TREE = {
  kind: 'tree', root: 'r',
  nodes: [
    { id: 'r', label: '·', children: ['a0', 'a1', 'a2'] },
    { id: 'a0', label: '0', children: ['f0'] },
    { id: 'a1', label: '1', children: ['f1'] },
    { id: 'a2', label: '2', children: ['b04', 'b5'] },
    { id: 'f0', label: '0–9' },
    { id: 'f1', label: '0–9' },
    { id: 'b04', label: '0–4' },
    { id: 'b5', label: '5' },
  ],
  highlight: ['r', 'a2', 'b5'],
};

export default {
  schemaVersion: 1,
  id: 'digit-dp',

  // A — objectives
  objectives: [
    'Turn "how many integers in $[L, R]$ have property P?" into a **prefix count** $C(R) − C(L − 1)$, and compute $C(N)$ by placing digits from left to right.',
    'Explain the **tight** flag, prove that it counts exactly the integers up to $N$, and show the wrong answers produced without it.',
    'Explain the **started** flag (leading zeros), decide from the property whether it is needed, and give a counterexample for omitting it.',
    'Choose the smallest digit state (last digit, digit sum, remainder, set of used digits) with the future test, and justify the state count.',
    'Explain why tight states must never be shared between different bounds in a cache, and which states can be shared.',
    'Write the memoized version, the iterative version and the prefix-walk version, and extend counting to **sums** by carrying a (count, total) pair.',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'dp-states': 'A state must pass the **future test**: two partial solutions with the same state have the same completions. Here a partial solution is a prefix of digits, and both flags of this chapter are found by applying that test.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'Imagine a car odometer that has to pass every reading from 000 to 325, and you are asked how many of those readings contain no digit 4. You would not list them. You would say: "If the first wheel shows 0, 1 or 2, the other two wheels can show anything, so that is 3 × 9 × 9 readings. If the first wheel shows 3, the second wheel can only go up to 2 …" You have just separated the readings into large blocks in which the remaining wheels are **free**, plus one narrow path that follows the limit 325 itself.' },
    { t: 'p', text: 'Digit DP is that argument made systematic. An integer up to $N$ is a string of at most $log₁₀ N + 1$ digits, so instead of looping over $N$ integers we loop over about 19 digit positions, remembering only what the property needs. Counting the integers up to $10¹⁸$ with no digit 4 takes a loop over $10¹⁸$ numbers by brute force and well under a millisecond this way.' },
  ],

  // D — deep explanation
  deep: [
    {
      id: 'prefix', title: 'From a range to a prefix, from integers to digits', label: 'advanced',
      blocks: [
        { t: 'p', text: '**The problem shape.** "How many integers $x$ with $L ≤ x ≤ R$ satisfy P(x)?", where P depends on the **digits** of $x$ and the bounds are huge ($10⁹$, $10¹⁸$, or strings of 100 digits). The size of the bounds rules out visiting every integer; the word "digits" says there is structure to use.' },
        { t: 'p', text: '**Step 1: subtract.** Let $C(N)$ = the number of integers in $0 … N$ with property P. Every integer up to $R$ is either at most $L − 1$ or in $[L, R]$, never both, so:' },
        { t: 'formula', text: 'count(L, R) = C(R) − C(L − 1),   C(−1) = 0' },
        { t: 'p', text: 'This is the prefix-sum idea of [Prefix Sums](#prefix-sums) with a computed prefix. Now there is one bound instead of two. If the property excludes 0, or the problem starts at 1, $0$ is in both terms and cancels, as long as both calls treat it the same way.' },
        { t: 'p', text: '**Step 2: digits as decisions.** Let $N$ have $n$ digits $D[0] … D[n − 1]$. Every integer in $0 … N$ corresponds to exactly one string of $n$ digits, padded with leading zeros (with $n = 3$, 7 is 007). So $C(N)$ counts digit strings: $n$ decisions, each with at most 10 options. The two things to get right are "which strings are $≤ N$?" (the tight flag) and "is a leading zero a digit?" (the started flag).' },
        { t: 'callout', tone: 'note', title: 'Why left to right', blocks: [
          { t: 'p', text: 'Two numbers with the same number of digits are ordered by their **first** differing digit. Going from the most significant digit, the comparison with $N$ is settled at that first difference and never reopens, so one bit is enough to track it.' },
        ] },
      ],
    },
    {
      id: 'tight', title: 'The tight flag', label: 'advanced',
      blocks: [
        { t: 'p', text: 'Suppose the first $i$ digits have been chosen and the prefix is not larger than $N$\'s prefix. There are two cases:' },
        { t: 'list', items: [
          '**Tight:** the prefix **equals** $D[0 … i − 1]$. The next digit may be at most $D[i]$. Choosing exactly $D[i]$ stays tight; choosing less makes the prefix smaller.',
          '**Free:** the prefix is already **smaller** than $N$\'s. The number will be smaller than $N$ whatever follows, so every digit 0 to 9 is allowed, and it stays free.',
        ] },
        { t: 'formula', text: 'top = D[i] if tight else 9;   next tight = tight and (d == top)' },
        { t: 'figure', diagram: TIGHT_TREE, caption: 'N = 25. The highlighted path is the only tight one: ·, 2, 5. Every branch that leaves it (0, 1, or 2 then 0–4) is free: all remaining digits are allowed.' },
        { t: 'callout', tone: 'proof', title: 'Claim: the rule generates exactly the strings ≤ N, each once', blocks: [
          { t: 'p', text: '**Every generated string is $≤ N$.** Either it stayed tight to the end and equals $N$, or it left at some position $i$ with $d < D[i]$ after an equal prefix, which makes it smaller. **Every string $s ≤ N$ is generated.** If $s = N$, follow the tight path. Otherwise let $i$ be the first position where they differ; $s < N$ forces $s[i] < D[i]$, which is allowed in the tight state, and after it every digit is allowed. **Once each,** because a string determines its own sequence of choices.' },
        ] },
        { t: 'callout', tone: 'counterexample', title: 'Two ways to lose the bound', blocks: [
          { t: 'p', text: 'Count the integers in $0 … 25$ with no digit 4. There are 26 integers, and 4, 14 and 24 are bad: the answer is 23.' },
          { t: 'list', items: [
            '**No bound at all** (always allow 0 to 9): counts every 2-digit string without a 4, $9 · 9 = 81$.',
            '**Cap each digit separately** (first ≤ 2, second ≤ 5, whatever the first was): $3 · 5 = 15$. This loses 06 to 09 and 16 to 19. The cap applies to the second digit only when the first **equals** 2.',
          ] },
        ] },
        { t: 'p', text: '**The future test.** Prefixes 1 and 2 of $N = 25$ both contain no 4, yet prefix 1 has 9 good completions and prefix 2 has 5 (0, 1, 2, 3, 5). Same property information, different futures: the state needs one more bit, and it is exactly "does the prefix equal $N$\'s?".' },
      ],
    },
    {
      id: 'started', title: 'The started flag: leading zeros are not digits', label: 'advanced',
      blocks: [
        { t: 'p', text: 'Padding 7 to 007 is convenient, but the property is about 7. For some properties the two extra zeros change the answer. The **started** flag records whether a non-zero digit has been placed. While it is false, choosing 0 means "the number has not begun": the property state is left untouched.' },
        { t: 'callout', tone: 'counterexample', title: 'Distinct digits up to 100', blocks: [
          { t: 'p', text: 'How many integers in $1 … 100$ have all digits different? The one-digit numbers: 9. Two-digit numbers without a repeat: $9 · 9 = 81$. And 100 repeats its 0. Total 90. Without the started flag, 5 is seen as 005 and rejected for "repeating" 0. Only strings with three different digits survive: 0 followed by two different non-zero digits, $9 · 8 = 72$. The answer 72 is missing all nine one-digit numbers and 10, 20, …, 90.' },
        ] },
        { t: 'p', text: '**When is it unnecessary?** When extra zeros in front never change the property. Test your property with 7 and 007:' },
        { t: 'table', head: ['Property', '7 vs 007', 'Needs started?'], rows: [
          ['no digit 4', 'same', 'no'],
          ['digit sum, digit sum mod $k$', 'same (adds 0)', 'no'],
          ['value mod $k$', 'same ($0 · 10 + 0 = 0$)', 'no'],
          ['all digits distinct', '007 repeats 0', '**yes**'],
          ['adjacent digits differ by 1', '0, 0, 7 fails', '**yes**'],
          ['number of zeros, number of even digits', '007 has 2 zeros', '**yes**'],
          ['every digit from a set without 0', '0 not allowed', '**yes**'],
        ] },
        { t: 'p', text: 'Adding the flag when it is not needed is harmless and costs almost nothing (one extra state per position, as the next section but one shows). Leaving it out when it is needed is a silent bug that small tests with one-digit answers reveal at once.' },
        { t: 'p', text: '**What does the number 0 return?** The all-zeros string ends with started = false. Return 1 if 0 should count, 0 if the range starts at 1. Decide it explicitly.' },
        { t: 'predict', prompt: 'How many integers in $1 … 20$ have all digits different?', accept: ['19'], explain: 'Only 11 repeats a digit. 10 and 20 are fine: their digits are different.' },
      ],
    },
    {
      id: 'state', title: 'The full recurrence and the property state', label: 'advanced',
      blocks: [
        { t: 'p', text: 'Let $go(i, p, tight, started)$ = the number of ways to choose digits $i … n − 1$ so that the finished number is $≤ N$ and has property P, given what the prefix looks like. The value $p$ is the **property state**: what the remaining digits need to know about the digits so far.' },
        { t: 'code', lang: 'text', code: `go(n, p, tight, started) = 1 if the finished number is accepted, else 0
go(i, p, tight, started) = sum over d in 0..top of
    go(i + 1, p,          tight and d == top, False)  if not started and d == 0
    go(i + 1, step(p, d), tight and d == top, True)   otherwise, if d is allowed` },
        { t: 'p', text: 'The recurrence is correct by the splitting argument used for every counting DP: the choices of $d$ are disjoint and exhaustive, so the counts add. Common property states:' },
        { t: 'table', head: ['Property', 'State $p$', 'Values'], rows: [
          ['avoid or require some digits', 'nothing, or one bit "seen"', '1–2'],
          ['adjacent digits (stepping, no repeats)', 'last digit', '10'],
          ['digit sum in a range', 'sum so far', '≤ $9n + 1$'],
          ['divisible by $k$', 'value mod $k$', '$k$'],
          ['as many even digits as odd', 'evens − odds', '$2n + 1$'],
          ['all digits distinct', 'set of used digits (bitmask)', '$2¹⁰$'],
        ] },
        { t: 'p', text: 'Several conditions combine as a tuple, and the numbers of values multiply. For divisibility, appending $d$ turns a value $v$ into $10v + d$, so $(10 · rem + d)$ mod $k$ is all that is needed.' },
        { t: 'p', text: '**When it does not work.** The property must be checkable by a machine with a small memory reading the digits once. "Is prime" has no such state: two prefixes with the same digit sum, remainder and last digit still have different prime completions. Digit DP cannot count primes. Products of digits are borderline: there are few distinct products (only factors 2, 3, 5, 7), so a dictionary-based state works.' },
      ],
    },
    {
      id: 'count', title: 'How many states? Exactly one tight state per level', label: 'advanced',
      blocks: [
        { t: 'p', text: 'The usual quick bound multiplies everything: $n$ positions × $S$ property values × 2 × 2, each with 10 transitions, so $O(n · S · 10)$. That is a correct upper bound. The flags cost much less than the factor 4 suggests.' },
        { t: 'callout', tone: 'proof', title: 'Claim: at most one tight state and one not-started state per position', blocks: [
          { t: 'p', text: 'At position $i$, tight means the prefix is **equal** to $D[0 … i − 1]$. That is one specific prefix, so it has one specific property value (and one value of started). Likewise not started means the prefix is $00…0$: one prefix again. All other reachable states are free and started. So the number of states is at most $n · S$ free ones plus 2 per level.' },
        ] },
        { t: 'p', text: '**Measured.** For "divisible by 20 with as many even as odd digits" and an 18-digit bound, the recursion visits 5,834 states; 19 of them are tight and 19 are not started: one per level, counting the final one. The whole count takes 12 ms.' },
        { t: 'p', text: 'This has two consequences. The tight path does not need a memo at all, because each of its states is visited once. And the free states do not depend on $N$, only on how many digits remain, which is the key to answering many queries quickly.' },
      ],
    },
    {
      id: 'cache', title: 'Why tight states must not be shared across bounds', label: 'advanced',
      blocks: [
        { t: 'p', text: 'A range query calls $C(R)$ and $C(L − 1)$. It is tempting to keep one global cache for both. The meaning of a tight state is "the number of completions not exceeding **the rest of N**", and $N$ is not part of the key.' },
        { t: 'callout', tone: 'counterexample', title: 'One cache, three bounds', blocks: [
          { t: 'p', text: 'Count integers with no digit 4, cache keyed by $(i, tight)$ and never cleared. $C(25)$ gives 23, correctly. Then $C(14)$ looks up $(0, tight)$ and returns 23 again; the true value is 13. $C(300)$ also returns 23; the true value is 244. The error is silent, and it depends on the order of the calls: each one alone is right.' },
          { t: 'p', text: 'Caching only the free states, but keyed by the position $i$ **from the left**, is still wrong when the bounds have different lengths. After $C(25)$, "free at position 1" is stored as 9 (one digit left). In $C(300)$ position 1 has two digits left, worth 81. The result is 28 instead of 244.' },
        ] },
        { t: 'p', text: '**The rules.** Either create a new cache inside each call (a nested function with `@cache`, as in the listings here), or share only **free** states, keyed by the number of **remaining** digits together with the property state. A free, started state with $m$ digits left means the same thing for every bound.' },
        { t: 'p', text: '**The payoff of sharing.** Precompute $ways[m][p]$ for all $m$ once. Each query then walks along the digits of $N$: at position $i$, for every $d < D[i]$, leave the tight path and add $ways[n − 1 − i][…]$; finally check $N$ itself. For 10,000 random bounds up to $10¹⁸$ and "digit sum divisible by 7": a fresh memo per query took 2.5 s, the iterative version 0.83 s, and the shared table with the walk 0.085 s.' },
      ],
    },
    {
      id: 'iterative', title: 'The iterative version', label: 'advanced',
      blocks: [
        { t: 'p', text: 'Forward (push) DP over positions: keep an array `free[p]` = number of prefixes of the current length that are already smaller than $N$\'s prefix and have property state $p$, and one scalar `tight` = the property state of $N$\'s own prefix. For each digit $x$ of $N$:' },
        { t: 'list', ordered: true, items: [
          'every free prefix extends by all 10 digits and stays free;',
          'the single tight prefix extends by $d < x$ and **becomes free**: one new free prefix per $d$;',
          'the tight prefix extended by $x$ stays tight: update the scalar.',
        ] },
        { t: 'p', text: 'At the end, sum `free[p]` over accepted $p$ and add 1 if $N$ itself is accepted. Forgetting that last 1 counts the numbers **strictly below** $N$, a common off-by-one (and a neat way to count $x < N$ on purpose). The memory is $O(S)$ and there is no recursion. With a started flag, the all-zeros prefix is one more scalar: from position 1 on, it adds one new free prefix for each first digit 1 to 9.' },
      ],
    },
    {
      id: 'sums', title: 'From counting to summing', label: 'advanced',
      blocks: [
        { t: 'p', text: '"What is the **total** of all digit sums in $0 … N$?" or "how many times is the digit 1 written?" asks for a sum over the numbers, not for how many there are. Return a pair from each state: (number of completions, total contributed by the remaining digits). Choosing digit $d$ and then a completion adds $value(d)$ once **per completion**:' },
        { t: 'formula', text: 'count(state) = Σ count(next);   total(state) = Σ [ total(next) + value(d) · count(next) ]' },
        { t: 'p', text: 'The alternative is to put the running sum in the state and add it at the end. That is correct too, but it multiplies the number of states by the number of possible sums. The pair works because the total is **additive**: the prefix contributes the same amount to each completion, so it need not be remembered.' },
      ],
    },
    {
      id: 'when', title: 'When to use it, and the alternatives', label: 'advanced',
      blocks: [
        { t: 'p', text: '**Use it** when the question counts or sums over an integer range with bounds far beyond $10⁷$ and the property reads digits in some base. Binary works the same way with digits 0 and 1 (coding exercise 2).' },
        { t: 'list', items: [
          '**Small bounds:** a loop is simpler. Checking $10⁷$ integers for a digit 4 took 0.70 s. Use the loop as the oracle for testing in any case.',
          '**Closed forms:** when all digits are independent, free blocks are plain powers ($9^m$), and a single pass over $N$\'s digits is enough (problem 1).',
          '**Enumeration:** if very few numbers qualify (stepping numbers up to $10⁹$ are only a few thousand), generate them directly by DFS and filter.',
          '**"Find the k-th such number":** binary search on $C(N)$, which is non-decreasing ([Binary Search on the Answer](#binary-search-on-answer)); coding exercise 3.',
          '**Fixed length, no bound:** this is ordinary [state-machine DP](#dp-state-machine) over strings. The tight flag is the only new part.',
        ] },
        { t: 'p', text: '**Real uses** are mostly in number theory, combinatorics and competitive programming, plus practical relatives: how many identifiers in a numeric range avoid confusing digits, or how many check-digit-valid codes exist below a limit. In interviews it is rare and rated hard; what is tested is whether you can define the flags precisely.' },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { diagram: TIGHT_TREE, caption: 'The digit tree for N = 25. Only the ringed path is tight. A node "0–9" stands for ten free leaves; the 26 leaves are the integers 00 to 25.' },
    { diagram: G([['N = 325', '3', '2', '5'], ['free d', '0 1 2', '0 1', '0–3, 5'], ['left', '2', '1', '0'], ['adds', '3 · 81', '2 · 9', '5 · 1']], [[0, 1], [0, 2], [0, 3]]), caption: 'Counting 0 … 325 without the digit 4 by walking along N ("left" = digits still free). In each column we leave the tight path with a smaller digit (or, in the last column, also stay on it with 5). 243 + 18 + 5 = 266. The interactive DP-table visualizer is planned for Stage 4.' },
  ],

  // F — code
  code: [
    {
      id: 'no-four', title: 'The basic form: tight flag only',
      code: `from functools import cache

def count_no_four(N):
    """Integers in 0..N whose decimal form contains no digit 4."""
    if N < 0:
        return 0
    digits = [int(c) for c in str(N)]
    n = len(digits)

    @cache                                    # a new cache for every N
    def go(i, tight):
        if i == n:
            return 1                          # one finished number
        top = digits[i] if tight else 9
        total = 0
        for d in range(top + 1):
            if d != 4:
                total += go(i + 1, tight and d == top)
        return total

    return go(0, True)

def count_range(lo, hi):
    return count_no_four(hi) - count_no_four(lo - 1)

print(count_no_four(25), count_no_four(325), count_range(10, 25))
print(count_no_four(10**18))
# 23 266 14
# 150094635296999122`,
      walkthrough: [
        { lines: [5, 6], text: '$C(−1) = 0$, so that `count_range(0, hi)` works.' },
        { lines: [7, 8], text: 'The digits of the bound, most significant first. Positions run over $n$ digits; shorter numbers are padded with zeros.' },
        { lines: [10, 11], text: 'The state is (position, tight). `go` and its cache are created inside the call, so nothing survives from one bound to the next.' },
        { lines: [12, 13], text: 'All $n$ digits are placed and every rule was checked on the way: this is one valid integer.' },
        { lines: [14, 18], text: 'A tight prefix may use digits up to `digits[i]`; a free one up to 9. We stay tight only if we were tight and chose the top digit. (If `tight` is False, the expression is False.)' },
        { lines: [23, 24], text: 'The range by subtraction: note `lo - 1`, not `lo`.' },
      ],
      tests: [
        { input: 'count_no_four(3)', expected: '4' },
        { input: 'count_no_four(4)', expected: '4' },
        { input: 'count_range(0, 9)', expected: '9' },
      ],
    },
    {
      id: 'distinct', title: 'With the started flag: integers with distinct digits',
      code: `from functools import cache

def count_distinct(N):
    """Integers in 1..N whose digits are all different."""
    if N <= 0:
        return 0
    digits = [int(c) for c in str(N)]
    n = len(digits)

    @cache
    def go(i, used, tight, started):          # used: bitmask of digits placed so far
        if i == n:
            return int(started)               # the all-zeros string is 0: not counted
        top = digits[i] if tight else 9
        total = 0
        for d in range(top + 1):
            next_tight = tight and d == top
            if not started and d == 0:        # still a leading zero
                total += go(i + 1, 0, next_tight, False)
            elif not used >> d & 1:
                total += go(i + 1, used | 1 << d, next_tight, True)
        return total

    return go(0, 0, True, False)

print(count_distinct(100), count_distinct(20), count_distinct(320))
print(count_distinct(10**18) == count_distinct(10**10))
# 90 19 251
# True`,
      walkthrough: [
        { lines: [11, 13], text: 'The property state is the set of used digits as a bitmask ([Bit Manipulation](#bit-manipulation)). `started` decides whether 0 counts at the end.' },
        { lines: [18, 19], text: 'A zero before the first non-zero digit is not a digit of the number: the mask stays empty.' },
        { lines: [20, 21], text: 'Otherwise the digit must be new. After the start, 0 is an ordinary digit and is recorded.' },
        { lines: [27, 27], text: 'A number with more than 10 digits must repeat one (pigeonhole), so the count stops growing at $10¹⁰$: a quick sanity check.' },
      ],
      tests: [
        { input: 'count_distinct(1)', expected: '1' },
        { input: 'count_distinct(11)', expected: '10' },
        { input: 'count_distinct(135)', expected: '110' },
      ],
    },
    {
      id: 'broken', title: 'What goes wrong without each piece',
      code: `def no_four_unbounded(N):                    # no tight flag: every digit 0..9
    return 9 ** len(str(N))

def no_four_capped(N):                       # each digit capped on its own
    total = 1
    for c in str(N):
        total *= sum(1 for d in range(int(c) + 1) if d != 4)
    return total

shared = {}                                  # one cache for all bounds
def no_four_shared(N):
    digits = [int(c) for c in str(N)]
    def go(i, tight):
        if i == len(digits):
            return 1
        if (i, tight) not in shared:
            top = digits[i] if tight else 9
            shared[i, tight] = sum(go(i + 1, tight and d == top)
                                   for d in range(top + 1) if d != 4)
        return shared[i, tight]
    return go(0, True)

def distinct_no_started(N):                  # leading zeros treated as digits
    width = len(str(N))
    return sum(len(set(str(x).zfill(width))) == width for x in range(1, N + 1))

print('no tight:', no_four_unbounded(25), no_four_capped(25), 'true 23')
print('shared cache:', no_four_shared(25), no_four_shared(14), no_four_shared(300), 'true 23 13 244')
print('no started:', distinct_no_started(100), 'true 90')
# no tight: 81 15 true 23
# shared cache: 23 23 23 true 23 13 244
# no started: 72 true 90`,
      walkthrough: [
        { lines: [1, 8], text: 'Without a bound, 81. With independent caps, 15: the second digit is limited to 5 even after a first digit 0 or 1.' },
        { lines: [10, 21], text: 'The shared cache answers every later bound with the first bound\'s value, because the key does not mention $N$.' },
        { lines: [23, 25], text: 'Reading 5 as 005 rejects it for repeating 0. (This version loops over the integers to isolate the leading-zero error.)' },
      ],
    },
    {
      id: 'iterative', title: 'Iterative: one array of free prefixes and one tight prefix',
      code: `def count_sum_divisible(N, k):
    """Integers in 0..N whose digit sum is divisible by k."""
    free = [0] * k                            # free[r]: prefixes below N's, digit sum = r mod k
    tight = 0                                 # digit sum mod k of N's own prefix
    for x in map(int, str(N)):
        new = [0] * k
        for r in range(k):
            for d in range(10):               # a free prefix takes any digit
                new[(r + d) % k] += free[r]
        for d in range(x):                    # the tight prefix drops below N here
            new[(tight + d) % k] += 1
        tight = (tight + x) % k               # ... or keeps following N
        free = new
    return free[0] + (tight == 0)             # the last term is N itself

print(count_sum_divisible(20, 7), count_sum_divisible(10**6, 7))
# 3 142880`,
      walkthrough: [
        { lines: [3, 4], text: 'At the start there is one empty prefix and it is tight, so `free` is all zeros and the scalar holds the empty sum.' },
        { lines: [7, 9], text: 'Rule 1: free prefixes stay free under all ten digits.' },
        { lines: [10, 12], text: 'Rules 2 and 3: `x` smaller digits create one free prefix each; the digit `x` itself keeps the path tight.' },
        { lines: [14, 14], text: 'Without `(tight == 0)` this would count integers strictly below $N$.' },
      ],
      tests: [
        { input: 'count_sum_divisible(0, 5)', expected: '1' },
        { input: 'count_sum_divisible(16, 7)', expected: '3' },
        { input: 'count_sum_divisible(999, 1)', expected: '1000' },
      ],
    },
    {
      id: 'walk', title: 'Many queries: share the free states and walk along N',
      code: `def make_counter(k, max_digits=19):
    # ways[m][r]: strings of m digits (leading zeros allowed) with digit sum = r mod k
    ways = [[0] * k for _ in range(max_digits + 1)]
    ways[0][0] = 1
    for m in range(1, max_digits + 1):
        for r in range(k):
            ways[m][r] = sum(ways[m - 1][(r - d) % k] for d in range(10))

    def count(N):                             # integers in 0..N, digit sum divisible by k
        if N < 0:
            return 0
        digits = [int(c) for c in str(N)]
        n, total, s = len(digits), 0, 0       # s: digit sum of N's prefix
        for i, x in enumerate(digits):
            for d in range(x):                # leave the tight path with d < x
                total += ways[n - 1 - i][(-s - d) % k]
            s += x
        return total + (s % k == 0)           # N itself
    return count

count = make_counter(7)
print(count(20), count(10**6), count(20) - count(9))
# 3 142880 1`,
      walkthrough: [
        { lines: [2, 7], text: 'The free states, indexed by the number of **remaining** digits. They never mention $N$, so one table serves every query.' },
        { lines: [14, 16], text: 'After the prefix with sum $s$ and the digit $d$, the rest must bring the sum to 0 mod $k$: residue $−s − d$. Python\'s `%` returns a value in $0 … k − 1$ for negative operands too.' },
        { lines: [17, 18], text: 'Follow $N$, and at the end test $N$ itself.' },
      ],
      tests: [
        { input: 'count(6)', expected: '1' },
        { input: 'count(-1)', expected: '0' },
        { input: 'make_counter(1)(123456)', expected: '123457' },
      ],
    },
    {
      id: 'pairs', title: 'Summing instead of counting: (count, total) pairs',
      code: `from functools import cache

def total_digit_sum(N):
    """Sum of the digit sums of all integers in 0..N."""
    digits = [int(c) for c in str(N)]
    n = len(digits)

    @cache
    def go(i, tight):                         # (completions, digit total they add)
        if i == n:
            return 1, 0
        top = digits[i] if tight else 9
        count = total = 0
        for d in range(top + 1):
            c, t = go(i + 1, tight and d == top)
            count += c
            total += t + d * c                # d is written once per completion
        return count, total

    return go(0, True)[1]

print(total_digit_sum(9), total_digit_sum(25), total_digit_sum(10**15))
# 45 127 67500000000000001`,
      walkthrough: [
        { lines: [9, 11], text: 'A finished number is one completion that adds nothing more.' },
        { lines: [15, 17], text: 'The digit $d$ appears in all $c$ numbers below this branch, so it adds $d · c$ to the total.' },
      ],
      tests: [
        { input: 'total_digit_sum(0)', expected: '0' },
        { input: 'total_digit_sum(10)', expected: '46' },
        { input: 'total_digit_sum(99)', expected: '900' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'digit DP with $S$ property values', best: '$Θ(n)$', worst: '$O(10 · n · S)$', space: '$O(n · S)$', why: '$n = ⌊log₁₀ N⌋ + 1$ positions, at most $S$ free states each, plus one tight and one not-started state per level; every state tries at most 10 digits.' },
      { operation: 'iterative version', worst: '$O(10 · n · S)$', space: '$O(S)$', why: 'The same transitions, but only the previous position is kept.' },
      { operation: 'shared table, then one query', worst: '$O(10 · n · S)$ once, $O(10 · n)$ per query', space: '$O(n · S)$', why: 'A query leaves the tight path at most 9 times per position and reads one table entry each time.' },
      { operation: 'distinct digits (bitmask)', worst: '$O(10 · n · 2¹⁰)$', space: '$O(n · 2¹⁰)$', why: 'The property state is a subset of the ten digits. Fewer are reachable: 5,111 states for $N = 10⁹ − 1$.' },
      { operation: 'brute force over the range', worst: '$Θ((R − L + 1) · n)$', space: '$O(n)$', why: 'Every integer is converted and checked. In terms of the input **length** $n$ this is exponential, $10ⁿ$.' },
    ],
    notes: [
      { t: 'p', text: '**Why the gain is exponential.** $N$ is given by its $n$ digits. A loop to $N$ costs $10ⁿ$; the DP costs $10 n S$. It is the same distinction as pseudo-polynomial versus polynomial in [Knapsack](#knapsack), this time in our favour. When the state is a remainder mod $k$, the cost is linear in the **value** of $k$, so $k ≤ 10⁴$ is realistic and $k ≈ 10⁹$ is not.' },
      { t: 'p', text: '**In practice.** With Python integers the counts stay exact (about $10¹⁸$ fits in 64 bits, but 100-digit bounds do not). In Java or C++, use the modulus given in the problem, and remember to add it back after the subtraction $C(R) − C(L − 1)$, which can become negative.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'No digit 4 up to 325, by hand', level: 'beginner',
      problem: [{ t: 'p', text: 'Count the integers in $0 … 325$ that do not contain the digit 4.' }],
      steps: [
        { text: 'Free block: a position with no bound has 9 allowed digits, so $m$ free positions have $9^m$ fillings: 1, 9, 81.' },
        { text: 'First digit: 0, 1 or 2 makes the prefix smaller than 3, leaving two free positions: $3 · 81 = 243$. Or choose 3 and stay tight.' },
        { text: 'Second digit (after 3): 0 or 1 becomes free with one position left: $2 · 9 = 18$. Or choose 2 and stay tight.' },
        { text: 'Third digit (after 32): 0, 1, 2, 3 and 5 are allowed, 4 is not: 5 numbers, the last being 325 itself.', state: G([['digit', '3', '2', '5'], ['leave with', '0 1 2', '0 1', '0 1 2 3'], ['adds', '243', '18', '4'], ['stay', 'ok', 'ok', '+1']], [[3, 3]]) },
        { text: 'Total $243 + 18 + 5 = 266$ (this includes 0).' },
      ],
      takeaway: 'There is one tight path; everything that leaves it is a free block whose size does not depend on N.',
    },
    {
      title: 'The iterative version on N = 20, digit sum divisible by 7', level: 'easy',
      problem: [{ t: 'p', text: 'Run `count_sum_divisible(20, 7)` and list the numbers it counts.' }],
      steps: [
        { text: 'Start: `free` is all zeros, `tight = 0`.' },
        { text: 'Digit $x = 2$: no free prefixes yet. The tight prefix drops below with 0 and 1: `free[0] = 1`, `free[1] = 1`. Tight sum becomes 2.', state: G([['r', '0', '1', '2', '3', '4', '5', '6'], ['free', '1', '1', '0', '0', '0', '0', '0']], [[1, 1], [1, 2]]) },
        { text: 'Digit $x = 0$: the free prefix 0 reaches residue 0 with $d = 0$ and $d = 7$ (numbers 0 and 7): 2. The free prefix 1 reaches it with $d = 6$ (number 16): 1. No digit is smaller than 0, so nothing leaves the tight path. Tight sum stays 2.' },
        { text: '`free[0] = 3` and `tight = 2 ≠ 0`, so 20 itself is not counted. Answer 3: the numbers 0, 7 and 16.' },
      ],
      takeaway: 'The iterative version keeps one count per property value plus a single tight prefix, and checks N separately at the end.',
    },
    {
      title: 'Distinct digits up to 320', level: 'medium',
      problem: [{ t: 'p', text: 'Count the integers in $1 … 320$ whose digits are all different, using the structure of the DP.' }],
      steps: [
        { text: '**Not started after position 0** (numbers below 100). One-digit: 9. Two-digit: first digit 1–9, second any of the other 9: 81. Together 90.' },
        { text: '**First digit 1 or 2** (free, started, one digit used): $9 · 8 = 72$ completions each, 144.' },
        { text: '**First digit 3, tight.** Second digit below 2: 0 or 1, both new; the third digit is then free with 2 digits used: 8 each, 16.' },
        { text: '**Prefix 32, tight.** Third digit at most 0: 0 is new, giving 320 itself: 1.', state: G([['block', '< 100', '1xx, 2xx', '30x, 31x', '320'], ['count', '90', '144', '16', '1']], [[1, 4]]) },
        { text: 'Total $90 + 144 + 16 + 1 = 251$, matching the listing. In the DP, the two blocks 1xx and 2xx have different masks but equal counts: by symmetry only the **number** of used digits matters once the number has started.' },
      ],
      takeaway: 'The started flag creates the "< 100" block; without it, those 90 numbers would be judged with false zeros.',
    },
    {
      title: 'How often is the digit 1 written from 1 to 113?', level: 'hard',
      problem: [{ t: 'p', text: 'Use (count, total) pairs to find how many times the digit 1 is written when listing $1, 2, …, 113$.' }],
      steps: [
        { text: 'Free blocks: $m$ free digits form $10^m$ strings, and each of the $m$ positions is 1 in a tenth of them: total $m · 10^(m−1)$. So $m = 1$: (10, 1); $m = 2$: (100, 20).' },
        { text: 'First digit 0: free with two digits left: count 100, total 20. (Leading zeros are not 1s, so no started flag is needed.)' },
        { text: 'First digit 1 (tight). Its completions are 00 … 13: 14 numbers, so this digit adds 14.' },
        { text: 'Second digit 0: (10, 1) → total 1. Second digit 1 (tight): completions 0 … 3, 4 numbers, adds 4. Third digit 0 … 3: the digit 1 appears once.', state: G([['source', '0xx', '1 (first)', '10x', '1 (second)', '11x'], ['ones', '20', '14', '1', '4', '1']]) },
        { text: 'Total $20 + 14 + 1 + 4 + 1 = 40$. Check by position: units 12, tens 14, hundreds 14.' },
      ],
      takeaway: 'A digit contributes once for every completion below it, so counts are needed to compute totals.',
    },
    {
      title: 'Designing the state in an interview', level: 'interview',
      problem: [{ t: 'p', text: '"Count the integers in $[L, R]$, $R ≤ 10¹⁵$, that are divisible by $k ≤ 20$ and have as many even digits as odd digits." Derive the state aloud.' }],
      steps: [
        { text: '**Scale:** $10¹⁵$ rules out a loop; "digits" and "integers in a range" suggest digit DP. Answer $= C(R) − C(L − 1)$.' },
        { text: '**Property state:** divisibility needs the value mod $k$. The balance condition needs evens − odds. Neither can be derived from the other: prefixes 12 and 11 with $k = 1$ have the same remainder and different balances (0 and −2).' },
        { text: '**Flags:** tight, always. Started: 7 as 007 would have two even digits, so yes.' },
        { text: '**State count:** $16$ positions × at most 31 balances × 20 remainders ≈ 10,000 free states × 10 digits ≈ $10⁵$ steps. The two flags add only 2 states per level.' },
        { text: '**Accept:** started, balance 0, remainder 0. **Test:** compare with a loop for all $N ≤ 2000$ and several $k$ before trusting it. This is the mastery challenge.' },
      ],
      takeaway: 'Say the flags, the property state, the count and the acceptance test in that order; the code is then mechanical.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Capping every digit by the bound\'s digit', blocks: [
      { t: 'p', text: 'Requiring $d ≤ D[i]$ at every position forbids 19 when $N = 25$. For "no digit 4 up to 25" it gives 15 instead of 23. The cap holds only while the prefix equals $N$\'s.' },
    ] },
    { kind: 'mistake', title: 'Reusing a cache across bounds', blocks: [
      { t: 'p', text: 'A module-level `@cache` on $go(i, …, tight, …)$ makes $C(L − 1)$ return pieces of $C(R)$. With no digit 4: $C(25) = 23$, then $C(14)$ also gives 23 (true 13). Define the cached function inside the call, or clear it, or share only free states keyed by remaining length.' },
    ] },
    { kind: 'mistake', title: 'Treating leading zeros as digits', blocks: [
      { t: 'p', text: 'Distinct digits up to 100: 72 instead of 90. Ask whether 7 and 007 give the same property state; if not, add `started`.' },
    ] },
    { kind: 'mistake', title: 'Subtracting C(L) instead of C(L − 1)', blocks: [
      { t: 'p', text: '$C(R) − C(L)$ drops $L$ itself. When the bounds are strings too long for a machine integer, either compute the decimal string of $L − 1$ or use $C(R) − C(L)$ plus a direct check of $L$.' },
    ] },
    { kind: 'edge-case', title: 'Zero, L = 0 and one-digit bounds', blocks: [
      { t: 'p', text: 'Decide whether 0 counts. $C(−1)$ must return 0, because `str(-1)` contains a minus sign. Test $N = 0$, $N = 9$, $N = 10$ and an all-nines bound.' },
    ] },
    { kind: 'misconception', title: '"The flags multiply the states by 4"', blocks: [
      { t: 'p', text: 'They are cheap: only one prefix per level is tight and only one is not started. In the 18-digit example, 38 of 5,834 states have an unusual flag. Never drop a needed flag to save time.' },
    ] },
    { kind: 'interview-pitfall', title: 'A modular difference that goes negative', blocks: [
      { t: 'p', text: 'With answers mod $10⁹ + 7$, $C(R)$ mod $p$ can be smaller than $C(L − 1)$ mod $p$. Python\'s `%` fixes the sign; in C++, Java or JavaScript write $(a − b + p)$ mod $p$.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'math', note: 'Counting integers by the structure of their digits; remainders are updated with $(10 · rem + d)$ mod $k$.' },
    { pattern: 'prefix-sum', note: 'The range is a difference of two prefix counts, $C(R) − C(L − 1)$.' },
    { pattern: 'dp-state-machine', note: 'The property state is a small automaton that reads digits. Tight and started are two extra modes with one prefix each.' },
    { pattern: 'dp-bitmask', note: '"All digits distinct" stores the set of used digits in 10 bits.' },
    { pattern: 'binary-search-answer', note: 'The k-th number with a property: binary search for the smallest $N$ with $C(N) ≥ k$.' },
  ],

  // K — problems
  problems: [
    {
      id: 'digit-dp/skipping-odometer', title: 'The odometer that skips 4', level: 'beginner', patterns: ['math'],
      statement: [{ t: 'p', text: 'A faulty odometer never shows the digit 4: each wheel goes from 3 straight to 5. So after 3 it shows 5, and after 39 it shows 50. It started at 0. Given the current `reading` (which contains no 4), return the true distance travelled.' }],
      examples: [
        { input: 'reading = 5', output: '4', explanation: '0, 1, 2, 3, 5: four steps.' },
        { input: 'reading = 50', output: '36', explanation: '36 readings come before it: 0–39 without the 4s.' },
      ],
      constraints: ['$0 ≤ reading ≤ 10¹⁸$', '`reading` contains no digit 4'],
      hints: [
        'The distance is the number of valid readings **smaller** than the current one.',
        'Walk along the digits: with $m$ positions to the right, each smaller allowed digit opens $9^m$ readings.',
        'So the reading is a base-9 number whose digits are 0, 1, 2, 3, 5, 6, 7, 8, 9.',
      ],
      bruteForce: {
        idea: 'Drive the odometer one step at a time.',
        code: `def true_distance(reading):
    shown = steps = 0
    while shown != reading:
        shown += 1
        while '4' in str(shown):          # skip readings that contain a 4
            shown += 1
        steps += 1
    return steps`,
        time: '$O(reading · log reading)$', space: '$O(log reading)$',
      },
      optimized: {
        idea: 'Read the display as a base-9 number after closing the gap at 4.',
        code: `def true_distance(reading):
    total = 0
    for c in str(reading):
        d = int(c)
        total = total * 9 + (d - 1 if d > 4 else d)   # rank of d among allowed digits
    return total`,
        time: '$O(log reading)$', space: '$O(log reading)$ for the string',
      },
      whyItWorks: [
        { t: 'p', text: 'The distance is the number of valid strings below the reading. Leave the reading\'s own path at position $i$ with a smaller allowed digit: there are $rank(D[i])$ of those, where the rank is $d$ for $d < 4$ and $d − 1$ for $d > 4$. The $m$ remaining positions are free, $9^m$ fillings. The sum $Σ rank(D[i]) · 9^m$ is exactly the value of the ranks in base 9, evaluated here by Horner\'s rule. This is digit DP with a property state of size 1, so the free blocks have a closed form. Leading zeros have rank 0 and add nothing.' },
      ],
      tests: [
        { input: 'true_distance(0)', expected: '0' },
        { input: 'true_distance(5)', expected: '4' },
        { input: 'true_distance(50)', expected: '36' },
        { input: 'true_distance(1003)', expected: '732' },
      ],
    },
    {
      id: 'digit-dp/digit-set', title: 'Numbers at most N given a digit set', level: 'easy', patterns: ['math'],
      statement: [{ t: 'p', text: 'Given a sorted list `digits` of distinct characters from "1" to "9", return how many **positive** integers at most `n` can be written using only those digits, each as often as you like.' }],
      examples: [
        { input: 'digits = ["1", "3", "5", "7"], n = 100', output: '20', explanation: '4 one-digit and 16 two-digit numbers.' },
        { input: 'digits = ["1", "4", "9"], n = 1000000000', output: '29523' },
      ],
      constraints: ['$1 ≤ |digits| ≤ 9$', '$1 ≤ n ≤ 10¹⁸$'],
      hints: [
        '0 is not in the set, so padding with zeros is not allowed: shorter numbers must be counted separately.',
        'With $k$ digits in the set there are $k^m$ numbers of length exactly $m$; all lengths shorter than $n$\'s are entirely below $n$.',
        'For the full length, walk along $n$: count set digits smaller than $D[i]$, times $k^(rest)$; stop as soon as $D[i]$ is not in the set.',
      ],
      bruteForce: {
        idea: 'Test every integer up to n.',
        code: `def at_most_n(digits, n):
    allowed = set(digits)
    return sum(1 for x in range(1, n + 1) if set(str(x)) <= allowed)`,
        time: '$O(n log n)$', space: '$O(log n)$',
      },
      optimized: {
        idea: 'Shorter lengths in closed form, then one walk along the tight path.',
        code: `def at_most_n(digits, n):
    s, k = str(n), len(digits)
    total = sum(k ** m for m in range(1, len(s)))     # shorter numbers: all below n
    for i, c in enumerate(s):
        smaller = sum(d < c for d in digits)
        total += smaller * k ** (len(s) - 1 - i)      # leave the tight path here
        if c not in digits:                           # n's own prefix is not allowed
            return total
    return total + 1                                  # n itself`,
        time: '$O(|digits| · log n)$', space: '$O(log n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'The "not started" prefix is handled by the first sum: a number that starts at position $j > 0$ has length $n − j$ and is below $n$ automatically. For full-length numbers the tight argument applies: a valid number other than $n$ differs from it first at some position $i$, with a smaller set digit there, an identical (hence allowed) prefix before, and free set digits after. If $D[i]$ is not in the set, no valid number shares a longer prefix, so the walk stops. Comparing characters works because all of them are single digits.' },
      ],
      tests: [
        { input: "at_most_n(['1', '3', '5', '7'], 100)", expected: '20' },
        { input: "at_most_n(['7'], 8)", expected: '1' },
        { input: "at_most_n(['1', '3', '5'], 351)", expected: '28' },
      ],
    },
    {
      id: 'digit-dp/rotated-digits', title: 'Rotated digits', level: 'medium', patterns: ['math', 'dp-state-machine'],
      statement: [{ t: 'p', text: 'Rotate each digit of $x$ by 180° in place. 0, 1 and 8 stay the same; 2 ↔ 5 and 6 ↔ 9 swap; 3, 4 and 7 become invalid. $x$ is **good** if the result is a valid number **different** from $x$. Return how many integers in $1 … n$ are good.' }],
      examples: [
        { input: 'n = 10', output: '4', explanation: '2, 5, 6, 9.' },
        { input: 'n = 857', output: '247' },
      ],
      constraints: ['$1 ≤ n ≤ 10¹⁸$'],
      hints: [
        'Good means: no digit from {3, 4, 7} and at least one from {2, 5, 6, 9}.',
        '"At least one" needs one bit of memory: has a changing digit been placed?',
        'Zeros in front rotate to themselves, so no started flag is needed. 0 itself has no changing digit and is not counted.',
      ],
      bruteForce: {
        idea: 'Check every number.',
        code: `def rotated_digits(n):
    def good(x):
        s = set(str(x))
        return not s & set('347') and bool(s & set('2569'))
    return sum(good(x) for x in range(1, n + 1))`,
        time: '$O(n log n)$', space: '$O(log n)$',
      },
      optimized: {
        idea: 'Digit DP with the state (position, changed, tight).',
        code: `from functools import cache

def rotated_digits(n):
    digits = [int(c) for c in str(n)]

    @cache
    def go(i, changed, tight):
        if i == len(digits):
            return int(changed)
        top = digits[i] if tight else 9
        total = 0
        for d in range(top + 1):
            if d not in (3, 4, 7):
                total += go(i + 1, changed or d in (2, 5, 6, 9), tight and d == top)
        return total

    return go(0, False, True)`,
        time: '$O(log n)$ (at most 4 states per position, 10 digits each)', space: '$O(log n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Rotation acts on each digit alone, so the result is valid iff every digit is, and it differs from $x$ iff some digit changes. The future only needs to know whether a change has already happened. The tight rule enumerates each integer in $0 … n$ exactly once, and `changed` is false for 0. An independent check: good = (strings over {0, 1, 2, 5, 6, 8, 9}) − (strings over {0, 1, 8}), so for $n = 999$ the answer is $7³ − 3³ = 316$.' },
      ],
      tests: [
        { input: 'rotated_digits(1)', expected: '0' },
        { input: 'rotated_digits(10)', expected: '4' },
        { input: 'rotated_digits(857)', expected: '247' },
        { input: 'rotated_digits(999)', expected: '316' },
      ],
    },
    {
      id: 'digit-dp/stepping-numbers', title: 'Count stepping numbers in a range', level: 'hard', patterns: ['math', 'dp-state-machine'],
      statement: [{ t: 'p', text: 'A **stepping number** is a positive integer whose adjacent digits differ by exactly 1 (one-digit numbers qualify). Given `low` and `high` as decimal **strings**, return the number of stepping numbers in $[low, high]$, modulo $10⁹ + 7$.' }],
      examples: [
        { input: 'low = "1", high = "11"', output: '10', explanation: '1 to 9, and 10.' },
        { input: 'low = "90", high = "101"', output: '2', explanation: '98 and 101.' },
      ],
      constraints: ['$1 ≤ low ≤ high < 10¹⁰⁰$', 'no leading zeros'],
      hints: [
        'The next digit depends on the last one only: that is the property state.',
        '0 followed by 1 is a legal step **inside** a number (101) but a leading 0 is not a digit, so a started flag is needed.',
        'In Python, `int(low) - 1` handles 100 digits. Elsewhere, count up to `low` and check `low` itself separately.',
      ],
      bruteForce: {
        idea: 'Test every integer in the range.',
        code: `def count_stepping(low, high):
    def stepping(x):
        s = str(x)
        return all(abs(int(a) - int(b)) == 1 for a, b in zip(s, s[1:]))
    return sum(stepping(x) for x in range(int(low), int(high) + 1)) % (10**9 + 7)`,
        time: '$O((high − low) · log high)$', space: '$O(log high)$',
      },
      optimized: {
        idea: 'Iterative digit DP: free prefixes by last digit, one tight prefix, and one not-started prefix.',
        code: `def count_stepping(low, high):
    MOD = 10**9 + 7

    def count(N):                                 # stepping numbers in 1..N
        if N <= 0:
            return 0
        digits = [int(c) for c in str(N)]
        free = [0] * 10                           # free[d]: started, below N, last digit d
        tight = True                              # is N's own prefix stepping?
        for i, x in enumerate(digits):
            new = [0] * 10
            for d in range(10):
                if d > 0:
                    new[d] += free[d - 1]
                if d < 9:
                    new[d] += free[d + 1]
            if i > 0:                             # leading zeros so far: start here
                for d in range(1, 10):
                    new[d] += 1
            if tight:                             # leave N's prefix with d < x
                for d in range(x):
                    if (i == 0 and d > 0) or (i > 0 and abs(d - digits[i - 1]) == 1):
                        new[d] += 1
                if i > 0 and abs(x - digits[i - 1]) != 1:
                    tight = False
            free = [v % MOD for v in new]
        return (sum(free) + tight) % MOD

    return (count(int(high)) - count(int(low) - 1)) % MOD`,
        time: '$O(10 · log high)$', space: '$O(10)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Every stepping number in $1 … N$ is in exactly one class at each position: still leading zeros, equal to $N$\'s prefix, or started and smaller. A free prefix ending in $d$ comes from one ending in $d − 1$ or $d + 1$. A number that starts at position $i > 0$ is shorter than $N$ and therefore free at once; at position 0 the first digit must be below $x$ (free) or equal to it (tight). $N$\'s own prefix survives only while its adjacent digits differ by 1. In the code, `tight` therefore means "equal to $N$\'s prefix **and** valid", and the final `+ tight` counts $N$ itself. The subtraction is reduced mod $p$ after the difference, which Python keeps non-negative.' },
      ],
      tests: [
        { input: "count_stepping('1', '11')", expected: '10' },
        { input: "count_stepping('90', '101')", expected: '2' },
        { input: "count_stepping('1', '1000')", expected: '58' },
        { input: "count_stepping('10', '10')", expected: '1' },
      ],
    },
    {
      id: 'digit-dp/digit-occurrences', title: 'How many times is a digit written?', level: 'interview', patterns: ['math'],
      statement: [{ t: 'p', text: 'Write out all integers from 1 to `n`. Return how many times the digit `d` ($0 ≤ d ≤ 9$) is written in total. For example, 11 contains the digit 1 twice, and leading zeros are never written.' }],
      examples: [
        { input: 'n = 13, d = 1', output: '6', explanation: '1, 10, 11 (twice), 12, 13.' },
        { input: 'n = 100, d = 0', output: '11', explanation: '10, 20, …, 90 and twice in 100.' },
      ],
      constraints: ['$0 ≤ n ≤ 10¹⁸$', '$0 ≤ d ≤ 9$'],
      hints: [
        'This is a sum over numbers, not a count of numbers: return (completions, occurrences).',
        'When the chosen digit equals $d$, it is written once in **each** completion.',
        'For $d = 0$, leading zeros must not be counted: use the started flag.',
      ],
      bruteForce: {
        idea: 'Write every number and count.',
        code: `def count_digit(n, d):
    return sum(str(x).count(str(d)) for x in range(1, n + 1))`,
        time: '$O(n log n)$', space: '$O(log n)$',
      },
      optimized: {
        idea: 'Digit DP that returns a (count, total) pair.',
        code: `from functools import cache

def count_digit(n, d):
    digits = [int(c) for c in str(n)]

    @cache
    def go(i, tight, started):                # (completions, times d is written in them)
        if i == len(digits):
            return 1, 0
        top = digits[i] if tight else 9
        count = total = 0
        for x in range(top + 1):
            now = started or x > 0
            c, t = go(i + 1, tight and x == top, now)
            count += c
            total += t + (c if now and x == d else 0)
        return count, total

    return go(0, True, False)[1]`,
        time: '$O(log n)$ (at most 4 states per position)', space: '$O(log n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Occurrences are additive over positions: the total for a state is the total in the remaining digits, plus one for the current position in every completion where the chosen digit is $d$ and is really written. The factor $c$ counts those completions. For $d = 0$ the condition `now` excludes padding zeros. The integer 0 is included as a completion with no written digits, which adds nothing, matching "from 1 to n". There is also a closed form that treats each position separately (for each power of ten, count the higher parts and compare the digit with $d$); it is shorter but easier to get wrong for $d = 0$.' },
      ],
      tests: [
        { input: 'count_digit(13, 1)', expected: '6' },
        { input: 'count_digit(0, 1)', expected: '0' },
        { input: 'count_digit(100, 0)', expected: '11' },
        { input: 'count_digit(113, 1)', expected: '40' },
        { input: 'count_digit(9, 9)', expected: '1' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'mcq', id: 'kc-tight', prompt: [{ t: 'p', text: '$N = 582$ and the prefix chosen so far is 57. Which digits may come next?' }], options: [
        { text: '0 to 9', correct: true, why: '57 < 58, so the number is already smaller than $N$: the state is free.' },
        { text: '0 to 2', correct: false, why: 'That limit applies only after the prefix 58, which equals $N$\'s prefix.' },
        { text: '0 to 7', correct: false, why: 'The previous digit does not limit the next one here.' },
        { text: 'None: the prefix is not allowed', correct: false, why: '570 to 579 are all at most 582.' },
      ] },
      { type: 'short', id: 'kc-no4', prompt: [{ t: 'p', text: 'How many integers in $0 … 50$ contain no digit 4?' }], accept: ['37'], why: 'First digit 0, 1, 2, 3: $4 · 9 = 36$. First digit 5 (tight): only 50. Total 37.' },
      { type: 'truefalse', id: 'kc-started', prompt: [{ t: 'p', text: 'Counting integers whose digit sum is a multiple of 5 requires a started flag.' }], answer: false, why: 'Leading zeros add 0 to the digit sum, so 7 and 007 have the same state. The flag would be harmless but is not needed.' },
      { type: 'mcq', id: 'kc-cache', prompt: [{ t: 'p', text: 'Which cached values may be reused for a different bound $N$?' }], options: [
        { text: 'Free states, keyed by the number of remaining digits and the property state', correct: true, why: 'They count completions with no reference to $N$.' },
        { text: 'All states, keyed by position and tight', correct: false, why: 'Tight states depend on $N$\'s remaining digits: $C(14)$ would return $C(25)$\'s value.' },
        { text: 'Free states, keyed by position from the left', correct: false, why: 'With bounds of different lengths the same position has a different number of digits left (28 instead of 244 for $N = 300$).' },
        { text: 'Only tight states', correct: false, why: 'Those are exactly the ones that depend on $N$.' },
      ] },
    ],
    mcqs: [
      { type: 'complexity', id: 'cx-states', prompt: [{ t: 'p', text: 'At position $i$, how many **tight** states can be reached if the property state has $S$ possible values?' }], options: [
        { text: 'At most 1', correct: true, why: 'Tight means the prefix equals $N$\'s first $i$ digits: one prefix, one property value.' },
        { text: '$S$', correct: false, why: 'That is the bound for free states. A single prefix has a single property value.' },
        { text: '10', correct: false, why: 'Ten digits can be tried, but only the digit $D[i]$ stays tight.' },
        { text: '$2S$', correct: false, why: 'This would be right if the flags were independent of the prefix, which they are not.' },
      ] },
      { type: 'mcq', id: 'mcq-property', prompt: [{ t: 'p', text: 'Which count is **not** suited to digit DP?' }], options: [
        { text: 'Primes up to $10¹⁸$', correct: true, why: 'No small summary of a prefix determines which completions are prime.' },
        { text: 'Multiples of 13 that contain "13"', correct: false, why: 'State: remainder mod 13 and a three-valued progress (nothing, just saw 1, found).' },
        { text: 'Numbers whose digits never decrease', correct: false, why: 'State: the last digit.' },
        { text: 'Numbers with exactly three non-zero digits', correct: false, why: 'State: how many non-zero digits so far (0 to 3).' },
      ] },
      { type: 'trace', id: 'trace-iter', prompt: [{ t: 'p', text: 'This counts integers in $0 … 130$ with an even digit sum. What does it print?' }], code: `free, tight, rows = [0, 0], 0, []
for x in map(int, '130'):
    new = [5 * (free[0] + free[1])] * 2
    for d in range(x):
        new[(tight + d) % 2] += 1
    tight = (tight + x) % 2
    free = new
    rows.append(tuple(free))
print(rows, free[0] + (tight == 0))`, answer: '[(1, 0), (6, 7), (65, 65)] 66', why: 'Digit 1: the prefix 0 becomes free. Digit 3: the free prefix gives 5 + 5, and the tight sum 1 with $d$ = 0, 1, 2 adds one even (1 + 1) and two odd: (6, 7). Digit 0: $5 · 13 = 65$ each, nothing leaves the tight path. The tight sum is 4, so 130 counts: 66.' },
      { type: 'mcq', id: 'mcq-pair', prompt: [{ t: 'p', text: 'In the (count, total) version, why is $d · c$ added, not $d$?' }], options: [
        { text: 'The digit $d$ appears in each of the $c$ numbers completed below this branch', correct: true, why: 'The total runs over numbers, and all $c$ of them share this prefix digit.' },
        { text: 'To convert the digit to its place value', correct: false, why: 'Place value would multiply by a power of ten; here digits are summed as digits.' },
        { text: 'Because the state is tight', correct: false, why: 'The rule is the same for tight and free states.' },
        { text: 'To avoid counting leading zeros', correct: false, why: 'Zeros add 0 to a digit sum in any case.' },
      ] },
      { type: 'truefalse', id: 'tf-strict', prompt: [{ t: 'p', text: 'If the iterative version omits the final check of the tight prefix, it counts the integers strictly below $N$.' }], answer: true, why: 'The free prefixes at the end are exactly the strings smaller than $N$; the tight one is $N$ itself.' },
    ],
    conceptual: [
      { id: 'con-flags', question: 'Explain the tight and started flags: what each means, what goes wrong without it (with numbers), when started can be dropped, and how many extra states they cause.',
        modelAnswer: [
          { t: 'p', text: 'Tight: the prefix equals the bound\'s prefix, so the next digit is limited to $D[i]$; otherwise the number is already smaller and all digits are allowed. Without it, "no digit 4 up to 25" gives 81; capping each digit separately gives 15; the answer is 23. Started: a non-zero digit has been placed; before that, a 0 is padding and must not touch the property state. Without it, distinct digits up to 100 gives 72 instead of 90, because 5 is read as 005. It can be dropped when leading zeros do not change the property state (digit sums, remainders, forbidden non-zero digits). Each flag is unusual for a single prefix per level (equal to $N$\'s prefix, or all zeros), so together they add at most two states per position.' },
        ],
        rubric: ['Meaning of tight and its transition', 'Numbers for a missing tight flag', 'Meaning of started and a counterexample', 'Test for dropping started', 'One prefix per level argument'] },
      { id: 'con-cache', question: 'A colleague puts `@cache` on a module-level `go(i, state, tight)` that reads a global list of digits, and calls it for $R$ and then for $L − 1$. Diagnose the bug, and describe a correct design for $10⁵$ range queries.',
        modelAnswer: [
          { t: 'p', text: 'The value of a tight state is the number of completions not exceeding the remaining digits of the **current** bound, but the bound is not in the key. The second call finds values computed for $R$: with no digit 4, $C(14)$ after $C(25)$ returns 23 instead of 13. Even free states are wrong if $R$ and $L − 1$ have different lengths, because position $i$ from the left then leaves a different number of digits. For many queries, precompute $ways[m][p]$ = completions with $m$ free digits from property state $p$, which mentions no bound. For each bound, walk along its digits, add $ways[n − 1 − i][…]$ for every smaller digit, and test the bound itself: $O(10 n)$ per bound after $O(10 n S)$ once.' },
        ],
        rubric: ['Key lacks the bound', 'Concrete wrong value', 'Length problem for free states', 'Table by remaining digits', 'Walk plus check of N, with cost'] },
    ],
    codingExercises: [
      { id: 'ex-digit-sum', prompt: [{ t: 'p', text: 'Write `count_sum_between` with parameters `lo, hi, min_sum, max_sum`: how many integers $x$ with $lo ≤ x ≤ hi$ have a digit sum between `min_sum` and `max_sum` inclusive ($1 ≤ lo ≤ hi ≤ 10²²$)?' }],
        starterCode: `def count_sum_between(lo, hi, min_sum, max_sum):
    # your code here
    pass`,
        solution: `from functools import cache

def count_sum_between(lo, hi, min_sum, max_sum):
    def count(N):
        digits = [int(c) for c in str(N)]

        @cache
        def go(i, s, tight):
            if s > max_sum:                   # the sum never decreases: prune
                return 0
            if i == len(digits):
                return int(s >= min_sum)
            top = digits[i] if tight else 9
            return sum(go(i + 1, s + d, tight and d == top) for d in range(top + 1))
        return go(0, 0, True)
    return count(hi) - count(lo - 1)`,
        tests: [
          { input: 'count_sum_between(1, 12, 1, 8)', expected: '11' },
          { input: 'count_sum_between(1, 5, 1, 5)', expected: '5' },
          { input: 'count_sum_between(100, 100, 2, 9)', expected: '0' },
          { input: 'count_sum_between(1, 999, 27, 27)', expected: '1' },
        ] },
      { id: 'ex-binary', prompt: [{ t: 'p', text: 'Digit DP in base 2. Write `count_no_adjacent_ones(n)`: how many integers in $0 … n$ have no two adjacent 1s in binary ($0 ≤ n ≤ 10¹⁸$)?' }],
        starterCode: `def count_no_adjacent_ones(n):
    # your code here
    pass`,
        solution: `def count_no_adjacent_ones(n):
    zero = one = 0                    # free prefixes ending in 0 / in 1
    tight, last = True, 0             # is n's own prefix valid, and its last bit
    for bit in map(int, bin(n)[2:]):
        new_zero, new_one = zero + one, zero
        if tight and bit == 1:        # leave the tight path with a 0
            new_zero += 1
            if last == 1:             # n's prefix now contains 11
                tight = False
        zero, one, last = new_zero, new_one, bit
    return zero + one + tight`,
        tests: [
          { input: 'count_no_adjacent_ones(5)', expected: '5' },
          { input: 'count_no_adjacent_ones(0)', expected: '1' },
          { input: 'count_no_adjacent_ones(3)', expected: '3' },
          { input: 'count_no_adjacent_ones(1000)', expected: '144' },
        ] },
      { id: 'ex-kth', prompt: [{ t: 'p', text: 'Write `kth_multiple_sum(k)`: the $k$-th smallest **positive** integer whose digit sum is divisible by 7 ($1 ≤ k ≤ 10¹⁵$). The first four are 7, 16, 25, 34. Combine a digit count with binary search.' }],
        starterCode: `def kth_multiple_sum(k):
    # your code here
    pass`,
        solution: `def kth_multiple_sum(k):
    ways = [[1] + [0] * 6]                    # ways[m][r]: m free digits, sum = r mod 7
    for _ in range(20):
        ways.append([sum(ways[-1][(r - d) % 7] for d in range(10)) for r in range(7)])

    def count(N):                             # positive integers up to N
        digits = [int(c) for c in str(N)]
        total = s = 0
        for i, x in enumerate(digits):
            for d in range(x):
                total += ways[len(digits) - 1 - i][(-s - d) % 7]
            s += x
        return total + (s % 7 == 0) - 1       # do not count 0

    lo, hi = 1, 10 * k + 10                   # every decade 10t..10t+9 has one
    while lo < hi:
        mid = (lo + hi) // 2
        if count(mid) >= k:
            hi = mid
        else:
            lo = mid + 1
    return lo`,
        tests: [
          { input: 'kth_multiple_sum(1)', expected: '7' },
          { input: 'kth_multiple_sum(4)', expected: '34' },
          { input: 'kth_multiple_sum(142879)', expected: '999994' },
        ] },
    ],
    masteryChallenge: {
      id: 'digit-dp/beautiful-integers', title: 'Beautiful integers in a range', level: 'hard', patterns: ['math', 'dp-state-machine'],
      statement: [{ t: 'p', text: 'A positive integer is **beautiful** if it has as many even digits as odd digits (0 is even) and is divisible by `k`. Return the number of beautiful integers in $[low, high]$.' }],
      examples: [
        { input: 'low = 10, high = 20, k = 3', output: '2', explanation: '12 and 18.' },
        { input: 'low = 1, high = 10, k = 1', output: '1', explanation: '10.' },
        { input: 'low = 5, high = 5, k = 2', output: '0' },
      ],
      constraints: ['$1 ≤ low ≤ high ≤ 10¹⁸$', '$1 ≤ k ≤ 20$'],
      hints: [
        'Which facts about the prefix matter? Its value mod $k$, and evens − odds.',
        'Leading zeros would be counted as even digits: use started, and keep balance 0 and remainder 0 until then.',
        'Prune (optional): if |balance| exceeds the number of digits left, no completion works.',
      ],
      bruteForce: {
        idea: 'Check every multiple of k in the range.',
        code: `def beautiful(low, high, k):
    count = 0
    for x in range((low + k - 1) // k * k, high + 1, k):
        s = str(x)
        evens = sum(c in '02468' for c in s)
        count += 2 * evens == len(s)
    return count`,
        time: '$O((high − low) / k · log high)$', space: '$O(log high)$',
      },
      optimized: {
        idea: 'Digit DP with the state (position, balance, remainder, tight, started).',
        code: `from functools import cache

def beautiful(low, high, k):
    def count(N):                                 # beautiful integers in 1..N
        if N <= 0:
            return 0
        digits = [int(c) for c in str(N)]
        n = len(digits)

        @cache
        def go(i, balance, rem, tight, started):
            if abs(balance) > n - i:              # cannot return to 0
                return 0
            if i == n:
                return int(started and rem == 0)  # balance is 0 here
            top = digits[i] if tight else 9
            total = 0
            for d in range(top + 1):
                next_tight = tight and d == top
                if not started and d == 0:
                    total += go(i + 1, 0, 0, next_tight, False)
                else:
                    step = 1 if d % 2 == 0 else -1
                    total += go(i + 1, balance + step, (rem * 10 + d) % k, next_tight, True)
            return total

        return go(0, 0, 0, True, False)
    return count(high) - count(low - 1)`,
        time: '$O(10 · n² · k)$ for $n$ digits', space: '$O(n² · k)$',
      },
      whyItWorks: [
        { t: 'p', text: '**State.** Whether a completion makes the number beautiful depends on the prefix only through its remainder (the final value is $v · 10^m + w$, so its residue is determined by $v$ mod $k$ and the suffix $w$) and its balance. Two prefixes with equal values of both, equal flags and equal length have the same completions. **Flags.** Tight enumerates $0 … N$ exactly once; started keeps padding zeros out of the balance and rejects 0. **Pruning.** Each digit changes the balance by 1, so $|balance| > n − i$ can never return to 0; at $i = n$ this forces balance 0. **Count.** $n$ positions × at most $2n + 1$ balances × $k$ remainders × 10 digits, plus two special states per level. Without the pruning, an 18-digit bound with $k = 20$ visits 5,834 states and runs in 12 ms. **Range.** Subtraction, with a separate cache for each bound.' },
      ],
      tests: [
        { input: 'beautiful(10, 20, 3)', expected: '2' },
        { input: 'beautiful(1, 10, 1)', expected: '1' },
        { input: 'beautiful(5, 5, 2)', expected: '0' },
        { input: 'beautiful(1, 10000, 7)', expected: '490' },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      '**Signal:** count (or sum over) integers in $[L, R]$ with huge bounds and a property of the **digits**. Answer $= C(R) − C(L − 1)$ with $C(−1) = 0$.',
      '**Tight:** the prefix equals $N$\'s prefix. Then the next digit is at most $D[i]$; otherwise 0 to 9. Next tight = tight and $d = top$. Without it: 81 (or 15 with separate caps) instead of 23 for "no 4 up to 25".',
      '**Started:** a non-zero digit has been placed. Before that, 0 leaves the property state untouched. Needed iff 7 and 007 would give different states. Without it: 72 instead of 90 for distinct digits up to 100.',
      '**Property state:** the smallest summary that passes the future test: last digit, digit sum, value mod $k$, balance, or mask of used digits. No small summary (primes) means no digit DP.',
      '**State count:** $n · S$ free states plus one tight and one not-started state per level; 10 transitions each.',
      '**Cache rule:** tight states belong to one bound. Use a new cache per call, or share only free states keyed by **remaining** digits. A shared cache returned 23 for $C(14)$ (true 13).',
      '**Iterative:** an array of free prefixes by property, one tight scalar, and the final check of $N$ itself. **Many queries:** precompute $ways[m][p]$ and walk along $N$ (0.085 s vs 2.5 s for 10,000 queries).',
      '**Sums:** return (count, total); a digit adds $value(d) · count$. **k-th number:** binary search on $C(N)$.',
    ],
    complexity: [
      { operation: 'digit DP', worst: '$O(10 · n · S)$', space: '$O(n · S)$', why: '$n$ digits, $S$ property values, 10 choices; flags add 2 states per level.' },
      { operation: 'iterative', worst: '$O(10 · n · S)$', space: '$O(S)$', why: 'Only the previous position is kept.' },
      { operation: 'query with a shared table', worst: '$O(10 · n)$', space: '$O(n · S)$', why: 'One table read per smaller digit on the tight path.' },
    ],
    templates: [
      { id: 'tpl-memo', title: 'Memoized digit DP with both flags', code: `from functools import cache

def count_upto(N, start, step, accept):
    """Integers in 0..N accepted by the property automaton.
    step(p, d) returns the next property state, or None to reject."""
    if N < 0:
        return 0
    digits = [int(c) for c in str(N)]

    @cache                                    # one cache per bound
    def go(i, p, tight, started):
        if i == len(digits):
            return int(accept(p, started))
        top = digits[i] if tight else 9
        total = 0
        for d in range(top + 1):
            now = started or d > 0
            q = step(p, d) if now else p      # leading zeros leave p alone
            if q is not None:
                total += go(i + 1, q, tight and d == top, now)
        return total

    return go(0, start, True, False)

# strictly increasing digits, 1..200: the state is the last digit
print(count_upto(200, 0, lambda p, d: d if d > p else None, lambda p, s: s))
# 73` },
      { id: 'tpl-iter', title: 'Iterative digit DP (no started flag)', code: `def count_upto(N, S, start, step, accept):
    free, tight = [0] * S, start              # states 0..S-1; every step allowed
    for x in map(int, str(N)):
        new = [0] * S
        for p in range(S):
            for d in range(10):
                new[step(p, d)] += free[p]
        for d in range(x):
            new[step(tight, d)] += 1
        tight, free = step(tight, x), new
    return sum(free[p] for p in range(S) if accept(p)) + accept(tight)

# multiples of 13 in 0..1000
print(count_upto(1000, 13, 0, lambda p, d: (10 * p + d) % 13, lambda p: p == 0))
# 77` },
    ],
  },

  flashcards: [
    { id: 'fc-signal', front: 'When do you think of digit DP?', back: 'Counting or summing over integers in [L, R] with huge bounds, where the property depends on the digits.' },
    { id: 'fc-range', front: 'Range count from prefix counts?', back: 'C(R) − C(L − 1), with C(−1) = 0.' },
    { id: 'fc-tight', front: 'What does tight mean, and how does it change?', back: 'The prefix equals N\'s prefix. top = D[i] if tight else 9; next tight = tight and d == top.' },
    { id: 'fc-notight', front: 'No digit 4 up to 25: true answer, and with every digit capped separately?', back: '23; separate caps give 15 (they lose 06–09 and 16–19). No bound at all gives 81.' },
    { id: 'fc-started', front: 'When is the started flag needed?', back: 'When 7 and 007 would have different property states: distinct digits, adjacent-digit rules, counting zeros or even digits.' },
    { id: 'fc-distinct', front: 'Distinct digits in 1…100, with and without started?', back: '90 with; 72 without (5 is read as 005).' },
    { id: 'fc-one', front: 'How many tight states per position?', back: 'One: tight fixes the whole prefix. The same holds for not-started (all zeros).' },
    { id: 'fc-cache', front: 'Which states can be shared across bounds?', back: 'Only free ones, keyed by remaining digits and property state. Tight states depend on N.' },
    { id: 'fc-iter', front: 'Iterative digit DP: what is stored?', back: 'free[p] for prefixes below N, plus the property state of N\'s own prefix. Add 1 at the end if N is accepted.' },
    { id: 'fc-pair', front: 'Summing digits over all numbers?', back: 'Return (count, total): total += t + value(d) · c for each digit d.' },
    { id: 'fc-kth', front: 'k-th number with a digit property?', back: 'Binary search for the smallest N with C(N) ≥ k; C is non-decreasing.' },
  ],
};
