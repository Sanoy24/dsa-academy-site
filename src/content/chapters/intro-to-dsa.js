// Chapter 1 · What DSA Is and How to Learn It. Data only (schema v1): no functions, no markup.
export default {
  schemaVersion: 1,
  id: 'intro-to-dsa',

  // A — objectives
  objectives: [
    'Say what a **data structure** is and what an **algorithm** is, and point to each in real code.',
    'Explain why the same task can be fast with one data structure and slow with another, using `x in list` versus `x in set`.',
    'Count the basic steps a simple loop performs and describe how that count grows as the input size $n$ grows.',
    'Read the shorthand $O(1)$, $O(n)$ and $O(n²)$ as descriptions of growth (made precise in [Chapter 7](#asymptotic-notation)).',
    'Use a six-step method on any problem: understand, examples, brute force, optimize, code, test.',
    'Know how this course is organised, how mastery is measured, and how to study for interviews.',
  ],

  // C — intro
  intro: [
    { t: 'p', text: 'A website has 10 million users. Every time someone signs up, it must answer one question: *is this username already taken?*' },
    { t: 'p', text: 'One engineer stores the usernames in a Python `list` and writes `if name in usernames`. Another stores them in a `set` and writes exactly the same line. Both programs are correct, and on the engineer\'s laptop, with a few hundred test users, both answer instantly.' },
    { t: 'p', text: 'In production the first program checks names one by one, so a new username that is *not* taken costs 10 million comparisons. The second jumps almost directly to the one place the name could be. The first takes a noticeable fraction of a second for every single sign-up; the second takes well under a microsecond. Nothing about the line of code changed. Only the **arrangement of the data** changed.' },
    { t: 'note', text: 'The exact timings depend on the machine. The *ratio* is what matters, and it keeps growing as the number of users grows.' },
    { t: 'p', text: 'That is what this subject is about. A **data structure** is a way of arranging data so that certain questions are cheap to answer. An **algorithm** is a precise method for answering a question. Choosing them well is the difference between software that scales and software that falls over, and it is exactly what technical interviews test.' },
    { t: 'predict', prompt: 'A list holds $n$ usernames and the name you search for is not in it. How many comparisons does `name in usernames` make when $n$ is 1,000,000?', accept: ['1000000', '1,000,000', '10^6', '1e6', 'n'], numeric: true, placeholder: 'Number of comparisons', explain: 'A list has no idea where a value might be, so to prove a name is *absent* it must compare against every element: one million comparisons.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'data-structures', title: 'What a data structure is', label: 'essential',
      blocks: [
        { t: 'p', text: 'A **data structure** is a way of organising data in memory together with the operations it supports. The same values can be arranged in different ways, and each arrangement makes some questions cheap and others expensive.' },
        { t: 'p', text: 'Take five names. Kept in the order people arrived, they form a list: adding a newcomer at the end is instant, but finding a particular name means scanning. Kept in alphabetical order, finding a name is fast (look at the middle one, and half the names are ruled out at once), but adding a name in the middle means shifting everything after it. Kept in a `set`, checking whether a name is present is fast, but the set has no order at all, so "the third name" means nothing.' },
        { t: 'table', head: ['Arrangement', 'Cheap', 'Expensive'], rows: [
          ['List in arrival order', 'add at the end; get item by position', 'find a value; remove from the front'],
          ['Sorted list', 'find a value by halving; smallest and largest', 'insert or delete in the middle'],
          ['`set` (a hash table)', 'is $x$ present? add; remove', 'anything about order: smallest, next, sorted output'],
          ['`dict` (a hash table)', 'look up the value stored for a key', 'anything about order of keys'],
        ], caption: 'Same data, different arrangements. No arrangement is best at everything, which is why there are many.' },
        { t: 'p', text: 'There is a useful distinction hiding here. An **abstract data type** (ADT) says *what* operations exist: "a set supports add, remove and contains". A **data structure** says *how* they are carried out in memory: Python implements its `set` with a *hash table*. One ADT can have several implementations with different costs, which is why later chapters often teach the ADT and its implementation together.' },
        { t: 'note', text: 'Python\'s `list` is a *dynamic array* ([Chapter 13](#dynamic-arrays)); `set` and `dict` are *hash tables* ([Chapters 19–20](#hash-tables)). You can use them well today and learn their insides later.' },
      ],
    },
    {
      id: 'algorithms', title: 'What an algorithm is', label: 'essential',
      blocks: [
        { t: 'p', text: 'A **problem** states what output is wanted for each valid input, for example "given a non-empty list of numbers, return the largest". An **algorithm** is a finite, unambiguous sequence of steps that produces the correct output for *every* valid input and then stops. A **program** is an algorithm written in a particular language.' },
        { t: 'list', items: [
          '**Correct for every valid input**, not only for the examples you tried.',
          '**Finite**: it always stops.',
          '**Unambiguous**: each step has exactly one meaning, so two people (or a computer) following it get the same result.',
        ] },
        { t: 'p', text: 'The first property is the one beginners skip. Here is a function that passes every test most people would write first.' },
        { t: 'code', call: 'find_max([3, 9, 2])', code: `def find_max(nums):
    best = 0
    for x in nums:
        if x > best:
            best = x
    return best`, caption: 'Looks right. Try it on `[3, 9, 2]`: it returns 9.' },
        { t: 'callout', tone: 'counterexample', title: 'Counterexample: all negative numbers', blocks: [
          { t: 'p', text: 'On `[-5, -2, -9]` it returns `0`, which is not even in the list. `best` starts at 0, and no element is greater than 0, so it never changes. The fix is to start from a value that *is* in the list: `best = nums[0]`.' },
          { t: 'p', text: 'One failing input is enough to prove a method wrong. No number of passing inputs proves it right; that needs an argument, which is what [Chapter 5](#correctness-and-invariants) teaches.' },
        ] },
        { t: 'p', text: 'The correct version, with the argument for why it works, is below in *The code*. Notice that "every valid input" also forces a decision about inputs that are *not* valid: here, an empty list has no maximum, so the function should say so (raise an error) rather than return something made up.' },
      ],
    },
    {
      id: 'cost', title: 'Measuring cost by counting steps', label: 'essential',
      blocks: [
        { t: 'p', text: 'How do we say one algorithm is faster than another? Timing it in seconds is unreliable: the same code runs at different speeds on different machines, in different languages, and even on the same machine from one minute to the next. Instead we count **basic steps** (a comparison, an addition, reading one element) and ask how that count **grows** as the input gets bigger. We call the input size $n$.' },
        { t: 'p', text: '`find_max` compares each element after the first against `best` once, so it makes $n − 1$ comparisons for a list of $n$ elements. Double the list and the work doubles. We say its cost grows **linearly**.' },
        { t: 'p', text: 'Now consider checking a list for a duplicate by comparing every pair of positions. The first element is compared with the $n − 1$ elements after it, the second with $n − 2$, and so on down to one comparison for the second-to-last element.' },
        { t: 'formula', text: '(n − 1) + (n − 2) + … + 2 + 1 = n(n − 1) / 2', caption: 'Write the sum forwards and backwards and add: each of the $n − 1$ columns sums to $n$, so twice the sum is $n(n − 1)$.' },
        { t: 'p', text: 'That count grows like $n²$: double the list and the work roughly *quadruples*. The difference looks small on paper and is enormous in practice.' },
        { t: 'table', head: ['$n$', 'Linear: $n − 1$', 'All pairs: $n(n − 1)/2$', 'Pairs at 10⁷ steps per second'], rows: [
          ['10', '9', '45', 'instant'],
          ['1,000', '999', '499,500', '0.05 s'],
          ['100,000', '99,999', '≈ 5 × 10⁹', '≈ 8 minutes'],
          ['1,000,000', '999,999', '≈ 5 × 10¹¹', '≈ 14 hours'],
        ], caption: '10⁷ simple steps per second is a rough figure for plain Python loops. The linear column stays under a tenth of a second all the way down.' },
        { t: 'h', text: 'A shorthand for growth' },
        { t: 'p', text: 'Because the *growth* matters more than the exact count, we use a shorthand that keeps only the fastest-growing part and drops constant factors: $n − 1$ becomes $O(n)$, read "order $n$", and $n(n − 1)/2$ becomes $O(n²)$. Work that does not depend on $n$ at all, like reading `nums[0]`, is $O(1)$.' },
        { t: 'p', text: 'For now, read $O(f(n))$ as "grows no faster than $f(n)$, up to a constant factor". That informal reading is enough for this chapter. [Chapter 6](#time-complexity) shows how to count steps in any code, and [Chapter 7](#asymptotic-notation) defines $O$, $Ω$ and $Θ$ exactly and separates them from best and worst cases.' },
        { t: 'callout', tone: 'note', title: 'Theory versus practice', blocks: [
          { t: 'p', text: 'Dropping constants is right for comparing growth, but constants still exist. An $O(n)$ algorithm that does 50 steps per element can lose to an $O(n²)$ one on tiny inputs. Growth wins once $n$ is large, and "large" arrives sooner than people expect. The optional section at the end of this part looks at what real machines add.' },
        ] },
      ],
    },
    {
      id: 'choice', title: 'The same task with two structures', label: 'essential',
      blocks: [
        { t: 'p', text: 'Here is the opening story as code. Given a list of numbers, is any value repeated?' },
        { t: 'p', text: 'The all-pairs method makes up to $n(n − 1)/2$ comparisons, which is $O(n²)$. Notice what the inner loop really asks: *"have I seen this value before?"* It answers by searching, one by one, through everything seen so far.' },
        { t: 'p', text: 'A `set` answers exactly that question in one step on average. So keep a set of values seen so far; for each new value, ask the set, then add the value.' },
        { t: 'code', call: 'contains_duplicate([1, 2, 3, 1])', code: `def contains_duplicate(nums):
    seen = set()
    for x in nums:
        if x in seen:      # one lookup, not a scan
            return True
        seen.add(x)
    return False`, caption: 'At most $n$ lookups and $n$ additions: $O(n)$ on average.' },
        { t: 'p', text: 'Why is `x in seen` fast? A hash table computes, from the value itself, the one place in memory where that value would be stored, and looks only there. The size of the set barely matters. This is an **average** guarantee: in rare worst cases many values compete for the same place and a lookup slows down. [Chapter 20](#hashing-internals) explains when, and why it almost never happens in practice.' },
        { t: 'p', text: 'Nothing is free. The set stores up to $n$ values, so this version uses $O(n)$ **extra memory**, where the all-pairs version used $O(1)$. Trading memory for time is the most common trade in this subject.' },
        { t: 'callout', tone: 'warning', title: 'Hidden loops', blocks: [
          { t: 'p', text: 'One line of Python can hide a loop over the whole list: `x in my_list`, `my_list.index(x)`, `my_list.remove(x)`, `my_list.insert(0, x)` and `my_list.count(x)` are all $O(n)$. Put one inside a loop over the same list and you have written $O(n²)$ without seeing a second `for`.' },
        ] },
      ],
    },
    {
      id: 'method', title: 'How to solve a problem: six steps', label: 'essential',
      blocks: [
        { t: 'p', text: 'Every problem in this course, and every interview problem, can be attacked with the same six steps. They feel slow at first. They are what makes you fast later.' },
        { t: 'list', ordered: true, items: [
          '**Understand.** Restate the problem in your own words. What exactly is the input, what is the output, and what are the limits on size and values?',
          '**Examples.** Work two or three small examples by hand, including edge cases: empty input, one element, all equal, negative numbers, the answer at the very start or end.',
          '**Brute force.** Write down the most direct correct method, and its cost. It proves you understand the problem and gives you something to improve.',
          '**Optimize.** Find the bottleneck: which work is repeated? Which question is answered by searching that a data structure could answer directly?',
          '**Code.** Write it cleanly, with names that say what each variable means.',
          '**Test.** Walk your examples through the code line by line, then the edge cases. Fix, then re-test.',
        ] },
        { t: 'p', text: 'Step 1 includes the size limits for a reason: they tell you how fast the solution must be. Multiply out the growth for the largest allowed $n$ and compare it with what a computer can do in a second or two.' },
        { t: 'table', head: ['Largest $n$', 'Affordable growth', 'Typical method'], rows: [
          ['≤ 20', '$O(2ⁿ)$', 'try every subset'],
          ['≤ 200', '$O(n³)$', 'three nested loops'],
          ['≤ 3,000', '$O(n²)$', 'all pairs'],
          ['≤ 10⁶', '$O(n log n)$ or $O(n)$', 'sort once, or one pass with a set or dict'],
          ['larger', '$O(log n)$ or $O(1)$', 'halving, or a formula'],
        ], caption: 'A rough budget for Python, assuming about 10⁷ simple steps per second and a time limit of a second or two. Treat the boundaries as soft.' },
        { t: 'callout', tone: 'interview', blocks: [
          { t: 'p', text: 'Say the brute force out loud, with its cost, before optimizing: "Checking every pair works and is $O(n²)$; with $n$ up to 10⁵ that is too slow, so I want to avoid the inner search." Interviewers grade the reasoning, not only the final code. Silence followed by a clever trick scores worse than a clear path to the same trick.' },
        ] },
      ],
    },
    {
      id: 'course', title: 'How this course works and how to study', label: 'essential',
      blocks: [
        { t: 'p', text: 'The course has eight parts: foundations, data structures, core algorithms and patterns, graphs, dynamic programming, advanced topics, interview skills, and a final mastery part with timed sets and an exam. Chapters are in dependency order, and each one lists what it builds on.' },
        { t: 'p', text: 'Material is labelled **[Essential]** when it is interview-critical and **[Advanced/Optional]** when it deepens understanding but is rarely needed in an interview. If time is short, do every Essential section first.' },
        { t: 'p', text: 'Every chapter has the same shape: an introduction, the explanation in depth, code with a line-by-line walkthrough, costs with the reason for each, worked examples, common mistakes, the patterns it teaches, a one-page summary sheet, practice at five levels, a mastery check and flashcards.' },
        { t: 'p', text: '**Reading is never counted as knowing.** A chapter is *mastered* only when you answer its whole mastery check with at least 80% correct and solve its mastery challenge. The dashboard shows what you have mastered and flags chapters where your answers suggest a gap.' },
        { t: 'h', text: 'How to study' },
        { t: 'list', items: [
          '**Predict before you look.** When a page asks you to guess, guess. Retrieving an answer, even a wrong one, makes the right one stick far better than rereading.',
          '**Write code by hand** before running it. Interviews rarely give you a debugger.',
          '**Explain aloud.** If you cannot explain why a method is correct and what it costs, you do not know it yet.',
          '**Space it out.** Review flashcards and weak chapters over days, not in one sitting.',
          '**Mix problems.** Once you know several patterns, practise problems that do not tell you which one applies. Recognising the pattern is half of an interview.',
        ] },
      ],
    },
    {
      id: 'real-machines', title: 'What step counts leave out', label: 'advanced',
      blocks: [
        { t: 'p', text: 'Counting steps assumes every basic step costs about the same. Real machines break that assumption in a few predictable ways, and it is worth knowing them so that measurements never confuse you.' },
        { t: 'list', items: [
          '**Built-ins run in C.** `sum(nums)` or `max(nums)` does the same $O(n)$ work as a Python loop but is typically several times faster, because each step skips the interpreter. Same growth, smaller constant.',
          '**Memory layout matters.** Reading values that sit next to each other in memory is much faster than jumping around, because the processor fetches memory in blocks. Two $O(n)$ loops can differ several-fold for this reason alone ([Chapter 2](#how-programs-run)).',
          '**Small inputs favour simple methods.** For a few dozen elements, a simple $O(n²)$ sort can beat an $O(n log n)$ one. Python\'s own sort switches to a simple method for short runs for exactly this reason.',
        ] },
        { t: 'p', text: 'None of this changes which algorithm wins for large $n$. It explains why measured times are never exactly proportional to step counts, and why you should measure when the constant factor matters.' },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { diagram: { kind: 'array', values: ['ana', 'ben', 'cy', 'dee', 'eli'], pointers: { i: 3 }, highlight: [0, 1, 2, 3] }, caption: '`\'dee\' in names` compares positions 0, 1, 2 and 3 in order: four comparisons. A name that is not there costs all five.' },
    { diagram: { kind: 'grid', cells: [
      ['', '0', '1', '2', '3', '4'],
      ['0', '·', '✓', '✓', '✓', '✓'],
      ['1', '', '·', '✓', '✓', '✓'],
      ['2', '', '', '·', '✓', '✓'],
      ['3', '', '', '', '·', '✓'],
      ['4', '', '', '', '', '·'],
    ], highlight: [[1, 2], [1, 3], [1, 4], [1, 5], [2, 3], [2, 4], [2, 5], [3, 4], [3, 5], [4, 5]] }, caption: 'All-pairs duplicate check for $n = 5$. Row $i$, column $j$: each pair with $i < j$ is compared once. That is 4 + 3 + 2 + 1 = 10 = 5 · 4 / 2 comparisons.' },
    { viz: 'halving-scale', state: { exp: 10 }, caption: 'Work that grows like $n$ against work that grows like $log n$. Growth rates, not machines, decide what is possible at scale.' },
  ],

  // F — code
  code: [
    {
      id: 'find-max', title: 'Largest value in a list',
      code: `def find_max(nums):
    """Return the largest value in a non-empty list."""
    if not nums:
        raise ValueError("find_max() needs at least one number")
    best = nums[0]                  # largest value seen so far
    for i in range(1, len(nums)):
        if nums[i] > best:
            best = nums[i]
    return best`,
      walkthrough: [
        { lines: [3, 4], text: 'An empty list has no maximum. Saying so with an error is correct; returning 0 or `None` would invent an answer.' },
        { lines: [5, 5], text: 'Start from a real element, never from 0. This is the fix for the all-negative counterexample.' },
        { lines: [6, 8], text: 'Visit each later element once. Before each check, `best` is the largest of the elements seen so far; the `if` keeps that true after the check. When the loop ends, it has seen them all.' },
        { lines: [6, 6], text: 'Looping over indices avoids `nums[1:]`, which would copy the list and use $O(n)$ extra memory for nothing.' },
      ],
      tests: [{ input: 'find_max([3, 9, 2])', expected: '9' }, { input: 'find_max([-5, -2, -9])', expected: '-2' }, { input: 'find_max([7])', expected: '7' }],
    },
    {
      id: 'dup-pairs', title: 'Duplicate check, all pairs: $O(n²)$',
      code: `def contains_duplicate_pairs(nums):
    n = len(nums)
    for i in range(n):
        for j in range(i + 1, n):   # only pairs with i < j
            if nums[i] == nums[j]:
                return True
    return False`,
      walkthrough: [
        { lines: [3, 4], text: 'Starting `j` at `i + 1` compares each pair once and never compares an element with itself.' },
        { lines: [5, 6], text: 'Stop at the first match: in the best case (a repeat in positions 0 and 1) this is a single comparison.' },
        { lines: [7, 7], text: 'Reaching here means all $n(n − 1)/2$ pairs were compared. This is the worst case: no duplicate at all.' },
      ],
    },
    {
      id: 'dup-set', title: 'Duplicate check with a set: $O(n)$ on average',
      code: `def contains_duplicate(nums):
    seen = set()
    for x in nums:
        if x in seen:
            return True
        seen.add(x)
    return False`,
      walkthrough: [
        { lines: [2, 2], text: 'Invariant: at the top of each iteration, `seen` holds exactly the values before `x`.' },
        { lines: [4, 5], text: 'So `x in seen` asks "did `x` appear earlier?" in one average-case step, replacing the whole inner loop.' },
        { lines: [6, 6], text: 'Add after checking, not before, or every value would find itself.' },
      ],
    },
    {
      id: 'timing', title: 'Measuring growth on your machine',
      code: `import random
import time

def contains_duplicate_pairs(nums):
    n = len(nums)
    for i in range(n):
        for j in range(i + 1, n):
            if nums[i] == nums[j]:
                return True
    return False

def contains_duplicate(nums):
    seen = set()
    for x in nums:
        if x in seen:
            return True
        seen.add(x)
    return False

for n in [1000, 2000, 4000]:
    nums = random.sample(range(10 * n), n)   # n distinct values: the worst case
    for f in [contains_duplicate_pairs, contains_duplicate]:
        start = time.perf_counter()
        f(nums)
        ms = (time.perf_counter() - start) * 1000
        print(f"n={n:5}  {f.__name__:25} {ms:9.2f} ms")`,
      walkthrough: [
        { lines: [21, 21], text: '`random.sample` gives distinct values, so neither function can stop early: we measure the worst case on purpose.' },
        { lines: [23, 25], text: '`perf_counter` is the clock meant for measuring short intervals.' },
        { lines: [20, 26], text: 'Look at the ratios as $n$ doubles: the pairs version takes about 4× longer each time, the set version about 2×. Your absolute times will differ; the ratios will not.' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: '`find_max(nums)`', best: '$O(n)$', worst: '$O(n)$', space: '$O(1)$', why: 'Exactly $n − 1$ comparisons on every input: skipping any element could skip the maximum, so there is no lucky case.' },
      { operation: '`x in list`', best: '$O(1)$', average: '$O(n)$', worst: '$O(n)$', space: '$O(1)$', why: 'Scans from the front. Found first: 1 comparison. Absent: all $n$. Present at a random position: about $n/2$, still growing linearly.' },
      { operation: '`x in set`, `key in dict`', average: '$O(1)$', worst: '$O(n)$', space: '$O(1)$', why: 'The hash of `x` leads straight to where it would be. The worst case needs many values to collide, which good hashing makes rare (Chapter 20).' },
      { operation: 'Duplicate check, all pairs', best: '$O(1)$', worst: '$O(n²)$', space: '$O(1)$', why: 'A repeat at positions 0 and 1 stops after one comparison; no repeat at all forces $n(n − 1)/2$ comparisons.' },
      { operation: 'Duplicate check with a set', best: '$O(1)$', average: '$O(n)$', worst: '$O(n²)$', space: '$O(n)$', why: 'At most $n$ lookups and additions, each $O(1)$ on average. The set may grow to hold all $n$ values. The $O(n²)$ worst case needs pathological hashing.' },
    ],
    notes: [
      { t: 'p', text: '*Best*, *average* and *worst* describe different inputs of the same size; $O$ describes how a count grows. They are separate ideas that are easy to blur, and [Chapter 7](#asymptotic-notation) keeps them apart precisely. In interviews, state the worst case unless asked otherwise, and say "on average" whenever you rely on hashing.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Counting the comparisons in find_max', level: 'beginner',
      problem: [{ t: 'p', text: 'Trace `find_max([3, 9, 2, 9, 5])`. How many comparisons does it make, and which 9 does it keep?' }],
      steps: [
        { text: 'Start with `best = nums[0]`, which is 3. No comparisons yet: one element seen, and it is the largest seen.', state: { kind: 'array', values: [3, 9, 2, 9, 5], pointers: { best: 0 }, highlight: [0] } },
        { text: '`i = 1`: is 9 > 3? Yes, so `best = 9`. Comparisons: 1.', state: { kind: 'array', values: [3, 9, 2, 9, 5], pointers: { 'i best': 1 }, highlight: [1] } },
        { text: '`i = 2`: is 2 > 9? No. Comparisons: 2.', state: { kind: 'array', values: [3, 9, 2, 9, 5], pointers: { best: 1, i: 2 }, highlight: [1] } },
        { text: '`i = 3`: is 9 > 9? No: the test is *strictly* greater, so `best` keeps the first 9. Comparisons: 3.', state: { kind: 'array', values: [3, 9, 2, 9, 5], pointers: { best: 1, i: 3 }, highlight: [1] } },
        { text: '`i = 4`: is 5 > 9? No. Comparisons: 4. The loop ends and returns 9.', state: { kind: 'array', values: [3, 9, 2, 9, 5], pointers: { best: 1, i: 4 }, highlight: [1] } },
      ],
      takeaway: 'Five elements, four comparisons: $n − 1$ in general, on every input. The count depends only on $n$, never on the values.',
    },
    {
      title: 'Contains duplicate, two ways, by hand', level: 'easy',
      problem: [{ t: 'p', text: 'Check `[4, 1, 7, 1]` for a repeat with the all-pairs method and with the set method. Count the work each does.' }],
      steps: [
        { text: 'Pairs, `i = 0`: compare 4 with 1, 7 and 1. Three comparisons, no match.', state: { kind: 'array', values: [4, 1, 7, 1], pointers: { i: 0, j: 3 }, highlight: [0] } },
        { text: 'Pairs, `i = 1`: compare 1 with 7 (no), then 1 with 1: match. Total: 5 comparisons.', state: { kind: 'array', values: [4, 1, 7, 1], pointers: { i: 1, j: 3 }, highlight: [1, 3] } },
        { text: 'Set: `seen` starts empty. 4 is not in it, add. 1 is not in it, add. 7 is not in it, add. Three lookups; `seen = {4, 1, 7}`.', state: { kind: 'array', values: [4, 1, 7, 1], pointers: { x: 2 }, highlight: [0, 1, 2] } },
        { text: 'Set: 1 *is* in `seen`. Return `True` after 4 lookups.', state: { kind: 'array', values: [4, 1, 7, 1], pointers: { x: 3 }, highlight: [3] } },
        { text: 'At scale, with 100,000 distinct values: pairs makes 100,000 × 99,999 / 2 = 4,999,950,000 comparisons; the set makes 100,000 lookups. Same answer, fifty thousand times less work.' },
      ],
      takeaway: 'The set turns "search everything seen so far" into one lookup. Replacing a repeated search with a set or dict is the most common optimization in interviews.',
    },
    {
      title: 'Reading the constraints before writing code', level: 'medium',
      problem: [{ t: 'p', text: 'A problem guarantees `1 ≤ len(nums) ≤ 100,000` and asks whether two numbers add up to a target. Your first idea checks every pair. Is that fast enough in Python, and if not, what should you aim for?' }],
      steps: [
        { text: 'Count the worst case: no valid pair, so all $n(n − 1)/2$ pairs are checked. For $n$ = 10⁵ that is about 5 × 10⁹ checks.' },
        { text: 'Budget: plain Python does roughly 10⁷ simple steps per second, so 5 × 10⁹ steps take about 500 seconds. Typical limits are one or two seconds. Too slow by a factor of hundreds.' },
        { text: 'Target: $n$ = 10⁵ steps is instant, and even $n log₂ n$ ≈ 1.7 × 10⁶ is fine. Aim for $O(n)$ or $O(n log n)$.' },
        { text: 'Find the repeated work: for each number $x$ the inner loop searches for its partner, $target − x$. A dict of the numbers seen so far answers "is the partner here?" in one average step, giving $O(n)$. This is the Two Sum problem in Practice below.' },
      ],
      takeaway: 'Multiply out the growth for the largest allowed $n$ before writing code. The constraints often tell you which complexity, and so which idea, the problem wants.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'misconception', title: '"A faster computer will fix it"', blocks: [
      { t: 'p', text: 'A computer 100 times faster lets an $O(n)$ algorithm handle 100 times more data in the same time. An $O(n²)$ algorithm gets only 10 times more, because $(10n)² = 100n²$. Better hardware buys a constant factor; a better algorithm changes the growth.' },
    ] },
    { kind: 'mistake', title: 'A hidden loop inside a loop', blocks: [
      { t: 'p', text: '`for x in a: if x in b: ...` looks like one loop. If `b` is a list, `x in b` is a second loop, so the whole thing is $O(len(a) × len(b))$. Converting `b` to a set once, before the loop, makes each check $O(1)$ on average.' },
    ] },
    { kind: 'edge-case', title: 'Empty and single-element inputs', blocks: [
      { t: 'p', text: 'Ask of every function: what happens with `[]`? With one element? `nums[0]` crashes on an empty list; a maximum of nothing is undefined. Decide the behaviour deliberately (raise an error, or return a stated default) and test it.' },
    ] },
    { kind: 'misconception', title: '"$O(1)$ means fast"', blocks: [
      { t: 'p', text: '$O(1)$ means the cost does not grow with $n$. A step that always takes one second is $O(1)$. Big-O compares how costs grow; it does not give times, and it hides constant factors on purpose.' },
    ] },
    { kind: 'interview-pitfall', title: 'Jumping to a clever solution in silence', blocks: [
      { t: 'p', text: 'Interviewers assess how you think. State the brute force and its cost, name the bottleneck, then improve it, talking as you go. A memorised trick with no reasoning is weak evidence; a clear path to a good solution is strong evidence, even if you need a hint.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'hash-counting', note: 'Contains Duplicate, Two Sum and Longest Consecutive Sequence are the first members of the family: replace a repeated search with a set or dict lookup.' },
  ],

  // K — problems (one per level)
  problems: [
    {
      id: 'intro-to-dsa/find-max', title: 'Largest number in a list', level: 'beginner', patterns: [],
      statement: [{ t: 'p', text: 'Given a non-empty list of integers `nums`, return the largest value. Do not use the built-in `max`.' }],
      examples: [
        { input: 'nums = [3, 9, 2]', output: '9' },
        { input: 'nums = [-5, -2, -9]', output: '-2', explanation: 'Starting from 0 would wrongly return 0.' },
        { input: 'nums = [7]', output: '7' },
      ],
      constraints: ['1 ≤ len(nums) ≤ 10⁵', '−10⁹ ≤ nums[i] ≤ 10⁹'],
      hints: [
        'Walk through the list once, remembering the largest value seen so far.',
        'What should "largest so far" start as? Think about a list where every number is negative.',
      ],
      bruteForce: {
        idea: 'A value is the maximum if no other value is bigger. Test each value against all the others.',
        code: `def find_max(nums):
    for x in nums:
        is_max = True
        for y in nums:
            if y > x:
                is_max = False
                break
        if is_max:
            return x`,
        time: '$O(n²)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'One pass. Keep `best`, the largest value seen so far, starting from the first element; replace it whenever a bigger value appears.',
        code: `def find_max(nums):
    best = nums[0]
    for i in range(1, len(nums)):
        if nums[i] > best:
            best = nums[i]
    return best`,
        time: '$O(n)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Invariant:** before checking index `i`, `best` equals the largest of `nums[0..i−1]`. It holds at the start (`i = 1`, `best = nums[0]`). If it holds before index `i`, then after the `if`, `best` is the larger of the old maximum and `nums[i]`, which is the maximum of `nums[0..i]`. When the loop ends, `i` has passed the last index, so `best` is the maximum of the whole list.' },
        { t: 'p', text: '**Lower bound:** any correct method must look at every element at least once, because an unread element could be the largest. So $O(n)$ is the best possible.' },
      ],
      tests: [{ input: 'find_max([3, 9, 2])', expected: '9' }, { input: 'find_max([-5, -2, -9])', expected: '-2' }],
    },
    {
      id: 'intro-to-dsa/contains-duplicate', title: 'Contains duplicate', level: 'easy', patterns: ['hash-counting'],
      statement: [{ t: 'p', text: 'Given a list of integers `nums`, return `True` if any value appears at least twice, and `False` if every value is distinct.' }],
      examples: [
        { input: 'nums = [1, 2, 3, 1]', output: 'True' },
        { input: 'nums = [1, 2, 3, 4]', output: 'False' },
        { input: 'nums = []', output: 'False', explanation: 'No values, so no repeats.' },
      ],
      constraints: ['0 ≤ len(nums) ≤ 10⁵', '−10⁹ ≤ nums[i] ≤ 10⁹'],
      hints: [
        'The direct method compares every pair. What does its inner loop really ask?',
        'It asks "have I seen this value before?". Which built-in structure answers that in one step?',
        'Keep a set of values seen so far. Check before you add.',
      ],
      bruteForce: {
        idea: 'Compare every pair of positions `i < j`.',
        code: `def contains_duplicate(nums):
    n = len(nums)
    for i in range(n):
        for j in range(i + 1, n):
            if nums[i] == nums[j]:
                return True
    return False`,
        time: '$O(n²)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'One pass with a set of the values seen so far. A value already in the set is a repeat.',
        code: `def contains_duplicate(nums):
    seen = set()
    for x in nums:
        if x in seen:
            return True
        seen.add(x)
    return False`,
        time: '$O(n)$ average', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'At the top of each iteration, `seen` contains exactly the values that appear before the current position. If some value occurs twice, then when the loop reaches its *second* occurrence the first is already in `seen`, so the function returns `True`. If it returns `False`, every value was absent from `seen` when it arrived, so no value appeared earlier: all are distinct.' },
        { t: 'p', text: 'A third option sorts first (`nums.sort()`) and checks neighbours: $O(n log n)$ time and $O(1)$ extra space, but it reorders the caller\'s list, which you should mention in an interview.' },
      ],
      tests: [{ input: 'contains_duplicate([1, 2, 3, 1])', expected: 'True' }, { input: 'contains_duplicate([])', expected: 'False' }],
    },
    {
      id: 'intro-to-dsa/two-sum', title: 'Two Sum', level: 'medium', patterns: ['hash-counting'],
      statement: [{ t: 'p', text: 'Given a list of integers `nums` and an integer `target`, return the indices `[i, j]` of the two different positions whose values add up to `target`, with `i < j`. Exactly one such pair exists.' }],
      examples: [
        { input: 'nums = [2, 7, 11, 15], target = 9', output: '[0, 1]' },
        { input: 'nums = [3, 2, 4], target = 6', output: '[1, 2]', explanation: '`[0, 0]` would use the 3 twice, which is not allowed.' },
        { input: 'nums = [3, 3], target = 6', output: '[0, 1]' },
      ],
      constraints: ['2 ≤ len(nums) ≤ 10⁵', '−10⁹ ≤ nums[i], target ≤ 10⁹', 'Exactly one valid answer exists.'],
      hints: [
        'For a value `x`, which value would complete the pair?',
        'Its partner is `target − x`. Can you check "have I already seen the partner?" in one step?',
        'Store each value\'s index in a dict, but check for the partner *before* storing the current value.',
      ],
      bruteForce: {
        idea: 'Try every pair `i < j`.',
        code: `def two_sum(nums, target):
    n = len(nums)
    for i in range(n):
        for j in range(i + 1, n):
            if nums[i] + nums[j] == target:
                return [i, j]
    return []`,
        time: '$O(n²)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'One pass with a dict from value to index. For each `x` at index `j`, if `target − x` is already in the dict, its index and `j` are the answer.',
        code: `def two_sum(nums, target):
    index_of = {}                  # value -> index where it was seen
    for j, x in enumerate(nums):
        need = target - x
        if need in index_of:
            return [index_of[need], j]
        index_of[x] = j
    return []                      # unreachable when an answer is guaranteed`,
        time: '$O(n)$ average', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Let the answer be positions `i < j`. When the loop reaches `j`, it has already stored `nums[i]` (perhaps overwritten by a later equal value, which is still a valid partner with an index below `j`). So `need = target − nums[j] = nums[i]` is found, and the pair is returned.' },
        { t: 'p', text: 'Checking *before* storing is what prevents pairing an element with itself: for `[3, 2, 4]` and target 6, at index 0 the dict is empty, so 3 cannot be matched with itself.' },
      ],
      tests: [{ input: 'two_sum([2, 7, 11, 15], 9)', expected: '[0, 1]' }, { input: 'two_sum([3, 3], 6)', expected: '[0, 1]' }],
    },
    {
      id: 'intro-to-dsa/longest-consecutive', title: 'Longest consecutive sequence', level: 'hard', patterns: ['hash-counting'],
      statement: [{ t: 'p', text: 'Given an unsorted list of integers `nums`, return the length of the longest run of consecutive integers that can be formed from its values (for example 1, 2, 3, 4). The run does not need to be contiguous in the list. Aim for $O(n)$ time.' }],
      examples: [
        { input: 'nums = [100, 4, 200, 1, 3, 2]', output: '4', explanation: 'The run 1, 2, 3, 4.' },
        { input: 'nums = [0, 3, 7, 2, 5, 8, 4, 6, 0, 1]', output: '9', explanation: '0 through 8; the repeated 0 counts once.' },
        { input: 'nums = []', output: '0' },
      ],
      constraints: ['0 ≤ len(nums) ≤ 10⁵', '−10⁹ ≤ nums[i] ≤ 10⁹'],
      hints: [
        'Sorting solves it in $O(n log n)$. To do better, avoid sorting entirely.',
        'Put the values in a set so "is $x + 1$ present?" is one step.',
        'Counting upward from every value repeats work. Only start counting from a value that begins a run: one whose predecessor $x − 1$ is absent.',
      ],
      bruteForce: {
        idea: 'For each value, count upward while the next integer is in the list.',
        code: `def longest_consecutive(nums):
    best = 0
    for x in nums:
        length = 1
        while x + length in nums:    # list membership: a hidden loop
            length += 1
        best = max(best, length)
    return best`,
        time: '$O(n³)$ worst case', space: '$O(1)$',
      },
      optimized: {
        idea: 'Load the values into a set. Count a run only from its first value (no predecessor in the set), walking up one value at a time.',
        code: `def longest_consecutive(nums):
    values = set(nums)
    best = 0
    for x in values:
        if x - 1 in values:          # x is inside a run, not its start
            continue
        length = 1
        while x + length in values:
            length += 1
        best = max(best, length)
    return best`,
        time: '$O(n)$ average', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Correctness:** every maximal run has exactly one start, its smallest value, which has no predecessor in the set. Counting up from that start measures the whole run, and every run is measured once, so `best` ends as the longest.' },
        { t: 'p', text: '**Why it is linear, despite a loop inside a loop:** the inner `while` only runs from a run\'s start, and walks each value of that run once. Runs do not share values, so across the whole outer loop the inner loop takes at most $n$ steps in total. Adding the $n$ outer iterations gives $O(n)$ set operations, each $O(1)$ on average. Counting the *total* work of an inner loop like this, rather than multiplying worst cases, is the idea behind [amortized analysis](#amortized-analysis).' },
        { t: 'p', text: 'The brute force is $O(n³)$ in the worst case, for example on 1, 2, …, $n$: each start counts up to $n$ values and each membership test scans up to $n$ list elements.' },
      ],
      tests: [{ input: 'longest_consecutive([100, 4, 200, 1, 3, 2])', expected: '4' }, { input: 'longest_consecutive([])', expected: '0' }],
    },
    {
      id: 'intro-to-dsa/missing-number', title: 'Missing number', level: 'interview', patterns: ['math'],
      statement: [
        { t: 'p', text: 'A list `nums` holds $n$ distinct integers taken from the range 0 to $n$ inclusive, so exactly one number in that range is missing. Return it.' },
        { t: 'p', text: 'Follow-up an interviewer will ask: can you do it in $O(n)$ time with $O(1)$ extra space?' },
      ],
      examples: [
        { input: 'nums = [3, 0, 1]', output: '2' },
        { input: 'nums = [0, 1]', output: '2', explanation: '$n = 2$, so the range is 0 to 2 and 2 is missing.' },
        { input: 'nums = [9, 6, 4, 2, 3, 5, 7, 0, 1]', output: '8' },
      ],
      constraints: ['1 ≤ n ≤ 10⁴', '0 ≤ nums[i] ≤ n', 'All values are distinct.'],
      hints: [
        'A set of the values gives $O(n)$ time but $O(n)$ space. What do you know about the numbers 0 to $n$ as a whole?',
        'You know their sum exactly.',
        'The sum of 0 to $n$ is $n(n + 1)/2$. Subtract what is actually there.',
      ],
      bruteForce: {
        idea: 'Try each candidate 0, 1, …, $n$ and return the first one not in the list.',
        code: `def missing_number(nums):
    n = len(nums)
    for candidate in range(n + 1):
        if candidate not in nums:    # scans the list each time
            return candidate`,
        time: '$O(n²)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'The full range 0 to $n$ sums to $n(n + 1)/2$. The list is that range minus one number, so the difference between the two sums is the missing number.',
        code: `def missing_number(nums):
    n = len(nums)
    expected = n * (n + 1) // 2     # 0 + 1 + ... + n
    return expected - sum(nums)`,
        time: '$O(n)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Pair the numbers 0 to $n$ from both ends: 0 with $n$, 1 with $n − 1$, and so on. Written forwards and backwards, each of the $n + 1$ columns sums to $n$, so twice the total is $n(n + 1)$ and the total is $n(n + 1)/2$. The list contains every number in the range except the missing one $m$, so `sum(nums)` is that total minus $m$.' },
        { t: 'p', text: 'In an interview, mention three solutions and their trade-offs: a set ($O(n)$ space), the sum formula, and XOR (every present number cancels with its index, leaving $m$). Python integers never overflow; in Java or C++ the sum can, which is the usual reason to prefer XOR there.' },
      ],
      tests: [{ input: 'missing_number([3, 0, 1])', expected: '2' }, { input: 'missing_number([0, 1])', expected: '2' }],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'truefalse', id: 'kc-ds-vs-algo', prompt: [{ t: 'p', text: 'A data structure and an algorithm are two names for the same thing.' }], answer: false,
        why: 'A data structure is how data is arranged and what operations it supports (a set); an algorithm is a method that solves a problem, usually *using* data structures (the duplicate check that uses a set).' },
      { type: 'short', id: 'kc-list-scan', prompt: [{ t: 'p', text: 'A list holds 1,000 names, and the name you look for is not in it. How many comparisons does `name in names` make?' }], accept: ['1000', '1,000'],
        why: 'To prove absence a list must check every element: 1,000 comparisons. That is why the cost of `in` on a list grows linearly.' },
      { type: 'mcq', id: 'kc-algo-property', prompt: [{ t: 'p', text: 'Which property must an algorithm have that a script which "works on my examples" may lack?' }], options: [
        { text: 'It gives the correct output for every valid input.', correct: true, why: 'Examples can only show that a method fails, never that it always works. An algorithm must be correct on all valid inputs, such as all-negative lists for `find_max`.' },
        { text: 'It uses at least one data structure.', correct: false, why: 'Many algorithms use only a couple of variables; `find_max` needs no data structure beyond its input.' },
        { text: 'It runs in under a second.', correct: false, why: 'Speed is a separate question. A correct algorithm can be slow, and a fast one can be wrong.' },
        { text: 'It is written in Python.', correct: false, why: 'An algorithm is language-independent; a program is an algorithm written in some language.' },
      ] },
    ],
    mcqs: [
      { type: 'complexity', id: 'mcq-pairs-growth', prompt: [{ t: 'p', text: 'How does the number of comparisons grow with $n = $ `len(nums)`?' }],
        code: `count = 0
for i in range(len(nums)):
    for j in range(i + 1, len(nums)):
        if nums[i] == nums[j]:
            count += 1`,
        options: [
          { text: '$O(n)$', correct: false, why: 'Tempting because each pair is compared only once, but there are $n(n − 1)/2$ pairs, and that grows like $n²$.' },
          { text: '$O(n²)$', correct: true, why: 'The inner loop runs $n − 1$, then $n − 2$, …, then 0 times, which totals $n(n − 1)/2$. Dropping the constant ½ and the lower-order term leaves $n²$.' },
          { text: '$O(n²/2)$', correct: false, why: 'The count is about $n²/2$, but $O$ drops constant factors, so this is written $O(n²)$.' },
          { text: '$O(1)$', correct: false, why: 'The work clearly depends on the length of the list.' },
        ] },
      { type: 'mcq', id: 'mcq-set-why', prompt: [{ t: 'p', text: 'Why does `x in s`, for a set `s`, usually take about the same time whether `s` holds ten items or ten million?' }], options: [
        { text: 'The set computes from `x` the one place it would be stored and looks only there.', correct: true, why: 'That is hashing. The work depends on computing the hash and checking one slot, not on how many other items exist (on average).' },
        { text: 'Sets keep their items sorted and use binary search.', correct: false, why: 'Sets have no order at all. Binary search would also grow with size, like $log n$.' },
        { text: 'Python remembers the answer to every lookup.', correct: false, why: 'There is no such cache; the first lookup of a new value is just as fast.' },
        { text: 'Sets store duplicates only once, so they are always small.', correct: false, why: 'Removing duplicates does not make a set of ten million distinct values small.' },
      ] },
      { type: 'mcq', id: 'mcq-faster-machine', prompt: [{ t: 'p', text: 'You buy a computer 100 times faster. In the same amount of time, how much larger an input can an $O(n²)$ algorithm handle?' }], options: [
        { text: 'About 10 times larger.', correct: true, why: 'Work grows like $n²$, so 100 times the work allows √100 = 10 times the input: $(10n)² = 100n²$.' },
        { text: 'About 100 times larger.', correct: false, why: 'That holds for an $O(n)$ algorithm, whose work grows in proportion to $n$.' },
        { text: 'About 50 times larger.', correct: false, why: 'Halving 100 confuses the ½ in $n(n − 1)/2$ with the square. The constant does not change the ratio.' },
        { text: 'No larger: the algorithm is the bottleneck.', correct: false, why: 'Faster hardware always helps by a constant factor; it just helps less when the growth is steep.' },
      ] },
      { type: 'trace', id: 'trace-pair-count', prompt: [{ t: 'p', text: 'What does this print?' }],
        code: `nums = [5, 1, 5, 2]
count = 0
for i in range(len(nums)):
    for j in range(i + 1, len(nums)):
        count += 1
print(count)`, answer: '6',
        why: 'It counts pairs, not matches: 3 + 2 + 1 + 0 = 6, which is $4 × 3 / 2$. The values never matter.' },
      { type: 'mcq', id: 'mcq-constraints', prompt: [{ t: 'p', text: 'A problem allows up to 100,000 elements. In Python, which growth should your solution aim for?' }], options: [
        { text: '$O(n)$ or $O(n log n)$.', correct: true, why: 'Both stay around 10⁵ to 2 × 10⁶ steps: well under a second.' },
        { text: '$O(n²)$ is fine.', correct: false, why: 'About 5 × 10⁹ steps: minutes in Python, far over a typical limit.' },
        { text: '$O(2ⁿ)$ with pruning.', correct: false, why: 'Exponential growth only works for $n$ around 20 or less.' },
        { text: 'Constraints do not affect the choice.', correct: false, why: 'They are the most direct hint about the intended complexity.' },
      ] },
      { type: 'mcq', id: 'mcq-zero-start', prompt: [{ t: 'p', text: 'This version of `find_max` starts with `best = 0`. On which input does it return a wrong answer?' }], options: [
        { text: '`[-3, -1, -7]`', correct: true, why: 'No element exceeds 0, so `best` stays 0, a value not even in the list. The correct answer is −1.' },
        { text: '`[0, 0]`', correct: false, why: 'Returns 0, which is correct: the maximum really is 0.' },
        { text: '`[5]`', correct: false, why: '5 > 0, so `best` becomes 5. Correct.' },
        { text: '`[1, 2, 3]`', correct: false, why: 'All positive values work, which is exactly why this bug survives casual testing.' },
      ] },
    ],
    conceptual: [
      { id: 'con-hidden-loop', question: 'Explain to a friend why `if x in items:` inside a `for` loop can make a program slow, and how you would fix it.',
        modelAnswer: [{ t: 'p', text: 'If `items` is a list, `x in items` checks elements one by one, so it is itself a loop of up to $n$ steps. Inside another loop of $n$ iterations that becomes about $n²$ steps. Converting `items` to a set once, before the loop, makes each membership test take constant time on average, so the whole thing becomes $O(n)$, at the cost of $O(n)$ extra memory for the set.' }],
        rubric: ['Says that `in` on a list scans element by element.', 'Concludes the nested cost is about $n²$.', 'Fixes it with a set (or dict) built once, outside the loop.', 'Mentions the extra memory or the "on average" guarantee.'] },
      { id: 'con-why-count', question: 'Why do we compare algorithms by counting steps as the input grows, rather than by timing them in seconds?',
        modelAnswer: [{ t: 'p', text: 'Seconds depend on the machine, the language, other programs running and the particular input, so two timings are hard to compare. Counting basic steps as a function of $n$ describes the algorithm itself. Its growth rate predicts how it will behave on much larger inputs, which is what decides whether it is usable. Timing still has a place: once two methods have the same growth, measuring tells you which has the smaller constant.' }],
        rubric: ['Timing depends on hardware, language and load.', 'Step counts as a function of $n$ describe the algorithm itself.', 'Growth predicts behaviour at large $n$.', 'Acknowledges that constants and measurement still matter in practice.'] },
    ],
    codingExercises: [
      { id: 'ex-first-repeat',
        prompt: [{ t: 'p', text: 'Write `first_repeat(nums)`: reading left to right, return the first value whose *second* occurrence is reached, or `None` if no value repeats. Aim for $O(n)$.' }],
        starterCode: `def first_repeat(nums):
    # Return the first value seen for a second time, or None.
    pass`,
        solution: `def first_repeat(nums):
    seen = set()
    for x in nums:
        if x in seen:
            return x
        seen.add(x)
    return None`,
        tests: [
          { input: 'first_repeat([2, 5, 1, 5, 2])', expected: '5' },
          { input: 'first_repeat([1, 2, 3])', expected: 'None' },
          { input: 'first_repeat([])', expected: 'None' },
          { input: 'first_repeat([7, 7])', expected: '7' },
        ] },
      { id: 'ex-common-values',
        prompt: [{ t: 'p', text: 'Write `common_values(a, b)`: return a sorted list of the values that appear in both lists, each listed once. Avoid checking `in` against a list inside a loop.' }],
        starterCode: `def common_values(a, b):
    # Values present in both a and b, sorted, without repeats.
    pass`,
        solution: `def common_values(a, b):
    in_a = set(a)              # O(len(a)) once, then O(1) lookups
    common = set()
    for x in b:
        if x in in_a:
            common.add(x)
    return sorted(common)`,
        tests: [
          { input: 'common_values([1, 2, 2, 3], [2, 3, 4])', expected: '[2, 3]' },
          { input: 'common_values([], [1])', expected: '[]' },
          { input: 'common_values([5, 1], [1, 5, 5])', expected: '[1, 5]' },
        ] },
    ],
    masteryChallenge: {
      id: 'intro-to-dsa/ransom-note', title: 'Ransom note', level: 'medium', patterns: ['hash-counting'],
      statement: [{ t: 'p', text: 'Given two strings `note` and `magazine`, return `True` if `note` can be built from letters cut out of `magazine`, where each letter in `magazine` can be used at most once. Otherwise return `False`.' }],
      examples: [
        { input: 'note = "aa", magazine = "aab"', output: 'True' },
        { input: 'note = "aa", magazine = "ab"', output: 'False', explanation: 'Only one `a` is available.' },
        { input: 'note = "", magazine = "xyz"', output: 'True', explanation: 'An empty note needs no letters.' },
      ],
      constraints: ['0 ≤ len(note), len(magazine) ≤ 10⁵', 'Both strings contain lowercase English letters only.'],
      hints: [
        'Order does not matter, only how many of each letter you have.',
        'Count the magazine\'s letters, then spend them on the note.',
      ],
      bruteForce: {
        idea: 'Turn the magazine into a list of letters. For each letter of the note, find one copy and remove it; fail if none is left.',
        code: `def can_construct(note, magazine):
    letters = list(magazine)
    for ch in note:
        if ch in letters:
            letters.remove(ch)     # finds and deletes one copy: O(m)
        else:
            return False
    return True`,
        time: '$O(n · m)$', space: '$O(m)$',
      },
      optimized: {
        idea: 'Count each letter of the magazine in a dict, then walk the note, spending one count per letter and failing when a count would go below zero.',
        code: `def can_construct(note, magazine):
    count = {}
    for ch in magazine:
        count[ch] = count.get(ch, 0) + 1
    for ch in note:
        if count.get(ch, 0) == 0:
            return False
        count[ch] -= 1
    return True`,
        time: '$O(n + m)$', space: '$O(1)$: at most 26 keys',
      },
      whyItWorks: [
        { t: 'p', text: 'The note can be built exactly when, for every letter, the note needs no more copies than the magazine has. The dict starts as the magazine\'s counts; each letter of the note spends one. A count reaching zero before a needed letter means the note needs more copies than exist, so `False` is correct. If every letter is paid for, the cut-outs exist, so `True` is correct.' },
        { t: 'p', text: 'With only lowercase letters the dict holds at most 26 keys, so its space is $O(1)$. For arbitrary characters it would be $O(k)$ for $k$ distinct characters.' },
      ],
      tests: [{ input: 'can_construct("aa", "aab")', expected: 'True' }, { input: 'can_construct("aa", "ab")', expected: 'False' }],
    },
  },

  // M — summary sheet
  summary: {
    keyIdeas: [
      'A **data structure** arranges data so some operations are cheap; an **algorithm** is a precise method that is correct for every valid input and always stops.',
      'No arrangement is best at everything: a list is cheap to append to but slow to search; a set is fast to search but has no order.',
      'Measure cost by counting basic steps as a function of the input size $n$, and focus on how that count **grows**.',
      '$O(1)$, $O(n)$, $O(n²)$: growth with constant factors dropped. Growth decides what is possible at scale; constants matter only among equals.',
      'The most common optimization: replace a repeated search with a set or dict lookup, trading $O(n)$ memory for time.',
      'Watch for hidden loops: `in`, `index`, `remove`, `insert(0, …)` on a list are all $O(n)$.',
      'Six steps for any problem: understand, examples, brute force, optimize, code, test. Read the constraints to choose a target complexity.',
    ],
    complexity: [
      { operation: '`x in list`', worst: '$O(n)$', space: '$O(1)$', why: 'Scans until found; absent means all $n$.' },
      { operation: '`x in set` / `key in dict`', average: '$O(1)$', space: '$O(1)$', why: 'The hash leads straight to one slot.' },
      { operation: 'All pairs of $n$ items', worst: '$O(n²)$', space: '$O(1)$', why: '$n(n − 1)/2$ pairs.' },
    ],
    templates: [
      { id: 'tpl-seen', title: 'Seen-before with a set', code: `seen = set()
for x in items:
    if x in seen:      # the question a nested loop would answer slowly
        ...            # handle the repeat
    seen.add(x)` },
    ],
  },

  flashcards: [
    { id: 'fc-ds', front: 'What is a data structure?', back: 'A way of arranging data in memory, with the operations it supports, so that certain operations are cheap.' },
    { id: 'fc-algo', front: 'Three properties of an algorithm?', back: 'Correct for **every** valid input, finite (always stops), and unambiguous.' },
    { id: 'fc-adt', front: 'ADT versus data structure?', back: 'The ADT says *what* operations exist (a set: add, remove, contains). The data structure says *how* they work in memory (a hash table).' },
    { id: 'fc-pairs', front: 'How many pairs among $n$ items?', back: '$n(n − 1)/2$, which grows like $n²$.' },
    { id: 'fc-in', front: 'Cost of `x in list` versus `x in set`?', back: 'List: $O(n)$, a scan. Set: $O(1)$ on average, via hashing.' },
    { id: 'fc-faster', front: 'A 100× faster machine: how much bigger an input for $O(n²)$?', back: 'About 10×, because $(10n)² = 100n²$.' },
    { id: 'fc-budget', front: 'Rough Python step budget per second, and what $n ≤ 10⁵$ implies?', back: 'About 10⁷ simple steps. With $n$ up to 10⁵, aim for $O(n)$ or $O(n log n)$.' },
    { id: 'fc-steps', front: 'The six problem-solving steps?', back: 'Understand, examples, brute force, optimize, code, test.' },
  ],
};
