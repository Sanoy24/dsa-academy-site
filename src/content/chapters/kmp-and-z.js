// Chapter 88 · KMP and the Z-Algorithm [Advanced]. Data only (schema v1).
// Builds on strings (naive search) and two-pointers (an index that never moves back).
// Contents: borders and the borders-of-borders lemma; the prefix function with correctness and amortized
// proofs; wrong fallbacks; KMP search; periods and repeated units; the Z-function with proof; how pi and z
// relate; the prefix automaton; choosing between the methods.
// Convention: pi[i] = length of the longest proper border of p[:i + 1]; z[i] = longest common prefix of
// s and s[i:], with z[0] = len(s).
// Static diagrams only.

const A = (values, highlight, pointers) => ({ kind: 'array', values, ...(highlight ? { highlight } : {}), ...(pointers ? { pointers } : {}) });
const C = (s, highlight, pointers) => A([...s], highlight, pointers);

export default {
  schemaVersion: 1,
  id: 'kmp-and-z',

  // A — objectives
  objectives: [
    'Define **borders** and prove that all borders of a string are found by taking the longest border again and again.',
    'Compute the **prefix function** in $O(m)$, with a proof of correctness and an amortized proof of the running time.',
    'Show with counterexamples why resetting to 0, decreasing by 1, and falling back only once are all wrong.',
    'Search a text with **KMP** in $O(n + m)$ without ever moving back in the text.',
    'Read the smallest **period** and the repeated unit of a string from its longest border.',
    'Compute the **Z-function** in $O(n)$ and prove why values may be copied inside the Z-box.',
    'Convert between the two views, and build the **prefix automaton** for streams and counting problems.',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'strings': 'You need the naive search: try every start, compare up to $m$ characters, $O(n · m)$ in the worst case. This chapter removes the repeated comparisons.',
    'two-pointers': 'You need the argument "this pointer only moves forward, so the inner loop is $O(n)$ in total". Both algorithms rest on it.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'You are listening for a melody of eight notes in a long recording. Seven notes have matched; the eighth is wrong. The naive listener rewinds the tape to the second note and starts again. But you **know** the last seven notes: they are the first seven notes of the melody. Whatever can be learned by rewinding is already in your memory. So do not rewind. Ask instead: how much of the melody\'s beginning have I just heard at the **end** of those seven notes?' },
    { t: 'p', text: 'This question depends only on the melody, not on the recording, so it can be answered in advance. That is the idea of Knuth, Morris and Pratt (KMP). The text is read once from left to right.' },
    { t: 'p', text: 'Measured on a text of 10,000 letters a and the pattern of 999 letters a followed by b: the naive search makes 9,001,000 character comparisons and takes 0.45 s in Python. KMP makes 19,001 and takes 0.0014 s.' },
    { t: 'predict', prompt: 'The pattern is "abacabab". The first seven characters "abacaba" have matched, the eighth does not. How many characters at the end of "abacaba" are also a beginning of the pattern (fewer than all seven)?', accept: ['3'], numeric: true, placeholder: 'a number', explain: '**3**: "aba" stands at the end and at the beginning of "abacaba". The search continues as if three characters had matched. Longer candidates fail: "caba", "acaba" and "bacaba" are not beginnings of the pattern.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'borders', title: 'Borders', label: 'essential',
      blocks: [
        { t: 'p', text: 'A **border** of a string $s$ is a string that is both a prefix and a suffix of $s$, but not $s$ itself. The empty string is always a border of a non-empty string. The borders of "abacaba" are "aba", "a" and "". Prefix and suffix may overlap: "aaaa" has the borders "aaa", "aa", "a" and "".' },
        { t: 'figure', diagram: C('abacaba', [0, 1, 2, 4, 5, 6]), caption: 'The longest border of "abacaba" is "aba", at both ends.' },
        { t: 'callout', tone: 'proof', title: 'Lemma 1: the borders of s are its longest border b and the borders of b', blocks: [
          { t: 'p', text: '**Every border of $b$ is a border of $s$.** It is a prefix of $b$, which is a prefix of $s$; and a suffix of $b$, which is a suffix of $s$.' },
          { t: 'p', text: '**Every other border $c$ of $s$ is a border of $b$.** It is shorter than $b$. Both $c$ and $b$ are prefixes of $s$, so the shorter one, $c$, is a prefix of $b$. Both are suffixes of $s$, so $c$ is also a suffix of $b$. ∎' },
        ] },
        { t: 'p', text: 'So all borders form a **chain**: longest border, its longest border, and so on down to the empty string. For "abacaba": 7 → 3 → 1 → 0. Knowing one number per prefix, the length of its longest border, is enough to list them all in decreasing order.' },
      ],
    },
    {
      id: 'prefix-function', title: 'The prefix function', label: 'essential',
      blocks: [
        { t: 'p', text: 'For a pattern $p$ let `pi[i]` be the length of the longest border of the prefix `p[:i + 1]`. This array is called the **prefix function** or failure function.' },
        { t: 'figure', diagram: A([0, 0, 1, 0, 1, 2, 3, 2], [7]), caption: '`pi` for "abacabab". The last value: "abacabab" ends with "ab", which is also its beginning.' },
        { t: 'p', text: 'How does `pi[i]` follow from the earlier values? Remove the last character from both ends of the argument:' },
        { t: 'callout', tone: 'proof', title: 'Lemma 2: one step', blocks: [
          { t: 'p', text: '`p[:i + 1]` has a border of length $k + 1$ if and only if `p[:i]` has a border of length $k$ **and** `p[k] == p[i]`.' },
          { t: 'p', text: 'The border of length $k + 1$ consists of the prefix `p[:k]` followed by `p[k]`, and also of the last $k$ characters of `p[:i]` followed by `p[i]`. The two agree exactly when the first $k$ characters agree and the last ones do. ∎' },
        ] },
        { t: 'p', text: 'So we look for the **longest** border of `p[:i]` that can be extended by `p[i]`. Lemma 1 lists the candidates in decreasing order: $k = pi[i − 1]$, then $pi[k − 1]$, and so on. The first one with `p[k] == p[i]` wins. If not even $k = 0$ can be extended, `pi[i] = 0`.' },
        { t: 'code', code: `def prefix_function(p):
    pi = [0] * len(p)
    k = 0                               # longest border of p[:i]
    for i in range(1, len(p)):
        while k > 0 and p[k] != p[i]:
            k = pi[k - 1]               # next shorter border
        if p[k] == p[i]:
            k += 1
        pi[i] = k
    return pi

print(prefix_function('abacabab'))      # [0, 0, 1, 0, 1, 2, 3, 2]` },
        { t: 'callout', tone: 'proof', title: 'Running time: O(m), although there is a loop in a loop', blocks: [
          { t: 'p', text: 'Watch the value of $k$. It starts at 0 and is never negative. It increases by at most 1 per value of $i$, so by at most $m − 1$ in total. Every pass of the `while` body **decreases** $k$ by at least 1, because a border is shorter than its string. A quantity that rises by at most $m − 1$ in total and never falls below 0 can be decreased at most $m − 1$ times. So the `while` body runs at most $m − 1$ times over the whole algorithm. Everything else is $O(1)$ per $i$. ∎' },
          { t: 'p', text: 'A single character can still cost many steps: in "aaaaab" the last character walks down the whole chain 4, 3, 2, 1, 0. The earlier characters have paid for it by raising $k$. This is an [amortized](#amortized-analysis) bound with $k$ as the potential.' },
        ] },
      ],
    },
    {
      id: 'fallback', title: 'Three wrong fallbacks', label: 'essential',
      blocks: [
        { t: 'p', text: 'The line `k = pi[k - 1]` is where most implementations go wrong. Each shortcut below looks plausible, and each fails on a pattern of four to six letters.' },
        { t: 'table', head: ['Shortcut', 'Pattern', 'It computes', 'Correct', 'What goes wrong'], rows: [
          ['reset: `k = 0`', '"aabaaa"', '0 1 0 1 2 **1**', '0 1 0 1 2 **2**', 'skips the border "a", which could be extended to "aa"'],
          ['decrease: `k -= 1`', '"ababb"', '0 0 1 2 **2**', '0 0 1 2 **0**', 'tests $k = 1$, but "a" is not a suffix of "abab"'],
          ['`if` instead of `while`', '"aaab"', '0 1 2 **1**', '0 1 2 **0**', 'stops at the border "a", which does not fit either, and keeps it'],
        ] },
        { t: 'callout', tone: 'counterexample', title: 'The same mistakes in the search', blocks: [
          { t: 'p', text: '**Reset loses matches.** Search "aab" in "aaab". After "aa" we have $k = 2$, and the third a does not match b. Correct: fall back to $k = 1$ and extend to 2; then b completes the match at index 1. With a reset to 0, the third a gives only $k = 1$, the b does not fit, and the match is **missed**.' },
          { t: 'p', text: '**Decreasing by 1 invents matches.** Search "ab" in "abb". After the match at index 0 we have $k = 2$. Decreasing gives $k = 1$, which claims "the last character read was a". It was b. The next b then "completes" a match at index 1, where the text is "bb".' },
        ] },
        { t: 'p', text: 'The first shortcut skips borders, the second one uses lengths that are not borders. The chain of Lemma 1 contains **exactly** the borders, so it does neither.' },
      ],
    },
    {
      id: 'search', title: 'KMP search', label: 'essential',
      blocks: [
        { t: 'p', text: 'Now read the text. Keep one number $k$: the length of the longest prefix of the pattern that is a **suffix of the text read so far**. The update is the same as in the prefix function, only that the new character comes from the text:' },
        { t: 'code', code: `def kmp_search(text, p):
    pi, k, found = prefix_function(p), 0, []
    for i, c in enumerate(text):
        while k > 0 and p[k] != c:
            k = pi[k - 1]
        if p[k] == c:
            k += 1
        if k == len(p):                 # a match ends at i
            found.append(i - k + 1)
            k = pi[k - 1]               # overlapping matches stay possible
    return found

def prefix_function(p):
    pi, k = [0] * len(p), 0
    for i in range(1, len(p)):
        while k > 0 and p[k] != p[i]:
            k = pi[k - 1]
        if p[k] == p[i]:
            k += 1
        pi[i] = k
    return pi

print(kmp_search('abacabacabab', 'abacabab'))   # [4]
print(kmp_search('aaaa', 'aa'))                 # [0, 1, 2]` },
        { t: 'callout', tone: 'proof', title: 'Theorem: every occurrence is reported, and nothing else, in O(n + m)', blocks: [
          { t: 'p', text: '**Invariant.** At the start of each round, $k$ is the largest length $< m$ such that `p[:k]` is a suffix of `text[:i]`. It holds at the start with $k = 0$.' },
          { t: 'p', text: '**One round.** A prefix of $p$ of length $j + 1$ is a suffix of `text[:i + 1]` exactly when `p[:j]` is a suffix of `text[:i]` and `p[j] == text[i]` (as in Lemma 2). Which $j < m$ satisfy the first condition? The largest is $k$. The others are shorter suffixes of the text, so they are suffixes and prefixes of `p[:k]`, which makes them its borders. The `while` loop goes through exactly these in decreasing order, so it finds the longest prefix that can be extended.' },
          { t: 'p', text: '**Matches.** A match ends at $i$ exactly when the new length is $m$, and then it is reported. Setting $k$ to the longest border of $p$ gives the largest length below $m$, so the invariant holds again.' },
          { t: 'p', text: '**Time.** $k$ rises by at most 1 per character of the text and falls with every fallback, so there are at most $n$ fallbacks in total, plus $O(m)$ for the prefix function. ∎' },
        ] },
        { t: 'p', text: 'The index $i$ never moves back. So KMP can search a **stream** (network data, a file larger than memory) and needs only the pattern, `pi` and $k$.' },
        { t: 'p', text: '**Shortcut for interviews.** The prefix function alone solves the search: compute it for `p + "#" + text`, where the separator occurs in neither string. A value of $m$ marks the end of a match. The separator prevents values larger than $m$. The price is $O(n + m)$ memory.' },
      ],
    },
    {
      id: 'periods', title: 'Periods and repeated units', label: 'essential',
      blocks: [
        { t: 'p', text: 'A number $q$ with $1 ≤ q ≤ n$ is a **period** of $s$ if $s[i] = s[i − q]$ for all $i ≥ q$: shifting the string by $q$ makes it fit on itself. "abaabaab" has period 3: aba aba ab. The last copy may be cut off.' },
        { t: 'callout', tone: 'proof', title: 'Lemma 3: q is a period exactly when s has a border of length n − q', blocks: [
          { t: 'p', text: 'The condition $s[i] = s[i − q]$ for $q ≤ i < n$ says that `s[q:]` and `s[:n - q]` are equal character by character. The first is the suffix of length $n − q$, the second the prefix of the same length. ∎ So the **smallest period is $n − pi[n − 1]$**.' },
        ] },
        { t: 'p', text: 'Is $s$ a whole number of copies of a shorter string $u$? With the smallest period $q$, the rule is: yes, if and only if $q < n$ and $q$ divides $n$. Then `s[:q]` is the shortest unit. The direction "if" is clear. The other one needs an argument:' },
        { t: 'callout', tone: 'proof', title: 'If s consists of at least two copies of a string of length d, then q divides d', blocks: [
          { t: 'p', text: '$d$ is a period, so $q ≤ d ≤ n/2$ and $q + d ≤ n$. **Claim: if $q < d$, then $d − q$ is a period too.** We must show $s[i] = s[i + d − q]$ whenever both indices exist. If $i ≥ q$, step back first: $s[i] = s[i − q] = s[i − q + d]$. If $i < q$, step forward first: $i + d < q + d ≤ n$, so $s[i] = s[i + d] = s[i + d − q]$.' },
          { t: 'p', text: 'The claim can be repeated with $q$ and $d − q$ (their sum is even smaller). This is Euclid\'s algorithm by subtraction, so $gcd(q, d)$ is a period. It is at most $q$, and $q$ is the smallest period, so $gcd(q, d) = q$: $q$ divides $d$, and $d$ divides $n$. ∎' },
        ] },
        { t: 'callout', tone: 'counterexample', title: 'A period alone is not enough', blocks: [
          { t: 'p', text: '"abaabaab" has $n = 8$ and `pi[7] = 5`, so the smallest period is 3. But 3 does not divide 8, and the string is not a repetition. The test $pi[n − 1] > 0$ is wrong as well: "aba" has the border "a" and no repeated unit.' },
        ] },
      ],
    },
    {
      id: 'z', title: 'The Z-function', label: 'essential',
      blocks: [
        { t: 'p', text: 'The second approach asks a more direct question for each position: how far does the string starting here agree with the **beginning** of the string? `z[i]` is the length of the longest common prefix of $s$ and `s[i:]`. We set `z[0] = n`.' },
        { t: 'figure', diagram: A([8, 0, 1, 0, 3, 0, 2, 0], [4]), caption: '`z` for "abacabab". From index 4 on, "aba" agrees with the beginning; then b meets c.' },
        { t: 'p', text: '**Search:** in `p + "#" + text`, the pattern occurs in the text exactly where $z = m$. No proof is needed beyond the definition, which is why many people find Z easier to use.' },
        { t: 'p', text: '**Computing it in linear time.** Remember the stretch `s[l:r]` that agrees with the beginning, `s[l:r] == s[:r - l]`, and reaches **furthest to the right**: the Z-box. For a new index $i < r$ inside the box, the box is a copy of the beginning, so position $i$ corresponds to position $i − l$, whose value is known:' },
        { t: 'callout', tone: 'proof', title: 'Why the copy is right', blocks: [
          { t: 'p', text: 'Let $l < i < r$. From the box, `s[i:r] == s[i - l:r - l]`. Let $v = z[i − l]$ and let $w = r − i$ be what is left of the box.' },
          { t: 'p', text: '**Case $v < w$.** At $i − l$ the agreement with the beginning ends after $v$ characters, and the first mismatch lies still inside the copied stretch. The same $v$ characters and the same mismatch appear at $i$. So `z[i] = v` exactly.' },
          { t: 'p', text: '**Case $v ≥ w$.** The first $w$ characters agree for certain. What comes at index $r$ and beyond has not been seen yet: compare directly from there.' },
          { t: 'p', text: 'In both cases $min(v, w)$ characters are certain, and continuing with direct comparisons is correct (in the first case the first comparison fails at once). For $i ≥ r$ nothing is known, so start at 0. ∎' },
        ] },
        { t: 'p', text: '**Time.** Every **successful** direct comparison looks at a character at index $r$ or beyond and moves $r$ to the right. $r$ only grows, up to $n$: at most $n$ successes. Each $i$ has at most one failed comparison. Together at most $2n$: $O(n)$. The argument is the one from [Two Pointers](#two-pointers).' },
        { t: 'callout', tone: 'counterexample', title: 'Forgetting the minimum', blocks: [
          { t: 'p', text: 'With `k = z[i - l]` alone, "aaab" fails. At $i = 1$: "aa" agrees, `z[1] = 2`, box $[1, 3)$. At $i = 2$: `z[1] = 2`, but only 1 character of the box is left, and the character behind it is b. The right value is 1.' },
        ] },
      ],
    },
    {
      id: 'relation', title: 'Two views of the same information', label: 'advanced',
      blocks: [
        { t: 'p', text: '`pi` looks **back**: which prefix **ends** here? `z` looks **forward**: how long is the prefix that **starts** here? If `z[i] = L`, then the prefix of length $L$ occupies the positions $i … i + L − 1$, and at every position $j$ among them a prefix of length $j − i + 1$ ends. So:' },
        { t: 'formula', text: 'pi[j] = max of j − i + 1 over all i ≥ 1 with i + z[i] > j', caption: '…and 0 if there is no such i. The smallest such i gives the maximum.' },
        { t: 'p', text: 'Because the **smallest** $i$ wins, one pass from left to right fills each `pi[j]` when it is covered for the first time: $O(n)$ (it is a coding exercise). The other direction is possible in linear time too, but computing `z` directly is simpler.' },
        { t: 'table', head: ['', 'Prefix function / KMP', 'Z-function'], rows: [
          ['question at a position', 'longest prefix **ending** here', 'longest prefix **starting** here'],
          ['streams', 'yes, one character at a time', 'needs the text behind the position'],
          ['memory for a search', '$O(m)$', '$O(n + m)$ in the simple version'],
          ['natural for', 'periods, borders, automata, deleting while reading', 'comparing a suffix or a shifted copy with the beginning, "match with one error"'],
          ['time', '$O(n + m)$', '$O(n + m)$'],
        ] },
      ],
    },
    {
      id: 'automaton', title: 'The prefix automaton', label: 'advanced',
      blocks: [
        { t: 'p', text: 'The state of KMP is one number $k$ from 0 to $m$. The next state depends only on $k$ and the next character. So all transitions can be put into a table `go[k][c]`: the longest prefix of $p$ that is a suffix of `p[:k] + c`. This is the **prefix automaton** (or KMP automaton).' },
        { t: 'p', text: '**Building it in $O(m · σ)$** for an alphabet of $σ$ characters. From state $k$ with the right character `p[k]` go to $k + 1$. With any other character, KMP would fall back to the border $x$ of `p[:k]` and act as from there, so the row of $k$ is a **copy of the row of $x$** with one entry changed. As $x < k$, that row is finished.' },
        { t: 'table', head: ['state', 'read so far', 'a', 'b', 'c'], rows: [
          ['0', '""', '1', '0', '0'],
          ['1', '"a"', '1', '2', '0'],
          ['2', '"ab"', '3', '0', '0'],
          ['3', '"aba"', '1', '2', '4'],
          ['4', '"abac"', '1', '0', '0'],
        ], caption: 'The automaton for "abac". Row 3 is row 1 (the border "a" of "aba") with the entry for c changed to 4. Row 4 is row 0, since "abac" has only the empty border.' },
        { t: 'p', text: '**What it is good for.** First, a worst case of $O(1)$ **per character**: plain KMP is $O(1)$ only on average over the text, and one character can cost $O(m)$ (or $O(log m)$ with a refined failure function). Second, dynamic programming: "count the strings of length $n$ that do not contain $p$" has $k$ as its state, as in [State-Machine DP](#dp-state-machine). The mastery challenge combines this with [digit DP](#digit-dp).' },
      ],
    },
    {
      id: 'choose', title: 'When to use what', label: 'essential',
      blocks: [
        { t: 'table', head: ['Situation', 'Use'], rows: [
          ['one search in real code', '`text.find(p)`, `p in text`: compiled code, 0.3 ms where a Python loop needs 20 ms'],
          ['guaranteed $O(n + m)$, or a stream', 'KMP'],
          ['periods, repeated units, borders', 'prefix function'],
          ['a suffix or a shift compared with the beginning', 'Z-function'],
          ['many comparisons of arbitrary substrings', '[prefix hashes](#string-hashing)'],
          ['many patterns at once', '[Aho–Corasick](#advanced-strings): KMP on a trie'],
          ['many different patterns over time, one fixed text', '[suffix array](#advanced-strings)'],
        ] },
        { t: 'p', text: '**Strengths:** exact, deterministic, linear in the worst case, a dozen lines. **Weaknesses:** every character of the text is read. Practical tools often use methods that compare from the **end** of the pattern and can skip text (Boyer–Moore, used by GNU `grep`); they are faster on ordinary text.' },
        { t: 'p', text: '**Where it is used:** searching in data streams, detecting periodic patterns in signals and DNA, and as a building block of Aho–Corasick, which scans network traffic for thousands of signatures. In interviews the prefix function appears mostly in disguise: "smallest repeating unit", "shortest palindrome", "remove all occurrences".' },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { diagram: C('abacabab', [0, 1, 6, 7]), caption: 'The pattern "abacabab" with its longest border "ab".' },
    { diagram: A([0, 0, 1, 0, 1, 2, 3, 2]), caption: 'Its prefix function: which prefix ends here?' },
    { diagram: A([8, 0, 1, 0, 3, 0, 2, 0]), caption: 'Its Z-function: how long is the prefix that starts here? The 3 at index 4 covers the positions 4 to 6, where `pi` counts 1, 2, 3.' },
    { diagram: A([1, 2, 3, 4, 5, 6, 7, 4, 5, 6, 7, 8], [6, 7, 11]), caption: 'The value of $k$ while KMP searches "abacabab" in "abacabacabab". At index 7 it falls from 7 to 3 and then rises to 4. The match ends at index 11.' },
  ],

  // F — code
  code: [
    {
      id: 'kmp', title: 'Prefix function and KMP search',
      code: `def prefix_function(p):
    """pi[i] = length of the longest proper border of p[:i + 1]."""
    pi = [0] * len(p)
    k = 0
    for i in range(1, len(p)):
        while k > 0 and p[k] != p[i]:   # p[:k] is a border but cannot be extended
            k = pi[k - 1]               # try the next shorter border
        if p[k] == p[i]:
            k += 1
        pi[i] = k
    return pi

def kmp_search(text, p):
    """All start indices of p in text, overlaps included."""
    if not p:
        return list(range(len(text) + 1))
    pi = prefix_function(p)
    k, found = 0, []                    # p[:k] is a suffix of the text read so far
    for i, c in enumerate(text):
        while k > 0 and p[k] != c:
            k = pi[k - 1]
        if p[k] == c:
            k += 1
        if k == len(p):
            found.append(i - k + 1)
            k = pi[k - 1]
    return found

print(prefix_function('abacabab'))              # [0, 0, 1, 0, 1, 2, 3, 2]
print(kmp_search('abacabacabab', 'abacabab'))   # [4]
print(kmp_search('aaab', 'aab'))                # [1]
print(kmp_search('abababa', 'aba'))             # [0, 2, 4]`,
      walkthrough: [
        { lines: [3, 5], text: '`pi[0] = 0`: a single character has only the empty border. The loop therefore starts at 1.' },
        { lines: [6, 7], text: 'Walk down the chain of borders. Note the index: the longest border of the prefix of **length** $k$ is stored at index $k − 1$.' },
        { lines: [8, 10], text: 'Either `p[k]` fits and the border grows by one, or $k$ is 0 and stays 0.' },
        { lines: [15, 16], text: 'Without this check `p[0]` would fail for an empty pattern. The empty string occurs at every position.' },
        { lines: [18, 23], text: 'The same three steps with the text character $c$. Here $k < m$ always holds, so `p[k]` exists.' },
        { lines: [24, 26], text: 'A match. Falling back to the longest border allows overlaps and restores $k < m$. With `k = 0` the third search would find only 0 and 4.' },
      ],
      tests: [
        { input: "prefix_function('aabaaab')", expected: '[0, 1, 0, 1, 2, 2, 3]' },
        { input: "prefix_function('')", expected: '[]' },
        { input: "kmp_search('abc', 'abcd')", expected: '[]' },
        { input: "kmp_search('ab', '')", expected: '[0, 1, 2]' },
        { input: "kmp_search('mississippi', 'issi')", expected: '[1, 4]' },
      ],
    },
    {
      id: 'z', title: 'Z-function and Z search',
      code: `def z_function(s):
    """z[i] = length of the longest common prefix of s and s[i:]; z[0] = len(s)."""
    n = len(s)
    z = [n] * n
    l = r = 0                           # s[l:r] == s[:r - l], r as large as possible
    for i in range(1, n):
        k = min(z[i - l], r - i) if i < r else 0
        while i + k < n and s[k] == s[i + k]:
            k += 1
        z[i] = k
        if i + k > r:
            l, r = i, i + k
    return z

def z_search(text, p, sep='#'):
    """All start indices of p in text; sep must not occur in p or text."""
    m = len(p)
    z = z_function(p + sep + text)
    return [i - m - 1 for i in range(m + 1, len(z)) if z[i] == m]

print(z_function('abacabab'))                   # [8, 0, 1, 0, 3, 0, 2, 0]
print(z_function('aaab'))                       # [4, 2, 1, 0]
print(z_search('abacabacabab', 'abacabab'))     # [4]`,
      walkthrough: [
        { lines: [5, 5], text: 'The box is half-open. At the beginning it is empty.' },
        { lines: [7, 7], text: 'Inside the box: copy the value from the corresponding position, but at most up to the end of the box. Outside: start with 0. As $i > l ≥ 1$ for a non-empty box, $i − l$ is an index between 1 and $i − 1$, whose value is known.' },
        { lines: [8, 9], text: 'Compare directly. If the copied value was smaller than the rest of the box, the first comparison fails.' },
        { lines: [11, 12], text: 'Keep the box that reaches furthest to the right. The time bound depends on this.' },
        { lines: [15, 19], text: 'Position $i$ of the joined string is position $i − m − 1$ of the text. The separator stops every agreement after $m$ characters, so `== m` suffices.' },
      ],
      tests: [
        { input: "z_function('')", expected: '[]' },
        { input: "z_function('aaaa')", expected: '[4, 3, 2, 1]' },
        { input: "z_function('aabcaabxaaaz')", expected: '[12, 1, 0, 0, 3, 1, 0, 0, 2, 2, 1, 0]' },
        { input: "z_search('aaaa', 'aa')", expected: '[0, 1, 2]' },
        { input: "z_search('abc', 'abcd')", expected: '[]' },
      ],
    },
    {
      id: 'periods', title: 'All borders, smallest period, repeated unit',
      code: `def prefix_function(p):
    pi, k = [0] * len(p), 0
    for i in range(1, len(p)):
        while k > 0 and p[k] != p[i]:
            k = pi[k - 1]
        if p[k] == p[i]:
            k += 1
        pi[i] = k
    return pi

def border_lengths(s):
    """Lengths of all non-empty borders, longest first."""
    pi, out = prefix_function(s), []
    k = pi[-1] if s else 0
    while k > 0:
        out.append(k)
        k = pi[k - 1]
    return out

def unit(s):
    """Shortest u with s == u * k (k = 1 if s is not a repetition); s non-empty."""
    n = len(s)
    q = n - prefix_function(s)[-1]      # smallest period
    return s[:q] if n % q == 0 else s

print(border_lengths('abacaba'), border_lengths('aaaa'))    # [3, 1] [3, 2, 1]
print(unit('abcabcabc'), unit('abaabaab'), unit('aba'))     # abc abaabaab aba`,
      walkthrough: [
        { lines: [11, 18], text: 'Lemma 1 as code: follow the chain. Together with Lemma 3, $n − k$ for each $k$ gives all periods smaller than $n$.' },
        { lines: [20, 24], text: 'If the smallest period does not divide $n$, no unit exists. If the string has no border, $q = n$ and the unit is the whole string.' },
      ],
      tests: [
        { input: "border_lengths('')", expected: '[]' },
        { input: "border_lengths('abab')", expected: '[2]' },
        { input: "unit('a')", expected: "'a'" },
        { input: "unit('abab')", expected: "'ab'" },
        { input: "unit('aaaaaa')", expected: "'a'" },
      ],
    },
    {
      id: 'automaton', title: 'Prefix automaton [Advanced]',
      code: `def build_automaton(p, alphabet):
    """go[k][c] = longest prefix of p that is a suffix of p[:k] + c, for k = 0..len(p)."""
    go = [{c: 0 for c in alphabet}]
    go[0][p[0]] = 1
    x = 0                               # state of the longest proper border of p[:k]
    for k in range(1, len(p) + 1):
        row = go[x].copy()              # a wrong character acts as from the border
        if k < len(p):
            row[p[k]] = k + 1           # the right character
            go.append(row)
            x = go[x][p[k]]             # border of p[:k + 1]
        else:
            go.append(row)              # after a full match: continue from the border
    return go

def find_all(text, p, alphabet):
    go, k, found = build_automaton(p, alphabet), 0, []
    for i, c in enumerate(text):
        k = go[k].get(c, 0)             # a character outside the alphabet resets
        if k == len(p):
            found.append(i - k + 1)
    return found

go = build_automaton('abac', 'abc')
print([list(row.values()) for row in go[:3]])       # [[1, 0, 0], [1, 2, 0], [3, 0, 0]]
print([list(row.values()) for row in go[3:]])       # [[1, 2, 4], [1, 0, 0]]
print(find_all('ababacabac', 'abac', 'abc'))        # [2, 6]`,
      walkthrough: [
        { lines: [3, 5], text: 'State 0: only the first character of the pattern leads on.' },
        { lines: [7, 10], text: 'Copy the row of the border state, then set the one entry that differs.' },
        { lines: [11, 11], text: 'The border of `p[:k + 1]` is where the automaton gets from $x$ with `p[k]`. This is Lemma 2, and it replaces the prefix function. As $x < k$, the row of $x$ is not the one that was just changed.' },
        { lines: [16, 22], text: 'One dictionary lookup per character, without an inner loop. The rows printed below are those of the table in the text.' },
      ],
      tests: [
        { input: "[list(r.values()) for r in build_automaton('abac', 'abc')]", expected: '[[1, 0, 0], [1, 2, 0], [3, 0, 0], [1, 2, 4], [1, 0, 0]]' },
        { input: "find_all('ababacabac', 'abac', 'abc')", expected: '[2, 6]' },
        { input: "find_all('aaaa', 'aa', 'a')", expected: '[0, 1, 2]' },
        { input: "find_all('axa', 'a', 'ab')", expected: '[0, 2]' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'naive search', best: '$O(n)$', average: '$O(n)$ on random text', worst: '$Θ(n · m)$', space: '$O(1)$', why: 'On random text most starts fail after a few characters; "aaa…ab" in "aaa…a" fails only at the last one.' },
      { operation: 'prefix function', best: '$Θ(m)$', worst: '$Θ(m)$', space: '$Θ(m)$', why: '$k$ rises at most $m − 1$ times by 1, and every fallback lowers it: at most $m − 1$ fallbacks.' },
      { operation: 'KMP search', best: '$Θ(n + m)$', worst: '$Θ(n + m)$', space: '$Θ(m)$', why: 'The same argument over the text: at most $n$ fallbacks. Only `pi` and $k$ are stored.' },
      { operation: 'one character in KMP', best: '$O(1)$', average: '$O(1)$ amortized', worst: '$O(m)$', why: 'One character can walk down the whole chain of borders.' },
      { operation: 'Z-function', best: '$Θ(n)$', worst: '$Θ(n)$', space: '$Θ(n)$', why: 'Each successful comparison moves the right end of the box; each index has at most one failed comparison.' },
      { operation: 'prefix automaton', worst: 'build $Θ(m · σ)$, $O(1)$ per character', space: '$Θ(m · σ)$', why: 'One row of $σ$ entries per state, each a copy with one change.' },
    ],
    notes: [
      { t: 'p', text: '**In practice** the naive method is hard to beat on ordinary text. On random text over two letters ($n = 100,000$, $m = 1000$), KMP in Python took 10 ms and the Z-function 21 ms, a naive Python loop about 8 ms, and the compiled `find` 0.3 ms. The point of KMP is the guarantee.' },
      { t: 'p', text: '**The joined string** `p + "#" + text` costs $O(n + m)$ extra memory, for the string and for the array.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'The prefix function of "abacabab"', level: 'easy',
      problem: [{ t: 'p', text: 'Compute `pi` by hand, with every comparison.' }],
      steps: [
        { text: '`pi[0] = 0`. $i = 1$: b against `p[0]` = a: no, 0. $i = 2$: a against a: yes, $k = 1$. $i = 3$: c against `p[1]` = b: no; fall back to `pi[0]` = 0; c against a: no, 0.', state: A([0, 0, 1, 0, '·', '·', '·', '·'], [2]) },
        { text: '$i = 4, 5, 6$: a, b, a agree with `p[0]`, `p[1]`, `p[2]`: $k = 1, 2, 3$.', state: A([0, 0, 1, 0, 1, 2, 3, '·'], [4, 5, 6]) },
        { text: '$i = 7$: b against `p[3]` = c: no. Fall back to `pi[2]` = 1: the longest border of "aba" is "a".', state: C('abacabab', [3, 7], { k: 3, i: 7 }) },
        { text: 'b against `p[1]` = b: yes, $k = 2$. So `pi[7] = 2`. A reset to 0 would have given 0 here: b against `p[0]` = a.', state: C('abacabab', [1, 7], { k: 1, i: 7 }) },
        { text: 'Result: 0 0 1 0 1 2 3 2. The value of $k$ rose five times and fell twice.', state: A([0, 0, 1, 0, 1, 2, 3, 2]) },
      ],
      takeaway: 'Compare `p[k]` with `p[i]`. On a mismatch replace $k$ by the border of the border and compare again.',
    },
    {
      title: 'KMP search without going back', level: 'medium',
      problem: [{ t: 'p', text: 'Search "abacabab" in "abacabacabab" with `pi` = 0 0 1 0 1 2 3 2.' }],
      steps: [
        { text: 'The first seven characters match: $k = 7$ after index 6.', state: C('abacabacabab', [0, 1, 2, 3, 4, 5, 6]) },
        { text: 'Index 7 is c, but `p[7]` = b. Fall back to `pi[6]` = 3: the last three characters read, "aba", are a beginning of the pattern. `p[3]` = c fits: $k = 4$.', state: C('abacabacabab', [4, 5, 6, 7]) },
        { text: 'This means a shift of the pattern by 4 positions. The starts 1, 2 and 3 were excluded without looking at the text again.' },
        { text: 'Indices 8 to 11 are a, b, a, b: $k = 5, 6, 7, 8$. A match ends at 11 and starts at $11 − 8 + 1 = 4$.', state: C('abacabacabab', [4, 5, 6, 7, 8, 9, 10, 11]) },
        { text: 'Afterwards $k$ = `pi[7]` = 2, ready for an overlapping match. In total 13 character comparisons for 12 characters.' },
      ],
      takeaway: 'The text index only moves forward. A mismatch shifts the pattern by $k − pi[k − 1]$.',
    },
    {
      title: 'The Z-function of the same string', level: 'medium',
      problem: [{ t: 'p', text: 'Compute `z` for "abacabab" and mark where a value is copied.' }],
      steps: [
        { text: '$i = 1$: b against a: `z[1] = 0`. $i = 2$: a fits, then c against b: `z[2] = 1`, box $[2, 3)$. $i = 3$: outside the box; c against a: 0.', state: A([8, 0, 1, 0, '·', '·', '·', '·'], [2]) },
        { text: '$i = 4$: outside. a, b, a fit, then b against c: `z[4] = 3`, box $[4, 7)$.', state: C('abacabab', [4, 5, 6], { l: 4, r: 7 }) },
        { text: '$i = 5$: inside the box. It corresponds to $5 − 4 = 1$ with `z[1] = 0`, and $0 < 7 − 5$: exactly 0, copied.' },
        { text: '$i = 6$: corresponds to 2 with `z[2] = 1`, and $r − i = 1$. The copied stretch ends at the border of the box, so compare further: `s[1]` = b against `s[7]` = b fits. The string ends: `z[6] = 2`, box $[6, 8)$.', state: C('abacabab', [6, 7], { l: 6, i: 6 }) },
        { text: '$i = 7$: corresponds to 1 with value 0: copied. Result: 8 0 1 0 3 0 2 0.', state: A([8, 0, 1, 0, 3, 0, 2, 0]) },
        { text: 'Compare with `pi`: `z[4] = 3` covers positions 4, 5, 6 with 1, 2, 3; `z[6] = 2` gives position 7 the value $7 − 6 + 1 = 2$. ✓' },
      ],
      takeaway: 'A value inside the box is final. A value that touches the end of the box is a starting point for direct comparisons.',
    },
    {
      title: 'Is it a repetition?', level: 'hard',
      problem: [{ t: 'p', text: 'Find the smallest period of "abcabcabc" and of "abaabaab", and decide whether they are repetitions of a shorter string.' }],
      steps: [
        { text: '"abcabcabc": `pi` = 0 0 0 1 2 3 4 5 6. Longest border 6, smallest period $9 − 6 = 3$.', state: C('abcabcabc', [3, 4, 5, 6, 7, 8]) },
        { text: '3 divides 9: it is "abc" three times.' },
        { text: '"abaabaab": `pi` = 0 0 1 1 2 3 4 5. Longest border "abaab", smallest period $8 − 5 = 3$.', state: C('abaabaab', [3, 4, 5, 6, 7]) },
        { text: '3 does not divide 8. By the theorem, no unit exists: if the string consisted of two or more copies of a string of length $d$, then 3 would divide $d$ and $d$ would divide 8.' },
        { text: 'The chain of borders gives all periods: borders 5, 2 (and 0), so the periods are 3, 6 and 8. None below 8 divides 8. ✓' },
      ],
      takeaway: 'Period = length − border. A repetition needs a period that divides the length, and testing the smallest one is enough.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Falling back to `pi[k]` instead of `pi[k - 1]`', blocks: [
      { t: 'p', text: '$k$ is a length; the prefix of length $k$ ends at index $k − 1$. `pi[k]` describes the prefix including the character that has just failed. In the worst case the loop does not end: for "aab…" with $k = 1$, `pi[1] = 1`, so $k$ never changes.' },
    ] },
    { kind: 'mistake', title: 'Resetting k to 0 after a match', blocks: [
      { t: 'p', text: 'This misses overlapping occurrences: "aba" in "abababa" occurs at 0, 2 and 4, and a reset finds only 0 and 4. It is right only if the task asks for **non-overlapping** matches.' },
    ] },
    { kind: 'mistake', title: 'Joining pattern and text without a separator', blocks: [
      { t: 'p', text: 'In `p + text`, values can exceed $m$, and borders can reach across the seam. For "aa" + "aaa" the Z-values at the text positions are 3, 2, 1: a test for `== m` misses the first match. With a separator that occurs in neither string the values are 2, 2, 1.' },
    ] },
    { kind: 'misconception', title: '"The loop in the loop makes it O(m²)"', blocks: [
      { t: 'p', text: 'Count the total number of fallbacks, not the maximum per character. Every fallback lowers $k$, and $k$ is raised at most once per character. This explanation is asked for in almost every interview about KMP.' },
    ] },
    { kind: 'misconception', title: '"A border longer than half the string means that the string is a repetition"', blocks: [
      { t: 'p', text: '"abaabaab" has a border of length 5 out of 8 and is not a repetition. A long border means a small **period**; for a repetition the period must also divide the length.' },
    ] },
    { kind: 'edge-case', title: 'Boundaries', blocks: [
      { t: 'list', items: [
        'Empty pattern: `p[0]` fails. Treat it separately.',
        'Pattern longer than the text: nothing special, $k$ never reaches $m$.',
        'A pattern of length 1: `pi = [0]`, and after every match $k$ = 0.',
        '`z[0]`: some sources use 0, others $n$. Decide, and check formulas such as $i + z[i] = n$ at $i = 0$.',
        'A string of length 1 has the smallest period 1, which divides 1: "is it a repetition of a **shorter** string?" also needs $q < n$.',
      ] },
    ] },
    { kind: 'interview-pitfall', title: 'Writing KMP when `in` is enough, or being unable to write it when asked', blocks: [
      { t: 'p', text: 'For a sub-step such as "check whether t is a rotation of s", `t in s + s` is a good answer; mention that a linear guarantee needs KMP. If the interviewer asks for KMP itself, define the border first, state the invariant for $k$, then write the three lines of the loop. Someone who knows the invariant can rebuild the code; someone who memorised the code usually loses the `− 1`.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'string-matching', note: 'KMP or Z for a guaranteed linear search; the prefix function for borders, periods and repeated units.' },
    { pattern: 'two-pointers', note: 'In both algorithms one index only moves forward, which is the whole running-time proof.' },
    { pattern: 'stack', note: 'Keeping the KMP state of every remaining character on a stack allows deleting matches while reading.' },
    { pattern: 'dp-state-machine', note: 'The number of matched characters is a state. The prefix automaton gives the transitions for "contains" and "avoids".' },
    { pattern: 'dp-1d', note: 'The prefix function is a DP over prefixes, and counting the occurrences of all prefixes adds up along its links.' },
  ],

  // K — problems
  problems: [
    {
      id: 'kmp-and-z/count-occurrences', title: 'Count overlapping occurrences', level: 'beginner', patterns: ['string-matching'],
      statement: [{ t: 'p', text: 'Return how often the non-empty string `pattern` occurs in `text`. Occurrences may overlap. The running time must be $O(n + m)$ in the worst case. (`text.count` does not count overlaps.)' }],
      examples: [
        { input: "text = 'abababa', pattern = 'aba'", output: '3' },
        { input: "text = 'aaaa', pattern = 'aa'", output: '3', explanation: '`"aaaa".count("aa")` gives 2.' },
      ],
      constraints: ['$1 ≤ m ≤ n ≤ 10⁶$'],
      hints: [
        'After a mismatch, what do you already know about the last characters of the text?',
        'Keep the length of the longest prefix of the pattern that ends at the current character.',
        'After a match, continue with the longest border of the pattern, not with 0.',
      ],
      bruteForce: {
        idea: 'Compare at every start.',
        code: `def count_occurrences(text, pattern):
    m = len(pattern)
    return sum(text[i:i + m] == pattern for i in range(len(text) - m + 1))`,
        time: '$O(n · m)$', space: '$O(m)$',
      },
      optimized: {
        idea: 'KMP with a counter.',
        code: `def count_occurrences(text, pattern):
    pi, k = [0] * len(pattern), 0
    for i in range(1, len(pattern)):
        while k > 0 and pattern[k] != pattern[i]:
            k = pi[k - 1]
        if pattern[k] == pattern[i]:
            k += 1
        pi[i] = k
    count = k = 0
    for c in text:
        while k > 0 and pattern[k] != c:
            k = pi[k - 1]
        if pattern[k] == c:
            k += 1
        if k == len(pattern):
            count += 1
            k = pi[k - 1]
    return count`,
        time: '$O(n + m)$', space: '$O(m)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Before each character, $k$ is the length of the longest prefix of the pattern, shorter than the pattern, that is a suffix of the text read so far. The next character can only extend a border of this prefix (or the prefix itself), and the loop tries them from long to short. So $k$ reaches $m$ exactly when an occurrence ends here. Falling back to the longest border afterwards keeps the invariant, so overlapping occurrences are found.' },
        { t: 'p', text: 'Every fallback lowers $k$, and $k$ rises at most once per character: at most $n$ fallbacks.' },
      ],
      tests: [
        { input: "count_occurrences('abababa', 'aba')", expected: '3' },
        { input: "count_occurrences('aaaa', 'aa')", expected: '3' },
        { input: "count_occurrences('abc', 'd')", expected: '0' },
        { input: "count_occurrences('aaab', 'aab')", expected: '1' },
      ],
    },
    {
      id: 'kmp-and-z/repeated-unit', title: 'Repeated substring', level: 'easy', patterns: ['string-matching'],
      statement: [{ t: 'p', text: 'Return the largest $k$ such that the non-empty string `s` consists of $k$ copies of one string. ($k = 1$ means that `s` is not a repetition.)' }],
      examples: [
        { input: "s = 'abcabcabcabc'", output: '4' },
        { input: "s = 'aba'", output: '1' },
      ],
      constraints: ['$1 ≤ len(s) ≤ 10⁶$'],
      hints: [
        'The length of the unit divides the length of the string. How long does it take to test all divisors?',
        'If the string is a repetition with a unit of length $d$, it fits on itself after a shift by $d$. What does that say about borders?',
        'The smallest shift is $n$ minus the longest border.',
      ],
      bruteForce: {
        idea: 'Test every divisor of $n$ as the length of the unit.',
        code: `def copies(s):
    n = len(s)
    for d in range(1, n + 1):
        if n % d == 0 and s[:d] * (n // d) == s:
            return n // d`,
        time: '$O(n · d(n))$, $d(n)$ = number of divisors', space: '$O(n)$',
      },
      optimized: {
        idea: 'Smallest period from the prefix function.',
        code: `def copies(s):
    n, k = len(s), 0
    pi = [0] * n
    for i in range(1, n):
        while k > 0 and s[k] != s[i]:
            k = pi[k - 1]
        if s[k] == s[i]:
            k += 1
        pi[i] = k
    q = n - pi[-1]                          # smallest period
    return n // q if n % q == 0 else 1`,
        time: '$O(n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'A border of length $b$ is the same as a period $n − b$, so $q = n − pi[n − 1]$ is the smallest period. If $q$ divides $n$, the string consists of $n/q$ copies of `s[:q]`. More copies are impossible, since their length would be a smaller period.' },
        { t: 'p', text: 'If $q$ does not divide $n$, there is no repetition: a unit of length $d ≤ n/2$ would be a period with $q + d ≤ n$, and then $gcd(q, d)$ is a period too, as shown in the text. It cannot be smaller than $q$, so $q$ divides $d$ and therefore $n$, a contradiction.' },
        { t: 'p', text: 'A trick with library functions: the first index $> 0$ at which `s` occurs in `s + s` is the length of the unit.' },
      ],
      tests: [
        { input: "copies('abcabcabcabc')", expected: '4' },
        { input: "copies('aba')", expected: '1' },
        { input: "copies('abaabaab')", expected: '1' },
        { input: "copies('a')", expected: '1' },
        { input: "copies('aaaa')", expected: '4' },
      ],
    },
    {
      id: 'kmp-and-z/prefix-occurrences', title: 'Occurrences of every prefix', level: 'medium', patterns: ['string-matching', 'dp-1d'],
      statement: [{ t: 'p', text: 'For the string `s`, return a list `c` in which `c[k - 1]` is the number of occurrences of the prefix `s[:k]` in `s`, for $k = 1 … n$.' }],
      examples: [
        { input: "s = 'abacaba'", output: '[4, 2, 2, 1, 1, 1, 1]', explanation: '"a" occurs 4 times, "ab" and "aba" twice each.' },
      ],
      constraints: ['$1 ≤ len(s) ≤ 10⁵$'],
      hints: [
        'Count occurrences by the position at which they **end**. Which prefixes end at position $i$?',
        'The one of length $i + 1$, then the one of length `pi[i]`, its border, and so on. Walking each chain may be too slow for "aaaa…".',
        'Count only the longest one at each position. Then hand the counts down the chain, from long prefixes to short ones.',
      ],
      bruteForce: {
        idea: 'Count each prefix separately.',
        code: `def prefix_occurrences(s):
    n = len(s)
    return [sum(s.startswith(s[:k], i) for i in range(n - k + 1))
            for k in range(1, n + 1)]`,
        time: '$O(n³)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Prefix function, then add up along the border links.',
        code: `def prefix_occurrences(s):
    n, k = len(s), 0
    pi = [0] * n
    for i in range(1, n):
        while k > 0 and s[k] != s[i]:
            k = pi[k - 1]
        if s[k] == s[i]:
            k += 1
        pi[i] = k
    count = [1] * (n + 1)                   # the prefix itself ends once at its own end
    for length in range(n, 0, -1):          # long prefixes first
        count[pi[length - 1]] += count[length]
    return count[1:]`,
        time: '$O(n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'At position $i$ the prefixes that end there are the one of length $i + 1$ and all borders of it, which form the chain $i + 1 → pi[i] → …$ by Lemma 1. So the number of occurrences of the prefix of length $k$ is the number of lengths whose chain contains $k$.' },
        { t: 'p', text: 'Read the links as a tree: the parent of length $L$ is `pi[L - 1]`, a smaller number. The answer for $k$ is the size of its subtree. Going from long to short, the count of $L$ is complete when it is added to its parent, because all children are longer. (`count[0]` collects the empty prefix and is dropped.)' },
        { t: 'p', text: 'With the Z-function: the prefix of length $k$ starts at every $i$ with $z[i] ≥ k$. Count the values and add them up from the largest.' },
      ],
      tests: [
        { input: "prefix_occurrences('abacaba')", expected: '[4, 2, 2, 1, 1, 1, 1]' },
        { input: "prefix_occurrences('aaaa')", expected: '[4, 3, 2, 1]' },
        { input: "prefix_occurrences('x')", expected: '[1]' },
      ],
    },
    {
      id: 'kmp-and-z/remove-occurrences', title: 'Remove all occurrences', level: 'medium', patterns: ['string-matching', 'stack'],
      statement: [{ t: 'p', text: 'While the string `part` occurs in `s`, remove its **leftmost** occurrence. Return what is left.' }],
      examples: [
        { input: "s = 'daabcbaabcbc', part = 'abc'", output: "'dab'", explanation: 'dabaabcbc → dababc → dab' },
        { input: "s = 'axxxxyyyyb', part = 'xy'", output: "'ab'" },
      ],
      constraints: ['$1 ≤ len(part) ≤ len(s) ≤ 10⁵$'],
      hints: [
        'After a removal, a new occurrence can only appear across the seam. Must the search start again from the beginning?',
        'Build the result character by character on a stack. An occurrence always appears at its end.',
        'After popping an occurrence, which KMP state applies? The one that belonged to the character now on top.',
      ],
      bruteForce: {
        idea: 'Do what the statement says.',
        code: `def remove_occurrences(s, part):
    while part in s:
        s = s.replace(part, '', 1)
    return s`,
        time: '$O(n²/m)$ copies plus the searches', space: '$O(n)$',
      },
      optimized: {
        idea: 'A stack of characters with the KMP state after each of them.',
        code: `def remove_occurrences(s, part):
    m, k = len(part), 0
    pi = [0] * m
    for i in range(1, m):
        while k > 0 and part[k] != part[i]:
            k = pi[k - 1]
        if part[k] == part[i]:
            k += 1
        pi[i] = k

    chars, states = [], [0]                 # states[j]: state after chars[:j]
    for c in s:
        k = states[-1]
        while k > 0 and part[k] != c:
            k = pi[k - 1]
        if part[k] == c:
            k += 1
        chars.append(c)
        states.append(k)
        if k == m:
            del chars[-m:], states[-m:]     # back to the situation before the match
    return ''.join(chars)`,
        time: '$O(n + m)$', space: '$O(n + m)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Order.** All occurrences have the same length, so the leftmost one is the one that **ends** first. While reading, the stack never contains a complete occurrence, so the first one to appear ends at the current character. Removing it is what the statement asks for. The stack is then the string without it, up to the current position, and again free of occurrences.' },
        { t: 'p', text: '**State.** `states[j]` depends only on the first $j$ characters on the stack. After popping $m$ characters, the state on top is the right one for what is left. No comparison is repeated.' },
        { t: 'p', text: '**Time.** A pop can restore a large state, so the usual argument needs care. Look at the $m$ characters of one removed occurrence. The state was $s₀ < m$ before them and $m$ after them. It rose by at most 1 per character, at most $m$ in total, and ended at $m ≥ s₀$, so it fell by at most $s₀ < m$: at most one fallback per removed character on average. Each character is removed at most once. For the characters that stay, the usual argument holds. Together at most $n$ fallbacks.' },
      ],
      tests: [
        { input: "remove_occurrences('daabcbaabcbc', 'abc')", expected: "'dab'" },
        { input: "remove_occurrences('axxxxyyyyb', 'xy')", expected: "'ab'" },
        { input: "remove_occurrences('aaaaa', 'aa')", expected: "'a'" },
        { input: "remove_occurrences('abc', 'abc')", expected: "''" },
      ],
    },
    {
      id: 'kmp-and-z/shortest-palindrome', title: 'Shortest palindrome by adding in front', level: 'hard', patterns: ['string-matching'],
      statement: [{ t: 'p', text: 'You may add characters **in front of** `s`. Return the shortest palindrome that can be obtained.' }],
      examples: [
        { input: "s = 'aacecaaa'", output: "'aaacecaaa'" },
        { input: "s = 'abcd'", output: "'dcbabcd'" },
      ],
      constraints: ['$0 ≤ len(s) ≤ 5 · 10⁴$', 'lowercase letters'],
      hints: [
        'Which part of `s` can stay as the middle of the palindrome? It must be a palindrome itself and stand at the beginning.',
        'So find the longest palindromic **prefix**. What does its reverse look like in the reversed string?',
        'It is a prefix of `s` and a suffix of `s[::-1]`: a border of `s + "#" + s[::-1]`.',
      ],
      bruteForce: {
        idea: 'Test the prefixes from long to short.',
        code: `def shortest_palindrome(s):
    for k in range(len(s), 0, -1):
        if s[:k] == s[:k][::-1]:
            return s[k:][::-1] + s
    return s`,
        time: '$O(n²)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'The longest border of the string joined with its reverse.',
        code: `def shortest_palindrome(s):
    t = s + '#' + s[::-1]
    pi, k = [0] * len(t), 0
    for i in range(1, len(t)):
        while k > 0 and t[k] != t[i]:
            k = pi[k - 1]
        if t[k] == t[i]:
            k += 1
        pi[i] = k
    return s[pi[-1]:][::-1] + s`,
        time: '$O(n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Reduction.** Let the result be $x + s$ with $|x| ≤ |s|$ (never more than $n − 1$ characters are needed: mirror everything around the first character). A palindrome starts with the reverse of its end, so $x$ is the reverse of the last $|x|$ characters of $s$, and what remains of $s$, a prefix, must be a palindrome. So the shortest $x$ belongs to the longest palindromic prefix.' },
        { t: 'p', text: '**As a border.** The suffix of length $k$ of the reversed string is the reverse of `s[:k]`. It equals `s[:k]` exactly when `s[:k]` is a palindrome. The borders of `s + "#" + reverse` have length at most $n$, because the separator occurs only once. So they are exactly the palindromic prefixes, and the last value of `pi` is the longest. For $s$ empty, $t$ = "#" gives 0. ∎' },
      ],
      tests: [
        { input: "shortest_palindrome('aacecaaa')", expected: "'aaacecaaa'" },
        { input: "shortest_palindrome('abcd')", expected: "'dcbabcd'" },
        { input: "shortest_palindrome('')", expected: "''" },
        { input: "shortest_palindrome('aba')", expected: "'aba'" },
      ],
    },
    {
      id: 'kmp-and-z/one-mismatch', title: 'First match with at most one error', level: 'interview', patterns: ['string-matching'],
      statement: [{ t: 'p', text: 'Return the smallest index $i$ such that `text[i:i + m]` differs from `pattern` (of length $m$) in **at most one** position, or $−1$.' }],
      examples: [
        { input: "text = 'abcdefg', pattern = 'bcdffg'", output: '1', explanation: '"bcdefg" differs in one position.' },
        { input: "text = 'ababbababa', pattern = 'bacaba'", output: '4' },
        { input: "text = 'abcd', pattern = 'dba'", output: '-1' },
      ],
      constraints: ['$1 ≤ m ≤ n ≤ 10⁵$', 'lowercase letters'],
      hints: [
        'Suppose there is exactly one error. What do the parts before and after it look like?',
        'How long is the agreement from the left at start $i$? And from the right, at end $i + m$?',
        'The Z-function of `pattern + "#" + text`, and of the two reversed strings. The agreements must add up to at least $m − 1$.',
      ],
      bruteForce: {
        idea: 'Count the differences at every start.',
        code: `def one_mismatch(text, pattern):
    m = len(pattern)
    for i in range(len(text) - m + 1):
        if sum(a != b for a, b in zip(text[i:i + m], pattern)) <= 1:
            return i
    return -1`,
        time: '$O(n · m)$', space: '$O(m)$',
      },
      optimized: {
        idea: 'Longest agreement from the left and from the right with two Z-functions.',
        code: `def one_mismatch(text, pattern):
    def z_function(s):
        z, l, r = [0] * len(s), 0, 0
        for i in range(1, len(s)):
            k = min(z[i - l], r - i) if i < r else 0
            while i + k < len(s) and s[k] == s[i + k]:
                k += 1
            z[i] = k
            if i + k > r:
                l, r = i, i + k
        return z

    n, m = len(text), len(pattern)
    before = z_function(pattern + '#' + text)[m + 1:]
    after = z_function(pattern[::-1] + '#' + text[::-1])[m + 1:]
    for i in range(n - m + 1):
        # after[n - i - m]: agreement of the ends of text[:i + m] and pattern
        if before[i] + after[n - i - m] >= m - 1:
            return i
    return -1`,
        time: '$O(n + m)$', space: '$O(n + m)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Let $a$ be the number of characters that agree from the left at start $i$, and $b$ the number that agree from the right at end $i + m$, both at most $m$. If the window equals the pattern, $a = b = m$. Otherwise the first difference is at position $a$ of the pattern and the last one at position $m − 1 − b$. There is exactly one difference if and only if these are the same position: $a + b = m − 1$. With two or more, $a < m − 1 − b$, so $a + b < m − 1$. Hence the condition $a + b ≥ m − 1$ is exact.' },
        { t: 'p', text: '**The index.** Position $e$ of the text (exclusive end) corresponds to start $n − e$ in the reversed text, with $e = i + m$. The value `z[0]` is never used, so 0 is fine for it.' },
      ],
      tests: [
        { input: "one_mismatch('abcdefg', 'bcdffg')", expected: '1' },
        { input: "one_mismatch('ababbababa', 'bacaba')", expected: '4' },
        { input: "one_mismatch('abcd', 'dba')", expected: '-1' },
        { input: "one_mismatch('xyz', 'a')", expected: '0' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'trace', id: 'kc-trace', prompt: [{ t: 'p', text: 'What does this print?' }], code: `p = 'ababaca'
pi, k = [0] * len(p), 0
for i in range(1, len(p)):
    while k > 0 and p[k] != p[i]:
        k = pi[k - 1]
    if p[k] == p[i]:
        k += 1
    pi[i] = k
print(pi)`, answer: '[0, 0, 1, 2, 3, 0, 1]',
        why: '"aba" has the border "a", "abab" the border "ab", "ababa" the border "aba". Then c: $k$ falls from 3 to 1 to 0, and nothing fits. The last a starts again with 1.' },
      { type: 'truefalse', id: 'kc-half', prompt: [{ t: 'p', text: 'If the longest border of a string of length 12 has length 8, the string consists of three copies of a string of length 4.' }], answer: true, why: 'The smallest period is $12 − 8 = 4$, and 4 divides 12. So the string is `s[:4]` three times.' },
      { type: 'mcq', id: 'kc-z', prompt: [{ t: 'p', text: 'What is the Z-function of "aabaa" (with `z[0] = n`)?' }], options: [
        { text: '5 1 0 2 1', correct: true, why: 'Index 1: "a", then b against a. Index 3: "aa", then the end. Index 4: "a".' },
        { text: '0 1 0 1 2', correct: false, why: 'That is the prefix function: it says which prefix **ends** at a position.' },
        { text: '5 1 0 1 1', correct: false, why: 'At index 3 both characters agree with "aa": the value is 2.' },
        { text: '5 0 0 2 1', correct: false, why: 'At index 1, the first character a agrees with the beginning, so the value is 1.' },
      ] },
    ],
    mcqs: [
      { type: 'mcq', id: 'mcq-fallback', prompt: [{ t: 'p', text: 'KMP has matched $k > 0$ characters, and the next one does not fit. Why is `pi[k - 1]` the right next candidate?' }], options: [
        { text: 'It is the length of the longest shorter prefix of the pattern that is also a suffix of the text read so far.', correct: true, why: 'The last $k$ characters read are `p[:k]`, so the shorter candidates are exactly its borders.' },
        { text: 'It is the last position at which the mismatched character occurred in the pattern.', correct: false, why: 'That is the bad-character rule of Boyer–Moore. `pi` knows nothing about the new character.' },
        { text: 'It is the number of characters by which the pattern must be shifted.', correct: false, why: 'The shift is $k − pi[k − 1]$; `pi[k - 1]` is what remains matched.' },
        { text: 'It guarantees that the next comparison succeeds.', correct: false, why: 'It may fail again. That is why there is a `while` loop.' },
      ] },
      { type: 'complexity', id: 'cx-amortized', prompt: [{ t: 'p', text: 'How many times can the body of the `while` loop run during a KMP search in a text of length $n$ (without the preprocessing)?' }], options: [
        { text: 'At most $n$ times in total', correct: true, why: '$k$ is raised at most $n$ times by 1, each fallback lowers it by at least 1, and it never becomes negative.' },
        { text: 'At most once per character', correct: false, why: 'A single character can cause up to $m$ fallbacks, for example a b after "aaaa".' },
        { text: '$Θ(n · m)$ in the worst case', correct: false, why: 'That multiplies the worst single character by $n$. Not every character can be that expensive.' },
        { text: '$O(n log m)$', correct: false, why: 'The refined failure function has $O(log m)$ per character, but the total is $O(n)$ for both.' },
      ] },
      { type: 'mcq', id: 'mcq-zbox', prompt: [{ t: 'p', text: 'In the Z-algorithm, $i$ lies inside the box $[l, r)$ and `z[i - l] < r - i`. What follows?' }], options: [
        { text: '`z[i] = z[i - l]` exactly.', correct: true, why: 'The mismatch after `z[i - l]` characters lies inside the copied stretch, so it appears at $i$ too.' },
        { text: '`z[i]` is at least `z[i - l]` and may be larger.', correct: false, why: 'That is the case `z[i - l] ≥ r - i`, where the mismatch lies beyond the known stretch.' },
        { text: '`z[i] = r - i`.', correct: false, why: 'That would be a lower bound in the other case.' },
        { text: 'Nothing; compare from the start.', correct: false, why: 'That would be correct but quadratic on "aaaa…".' },
      ] },
      { type: 'mcq', id: 'mcq-period', prompt: [{ t: 'p', text: 'A string of length 10 has `pi[9] = 7`. Which statement is true?' }], options: [
        { text: 'Its smallest period is 3, and it is not a repetition of a shorter string.', correct: true, why: '$10 − 7 = 3$, and 3 does not divide 10.' },
        { text: 'Its smallest period is 7.', correct: false, why: '7 is the length of the border. The period is what is missing to $n$.' },
        { text: 'It consists of copies of a string of length 3.', correct: false, why: 'The last copy is cut off, since $10 = 3 · 3 + 1$.' },
        { text: 'It might be two copies of a string of length 5.', correct: false, why: 'Then 3 would have to divide 5.' },
      ] },
      { type: 'mcq', id: 'mcq-stream', prompt: [{ t: 'p', text: 'You must report matches in a data stream **as soon as** they are complete, with memory $O(m)$ and constant worst-case time per character. The alphabet is small. What fits?' }], options: [
        { text: 'The prefix automaton', correct: true, why: 'One table lookup per character; the table has $O(m · σ)$ entries, which is $O(m)$ for a constant alphabet.' },
        { text: 'Plain KMP', correct: false, why: 'Constant only on average: one character can cost $O(m)$ fallbacks.' },
        { text: 'The Z-function of pattern + separator + text', correct: false, why: 'It needs the text behind a position and stores a value for each character.' },
        { text: 'A suffix array of the stream', correct: false, why: 'It needs the complete text in advance.' },
      ] },
    ],
    conceptual: [
      { id: 'con-correct', question: 'Prove that the prefix function algorithm finds the longest border of every prefix.',
        modelAnswer: [{ t: 'p', text: 'Induction on $i$. Assume all values before $i$ are right and $k$ = `pi[i - 1]`. A border of length $j + 1$ of `p[:i + 1]` consists of a border of length $j$ of `p[:i]` and the condition `p[j] == p[i]`. So we want the largest border length $j$ of `p[:i]` with `p[j] == p[i]`. The borders of `p[:i]` are its longest border $b$ and the borders of $b$: any shorter border $c$ is a prefix of $b$ (both are prefixes) and a suffix of $b$ (both are suffixes). So `k = pi[k - 1]` runs through all of them in decreasing order, and the first one that fits is the largest. If none fits, not even length 0, the result is 0.' }],
        rubric: ['Reduction to borders of the shorter prefix.', 'Borders of borders, in both directions.', 'Decreasing order gives the longest.'] },
      { id: 'con-time', question: 'Explain why the Z-algorithm is linear although it contains a nested loop.',
        modelAnswer: [{ t: 'p', text: 'Let $r$ be the right end of the box. The inner loop starts at index $i + k$. If $i < r$ and the copied value is smaller than $r − i$, its first comparison fails. Otherwise it starts at $max(i, r)$, so every successful comparison is at an index $≥ r$, and after the loop $r$ is moved to the end of the agreement. So each index of the string is compared **successfully** at most once: at most $n$ successes. Each $i$ ends with at most one failure. Together at most $2n$ comparisons.' }],
        rubric: ['Separates successes and failures.', 'Successes move r.', 'r never decreases.'] },
      { id: 'con-choose', question: 'Compare KMP, the Z-function and polynomial hashing for finding a pattern in a text. Which would you choose for (1) a stream, (2) a match with one error, (3) many substring comparisons?',
        modelAnswer: [{ t: 'p', text: 'All three are linear; KMP and Z are exact, hashing is probabilistic unless verified. (1) KMP: it reads one character at a time, never goes back and stores $O(m)$ values; with an automaton even the worst case per character is constant. (2) Z: the agreement from the left and, on reversed strings, from the right is known for every start, and the two must add up to at least $m − 1$. KMP knows only prefixes that end at a position, which does not say how far a given start agrees. (3) Hashing: it compares arbitrary substrings in $O(1)$, while `pi` and `z` only speak about comparisons with the beginning.' }],
        rubric: ['Exact vs probabilistic.', 'Streaming property of KMP.', 'Forward view of Z.', 'Arbitrary substrings need hashes or a suffix array.'] },
    ],
    codingExercises: [
      { id: 'ex-convert', prompt: [{ t: 'p', text: 'Write `prefix_from_z(z)`: given the Z-function of an unknown string (`z[0] = n`), return its prefix function in $O(n)$ without knowing the string. Fill each position when it is covered for the first time.' }],
        starterCode: `def prefix_from_z(z):
    # your code here
    pass`,
        solution: `def prefix_from_z(z):
    pi = [0] * len(z)
    done = 1                                # pi[j] is final for all j < done
    for i in range(1, len(z)):
        for j in range(max(i, done), i + z[i]):
            pi[j] = j - i + 1               # the smallest i that covers j
        done = max(done, i + z[i])
    return pi`,
        tests: [
          { input: 'prefix_from_z([8, 0, 1, 0, 3, 0, 2, 0])', expected: '[0, 0, 1, 0, 1, 2, 3, 2]' },
          { input: 'prefix_from_z([4, 3, 2, 1])', expected: '[0, 1, 2, 3]' },
          { input: 'prefix_from_z([1])', expected: '[0]' },
          { input: 'prefix_from_z([7, 1, 0, 2, 3, 1, 0])', expected: '[0, 1, 0, 1, 2, 2, 3]' },
        ] },
      { id: 'ex-revert', prompt: [{ t: 'p', text: 'Every second you remove the first $k$ characters of `word` and append any $k$ characters of your choice at the end. Write `seconds_to_revert(word, k)`: the smallest $t > 0$ after which the string can equal the original `word` again ($1 ≤ k ≤ len(word)$). Use the Z-function; $O(n)$.' }],
        starterCode: `def seconds_to_revert(word, k):
    # your code here
    pass`,
        solution: `def seconds_to_revert(word, k):
    n = len(word)
    z, l, r = [n] * n, 0, 0
    for i in range(1, n):
        x = min(z[i - l], r - i) if i < r else 0
        while i + x < n and word[x] == word[i + x]:
            x += 1
        z[i] = x
        if i + x > r:
            l, r = i, i + x
    t = 1
    while t * k < n and z[t * k] < n - t * k:   # what is left must be a prefix of word
        t += 1
    return t`,
        tests: [
          { input: "seconds_to_revert('abacaba', 3)", expected: '2' },
          { input: "seconds_to_revert('abacaba', 4)", expected: '1' },
          { input: "seconds_to_revert('abcbabcd', 2)", expected: '4' },
          { input: "seconds_to_revert('aaa', 1)", expected: '1' },
        ] },
      { id: 'ex-stream', prompt: [{ t: 'p', text: 'Write a class `Matcher(pattern)` for a stream: `feed(c)` receives the next character and returns `True` if an occurrence of the non-empty pattern ends with it. Store only the pattern, `pi` and the state.' }],
        starterCode: `class Matcher:
    def __init__(self, pattern):
        pass

    def feed(self, c):
        # your code here
        pass`,
        solution: `class Matcher:
    def __init__(self, pattern):
        self.p, self.pi, self.k = pattern, [0], 0
        k = 0
        for c in pattern[1:]:
            k = self.step(k, c)
            self.pi.append(k)

    def step(self, k, c):
        while k > 0 and self.p[k] != c:
            k = self.pi[k - 1]
        return k + 1 if self.p[k] == c else 0

    def feed(self, c):
        self.k = self.step(self.k, c)
        if self.k == len(self.p):
            self.k = self.pi[-1]
            return True
        return False`,
        tests: [
          { input: "[m.feed(c) for m in [Matcher('aba')] for c in 'ababa']", expected: '[False, False, True, False, True]' },
          { input: "[m.feed(c) for m in [Matcher('aab')] for c in 'aaab']", expected: '[False, False, False, True]' },
          { input: "[m.feed(c) for m in [Matcher('a')] for c in 'aba']", expected: '[True, False, True]' },
        ] },
    ],
    masteryChallenge: {
      id: 'kmp-and-z/avoid-in-range', title: 'Strings in a range that avoid a pattern', level: 'interview', patterns: ['string-matching', 'dp-state-machine'],
      statement: [
        { t: 'p', text: 'Given two strings `low` and `high` of the same length $n$ and a non-empty string `evil`, all of lowercase letters, count the strings $x$ of length $n$ with $low ≤ x ≤ high$ (in lexicographic order) that do **not** contain `evil` as a substring. Return the count modulo $10⁹ + 7$.' },
        { t: 'p', text: 'Explain your state, prove that it is sufficient, and justify the running time.' },
      ],
      examples: [
        { input: "low = 'aa', high = 'da', evil = 'b'", output: '51', explanation: 'With first letter a: 25 strings; with c: 25; and "da".' },
        { input: "low = 'leetcode', high = 'leetgoes', evil = 'leet'", output: '0' },
        { input: "low = 'gx', high = 'gz', evil = 'x'", output: '2' },
      ],
      constraints: ['$1 ≤ n ≤ 500$', '$low ≤ high$', '$1 ≤ len(evil) ≤ 50$'],
      hints: [
        'Count the strings $≤ bound$, twice. What is left to correct?',
        'Build the string from left to right. What must you remember about it so far? Two things: is it still equal to the bound, and how far has `evil` been matched?',
        'The second one is the KMP state. Precompute the transitions for 26 letters with the prefix automaton.',
      ],
      bruteForce: {
        idea: 'Go through all strings from `low` to `high`, read as numbers in base 26.',
        code: `def count_good(low, high, evil):
    def number(s):
        v = 0
        for c in s:
            v = v * 26 + ord(c) - 97
        return v

    count = 0
    for v in range(number(low), number(high) + 1):
        x = ''
        for _ in low:
            v, d = divmod(v, 26)
            x = chr(97 + d) + x
        count += evil not in x
    return count % (10**9 + 7)`,
        time: '$O(26ⁿ · n)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Digit DP whose state is the KMP state, with one tight string.',
        code: `def count_good(low, high, evil):
    M, m = 10**9 + 7, len(evil)
    word = [ord(c) - 97 for c in evil]
    go, x = [[0] * 26], 0                    # prefix automaton
    go[0][word[0]] = 1
    for k in range(1, m):
        go.append(go[x][:])
        go[k][word[k]] = k + 1
        x = go[x][word[k]]

    def up_to(bound):
        free = [0] * (m + 1)                 # free[k]: strings already below the bound, state k
        tight = 0                            # state of the one string equal to the bound so far
        for c in bound:
            c = ord(c) - 97
            new = [0] * (m + 1)
            for k in range(m):
                if free[k]:
                    for nxt in go[k]:
                        new[nxt] += free[k]
            if tight < m:
                for d in range(c):           # a smaller letter: from now on free
                    new[go[tight][d]] += 1
                tight = go[tight][c]
            new[m] = 0                       # evil occurred: drop these strings
            free = [v % M for v in new]
        return sum(free) + (tight < m)

    return (up_to(high) - up_to(low) + (evil not in low)) % M`,
        time: '$O(n · m · 26)$', space: '$O(m · 26)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Range.** The strings in $[low, high]$ are those $≤ high$ minus those $≤ low$, plus `low` itself if it is good.' },
        { t: 'p', text: '**The state is sufficient.** Let $k$ be the length of the longest prefix of `evil` that is a suffix of the string built so far. An occurrence that is completed later consists of a suffix of the present string, which is a prefix of `evil`, and of new letters. All suffixes with this property are `evil[:k]` and its borders, so they are determined by $k$. Two strings with the same $k$ therefore allow exactly the same continuations. The state $k = m$ means that `evil` has occurred; those strings are dropped.' },
        { t: 'p', text: '**The bound.** A string that is already smaller than the bound may continue with any letter: it is **free**. Only one string is equal to the bound so far, so its state is a single number, `tight`. A smaller letter makes it free, the same letter keeps it tight, a larger one is not allowed. Once `tight` reaches $m$, the bound itself contains `evil`, and all strings that begin like it do too, so it produces nothing more.' },
        { t: 'p', text: '**Transitions.** For $k < m$ the row of $k$ is the row of its border $x$ with one entry changed: a letter other than `evil[k]` acts as it would from the border, by the theorem on KMP. No row for $m$ is needed, since these strings are dropped.' },
        { t: 'p', text: '**Time.** The automaton costs $26m$. For each of the $n$ positions and at most $m$ states there are 26 transitions, twice: $2 · 500 · 50 · 26 = 1.3$ million steps.' },
      ],
      tests: [
        { input: "count_good('aa', 'da', 'b')", expected: '51' },
        { input: "count_good('leetcode', 'leetgoes', 'leet')", expected: '0' },
        { input: "count_good('gx', 'gz', 'x')", expected: '2' },
        { input: "count_good('aaa', 'zzz', 'aa')", expected: '17525' },
        { input: "count_good('abc', 'abc', 'bc')", expected: '0' },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      '**Border:** a proper prefix that is also a suffix. The borders of $s$ are the longest one and its borders: a chain.',
      '**Prefix function:** `pi[i]` = longest border of `p[:i + 1]`. Extend with `p[k] == p[i]`, otherwise `k = pi[k - 1]`, and test again.',
      '**Linear by amortization:** $k$ rises at most once per character, and every fallback lowers it.',
      '**Wrong fallbacks:** reset to 0 misses matches ("aab" in "aaab"), decreasing by 1 invents them ("ab" in "abb").',
      '**KMP:** $k$ = longest prefix of the pattern that ends here. The text index never moves back; after a match continue with `pi[m - 1]`. $O(n + m)$ time, $O(m)$ memory.',
      '**Periods:** smallest period $q = n − pi[n − 1]$. The string is a repetition exactly when $q < n$ and $q$ divides $n$.',
      '**Z-function:** `z[i]` = common prefix of $s$ and `s[i:]`. Inside the box copy $min(z[i − l], r − i)$, then compare further; successes move $r$, so $O(n)$.',
      '**Automaton:** `go[k][c]` = row of the border state with one entry changed. $O(1)$ per character, and the state for "avoid a pattern" DP.',
    ],
    complexity: [
      { operation: 'prefix function', worst: '$Θ(m)$', space: '$Θ(m)$', why: 'At most $m − 1$ fallbacks in total.' },
      { operation: 'KMP search', worst: '$Θ(n + m)$', space: '$Θ(m)$', why: 'At most $n$ fallbacks in total.' },
      { operation: 'Z-function', worst: '$Θ(n)$', space: '$Θ(n)$', why: 'Each success moves $r$; one failure per index.' },
      { operation: 'prefix automaton', worst: '$Θ(m · σ)$', space: '$Θ(m · σ)$', why: 'One row per state.' },
    ],
    templates: [
      { id: 'tpl-kmp', title: 'KMP', code: `def prefix_function(p):
    pi, k = [0] * len(p), 0
    for i in range(1, len(p)):
        while k > 0 and p[k] != p[i]:
            k = pi[k - 1]
        if p[k] == p[i]:
            k += 1
        pi[i] = k
    return pi

def kmp_search(text, p):                # p non-empty
    pi, k, found = prefix_function(p), 0, []
    for i, c in enumerate(text):
        while k > 0 and p[k] != c:
            k = pi[k - 1]
        if p[k] == c:
            k += 1
        if k == len(p):
            found.append(i - k + 1)
            k = pi[k - 1]
    return found` },
      { id: 'tpl-z', title: 'Z-function', code: `def z_function(s):
    n = len(s)
    z, l, r = [n] * n, 0, 0
    for i in range(1, n):
        k = min(z[i - l], r - i) if i < r else 0
        while i + k < n and s[k] == s[i + k]:
            k += 1
        z[i] = k
        if i + k > r:
            l, r = i, i + k
    return z                            # search: z of p + '#' + text, values == len(p)` },
    ],
  },

  flashcards: [
    { id: 'fc-border', front: 'What is a border, and how do you list all of them?', back: 'A proper prefix that is also a suffix. Start with `pi[n - 1]` and follow `k = pi[k - 1]` down to 0.' },
    { id: 'fc-fallback', front: 'KMP: a mismatch after $k$ matched characters. What now?', back: '`k = pi[k - 1]` and compare again, until it fits or $k = 0$. The text index stays.' },
    { id: 'fc-reset', front: 'Counterexample for "reset $k$ to 0"?', back: 'Pattern "aab" in "aaab": the match at 1 is missed.' },
    { id: 'fc-amortized', front: 'Why is KMP linear?', back: '$k$ rises by at most 1 per character, never drops below 0, and each fallback lowers it: at most $n$ fallbacks in total.' },
    { id: 'fc-period', front: 'Smallest period? When is $s$ a repetition?', back: '$q = n − pi[n − 1]$. A repetition exactly when $q < n$ and $q$ divides $n$.' },
    { id: 'fc-z', front: 'Z-algorithm: value for $i$ inside the box $[l, r)$?', back: 'Start with $min(z[i − l], r − i)$, then compare directly. If $z[i − l] < r − i$, that value is final.' },
    { id: 'fc-relation', front: '`pi` and `z` in one sentence each?', back: '`pi[i]`: the longest proper prefix that **ends** at $i$. `z[i]`: the longest prefix that **starts** at $i$.' },
    { id: 'fc-automaton', front: 'How is the row of state $k$ in the prefix automaton built?', back: 'Copy the row of the border of `p[:k]` and set the entry of `p[k]` to $k + 1$.' },
  ],
};
