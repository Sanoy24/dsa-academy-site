// Chapter 72 · String DP: LCS, Edit Distance, Palindromes. Data only (schema v1).
// Builds on 2D and Grid DP (69): a table over prefix pairs (i, j) with an empty-prefix border.
// Covers LCS (recurrence with a two-case proof, reconstruction, naive recursion measured
// 5,408,311 calls vs 169 cells), edit distance (three operations, why the minimum is right,
// the edit script), longest palindromic subsequence (interval form and LCS(s, reverse s), whose
// reconstruction need not be a palindrome: "abcab" → "acb"), palindromic substrings (DP table vs
// expand around centre, measured), distinct subsequences, wildcard and regex matching (star
// semantics, empty-string base cases, wrong-base counterexamples) and interleaving strings.
// Problems avoided: longest palindromic substring (strings), palindrome partitioning (backtracking),
// word break, decode ways, edit distance as a problem (it is the chapter's main listing).

const G = (cells, highlight = []) => ({ kind: 'grid', cells, highlight });

const LCS_GRID = [['', '∅', 'B', 'D', 'C', 'A', 'B'], ['∅', '0', '0', '0', '0', '0', '0'], ['A', '0', '0', '0', '0', '1', '1'], ['B', '0', '1', '1', '1', '1', '2'], ['C', '0', '1', '1', '2', '2', '2'], ['B', '0', '1', '1', '2', '2', '3'], ['D', '0', '1', '2', '2', '2', '3'], ['A', '0', '1', '2', '2', '3', '3'], ['B', '0', '1', '2', '2', '3', '4']];
const EDIT_GRID = [['', '∅', 'r', 'o', 's'], ['∅', '0', '1', '2', '3'], ['h', '1', '1', '2', '3'], ['o', '2', '2', '1', '2'], ['r', '3', '2', '2', '2'], ['s', '4', '3', '3', '2'], ['e', '5', '4', '4', '3']];
const DISTINCT_GRID = [['', '∅', 'b', 'a', 'g'], ['∅', '1', '0', '0', '0'], ['b', '1', '1', '0', '0'], ['a', '1', '1', '1', '0'], ['b', '1', '2', '1', '0'], ['g', '1', '2', '1', '1'], ['b', '1', '3', '1', '1'], ['a', '1', '3', '4', '1'], ['g', '1', '3', '4', '5']];
const REGEX_GRID = [['', '∅', 'c', '*', 'a', '*', 'b'], ['∅', 'T', 'F', 'T', 'F', 'T', 'F'], ['a', 'F', 'F', 'F', 'T', 'T', 'F'], ['a', 'F', 'F', 'F', 'F', 'T', 'F'], ['b', 'F', 'F', 'F', 'F', 'F', 'T']];
const INTER_GRID = [['', '∅', 'a', 'b', 'c'], ['∅', 'T', 'T', 'T', 'F'], ['a', 'T', 'F', 'T', 'F'], ['a', 'F', 'F', 'T', 'F'], ['b', 'F', 'F', 'T', 'T']];

export default {
  schemaVersion: 1,
  id: 'string-dp',

  // A — objectives
  objectives: [
    'Set up a **two-string DP** over prefix pairs: state $(i, j)$ = the first $i$ characters of one string and the first $j$ of the other, with the empty prefixes as base cases.',
    'Derive the **longest common subsequence** recurrence, prove it (two cases on the last characters), fill the table and **reconstruct** one LCS by walking back.',
    'Derive **edit distance** from the three operations, prove that the minimum over them is correct, and reconstruct the **edit script**.',
    'Distinguish the longest palindromic **subsequence** (an interval DP, also $LCS(s, reverse(s))$) from the longest palindromic **substring** (expand around centre in $O(n²)$ time and $O(1)$ space; Manacher in $O(n)$).',
    'Count **distinct subsequences** with a disjoint split, and solve **wildcard** and **regular-expression** matching with correct `*` semantics and empty-string base cases.',
    'Decide whether a string is an **interleaving** of two others, and explain why a greedy merge fails.',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'dp-2d': 'Two-index tables, filling them in an order that respects the arrows, the sentinel border (one extra row and column), and walking back through the table to reconstruct a solution. Here the two indices are prefix lengths of two strings (or the ends of a substring of one string).',
    'strings': 'Indexing and slicing (`s[i - 1]` is the $i$-th character), the cost of slicing, and the expand-around-centre method for the longest palindromic substring, which this chapter compares with the DP table.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'Run `git diff` on two versions of a file and it shows which lines were kept, which were deleted and which were added. Type "recieve" and a spell checker suggests "receive", the dictionary word that needs the fewest changes. A biologist lines up two DNA sequences to see how closely the species are related. All three are the same computation: compare two sequences character by character and find the cheapest way to explain one in terms of the other.' },
    { t: 'p', text: 'The trick that makes it tractable is to never think about whole strings. Think about **prefixes**: how well does the first $i$ characters of one string match the first $j$ of the other? The answer for $(i, j)$ depends only on the last two characters and on three slightly shorter prefix pairs. That gives an $(m + 1) × (n + 1)$ table, filled row by row, in $O(m n)$ time, where a brute force over subsequences or edit sequences would take exponential time. This chapter applies that one idea to six classic problems, and shows where each one hides a trap.' },
  ],

  // D — deep explanation
  deep: [
    {
      id: 'prefixes', title: 'The two-string state: prefix pairs', label: 'essential',
      blocks: [
        { t: 'p', text: 'Let $a$ have length $m$ and $b$ length $n$. Write $a[:i]$ for the first $i$ characters (the empty prefix when $i = 0$). A two-string DP defines' },
        { t: 'formula', text: 'f(i, j) = the answer for the prefixes a[:i] and b[:j],   0 ≤ i ≤ m,   0 ≤ j ≤ n', caption: 'The answer to the whole problem is f(m, n).' },
        { t: 'p', text: '**Why prefixes work.** Subsequences, alignments and edit scripts all process the characters in order. Fix the **last** decision, the one about $a[i − 1]$ and $b[j − 1]$ (the last characters of the two prefixes): either they are paired, or one of them is not used. What remains is a problem on shorter prefixes, so $f(i, j)$ reads only $f(i − 1, j − 1)$, $f(i − 1, j)$ and $f(i, j − 1)$. These three neighbours are up-left, up and left in the table, so filling row by row, left to right, computes every dependency first ([2D and Grid DP](#dp-2d)).' },
        { t: 'p', text: '**The border.** Row 0 and column 0 are the empty prefixes. Their values are the base cases, and they are where most bugs live: the LCS with an empty string is 0, the edit distance from $a[:i]$ to the empty string is $i$ (delete everything), and in pattern matching the empty string can still match a non-empty pattern such as `a*`. Using a table with one extra row and column means the recurrence never reads outside the table.' },
        { t: 'callout', tone: 'warning', title: 'Two index systems', blocks: [
          { t: 'p', text: 'The table is indexed by **prefix length** (0 … m) while the string is indexed by **position** (0 … m − 1). The last character of $a[:i]$ is `a[i - 1]`. Mixing the two (writing `a[i]` inside the loop over table rows) is the most common off-by-one in this chapter; it either crashes at $i = m$ or silently compares the wrong characters.' },
        ] },
        { t: 'p', text: '**Cost.** $(m + 1)(n + 1)$ states and $O(1)$ work per state: $Θ(m n)$ time and space. Every cell is computed whatever the input, so best case equals worst case. [DP Space Optimization](#dp-space-optimization) reduces the space to $O(min(m, n))$ when only the value is needed.' },
      ],
    },
    {
      id: 'lcs', title: 'Longest common subsequence', label: 'essential',
      blocks: [
        { t: 'p', text: 'A **subsequence** of a string keeps some characters in their original order, not necessarily adjacent: "ace" is a subsequence of "abcde", "aec" is not. The **longest common subsequence** (LCS) of $a$ and $b$ is a longest string that is a subsequence of both. "ABCBDAB" and "BDCAB" have LCS length 4 (for example "BCAB"). A brute force tries all $2ᵐ$ subsequences of $a$ and checks each against $b$: exponential.' },
        { t: 'formula', text: 'L(i, j) = 0 if i = 0 or j = 0;   L(i − 1, j − 1) + 1 if a[i − 1] = b[j − 1];   max(L(i − 1, j), L(i, j − 1)) otherwise' },
        { t: 'callout', tone: 'proof', title: 'Why the recurrence is right', blocks: [
          { t: 'p', text: 'Let $x = a[i − 1]$ and $y = b[j − 1]$ be the last characters, and let $Z$ be any common subsequence of $a[:i]$ and $b[:j]$.' },
          { t: 'p', text: '**Case $x = y$.** Claim: some *longest* common subsequence ends with this character, matched to both last positions. Take an LCS $Z$. If $Z$ does not use $x$ in $a$ and does not use $y$ in $b$, append $x$: still common, longer, a contradiction. If it uses exactly one of them, say $Z$ ends with $x$ matched at $a[i − 1]$ and at some $b[k]$ with $k < j − 1$, re-match that last character to $b[j − 1]$ instead (it is the same character and lies after every other matched position): same length, now uses both. So an LCS is (an LCS of $a[:i − 1]$ and $b[:j − 1]$) + $x$, of length $L(i − 1, j − 1) + 1$. Conversely any common subsequence of the shorter prefixes extended by $x$ is common, so this is achievable.' },
          { t: 'p', text: '**Case $x ≠ y$.** $Z$ cannot end with a character matched to both $a[i − 1]$ and $b[j − 1]$, because they differ. So $Z$ does not use $a[i − 1]$ (it is a common subsequence of $a[:i − 1]$ and $b[:j]$, length ≤ $L(i − 1, j)$) or does not use $b[j − 1]$ (length ≤ $L(i, j − 1)$). Both bounds are achievable, so the maximum is exact. Induction on $i + j$ finishes the proof.' },
        ] },
        { t: 'p', text: 'The matching case does not need `max` with the other two: the proof shows that matching is always at least as good. Adding them does no harm, but dropping the `+ 1` case when the characters differ is essential (they cannot be paired).' },
        { t: 'p', text: '**Overlapping subproblems, measured.** The plain recursion on two 12-character strings with no common character makes 5,408,311 calls (1.46 s) to compute a table of $13 × 13 = 169$ cells; at length 10 it is 369,511 calls for 121 cells. Each extra character multiplies the work by about 3.8, while the table grows by one row and one column.' },
        { t: 'h', text: 'Reconstruction' },
        { t: 'p', text: 'The table holds lengths, not strings. To recover one LCS, start at $(m, n)$ and retrace the decision that produced each value: if the last characters are equal, that character is in the LCS, so record it and move diagonally; otherwise move to the neighbour (up or left) holding the larger value, which is the case the maximum came from. Stop at row or column 0 and reverse the recorded characters. The walk takes at most $m + n$ steps. When up and left are equal, both lead to an LCS; the tie rule decides *which* one is reported ("BCAB" or "BDAB" here), so a problem asking for a specific one (the lexicographically smallest, say) needs a deliberate rule.' },
        { t: 'predict', prompt: 'What is the LCS length of "abcde" and "ace"?', accept: ['3'], explain: '"ace" itself is a subsequence of "abcde". It cannot be longer than the shorter string.' },
        { t: 'p', text: '**Uses.** Line-based `diff` tools report the lines outside a longest common subsequence of the two files (production tools use Myers\' $O((m + n) D)$ algorithm, fast when the files differ in few lines $D$). The shortest common supersequence has length $m + n − LCS$, and the fewest deletions that make two strings equal is $m + n − 2 · LCS$ (practice problems 1 and 6).' },
      ],
    },
    {
      id: 'edit', title: 'Edit distance: three operations and the minimum', label: 'essential',
      blocks: [
        { t: 'p', text: 'The **edit distance** (Levenshtein distance) from $a$ to $b$ is the fewest single-character operations that turn $a$ into $b$, where an operation **inserts** a character, **deletes** one, or **replaces** one with another. "horse" → "ros" takes 3: replace h with r, delete r, delete e.' },
        { t: 'p', text: '**State:** $d(i, j)$ = edit distance from $a[:i]$ to $b[:j]$. **Base cases:** $d(i, 0) = i$ (delete all $i$ characters) and $d(0, j) = j$ (insert all $j$). **Last decision**, about the end of the target $b[:j]$ and the end of the source $a[:i]$:' },
        { t: 'list', items: [
          '`a[i - 1] == b[j - 1]`: keep it for free, $d(i − 1, j − 1)$.',
          '**replace** `a[i - 1]` by `b[j - 1]`: $1 + d(i − 1, j − 1)$.',
          '**delete** `a[i - 1]`: $1 + d(i − 1, j)$ (the rest of $a$ must still become all of $b[:j]$).',
          '**insert** `b[j - 1]` at the end: $1 + d(i, j − 1)$ (all of $a[:i]$ must become $b[:j − 1]$).',
        ] },
        { t: 'formula', text: 'd(i, j) = d(i − 1, j − 1) if a[i − 1] = b[j − 1];   otherwise 1 + min(d(i − 1, j), d(i, j − 1), d(i − 1, j − 1))' },
        { t: 'callout', tone: 'proof', title: 'Why the minimum over three cases is correct', blocks: [
          { t: 'p', text: '**Alignments.** Any edit sequence can be drawn as an **alignment**: write $a$ above $b$, line up each surviving character of $a$ with the character it ends up as, put a gap under deleted characters and above inserted ones. The cost of the alignment (columns that are not an equal pair) is at most the number of operations, because each non-free column needs at least one operation, and replacing a character twice, or inserting and then deleting, only wastes operations. Conversely every alignment is realised by exactly that many operations. So the edit distance is the cheapest alignment.' },
          { t: 'p', text: '**The last column** of an alignment of $a[:i]$ with $b[:j]$ is one of three kinds: ($a[i − 1]$ over $b[j − 1]$), ($a[i − 1]$ over a gap) or (a gap over $b[j − 1]$). Removing it leaves an alignment of $(i − 1, j − 1)$, $(i − 1, j)$ or $(i, j − 1)$, and the cheapest alignment with a given last column is the cheapest alignment of the rest plus that column\'s cost (cut and paste). The three kinds are exhaustive, so the minimum over them is the optimum: exactly the recurrence.' },
          { t: 'p', text: '**Why an equal pair needs no minimum.** Neighbouring cells differ by at most 1: $d(i − 1, j − 1) ≤ d(i − 1, j) + 1$ (turn $a[:i − 1]$ into $b[:j]$, then delete its last character) and $d(i − 1, j − 1) ≤ d(i, j − 1) + 1$ (insert $a[i − 1]$ after $a[:i − 1]$, then edit $a[:i]$ into $b[:j − 1]$). So when the last characters match, the free diagonal is never worse than the other two options.' },
        ] },
        { t: 'callout', tone: 'counterexample', title: 'Comparing position by position', blocks: [
          { t: 'p', text: 'A tempting shortcut replaces every mismatched position and adds or deletes the length difference at the end. For "abc" → "bc" it replaces a → b, b → c and deletes the last c: 3 operations. The edit distance is 1 (delete the first a). Position-wise comparison never considers shifting one string against the other, which is exactly what insertions and deletions do.' },
        ] },
        { t: 'h', text: 'Reconstructing the edit script' },
        { t: 'p', text: 'Walk back from $(m, n)$: at each cell, pick a case whose value plus its cost equals the cell. Prefer "keep" when the characters match and $d(i, j) = d(i − 1, j − 1)$; otherwise check replace ($d(i − 1, j − 1) + 1$), delete ($d(i − 1, j) + 1$), insert ($d(i, j − 1) + 1$). On the border only deletes (column 0) or inserts (row 0) remain. Each step follows an optimal choice, so the collected operations, read in reverse, cost exactly $d(m, n)$. For "horse" → "ros" the walk gives: replace h → r, keep o, delete r, keep s, delete e.' },
        { t: 'p', text: '**Variants** change the costs, not the shape: different prices per operation (LCS-based deletion distance allows only deletes and inserts, so a replace costs 2), case-insensitive comparison, or the Damerau variant that also allows swapping two adjacent characters (one more case reading $d(i − 2, j − 2)$). Biologists use the same table with a scoring matrix (Needleman–Wunsch).' },
      ],
    },
    {
      id: 'palindromes', title: 'Palindromes: subsequence vs substring', label: 'essential',
      blocks: [
        { t: 'p', text: 'A palindrome reads the same backwards. Two different questions are asked about them, and they need different tools. In "bbbab" the longest palindromic **subsequence** is "bbbb" (length 4, skipping the a); the longest palindromic **substring** (contiguous) is "bbb" (length 3).' },
        { t: 'h', text: 'Longest palindromic subsequence: an interval DP' },
        { t: 'p', text: 'One string, so the state is a **substring** $s[i … j]$ given by its two ends. $p(i, j)$ = the length of the longest palindromic subsequence of $s[i … j]$. Look at both ends:' },
        { t: 'formula', text: 'p(i, i) = 1;   p(i, j) = p(i + 1, j − 1) + 2 if s[i] = s[j];   otherwise max(p(i + 1, j), p(i, j − 1));   p(i + 1, i) = 0 (empty)' },
        { t: 'p', text: 'The proof is the LCS proof mirrored. If the end characters are equal, some longest palindromic subsequence uses both of them as its outer pair (an optimal one can be re-matched to the outermost equal pair without losing length). If they differ, they cannot both be the outer pair of a palindrome, so one end is unused. $p(i, j)$ reads **shorter** intervals, so fill $i$ from $n − 1$ down to 0 and $j$ upwards from $i$, or fill by increasing length. This is the first **interval DP** of the course; [Interval DP](#interval-dp) develops the family.' },
        { t: 'p', text: '**The LCS shortcut.** The longest palindromic subsequence of $s$ has the same **length** as $LCS(s, reverse(s))$. A palindromic subsequence is a subsequence of both strings, so the LCS is at least as long; the converse inequality takes an argument (an LCS can be transformed into a palindrome of the same length). But the particular string a reconstruction returns need not be a palindrome: the length-3 common subsequences of "abcab" and "bacba" include "acb". Use the shortcut for the length; reconstruct from the interval table.' },
        { t: 'h', text: 'Longest palindromic substring: expand, do not tabulate' },
        { t: 'p', text: 'For substrings the DP state is a yes/no table: $P(i, j)$ = "$s[i … j]$ is a palindrome" = ($s[i] = s[j]$ and ($j − i < 2$ or $P(i + 1, j − 1)$)). It costs $Θ(n²)$ time and $Θ(n²)$ space whatever the input. **Expand around centre** ([Strings](#strings)) grows a palindrome from each of the $2n − 1$ centres while the ends match: also $O(n²)$ time in the worst case, but $O(1)$ space, and on typical inputs each expansion stops after a few characters.' },
        { t: 'table', head: ['n (CPython 3.13.5)', 'DP table', 'Expand around centre'], rows: [
          ['1,000 random over {a, b}', '0.092 s', '0.0014 s'],
          ['3,000 random over {a, b}', '0.85 s', '0.0041 s'],
          ['1,000 all `a`', '0.19 s', '0.10 s'],
          ['3,000 all `a`', '1.74 s', '0.93 s'],
        ], caption: 'Both are quadratic on "aaaa…", where every expansion runs to an end; on random text expansion is over 100 times faster.' },
        { t: 'p', text: 'The table is still worth knowing: it answers "is $s[i … j]$ a palindrome?" for **every** pair in $O(1)$ after $O(n²)$ preprocessing, which is what [Interval DP](#interval-dp) needs for palindrome partitioning. Linear time is possible with **Manacher\'s algorithm**, which reuses the mirror image of palindromes already found ([Suffix Arrays and Manacher\'s Algorithm](#advanced-strings)).' },
      ],
    },
    {
      id: 'distinct', title: 'Counting: distinct subsequences', label: 'essential',
      blocks: [
        { t: 'p', text: 'How many times does $t$ occur in $s$ as a subsequence, counting different sets of positions separately? "bag" occurs 5 times in "babgbag". **State:** $c(i, j)$ = number of ways to pick positions in $s[:i]$ that spell $t[:j]$. Split by whether the last character of $s[:i]$ is used as the last character of $t[:j]$:' },
        { t: 'formula', text: 'c(i, j) = c(i − 1, j) + (c(i − 1, j − 1) if s[i − 1] = t[j − 1] else 0);   c(i, 0) = 1;   c(0, j) = 0 for j > 0' },
        { t: 'p', text: '**Why it counts each occurrence once.** An occurrence of $t[:j]$ in $s[:i]$ is a set of increasing positions. Either it does not use position $i − 1$ (then it is an occurrence in $s[:i − 1]$, counted by $c(i − 1, j)$), or it does, and then position $i − 1$ must spell the last character $t[j − 1]$ and the other positions form an occurrence of $t[:j − 1]$ in $s[:i − 1]$. The two groups are disjoint and together exhaustive, and each is in bijection with what the term counts. The base cases: the empty $t$ occurs once in any prefix (choose no positions), and a non-empty $t$ never occurs in the empty prefix.' },
        { t: 'p', text: 'Unlike LCS, the "use it" branch is **added** to the "skip it" branch even when the characters match: skipping a matching character is a different set of positions. Counts grow quickly ($C(2k, k)$ for $t = $ "a" × $k$ in $s = $ "a" × $2k$); Python integers are exact, other languages need the problem\'s modulus or 64-bit integers.' },
      ],
    },
    {
      id: 'matching', title: 'Pattern matching: wildcard and regular expressions', label: 'essential',
      blocks: [
        { t: 'p', text: 'Both problems ask whether a pattern $p$ matches the **whole** string $s$. State: $M(i, j)$ = "$s[:i]$ matches $p[:j]$". They differ in what `*` means, and that changes the recurrence.' },
        { t: 'table', head: ['', 'Wildcard (glob)', 'Regular expression (subset)'], rows: [
          ['single character', '`?` matches any one character', '`.` matches any one character'],
          ['`*`', 'any sequence, including empty', 'zero or more copies of the **preceding** element'],
          ['"abc" vs "a*"', 'True', 'False ("a*" is a, aa, …)'],
          ['empty string matches', 'only `*`, `**`, …', '`x*`, `x*y*`, `.*`, … (every `*` paired)'],
        ] },
        { t: 'h', text: 'Wildcard matching' },
        { t: 'p', text: 'If $p[j − 1]$ is a letter or `?`, it must match $s[i − 1]$: $M(i, j) = $ (match) and $M(i − 1, j − 1)$. If it is `*`, either the star matches the empty sequence, $M(i, j − 1)$, or it matches at least one character, and then it also swallows $s[i − 1]$ and may continue: $M(i − 1, j)$ (for $i ≥ 1$). Reading $M(i − 1, j)$ (same $j$) is what lets one star cover any number of characters without a loop over lengths.' },
        { t: 'p', text: '**Base cases.** $M(0, 0) = $ True. $M(i, 0) = $ False for $i > 0$ (an empty pattern matches only the empty string). $M(0, j)$ = True exactly when $p[:j]$ consists only of stars: $M(0, j) = (p[j − 1] = *)$ and $M(0, j − 1)$.' },
        { t: 'callout', tone: 'counterexample', title: 'Getting row 0 wrong', blocks: [
          { t: 'p', text: 'Initialising the whole row 0 to False apart from $M(0, 0)$ looks natural ("an empty string matches nothing"). It makes "" vs "*" False, and, because row 0 feeds the rest of the table, also "a" vs "*a": the `a` reads $M(0, 1)$, which should be True (the star matched nothing). Listing 6 prints both.' },
        ] },
        { t: 'h', text: 'Regular-expression matching with `.` and `*`' },
        { t: 'p', text: 'Here `*` belongs to the element before it, so the pattern is read in **units** (`x` or `x*`). If $p[j − 1]$ is not `*`, as before: $M(i, j) = $ match($s[i − 1]$, $p[j − 1]$) and $M(i − 1, j − 1)$. If $p[j − 1]$ is `*`, the unit is $p[j − 2 … j − 1]$ and:' },
        { t: 'list', items: [
          '**zero copies:** drop the whole unit, $M(i, j − 2)$;',
          '**one or more copies:** $s[i − 1]$ must match $p[j − 2]$, and then the unit can still match more of what comes before: $M(i − 1, j)$.',
        ] },
        { t: 'p', text: 'Row 0: $M(0, j) = (p[j − 1] = *)$ and $M(0, j − 2)$, so "" matches "a*b*" but not "a*b". Getting it wrong breaks matches that start with an optional unit: "b" vs "a*b" must be True (zero a\'s), and with row 0 all False it is False.' },
        { t: 'callout', tone: 'counterexample', title: 'A greedy star', blocks: [
          { t: 'p', text: 'Matching a star against as many characters as possible and never reconsidering fails: for "aaa" vs "a*a" the star takes all three a\'s and the final `a` has nothing left, so greedy says False; the answer is True (the star takes two). The DP tries every split implicitly, because $M(i, j)$ combines "stop the star here" and "take one more".' },
        ] },
        { t: 'p', text: '**Cost:** $(m + 1)(n + 1)$ cells, $O(1)$ each: $Θ(m n)$. Plain backtracking without memoization is exponential on patterns like "a*a*a*a*b" against "aaaa…"; this is the "catastrophic backtracking" that makes some real regex engines hang. Real engines support far more syntax; the DP is the clean core of the problem.' },
      ],
    },
    {
      id: 'interleave', title: 'Interleaving strings: a state that drops a redundant index', label: 'essential',
      blocks: [
        { t: 'p', text: 'Is $s₃$ an interleaving of $s₁$ and $s₂$, meaning all their characters merged with each string\'s order kept? "abaabc" interleaves "aab" and "abc" (a b from $s₂$, a a b from $s₁$, c from $s₂$).' },
        { t: 'p', text: '**State.** A partial merge has used some prefix $s₁[:i]$ and some prefix $s₂[:j]$, and it has produced $s₃[:i + j]$. The third index is determined by the other two, so $V(i, j)$ = "$s₃[:i + j]$ is an interleaving of $s₁[:i]$ and $s₂[:j]$" suffices. The last character of $s₃[:i + j]$ came from $s₁$ or from $s₂$:' },
        { t: 'formula', text: 'V(i, j) = (V(i − 1, j) and s₁[i − 1] = s₃[i + j − 1]) or (V(i, j − 1) and s₂[j − 1] = s₃[i + j − 1]);   V(0, 0) = True' },
        { t: 'p', text: 'Check $len(s₃) = len(s₁) + len(s₂)$ first; otherwise the answer is False and the formula would index past $s₃$. The border needs no special code if the two terms are guarded by $i > 0$ and $j > 0$.' },
        { t: 'callout', tone: 'counterexample', title: 'Two pointers and a preference', blocks: [
          { t: 'p', text: 'A greedy merge takes the next character from $s₁$ whenever it matches, else from $s₂$. On $s₁ = $ "aab", $s₂ = $ "abc", $s₃ = $ "abaabc" it takes `a` from $s₁$, then needs `b`, but $s₁$ offers `a` and $s₂$ offers `a`: stuck, so it answers False. The correct merge takes the first `a` from $s₂$. When both strings offer the same character, the choice matters later, and only the DP keeps both options open.' },
        ] },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { viz: 'dp-table', state: { mode: 'lcs' }, caption: 'The LCS table and its walk back. Before each cell, decide: do the characters match, and so which cells matter?' },
    { diagram: G(LCS_GRID, [[8, 6], [7, 5], [4, 4], [3, 2]]), caption: 'LCS table for a = "ABCBDAB" (rows) and b = "BDCAB" (columns). Highlighted: the matched cells on the walk back from the corner, spelling B, C, A, B. L(7, 5) = 4.' },
    { diagram: G(EDIT_GRID, [[6, 4], [5, 4], [4, 3], [3, 3], [2, 2], [1, 1]]), caption: 'Edit distance "horse" → "ros". The walk back: (5, 3) delete e → (4, 3) keep s → (3, 2) delete r → (2, 2) keep o → (1, 1) replace h → r → (0, 0). Distance 3.' },
    { diagram: G(DISTINCT_GRID, [[8, 4]]), caption: 'Distinct subsequences: c(i, j) = occurrences of "bag"[:j] in "babgbag"[:i]. Column ∅ is all 1 (the empty target occurs once). Answer 5.' },
    { diagram: G(REGEX_GRID, [[4, 6]]), caption: 'Regex "aab" vs "c*a*b" (T = matches). Row ∅ is True under each star whose units can all vanish. Answer T.' },
  ],

  // F — code
  code: [
    {
      id: 'lcs', title: 'LCS: the table and one reconstructed subsequence',
      code: `def lcs_table(a, b):
    m, n = len(a), len(b)
    L = [[0] * (n + 1) for _ in range(m + 1)]   # row 0 and column 0: empty prefixes
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if a[i - 1] == b[j - 1]:
                L[i][j] = L[i - 1][j - 1] + 1     # pair the two last characters
            else:
                L[i][j] = max(L[i - 1][j], L[i][j - 1])   # drop one of them
    return L

def lcs(a, b):
    L = lcs_table(a, b)
    i, j, out = len(a), len(b), []
    while i > 0 and j > 0:
        if a[i - 1] == b[j - 1]:
            out.append(a[i - 1])
            i, j = i - 1, j - 1
        elif L[i - 1][j] >= L[i][j - 1]:          # tie: prefer moving up
            i -= 1
        else:
            j -= 1
    return ''.join(reversed(out))

print(lcs_table('ABCBDAB', 'BDCAB')[-1][-1], lcs('ABCBDAB', 'BDCAB'))
print(lcs('abcde', 'ace'), repr(lcs('abc', 'xyz')))
# 4 BCAB
# ace ''`,
      walkthrough: [
        { lines: [3, 3], text: 'A list of independent rows (never `[[0] * (n + 1)] * (m + 1)`, which repeats one row object). Row 0 and column 0 stay 0: the LCS with an empty prefix is empty.' },
        { lines: [4, 9], text: 'Row by row, left to right: each cell reads up-left, up and left, all computed already. `a[i - 1]` is the last character of the prefix of length $i$.' },
        { lines: [14, 22], text: 'Walk back. Equal characters were paired (by the proof, some LCS pairs them), so record and move diagonally; otherwise move towards the larger neighbour, the case the maximum came from.' },
        { lines: [23, 23], text: 'Characters were collected from the end, so reverse them.' },
      ],
      tests: [
        { input: "lcs_table('AGGTAB', 'GXTXAYB')[-1][-1]", expected: '4' },
        { input: "lcs('AGGTAB', 'GXTXAYB')", expected: "'GTAB'" },
        { input: "lcs('', 'abc')", expected: "''" },
        { input: "lcs('aaaa', 'aa')", expected: "'aa'" },
      ],
    },
    {
      id: 'edit-distance', title: 'Edit distance with the edit script',
      code: `def edit_distance(a, b):
    m, n = len(a), len(b)
    d = [[0] * (n + 1) for _ in range(m + 1)]
    for i in range(m + 1):
        d[i][0] = i                          # delete all of a[:i]
    for j in range(n + 1):
        d[0][j] = j                          # insert all of b[:j]
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if a[i - 1] == b[j - 1]:
                d[i][j] = d[i - 1][j - 1]    # keep for free
            else:
                d[i][j] = 1 + min(d[i - 1][j],       # delete a[i - 1]
                                  d[i][j - 1],       # insert b[j - 1]
                                  d[i - 1][j - 1])   # replace
    return d

def edit_script(a, b):
    d = edit_distance(a, b)
    i, j, ops = len(a), len(b), []
    while i > 0 or j > 0:
        if i and j and a[i - 1] == b[j - 1] and d[i][j] == d[i - 1][j - 1]:
            ops.append('keep ' + a[i - 1]); i, j = i - 1, j - 1
        elif i and j and d[i][j] == d[i - 1][j - 1] + 1:
            ops.append('sub ' + a[i - 1] + '>' + b[j - 1]); i, j = i - 1, j - 1
        elif i and d[i][j] == d[i - 1][j] + 1:
            ops.append('del ' + a[i - 1]); i -= 1
        else:
            ops.append('ins ' + b[j - 1]); j -= 1
    return d[-1][-1], ops[::-1]

print(edit_script('horse', 'ros'))
print(edit_script('intention', 'execution')[0], edit_script('', 'ab'), edit_script('abc', 'bc'))
# (3, ['sub h>r', 'keep o', 'del r', 'keep s', 'del e'])
# 5 (2, ['ins a', 'ins b']) (1, ['del a', 'keep b', 'keep c'])`,
      walkthrough: [
        { lines: [4, 7], text: 'The border: turning a prefix into the empty string takes one delete per character; building $b[:j]$ from nothing takes $j$ inserts.' },
        { lines: [10, 15], text: 'Equal last characters cost nothing (and the proof shows the diagonal is then never worse). Otherwise one of three operations ends an optimal script, and the rest is a smaller instance.' },
        { lines: [21, 29], text: 'Walk back, choosing a case whose value plus its cost equals the cell, so every step lies on an optimal script. On the border only one move is possible (`i` or `j` is 0).' },
        { lines: [30, 30], text: 'Operations were found from the end; reversing gives them in left-to-right order.' },
      ],
      tests: [
        { input: "edit_distance('kitten', 'sitting')[-1][-1]", expected: '3' },
        { input: "edit_distance('', '')[-1][-1]", expected: '0' },
        { input: "edit_script('ab', 'ba')[0]", expected: '2' },
        { input: "edit_distance('flaw', 'lawn')[-1][-1]", expected: '2' },
      ],
    },
    {
      id: 'lps', title: 'Longest palindromic subsequence: interval table and the LCS shortcut',
      code: `def lps(s):
    n = len(s)
    if n == 0:
        return ''
    p = [[0] * n for _ in range(n)]
    for i in range(n - 1, -1, -1):           # i downwards: row i + 1 is ready
        p[i][i] = 1
        for j in range(i + 1, n):
            if s[i] == s[j]:
                p[i][j] = p[i + 1][j - 1] + 2      # an empty middle reads 0
            else:
                p[i][j] = max(p[i + 1][j], p[i][j - 1])
    left, right, i, j = [], [], 0, n - 1        # walk inwards from the full interval
    while i <= j:
        if i == j:
            left.append(s[i]); break
        if s[i] == s[j]:
            left.append(s[i]); right.append(s[j]); i, j = i + 1, j - 1
        elif p[i + 1][j] >= p[i][j - 1]:
            i += 1
        else:
            j -= 1
    return ''.join(left) + ''.join(reversed(right))

def lcs_len(a, b):
    prev = [0] * (len(b) + 1)
    for x in a:
        cur = [0]
        for j, y in enumerate(b, 1):
            cur.append(prev[j - 1] + 1 if x == y else max(prev[j], cur[j - 1]))
        prev = cur
    return prev[-1]

print(lps('bbbab'), lps('cbbd'), lps('character'))
print(len(lps('abcab')), lcs_len('abcab', 'bacba'))
# bbbb bb carac
# 3 3`,
      walkthrough: [
        { lines: [5, 12], text: '$p[i][j]$ for the substring $s[i … j]$. It reads row $i + 1$ and the cell to its left, so $i$ goes downwards and $j$ upwards. When $j = i + 1$ and the ends match, `p[i + 1][j - 1]` is `p[i + 1][i]`, a cell below the diagonal that is still 0: the empty middle.' },
        { lines: [13, 23], text: 'Reconstruction walks inwards: equal ends are the outer pair; otherwise drop the end whose removal keeps the larger value. A lone middle character is added once.' },
        { lines: [25, 32], text: 'An LCS length with two rows (rolled as in [DP Space Optimization](#dp-space-optimization)), to compare $LCS(s, reverse(s))$ with the palindrome length.' },
      ],
      tests: [
        { input: "len(lps('agbdba'))", expected: '5' },
        { input: "lps('a')", expected: "'a'" },
        { input: "lps('abcd') in ('a', 'b', 'c', 'd')", expected: 'True' },
        { input: "lcs_len('character', 'retcarahc')", expected: '5' },
      ],
    },
    {
      id: 'pal-substring', title: 'Palindromic substrings: the yes/no table and expand around centre',
      code: `def longest_pal_table(s):
    n = len(s)
    P = [[False] * n for _ in range(n)]
    lo, hi = 0, 0                            # best is s[lo:hi]
    for i in range(n - 1, -1, -1):
        for j in range(i, n):
            if s[i] == s[j] and (j - i < 2 or P[i + 1][j - 1]):
                P[i][j] = True
                if j + 1 - i > hi - lo:
                    lo, hi = i, j + 1
    return s[lo:hi]

def longest_pal_expand(s):
    lo, hi = 0, 0
    for c in range(2 * len(s) - 1):          # centres: characters and gaps
        l, r = c // 2, c // 2 + c % 2
        while l >= 0 and r < len(s) and s[l] == s[r]:
            l, r = l - 1, r + 1
        if r - l - 1 > hi - lo:              # s[l + 1:r] is a palindrome
            lo, hi = l + 1, r
    return s[lo:hi]

for s in ('babad', 'cbbd', 'forgeeksskeegfor', 'a'):
    print(longest_pal_table(s), longest_pal_expand(s))
# aba bab
# bb bb
# geeksskeeg geeksskeeg
# a a`,
      walkthrough: [
        { lines: [5, 10], text: '$P(i, j)$ is True when the ends match and the inside is a palindrome (or there is no inside: $j − i < 2$). $i$ downwards so row $i + 1$ is ready. $Θ(n²)$ time and memory on every input.' },
        { lines: [15, 20], text: 'Centre $c$ is character $c / 2$ when $c$ is even and the gap after it when odd. Expansion stops at the first mismatch; when the loop ends, $s[l + 1 : r]$ is the palindrome found. $O(1)$ extra memory.' },
        { lines: [9, 9], text: 'Both use a strict `>`, so the first longest palindrome found is kept. They scan in different orders, so on ties they can report different palindromes of the same length: on "babad" the table (starting from the right) keeps "aba", expansion keeps "bab". Both are correct answers.' },
      ],
      tests: [
        { input: "longest_pal_table('aacabdkacaa')", expected: "'aca'" },
        { input: "len(longest_pal_expand('abacdfgdcaba'))", expected: '3' },
        { input: "longest_pal_expand('')", expected: "''" },
      ],
    },
    {
      id: 'distinct', title: 'Distinct subsequences',
      code: `def num_distinct(s, t):
    m, n = len(s), len(t)
    c = [[0] * (n + 1) for _ in range(m + 1)]
    for i in range(m + 1):
        c[i][0] = 1                          # the empty target: choose nothing
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            c[i][j] = c[i - 1][j]            # s[i - 1] not used
            if s[i - 1] == t[j - 1]:
                c[i][j] += c[i - 1][j - 1]   # s[i - 1] spells t[j - 1]
    return c[m][n]

print(num_distinct('rabbbit', 'rabbit'), num_distinct('babgbag', 'bag'))
print(num_distinct('abc', ''), num_distinct('', 'a'), num_distinct('aaaa', 'aa'))
# 3 5
# 1 0 6`,
      walkthrough: [
        { lines: [4, 5], text: 'Column 0 is 1 in every row; row 0 is 0 elsewhere (a non-empty target cannot be spelled from nothing).' },
        { lines: [8, 10], text: 'Disjoint split on the last position of $s[:i]$: unused, or used as the last character of $t[:j]$ (only possible if they are equal). The two counts add.' },
      ],
      tests: [
        { input: "num_distinct('aaaaaa', 'aaa')", expected: '20' },
        { input: "num_distinct('abcdef', 'ace')", expected: '1' },
        { input: "num_distinct('ab', 'ba')", expected: '0' },
      ],
    },
    {
      id: 'matching', title: 'Wildcard and regex matching, and the row-0 bug',
      code: `def wildcard_match(s, p, fill_row0=True):
    m, n = len(s), len(p)
    M = [[False] * (n + 1) for _ in range(m + 1)]
    M[0][0] = True
    if fill_row0:
        for j in range(1, n + 1):
            M[0][j] = p[j - 1] == '*' and M[0][j - 1]   # only stars match ""
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if p[j - 1] == '*':
                M[i][j] = M[i][j - 1] or M[i - 1][j]      # empty, or one more char
            else:
                M[i][j] = p[j - 1] in ('?', s[i - 1]) and M[i - 1][j - 1]
    return M[m][n]

def regex_match(s, p, fill_row0=True):
    m, n = len(s), len(p)
    M = [[False] * (n + 1) for _ in range(m + 1)]
    M[0][0] = True
    if fill_row0:
        for j in range(2, n + 1):
            M[0][j] = p[j - 1] == '*' and M[0][j - 2]   # every unit x* can vanish
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if p[j - 1] == '*':
                zero = M[i][j - 2]                        # drop the unit x*
                more = p[j - 2] in ('.', s[i - 1]) and M[i - 1][j]
                M[i][j] = zero or more
            else:
                M[i][j] = p[j - 1] in ('.', s[i - 1]) and M[i - 1][j - 1]
    return M[m][n]

print(wildcard_match('adceb', '*a*b'), wildcard_match('acdcb', 'a*c?b'), wildcard_match('abc', 'a*'))
print(regex_match('aab', 'c*a*b'), regex_match('mississippi', 'mis*is*p*.'), regex_match('abc', 'a*'))
print(wildcard_match('', '*'), wildcard_match('a', '*a'), wildcard_match('a', '*a', fill_row0=False))
print(regex_match('b', 'a*b'), regex_match('b', 'a*b', fill_row0=False), regex_match('aaa', 'a*a'))
# True False True
# True False False
# True True False
# True False True`,
      walkthrough: [
        { lines: [5, 7], text: 'Wildcard row 0: the empty string matches $p[:j]$ only if every character so far is a star. `fill_row0=False` reproduces the common bug.' },
        { lines: [10, 13], text: 'A star either matches nothing (`M[i][j - 1]`) or swallows $s[i − 1]$ and stays available (`M[i - 1][j]`, same $j$). Any other character must match the last character of $s[:i]$.' },
        { lines: [20, 22], text: 'Regex row 0: a pattern prefix can match "" only if it is a sequence of units `x*`; each `*` looks two back, past its own letter.' },
        { lines: [25, 28], text: 'Star: zero copies (skip the two-character unit), or one more copy if $s[i − 1]$ matches the starred element, staying on the same unit.' },
        { lines: [35, 36], text: 'The row-0 bug: "a" vs "*a" and "b" vs "a*b" become False although the leading unit can match nothing. "aaa" vs "a*a" is True: a greedy star would have failed.' },
      ],
      tests: [
        { input: "wildcard_match('aa', 'a')", expected: 'False' },
        { input: "wildcard_match('', '')", expected: 'True' },
        { input: "wildcard_match('abcabczzzde', '*abc???de*')", expected: 'True' },
        { input: "regex_match('ab', '.*')", expected: 'True' },
        { input: "regex_match('', 'a*b*c*')", expected: 'True' },
        { input: "regex_match('aaa', 'ab*a*c*a')", expected: 'True' },
      ],
    },
    {
      id: 'interleave', title: 'Interleaving strings, and why greedy fails',
      code: `def is_interleave(s1, s2, s3):
    m, n = len(s1), len(s2)
    if m + n != len(s3):
        return False
    V = [[False] * (n + 1) for _ in range(m + 1)]
    V[0][0] = True
    for i in range(m + 1):
        for j in range(n + 1):
            k = i + j - 1                    # the last character of s3[:i + j]
            if i > 0 and V[i - 1][j] and s1[i - 1] == s3[k]:
                V[i][j] = True               # it came from s1
            if j > 0 and V[i][j - 1] and s2[j - 1] == s3[k]:
                V[i][j] = True               # it came from s2
    return V[m][n]

def greedy_interleave(s1, s2, s3):           # wrong: prefers s1 on a tie
    i = j = 0
    for ch in s3:
        if i < len(s1) and s1[i] == ch:
            i += 1
        elif j < len(s2) and s2[j] == ch:
            j += 1
        else:
            return False
    return i == len(s1) and j == len(s2)

print(is_interleave('aabcc', 'dbbca', 'aadbbcbcac'), is_interleave('aabcc', 'dbbca', 'aadbbbaccc'))
print(is_interleave('aab', 'abc', 'abaabc'), greedy_interleave('aab', 'abc', 'abaabc'))
# True False
# True False`,
      walkthrough: [
        { lines: [3, 4], text: 'Length check first: every character of $s₃$ must come from exactly one of the two strings.' },
        { lines: [7, 13], text: 'The third index is $i + j$, so two indices suffice. $V[0][0]$ is the seed; every other cell becomes True only from a True neighbour whose next character matches.' },
        { lines: [16, 25], text: 'Greedy commits to $s₁$ whenever possible. On "abaabc" it takes the wrong `a` first and gets stuck at the `b`.' },
      ],
      tests: [
        { input: "is_interleave('', '', '')", expected: 'True' },
        { input: "is_interleave('a', '', 'a')", expected: 'True' },
        { input: "is_interleave('ab', 'ac', 'acab')", expected: 'True' },
        { input: "is_interleave('abc', 'def', 'abdecf')", expected: 'True' },
        { input: "is_interleave('a', 'b', 'aab')", expected: 'False' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'LCS length / edit distance', best: '$Θ(m n)$', worst: '$Θ(m n)$', space: '$Θ(m n)$; $O(min(m, n))$ rolled', why: '$(m + 1)(n + 1)$ cells, three neighbours each; every cell is filled whatever the input.' },
      { operation: 'reconstruction (LCS, edit script)', worst: '$O(m + n)$', space: 'needs the full table', why: 'Each step decreases $i$, $j$ or both; at most $m + n$ steps.' },
      { operation: 'longest palindromic subsequence', worst: '$Θ(n²)$', space: '$Θ(n²)$; $O(n)$ rolled', why: '$n(n + 1)/2$ intervals, $O(1)$ each.' },
      { operation: 'longest palindromic substring, table', worst: '$Θ(n²)$', space: '$Θ(n²)$', why: 'One boolean per pair $i ≤ j$.' },
      { operation: 'longest palindromic substring, expand', best: '$Θ(n)$', worst: '$Θ(n²)$', space: '$O(1)$', why: '$2n − 1$ centres; each expansion stops at a mismatch (best: all distinct characters) or runs to an end (worst: one repeated character).' },
      { operation: 'distinct subsequences, matching, interleaving', worst: '$Θ(m n)$', space: '$Θ(m n)$', why: 'Same table shape, $O(1)$ per cell.' },
      { operation: 'brute force (subsequences, scripts, backtracking)', worst: 'exponential', space: '$O(m + n)$ depth', why: '$2ᵐ$ subsequences; plain LCS recursion made 5,408,311 calls for 169 states at length 12.' },
    ],
    notes: [
      { t: 'p', text: '**Theory vs practice.** $Θ(m n)$ with $m = n = 10⁴$ is $10⁸$ cell updates: tens of seconds in CPython, well under a second in C. Interview constraints for these problems are usually $m, n ≤ 1000$ (about $10⁶$ cells, under a second in Python). The quadratic bound is believed to be essentially optimal for edit distance and LCS: a strongly subquadratic algorithm would refute the Strong Exponential Time Hypothesis.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Filling and reading an LCS table', level: 'beginner',
      problem: [{ t: 'p', text: 'Compute the LCS of "ABCBDAB" and "BDCAB", then recover one LCS.' }],
      steps: [
        { text: 'Row 0 and column 0 are 0. Row A: only column A (j = 4) matches, so $L(1, 4) = L(0, 3) + 1 = 1$, and the 1 carries to the right.' },
        { text: 'Row B (i = 2): column B (j = 1) matches, $L(2, 1) = 1$; column B (j = 5) matches, $L(2, 5) = L(1, 4) + 1 = 2$. Elsewhere take the larger of up and left.' },
        { text: 'Continue row by row. The last row ends with $L(7, 5) = 4$.', state: G(LCS_GRID, [[8, 6]]) },
        { text: 'Walk back: B = B, record B, go to (6, 4). A = A, record A, go to (5, 3). D ≠ C, up (3) vs left (2): up, (4, 3). B ≠ C: up 2 vs left 1, up to (3, 3). C = C, record, (2, 2). B ≠ D: up is 0, left is 1, so left to (2, 1). B = B, record. Reversed: B C A B.', state: G(LCS_GRID, [[8, 6], [7, 5], [4, 4], [3, 2]]) },
      ],
      takeaway: 'Fill with the recurrence, then retrace which case produced each value; ties decide which of several LCSs is returned.',
    },
    {
      title: 'Edit distance and its script', level: 'easy',
      problem: [{ t: 'p', text: 'Turn "horse" into "ros" with the fewest operations, and list them.' }],
      steps: [
        { text: 'Border: column 0 is 0 … 5 (deletes), row 0 is 0 … 3 (inserts).' },
        { text: 'Row o (i = 2): $d(2, 2)$: o = o, so $d(1, 1) = 1$. Row r: $d(3, 1)$: r = r, $d(2, 0) = 2$. Row s: $d(4, 3) = d(3, 2) = 2$ (s = s). Row e: $d(5, 3) = 1 + min(d(4, 3), d(5, 2), d(4, 2)) = 1 + min(2, 4, 3) = 3$.', state: G(EDIT_GRID, [[6, 4]]) },
        { text: 'Walk back from (5, 3): 3 = 2 + 1 from up: delete e. (4, 3): s = s with equal diagonal: keep. (3, 2): 2 = 1 + 1 from up ($d(2, 2) = 1$): delete r. (2, 2): keep o. (1, 1): $1 = d(0, 0) + 1$: replace h → r.', state: G(EDIT_GRID, [[6, 4], [5, 4], [4, 3], [3, 3], [2, 2], [1, 1]]) },
        { text: 'Script in order: replace h → r, keep o, delete r, keep s, delete e. Cost 3, which equals $d(5, 3)$.' },
      ],
      takeaway: 'The table gives the distance; walking back through cases whose value matches gives an optimal script.',
    },
    {
      title: 'Counting occurrences of "bag" in "babgbag"', level: 'medium',
      problem: [{ t: 'p', text: 'Count the distinct subsequences of "babgbag" equal to "bag".' }],
      steps: [
        { text: 'Column ∅ is all 1. Row b (i = 1): $c(1, 1) = c(0, 1) + c(0, 0) = 1$.' },
        { text: 'Row g (i = 4): $c(4, 3) = c(3, 3) + c(3, 2) = 0 + 1 = 1$: the first "bag" uses positions 0, 1, 3.' },
        { text: 'Row a (i = 6): $c(6, 2) = c(5, 2) + c(5, 1) = 1 + 3 = 4$: four ways to spell "ba" ending at or before position 5.' },
        { text: 'Row g (i = 7): $c(7, 3) = c(6, 3) + c(6, 2) = 1 + 4 = 5$. The occurrences either avoid the last g (1 of them) or end with it (4, one per "ba" before it).', state: G(DISTINCT_GRID, [[8, 4], [7, 3], [7, 4]]) },
      ],
      takeaway: 'Counting adds the "skip" and "use" branches; the two sets of positions are disjoint, so nothing is double counted.',
    },
    {
      title: 'Regex "aab" vs "c*a*b"', level: 'hard',
      problem: [{ t: 'p', text: 'Fill the matching table and decide whether "c*a*b" matches "aab".' }],
      steps: [
        { text: 'Row ∅: $M(0, 0) = T$. $j = 2$ (`*` after c): $M(0, 0) = T$, so T. $j = 4$ (`*` after a): $M(0, 2) = T$, so T. The letters c, a and b in row 0 are F.', state: G(REGEX_GRID, [[1, 1], [1, 3], [1, 5]]) },
        { text: 'Row a (i = 1): $j = 3$ (a): matches and $M(0, 2) = T$: T. $j = 4$ (`*`): zero copies $M(1, 2) = F$; more: a matches a and $M(0, 4) = T$: T.' },
        { text: 'Row a (i = 2): $j = 4$: more copies: $M(1, 4) = T$: T. $j = 3$: $M(1, 2) = F$: F. Row b (i = 3): $j = 5$ (b): matches and $M(2, 4) = T$: T.', state: G(REGEX_GRID, [[2, 4], [2, 5], [3, 5], [4, 6]]) },
        { text: 'Answer $M(3, 5) = T$: "c*" takes zero c\'s, "a*" takes two a\'s, b matches b.' },
      ],
      takeaway: 'A star unit either vanishes (two columns back) or eats one more character and stays (one row up); row 0 records which pattern prefixes can vanish.',
    },
    {
      title: 'Interleaving: why two indices and no greedy', level: 'interview',
      problem: [{ t: 'p', text: 'Is "abaabc" an interleaving of $s₁ = $ "aab" (rows) and $s₂ = $ "abc" (columns)?' }],
      steps: [
        { text: 'The cell $(i, j)$ corresponds to having produced $s₃[:i + j]$; no third index is needed. $V(0, 0) = T$.' },
        { text: 'Row 0: "a", "ab" come from $s₂$: $V(0, 1) = V(0, 2) = T$; "abc" ≠ "aba": $V(0, 3) = F$. Column 0: "a" from $s₁$ T, "aa" ≠ "ab" F.', state: G(INTER_GRID, [[1, 1], [1, 2], [1, 3], [2, 1]]) },
        { text: '$V(1, 2)$: $s₃[2] = a$; from above $V(0, 2) = T$ with $s₁[0] = a$: T. $V(2, 2)$: $s₃[3] = a$, from $V(1, 2)$ with $s₁[1] = a$: T. $V(3, 2)$: $s₃[4] = b = s₁[2]$: T. $V(3, 3)$: $s₃[5] = c = s₂[2]$, from $V(3, 2)$: T.', state: G(INTER_GRID, [[2, 3], [3, 3], [4, 3], [4, 4]]) },
        { text: 'True. The successful path starts with two steps along $s₂$ (a, b). Greedy, which prefers $s₁$ for the first `a`, is never on this path and fails at the `b`.' },
      ],
      takeaway: 'When a later index is determined by earlier ones, drop it from the state. When two choices look equal now, keep both: that is what the table does.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Mixing prefix lengths with positions', blocks: [
      { t: 'p', text: 'The table has rows 0 … m; the last character of $a[:i]$ is `a[i - 1]`. Writing `a[i]` either raises `IndexError` at $i = m$ or compares the wrong characters and gives a plausible wrong number. Decide once that indices of the table are lengths and keep it.' },
    ] },
    { kind: 'misconception', title: 'Subsequence vs substring', blocks: [
      { t: 'p', text: 'LCS allows gaps; the longest common **substring** does not. For a substring the state is "common suffix ending at $i$ and $j$": $S(i, j) = S(i − 1, j − 1) + 1$ on a match and **0** otherwise, answer = the maximum cell. Using the LCS `max` on a mismatch answers the wrong question ("abcde" vs "abfde": LCS 4, longest common substring 2).' },
    ] },
    { kind: 'mistake', title: 'Wrong row 0 in pattern matching', blocks: [
      { t: 'p', text: 'The empty string matches "*" (wildcard) and "a*" (regex). With row 0 all False, "a" vs "*a" and "b" vs "a*b" both return False. Fill row 0 from the pattern: stars only (wildcard), units `x*` only (regex).' },
    ] },
    { kind: 'misconception', title: 'Regex `*` is not the wildcard `*`', blocks: [
      { t: 'p', text: 'In a regular expression `*` repeats the element before it, so the star case looks two columns back (`M[i][j - 2]`) and checks $s[i − 1]$ against $p[j − 2]$. Copying the wildcard recurrence accepts "abc" for "a*".' },
    ] },
    { kind: 'edge-case', title: 'Empty strings everywhere', blocks: [
      { t: 'p', text: 'LCS with "" is 0; edit distance from "" is the other length; "" occurs once as a subsequence of anything; "" vs "" matches; "", "", "" is an interleaving. A table with the empty-prefix border handles all of them if the base cases are right; test them explicitly.' },
    ] },
    { kind: 'misconception', title: 'LCS(s, reverse s) returns a palindrome', blocks: [
      { t: 'p', text: 'Only its **length** equals the longest palindromic subsequence. "abcab" and "bacba" have "acb" among their longest common subsequences. Reconstruct the palindrome from the interval table.' },
    ] },
    { kind: 'interview-pitfall', title: 'Greedy matching and merging', blocks: [
      { t: 'p', text: 'Greedy star ("aaa" vs "a*a" → False), greedy interleave ("aab", "abc", "abaabc" → False) and position-wise edit counting ("abc" → "bc": 3 instead of 1) all pass the first examples and fail later. Give a counterexample when you reject greedy; it shows the interviewer why the table is needed.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'dp-subsequence', note: 'The chapter\'s pattern: two prefixes (or one interval), decide on the last characters, three neighbours. LCS, edit distance, distinct subsequences, matching, interleaving.' },
    { pattern: 'dp-2d', note: 'Every table here is a two-index table with an empty-prefix border, filled row by row.' },
    { pattern: 'dp-interval', note: 'Palindromic subsequence and palindromic-substring tables are states over $s[i … j]$, filled by decreasing $i$ (or increasing length); [Interval DP](#interval-dp) generalises them.' },
    { pattern: 'two-pointers', note: 'Expand around centre and "is subsequence" are two-pointer scans; when the scan has to make a choice (interleaving, `*`), it becomes a DP.' },
    { pattern: 'backtracking', note: 'Plain recursive matching is backtracking; memoizing it over $(i, j)$ is the top-down form of the same table.' },
  ],

  // K — problems
  problems: [
    {
      id: 'string-dp/delete-operation', title: 'Delete operation for two strings', level: 'beginner', patterns: ['dp-subsequence'],
      statement: [{ t: 'p', text: 'Given two words, return the minimum number of steps to make them equal, where one step deletes exactly one character from either word.' }],
      examples: [
        { input: 'word1 = "sea", word2 = "eat"', output: '2', explanation: 'Delete s from "sea" and t from "eat": both become "ea".' },
        { input: 'word1 = "leetcode", word2 = "etco"', output: '4' },
      ],
      constraints: ['$1 ≤ m, n ≤ 500$', 'lowercase English letters'],
      hints: [
        'After the deletions, the common remaining string is a common subsequence of both words.',
        'To delete as little as possible, keep as much as possible: the longest common subsequence.',
        'Answer $= m + n − 2 · LCS$.',
      ],
      bruteForce: {
        idea: 'Recurse on the last characters without memoization: equal → keep both; otherwise delete one of them.',
        code: `def min_distance(word1, word2):
    def f(i, j):
        if i == 0 or j == 0:
            return i + j                   # delete whatever is left
        if word1[i - 1] == word2[j - 1]:
            return f(i - 1, j - 1)
        return 1 + min(f(i - 1, j), f(i, j - 1))
    return f(len(word1), len(word2))`,
        time: 'exponential', space: '$O(m + n)$ depth',
      },
      optimized: {
        idea: 'LCS table, then $m + n − 2 · LCS$.',
        code: `def min_distance(word1, word2):
    m, n = len(word1), len(word2)
    L = [[0] * (n + 1) for _ in range(m + 1)]
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if word1[i - 1] == word2[j - 1]:
                L[i][j] = L[i - 1][j - 1] + 1
            else:
                L[i][j] = max(L[i - 1][j], L[i][j - 1])
    return m + n - 2 * L[m][n]`,
        time: '$O(m n)$', space: '$O(m n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Deleting characters from both words until they are equal leaves a string $Z$ that is a common subsequence; the number of deletions is $(m − |Z|) + (n − |Z|)$. Every common subsequence can be left this way, so the minimum is reached by the longest one. The brute force is the same decision on the last characters (an edit distance with only deletions), unmemoized. Fuzzed on 3,000 random pairs over {a, b, c}, lengths ≤ 8.' },
      ],
      tests: [
        { input: "min_distance('sea', 'eat')", expected: '2' },
        { input: "min_distance('leetcode', 'etco')", expected: '4' },
        { input: "min_distance('a', 'a')", expected: '0' },
        { input: "min_distance('abc', 'xyz')", expected: '6' },
      ],
    },
    {
      id: 'string-dp/longest-palindromic-subsequence', title: 'Longest palindromic subsequence', level: 'easy', patterns: ['dp-subsequence', 'dp-interval'],
      statement: [{ t: 'p', text: 'Return the length of the longest palindromic subsequence of `s`.' }],
      examples: [
        { input: 's = "bbbab"', output: '4', explanation: '"bbbb".' },
        { input: 's = "cbbd"', output: '2', explanation: '"bb".' },
      ],
      constraints: ['$1 ≤ n ≤ 1000$', 'lowercase English letters'],
      hints: [
        'State over a substring: $p(i, j)$ for $s[i … j]$.',
        'Equal ends: both are the outer pair, $p(i + 1, j − 1) + 2$. Different ends: drop one.',
        'Fill $i$ from $n − 1$ down, $j$ from $i + 1$ up. Or compute $LCS(s, reverse(s))$.',
      ],
      bruteForce: {
        idea: 'Try every subsequence (bitmask) and keep the longest palindrome.',
        code: `def longest_palindrome_subseq(s):
    n, best = len(s), 0
    for mask in range(1, 1 << n):
        t = [s[i] for i in range(n) if mask >> i & 1]
        if t == t[::-1]:
            best = max(best, len(t))
    return best`,
        time: '$O(2ⁿ · n)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Interval table by decreasing $i$, two rows.',
        code: `def longest_palindrome_subseq(s):
    n = len(s)
    below = [0] * n                        # row i + 1
    for i in range(n - 1, -1, -1):
        row = [0] * n
        row[i] = 1
        for j in range(i + 1, n):
            if s[i] == s[j]:
                row[j] = below[j - 1] + 2  # p(i + 1, j - 1) + 2
            else:
                row[j] = max(below[j], row[j - 1])
        below = row
    return below[n - 1]`,
        time: '$O(n²)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'If $s[i] = s[j]$, an optimal palindromic subsequence can be assumed to use them as its outer pair (replace its outer pair by them, or add them if it uses neither), so the inside is a best palindrome of $s[i + 1 … j − 1]$. Otherwise the two ends cannot both be used (a palindrome\'s ends are equal), so one is dropped. Row $i$ reads only row $i + 1$ and itself, so two rows suffice; `below[j - 1]` for $j = i + 1$ is `below[i]`, which is 0 for the empty middle (it was never set in row $i + 1$). Fuzzed on 3,000 random strings over {a, b, c}, $n ≤ 12$.' },
      ],
      tests: [
        { input: "longest_palindrome_subseq('bbbab')", expected: '4' },
        { input: "longest_palindrome_subseq('cbbd')", expected: '2' },
        { input: "longest_palindrome_subseq('a')", expected: '1' },
        { input: "longest_palindrome_subseq('abcde')", expected: '1' },
        { input: "longest_palindrome_subseq('aabaa')", expected: '5' },
      ],
    },
    {
      id: 'string-dp/min-ascii-delete', title: 'Minimum ASCII delete sum for two strings', level: 'medium', patterns: ['dp-subsequence'],
      statement: [{ t: 'p', text: 'Return the lowest total ASCII value (`ord`) of characters you must delete from `s1` and `s2` to make them equal.' }],
      examples: [
        { input: 's1 = "sea", s2 = "eat"', output: '231', explanation: 'Delete s (115) and t (116).' },
        { input: 's1 = "delete", s2 = "leet"', output: '403', explanation: 'Keep "let": delete d, e, e from "delete" (302) and one e from "leet" (101).' },
      ],
      constraints: ['$1 ≤ m, n ≤ 1000$', 'lowercase English letters'],
      hints: [
        'Like edit distance with only deletions, but each deletion costs the character\'s code.',
        'Base cases are not $i$ and $j$ any more: $d(i, 0)$ is the sum of codes of $s1[:i]$.',
        'Equal last characters: keep both for free. Otherwise delete the last of one: $min(ord(s1[i − 1]) + d(i − 1, j), ord(s2[j − 1]) + d(i, j − 1))$.',
      ],
      bruteForce: {
        idea: 'Plain recursion on the last characters.',
        code: `def minimum_delete_sum(s1, s2):
    def f(i, j):
        if i == 0:
            return sum(map(ord, s2[:j]))
        if j == 0:
            return sum(map(ord, s1[:i]))
        if s1[i - 1] == s2[j - 1]:
            return f(i - 1, j - 1)
        return min(ord(s1[i - 1]) + f(i - 1, j), ord(s2[j - 1]) + f(i, j - 1))
    return f(len(s1), len(s2))`,
        time: 'exponential', space: '$O(m + n)$ depth',
      },
      optimized: {
        idea: 'The deletion-only edit table with weights, border = prefix sums of codes.',
        code: `def minimum_delete_sum(s1, s2):
    m, n = len(s1), len(s2)
    d = [[0] * (n + 1) for _ in range(m + 1)]
    for i in range(1, m + 1):
        d[i][0] = d[i - 1][0] + ord(s1[i - 1])
    for j in range(1, n + 1):
        d[0][j] = d[0][j - 1] + ord(s2[j - 1])
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if s1[i - 1] == s2[j - 1]:
                d[i][j] = d[i - 1][j - 1]
            else:
                d[i][j] = min(ord(s1[i - 1]) + d[i - 1][j], ord(s2[j - 1]) + d[i][j - 1])
    return d[m][n]`,
        time: '$O(m n)$', space: '$O(m n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'The kept string is a common subsequence, and each character outside it is deleted once. On equal last characters keeping both is optimal: an optimal solution that deletes one of them can re-pair it (the exchange in the LCS proof), saving at least as much as it costs. On different last characters at least one of them is deleted, paying its code, and the rest is the smaller instance. This is **not** "maximise the LCS length": the best kept string maximises the sum of codes, which can be a shorter subsequence of larger letters. Fuzzed on 3,000 random pairs over {a, b, c, z}, lengths ≤ 8.' },
      ],
      tests: [
        { input: "minimum_delete_sum('sea', 'eat')", expected: '231' },
        { input: "minimum_delete_sum('delete', 'leet')", expected: '403' },
        { input: "minimum_delete_sum('a', 'a')", expected: '0' },
        { input: "minimum_delete_sum('ab', 'ba')", expected: '194' },
      ],
    },
    {
      id: 'string-dp/distinct-subsequences', title: 'Distinct subsequences', level: 'medium', patterns: ['dp-subsequence'],
      statement: [{ t: 'p', text: 'Given strings `s` and `t`, return the number of distinct subsequences of `s` equal to `t` (different sets of positions count separately).' }],
      examples: [
        { input: 's = "rabbbit", t = "rabbit"', output: '3', explanation: 'Choose which of the three b\'s to leave out.' },
        { input: 's = "babgbag", t = "bag"', output: '5' },
      ],
      constraints: ['$1 ≤ m, n ≤ 1000$', 'the answer fits in a signed 32-bit integer'],
      hints: [
        'State $c(i, j)$: occurrences of $t[:j]$ in $s[:i]$.',
        'Split on whether position $i − 1$ of $s$ is used, as the last character of $t[:j]$.',
        'Base: $c(i, 0) = 1$, $c(0, j) = 0$ for $j > 0$. When the characters match, add both branches.',
      ],
      bruteForce: {
        idea: 'Try every set of $|t|$ positions in $s$.',
        code: `from itertools import combinations

def num_distinct(s, t):
    return sum(1 for pos in combinations(range(len(s)), len(t))
               if all(s[p] == ch for p, ch in zip(pos, t)))`,
        time: '$O(C(m, n) · n)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'The disjoint-split table.',
        code: `def num_distinct(s, t):
    m, n = len(s), len(t)
    c = [[0] * (n + 1) for _ in range(m + 1)]
    for i in range(m + 1):
        c[i][0] = 1
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            c[i][j] = c[i - 1][j]
            if s[i - 1] == t[j - 1]:
                c[i][j] += c[i - 1][j - 1]
    return c[m][n]`,
        time: '$O(m n)$', space: '$O(m n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Occurrences of $t[:j]$ in $s[:i]$ split into those avoiding position $i − 1$ (counted by $c(i − 1, j)$) and those using it, which requires $s[i − 1] = t[j − 1]$ and leaves an occurrence of $t[:j − 1]$ in $s[:i − 1]$. Disjoint and exhaustive, so the counts add. The brute force counts position sets directly, an independent check. Fuzzed on 3,000 random pairs over {a, b}, $m ≤ 10$, $n ≤ 4$.' },
      ],
      tests: [
        { input: "num_distinct('rabbbit', 'rabbit')", expected: '3' },
        { input: "num_distinct('babgbag', 'bag')", expected: '5' },
        { input: "num_distinct('a', 'b')", expected: '0' },
        { input: "num_distinct('aaaaaa', 'aaa')", expected: '20' },
      ],
    },
    {
      id: 'string-dp/wildcard-matching', title: 'Wildcard matching', level: 'hard', patterns: ['dp-subsequence', 'backtracking'],
      statement: [{ t: 'p', text: 'Implement matching of the whole string `s` against pattern `p`, where `?` matches any single character and `*` matches any sequence of characters (including the empty sequence).' }],
      examples: [
        { input: 's = "aa", p = "a"', output: 'False' },
        { input: 's = "aa", p = "*"', output: 'True' },
        { input: 's = "cb", p = "?a"', output: 'False' },
        { input: 's = "adceb", p = "*a*b"', output: 'True' },
      ],
      constraints: ['$0 ≤ m, n ≤ 2000$', '`s`: lowercase letters; `p`: lowercase letters, `?`, `*`'],
      hints: [
        'State $M(i, j)$ = "$s[:i]$ matches $p[:j]$".',
        'A star either matches nothing ($M(i, j − 1)$) or eats $s[i − 1]$ and stays ($M(i − 1, j)$).',
        'Row 0: True while the pattern prefix is all stars. Column 0: False except $M(0, 0)$.',
      ],
      bruteForce: {
        idea: 'Backtracking: a star tries every possible length.',
        code: `def is_match(s, p):
    def go(i, j):
        if j == len(p):
            return i == len(s)
        if p[j] == '*':
            return any(go(k, j + 1) for k in range(i, len(s) + 1))
        return i < len(s) and p[j] in ('?', s[i]) and go(i + 1, j + 1)
    return go(0, 0)`,
        time: 'exponential in the number of stars', space: '$O(m + n)$ depth',
      },
      optimized: {
        idea: 'The $(m + 1) × (n + 1)$ table with the star recurrence and the correct row 0.',
        code: `def is_match(s, p):
    m, n = len(s), len(p)
    M = [[False] * (n + 1) for _ in range(m + 1)]
    M[0][0] = True
    for j in range(1, n + 1):
        M[0][j] = p[j - 1] == '*' and M[0][j - 1]
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if p[j - 1] == '*':
                M[i][j] = M[i][j - 1] or M[i - 1][j]
            else:
                M[i][j] = p[j - 1] in ('?', s[i - 1]) and M[i - 1][j - 1]
    return M[m][n]`,
        time: '$O(m n)$', space: '$O(m n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'A match of $s[:i]$ with $p[:j]$ assigns the last pattern symbol a final piece of $s$. A letter or `?` gets exactly $s[i − 1]$. A star gets some suffix $s[k:i]$; if that suffix is empty the rest is a match of $p[:j − 1]$ with $s[:i]$, otherwise removing $s[i − 1]$ from the star\'s piece leaves a match of $s[:i − 1]$ with $p[:j]$ (the star now covering $s[k:i − 1]$). So "empty or one more" covers every length by induction, without a loop over $k$. Fuzzed against the backtracking brute force and Python\'s `fnmatch.fnmatchcase` on 5,000 random cases (alphabet {a, b}, patterns with `?` and `*`).' },
        { t: 'p', text: 'A linear-space greedy with one remembered star position also exists ($O(m n)$ worst case, fast in practice); the table is the version whose correctness is easy to argue.' },
      ],
      tests: [
        { input: "is_match('aa', 'a')", expected: 'False' },
        { input: "is_match('aa', '*')", expected: 'True' },
        { input: "is_match('cb', '?a')", expected: 'False' },
        { input: "is_match('adceb', '*a*b')", expected: 'True' },
        { input: "is_match('', '***')", expected: 'True' },
        { input: "is_match('acdcb', 'a*c?b')", expected: 'False' },
      ],
    },
    {
      id: 'string-dp/shortest-common-supersequence', title: 'Shortest common supersequence (return the string)', level: 'interview', patterns: ['dp-subsequence'],
      statement: [{ t: 'p', text: 'Return a shortest string that has both `a` and `b` as subsequences. If there are several, return any of them.' }],
      examples: [
        { input: 'a = "abac", b = "cab"', output: '"cabac"', explanation: 'Length 5 = 4 + 3 − LCS ("ab", length 2). Other answers of length 5 are accepted.' },
        { input: 'a = "aaaa", b = "aa"', output: '"aaaa"' },
      ],
      constraints: ['$1 ≤ m, n ≤ 1000$', 'lowercase English letters'],
      hints: [
        'The characters of an LCS can be shared; every other character must appear on its own.',
        'Length $= m + n − LCS$. To build the string, walk back through the LCS table.',
        'On a match, emit the character once and go diagonally; otherwise emit the character of the side you leave, and move towards the larger LCS value. Emit the leftovers at the border.',
      ],
      bruteForce: {
        idea: 'Plain recursion on the last characters, returning the shortest string.',
        code: `def shortest_common_supersequence(a, b):
    def f(i, j):
        if i == 0:
            return b[:j]
        if j == 0:
            return a[:i]
        if a[i - 1] == b[j - 1]:
            return f(i - 1, j - 1) + a[i - 1]
        return min(f(i - 1, j) + a[i - 1], f(i, j - 1) + b[j - 1], key=len)
    return f(len(a), len(b))`,
        time: 'exponential', space: '$O(m + n)$ depth',
      },
      optimized: {
        idea: 'LCS table, then a walk back that emits each LCS character once and every other character as it is passed.',
        code: `def shortest_common_supersequence(a, b):
    m, n = len(a), len(b)
    L = [[0] * (n + 1) for _ in range(m + 1)]
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if a[i - 1] == b[j - 1]:
                L[i][j] = L[i - 1][j - 1] + 1
            else:
                L[i][j] = max(L[i - 1][j], L[i][j - 1])
    out, i, j = [], m, n
    while i > 0 and j > 0:
        if a[i - 1] == b[j - 1]:
            out.append(a[i - 1]); i -= 1; j -= 1      # shared character
        elif L[i - 1][j] >= L[i][j - 1]:
            out.append(a[i - 1]); i -= 1              # a's character on its own
        else:
            out.append(b[j - 1]); j -= 1
    out.extend(reversed(a[:i]))
    out.extend(reversed(b[:j]))
    return ''.join(reversed(out))`,
        time: '$O(m n)$', space: '$O(m n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Lower bound.** In any common supersequence $S$, fix an embedding of $a$ and one of $b$; positions used by both spell a common subsequence, so at most $LCS$ positions are shared and $|S| ≥ m + n − LCS$. **Construction.** The walk follows the LCS reconstruction: each diagonal step emits one character serving both strings, each other step emits one character of the string being shortened, and the leftovers at the border are emitted once. Exactly $LCS$ steps are diagonal, so the length is $m + n − LCS$, and reading the output forwards contains $a$ (every character of $a$ is emitted, in order) and $b$. Fuzzed on 2,000 random pairs: the output is a supersequence of both, and its length equals $m + n − $ (LCS by brute-force subsequence search).' },
      ],
      tests: [
        { input: "len(shortest_common_supersequence('abac', 'cab'))", expected: '5' },
        { input: "shortest_common_supersequence('aaaa', 'aa')", expected: "'aaaa'" },
        { input: "shortest_common_supersequence('abc', 'abc')", expected: "'abc'" },
        { input: "len(shortest_common_supersequence('geek', 'eke'))", expected: '5' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'mcq', id: 'kc-lcs-mismatch', prompt: [{ t: 'p', text: 'In the LCS table, `a[i - 1] != b[j - 1]`. Which value is $L(i, j)$?' }], options: [
        { text: '$max(L(i − 1, j), L(i, j − 1))$', correct: true, why: 'The two last characters cannot be paired, so at least one of them is unused; take the better of the two smaller problems.' },
        { text: '$L(i − 1, j − 1)$', correct: false, why: 'Dropping both loses solutions that pair $a[i − 1]$ with an earlier character of $b$ (it is a lower bound, not the value).' },
        { text: '$0$', correct: false, why: 'That is the longest common **substring** reset; subsequences allow gaps.' },
        { text: '$L(i − 1, j − 1) + 1$', correct: false, why: 'Only equal characters can be paired.' },
      ] },
      { type: 'short', id: 'kc-edit', prompt: [{ t: 'p', text: 'What is the edit distance from "abc" to "bc"?' }], accept: ['1'], why: 'Delete the a. Position-wise comparison would say 3.' },
      { type: 'truefalse', id: 'kc-regex-empty', prompt: [{ t: 'p', text: 'In regular-expression matching (with `.` and `*`), the empty string matches the pattern "a*b*".' }], answer: true, why: 'Each unit `x*` can take zero copies. Row 0 must record this: $M(0, 2) = M(0, 0)$ and $M(0, 4) = M(0, 2)$.' },
      { type: 'mcq', id: 'kc-distinct', prompt: [{ t: 'p', text: 'In distinct subsequences, why is $c(i − 1, j)$ added even when $s[i − 1] = t[j − 1]$?' }], options: [
        { text: 'Occurrences that skip position $i − 1$ are different position sets and must be counted too', correct: true, why: 'The split "uses position $i − 1$ / does not" is disjoint and exhaustive.' },
        { text: 'To avoid a zero answer', correct: false, why: 'Correctness, not a workaround: dropping it undercounts ("aa", "a" would give 1 instead of 2).' },
        { text: 'Because LCS does the same', correct: false, why: 'LCS takes a max and, on a match, only the diagonal.' },
        { text: 'It is only needed when the characters differ', correct: false, why: 'It is needed in both cases.' },
      ] },
    ],
    mcqs: [
      { type: 'mcq', id: 'mcq-edit-equal', prompt: [{ t: 'p', text: 'Why may edit distance use $d(i − 1, j − 1)$ alone, without a minimum, when the last characters are equal?' }], options: [
        { text: 'Neighbouring cells differ by at most 1, so $d(i − 1, j − 1) ≤ 1 + d(i − 1, j)$ and $≤ 1 + d(i, j − 1)$', correct: true, why: 'Each inequality comes from a one-operation conversion between the prefixes; so the free diagonal is never worse.' },
        { text: 'Because the alignment must pair equal characters', correct: false, why: 'An alignment may leave them unpaired; it just never needs to.' },
        { text: 'It is an approximation', correct: false, why: 'It is exact, by the inequalities.' },
        { text: 'Because replacing is impossible on equal characters', correct: false, why: 'True but irrelevant: delete and insert are still possible, and the argument shows they never help.' },
      ] },
      { type: 'mcq', id: 'mcq-wild-row0', prompt: [{ t: 'p', text: 'A wildcard matcher sets $M(0, j) = $ False for all $j > 0$. Which input does it get wrong?' }], options: [
        { text: '"a" vs "*a"', correct: true, why: 'The `a` reads $M(0, 1)$, which should be True (the star matches nothing).' },
        { text: '"a" vs "a*"', correct: false, why: 'This one survives: $M(1, 2) = M(1, 1)$ = True from the a, without touching row 0 beyond $M(0, 0)$.' },
        { text: '"ab" vs "a?"', correct: false, why: 'No star, so row 0 beyond $M(0, 0)$ is never read on a successful path.' },
        { text: '"" vs ""', correct: false, why: '$M(0, 0)$ is still True.' },
      ] },
      { type: 'complexity', id: 'cx-expand', prompt: [{ t: 'p', text: 'Longest palindromic substring by expand around centre on the string of $n$ equal characters. Time?' }], options: [
        { text: '$Θ(n²)$', correct: true, why: 'Every centre expands to an end: about $Σ min(c, n − c) ≈ n²/4$ steps in total.' },
        { text: '$Θ(n)$', correct: false, why: 'That is Manacher, or expansion on strings whose palindromes are short.' },
        { text: '$Θ(n log n)$', correct: false, why: 'Nothing halves here.' },
        { text: '$Θ(n³)$', correct: false, why: 'That would be checking every substring from scratch.' },
      ] },
      { type: 'trace', id: 'trace-lcs-row', prompt: [{ t: 'p', text: 'What does this print? (It is the last row of an LCS table.)' }], code: `a, b = 'ACB', 'ABCB'
prev = [0] * (len(b) + 1)
for x in a:
    cur = [0]
    for j, y in enumerate(b, 1):
        cur.append(prev[j - 1] + 1 if x == y else max(prev[j], cur[j - 1]))
    prev = cur
print(prev)`, answer: '[0, 1, 2, 2, 3]', why: 'Row A: [0, 1, 1, 1, 1]. Row C: [0, 1, 1, 2, 2]. Row B: B matches at j = 2 (prev[1] + 1 = 2) and j = 4 (prev[3] + 1 = 3): [0, 1, 2, 2, 3]. "ACB" is itself a subsequence of "ABCB".' },
      { type: 'truefalse', id: 'tf-interleave-k', prompt: [{ t: 'p', text: 'The interleaving DP needs a third index for the position in $s₃$.' }], answer: false, why: 'After using $s₁[:i]$ and $s₂[:j]$, exactly $i + j$ characters of $s₃$ have been produced, so the position is $i + j$.' },
    ],
    conceptual: [
      { id: 'con-lcs-proof', question: 'State the LCS recurrence and prove it, including why the matching case needs no maximum with the other two cases.',
        modelAnswer: [
          { t: 'p', text: '$L(i, j) = 0$ on the border; $L(i − 1, j − 1) + 1$ if $a[i − 1] = b[j − 1]$; else $max(L(i − 1, j), L(i, j − 1))$. Mismatch: a common subsequence cannot pair the two different last characters, so it avoids one of them and lies in one of the two smaller problems; both bounds are achievable. Match: take an LCS; if it uses neither last character, appending it makes it longer (contradiction); if it uses one, re-pair its last character with the other last position (same character, after all other matched positions). So some LCS pairs both, giving $L(i − 1, j − 1) + 1$, and that is at least as large as either alternative. Induction on $i + j$.' },
        ],
        rubric: ['Recurrence with base cases', 'Mismatch case: one last character unused', 'Match case: exchange/re-pairing argument', 'Achievability', 'Induction'] },
      { id: 'con-edit', question: 'Explain why edit distance is the minimum over delete, insert and replace of the smaller subproblems, using alignments. Then explain how to recover the script.',
        modelAnswer: [
          { t: 'p', text: 'Edit sequences correspond to alignments (columns: pair, character over gap, gap over character), and an optimal sequence costs exactly the number of non-free columns. The last column of an alignment of $a[:i]$ and $b[:j]$ is a pair (cost 0 if equal, 1 for a replace), $a[i − 1]$ over a gap (delete) or a gap over $b[j − 1]$ (insert); removing it leaves an alignment of the corresponding smaller prefixes, and the best alignment with that last column is the best of the rest plus its cost. The three are exhaustive, so the minimum is optimal. To recover a script, walk back from $(m, n)$ choosing any case whose value plus cost equals the cell, preferring keep; reverse the operations collected.' },
        ],
        rubric: ['Alignment ↔ edit sequence', 'Three kinds of last column', 'Cut-and-paste optimality', 'Base cases i and j', 'Walk-back reconstruction'] },
      { id: 'con-star', question: 'Contrast the `*` recurrences for wildcard and regex matching, and explain the base case on the empty string for each with a counterexample for a wrong base case.',
        modelAnswer: [
          { t: 'p', text: 'Wildcard `*` is any sequence: $M(i, j) = M(i, j − 1)$ (empty) or $M(i − 1, j)$ (one more character, star stays). Regex `*` repeats the previous element: $M(i, j) = M(i, j − 2)$ (zero copies, drop the unit) or (match($s[i − 1]$, $p[j − 2]$) and $M(i − 1, j)$). Row 0: wildcard True while the prefix is all stars; regex $M(0, j) = (p[j − 1] = *)$ and $M(0, j − 2)$. With row 0 all False, wildcard "a" vs "*a" and regex "b" vs "a*b" become False although both match.' },
        ],
        rubric: ['Both recurrences', 'Why the star stays on the same column', 'Row 0 for each', 'Counterexample per matcher'] },
    ],
    codingExercises: [
      { id: 'ex-common-substring', prompt: [{ t: 'p', text: 'Write `longest_common_substring(a, b)`: the length of the longest string that is a **contiguous** substring of both.' }],
        starterCode: `def longest_common_substring(a, b):
    # your code here
    pass`,
        solution: `def longest_common_substring(a, b):
    best = 0
    prev = [0] * (len(b) + 1)                # common suffix lengths, row i - 1
    for x in a:
        cur = [0] * (len(b) + 1)
        for j in range(1, len(b) + 1):
            if x == b[j - 1]:
                cur[j] = prev[j - 1] + 1       # extend the common suffix
                best = max(best, cur[j])
        prev = cur                             # a mismatch leaves 0: no gaps
    return best`,
        tests: [
          { input: "longest_common_substring('abcde', 'abfde')", expected: '2' },
          { input: "longest_common_substring('xabcdy', 'zabcdw')", expected: '4' },
          { input: "longest_common_substring('abc', 'def')", expected: '0' },
          { input: "longest_common_substring('', 'a')", expected: '0' },
        ] },
      { id: 'ex-count-pal', prompt: [{ t: 'p', text: 'Write `count_palindromic_substrings(s)`: the number of substrings (different positions count separately) that are palindromes.' }],
        starterCode: `def count_palindromic_substrings(s):
    # your code here
    pass`,
        solution: `def count_palindromic_substrings(s):
    count = 0
    for c in range(2 * len(s) - 1):          # every centre
        l, r = c // 2, c // 2 + c % 2
        while l >= 0 and r < len(s) and s[l] == s[r]:
            count += 1                         # s[l:r + 1] is a palindrome
            l, r = l - 1, r + 1
    return count`,
        tests: [
          { input: "count_palindromic_substrings('abc')", expected: '3' },
          { input: "count_palindromic_substrings('aaa')", expected: '6' },
          { input: "count_palindromic_substrings('abba')", expected: '6' },
          { input: "count_palindromic_substrings('')", expected: '0' },
        ] },
      { id: 'ex-interleave', prompt: [{ t: 'p', text: 'Write `is_interleave(s1, s2, s3)`: True if $s₃$ is formed by merging $s₁$ and $s₂$, keeping the order of each.' }],
        starterCode: `def is_interleave(s1, s2, s3):
    # your code here
    pass`,
        solution: `def is_interleave(s1, s2, s3):
    m, n = len(s1), len(s2)
    if m + n != len(s3):
        return False
    V = [[False] * (n + 1) for _ in range(m + 1)]
    V[0][0] = True
    for i in range(m + 1):
        for j in range(n + 1):
            if i and V[i - 1][j] and s1[i - 1] == s3[i + j - 1]:
                V[i][j] = True
            if j and V[i][j - 1] and s2[j - 1] == s3[i + j - 1]:
                V[i][j] = True
    return V[m][n]`,
        tests: [
          { input: "is_interleave('aabcc', 'dbbca', 'aadbbcbcac')", expected: 'True' },
          { input: "is_interleave('aabcc', 'dbbca', 'aadbbbaccc')", expected: 'False' },
          { input: "is_interleave('', '', '')", expected: 'True' },
          { input: "is_interleave('aab', 'abc', 'abaabc')", expected: 'True' },
          { input: "is_interleave('a', 'b', 'ab ')", expected: 'False' },
        ] },
    ],
    masteryChallenge: {
      id: 'string-dp/regex-matching', title: 'Regular expression matching with . and *', level: 'hard', patterns: ['dp-subsequence', 'backtracking'],
      statement: [
        { t: 'p', text: 'Implement `is_match(s, p)`: does the pattern `p` match the **whole** string `s`? `.` matches any single character; `*` matches zero or more copies of the element just before it. Every `*` in `p` is preceded by a letter or `.`.' },
      ],
      examples: [
        { input: 's = "aa", p = "a"', output: 'False' },
        { input: 's = "aa", p = "a*"', output: 'True' },
        { input: 's = "ab", p = ".*"', output: 'True', explanation: '".*" is any number of any characters.' },
        { input: 's = "aab", p = "c*a*b"', output: 'True' },
      ],
      constraints: ['$1 ≤ m ≤ 20$, $1 ≤ n ≤ 30$ (the table works far beyond)', '`s`: lowercase letters; `p`: lowercase letters, `.`, `*`'],
      hints: [
        'Read the pattern in units: a single symbol, or a symbol followed by `*`.',
        'Star at $p[j − 1]$: zero copies $M(i, j − 2)$; one more copy if $s[i − 1]$ matches $p[j − 2]$: $M(i − 1, j)$.',
        'Row 0: $M(0, j) = (p[j − 1] = *)$ and $M(0, j − 2)$. Check "b" vs "a*b" and "aaa" vs "a*a".',
      ],
      bruteForce: {
        idea: 'Recursive backtracking over the pattern units, without memoization.',
        code: `def is_match(s, p):
    def go(i, j):
        if j == len(p):
            return i == len(s)
        first = i < len(s) and p[j] in ('.', s[i])
        if j + 1 < len(p) and p[j + 1] == '*':
            return go(i, j + 2) or (first and go(i + 1, j))   # zero, or one more
        return first and go(i + 1, j + 1)
    return go(0, 0)`,
        time: 'exponential in the number of star units', space: '$O(m + n)$ depth',
      },
      optimized: {
        idea: 'The $(m + 1) × (n + 1)$ table over prefixes, with the unit-aware star case and row 0.',
        code: `def is_match(s, p):
    m, n = len(s), len(p)
    M = [[False] * (n + 1) for _ in range(m + 1)]
    M[0][0] = True
    for j in range(2, n + 1):
        M[0][j] = p[j - 1] == '*' and M[0][j - 2]
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if p[j - 1] == '*':
                M[i][j] = M[i][j - 2] or (p[j - 2] in ('.', s[i - 1]) and M[i - 1][j])
            else:
                M[i][j] = p[j - 1] in ('.', s[i - 1]) and M[i - 1][j - 1]
    return M[m][n]`,
        time: '$O(m n)$', space: '$O(m n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Split a match of $s[:i]$ with $p[:j]$ by its last unit. A plain symbol matches exactly $s[i − 1]$. A unit `x*` matches some suffix $s[k:i]$ made of characters matching $x$: if it is empty, the rest is a match of $p[:j − 2]$ with $s[:i]$; otherwise $s[i − 1]$ matches $x$ and the unit, now covering $s[k:i − 1]$, still ends $p[:j]$, so $s[:i − 1]$ matches $p[:j]$. Conversely each case builds a valid match. Row 0 applies the zero-copies case only. Induction on $i + j$. Fuzzed against the backtracking brute force and Python\'s `re.fullmatch` on 5,000 random cases (alphabet {a, b}, patterns with `.` and `x*` units).' },
      ],
      tests: [
        { input: "is_match('aa', 'a')", expected: 'False' },
        { input: "is_match('aa', 'a*')", expected: 'True' },
        { input: "is_match('ab', '.*')", expected: 'True' },
        { input: "is_match('aab', 'c*a*b')", expected: 'True' },
        { input: "is_match('mississippi', 'mis*is*p*.')", expected: 'False' },
        { input: "is_match('b', 'a*b')", expected: 'True' },
        { input: "is_match('aaa', 'a*a')", expected: 'True' },
        { input: "is_match('ab', '.*c')", expected: 'False' },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      '**Two-string state:** $f(i, j)$ over prefixes $a[:i]$, $b[:j]$; decide on the last characters; read up-left, up, left; fill row by row. Border = empty prefixes. Last character of $a[:i]$ is `a[i - 1]`.',
      '**LCS:** match → $L(i − 1, j − 1) + 1$ (some LCS pairs equal last characters: re-pairing argument); else $max(L(i − 1, j), L(i, j − 1))$. Reconstruct by walking back; ties choose which LCS. Naive recursion: 5,408,311 calls for 169 cells.',
      '**Edit distance:** $d(i, 0) = i$, $d(0, j) = j$; equal → diagonal; else $1 + min$(delete up, insert left, replace diagonal). Proof by the last column of an alignment. Script: walk back through cases whose value matches.',
      '**Palindromes:** subsequence = interval DP $p(i, j)$ (or $LCS(s, reverse s)$ for the length only: "abcab" → "acb" is not a palindrome). Substring = expand around centre, $O(n²)$ time, $O(1)$ space (3,000 random: 0.85 s table vs 0.004 s); Manacher $O(n)$.',
      '**Counting:** distinct subsequences add "skip $s[i − 1]$" and "use it" (disjoint); $c(i, 0) = 1$.',
      '**Matching:** wildcard `*` = $M(i, j − 1)$ or $M(i − 1, j)$; regex `x*` = $M(i, j − 2)$ or (match and $M(i − 1, j)$). **Row 0** decides which pattern prefixes match "": stars only / `x*` units only.',
      '**Interleaving:** $V(i, j)$, third index $= i + j$; greedy merge fails on ("aab", "abc", "abaabc").',
      '**Cost:** $Θ(m n)$ time and space; reconstruction $O(m + n)$ but needs the table. Rolling to $O(min(m, n))$ in [DP Space Optimization](#dp-space-optimization).',
    ],
    complexity: [
      { operation: 'LCS, edit distance, distinct subsequences, matching, interleaving', worst: '$Θ(m n)$', space: '$Θ(m n)$', why: 'One cell per prefix pair, $O(1)$ each.' },
      { operation: 'palindromic subsequence', worst: '$Θ(n²)$', space: '$Θ(n²)$', why: 'One cell per interval.' },
      { operation: 'palindromic substring (expand)', worst: '$Θ(n²)$', space: '$O(1)$', why: '$2n − 1$ centres, expansions bounded by $n$.' },
    ],
    templates: [
      { id: 'tpl-two-string', title: 'Two-string table over prefixes', code: `def two_string_dp(a, b):
    m, n = len(a), len(b)
    f = [[0] * (n + 1) for _ in range(m + 1)]
    for i in range(m + 1):
        f[i][0] = i                          # base: column 0 (problem-specific)
    for j in range(n + 1):
        f[0][j] = j                          # base: row 0 (problem-specific)
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if a[i - 1] == b[j - 1]:
                f[i][j] = f[i - 1][j - 1]
            else:
                f[i][j] = 1 + min(f[i - 1][j], f[i][j - 1], f[i - 1][j - 1])
    return f[m][n]

print(two_string_dp('horse', 'ros'))
# 3` },
      { id: 'tpl-interval-pal', title: 'One-string interval table (palindromic subsequence)', code: `def lps_len(s):
    n = len(s)
    p = [[0] * n for _ in range(n)]
    for i in range(n - 1, -1, -1):
        p[i][i] = 1
        for j in range(i + 1, n):
            p[i][j] = p[i + 1][j - 1] + 2 if s[i] == s[j] else max(p[i + 1][j], p[i][j - 1])
    return p[0][n - 1] if n else 0

print(lps_len('bbbab'))
# 4` },
    ],
  },

  flashcards: [
    { id: 'fc-state', front: 'State of a two-string DP?', back: 'f(i, j) for prefixes a[:i], b[:j]; decide on a[i − 1], b[j − 1]; border = empty prefixes.' },
    { id: 'fc-lcs', front: 'LCS recurrence?', back: 'Match: L(i−1, j−1) + 1. Else max(L(i−1, j), L(i, j−1)). Border 0.' },
    { id: 'fc-lcs-recon', front: 'Reconstruct an LCS?', back: 'From (m, n): match → record, go diagonal; else go to the larger of up/left. Reverse at the end.' },
    { id: 'fc-edit', front: 'Edit distance recurrence and border?', back: 'd(i, 0) = i, d(0, j) = j; equal → d(i−1, j−1); else 1 + min(delete, insert, replace).' },
    { id: 'fc-edit-proof', front: 'Why is the edit-distance minimum correct?', back: 'An optimal script is an alignment; its last column is pair, delete or insert; remove it and the rest is optimal.' },
    { id: 'fc-lps', front: 'Longest palindromic subsequence?', back: 'p(i, j): equal ends → p(i+1, j−1) + 2, else max(p(i+1, j), p(i, j−1)). Length also = LCS(s, reverse s).' },
    { id: 'fc-substring', front: 'Longest palindromic substring: table or expand?', back: 'Expand around 2n − 1 centres: O(n²) time, O(1) space, much faster on typical text. Manacher: O(n).' },
    { id: 'fc-distinct', front: 'Distinct subsequences recurrence?', back: 'c(i, j) = c(i−1, j) + [s[i−1] = t[j−1]] · c(i−1, j−1); c(i, 0) = 1.' },
    { id: 'fc-wild', front: 'Wildcard star case?', back: 'M(i, j) = M(i, j−1) (empty) or M(i−1, j) (one more char). Row 0: True while stars only.' },
    { id: 'fc-regex', front: 'Regex x* case?', back: 'M(i, j−2) (zero copies) or (s[i−1] matches x and M(i−1, j)). Row 0: M(0, j) = p[j−1] = * and M(0, j−2).' },
    { id: 'fc-interleave', front: 'Interleaving state?', back: 'V(i, j): s3[:i+j] from s1[:i] and s2[:j]; check lengths first. Greedy fails.' },
    { id: 'fc-substring-common', front: 'Longest common substring vs LCS?', back: 'Substring: S(i, j) = S(i−1, j−1) + 1 on a match, 0 otherwise; answer = max cell.' },
  ],
};
