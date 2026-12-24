// Chapter · Writing and Testing Code Under Pressure [Essential]. Data only (schema v1).
// Builds on understanding-the-problem.
// Contents: top-down structure with helpers; naming; writing a loop from its invariant; dry-run
// tables; choosing a small test set that catches the most bugs; a systematic live-debugging
// procedure on buggy code (bug, failing input, trace, fix); recovering when stuck or out of time.
// Static diagrams only.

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
  id: 'interview-code',

  // A — objectives
  objectives: [
    'Write a solution **top-down**: a short main function first, then the helpers it names.',
    'Choose names that let a listener follow the code while you type it.',
    'Write a loop **from its invariant**, so that the bounds and the update order are decided, not guessed.',
    'Run a **dry run** as a table of variable values, and use it to find bugs before running anything.',
    'Pick five or six test inputs that each target a different kind of mistake.',
    'Debug a failing program systematically: reproduce, shrink, trace to the first broken fact, fix the cause.',
    'Recover when you are stuck or short of time, and say clearly what is and is not finished.',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'understanding-the-problem': 'You need a restated problem with its input types, limits and a small example, **before** any code is written.',
  },

  // C — intro
  intro: [
    p('A cook in a busy kitchen does not improvise the order of work. Ingredients are set out first, the main steps are known, and each dish is tasted before it leaves. Nothing about this makes the cook slower: it removes the moments where a mistake costs the whole plate.'),
    p('Coding in an interview is similar. You have little time, somebody is watching, and often no test runner. A small set of habits decides what you do next when your head is full: write the outline, name things, keep one fact true, check with a small input. This chapter teaches those habits on concrete code.'),
    { t: 'predict', prompt: 'A function returns the start index of the longest run of equal values. You may test it with one input only. Which is more likely to find a bug: a long random list, or a three-element list whose longest run is at the very end?', accept: ['three', 'the three-element list', 'the small one', 'run at the end', 'the second', 'short'], placeholder: 'which one', explain: 'The **short list with the run at the end**. A frequent bug is to update the best answer only when a run is broken by a different value; a run that reaches the end is never recorded. A targeted input of three elements catches it, and you can also trace it by hand.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'structure', title: 'Top-down: outline first, helpers second', label: 'essential',
      blocks: [
        p('**Top-down** writing means that the first thing you type is the main function, written as if the pieces it needs already existed. A **helper** is a small function that does one of those pieces. You write the helpers afterwards.'),
        p('Take this task: given a sentence, reverse the letters of each word but keep the words in place. The outline is four lines.'),
        code(`def reverse_each_word(sentence):
    words = split_words(sentence)
    return ' '.join(reverse(word) for word in words)

def split_words(sentence):
    return sentence.split()

def reverse(word):
    return word[::-1]

print(reverse_each_word('to  be or'))          # ot eb ro`),
        p('This gives you three things. The interviewer sees your whole plan after twenty seconds and can object **before** you build the wrong thing. Each helper has a small contract you can check alone. And if time runs out, you have a readable solution with one named gap rather than half of a long function.'),
        p('Notice also what the run printed: two spaces between "to" and "be" became one, because `split()` with no argument drops empty pieces. That is a decision about the specification, and the helper is where you say it aloud: "should repeated spaces be preserved?"'),
        table(['Make a helper when', 'Keep it inline when'], [
          ['the same few lines appear twice', 'it is one line used once'],
          ['a condition needs a sentence to explain', 'a good variable name already explains it'],
          ['a step can be postponed ("assume `is_valid` works")', 'splitting would force you to pass five variables around'],
          ['it has its own edge cases (parsing, bounds)', 'the helper name would just repeat its body'],
        ]),
        call('interview', 'Say the contract as you write the call', [
          p('"`neighbours(r, c)` will yield the cells inside the grid that touch this one; I will write it in a minute." If the interviewer is happy, you may even be told to skip it.'),
        ]),
      ],
    },
    {
      id: 'names', title: 'Names that carry meaning', label: 'essential',
      blocks: [
        p('A name is good when it says what the value **is**, so that a wrong line looks wrong. Compare the two versions. They compute the same thing: the largest sum of `k` neighbouring values.'),
        code(`def f(a, k):
    s = sum(a[:k])
    m = s
    for i in range(k, len(a)):
        s += a[i] - a[i - k]
        m = max(m, s)
    return m

def max_window_sum(values, size):
    window_sum = sum(values[:size])
    best_sum = window_sum
    for right in range(size, len(values)):
        entering, leaving = values[right], values[right - size]
        window_sum += entering - leaving
        best_sum = max(best_sum, window_sum)
    return best_sum

print(f([2, 1, 5, 1, 3, 2], 3), max_window_sum([2, 1, 5, 1, 3, 2], 3))   # 9 9`),
        list([
          '`left`, `right`, `slow`, `fast` for positions; `count_of`, `index_of`, `seen` for lookups. A name like `index_of[value]` reads as a sentence.',
          'Plural for collections (`words`), singular for one item (`word`).',
          '`i`, `j`, `r`, `c` are fine for plain counters and grid coordinates. They are not fine for two different meanings in one function.',
          'Booleans read as claims: `is_valid`, `has_cycle`, `found`.',
          'Do not spend time on long names: `best` and `total` are clear in a ten-line function.',
        ]),
      ],
    },
    {
      id: 'invariant', title: 'Write the loop from its invariant', label: 'essential',
      blocks: [
        p('A **loop invariant** is a sentence about the variables that is true every time the loop is about to test its condition (see [invariants](#correctness-and-invariants)). Say it **before** writing the loop. Then each line has a single job: make the sentence true at the start, keep it true, and read the answer from it at the end.'),
        p('Task: move all zeros to the end of a list, keeping the order of the other values, in place.'),
        call('note', 'The invariant', [
          p('"`values[0 … write−1]` holds, in order, all the non-zero values among `values[0 … read−1]`, and `values[write … read−1]` holds only zeros."'),
        ]),
        table(['Question', 'Answer from the sentence', 'Code'], [
          ['How does it start true?', 'nothing read, both ranges empty', '`write = 0`'],
          ['What does one step do?', 'take `values[read]` into the read part', '`for read in …`'],
          ['If it is zero?', 'the zero range grows by itself', 'do nothing'],
          ['If it is not zero?', 'swap it with the first zero', '`swap`, `write += 1`'],
          ['What do we know at the end?', '`read` = n: non-zeros first, zeros after', 'nothing to return'],
        ]),
        code(`def move_zeros(values):
    write = 0
    for read in range(len(values)):
        if values[read] != 0:
            values[write], values[read] = values[read], values[write]
            write += 1

data = [0, 3, 0, 0, 7, 2]
move_zeros(data)
print(data)                                    # [3, 7, 2, 0, 0, 0]`),
        p('When `write == read` there are no zeros between them, and the swap exchanges an element with itself. That is harmless, so no special case is needed. The invariant told you: you did not have to test it to decide.'),
      ],
    },
    {
      id: 'dry-run', title: 'The dry run: a table, not a reading', label: 'essential',
      blocks: [
        p('A **dry run** is executing your code by hand on a chosen input. The mistake is to read the code and agree with yourself: you see what you meant. Instead, make a table with one column per variable and one row per iteration, and compute each cell from the **line of code**, not from your intention.'),
        table(['read', 'values[read]', 'action', 'write after', 'list after'], [
          ['0', '0', 'skip', '0', '0 3 0 0 7 2'],
          ['1', '3', 'swap 0↔1', '1', '3 0 0 0 7 2'],
          ['2', '0', 'skip', '1', '3 0 0 0 7 2'],
          ['3', '0', 'skip', '1', '3 0 0 0 7 2'],
          ['4', '7', 'swap 1↔4', '2', '3 7 0 0 0 2'],
          ['5', '2', 'swap 2↔5', '3', '3 7 2 0 0 0'],
        ], 'Dry run of move_zeros on [0, 3, 0, 0, 7, 2].'),
        list([
          'Choose an input of 3 to 6 elements that still reaches every branch.',
          'Write the initial values as a row before the first iteration.',
          'Check the invariant on one middle row, and the loop condition on the last.',
          'Say the values aloud. It takes about a minute and it is the cheapest test you have.',
        ]),
      ],
    },
    {
      id: 'tests', title: 'A small test set that catches the most bugs', label: 'essential',
      blocks: [
        p('More tests are not the goal; **different** tests are. Each input below attacks a different kind of mistake, so together they cover far more than six random lists.'),
        table(['Test', 'Targets', 'For a list problem'], [
          ['typical', 'the basic logic', '`[4, 1, 3, 2]`'],
          ['empty', 'indexing element 0, wrong initial answer', '`[]`'],
          ['one element', 'loops that need two, off-by-one', '`[5]`'],
          ['all equal', 'handling of ties and duplicates', '`[2, 2, 2]`'],
          ['answer at the edge', 'last group never processed', 'the answer is the final item'],
          ['extreme values', 'sentinels such as 0 or −1 as "nothing"', 'negatives, zero'],
        ]),
        p('Here is the evidence for merging overlapping intervals. Four plausible wrong versions of the same function are run against five tests.'),
        code(`def make(sort=True, touch=True, keep_max=True, last=True):
    def merge(intervals):
        items = sorted(intervals) if sort else intervals
        merged, current = [], None
        for start, end in items:
            if current is None:
                current = [start, end]
            elif start < current[1] or (touch and start == current[1]):
                current[1] = max(current[1], end) if keep_max else end
            else:
                merged.append(current)
                current = [start, end]
        if last and current is not None:
            merged.append(current)
        return merged
    return merge

right = make()
bugs = {'no sort': make(sort=False), 'touching': make(touch=False),
        'end = end': make(keep_max=False), 'no last': make(last=False)}
tests = {'plain': [[1, 3], [2, 4]], 'unsorted': [[5, 6], [1, 2]],
         'nested': [[1, 10], [2, 3]], 'touching': [[1, 2], [2, 3]],
         'empty': []}

def exposed(name):
    data = tests[name]
    return [bug for bug, f in bugs.items() if f(data) != right(data)]

print('plain', exposed('plain'))              # plain ['no last']
print('unsorted', exposed('unsorted'))        # unsorted ['no sort', 'no last']
print('nested', exposed('nested'))            # nested ['end = end', 'no last']
print('touching', exposed('touching'))        # touching ['touching', 'no last']
print('empty', exposed('empty'))              # empty []

caught = [bug for bug, f in bugs.items() if f(tests['plain']) == right(tests['plain'])]
print(len(caught), 'of', len(bugs), 'bugs survive the plain test')   # 3 of 4 bugs survive the plain test`),
        table(['Test', 'Exposes'], [
          ['plain', 'no last'],
          ['unsorted', 'no sort, no last'],
          ['nested', 'end = end, no last'],
          ['touching', 'touching, no last'],
          ['empty', 'none'],
        ], 'The output of the script above. The "plain" test alone lets three of the four bugs through.'),
        p('The empty test finds nothing **here** because every version happens to handle it. It still belongs in the set: it costs seconds, and it kills the common version that starts with `current = intervals[0]`.'),
        call('tip', 'Derive tests from the decisions', [
          p('Every comparison in your code is a decision. For `start <= current_end`, test a value just below, equal, and just above. For "sort first", give unsorted input. For "after the loop", make the answer depend on the last element.'),
        ]),
      ],
    },
    {
      id: 'debugging', title: 'Live debugging: a procedure', label: 'essential',
      blocks: [
        p('When a test fails in front of an interviewer, the tempting move is to change `<` to `<=` and hope. That is guessing: it can hide the bug on this input and leave it on others. Follow a procedure instead.'),
        list([
          '**State the failure:** input, expected output, actual output. "For [1, 3, 5] and target 5 I expect 2 and get −1."',
          '**Shrink** the input while it still fails. Fewer elements mean a shorter trace.',
          '**Recall the invariant:** what should be true at the top of each iteration?',
          '**Trace** until the first row where it is false. The bug is in the lines run just before that row.',
          '**Explain the cause** in one sentence, then change the code.',
          '**Retest** the failing input **and** the ones that passed before.',
        ], true),
        h('Bug 1: a search that misses the last element'),
        code(`def search(values, target):
    lo, hi = 0, len(values) - 1
    while lo < hi:
        mid = (lo + hi) // 2
        if values[mid] == target:
            return mid
        if values[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1

print(search([1, 3, 5], 3))                    # 1
print(search([1, 3, 5], 5))                    # -1`, 'Buggy. The first call passes, so a single test would have accepted it.'),
        p('**Shrink:** `search([5], 5)` also returns −1. One element is the smallest failing case. **Invariant:** "if the target is present, it is in `values[lo … hi]`, both ends included". **Trace** of `[1, 3, 5]`, target 5:'),
        table(['lo', 'hi', 'range still to check', 'what happens'], [
          ['0', '2', '1 3 5', 'mid 1, value 3 < 5, lo = 2'],
          ['2', '2', '5', '`lo < hi` is false: loop ends, returns −1'],
        ]),
        p('**Cause:** the range `[lo … hi]` with `lo == hi` still holds one candidate, but the condition stops there. The condition must match the meaning of `hi`: with an inclusive `hi`, continue while `lo <= hi`.'),
        code(`def search(values, target):
    lo, hi = 0, len(values) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if values[mid] == target:
            return mid
        if values[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1

print(search([1, 3, 5], 5), search([5], 5), search([], 5))    # 2 0 -1`, 'Fixed.'),
        h('Bug 2: a window that moves backwards'),
        p('Longest substring without a repeated character.'),
        code(`def longest_unique(text):
    last_seen, left, best = {}, 0, 0
    for right, ch in enumerate(text):
        if ch in last_seen:
            left = last_seen[ch] + 1
        last_seen[ch] = right
        best = max(best, right - left + 1)
    return best

print(longest_unique('abcabcbb'))              # 3
print(longest_unique('abba'))                  # 3`, 'Buggy: the correct answer for "abba" is 2.'),
        p('**Invariant:** "`text[left … right]` has no repeated character", so `left` must never move back. **Trace** of "abba":'),
        table(['right', 'ch', 'left after', 'window', 'best'], [
          ['0', 'a', '0', 'a', '1'],
          ['1', 'b', '0', 'ab', '2'],
          ['2', 'b', '2', 'b', '2'],
          ['3', 'a', '**1**', 'bba', '3'],
        ]),
        p('In the last row the window is "bba": the invariant is broken for the first time, and `left` went from 2 to 1. **Cause:** `last_seen[ch]` may point to a position already outside the window. **Fix:** move `left` only forwards.'),
        code(`def longest_unique(text):
    last_seen, left, best = {}, 0, 0
    for right, ch in enumerate(text):
        if ch in last_seen:
            left = max(left, last_seen[ch] + 1)
        last_seen[ch] = right
        best = max(best, right - left + 1)
    return best

print(longest_unique('abba'), longest_unique('abcabcbb'), longest_unique(''))   # 2 3 0`, 'Fixed.'),
        h('Bug 3: the last group disappears'),
        code(`def run_lengths(text):
    groups, count = [], 1
    for i in range(1, len(text)):
        if text[i] == text[i - 1]:
            count += 1
        else:
            groups.append((text[i - 1], count))
            count = 1
    return groups

print(run_lengths('aaab'))                     # [('a', 3)]`, "Buggy: ('b', 1) is missing."),
        p('A group is recorded only when a **different** character follows it. The last group has no follower. The same shape of bug appears in merging intervals, summing runs and tokenizing. Two fixes: record once more after the loop (and guard the empty string), or let the loop go one step past the end.'),
        code(`def run_lengths(text):
    groups, start = [], 0
    for end in range(1, len(text) + 1):
        if end == len(text) or text[end] != text[start]:
            groups.append((text[start], end - start))
            start = end
    return groups

print(run_lengths('aaab'))                     # [('a', 3), ('b', 1)]
print(run_lengths(''), run_lengths('z'))       # [] [('z', 1)]`, 'Fixed: end runs one past the last index, so every group is closed inside the loop.'),
        h('When you cannot find it by eye'),
        p('In a setting where you can run code, **compare against a slow, obviously correct version** on many tiny random inputs. This is called **random testing** (or differential testing). The first mismatch, kept small, is your failing input. Here it finds bug 2 without any insight:'),
        code(`import random

def buggy(text):
    last_seen, left, best = {}, 0, 0
    for right, ch in enumerate(text):
        if ch in last_seen:
            left = last_seen[ch] + 1
        last_seen[ch] = right
        best = max(best, right - left + 1)
    return best

def brute(text):
    n = len(text)
    return max((j - i for i in range(n) for j in range(i + 1, n + 1)
                if len(set(text[i:j])) == j - i), default=0)

def smallest_failure(trials=5000, seed=1):
    rng, found = random.Random(seed), None
    for _ in range(trials):
        text = ''.join(rng.choice('ab') for _ in range(rng.randint(0, 6)))
        if buggy(text) != brute(text) and (found is None or len(text) < len(found)):
            found = text
    return found

print(smallest_failure())                      # abba`),
        p('A two-letter alphabet and short strings are deliberate: bugs about repeats need repeats, and a short failure is easy to trace.'),
      ],
    },
    {
      id: 'stuck', title: 'Stuck, or running out of time', label: 'essential',
      blocks: [
        p('Being stuck is normal. What is judged is what you do then. Use this ladder, one step at a time, saying which step you are on.'),
        table(['Symptom', 'Next action'], [
          ['No idea at all', 'work a small example by hand and write down **what you did** at each step'],
          ['Only a slow idea', 'say it with its cost, then ask what work is repeated ([brute force to optimal](#brute-force-to-optimal))'],
          ['Idea, but the code will not come', 'write the outline with helper names and fill the easiest one'],
          ['A loop bound you cannot decide', 'write the invariant as a comment'],
          ['A detail you forgot', 'say so, use a clear placeholder, ask if it is acceptable'],
          ['Still nothing after a few minutes', 'ask a **specific** question: "I can find the best pair ending here if I know the smallest earlier value. Is that the right direction?"'],
        ]),
        p('**Short of time.** Decide what the interviewer can still learn from you, and protect that.'),
        list([
          '**Fifteen minutes left, no optimal idea:** implement the brute force. Working slow code shows more than an unfinished clever one.',
          '**Five minutes left, code unfinished:** finish the main path, mark the rest with a comment naming the case ("empty input: return []").',
          '**Two minutes left:** stop typing. State what works, what is missing, the complexity, and the test you would run next.',
        ]),
        call('warning', 'Never pretend', [
          p('Do not say "this works" about code you have not traced, and do not hide a known failure. "This fails when all values are negative; the fix is to start `best` at the first element" is a strong sentence, even with no time to type it.'),
        ]),
      ],
    },
  ],

  // E — visuals
  visuals: [
    { diagram: A([3, 7, 0, 0, 0, 2], [2, 3, 4], { wr: 2, rd: 5 }), caption: 'The invariant of move_zeros, just before read = 5 is processed: non-zeros, then zeros (highlighted), then the unread part. wr marks write, rd marks read.' },
    { diagram: A(['a', 'b', 'b', 'a'], [1, 2, 3], { L: 1, R: 3 }), caption: 'Bug 2 on "abba": left moved back to 1, so the window holds two b characters. L and R are left and right.' },
    { diagram: A([1, 3, 5], [2], { lo: 2, hi: 2 }), caption: 'Bug 1: one candidate is left (lo = hi), but the condition lo < hi stops the search.' },
  ],

  // F — code
  code: [
    {
      id: 'top-down', title: 'A top-down solution: valid Sudoku rows, columns and boxes',
      code: `def is_valid_board(board):                 # 9x9 lists, '.' means empty
    groups = rows(board) + columns(board) + boxes(board)
    return all(has_no_repeat(group) for group in groups)

def rows(board):
    return [list(row) for row in board]

def columns(board):
    return [list(column) for column in zip(*board)]

def boxes(board):
    return [[board[r + dr][c + dc] for dr in range(3) for dc in range(3)]
            for r in (0, 3, 6) for c in (0, 3, 6)]

def has_no_repeat(group):
    digits = [cell for cell in group if cell != '.']
    return len(digits) == len(set(digits))

empty = [['.'] * 9 for _ in range(9)]
print(is_valid_board(empty))                   # True
empty[0][0] = empty[1][1] = '5'                # same box, different row and column
print(is_valid_board(empty))                   # False`,
      walkthrough: [
        { lines: [1, 3], text: 'The whole plan: collect the 27 groups, check each. It can be read and approved before any helper exists.' },
        { lines: [5, 9], text: 'Rows are given. `zip(*board)` turns the columns into tuples.' },
        { lines: [11, 13], text: 'The top-left corner of a box is (r, c); the offsets walk its nine cells. This is the only index arithmetic, and it is isolated here.' },
        { lines: [15, 17], text: 'Empty cells are removed first, or the many dots would count as repeats.' },
        { lines: [19, 22], text: 'Two tests that target different things: the dot handling, and a clash that only the box rule can see.' },
      ],
      tests: [
        { input: 'is_valid_board([["."] * 9 for _ in range(9)])', expected: 'True' },
        { input: 'is_valid_board([["1", "1"] + ["."] * 7] + [["."] * 9 for _ in range(8)])', expected: 'False' },
        { input: 'is_valid_board([["1"] + ["."] * 8] * 2 + [["."] * 9 for _ in range(7)])', expected: 'False' },
      ],
    },
    {
      id: 'invariant-code', title: 'Writing from an invariant: remove duplicates from a sorted list',
      code: `def compact(values):                       # sorted list, changed in place
    write = 0                              # values[:write] = distinct values seen
    for value in values:
        if write == 0 or value != values[write - 1]:
            values[write] = value
            write += 1
    del values[write:]
    return write

data = [1, 1, 2, 2, 2, 3]
print(compact(data), data)                     # 3 [1, 2, 3]`,
      walkthrough: [
        { lines: [2, 2], text: 'The invariant, as a comment. It is true at the start: nothing seen, empty prefix.' },
        { lines: [4, 6], text: 'A value is new exactly when it differs from the last kept one, because equal values are adjacent in a sorted list. `write == 0` covers the first element.' },
        { lines: [7, 8], text: 'At the end everything has been seen, so the prefix is the answer. Writing never overtakes reading, so no unread value is destroyed.' },
      ],
      tests: [
        { input: 'compact([])', expected: '0' },
        { input: 'compact([7])', expected: '1' },
        { input: 'compact([2, 2, 2])', expected: '1' },
      ],
    },
    {
      id: 'harness', title: 'A tiny test harness you can type in two minutes',
      code: `def check(function, cases):
    failures = 0
    for args, expected in cases:
        actual = function(*args)
        if actual != expected:
            failures += 1
            print('FAIL', args, 'expected', expected, 'got', actual)
    return failures

def second_largest(values):                # second largest distinct value, or None
    distinct = sorted(set(values))
    return distinct[-2] if len(distinct) >= 2 else None

cases = [(([3, 1, 2],), 2), (([],), None), (([5],), None),
         (([4, 4, 4],), None), (([-1, -2],), -2)]
print(check(second_largest, cases))            # 0`,
      walkthrough: [
        { lines: [1, 8], text: 'Each case is a pair: the arguments as a tuple, and the expected value. A failure prints all three facts that the debugging procedure needs.' },
        { lines: [14, 16], text: 'Typical, empty, one element, all equal, negative: the set from the table above.' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'dry run of one loop over $n$ items', worst: '$O(n)$ rows', space: '—', why: 'One row per iteration. That is why the input is kept to 3–6 elements.' },
      { operation: 'random testing, $T$ trials of size ≤ $m$', worst: '$O(T · (f(m) + g(m)))$', space: '$O(m)$', why: 'Each trial runs both the fast and the slow version, of costs $f$ and $g$. A small $m$ keeps even a cubic brute force cheap.' },
      { operation: 'substring brute force used as the oracle', worst: '$O(n³)$', space: '$O(n)$', why: 'About n²/2 substrings, each turned into a set in up to n steps.' },
      { operation: 'sliding-window fix (bug 2)', worst: '$O(n)$', space: '$O(σ)$', why: 'One pass with constant expected work per character; the dict holds at most one entry per distinct character (σ of them).' },
    ],
    notes: [p('Testing time is part of the interview. A common division for a 45-minute round is a few minutes on understanding, a few on the approach, about half on code, and the rest on testing and follow-ups; real rounds differ, so ask if you are unsure.')],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'From outline to tested code: is it a palindrome, ignoring punctuation?', level: 'easy',
      problem: [p('Return whether a string reads the same both ways, counting only letters and digits and ignoring case.')],
      steps: [
        { text: '**Outline aloud.** "Keep the useful characters in lower case, then compare with the reverse." Ask: "Is O(n) extra memory acceptable?" Assume yes.' },
        { text: '**Write it:** build `cleaned` from the characters where `isalnum()` holds, lower-cased, then `return cleaned == cleaned[::-1]`.' },
        { text: '**Tests chosen by target:** "A man, a plan, a canal: Panama" (typical), "" (empty), ".," (nothing left after cleaning), "ab" (smallest false case), "0P" (a digit and a letter that are not equal).' },
        { text: '**Dry run** "ab": cleaned = [a, b], reversed = [b, a], so False. "." gives [] == [], so True. Is that what we want? **Ask**, do not assume; the usual convention is True.', state: A(['a', 'b'], [0, 1]) },
        { text: '**Follow-up:** O(1) memory. Two pointers from both ends that skip useless characters. The same tests apply unchanged, which is why you chose them by behaviour, not by implementation.' },
      ],
      takeaway: 'Choose tests from the specification; they survive a rewrite.',
    },
    {
      title: 'Debugging live: product of all other elements', level: 'medium',
      problem: [p('For each index return the product of all values except that one, without division. The first attempt returns wrong values: `left[i] = left[i-1] * values[i]` for the prefix products, starting from `left[0] = 1`. The suffix products are right.')],
      steps: [
        { text: '**State the failure.** For [2, 3, 4] expect [12, 8, 6]; the code gives [12, 12, 12]: `left` = [1, 3, 12] times `right` = [12, 4, 1].' },
        { text: '**Invariant.** "`left[i]` is the product of everything **before** index i", so `left` should be [1, 2, 6].', state: A([1, 2, 6], [0]) },
        { text: '**Trace.** The code computes `left[1] = left[0] * values[1]` = 3. The invariant says 2 = `values[0]`. First broken row: i = 1.' },
        { text: '**Cause.** The prefix includes the current element. **Fix:** `left[i] = left[i-1] * values[i-1]`. The suffix already follows the mirror image, `right[i] = right[i+1] * values[i+1]`.', state: A([2, 3, 4], [0], { i: 1 }) },
        { text: '**Retest** [2, 3, 4], then [0, 5] (expect [5, 0]) and [0, 0] (expect [0, 0]).' },
      ],
      takeaway: 'Name what each array cell means; the index in the update follows from the name.',
    },
    {
      title: 'Recovering with twelve minutes left', level: 'interview',
      problem: [p('You are on "longest subarray with sum at most k" with non-negative values. Your prefix-sum plus binary search idea has bugs and 12 minutes remain.')],
      steps: [
        { text: '**Say it.** "My current version is not correct yet. Rather than patch it, I would switch to a simpler method that works for non-negative values: a sliding window."' },
        { text: '**Outline:** grow `right`; while the sum exceeds k, shrink from `left`; record the length. Six lines.' },
        { text: '**Test** [2, 1, 3], k = 3: the window goes [2], [2, 1], then [3] after removing 2 and 1. Best length 2.', state: A([2, 1, 3], [0, 1], { L: 0, R: 1 }) },
        { text: '**Say the limit:** "With negative values the window argument fails, because removing an element may raise the sum. Then I would return to prefix sums."' },
      ],
      takeaway: 'Switching to a simpler correct method is progress, if you say why it is correct and where it stops being correct.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Changing operators until the test passes', blocks: [p('A fix without a cause often moves the failure elsewhere. In bug 1, changing only `hi = mid - 1` to `hi = mid` with `while lo < hi` looks plausible and still misses `[5]`.')] },
    { kind: 'misconception', title: '"I read my code, so I tested it"', blocks: [p('Reading confirms what you intended. A dry run computes what the lines do. Only the table with values counts.')] },
    { kind: 'edge-case', title: 'Code after the loop', blocks: [p('Any loop that emits something when a group ends must handle the final group. Use a test whose answer is in the last position.')] },
    { kind: 'interview-pitfall', title: 'Silent typing for ten minutes', blocks: [p('The interviewer cannot credit a plan they never heard. Say the outline before writing, and a sentence at each new block ([explaining your reasoning](#communicating)).')] },
    { kind: 'interview-pitfall', title: 'Optimising names or style before it works', blocks: [p('Get a correct version first. Rename and tidy while you dry run, when you are reading each line anyway.')] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'two-pointers', note: 'The read/write pattern is the standard example of coding from an invariant.' },
    { pattern: 'sliding-window', note: 'A window bug is usually a pointer that moves backwards or a count that is not undone.' },
    { pattern: 'binary-search', note: 'The bounds and the loop condition must agree; decide what `hi` means first.' },
    { pattern: 'stack', note: 'Parsing problems benefit most from helpers such as `read_number`.' },
  ],

  // K — problems
  problems: [
    {
      id: 'interview-code/summary-ranges', title: 'Summarize sorted numbers as ranges', level: 'beginner', patterns: ['two-pointers'],
      statement: [p('Given a sorted list of **distinct** integers, return the smallest list of ranges covering exactly these numbers. A range of one number is `"a"`; a longer run is `"a->b"`.')],
      examples: [{ input: 'nums = [0, 1, 2, 4, 5, 7]', output: "['0->2', '4->5', '7']" }],
      constraints: ['$0 ≤ n ≤ 10⁵$', 'Values are distinct and ascending, possibly negative.'],
      hints: [
        'When does a range end?',
        'At the last element, or when the next number is not one larger.',
        'Remember where the current range started and close it inside the loop for every case, including the last.',
      ],
      bruteForce: {
        idea: 'For every number without a predecessor, walk forward by searching the list.',
        code: `def summary_ranges(nums):
    result = []
    for start in nums:
        if start - 1 not in nums:          # linear search in a list
            end = start
            while end + 1 in nums:
                end += 1
            result.append(str(start) if start == end else f'{start}->{end}')
    return result`,
        time: '$O(n²)$: each membership test scans the list', space: '$O(1)$ beyond the output',
      },
      optimized: {
        idea: 'One pass; `start` marks the first index of the current run, which is closed when the next value is not consecutive.',
        code: `def summary_ranges(nums):
    result, start = [], 0
    for i in range(len(nums)):
        if i + 1 == len(nums) or nums[i + 1] != nums[i] + 1:
            first, last = nums[start], nums[i]
            result.append(str(first) if first == last else f'{first}->{last}')
            start = i + 1
    return result`,
        time: '$O(n)$', space: '$O(1)$ beyond the output',
      },
      whyItWorks: [p('**Invariant:** before processing index `i`, `nums[start … i]` is consecutive and all earlier numbers are already in `result` as maximal ranges. The run is closed exactly when it cannot be extended, so each range is maximal. The condition `i + 1 == len(nums)` closes the final run inside the loop (bug 3 cannot occur), and short-circuit evaluation protects the index.')],
      tests: [
        { input: 'summary_ranges([0, 1, 2, 4, 5, 7])', expected: "['0->2', '4->5', '7']" },
        { input: 'summary_ranges([])', expected: '[]' },
        { input: 'summary_ranges([-3, -2, 0])', expected: "['-3->-2', '0']" },
        { input: 'summary_ranges([5])', expected: "['5']" },
      ],
    },
    {
      id: 'interview-code/roman-to-integer', title: 'Roman numeral to integer', level: 'easy', patterns: ['hash-counting'],
      statement: [p('Convert a valid Roman numeral to an integer. Symbols I, V, X, L, C, D, M are 1, 5, 10, 50, 100, 500, 1000. A smaller symbol before a larger one is subtracted (`IV` = 4, `XC` = 90).')],
      examples: [{ input: "s = 'MCMXCIV'", output: '1994' }],
      constraints: ['$1 ≤ len(s) ≤ 15$', 'The numeral is valid, value in 1 … 3999.'],
      hints: [
        'Add the values left to right. When does that give the wrong total?',
        'A symbol is subtracted exactly when the **next** symbol is larger.',
        'Guard the last symbol, which has no next one.',
      ],
      bruteForce: {
        idea: 'Generate the numeral of every number from 1 to 3999 and find the match.',
        code: `def to_roman(n):
    pairs = [(1000, 'M'), (900, 'CM'), (500, 'D'), (400, 'CD'), (100, 'C'),
             (90, 'XC'), (50, 'L'), (40, 'XL'), (10, 'X'), (9, 'IX'),
             (5, 'V'), (4, 'IV'), (1, 'I')]
    out = []
    for value, symbol in pairs:
        while n >= value:
            out.append(symbol)
            n -= value
    return ''.join(out)

def roman_to_int(s):
    return next(n for n in range(1, 4000) if to_roman(n) == s)`,
        time: '$O(1)$ for bounded input but up to 3999 conversions', space: '$O(1)$',
      },
      optimized: {
        idea: 'One pass, subtracting a symbol that is smaller than its successor.',
        code: `VALUE = {'I': 1, 'V': 5, 'X': 10, 'L': 50, 'C': 100, 'D': 500, 'M': 1000}

def roman_to_int(s):
    total = 0
    for i, symbol in enumerate(s):
        value = VALUE[symbol]
        if i + 1 < len(s) and value < VALUE[s[i + 1]]:
            total -= value
        else:
            total += value
    return total`,
        time: '$O(len(s))$', space: '$O(1)$: the table has seven entries',
      },
      whyItWorks: [p('In a valid numeral the symbols are non-increasing in value except for the six subtractive pairs, and in each of those the smaller symbol stands directly before the larger one. So "smaller than the next" identifies exactly the symbols that subtract.')],
      tests: [
        { input: "roman_to_int('III')", expected: '3' },
        { input: "roman_to_int('IV')", expected: '4' },
        { input: "roman_to_int('MCMXCIV')", expected: '1994' },
        { input: "roman_to_int('MMMCMXCIX')", expected: '3999' },
      ],
    },
    {
      id: 'interview-code/atoi', title: 'String to 32-bit integer', level: 'medium', patterns: ['two-pointers'],
      statement: [p('Parse an integer from the start of a string: skip leading spaces, read an optional `+` or `-`, then read digits until the first non-digit. With no digits, return 0. Clamp the result to the range −2³¹ … 2³¹ − 1.')],
      examples: [{ input: "s = '   -42abc'", output: '-42' }],
      constraints: ['$0 ≤ len(s) ≤ 200$', 'Any printable ASCII characters.'],
      hints: [
        'List the stages in order; each consumes some characters.',
        'Keep one index `i` that only moves forward.',
        'Treat "no digits" as the natural result of an empty loop: value stays 0.',
      ],
      bruteForce: {
        idea: 'Try every prefix (after the spaces) and keep the longest one that has the right shape.',
        code: `def my_atoi(s):
    text = s.lstrip(' ')
    best = 0
    for end in range(1, len(text) + 1):
        prefix = text[:end]
        body = prefix[1:] if prefix[0] in '+-' else prefix
        if body and all(c in '0123456789' for c in body):
            best = int(prefix)
    return max(-2**31, min(best, 2**31 - 1))`,
        time: '$O(n²)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'One index moving forward through three stages: spaces, sign, digits.',
        code: `def my_atoi(s):
    i, n, sign, value = 0, len(s), 1, 0
    while i < n and s[i] == ' ':
        i += 1
    if i < n and s[i] in '+-':
        sign = -1 if s[i] == '-' else 1
        i += 1
    while i < n and s[i] in '0123456789':
        value = value * 10 + int(s[i])
        i += 1
    return max(-2**31, min(sign * value, 2**31 - 1))`,
        time: '$O(n)$', space: '$O(1)$ apart from the integer',
      },
      whyItWorks: [p('Each stage starts where the previous one stopped and every index test comes before the character test, so no read is out of range. Digits are tested with an explicit list rather than `isdigit()`, which also accepts characters such as superscript digits that `int` rejects. Python integers do not overflow, so clamping once at the end is correct; in a fixed-width language the check must happen **before** each multiplication ([edge cases](#edge-cases-and-traps)).')],
      tests: [
        { input: "my_atoi('42')", expected: '42' },
        { input: "my_atoi('   -42abc')", expected: '-42' },
        { input: "my_atoi('')", expected: '0' },
        { input: "my_atoi('+-12')", expected: '0' },
        { input: "my_atoi('words 9')", expected: '0' },
        { input: "my_atoi('-91283472332')", expected: '-2147483648' },
        { input: "my_atoi('2147483648')", expected: '2147483647' },
      ],
    },
    {
      id: 'interview-code/text-justification', title: 'Justify text into lines', level: 'hard', patterns: ['two-pointers', 'greedy'],
      statement: [p('Given words and a line width `width`, pack as many words as fit on each line (greedily), and pad each line to exactly `width` characters. Spread spaces between words as evenly as possible, giving the extra ones to the **left** gaps. A line with one word, and the **last** line, are left-aligned.')],
      examples: [{ input: "words = ['This', 'is', 'an', 'example', 'of', 'text', 'justification.'], width = 16", output: "['This    is    an', 'example  of text', 'justification.  ']" }],
      constraints: ['$1 ≤ len(words) ≤ 300$', '$1 ≤ len(word) ≤ width ≤ 100$'],
      hints: [
        'Separate two decisions: which words go on a line, and how a line is padded.',
        'Words fit if their total length plus one space per gap is at most `width`.',
        'For `gaps` gaps and `spaces` spaces, `divmod(spaces, gaps)` gives the base size and how many left gaps get one more.',
      ],
      bruteForce: {
        idea: 'Pad by repeatedly adding one space to the next gap, cycling from the left.',
        code: `def justify(words, width):
    lines, line = [], []
    for word in words:
        if line and len(' '.join(line + [word])) > width:
            lines.append(line)
            line = []
        line.append(word)
    result = []
    for full in lines:
        parts = list(full)
        gap = 0
        while len(full) > 1 and len(' '.join(parts)) < width:
            parts[gap] += ' '
            gap = (gap + 1) % (len(full) - 1)
        result.append(' '.join(parts).ljust(width))
    result.append(' '.join(line).ljust(width))      # the unfinished last line
    return result`,
        time: '$O(n · width²)$ in the worst case: every added space rebuilds the line', space: '$O(total length)$',
      },
      optimized: {
        idea: 'A main function that splits the words into lines, and one helper that pads a line.',
        code: `def justify(words, width):
    lines, line, letters = [], [], 0
    for word in words:
        if letters + len(word) + len(line) > width:    # len(line) = gaps needed
            lines.append(pad(line, letters, width))
            line, letters = [], 0
        line.append(word)
        letters += len(word)
    lines.append(' '.join(line).ljust(width))          # last line: left-aligned
    return lines

def pad(line, letters, width):
    if len(line) == 1:
        return line[0].ljust(width)
    base, extra = divmod(width - letters, len(line) - 1)
    pieces = []
    for i, word in enumerate(line[:-1]):
        pieces.append(word + ' ' * (base + (i < extra)))
    return ''.join(pieces) + line[-1]`,
        time: '$O(total characters output)$', space: '$O(total characters output)$',
      },
      whyItWorks: [p('`line` with `letters` letters can take `word` if letters + the word + one space per existing word fits, which is the test with `len(line)` gaps. The first word always fits since no word exceeds `width`, so `pad` never receives an empty line. In `pad`, the gap sizes are `base + 1` for the first `extra` gaps and `base` for the rest, so they add to exactly `width − letters` and differ by at most one, larger on the left.')],
      tests: [
        { input: "justify(['This', 'is', 'an', 'example', 'of', 'text', 'justification.'], 16)", expected: "['This    is    an', 'example  of text', 'justification.  ']" },
        { input: "justify(['What', 'must', 'be', 'acknowledgment', 'shall', 'be'], 16)", expected: "['What   must   be', 'acknowledgment  ', 'shall be        ']" },
        { input: "justify(['a'], 1)", expected: "['a']" },
        { input: "justify(['a', 'b', 'c'], 1)", expected: "['a', 'b', 'c']" },
      ],
    },
    {
      id: 'interview-code/column-title', title: 'Spreadsheet column title', level: 'interview', patterns: ['math'],
      statement: [p('Column 1 is `A`, column 26 is `Z`, column 27 is `AA`, column 28 is `AB`, and so on. Return the title of column `number`. Explain what differs from ordinary base 26.')],
      examples: [{ input: 'number = 701', output: "'ZY'" }],
      constraints: ['$1 ≤ number ≤ 2³¹ − 1$'],
      hints: [
        'Ordinary base 26 has digits 0 … 25. Which digits does this system have?',
        'The digits are 1 … 26: there is no zero.',
        'Subtract 1 before each `divmod` so that 1 … 26 map to 0 … 25.',
      ],
      bruteForce: {
        idea: 'Count upwards from A, incrementing the title like an odometer.',
        code: `def column_title(number):
    title = ['A']
    for _ in range(number - 1):
        i = len(title) - 1
        while i >= 0 and title[i] == 'Z':
            title[i] = 'A'
            i -= 1
        if i < 0:
            title.insert(0, 'A')
        else:
            title[i] = chr(ord(title[i]) + 1)
    return ''.join(title)`,
        time: '$O(number)$, amortized $O(1)$ per increment', space: '$O(log number)$',
      },
      optimized: {
        idea: 'Peel digits from the right, shifting by one each time.',
        code: `def column_title(number):
    letters = []
    while number > 0:
        number, digit = divmod(number - 1, 26)
        letters.append(chr(ord('A') + digit))
    return ''.join(reversed(letters))`,
        time: '$O(log₂₆ number)$', space: '$O(log₂₆ number)$',
      },
      whyItWorks: [p('The number with digits d_k … d_0, each in 1 … 26, is Σ dᵢ · 26ⁱ. So the last digit satisfies (number − 1) mod 26 = d_0 − 1, and (number − 1) // 26 is the number formed by the remaining digits. That is what one `divmod` returns; induction on the number of digits gives the rest. Without the `− 1`, column 26 gives remainder 0, which has no letter: that is the bug an interviewer expects to see found by the test 26.')],
      tests: [
        { input: 'column_title(1)', expected: "'A'" },
        { input: 'column_title(26)', expected: "'Z'" },
        { input: 'column_title(27)', expected: "'AA'" },
        { input: 'column_title(701)', expected: "'ZY'" },
        { input: 'column_title(702)', expected: "'ZZ'" },
        { input: 'column_title(703)', expected: "'AAA'" },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'trace', id: 'kc-trace', prompt: [p('What does this print? Trace it as a table.')], code: `def f(values):
    write = 0
    for value in values:
        if value % 2 == 0:
            values[write] = value
            write += 1
    return values

print(f([1, 2, 3, 4, 5]))`, answer: '[2, 4, 3, 4, 5]', why: 'The evens 2 and 4 are copied to positions 0 and 1. The rest of the list keeps its old values: nothing truncates it.' },
      { type: 'truefalse', id: 'kc-random', prompt: [p('If 1,000 random tests with long lists of large random numbers pass, ties and duplicates have been tested well.')], answer: false, why: 'Large random values almost never repeat. To test duplicates, draw from a tiny set such as 0 … 2.' },
      { type: 'mcq', id: 'kc-first', prompt: [p('A test fails during the interview. What do you do first?')], options: [
        yes('State the input, the expected output and the actual output.', 'It fixes the target, lets the interviewer help, and prevents guessing.'),
        no('Change the comparison operator near the loop and rerun.', 'Guessing may mask the failure without removing its cause.'),
        no('Rewrite the function with a different algorithm.', 'You throw away working parts before knowing what is wrong.'),
        no('Add more test cases.', 'You already have a failing one; more tests do not explain it.'),
      ] },
    ],
    mcqs: [
      { type: 'mcq', id: 'mcq-invariant', prompt: [p('For `while lo < hi` with `hi = len(values)` (one past the end), which invariant fits?')], options: [
        yes('The answer lies in values[lo] … values[hi − 1], or is "not present".', 'A half-open range [lo, hi) is empty exactly when lo == hi, which matches the condition.'),
        no('The answer lies in values[lo] … values[hi], both included.', 'values[len(values)] does not exist, and the range would still hold one item when the loop stops.'),
        no('lo is always the answer.', 'Only after the loop ends, and only for suitable updates.'),
        no('hi − lo grows by one each step.', 'A search must shrink the range.'),
      ] },
      { type: 'mcq', id: 'mcq-testset', prompt: [p('A function returns the longest run of equal values. Which single test is most likely to expose "record the run only when it ends at a different value"?')], options: [
        yes('[1, 2, 2]', 'The longest run is at the end, so it is never recorded and the answer is 1.'),
        no('[2, 2, 1]', 'The run of 2s is followed by a different value and is recorded.'),
        no('[]', 'Good for crashes, but there is no run to lose.'),
        no('[1, 2, 3]', 'Every run has length 1, so the initial value 1 hides the bug.'),
      ] },
      { type: 'mcq', id: 'mcq-short', prompt: [p('Twelve minutes remain and your efficient solution is broken. The best move is usually to:')], options: [
        yes('Say so, implement a simpler correct method, and describe the faster one.', 'Working code plus an honest account gives the most evidence of skill.'),
        no('Keep patching silently.', 'The interviewer learns nothing and you may finish with nothing that works.'),
        no('Say the code works and move to follow-ups.', 'A traced counterexample would then cost your credibility.'),
        no('Delete everything and explain the theory only.', 'You lose the parts that do work.'),
      ] },
      { type: 'complexity', id: 'cx-brute', prompt: [p('Cost of this oracle for a string of length n?')], code: `def oracle(text):
    n = len(text)
    return max((j - i for i in range(n) for j in range(i + 1, n + 1)
                if len(set(text[i:j])) == j - i), default=0)`, options: [
        yes('$O(n³)$', 'About n²/2 slices, each sliced and turned into a set in time proportional to its length.'),
        no('$O(n²)$', 'That ignores the cost of building each slice and set.'),
        no('$O(n log n)$', 'There are already about n²/2 pairs (i, j).'),
        no('$O(2ⁿ)$', 'Only substrings are examined, not subsets.'),
      ] },
    ],
    conceptual: [
      { id: 'con-procedure', question: 'Describe how you debug a failing interview solution, and why each step is there.',
        modelAnswer: [p('State input, expected and actual so the goal is clear. Shrink the input to make the trace short. Recall the invariant so that there is something to compare against. Trace to the first row where it is false: the fault is in the lines just executed. Explain the cause before editing, so that the fix is not a guess. Rerun the failing test and the earlier passing tests, because a fix can break another case.')],
        rubric: ['States the failure.', 'Uses an invariant to locate the first wrong step.', 'Retests old cases.'] },
      { id: 'con-tests', question: 'You have time for four tests of a function that merges two sorted lists. Choose them and say what each targets.',
        modelAnswer: [p('[1, 4] and [2, 3]: interleaving, the basic logic. [] and [1]: empty input, no out-of-range read. [1, 2] and [3, 4]: one list runs out first, which checks that the remainder is appended. [2, 2] and [2]: equal values, none lost or duplicated.')],
        rubric: ['An empty case.', 'A leftover-tail case.', 'A duplicate case.', 'Each with its reason.'] },
      { id: 'con-helpers', question: 'When does splitting a solution into helpers help in an interview, and when does it hurt?',
        modelAnswer: [p('It helps when a step has its own edge cases, is repeated, or can be postponed, because the main function then shows the plan and each part can be checked alone. It hurts when the helper is a single obvious expression, or when it needs most of the local variables passed in and out, which adds code and new places for mistakes.')],
        rubric: ['A real benefit.', 'A real cost.'] },
    ],
    codingExercises: [
      { id: 'ex-evens', prompt: [p('The function below should keep only the even numbers **in place** and return the list, but it returns leftover values. Write a correct `keep_even(values)`; state the invariant in a comment.')],
        starterCode: `def keep_even(values):
    write = 0
    for value in values:
        if value % 2 == 0:
            values[write] = value
            write += 1
    return values`,
        solution: `def keep_even(values):
    write = 0                          # values[:write] = evens read so far
    for value in values:
        if value % 2 == 0:
            values[write] = value
            write += 1
    del values[write:]                 # drop the stale tail
    return values`,
        tests: [{ input: 'keep_even([1, 2, 3, 4, 5])', expected: '[2, 4]' }, { input: 'keep_even([])', expected: '[]' }, { input: 'keep_even([1, 3])', expected: '[]' }, { input: 'keep_even([-2, 0])', expected: '[-2, 0]' }] },
      { id: 'ex-runs', prompt: [p('Write `longest_run(values)`: the length of the longest block of equal neighbouring values (0 for an empty list). Test it with a run at the end.')],
        starterCode: `def longest_run(values):
    pass  # your code here`,
        solution: `def longest_run(values):
    best = start = 0
    for end, value in enumerate(values):
        if value != values[start]:
            start = end
        best = max(best, end - start + 1)   # record on every step
    return best`,
        tests: [{ input: 'longest_run([])', expected: '0' }, { input: 'longest_run([7])', expected: '1' }, { input: 'longest_run([1, 2, 2])', expected: '2' }, { input: 'longest_run([3, 3, 3, 1])', expected: '3' }] },
    ],
    masteryChallenge: {
      id: 'interview-code/integer-to-words', title: 'Integer to English words', level: 'interview', patterns: ['math', 'divide-and-conquer'],
      statement: [p('Return the English words for a non-negative integer below 2³¹: 1234567 is "One Million Two Hundred Thirty Four Thousand Five Hundred Sixty Seven". No "and", no hyphens, single spaces. **Challenge:** write it top-down in under 25 minutes, then choose six tests that each target a different mistake.')],
      examples: [{ input: 'num = 12345', output: "'Twelve Thousand Three Hundred Forty Five'" }],
      constraints: ['$0 ≤ num ≤ 2³¹ − 1$'],
      hints: [
        'English reads numbers in groups of three digits: billions, millions, thousands, ones.',
        'Write one helper for a number below 1000; the main function calls it once per non-zero group.',
        '0 is a special case; numbers below 20 have their own names.',
      ],
      bruteForce: {
        idea: 'One recursive function over a table of named units, largest first.',
        code: `SMALL = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight',
         'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen',
         'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen']
TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy',
        'Eighty', 'Ninety']
UNITS = [(10**9, 'Billion'), (10**6, 'Million'), (1000, 'Thousand'), (100, 'Hundred')]

def words(n):
    for size, name in UNITS:
        if n >= size:
            rest = words(n % size)
            head = words(n // size) + [name]
            return head + rest
    if n >= 20:
        return [TENS[n // 10]] + words(n % 10)
    return [SMALL[n]] if n else []

def number_to_words(num):
    return ' '.join(words(num)) or 'Zero'`,
        time: '$O(log num)$', space: '$O(log num)$',
      },
      optimized: {
        idea: 'The same cost, structured the way it is spoken: a three-digit helper and a loop over groups, which is easier to check piece by piece.',
        code: `SMALL = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight',
         'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen',
         'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen']
TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy',
        'Eighty', 'Ninety']

def number_to_words(num):
    if num == 0:
        return 'Zero'
    words = []
    for size, name in ((10**9, 'Billion'), (10**6, 'Million'), (1000, 'Thousand'), (1, '')):
        group = num // size % 1000
        if group:
            words += below_thousand(group)
            if name:
                words.append(name)
    return ' '.join(words)

def below_thousand(n):
    words = []
    if n >= 100:
        words += [SMALL[n // 100], 'Hundred']
        n %= 100
    if n >= 20:
        words.append(TENS[n // 10])
        n %= 10
    if n:
        words.append(SMALL[n])
    return words`,
        time: '$O(1)$ for num < 2³¹: four groups', space: '$O(1)$',
      },
      whyItWorks: [p('Every integer below 10¹² splits uniquely into four groups g₃ g₂ g₁ g₀ of three digits, and English names each non-zero group followed by its unit. `below_thousand` handles hundreds, then tens (20 and above), then the remaining 1 … 19, leaving no case twice. Words are collected in a list and joined once, so no double space or trailing space can appear. Good targets: 0, 20 and 21 (tens boundary), 13 (teens), 100 (hundred with nothing after), 1000000 (empty groups), 2147483647 (maximum).')],
      tests: [
        { input: 'number_to_words(0)', expected: "'Zero'" },
        { input: 'number_to_words(13)', expected: "'Thirteen'" },
        { input: 'number_to_words(20)', expected: "'Twenty'" },
        { input: 'number_to_words(100)', expected: "'One Hundred'" },
        { input: 'number_to_words(1000000)', expected: "'One Million'" },
        { input: 'number_to_words(1000010)', expected: "'One Million Ten'" },
        { input: 'number_to_words(2147483647)', expected: "'Two Billion One Hundred Forty Seven Million Four Hundred Eighty Three Thousand Six Hundred Forty Seven'" },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      '**Top-down:** write the main function first, naming helpers you fill in later.',
      '**Names** say what a value is, so wrong lines look wrong.',
      '**Invariant first:** it fixes the start values, the loop condition, the updates and the answer.',
      '**Dry run** as a table of values computed from the code, not from intention.',
      '**Six tests:** typical, empty, one element, all equal, answer at the edge, extreme values.',
      '**Debug:** state the failure, shrink, find the first broken invariant, explain, fix, retest.',
      '**Stuck:** hand-run an example, outline with helpers, ask a specific question. **Out of time:** say what works and what does not.',
    ],
    complexity: [
      { operation: 'one dry run', worst: '$O(n)$ rows', space: '—', why: 'One row per iteration; keep n small.' },
      { operation: 'random testing', worst: '$O(T · (f + g))$', space: '$O(m)$', why: 'Both versions run on every trial.' },
    ],
    templates: [
      { id: 'tpl-harness', title: 'Test table and random comparison', code: `import random

def check(function, cases):
    return [(args, want, function(*args))
            for args, want in cases if function(*args) != want]

def compare(fast, slow, make_input, trials=2000, seed=1):
    rng = random.Random(seed)
    for _ in range(trials):
        data = make_input(rng)
        if fast(list(data)) != slow(list(data)):
            return data                    # first failing input
    return None` },
      { id: 'tpl-compact', title: 'Read/write loop from its invariant', code: `def keep(values, wanted):
    write = 0                              # values[:write] = kept so far
    for value in values:
        if wanted(value):
            values[write] = value
            write += 1
    del values[write:]
    return values` },
    ],
  },

  flashcards: [
    { id: 'fc-topdown', front: 'What do you type first in a multi-step problem?', back: 'The main function, calling helpers that do not exist yet.' },
    { id: 'fc-inv', front: 'Four things a loop invariant decides?', back: 'Initial values, loop condition, updates, and how to read the answer.' },
    { id: 'fc-tests', front: 'Six test targets?', back: 'Typical, empty, one element, all equal, answer at the edge, extreme values.' },
    { id: 'fc-debug', front: 'First two debugging steps?', back: 'State input, expected and actual; then shrink the input.' },
    { id: 'fc-last', front: 'A group is recorded when a different item follows. What is the bug?', back: 'The final group is never recorded.' },
    { id: 'fc-time', front: 'Two minutes left, unfinished code?', back: 'Stop typing; state what works, what is missing, the cost and the next test.' },
  ],
};
