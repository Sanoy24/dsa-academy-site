// Chapter · Mock Interviews [Essential]. Data only (schema v1).
// Builds on choosing-patterns, interview-code and communicating.
// Contents: one scoring rubric (five dimensions, scale 1–4, weights, gate); how to run a mock alone
// or with a partner; four full rounds with timed dialogue, interviewer notes, code and scores (one
// goes badly and is recovered, one has follow-ups). Static diagrams only.

const p = (text) => ({ t: 'p', text });
const h = (text) => ({ t: 'h', text });
const code = (src, caption) => ({ t: 'code', code: src, ...(caption ? { caption } : {}) });
const table = (head, rows, caption) => ({ t: 'table', head, rows, ...(caption ? { caption } : {}) });
const call = (tone, title, blocks) => ({ t: 'callout', tone, title, blocks });
const list = (items, ordered) => ({ t: 'list', items, ...(ordered ? { ordered: true } : {}) });
const no = (text, why) => ({ text, correct: false, why });
const yes = (text, why) => ({ text, correct: true, why });
// Dialogue lines: [minute, speaker, words]
const talk = (lines) => list(lines.map(([time, who, words]) => `**${time} · ${who}:** ${words}`));
const notes = (items) => call('note', 'Interviewer’s notes', [list(items)]);
const scores = (rows, total, verdict) => table(['Dimension (weight)', 'Score', 'Evidence from this round'], rows, `Weighted total ${total}: ${verdict}.`);

export default {
  schemaVersion: 1,
  id: 'mock-interviews',

  // A — objectives
  objectives: [
    'Run a timed mock interview alone or with a partner, with a fixed structure.',
    'Score a round on five dimensions using **observable evidence**, and combine the scores into one number.',
    'Act as an interviewer: give hints in steps, record what you saw, and debrief without rescuing too early.',
    'Recover when your first approach is wrong, and handle follow-up questions.',
    'Turn a score into a specific practice plan for the weakest dimension.',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'choosing-patterns': 'You need to read signals from a problem statement and limits and pick a data structure or pattern.',
    'interview-code': 'You need top-down code, a small targeted test set and the debugging procedure.',
    'communicating': 'You need to narrate decisions, state complexity with reasons and use hints.',
  },

  // C — intro
  intro: [
    p('Athletes do not meet their first match on the day of the championship. They play practice matches under the real rules, watch the recording and work on the one thing that cost them points. A **mock interview** is your practice match: a timed problem, spoken aloud, judged by a written rubric.'),
    p('Its value lies in the parts that solving problems alone never trains: talking while thinking, starting before you are sure, noticing your own bug with someone watching, and stopping on time.'),
    { t: 'predict', prompt: 'A candidate writes a perfect optimal solution in silence, never tests it, and answers "it is fast" when asked for the complexity. Do they get the top score on the rubric below? Answer yes or no.', accept: ['no'], explain: '**No.** Three of the five dimensions (testing, communication and complexity, and part of understanding) have nothing to credit. Correct code is necessary, not sufficient.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'rubric', title: 'The scoring rubric', label: 'essential',
      blocks: [
        p('This rubric is a **practice tool** of this course. Companies use their own criteria and wording, which differ, so treat a score as feedback on habits, not as a forecast of a particular result.'),
        p('[How Coding Interviews Work](#how-interviews-work) listed four headings: problem solving, coding, verification and communication. Here problem solving is split in two, **understanding** and **approach**, because they are practised differently.'),
        p('Score each of the five dimensions **1 to 4**. Pick the highest level whose evidence you actually observed.'),
        table(['Dimension (weight)', '1', '2', '3', '4'], [
          ['**U** Understanding (15%)', 'solves a different problem', 'right problem, but starts without checking it, or misses a key constraint', 'restates, and checks it with a useful question or example', 'as 3, and finds an ambiguity or limit that changes the design'],
          ['**A** Approach (25%)', 'no workable method', 'brute force only, or the key idea came only after a direction or a stronger hint', 'efficient method, at most a light hint; costs correct', 'efficient without hints, justifies correctness unasked'],
          ['**C** Code (25%)', 'does not solve the main case', 'largely right, but a bug in the key step was left in or found only at the end', 'correct and readable after fixing small slips', 'correct first time, clean names and structure'],
          ['**T** Testing (15%)', 'no test', 'runs only the given example', 'traces an example and an edge case', 'as 3, unprompted, and the tests reach every branch and boundary'],
          ['**S** Speaking (20%)', 'silent, or cannot say costs', 'partial narration, costs without reasons', 'clear narration, costs with reasons', 'as 3, compares trade-offs and uses feedback well'],
        ]),
        h('Combining'),
        { t: 'formula', text: 'total = 0.15·U + 0.25·A + 0.25·C + 0.15·T + 0.20·S', caption: 'The weights add to 1, so the total also lies between 1.00 and 4.00.' },
        table(['Total', 'Verdict'], [
          ['3.50 – 4.00', 'strong pass'],
          ['3.00 – 3.49', 'pass'],
          ['2.50 – 2.99', 'borderline'],
          ['below 2.50', 'not yet'],
        ]),
        p('**The gate:** if **any** dimension scores 1, the verdict is at most "borderline", whatever the total. A round with no working code is not a pass however well it was narrated.'),
        p('The calculation in Python, using integer hundredths so that no float rounding decides a verdict:'),
        code(`WEIGHTS = {'U': 15, 'A': 25, 'C': 25, 'T': 15, 'S': 20}

def total_hundredths(scores):
    return sum(WEIGHTS[k] * scores[k] for k in WEIGHTS)

def verdict(scores):
    points = total_hundredths(scores)
    if points >= 350:
        label = 'strong pass'
    elif points >= 300:
        label = 'pass'
    elif points >= 250:
        label = 'borderline'
    else:
        label = 'not yet'
    if 1 in scores.values() and points >= 300:
        label = 'borderline'
    return f'{points / 100:.2f}', label

def card(u, a, c, t, s):
    return verdict({'U': u, 'A': a, 'C': c, 'T': t, 'S': s})

print(card(4, 3, 4, 3, 4))          # ('3.60', 'strong pass')
print(card(2, 2, 3, 3, 3))          # ('2.60', 'borderline')
print(card(4, 4, 3, 3, 3))          # ('3.40', 'pass')
print(card(3, 3, 2, 2, 3))          # ('2.60', 'borderline')
print(card(4, 4, 1, 3, 4))          # ('3.10', 'borderline')`, 'The first four lines are the four rounds below. The last shows the gate.'),
      ],
    },
    {
      id: 'running', title: 'How to run a mock', label: 'essential',
      blocks: [
        p('A mock has no introductions and no closing questions, so all 45 minutes are work. In a real 45-minute round those take roughly ten minutes ([the budget](#how-interviews-work)); set the timer to 35 to practise that. A suggested budget for the full 45:'),
        table(['Minutes', 'Phase'], [
          ['0 – 5', 'restate, questions, examples'],
          ['5 – 12', 'approach, cost, agreement'],
          ['12 – 30', 'code'],
          ['30 – 40', 'test and fix'],
          ['40 – 45', 'follow-ups'],
        ]),
        h('Alone'),
        list([
          'Choose a problem you have **not seen**: draw from the practice sets of this course without reading the hints, or ask a friend to pick.',
          'Set a timer. Open a plain editor without autocompletion, and speak every decision aloud.',
          'Record yourself (voice is enough). Do not run the code until the timer ends.',
          'After a short break, listen back and score each dimension **from the recording**, quoting what you said. Then run the code.',
          'Write one sentence: "next time I will …", about the lowest dimension.',
        ], true),
        h('With a partner'),
        p('One plays interviewer, one candidate; swap afterwards. The interviewer needs a solved copy of the problem and this sheet.'),
        table(['Interviewer does', 'Why'], [
          ['reads the statement, then says little', 'the candidate must drive'],
          ['notes times and quotes, not opinions', 'evidence for scoring'],
          ['gives hints in **steps**: a question, then a direction, then the idea', 'so the score can reflect how much help was needed'],
          ['waits about a minute of silence before the first hint', 'thinking is allowed'],
          ['asks "what happens with …?" instead of "that is wrong"', 'lets the candidate find the bug'],
          ['debriefs: scores, two strengths, one priority', 'feedback that can be acted on'],
        ]),
        p('Keep a hint log: each hint with its time and level. A question about the candidate’s own work ("what is repeated?") is a **light** hint. Pointing at where to look ("what is left after you take the cards?") is a **direction**. Naming the technique is a **strong** hint.'),
      ],
    },
    {
      id: 'round-1', title: 'Round 1: one edit apart (a strong round)', label: 'essential',
      blocks: [
        p('**Problem given:** "Given two strings, return whether you can turn one into the other with **exactly one** edit: insert, delete or replace a single character."'),
        talk([
          ['00:00', 'Interviewer', 'reads the statement.'],
          ['00:40', 'You', '"Exactly one, so equal strings are False? Case sensitive? Any length, including empty?"'],
          ['01:30', 'Interviewer', '"Yes, False. Case sensitive. Length up to 10⁵."'],
          ['02:00', 'You', '"Examples: pale, ple is True (one delete); pale, bake is False (two replaces); \'\' and a is True."'],
          ['04:00', 'You', '"A table of edit distances is O(n·m), about 10¹⁰ here. But we only ask about distance one. If lengths differ by more than 1, stop. Otherwise find the first mismatch; after it the rest must match exactly."'],
          ['05:30', 'Interviewer', '"Why is looking at the first mismatch enough?"'],
          ['05:45', 'You', '"Before it the strings agree, so no edit is needed there. The single edit must fix this position: replace it if lengths are equal, otherwise skip one character of the longer string. Then everything left must be identical, because no edit remains."'],
          ['07:00', 'You', '"Plan: make s the shorter one, then one loop. O(n) time; slices copy, O(n) space, and I can index instead if you prefer."'],
          ['15:00', 'You', 'finishes the code, naming the convention as it goes.'],
          ['17:00', 'You', '"Tests: equal strings, empty and a, a longer string with the extra letter at the end, two replacements." Traces each.'],
          ['22:00', 'Interviewer', '"Now you have a dictionary of 100,000 words and many queries: which words are one edit from q?"'],
          ['23:00', 'You', '"Comparing q with every word costs 10⁵ comparisons per query. I would index each word under itself and under each string made by deleting one character. For q, look up the same keys, then verify the candidates with this function. A substitution gives a shared deletion at the same position; an insertion or deletion makes one word a deletion of the other."'],
          ['27:00', 'You', '"The index holds L + 1 keys per word of length L, each of length about L: O(N·L²) characters. A query makes L + 1 lookups plus the checks of the candidates."'],
        ]),
        code(`def one_edit_apart(s, t):
    if abs(len(s) - len(t)) > 1 or s == t:
        return False
    if len(s) > len(t):
        s, t = t, s                      # s is never the longer one
    for i in range(len(s)):
        if s[i] != t[i]:
            if len(s) == len(t):
                return s[i + 1:] == t[i + 1:]     # replace
            return s[i:] == t[i + 1:]             # insert into s
    return len(t) == len(s) + 1          # the extra letter is at the end

print(one_edit_apart('pale', 'ple'), one_edit_apart('pale', 'bake'))   # True False
print(one_edit_apart('', 'a'), one_edit_apart('abc', 'abc'))           # True False`, 'The solution written in the round.'),
        code(`def build_index(words):
    index = {}
    for word in words:
        for key in neighbours(word):
            index.setdefault(key, set()).add(word)
    return index

def neighbours(word):                    # the word and every single deletion
    return {word} | {word[:i] + word[i + 1:] for i in range(len(word))}

def one_edit_words(index, query):
    candidates = set()
    for key in neighbours(query):
        candidates |= index.get(key, set())
    return sorted(w for w in candidates if is_one_edit(w, query))

def is_one_edit(a, b):
    if a == b or abs(len(a) - len(b)) > 1:
        return False
    if len(a) == len(b):
        return sum(x != y for x, y in zip(a, b)) == 1
    short, long = sorted((a, b), key=len)
    return any(long[:i] + long[i + 1:] == short for i in range(len(long)))

index = build_index(['pale', 'ple', 'bake', 'pales', 'sale'])
print(one_edit_words(index, 'pale'))     # ['pales', 'ple', 'sale']`, 'The follow-up, written out after the round.'),
        notes([
          'Asked about equality, case and size before designing: that fixed the "exactly one" trap.',
          'Rejected the quadratic table with a number from the limits.',
          'Correctness argument given when asked; follow-up structured without help.',
        ]),
        scores([
          ['U (15%)', '4', 'asked the question that changes the answer on equal strings'],
          ['A (25%)', '3', 'efficient, but the why came only when asked'],
          ['C (25%)', '4', 'correct first time; shorter-string convention stated'],
          ['T (15%)', '3', 'targeted tests, traced; no letter missing mid-word, so one `return` was never reached'],
          ['S (20%)', '4', 'narrated, costs with reasons, offered the index instead of slices'],
        ], '0.60 + 0.75 + 1.00 + 0.45 + 0.80 = 3.60', 'strong pass'),
      ],
    },
    {
      id: 'round-2', title: 'Round 2: cards from the ends (goes badly, recovered)', label: 'essential',
      blocks: [
        p('**Problem given:** "Cards lie in a row with positive values. Take exactly k cards, each from the left or the right end. What is the largest total?"'),
        talk([
          ['00:00', 'You', '"So each turn I take an end." Starts straight away: "Greedy: always take the larger end." Codes it.'],
          ['06:00', 'Interviewer', '"Try [1, 100, 3, 2] with k = 2."'],
          ['07:00', 'You', 'traces: takes 2, then 3, total 5. "But taking 1 then 100 gives 101. So greedy is wrong: a small card can hide a big one. I did not check that; let me step back."'],
          ['09:00', 'You', '"Recursion: try both ends at each of k turns. That is up to 2^k paths; with k = 10⁵ that is far too slow, but it is correct."'],
          ['11:00', 'Interviewer', '"Before improving the search, what is left after you have taken the cards?"'],
          ['12:00', 'You', 'long pause, then: "A block in the middle! Whatever order I take, the cards left are n − k **consecutive** cards. So I maximise the total by minimising the sum of a block of length n − k."'],
          ['14:00', 'You', '"A sliding window of fixed size n − k. Each card enters and leaves the window at most once, so O(n) time; I keep two sums, so O(1) space."'],
          ['21:00', 'You', 'finishes, with `smallest = 0`.'],
          ['22:00', 'You', '"Test [1, 100, 3, 2], k = 2: windows 101, 103, 5, so the answer should be 106 − 5 = 101. My code gives 106: smallest stays 0, because every window is positive. It must start at the first window."'],
          ['25:00', 'You', '"Edges: k = n leaves an empty block of size 0, sum 0, answer is the total. k = 0 leaves everything, answer 0." Checks both.'],
          ['29:00', 'Interviewer', '"Could you do it from the taken side instead?"'],
          ['30:00', 'You', '"Yes: start with the k left cards and swap them one by one for right cards, keeping the maximum. O(k) instead of O(n)."'],
        ]),
        code(`def max_score(cards, k):
    size = len(cards) - k                  # length of the block left behind
    window = sum(cards[i] for i in range(size))
    smallest = window                      # not 0: all windows are positive
    for right in range(size, len(cards)):
        window += cards[right] - cards[right - size]
        smallest = min(smallest, window)
    return sum(cards) - smallest

print(max_score([1, 100, 3, 2], 2))        # 101
print(max_score([5, 4, 3], 3))             # 12
print(max_score([5, 4, 3], 0))             # 0`, 'The recovered solution.'),
        { t: 'figure', diagram: { kind: 'array', values: [1, 100, 3, 2], highlight: [2, 3] }, caption: 'With k = 2 the block left behind has n − k = 2 cards. The smallest such block is [3, 2].' },
        notes([
          'Coded before testing the idea; greedy stated without a reason.',
          'Accepted the counterexample calmly and explained **why** greedy fails: the best sign of the round.',
          'Needed a direction hint (think of what remains), then finished alone, found own initialisation bug.',
        ]),
        scores([
          ['U (15%)', '2', 'right problem, but no question or example before coding'],
          ['A (25%)', '2', 'first method wrong; key idea came after a direction'],
          ['C (25%)', '3', 'correct after one self-found fix'],
          ['T (15%)', '3', 'traced, found the bug, checked k = 0 and k = n'],
          ['S (20%)', '3', 'recovered openly and explained; early narration thin'],
        ], '0.30 + 0.50 + 0.75 + 0.45 + 0.60 = 2.60', 'borderline'),
        call('tip', 'What one habit would have changed it', [
          p('Ten seconds of "greedy takes the larger end; can a small card hide a big one?" would have found [1, 100, 3, 2] before any code. A recovered round shows resilience; an unnecessary wrong turn still costs time and points.'),
        ]),
      ],
    },
    {
      id: 'round-3', title: 'Round 3: board game (follow-ups)', label: 'essential',
      blocks: [
        p('**Problem given:** "A board has squares 1 to n. Each turn you roll 1 to 6 and move forward that many. Some squares have a ladder or snake that moves you elsewhere. What is the fewest rolls from 1 to n?"'),
        talk([
          ['00:00', 'You', '"Do I apply a jump only once, or does landing on a ladder’s top which starts another ladder jump again? Must the roll not pass n? Can the answer be impossible?"'],
          ['02:00', 'Interviewer', '"Once. Rolls beyond n are not allowed. Yes, return −1."'],
          ['04:00', 'You', '"Squares are vertices, each roll is an edge of cost 1: the fewest rolls is a shortest path in an unweighted graph, so **breadth-first search**. Greedy on the farthest jump fails, because a shorter move may reach a better ladder."'],
          ['06:00', 'You', '"O(n) squares × 6 edges, so O(n) time and space. Coding."'],
          ['17:00', 'You', '"Trace n = 10 with a ladder 2 → 9: one roll of 1 to reach 2, land on 9, then one roll to 10. My check stops at `square + die >= n`, so it refuses that last roll; it must be `> n`. Fixed: 2 rolls. A snake over every square 2 to 7 back to 1 should give −1."'],
          ['22:00', 'Interviewer', '"Also return the squares visited."'],
          ['23:00', 'You', '"Store for each square the square it was reached from, then walk back from n and reverse. Same complexity."'],
          ['28:00', 'Interviewer', '"Now you may pay one coin to climb a ladder, or stay at its foot. Snakes are free. Fewest rolls with at most c coins?"'],
          ['29:00', 'You', '"The state becomes (square, coins left): a square reached with more coins is not the same situation. BFS over n·(c + 1) states, at most 12 moves from each, so O(n·(c + 1))."'],
        ]),
        code(`from collections import deque

def min_rolls(n, jumps):                  # jumps: {from_square: to_square}
    rolls = {1: 0}
    queue = deque([1])
    while queue:
        square = queue.popleft()
        if square == n:
            return rolls[square]
        for die in range(1, 7):
            if square + die > n:
                break
            landing = jumps.get(square + die, square + die)    # once
            if landing not in rolls:
                rolls[landing] = rolls[square] + 1
                queue.append(landing)
    return -1

print(min_rolls(10, {2: 9}))                             # 2
print(min_rolls(10, {s: 1 for s in range(2, 8)}))        # -1
print(min_rolls(1, {}))                                  # 0`, 'The solution written in the round.'),
        code(`from collections import deque

def shortest_route(n, jumps):
    parent = {1: None}
    queue = deque([1])
    while queue:
        square = queue.popleft()
        if square == n:
            route = []
            while square is not None:
                route.append(square)
                square = parent[square]
            return route[::-1]
        for die in range(1, 7):
            if square + die > n:
                break
            landing = jumps.get(square + die, square + die)
            if landing not in parent:
                parent[landing] = square
                queue.append(landing)
    return []

print(shortest_route(10, {2: 9}))                        # [1, 9, 10]`, 'Follow-up 1: parents record the route.'),
        notes([
          'Asked about chaining and overshooting: both change the answer.',
          'Named BFS with its justification and dismissed greedy with a reason.',
          'Both follow-ups answered by changing the state, not by restarting.',
        ]),
        scores([
          ['U (15%)', '4', 'questions on chaining, overshoot and impossibility'],
          ['A (25%)', '4', 'BFS justified, greedy refuted, no hints'],
          ['C (25%)', '3', 'correct; small slip in the bounds check, fixed while tracing'],
          ['T (15%)', '3', 'two traced tests; did not test n = 1'],
          ['S (20%)', '3', 'clear, costs with reasons; compared no trade-offs'],
        ], '0.60 + 1.00 + 0.75 + 0.45 + 0.60 = 3.40', 'pass'),
      ],
    },
    {
      id: 'round-4', title: 'Round 4: hiring workers (hard, short of time)', label: 'essential',
      blocks: [
        p('**Problem given:** "Worker i has a quality q[i] and a minimum wage w[i]. Hire exactly k. Wages must be proportional to quality within the group, and nobody may get less than their minimum. Find the least total cost."'),
        talk([
          ['00:00', 'You', '"Proportional means there is one price per unit of quality?"'],
          ['01:00', 'Interviewer', '"Yes."'],
          ['06:00', 'You', '"Then the price must be at least w/q for every hired worker, so it is the **largest** such ratio in the group. Cost = that ratio × total quality."'],
          ['10:00', 'You', '"Trying every group of k is exponential. If I sort workers by ratio and fix the worker who sets the price, I should pick the k − 1 smallest qualities among those before."'],
          ['14:00', 'Interviewer', '"And how do you keep those smallest qualities?"'],
          ['16:00', 'You', '"A heap holding at most k qualities, evicting the **largest**. In Python I push negated values."'],
          ['33:00', 'You', 'finishes; the code pushes `q`, not `-q`.'],
          ['36:00', 'You', '"Test q = [10, 20, 5], w = [70, 50, 30], k = 2: I expect 105 and get 150." Traces the heap: after the third worker it removed quality 5, the smallest.'],
          ['40:00', 'You', '"The heap is a min-heap: I must push −q and add the popped (negative) value to the total." Fixes it.'],
          ['43:00', 'You', '"105 now. I have not tested k = 1 or equal ratios. The sort and n heap operations each cost O(n log n) time at most; space O(n)."'],
        ]),
        code(`import heapq

def min_cost_buggy(quality, wage, k):
    workers = sorted((w / q, q) for q, w in zip(quality, wage))
    heap, total, best = [], 0, float('inf')
    for ratio, q in workers:
        heapq.heappush(heap, q)                # min-heap: wrong end
        total += q
        if len(heap) > k:
            total -= heapq.heappop(heap)       # drops the smallest
        if len(heap) == k:
            best = min(best, ratio * total)
    return best

print(min_cost_buggy([10, 20, 5], [70, 50, 30], 2))     # 150.0`, 'The bug as written: the answer should be 105.0.'),
        code(`import heapq

def min_cost(quality, wage, k):
    workers = sorted((w / q, q) for q, w in zip(quality, wage))
    heap, total, best = [], 0, float('inf')
    for ratio, q in workers:
        heapq.heappush(heap, -q)               # largest quality on top
        total += q
        if len(heap) > k:
            total += heapq.heappop(heap)       # popped value is negative
        if len(heap) == k:
            best = min(best, ratio * total)
    return best

print(min_cost([10, 20, 5], [70, 50, 30], 2))             # 105.0
print(min_cost([3, 1, 10, 10, 1], [4, 8, 2, 2, 7], 3))    # 30.666666666666664
print(min_cost([4], [8], 1))                              # 8.0`, 'Fixed. The values are floats: compare them with a tolerance.'),
        call('proof', 'Why sorting by ratio and keeping the smallest qualities works', [
          p('Any group costs R · Q, where R is the largest ratio in it and Q its total quality. Process workers by increasing ratio. For the worker with ratio R, the cheapest group in which they set the price takes, besides them, the k − 1 smallest qualities among the earlier workers. The heap holds the k smallest qualities seen so far. If the current worker is among them, this is exactly that group. If they are not (they were evicted at once), the heap holds k earlier workers whose total is smaller and whose price is at most R, so the recorded value is at most that of any group priced by the current worker, and it is achievable because paying at rate R satisfies them all.'),
        ]),
        notes([
          'Found the key formulation alone and justified it: strong.',
          'Code took long; the heap direction was decided aloud and then not implemented.',
          'Testing found the bug, but only one test; no time for follow-ups.',
        ]),
        scores([
          ['U (15%)', '3', 'asked the one question that fixes the model'],
          ['A (25%)', '3', 'efficient, with a light question about the heap'],
          ['C (25%)', '2', 'bug survived until a late test'],
          ['T (15%)', '2', 'only the given example was traced; the listed gaps were honest'],
          ['S (20%)', '3', 'clear reasoning and honest about what was untested'],
        ], '0.45 + 0.75 + 0.50 + 0.30 + 0.60 = 2.60', 'borderline'),
        p('The one priority: practise **coding a decision immediately after saying it**, and trace a second input before time runs out.'),
      ],
    },
  ],

  // E — visuals
  visuals: [
    { diagram: { kind: 'linked-list', values: ['ask', 'plan', 'code', 'test', 'more'] }, caption: 'The five phases of a round: questions, plan, code, tests, follow-ups.' },
    { diagram: { kind: 'grid', cells: [['R1', '4', '3', '4', '3', '4'], ['R2', '2', '2', '3', '3', '3'], ['R3', '4', '4', '3', '3', '3'], ['R4', '3', '3', '2', '2', '3']] }, caption: 'The four rounds, columns U, A, C, T, S. Weighted totals 3.60, 2.60, 3.40, 2.60.' },
    { diagram: { kind: 'grid', cells: [['U', '15%'], ['A', '25%'], ['C', '25%'], ['T', '15%'], ['S', '20%']] }, caption: 'The weights: approach and code carry half of the score together.' },
  ],

  // F — code
  code: [
    {
      id: 'mock-kit', title: 'A mock kit: draw a problem and keep time',
      code: `import random

PHASES = [(0, 'questions and examples'), (5, 'approach and cost'),
          (12, 'code'), (30, 'test and fix'), (40, 'follow-ups')]

def phase_at(minute):
    name = PHASES[0][1]
    for start, label in PHASES:
        if minute >= start:
            name = label
    return name

def draw(problem_ids, done, seed=None):
    fresh = [pid for pid in problem_ids if pid not in done]
    if not fresh:
        return None
    return random.Random(seed).choice(fresh)

pool = ['two-sum', 'merge-intervals', 'word-search']
print(phase_at(0), '|', phase_at(29))     # questions and examples | code
print(draw(pool, {'two-sum', 'word-search'}))    # merge-intervals
print(draw(pool, set(pool)))              # None`,
      walkthrough: [
        { lines: [3, 4], text: 'The phase budget as data: the start minute of each phase. Change the numbers to match your round length.' },
        { lines: [6, 11], text: 'The last phase whose start has passed is the current one.' },
        { lines: [13, 17], text: 'Choose only problems you have not done; `seed` makes a draw repeatable.' },
      ],
      tests: [
        { input: 'phase_at(40)', expected: "'follow-ups'" },
        { input: 'phase_at(5)', expected: "'approach and cost'" },
        { input: 'draw([], set())', expected: 'None' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'round 1: `one_edit_apart`', worst: '$O(n)$', space: '$O(n)$ for slices', why: 'One pass to the first mismatch, then one suffix comparison.' },
      { operation: 'round 1 follow-up: deletion index', worst: 'build $O(N · L²)$', space: '$O(N · L²)$', why: 'Each of N words produces L + 1 keys of length at most L; each key costs O(L) to build and hash.' },
      { operation: 'round 2: `max_score`', worst: '$O(n)$', space: '$O(1)$', why: 'One sum, one sliding window.' },
      { operation: 'round 3: `min_rolls`', worst: '$O(n)$', space: '$O(n)$', why: 'Each square enters the queue at most once and tries six moves.' },
      { operation: 'round 4: `min_cost`', worst: '$O(n log n)$', space: '$O(n)$', why: 'The sort, plus n heap operations on at most k + 1 items.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Scoring a short transcript', level: 'medium',
      problem: [p('A candidate solves "two sum": restates it and asks about duplicates; proposes a dict after a question from the interviewer about repeated work; writes correct code; runs the given example only; explains steps but says just "O(n)". Score it.')],
      steps: [
        { text: '**U = 3:** restated and asked a useful question; no ambiguity found that changes the design beyond that.' },
        { text: '**A = 3:** efficient method after one light hint.' },
        { text: '**C = 4:** correct first time with clean names (the transcript says nothing contrary).' },
        { text: '**T = 2:** only the given example.' },
        { text: '**S = 2:** narration present, but the cost came without a reason.' },
        { text: '**Total:** 0.15·3 + 0.25·3 + 0.25·4 + 0.15·2 + 0.20·2 = 0.45 + 0.75 + 1.00 + 0.30 + 0.40 = 2.90: **borderline**. The cheapest improvements are T and S, both habits.', state: { kind: 'array', values: [3, 3, 4, 2, 2], highlight: [3, 4] } },
      ],
      takeaway: 'Correct code alone can land at borderline; testing and justification are worth real weight.',
    },
    {
      title: 'From scores to a practice plan', level: 'hard',
      problem: [p('After four mocks your averages are U 3.5, A 2.5, C 3.0, T 2.0, S 3.0. What do you practise?')],
      steps: [
        { text: '**Weighted average:** 0.15·3.5 + 0.25·2.5 + 0.25·3.0 + 0.15·2.0 + 0.20·3.0 = 0.525 + 0.625 + 0.75 + 0.30 + 0.60 = 2.80.' },
        { text: '**Gain per level:** raising a dimension by one level adds its weight: A +0.25, C +0.25, U +0.15, T +0.15, S +0.20.' },
        { text: '**Two targets:** A (weight 0.25, at 2.5) and T (lowest score, and cheap to change). For A: for each new problem write the brute force, then the repeated work, before looking for a pattern. For T: write five targeted inputs before running anything.' },
        { text: '**Check again** after four more mocks, not after one: a single round is noisy.' },
      ],
      takeaway: 'Pick the improvement by weight and ease, and measure over several rounds.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Mocking only problems you know', blocks: [p('A recalled solution scores high and teaches nothing. Draw from problems you have not seen, or at least not solved in the last weeks.')] },
    { kind: 'misconception', title: '"I passed the problem, so I passed the interview"', blocks: [p('The rubric has five dimensions. A silent, untested correct answer can be borderline.')] },
    { kind: 'interview-pitfall', title: 'Interviewer who rescues', blocks: [p('A partner who fills every silence removes the practice. Wait, then give the smallest hint that restarts progress, and write it down.')] },
    { kind: 'interview-pitfall', title: 'Scoring from memory and mood', blocks: [p('Score against the table with quotes. "It felt fine" and "it was a disaster" are both usually wrong.')] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'sliding-window', note: 'Round 2: invert the question to find a fixed-size window.' },
    { pattern: 'bfs', note: 'Round 3: fewest moves means breadth-first search; extend the state for follow-ups.' },
    { pattern: 'top-k', note: 'Round 4: keep the k smallest with a max-heap.' },
    { pattern: 'two-pointers', note: 'Round 1: first mismatch, then compare the tails.' },
  ],

  // K — problems
  problems: [
    {
      id: 'mock-interviews/monotonic-array', title: 'Is the list monotonic?', level: 'beginner', patterns: ['two-pointers'],
      statement: [p('Return whether a list never decreases or never increases. **Mock drill (10 minutes):** ask about equal neighbours and short lists before coding.')],
      examples: [{ input: 'values = [1, 2, 2, 3]', output: 'True' }],
      constraints: ['$0 ≤ n ≤ 10⁵$', 'Integers.'],
      hints: [
        'When is a list of length 0 or 1 monotonic?',
        'Track two facts while scanning: has it gone up, has it gone down.',
        'It fails only if both happened.',
      ],
      bruteForce: {
        idea: 'Compare with the sorted list in both directions.',
        code: `def is_monotonic(values):
    return values == sorted(values) or values == sorted(values, reverse=True)`,
        time: '$O(n log n)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'One pass, two flags.',
        code: `def is_monotonic(values):
    up = down = False
    for i in range(1, len(values)):
        if values[i] > values[i - 1]:
            up = True
        elif values[i] < values[i - 1]:
            down = True
    return not (up and down)`,
        time: '$O(n)$', space: '$O(1)$',
      },
      whyItWorks: [p('A list is non-decreasing exactly when no adjacent pair goes down, and non-increasing when none goes up. It is monotonic if at least one holds, that is, unless both kinds of step occur. Empty and one-element lists have no pairs and are monotonic.')],
      tests: [
        { input: 'is_monotonic([1, 2, 2, 3])', expected: 'True' },
        { input: 'is_monotonic([6, 5, 4, 4])', expected: 'True' },
        { input: 'is_monotonic([1, 3, 2])', expected: 'False' },
        { input: 'is_monotonic([])', expected: 'True' },
        { input: 'is_monotonic([2, 2, 2])', expected: 'True' },
      ],
    },
    {
      id: 'mock-interviews/plant-flowers', title: 'Plant flowers without neighbours', level: 'easy', patterns: ['greedy'],
      statement: [p('A flowerbed is a list of 0 (empty) and 1 (planted); no two planted plots may touch. Return whether `n` more flowers can be planted. **Mock drill (15 minutes):** argue why planting as early as possible is safe.')],
      examples: [{ input: 'bed = [1, 0, 0, 0, 1], n = 1', output: 'True' }],
      constraints: ['$1 ≤ len(bed) ≤ 2·10⁴$', 'The input already obeys the rule.', '$0 ≤ n ≤ len(bed)$'],
      hints: [
        'When is a plot free to use?',
        'Both neighbours (if they exist) and the plot itself must be empty.',
        'Plant greedily from the left and count.',
      ],
      bruteForce: {
        idea: 'Recursively try planting or skipping each plot and keep the maximum.',
        code: `def can_plant(bed, n):
    def most(i, previous):
        if i >= len(bed):
            return 0
        if bed[i] == 1:
            return most(i + 1, 1)
        best = most(i + 1, 0)
        right = bed[i + 1] if i + 1 < len(bed) else 0
        if previous == 0 and right == 0:
            best = max(best, 1 + most(i + 1, 1))
        return best
    return most(0, 0) >= n`,
        time: '$O(2^n)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Greedy scan, planting in every free plot.',
        code: `def can_plant(bed, n):
    plots = list(bed)
    for i in range(len(plots)):
        left = plots[i - 1] if i > 0 else 0
        right = plots[i + 1] if i + 1 < len(plots) else 0
        if n > 0 and plots[i] == left == right == 0:
            plots[i] = 1
            n -= 1
    return n == 0`,
        time: '$O(len(bed))$', space: '$O(len(bed))$ for the copy',
      },
      whyItWorks: [p('Exchange argument. Let i be the first plot greedy plants, and take a largest valid planting. Greedy planted nothing before i, so every plot before i was unusable from the start (planted, or next to a fixed flower). The largest planting therefore adds nothing before i either, and plot i − 1 stays empty in it. If it does not use i and has a flower at i + 1 (one that is not fixed in the input), move that flower to i: the count is unchanged and nothing touches. If it has no flower at i + 1 either, it could have added one at i, so it was not largest. So some largest planting uses i; repeat on the rest. The copy avoids mutating the caller’s list.')],
      tests: [
        { input: 'can_plant([1, 0, 0, 0, 1], 1)', expected: 'True' },
        { input: 'can_plant([1, 0, 0, 0, 1], 2)', expected: 'False' },
        { input: 'can_plant([0], 1)', expected: 'True' },
        { input: 'can_plant([0, 0, 0, 0, 0], 3)', expected: 'True' },
        { input: 'can_plant([1], 0)', expected: 'True' },
      ],
    },
    {
      id: 'mock-interviews/count-and-say', title: 'Count and say', level: 'medium', patterns: ['two-pointers'],
      statement: [p('The sequence starts with `"1"`. Each next term reads out the previous one in runs: "1" is "one 1" → `"11"`, then "two 1s" → `"21"`, then `"1211"`. Return term `n`. **Mock drill (20 minutes):** state the cost in terms of the length of the output.')],
      examples: [{ input: 'n = 4', output: "'1211'" }],
      constraints: ['$1 ≤ n ≤ 30$'],
      hints: [
        'Write a helper that reads one term.',
        'Each run becomes its length followed by its digit.',
        'Remember the last run.',
      ],
      bruteForce: {
        idea: 'Build each term by appending to a string while counting.',
        code: `def count_and_say(n):
    term = '1'
    for _ in range(n - 1):
        result, count = '', 1
        for i in range(1, len(term) + 1):
            if i < len(term) and term[i] == term[i - 1]:
                count += 1
            else:
                result = result + str(count) + term[i - 1]
                count = 1
        term = result
    return term`,
        time: '$O(total length²)$ in the worst case, if each concatenation copies', space: '$O(length of term n)$',
      },
      optimized: {
        idea: 'Group runs and collect the pieces in a list.',
        code: `def count_and_say(n):
    term = '1'
    for _ in range(n - 1):
        term = read(term)
    return term

def read(term):
    pieces, start = [], 0
    for end in range(1, len(term) + 1):
        if end == len(term) or term[end] != term[start]:
            pieces.append(str(end - start) + term[start])
            start = end
    return ''.join(pieces)`,
        time: '$O(sum of the lengths of the terms)$', space: '$O(length of term n)$',
      },
      whyItWorks: [p('`read` scans one past the end, so the final run is closed inside the loop. Applying it n − 1 times to "1" follows the definition. Each character of each term is processed once. CPython often makes `+=` on a string fast in place, but that is an implementation detail; joining a list is the reliable linear way.')],
      tests: [
        { input: 'count_and_say(1)', expected: "'1'" },
        { input: 'count_and_say(4)', expected: "'1211'" },
        { input: 'count_and_say(6)', expected: "'312211'" },
      ],
    },
    {
      id: 'mock-interviews/count-atoms', title: 'Count atoms in a formula', level: 'hard', patterns: ['stack', 'hash-counting'],
      statement: [p('Given a chemical formula such as `"K4(ON(SO3)2)2"`, return the counts in the form `"K4N2O14S4"`: element names (one upper-case letter, then lower-case letters) in alphabetical order, each followed by its count if greater than 1. Groups in parentheses may have a multiplier. **Mock drill (35 minutes):** write helpers for reading a name and a number first.')],
      examples: [{ input: "formula = 'Mg(OH)2'", output: "'H2MgO2'" }],
      constraints: ['$1 ≤ len(formula) ≤ 1000$', 'The formula is valid; total counts fit in 32 bits.'],
      hints: [
        'A multiplier applies to everything inside the parentheses before it.',
        'Use a stack of counters: "(" pushes a new one.',
        'On ")", read the number, multiply the top counter and merge it into the one below.',
      ],
      bruteForce: {
        idea: 'Recursive descent that returns a fully expanded list of atoms for every group.',
        code: `def count_atoms(formula):
    def number(i):
        j = i
        while j < len(formula) and formula[j].isdigit():
            j += 1
        return (int(formula[i:j]) if j > i else 1), j

    def group(i):
        atoms = []
        while i < len(formula) and formula[i] != ')':
            if formula[i] == '(':
                inner, i = group(i + 1)
                times, i = number(i + 1)
            else:
                j = i + 1
                while j < len(formula) and formula[j].islower():
                    j += 1
                inner = [formula[i:j]]
                times, i = number(j)
            atoms += inner * times
        return atoms, i

    atoms = group(0)[0]
    parts = []
    for name in sorted(set(atoms)):
        c = atoms.count(name)
        parts.append(name + (str(c) if c > 1 else ''))
    return ''.join(parts)`,
        time: '$O(T·e)$ for T expanded atoms and e distinct names, plus expansion; T can be far larger than the input', space: '$O(T)$',
      },
      optimized: {
        idea: 'Stack of dicts: merge multiplied counts instead of expanding.',
        code: `def count_atoms(formula):
    def number(i):
        j = i
        while j < len(formula) and formula[j].isdigit():
            j += 1
        return (int(formula[i:j]) if j > i else 1), j

    stack, i = [{}], 0
    while i < len(formula):
        c = formula[i]
        if c == '(':
            stack.append({})
            i += 1
        elif c == ')':
            times, i = number(i + 1)
            inner = stack.pop()
            for name, count in inner.items():
                stack[-1][name] = stack[-1].get(name, 0) + count * times
        else:
            j = i + 1
            while j < len(formula) and formula[j].islower():
                j += 1
            name = formula[i:j]
            count, i = number(j)
            stack[-1][name] = stack[-1].get(name, 0) + count
    parts = []
    for name in sorted(stack[0]):
        count = stack[0][name]
        parts.append(name + (str(count) if count > 1 else ''))
    return ''.join(parts)`,
        time: '$O(n²)$ worst case (merging dicts at deep nesting) plus $O(e log e)$', space: '$O(n)$',
      },
      whyItWorks: [p('**Invariant:** `stack[i]` holds the counts of the atoms seen so far inside the i-th currently open group. A "(" opens a new one; a ")" closes it, applies its multiplier and adds it to the parent. Because addition and multiplication by a constant can be applied group by group, no expansion is needed. Each merge handles at most the names in the inner group, at most n of them, over at most n closings, hence the quadratic bound; typical formulas are far cheaper.')],
      tests: [
        { input: "count_atoms('H2O')", expected: "'H2O'" },
        { input: "count_atoms('Mg(OH)2')", expected: "'H2MgO2'" },
        { input: "count_atoms('K4(ON(SO3)2)2')", expected: "'K4N2O14S4'" },
        { input: "count_atoms('Be32')", expected: "'Be32'" },
        { input: "count_atoms('((H))')", expected: "'H'" },
      ],
    },
    {
      id: 'mock-interviews/top-voted', title: 'Who was leading at time t?', level: 'interview', patterns: ['binary-search', 'hash-counting', 'design'],
      statement: [p('Vote i is for candidate `persons[i]` at time `times[i]` (strictly increasing). Build a structure that answers `leader(t)`: the candidate with the most votes among those cast at times ≤ t; on a tie, the one voted for most recently. **Mock drill (30 minutes):** there are many queries, so discuss preprocessing against query time.')],
      examples: [{ input: 'persons = [0, 1, 1, 0, 0, 1, 0], times = [0, 5, 10, 15, 20, 25, 30], queries = [3, 12, 25, 15, 24, 8]', output: '[0, 1, 1, 0, 0, 1]' }],
      constraints: ['$1 ≤ n ≤ 5000$', '`times` strictly increasing.', '$times[0] ≤ t$', 'Up to $10⁴$ queries.'],
      hints: [
        'The leader changes only at vote times.',
        'Scan the votes once and record the leader after each.',
        'For a query, binary search the last vote time that is ≤ t.',
      ],
      bruteForce: {
        idea: 'Recount all votes up to t for every query.',
        code: `def top_voted(persons, times, queries):
    answers = []
    for t in queries:
        count, leader, best = {}, None, 0
        for person, when in zip(persons, times):
            if when > t:
                break
            count[person] = count.get(person, 0) + 1
            if count[person] >= best:          # ties: the latest wins
                leader, best = person, count[person]
        answers.append(leader)
    return answers`,
        time: '$O(q · n)$', space: '$O(n)$ per query',
      },
      optimized: {
        idea: 'Precompute the leader after every vote; binary search per query.',
        code: `from bisect import bisect_right

def top_voted(persons, times, queries):
    count, leaders, leader, best = {}, [], None, 0
    for person in persons:
        count[person] = count.get(person, 0) + 1
        if count[person] >= best:
            leader, best = person, count[person]
        leaders.append(leader)
    return [leaders[bisect_right(times, t) - 1] for t in queries]`,
        time: '$O(n + q log n)$ expected', space: '$O(n)$',
      },
      whyItWorks: [p('After each vote the only count that changed belongs to that person, so the leader changes only if that count reaches the maximum. `>=` gives ties to the most recent vote. `bisect_right(times, t)` counts the vote times ≤ t, so index − 1 is the last such vote, which exists because t ≥ times[0].')],
      tests: [
        { input: 'top_voted([0, 1, 1, 0, 0, 1, 0], [0, 5, 10, 15, 20, 25, 30], [3, 12, 25, 15, 24, 8])', expected: '[0, 1, 1, 0, 0, 1]' },
        { input: 'top_voted([7], [2], [2, 100])', expected: '[7, 7]' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'short', id: 'kc-total', prompt: [p('A round scores U 4, A 3, C 3, T 2, S 3. What is the weighted total, to two decimals?')], accept: ['3.00', '3.0', '3'], why: '0.60 + 0.75 + 0.75 + 0.30 + 0.60 = 3.00: the lowest "pass".' },
      { type: 'truefalse', id: 'kc-gate', prompt: [p('With totals in the "pass" range but a 1 in testing, the verdict is "pass".')], answer: false, why: 'The gate caps the verdict at "borderline" when any dimension is 1.' },
      { type: 'mcq', id: 'kc-hint', prompt: [p('As interviewer, your partner has been silent for a minute. What first?')], options: [
        yes('Ask a light question such as "what are you thinking about now?"', 'It restarts speech without giving the idea away.'),
        no('Tell them the technique.', 'That removes the practice and hides what they could do alone.'),
        no('Wait until time runs out.', 'They learn nothing from a lost round.'),
        no('Say the approach is wrong.', 'You do not yet know what their approach is.'),
      ] },
    ],
    mcqs: [
      { type: 'mcq', id: 'mcq-first', prompt: [p('In round 2, which single habit would most likely have prevented the lost time?')], options: [
        yes('Testing the greedy idea against a small hand-made input before coding.', 'The counterexample [1, 100, 3, 2] takes seconds to try and refutes greedy.'),
        no('Typing faster.', 'The time was lost on a wrong method, not on typing.'),
        no('Using recursion from the start.', 'Exponential recursion is correct but too slow for k = 10⁵.'),
        no('Asking about the values of the cards.', 'They were stated to be positive; that would not expose the flaw.'),
      ] },
      { type: 'mcq', id: 'mcq-state', prompt: [p('In round 3, with at most c coins for ladders, why is (square, coins left) the right state?')], options: [
        yes('The same square with more coins allows different futures, so merging them could lose the best path.', 'BFS marks a state visited; the state must determine everything that matters later.'),
        no('BFS requires pairs as vertices.', 'BFS works with any hashable vertex.'),
        no('It reduces the running time.', 'It increases the number of states to n·(c + 1).'),
        no('Coins make the graph weighted.', 'Each roll still costs 1; coins limit which edges are usable.'),
      ] },
      { type: 'mcq', id: 'mcq-score', prompt: [p('A candidate writes correct code but cannot say why it works or what it costs, and tests nothing. Which dimensions suffer?')], options: [
        yes('Testing and speaking, and possibly approach.', 'No tests and no justification; approach is only as strong as the evidence shown.'),
        no('Only code.', 'The code is correct.'),
        no('None, since the answer is right.', 'Correctness is one of five dimensions.'),
        no('Only understanding.', 'Nothing suggests they misread the problem.'),
      ] },
      { type: 'complexity', id: 'cx-rolls', prompt: [p('Cost of the BFS in round 3 for a board of n squares?')], options: [
        yes('$O(n)$ time and $O(n)$ space', 'At most n squares enter the queue, each trying six moves.'),
        no('$O(6^n)$', 'That counts all roll sequences, which BFS does not enumerate.'),
        no('$O(n²)$', 'Each square has only six outgoing moves.'),
        no('$O(log n)$', 'Every reachable square may need to be visited.'),
      ] },
    ],
    conceptual: [
      { id: 'con-weak', question: 'Pick one of the four rounds. Which dimension would you raise by one level, and how, and what total would result?',
        modelAnswer: [p('For round 4: code from 2 to 3 (write the heap push as −q at the moment of saying it, and trace a tiny input right after writing the loop). The total rises by 0.25 to 2.85, still borderline; also raising testing to 3 adds 0.15 and gives 3.00, a pass.')],
        rubric: ['Names a concrete behaviour.', 'Arithmetic uses the weight.', 'Checks the verdict band.'] },
      { id: 'con-partner', question: 'You are the interviewer. Your partner’s first approach is wrong. Describe your next three moves.',
        modelAnswer: [p('Ask them to walk an example that exposes the problem ("try [1, 100, 3, 2]"). If they see it, let them repair the approach and note the time. If they stall, give a direction ("what remains after taking cards?"), and only later name the technique. Record each hint with its level.')],
        rubric: ['Uses an input, not a verdict.', 'Escalates hints.', 'Records them.'] },
      { id: 'con-limits', question: 'Why is a score from one mock weak evidence, and what would make it stronger?',
        modelAnswer: [p('Problems differ in difficulty, your state on the day varies and a self-score can be biased. Several rounds with varied patterns, scored with quoted evidence, ideally by another person, give a more reliable picture; compare dimension averages rather than a single total.')],
        rubric: ['Variability.', 'More rounds and evidence.'] },
    ],
    codingExercises: [
      { id: 'ex-verdict', prompt: [p('Write `total(u, a, c, t, s)` returning the weighted score as a float rounded to two decimals, using integer hundredths.')],
        starterCode: `def total(u, a, c, t, s):
    pass  # your code here`,
        solution: `def total(u, a, c, t, s):
    return (15 * u + 25 * a + 25 * c + 15 * t + 20 * s) / 100`,
        tests: [{ input: 'total(4, 3, 4, 3, 4)', expected: '3.6' }, { input: 'total(3, 2, 3, 3, 3)', expected: '2.75' }, { input: 'total(1, 1, 1, 1, 1)', expected: '1.0' }, { input: 'total(4, 4, 4, 4, 4)', expected: '4.0' }] },
      { id: 'ex-one-edit', prompt: [p('Without looking back, solve round 1: `one_edit_apart(s, t)` for exactly one edit.')],
        starterCode: `def one_edit_apart(s, t):
    pass  # your code here`,
        solution: `def one_edit_apart(s, t):
    if abs(len(s) - len(t)) > 1 or s == t:
        return False
    if len(s) > len(t):
        s, t = t, s
    for i in range(len(s)):
        if s[i] != t[i]:
            return s[i + (len(s) == len(t)):] == t[i + 1:]
    return True`,
        tests: [{ input: "one_edit_apart('', 'a')", expected: 'True' }, { input: "one_edit_apart('a', 'a')", expected: 'False' }, { input: "one_edit_apart('ab', 'ba')", expected: 'False' }, { input: "one_edit_apart('abc', 'abcd')", expected: 'True' }, { input: "one_edit_apart('xbc', 'abc')", expected: 'True' }] },
    ],
    masteryChallenge: {
      id: 'mock-interviews/snapshot-array', title: 'Snapshot array (run it as a full mock)', level: 'interview', patterns: ['design', 'binary-search'],
      statement: [p('Design an array of `length` zeros with `set(i, v)`, `snap()` which records the current state and returns its id (0, 1, 2, …), and `get(i, snap_id)` returning the value of position i in that snapshot. **Challenge:** run it as a full 45-minute mock, score yourself with the rubric, and reach at least 3.00 with no dimension at 1. Expect a follow-up: "memory must not grow with the number of snapshots that change nothing".')],
      examples: [{ input: 'length = 3, ops = [("set", 0, 5), ("snap",), ("set", 0, 6), ("get", 0, 0), ("snap",), ("get", 0, 1)]', output: '[None, 0, None, 5, 1, 6]' }],
      constraints: ['$1 ≤ length ≤ 5·10⁴$', 'Up to $5·10⁴$ calls.', '`get` only asks for existing snapshot ids.'],
      hints: [
        'Copying the whole array at each snap costs length per snap.',
        'Store, per position, only the changes, with the snapshot id they belong to.',
        'For get, find the last change with id ≤ snap_id by binary search.',
      ],
      bruteForce: {
        idea: 'Copy the array at every snap.',
        code: `class SnapshotArray:
    def __init__(self, length):
        self.data, self.snaps = [0] * length, []

    def set(self, i, v):
        self.data[i] = v

    def snap(self):
        self.snaps.append(self.data[:])
        return len(self.snaps) - 1

    def get(self, i, snap_id):
        return self.snaps[snap_id][i]

def run(length, ops):
    obj = SnapshotArray(length)
    return [getattr(obj, name)(*args) for name, *args in ops]`,
        time: '$O(length)$ per snap, $O(1)$ set and get', space: '$O(length · snaps)$',
      },
      optimized: {
        idea: 'Per position, a list of (snapshot id, value) changes; binary search on read.',
        code: `from bisect import bisect_right

class SnapshotArray:
    def __init__(self, length):
        self.ids = [[0] for _ in range(length)]
        self.values = [[0] for _ in range(length)]
        self.current = 0

    def set(self, i, v):
        if self.ids[i][-1] == self.current:
            self.values[i][-1] = v
        else:
            self.ids[i].append(self.current)
            self.values[i].append(v)

    def snap(self):
        self.current += 1
        return self.current - 1

    def get(self, i, snap_id):
        k = bisect_right(self.ids[i], snap_id) - 1
        return self.values[i][k]

def run(length, ops):
    obj = SnapshotArray(length)
    return [getattr(obj, name)(*args) for name, *args in ops]`,
        time: '$O(1)$ set and snap (amortized for set), $O(log c)$ get for c changes of that position', space: '$O(length + sets)$',
      },
      whyItWorks: [p('**Invariant:** `ids[i]` is strictly increasing, and `values[i][k]` is the value position i holds from snapshot `ids[i][k]` until the next recorded id. Sets within the same interval overwrite, so only the last value before the snap is kept. `get` finds the last recorded id ≤ snap_id, which is exactly the interval containing that snapshot; id 0 with value 0 is always there. A snap only increments a counter, so unchanged positions cost nothing.')],
      tests: [
        { input: 'run(3, [("set", 0, 5), ("snap",), ("set", 0, 6), ("get", 0, 0), ("snap",), ("get", 0, 1)])', expected: '[None, 0, None, 5, 1, 6]' },
        { input: 'run(1, [("snap",), ("snap",), ("get", 0, 1), ("set", 0, 9), ("get", 0, 0), ("snap",), ("get", 0, 2)])', expected: '[0, 1, 0, None, 0, 2, 9]' },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      'Five dimensions, 1–4: Understanding 15, Approach 25, Code 25, Testing 15, Speaking 20.',
      'Total = weighted sum; ≥ 3.50 strong pass, ≥ 3.00 pass, ≥ 2.50 borderline; any 1 caps at borderline.',
      'Score from evidence: quotes and times, not memory of how it felt.',
      'Budget: questions 5, approach 7, code 18, test 10, follow-ups 5 minutes (adjust to your format).',
      'Interviewer: wait, then hint in steps, and record each hint.',
      'Improve one or two habits per batch of mocks and measure again.',
    ],
    complexity: [
      { operation: 'snapshot array get', worst: '$O(log c)$', space: '$O(length + sets)$', why: 'Binary search over that position’s changes.' },
    ],
    templates: [
      { id: 'tpl-sheet', title: 'Mock score sheet', lang: 'text', code: `Problem: ________      Date: ______     Length: __ min
Hints (time, level): ______________________
U __  A __  C __  T __  S __
Total = .15U + .25A + .25C + .15T + .20S = ____
Any 1? (cap: borderline)   Verdict: ________
Two strengths (with quotes): ______________
One priority for next time: _______________` },
    ],
  },

  flashcards: [
    { id: 'fc-dims', front: 'The five scoring dimensions and weights?', back: 'Understanding 15, Approach 25, Code 25, Testing 15, Speaking 20.' },
    { id: 'fc-bands', front: 'Verdict bands?', back: '≥ 3.50 strong pass, ≥ 3.00 pass, ≥ 2.50 borderline, else not yet.' },
    { id: 'fc-gate', front: 'What does a 1 in any dimension do?', back: 'Caps the verdict at borderline.' },
    { id: 'fc-alone', front: 'How do you score a solo mock?', back: 'From a recording, quoting yourself, before running the code.' },
    { id: 'fc-hints', front: 'Hint ladder?', back: 'A question, then a direction, then the idea; log each with time.' },
    { id: 'fc-bad', front: 'Your first approach is wrong mid-round?', back: 'Say why it fails, state a correct slow method, then improve.' },
  ],
};
