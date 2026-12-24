// Chapter · Explaining Your Reasoning and Complexity [Essential]. Data only (schema v1).
// Builds on brute-force-to-optimal.
// Contents: thinking aloud with scripts; stating complexity with its justification; comparing
// trade-offs; hints and disagreement; saying "I don't know"; the behavioral round with a weak and
// a strong story. Static diagrams only.

const A = (values, highlight, pointers) => ({ kind: 'array', values, ...(highlight ? { highlight } : {}), ...(pointers ? { pointers } : {}) });
const p = (text) => ({ t: 'p', text });
const h = (text) => ({ t: 'h', text });
const table = (head, rows, caption) => ({ t: 'table', head, rows, ...(caption ? { caption } : {}) });
const call = (tone, title, blocks) => ({ t: 'callout', tone, title, blocks });
const list = (items, ordered) => ({ t: 'list', items, ...(ordered ? { ordered: true } : {}) });
const no = (text, why) => ({ text, correct: false, why });
const yes = (text, why) => ({ text, correct: true, why });

export default {
  schemaVersion: 1,
  id: 'communicating',

  // A — objectives
  objectives: [
    'Narrate your thinking with short sentences that carry **decisions and reasons**, not a transcript of keystrokes.',
    'State time and space complexity **with the justification**, saying what each variable means and which case you mean.',
    'Compare two approaches by their trade-offs and recommend one for the stated constraints.',
    'Use a hint well, and disagree with an interviewer politely and with evidence.',
    'Say "I do not know" in a way that moves the conversation forward.',
    'Tell a behavioral story with a clear situation, your own actions, and a result.',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'brute-force-to-optimal': 'You need to produce a correct first solution, find its bottleneck and name what removes it; this chapter is about saying that aloud.',
  },

  // C — intro
  intro: [
    p('Imagine two mechanics who both fix your car. One disappears under it for an hour and returns with keys. The other says: "The noise comes on only when you brake, so I am checking the pads first; if they are fine, the next suspect is the disc." Both may be right. Only the second lets you follow, correct them ("it also happens when I turn") and trust the result.'),
    p('An interviewer cannot see your reasoning. What you say is the only evidence of it, and also the channel through which they can help you. Saying too little hides your skill; saying everything buries it.'),
    { t: 'predict', prompt: 'Which is the stronger way to report a cost? (a) "It is O of n." (b) "Time is O(n), because each index enters and leaves the window once; space is O(k) for the counts, where k is the number of distinct characters."', accept: ['b', '(b)', 'the second'], placeholder: 'a or b', explain: '**(b)**. It names the variables, justifies each bound and includes space. It also invites a precise follow-up instead of "why?".' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'aloud', title: 'Thinking aloud: say decisions, not keystrokes', label: 'essential',
      blocks: [
        p('Three kinds of sentences are worth saying: **what I am about to do**, **why**, and **what I just learned**. A fourth, "give me a moment", is fine: announced silence is very different from unexplained silence.'),
        table(['Phase', 'A script you can adapt', 'Avoid'], [
          ['restate', '"So I get a list of intervals and need the fewest rooms. Touching meetings can share a room?"', 'starting to code immediately'],
          ['example', '"Let me try [[0,30],[5,10],[15,20]]: two rooms."', 'an example with only one case'],
          ['first idea', '"Simplest: for each start, count overlapping meetings. That is O(n²). It is correct, so it is my fallback."', 'hiding it because it is slow'],
          ['improvement', '"The repeated work is recounting overlaps. If I sort the start and end times, I can sweep once."', '"I think I remember this one"'],
          ['before coding', '"Plan: sort both, walk with two indices, track the current count. Shall I write it?"', 'writing without agreement'],
          ['while coding', '"This branch is a meeting ending, so the count drops."', 'reading the syntax aloud'],
          ['testing', '"I will run the example, then a case where one ends exactly when another starts."', '"looks right to me"'],
        ]),
        call('interview', 'The rhythm', [
          p('A sentence or two, then work. After a block of code, one sentence about what it does. If you have been silent for half a minute, say where you are: "I am checking the boundary when the two times are equal."'),
        ]),
        p('**Invite correction.** End a plan with a real question ("does that sound reasonable?") and wait. An interviewer who sees a flaw will usually say so here, which is far cheaper than after twenty lines.'),
      ],
    },
    {
      id: 'complexity', title: 'Stating complexity with its justification', label: 'essential',
      blocks: [
        p('A complexity claim has four parts: **what the variables are**, **the bound**, **why**, and **which case** (worst, expected or amortized). Space has the same parts, and includes the recursion stack and the output if it matters.'),
        table(['Say this', 'Not this'], [
          ['"n is the length of the list. Sorting is O(n log n) and dominates the single O(n) pass."', '"It is n log n."'],
          ['"Expected O(n): each element does one dict lookup and one insert, which are O(1) on average."', '"Hash maps are O(1)."'],
          ['"O(n) amortized: each index is pushed and popped at most once, although one step can pop many."', '"The nested loop makes it O(n²)."'],
          ['"O(h) space for the recursion, h the height; O(n) in the worst case of a chain."', '"Constant space, I only use a few variables."'],
          ['"O(rows × cols): every cell is queued once and looked at from at most four neighbours."', '"BFS is linear."'],
        ]),
        list([
          '**Nested loops are not automatically quadratic:** argue about how often the inner body runs **in total** ([amortized analysis](#amortized-analysis)).',
          '**A loop around a costly call multiplies:** `x in list` or slicing inside a loop adds a factor of n.',
          '**Two inputs need two letters:** O(n + m), not O(n).',
          '**Strings:** comparing or hashing a string of length L costs O(L), so a set of n words costs O(n · L) to build.',
        ]),
        h('The check'),
        p('Ask yourself: "If the input doubles, what happens to the work?" O(n) doubles, O(n log n) slightly more than doubles, O(n²) quadruples. If your stated bound disagrees with your code’s behaviour on this test, find out why before saying it.'),
      ],
    },
    {
      id: 'tradeoffs', title: 'Comparing trade-offs and recommending', label: 'essential',
      blocks: [
        p('A **trade-off** is a gain in one quality paid for with another: time against memory, speed against simplicity, preprocessing against query speed. Present two options, say what each costs, and **recommend one for this problem’s constraints**. A list with no recommendation is not an answer.'),
        p('Sentence frame: "**A** costs X and needs Y; **B** costs less X but more Z. Given that n is up to N and we do this many queries, I would take …, unless ….'),
        table(['Question: find the k largest of n numbers', 'Time', 'Extra space', 'Choose when'], [
          ['sort and slice', 'O(n log n)', 'O(n) for the copy', 'n is small; simplest to read'],
          ['min-heap of size k', 'O(n log k)', 'O(k)', 'k much smaller than n, or a stream'],
          ['quickselect', 'expected O(n), worst O(n²)', 'O(n) as usually written', 'all data in memory, one query'],
        ]),
        p('Note the difference between the theory and what runs: the built-in sort is implemented in C, so for moderate n it can beat a Python-level algorithm with a better bound. Say "asymptotically better" when that is what you mean.'),
        call('interview', 'A complete recommendation', [
          p('"I would use the heap: the data arrives as a stream, so sorting would need all of it, and k is 10 while n is up to 10⁷. If we could not afford even k items, or k were close to n, I would think again."'),
        ]),
      ],
    },
    {
      id: 'hints', title: 'Hints, and disagreeing well', label: 'essential',
      blocks: [
        p('A hint is information, not a verdict. It costs less to use it well than to ignore it.'),
        list([
          '**Repeat it in your own words:** "You are suggesting I keep the last position of each character."',
          '**Say what it unlocks:** "Then the left edge can jump instead of stepping."',
          '**Check it on your example** before building on it.',
          '**Say thanks once** and continue. Do not apologise repeatedly.',
          'If you do not follow it: "I see the word *monotonic*, but not yet which values must stay ordered. Could you say which?"',
        ]),
        h('Disagreeing'),
        p('Interviewers are sometimes wrong, sometimes testing you, and often right in a way you have not seen. All three call for the same behaviour: **test the claim on a concrete input.**'),
        table(['Situation', 'Reply'], [
          ['"I think this fails on duplicates."', '"Let me check [2, 2] … it returns [0, 1], which I believe is right. Do you have a different expected output in mind?"'],
          ['They are right', '"You are right: on [2, 2] it uses the same index twice. The fix is to look up before inserting."'],
          ['"Use a heap here." You think sorting is better', '"A heap works in O(n log k). Since we get all n at once and need them ordered anyway, sorting at O(n log n) is shorter. If the data were streamed I would use the heap. Which would you like?"'],
        ]),
        p('State your reason once, clearly, with the example. If they still prefer their way and it is correct, take it: the interview is partly about working with others.'),
      ],
    },
    {
      id: 'dont-know', title: 'Saying "I do not know" well', label: 'essential',
      blocks: [
        p('A bluff can be tested with one question, and a failed bluff damages everything you said before it. A useful "I do not know" has three parts: **what I do know**, **the boundary**, and **how I would find out**.'),
        table(['Weak', 'Useful'], [
          ['"I don’t know how dicts work."', '"I know lookups are O(1) on average because keys are hashed to slots. I am not sure how CPython resolves collisions; I believe by probing other slots. I would check the documentation or source."'],
          ['"No idea."', '"I have not used a skip list. From the name and your description, it layers linked lists to skip ahead; is that the idea you mean?"'],
          ['"It is probably O(log n)." (guessing)', '"I am not certain of that bound. Let me derive it: each step halves the range, so at most about log₂ n steps."'],
        ]),
        p('Flag guesses as guesses: "my guess, which I have not verified, is …". It is honest, and it shows you know the difference.'),
      ],
    },
    {
      id: 'behavioral', title: 'The behavioral round', label: 'essential',
      blocks: [
        p('A **behavioral** question asks about something you actually did: "Tell me about a time you disagreed with a teammate." The assumption is that past behaviour is better evidence than a description of what you would do. Formats and weight differ between companies, so ask the recruiter what to expect.'),
        p('A common structure for the answer is **STAR**: **S**ituation (where and when, in two sentences), **T**ask (what you in particular had to achieve), **A**ction (what **you** did, step by step, with the reasons; this is most of the answer), **R**esult (what happened, and how you know). Add what you learned or would do differently.'),
        h('A weak answer and a strong one'),
        p('Both are invented examples to show the shape. Use your own, true stories.'),
        call('counterexample', 'Weak: "Tell me about a bug you found"', [
          p('"We had a lot of problems with our system once. It was really stressful, but the team worked together and we debugged everything, and in the end it was fine. I am very good at debugging."'),
          p('Nothing to check: no situation, no own action ("we" throughout), no method, a vague result, and a self-judgment in place of evidence.'),
        ]),
        call('tip', 'Strong: the same question', [
          p('**Situation:** "In a course project, our booking service sometimes charged a user twice. It appeared about once in a few hundred test bookings, and we were due to demonstrate it that week."'),
          p('**Task:** "I owned the payment step, so finding it was my job."'),
          p('**Action:** "I wrote down the two log entries of a double charge and saw both came from the same request ID, about two seconds apart, which matched our client’s retry timeout. So my hypothesis was a retry while the first request was still running, not two clicks. I reproduced it by adding a delay to the handler. Then I made the handler record the request ID before charging and reject a repeated ID, and I added a test that sends the request twice at once."'),
          p('**Result:** "The test failed before the change and passed after it, and we saw no double charge in the demo runs. I learned that a retry is a normal event, so writes need to be safe to repeat; I now ask that in design reviews."'),
        ]),
        table(['What makes it strong', 'Where it shows'], [
          ['a specific situation with a consequence', 'double charges, a deadline'],
          ['your own role', '"I owned the payment step"'],
          ['reasoning, not only activity', 'same request ID and timeout → hypothesis'],
          ['evidence for the result', 'the test failed before and passed after'],
          ['honest size', 'a course project, no inflated impact'],
        ]),
        h('Prepare a small story bank'),
        p('Write down five or six real episodes, each in bullet points, then map each to the themes questions often probe: disagreement, a mistake you made, a tight deadline, learning something new, helping someone, a decision with incomplete information. One story can serve several themes. Practise telling each in about two minutes, then stop and let them ask.'),
        list([
          'Say "I" for what you did and "we" for what the team did; do not take credit for others’ work.',
          'A failure story must end with what changed in your behaviour. "My weakness is that I work too hard" convinces nobody.',
          'Keep confidential details of real employers out: describe the problem in general terms.',
        ]),
      ],
    },
  ],

  // E — visuals
  visuals: [
    { diagram: { kind: 'linked-list', values: ['read', 'try', 'plan', 'code', 'test'] }, caption: 'The spoken phases of a coding round. Say one sentence at each arrow: what is next and why.' },
    { diagram: { kind: 'linked-list', values: ['S', 'T', 'A', 'R'] }, caption: 'A behavioral answer: Situation, Task, Action, Result. Most of the time belongs to Action.' },
    { diagram: A([0, 30, 5, 10, 15, 20], [2, 3], { s1: 0, e1: 1 }), caption: 'An example small enough to say aloud: meetings [0,30], [5,10] and [15,20] need two rooms.' },
  ],

  // F — code
  code: [
    {
      id: 'narrated', title: 'A solution written with the narration as comments',
      code: `def min_rooms(meetings):              # "I get (start, end) pairs, end exclusive."
    starts = sorted(s for s, _ in meetings)     # "Sorting costs n log n ..."
    ends = sorted(e for _, e in meetings)
    rooms = best = 0
    j = 0                                       # "j: next meeting to end."
    for start in starts:                        # "... and then I sweep once."
        while j < len(ends) and ends[j] <= start:
            rooms -= 1                          # "a room is freed first,"
            j += 1
        rooms += 1                              # "then this meeting takes one."
        best = max(best, rooms)
    return best                                 # "Space is n for the two lists."

print(min_rooms([(0, 30), (5, 10), (15, 20)]))  # 2
print(min_rooms([(1, 5), (5, 9)]))              # 1
print(min_rooms([]))                            # 0`,
      walkthrough: [
        { lines: [1, 3], text: 'State the convention first: every meeting has start < end, and with an exclusive end, a meeting ending at 5 frees its room for one starting at 5.' },
        { lines: [6, 9], text: 'Freeing before occupying is what implements that convention. `j` only moves forward, so all the inner steps together are at most n.' },
        { lines: [12, 12], text: 'Time O(n log n) for the sorts plus O(n) for the sweep; space O(n). Say both and why.' },
      ],
      tests: [
        { input: 'min_rooms([(1, 2), (1, 2), (1, 2)])', expected: '3' },
        { input: 'min_rooms([(5, 9), (1, 4)])', expected: '1' },
      ],
    },
    {
      id: 'measure', title: 'Check a complexity claim by counting work',
      code: `def inner_steps(values):
    """Count how often the inner while body runs in a monotonic stack."""
    stack, pops = [], 0
    for i, v in enumerate(values):
        while stack and values[stack[-1]] < v:
            stack.pop()
            pops += 1
        stack.append(i)
    return pops

def falling_then_big(n):                 # nothing pops until the last item
    return list(range(n, 0, -1)) + [10**9]

print(inner_steps(falling_then_big(10)), inner_steps(list(range(10))))       # 10 9
print(inner_steps(falling_then_big(1000)), inner_steps(list(range(1000))))   # 1000 999`,
      walkthrough: [
        { lines: [3, 9], text: 'A loop inside a loop, with a counter on the inner body.' },
        { lines: [11, 15], text: 'One input makes a single step pop n items; another makes each step pop one. Each total stays at most the number of pushes, so the nested loop is linear overall.' },
      ],
      tests: [
        { input: 'inner_steps(list(range(1000, 0, -1)) + [10**9])', expected: '1000' },
        { input: 'inner_steps(list(range(1000)))', expected: '999' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'sweep in `min_rooms`', worst: '$O(n log n)$', space: '$O(n)$', why: 'Two sorts dominate; the sweep moves each of two indices forward n times at most.' },
      { operation: 'monotonic stack scan', worst: '$O(n)$', space: '$O(n)$', why: 'Each index is pushed once and popped at most once, so the inner loop runs at most n times in total.' },
      { operation: 'heap of size k over n items', worst: '$O(n log k)$', space: '$O(k)$', why: 'n pushes or replacements on a heap of at most k items.' },
    ],
    notes: [p('State which case you mean. "O(1) lookup" for a hash table is expected; "O(1) append" for a list is amortized; "O(n²) quicksort" is the worst case while the expected time is O(n log n).')],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'A full narration of an easy problem', level: 'easy',
      problem: [p('"Return the index of the first character that appears exactly once in a string, or −1."')],
      steps: [
        { text: '**You:** "Only lower-case letters, or any characters? Can the string be empty? I assume any characters and −1 for none." **Interviewer:** "Fine."' },
        { text: '**You:** "For \'aabc\' the answer is 2. The direct way checks each character against all others, O(n²). The repeated work is counting, so I will count once."', state: A(['a', 'a', 'b', 'c'], [2]) },
        { text: '**You:** "One pass to count into a dict, a second pass to find the first count of 1. Shall I write it?"' },
        { text: '**You, after writing:** "Testing \'\' gives −1, \'aa\' gives −1, \'z\' gives 0. Time O(n), expected, since dict operations are O(1) on average; space O(k) for k distinct characters, at most n."' },
      ],
      takeaway: 'Question, example, slow idea, improvement, plan, test, cost: the same order every time.',
    },
    {
      title: 'Being told you are wrong, and checking', level: 'medium',
      problem: [p('You wrote the window solution for "longest substring without repeats". The interviewer says: "I think your left edge can move backwards."')],
      steps: [
        { text: '**Do not defend yet.** "Good point to check. When would that happen? A repeat whose previous position is left of the window."', state: A(['a', 'b', 'b', 'a'], [3], { L: 2 }) },
        { text: '**Test it:** on "abba", at the last a, `last[a] + 1` = 1 is smaller than left = 2.' },
        { text: '**Concede precisely:** "Yes, you are right: left drops to 1 and the window contains two b characters. I need `left = max(left, last[ch] + 1)`."' },
        { text: '**Close the loop:** "With that change, abba gives 2, and the earlier test abcabcbb still gives 3."' },
      ],
      takeaway: 'Turn a claim into an input; then the answer is not a matter of opinion.',
    },
    {
      title: 'Recommending between two designs', level: 'hard',
      problem: [p('"Many queries: is value x in this list of 10⁶ sorted numbers, and how many are below it?"')],
      steps: [
        { text: '**Options:** a set answers membership in expected O(1) but cannot count smaller values. Binary search on the sorted list answers both in O(log n) with no extra memory.' },
        { text: '**Recommendation:** "Binary search, because we need the rank and the data is already sorted; a set would add memory and solve only half."' },
        { text: '**State the condition:** "If there were only membership queries on unsorted data, I would take the set."' },
        { text: '**Follow-up, "what if numbers are inserted often?":** "Then a sorted list costs O(n) per insert; I would look at a balanced tree or a Fenwick tree over compressed values."' },
      ],
      takeaway: 'Recommendation, reason from the constraints, and the condition that would change it.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'interview-pitfall', title: 'Narrating syntax', blocks: [p('"Now I type a for loop, i in range n" says nothing. Say what the loop is for.')] },
    { kind: 'interview-pitfall', title: 'Memorised-pattern announcements', blocks: [p('"This is a classic sliding window" skips the reason. Say why: "all values are positive, so growing the window only raises the sum".')] },
    { kind: 'mistake', title: 'Complexity without variables', blocks: [p('"Linear" of what? With two inputs or a grid it is ambiguous.')] },
    { kind: 'misconception', title: '"Silence looks like concentration"', blocks: [p('It may, but the interviewer cannot tell it from being lost, and cannot help. Announce it: "I want a minute to think about the invariant."')] },
    { kind: 'interview-pitfall', title: 'A story about the team only', blocks: [p('If every verb is "we", the listener learns nothing about you. Name your own actions.')] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'intervals', note: 'State the touching-ends convention aloud; it decides the comparison.' },
    { pattern: 'sliding-window', note: 'Justify the window by monotonicity, not by the pattern’s name.' },
    { pattern: 'top-k', note: 'A standard place to compare sort, heap and quickselect.' },
    { pattern: 'monotonic-stack', note: 'The usual example of explaining an amortized bound.' },
  ],

  // K — problems
  problems: [
    {
      id: 'communicating/add-binary', title: 'Add two binary strings', level: 'beginner', patterns: ['two-pointers', 'bit-manipulation'],
      statement: [p('Return the sum of two binary strings as a binary string. **Say aloud:** what you would answer if the interviewer forbids converting to integers, and why the question exists even though Python integers are unbounded.')],
      examples: [{ input: "a = '1010', b = '1011'", output: "'10101'" }],
      constraints: ['$1 ≤ len(a), len(b) ≤ 10⁴$', 'Only 0 and 1, no leading zeros except "0".'],
      hints: [
        'This is the addition you learned at school, in base 2.',
        'Walk both strings from the right with a carry.',
        'Keep going while either string has digits **or** the carry is 1.',
      ],
      bruteForce: {
        idea: 'Let the language do it: convert, add, format. Short and fine in Python; in a fixed-width language it overflows.',
        code: `def add_binary(a, b):
    return bin(int(a, 2) + int(b, 2))[2:]`,
        time: '$O(n)$ for conversion of base-2 strings and addition', space: '$O(n)$',
      },
      optimized: {
        idea: 'Add digit by digit with a carry; works with any width.',
        code: `def add_binary(a, b):
    i, j, carry, out = len(a) - 1, len(b) - 1, 0, []
    while i >= 0 or j >= 0 or carry:
        total = carry
        if i >= 0:
            total += int(a[i])
            i -= 1
        if j >= 0:
            total += int(b[j])
            j -= 1
        carry, digit = divmod(total, 2)
        out.append(str(digit))
    return ''.join(reversed(out))`,
        time: '$O(max(len(a), len(b)))$', space: '$O(max(len(a), len(b)))$ for the output',
      },
      whyItWorks: [p('After processing k columns, `out` holds the k low bits of the sum and `carry` is the amount still owed to column k. Each column adds at most 1 + 1 + 1 = 3, so the carry stays 0 or 1. The loop condition includes the carry, so a final carry becomes a leading 1. Saying why the loop condition has three parts is worth more than the code.')],
      tests: [
        { input: "add_binary('11', '1')", expected: "'100'" },
        { input: "add_binary('1010', '1011')", expected: "'10101'" },
        { input: "add_binary('0', '0')", expected: "'0'" },
        { input: "add_binary('1', '111111')", expected: "'1000000'" },
      ],
    },
    {
      id: 'communicating/kth-missing', title: 'K-th missing positive number', level: 'easy', patterns: ['binary-search'],
      statement: [p('Given a strictly increasing list of positive integers and `k ≥ 1`, return the k-th positive integer that is **not** in the list. **Say aloud:** the O(n) solution first, then why binary search applies.')],
      examples: [{ input: 'values = [2, 3, 4, 7, 11], k = 5', output: '9' }],
      constraints: ['$1 ≤ n ≤ 10³$', '$1 ≤ values[i] ≤ 10³$', '$1 ≤ k ≤ 10³$'],
      hints: [
        'How many positive integers are missing before `values[i]`?',
        'It is `values[i] - (i + 1)`, and it never decreases as i grows.',
        'Find the first index where that count reaches k; the answer is that index plus k.',
      ],
      bruteForce: {
        idea: 'Walk the integers, counting those absent from a set.',
        code: `def kth_missing(values, k):
    present, n = set(values), 0
    while k:
        n += 1
        if n not in present:
            k -= 1
    return n`,
        time: '$O(n + k + max value)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Binary search for the first index with at least k numbers missing before it.',
        code: `def kth_missing(values, k):
    lo, hi = 0, len(values)
    while lo < hi:
        mid = (lo + hi) // 2
        if values[mid] - (mid + 1) < k:
            lo = mid + 1
        else:
            hi = mid
    return lo + k`,
        time: '$O(log n)$', space: '$O(1)$',
      },
      whyItWorks: [p('Among 1 … values[i] there are values[i] numbers, i + 1 of them present, so values[i] − (i + 1) are missing. This is non-decreasing because the list is strictly increasing. Let `lo` be the first index with at least k missing. Then exactly `lo` list values lie before the answer, which makes it k + lo: counting 1 … k + lo gives k absent numbers. If the list is exhausted, lo = n and the same formula holds.')],
      tests: [
        { input: 'kth_missing([2, 3, 4, 7, 11], 5)', expected: '9' },
        { input: 'kth_missing([1, 2, 3, 4], 2)', expected: '6' },
        { input: 'kth_missing([5], 3)', expected: '3' },
        { input: 'kth_missing([1], 1)', expected: '2' },
      ],
    },
    {
      id: 'communicating/compare-versions', title: 'Compare version numbers', level: 'medium', patterns: ['two-pointers'],
      statement: [p('Versions are dot-separated numbers such as `"1.01.3"`. Compare two of them: return −1, 0 or 1. Missing parts count as 0 and leading zeros do not matter. **Say aloud:** the trade-off between splitting the strings and scanning them with two indices.')],
      examples: [{ input: "a = '1.01', b = '1.001'", output: '0' }],
      constraints: ['$1 ≤ len(a), len(b) ≤ 500$', 'Digits and dots; each part is non-empty.'],
      hints: [
        'Split at dots and compare part by part.',
        'Pad the shorter list with zeros.',
        'To use constant space, read one number from each string at a time.',
      ],
      bruteForce: {
        idea: 'Split, convert, pad, compare lists. Clear, with O(n) extra memory.',
        code: `def compare(a, b):
    x = [int(part) for part in a.split('.')]
    y = [int(part) for part in b.split('.')]
    length = max(len(x), len(y))
    x += [0] * (length - len(x))
    y += [0] * (length - len(y))
    return (x > y) - (x < y)`,
        time: '$O(n + m)$', space: '$O(n + m)$',
      },
      optimized: {
        idea: 'Two indices; parse one number from each string and stop at the first difference.',
        code: `def compare(a, b):
    i = j = 0
    while i < len(a) or j < len(b):
        x = y = 0
        while i < len(a) and a[i] != '.':
            x = x * 10 + int(a[i])
            i += 1
        while j < len(b) and b[j] != '.':
            y = y * 10 + int(b[j])
            j += 1
        if x != y:
            return 1 if x > y else -1
        i += 1
        j += 1
    return 0`,
        time: '$O(n + m)$', space: '$O(1)$ extra (ignoring the size of a very long number)',
      },
      whyItWorks: [p('Each round compares the next part of both versions; an exhausted string yields 0, which implements the padding. All earlier parts were equal, so the first difference decides. Recommendation to say: split unless memory matters, because it is shorter and easier to check; the scan stops early and uses no extra memory.')],
      tests: [
        { input: "compare('1.01', '1.001')", expected: '0' },
        { input: "compare('1.0', '1.0.0')", expected: '0' },
        { input: "compare('0.1', '1.1')", expected: '-1' },
        { input: "compare('1.10', '1.9')", expected: '1' },
        { input: "compare('1', '1.0.1')", expected: '-1' },
      ],
    },
    {
      id: 'communicating/three-windows', title: 'Three non-overlapping windows with the largest sum', level: 'hard', patterns: ['prefix-sum', 'dp-1d'],
      statement: [p('Given positive integers and `k`, choose three non-overlapping blocks of length `k` with the largest total sum. Return their start indices; among ties return the lexicographically smallest. **Say aloud:** fix the middle block, then what you need on each side.')],
      examples: [{ input: 'values = [1, 2, 1, 2, 6, 7, 5, 1], k = 2', output: '[0, 3, 5]' }],
      constraints: ['$1 ≤ k$', '$3k ≤ n ≤ 2·10⁴$', '$1 ≤ values[i] ≤ 10⁶$'],
      hints: [
        'Compute the sum of every window first.',
        'If the middle window starts at j, the left one starts at most at j − k and the right one at least at j + k.',
        'Precompute the best left start for each prefix and the best right start for each suffix; keep ties on the smallest index.',
      ],
      bruteForce: {
        idea: 'Try every triple of starts.',
        code: `def three_windows(values, k):
    sums = [sum(values[i:i + k]) for i in range(len(values) - k + 1)]
    m = len(sums)
    best, answer = -1, None
    for a in range(m):
        for b in range(a + k, m):
            for c in range(b + k, m):
                total = sums[a] + sums[b] + sums[c]
                if total > best:
                    best, answer = total, [a, b, c]
    return answer`,
        time: '$O(n³ + nk)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'For each middle start, combine the best window to its left and to its right.',
        code: `def three_windows(values, k):
    sums = [sum(values[:k])]
    for i in range(k, len(values)):
        sums.append(sums[-1] + values[i] - values[i - k])
    m = len(sums)
    left, best = [], 0
    for i in range(m):
        if sums[i] > sums[best]:          # strict: keep the earliest
            best = i
        left.append(best)
    right, best = [0] * m, m - 1
    for i in range(m - 1, -1, -1):
        if sums[i] >= sums[best]:         # not strict: prefer the earlier
            best = i
        right[i] = best
    total, answer = -1, None
    for j in range(k, m - k):
        a, c = left[j - k], right[j + k]
        value = sums[a] + sums[j] + sums[c]
        if value > total:
            total, answer = value, [a, j, c]
    return answer`,
        time: '$O(n)$', space: '$O(n)$',
      },
      whyItWorks: [p('For a fixed middle start j the two sides are independent: the best left block is the best among starts 0 … j − k, and the best right one among j + k … end. So scanning all j covers every valid triple. Ties: `left` keeps the earliest index, `right` moves to an earlier index when equal (it scans right to left), and `>` keeps the smallest j; for a fixed j this gives the smallest a and c, so the triple is lexicographically smallest.')],
      tests: [
        { input: 'three_windows([1, 2, 1, 2, 6, 7, 5, 1], 2)', expected: '[0, 3, 5]' },
        { input: 'three_windows([1, 2, 1, 2, 1, 2, 1, 2, 1], 2)', expected: '[0, 2, 4]' },
        { input: 'three_windows([4, 4, 4], 1)', expected: '[0, 1, 2]' },
      ],
    },
    {
      id: 'communicating/hit-counter', title: 'Hit counter for the last five minutes', level: 'interview', patterns: ['design', 'sliding-window'],
      statement: [p('Design `hit(t)` and `get_hits(t)`, where `t` is a time in seconds and calls arrive in non-decreasing order of `t`. `get_hits(t)` counts hits with times in (t − 300, t]. **Say aloud:** what changes if there are a million hits per second, and what changes if timestamps can arrive out of order.')],
      examples: [{ input: 'ops = [("hit", 1), ("hit", 2), ("hit", 3), ("get_hits", 4), ("hit", 300), ("get_hits", 300), ("get_hits", 301)]', output: '[None, None, None, 3, None, 4, 3]' }],
      constraints: ['$t ≥ 1$', 'Up to $10⁵$ calls.'],
      hints: [
        'Which old hits can never matter again?',
        'Keep a queue of hits and drop those at or before t − 300.',
        'Merge hits with the same second into one entry with a count.',
      ],
      bruteForce: {
        idea: 'Keep every hit and count those in range.',
        code: `class HitCounter:
    def __init__(self):
        self.times = []

    def hit(self, t):
        self.times.append(t)

    def get_hits(self, t):
        return sum(1 for x in self.times if t - 300 < x <= t)

def run(ops):
    counter = HitCounter()
    return [getattr(counter, name)(*args) for name, *args in ops]`,
        time: '$O(h)$ per query for h hits ever', space: '$O(h)$, never freed',
      },
      optimized: {
        idea: 'A queue of (second, count) with a running total; expire from the front.',
        code: `from collections import deque

class HitCounter:
    def __init__(self):
        self.buckets, self.total = deque(), 0

    def _expire(self, t):
        while self.buckets and self.buckets[0][0] <= t - 300:
            self.total -= self.buckets.popleft()[1]

    def hit(self, t):
        self._expire(t)
        if self.buckets and self.buckets[-1][0] == t:
            self.buckets[-1][1] += 1
        else:
            self.buckets.append([t, 1])
        self.total += 1

    def get_hits(self, t):
        self._expire(t)
        return self.total

def run(ops):
    counter = HitCounter()
    return [getattr(counter, name)(*args) for name, *args in ops]`,
        time: '$O(1)$ amortized per call', space: '$O(300)$: at most one entry per second in the window',
      },
      whyItWorks: [p('**Invariant:** after `_expire(t)`, the queue holds exactly the seconds in (t − 300, t] that had hits, in order, and `total` is the sum of their counts. Times never decrease, so an expired second can never be needed again. At most 300 distinct integer seconds fit in the window, so memory is bounded however many hits arrive. Out-of-order timestamps would break the queue order. If hits are late by less than 300 seconds, use 300 slots keyed by `t % 300`, each storing its second and count, and ignore a hit older than the second its slot holds; otherwise use a sorted structure.')],
      tests: [
        { input: 'run([("hit", 1), ("hit", 2), ("hit", 3), ("get_hits", 4), ("hit", 300), ("get_hits", 300), ("get_hits", 301)])', expected: '[None, None, None, 3, None, 4, 3]' },
        { input: 'run([("hit", 5), ("hit", 5), ("get_hits", 304), ("get_hits", 305)])', expected: '[None, None, 2, 0]' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'short', id: 'kc-double', prompt: [p('If the input size doubles, by what factor does an O(n²) algorithm’s work grow, asymptotically?')], accept: ['4', 'four', '4x'], why: '(2n)² = 4n².' },
      { type: 'truefalse', id: 'kc-nested', prompt: [p('A `for` loop containing a `while` loop always means O(n²) time.')], answer: false, why: 'If the inner loop’s total work over all iterations is bounded by n, as in a monotonic stack or a sliding window, the whole thing is O(n).' },
      { type: 'mcq', id: 'kc-silence', prompt: [p('You need a minute to think. What do you say?')], options: [
        yes('"I want a moment to think about how to keep the minimum."', 'It announces the silence and its subject, so the interviewer can steer.'),
        no('Nothing; think as long as needed.', 'The interviewer cannot tell thinking from being stuck.'),
        no('"Sorry, sorry, I always freeze."', 'It adds no information and lowers confidence in both of you.'),
        no('Read your code aloud while thinking about something else.', 'It hides the real question and wastes the channel.'),
      ] },
    ],
    mcqs: [
      { type: 'mcq', id: 'mcq-claim', prompt: [p('Which statement of complexity is complete for a hash-set solution over n numbers?')], options: [
        yes('"Expected O(n) time, since each number does constant average work, and O(n) space for the set."', 'Variables, bound, case, reason and space are all there.'),
        no('"O(1), because hash sets are constant time."', 'It confuses one operation with the whole algorithm.'),
        no('"O(n), worst case guaranteed."', 'Hash collisions can make the worst case O(n²).'),
        no('"Linear."', 'No space, no reason, no case.'),
      ] },
      { type: 'mcq', id: 'mcq-hint', prompt: [p('The interviewer says "think about the previous occurrence of each character". Best first response?')], options: [
        yes('Restate it and say what it would let you do, then check it on an example.', 'It shows you understood and turns the hint into a step.'),
        no('"I was about to say that."', 'Whether true or not, it sounds defensive and adds nothing.'),
        no('Ignore it and keep your approach.', 'A hint usually means the current path is stuck or slow.'),
        no('Ask for the code.', 'The point is to show you can build from an idea.'),
      ] },
      { type: 'mcq', id: 'mcq-disagree', prompt: [p('The interviewer says your code fails on an empty list; you believe it does not. Best response?')], options: [
        yes('Trace the empty list through the code aloud and compare with the expected output.', 'Evidence settles it, and either way you have answered the concern.'),
        no('Agree and add a special case.', 'You may add unnecessary code and show you cannot check your own.'),
        no('Insist that it works.', 'An assertion without a trace convinces no one.'),
        no('Change the subject to complexity.', 'The concern stays open.'),
      ] },
      { type: 'mcq', id: 'mcq-star', prompt: [p('Which part of a behavioral answer should take the most time?')], options: [
        yes('Action: what you did and why.', 'It is the only part that shows how you behave.'),
        no('Situation: all the background.', 'A long setup leaves no time for your part.'),
        no('Result: praise from others.', 'Important, but a sentence or two.'),
        no('Task: the job description.', 'One or two sentences are enough.'),
      ] },
      { type: 'complexity', id: 'cx-inloop', prompt: [p('Cost of this function for a list of n values?')], code: `def unique(values):
    out = []
    for v in values:
        if v not in out:
            out.append(v)
    return out`, options: [
        yes('$O(n²)$ in the worst case', 'Membership in a list is a linear scan, and `out` can have n items.'),
        no('$O(n)$', 'That needs a set, whose membership is O(1) on average.'),
        no('$O(n log n)$', 'Nothing sorts or halves.'),
        no('$O(1)$', 'The loop alone is n steps.'),
      ] },
    ],
    conceptual: [
      { id: 'con-narrate', question: 'Write what you would say, in four or five sentences, after reading "find two numbers in a list that add to a target".',
        modelAnswer: [p('"I get a list and a target, and I return two indices; I assume one valid pair and no reusing an element. For [3, 2, 4] and 6, that is indices 1 and 2. Checking every pair is O(n²) and needs no extra memory. The repeated work is searching for the partner, so I would remember earlier values in a dict and look up target minus the current value, giving expected O(n) time and O(n) space. Does that direction sound good?"')],
        rubric: ['Restates and states assumptions.', 'Uses an example.', 'Gives the slow idea and the fix with costs.', 'Ends with a question.'] },
      { id: 'con-tradeoff', question: 'You must answer 10⁵ range-sum queries on a fixed list of 10⁶ numbers. Explain your choice and when you would choose otherwise.',
        modelAnswer: [p('Prefix sums: one O(n) pass and O(n) memory, then O(1) per query, so about 10⁶ + 10⁵ basic steps instead of up to 10¹¹ by summing each range. If the list changed between queries, prefix sums would cost O(n) per update, so I would use a Fenwick tree with O(log n) for both.')],
        rubric: ['Numbers from the constraints.', 'Cost of the alternative.', 'Condition that changes the choice.'] },
      { id: 'con-story', question: 'Draft a behavioral story about a mistake you made, in the STAR shape.',
        modelAnswer: [p('Illustrative shape, with your own facts: Situation: the last week of a project; I merged a change without running the full test suite. Task: the shared branch was mine to repair. Action: I announced it to the team, reverted the change, reproduced the failure locally, fixed it with a test, and then added the test run to our pull-request checks. Result: the branch was green within the hour and that kind of break did not recur during the project. Learned: make the safe path automatic instead of relying on my memory.')],
        rubric: ['A real, specific mistake.', 'Own actions.', 'Result with evidence.', 'A change in behaviour.'] },
    ],
    codingExercises: [
      { id: 'ex-first-unique', prompt: [p('Narrate as you write: return the index of the first character occurring once in `text`, or −1.')],
        starterCode: `def first_unique(text):
    pass  # your code here`,
        solution: `def first_unique(text):
    count = {}
    for c in text:                     # "count every character"
        count[c] = count.get(c, 0) + 1
    for i, c in enumerate(text):       # "first position with a count of one"
        if count[c] == 1:
            return i
    return -1                          # "none"`,
        tests: [{ input: "first_unique('aabc')", expected: '2' }, { input: "first_unique('aa')", expected: '-1' }, { input: "first_unique('')", expected: '-1' }, { input: "first_unique('z')", expected: '0' }] },
      { id: 'ex-rooms-check', prompt: [p('Before claiming O(n log n), prove it on paper, then write `max_overlap(intervals)` for half-open intervals using one sorted list of (time, change) events.')],
        starterCode: `def max_overlap(intervals):
    pass  # your code here`,
        solution: `def max_overlap(intervals):
    events = []
    for start, end in intervals:
        events += [(start, 1), (end, -1)]
    events.sort()                      # at equal times, -1 sorts before +1
    current = best = 0
    for _, change in events:
        current += change
        best = max(best, current)
    return best`,
        tests: [{ input: 'max_overlap([(0, 30), (5, 10), (15, 20)])', expected: '2' }, { input: 'max_overlap([(1, 5), (5, 9)])', expected: '1' }, { input: 'max_overlap([])', expected: '0' }] },
    ],
    masteryChallenge: {
      id: 'communicating/valid-parentheses-run', title: 'Longest valid parentheses substring', level: 'interview', patterns: ['stack', 'dp-1d'],
      statement: [p('Given a string of `(` and `)`, return the length of the longest contiguous substring that is well formed. **Challenge:** record yourself presenting three solutions (brute force, stack, two counters) with time, space and why each is correct, in under ten minutes, then recommend one.')],
      examples: [{ input: "s = ')()())'", output: '4' }],
      constraints: ['$0 ≤ len(s) ≤ 3·10⁴$'],
      hints: [
        'A string is well formed if the balance never drops below zero and ends at zero.',
        'With a stack of indices, the bottom can mark the last position that cannot be part of a valid run.',
        'Count "(" and ")" left to right and then right to left; no stack needed.',
      ],
      bruteForce: {
        idea: 'From every start, scan forward tracking the balance.',
        code: `def longest_valid(s):
    best = 0
    for i in range(len(s)):
        balance = 0
        for j in range(i, len(s)):
            balance += 1 if s[j] == '(' else -1
            if balance < 0:
                break
            if balance == 0:
                best = max(best, j - i + 1)
    return best`,
        time: '$O(n²)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'Two passes with counters; each pass catches runs that the other direction cannot.',
        code: `def longest_valid(s):
    def scan(chars, opener):
        opened = closed = best = 0
        for c in chars:
            if c == opener:
                opened += 1
            else:
                closed += 1
            if opened == closed:
                best = max(best, 2 * closed)
            elif closed > opened:
                opened = closed = 0
        return best

    return max(scan(s, '('), scan(reversed(s), ')'))`,
        time: '$O(n)$', space: '$O(1)$',
      },
      whyItWorks: [p('Call a bracket **unmatched** if it has no partner in the whole string. A longest valid substring `s[a … b]` cannot be extended, so on each side it touches either an end of the string or an unmatched bracket: a matched neighbour would close a valid run beside it or a pair around it, and either gives a longer valid substring. The left-to-right pass resets exactly at unmatched ")". If the left neighbour of the substring is the start or an unmatched ")", counting begins at `a` and the counts are equal at `b`, so the pass records it. Otherwise the left neighbour is an unmatched "(". Then the right neighbour cannot be ")" (it would match that "("), so it is the end or an unmatched "(". The mirror pass resets exactly there, starts at `b` and records the substring. The counts only agree on valid stretches, so nothing longer is reported. The stack solution is also O(n) but uses O(n) space; recommend it when you must also report positions, and the counters when memory matters.')],
      tests: [
        { input: "longest_valid('(()')", expected: '2' },
        { input: "longest_valid(')()())')", expected: '4' },
        { input: "longest_valid('')", expected: '0' },
        { input: "longest_valid('()(()')", expected: '2' },
        { input: "longest_valid('(()())')", expected: '6' },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      'Say **what you will do, why, and what you learned**; announce silences.',
      'Order: restate, example, simple idea with cost, improvement, plan, code, test, cost.',
      'Complexity = variables + bound + reason + case, for time **and** space.',
      'A trade-off answer ends with a recommendation and the condition that would change it.',
      'Hints: restate, apply, check. Disagreements: run a concrete input.',
      '"I do not know": what I know, where it ends, how I would find out.',
      'Behavioral: STAR, mostly your actions, with evidence for the result.',
    ],
    complexity: [
      { operation: 'amortized loop', worst: '$O(n)$', space: '$O(n)$', why: 'Total inner work is bounded, not work per step.' },
      { operation: 'top-k with a heap', worst: '$O(n log k)$', space: '$O(k)$', why: 'A heap of size k.' },
    ],
    templates: [
      { id: 'tpl-script', title: 'A speaking checklist', lang: 'text', code: `1. "I get ... and must return ..."     (restate, ask about edges)
2. "For example ..."                    (one normal, one odd case)
3. "Simplest: ... costs O(...) because ..."
4. "The repeated work is ..., so ..."
5. "My plan is ... Shall I code it?"
6. "Testing with ... gives ..."
7. "Time O(...) because ..., space O(...) because ..."` },
    ],
  },

  flashcards: [
    { id: 'fc-three', front: 'Three kinds of sentence worth saying aloud?', back: 'What I will do, why, and what I just learned.' },
    { id: 'fc-claim', front: 'Four parts of a complexity claim?', back: 'Variables, bound, reason, and which case.' },
    { id: 'fc-trade', front: 'How does a trade-off answer end?', back: 'With a recommendation and the condition that would change it.' },
    { id: 'fc-hint', front: 'Three moves after a hint?', back: 'Restate it, say what it unlocks, check it on an example.' },
    { id: 'fc-idk', front: 'Parts of a useful "I do not know"?', back: 'What I know, the boundary, how I would find out.' },
    { id: 'fc-star', front: 'STAR?', back: 'Situation, Task, Action, Result (and what you learned).' },
  ],
};
