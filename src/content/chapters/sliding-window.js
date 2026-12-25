// Chapter 38 · Sliding Window. Data only (schema v1).
// Chapter 37 taught same-direction pointers with invariants; chapter 36 taught frequency maps that
// drop zero counts. A window is the range between two same-direction pointers, with a condition on
// its contents. This chapter: fixed windows, the longest and shortest templates with the
// monotonicity proofs that make them correct, counting windows (and exactly-k by subtraction), the
// amortized O(n) argument, where windows fail (negatives, window maxima), and the never-shrinking
// window [Advanced].

const W = (values, l, r, extra = {}) => ({ kind: 'array', values, highlight: Array.from({ length: Math.max(0, r - l + 1) }, (_, i) => l + i), pointers: { l, r, ...extra } });

export default {
  schemaVersion: 1,
  id: 'sliding-window',

  // A — objectives
  objectives: [
    'Recognise a sliding-window problem: a **contiguous** subarray or substring, a condition on its contents, and a request for the longest, the shortest, or the number of such ranges.',
    'Maintain a **fixed-size** window\'s sum or letter counts in $O(1)$ per step instead of recomputing it.',
    'Apply the **longest** template (grow right, shrink while invalid) and the **shortest** template (grow right, shrink while valid), and prove each correct from the right **monotonicity** property.',
    'Prove the $O(n)$ running time with the amortized argument: each pointer moves at most $n$ times in total.',
    'Count valid windows with `r − l + 1` per step, and count **exactly** $k$ as $atMost(k) − atMost(k − 1)$.',
    'Explain why windows fail with negative numbers and for window maxima, and what to use instead; understand the never-shrinking window. [Advanced]',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'two-pointers': 'You need same-direction pointers with an invariant, and the habit of justifying each move by showing that the candidates it discards cannot be answers.',
    'hash-map-patterns': 'You need frequency maps updated one item at a time, and the rule that a key whose count drops to 0 must be deleted when `len(counts)` stands for "number of distinct values".',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'A train passes a platform, and you see exactly five carriages through the window at a time. To know how many passengers are in view, you do not recount all five carriages each time the train moves: one carriage leaves on the left, one enters on the right, so you subtract one number and add one. A **sliding window** is that idea for arrays and strings: a contiguous range `a[l..r]` whose summary (a sum, a set of counts) is updated as its ends move, instead of being recomputed.' },
    { t: 'p', text: 'There are $n(n + 1)/2$ contiguous ranges in an array of length $n$, so checking each one is at least $O(n²)$, and $O(n³)$ if each check rescans the range. A window visits them in a disciplined order: the right end moves forward one step at a time, and the left end only ever moves forward too. Each end moves at most $n$ times, so the whole scan is $O(n)$. Why it is allowed to skip most ranges is the interesting part, and it depends on one property of the condition: **monotonicity**.' },
    { t: 'predict', prompt: 'In `"abcabcbb"`, what is the length of the longest substring with no repeated character?', accept: ['3', 'three'], placeholder: 'a number', explain: '**3** (`"abc"`, `"bca"`, `"cab"`). The window grows while its characters are distinct; when a repeat enters, the left end jumps past the earlier copy. Practice problem 3 proves that this never misses the answer.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'what', title: 'What makes a problem a window problem', label: 'essential',
      blocks: [
        { t: 'p', text: 'Three signals together point to a window:' },
        { t: 'list', items: [
          '**Contiguous:** "subarray", "substring", "consecutive", "window of size $k$". Subsequences (which may skip items) are not windows; they are usually [Dynamic Programming](#dp-foundations).',
          '**A condition on the contents** that can be updated when one item enters or leaves: a sum, counts of characters, the number of distinct values, the number of zeros.',
          '**An extreme or a count:** the longest or shortest range satisfying the condition, or how many ranges satisfy it, or the best value over all ranges of a fixed length.',
        ] },
        { t: 'table', head: ['kind', 'size', 'what moves', 'example'], rows: [
          ['fixed', 'exactly $k$', '`r` advances; `l = r − k + 1` follows', 'maximum sum of $k$ consecutive items, anagram positions'],
          ['longest', 'variable', '`r` advances; `l` advances **while the window is invalid**', 'longest substring without repeats, at most $k$ distinct'],
          ['shortest', 'variable', '`r` advances; `l` advances **while the window is valid**', 'shortest subarray with sum ≥ target, minimum window substring'],
          ['counting', 'variable', 'as for longest; add `r − l + 1` per step', 'subarrays with product < $k$, exactly $k$ distinct'],
        ] },
      ],
    },
    {
      id: 'fixed', title: 'Fixed-size windows', label: 'essential',
      blocks: [
        { t: 'p', text: 'For a window of exactly $k$ items, the summary of `a[r − k + 1 .. r]` is obtained from that of the previous window by adding `a[r]` and removing `a[r − k]` (listing 1). Each step is $O(1)$, so all $n − k + 1$ windows cost $O(n)$ instead of $O(nk)$.' },
        { t: 'table', head: ['maximum sum of $k$ consecutive items, $n = 10⁵$', '$k = 10$', '$k = 1000$'], rows: [
          ['`max(sum(a[i:i + k]) for i in …)`, $O(nk)$', '0.09 s', '1.91 s'],
          ['sliding sum (listing 1), $O(n)$', '0.025 s', '0.025 s'],
        ], caption: 'Measured in CPython. The slice-and-sum version runs its inner loop in C, so it looks fine for small $k$, but its cost grows with $k$; the sliding version does not depend on $k$ at all.' },
        { t: 'p', text: '**Counts in a fixed window.** To find every position where a window of `s` is an anagram of `p` (listing 2), keep the letter counts of the current window and compare them with those of `p`. Comparing two 26-slot arrays costs 26 steps per window, which is $O(26n)$, fine. A sharper method keeps one extra number, `matched` = how many of the 26 letters have equal counts in the window and in `p`; each entering or leaving letter changes one count and therefore changes `matched` by at most one, so each step is $O(1)$ and the window is an anagram exactly when `matched == 26`.' },
      ],
    },
    {
      id: 'longest', title: 'The longest valid window', label: 'essential',
      blocks: [
        { t: 'p', text: 'Many window conditions have this property: **if a window is valid, every window inside it is valid too** ("at most $k$ distinct values", "no repeated character", "at most $k$ zeros", "sum ≤ $S$ with non-negative items"). Call such a condition **shrink-safe**. For a shrink-safe condition, the longest valid window is found by this template (listing 3):' },
        { t: 'code', lang: 'python', run: false, code: `l = 0
for r in range(len(a)):
    add a[r] to the window
    while the window a[l..r] is invalid:
        remove a[l] from the window
        l += 1
    best = max(best, r - l + 1)` },
        { t: 'callout', tone: 'proof', title: 'Why the template finds the longest window', blocks: [
          { t: 'p', text: 'For each end $r$, let $mᵣ$ be the **smallest** start such that `a[mᵣ..r]` is valid (if no non-empty window ending at $r$ is valid, $mᵣ = r + 1$, the empty window). **Claim:** after the `while` loop at step $r$, `l` $= mᵣ$. Then `r − l + 1` is the length of the longest valid window ending at $r$, and the maximum over all $r$ is the answer.' },
          { t: 'p', text: '**Step 1, the starts never go backwards: $mᵣ₋₁ ≤ mᵣ$.** If `a[i..r]` is valid, then its sub-window `a[i..r − 1]` is valid (shrink-safe), so $i ≥ mᵣ₋₁$. Applying this to $i = mᵣ$ gives $mᵣ ≥ mᵣ₋₁$. (If $mᵣ = r + 1$ the inequality holds trivially, since $mᵣ₋₁ ≤ r$.)' },
          { t: 'p', text: '**Step 2, induction.** Before step $r$, `l` $= mᵣ₋₁ ≤ mᵣ$ (with $m₋₁ = 0$). The `while` loop moves `l` forward while `a[l..r]` is invalid. Every start below $mᵣ$ is invalid by the definition of $mᵣ$, so the loop does not stop before $mᵣ$; and it stops at $mᵣ$ because `a[mᵣ..r]` is valid. So `l` $= mᵣ$. Skipping the starts below $mᵣ₋₁$ was safe because Step 1 showed none of them can be valid for any later end. ∎' },
        ] },
        { t: 'callout', tone: 'note', title: 'Why it is O(n): an amortized argument', blocks: [
          { t: 'p', text: 'The `while` loop can run many times in one step, so a single step is not $O(1)$. But `l` only increases, never beyond $n$, so the `while` loop body runs at most $n$ times **in total** over the whole scan. With the $n$ steps of `r`, the scan does at most $2n$ add/remove operations: $O(n)$ when each add, remove and validity test is $O(1)$ (as with counts in a hash map). This is the same aggregate argument as in [Amortized Analysis](#amortized-analysis): bound the total, not each step.' },
        ] },
        { t: 'p', text: '**Jumping instead of stepping.** When the invalidity has a known cause, `l` can jump. For "no repeated character", the window becomes invalid only when `a[r]` repeats an item inside it, and the first valid start is one past that earlier copy: store the last index of each item and set `l = max(l, last[a[r]] + 1)` (practice problem 3). The `max` matters: an earlier copy left of `l` is outside the window and must not pull `l` back.' },
      ],
    },
    {
      id: 'shortest', title: 'The shortest valid window', label: 'essential',
      blocks: [
        { t: 'p', text: 'Other conditions have the opposite property: **if a window is valid, every window containing it is valid too** ("sum ≥ target with positive items", "contains every character of `t`", "at least $k$ distinct"). Call such a condition **grow-safe**. For the shortest valid window, shrink **while the window is valid**, recording each valid length before shrinking (listing 4):' },
        { t: 'code', lang: 'python', run: false, code: `l = 0
for r in range(len(a)):
    add a[r] to the window
    while the window a[l..r] is valid:
        best = min(best, r - l + 1)
        remove a[l] from the window
        l += 1` },
        { t: 'callout', tone: 'proof', title: 'Why the template finds the shortest window', blocks: [
          { t: 'p', text: 'For each end $r$, let $Mᵣ$ be the **largest** start with `a[Mᵣ..r]` valid, if there is one. By grow-safety every start $i ≤ Mᵣ$ is valid too, so the shortest valid window ending at $r$ has length $r − Mᵣ + 1$. **The largest start never goes backwards:** for an earlier end $r′ < r$ with a valid window, `a[Mᵣ′..r]` contains the valid `a[Mᵣ′..r′]`, so it is valid and $Mᵣ ≥ Mᵣ′$.' },
          { t: 'p', text: '**What the loop does at step $r$.** Before the step, `l` is $Mᵣ′ + 1$ for the latest earlier end $r′$ that had a valid window (or 0 if none had), so `l` $≤ Mᵣ + 1$. If `l` $≤ Mᵣ$, the loop passes through the valid starts `l, …, Mᵣ`, recording each length, the last being $r − Mᵣ + 1$, and stops at $Mᵣ + 1$, which is invalid by maximality. If `l` $= Mᵣ + 1$, nothing is recorded at this step, but then $Mᵣ = Mᵣ′$ and the window `a[Mᵣ..r′]`, which is shorter, was recorded at step $r′$. Either way, for every end the shortest valid window ending there is recorded or beaten by a recorded one, so the minimum is correct. The amortized argument gives $O(n)$. ∎' },
        ] },
      ],
    },
    {
      id: 'counting', title: 'Counting windows, and exactly k', label: 'essential',
      blocks: [
        { t: 'p', text: '**Counting with a shrink-safe condition.** After the longest template\'s `while` loop at step $r$, the valid windows ending at $r$ are exactly those starting at $mᵣ, mᵣ + 1, …, r$: there are `r − l + 1` of them. Adding that number at every step counts all valid windows in $O(n)$, even though there can be $Θ(n²)$ of them (listing 5 counts subarrays with product less than $k$).' },
        { t: 'p', text: '**Exactly $k$.** "Exactly $k$ distinct values" is neither shrink-safe (a sub-window can have fewer) nor grow-safe (a larger window can have more), so no single window handles it. But "at most $k$" is shrink-safe, and a window has exactly $k$ distinct values iff it has at most $k$ but not at most $k − 1$. The windows with at most $k − 1$ are a subset of those with at most $k$, so:' },
        { t: 'formula', text: 'exactly(k) = atMost(k) − atMost(k − 1)', caption: 'Two linear scans; the same trick counts subarrays with exactly $k$ odd numbers, or with sum exactly $S$ when all items are non-negative.' },
      ],
    },
    {
      id: 'when-not', title: 'When a window does not work', label: 'essential',
      blocks: [
        { t: 'p', text: 'Both templates rely on a monotone condition. A condition on sums is monotone only when every item has the same sign: adding a positive item can only increase the sum. With negative items, removing an item from the left may increase the sum, so neither template\'s skipping is justified.' },
        { t: 'callout', tone: 'counterexample', title: 'Shortest subarray with sum ≥ 5 in [1, −1, 5]', blocks: [
          { t: 'p', text: 'The shortest template reads 1 (sum 1), −1 (sum 0), 5 (sum 5 ≥ 5: record length 3, remove 1, sum 4 < 5, stop). It answers 3. But `[5]` alone has sum 5: the answer is **1**. Removing the 1 made the window invalid, and the template stopped, but removing the −1 as well would have made it valid again (listing 6 runs both). With negatives, use [Prefix Sums](#prefix-sums): a subarray sum is a difference of two prefix sums, and the shortest one with sum ≥ target is found in $O(n)$ with a monotonic deque of prefix sums ([Monotonic Queue](#monotonic-queue)), or in $O(n log n)$ with binary search.' },
        ] },
        { t: 'list', items: [
          '**Exact sums with negatives** ("count subarrays with sum $k$") are prefix sums with a hash map ([Hash Tables](#hash-tables) solved it), not windows.',
          '**The maximum of every window of size $k$** cannot be updated in $O(1)$ by subtracting: when the maximum leaves, the new maximum is unknown. A heap gives $O(n log n)$ ([Heaps](#heaps)); a monotonic deque gives $O(n)$ ([Monotonic Queue](#monotonic-queue)).',
          '**Non-contiguous selections** (subsequences, subsets) are not windows at all.',
        ] },
        { t: 'p', text: '**Real uses:** rate limiters (requests in the last 60 seconds), moving averages in monitoring and finance, TCP\'s sliding window of unacknowledged packets, rolling checksums in `rsync` and in [Rabin-Karp](#string-hashing) string matching, and streaming analytics over time windows.' },
      ],
    },
    {
      id: 'never-shrink', title: 'The never-shrinking window', label: 'advanced',
      blocks: [
        { t: 'p', text: 'When only the **length** of the longest valid window is wanted, the window does not have to shrink to validity: it is enough that it never gets shorter. Replace the `while` with an `if`: when the window is invalid, move `l` forward by one, so the length stays the same as before the step. The window then slides at its current length until a valid window one longer appears, and the final length is the answer.' },
        { t: 'p', text: 'This matters for **longest repeating character replacement** (practice problem 6): a window can be turned into one repeated letter with at most $k$ changes iff `length − (count of its most frequent letter) ≤ k`. Keeping the exact maximum count as the window shrinks needs a scan of the 26 counts. The never-shrinking version keeps `maxf`, the largest count ever seen, and **never decreases it**, even when it is stale. That looks wrong, but it is not: the window only grows when a count reaches a new maximum, and the proof in practice problem 6 shows the reported length is exactly the answer. It is a good example of an invariant that is weaker than "the window is valid" and still strong enough.' },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { viz: 'sliding-window', caption: 'The three window kinds, step by step. Before each step, predict which pointer moves next. In *Longest valid*, try the many-shrinks example: one step of `r` can move `l` several times, yet the total number of pointer moves never exceeds $2n$. In *Shortest valid*, the negatives example shows the template returning a wrong answer.' },
    { diagram: W([2, 1, 5, 1, 3, 2], 1, 3), caption: 'A fixed window of size 3 over `[2, 1, 5, 1, 3, 2]`, at `l = 1`, `r = 3`: `[1, 5, 1]`, sum 7. At the next step `a[1] = 1` leaves and `a[4] = 3` enters: $7 − 1 + 3 = 9$, the maximum.' },
    { diagram: W(['e', 'c', 'e', 'b', 'a'], 0, 2), caption: 'Longest window with at most 2 distinct characters in `"eceba"`: `"ece"` (`l = 0`, `r = 2`). When `b` enters, the window has 3 distinct characters and `l` moves until one of them is gone (to `l = 2`, window `"eb"`).' },
    { diagram: W([2, 3, 1, 2, 4, 3], 4, 5), caption: 'Shortest subarray with sum ≥ 7 in `[2, 3, 1, 2, 4, 3]`: the window shrinks while it is still valid, ending with `[4, 3]` (length 2).' },
  ],

  // F — code
  code: [
    {
      id: 'fixed-sum', title: 'Maximum sum of k consecutive items',
      code: `def max_window_sum(a, k):
    """Largest sum of a[i..i + k - 1]; requires 1 <= k <= len(a)."""
    window = sum(a[:k])                # the first window
    best = window
    for r in range(k, len(a)):
        window += a[r] - a[r - k]      # a[r] enters, a[r - k] leaves
        best = max(best, window)
    return best

print(max_window_sum([2, 1, 5, 1, 3, 2], 3))   # 9
print(max_window_sum([-3, -1, -2], 2))         # -3`,
      walkthrough: [
        { lines: [3, 4], text: 'Compute the first window directly ($O(k)$). Initialising `best` from it, not from 0, keeps all-negative inputs correct.' },
        { lines: [5, 7], text: 'The window ending at `r` is `a[r − k + 1 .. r]`. It differs from the previous one by one item at each end: $O(1)$ per step, $O(n)$ in total.' },
      ],
      tests: [
        { input: 'max_window_sum([5], 1)', expected: '5' },
        { input: 'max_window_sum([1, 2, 3, 4], 4)', expected: '10' },
        { input: 'max_window_sum([4, -1, -1, 4], 2)', expected: '3' },
      ],
    },
    {
      id: 'anagram-windows', title: 'All anagram positions with an O(1) match counter',
      code: `def find_anagrams(s, p):
    """Start indices i such that s[i:i + len(p)] is an anagram of p (lowercase)."""
    k = len(p)
    if k > len(s):
        return []
    need, have = [0] * 26, [0] * 26
    for ch in p:
        need[ord(ch) - 97] += 1
    matched = 26                       # letters whose counts agree (all 0 now)
    for i in range(26):
        if need[i] != 0:
            matched -= 1

    def change(i, delta):
        nonlocal matched
        if have[i] == need[i]:
            matched -= 1               # was equal, is about to differ
        have[i] += delta
        if have[i] == need[i]:
            matched += 1               # now equal

    out = []
    for r, ch in enumerate(s):
        change(ord(ch) - 97, +1)       # s[r] enters
        if r >= k:
            change(ord(s[r - k]) - 97, -1)   # s[r - k] leaves
        if r >= k - 1 and matched == 26:
            out.append(r - k + 1)
    return out

print(find_anagrams('cbaebabacd', 'abc'))   # [0, 6]
print(find_anagrams('abab', 'ab'))          # [0, 1, 2]`,
      walkthrough: [
        { lines: [6, 12], text: '`need` holds the counts of `p`; `matched` counts the letters whose window count equals their `need`. With an empty window, exactly the letters not in `p` match.' },
        { lines: [14, 20], text: 'Changing one count can only break or create one match. Test before and after the change: an equal count that changes stops matching; a count that becomes equal starts matching.' },
        { lines: [23, 28], text: 'Each step adds one letter and, once the window has $k$ letters, removes one, so the window is always `s[r − k + 1 .. r]`. All 26 counts agree exactly when it is an anagram. $O(1)$ per step, $O(n + m)$ in total.' },
      ],
      tests: [
        { input: "find_anagrams('a', 'ab')", expected: '[]' },
        { input: "find_anagrams('aaaa', 'aa')", expected: '[0, 1, 2]' },
        { input: "find_anagrams('abc', 'd')", expected: '[]' },
        { input: "find_anagrams('baa', 'aa')", expected: '[1]' },
      ],
    },
    {
      id: 'at-most-k', title: 'Longest window with at most k distinct values',
      code: `from collections import Counter

def longest_at_most_k(a, k):
    counts = Counter()
    l = best = 0
    for r, x in enumerate(a):
        counts[x] += 1                 # a[r] enters
        while len(counts) > k:         # invalid: shrink until valid again
            counts[a[l]] -= 1
            if counts[a[l]] == 0:
                del counts[a[l]]       # keep len(counts) == distinct values
            l += 1
        best = max(best, r - l + 1)    # longest valid window ending at r
    return best

print(longest_at_most_k('eceba', 2))           # 3 ("ece")
print(longest_at_most_k([1, 2, 1, 2, 3], 2))   # 4`,
      walkthrough: [
        { lines: [7, 7], text: 'Add the new item. The condition "at most $k$ distinct" is shrink-safe: removing items never adds a distinct value.' },
        { lines: [8, 12], text: 'Shrink while invalid. Deleting zero counts keeps `len(counts)` equal to the number of distinct values in the window; without it, `len` would never decrease.' },
        { lines: [13, 13], text: 'After the loop, `l` is the smallest valid start for this `r` (section D proof), so `r − l + 1` is the longest valid window ending here. `l` only increases: $O(n)$ in total.' },
      ],
      tests: [
        { input: 'longest_at_most_k([], 2)', expected: '0' },
        { input: "longest_at_most_k('aa', 0)", expected: '0' },
        { input: "longest_at_most_k('ccaabbb', 2)", expected: '5' },
        { input: "longest_at_most_k('abc', 5)", expected: '3' },
      ],
    },
    {
      id: 'shortest-sum', title: 'Shortest subarray with sum at least target (positive items)',
      code: `def min_len_at_least(a, target):
    """Length of the shortest subarray with sum >= target, or 0. Items must be > 0."""
    l = window = 0
    best = float('inf')
    for r, x in enumerate(a):
        window += x
        while window >= target:        # valid: record, then try a shorter one
            best = min(best, r - l + 1)
            window -= a[l]
            l += 1
    return 0 if best == float('inf') else best

print(min_len_at_least([2, 3, 1, 2, 4, 3], 7))   # 2: [4, 3]
print(min_len_at_least([1, 1, 1], 5))            # 0`,
      walkthrough: [
        { lines: [6, 6], text: 'With positive items, a longer window has a larger sum: "sum ≥ target" is grow-safe.' },
        { lines: [7, 10], text: 'Record before removing, then shrink. The loop stops one past the largest valid start for this `r`, having recorded the shortest valid window ending at `r`.' },
        { lines: [11, 11], text: '`inf` means no window was ever valid. $O(n)$: `l` and `r` each advance at most $n$ times.' },
      ],
      tests: [
        { input: 'min_len_at_least([1, 4, 4], 4)', expected: '1' },
        { input: 'min_len_at_least([], 1)', expected: '0' },
        { input: 'min_len_at_least([1, 2, 3, 4, 5], 15)', expected: '5' },
        { input: 'min_len_at_least([5, 1, 3, 5, 10, 7, 4, 9, 2, 8], 15)', expected: '2' },
      ],
    },
    {
      id: 'product-less', title: 'Count subarrays with product less than k',
      code: `def count_product_less(a, k):
    """Number of contiguous subarrays with product < k. Items are positive integers."""
    if k <= 1:
        return 0                       # every product is >= 1
    l, prod, count = 0, 1, 0
    for r, x in enumerate(a):
        prod *= x
        while prod >= k:               # shrink-safe: sub-windows have smaller products
            prod //= a[l]
            l += 1
        count += r - l + 1             # a[l..r], a[l+1..r], ..., a[r..r]
    return count

print(count_product_less([10, 5, 2, 6], 100))   # 8`,
      walkthrough: [
        { lines: [3, 4], text: 'With $k ≤ 1$ no product of positive integers qualifies, and the `while` loop would run `l` past `r`.' },
        { lines: [8, 10], text: 'Integer division undoes the multiplication exactly. With $k > 1$, a single item that is $≥ k$ empties the window (`l = r + 1`, `prod = 1`), which is correct: no window ends there.' },
        { lines: [11, 11], text: 'Every start from `l` to `r` gives a valid window ending at `r`: `r − l + 1` of them. Summing gives all valid subarrays without listing them.' },
      ],
      tests: [
        { input: 'count_product_less([1, 2, 3], 0)', expected: '0' },
        { input: 'count_product_less([1, 1, 1], 2)', expected: '6' },
        { input: 'count_product_less([100], 100)', expected: '0' },
        { input: 'count_product_less([2, 5, 3, 10], 30)', expected: '6' },
      ],
    },
    {
      id: 'negatives', title: 'Why negatives break the shortest template',
      code: `def window_answer(a, target):
    l = window = 0
    best = float('inf')
    for r, x in enumerate(a):
        window += x
        while l <= r and window >= target:
            best = min(best, r - l + 1)
            window -= a[l]
            l += 1
    return best

def true_answer(a, target):
    n = len(a)
    return min((j - i + 1 for i in range(n) for j in range(i, n)
                if sum(a[i:j + 1]) >= target), default=float('inf'))

print(window_answer([1, -1, 5], 5), true_answer([1, -1, 5], 5))   # 3 1`,
      walkthrough: [
        { lines: [1, 10], text: 'The shortest template from listing 4 (with a guard so `l` cannot pass `r`).' },
        { lines: [12, 15], text: 'Brute force over all $O(n²)$ subarrays.' },
        { lines: [17, 17], text: 'After recording length 3 and removing the 1, the sum is 4: invalid, so the template stops. Removing the −1 too would give `[5]`, valid with length 1. The condition is not grow-safe when items can be negative.' },
      ],
      tests: [
        { input: 'window_answer([2, 3, 1, 2, 4, 3], 7) == true_answer([2, 3, 1, 2, 4, 3], 7)', expected: 'True' },
        { input: 'window_answer([5, -10, 6], 6), true_answer([5, -10, 6], 6)', expected: '(inf, 1)' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'fixed window of size $k$, $O(1)$ summary update', worst: '$O(n)$', space: '$O(1)$ (sum) or $O(σ)$ (counts)', why: 'One add and one remove per step; versus $O(nk)$ for recomputing each window.' },
      { operation: 'longest / shortest / counting template', best: '$O(n)$', average: '$O(n)$', worst: '$O(n)$', space: '$O(d)$ for $d$ distinct values in the window', why: 'Amortized: `l` and `r` each increase at most $n$ times, so at most $2n$ add/remove operations, each $O(1)$ expected with a hash map.' },
      { operation: 'exactly $k$ by subtraction', worst: '$O(n)$', space: '$O(d)$', why: 'Two counting scans.' },
      { operation: 'brute force over all windows', worst: '$O(n²)$ with incremental updates, $O(n³)$ recomputing', space: '$O(d)$', why: '$n(n + 1)/2$ windows.' },
      { operation: 'shortest sum ≥ target **with negatives**', worst: '$O(n)$ with prefix sums and a monotonic deque', space: '$O(n)$', why: 'The window templates are wrong here; see section D.' },
    ],
    notes: [
      { t: 'p', text: '**Theory against practice.** The $O(n)$ bound counts window operations; their cost depends on the summary. A running sum is a few nanoseconds per step; a `Counter` with deletions is a few hash operations. Measured: the at-most-$k$-distinct counting scan over $10⁶$ integers took 1.1 s in CPython, and the longest-without-repeats window over 20,000 items took 0.007 s against 0.217 s for the brute force that restarts at every position.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'A fixed window, step by step', level: 'beginner',
      problem: [{ t: 'p', text: 'Run listing 1 on `[2, 1, 5, 1, 3, 2]` with $k = 3$.' }],
      steps: [
        { text: 'First window `[2, 1, 5]`: sum 8, best 8.', state: W([2, 1, 5, 1, 3, 2], 0, 2) },
        { text: '`r = 3`: 1 enters, 2 leaves: $8 + 1 − 2 = 7$.', state: W([2, 1, 5, 1, 3, 2], 1, 3) },
        { text: '`r = 4`: 3 enters, 1 leaves: $7 + 3 − 1 = 9$, best 9.', state: W([2, 1, 5, 1, 3, 2], 2, 4) },
        { text: '`r = 5`: 2 enters, 5 leaves: $9 + 2 − 5 = 6$. Answer **9**: four windows, each updated in two arithmetic operations.', state: W([2, 1, 5, 1, 3, 2], 3, 5) },
      ],
      takeaway: 'A fixed window costs one add and one remove per step, whatever $k$ is.',
    },
    {
      title: 'Longest window with at most 2 distinct characters', level: 'easy',
      problem: [{ t: 'p', text: 'Run listing 3 on `"eceba"` with $k = 2$ and show `l` after every step.' }],
      steps: [
        { text: '`r = 0, 1, 2` (`e`, `c`, `e`): counts `{e: 2, c: 1}`, 2 distinct, valid. `l = 0`, best 3.', state: W(['e', 'c', 'e', 'b', 'a'], 0, 2) },
        { text: '`r = 3` (`b`): 3 distinct. Remove `e` (count 1), `l = 1`: still 3. Remove `c` (count 0, deleted), `l = 2`: `{e: 1, b: 1}`, valid. Length 2.', state: W(['e', 'c', 'e', 'b', 'a'], 2, 3) },
        { text: '`r = 4` (`a`): 3 distinct. Remove `e` (deleted), `l = 3`: `{b: 1, a: 1}`, valid. Length 2. Answer **3**.', state: W(['e', 'c', 'e', 'b', 'a'], 3, 4) },
        { text: '**What was skipped:** no window starting at 0 or 1 was examined for `r ≥ 3`. Each of them contains `c`, `e` and `b`, so each is invalid, and Step 1 of the proof says exactly this: a start that is invalid for one end stays invalid for every later end.' },
      ],
      takeaway: 'The left end only moves forward; the starts it passes are invalid for every later end as well.',
    },
    {
      title: 'Shortest subarray with sum at least 7', level: 'medium',
      problem: [{ t: 'p', text: 'Run listing 4 on `[2, 3, 1, 2, 4, 3]` with target 7.' }],
      steps: [
        { text: '`r = 0 … 2`: sums 2, 5, 6, all below 7. `r = 3`: sum 8 ≥ 7: record 4 (`[2, 3, 1, 2]`), remove 2: sum 6, `l = 1`, stop.', state: W([2, 3, 1, 2, 4, 3], 0, 3) },
        { text: '`r = 4`: sum 10: record 4 (`[3, 1, 2, 4]`), remove 3: 7 ≥ 7: record 3 (`[1, 2, 4]`), remove 1: 6, `l = 3`, stop.', state: W([2, 3, 1, 2, 4, 3], 2, 4) },
        { text: '`r = 5`: sum 9: record 3 (`[2, 4, 3]`), remove 2: 7: record **2** (`[4, 3]`), remove 4: 3, `l = 5`, stop.', state: W([2, 3, 1, 2, 4, 3], 4, 5) },
        { text: 'Answer **2**. `l` advanced 5 times and `r` 6 times: 11 moves for 21 possible subarrays, and the gap grows with $n$.' },
      ],
      takeaway: 'For a grow-safe condition, shrink while valid and record before each shrink.',
    },
    {
      title: 'Exactly k distinct by subtraction', level: 'hard',
      problem: [{ t: 'p', text: 'Count subarrays of `[1, 2, 1, 2, 3]` with exactly 2 distinct values.' }],
      steps: [
        { text: '**At most 2**, adding `r − l + 1` per step: `r = 0…3` keep `l = 0` (values 1 and 2 only): 1 + 2 + 3 + 4. At `r = 4` (value 3), `l` moves to 3 (window `[2, 3]`): + 2. Total **12**.' },
        { text: '**At most 1**: every window is a single run of equal values; here no two neighbours are equal, so `l = r` each time: 1 + 1 + 1 + 1 + 1 = **5**.' },
        { text: '**Exactly 2** = 12 − 5 = **7**: `[1, 2]`, `[2, 1]`, `[1, 2]`, `[2, 3]`, `[1, 2, 1]`, `[2, 1, 2]`, `[1, 2, 1, 2]`. Checking by hand confirms 7.' },
        { text: '**Why not one window?** A window that is "exactly 2" can lose a value when shrunk (`[1, 2]` → `[2]`) and gain one when grown, so neither template\'s skipping argument applies.' },
      ],
      takeaway: 'When a condition is not monotone, express it as the difference of two monotone ones.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Shrinking with if instead of while', blocks: [
      { t: 'p', text: 'In the longest and shortest templates, one removal may not restore (or break) validity: `"abcc"` with "no repeats" needs `l` to move from 0 to 3. An `if` leaves an invalid window and reports a wrong length. (The never-shrinking window uses `if` on purpose, and needs its own proof.)' },
    ] },
    { kind: 'mistake', title: 'Leaving zero counts in the map', blocks: [
      { t: 'p', text: 'After `counts[x] -= 1` reaches 0, `x` is still a key, so `len(counts)` overstates the number of distinct values and the "at most $k$ distinct" loop never stops shrinking correctly. Delete the key at 0, or keep a separate `distinct` counter.' },
    ] },
    { kind: 'mistake', title: 'Letting the left end move backwards', blocks: [
      { t: 'p', text: 'In the last-index version of "no repeated character", `l = last[x] + 1` without `max(l, …)` moves `l` back when the earlier copy of `x` is already left of the window. `"abba"`: at the final `a`, `last[a] = 0`, and `l` would drop from 2 to 1, giving the invalid window `"bba"`.' },
    ] },
    { kind: 'misconception', title: '"Any subarray-sum problem is a window problem"', blocks: [
      { t: 'p', text: 'Only when the condition is monotone, which for sums means non-negative (or non-positive) items. `[1, −1, 5]` with target 5 makes the shortest template answer 3 instead of 1. Exact sums and sums with negatives belong to prefix sums.' },
    ] },
    { kind: 'edge-case', title: 'Windows larger than the input, k = 0, empty windows', blocks: [
      { t: 'list', items: [
        'Fixed window with $k > n$: no window exists; return an empty result before computing `sum(a[:k])`.',
        '"At most 0 distinct": only the empty window is valid; the template correctly reports 0 because `l` overtakes `r`.',
        'Product less than $k ≤ 1$: return 0 before the loop, or `l` runs past `r` with `prod` divided by items not in the window.',
        'Initialise maxima from the first window, not from 0, when all values may be negative.',
      ] },
    ] },
    { kind: 'interview-pitfall', title: 'Not stating which property makes the window valid', blocks: [
      { t: 'p', text: 'Say it out loud: "the condition is shrink-safe, so the left end never needs to move back, and each pointer moves at most $n$ times: $O(n)$." Interviewers probe exactly this, often by adding negative numbers to the input and asking whether the solution still works.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'sliding-window', note: 'The chapter\'s pattern. Signals: contiguous subarray or substring; "longest", "shortest", "at most $k$", "at least", "number of subarrays"; a condition that is monotone under shrinking or growing.' },
    { pattern: 'hash-counting', note: 'The window\'s contents are usually a frequency map with zero counts deleted, or a 26-slot array with a match counter ([Hash Map Patterns](#hash-map-patterns)).' },
    { pattern: 'two-pointers', note: 'A window is a same-direction pair of pointers whose condition is about everything between them ([Two Pointers](#two-pointers)).' },
    { pattern: 'prefix-sum', note: 'The fallback when the condition is not monotone: sums with negatives, exact sums ([Prefix Sums](#prefix-sums)).' },
    { pattern: 'monotonic-queue', note: 'Window maximum or minimum in $O(n)$, and shortest subarray with sum ≥ target when items can be negative ([Monotonic Queue](#monotonic-queue)).' },
  ],

  // K — problems
  problems: [
    {
      id: 'sliding-window/max-average', title: 'Maximum average of k consecutive items', level: 'beginner', patterns: ['sliding-window'],
      statement: [{ t: 'p', text: 'Given integers `nums` and $k$ ($1 ≤ k ≤ n$), return the maximum average of any $k$ consecutive items.' }],
      examples: [
        { input: 'nums = [1, 12, -5, -6, 50, 3], k = 4', output: '12.75', explanation: '$(12 − 5 − 6 + 50) / 4$.' },
        { input: 'nums = [5], k = 1', output: '5.0' },
      ],
      constraints: ['$1 ≤ k ≤ n ≤ 10⁵$', '$−10⁴ ≤ nums[i] ≤ 10⁴$'],
      hints: [
        'The largest average is the largest sum divided by $k$.',
        'Recomputing every window\'s sum costs $O(nk)$.',
        'Slide: add the item entering, subtract the item leaving.',
      ],
      bruteForce: {
        idea: 'Sum every window from scratch.',
        code: `def find_max_average(nums, k):
    return max(sum(nums[i:i + k]) for i in range(len(nums) - k + 1)) / k`,
        time: '$O(nk)$', space: '$O(k)$ for the slice',
      },
      optimized: {
        idea: 'Sliding sum; divide once at the end.',
        code: `def find_max_average(nums, k):
    window = sum(nums[:k])
    best = window
    for r in range(k, len(nums)):
        window += nums[r] - nums[r - k]
        best = max(best, window)
    return best / k`,
        time: '$O(n)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: 'All windows have the same length $k$, so the one with the largest sum has the largest average, and dividing once at the end avoids rounding in the loop. The window ending at `r` is `nums[r − k + 1 .. r]`; its sum equals the previous window\'s sum plus `nums[r]` minus `nums[r − k]`, so after each update `window` is the exact sum of the current window. Every one of the $n − k + 1$ windows is visited once.' },
      ],
      tests: [
        { input: 'find_max_average([1, 12, -5, -6, 50, 3], 4)', expected: '12.75' },
        { input: 'find_max_average([5], 1)', expected: '5.0' },
        { input: 'find_max_average([-1, -2, -3], 2)', expected: '-1.5' },
        { input: 'find_max_average([0, 4, 0, 3, 2], 1)', expected: '4.0' },
      ],
    },
    {
      id: 'sliding-window/max-vowels', title: 'Most vowels in a substring of length k', level: 'easy', patterns: ['sliding-window'],
      statement: [{ t: 'p', text: 'Given a lowercase string `s` and $k$, return the largest number of vowels (`a e i o u`) in any substring of length $k$.' }],
      examples: [
        { input: 's = "abciiidef", k = 3', output: '3', explanation: '`"iii"`.' },
        { input: 's = "leetcode", k = 3', output: '2' },
      ],
      constraints: ['$1 ≤ k ≤ n ≤ 10⁵$'],
      hints: [
        'The summary of a window is just one number: its vowel count.',
        'When the window slides, only the entering and leaving characters can change the count.',
        'Stop early if the count reaches $k$.',
      ],
      bruteForce: {
        idea: 'Count vowels in every window.',
        code: `def max_vowels(s, k):
    vowels = set('aeiou')
    return max(sum(ch in vowels for ch in s[i:i + k]) for i in range(len(s) - k + 1))`,
        time: '$O(nk)$', space: '$O(k)$',
      },
      optimized: {
        idea: 'Fixed window with a running vowel count.',
        code: `def max_vowels(s, k):
    vowels = set('aeiou')
    count = sum(ch in vowels for ch in s[:k])
    best = count
    for r in range(k, len(s)):
        count += (s[r] in vowels) - (s[r - k] in vowels)
        best = max(best, count)
        if best == k:
            break                      # cannot do better than all k
    return best`,
        time: '$O(n)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: '`count` is always the number of vowels in `s[r − k + 1 .. r]`: true for the first window, and each step adds 1 if the entering character is a vowel and subtracts 1 if the leaving one is (booleans are 0 or 1 in Python). Every window of length $k$ is visited, so `best` is the maximum; the early exit is safe because no window can have more than $k$ vowels.' },
      ],
      tests: [
        { input: "max_vowels('abciiidef', 3)", expected: '3' },
        { input: "max_vowels('aeiou', 2)", expected: '2' },
        { input: "max_vowels('leetcode', 3)", expected: '2' },
        { input: "max_vowels('rhythms', 4)", expected: '0' },
      ],
    },
    {
      id: 'sliding-window/longest-no-repeat', title: 'Longest substring without repeating characters', level: 'medium', patterns: ['sliding-window', 'hash-counting'],
      statement: [{ t: 'p', text: 'Given a string `s`, return the length of the longest substring in which no character occurs twice.' }],
      examples: [
        { input: 's = "abcabcbb"', output: '3' },
        { input: 's = "bbbbb"', output: '1' },
        { input: 's = "pwwkew"', output: '3', explanation: '`"wke"`. `"pwke"` is a subsequence, not a substring.' },
      ],
      constraints: ['$0 ≤ n ≤ 5 × 10⁴$', 'any characters'],
      hints: [
        '"No repeats" is shrink-safe: any part of a repeat-free substring is repeat-free.',
        'When `s[r]` is already inside the window, where must the window start for it to be valid again?',
        'Store the last index of each character, and never let `l` move backwards.',
      ],
      bruteForce: {
        idea: 'From every start, extend until a repeat.',
        code: `def length_of_longest(s):
    best = 0
    for i in range(len(s)):
        seen = set()
        for j in range(i, len(s)):
            if s[j] in seen:
                break
            seen.add(s[j])
        best = max(best, len(seen))
    return best`,
        time: '$O(n · min(n, σ))$', space: '$O(σ)$',
      },
      optimized: {
        idea: 'Window with a last-index map; jump `l` past the earlier copy.',
        code: `def length_of_longest(s):
    last = {}
    l = best = 0
    for r, ch in enumerate(s):
        if ch in last and last[ch] >= l:
            l = last[ch] + 1           # first start without two copies of ch
        last[ch] = r
        best = max(best, r - l + 1)
    return best`,
        time: '$O(n)$', space: '$O(σ)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Invariant:** after step $r$, `s[l..r]` has no repeats and `l` is the smallest such start (the $mᵣ$ of section D). Assume it after step $r − 1$. The window `s[l..r]` can only contain a repeat involving `s[r]`, because `s[l..r − 1]` has none. If the previous copy of `s[r]` is at index $p ≥ l$, any start $≤ p$ contains both copies, and the start $p + 1$ gives `s[p + 1..r]`, part of the repeat-free `s[l..r − 1]` plus a single copy of `s[r]`: so the smallest valid start is $p + 1$. If $p < l$ (or there is no copy), `s[l..r]` is already repeat-free and starts below `l` are invalid by the induction hypothesis (they were invalid for $r − 1$, and adding `s[r]` cannot fix them). The `last[ch] >= l` test is exactly this case split; dropping it would move `l` backwards on inputs like `"abba"`.' },
      ],
      tests: [
        { input: "length_of_longest('abcabcbb')", expected: '3' },
        { input: "length_of_longest('bbbbb')", expected: '1' },
        { input: "length_of_longest('pwwkew')", expected: '3' },
        { input: "length_of_longest('')", expected: '0' },
        { input: "length_of_longest('abba')", expected: '2' },
        { input: "length_of_longest('dvdf')", expected: '3' },
      ],
    },
    {
      id: 'sliding-window/max-ones-k-flips', title: 'Longest run of ones with at most k flips', level: 'medium', patterns: ['sliding-window'],
      statement: [{ t: 'p', text: 'Given a binary list `nums` and $k ≥ 0$, return the length of the longest contiguous subarray that contains only 1s after flipping at most $k$ zeros to 1.' }],
      examples: [
        { input: 'nums = [1, 1, 1, 0, 0, 0, 1, 1, 1, 1, 0], k = 2', output: '6' },
        { input: 'nums = [0, 0, 1, 1, 0, 0, 1, 1, 1, 0, 1, 1, 0, 0, 0, 1, 1, 1, 1], k = 3', output: '10' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁵$', '$0 ≤ k ≤ n$'],
      hints: [
        'Rephrase: the longest window containing at most $k$ zeros.',
        'Is "at most $k$ zeros" shrink-safe?',
        'Keep a count of zeros in the window; shrink while it exceeds $k$.',
      ],
      bruteForce: {
        idea: 'Every start, extend while the zero count allows.',
        code: `def longest_ones(nums, k):
    best = 0
    for i in range(len(nums)):
        zeros = 0
        for j in range(i, len(nums)):
            zeros += nums[j] == 0
            if zeros > k:
                break
            best = max(best, j - i + 1)
    return best`,
        time: '$O(n²)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'Longest template with a zero counter.',
        code: `def longest_ones(nums, k):
    l = zeros = best = 0
    for r, x in enumerate(nums):
        zeros += x == 0
        while zeros > k:
            zeros -= nums[l] == 0
            l += 1
        best = max(best, r - l + 1)
    return best`,
        time: '$O(n)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: 'A subarray can be made all 1s with at most $k$ flips iff it contains at most $k$ zeros. That condition is shrink-safe (a sub-window has no more zeros), so the longest template applies: after the `while` loop, `l` is the smallest start with at most $k$ zeros in `nums[l..r]` (section D proof), and `r − l + 1` is the longest valid window ending at $r$. `zeros` is kept equal to the number of zeros in the window by adding the entering item\'s test and subtracting the leaving item\'s.' },
      ],
      tests: [
        { input: 'longest_ones([1, 1, 1, 0, 0, 0, 1, 1, 1, 1, 0], 2)', expected: '6' },
        { input: 'longest_ones([0, 0, 1, 1, 0, 0, 1, 1, 1, 0, 1, 1, 0, 0, 0, 1, 1, 1, 1], 3)', expected: '10' },
        { input: 'longest_ones([0, 0, 0], 0)', expected: '0' },
        { input: 'longest_ones([0, 0, 0], 5)', expected: '3' },
      ],
    },
    {
      id: 'sliding-window/exactly-k-distinct', title: 'Subarrays with exactly k distinct values', level: 'hard', patterns: ['sliding-window', 'hash-counting'],
      statement: [{ t: 'p', text: 'Given integers `nums` and $k ≥ 1$, return the number of contiguous subarrays with exactly $k$ distinct values.' }],
      examples: [
        { input: 'nums = [1, 2, 1, 2, 3], k = 2', output: '7' },
        { input: 'nums = [1, 2, 1, 3, 4], k = 3', output: '3', explanation: '`[1, 2, 1, 3]`, `[2, 1, 3]`, `[1, 3, 4]`.' },
      ],
      constraints: ['$1 ≤ n ≤ 2 × 10⁴$', '$1 ≤ nums[i], k ≤ n$'],
      hints: [
        'Counting subarrays with **at most** $k$ distinct values is a shrink-safe window: add `r − l + 1` per step.',
        '"Exactly $k$" is not monotone. How do "at most $k$" and "at most $k − 1$" relate to it?',
        'Return `at_most(k) − at_most(k − 1)`.',
      ],
      bruteForce: {
        idea: 'Every start, extend with a set, count windows with exactly $k$ values.',
        code: `def subarrays_with_k_distinct(nums, k):
    count = 0
    for i in range(len(nums)):
        seen = set()
        for j in range(i, len(nums)):
            seen.add(nums[j])
            if len(seen) > k:
                break
            if len(seen) == k:
                count += 1
    return count`,
        time: '$O(n²)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Two counting windows: at most $k$ minus at most $k − 1$.',
        code: `from collections import Counter

def subarrays_with_k_distinct(nums, k):
    def at_most(m):
        counts = Counter()
        l = total = 0
        for r, x in enumerate(nums):
            counts[x] += 1
            while len(counts) > m:
                counts[nums[l]] -= 1
                if counts[nums[l]] == 0:
                    del counts[nums[l]]
                l += 1
            total += r - l + 1         # windows ending at r with <= m values
        return total
    return at_most(k) - at_most(k - 1)`,
        time: '$O(n)$', space: '$O(k)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Counting at most $m$.** "At most $m$ distinct" is shrink-safe, so after the `while` loop `l` is the smallest start with at most $m$ distinct values in `nums[l..r]`, and by shrink-safety every start in `l..r` is valid too while every start below `l` is not. So exactly `r − l + 1` valid windows end at `r`, and the sum counts every valid window once (by its end). **Subtraction.** Every window with at most $k − 1$ distinct values also has at most $k$; the windows counted by `at_most(k)` but not by `at_most(k − 1)` are exactly those with $k$ distinct values. With $k − 1 = 0$, `at_most(0)` is 0 because only the empty window qualifies, which is not counted (`l` passes `r`).' },
      ],
      tests: [
        { input: 'subarrays_with_k_distinct([1, 2, 1, 2, 3], 2)', expected: '7' },
        { input: 'subarrays_with_k_distinct([1, 2, 1, 3, 4], 3)', expected: '3' },
        { input: 'subarrays_with_k_distinct([1, 1, 1], 1)', expected: '6' },
        { input: 'subarrays_with_k_distinct([1, 2], 3)', expected: '0' },
      ],
    },
    {
      id: 'sliding-window/char-replacement', title: 'Longest repeating character replacement', level: 'interview', patterns: ['sliding-window', 'hash-counting'],
      statement: [{ t: 'p', text: 'Given an uppercase string `s` and $k ≥ 0$, you may change at most $k$ characters to any other uppercase letter. Return the length of the longest substring that can be made of one repeated letter.' }],
      examples: [
        { input: 's = "ABAB", k = 2', output: '4' },
        { input: 's = "AABABBA", k = 1', output: '4', explanation: '`"BABB"` (indices 2–5): change the `A` to get `"BBBB"`. `"AABA"` (indices 0–3) works too.' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁵$', '$0 ≤ k ≤ n$', 'uppercase letters'],
      hints: [
        'A window can be fixed with at most $k$ changes iff `length − (count of its most frequent letter) ≤ k`.',
        'Is that condition shrink-safe? (Removing one character lowers the length by 1 and the maximum count by at most 1.)',
        'For an $O(n)$ answer with no scan of the 26 counts: keep the largest count ever seen and let the window slide without shrinking when it is invalid.',
      ],
      bruteForce: {
        idea: 'Every window, with counts updated as it extends.',
        code: `def character_replacement(s, k):
    best = 0
    for i in range(len(s)):
        counts = [0] * 26
        top = 0
        for j in range(i, len(s)):
            c = ord(s[j]) - 65
            counts[c] += 1
            top = max(top, counts[c])
            if (j - i + 1) - top <= k:
                best = max(best, j - i + 1)
    return best`,
        time: '$O(n²)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'Never-shrinking window; `maxf` only grows.',
        code: `def character_replacement(s, k):
    counts = [0] * 26
    l = maxf = 0
    for r, ch in enumerate(s):
        c = ord(ch) - 65
        counts[c] += 1
        maxf = max(maxf, counts[c])    # largest count ever seen; never lowered
        if (r - l + 1) - maxf > k:     # too long for maxf: slide, do not grow
            counts[ord(s[l]) - 65] -= 1
            l += 1
    return len(s) - l                  # the window's final length`,
        time: '$O(n)$', space: '$O(1)$ (26 counts)',
      },
      whyItWorks: [
        { t: 'p', text: 'Call a window **valid** if `length − (its true top count) ≤ k`; this condition is shrink-safe (removing one character lowers the length by 1 and the top count by at most 1). Let $w$ be the window length after each step and $w′$ the length after the next. **(a)** Each step adds one character and removes at most one, so $w ≤ w′ ≤ w + 1$. **(b) Invariant $w ≤$ `maxf` $+ k$.** After the first step $w = 1 ≤ 1 + k$. At a step where `maxf` does not change, the slide fires exactly when $w + 1$ would exceed `maxf` $+ k$, so the invariant is kept. At a step where `maxf` grows, it grows by at least 1, so $w + 1 ≤$ old `maxf` $+ k + 1 ≤$ new `maxf` $+ k$: the slide does not fire and the invariant holds. **(c)** `maxf` is never below the true top count of the current window: every current count was reached at some increment, and `maxf` is the largest value ever reached.' },
        { t: 'p', text: '**Upper bound, $w ≤$ answer.** At the step where the final `maxf` was reached, by (b) the window did not slide, and it contained `maxf` copies of one letter. Any window of length $min(n,$ `maxf` $+ k)$ that contains it has at least `maxf` copies and so needs at most $k$ changes: the answer is at least $min(n,$ `maxf` $+ k) ≥ w$. **Lower bound, $w ≥$ answer.** Claim: after step $j$, $w$ is at least the length of every valid window ending at or before $j$. Take a valid window `s[a..b]` of length $L$. Its sub-window `s[a..b − 1]` is valid (shrink-safe), so by induction $w ≥ L − 1$ after step $b − 1$. If $w ≥ L$, (a) finishes the argument. Otherwise $w = L − 1$, and the window after step $b − 1$ ends at $b − 1$ with that length, so it is `s[a..b − 1]`. At step $b$ it becomes `s[a..b]`, and by (c) `L − maxf ≤ L − (true top count) ≤ k`: no slide, and $w = L$. So the final $w = n − l$ equals the answer.' },
      ],
      tests: [
        { input: "character_replacement('ABAB', 2)", expected: '4' },
        { input: "character_replacement('AABABBA', 1)", expected: '4' },
        { input: "character_replacement('A', 0)", expected: '1' },
        { input: "character_replacement('ABCDE', 0)", expected: '1' },
        { input: "character_replacement('ABBB', 0)", expected: '3' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'mcq', id: 'kc-monotone', prompt: [{ t: 'p', text: 'The longest-window template (shrink while invalid) is correct when the condition is:' }], options: [
        { text: 'shrink-safe: every sub-window of a valid window is valid.', correct: true, why: 'Then starts that are invalid for one end are invalid for every later end, so `l` never needs to move back.' },
        { text: 'grow-safe: every window containing a valid one is valid.', correct: false, why: 'That property suits the shortest template.' },
        { text: 'any condition that can be computed in $O(1)$.', correct: false, why: 'Speed is not correctness; "exactly $k$ distinct" is cheap to check but not monotone.' },
        { text: 'a condition on sums only.', correct: false, why: 'Counts, distinct values and zeros work too; sums work only with non-negative items.' },
      ] },
      { type: 'truefalse', id: 'kc-negatives', prompt: [{ t: 'p', text: 'The shortest-window template finds the shortest subarray with sum ≥ target even when some items are negative.' }], answer: false, why: '`[1, −1, 5]` with target 5: the template answers 3, the truth is 1 (`[5]`).' },
      { type: 'short', id: 'kc-count', prompt: [{ t: 'p', text: 'At step `r = 6` of a counting window, `l = 2`. How many valid windows end at index 6?' }], accept: ['5', 'five'], why: '`r − l + 1 = 6 − 2 + 1 = 5`: the starts 2, 3, 4, 5, 6.' },
    ],
    mcqs: [
      { type: 'complexity', id: 'cx-amortized', prompt: [{ t: 'p', text: 'The longest-window template has a `while` loop inside a `for` loop over $n$ items. Its running time, with $O(1)$ add/remove/check, is:' }], options: [
        { text: '$O(n)$: `l` only increases, so the `while` body runs at most $n$ times in total.', correct: true, why: 'Aggregate (amortized) counting: at most $n$ increments of `r` and $n$ of `l`.' },
        { text: '$O(n²)$ because of the nested loops.', correct: false, why: 'Nested loops are not automatically quadratic; count the total work.' },
        { text: '$O(n log n)$', correct: false, why: 'There is no halving or sorting.' },
        { text: '$O(nk)$', correct: false, why: 'The bound does not depend on the condition\'s parameter.' },
      ] },
      { type: 'mcq', id: 'mcq-exactly', prompt: [{ t: 'p', text: 'How do you count subarrays with exactly $k$ odd numbers using windows?' }], options: [
        { text: '`at_most(k) − at_most(k − 1)`, each a counting window adding `r − l + 1`.', correct: true, why: '"At most $m$ odd numbers" is shrink-safe; the difference isolates exactly $k$.' },
        { text: 'One window that shrinks while it has more than $k$ odd numbers, adding `r − l + 1`.', correct: false, why: 'That counts at most $k$, including windows with fewer.' },
        { text: 'One window that shrinks while it has $k$ odd numbers.', correct: false, why: '"Exactly $k$" is not monotone; the skipping argument fails.' },
        { text: 'It cannot be done in $O(n)$.', correct: false, why: 'Two linear scans do it (prefix counts with a hash map also work).' },
      ] },
      { type: 'mcq', id: 'mcq-zero-counts', prompt: [{ t: 'p', text: 'In "longest window with at most $k$ distinct", the code decrements counts but never deletes keys. What happens?' }], options: [
        { text: '`len(counts)` never decreases, so once it exceeds $k$ the window shrinks to nothing and the answer is wrong.', correct: true, why: 'Zero-count keys still count as "distinct".' },
        { text: 'Nothing; `len` ignores zero counts.', correct: false, why: '`len` counts keys, whatever their values.' },
        { text: 'A `KeyError`.', correct: false, why: 'Decrementing an existing key never raises.' },
        { text: 'It becomes $O(n²)$ but stays correct.', correct: false, why: 'It becomes incorrect.' },
      ] },
      { type: 'mcq', id: 'mcq-max', prompt: [{ t: 'p', text: 'Why can\'t a plain sliding window report the maximum of every window of size $k$ in $O(1)$ per step?' }], options: [
        { text: 'When the maximum leaves the window, the new maximum cannot be computed from the old one and the leaving item.', correct: true, why: 'Max has no inverse operation like subtraction; a monotonic deque or a heap is needed.' },
        { text: 'The window size changes.', correct: false, why: 'The size is fixed at $k$.' },
        { text: 'The maximum can be negative.', correct: false, why: 'Sign is irrelevant.' },
        { text: 'It can; keep a running maximum.', correct: false, why: 'A running maximum never forgets items that left.' },
      ] },
      { type: 'mcq', id: 'mcq-jump', prompt: [{ t: 'p', text: 'In "longest substring without repeats", what goes wrong with `l = last[ch] + 1` instead of `l = max(l, last[ch] + 1)` on `"abba"`?' }], options: [
        { text: 'At the last `a`, `l` moves back from 2 to 1 and the window `"bba"` (length 3) is reported.', correct: true, why: 'The earlier `a` is outside the window; using it moves `l` backwards.' },
        { text: 'Nothing on this input.', correct: false, why: 'The answer becomes 3 instead of 2.' },
        { text: 'An `IndexError`.', correct: false, why: 'No index is out of range.' },
        { text: '`l` moves past `r`.', correct: false, why: 'It moves backwards, not past `r`.' },
      ] },
      { type: 'trace', id: 'trace-window', prompt: [{ t: 'p', text: 'What does this print?' }], code: `a = [3, 1, 2, 1, 1]
l = total = 0
s = 0
for r, x in enumerate(a):
    s += x
    while s > 3:
        s -= a[l]
        l += 1
    total += r - l + 1
print(total)`, answer: '8',
        why: 'It counts windows with sum ≤ 3. `r = 0`: [3], +1. `r = 1`: sum 4, remove 3 → [1], +1. `r = 2`: [1, 2], sum 3, +2. `r = 3`: sum 4, remove 1 → [2, 1], +2. `r = 4`: sum 4, remove 2 → [1, 1], +2. Total $1 + 1 + 2 + 2 + 2 = 8$.' },
    ],
    conceptual: [
      { id: 'con-longest-proof', question: 'Prove that the longest-window template is correct for a shrink-safe condition. Where exactly is shrink-safety used?',
        modelAnswer: [{ t: 'p', text: 'Let $mᵣ$ be the smallest valid start for end $r$. Shrink-safety gives $mᵣ₋₁ ≤ mᵣ$: if `a[i..r]` is valid, so is `a[i..r − 1]`, so $i ≥ mᵣ₋₁$. By induction `l` $= mᵣ₋₁$ before step $r$; the loop advances `l` past invalid starts and stops at the first valid one, which is $mᵣ$ because every start in $[mᵣ₋₁, mᵣ)$ is invalid by definition. So `r − l + 1` is the longest valid window ending at $r$ and the maximum over $r$ is the answer. Shrink-safety is used once, to show that starts skipped earlier (below $mᵣ₋₁$) can never become valid later, so `l` never needs to move back. Running time: `l` increases at most $n$ times in total, so $O(n)$ window operations.' }],
        rubric: ['Defines the smallest valid start per end.', 'Uses shrink-safety to show starts are monotone.', 'Induction on the loop.', 'Amortized $O(n)$.'] },
      { id: 'con-negatives', question: 'Explain why the shortest-window template fails with negative numbers, give a counterexample, and name the correct approach.',
        modelAnswer: [{ t: 'p', text: 'The template assumes "sum ≥ target" is grow-safe: a window containing a valid window is valid. With negatives, adding an item can lower the sum, so a window can be invalid while a smaller window inside it is valid. On `[1, −1, 5]` with target 5, after recording length 3 and removing 1, the sum is 4 and the template stops; removing −1 would give `[5]`, length 1. Correct approach: prefix sums $P$; a subarray $(i, j]$ has sum $P[j] − P[i]$; for each $j$ find the largest $i$ with $P[i] ≤ P[j] − target$, using a monotonic deque of increasing prefix sums ($O(n)$) or binary search over a maintained structure.' }],
        rubric: ['Identifies the broken monotonicity.', 'A concrete counterexample.', 'Prefix sums with a monotonic deque (or equivalent).'] },
      { id: 'con-recognise', question: 'How do you decide whether a subarray/substring problem is a fixed window, a longest window, a shortest window, or not a window at all?',
        modelAnswer: [{ t: 'p', text: 'Fixed: the length is given ("of size $k$"). Otherwise, check the condition. If removing items from a valid window keeps it valid (at most $k$ of something, no repeats, sum ≤ S with non-negative items), use the longest template, and for counting add `r − l + 1`. If adding items to a valid window keeps it valid (at least, contains all of, sum ≥ S with positive items), use the shortest template. If neither holds (exact counts, sums with negatives, maxima), it is not a plain window: use subtraction of two monotone counts, prefix sums with a hash map, or a monotonic deque. Non-contiguous selections are not windows at all.' }],
        rubric: ['Fixed vs variable.', 'Shrink-safe → longest/counting.', 'Grow-safe → shortest.', 'Alternatives when neither holds.'] },
    ],
    codingExercises: [
      { id: 'ex-contains-permutation', prompt: [{ t: 'p', text: 'Write `contains_permutation(p, s)`: `True` if some substring of `s` is a permutation (anagram) of `p`. Lowercase letters; use a fixed window with 26-slot counts.' }],
        starterCode: `def contains_permutation(p, s):
    # your code here
    pass`,
        solution: `def contains_permutation(p, s):
    k = len(p)
    if k > len(s):
        return False
    need, have = [0] * 26, [0] * 26
    for ch in p:
        need[ord(ch) - 97] += 1
    for r, ch in enumerate(s):
        have[ord(ch) - 97] += 1
        if r >= k:
            have[ord(s[r - k]) - 97] -= 1
        if have == need:               # 26 comparisons: O(26 n) overall
            return True
    return False`,
        tests: [
          { input: "contains_permutation('ab', 'eidbaooo')", expected: 'True' },
          { input: "contains_permutation('ab', 'eidboaoo')", expected: 'False' },
          { input: "contains_permutation('abc', 'ab')", expected: 'False' },
          { input: "contains_permutation('a', 'a')", expected: 'True' },
        ] },
      { id: 'ex-fruit', prompt: [{ t: 'p', text: 'Write `total_fruit(trees)`: the length of the longest contiguous subarray containing at most 2 distinct values.' }],
        starterCode: `def total_fruit(trees):
    # your code here
    pass`,
        solution: `from collections import Counter

def total_fruit(trees):
    counts = Counter()
    l = best = 0
    for r, x in enumerate(trees):
        counts[x] += 1
        while len(counts) > 2:
            counts[trees[l]] -= 1
            if counts[trees[l]] == 0:
                del counts[trees[l]]
            l += 1
        best = max(best, r - l + 1)
    return best`,
        tests: [
          { input: 'total_fruit([1, 2, 1])', expected: '3' },
          { input: 'total_fruit([0, 1, 2, 2])', expected: '3' },
          { input: 'total_fruit([1, 2, 3, 2, 2])', expected: '4' },
          { input: 'total_fruit([3, 3, 3, 1, 2, 1, 1, 2, 3, 3, 4])', expected: '5' },
        ] },
      { id: 'ex-count-at-most-sum', prompt: [{ t: 'p', text: 'Write `count_sum_at_most(a, s)`: the number of contiguous subarrays of the non-negative list `a` whose sum is at most `s` ($s ≥ 0$), in $O(n)$.' }],
        starterCode: `def count_sum_at_most(a, s):
    # your code here
    pass`,
        solution: `def count_sum_at_most(a, s):
    l = window = count = 0
    for r, x in enumerate(a):
        window += x
        while window > s:
            window -= a[l]
            l += 1
        count += r - l + 1
    return count`,
        tests: [
          { input: 'count_sum_at_most([3, 1, 2, 1, 1], 3)', expected: '8' },
          { input: 'count_sum_at_most([], 5)', expected: '0' },
          { input: 'count_sum_at_most([0, 0], 0)', expected: '3' },
          { input: 'count_sum_at_most([5, 5], 4)', expected: '0' },
        ] },
    ],
    masteryChallenge: {
      id: 'sliding-window/minimum-window-substring', title: 'Minimum window substring', level: 'interview', patterns: ['sliding-window', 'hash-counting'],
      statement: [{ t: 'p', text: 'Given strings `s` and `t`, return the shortest substring of `s` that contains every character of `t` **with multiplicity** (if `t` has two `a`s, the window needs at least two). Return `""` if there is none. If several are shortest, return the leftmost. Aim for $O(n + m)$.' }],
      examples: [
        { input: 's = "ADOBECODEBANC", t = "ABC"', output: '"BANC"' },
        { input: 's = "a", t = "aa"', output: '""' },
        { input: 's = "aa", t = "aa"', output: '"aa"' },
      ],
      constraints: ['$1 ≤ len(s), len(t) ≤ 10⁵$', 'letters'],
      hints: [
        '"Contains every character of `t` with multiplicity" is grow-safe: a larger window still contains them.',
        'Use the shortest template. The question is how to test validity in $O(1)$.',
        'Keep `need[c]` (copies of `c` still missing) and `missing` = total copies still missing. A character entering reduces `missing` only if `need[c]` was positive.',
      ],
      bruteForce: {
        idea: 'Check every substring with a `Counter`.',
        code: `from collections import Counter

def min_window(s, t):
    need = Counter(t)
    best = ''
    for i in range(len(s)):
        for j in range(i + 1, len(s) + 1):
            if (not best or j - i < len(best)) and not need - Counter(s[i:j]):
                best = s[i:j]
    return best`,
        time: '$O(n³)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Shortest template with a `need` map and a `missing` counter.',
        code: `from collections import Counter

def min_window(s, t):
    need = Counter(t)                  # copies still needed (may go negative)
    missing = len(t)                   # total copies still needed
    l = 0
    best_l, best_len = 0, float('inf')
    for r, ch in enumerate(s):
        if need[ch] > 0:
            missing -= 1               # ch fills a real gap
        need[ch] -= 1
        while missing == 0:            # valid: record, then shrink
            if r - l + 1 < best_len:
                best_l, best_len = l, r - l + 1
            need[s[l]] += 1
            if need[s[l]] > 0:
                missing += 1           # removing s[l] opened a gap
            l += 1
    return '' if best_len == float('inf') else s[best_l:best_l + best_len]`,
        time: '$O(n + m)$', space: '$O(σ)$',
      },
      whyItWorks: [
        { t: 'p', text: '**The counter is exact.** Invariant: for every character $c$, `need[c]` = (copies of $c$ in `t`) − (copies in the window), and `missing` = $Σ max(0, need[c])$, the number of copies of `t`\'s characters the window still lacks. Adding `ch` lowers `need[ch]` by one; it lowers the sum of positive parts by one exactly when `need[ch]` was positive before, which is when `missing` is decremented. Removing `s[l]` raises `need` by one and raises the sum exactly when the new value is positive. So the window is valid iff `missing == 0`, an $O(1)$ test.' },
        { t: 'p', text: '**The template is correct.** Containing `t` with multiplicity is grow-safe, so by the shortest-template proof of section D, the loop records, for every end `r`, the shortest valid window ending at `r`, and the minimum over all ends is the answer. Ties: the update uses `<`, so among equally short windows the first one recorded wins; windows are recorded in order of their end, and two windows of the same length with different ends have their starts in the same order, so this is the leftmost. **Cost:** `r` and `l` each advance at most $n$ times; building `need` is $O(m)$.' },
      ],
      tests: [
        { input: "min_window('ADOBECODEBANC', 'ABC')", expected: "'BANC'" },
        { input: "min_window('a', 'aa')", expected: "''" },
        { input: "min_window('aa', 'aa')", expected: "'aa'" },
        { input: "min_window('a', 'b')", expected: "''" },
        { input: "min_window('abcabdebac', 'cda')", expected: "'cabd'" },
        { input: "min_window('bba', 'ab')", expected: "'ba'" },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      '**Signals:** contiguous range + a condition on its contents that updates in $O(1)$ when one item enters or leaves + longest, shortest, count, or best of fixed size.',
      '**Fixed window:** add `a[r]`, remove `a[r − k]`: $O(n)$ regardless of $k$ (measured 0.025 s vs 1.9 s for $k = 1000$). A match counter compares 26 counts in $O(1)$.',
      '**Longest** (shrink-safe condition: sub-windows of valid windows are valid): grow `r`, shrink `l` **while invalid**, record `r − l + 1`. `l` is the smallest valid start, which never moves back.',
      '**Shortest** (grow-safe condition: super-windows of valid windows are valid): grow `r`, **while valid** record then shrink.',
      '**Amortized $O(n)$:** `l` and `r` each move at most $n$ times in total, whatever the inner loops look like.',
      '**Counting:** add `r − l + 1` per step (shrink-safe). **Exactly $k$** = atMost($k$) − atMost($k − 1$).',
      '**Not a window:** sums with negatives, exact sums (prefix sums + hash map), window maxima (monotonic deque), subsequences (DP). Counterexample: `[1, −1, 5]`, target 5.',
      '**Never-shrinking window** [Advanced]: when only the maximum length matters, slide instead of shrinking; a stale maximum count is safe (longest repeating replacement).',
    ],
    complexity: [
      { operation: 'fixed window', worst: '$O(n)$', space: '$O(1)$ / $O(σ)$', why: 'One add and one remove per step.' },
      { operation: 'longest / shortest / count', worst: '$O(n)$', space: '$O(d)$', why: 'Each pointer moves at most $n$ times.' },
      { operation: 'exactly $k$', worst: '$O(n)$', space: '$O(d)$', why: 'Two counting scans.' },
    ],
    templates: [
      { id: 'tpl-fixed', title: 'Fixed window of size k', code: `def fixed_window(a, k):
    window = sum(a[:k])
    best = window
    for r in range(k, len(a)):
        window += a[r] - a[r - k]
        best = max(best, window)
    return best` },
      { id: 'tpl-longest', title: 'Longest valid window (shrink-safe condition)', code: `from collections import Counter

def longest(a, k):
    counts, l, best = Counter(), 0, 0
    for r, x in enumerate(a):
        counts[x] += 1                 # add a[r]
        while len(counts) > k:         # invalid: shrink
            counts[a[l]] -= 1
            if counts[a[l]] == 0:
                del counts[a[l]]
            l += 1
        best = max(best, r - l + 1)    # for counting: total += r - l + 1
    return best` },
      { id: 'tpl-shortest', title: 'Shortest valid window (grow-safe condition)', code: `def shortest(a, target):
    l = window = 0
    best = float('inf')
    for r, x in enumerate(a):
        window += x                    # add a[r]
        while window >= target:        # valid: record, then shrink
            best = min(best, r - l + 1)
            window -= a[l]
            l += 1
    return 0 if best == float('inf') else best` },
    ],
  },

  flashcards: [
    { id: 'fc-signals', front: 'Three signals of a sliding-window problem?', back: 'Contiguous range; a condition updatable in $O(1)$ per item; longest / shortest / count / fixed size.' },
    { id: 'fc-fixed', front: 'Fixed window update?', back: 'Add `a[r]`, remove `a[r − k]`: $O(1)$ per step.' },
    { id: 'fc-longest', front: 'Longest template and the property it needs?', back: 'Shrink while invalid, record `r − l + 1`. Needs shrink-safe: sub-windows of valid windows are valid.' },
    { id: 'fc-shortest', front: 'Shortest template and the property it needs?', back: 'While valid: record, then shrink. Needs grow-safe: windows containing a valid window are valid.' },
    { id: 'fc-amortized', front: 'Why is a window with a nested while loop O(n)?', back: '`l` only increases, at most $n$ times in total, as does `r`.' },
    { id: 'fc-count', front: 'Count valid windows (shrink-safe)?', back: 'Add `r − l + 1` after each shrink: one per valid start for this end.' },
    { id: 'fc-exactly', front: 'Exactly k distinct?', back: 'atMost($k$) − atMost($k − 1$).' },
    { id: 'fc-negatives', front: 'Why do negatives break sum windows?', back: 'Sums are no longer monotone: `[1, −1, 5]`, target 5 → window says 3, truth 1. Use prefix sums.' },
    { id: 'fc-zero', front: 'Why delete zero counts in a window map?', back: 'So `len(counts)` equals the number of distinct values in the window.' },
    { id: 'fc-no-repeat', front: 'Longest substring without repeats: update for l?', back: '`l = max(l, last[ch] + 1)`; never move `l` backwards.' },
    { id: 'fc-min-window', front: 'Minimum window substring: O(1) validity test?', back: '`need[c]` may go negative; `missing` drops only when `need[c] > 0` before adding.' },
    { id: 'fc-replacement', front: 'Longest repeating replacement in O(n)?', back: 'Never-shrinking window: keep the largest count ever seen (`maxf`); slide by one when length − maxf > k.' },
  ],
};
