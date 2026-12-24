// Chapter · How Coding Interviews Work [Essential]. Data only (schema v1).
// Formats, the four things scored (with weak and strong evidence), a 45-minute budget, a full
// annotated round, differences between employers, and how to practise. Processes vary and change,
// so nothing here is a company-specific fact or a statistic. Static diagrams only.

export default {
  schemaVersion: 1,
  id: 'how-interviews-work',

  // A — objectives
  objectives: [
    'Name the common stages of a hiring process and say what to prepare differently for each.',
    'List the things an interviewer records, and turn each into a behaviour you can practise.',
    'Run a 45-minute round against a time budget, and recover when you fall behind it.',
    'Follow a complete round from the first sentence to the follow-up question.',
    'Write the short list of questions to ask a recruiter before any interview.',
  ],

  // C — intro
  intro: [
    { t: 'p', text: 'A driving test does not ask whether you can reach the destination. The examiner sits beside you and watches **how** you drive: whether you check the mirror, signal before turning, and notice the cyclist. You can arrive and still fail, or take a wrong turn and pass.' },
    { t: 'p', text: 'A coding interview is that kind of test. The interviewer has one problem, about three quarters of an hour, and a form to fill in afterwards. Their question is not only "did the code work?" but "what did I see this person do, and would I want to work with them?" This chapter shows you what goes on the form.' },
    { t: 'predict', prompt: 'A candidate writes a correct, optimal solution in complete silence, does not test it, and cannot say why it works. How many of these four can the interviewer give strong marks to: problem solving, coding, verification, communication?', accept: ['1', 'one'], numeric: true, placeholder: 'a number 0–4', explain: 'Roughly **one**: coding. The interviewer saw no reasoning, so problem solving is a guess (perhaps a memorised answer), and there was no testing and no explanation. A correct program is one piece of evidence among several.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'stages', title: 'The stages of a process', label: 'essential',
      blocks: [
        { t: 'p', text: 'Most hiring processes for software roles are a sequence of filters. Which stages exist, their order and their length differ by employer, team, level and year, so treat the table as **typical**, not promised.' },
        { t: 'table', head: ['Stage', 'What it usually is', 'Prepare'], rows: [
          ['Recruiter call', 'A talk about your background and the role. No coding.', 'A two-minute summary of your work; your questions.'],
          ['Online assessment', 'Timed problems in a browser, graded by hidden tests, often with no person present.', 'Speed, exact input and output, edge cases, time limits.'],
          ['Technical phone or video screen', 'One or two problems in a shared editor with one engineer.', 'Talking while coding; tracing by hand.'],
          ['Onsite or virtual onsite', 'Several rounds in one or two days: coding, often system design, a behavioural round.', 'Stamina; a different skill per round.'],
          ['Take-home exercise', 'A small program to build over hours or days.', 'Readable code, tests, a short explanation.'],
        ] },
        { t: 'p', text: '**Two terms.** A **round** is one interview with one or two interviewers. The **onsite** is the final block of rounds; the name survives even when it happens over video.' },
        { t: 'callout', tone: 'interview', title: 'Ask the recruiter. They expect it.', blocks: [
          { t: 'list', items: [
            'How many rounds, how long, and which are coding, design or behavioural?',
            'Where do I write code? Can I run it? Is autocomplete on?',
            'Which languages are allowed?',
            'May I look up syntax or use any tool, including AI assistants?',
            'Is there anything you recommend I read to prepare?',
          ] },
          { t: 'p', text: 'These answers change your practice. Policies on tools in particular differ and have been changing, so never assume: using something that was not allowed can end the process.' },
        ] },
        { t: 'h', text: 'Online assessment and live round are different skills' },
        { t: 'table', head: ['', 'Online assessment', 'Live round'], rows: [
          ['Who judges', 'hidden test cases', 'a person'],
          ['Partial solution', 'often points per test passed', 'judged on reasoning too'],
          ['Unclear statement', 'read the examples and limits', 'ask'],
          ['A slow but correct answer', 'some tests time out', 'a fine first step, then improve'],
          ['Silence', 'costs nothing', 'costs a lot'],
        ] },
        { t: 'p', text: 'In an online assessment, submit a correct brute force early if partial credit exists, then improve it. In a live round, **say** the brute force, give its cost, and only write it if you find nothing better or are asked.' },
      ],
    },
    {
      id: 'scored', title: 'What is scored', label: 'essential',
      blocks: [
        { t: 'p', text: 'Interviewers usually write feedback against several headings and then recommend hire or no hire. The names differ; the four below cover what a coding round can show.' },
        { t: 'table', head: ['Dimension', 'Strong evidence', 'Weak evidence'], rows: [
          ['**Problem solving**', 'asks what matters, works an example, states a simple solution and its cost, names the wasted work, improves it', 'codes at once; recalls a solution without a reason; stuck with no next move'],
          ['**Coding**', 'clear names, small helpers, code that matches the stated plan, language used naturally', 'frequent rewrites, `i`, `j`, `k`, `x2` everywhere, patches on patches'],
          ['**Verification**', 'traces the code on a small input, tries edge cases, finds and fixes own bug calmly', '"I think it works"; waits for the interviewer to find the bug'],
          ['**Communication**', 'says the plan before coding, answers the question asked, uses hints', 'long silences, or constant talk with no content; argues with hints'],
        ] },
        { t: 'p', text: 'Notice that every strong entry is something that can be **seen or heard**. "Be a good problem solver" is not advice; "before coding, say one example and the cost of the obvious approach" is.' },
        { t: 'h', text: 'Hints are part of the test' },
        { t: 'p', text: 'A **hint** is any nudge: "what if the list were sorted?", or "are you sure about the empty case?". Needing one is normal. What is recorded is what you do with it. Weak: ignore it and continue. Strong: stop, repeat it in your own words, and follow it: "Sorted by time, the three requests would be neighbours, so I only compare each entry with the one two places earlier."' },
        { t: 'h', text: 'Level changes the bar' },
        { t: 'p', text: 'For an entry-level role, a clean working solution with sensible testing is the core. For more senior roles the same solution is expected to come faster, with trade-offs raised by you, not drawn out of you. Ask the recruiter which level you are interviewing for.' },
        { t: 'callout', tone: 'note', title: 'The behavioural round', blocks: [
          { t: 'p', text: 'Many processes include a round about past work: a conflict, a mistake, a project you are proud of. Prepare a few true stories with your own actions and a result. It is covered in [Explaining Your Reasoning and Complexity](#communicating).' },
        ] },
      ],
    },
    {
      id: 'budget', title: 'A time budget for 45 minutes', label: 'essential',
      blocks: [
        { t: 'p', text: 'A "45-minute interview" rarely gives 45 minutes of work: greetings come first and your questions come last. Plan for about **35 working minutes**.' },
        { t: 'table', head: ['Clock', 'Phase', 'You leave this phase with'], rows: [
          ['0–3', 'introductions', 'a short summary of yourself, already rehearsed'],
          ['3–8', 'understand', 'your restatement confirmed, constraints, one worked example'],
          ['8–15', 'design', 'a brute force with its cost, a better idea with its cost, a yes to start coding'],
          ['15–30', 'code', 'a complete function'],
          ['30–37', 'test', 'a traced example and the edge cases; bugs fixed'],
          ['37–40', 'analyse and follow up', 'time, space, and a sentence on trade-offs'],
          ['40–45', 'your questions', 'one or two real questions about the team'],
        ], caption: 'A default, not a rule. Harder problems move minutes from testing to design; two-problem rounds halve everything.' },
        { t: 'p', text: 'The budget is useful because of the **checkpoints**: decisions you take when the clock says so.' },
        { t: 'list', items: [
          '**Minute 15 and no better idea than brute force:** say so, and offer to code the brute force. "I have a correct $O(n²)$ solution and have not found better. May I write it and think further if there is time?" A working slow program shows coding and testing; an unfinished clever one shows neither.',
          '**Minute 25 and the code is half done:** stop polishing. Replace a fiddly detail with a named helper, say you will fill it in, and finish the main path.',
          '**Minute 35 with a bug you cannot find:** explain how you are narrowing it down (which value is wrong first). The search itself is evidence.',
        ] },
        { t: 'h', text: 'When you are stuck' },
        { t: 'list', ordered: true, items: [
          'Say what you are stuck on, precisely: "I can find the pair, but not without checking all pairs."',
          'Work a slightly larger example by hand and watch what **you** do.',
          'Ask which part of the brute force repeats work ([the method](#brute-force-to-optimal)).',
          'Try a data structure or ordering: would sorting help? a dict? a stack?',
          'If a minute passes with nothing new, ask: "Could you point me in a direction?"',
        ] },
      ],
    },
    {
      id: 'transcript', title: 'A whole round, annotated', label: 'essential',
      blocks: [
        { t: 'p', text: 'The problem, as the interviewer types it: *"Given request logs, find users who are making too many requests."* It is vague on purpose. **I** is the interviewer, **C** the candidate.' },
        { t: 'h', text: 'Understand (minutes 3–8)' },
        { t: 'p', text: '**C:** Let me check the input. Is each log entry a user id and a time in seconds? — **I:** Yes, a list of `(time, user)` pairs.' },
        { t: 'p', text: '**C:** What counts as too many? — **I:** Three or more within 60 seconds.' },
        { t: 'p', text: '**C:** Is that inclusive? Requests at 0, 30 and 60: flagged or not? — **I:** Flagged.' },
        { t: 'p', text: '**C:** Are the logs sorted by time? — **I:** Don’t assume it. — **C:** How many entries? — **I:** Up to a million. — **C:** So I return the set of flagged users, each once. Example: user `a` at 0, 30, 60 is flagged; user `b` at 0, 61, 62 is not, because no three fit in 60 seconds. — **I:** Correct.' },
        { t: 'callout', tone: 'note', title: 'What was recorded', blocks: [
          { t: 'p', text: 'Every question changed something: the threshold, the comparison (≤ 60 or < 60), whether a sort is needed, which complexity is affordable. The example was chosen to test the boundary.' },
        ] },
        { t: 'h', text: 'Design (minutes 8–15)' },
        { t: 'p', text: '**C:** The direct way: for every entry, count the entries of the same user that are at most 60 seconds later. That is $O(n²)$, about $10¹²$ pair checks for a million entries: far too slow.' },
        { t: 'p', text: '**C:** The waste is comparing entries of different users, and times far apart. If I group times by user and sort each group, then three requests within 60 seconds exist exactly when some three **consecutive** times do. So I compare each time with the one two places before it. Grouping is $O(n)$, sorting $O(n log n)$ in total, the scan $O(n)$. — **I:** Why consecutive? — **C:** If any three fit in a window, the earliest of them and the two times right after it in sorted order are no later than the other two, so they fit too. — **I:** Go ahead.' },
        { t: 'h', text: 'Code (minutes 15–27)' },
        { t: 'code', code: `from collections import defaultdict

def heavy_users(logs, limit=3, window=60):
    times = defaultdict(list)
    for t, user in logs:
        times[user].append(t)
    flagged = set()
    for user, ts in times.items():
        ts.sort()
        for i in range(limit - 1, len(ts)):
            if ts[i] - ts[i - limit + 1] <= window:
                flagged.add(user)
                break
    return flagged` },
        { t: 'p', text: '**C** (while typing): I pass the 3 and the 60 as parameters so they are named. `limit - 1` is the distance between the first and last of `limit` requests, here 2.' },
        { t: 'h', text: 'Test (minutes 27–34)' },
        { t: 'p', text: '**C:** Trace `a` at 60, 0, 30 and `b` at 0, 61, 62. After sorting, `a` is [0, 30, 60]; at `i = 2`, 60 − 0 = 60 ≤ 60, flagged. `b` is [0, 61, 62]; 62 − 0 = 62, not flagged. Edge cases: empty logs give an empty set; a user with two requests never enters the inner loop; three identical times give 0 ≤ 60, flagged, which I assume is right. — **I:** It is.' },
        { t: 'h', text: 'Follow-up (minutes 34–40)' },
        { t: 'p', text: '**I:** Now the logs arrive one at a time, in time order, and you must flag a user the moment they cross the line. — **C:** I only need each user’s last two times. When a third arrives, I compare it with the older of the two. A `deque` with `maxlen=2` per user does it: $O(1)$ per request, memory $O(users)$. If there are too many users, I would drop those quiet for more than 60 seconds, since their old requests can no longer count.' },
        { t: 'callout', tone: 'tip', title: 'Why this was a strong round', blocks: [
          { t: 'p', text: 'Not because the problem was hard. The candidate turned a vague sentence into a specification, showed the cost of the obvious answer, gave a reason for the faster one, wrote code that matched the plan, tested the boundary unprompted and reused the idea for the follow-up.' },
        ] },
      ],
    },
    {
      id: 'differ', title: 'How employers differ, and how to adapt', label: 'essential',
      blocks: [
        { t: 'table', head: ['Difference', 'Range you may meet', 'What to practise'], rows: [
          ['Editor', 'runs code · plain shared document · physical whiteboard', 'writing without running; tracing by hand'],
          ['Problem style', 'short puzzle · one growing practical task · debugging existing code', 'reading unfamiliar code; extending your own'],
          ['Emphasis', 'optimal algorithm · clean design and tests · product sense', 'the headings above, weighted as the recruiter says'],
          ['Number of problems', 'one deep · two or three quick', 'timed sets of both kinds'],
          ['Who decides', 'the hiring team · a panel that reads written feedback', 'leaving clear evidence in every round'],
          ['Level', 'intern to senior and above', 'design rounds become more important with level'],
        ] },
        { t: 'p', text: 'Smaller companies often use tasks close to their daily work; large ones tend to standardise rounds so that candidates can be compared. These are tendencies with many exceptions. The reliable source is the description you were given and the person who gave it.' },
        { t: 'callout', tone: 'warning', title: 'A rejection is a noisy measurement', blocks: [
          { t: 'p', text: 'One problem in one hour is a small sample of what you can do. Write down the problem, where time went and what you would do differently **the same day**, then practise that. Do not conclude from one result that you cannot do this.' },
        ] },
      ],
    },
    {
      id: 'practise', title: 'Practising the round, not only the problem', label: 'essential',
      blocks: [
        { t: 'p', text: 'Solving problems silently with no clock trains one dimension of four. Add the others on purpose.' },
        { t: 'list', ordered: true, items: [
          'Set a 35-minute timer.',
          'Speak aloud, or record yourself. Listen back for silences and for sentences that say nothing.',
          'Write the plan in two comment lines before any code.',
          'Trace your code by hand **before** running it. Count the bugs the run finds that the trace missed.',
          'Score yourself on the four headings, one line of evidence each.',
          'Once a week or so, have another person ask the problem ([mock interviews](#mock-interviews)).',
        ] },
        { t: 'p', text: 'The next chapters take the phases in order: [understanding the problem](#understanding-the-problem), [improving a brute force](#brute-force-to-optimal), [choosing a technique](#choosing-patterns), then [writing and testing code](#interview-code) and [edge cases](#edge-cases-and-traps).' },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { diagram: { kind: 'array', values: ['intro', 'ask', 'plan', 'code', 'test', 'Q&A'], highlight: [1, 2] }, caption: 'The order of a round. The two highlighted phases are the ones most often skipped under pressure.' },
    { diagram: { kind: 'array', values: [0, 30, 60, 90], pointers: { i: 2 }, highlight: [0, 2] }, caption: 'One user’s sorted request times. The entry at i is compared with the one two places earlier: 60 − 0 ≤ 60.' },
  ],

  // F — code
  code: [
    {
      id: 'brute', title: 'The brute force the candidate described',
      code: `def heavy_users_brute(logs, limit=3, window=60):
    flagged = set()
    for start, user in logs:                  # try each entry as the first one
        inside = 0
        for t, other in logs:
            if other == user and 0 <= t - start <= window:
                inside += 1
        if inside >= limit:
            flagged.add(user)
    return flagged

print(heavy_users_brute([(60, "a"), (0, "a"), (30, "a"), (0, "b"), (61, "b")]))  # {'a'}`,
      walkthrough: [
        { lines: [3, 3], text: 'Every entry is tried as the earliest request of a window.' },
        { lines: [4, 7], text: 'Count this user’s requests in the closed interval from `start` to `start + window`: one full pass.' },
        { lines: [8, 9], text: 'Enough requests in that window flags the user. Total: $n$ passes of length $n$.' },
      ],
    },
    {
      id: 'sorted', title: 'Group, sort, compare neighbours',
      code: `from collections import defaultdict

def heavy_users(logs, limit=3, window=60):
    times = defaultdict(list)                 # user -> request times
    for t, user in logs:
        times[user].append(t)
    flagged = set()
    for user, ts in times.items():
        ts.sort()
        for i in range(limit - 1, len(ts)):
            if ts[i] - ts[i - limit + 1] <= window:
                flagged.add(user)
                break                         # one window is enough
    return flagged

logs = [(60, "a"), (0, "a"), (30, "a"), (0, "b"), (61, "b"), (62, "b")]
print(heavy_users(logs))  # {'a'}`,
      walkthrough: [
        { lines: [4, 6], text: 'A dict of lists: one bucket per user. Entries of different users are never compared again.' },
        { lines: [9, 9], text: 'Sorting makes the closest requests neighbours.' },
        { lines: [10, 13], text: '`ts[i - limit + 1]` to `ts[i]` are `limit` consecutive requests; they fit if the ends are at most `window` apart.' },
      ],
    },
    {
      id: 'stream', title: 'The follow-up: requests arrive in time order',
      code: `from collections import defaultdict, deque

class RateWatcher:
    def __init__(self, limit=3, window=60):    # limit >= 2
        self.window = window
        self.recent = defaultdict(lambda: deque(maxlen=limit - 1))

    def request(self, t, user):
        """Record a request; True if it is the limit-th one inside the window."""
        q = self.recent[user]
        heavy = len(q) == q.maxlen and t - q[0] <= self.window
        q.append(t)                            # a full deque drops its oldest
        return heavy

w = RateWatcher()
print([w.request(t, "a") for t in (0, 30, 60, 121, 130)])  # [False, False, True, False, False]`,
      walkthrough: [
        { lines: [6, 6], text: 'Each user keeps only the last `limit − 1` times.' },
        { lines: [11, 11], text: 'The new request and the oldest remembered one bracket `limit` requests.' },
        { lines: [12, 13], text: '`maxlen` discards the oldest automatically, so memory per user is constant.' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'brute force', worst: '$O(n²)$', space: '$O(u)$', why: 'One full pass of the $n$ entries for each entry. The set holds at most $u$ users.' },
      { operation: 'group and sort', best: '$O(n)$', average: '$O(n log n)$', worst: '$O(n log n)$', space: '$O(n)$', why: 'Grouping is one pass. Sorting groups of sizes $k$ costs Σ k log k ≤ n log n. Already sorted groups cost Timsort only $O(k)$, hence the best case.' },
      { operation: 'stream, per request', average: '$O(1)$', space: '$O(u · limit)$', why: 'A dict lookup (expected constant) and a deque read and append.' },
    ],
    notes: [{ t: 'p', text: 'Here $n$ is the number of log entries and $u$ the number of users. In the interview, define your letters before using them.' }],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Using the clock at minute 15', level: 'beginner',
      problem: [{ t: 'p', text: 'It is minute 15. You have a correct $O(n²)$ idea and a half-formed idea for $O(n)$ that you cannot yet justify. What do you do?' }],
      steps: [
        { text: 'State both honestly: "I can do $O(n²)$ for certain. I suspect a dict gives $O(n)$ but I have not checked what it should store."' },
        { text: 'Give the new idea a fixed, short trial on the example: two minutes, out loud. Either you can say what the dict maps to what, or you cannot.' },
        { text: 'If you can, state the plan and code it. If not, propose coding the $O(n²)$ version and ask if the interviewer is happy with that.' },
      ],
      takeaway: 'Make the decision visible. An interviewer can often give a hint at exactly this moment, but only if they know what you are deciding.',
    },
    {
      title: 'Writing the feedback yourself', level: 'easy',
      problem: [{ t: 'p', text: 'A candidate said nothing for six minutes, then wrote correct code. Asked "does it handle an empty list?", they ran it and said "yes". Fill in the four headings.' }],
      steps: [
        { text: 'Problem solving: reached an optimal solution; no visible reasoning, so the interviewer cannot tell insight from memory.' },
        { text: 'Coding: correct and clean. Strong.' },
        { text: 'Verification: tested only when prompted, by running rather than reasoning. Weak.' },
        { text: 'Communication: long silence, plan never stated. Weak.' },
      ],
      takeaway: 'The same solution with two minutes of narration and one unprompted trace would have changed three of the four lines.',
    },
    {
      title: 'Turning a hint into progress', level: 'medium',
      problem: [{ t: 'p', text: 'You are grouping log entries by checking the whole list for each user. The interviewer asks: "How many times do you read each entry?"' }],
      steps: [
        { text: 'Do not defend the code. Answer the question: "Once per user, so up to $u$ times."' },
        { text: 'Name what that implies: "That is $O(n · u)$, and it is repeated work, because one read already tells me whose entry it is."' },
        { text: 'Propose the change and its cost: "One pass that appends each time to that user’s list: $O(n)$."' },
      ],
      takeaway: 'A hint usually points at the bottleneck. Answer it literally first; the improvement tends to follow from the answer.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'misconception', title: '"If the code works, I pass"', blocks: [
      { t: 'p', text: 'Code is one heading of several. It also works the other way: a small unfinished detail after clear reasoning and testing is not automatically a failure.' },
    ] },
    { kind: 'mistake', title: 'Coding before agreeing on the problem', blocks: [
      { t: 'p', text: 'Had the candidate above assumed `< 60`, or sorted input, the whole solution would have answered a different question. Restate, give one example, get a yes.' },
    ] },
    { kind: 'mistake', title: 'Narrating keystrokes instead of decisions', blocks: [
      { t: 'p', text: '"Now I write a for loop over the logs" says what the screen already shows. Say **why**: "one pass to group by user, so that I never compare different users."' },
    ] },
    { kind: 'interview-pitfall', title: 'Pretending a known problem is new', blocks: [
      { t: 'p', text: 'If you have seen the problem, say so. The interviewer may switch or may continue; either is better than a performed discovery that collapses at the first follow-up.' },
    ] },
    { kind: 'interview-pitfall', title: 'Treating the interviewer as an opponent', blocks: [
      { t: 'p', text: 'They usually want you to succeed: a candidate who shows their skill is easier to write up. Questions, hints and follow-ups are openings, not traps.' },
    ] },
    { kind: 'edge-case', title: 'The environment fails', blocks: [
      { t: 'p', text: 'Editor or call problems happen. Say so at once, and ask how to continue. Before the day, check the camera, microphone and the editor if a practice link exists.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'hash-counting', note: 'Group by key in one pass: the core of the transcript problem.' },
    { pattern: 'sorting', note: 'After sorting, "some k items close together" becomes "some k neighbours".' },
    { pattern: 'sliding-window', note: 'A bounded queue of recent events is a window over a stream.' },
    { pattern: 'design', note: 'Follow-ups often turn a function into a class that is fed one item at a time.' },
  ],

  // K — problems
  problems: [
    {
      id: 'how-interviews-work/longest-common-prefix', title: 'Longest common prefix', level: 'beginner', patterns: ['two-pointers'],
      statement: [{ t: 'p', text: 'Return the longest string that **every** word of the non-empty list `words` starts with. It may be the empty string. **As a round:** ask one question and state an example whose answer is empty before you write anything.' }],
      examples: [
        { input: 'words = ["flower", "flow", "flight"]', output: "'fl'" },
        { input: 'words = ["dog", "car"]', output: "''", explanation: 'The first letters already differ.' },
      ],
      constraints: ['$1 ≤ len(words) ≤ 200$', '$0 ≤ len(word) ≤ 200$, lowercase letters.'],
      hints: [
        'The answer is a prefix of the first word. How many candidates does that leave?',
        'If the words disagree at position `i`, what do you know about every longer prefix?',
        'Compare the words column by column and stop at the first disagreement or the first word that ends.',
      ],
      bruteForce: {
        idea: 'Try every prefix of the first word, longest first.',
        code: `def common_prefix(words):
    first = words[0]
    for size in range(len(first), -1, -1):
        if all(w.startswith(first[:size]) for w in words):
            return first[:size]`,
        time: '$O(n · L²)$ for $n$ words of length up to $L$', space: '$O(L)$',
      },
      optimized: {
        idea: 'Compare one column at a time.',
        code: `def common_prefix(words):
    first = words[0]
    for i, letter in enumerate(first):
        for w in words:
            if i == len(w) or w[i] != letter:
                return first[:i]
    return first`,
        time: '$O(n · L)$', space: '$O(1)$ besides the output',
      },
      whyItWorks: [
        { t: 'p', text: '**Invariant:** when column `i` is reached, all words agree on positions $0 … i − 1$, so `first[:i]` is a common prefix. If some word ends at `i` or differs there, no longer prefix can be common, so `first[:i]` is the longest. If the loop finishes, the whole first word is common, and nothing longer can be a prefix of it. The brute force checks the early columns again for every length; this version reads each at most once.' },
        { t: 'p', text: '**Likely follow-up:** "many prefix queries on the same words?" Then build a [trie](#tries) once.' },
      ],
      tests: [
        { input: 'common_prefix(["flower", "flow", "flight"])', expected: "'fl'" },
        { input: 'common_prefix(["dog", "car"])', expected: "''" },
        { input: 'common_prefix(["ab"])', expected: "'ab'" },
        { input: 'common_prefix(["ab", "a", "abc"])', expected: "'a'" },
        { input: 'common_prefix(["", "a"])', expected: "''" },
      ],
    },
    {
      id: 'how-interviews-work/degree-of-array', title: 'Shortest stretch with the same degree', level: 'easy', patterns: ['hash-counting'],
      statement: [{ t: 'p', text: 'The **degree** of a list is the largest number of times any value occurs in it. Return the length of the shortest contiguous part of `nums` that has the same degree as the whole list. **As a round:** use an example in which two values tie for most frequent.' }],
      examples: [{ input: 'nums = [1, 2, 2, 3, 1]', output: '2', explanation: '1 and 2 both occur twice. [2, 2] is shorter than the whole list.' }],
      constraints: ['$1 ≤ len(nums) ≤ 5 · 10⁴$', 'Integers.'],
      hints: [
        'Which values can give a part its degree?',
        'For one such value, what is the shortest part that holds all its occurrences?',
        'Remember the first position and the count of each value.',
      ],
      bruteForce: {
        idea: 'From every start, extend until some value has occurred often enough.',
        code: `from collections import Counter

def shortest_same_degree(nums):
    degree = max(Counter(nums).values())
    best = len(nums)
    for i in range(len(nums)):
        count = Counter()
        for j in range(i, len(nums)):
            count[nums[j]] += 1
            if count[nums[j]] == degree:
                best = min(best, j - i + 1)
                break
    return best`,
        time: '$O(n²)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'One pass with first positions and counts.',
        code: `def shortest_same_degree(nums):
    first, count = {}, {}
    degree = best = 0
    for i, x in enumerate(nums):
        first.setdefault(x, i)
        count[x] = count.get(x, 0) + 1
        length = i - first[x] + 1
        if count[x] > degree:
            degree, best = count[x], length
        elif count[x] == degree:
            best = min(best, length)
    return best`,
        time: '$O(n)$ expected', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'A part has the full degree $d$ only if it contains all $d$ occurrences of some value that occurs $d$ times. The shortest such part for that value runs from its first to its last occurrence, so the answer is the smallest of these spans. In the loop, a value reaches the final degree exactly at its last occurrence, where `length` is its span. Lengths recorded for a smaller degree are overwritten as soon as the degree grows.' },
      ],
      tests: [
        { input: 'shortest_same_degree([1, 2, 2, 3, 1])', expected: '2' },
        { input: 'shortest_same_degree([1, 2, 2, 3, 1, 4, 2])', expected: '6' },
        { input: 'shortest_same_degree([5])', expected: '1' },
        { input: 'shortest_same_degree([1, 2, 1, 2, 2])', expected: '4' },
      ],
    },
    {
      id: 'how-interviews-work/next-permutation', title: 'Next permutation', level: 'medium', patterns: ['two-pointers'],
      statement: [{ t: 'p', text: 'Return the arrangement of `nums` that comes next in lexicographic (dictionary) order. If `nums` is the last arrangement, return the first (sorted) one. Use $O(1)$ extra space apart from the returned copy. **As a round:** work `[1, 3, 2]` by hand before designing.' }],
      examples: [
        { input: 'nums = [1, 3, 2]', output: '[2, 1, 3]' },
        { input: 'nums = [3, 2, 1]', output: '[1, 2, 3]' },
      ],
      constraints: ['$1 ≤ len(nums) ≤ 10⁵$', 'Values may repeat.'],
      hints: [
        'To get the **next** arrangement, keep the longest possible prefix unchanged.',
        'A suffix that never increases is already the last arrangement of its values. Find the element just before that suffix.',
        'Swap it with the smallest larger value in the suffix, then reverse the suffix.',
      ],
      bruteForce: {
        idea: 'List every distinct arrangement in order and take the one after `nums`.',
        code: `from itertools import permutations

def next_permutation(nums):
    every = sorted(set(permutations(nums)))
    i = every.index(tuple(nums))
    return list(every[(i + 1) % len(every)])`,
        time: '$O(n! · n log(n!))$', space: '$O(n! · n)$',
      },
      optimized: {
        idea: 'Find the pivot, swap, reverse the tail.',
        code: `def next_permutation(nums):
    a = list(nums)
    i = len(a) - 2
    while i >= 0 and a[i] >= a[i + 1]:
        i -= 1                               # a[i+1:] never increases
    if i >= 0:
        j = len(a) - 1
        while a[j] <= a[i]:
            j -= 1                           # rightmost value above the pivot
        a[i], a[j] = a[j], a[i]
    l, r = i + 1, len(a) - 1
    while l < r:
        a[l], a[r] = a[r], a[l]
        l, r = l + 1, r - 1
    return a`,
        time: '$O(n)$', space: '$O(1)$ extra',
      },
      whyItWorks: [
        { t: 'p', text: 'Let `i` be the last index with `a[i] < a[i + 1]`. The suffix after it never increases, so no rearrangement of that suffix alone is larger: position `i` must grow. It should grow as little as possible, to the smallest suffix value above `a[i]`; scanning from the right finds it. After the swap the suffix still never increases, so reversing it gives its smallest order. If no `i` exists, the whole list is the last arrangement and reversing gives the first.' },
        { t: 'p', text: 'Duplicates are handled by the two comparisons: `>=` skips equal neighbours, and `<=` refuses to swap equal values.' },
      ],
      tests: [
        { input: 'next_permutation([1, 3, 2])', expected: '[2, 1, 3]' },
        { input: 'next_permutation([3, 2, 1])', expected: '[1, 2, 3]' },
        { input: 'next_permutation([1, 1, 5])', expected: '[1, 5, 1]' },
        { input: 'next_permutation([1])', expected: '[1]' },
        { input: 'next_permutation([2, 2])', expected: '[2, 2]' },
      ],
    },
    {
      id: 'how-interviews-work/employee-free-time', title: 'When is everybody free?', level: 'hard', patterns: ['intervals', 'k-way-merge'],
      statement: [
        { t: 'p', text: '`schedules[p]` lists the busy intervals `(start, end)` of person `p`, sorted and not overlapping each other. Return, in order, every gap of positive length **between** busy times in which nobody is busy. The unlimited free time before the first and after the last interval is not reported.' },
        { t: 'p', text: '**As a round:** settle what happens when one interval ends exactly where another starts, and use the fact that each list is already sorted.' },
      ],
      examples: [{ input: 'schedules = [[(1, 3), (6, 7)], [(2, 4)], [(2, 5), (9, 12)]]', output: '[(5, 6), (7, 9)]' }],
      constraints: ['$1 ≤ len(schedules) ≤ 50$ people, up to 50 intervals each.', '$0 ≤ start < end ≤ 10⁸$', 'A person may have no intervals.'],
      hints: [
        'Does it matter whose interval it is?',
        'Walk all intervals in order of start. When is there a gap before the next one?',
        'Compare the next start with the **largest end so far**, not with the previous end. The lists are sorted, so merge them instead of sorting again.',
      ],
      bruteForce: {
        idea: 'Cut time at every start and end; test each piece against every interval.',
        code: `def free_time(schedules):
    busy = [slot for person in schedules for slot in person]
    points = sorted({p for slot in busy for p in slot})
    return [(a, b) for a, b in zip(points, points[1:])
            if not any(start <= a and b <= end for start, end in busy)]`,
        time: '$O(N²)$ for $N$ intervals in total', space: '$O(N)$',
      },
      optimized: {
        idea: 'Merge the sorted lists and keep the largest end seen.',
        code: `from heapq import merge

def free_time(schedules):
    free, busy_until = [], None
    for start, end in merge(*schedules):      # all intervals by start
        if busy_until is None:
            busy_until = end
            continue
        if start > busy_until:
            free.append((busy_until, start))
        busy_until = max(busy_until, end)
    return free`,
        time: '$O(N log k)$ for $k$ people', space: '$O(k)$ besides the output',
      },
      whyItWorks: [
        { t: 'p', text: '**Invariant:** `busy_until` is the largest end among the intervals processed. The next interval has the smallest start of all that remain. If that start is later than `busy_until`, no processed interval reaches past `busy_until` and no remaining one begins before `start`, so exactly the time between them is free. If it is not later, there is no gap here. The strict `>` drops gaps of length zero.' },
        { t: 'p', text: 'Comparing with the **previous** end fails on `(1, 10), (2, 3), (5, 6)`: it would report (3, 5) although the first interval is still running. `heapq.merge` keeps one waiting interval per person in a heap, hence the factor $log k$ instead of $log N$.' },
      ],
      tests: [
        { input: 'free_time([[(1, 3), (6, 7)], [(2, 4)], [(2, 5), (9, 12)]])', expected: '[(5, 6), (7, 9)]' },
        { input: 'free_time([[(1, 2)], [(2, 3)]])', expected: '[]' },
        { input: 'free_time([[(1, 10)], [(2, 3), (5, 6)]])', expected: '[]' },
        { input: 'free_time([[], [(1, 2), (4, 5)]])', expected: '[(2, 4)]' },
        { input: 'free_time([[]])', expected: '[]' },
      ],
    },
    {
      id: 'how-interviews-work/snake-game', title: 'Snake', level: 'interview', patterns: ['design', 'hash-counting'],
      statement: [
        { t: 'p', text: 'Design `SnakeGame(width, height, food)` with `move(d)`, where `d` is `U`, `D`, `L` or `R`. The snake starts as one cell at (row 0, column 0). `food` lists cells; one piece is on the board at a time, and the next appears when it is eaten. Eating makes the snake one cell longer: its tail stays where it is for that move. `move` returns the number of pieces eaten so far, or −1 if the snake leaves the board or runs into itself, which ends the game.' },
        { t: 'p', text: '**As a round:** ask whether the head may enter the cell that the tail is leaving in the same move. Here it **may**.' },
      ],
      examples: [{ input: 'width = 3, height = 2, food = [(1, 2), (0, 1)], moves = "RDRULU"', output: '[0, 0, 1, 1, 2, -1]' }],
      constraints: ['$1 ≤ width, height ≤ 10⁴$', 'Up to $10⁴$ moves.', 'Food never appears on the snake.'],
      hints: [
        'Per move, one cell joins the snake at the head and at most one leaves at the tail. Which structure does that?',
        'What else do you need? "Is this cell part of the snake?" That is a different structure.',
        'Remove the tail **before** testing for a collision, unless the snake eats.',
      ],
      bruteForce: {
        idea: 'Keep the body in one list, head first.',
        code: `STEP = {"U": (-1, 0), "D": (1, 0), "L": (0, -1), "R": (0, 1)}

class SnakeGame:
    def __init__(self, width, height, food):
        self.width, self.height, self.food = width, height, food
        self.body, self.eaten = [(0, 0)], 0

    def move(self, d):
        r, c = self.body[0][0] + STEP[d][0], self.body[0][1] + STEP[d][1]
        if not (0 <= r < self.height and 0 <= c < self.width):
            return -1
        if self.eaten < len(self.food) and self.food[self.eaten] == (r, c):
            self.eaten += 1
        else:
            self.body.pop()
        if (r, c) in self.body:
            return -1
        self.body.insert(0, (r, c))
        return self.eaten

def play(width, height, food, moves):
    game, out = SnakeGame(width, height, food), []
    for d in moves:
        out.append(game.move(d))
        if out[-1] == -1:
            break
    return out`,
        time: '$O(s)$ per move for a snake of $s$ cells: the scan and the shift', space: '$O(s)$',
      },
      optimized: {
        idea: 'A deque for the order of the cells and a set for membership.',
        code: `from collections import deque

STEP = {"U": (-1, 0), "D": (1, 0), "L": (0, -1), "R": (0, 1)}

class SnakeGame:
    def __init__(self, width, height, food):
        self.width, self.height, self.food = width, height, food
        self.body = deque([(0, 0)])            # head on the left
        self.cells = {(0, 0)}                  # the same cells, for lookup
        self.eaten = 0

    def move(self, d):
        r, c = self.body[0][0] + STEP[d][0], self.body[0][1] + STEP[d][1]
        if not (0 <= r < self.height and 0 <= c < self.width):
            return -1
        if self.eaten < len(self.food) and self.food[self.eaten] == (r, c):
            self.eaten += 1                    # grow: the tail stays
        else:
            self.cells.remove(self.body.pop())
        if (r, c) in self.cells:
            return -1
        self.body.appendleft((r, c))
        self.cells.add((r, c))
        return self.eaten

def play(width, height, food, moves):
    game, out = SnakeGame(width, height, food), []
    for d in moves:
        out.append(game.move(d))
        if out[-1] == -1:
            break
    return out`,
        time: '$O(1)$ expected per move', space: '$O(s)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Invariant** between moves: `body` lists the snake’s cells from head to tail and `cells` holds exactly the same cells. The loop needs two kinds of operation, add and remove at the ends and "is this cell occupied?". No single structure does both in constant time, so two are kept in step.' },
        { t: 'p', text: 'The order inside `move` follows the rule in the statement. The tail leaves first, so entering its old cell is legal; when the snake eats, the tail stays and still counts as an obstacle. A snake of four cells going round a 2 × 2 board shows the difference: every move enters the cell the tail has just left.' },
      ],
      tests: [
        { input: 'play(3, 2, [(1, 2), (0, 1)], "RDRULU")', expected: '[0, 0, 1, 1, 2, -1]' },
        { input: 'play(2, 2, [(0, 1), (1, 1), (1, 0)], "RDLURD")', expected: '[1, 2, 3, 3, 3, 3]' },
        { input: 'play(3, 3, [(0, 1), (0, 2), (1, 2), (1, 1)], "RRDLU")', expected: '[1, 2, 3, 4, -1]' },
        { input: 'play(1, 1, [], "L")', expected: '[-1]' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'truefalse', id: 'kc-hint', prompt: [{ t: 'p', text: 'Once an interviewer has given a hint, the round can no longer go well.' }], answer: false, why: 'Hints are normal. What matters is how quickly and how well you use them.' },
      { type: 'mcq', id: 'kc-stuck', prompt: [{ t: 'p', text: 'At minute 16 you have only an $O(n²)$ idea. What is the best move?' }], options: [
        { text: 'Say so, give its cost, and ask to code it while keeping an eye out for better.', correct: true, why: 'It secures working code and shows your judgement, and invites a hint.' },
        { text: 'Keep thinking silently until the faster idea arrives.', correct: false, why: 'The interviewer sees nothing and time for code and tests disappears.' },
        { text: 'Start writing clever code and work out the idea as you go.', correct: false, why: 'Code without a plan usually has to be thrown away.' },
        { text: 'Say the problem cannot be done faster.', correct: false, why: 'That is a claim of a lower bound, which you have not shown.' },
      ] },
      { type: 'mcq', id: 'kc-neighbours', prompt: [{ t: 'p', text: 'In the log problem, why is it enough to compare each sorted time with the one two places earlier (limit 3)?' }], options: [
        { text: 'If any three requests fit a window, some three consecutive sorted ones do.', correct: true, why: 'Replacing the other two by the immediate successors of the earliest only shrinks the span.' },
        { text: 'Requests are evenly spaced.', correct: false, why: 'Nothing says so.' },
        { text: 'Only the first three requests of a user matter.', correct: false, why: 'A burst may come at any time.' },
        { text: 'The dict keeps the times in order.', correct: false, why: 'The lists keep arrival order; that is why each is sorted.' },
      ] },
    ],
    mcqs: [
      { type: 'mcq', id: 'mcq-evidence', prompt: [{ t: 'p', text: 'Which is evidence of **verification**?' }], options: [
        { text: 'Tracing the finished function on an input chosen to hit the boundary.', correct: true, why: 'It checks the code against the specification, unprompted.' },
        { text: 'Saying the solution is $O(n log n)$.', correct: false, why: 'That is analysis, not a check of correctness.' },
        { text: 'Typing quickly without mistakes.', correct: false, why: 'That concerns coding, and says nothing about testing.' },
        { text: 'Saying "this should work".', correct: false, why: 'A belief, not a check.' },
      ] },
      { type: 'mcq', id: 'mcq-oa', prompt: [{ t: 'p', text: 'An online assessment gives points per hidden test passed. You have a slow correct solution in mind and an unfinished fast one. What is sensible?' }], options: [
        { text: 'Submit the slow one first, then improve.', correct: true, why: 'It banks the small tests; the improved version can replace it.' },
        { text: 'Submit nothing until the fast one is done.', correct: false, why: 'Running out of time would score zero.' },
        { text: 'Explain the fast idea in comments only.', correct: false, why: 'Tests run code; comments pass none.' },
        { text: 'Print the expected outputs of the examples.', correct: false, why: 'Hidden tests differ, and it is dishonest.' },
      ] },
      { type: 'mcq', id: 'mcq-seen', prompt: [{ t: 'p', text: 'You recognise the problem from practice. What do you do?' }], options: [
        { text: 'Tell the interviewer, and let them choose.', correct: true, why: 'Honest, and it costs little.' },
        { text: 'Act as if discovering the solution step by step.', correct: false, why: 'Follow-ups often expose it, and trust is lost.' },
        { text: 'Write the solution from memory as fast as possible.', correct: false, why: 'It shows recall, not reasoning.' },
        { text: 'Refuse to solve it.', correct: false, why: 'Unnecessary; the interviewer decides.' },
      ] },
      { type: 'mcq', id: 'mcq-format', prompt: [{ t: 'p', text: 'Which question to a recruiter most changes how you should practise?' }], options: [
        { text: 'Can I run my code during the interview?', correct: true, why: 'If not, you must practise tracing and writing correct code without a run.' },
        { text: 'What is the interviewer’s favourite language?', correct: false, why: 'You choose among the allowed languages.' },
        { text: 'How many people applied?', correct: false, why: 'It changes nothing you do.' },
        { text: 'Will the questions be hard?', correct: false, why: 'Any answer is too vague to act on.' },
      ] },
      { type: 'complexity', id: 'cx-group', prompt: [{ t: 'p', text: 'A candidate, for each of $u$ users, scans all $n$ log entries to collect that user’s times, then sorts them. Cost?' }], options: [
        { text: '$O(n · u + n log n)$', correct: true, why: '$u$ scans of $n$, plus sorting groups whose sizes add to $n$.' },
        { text: '$O(n log n)$', correct: false, why: 'That ignores the repeated scans, which reach $n²$ when every entry is a new user.' },
        { text: '$O(n + u)$', correct: false, why: 'The scans multiply: each user reads the whole list.' },
        { text: '$O(u · n log n)$', correct: false, why: 'Each sort handles one user’s entries, not all $n$.' },
      ] },
    ],
    conceptual: [
      { id: 'con-strong', question: 'Choose two scoring dimensions. For each, describe one concrete thing you will do in your next practice round that an observer could see.',
        modelAnswer: [{ t: 'p', text: 'For example, verification: after writing the function and before running it, trace one input that hits a boundary, writing the values of the loop variables. Communication: before the first line of code, say the plan and its cost in two sentences and ask "does that sound reasonable?". Both are visible and checkable.' }],
        rubric: ['Two different dimensions.', 'Actions, not intentions such as "be clearer".', 'An observer could say whether it happened.'] },
      { id: 'con-questions', question: 'You have a first-round video interview next week and know nothing about it. What do you ask, and how does each answer change your preparation?',
        modelAnswer: [{ t: 'p', text: 'Length and number of problems (how to time practice); editor and whether code runs (whether to drill hand tracing); allowed language (which syntax to refresh); permitted tools (what to practise without); round types (whether to prepare design or behavioural material).' }],
        rubric: ['At least four questions.', 'Each tied to a change in preparation.', 'No assumption about the answers.'] },
      { id: 'con-bruteforce', question: 'Why is saying the brute force aloud worthwhile even when you already know the optimal solution?',
        modelAnswer: [{ t: 'p', text: 'It confirms that you understood the problem, gives a correct baseline to compare and test against, and makes the reason for the improvement visible: what work is wasted and what removes it. It takes under a minute. Do not spend time coding it unless asked.' }],
        rubric: ['Baseline for correctness.', 'Shows the reasoning behind the improvement.', 'Notes it should be brief.'] },
    ],
    codingExercises: [
      { id: 'ex-first-heavy', prompt: [{ t: 'p', text: 'Follow-up from the round: `logs` is sorted by time. Return the user who is **first** to make 3 requests within 60 seconds (inclusive), or `None`.' }],
        starterCode: `def first_heavy(logs):
    """logs: list of (time, user), times non-decreasing."""`,
        solution: `from collections import defaultdict, deque

def first_heavy(logs):
    recent = defaultdict(lambda: deque(maxlen=2))
    for t, user in logs:
        q = recent[user]
        if len(q) == 2 and t - q[0] <= 60:
            return user
        q.append(t)
    return None`,
        tests: [
          { input: 'first_heavy([(0, "a"), (1, "b"), (2, "b"), (50, "a"), (60, "a"), (61, "b")])', expected: "'a'" },
          { input: 'first_heavy([(0, "a"), (30, "a"), (61, "a")])', expected: 'None' },
          { input: 'first_heavy([])', expected: 'None' },
          { input: 'first_heavy([(5, "x"), (5, "x"), (5, "x")])', expected: "'x'" },
        ] },
    ],
    masteryChallenge: {
      id: 'how-interviews-work/celebrity', title: 'Run a full round: find the celebrity', level: 'interview', patterns: ['two-pointers'],
      statement: [
        { t: 'p', text: 'There are $n$ people. A **celebrity** is known by everyone else and knows nobody else. Your only tool is `knows(a, b)`; here it reads a matrix where `m[a][b] == 1` means $a$ knows $b$. Return the celebrity’s index, or −1. Use as few calls as you can.' },
        { t: 'p', text: 'Do it as a whole round with a 35-minute timer, speaking aloud: restate, give an example with no celebrity, state a brute force with its number of calls, improve it, argue correctness, code, trace, and state the call count. Then score yourself on the four dimensions.' },
      ],
      examples: [
        { input: 'm = [[1, 1, 0], [0, 1, 0], [1, 1, 1]]', output: '1' },
        { input: 'm = [[1, 1], [1, 1]]', output: '-1', explanation: 'Each knows the other.' },
      ],
      constraints: ['$1 ≤ n ≤ 3000$', '`m[i][i] = 1`; ignore it.'],
      hints: [
        'How many celebrities can there be?',
        'One call `knows(a, b)` always rules out one of the two people. Which, for each answer?',
        'Keep one candidate through a single pass, then verify it.',
      ],
      bruteForce: {
        idea: 'Test every person against every other.',
        code: `def find_celebrity(m):
    n = len(m)
    knows = lambda a, b: m[a][b] == 1
    for c in range(n):
        if all(knows(i, c) and not knows(c, i) for i in range(n) if i != c):
            return c
    return -1`,
        time: '$O(n²)$ calls', space: '$O(1)$',
      },
      optimized: {
        idea: 'Eliminate down to one candidate, then verify it.',
        code: `def find_celebrity(m):
    n = len(m)
    knows = lambda a, b: m[a][b] == 1
    c = 0
    for i in range(1, n):
        if knows(c, i):
            c = i                            # c knows someone: not a celebrity
    for i in range(n):
        if i != c and (knows(c, i) or not knows(i, c)):
            return -1
    return c`,
        time: '$O(n)$: at most $3(n − 1)$ calls', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Two celebrities would have to know each other and not know each other, so there is at most one. In the first loop, `knows(c, i)` true rules out `c`; false rules out `i`, who is not known by everyone. So each step discards exactly one person who cannot be the celebrity, and if one exists, it is the survivor. The survivor is only a **candidate**: when nobody is a celebrity, someone still survives, hence the second loop.' },
        { t: 'p', text: 'Calls: $n − 1$ to eliminate and at most $2(n − 1)$ to verify. A lower bound: any correct method must confirm that all $n − 1$ others know the winner and the winner knows none of them, so $2(n − 1)$ calls are unavoidable.' },
      ],
      tests: [
        { input: 'find_celebrity([[1, 1, 0], [0, 1, 0], [1, 1, 1]])', expected: '1' },
        { input: 'find_celebrity([[1, 1], [1, 1]])', expected: '-1' },
        { input: 'find_celebrity([[1]])', expected: '0' },
        { input: 'find_celebrity([[1, 0], [0, 1]])', expected: '-1' },
        { input: 'find_celebrity([[1, 0, 0], [1, 1, 0], [1, 0, 1]])', expected: '0' },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      '**Stages** are filters and differ by employer: ask the recruiter about format, editor, language and permitted tools.',
      '**Four headings:** problem solving, coding, verification, communication. Each needs evidence that can be seen or heard.',
      '**45 minutes is about 35:** understand 5, design 7, code 15, test 7, follow-up 3.',
      '**Checkpoints:** no better idea by minute 15 → code the brute force; say what you are deciding.',
      '**Hints** are information; answer them literally, then use them.',
      '**Practise the round:** timer, speaking, trace before running, score yourself.',
    ],
    complexity: [
      { operation: 'group, sort, compare neighbours', worst: '$O(n log n)$', space: '$O(n)$', why: 'The sorts dominate.' },
      { operation: 'stream of requests', average: '$O(1)$ each', space: '$O(u)$', why: 'A bounded queue per user.' },
    ],
    templates: [
      { id: 'tpl-round', title: 'The script of a round', lang: 'text', code: `1. "So the input is ... and I return ..."      restate
2. "Can it be empty / repeated / negative?"    clarify
3. "For example ... gives ..."                 one example, get a yes
4. "Simplest way: ... costing ..."             baseline
5. "The waste is ... so instead ..."           improve, give cost
6. "Shall I code that?"                        agree
7. code, saying decisions
8. trace an example, then edge cases           before being asked
9. "Time ..., space ..., trade-off ..."        close` },
    ],
  },

  flashcards: [
    { id: 'fc-four', front: 'The four things a coding round can show?', back: 'Problem solving, coding, verification, communication.' },
    { id: 'fc-budget', front: 'Working minutes in a 45-minute round?', back: 'About 35: understand, design, code, test, follow-up.' },
    { id: 'fc-minute15', front: 'Minute 15, only brute force: what now?', back: 'Say so, give its cost, ask to code it, keep looking.' },
    { id: 'fc-ask', front: 'Three things to ask the recruiter?', back: 'Round format, whether code runs, which tools and languages are allowed.' },
    { id: 'fc-narrate', front: 'What should narration contain?', back: 'Decisions and reasons, not keystrokes.' },
    { id: 'fc-neighbours', front: 'k events within a window: the sorted test?', back: '`ts[i] - ts[i-k+1] <= window` for some `i`.' },
  ],
};
