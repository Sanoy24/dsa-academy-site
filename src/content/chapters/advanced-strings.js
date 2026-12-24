// Chapter 89 · Suffix Arrays and Manacher's Algorithm [Advanced]. Data only (schema v1).
// Builds on kmp-and-z (borders, copying inside a known stretch, amortized pointers) and string-hashing.
// Contents: Manacher with proof; suffix array by doubling; pattern search as a range; the LCP array with
// Kasai's algorithm and proof; distinct, repeated and common substrings; Aho–Corasick with failure and
// output links; suffix automaton as a mention; choosing among all string tools.
// Convention: sa[r] = start of the suffix with rank r; lcp[r] = common prefix of the suffixes sa[r − 1], sa[r], lcp[0] = 0.
// Static diagrams only.

const A = (values, highlight, pointers) => ({ kind: 'array', values, ...(highlight ? { highlight } : {}), ...(pointers ? { pointers } : {}) });
const C = (s, highlight, pointers) => A([...s], highlight, pointers);

// Trie of he, she, his, hers. Node ids in insertion order; labels are the last characters.
const TRIE = (highlight = []) => ({
  kind: 'tree', root: '0', highlight,
  nodes: [
    { id: '0', label: '·', children: ['1', '3'] },
    { id: '1', label: 'h', children: ['2', '6'] }, { id: '2', label: 'e', children: ['8'] },
    { id: '6', label: 'i', children: ['7'] }, { id: '7', label: 's' },
    { id: '8', label: 'r', children: ['9'] }, { id: '9', label: 's' },
    { id: '3', label: 's', children: ['4'] }, { id: '4', label: 'h', children: ['5'] }, { id: '5', label: 'e' },
  ],
});

const SA_CODE = `def suffix_array(s):
    n, k = len(s), 1
    sa, rank = list(range(n)), [ord(c) for c in s]
    while n > 1:
        key = [(rank[i], rank[i + k] if i + k < n else -1) for i in range(n)]
        sa.sort(key=lambda i: key[i])
        rank = [0] * n
        for a, b in zip(sa, sa[1:]):
            rank[b] = rank[a] + (key[a] != key[b])
        if rank[sa[-1]] == n - 1:
            break
        k *= 2
    return sa

def lcp_array(s, sa):
    n, h = len(s), 0
    rank, lcp = [0] * n, [0] * n
    for r, i in enumerate(sa):
        rank[i] = r
    for i in range(n):
        if rank[i] > 0:
            j = sa[rank[i] - 1]
            while i + h < n and j + h < n and s[i + h] == s[j + h]:
                h += 1
            lcp[rank[i]] = h
            h = max(h - 1, 0)
    return lcp
`;

export default {
  schemaVersion: 1,
  id: 'advanced-strings',

  // A — objectives
  objectives: [
    'Find **all** palindromic substrings (as one radius per centre) in $O(n)$ with **Manacher\'s algorithm**, and prove it.',
    'Build a **suffix array** by doubling in $O(n log² n)$ and explain why sorting copies of the suffixes is too expensive.',
    'Search any pattern in $O(m log n)$, because its occurrences form a contiguous range of the suffix array.',
    'Compute the **LCP array** with Kasai\'s algorithm in $O(n)$, and prove that the common prefix shrinks by at most 1 per step.',
    'Use suffix array and LCP to count distinct substrings and to find repeated and common substrings.',
    'Find many patterns in one pass with **Aho-Corasick**, with failure links and output links.',
    'Choose among hashing, KMP, Z, Manacher, suffix array and Aho-Corasick from the wording of a task.',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'kmp-and-z': 'You need borders and the fallback along them (Aho-Corasick is KMP on a trie), and the Z-box argument: values inside a known stretch may be copied, comparisons beyond it move its end. Manacher is the same argument with mirrored copies.',
    'string-hashing': 'You need the hash solutions for repeated substrings and substring comparison. This chapter gives the exact counterparts, without any error probability.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'A book has an index at the back: all important words in alphabetical order with their page numbers. To find a word you do not read the book. You open the index in the middle and halve the range. The index takes work to build, but it is built once and answers every question afterwards.' },
    { t: 'p', text: 'A **suffix array** is such an index for **every substring** of a text, not only for selected words, and it is just a list of $n$ numbers. It is the main tool of this chapter. Two specialists stand beside it: Manacher\'s algorithm, which finds all palindromes in one pass, and Aho-Corasick, which searches a whole dictionary at once.' },
    { t: 'p', text: 'All three rest on a principle you know from KMP and Z: **never compare again what an earlier comparison has already told you.**' },
    { t: 'predict', prompt: 'Write down all six suffixes of "banana" and sort them alphabetically. At which index does the **smallest** suffix start?', accept: ['5'], numeric: true, placeholder: 'an index', explain: '**5**: the suffix "a". Sorted: a (5), ana (3), anana (1), banana (0), na (4), nana (2). The list 5 3 1 0 4 2 is the suffix array. Note that the suffixes that start with "an" stand next to each other.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'manacher', title: 'Manacher: all palindromes in linear time', label: 'essential',
      blocks: [
        { t: 'p', text: 'A palindrome is determined by its centre and its length, and there are $2n − 1$ centres: on a character or between two. Expanding around each centre costs $O(n²)$ in total on "aaaa…". The reason is repeated work: inside a large palindrome, the right half is the **mirror image** of the left half, and there we know everything already.' },
        { t: 'p', text: '**One kind of centre.** Put a separator before, between and after all characters: "abba" becomes "|a|b|b|a|". Now every palindrome has a character of the new string $t$ in the middle: a letter for odd length, a separator for even length. Let `p[i]` be the radius at $i$: the largest $k$ such that `t[i - k:i + k + 1]` is a palindrome.' },
        { t: 'figure', diagram: A([0, 1, 0, 3, 0, 1, 6, 1, 0, 3, 0, 1, 0], [6]), caption: 'Radii for "abaaba", that is $t$ = "|a|b|a|a|b|a|". The separator in the middle (index 6) has the radius 6: the whole string.' },
        { t: 'list', items: [
          '**The radius is the length** of the palindrome in the original string $s$: the stretch of $2k + 1$ characters of $t$ begins and ends with a separator, so it contains $k$ letters.',
          '**The start in $s$** is `(i - p[i]) // 2`.',
          '**Is `s[l:r]` a palindrome?** Its centre in $t$ is the index $l + r$. So the test is `p[l + r] >= r - l`.',
          'The separator need not be a special character: two positions with the same distance to a centre have the same parity, so separators are compared only with separators.',
        ] },
        { t: 'p', text: '**The algorithm.** Remember the palindrome that reaches furthest to the right: centre $c$ and right end $r = c + p[c]$. For a new centre $i < r$, the mirror image is $j = 2c − i$. Start with $min(p[j], r − i)$ and then expand directly.' },
        { t: 'callout', tone: 'proof', title: 'Why the mirrored value is right, and why the time is O(n)', blocks: [
          { t: 'p', text: 'Let $c < i < r$, $j = 2c − i$ and $w = r − i$. Inside the large palindrome, `t[i + d] == t[j - d]` as long as both positions lie in it, which holds for $|d| ≤ w$.' },
          { t: 'p', text: '**Case $p[j] < w$.** The palindrome around $j$, and the two unequal characters that end it, at distance $p[j] + 1 ≤ w$, lie inside the large palindrome. (The palindrome around $j$ cannot have ended at the beginning of $t$ instead: that would mean $p[j] = j ≥ w$.) The mirror image around $i$ has the same characters in reverse order: the same radius. So `p[i] = p[j]` exactly.' },
          { t: 'p', text: '**Case $p[j] ≥ w$.** The first $w$ steps around $i$ are certain by reflection. The character at $r + 1$ is unknown: compare directly.' },
          { t: 'p', text: '**Time.** Every successful comparison at $i$ looks at a position beyond $r$ and moves $r$ to the right. $r$ never decreases and is less than $2n + 1$. Each $i$ has at most one failed comparison. Total: $O(n)$. ∎' },
        ] },
        { t: 'p', text: 'Compare this with the Z-algorithm: "copy inside the box, at most to its end, then compare" is the same sentence. Only the source is a reflection instead of a shift.' },
        { t: 'p', text: '**The result says more than the longest palindrome.** The number of palindromic substrings (counted by position) with centre $i$ is `(p[i] + 1) // 2`, so their total number is a sum. Measured for $n = 5000$: on "aaaa…" the expansion took 1.76 s and Manacher 0.006 s. On random text over two letters the expansion was as fast (0.005 s against 0.008 s), as palindromes are short there.' },
      ],
    },
    {
      id: 'suffix-array', title: 'The suffix array', label: 'essential',
      blocks: [
        { t: 'p', text: 'The **suffix array** `sa` of a string $s$ lists the start positions of all suffixes in alphabetical order. `rank` is the inverse: `rank[i]` is the place of the suffix `s[i:]`.' },
        { t: 'table', head: ['$r$', '`sa[r]`', 'suffix', '`lcp[r]`'], rows: [
          ['0', '5', 'a', '0'],
          ['1', '3', 'ana', '1'],
          ['2', '1', 'anana', '3'],
          ['3', '0', 'banana', '0'],
          ['4', '4', 'na', '0'],
          ['5', '2', 'nana', '2'],
        ], caption: 'Suffix array of "banana". The last column, explained below, is the length of the common prefix with the row above.' },
        { t: 'p', text: '**Why it is an index for all substrings:** every substring is a **prefix of some suffix**. All suffixes that begin with a pattern $p$ stand next to each other. (If $x ≤ y ≤ z$ and both $x$ and $z$ begin with $p$, so does $y$: a string outside this group is smaller than all of them or larger than all of them.) So two binary searches find the range, each step comparing at most $m$ characters: $O(m log n)$ per pattern. The size of the range is the number of occurrences.' },
        { t: 'p', text: '**Building it naively:** `sorted(range(n), key=lambda i: s[i:])` is correct and good enough for short strings. But the keys are copies of all suffixes, $n²/2$ characters: 200 MB for $n = 20,000$. And comparing two suffixes can take $O(n)$ steps, so the worst case is $O(n² log n)$.' },
        { t: 'p', text: '**Prefix doubling.** Suppose the suffixes are ranked by their first $k$ characters (with equal ranks for equal prefixes). Then the ranking by the first $2k$ characters needs only **pairs of numbers**:' },
        { t: 'formula', text: 'key(i) = (rank of i, rank of i + k), with −1 if i + k ≥ n' },
        { t: 'callout', tone: 'proof', title: 'Correctness and cost of doubling', blocks: [
          { t: 'p', text: 'The first $2k$ characters of `s[i:]` are the first $k$ characters of `s[i:]` followed by the first $k$ characters of `s[i + k:]`. Comparing two such blocks means comparing the first halves, and the second halves in case of a tie. By assumption the ranks compare the halves correctly. If $i + k ≥ n$, the second half is empty, and the empty string is smaller than every other: $−1$. So the keys order the suffixes by $2k$ characters, and equal keys mean equal blocks.' },
          { t: 'p', text: 'It starts with single characters, $k = 1$. When all ranks are different, the order is final; this happens at the latest when $k ≥ n$, since all suffixes are different. That is at most $⌈log₂ n⌉ + 1$ rounds with one sort each: $O(n log² n)$. With a radix sort of the pairs it would be $O(n log n)$. ∎' },
        ] },
        { t: 'p', text: 'There are $O(n)$ algorithms (SA-IS, DC3), which are used in libraries. In interviews and contests doubling is the standard. In Python, for random text of $10⁵$ letters over a two-letter alphabet, the listing takes about 1.4 s.' },
      ],
    },
    {
      id: 'lcp', title: 'The LCP array and Kasai\'s algorithm', label: 'essential',
      blocks: [
        { t: 'p', text: 'Let `lcp[r]` be the length of the longest common prefix of the suffixes at the places $r − 1$ and $r$. Neighbours in alphabetical order are the most similar suffixes, so this array contains everything about repetitions.' },
        { t: 'p', text: 'Comparing each pair of neighbours from scratch costs $O(n²)$ on "aaaa…". Kasai\'s idea: process the suffixes **in the order of the text**, $i = 0, 1, 2, …$, not in the order of the array. From one suffix to the next, only the first character is lost.' },
        { t: 'callout', tone: 'proof', title: 'Theorem: if suffix i has h common characters with its predecessor, then suffix i + 1 has at least h − 1 with its own', blocks: [
          { t: 'p', text: 'For $h ≤ 1$ there is nothing to prove. Let $h ≥ 2$, and let $j$ be the predecessor of $i$ in the suffix array: `s[j:] < s[i:]`, and both begin with the same $h$ characters.' },
          { t: 'p', text: 'Remove the first character of both. It was equal, so the order remains: `s[j + 1:] < s[i + 1:]`, and they still share $h − 1 ≥ 1$ characters.' },
          { t: 'p', text: 'So $j + 1$ stands somewhere before $i + 1$. The direct predecessor $y$ of $i + 1$ lies between them (or is $j + 1$). As shown above, a string between two strings with a common prefix has this prefix too. Hence $y$ shares at least $h − 1$ characters with $i + 1$. ∎' },
        ] },
        { t: 'p', text: '**Time.** Keep $h$ from one suffix to the next, reduced by 1, and only compare from there. $h$ falls by at most $n$ in total and never exceeds $n$, so it rises by at most $2n$. Each successful comparison raises it, and each suffix has at most one failure: $O(n)$. If $i$ is the first in the array, it has no predecessor. Then $h$ is already 0: by the proof, $h ≥ 2$ at $i − 1$ would give $i$ a predecessor.' },
        { t: 'callout', tone: 'proof', title: 'Any two suffixes: a range minimum', blocks: [
          { t: 'p', text: 'For places $a < b$, the common prefix of the two suffixes has the length $min(lcp[a + 1], …, lcp[b])$.' },
          { t: 'p', text: 'At least: a prefix shared by all neighbours along the way is shared by the ends. At most: whatever the ends share, all strings between them share too, and so do all neighbours. ∎' },
        ] },
        { t: 'p', text: 'With a [sparse table](#sparse-tables) over `lcp`, the common prefix of any two suffixes is found in $O(1)$: the exact counterpart of the $O(log n)$ method with [hashes](#string-hashing).' },
      ],
    },
    {
      id: 'uses', title: 'What the two arrays answer', label: 'essential',
      blocks: [
        { t: 'p', text: '**Longest repeated substring:** the maximum of `lcp`. A string that occurs twice is a common prefix of two suffixes, and by the range-minimum theorem some pair of **neighbours** shares at least as much. For "banana": 3, "ana".' },
        { t: 'p', text: '**Occurs at least $k$ times:** $k$ suffixes with a common prefix can be taken as $k$ consecutive ones. So take the minimum of every window of $k − 1$ values of `lcp`, and the largest of these minima, with a [monotonic queue](#monotonic-queue).' },
        { t: 'p', text: '**Number of different substrings:**' },
        { t: 'formula', text: 'n(n + 1)/2 − (sum of lcp)' },
        { t: 'p', text: 'Go through the suffixes in sorted order. Suffix `sa[r]` has $n − sa[r]$ prefixes. Which of them occurred before? A prefix that is shared with any earlier suffix is shared with the direct predecessor too. So exactly the `lcp[r]` shortest ones are old. "banana": $21 − 6 = 15$.' },
        { t: 'p', text: '**Longest common substring of two texts:** build the array of `a + "#" + b`, where the separator occurs in neither. The answer is the largest `lcp[r]` for which `sa[r - 1]` and `sa[r]` lie in **different** texts. No common prefix can run across the separator, because it occurs only once.' },
        { t: 'callout', tone: 'counterexample', title: 'Forgetting the condition "different texts"', blocks: [
          { t: 'p', text: 'For `a` = "xyxy" and `b` = "z", the largest value of `lcp` is 2 ("xy" twice in `a`), but the texts have nothing in common. Only neighbours from different texts count.' },
        ] },
      ],
    },
    {
      id: 'aho', title: 'Aho-Corasick: a dictionary in one pass', label: 'essential',
      blocks: [
        { t: 'p', text: 'Now many patterns are given in advance, and the text comes afterwards. KMP once per pattern costs $O(n)$ for each. Aho-Corasick puts all patterns into one [trie](#tries) and generalises the KMP state: instead of "the longest prefix of **the** pattern that ends here", it keeps "the longest prefix of **any** pattern that ends here". That is a node of the trie.' },
        { t: 'figure', diagram: TRIE(['2', '5', '7', '9']), caption: 'The trie of he, she, his, hers. Marked nodes end a word. Failure links: she → he, sh → h, his → s, hers → s; all others lead to the root.' },
        { t: 'p', text: 'The **failure link** of a node $v$ leads to the longest **proper suffix** of $v$\'s string that is also a node. It plays the role of `pi`. In a text that has just read "she", the next character r does not continue "she", but the link leads to "he", and from there to "her".' },
        { t: 'p', text: '**Computing the links.** Let $v$ be the child of $u$ by the character $c$. A proper suffix of $v$\'s string that ends in $c$ is a proper suffix of $u$\'s string, extended by $c$. So go from $u$ along the failure links until a node with a child $c$ is found: exactly Lemma 2 of [KMP](#kmp-and-z). The links point to shallower nodes, so the nodes must be processed **level by level** (BFS).' },
        { t: 'p', text: '**Output links.** When the text has just read "she", the word "he" ends here too. All words that end at the present position lie on the chain of failure links. Walking the whole chain at every character may take many steps without finding anything. So each node also stores the **next node on the chain that ends a word**. Then every step reports a match.' },
        { t: 'callout', tone: 'proof', title: 'Correctness and running time', blocks: [
          { t: 'p', text: '**State.** After each character, the state is the longest suffix of the text read so far that is a node. The proof is that of KMP: a node that ends at the new character without this character is a node that ended before, so it is on the chain of the old state, and the chain is searched from long to short.' },
          { t: 'p', text: '**Matches.** A word that ends here is a suffix of the text and a node, so it is not longer than the state. Therefore it is a suffix of the state\'s string, and it lies on its chain. The output links visit exactly the nodes of the chain that end words.' },
          { t: 'p', text: '**Search time.** The depth of the state rises by at most 1 per character, and every failure step lowers it: at most $n$ failure steps. Plus one step per match: $O(n + occ)$.' },
          { t: 'p', text: '**Construction.** Follow one word from the root. The depth of the failure link rises by at most 1 per node, and every step of the search for the next link lowers it. So the word pays at most its length. In total $O(L)$, where $L$ is the sum of all lengths (with dictionaries as nodes). ∎' },
        ] },
        { t: 'p', text: 'The number of matches $occ$ can be large: the words a, aa, aaa, … in the text "aaaa…". If only the **number** of matches or a yes/no answer is wanted, add up counts or pass flags along the links in advance. Then every character costs $O(1)$ amortized.' },
        { t: 'p', text: 'Measured with 1,979 words of 5 to 8 letters and a text of 100,000 letters over a four-letter alphabet: Aho-Corasick needed 0.01 s to build and 0.12 s to find all 55,382 matches in pure Python. A loop with the compiled `text.find` for each word took 0.94 s.' },
      ],
    },
    {
      id: 'automaton', title: 'Further structures', label: 'advanced',
      blocks: [
        { t: 'p', text: 'A **suffix tree** is the trie of all suffixes with every unbranched path merged into one edge. It has fewer than $2n$ nodes and can be built in $O(n)$ (Ukkonen). Suffix array and LCP array contain the same information in less memory.' },
        { t: 'p', text: 'A **suffix automaton** is the smallest automaton that accepts exactly the suffixes of a text. It has at most $2n − 1$ states (for $n ≥ 2$), can be built in $O(n)$ one character at a time, and answers many of the questions of this chapter in $O(m)$ per pattern. It is popular in contests and very rare in interviews. Know that it exists and what it is good for: substring questions on a text that **grows** at the end.' },
        { t: 'p', text: 'The **Burrows–Wheeler transform**, the basis of `bzip2` and of the programs that align DNA reads to a genome, is read directly from the suffix array (a coding exercise below).' },
      ],
    },
    {
      id: 'choose', title: 'Choosing among all string tools', label: 'essential',
      blocks: [
        { t: 'table', head: ['Task', 'Tool', 'Time', 'Remark'], rows: [
          ['one pattern, one text', '`find`, [KMP, Z](#kmp-and-z)', '$O(n + m)$', 'KMP also for streams'],
          ['periods, borders', 'prefix function', '$O(n)$', ''],
          ['suffix or shift against the beginning', 'Z-function', '$O(n)$', 'also "one error"'],
          ['many patterns known, text arrives', '**Aho-Corasick**', '$O(L + n + occ)$', 'streams too'],
          ['text known, patterns arrive', '**suffix array**', '$O(m log n)$ each', 'build once'],
          ['palindromic substrings', '**Manacher**', '$O(n)$', 'subsequences need [DP](#string-dp)'],
          ['equality of arbitrary substrings', '[hashing](#string-hashing)', '$O(1)$ each', 'small error probability'],
          ['repeated or common substring', 'suffix array + LCP', '$O(n log² n)$', 'or hashing + binary search'],
          ['number of different substrings', 'suffix array + LCP', '$O(n log² n)$', 'exact'],
          ['prefixes of dictionary words', '[trie](#tries)', '$O(m)$', ''],
        ] },
        { t: 'p', text: 'Three questions decide most cases. **What is known in advance**, the patterns or the text? **One pattern or many?** **Must the answer be certain**, or is an error of $10⁻⁹$ acceptable for a much shorter program?' },
        { t: 'p', text: '**In interviews**, hashing with binary search is often the most practical answer for repeated substrings, and expanding around centres for the longest palindrome. Name the linear method, its idea and its cost. The full code of Manacher or a suffix array is asked for rarely.' },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { diagram: C('|a|b|a|a|b|a|', [6]), caption: 'The string $t$ for "abaaba". Every palindrome has its centre on an element.' },
    { diagram: A([5, 3, 1, 0, 4, 2]), caption: 'The suffix array of "banana".' },
    { diagram: A([0, 1, 3, 0, 0, 2], [2]), caption: 'Its LCP array. The maximum 3 belongs to "ana" and "anana": the longest repeated substring is "ana".' },
    { diagram: TRIE(['4', '1']), caption: 'A failure link in the trie of he, she, his, hers: from "sh" (right branch) to "h" (left branch), the longest proper suffix of "sh" that is a node.' },
  ],

  // F — code
  code: [
    {
      id: 'manacher', title: 'Manacher\'s algorithm',
      code: `def manacher(s):
    """Radii p for t = '|s0|s1|...|'. p[i] is a palindrome length in s."""
    t = '|' + ''.join(c + '|' for c in s)
    n = len(t)
    p = [0] * n
    c = r = 0                               # t[2c - r : r + 1] is the rightmost palindrome
    for i in range(n):
        k = min(p[2 * c - i], r - i) if i < r else 0
        while i - k - 1 >= 0 and i + k + 1 < n and t[i - k - 1] == t[i + k + 1]:
            k += 1
        p[i] = k
        if i + k > r:
            c, r = i, i + k
    return p

def longest_palindrome(s):
    p = manacher(s)
    i = max(range(len(p)), key=lambda i: p[i])
    start = (i - p[i]) // 2
    return s[start:start + p[i]]

print(manacher('abaaba'))                   # [0, 1, 0, 3, 0, 1, 6, 1, 0, 3, 0, 1, 0]
print(longest_palindrome('forgeeksskeegfor'))   # geeksskeeg
print(sum((k + 1) // 2 for k in manacher('aaa')))   # 6`,
      walkthrough: [
        { lines: [3, 5], text: '$t$ has $2n + 1$ characters. Letter $i$ of $s$ stands at index $2i + 1$.' },
        { lines: [8, 8], text: 'Inside the rightmost palindrome: copy the radius of the mirror position, but at most up to the end $r$.' },
        { lines: [9, 10], text: 'Expand directly. If the copied radius ended before $r$, the first comparison fails.' },
        { lines: [12, 13], text: 'Remember the palindrome that reaches furthest to the right, not the longest one.' },
        { lines: [16, 20], text: 'Back to $s$. `max` returns the first maximum, that is the leftmost longest palindrome.' },
        { lines: [24, 24], text: 'Counting: "aaa" has the palindromes a (3 times), aa (twice) and aaa.' },
      ],
      tests: [
        { input: "manacher('')", expected: '[0]' },
        { input: "manacher('ab')", expected: '[0, 1, 0, 1, 0]' },
        { input: "longest_palindrome('')", expected: "''" },
        { input: "longest_palindrome('babad')", expected: "'bab'" },
        { input: "longest_palindrome('cbbd')", expected: "'bb'" },
      ],
    },
    {
      id: 'suffix-array', title: 'Suffix array by doubling, and pattern search',
      code: `from bisect import bisect_left, bisect_right

def suffix_array(s):
    n, k = len(s), 1
    sa, rank = list(range(n)), [ord(c) for c in s]
    while n > 1:                            # rank orders the suffixes by k characters
        key = [(rank[i], rank[i + k] if i + k < n else -1) for i in range(n)]
        sa.sort(key=lambda i: key[i])       # now by 2k characters
        rank = [0] * n
        for a, b in zip(sa, sa[1:]):
            rank[b] = rank[a] + (key[a] != key[b])
        if rank[sa[-1]] == n - 1:           # all ranks different
            break
        k *= 2
    return sa

def occurrences(s, sa, p):
    """Sorted start positions of the non-empty pattern p."""
    m = len(p)
    lo = bisect_left(sa, p, key=lambda i: s[i:i + m])
    hi = bisect_right(sa, p, key=lambda i: s[i:i + m])
    return sorted(sa[lo:hi])

sa = suffix_array('banana')
print(sa)                                   # [5, 3, 1, 0, 4, 2]
print(occurrences('banana', sa, 'an'))      # [1, 3]
print(occurrences('banana', sa, 'nab'))     # []`,
      walkthrough: [
        { lines: [5, 5], text: 'Ranks by the first character: its code. Ranks need not be consecutive, only ordered.' },
        { lines: [7, 8], text: 'The key consists of the ranks of the two halves. A suffix without a second half gets $−1$ and comes first.' },
        { lines: [9, 11], text: 'New ranks: suffixes with equal keys share a rank; `True` counts as 1. The first suffix has rank 0.' },
        { lines: [12, 14], text: 'Stop when nothing is tied, otherwise double.' },
        { lines: [17, 22], text: 'Cut to $m$ characters, the suffixes are still in ascending order, so `bisect` can be used (`key` needs Python 3.10). The range `sa[lo:hi]` contains exactly the suffixes that begin with $p$.' },
      ],
      tests: [
        { input: "suffix_array('')", expected: '[]' },
        { input: "suffix_array('a')", expected: '[0]' },
        { input: "suffix_array('aaaa')", expected: '[3, 2, 1, 0]' },
        { input: "suffix_array('mississippi')", expected: '[10, 7, 4, 1, 0, 9, 8, 6, 3, 5, 2]' },
        { input: "occurrences('mississippi', suffix_array('mississippi'), 'ssi')", expected: '[2, 5]' },
      ],
    },
    {
      id: 'kasai', title: 'LCP array with Kasai\'s algorithm',
      code: `def lcp_array(s, sa):
    """lcp[r] = common prefix length of the suffixes sa[r - 1] and sa[r]; lcp[0] = 0."""
    n = len(s)
    rank, lcp = [0] * n, [0] * n
    for r, i in enumerate(sa):
        rank[i] = r
    h = 0
    for i in range(n):                      # suffixes in the order of the text
        if rank[i] > 0:
            j = sa[rank[i] - 1]             # the predecessor in sorted order
            while i + h < n and j + h < n and s[i + h] == s[j + h]:
                h += 1
            lcp[rank[i]] = h
            h = max(h - 1, 0)               # suffix i + 1 keeps at least h - 1
    return lcp

s, sa = 'banana', [5, 3, 1, 0, 4, 2]
lcp = lcp_array(s, sa)
print(lcp)                                  # [0, 1, 3, 0, 0, 2]
r = lcp.index(max(lcp))
print(s[sa[r]:sa[r] + lcp[r]])              # ana
print(len(s) * (len(s) + 1) // 2 - sum(lcp))   # 15`,
      walkthrough: [
        { lines: [5, 6], text: 'The inverse of the suffix array.' },
        { lines: [8, 10], text: 'The loop runs over the text positions, and the results are stored by rank.' },
        { lines: [11, 13], text: 'The first $h$ characters are known to agree, so the comparison continues behind them.' },
        { lines: [14, 14], text: 'The theorem: one character is lost, no more. For the first suffix in the array nothing is done; $h$ is 0 there.' },
        { lines: [20, 22], text: 'Two applications: the longest repeated substring and the number of different substrings.' },
      ],
      tests: [
        { input: "lcp_array('aaaa', [3, 2, 1, 0])", expected: '[0, 1, 2, 3]' },
        { input: "lcp_array('mississippi', [10, 7, 4, 1, 0, 9, 8, 6, 3, 5, 2])", expected: '[0, 1, 1, 4, 0, 0, 1, 0, 2, 1, 3]' },
        { input: "lcp_array('ab', [0, 1])", expected: '[0, 0]' },
        { input: "lcp_array('', [])", expected: '[]' },
      ],
    },
    {
      id: 'aho', title: 'Aho-Corasick',
      code: `class AhoCorasick:
    """Finds all occurrences of all (non-empty) words in one pass."""
    def __init__(self, words):
        self.next, self.words = [{}], [[]]  # children; words that end at the node
        for w in words:
            v = 0
            for c in w:
                if c not in self.next[v]:
                    self.next[v][c] = len(self.next)
                    self.next.append({})
                    self.words.append([])
                v = self.next[v][c]
            self.words[v].append(w)
        n = len(self.next)
        self.fail, self.out = [0] * n, [0] * n
        order = list(self.next[0].values()) # level 1: fail = root
        for u in order:                     # BFS: the list grows while we read it
            for c, v in self.next[u].items():
                f = self.fail[v] = self.step(self.fail[u], c)
                self.out[v] = f if self.words[f] else self.out[f]
                order.append(v)

    def step(self, v, c):
        """Longest node that is a suffix of (string of v) + c."""
        while v and c not in self.next[v]:
            v = self.fail[v]
        return self.next[v].get(c, 0)

    def find(self, text):
        """All pairs (start, word), ordered by end position."""
        v, found = 0, []
        for i, c in enumerate(text):
            v = self.step(v, c)
            u = v if self.words[v] else self.out[v]
            while u:                        # every node on this path ends a word
                found += [(i - len(w) + 1, w) for w in self.words[u]]
                u = self.out[u]
        return found

ac = AhoCorasick(['he', 'she', 'his', 'hers'])
print(ac.fail)                              # [0, 0, 0, 0, 1, 2, 0, 3, 0, 3]
print(ac.find('ushers'))                    # [(1, 'she'), (2, 'he'), (2, 'hers')]`,
      walkthrough: [
        { lines: [4, 13], text: 'An ordinary trie in lists. Node 0 is the root.' },
        { lines: [15, 17], text: 'Nodes of level 1 have the root as their failure link: the only proper suffix of one character is the empty string.' },
        { lines: [18, 21], text: 'The link of a child follows from the link of its parent by one search step with the same character. BFS guarantees that all links needed are finished. `out` is the next node on the chain that ends a word, or 0.' },
        { lines: [23, 27], text: 'The KMP step: fall back until the character fits or the root is reached.' },
        { lines: [29, 38], text: 'One state for all words. The output links are followed only as long as they lead to matches.' },
        { lines: [41, 41], text: 'Node 4 is "sh" with the link to 1, "h". Node 5 is "she" with the link to 2, "he". Nodes 7 ("his") and 9 ("hers") lead to 3, "s".' },
      ],
      tests: [
        { input: "AhoCorasick(['a', 'aa']).find('aaa')", expected: "[(0, 'a'), (0, 'aa'), (1, 'a'), (1, 'aa'), (2, 'a')]" },
        { input: "AhoCorasick(['abc', 'b']).find('abd')", expected: "[(1, 'b')]" },
        { input: "AhoCorasick([]).find('abc')", expected: '[]' },
        { input: "AhoCorasick(['x', 'x']).find('x')", expected: "[(0, 'x'), (0, 'x')]" },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'Manacher', best: '$Θ(n)$', worst: '$Θ(n)$', space: '$Θ(n)$', why: 'Each success moves the right end; each centre has at most one failure; $2n + 1$ centres.' },
      { operation: 'expanding around centres', best: '$Θ(n)$', worst: '$Θ(n²)$', space: '$O(1)$', why: 'The sum of all palindrome lengths, which is quadratic for "aaaa…".' },
      { operation: 'suffix array by doubling', best: '$O(n log n)$', worst: '$O(n log² n)$', space: '$Θ(n)$', why: 'At most $⌈log₂ n⌉ + 1$ rounds, each with one sort of pairs of numbers.' },
      { operation: 'suffix array by sorting slices', best: '$Θ(n²)$', worst: '$O(n² log n)$', space: '$Θ(n²)$', why: 'All suffixes are copied; a comparison can take $O(n)$ steps.' },
      { operation: 'pattern search in the suffix array', worst: '$O(m log n + occ)$', space: '$O(m)$', why: 'Two binary searches with comparisons of at most $m$ characters. (Sorting the positions adds $occ · log occ$.)' },
      { operation: 'LCP array (Kasai)', best: '$Θ(n)$', worst: '$Θ(n)$', space: '$Θ(n)$', why: '$h$ falls by at most 1 per suffix, so it rises by at most $2n$ in total.' },
      { operation: 'Aho-Corasick: build', worst: '$O(L)$', space: '$O(L)$', why: 'One node per character at most; amortized failure steps along each word.' },
      { operation: 'Aho-Corasick: search', best: '$Θ(n)$', worst: '$O(n + occ)$', space: '$O(1)$ besides the output', why: 'The depth rises at most $n$ times, every failure step lowers it, and every output step reports a match.' },
    ],
    notes: [
      { t: 'p', text: '**Rounds in practice:** doubling stops as soon as all ranks differ, that is when $k$ exceeds the longest repeated substring. For random text this takes a few rounds only; for "aaaa…" all $log₂ n$.' },
      { t: 'p', text: '**Hash-based costs:** with dictionaries as nodes, the $O(1)$ per step of Aho-Corasick is expected time.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Manacher on "abaaba"', level: 'easy',
      problem: [{ t: 'p', text: 'Compute the radii for $t$ = "|a|b|a|a|b|a|" and count the copied values.' }],
      steps: [
        { text: 'Indices 0 to 2: radii 0, 1, 0. The letter at 1 has separators on both sides.', state: A([0, 1, 0, '·', '·', '·', '·', '·', '·', '·', '·', '·', '·'], [1]) },
        { text: 'Index 3 (letter b): separators, a and a, separators fit: radius 3, the palindrome "aba". Now $c = 3$, $r = 6$.', state: A([0, 1, 0, 3, '·', '·', '·', '·', '·', '·', '·', '·', '·'], [3], { c: 3, r: 6 }) },
        { text: 'Index 4: mirror $2 · 3 − 4 = 2$ with radius $0 < 6 − 4$: copied, 0. Index 5: mirror 1 with radius $1 = 6 − 5$. The copy touches the end $r$, so compare further: `t[3]` = b against `t[7]` = a fails. Radius 1.' },
        { text: 'Index 6: not inside ($i = r$), start with 0. All six pairs fit: radius 6. Now $c = 6$, $r = 12$, the end of $t$.', state: A([0, 1, 0, 3, 0, 1, 6, '·', '·', '·', '·', '·', '·'], [6], { c: 6, r: 12 }) },
        { text: 'Everything to the right is a mirror image of the left: 1, 0, 3, 0, 1, 0. For index 9 the mirror is 3 with radius $3 = 12 − 9$; the attempt to go further fails at the end of the string.', state: A([0, 1, 0, 3, 0, 1, 6, 1, 0, 3, 0, 1, 0], [7, 8, 9, 10, 11, 12]) },
        { text: 'Longest palindrome: radius 6 at index 6, start $(6 − 6)/2 = 0$, length 6. Number of palindromic substrings: $1 + 2 + 1 + 3 + 1 + 2 + 1 = 11$, each radius $k$ contributing $(k + 1) // 2$.' },
      ],
      takeaway: 'Copy from the mirror position up to the known end, then expand. The right end only moves forward.',
    },
    {
      title: 'The suffix array of "banana" by doubling', level: 'medium',
      problem: [{ t: 'p', text: 'Carry out the rounds of the algorithm with ranks and pairs.' }],
      steps: [
        { text: 'Ranks by one character (a < b < n, written as 0, 1, 2): b a n a n a gives 1 0 2 0 2 0.', state: A([1, 0, 2, 0, 2, 0]) },
        { text: '$k = 1$, keys (rank[i], rank[i + 1]): index 0 (1, 0), 1 (0, 2), 2 (2, 0), 3 (0, 2), 4 (2, 0), 5 (0, −1).' },
        { text: 'Sorted: 5, then 1 and 3 (tied, "an"), 0, then 2 and 4 (tied, "na"). New ranks by index: 2 1 3 1 3 0.', state: A([2, 1, 3, 1, 3, 0], [1, 2, 3, 4]) },
        { text: '$k = 2$, keys (rank[i], rank[i + 2]): index 1 (1, 1), 3 (1, 0), 2 (3, 3), 4 (3, −1). The ties are resolved: 3 before 1, and 4 before 2.' },
        { text: 'All ranks differ: 3 2 5 1 4 0 by index. Suffix array: **5 3 1 0 4 2**. Two rounds, no comparison of strings.', state: A([5, 3, 1, 0, 4, 2]) },
      ],
      takeaway: 'Each round compares pairs of numbers and doubles the length that has been taken into account.',
    },
    {
      title: 'Kasai on "banana"', level: 'medium',
      problem: [{ t: 'p', text: 'Compute the LCP array from `sa` = 5 3 1 0 4 2 and follow $h$. By index, `rank` = 3 2 5 1 4 0.' }],
      steps: [
        { text: '$i = 0$ (banana, rank 3): predecessor 1 (anana). No common character: `lcp[3] = 0`. $h = 0$.', state: A(['·', '·', '·', 0, '·', '·'], [3]) },
        { text: '$i = 1$ (anana, rank 2): predecessor 3 (ana). Three comparisons succeed: `lcp[2] = 3`. $h$ becomes 2.', state: A(['·', '·', 3, 0, '·', '·'], [2]) },
        { text: '$i = 2$ (nana, rank 5): predecessor 4 (na). $h = 2$ characters are known, and the shorter suffix ends there: `lcp[5] = 2`, without any comparison. $h$ becomes 1.', state: A(['·', '·', 3, 0, '·', 2], [5]) },
        { text: '$i = 3$ (ana, rank 1): predecessor 5 (a): 1 is known, and "a" ends: `lcp[1] = 1`. $h = 0$. $i = 4$ (na, rank 4): predecessor 0 (banana): 0. $i = 5$ has rank 0.', state: A([0, 1, 3, 0, 0, 2]) },
        { text: 'Sum 6: $21 − 6 = 15$ different substrings. Maximum 3: "ana" is the longest repeated one. Common prefix of the suffixes 5 and 1 (places 0 and 2): $min(1, 3) = 1$. ✓' },
      ],
      takeaway: 'In the order of the text, the common prefix loses at most one character per step. Sorted order has no such guarantee.',
    },
    {
      title: 'Aho-Corasick on "ushers"', level: 'hard',
      problem: [{ t: 'p', text: 'Search he, she, his and hers in "ushers" in one pass.' }],
      steps: [
        { text: 'u: the root has no child u, so the state remains the root. s: node "s". h: node "sh".', state: TRIE(['4']) },
        { text: 'e: node "she". It ends a word: report "she" with start $3 − 3 + 1 = 1$. Its output link leads to "he", which ends a word too: report "he" with start 2.', state: TRIE(['5', '2']) },
        { text: 'r: "she" has no child r. The failure link leads to "he", which has one: the state is "her". No word ends here.', state: TRIE(['8']) },
        { text: 's: node "hers". Report "hers" with start $5 − 4 + 1 = 2$. The output link is empty.', state: TRIE(['9']) },
        { text: 'Six characters, one failure step, three matches. The text was read once.' },
      ],
      takeaway: 'The state is the longest prefix of any word that ends here. Shorter words that end here are found through the output links.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Copying the mirrored radius without the limit', blocks: [
      { t: 'p', text: 'With `k = p[2 * c - i]` alone, the radius may reach beyond $r$, where nothing has been compared. For "abab" the last b (index 7 of $t$) lies in the palindrome "bab" with $c = 5$, $r = 8$. Its mirror position 3 has the radius 3, but only $8 − 7 = 1$ is certain. Without the limit the program claims a palindrome of length 3 centred on the last letter, which would leave the string. Always write $min(p[j], r − i)$.' },
    ] },
    { kind: 'mistake', title: 'Reporting only the word at the current node', blocks: [
      { t: 'p', text: 'In the text "she" the state is the node "she". Without output links the word "he" is **missed**. The opposite mistake, walking all failure links at every character, is correct but can be slow: for the single word "aaaa…ab" in a text of letters a, every character would walk a long chain that contains no word.' },
    ] },
    { kind: 'mistake', title: 'Computing failure links depth-first', blocks: [
      { t: 'p', text: 'The link of a node leads to a shallower node, possibly in another branch, and its search uses the links of shallower nodes. In depth-first order they may still be missing. Use BFS.' },
    ] },
    { kind: 'mistake', title: 'A separator that occurs in the text', blocks: [
      { t: 'p', text: 'For the common substring of two texts, the separator must occur in neither, and only once in the joined string. For $q$ texts use $q − 1$ **different** separators; with equal ones, a common prefix can run across them.' },
    ] },
    { kind: 'misconception', title: '"The longest palindrome is the longest common substring of s and its reverse"', blocks: [
      { t: 'p', text: 'For "abcxcba…" it looks right, but take "aacdefcaa": its reverse is "aacfedcaa", and "aac" is a common substring, although it is not a palindrome. The common substring must also come from the **same place** in $s$. Manacher needs no such check.' },
    ] },
    { kind: 'misconception', title: '"A suffix array stores all suffixes, so it needs O(n²) memory"', blocks: [
      { t: 'p', text: 'It stores $n$ **numbers**. The suffixes are read from the text when they are needed. Only the naive construction makes copies.' },
    ] },
    { kind: 'edge-case', title: 'Boundaries', blocks: [
      { t: 'list', items: [
        'Empty string: `t` = "|" with one centre of radius 0; the suffix array is empty.',
        'A string of length 1: all ranks are different from the start. The loop condition `n > 1` avoids a useless round.',
        'All characters equal: the worst case for expansion, for naive LCP and for the number of rounds. Test it.',
        'An empty word in the dictionary would end at the root, which the output links use as "none". Exclude it.',
        'Equal words: store a list per node, or only the best (for example the cheapest).',
      ] },
    ] },
    { kind: 'interview-pitfall', title: 'Starting with the most powerful tool', blocks: [
      { t: 'p', text: 'For the longest palindromic substring, begin with expansion around centres: $O(n²)$, ten lines, no risk. Then say that Manacher does it in $O(n)$ by reusing mirrored radii, and write it only if asked. For repeated substrings offer binary search with hashes, and mention the suffix array as the exact alternative.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'string-matching', note: 'Many patterns: Aho-Corasick. Many queries on one text: suffix array.' },
    { pattern: 'binary-search', note: 'All suffixes with a given prefix form a range of the suffix array.' },
    { pattern: 'trie', note: 'Aho-Corasick is a trie with failure links: when a word cannot be continued, the search goes on with its longest suffix that is in the trie.' },
    { pattern: 'monotonic-queue', note: 'Substrings that occur $k$ times: minima of windows of the LCP array.' },
    { pattern: 'two-pointers', note: 'Manacher and Kasai are linear because one pointer only moves forward or falls slowly.' },
    { pattern: 'dp-1d', note: 'Building a target from words: a DP over positions, in which Aho-Corasick supplies the words that end at each position.' },
  ],

  // K — problems
  problems: [
    {
      id: 'advanced-strings/count-queries', title: 'How often does each pattern occur?', level: 'beginner', patterns: ['string-matching', 'binary-search'],
      statement: [{ t: 'p', text: 'A text is given once, then many non-empty patterns. Return for each pattern the number of its occurrences in the text (overlaps count).' }],
      examples: [
        { input: "text = 'banana', patterns = ['an', 'a', 'nab', 'banana']", output: '[2, 3, 0, 1]' },
      ],
      constraints: ['$1 ≤ len(text) ≤ 10⁵$', '$1 ≤ len(patterns) ≤ 10⁵$, total length at most $10⁶$'],
      hints: [
        'Searching the text again for each pattern costs $O(n)$ per pattern. What could be prepared?',
        'Every occurrence of a pattern is the beginning of a suffix. Where do these suffixes stand after sorting?',
        'Next to each other. Two binary searches give the ends of the range.',
      ],
      bruteForce: {
        idea: 'Test every start for every pattern.',
        code: `def count_queries(text, patterns):
    return [sum(text.startswith(p, i) for i in range(len(text) - len(p) + 1))
            for p in patterns]`,
        time: '$O(n · M)$ for total pattern length $M$', space: '$O(1)$',
      },
      optimized: {
        idea: 'Suffix array and binary search.',
        code: `from bisect import bisect_left, bisect_right

def suffix_array(s):
    n, k = len(s), 1
    sa, rank = list(range(n)), [ord(c) for c in s]
    while n > 1:
        key = [(rank[i], rank[i + k] if i + k < n else -1) for i in range(n)]
        sa.sort(key=lambda i: key[i])
        rank = [0] * n
        for a, b in zip(sa, sa[1:]):
            rank[b] = rank[a] + (key[a] != key[b])
        if rank[sa[-1]] == n - 1:
            break
        k *= 2
    return sa

def count_queries(text, patterns):
    sa = suffix_array(text)
    out = []
    for p in patterns:
        def head(i):
            return text[i:i + len(p)]
        out.append(bisect_right(sa, p, key=head) - bisect_left(sa, p, key=head))
    return out`,
        time: '$O(n log² n + M log n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'The suffixes are in ascending order, and cutting all of them to $m$ characters keeps the order (possibly with ties): if two strings differ within the first $m$ characters, the order is the same, otherwise they become equal. In this sorted list, `bisect_left` and `bisect_right` enclose exactly the entries equal to $p$. Each of them is a suffix that begins with $p$, that is one occurrence.' },
        { t: 'p', text: 'If all patterns are known before the text, Aho-Corasick is an alternative with $O(M + n)$ plus the counting along the links.' },
      ],
      tests: [
        { input: "count_queries('banana', ['an', 'a', 'nab', 'banana'])", expected: '[2, 3, 0, 1]' },
        { input: "count_queries('aaaa', ['aa', 'aaaaa', 'b'])", expected: '[3, 0, 0]' },
        { input: "count_queries('x', ['x'])", expected: '[1]' },
      ],
    },
    {
      id: 'advanced-strings/distinct-substrings', title: 'Number of different substrings', level: 'easy', patterns: ['string-matching'],
      statement: [{ t: 'p', text: 'Return the number of **different** non-empty substrings of `s`.' }],
      examples: [
        { input: "s = 'aabbaba'", output: '21' },
        { input: "s = 'aaaa'", output: '4', explanation: 'a, aa, aaa, aaaa' },
      ],
      constraints: ['$1 ≤ len(s) ≤ 10⁵$'],
      hints: [
        'There are $n(n + 1)/2$ pairs of start and end. How many of them are repetitions?',
        'Every substring is a prefix of a suffix. Go through the suffixes in sorted order: which prefixes are new?',
        'Those longer than the common prefix with the predecessor.',
      ],
      bruteForce: {
        idea: 'Put all substrings into a set.',
        code: `def distinct_substrings(s):
    n = len(s)
    return len({s[i:j] for i in range(n) for j in range(i + 1, n + 1)})`,
        time: '$O(n³)$', space: '$O(n³)$',
      },
      optimized: {
        idea: 'All pairs minus the sum of the LCP array.',
        code: `${SA_CODE}
def distinct_substrings(s):
    n = len(s)
    return n * (n + 1) // 2 - sum(lcp_array(s, suffix_array(s)))`,
        time: '$O(n log² n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Count each different substring at the **first** suffix, in sorted order, of which it is a prefix. The suffix at place $r$ has $n − sa[r]$ non-empty prefixes. A prefix of length $L$ occurs in an earlier suffix $x$ if and only if it occurs in the direct predecessor $y$: $y$ lies between $x$ and the present suffix, and a string between two strings with a common prefix has it too. So the old prefixes are exactly those with $L ≤ lcp[r]$.' },
        { t: 'p', text: 'New ones: $n − sa[r] − lcp[r]$. Summed over all $r$, the first part gives $1 + 2 + … + n$.' },
      ],
      tests: [
        { input: "distinct_substrings('aabbaba')", expected: '21' },
        { input: "distinct_substrings('aaaa')", expected: '4' },
        { input: "distinct_substrings('z')", expected: '1' },
        { input: "distinct_substrings('abcdefg')", expected: '28' },
      ],
    },
    {
      id: 'advanced-strings/word-stream', title: 'Words in a stream of letters', level: 'medium', patterns: ['string-matching', 'trie'],
      statement: [{ t: 'p', text: 'Given a list of non-empty `words` and a `stream` of letters that arrive one after the other. For each letter, decide whether at least one of the words **ends** with this letter, that is, whether some suffix of the letters received so far is a word. Return the list of answers. An answer must not use later letters.' }],
      examples: [
        { input: "words = ['cd', 'f', 'kl'], stream = 'abcdefghijkl'", output: '[False, False, False, True, False, True, False, False, False, False, False, True]' },
      ],
      constraints: ['$1 ≤ len(words) ≤ 2000$', '$1 ≤ len(words[i]) ≤ 200$', '$1 ≤ len(stream) ≤ 4 · 10⁴$'],
      hints: [
        'A trie of the reversed words works by walking back from each new letter. What does it cost per letter?',
        'Up to 200 steps. Which state would make it unnecessary to look back?',
        'Aho-Corasick. Here only yes or no is needed, so a flag per node suffices: "this node, or one on its failure chain, ends a word".',
      ],
      bruteForce: {
        idea: 'Test every word at every position.',
        code: `def word_stream(words, stream):
    return [any(stream[:i + 1].endswith(w) for w in words) for i in range(len(stream))]`,
        time: '$O(n · (n + L))$ for total word length $L$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Aho-Corasick with a flag that is inherited along the failure links.',
        code: `def word_stream(words, stream):
    nxt, ends = [{}], [False]
    for w in words:
        v = 0
        for c in w:
            if c not in nxt[v]:
                nxt[v][c] = len(nxt)
                nxt.append({})
                ends.append(False)
            v = nxt[v][c]
        ends[v] = True
    fail = [0] * len(nxt)

    def step(v, c):
        while v and c not in nxt[v]:
            v = fail[v]
        return nxt[v].get(c, 0)

    order = list(nxt[0].values())
    for u in order:
        for c, v in nxt[u].items():
            fail[v] = step(fail[u], c)
            ends[v] = ends[v] or ends[fail[v]]      # a shorter word ends here too
            order.append(v)

    out, v = [], 0
    for c in stream:
        v = step(v, c)
        out.append(ends[v])
    return out`,
        time: '$O(L + n)$', space: '$O(L)$',
      },
      whyItWorks: [
        { t: 'p', text: 'After each letter, the state is the longest suffix of the stream that is a prefix of some word. A word that ends here is a suffix of the stream and a node, so it is this node or a proper suffix of it, and lies on its failure chain. The flag says whether the chain contains a word. BFS processes shallower nodes first, so the flag of `fail[v]` already includes its whole chain.' },
        { t: 'p', text: 'The depth of the state rises by at most 1 per letter, so there are at most $n$ failure steps in total.' },
      ],
      tests: [
        { input: "word_stream(['cd', 'f', 'kl'], 'abcdefghijkl')", expected: '[False, False, False, True, False, True, False, False, False, False, False, True]' },
        { input: "word_stream(['abc', 'b'], 'abd')", expected: '[False, True, False]' },
        { input: "word_stream(['ab', 'bab'], 'babab')", expected: '[False, False, True, False, True]' },
      ],
    },
    {
      id: 'advanced-strings/kth-substring', title: 'The k-th different substring', level: 'medium', patterns: ['string-matching', 'sorting'],
      statement: [{ t: 'p', text: 'Sort all **different** non-empty substrings of `s` alphabetically. Return the $k$-th one ($k$ starts at 1), or the empty string if there are fewer than $k$.' }],
      examples: [
        { input: "s = 'banana', k = 5", output: "'anana'", explanation: 'a, an, ana, anan, anana, b, …' },
        { input: "s = 'aab', k = 10", output: "''" },
      ],
      constraints: ['$1 ≤ len(s) ≤ 10⁵$', '$1 ≤ k ≤ 10¹⁰$'],
      hints: [
        'In which order do the substrings appear if you go through the sorted suffixes and list the new prefixes from short to long?',
        'Exactly in alphabetical order. Each suffix contributes a block whose size you know.',
        'Skip whole blocks until $k$ lies inside one.',
      ],
      bruteForce: {
        idea: 'Generate, sort, pick.',
        code: `def kth_substring(s, k):
    n = len(s)
    subs = sorted({s[i:j] for i in range(n) for j in range(i + 1, n + 1)})
    return subs[k - 1] if k <= len(subs) else ''`,
        time: '$O(n³ log n)$', space: '$O(n³)$',
      },
      optimized: {
        idea: 'Suffix array and LCP; skip blocks of new prefixes.',
        code: `${SA_CODE}
def kth_substring(s, k):
    sa = suffix_array(s)
    for i, common in zip(sa, lcp_array(s, sa)):
        new = len(s) - i - common           # prefixes of s[i:] not seen before
        if k <= new:
            return s[i:i + common + k]
        k -= new
    return ''`,
        time: '$O(n log² n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Each different substring is counted once, at the first suffix that begins with it. It remains to show that the resulting list is sorted. Within a block the prefixes of one suffix get longer, so they ascend.' },
        { t: 'p', text: 'Between blocks: let $y$ be a prefix of an earlier suffix $u$, and $x$ a **new** prefix of a later suffix $v$, $u < v$. Suppose $y ≥ x$. If $x$ is a prefix of $y$, then $x$ is a prefix of $u$ and not new, a contradiction. Otherwise there is a first position at which $y$ has a larger character than $x$. The same characters stand at this position in $u$ and $v$, and so $u > v$, a contradiction. Hence $y < x$. ∎' },
      ],
      tests: [
        { input: "kth_substring('banana', 5)", expected: "'anana'" },
        { input: "kth_substring('aab', 10)", expected: "''" },
        { input: "[kth_substring('aab', k) for k in range(1, 6)]", expected: "['a', 'aa', 'aab', 'ab', 'b']" },
        { input: "kth_substring('banana', 15)", expected: "'nana'" },
      ],
    },
    {
      id: 'advanced-strings/repeated-k-times', title: 'Longest substring that occurs at least k times', level: 'hard', patterns: ['monotonic-queue', 'string-matching'],
      statement: [{ t: 'p', text: 'Return the longest substring of `s` that occurs at least $k$ times (occurrences may overlap). If there are several of the same length, return the alphabetically smallest; if there is none, the empty string.' }],
      examples: [
        { input: "s = 'banana', k = 2", output: "'ana'" },
        { input: "s = 'banana', k = 3", output: "'a'" },
        { input: "s = 'abcabcab', k = 3", output: "'ab'" },
      ],
      constraints: ['$1 ≤ k ≤ len(s) ≤ 10⁵$'],
      hints: [
        'A substring with $k$ occurrences is a common prefix of $k$ suffixes. Where do they stand in the suffix array?',
        'One may choose $k$ consecutive suffixes. The length of their common prefix is a minimum of $k − 1$ values of the LCP array.',
        'You need the largest of all window minima. For $k = 1$ there are no values: the answer is the whole string.',
      ],
      bruteForce: {
        idea: 'Count all substrings of each length, from long to short.',
        code: `from collections import Counter

def repeated_k_times(s, k):
    n = len(s)
    for L in range(n, 0, -1):
        counts = Counter(s[i:i + L] for i in range(n - L + 1))
        good = [w for w, c in counts.items() if c >= k]
        if good:
            return min(good)
    return ''`,
        time: '$O(n³)$', space: '$O(n²)$',
      },
      optimized: {
        idea: 'Window minima over the LCP array with a monotonic queue.',
        code: `from collections import deque

${SA_CODE}
def repeated_k_times(s, k):
    if k == 1:
        return s
    sa = suffix_array(s)
    lcp = lcp_array(s, sa)
    best = start = 0
    queue = deque()                         # places with increasing lcp values
    for r in range(1, len(s)):
        while queue and lcp[queue[-1]] >= lcp[r]:
            queue.pop()
        queue.append(r)
        if queue[0] <= r - (k - 1):         # outside the last k - 1 values
            queue.popleft()
        if r >= k - 1 and lcp[queue[0]] > best:
            best, start = lcp[queue[0]], sa[r]
    return s[start:start + best]`,
        time: '$O(n log² n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'If $w$ occurs at least $k$ times, the suffixes that begin with $w$ form a contiguous range of at least $k$ places. Take $k$ consecutive ones of them: their common prefix has at least the length $|w|$. Conversely, the common prefix of $k$ consecutive suffixes occurs at $k$ different positions. So the answer has the length of the largest common prefix of $k$ consecutive suffixes, and this common prefix is the minimum of the $k − 1$ LCP values between them.' },
        { t: 'p', text: '**Ties:** the windows are visited in alphabetical order, and only a strictly longer prefix replaces the best one, so the smallest candidate stays. For $k = 1$ the longest substring is $s$ itself.' },
        { t: 'p', text: 'The [monotonic queue](#monotonic-queue) finds all window minima in $O(n)$, so the suffix array dominates.' },
      ],
      tests: [
        { input: "repeated_k_times('banana', 2)", expected: "'ana'" },
        { input: "repeated_k_times('banana', 3)", expected: "'a'" },
        { input: "repeated_k_times('abcabcab', 3)", expected: "'ab'" },
        { input: "repeated_k_times('abc', 2)", expected: "''" },
        { input: "repeated_k_times('abc', 1)", expected: "'abc'" },
      ],
    },
    {
      id: 'advanced-strings/two-palindromes', title: 'Two palindromes with the largest product', level: 'hard', patterns: ['two-pointers', 'prefix-sum'],
      statement: [{ t: 'p', text: 'Choose two **non-overlapping** substrings of `s` that are both palindromes of **odd** length. Return the largest possible product of their lengths.' }],
      examples: [
        { input: "s = 'ababbb'", output: '9', explanation: '"aba" and "bbb".' },
        { input: "s = 'zaaaxbbby'", output: '9', explanation: '"aaa" and "bbb".' },
      ],
      constraints: ['$2 ≤ len(s) ≤ 10⁵$', 'lowercase letters'],
      hints: [
        'Cut the string at every position. You need the longest odd palindrome in the left part and in the right part.',
        'First: the longest odd palindrome that **ends** exactly at $e$. Which centre does it have?',
        'The smallest centre whose palindrome reaches $e$. As $e$ grows, this centre moves only to the right. The other direction follows by reversing the string.',
      ],
      bruteForce: {
        idea: 'For each cut, expand around every centre inside the two parts.',
        code: `def max_product(s):
    def longest(t):
        best = 0
        for c in range(len(t)):
            k = 0
            while c - k - 1 >= 0 and c + k + 1 < len(t) and t[c - k - 1] == t[c + k + 1]:
                k += 1
            best = max(best, 2 * k + 1)
        return best

    return max(longest(s[:i]) * longest(s[i:]) for i in range(1, len(s)))`,
        time: '$O(n³)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Odd radii with Manacher, then a pointer over the centres and running maxima.',
        code: `def max_product(s):
    n = len(s)

    def best_until(s):
        """best[e] = longest odd palindrome inside s[:e + 1]."""
        half = [0] * n                      # s[c - half[c] : c + half[c] + 1] is a palindrome
        c = r = 0
        for i in range(n):
            k = min(half[2 * c - i], r - i) if i < r else 0
            while i - k - 1 >= 0 and i + k + 1 < n and s[i - k - 1] == s[i + k + 1]:
                k += 1
            half[i] = k
            if i + k > r:
                c, r = i, i + k
        best, c, longest = [], 0, 0
        for e in range(n):
            while c + half[c] < e:          # this centre does not reach e, nor anything later
                c += 1
            longest = max(longest, 2 * (e - c) + 1)
            best.append(longest)
        return best

    left = best_until(s)
    right = best_until(s[::-1])             # right[e]: inside the last e + 1 characters
    return max(left[i - 1] * right[n - i - 1] for i in range(1, n))`,
        time: '$O(n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Cuts.** Two non-overlapping substrings are separated by some cut $i$: one inside `s[:i]`, the other inside `s[i:]`. For a fixed cut the choices are independent, so take the longest on each side.' },
        { t: 'p', text: '**Palindromes ending at $e$.** A centre $c ≤ e$ has a palindrome that ends at $e$ exactly when $c + half[c] ≥ e$ (smaller palindromes around the same centre exist too). Its length is $2(e − c) + 1$, so the smallest such $c$ is best. A centre that does not reach $e$ does not reach $e + 1$, so the pointer never moves back; it stops at $c = e$ at the latest. The longest palindrome inside `s[:e + 1]` ends somewhere at or before $e$: a running maximum.' },
        { t: 'p', text: '**Only odd lengths** are needed, so Manacher runs on $s$ itself, without separators. The proof is the same.' },
      ],
      tests: [
        { input: "max_product('ababbb')", expected: '9' },
        { input: "max_product('zaaaxbbby')", expected: '9' },
        { input: "max_product('ab')", expected: '1' },
        { input: "max_product('aaaaaa')", expected: '9' },
        { input: "max_product('aaaaa')", expected: '3' },
      ],
    },
    {
      id: 'advanced-strings/common-substring', title: 'Longest common substring of two texts', level: 'interview', patterns: ['string-matching'],
      statement: [{ t: 'p', text: 'Return the longest string that is a substring of both `a` and `b`; if there are several, the alphabetically smallest. The result must be certain, and the time must be well below $O(len(a) · len(b))$.' }],
      examples: [
        { input: "a = 'xabcyd', b = 'zabcd'", output: "'abc'" },
        { input: "a = 'abc', b = 'xyz'", output: "''" },
      ],
      constraints: ['$1 ≤ len(a), len(b) ≤ 5 · 10⁴$', 'lowercase letters'],
      hints: [
        'The [DP over two strings](#string-dp) is quadratic. What do you know about the common prefixes of suffixes?',
        'A common substring is a common prefix of a suffix of `a` and a suffix of `b`. Sort all suffixes of both together.',
        'Look at neighbours from different texts only. Join the texts with a separator that occurs in neither.',
      ],
      bruteForce: {
        idea: 'Compare the sets of substrings of each length, from long to short.',
        code: `def common_substring(a, b):
    for L in range(min(len(a), len(b)), 0, -1):
        shared = ({a[i:i + L] for i in range(len(a) - L + 1)}
                  & {b[i:i + L] for i in range(len(b) - L + 1)})
        if shared:
            return min(shared)
    return ''`,
        time: '$O((n + m) · min(n, m)²)$', space: '$O((n + m) · min(n, m))$',
      },
      optimized: {
        idea: 'Suffix array and LCP array of the joined string.',
        code: `${SA_CODE}
def common_substring(a, b):
    s = a + '#' + b                         # '#' is smaller than every letter
    sa = suffix_array(s)
    lcp = lcp_array(s, sa)
    best = start = 0
    for r in range(1, len(s)):
        if (sa[r - 1] < len(a)) != (sa[r] < len(a)) and lcp[r] > best:
            best, start = lcp[r], sa[r]
    return s[start:start + best]`,
        time: '$O(N log² N)$ with $N = len(a) + len(b) + 1$', space: '$O(N)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Every candidate is a common substring.** Two neighbours from different texts share `lcp[r]` characters. The separator occurs only once in $s$, so no common prefix of two different suffixes contains it. Hence the shared characters lie completely inside `a` and inside `b`.' },
        { t: 'p', text: '**The longest is found.** Let $w$ be common to both. All suffixes that begin with $w$ form a contiguous range of the suffix array, and this range contains suffixes from both texts. Somewhere in the range two **neighbours** come from different texts, and they share at least $|w|$ characters.' },
        { t: 'p', text: '**The separator suffix.** The suffix that starts with "#" has no common prefix with any other, so it does no harm, whichever text it is assigned to. **Ties:** the smallest candidate comes first and is replaced only by a longer one.' },
      ],
      tests: [
        { input: "common_substring('xabcyd', 'zabcd')", expected: "'abc'" },
        { input: "common_substring('abc', 'xyz')", expected: "''" },
        { input: "common_substring('xyxy', 'z')", expected: "''" },
        { input: "common_substring('dcab', 'abdc')", expected: "'ab'" },
        { input: "common_substring('a', 'a')", expected: "'a'" },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'trace', id: 'kc-sa', prompt: [{ t: 'p', text: 'What does this print?' }], code: `s = 'abab'
sa = sorted(range(4), key=lambda i: s[i:])
def common(a, b):
    k = 0
    while a[k:k + 1] and a[k:k + 1] == b[k:k + 1]:
        k += 1
    return k
print(sa, [common(s[i:], s[j:]) for i, j in zip(sa, sa[1:])])`, answer: '[2, 0, 3, 1] [2, 0, 1]',
        why: 'Sorted: ab (2), abab (0), b (3), bab (1). Neighbours share "ab", nothing, "b". Different substrings: $10 − 3 = 7$.' },
      { type: 'short', id: 'kc-radius', prompt: [{ t: 'p', text: 'In Manacher\'s algorithm, the substring `s[3:8]` corresponds to which centre index in $t$ = "|s₀|s₁|…|"?' }], accept: ['11'], why: 'The centre is $l + r = 3 + 8 = 11$: letter 5 of $s$, at index $2 · 5 + 1$. The substring is a palindrome exactly when `p[11] >= 5`.' },
      { type: 'truefalse', id: 'kc-output', prompt: [{ t: 'p', text: 'In Aho-Corasick, it is enough to report the word that ends at the current node, because the current node is the longest match.' }], answer: false, why: 'Shorter words can end at the same position: after "she" the word "he" ends too. They are found through the output links.' },
    ],
    mcqs: [
      { type: 'mcq', id: 'mcq-mirror', prompt: [{ t: 'p', text: 'In Manacher\'s algorithm let $i$ lie inside the rightmost palindrome with right end $r$, and let the mirror position have the radius $p[j] > r − i$. What is `p[i]`?' }], options: [
        { text: 'Exactly $r − i$', correct: true, why: 'At least $r − i$ by reflection. If it were larger, the character at $r + 1$ would equal the mirrored one, and by $p[j] > r − i$ the large palindrome could have been extended. The algorithm does not need this fact: one comparison fails.' },
        { text: '$p[j]$', correct: false, why: 'Beyond $r$ the reflection says nothing, and in this case the characters differ there.' },
        { text: 'At least $p[j]$', correct: false, why: 'That confuses the known part with the unknown part.' },
        { text: '0, because the palindromes overlap', correct: false, why: 'Overlapping palindromes are the normal case and the source of the savings.' },
      ] },
      { type: 'complexity', id: 'cx-search', prompt: [{ t: 'p', text: 'The suffix array of a text of length $n$ is given. What does it cost to find out how often a pattern of length $m$ occurs?' }], options: [
        { text: '$O(m log n)$', correct: true, why: 'Two binary searches, each with $O(log n)$ comparisons of at most $m$ characters. The count is the size of the range.' },
        { text: '$O(n + m)$', correct: false, why: 'That is KMP, which does not use the suffix array.' },
        { text: '$O(log n)$', correct: false, why: 'A comparison with the pattern is not $O(1)$; it reads up to $m$ characters.' },
        { text: '$O(m log n + occ)$, since every occurrence must be visited', correct: false, why: 'Only if the positions must be listed. The number is a difference of two indices.' },
      ] },
      { type: 'mcq', id: 'mcq-kasai', prompt: [{ t: 'p', text: 'Why does Kasai\'s algorithm go through the suffixes in the order of the text and not in sorted order?' }], options: [
        { text: 'From suffix $i$ to $i + 1$ the common prefix with the predecessor shrinks by at most 1.', correct: true, why: 'Removing the first character keeps the order and all but one of the common characters.' },
        { text: 'In sorted order the predecessor is not known.', correct: false, why: 'It is `sa[r - 1]`, known in both orders.' },
        { text: 'The LCP values increase in the order of the text.', correct: false, why: 'They go up and down: for "banana" 0, 3, 2, 1, 0.' },
        { text: 'It saves the array `rank`.', correct: false, why: 'On the contrary, `rank` is needed just because of this order.' },
      ] },
      { type: 'mcq', id: 'mcq-tool', prompt: [{ t: 'p', text: 'A virus scanner has 50,000 fixed signatures of different lengths and reads files as streams. Which tool fits best?' }], options: [
        { text: 'Aho-Corasick', correct: true, why: 'The patterns are known in advance, the text arrives as a stream: one pass, $O(n + occ)$.' },
        { text: 'A suffix array of each file', correct: false, why: 'It needs the complete file and is worth it only for many patterns that arrive **later**.' },
        { text: 'KMP for each signature', correct: false, why: '50,000 passes over every file.' },
        { text: 'Rabin-Karp with one set of hashes', correct: false, why: 'It works for patterns of one length. Many different lengths need one pass (or one window) per length.' },
      ] },
      { type: 'mcq', id: 'mcq-distinct', prompt: [{ t: 'p', text: 'A string of length 6 has the LCP array 0 1 3 0 0 2. How many different non-empty substrings does it have?' }], options: [
        { text: '15', correct: true, why: '$6 · 7/2 − (1 + 3 + 2) = 21 − 6$.' },
        { text: '21', correct: false, why: 'That counts all positions, with repetitions.' },
        { text: '18', correct: false, why: 'That subtracts only the maximum, 3.' },
        { text: '6', correct: false, why: 'That is the number of suffixes, and also the sum of the LCP array.' },
      ] },
    ],
    conceptual: [
      { id: 'con-manacher', question: 'Explain Manacher\'s algorithm and prove that it needs only linear time.',
        modelAnswer: [{ t: 'p', text: 'With separators every palindrome has its centre on an element of $t$. The algorithm computes the radii from left to right and remembers the palindrome with the largest right end $r$ and centre $c$. For $i < r$, the surroundings of $i$ are the mirror image of the surroundings of $j = 2c − i$ up to distance $r − i$. So $min(p[j], r − i)$ is certain, and if $p[j] < r − i$, it is final. After that it compares directly. Every successful comparison at $i$ concerns a character to the right of $r$, and $r$ is moved there. $r$ never decreases and is at most $2n$, so there are at most $2n$ successes. Each centre has at most one failure. Together $O(n)$.' }],
        rubric: ['Unified centres.', 'Mirror argument with limit r − i.', 'Successes move r, one failure per centre.'] },
      { id: 'con-kasai', question: 'State and prove the key property of Kasai\'s algorithm, and derive the running time.',
        modelAnswer: [{ t: 'p', text: 'If suffix $i$ shares $h$ characters with its predecessor $j$ in sorted order, then suffix $i + 1$ shares at least $h − 1$ with its predecessor. For $h ≥ 2$: without the equal first character, `s[j + 1:]` is still smaller than `s[i + 1:]`, and they share $h − 1$ characters. The predecessor of $i + 1$ lies between the two (or is $j + 1$), and a string between two strings with a common prefix has this prefix. So $h$ falls by at most 1 per step, at most $n$ in total. As $0 ≤ h ≤ n$, it rises at most $2n$ times, and every successful comparison is one rise. With one failure per suffix the time is $O(n)$.' }],
        rubric: ['Order is kept after removing an equal first character.', 'Strings in between share the prefix.', 'Amortized count.'] },
      { id: 'con-tools', question: 'For the longest repeated substring, compare binary search with hashes and suffix array with LCP. Then name a question that only the second can answer comfortably.',
        modelAnswer: [{ t: 'p', text: 'Hashing: monotone in the length, $O(n log n)$ expected, about twenty lines, wrong with small probability unless hits are verified. Suffix array by doubling: $O(n log² n)$, deterministic and exact; the answer is the maximum of the LCP array. The hash solution answers one question and must be repeated for the next. The suffix array is an index: number of different substrings, $k$-th substring in alphabetical order, number of occurrences of any pattern, all from the same two arrays. Alphabetical questions in particular are out of reach for hashes, since hash values have no order.' }],
        rubric: ['Certainty.', 'Running times.', 'Index for many questions, order.'] },
    ],
    codingExercises: [
      { id: 'ex-append', prompt: [{ t: 'p', text: 'Write `min_append(s)`: the smallest number of characters that must be added **at the end** of `s` to obtain a palindrome. Use Manacher: which palindromes touch the end of the string? $O(n)$.' }],
        starterCode: `def min_append(s):
    # your code here
    pass`,
        solution: `def min_append(s):
    t = '|' + ''.join(c + '|' for c in s)
    n, c, r = len(t), 0, 0
    p = [0] * n
    for i in range(n):
        k = min(p[2 * c - i], r - i) if i < r else 0
        while i - k - 1 >= 0 and i + k + 1 < n and t[i - k - 1] == t[i + k + 1]:
            k += 1
        p[i] = k
        if i + k == n - 1:                  # the first palindrome that reaches the end
            return len(s) - k               # everything before it must be mirrored
        if i + k > r:
            c, r = i, i + k`,
        tests: [
          { input: "min_append('abab')", expected: '1' },
          { input: "min_append('racecar')", expected: '0' },
          { input: "min_append('abcd')", expected: '3' },
          { input: "min_append('')", expected: '0' },
          { input: "min_append('aabb')", expected: '2' },
        ] },
      { id: 'ex-bwt', prompt: [{ t: 'p', text: 'The **Burrows–Wheeler transform** of `s` (without the character `$`): append `$`, which is smaller than every letter, write down all rotations, sort them, and read the last column. Write `bwt(s)` with a suffix array instead of the rotations. Which character stands before the suffix `sa[r]`?' }],
        starterCode: `def bwt(s):
    # your code here
    pass`,
        solution: `def bwt(s):
    s += '$'
    n, k = len(s), 1
    sa, rank = list(range(n)), [ord(c) for c in s]
    while n > 1:
        key = [(rank[i], rank[i + k] if i + k < n else -1) for i in range(n)]
        sa.sort(key=lambda i: key[i])
        rank = [0] * n
        for a, b in zip(sa, sa[1:]):
            rank[b] = rank[a] + (key[a] != key[b])
        if rank[sa[-1]] == n - 1:
            break
        k *= 2
    return ''.join(s[i - 1] for i in sa)    # for i = 0: s[-1], the '$'`,
        tests: [
          { input: "bwt('banana')", expected: "'annb$aa'" },
          { input: "bwt('')", expected: "'$'" },
          { input: "bwt('abab')", expected: "'bb$aa'" },
        ] },
      { id: 'ex-counts', prompt: [{ t: 'p', text: 'Write `word_counts(words, text)`: for each word (non-empty, all different), the number of its occurrences in `text`, in $O(L + n)$, even if there are many matches. Count how often each node is the state. Then pass the counts along the failure links, deepest nodes first.' }],
        starterCode: `def word_counts(words, text):
    # your code here
    pass`,
        solution: `def word_counts(words, text):
    nxt, end = [{}], []
    for w in words:
        v = 0
        for c in w:
            if c not in nxt[v]:
                nxt[v][c] = len(nxt)
                nxt.append({})
            v = nxt[v][c]
        end.append(v)
    fail = [0] * len(nxt)

    def step(v, c):
        while v and c not in nxt[v]:
            v = fail[v]
        return nxt[v].get(c, 0)

    order = list(nxt[0].values())
    for u in order:
        for c, v in nxt[u].items():
            fail[v] = step(fail[u], c)
            order.append(v)
    count, v = [0] * len(nxt), 0
    for c in text:
        v = step(v, c)
        count[v] += 1
    for v in reversed(order):               # deepest first
        count[fail[v]] += count[v]          # wherever v ends, fail[v] ends too
    return [count[v] for v in end]`,
        tests: [
          { input: "word_counts(['he', 'she', 'hers', 'x'], 'ushershe')", expected: '[2, 2, 1, 0]' },
          { input: "word_counts(['a', 'aa', 'aaa'], 'aaaa')", expected: '[4, 3, 2]' },
          { input: "word_counts(['b'], '')", expected: '[0]' },
        ] },
    ],
    masteryChallenge: {
      id: 'advanced-strings/cheapest-target', title: 'Build the target at the lowest cost', level: 'interview', patterns: ['string-matching', 'trie', 'dp-1d'],
      statement: [
        { t: 'p', text: 'Given are a string `target`, a list of `words` and the list `costs`. You start with the empty string and may append any word, any number of times; appending `words[i]` costs `costs[i]`. Return the lowest total cost of building exactly `target`, or $−1$ if it is impossible.' },
        { t: 'p', text: 'Let $n = len(target)$ and $L$ the total length of all words. Prove a running time of $O(L + n · √L)$.' },
      ],
      examples: [
        { input: "target = 'abcdef', words = ['abdef', 'abc', 'd', 'def', 'ef'], costs = [100, 1, 1, 10, 5]", output: '7', explanation: '"abc" + "d" + "ef" costs 1 + 1 + 5.' },
        { input: "target = 'aaaa', words = ['z', 'zz', 'zzz'], costs = [1, 10, 100]", output: '-1' },
      ],
      constraints: ['$1 ≤ n ≤ 5 · 10⁴$', '$L ≤ 5 · 10⁴$', '$1 ≤ costs[i] ≤ 10⁴$', 'lowercase letters; words may occur twice with different costs'],
      hints: [
        'Let `best[i]` be the lowest cost of `target[:i]`. Which words can be the last one?',
        'Those that end at position $i$. Which structure gives you exactly these words?',
        'Aho-Corasick with output links. How many **different** words can end at one position? They have different lengths. What is the sum of these lengths at least?',
      ],
      bruteForce: {
        idea: 'The DP with a test of every word at every position.',
        code: `def minimum_cost(target, words, costs):
    INF = float('inf')
    best = [0] + [INF] * len(target)
    for i in range(1, len(target) + 1):
        for w, cost in zip(words, costs):
            if target[:i].endswith(w):
                best[i] = min(best[i], best[i - len(w)] + cost)
    return best[-1] if best[-1] < INF else -1`,
        time: '$O(n · (n + L))$', space: '$O(n)$',
      },
      optimized: {
        idea: 'The same DP; Aho-Corasick supplies the words that end at each position.',
        code: `def minimum_cost(target, words, costs):
    INF = float('inf')
    nxt, cost, depth = [{}], [INF], [0]
    for w, price in zip(words, costs):
        v = 0
        for c in w:
            if c not in nxt[v]:
                nxt[v][c] = len(nxt)
                nxt.append({})
                cost.append(INF)
                depth.append(depth[v] + 1)
            v = nxt[v][c]
        cost[v] = min(cost[v], price)       # equal words: keep the cheapest
    fail, out = [0] * len(nxt), [0] * len(nxt)

    def step(v, c):
        while v and c not in nxt[v]:
            v = fail[v]
        return nxt[v].get(c, 0)

    order = list(nxt[0].values())
    for u in order:
        for c, v in nxt[u].items():
            f = fail[v] = step(fail[u], c)
            out[v] = f if cost[f] < INF else out[f]
            order.append(v)

    best = [0] + [INF] * len(target)
    v = 0
    for i, c in enumerate(target, 1):
        v = step(v, c)
        u = v if cost[v] < INF else out[v]
        while u:                            # all words that end at position i
            best[i] = min(best[i], best[i - depth[u]] + cost[u])
            u = out[u]
    return best[-1] if best[-1] < INF else -1`,
        time: '$O(L + n · √L)$', space: '$O(L + n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**The recurrence.** The last word $w$ of a construction of `target[:i]` ends at position $i$, and what precedes it is a construction of `target[:i - |w|]`. The cost of the last word does not depend on how the beginning was built, so the cheapest beginning is best. Conversely, every such combination is allowed. So `best[i]` is the minimum over all words that end at $i$.' },
        { t: 'p', text: '**The words that end at $i$** are the nodes with a cost on the failure chain of the state, and the output links visit exactly these. Equal words share a node, which keeps the lowest cost.' },
        { t: 'p', text: '**How many can there be?** The nodes on a chain have strictly decreasing depth, so the words found at one position have **different lengths**. If there are $q$ of them, their lengths add up to at least $1 + 2 + … + q = q(q + 1)/2$, and they are all different words from the list, so this is at most $L$. Hence $q < √(2L)$. For $L = 5 · 10⁴$ that is at most 315 steps per position, $1.6 · 10⁷$ in the worst case (the words a, aa, aaa, … in a target of letters a: 3 s in Python).' },
        { t: 'p', text: '**Total.** Trie and links $O(L)$, state changes $O(n)$ amortized, output steps $O(n · √L)$. Without output links the walk along the failure chain could take up to $O(L)$ steps per position. ∎' },
      ],
      tests: [
        { input: "minimum_cost('abcdef', ['abdef', 'abc', 'd', 'def', 'ef'], [100, 1, 1, 10, 5])", expected: '7' },
        { input: "minimum_cost('aaaa', ['z', 'zz', 'zzz'], [1, 10, 100])", expected: '-1' },
        { input: "minimum_cost('aaaa', ['a', 'aa', 'aaa', 'aa'], [3, 5, 6, 4])", expected: '8' },
        { input: "minimum_cost('ab', ['b', 'ab', 'a'], [1, 9, 1])", expected: '2' },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      '**Manacher:** with separators, `p[i]` = radius in $t$ = palindrome length in $s$. Inside the rightmost palindrome copy $min(p[2c − i], r − i)$, then expand. $O(n)$, because successes move $r$.',
      '`s[l:r]` is a palindrome exactly when `p[l + r] >= r - l`. The number of palindromic substrings is the sum of `(p[i] + 1) // 2`.',
      '**Suffix array:** start positions of the sorted suffixes. Doubling sorts pairs (rank of $i$, rank of $i + k$): $O(n log² n)$.',
      '**Search:** the suffixes that begin with a pattern form a range; two binary searches, $O(m log n)$.',
      '**LCP array (Kasai):** in the order of the text the common prefix loses at most 1 per step: $O(n)$. For any two suffixes: the minimum of the range between them.',
      '**Uses:** longest repeated substring = maximum of `lcp`; different substrings = $n(n + 1)/2$ − sum; common substring = neighbours from different texts, joined with a unique separator.',
      '**Aho-Corasick:** a trie with failure links (longest proper suffix that is a node, computed by BFS) and output links (next word on the chain). All matches of all words in $O(L + n + occ)$.',
      '**Choose:** patterns known first → Aho-Corasick; text known first → suffix array; palindromes → Manacher; equality of substrings → hashing; one pattern → KMP or Z.',
    ],
    complexity: [
      { operation: 'Manacher', worst: '$Θ(n)$', space: '$Θ(n)$', why: 'The right end only moves forward.' },
      { operation: 'suffix array (doubling)', worst: '$O(n log² n)$', space: '$Θ(n)$', why: '$log n$ sorts.' },
      { operation: 'LCP array', worst: '$Θ(n)$', space: '$Θ(n)$', why: '$h$ falls by at most 1 per suffix.' },
      { operation: 'pattern search', worst: '$O(m log n)$', why: 'Binary search over the suffixes.' },
      { operation: 'Aho-Corasick', worst: '$O(L + n + occ)$', space: '$O(L)$', why: 'Amortized failure steps; one output step per match.' },
    ],
    templates: [
      { id: 'tpl-manacher', title: 'Manacher', code: `def manacher(s):
    t = '|' + ''.join(c + '|' for c in s)
    n, c, r = len(t), 0, 0
    p = [0] * n
    for i in range(n):
        k = min(p[2 * c - i], r - i) if i < r else 0
        while i - k - 1 >= 0 and i + k + 1 < n and t[i - k - 1] == t[i + k + 1]:
            k += 1
        p[i] = k                            # start in s: (i - k) // 2, length k
        if i + k > r:
            c, r = i, i + k
    return p` },
      { id: 'tpl-sa', title: 'Suffix array and LCP array', code: SA_CODE.trimEnd() },
      { id: 'tpl-aho', title: 'Aho-Corasick', code: `def build(words):
    nxt, word = [{}], [None]
    for w in words:
        v = 0
        for c in w:
            if c not in nxt[v]:
                nxt[v][c] = len(nxt)
                nxt.append({})
                word.append(None)
            v = nxt[v][c]
        word[v] = w
    fail, out = [0] * len(nxt), [0] * len(nxt)
    order = list(nxt[0].values())
    for u in order:
        for c, v in nxt[u].items():
            f = fail[v] = step(nxt, fail, fail[u], c)
            out[v] = f if word[f] else out[f]
            order.append(v)
    return nxt, fail, out, word

def step(nxt, fail, v, c):
    while v and c not in nxt[v]:
        v = fail[v]
    return nxt[v].get(c, 0)` },
    ],
  },

  flashcards: [
    { id: 'fc-manacher', front: 'Manacher: starting value for a centre $i$ inside the rightmost palindrome $(c, r)$?', back: '$min(p[2c − i], r − i)$, then expand directly.' },
    { id: 'fc-palquery', front: 'Is `s[l:r]` a palindrome, given the radii?', back: '`p[l + r] >= r - l`.' },
    { id: 'fc-doubling', front: 'Sorting key in prefix doubling?', back: '(rank of $i$, rank of $i + k$), with $−1$ if $i + k ≥ n$. It orders by $2k$ characters.' },
    { id: 'fc-range', front: 'Why can a suffix array find a pattern by binary search?', back: 'Suffixes with a common prefix stand next to each other. $O(m log n)$.' },
    { id: 'fc-kasai', front: 'Key property of Kasai\'s algorithm?', back: 'If suffix $i$ shares $h$ characters with its predecessor, suffix $i + 1$ shares at least $h − 1$ with its own.' },
    { id: 'fc-distinct', front: 'Number of different substrings?', back: '$n(n + 1)/2$ minus the sum of the LCP array.' },
    { id: 'fc-fail', front: 'What is a failure link in Aho-Corasick?', back: 'A link to the longest proper suffix of the node\'s string that is also a node. Computed level by level.' },
    { id: 'fc-out', front: 'Why output links?', back: 'Several words can end at one position (she, he). They lead directly to the next word on the failure chain, so every step is a match.' },
    { id: 'fc-choose', front: 'Aho-Corasick or suffix array?', back: 'Patterns known first, text arrives: Aho-Corasick. Text known first, patterns arrive: suffix array.' },
  ],
};
