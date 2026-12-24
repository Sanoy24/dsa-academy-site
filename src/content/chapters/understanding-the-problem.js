// Chapter · Reading and Clarifying the Problem [Essential]. Data only (schema v1).
// Restating, questions that change the algorithm and questions that do not, turning constraints
// into a target complexity (with the arithmetic), examples by hand, and statements with two
// readings that give different answers. Static diagrams only.

export default {
  schemaVersion: 1,
  id: 'understanding-the-problem',

  // A — objectives
  objectives: [
    'Restate a problem as **input, output, rules and limits** in your own words.',
    'Tell a clarifying question that can change the algorithm from one that only uses up time.',
    'Turn input limits into a target complexity, and show the arithmetic.',
    'Build a small example by hand that would expose a wrong reading.',
    'Spot ambiguous words (second, overlap, subarray, pair) and resolve them before coding.',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'how-interviews-work': 'You need the phases of a round and the time budget: this chapter is the first five minutes of it.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'A tailor who cuts the cloth first and asks about sleeve length afterwards wastes the cloth. The measuring takes five minutes and decides everything that follows.' },
    { t: 'p', text: 'Interview statements are often short on purpose. "Find the second largest number" sounds complete until the list is `[5, 5, 3]`. Is the answer 5 or 3? Both readings are reasonable, they need different code, and only one person in the room knows which is meant.' },
    { t: 'predict', prompt: 'Meetings `[1, 2]` and `[2, 3]`, in hours. How many rooms are needed?', accept: ['1', '2', 'it depends', 'depends', 'one', 'two'], placeholder: 'your answer', explain: 'It depends on whether a meeting **includes** its end time. If it does not (half-open), one room is enough. If it does (closed), the two share the instant 2 and need two rooms. The statement must say, or you must ask.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'restate', title: 'Restate: input, output, rules, limits', label: 'essential',
      blocks: [
        { t: 'p', text: 'To **restate** a problem is to say it back in your own words, precisely enough that someone could write tests from your sentence. Use four slots.' },
        { t: 'table', head: ['Slot', 'Ask yourself', 'For "find the second largest"'], rows: [
          ['**Input**', 'types, shape, order', 'a list of integers, any order'],
          ['**Output**', 'value, index, count, list, yes/no? which one if several?', 'one value'],
          ['**Rules**', 'what counts; ties; reuse of an element', 'largest value **strictly below** the maximum'],
          ['**Limits**', 'sizes, value ranges, empty and missing cases', 'up to 10⁵ numbers; return `None` if none exists'],
        ] },
        { t: 'p', text: 'Said aloud: "Given up to a hundred thousand integers in any order, I return the largest value strictly smaller than the maximum, or `None` if all values are equal. Is that right?" The final question matters: a restatement is a **proposal**, and you want a yes before you build on it.' },
        { t: 'p', text: 'Do not repeat the statement word for word. Changing the words is what exposes the gap: you cannot say "strictly smaller" without having decided it.' },
      ],
    },
    {
      id: 'questions', title: 'Which questions are worth asking', label: 'essential',
      blocks: [
        { t: 'p', text: 'A question is worth asking when **two possible answers would lead you to write different code**. Test it silently: "if yes, I would …; if no, I would …". If both end the same way, skip it or state an assumption in passing.' },
        { t: 'table', head: ['Question', 'If yes', 'If no'], rows: [
          ['Is the list sorted?', 'binary search or two pointers', 'sort first, or hash'],
          ['Can values be negative?', 'sliding window on sums fails', 'sliding window works'],
          ['Can values repeat?', 'skip duplicates, count them', 'simpler comparisons'],
          ['Is the graph directed?', 'cycle test needs three states', 'parent check or union-find'],
          ['Many queries on fixed data?', 'preprocess, then answer fast', 'one pass is enough'],
          ['May I modify the input?', 'in-place, $O(1)$ extra space', 'copy, $O(n)$ extra'],
          ['Are all characters lowercase a–z?', '26 counters', 'a dict'],
        ] },
        { t: 'h', text: 'Questions that waste time' },
        { t: 'list', items: [
          '"Should I use a for loop or a while loop?" Your decision.',
          '"Can the input be `None`?" when the statement says it is a list of length at least 1.',
          '"What if the numbers do not fit in memory?" for 1,000 numbers.',
          'Ten edge cases in a row before showing that you understood the main case.',
          '"Is this a dynamic programming problem?" The interviewer is there to learn whether you can tell.',
        ] },
        { t: 'h', text: 'An order that works' },
        { t: 'list', ordered: true, items: [
          '**Shape:** what is the input and what exactly is returned?',
          '**Meaning:** define the fuzzy words.',
          '**Size:** how large can it be, and how large can the values be?',
          '**Degenerate cases:** empty, one element, no answer, several answers.',
        ] },
        { t: 'p', text: 'Two or three questions are usually enough. When an answer is "your choice", choose, say what you chose, and move on: "I will return the leftmost one."' },
        { t: 'callout', tone: 'note', title: 'Online assessments', blocks: [
          { t: 'p', text: 'Nobody can answer you, so the statement’s **examples and limits** are your interviewer. Recompute each example by hand. If your reading gives a different result, your reading is wrong.' },
        ] },
      ],
    },
    {
      id: 'constraints', title: 'From limits to a target complexity', label: 'essential',
      blocks: [
        { t: 'p', text: 'The input limit $n$ tells you how much work a solution may do. The method: pick a candidate complexity, **put the largest $n$ into it**, and compare the number of steps with what fits in the time allowed.' },
        { t: 'p', text: 'This course uses a working figure of about $10⁷$ simple Python steps per second ([time complexity](#time-complexity)). On the machine used to write this chapter, an inner loop doing a single comparison ran about $2 · 10⁷$ times per second, and one doing a dict lookup and some arithmetic about $6 · 10⁶$; compiled languages are far faster. So treat $10⁷$ as a safe planning figure, not a law.' },
        { t: 'table', head: ['Largest $n$', 'Affordable', 'The arithmetic', 'Typical tools'], rows: [
          ['10', '$O(n!)$', '10! ≈ 3.6 · 10⁶', 'all orderings'],
          ['20', '$O(2ⁿ · n)$', '2²⁰ · 20 ≈ 2 · 10⁷', 'subsets, bitmask DP'],
          ['40', '$O(2^(n/2))$', '2²⁰ ≈ 10⁶ per half', 'meet in the middle'],
          ['500', '$O(n³)$', '500³ / 6 ≈ 2 · 10⁷ triples', 'all triples, interval DP'],
          ['5,000', '$O(n²)$', '5,000² / 2 ≈ 1.25 · 10⁷ pairs', 'all pairs, 2D DP'],
          ['10⁵ – 10⁶', '$O(n log n)$', '10⁶ · 20 = 2 · 10⁷', 'sort, heap, binary search'],
          ['10⁷', '$O(n)$', '10⁷ steps', 'one pass, little per item'],
          ['10¹²', '$O(√n)$', '√(10¹²) = 10⁶', 'trial division'],
          ['10¹⁸', '$O(log n)$', 'log₂ 10¹⁸ ≈ 60', 'binary search, fast power'],
        ], caption: 'Read a row as "if n can be this large, this is about the slowest that fits". Smaller n also allows everything below.' },
        { t: 'p', text: '**Read the table in the other direction too.** A tiny limit is a signal: $n ≤ 20$ suggests that the intended solution is exponential, and that hunting for a polynomial one may be a mistake.' },
        { t: 'callout', tone: 'counterexample', title: 'n is not the only limit', blocks: [
          { t: 'p', text: 'Subset sum with $n = 1000$ looks hopeless for $2ⁿ$. But if each value is at most 100, the sum is at most $10⁵$, and a table over (item, sum) has $10⁸$ cells, which bit operations on a Python integer handle quickly. Conversely, $n = 100$ with a target up to $10¹⁵$ rules that table out. Always ask for the **value range** as well as the count.' },
        ] },
        { t: 'p', text: 'Also count the **output**. "List all subsets" of 20 items must produce about $10⁶$ lists, so no cleverness makes it polynomial. "Count the subsets" might be.' },
      ],
    },
    {
      id: 'examples', title: 'Examples by hand', label: 'essential',
      blocks: [
        { t: 'p', text: 'An example does three jobs: it checks your reading, it shows you how **you** solve the problem, and it becomes a test. A good one is small enough to do by hand (5–8 items) and awkward enough to separate readings.' },
        { t: 'list', items: [
          '**Put in a tie or a duplicate.** `[5, 3, 5]` separates two readings of "second largest"; `[1, 2, 3]` does not.',
          '**Put the boundary on the boundary.** For "within 60 seconds" use exactly 60.',
          '**Make the obvious greedy fail.** For making 6 from coins, try [1, 3, 4] ([why](#greedy)).',
          '**Include a case with no answer.**',
        ] },
        { t: 'figure', diagram: { kind: 'array', values: [5, 3, 5], highlight: [0, 2] }, caption: 'One example that decides a question: second largest distinct value (3) or second element in sorted order (5)?' },
        { t: 'p', text: 'While solving it by hand, notice your own steps. If you kept "the best so far" in your head, you need a variable. If you looked back for a partner, you need a set or a dict. If you had to restart from every position, you have just seen the brute force.' },
      ],
    },
    {
      id: 'ambiguity', title: 'Words that hide two problems', label: 'essential',
      blocks: [
        { t: 'table', head: ['Word', 'Reading A', 'Reading B', 'An input where they differ'], rows: [
          ['second largest', 'distinct values', 'positions', '[5, 5, 3] → 3 or 5'],
          ['overlap', 'ends included', 'ends excluded', '[1, 2], [2, 3] → yes or no'],
          ['longest increasing …', 'subarray (contiguous)', 'subsequence', '[1, 3, 2, 4] → 2 or 3'],
          ['two numbers adding to t', 'two different positions', 'may reuse one', '[3], t = 6 → no or yes'],
          ['count the pairs', 'by index', 'by value', '[1, 1, 1] → 3 or 1'],
          ['word', 'split on single spaces', 'runs of non-spaces', '"a  b" → 3 pieces or 2'],
          ['shortest path', 'fewest edges', 'least total weight', 'weights 5 direct, 1 + 1 round'],
        ] },
        { t: 'p', text: '**Terms.** A **subarray** (or substring) is a contiguous run. A **subsequence** keeps the order but may skip items. A **subset** ignores order.' },
        { t: 'p', text: 'These are not small differences in code. Longest increasing subarray is one pass; longest increasing subsequence is a different algorithm ([1D DP](#dp-1d), or binary search on tails).' },
      ],
    },
    {
      id: 'dialogue', title: 'Two minutes of clarifying, worked', label: 'essential',
      blocks: [
        { t: 'p', text: 'Statement: *"Given a list of numbers and k, find the smallest stretch that adds up to k."* **I** is the interviewer, **C** the candidate.' },
        { t: 'p', text: '**C:** By stretch, do you mean consecutive elements? — **I:** Yes.' },
        { t: 'p', text: '**C:** "Adds up to k": exactly k, or at least k? — **I:** At least.' },
        { t: 'p', text: '**C:** Can numbers be negative? — **I:** Why does it matter? — **C:** If all are positive, extending a stretch only increases its sum, so I can slide two ends forward. With negatives that is false, and I need something else. — **I:** They can be negative.' },
        { t: 'p', text: '**C:** How long is the list? — **I:** Up to 10⁵. — **C:** Then $O(n²)$, about $5 · 10⁹$ stretches, is out; I need $O(n log n)$ or better. I return the length, or −1 if no stretch reaches k. For `[2, −1, 2]` with `k = 3` the answer is 3.' },
        { t: 'callout', tone: 'tip', title: 'Each question moved the algorithm', blocks: [
          { t: 'p', text: '"Consecutive" chose subarray over subset. "At least" rules out the exact-sum hash map. "Negative" rules out the sliding window. The length rules out brute force. The method for it is in [Monotonic Queue](#monotonic-queue).' },
        ] },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { diagram: { kind: 'grid', cells: [['IN', 'list'], ['OUT', 'value'], ['RULE', 'ties?'], ['LIMIT', '10⁵']] }, caption: 'The four slots of a restatement. An empty slot is a question to ask.' },
    { diagram: { kind: 'array', values: [2, -1, 2], highlight: [0, 1, 2] }, caption: 'With negative numbers a stretch can dip and recover: only the whole list reaches 3.' },
  ],

  // F — code
  code: [
    {
      id: 'two-readings', title: 'One sentence, two programs',
      code: `def second_largest_value(nums):
    """Largest value strictly below the maximum, or None."""
    top = second = None
    for x in nums:
        if top is None or x > top:
            top, second = x, top
        elif x != top and (second is None or x > second):
            second = x
    return second

def second_largest_position(nums):
    """What sits second when the list is sorted from high to low, or None."""
    return sorted(nums, reverse=True)[1] if len(nums) > 1 else None

print(second_largest_value([5, 5, 3]))     # 3
print(second_largest_position([5, 5, 3]))  # 5`,
      walkthrough: [
        { lines: [3, 3], text: '`None` means "not seen yet", so negative numbers need no special starting value.' },
        { lines: [5, 6], text: 'A new maximum pushes the old one down to second place.' },
        { lines: [7, 8], text: '`x != top` is the whole difference between the two readings: a repeat of the maximum is ignored.' },
        { lines: [11, 13], text: 'The positional reading keeps duplicates. It is shorter, and it answers another question.' },
      ],
    },
    {
      id: 'rooms', title: 'Do meetings include their end?',
      code: `def rooms(meetings, end_included):
    events = []
    for start, end in meetings:
        events.append((start, 0, 1))                       # arrive
        events.append((end, 1 if end_included else -1, -1))  # leave
    busy = best = 0
    for _, _, change in sorted(events):
        busy += change
        best = max(best, busy)
    return best

print(rooms([(1, 2), (2, 3)], end_included=False))  # 1
print(rooms([(1, 2), (2, 3)], end_included=True))   # 2`,
      walkthrough: [
        { lines: [4, 5], text: 'At equal times the middle field decides the order. Leaving sorts **before** arriving (−1 < 0) when ends are excluded, and **after** (1 > 0) when they are included.' },
        { lines: [6, 10], text: 'Walk through time and record the largest number of meetings in progress.' },
      ],
    },
    {
      id: 'estimate', title: 'Check a plan against the limit',
      code: `from math import factorial, isqrt, log2

COSTS = {
    "log n": lambda n: log2(n),
    "sqrt n": lambda n: isqrt(n),
    "n": lambda n: n,
    "n log n": lambda n: n * log2(n),
    "n^2": lambda n: n * n,
    "n^3": lambda n: n ** 3,
    "2^n": lambda n: 2 ** n,
    "n!": lambda n: factorial(n),
}

def fits(n, cost, budget=10**8):
    return COSTS[cost](n) <= budget

print(fits(5000, "n^2"))        # True
print(fits(100_000, "n^2"))     # False
print(fits(100_000, "n log n")) # True`,
      walkthrough: [
        { lines: [3, 12], text: 'Each complexity as a function of $n$, constants ignored.' },
        { lines: [14, 15], text: 'A budget of $10⁸$ is ten seconds of the planning figure: a rough upper line. The point is the order of magnitude, not the exact value.' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'second largest value', worst: '$O(n)$', space: '$O(1)$', why: 'One pass, two variables. Sorting first would cost $O(n log n)$ for no gain.' },
      { operation: 'second by position (sorted)', worst: '$O(n log n)$', space: '$O(n)$', why: '`sorted` builds and orders a copy.' },
      { operation: 'rooms needed', worst: '$O(n log n)$', space: '$O(n)$', why: 'Two events per meeting, sorted once, then one pass.' },
    ],
    notes: [{ t: 'p', text: 'Here $n$ is the number of values or meetings.' }],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Choosing a target from the limits', level: 'beginner',
      problem: [{ t: 'p', text: '"Count the pairs with difference k." The list has up to $2 · 10⁵$ integers. What must the solution cost?' }],
      steps: [
        { text: 'Try $O(n²)$: $(2 · 10⁵)² / 2 = 2 · 10¹⁰$ pairs. At $10⁷$ per second that is over half an hour. Out.' },
        { text: 'Try $O(n log n)$: $2 · 10⁵ · 18 ≈ 3.6 · 10⁶$. Fits easily. So does $O(n)$.' },
        { text: 'So: sort plus two pointers, or a `Counter`. Now ask: pairs by index or by value? Can k be 0 or negative? Those decide the details.' },
      ],
      takeaway: 'Estimate before designing: it removes whole families of ideas in ten seconds.',
    },
    {
      title: 'An example that separates two readings', level: 'easy',
      problem: [{ t: 'p', text: '"Return the number of unique pairs that sum to 4." Is `[2, 2, 2, 2]` one pair or six?' }],
      steps: [
        { text: 'By index: choose 2 of 4 positions, $4 · 3 / 2 = 6$.' },
        { text: 'By value: only the pair (2, 2) exists, so 1.' },
        { text: 'By index, disjoint pairs (each element used once): 2. "Unique" could even mean this.' },
        { text: 'Show the input, give the candidate answers and ask which is wanted.', state: { kind: 'array', values: [2, 2, 2, 2] } },
      ],
      takeaway: 'Offer concrete answers to choose from. It is faster than asking "what do you mean by unique?".',
    },
    {
      title: 'When a limit reveals the intended method', level: 'medium',
      problem: [{ t: 'p', text: '"Split these numbers into two groups with sums as close as possible." $n ≤ 30$, values up to $10⁹$.' }],
      steps: [
        { text: 'Table over sums: the total can reach $3 · 10¹⁰$. Far too many cells.' },
        { text: 'All subsets: $2³⁰ ≈ 10⁹$. Too slow in Python.' },
        { text: 'Two halves of 15: $2¹⁵ = 32,768$ sums each, sort one and binary search: about $5 · 10⁵$ steps. That is [meet in the middle](#meet-in-the-middle).' },
      ],
      takeaway: 'An odd limit such as 30 or 40 is rarely accidental.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Assuming the friendly version', blocks: [
      { t: 'p', text: 'Sorted, positive, distinct, non-empty: each assumption makes the problem easier, and each may be false. State any you rely on.' },
    ] },
    { kind: 'misconception', title: '"More questions look more careful"', blocks: [
      { t: 'p', text: 'A question is scored by what it can change. A long list of irrelevant ones spends the time budget and suggests you cannot tell what matters.' },
    ] },
    { kind: 'mistake', title: 'Ignoring what to return when there is no answer', blocks: [
      { t: 'p', text: '−1, `None`, 0, an empty list and an exception are all common, and hidden tests expect exactly one of them. Note that 0 and −1 can be legal answers, so they cannot also mean "none".' },
    ] },
    { kind: 'edge-case', title: 'Value ranges bite even in Python', blocks: [
      { t: 'p', text: 'Python integers do not overflow, but a statement may require clamping to 32 bits, and converting an enormous digit string with `int` is slow and, by default, refused above 4,300 digits.' },
    ] },
    { kind: 'interview-pitfall', title: 'Solving the problem you remember', blocks: [
      { t: 'p', text: 'A familiar title can carry a changed rule: "at least k" for "exactly k", values that may be negative. Restate from **this** statement, not from memory.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'sliding-window', note: 'Ask about negative values before promising a window.' },
    { pattern: 'prefix-sum', note: 'Exact sums and sums with negatives lead here.' },
    { pattern: 'intervals', note: 'Always settle whether touching intervals overlap.' },
    { pattern: 'monotonic-queue', note: 'The tool for the shortest subarray with a large enough sum.' },
    { pattern: 'dp-bitmask', note: 'A limit near 20 points to sets as state.' },
    { pattern: 'binary-search-answer', note: 'A limit like $10⁹$ on the position of an answer suggests counting and searching instead of listing.' },
  ],

  // K — problems
  problems: [
    {
      id: 'understanding-the-problem/dense-rank', title: 'Ranks with ties', level: 'beginner', patterns: ['sorting', 'hash-counting'],
      statement: [{ t: 'p', text: 'Give each score its rank: the largest score has rank 1, equal scores share a rank, and the next lower score gets the **next** rank with no gap (a **dense** rank). Return the ranks in the original order. Before solving, say what `[50, 30, 50, 20]` gives under this rule, and under the sports rule where two winners are followed by rank 3.' }],
      examples: [{ input: 'scores = [50, 30, 50, 20]', output: '[1, 2, 1, 3]', explanation: 'The sports rule ("competition ranking") would give [1, 3, 1, 4].' }],
      constraints: ['$0 ≤ len(scores) ≤ 10⁵$', 'Integers.'],
      hints: [
        'The dense rank of `x` depends on how many **distinct** scores are larger.',
        'Every copy of a score has the same answer, so compute it once.',
        'Sort the distinct scores from high to low and number them.',
      ],
      bruteForce: {
        idea: 'For each score, collect the distinct larger ones.',
        code: `def dense_ranks(scores):
    return [1 + len({y for y in scores if y > x}) for x in scores]`,
        time: '$O(n²)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Number the distinct scores once, then look up.',
        code: `def dense_ranks(scores):
    ordered = sorted(set(scores), reverse=True)
    rank = {x: i for i, x in enumerate(ordered, 1)}
    return [rank[x] for x in scores]`,
        time: '$O(n log n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'In `ordered`, the scores before `x` are exactly the distinct scores larger than `x`. With numbering from 1, the number of `x` is therefore one more than their count, which is the definition of the dense rank. For the sports rule, sort **without** removing duplicates and give each value the number of its first copy: one word in the statement, one `set` in the code.' },
      ],
      tests: [
        { input: 'dense_ranks([50, 30, 50, 20])', expected: '[1, 2, 1, 3]' },
        { input: 'dense_ranks([])', expected: '[]' },
        { input: 'dense_ranks([7, 7])', expected: '[1, 1]' },
        { input: 'dense_ranks([-1, 0, 5])', expected: '[3, 2, 1]' },
      ],
    },
    {
      id: 'understanding-the-problem/count-words', title: 'How many words?', level: 'easy', patterns: ['two-pointers'],
      statement: [{ t: 'p', text: 'A **word** is a longest run of characters that are not spaces. Return how many words `s` contains. Before solving, decide what `"  a  b "` gives under this rule and under "the pieces between single spaces".' }],
      examples: [
        { input: 's = "  a  b "', output: '2', explanation: 'Cutting at every single space would give six pieces, four of them empty.' },
        { input: 's = "   "', output: '0' },
      ],
      constraints: ['$0 ≤ len(s) ≤ 10⁵$', 'Only the character `" "` counts as a space.'],
      hints: [
        'Counting spaces fails. On which input?',
        'Each word has exactly one first character.',
        'A character starts a word if it is not a space and there is no character, or a space, before it.',
      ],
      bruteForce: {
        idea: 'Cut at every space and count the non-empty pieces.',
        code: `def count_words(s):
    return sum(1 for piece in s.split(" ") if piece)`,
        time: '$O(n)$', space: '$O(n)$ for the pieces',
      },
      optimized: {
        idea: 'Count the characters that start a word.',
        code: `def count_words(s):
    words = 0
    previous = " "                      # pretend a space comes first
    for c in s:
        if c != " " and previous == " ":
            words += 1
        previous = c
    return words`,
        time: '$O(n)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Words and first characters match one to one: a run of non-spaces has one first character, and that is the only one in the run with a space, or nothing, before it. The imaginary space in front removes the special case for index 0. Both versions are linear, so the gain is memory: the second also works on text read one character at a time.' },
      ],
      tests: [
        { input: 'count_words("  a  b ")', expected: '2' },
        { input: 'count_words("   ")', expected: '0' },
        { input: 'count_words("")', expected: '0' },
        { input: 'count_words("one")', expected: '1' },
        { input: 'count_words("to be or not")', expected: '4' },
      ],
    },
    {
      id: 'understanding-the-problem/nth-digit', title: 'The n-th digit of 123456789101112…', level: 'medium', patterns: ['math'],
      statement: [
        { t: 'p', text: 'Write the positive integers one after another: 1234567891011121314… Return the digit at position `n`, counting positions from 1.' },
        { t: 'p', text: '**Before coding,** settle two points: is it the $n$-th **digit** or the $n$-th **number**, and can you afford to build the string for the largest `n`?' },
      ],
      examples: [
        { input: 'n = 3', output: '3' },
        { input: 'n = 11', output: '0', explanation: 'Positions 10 and 11 are the 1 and the 0 of the number 10.' },
      ],
      constraints: ['$1 ≤ n ≤ 2³¹ − 1$'],
      hints: [
        'Two billion digits are too many to write down. Can you skip whole groups?',
        'There are 9 one-digit numbers, 90 two-digit numbers, 900 three-digit numbers, and so on.',
        'Subtract whole groups until `n` falls inside one. Then division gives the number and the remainder gives the digit in it.',
      ],
      bruteForce: {
        idea: 'Walk the numbers, subtracting the length of each.',
        code: `def nth_digit(n):
    number = 1
    while n > len(str(number)):
        n -= len(str(number))
        number += 1
    return int(str(number)[n - 1])`,
        time: '$O(n / log n)$ numbers visited, hundreds of millions at the limit', space: '$O(log n)$',
      },
      optimized: {
        idea: 'Skip all numbers of equal length at once.',
        code: `def nth_digit(n):
    length, first = 1, 1                 # numbers of this length start at first
    while n > length * 9 * first:
        n -= length * 9 * first
        length += 1
        first *= 10
    number = first + (n - 1) // length
    return int(str(number)[(n - 1) % length])`,
        time: '$O(log n)$', space: '$O(log n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'There are `9 * first` numbers with `length` digits, and together they fill `length * 9 * first` positions. **Invariant:** the digit wanted is the `n`-th one in the text that starts at the number `first`. Skipping a whole group keeps this true. When the loop ends, the position lies inside the current group, where every number takes exactly `length` positions. With the zero-based offset `n − 1`, the quotient counts the complete numbers before ours and the remainder is the index inside it.' },
        { t: 'p', text: 'Each round makes the group more than ten times larger, so there are about $log₁₀ n$ rounds, nine at the limit. The usual mistake is to divide `n` instead of `n − 1`: it fails when the digit is the last one of a number, for example `n = 11`.' },
      ],
      tests: [
        { input: 'nth_digit(3)', expected: '3' },
        { input: 'nth_digit(9)', expected: '9' },
        { input: 'nth_digit(10)', expected: '1' },
        { input: 'nth_digit(11)', expected: '0' },
        { input: 'nth_digit(189)', expected: '9' },
        { input: 'nth_digit(190)', expected: '1' },
        { input: 'nth_digit(100000)', expected: '2' },
      ],
    },
    {
      id: 'understanding-the-problem/min-patches', title: 'Fewest numbers to add', level: 'hard', patterns: ['greedy', 'math'],
      statement: [
        { t: 'p', text: '`nums` is a sorted list of positive integers. Add as few positive integers as possible so that **every** value from 1 to `n` is the sum of some of the numbers, each number being used at most once per sum. Return how many you must add.' },
        { t: 'p', text: '**Before coding,** answer from the statement: may one number be used twice in a sum? May you add a value that is already present? What does the limit on `n` rule out?' },
      ],
      examples: [
        { input: 'nums = [1, 3], n = 6', output: '1', explanation: 'Sums so far: 1, 3, 4. Adding 2 gives every value from 1 to 6.' },
        { input: 'nums = [1, 5, 10], n = 20', output: '2', explanation: 'Add 2 and 4.' },
      ],
      constraints: ['$0 ≤ len(nums) ≤ 1000$', '$1 ≤ nums[i] ≤ 10⁴$', '$1 ≤ n ≤ 2³¹ − 1$'],
      hints: [
        'A table of reachable sums has $n$ cells: two billion. What shorter description of the reachable sums would do?',
        'Suppose every value from 0 to `reach − 1` can be made. What does a number `x ≤ reach` add?',
        'If the next number is larger than `reach`, then `reach` itself cannot be made without an addition. Which addition helps most?',
      ],
      bruteForce: {
        idea: 'Try 0 additions, then 1, then 2, …, with every choice of values.',
        code: `from itertools import combinations_with_replacement, count

def min_patches(nums, n):
    def covers(values):
        sums = {0}
        for v in values:
            sums |= {s + v for s in sums}
        return all(x in sums for x in range(1, n + 1))

    for size in count():
        for extra in combinations_with_replacement(range(1, n + 1), size):
            if covers(nums + list(extra)):
                return size`,
        time: 'exponential in the number of additions', space: 'exponential in the worst case',
      },
      optimized: {
        idea: 'Keep one number: the first value that cannot be made yet.',
        code: `def min_patches(nums, n):
    reach, i, added = 1, 0, 0            # every value in 0 .. reach-1 can be made
    while reach <= n:
        if i < len(nums) and nums[i] <= reach:
            reach += nums[i]
            i += 1
        else:
            added += 1                   # add the number reach itself
            reach *= 2
    return added`,
        time: '$O(len(nums) + log n)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Invariant:** with the numbers used so far, every value in $0 … reach − 1$ can be made. A new number $x ≤ reach$ adds the values $x … x + reach − 1$, which join the old range without a hole, so everything below $reach + x$ can be made.' },
        { t: 'p', text: '**An addition is forced.** If every remaining given number is larger than `reach`, none of them can take part in the sum `reach`, and the numbers used so far do not produce it. So some number of size at most `reach` must be added.' },
        { t: 'p', text: '**Adding `reach` itself is best.** Any added $x ≤ reach$ extends the range to $reach + x$, which is largest for $x = reach$. A larger range is never worse: every number usable with the smaller range is usable with the larger one, and the ranges stay in that order after each step. So no plan gets past `n` with fewer additions. Each addition doubles `reach`, hence at most about 31 of them.' },
      ],
      tests: [
        { input: 'min_patches([1, 3], 6)', expected: '1' },
        { input: 'min_patches([1, 5, 10], 20)', expected: '2' },
        { input: 'min_patches([1, 2, 2], 5)', expected: '0' },
        { input: 'min_patches([], 7)', expected: '3' },
        { input: 'min_patches([2], 1)', expected: '1' },
      ],
    },
    {
      id: 'understanding-the-problem/nth-magical', title: 'The n-th number divisible by a or b', level: 'interview', patterns: ['binary-search-answer', 'math'],
      statement: [{ t: 'p', text: 'A positive integer is **magical** if it is divisible by `a` or by `b`. Return the `n`-th smallest one, modulo $10⁹ + 7$. Before coding, settle two points: is a number divisible by both counted once, and what do the limits forbid?' }],
      examples: [
        { input: 'n = 4, a = 2, b = 3', output: '6', explanation: 'Magical numbers: 2, 3, 4, 6. Six is counted once.' },
        { input: 'n = 3, a = 6, b = 4', output: '8' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁹$', '$2 ≤ a, b ≤ 4 · 10⁴$'],
      hints: [
        'Listing magical numbers one at a time takes at least $n$ steps: up to $10⁹$.',
        'Flip the question: how many magical numbers are at most $x$?',
        '$x // a + x // b − x // lcm(a, b)$ counts them, and it never decreases as $x$ grows. Binary search for the first $x$ with count $≥ n$.',
      ],
      bruteForce: {
        idea: 'Walk the integers and count.',
        code: `def nth_magical(n, a, b):
    x = 0
    while n:
        x += 1
        if x % a == 0 or x % b == 0:
            n -= 1
    return x % (10**9 + 7)`,
        time: '$O(n · min(a, b))$', space: '$O(1)$',
      },
      optimized: {
        idea: 'Binary search on the value, counting multiples by formula.',
        code: `from math import lcm

def nth_magical(n, a, b):
    both = lcm(a, b)
    lo, hi = 1, n * min(a, b)
    while lo < hi:
        mid = (lo + hi) // 2
        if mid // a + mid // b - mid // both >= n:
            hi = mid
        else:
            lo = mid + 1
    return lo % (10**9 + 7)`,
        time: '$O(log(n · min(a, b)))$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Let $count(x)$ be the magical numbers up to $x$. Multiples of both are multiples of the least common multiple and were counted twice, hence the subtraction. $count$ never decreases and grows by at most 1 per integer, so the smallest $x$ with $count(x) ≥ n$ has $count(x) = n$ and is itself magical: the $n$-th. The multiples of the smaller divisor alone give $n$ magical numbers by $n · min(a, b)$, so the answer lies in the search range. Apply the modulus only to the final value, never to $x$ during the search.' },
      ],
      tests: [
        { input: 'nth_magical(4, 2, 3)', expected: '6' },
        { input: 'nth_magical(3, 6, 4)', expected: '8' },
        { input: 'nth_magical(1, 40000, 39999)', expected: '39999' },
        { input: 'nth_magical(5, 2, 4)', expected: '10' },
        { input: 'nth_magical(100000, 7, 7)', expected: '700000' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'mcq', id: 'kc-worth', prompt: [{ t: 'p', text: 'You are asked to find two numbers with a given sum. Which question can change your algorithm most?' }], options: [
        { text: 'Is the array sorted?', correct: true, why: 'Yes allows two pointers with $O(1)$ extra space; no suggests a hash map or sorting.' },
        { text: 'Should I name the function `two_sum`?', correct: false, why: 'No effect on behaviour.' },
        { text: 'Are the numbers written in decimal?', correct: false, why: 'They are integers; the notation is irrelevant.' },
        { text: 'May I use a for loop?', correct: false, why: 'That is your own decision.' },
      ] },
      { type: 'short', id: 'kc-subseq', prompt: [{ t: 'p', text: 'In `[1, 3, 2, 4]`, how long is the longest strictly increasing **subsequence**?' }], accept: ['3', 'three'], why: '1, 3, 4 or 1, 2, 4. The longest increasing **subarray** has length 2.' },
      { type: 'mcq', id: 'kc-limit', prompt: [{ t: 'p', text: '$n ≤ 18$. What does the limit suggest?' }], options: [
        { text: 'An exponential method over subsets is expected to be fast enough.', correct: true, why: '$2¹⁸ · 18 ≈ 4.7 · 10⁶$.' },
        { text: 'The answer must be $O(log n)$.', correct: false, why: 'Small limits allow slow methods; they do not demand fast ones.' },
        { text: 'Sorting is impossible.', correct: false, why: 'Sorting 18 items is trivial.' },
        { text: 'All $18!$ orderings can be tried comfortably.', correct: false, why: '$18! ≈ 6.4 · 10¹⁵$.' },
      ] },
    ],
    mcqs: [
      { type: 'mcq', id: 'mcq-million', prompt: [{ t: 'p', text: 'Up to $10⁶$ numbers, Python, a few seconds. Which plan is the slowest that still fits?' }], options: [
        { text: '$O(n log n)$', correct: true, why: 'About $2 · 10⁷$ steps.' },
        { text: '$O(n²)$', correct: false, why: '$10¹²$ steps: about a day.' },
        { text: '$O(n √n)$', correct: false, why: '$10⁹$ steps: minutes.' },
        { text: '$O(2ⁿ)$', correct: false, why: 'Astronomically large.' },
      ] },
      { type: 'mcq', id: 'mcq-restate', prompt: [{ t: 'p', text: 'Which restatement is most useful?' }], options: [
        { text: '"I return the length of the longest run of consecutive items with no repeated value; 0 for empty input."', correct: true, why: 'Output, rule, contiguity and the empty case are all fixed.' },
        { text: '"So I need to find the longest substring thing."', correct: false, why: 'Nothing is pinned down.' },
        { text: '"I will use a sliding window."', correct: false, why: 'That is a method, not a restatement.' },
        { text: '"It is $O(n)$."', correct: false, why: 'A complexity claim says nothing about what is computed.' },
      ] },
      { type: 'mcq', id: 'mcq-values', prompt: [{ t: 'p', text: 'Subset sum: $n = 100$, each value up to $10¹⁵$. Why is the usual (item, sum) table ruled out?' }], options: [
        { text: 'The number of possible sums is far too large.', correct: true, why: 'Sums reach $10¹⁷$, and only small ranges can be tabulated.' },
        { text: '100 items are too many for any table.', correct: false, why: 'With small values the table is easy.' },
        { text: 'Python cannot add such numbers.', correct: false, why: 'Its integers are unbounded.' },
        { text: 'Subset sum cannot use a table.', correct: false, why: 'It can, when the values are small.' },
      ] },
      { type: 'truefalse', id: 'tf-output', prompt: [{ t: 'p', text: '"Print every permutation" of $n$ items can be solved in polynomial time with a good enough idea.' }], answer: false, why: 'The output itself has $n!$ entries.' },
      { type: 'complexity', id: 'cx-atoi', prompt: [{ t: 'p', text: 'Cost of reading a $d$-digit string digit by digit into a Python integer **without** any clamp, as $d$ grows?' }], options: [
        { text: '$O(d²)$', correct: true, why: 'Each multiplication by 10 touches every part of the growing number.' },
        { text: '$O(d)$', correct: false, why: 'That holds only while the number fits a fixed size, as with the clamp.' },
        { text: '$O(1)$', correct: false, why: 'Every digit must be read.' },
        { text: '$O(2^d)$', correct: false, why: 'Nothing doubles per digit.' },
      ] },
    ],
    conceptual: [
      { id: 'con-questions', question: 'You are asked to "merge the intervals". List the questions you would ask and say how each answer changes the code.',
        modelAnswer: [{ t: 'p', text: 'Do touching intervals merge (`<=` versus `<` in the test)? Is the input sorted (skip the sort)? Can an interval be empty or reversed (validate or drop)? May the input be modified, and what order should the output have (copy; sort the result)? How many intervals (rules out comparing all pairs repeatedly).' }],
        rubric: ['Touching rule.', 'Order of input or output.', 'Each tied to code.'] },
      { id: 'con-estimate', question: 'Show how you decide whether $O(n²)$ is acceptable for $n = 20,000$ in Python.',
        modelAnswer: [{ t: 'p', text: 'Distinct pairs: $20,000² / 2 = 2 · 10⁸$. At the planning figure of $10⁷$ per second that is about 20 seconds, so too slow for a typical limit of a few seconds; with very cheap inner work or a vectorised or compiled inner step it might pass. Say the number and ask about the time limit.' }],
        rubric: ['Computes the number of steps.', 'Converts to time.', 'Admits it is an estimate.'] },
      { id: 'con-example', question: 'Why is `[1, 2, 3]` a poor example for "remove duplicates from a list", and what would be better?',
        modelAnswer: [{ t: 'p', text: 'It has no duplicates, so every reading gives the same output. `[3, 1, 3, 2, 1]` shows whether the first occurrence is kept, whether order is preserved (`[3, 1, 2]`) or sorted output is wanted (`[1, 2, 3]`), and whether repeats that are not adjacent count.' }],
        rubric: ['Says the example cannot separate readings.', 'Proposes duplicates that are not adjacent and not sorted.'] },
    ],
    codingExercises: [
      { id: 'ex-pairs', prompt: [{ t: 'p', text: 'Implement both readings of "count the pairs summing to `t`": `pairs_by_index(nums, t)` counts index pairs $i < j$; `pairs_by_value(nums, t)` counts distinct value pairs.' }],
        starterCode: `def pairs_by_index(nums, t):
    pass

def pairs_by_value(nums, t):
    pass`,
        solution: `from collections import Counter

def pairs_by_index(nums, t):
    seen, total = Counter(), 0
    for x in nums:
        total += seen[t - x]
        seen[x] += 1
    return total

def pairs_by_value(nums, t):
    count = Counter(nums)
    return sum(1 for x in count
               if x <= t - x and t - x in count and (x != t - x or count[x] > 1))`,
        tests: [
          { input: 'pairs_by_index([2, 2, 2, 2], 4)', expected: '6' },
          { input: 'pairs_by_value([2, 2, 2, 2], 4)', expected: '1' },
          { input: 'pairs_by_value([2, 1, 3, 1, 3], 4)', expected: '1' },
          { input: 'pairs_by_value([2], 4)', expected: '0' },
          { input: 'pairs_by_index([1, 3, 1, 3], 4)', expected: '4' },
        ] },
    ],
    masteryChallenge: {
      id: 'understanding-the-problem/busiest-night', title: 'The hotel’s busiest night', level: 'interview', patterns: ['intervals', 'sorting'],
      statement: [
        { t: 'p', text: 'Each stay is `(arrive, leave)` in day numbers. The guest sleeps on nights `arrive` to `leave − 1`; a stay with `arrive == leave` uses no night. Return `(guests, night)`: the largest number of guests on one night and the **earliest** such night, or `(0, None)` if nobody stays over.' },
        { t: 'p', text: 'Before coding, write your restatement, the questions this statement already answers, one example where a departure and an arrival fall on the same day, and a target complexity.' },
      ],
      examples: [{ input: 'stays = [(1, 4), (4, 6), (5, 7)]', output: '(2, 5)', explanation: 'On day 4 one guest leaves and another arrives: still one. Night 5 has two.' }],
      constraints: ['$0 ≤ len(stays) ≤ 10⁵$', '$1 ≤ arrive ≤ leave ≤ 10⁹$'],
      hints: [
        'Looping over every night can cost $10⁹$ per stay.',
        'The number of guests changes only on arrival and departure days.',
        'Add the net change for each day, then walk the days in order.',
      ],
      bruteForce: {
        idea: 'Count every night of every stay.',
        code: `from collections import Counter

def busiest_night(stays):
    nights = Counter()
    for a, b in stays:
        for d in range(a, b):
            nights[d] += 1
    if not nights:
        return (0, None)
    peak = max(nights.values())
    return (peak, min(d for d, c in nights.items() if c == peak))`,
        time: '$O(total nights)$, up to $10¹⁴$', space: '$O(distinct nights)$',
      },
      optimized: {
        idea: 'Net change per day, processed in day order.',
        code: `from collections import Counter

def busiest_night(stays):
    change = Counter()
    for a, b in stays:
        change[a] += 1
        change[b] -= 1
    inside, best = 0, (0, None)
    for day in sorted(change):
        inside += change[day]
        if inside > best[0]:
            best = (inside, day)
    return best`,
        time: '$O(n log n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'After adding the changes of all days up to `day`, `inside` counts stays with `arrive ≤ day < leave`, which is the number of guests on night `day`. Between two consecutive event days the count is constant, so the earliest night of the maximum is an event day. The strict `>` keeps the earliest. Netting all changes of one day first handles a departure and an arrival on the same day, and a stay with `arrive == leave` cancels itself.' },
      ],
      tests: [
        { input: 'busiest_night([(1, 4), (4, 6), (5, 7)])', expected: '(2, 5)' },
        { input: 'busiest_night([])', expected: '(0, None)' },
        { input: 'busiest_night([(3, 3)])', expected: '(0, None)' },
        { input: 'busiest_night([(1, 100000), (2, 3)])', expected: '(2, 2)' },
        { input: 'busiest_night([(1, 2), (2, 3), (3, 4)])', expected: '(1, 1)' },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      '**Restate** as input, output, rules, limits, and get a yes.',
      '**Ask only what can change the code:** order, sign, duplicates, size, value range, queries, what to return when there is no answer.',
      '**Estimate:** put the largest $n$ into the cost and compare with about $10⁷$ Python steps per second.',
      '**Limits are hints:** $n ≤ 20$ subsets, ≤ 5,000 pairs, ≤ 10⁶ $n log n$, $10¹⁸$ logarithmic.',
      '**Examples** should contain a tie, a boundary and a no-answer case.',
      '**Fuzzy words:** second, overlap, subarray or subsequence, pair, word, shortest.',
    ],
    complexity: [
      { operation: 'n-th multiple of a or b', worst: '$O(log(n · min(a, b)))$', space: '$O(1)$', why: 'Binary search on the value with an $O(1)$ count.' },
      { operation: 'peak overlap by events', worst: '$O(n log n)$', space: '$O(n)$', why: 'Sorting the event days.' },
    ],
    templates: [
      { id: 'tpl-ask', title: 'The first two minutes', lang: 'text', code: `Restate:  "Given ___, I return ___, where ___."
Meaning:  "By ___ do you mean ___ or ___?"
Size:     "How long, and how large can the values be?"
No-answer:"What should I return if there is none?"
Example:  "So for ___ the answer is ___. Correct?"
Target:   "n is ___, so I want about O(___)."` },
    ],
  },

  flashcards: [
    { id: 'fc-slots', front: 'The four slots of a restatement?', back: 'Input, output, rules, limits.' },
    { id: 'fc-worth', front: 'When is a question worth asking?', back: 'When different answers lead to different code.' },
    { id: 'fc-20', front: 'n ≤ 20 suggests?', back: 'Subsets or bitmask state, about n · 2ⁿ.' },
    { id: 'fc-5000', front: 'n ≤ 5,000 suggests?', back: 'O(n²) is affordable.' },
    { id: 'fc-words', front: 'Subarray vs subsequence?', back: 'Contiguous versus order-preserving with gaps.' },
    { id: 'fc-values', front: 'Besides n, which limit matters?', back: 'The range of the values (and the size of the output).' },
  ],
};
