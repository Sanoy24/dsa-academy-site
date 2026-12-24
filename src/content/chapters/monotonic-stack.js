// Chapter 43 · Monotonic Stack. Data only (schema v1).
// Chapter 17 (stacks) taught LIFO and asteroid collision; chapter 14 (amortized-analysis) showed the
// `next_greater` loop as the standard aggregate argument and owns "online stock span". This chapter
// builds the technique itself: the waiting-index invariant and its correctness proof, the amortized
// bound (each index pushed once, popped at most once), the four nearest-greater/smaller variants and
// how ties decide strict vs non-strict pops, circular arrays, the contribution technique (sum of
// subarray minimums, with a tie-breaking proof), largest rectangle in a histogram, rain water by
// layers (the stack method promised by chapters 37 and 38), greedy removal (remove k digits), and
// Cartesian trees [Advanced]. Static diagrams only: `stack-queue` is a Stage 4 visualizer.

const A = (values, highlight = [], pointers = {}) => ({ kind: 'array', values, highlight, pointers });
const S = (values) => ({ kind: 'stack', values });

export default {
  schemaVersion: 1,
  id: 'monotonic-stack',

  // A — objectives
  objectives: [
    'Compute the **next greater element** of every position in $O(n)$ with a stack of indices still waiting for an answer, and prove both that each answer is right and that the loop is linear (**each index is pushed once and popped at most once**).',
    'Derive all four variants (next/previous × greater/smaller) from one loop, and choose **strict or non-strict** comparisons deliberately when values repeat.',
    'Handle **circular** arrays by scanning twice, and read the "previous" answer from the top of the stack after popping.',
    'Use the **contribution technique**: count, for each element, the subarrays in which it is the minimum (or maximum), with a tie-breaking rule that counts every subarray exactly once.',
    'Solve **largest rectangle in a histogram** and **trapping rain water** with a stack, and prove the histogram method finds the optimum.',
    'Recognise the stack as a **greedy** tool (remove $k$ digits, smallest subsequence of distinct letters) and argue why popping is safe.',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    stacks: 'You need push, pop and peek on a Python list (`append`, `pop()`, `[-1]`, all amortized $O(1)$), checking emptiness before reading the top, and the amortized argument from that chapter: a loop that pushes and pops each element at most once is $O(n)$ in total even when one step pops many.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'Picture people standing in a row, all facing right, each wanting to know who is the first taller person ahead of them. Walk along the row from the left, keeping a line of people who are **still waiting** for an answer. When someone new arrives, everyone in the waiting line who is shorter than the newcomer has their answer: it is the newcomer. They leave the line. Then the newcomer joins it. Nobody who leaves ever comes back, and the people still waiting are always ordered from tallest (first in line) to shortest (last).' },
    { t: 'p', text: 'That waiting line is a **monotonic stack**: a stack whose values stay sorted because every push first pops whatever would break the order. It answers "next greater", "previous smaller" and their relatives for every position in one pass. The comparison with the obvious double loop depends on the input: on random data the double loop is quick, because a larger value is usually close by, but on a decreasing array of $2 × 10⁴$ items it took **11.9 s** in CPython, against **0.003 s** for the stack. The stack is $O(n)$ for every input.' },
    { t: 'predict', prompt: 'For `[2, 1, 2, 4, 3]`, what is the next strictly greater value to the right of the item at index 1 (the value 1)?', accept: ['2'], numeric: true, placeholder: 'a value', explain: '**2**, the item at index 2, right next to it. The full answer is `[4, 2, 4, -1, -1]`: the first 2 must look past the other 2 (equal is not greater) to the 4, and nothing to the right of 4 or 3 is larger.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'idea', title: 'Next greater element: a stack of waiting indices', label: 'essential',
      blocks: [
        { t: 'p', text: '**Problem.** For each index $i$ of `a`, find the first value to the right of $i$ that is strictly greater than `a[i]`, or $−1$. The brute force scans right from every $i$: $O(n²)$ in the worst case (a decreasing array, where every scan runs to the end).' },
        { t: 'p', text: '**The idea.** Scan left to right. Keep a stack of the indices that have **not yet found** their next greater value. When $x = a[i]$ arrives, every waiting index $j$ with $a[j] < x$ has found it: $x$ is the first greater value after $j$. Pop those indices and record $x$ for each. Then push $i$, which starts waiting. Indices still on the stack at the end have no greater value to their right (listing 1).' },
        { t: 'figure', diagram: S(['2', '2']), caption: 'The stack for `[2, 1, 2, 4, 3]` just after index 2 is processed: indices 0 and 2, both holding 2. Index 1 (value 1) was popped by the 2 at index 2, which became its answer. The two 2s wait together: equal is not greater.' },
        { t: 'callout', tone: 'proof', title: 'Invariant and correctness', blocks: [
          { t: 'p', text: '**Invariant (after each step):** the stack holds, bottom to top, increasing indices whose values are **non-increasing**, and these are exactly the indices seen so far that have no greater value after them yet. It holds initially (empty). Processing $x$ pops exactly the top entries with values $< x$; because values are non-increasing from bottom to top, those are the entries at the top, and the loop stops at the first value $≥ x$. Pushing $i$ keeps the order (every value left on top is $≥ x$).' },
          { t: 'p', text: '**Each recorded answer is right.** Suppose $j$ is popped while processing $i$, so $a[j] < a[i]$. Could some $k$ with $j < k < i$ have $a[k] > a[j]$? When $k$ was processed, $j$ was on the stack, and every entry above $j$ had value $≤ a[j] < a[k]$ (non-increasing order). So the `while` loop at $k$ would have popped all of them and then $j$. Contradiction: $j$ would not still be waiting at $i$. So $a[i]$ is the **first** greater value after $j$.' },
          { t: 'p', text: '**Indices left at the end have no answer.** If $j$ had a greater value later, at the first such index $k$ the same argument shows $j$ would be popped. So $−1$ is right for every index still on the stack. ∎' },
        ] },
        { t: 'callout', tone: 'proof', title: 'Why the nested loop is O(n): each index is pushed once and popped at most once', blocks: [
          { t: 'p', text: 'Every iteration of the inner `while` pops one index. Each index is pushed exactly once (at its own step) and can be popped at most once afterwards. So across the **whole** run there are at most $n$ pops, and the total work is $O(n)$ for the outer loop plus $O(n)$ for all pops together: $O(n)$, amortized $O(1)$ per element ([Amortized Analysis](#amortized-analysis), aggregate method). One step can pop many indices (the 4 in `[3, 2, 1, 4]` pops three), but those pops are paid for by three earlier pushes. Potential-method view: with $Φ$ = stack size, a step that pops $p$ indices costs $1 + p$ and changes $Φ$ by $1 − p$, so its amortized cost is $2$.' },
        ] },
        { t: 'table', head: ['input ($n$)', 'double loop', 'stack'], rows: [
          ['decreasing, $10⁴$', '2.49 s', '0.0015 s'],
          ['decreasing, $2 × 10⁴$', '11.9 s', '0.0031 s'],
          ['random, $2 × 10⁴$', '0.016 s', '0.0048 s'],
          ['random, $10⁶$', 'not run', '0.27 s'],
        ], caption: 'Measured in CPython. On random data the brute force stops early (a larger value is usually a few steps away), so its average is fast; its worst case is quadratic (×4.8 when $n$ doubles). The stack is linear on every input.' },
      ],
    },
    {
      id: 'variants', title: 'Four variants, one loop, and what to do with ties', label: 'essential',
      blocks: [
        { t: 'p', text: 'Two choices define the variant: the **direction** (next = first to the right, previous = first to the left) and the **relation** (greater or smaller, strict or not). One left-to-right pass produces both directions at once:' },
        { t: 'list', items: [
          '**Next** answers are assigned **when an index is popped**: the element that pops $j$ is $j$\'s next element satisfying the relation.',
          '**Previous** answers are read **from the top after popping**: once everything that fails the relation has been popped, the top (if any) is the nearest earlier element that satisfies it (listing 2).',
        ] },
        { t: 'table', head: ['you want', 'stack values (bottom → top)', 'pop while `a[top] … x`', 'answer'], rows: [
          ['next strictly greater', 'non-increasing', '`<`', 'at pop'],
          ['next greater or equal', 'strictly decreasing', '`<=`', 'at pop'],
          ['next strictly smaller', 'non-decreasing', '`>`', 'at pop'],
          ['next smaller or equal', 'strictly increasing', '`>=`', 'at pop'],
          ['previous strictly greater', 'strictly decreasing', '`<=`', 'top after popping'],
          ['previous strictly smaller', 'strictly increasing', '`>=`', 'top after popping'],
        ], caption: 'The pop condition is the **negation of what may stay**. For "next greater" a waiting index stays while the newcomer is not greater: `a[top] >= x` stays, so pop on `<`.' },
        { t: 'callout', tone: 'proof', title: 'Why the top after popping is the previous strictly smaller element', blocks: [
          { t: 'p', text: 'Pop while `a[top] >= x`, then read the top. Let $p$ be the largest index $< i$ with $a[p] < x$. Every $k$ with $p < k < i$ has $a[k] ≥ x > a[p]$, so no index between $p$ and $i$ ever popped $p$ (popping $p$ needs a value $≤ a[p]$). And $x$ does not pop it ($a[p] < x$). So $p$ is on the stack. Every index above $p$ on the stack is larger than $p$, so by the choice of $p$ its value is $≥ x$, and it is popped now. Hence the top is $p$, or the stack is empty when there is no such $p$. ∎' },
        ] },
        { t: 'p', text: '**Ties.** With equal values the strict and non-strict variants give different answers, and both appear in problems. For `[2, 1, 2]`, the next strictly greater of index 0 is $−1$, but its next greater-or-equal is index 2. Decide which one the problem means before choosing `<` or `<=`, and test an input with repeated values.' },
      ],
    },
    {
      id: 'circular', title: 'Circular arrays: scan twice', label: 'essential',
      blocks: [
        { t: 'p', text: 'In a circular array the element after the last is the first. The next greater of $j$ may then lie to its left, "around the corner". Scan the indices $0 … 2n − 1$ and read `a[i % n]`: the second pass lets every waiting index see the elements before it. **Push only in the first pass** ($i < n$), so each index is pushed once; pops can happen in either pass (listing 3).' },
        { t: 'p', text: '**Why two passes are enough.** The circular "next" of $j$ is among the $n − 1$ elements that follow it around the circle, which are positions $j + 1 … j + n − 1$ of the doubled sequence, all before $2n$. The single-pass proof applies to the doubled sequence. **Cost:** $2n$ outer steps and at most $n$ pops: $O(n)$. An element equal to the maximum keeps $−1$, since nothing anywhere is strictly larger.' },
      ],
    },
    {
      id: 'contribution', title: 'Contribution technique: sum of subarray minimums', label: 'essential',
      blocks: [
        { t: 'p', text: '**Problem.** Sum $min(sub)$ over all $n(n + 1)/2$ contiguous subarrays. Enumerating them is $O(n²)$. Instead, turn the sum around: **each element contributes its value once for every subarray in which it is the minimum.** If `a[i]` is the minimum of exactly $cᵢ$ subarrays, the answer is $Σ a[i] · cᵢ$.' },
        { t: 'p', text: 'Let $L$ be the index of the previous element that is smaller and $R$ the index of the next one (or $−1$ and $n$). Then `a[i]` is the minimum of exactly the subarrays that start in $(L, i]$ and end in $[i, R)$: $cᵢ = (i − L) · (R − i)$. Both $L$ and $R$ for every $i$ come from one stack pass (listing 2), so the whole sum is $O(n)$ (listing 5).' },
        { t: 'callout', tone: 'counterexample', title: 'Ties: strict on one side, non-strict on the other', blocks: [
          { t: 'p', text: 'For `[2, 2]` the subarrays are `[2]`, `[2]`, `[2, 2]`: the answer is 6. If both sides stop only at **strictly** smaller values, both 2s claim `[2, 2]`: $2 · 1 · 2 + 2 · 2 · 1 = 8$. If both sides stop at smaller **or equal** values, neither claims it: $2 + 2 = 4$. The fix: previous **strictly** smaller on the left, next smaller **or equal** on the right.' },
        ] },
        { t: 'callout', tone: 'proof', title: 'With that rule, every subarray is counted exactly once', blocks: [
          { t: 'p', text: 'With $L$ = previous strictly smaller and $R$ = next smaller-or-equal, index $i$ is counted for $[s, e]$ exactly when $L < s ≤ i ≤ e < R$: every item in $[s, i)$ is $≥ a[i]$ and every item in $(i, e]$ is $> a[i]$. So $i$ is a minimum of $[s, e]$ and every minimum to its right is excluded: $i$ is the **rightmost** position of the minimum. Conversely, the rightmost minimum of any subarray satisfies those conditions. Every subarray has exactly one rightmost minimum, so it is counted exactly once. ∎' },
        ] },
        { t: 'p', text: 'The same idea gives the sum of subarray **maximums** (flip the comparisons), the sum of **ranges** $max − min$ (practice problem 3), and "for how many subarrays is `a[i]` the minimum?" in general. Results can be large: interview versions often ask for the answer modulo $10⁹ + 7$; Python integers do not overflow, so take the remainder only at the end.' },
      ],
    },
    {
      id: 'histogram', title: 'Largest rectangle in a histogram', label: 'essential',
      blocks: [
        { t: 'p', text: 'Bars of width 1 have heights `h`. The largest axis-aligned rectangle under the bars has some bar as its **shortest** bar, and then it extends left and right exactly as far as the bars stay at least that tall. So for each bar the best rectangle where it is the minimum has width $R − L − 1$, with $L$, $R$ its nearest strictly lower bars on each side: the contribution idea again, maximised instead of summed.' },
        { t: 'p', text: 'Listing 4 does it in **one pass**. Keep indices with increasing heights. When a bar of height $h$ arrives, every bar on top with height $≥ h$ has found its right boundary (the current index); after popping it, the new top is its left boundary. A sentinel bar of height 0 at the end flushes every remaining bar. Each bar is pushed and popped once: $O(n)$. Measured: $n = 5000$, trying every range took **2.5 s** against **0.002 s** for the stack.' },
        { t: 'callout', tone: 'proof', title: 'Why the one-pass version finds the optimum, even with equal heights', blocks: [
          { t: 'p', text: 'A bar popped by an **equal** bar gets a right boundary that is too close, so its own rectangle is too narrow. That is harmless. Take an optimal rectangle of height $H$ over bars $[s, e]$, extended as far as possible (so $h[s − 1] < H$ and $h[e + 1] < H$, or those are the ends). Let $j$ be the **rightmost** bar in $[s, e]$ with height $H$. To its right inside the range all bars are $> H$, and $h[e + 1] < H$, so $j$ is popped exactly at index $e + 1$ (or by the sentinel). Its left boundary is the previous strictly lower bar (the previous proof), which is $s − 1$ because every bar in $[s, j)$ is $≥ H$. So when $j$ is popped the code evaluates $H · (e − s + 1)$, the optimum. ∎' },
        ] },
        { t: 'p', text: '**Maximal rectangle of 1s in a binary matrix** (practice problem 5) reduces to this: for each row, the heights are the numbers of consecutive 1s ending at that row in each column, and the answer is the best histogram over all rows: $O(R · C)$.' },
      ],
    },
    {
      id: 'water', title: 'Trapping rain water, layer by layer', label: 'essential',
      blocks: [
        { t: 'p', text: '[Two Pointers](#two-pointers) solved trapping rain water by columns: the water above position $i$ is $min(Lᵢ, Rᵢ) − h[i]$, where $Lᵢ$, $Rᵢ$ are the tallest bars on each side. A monotonic stack computes the same total by **horizontal layers** (listing 6). Keep bars with **decreasing** heights. When a taller bar $h$ arrives at $i$ and pops a bar `bottom`, the bar below it on the stack (`left`) and the new bar form the two walls of a basin over `bottom`: width $i − left − 1$, depth $min(h[left], h) − h[bottom]$. If nothing is left after popping, there is no left wall and no water.' },
        { t: 'figure', diagram: A([0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1], [2, 4, 5, 6, 9], {}), caption: 'Heights `[0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1]`: 6 units of water, above the highlighted bars (1 at index 2, 1 at 4, 2 at 5, 1 at 6, 1 at 9). The stack adds them as four layers: at index 3, 1 unit over index 2; at index 6, 1 over index 5; at index 7, a layer of width 3 and depth 1 over indices 4–6; at index 10, 1 over index 9.' },
        { t: 'p', text: '**Why the layers add up to the column total.** Each pop settles one horizontal band: between the walls `left` and $i$, from the floor\'s height up to the lower wall. Bars inside a basin are popped from the lowest level upwards, and each band starts where the previous band of that basin ended, so the bands never overlap and together they fill exactly the water above each column. Both methods are $O(n)$; two pointers uses $O(1)$ space, the stack $O(n)$. The stack version also works **online**, when bars arrive one at a time and you never see the right end in advance.' },
      ],
    },
    {
      id: 'greedy', title: 'The stack as a greedy: remove k digits', label: 'essential',
      blocks: [
        { t: 'p', text: '**Problem.** Remove $k$ digits from the number string `num` so that the result is as small as possible. Numbers with the same length compare by their first differing digit, so the leftmost digits matter most. The rule: **if a digit is followed by a smaller digit, remove it.** A stack applies the rule in one pass (listing 7): while the top is larger than the incoming digit and removals remain, pop it.' },
        { t: 'callout', tone: 'proof', title: 'Why the first descent is the right digit to remove', blocks: [
          { t: 'p', text: 'Removing exactly one digit from $d₁d₂…dₘ$: let $p$ be the first position with $dₚ > dₚ₊₁$ (or $p = m$ if the digits never decrease). Removing $dₚ$ puts $dₚ₊₁$ at position $p$ and leaves positions $1 … p − 1$ unchanged. Removing an earlier digit $dᵣ$ ($r < p$) puts $dᵣ₊₁ ≥ dᵣ$ at position $r$: no better, because the digits before $p$ never decrease. Removing a later digit keeps $dₚ$ at position $p$, larger than the $dₚ₊₁$ the first choice put there. So removing the first descent is an optimal single removal. For $k$ removals, an exchange argument shows that some optimal set of $k$ removals contains this digit, so repeating the single step $k$ times is optimal. The stack performs these steps in order without rescanning: a pop happens exactly when "the kept digit before me is larger". ∎' },
        ] },
        { t: 'p', text: 'If removals remain at the end, the stack is non-decreasing, so the best digits to drop are the last ones. Strip leading zeros and return `"0"` for an empty result. **Smallest subsequence with each distinct letter once** (practice problem 4) is the same greedy with one more condition: pop a larger letter only if it appears again later.' },
      ],
    },
    {
      id: 'cartesian', title: 'Cartesian trees and when to use something else', label: 'advanced',
      blocks: [
        { t: 'p', text: 'The previous-smaller / next-smaller pairs describe a tree. The **Cartesian tree** of an array (distinct values) has the minimum at the root, the part to its left as the left subtree and the part to its right as the right subtree, recursively. The parent of each element is the **larger** of its previous smaller and next smaller elements, and the monotonic stack builds the whole tree in $O(n)$: the last element popped while processing $i$ becomes $i$\'s left child, and $i$ becomes the right child of the new top. The tree turns range-minimum queries into lowest-common-ancestor queries, the basis of the theoretically optimal range-minimum structures.' },
        { t: 'p', text: '**When a stack is not the tool.** "Nearest greater" questions with arbitrary ranges or updates (the minimum of `a[l..r]` for many $(l, r)$) need a [Sparse Table](#sparse-tables) or a [Segment Tree](#segment-trees). Questions about a **window** that slides need removals at the old end too: that is the deque of [Monotonic Queue](#monotonic-queue). And "next greater" with respect to a different order than array position (closest larger value anywhere) is a sorted-structure question, not a stack one.' },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { viz: 'stack-queue', state: { mode: 'next-greater' }, caption: 'Step through next greater element. One value can pop many indices, yet the total number of pops never exceeds $n$.' },
    { diagram: A([2, 1, 2, 4, 3], [3], { i: 3 }), caption: 'Next greater for `[2, 1, 2, 4, 3]`. When the 4 at index 3 arrives, the waiting indices 2 and 0 (values 2, 2) are popped and get the answer 4; index 1 was already answered by index 2. Result `[4, 2, 4, -1, -1]`.' },
    { diagram: S(['3', '2', '1']), caption: 'For `[3, 2, 1, 4]`, the stack before index 3 holds three waiting indices (0, 1, 2) with decreasing values, the smallest on top. The 4 pops all three in one step; this is the "one step pops many" case that the amortized argument pays for with three earlier pushes.' },
    { diagram: A([2, 1, 5, 6, 2, 3], [2, 3], { L: 1, R: 4 }), caption: 'Histogram `[2, 1, 5, 6, 2, 3]`. The bar of height 5 has previous lower bar at index 1 and next lower bar at index 4, so its rectangle spans indices 2–3: $5 × 2 = 10$, the maximum.' },
    { diagram: A([3, 1, 2, 4], [1], { L: -1, R: 4 }), caption: 'Sum of subarray minimums for `[3, 1, 2, 4]`. The 1 at index 1 has no smaller element on either side ($L = −1$, $R = 4$), so it is the minimum of $(1 − (−1)) · (4 − 1) = 6$ subarrays and contributes 6 of the total 17.' },
  ],

  // F — code
  code: [
    {
      id: 'next-greater', title: 'Next greater element with a monotonic stack',
      code: `def next_greater(a):
    """ans[i] = the first value to the right of a[i] that is strictly larger, or -1."""
    ans = [-1] * len(a)
    stack = []                     # indices still waiting; their values never increase upward
    for i, x in enumerate(a):
        while stack and a[stack[-1]] < x:
            ans[stack.pop()] = x   # x is the first larger value after that index
        stack.append(i)            # i waits for its own answer
    return ans                     # indices left on the stack keep -1

print(next_greater([2, 1, 2, 4, 3]))   # [4, 2, 4, -1, -1]
print(next_greater([5, 4, 3, 2, 1]))   # [-1, -1, -1, -1, -1]
print(next_greater([1, 3, 2, 4]))      # [3, 4, 4, -1]`,
      walkthrough: [
        { lines: [3, 4], text: 'Every answer starts as $−1$, so indices that never get popped need no special handling. The stack holds **indices**, not values: we need to know where to write the answer, and indices also give distances (daily temperatures).' },
        { lines: [6, 7], text: 'Pop while the waiting top is **smaller** than the newcomer. Because the stack values are non-increasing upward, these are exactly the waiting indices with a value below `x`, and `x` is the first larger value after each of them (proof in section D).' },
        { lines: [8, 8], text: 'Push after popping, so the stack stays sorted. Each index is pushed once and popped at most once: at most $2n$ stack operations in total, $O(n)$.' },
      ],
      tests: [
        { input: 'next_greater([])', expected: '[]' },
        { input: 'next_greater([7])', expected: '[-1]' },
        { input: 'next_greater([2, 2, 2])', expected: '[-1, -1, -1]' },
        { input: 'next_greater([1, 2, 3])', expected: '[2, 3, -1]' },
        { input: 'next_greater([3, 2, 1, 4])', expected: '[4, 4, 4, -1]' },
      ],
    },
    {
      id: 'neighbours', title: 'Previous and next smaller in one pass',
      code: `def smaller_neighbours(a):
    """left[i]  = index of the previous strictly smaller value, or -1.
    right[i] = index of the next smaller-or-equal value, or len(a)."""
    n = len(a)
    left, right = [-1] * n, [n] * n
    stack = []                         # indices with strictly increasing values
    for i, x in enumerate(a):
        while stack and a[stack[-1]] >= x:
            right[stack.pop()] = i     # x is the first value <= a[j] after j
        left[i] = stack[-1] if stack else -1   # the top is now the previous strictly smaller
        stack.append(i)
    return left, right

print(smaller_neighbours([3, 1, 4, 1, 5]))   # ([-1, -1, 1, -1, 3], [1, 3, 3, 5, 5])
print(smaller_neighbours([2, 2]))            # ([-1, -1], [1, 2])`,
      walkthrough: [
        { lines: [1, 3], text: 'The asymmetric pair (strict on the left, non-strict on the right) is exactly what the contribution technique needs to count each subarray once.' },
        { lines: [8, 9], text: 'Popping on `>=` assigns each popped index its **next smaller-or-equal** element.' },
        { lines: [10, 10], text: 'After popping everything $≥ x$, the top is the **previous strictly smaller** element (proof in section D). One pass, two answers per index, $O(n)$.' },
      ],
      tests: [
        { input: 'smaller_neighbours([])', expected: '([], [])' },
        { input: 'smaller_neighbours([1, 2, 3])', expected: '([-1, 0, 1], [3, 3, 3])' },
        { input: 'smaller_neighbours([3, 2, 1])', expected: '([-1, -1, -1], [1, 2, 3])' },
      ],
    },
    {
      id: 'circular', title: 'Next greater in a circular array',
      code: `def next_greater_circular(a):
    """Like next_greater, but the search may wrap around from the end to the start."""
    n = len(a)
    ans = [-1] * n
    stack = []
    for i in range(2 * n):             # walk the array twice
        x = a[i % n]
        while stack and a[stack[-1]] < x:
            ans[stack.pop()] = x
        if i < n:
            stack.append(i)            # push each index only during the first pass
    return ans

print(next_greater_circular([1, 2, 1]))         # [2, -1, 2]
print(next_greater_circular([1, 2, 3, 4, 3]))   # [2, 3, 4, -1, 4]`,
      walkthrough: [
        { lines: [6, 7], text: 'Indices $n … 2n − 1$ stand for the array again; `i % n` reads the same values. They are the elements "after the corner".' },
        { lines: [10, 11], text: 'Pushing only in the first pass keeps $n$ pushes in total. Second-pass elements only answer indices that are still waiting.' },
      ],
      tests: [
        { input: 'next_greater_circular([5])', expected: '[-1]' },
        { input: 'next_greater_circular([3, 1, 2])', expected: '[-1, 2, 3]' },
        { input: 'next_greater_circular([2, 2, 2])', expected: '[-1, -1, -1]' },
      ],
    },
    {
      id: 'histogram', title: 'Largest rectangle in a histogram',
      code: `def largest_rectangle(heights):
    stack = []                                    # indices of bars, heights increasing upward
    best = 0
    for i, h in enumerate(heights + [0]):         # a 0-height sentinel flushes the stack
        while stack and heights[stack[-1]] >= h:
            top = stack.pop()                     # i is top's right boundary
            left = stack[-1] if stack else -1     # previous strictly lower bar
            best = max(best, heights[top] * (i - left - 1))
        stack.append(i)
    return best

print(largest_rectangle([2, 1, 5, 6, 2, 3]))   # 10
print(largest_rectangle([2, 4]))               # 4
print(largest_rectangle([3, 3, 3]))            # 9`,
      walkthrough: [
        { lines: [4, 4], text: 'The extra bar of height 0 is lower than every real bar, so at the end it pops all of them and their rectangles are evaluated. Without it you need a second loop over what is left.' },
        { lines: [5, 8], text: 'When `top` is popped, the bars strictly between `left` and `i` are all at least `heights[top]`, so the rectangle of that height spans width `i - left - 1`. Section D shows that equal heights cannot hide the optimum.' },
        { lines: [9, 9], text: 'Every index is pushed and popped once: $O(n)$ time, $O(n)$ stack.' },
      ],
      tests: [
        { input: 'largest_rectangle([])', expected: '0' },
        { input: 'largest_rectangle([0])', expected: '0' },
        { input: 'largest_rectangle([1, 2, 3, 4, 5])', expected: '9' },
        { input: 'largest_rectangle([2, 1, 2])', expected: '3' },
        { input: 'largest_rectangle([4, 2, 0, 3, 2, 5])', expected: '6' },
      ],
    },
    {
      id: 'sum-mins', title: 'Sum of subarray minimums by contribution',
      code: `def sum_subarray_mins(a):
    """Sum of min(sub) over all non-empty contiguous subarrays of a."""
    n = len(a)
    left, right = [-1] * n, [n] * n
    stack = []
    for i, x in enumerate(a):
        while stack and a[stack[-1]] >= x:
            right[stack.pop()] = i               # next smaller-or-equal
        left[i] = stack[-1] if stack else -1     # previous strictly smaller
        stack.append(i)
    # a[i] is the rightmost minimum of (i - left[i]) * (right[i] - i) subarrays.
    return sum(a[i] * (i - left[i]) * (right[i] - i) for i in range(n))

print(sum_subarray_mins([3, 1, 2, 4]))           # 17
print(sum_subarray_mins([11, 81, 94, 43, 3]))    # 444
print(sum_subarray_mins([2, 2]))                 # 6`,
      walkthrough: [
        { lines: [4, 10], text: 'The neighbour pass of listing 2: strict on the left, non-strict on the right.' },
        { lines: [11, 12], text: 'Starts in $(left[i], i]$ times ends in $[i, right[i])$. The tie rule makes $i$ the rightmost minimum of each of those subarrays, so no subarray is counted twice or missed.' },
      ],
      tests: [
        { input: 'sum_subarray_mins([5])', expected: '5' },
        { input: 'sum_subarray_mins([1, 1, 1])', expected: '6' },
        { input: 'sum_subarray_mins([3, 2, 1])', expected: '10' },
        { input: 'sum_subarray_mins([])', expected: '0' },
      ],
    },
    {
      id: 'rain', title: 'Trapping rain water with a stack',
      code: `def trap(height):
    stack = []                         # indices of bars, heights decreasing upward
    water = 0
    for i, h in enumerate(height):
        while stack and height[stack[-1]] < h:
            bottom = stack.pop()       # the floor of a basin
            if not stack:
                break                  # no wall on the left: water would run off
            left = stack[-1]
            width = i - left - 1
            depth = min(height[left], h) - height[bottom]
            water += width * depth     # one horizontal layer
        stack.append(i)
    return water

print(trap([0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1]))   # 6
print(trap([4, 2, 0, 3, 2, 5]))                     # 9`,
      walkthrough: [
        { lines: [5, 6], text: 'A taller bar arrives: the popped bar is the floor of a basin whose right wall is `i`.' },
        { lines: [7, 8], text: 'With nothing below it on the stack there is no left wall, so no water above it. Leaving the `while` is safe: the stack is empty, and `i` is pushed next.' },
        { lines: [9, 12], text: 'The layer between the walls, above the floor, up to the lower wall. Equal heights give depth 0 and add nothing.' },
      ],
      tests: [
        { input: 'trap([])', expected: '0' },
        { input: 'trap([3, 0, 3])', expected: '3' },
        { input: 'trap([1, 2, 3])', expected: '0' },
        { input: 'trap([5, 1, 1, 1, 5])', expected: '12' },
        { input: 'trap([2, 0, 2, 0, 2])', expected: '4' },
      ],
    },
    {
      id: 'remove-k', title: 'Remove k digits: the stack as a greedy',
      code: `def remove_k_digits(num, k):
    """Smallest number (as a string) after removing k digits from num."""
    stack = []
    for d in num:
        while k and stack and stack[-1] > d:
            stack.pop()                # a larger digit before a smaller one: drop it
            k -= 1
        stack.append(d)
    if k:
        del stack[-k:]                 # the stack is non-decreasing: drop from the end
    return ''.join(stack).lstrip('0') or '0'

print(remove_k_digits('1432219', 3))   # 1219
print(remove_k_digits('10200', 1))     # 200
print(remove_k_digits('10', 2))        # 0`,
      walkthrough: [
        { lines: [5, 7], text: 'The greedy rule from section D: while removals remain and the previous kept digit is larger than this one, removing it makes the number smaller at the earliest possible position.' },
        { lines: [9, 10], text: 'Leftover removals come off the end. The guard matters: `del stack[-0:]` would delete everything.' },
        { lines: [11, 11], text: 'Leading zeros are not digits of a number; an empty result is `"0"`.' },
      ],
      tests: [
        { input: "remove_k_digits('9', 1)", expected: "'0'" },
        { input: "remove_k_digits('112', 1)", expected: "'11'" },
        { input: "remove_k_digits('12345', 2)", expected: "'123'" },
        { input: "remove_k_digits('54321', 2)", expected: "'321'" },
        { input: "remove_k_digits('100200', 1)", expected: "'200'" },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'next/previous greater or smaller (any variant)', best: '$Θ(n)$', average: '$Θ(n)$', worst: '$Θ(n)$', space: '$O(n)$', why: 'Each index is pushed once and popped at most once, so at most $2n$ stack operations; the stack holds up to $n$ indices (a decreasing array for next greater).' },
      { operation: 'circular next greater', worst: '$Θ(n)$', space: '$O(n)$', why: '$2n$ outer steps, $n$ pushes, at most $n$ pops.' },
      { operation: 'sum of subarray minimums / ranges', worst: '$Θ(n)$', space: '$O(n)$', why: 'One neighbour pass (two for ranges), then one $O(1)$ product per index.' },
      { operation: 'largest rectangle in a histogram', worst: '$Θ(n)$', space: '$O(n)$', why: 'One pass with a sentinel; each bar pushed and popped once.' },
      { operation: 'maximal rectangle in an $R × C$ binary matrix', worst: '$Θ(RC)$', space: '$O(C)$', why: 'One histogram pass of $O(C)$ per row.' },
      { operation: 'trapping rain water (stack)', worst: '$Θ(n)$', space: '$O(n)$', why: 'Each bar popped once; two pointers do it in $O(1)$ space.' },
      { operation: 'remove $k$ digits', worst: '$Θ(n)$', space: '$O(n)$', why: 'Each digit pushed once and popped at most once.' },
      { operation: 'brute force nearest greater', best: '$Θ(n)$', worst: '$Θ(n²)$', space: '$O(1)$', why: 'Best when the answer is always adjacent (increasing input); worst on a decreasing array, where every scan runs to the end.' },
    ],
    notes: [
      { t: 'p', text: '**Theory against practice.** The brute force is $Θ(n²)$ only in the worst case; on random data its average is close to linear, because a larger value appears after a few steps on average (measured 0.016 s for $2 × 10⁴$ random items versus 11.9 s for a decreasing array). Interview inputs and adversarial tests include the bad case, so the guarantee matters. The stack processes $10⁶$ random items in about 0.27 s in CPython.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Next greater, step by step', level: 'beginner',
      problem: [{ t: 'p', text: 'Run listing 1 on `[2, 1, 2, 4, 3]`. Show the stack (as values, with indices) after each step.' }],
      steps: [
        { text: '$i = 0$, $x = 2$: stack empty, push 0. Stack: `2(0)`.', state: S(['2']) },
        { text: '$i = 1$, $x = 1$: top value 2 is not $< 1$, push. Stack: `2(0) 1(1)`.', state: S(['2', '1']) },
        { text: '$i = 2$, $x = 2$: top 1 $< 2$, pop index 1, `ans[1] = 2`. Top 2 is not $< 2$ (equal), stop. Push 2. Stack: `2(0) 2(2)`.', state: S(['2', '2']) },
        { text: '$i = 3$, $x = 4$: pop index 2 (`ans[2] = 4`), pop index 0 (`ans[0] = 4`). Push 3. Stack: `4(3)`.', state: S(['4']) },
        { text: '$i = 4$, $x = 3$: 4 is not $< 3$, push. End: indices 3 and 4 keep $−1$. Answer `[4, 2, 4, -1, -1]`, with 3 pops and 5 pushes in total.', state: S(['4', '3']) },
      ],
      takeaway: 'An index leaves the stack exactly when its answer arrives; whatever is left at the end has no answer.',
    },
    {
      title: 'Sum of subarray minimums by contribution', level: 'easy',
      problem: [{ t: 'p', text: 'Compute the sum of subarray minimums of `[3, 1, 2, 4]` with the contribution formula, and check it against the list of subarrays.' }],
      steps: [
        { text: 'Neighbours (previous strictly smaller, next smaller-or-equal): index 0 (3): $L = −1$, $R = 1$. Index 1 (1): $L = −1$, $R = 4$. Index 2 (2): $L = 1$, $R = 4$. Index 3 (4): $L = 2$, $R = 4$.', state: A([3, 1, 2, 4]) },
        { text: 'Counts $(i − L)(R − i)$: $1 · 1 = 1$, $2 · 3 = 6$, $1 · 2 = 2$, $1 · 1 = 1$. They add to $10 = 4 · 5/2$, the number of subarrays: every subarray is counted once.' },
        { text: 'Contributions: $3 · 1 + 1 · 6 + 2 · 2 + 4 · 1 = 3 + 6 + 4 + 4 = 17$.' },
        { text: 'Check by listing: length 1: $3 + 1 + 2 + 4 = 10$; length 2: $min(3,1) + min(1,2) + min(2,4) = 1 + 1 + 2 = 4$; length 3: $1 + 1 = 2$; length 4: 1. Total $10 + 4 + 2 + 1 = 17$ ✓.' },
      ],
      takeaway: 'Sum over subarrays = sum over elements of value × number of subarrays it wins. The counts must add up to $n(n + 1)/2$; that is a cheap self-check.',
    },
    {
      title: 'Largest rectangle with the sentinel', level: 'medium',
      problem: [{ t: 'p', text: 'Run listing 4 on `[2, 1, 5, 6, 2, 3]` and list every rectangle it evaluates.' }],
      steps: [
        { text: '$i = 1$ (h 1): pop bar 0 (h 2), left $−1$: area $2 · 1 = 2$. Push 1. Then push 2 (5) and 3 (6).', state: A([2, 1, 5, 6, 2, 3], [0], { i: 1 }) },
        { text: '$i = 4$ (h 2): pop bar 3 (6), left 2: $6 · 1 = 6$. Pop bar 2 (5), left 1: $5 · 2 = 10$. Bar 1 (1) stays. Push 4, then push 5 (3).', state: A([2, 1, 5, 6, 2, 3], [2, 3], { left: 1, i: 4 }) },
        { text: 'Sentinel $i = 6$ (h 0): pop bar 5 (3), left 4: $3 · 1 = 3$. Pop bar 4 (2), left 1: $2 · 4 = 8$. Pop bar 1 (1), left $−1$: $1 · 6 = 6$.', state: A([2, 1, 5, 6, 2, 3], [2, 3, 4, 5], { left: 1 }) },
        { text: 'Best of $2, 6, 10, 3, 8, 6$: **10** (height 5 over bars 2–3). Six bars, six pops, seven pushes counting the sentinel.' },
      ],
      takeaway: 'Each popped bar is evaluated as the shortest bar of the widest rectangle around it; the sentinel makes sure every bar is popped.',
    },
    {
      title: 'Remove k digits', level: 'hard',
      problem: [{ t: 'p', text: 'Run listing 7 on `num = "1432219"`, $k = 3$, and explain each removal.' }],
      steps: [
        { text: '`1`: push. `4`: push (1 < 4). `3`: top 4 > 3, pop 4 ($k = 2$); push 3. Stack `1 3`. Removing the 4 makes the second digit 3 instead of 4.', state: S(['1', '3']) },
        { text: '`2`: top 3 > 2, pop ($k = 1$); top 1 < 2, push. Stack `1 2`. `2`: equal, push. Stack `1 2 2`.', state: S(['1', '2', '2']) },
        { text: '`1`: top 2 > 1, pop ($k = 0$). No removals left, so push 1. Stack `1 2 1`. `9`: push. Stack `1 2 1 9`.', state: S(['1', '2', '1', '9']) },
        { text: 'Result **"1219"**. Note the stack is not monotone at the end: once $k$ reaches 0 the greedy stops popping. Checking all $C(7, 3) = 35$ ways to remove three digits confirms 1219 is the minimum.' },
      ],
      takeaway: 'A monotonic stack can enforce a greedy rule ("never keep a larger digit before a smaller one") with a budget; each pop spends one removal.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Storing values instead of indices', blocks: [
      { t: 'p', text: 'With values on the stack you cannot write `ans[j]`, compute distances (daily temperatures) or widths (histogram), and duplicates become ambiguous. Store indices and read `a[stack[-1]]` for the value.' },
    ] },
    { kind: 'mistake', title: 'The wrong comparison for ties', blocks: [
      { t: 'p', text: '`<` versus `<=` changes the answer whenever values repeat: next strictly greater of `[2, 1, 2]` at index 0 is $−1$, next greater-or-equal is index 2. In contribution problems, using strict (or non-strict) on **both** sides double-counts (or misses) subarrays with repeated minimums: `[2, 2]` gives 8 or 4 instead of 6. Always test with duplicates.' },
    ] },
    { kind: 'mistake', title: 'Forgetting what is left on the stack', blocks: [
      { t: 'p', text: 'Indices still on the stack after the loop have no answer in that direction. Either initialise answers to the "none" value ($−1$, $n$, 0 days) or flush with a sentinel (histogram). Forgetting the flush is the classic histogram bug: `[1, 2, 3, 4, 5]` returns 0 instead of 9.' },
    ] },
    { kind: 'misconception', title: '"A while inside a for is O(n²)"', blocks: [
      { t: 'p', text: 'Count the pops, not the loops: each index is pushed once and popped at most once, so the inner loop runs at most $n$ times in total. State this in interviews; it is the whole complexity argument.' },
    ] },
    { kind: 'edge-case', title: 'Empty input, one element, all equal, sorted input', blocks: [
      { t: 'list', items: [
        'Empty and single-element arrays: the loop should simply return the "none" answers.',
        'All equal: with strict pops nothing is popped and the stack grows to $n$; with non-strict pops each element pops the previous one.',
        'Increasing input: every step pops exactly one index (next greater); decreasing input: nothing is popped until the end. Both are $O(n)$.',
        'Circular arrays: push only in the first pass. Pushing `i % n` again doubles the stack work for nothing, and pushing the raw `i` reads `a[i]` past the end of the array.',
      ] },
    ] },
    { kind: 'interview-pitfall', title: 'Not recognising the disguise', blocks: [
      { t: 'p', text: 'The signal is "for each element, the nearest element to the left or right that is larger or smaller", even when the story is about temperatures, stock prices, buildings with a view, car fleets or people in a queue. Say: "for each position I need the first larger value to the right; a monotonic stack gives all of them in $O(n)$ because each index is pushed and popped once." Then decide strictness from the statement.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'monotonic-stack', note: 'The chapter\'s pattern. Signals: next/previous greater or smaller, spans, "how many days until", histograms and rectangles, "sum over all subarrays of min/max", removing digits or letters to make the smallest result.' },
    { pattern: 'stack', note: 'The underlying LIFO structure ([Stacks](#stacks)); asteroid collision was a first monotonic stack.' },
    { pattern: 'two-pointers', note: 'Trapping rain water has a two-pointer solution in $O(1)$ space ([Two Pointers](#two-pointers)); the stack computes the same total by layers.' },
    { pattern: 'greedy', note: 'Remove $k$ digits and smallest distinct subsequence are greedy algorithms implemented with a stack ([Greedy](#greedy)).' },
    { pattern: 'matrix-traversal', note: 'Maximal rectangle turns each row of a grid into a histogram ([Grids and Matrices](#matrices)).' },
    { pattern: 'monotonic-queue', note: 'When the range is a sliding window, elements must also leave from the old end: a deque ([Monotonic Queue](#monotonic-queue)).' },
  ],

  // K — problems
  problems: [
    {
      id: 'monotonic-stack/next-greater-i', title: 'Next greater element I', level: 'beginner', patterns: ['monotonic-stack', 'hash-counting'],
      statement: [{ t: 'p', text: '`nums2` has distinct values, and `nums1` is a subset of `nums2`. For each `x` in `nums1`, find the first value to the right of `x` **in `nums2`** that is greater than `x`, or $−1$.' }],
      examples: [
        { input: 'nums1 = [4, 1, 2], nums2 = [1, 3, 4, 2]', output: '[-1, 3, -1]' },
        { input: 'nums1 = [2, 4], nums2 = [1, 2, 3, 4]', output: '[3, -1]' },
      ],
      constraints: ['$1 ≤ len(nums1) ≤ len(nums2) ≤ 1000$', 'values distinct, $0 ≤$ value $≤ 10⁴$'],
      hints: [
        'Finding `x` in `nums2` and scanning right is $O(mn)$.',
        'Compute the next greater of **every** value of `nums2` once.',
        'Values are distinct, so a dict from value to its next greater answers each query in $O(1)$.',
      ],
      bruteForce: {
        idea: 'For each query, locate it in `nums2` and scan to the right.',
        code: `def next_greater_element(nums1, nums2):
    out = []
    for x in nums1:
        j = nums2.index(x)
        ans = -1
        for y in nums2[j + 1:]:
            if y > x:
                ans = y
                break
        out.append(ans)
    return out`,
        time: '$O(m · n)$', space: '$O(n)$ for the slice',
      },
      optimized: {
        idea: 'One monotonic-stack pass over `nums2` into a dict, then look up each query.',
        code: `def next_greater_element(nums1, nums2):
    greater = {}
    stack = []                          # values waiting (distinct, so values are enough)
    for x in nums2:
        while stack and stack[-1] < x:
            greater[stack.pop()] = x
        stack.append(x)
    return [greater.get(x, -1) for x in nums1]`,
        time: '$O(m + n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'The loop is listing 1 over `nums2`, so by the correctness proof each popped value gets its first greater value to the right, and values never popped have none (`get` returns $−1$). Because values are distinct, a value identifies its position, so the stack can hold values and the dict can be keyed by value. Each value is pushed and popped at most once: $O(n)$, plus $O(1)$ per query.' },
      ],
      tests: [
        { input: 'next_greater_element([4, 1, 2], [1, 3, 4, 2])', expected: '[-1, 3, -1]' },
        { input: 'next_greater_element([2, 4], [1, 2, 3, 4])', expected: '[3, -1]' },
        { input: 'next_greater_element([5], [5])', expected: '[-1]' },
        { input: 'next_greater_element([3, 1], [3, 1, 2, 5])', expected: '[5, 2]' },
      ],
    },
    {
      id: 'monotonic-stack/daily-temperatures', title: 'Daily temperatures', level: 'easy', patterns: ['monotonic-stack'],
      statement: [{ t: 'p', text: 'For each day $i$ of `temps`, return how many days you have to wait after day $i$ for a strictly warmer temperature, or 0 if it never comes.' }],
      examples: [
        { input: 'temps = [73, 74, 75, 71, 69, 72, 76, 73]', output: '[1, 1, 4, 2, 1, 1, 0, 0]' },
        { input: 'temps = [30, 60, 90]', output: '[1, 1, 0]' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁵$', '$30 ≤ temps[i] ≤ 100$'],
      hints: [
        'This is next strictly greater, but the answer is a distance.',
        'Keep indices on the stack: the distance is `i - j` when `j` is popped by `i`.',
      ],
      bruteForce: {
        idea: 'Scan forward from each day.',
        code: `def daily_temperatures(temps):
    n = len(temps)
    out = [0] * n
    for i in range(n):
        for j in range(i + 1, n):
            if temps[j] > temps[i]:
                out[i] = j - i
                break
    return out`,
        time: '$O(n²)$ worst case', space: '$O(1)$ extra',
      },
      optimized: {
        idea: 'Monotonic stack of waiting days; record the distance at pop time.',
        code: `def daily_temperatures(temps):
    out = [0] * len(temps)
    stack = []                              # days waiting for a warmer day
    for i, t in enumerate(temps):
        while stack and temps[stack[-1]] < t:
            j = stack.pop()
            out[j] = i - j
        stack.append(i)
    return out`,
        time: '$O(n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Listing 1 with the answer replaced by the distance: the day that pops $j$ is the first strictly warmer day after $j$, so `i - j` is the wait. Days never popped keep 0. With temperatures limited to 30–100, the brute force is also fine on random data, but a long cooling streak (a decreasing sequence) makes it quadratic; the stack is $O(n)$ always.' },
      ],
      tests: [
        { input: 'daily_temperatures([73, 74, 75, 71, 69, 72, 76, 73])', expected: '[1, 1, 4, 2, 1, 1, 0, 0]' },
        { input: 'daily_temperatures([30, 60, 90])', expected: '[1, 1, 0]' },
        { input: 'daily_temperatures([50, 50, 50])', expected: '[0, 0, 0]' },
        { input: 'daily_temperatures([90, 80, 70, 100])', expected: '[3, 2, 1, 0]' },
      ],
    },
    {
      id: 'monotonic-stack/subarray-ranges', title: 'Sum of subarray ranges', level: 'medium', patterns: ['monotonic-stack'],
      statement: [{ t: 'p', text: 'The range of a subarray is its largest value minus its smallest. Return the sum of the ranges of all non-empty contiguous subarrays of `nums`, in $O(n)$.' }],
      examples: [
        { input: 'nums = [1, 2, 3]', output: '4', explanation: 'Ranges 0, 0, 0, 1, 1, 2.' },
        { input: 'nums = [1, 3, 3]', output: '4' },
        { input: 'nums = [4, -2, -3, 4, 1]', output: '59' },
      ],
      constraints: ['$1 ≤ n ≤ 1000$ (the $O(n)$ method handles $10⁵$)', '$−10⁹ ≤ nums[i] ≤ 10⁹$'],
      hints: [
        'Extending a subarray to the right updates its min and max in $O(1)$: an $O(n²)$ method.',
        'Sum of ranges = (sum of subarray maximums) − (sum of subarray minimums).',
        'Compute each sum by contribution with the tie rule (strict on one side, non-strict on the other).',
      ],
      bruteForce: {
        idea: 'For each start, extend right keeping a running min and max.',
        code: `def sub_array_ranges(nums):
    total = 0
    for i in range(len(nums)):
        lo = hi = nums[i]
        for j in range(i, len(nums)):
            lo = min(lo, nums[j])
            hi = max(hi, nums[j])
            total += hi - lo
    return total`,
        time: '$O(n²)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'Contribution twice: once for maximums, once for minimums.',
        code: `def sub_array_ranges(nums):
    n = len(nums)
    def total_of_extremes(better):
        # Sum over subarrays of the extreme value, where better(x, y) means x wins over y.
        left, right = [-1] * n, [n] * n
        stack = []
        for i, x in enumerate(nums):
            while stack and not better(nums[stack[-1]], x):   # top does not strictly win
                right[stack.pop()] = i
            left[i] = stack[-1] if stack else -1
            stack.append(i)
        return sum(nums[i] * (i - left[i]) * (right[i] - i) for i in range(n))
    sum_max = total_of_extremes(lambda x, y: x > y)
    sum_min = total_of_extremes(lambda x, y: x < y)
    return sum_max - sum_min`,
        time: '$O(n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'The sum of $max − min$ over subarrays splits into $Σ max − Σ min$. For minimums, `better` is "strictly smaller": a top that is not strictly smaller than $x$ is popped, giving next smaller-or-equal on the right and, from the top, previous strictly smaller on the left, which is listing 5\'s tie rule. For maximums the same code with "strictly larger" counts each subarray at its rightmost maximum. Each pass is $O(n)$ (each index pushed and popped once).' },
      ],
      tests: [
        { input: 'sub_array_ranges([1, 2, 3])', expected: '4' },
        { input: 'sub_array_ranges([1, 3, 3])', expected: '4' },
        { input: 'sub_array_ranges([4, -2, -3, 4, 1])', expected: '59' },
        { input: 'sub_array_ranges([7])', expected: '0' },
        { input: 'sub_array_ranges([2, 2, 2])', expected: '0' },
      ],
    },
    {
      id: 'monotonic-stack/remove-duplicate-letters', title: 'Smallest subsequence of distinct letters', level: 'medium', patterns: ['monotonic-stack', 'greedy'],
      statement: [{ t: 'p', text: 'Return the lexicographically smallest subsequence of `s` that contains every distinct letter of `s` exactly once.' }],
      examples: [
        { input: 's = "bcabc"', output: '"abc"' },
        { input: 's = "cbacdcbc"', output: '"acdb"' },
      ],
      constraints: ['$1 ≤ len(s) ≤ 10⁴$', 'lowercase English letters'],
      hints: [
        'Like remove $k$ digits: a larger letter before a smaller one should go, but only if you can still take it later.',
        'Record the last index of each letter. Pop the top if it is larger than the current letter **and** appears again later.',
        'Skip a letter that is already in the stack: keeping its earlier copy is never worse.',
      ],
      bruteForce: {
        idea: 'Try every subsequence that uses each distinct letter once and keep the smallest (exponential; small inputs only).',
        code: `from itertools import combinations

def smallest_subsequence(s):
    k = len(set(s))
    best = None
    for idx in combinations(range(len(s)), k):
        t = ''.join(s[i] for i in idx)
        if len(set(t)) == k and (best is None or t < best):
            best = t
    return best`,
        time: '$O(C(n, k) · k)$, exponential', space: '$O(n)$',
      },
      optimized: {
        idea: 'Monotonic stack of letters with a "still available later" condition on popping.',
        code: `def smallest_subsequence(s):
    last = {c: i for i, c in enumerate(s)}     # last index of each letter
    stack, in_stack = [], set()
    for i, c in enumerate(s):
        if c in in_stack:
            continue
        while stack and stack[-1] > c and last[stack[-1]] > i:
            in_stack.discard(stack.pop())      # it can be taken again later
        stack.append(c)
        in_stack.add(c)
    return ''.join(stack)`,
        time: '$O(n)$', space: '$O(σ)$ for an alphabet of $σ$ letters',
      },
      whyItWorks: [
        { t: 'p', text: '**Invariant:** the stack is the smallest valid way to start the answer using the letters seen so far, under the constraint that every letter still has to appear. When `c` arrives and the top `t > c` occurs again later, replacing the current position of `t` by `c` makes the result smaller at that position, and `t` can still be placed later, so popping is safe (the remove-$k$-digits exchange argument). If `t` does not occur later, it must stay, and nothing below it can be popped either. A letter already in the stack is skipped: its earlier copy is followed only by letters that were not worth popping it for, so moving it later cannot help. Each letter is pushed and popped at most once per occurrence: $O(n)$.' },
      ],
      tests: [
        { input: "smallest_subsequence('bcabc')", expected: "'abc'" },
        { input: "smallest_subsequence('cbacdcbc')", expected: "'acdb'" },
        { input: "smallest_subsequence('a')", expected: "'a'" },
        { input: "smallest_subsequence('abacb')", expected: "'abc'" },
        { input: "smallest_subsequence('edebbed')", expected: "'bed'" },
      ],
    },
    {
      id: 'monotonic-stack/maximal-rectangle', title: 'Maximal rectangle of 1s', level: 'hard', patterns: ['monotonic-stack', 'matrix-traversal'],
      statement: [{ t: 'p', text: 'Given a binary matrix of `"0"` and `"1"` characters, return the area of the largest rectangle containing only `"1"`s.' }],
      examples: [
        { input: 'matrix = [["1","0","1","0","0"], ["1","0","1","1","1"], ["1","1","1","1","1"], ["1","0","0","1","0"]]', output: '6' },
        { input: 'matrix = [["0"]]', output: '0' },
      ],
      constraints: ['$1 ≤ R, C ≤ 200$'],
      hints: [
        'Checking every rectangle is $O(R²C²)$ even with prefix sums.',
        'Fix the bottom row of the rectangle. For each column, how many consecutive 1s end at that row?',
        'Those counts are a histogram. The answer is the largest histogram rectangle over all rows.',
      ],
      bruteForce: {
        idea: 'Try every pair of corners and test with a 2D prefix sum.',
        code: `def maximal_rectangle(matrix):
    R, C = len(matrix), len(matrix[0])
    S = [[0] * (C + 1) for _ in range(R + 1)]
    for r in range(R):
        for c in range(C):
            S[r + 1][c + 1] = (matrix[r][c] == '1') + S[r][c + 1] + S[r + 1][c] - S[r][c]
    best = 0
    for r1 in range(R):
        for r2 in range(r1, R):
            for c1 in range(C):
                for c2 in range(c1, C):
                    area = (r2 - r1 + 1) * (c2 - c1 + 1)
                    ones = S[r2 + 1][c2 + 1] - S[r1][c2 + 1] - S[r2 + 1][c1] + S[r1][c1]
                    if ones == area:
                        best = max(best, area)
    return best`,
        time: '$O(R²C²)$', space: '$O(RC)$',
      },
      optimized: {
        idea: 'Row by row, update column heights and run the histogram stack.',
        code: `def maximal_rectangle(matrix):
    C = len(matrix[0])
    heights = [0] * C
    best = 0
    for row in matrix:
        for c in range(C):
            heights[c] = heights[c] + 1 if row[c] == '1' else 0
        stack = []
        for i, h in enumerate(heights + [0]):        # histogram pass with a sentinel
            while stack and heights[stack[-1]] >= h:
                top = stack.pop()
                left = stack[-1] if stack else -1
                best = max(best, heights[top] * (i - left - 1))
            stack.append(i)
    return best`,
        time: '$O(RC)$', space: '$O(C)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Every all-1 rectangle has a bottom row $r$. In that row, column $c$ has `heights[c]` consecutive 1s ending at $r$, so a rectangle with bottom row $r$, columns $c1 … c2$ and height $t$ consists of 1s exactly when $t ≤ min(heights[c1..c2])$. The largest such rectangle is the largest rectangle under the histogram `heights`, which the stack pass finds (section D proof). Taking the best over all rows covers every rectangle. Updating heights is $O(C)$ per row and so is the histogram pass: $O(RC)$ in total.' },
      ],
      tests: [
        { input: "maximal_rectangle([['1','0','1','0','0'], ['1','0','1','1','1'], ['1','1','1','1','1'], ['1','0','0','1','0']])", expected: '6' },
        { input: "maximal_rectangle([['0']])", expected: '0' },
        { input: "maximal_rectangle([['1']])", expected: '1' },
        { input: "maximal_rectangle([['1', '1'], ['1', '1']])", expected: '4' },
        { input: "maximal_rectangle([['0', '1'], ['1', '0']])", expected: '1' },
      ],
    },
    {
      id: 'monotonic-stack/132-pattern', title: '132 pattern', level: 'interview', patterns: ['monotonic-stack'],
      statement: [{ t: 'p', text: 'Return `True` if there are indices $i < j < k$ with $nums[i] < nums[k] < nums[j]$ (a "132" shape), and argue that your method finds one whenever one exists.' }],
      examples: [
        { input: 'nums = [1, 2, 3, 4]', output: 'False' },
        { input: 'nums = [3, 1, 4, 2]', output: 'True', explanation: '1, 4, 2.' },
        { input: 'nums = [-1, 3, 2, 0]', output: 'True' },
      ],
      constraints: ['$1 ≤ n ≤ 2 × 10⁵$', '$−10⁹ ≤ nums[i] ≤ 10⁹$'],
      hints: [
        'Fix $j$ as the "3". You want the smallest value to its left, and some value to its right that lies strictly between.',
        'Scan from the right with a stack of candidates for the "3". Whenever the current value pops smaller values, each popped value is a valid "2" with a larger "3" (the current value) to its left; remember the largest such "2".',
        'If the current value is below that remembered "2", you have found the "1".',
      ],
      bruteForce: {
        idea: 'For each $j$, track the minimum to its left, then look for a $k$ to its right in between.',
        code: `def find_132_pattern(nums):
    n = len(nums)
    low = float('inf')                      # min of nums[0..j-1]
    for j in range(n):
        for k in range(j + 1, n):
            if low < nums[k] < nums[j]:
                return True
        low = min(low, nums[j])
    return False`,
        time: '$O(n²)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'Right-to-left monotonic stack; `two` is the largest popped value, a "2" with a larger "3" before it.',
        code: `def find_132_pattern(nums):
    stack = []                     # candidates for the "3", non-increasing upward
    two = float('-inf')            # best "2" so far: a value with a larger value to its left
    for x in reversed(nums):
        if x < two:
            return True            # x is the "1"
        while stack and stack[-1] < x:
            two = stack.pop()      # x is a "3" for the popped value
        stack.append(x)
    return False`,
        time: '$O(n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Soundness.** `two` is only ever set to a value $v = nums[k]$ popped by some $x = nums[j]$ with $j < k$ and $v < nums[j]$. If a later (further left) $nums[i] < two$, then $i < j < k$ and $nums[i] < nums[k] < nums[j]$: a real 132 pattern.' },
        { t: 'p', text: '**`two` never decreases.** After each step every stack value is at least `two` (popped values are below $x$, so `two` $< x$, and what remains is $≥ x$), so any later pop yields a value $≥$ the current `two`.' },
        { t: 'p', text: '**Completeness.** Suppose $i < j < k$ is a pattern. If $nums[k]$ was popped before $j$ is processed, then `two` $≥ nums[k]$ already. Otherwise $nums[k]$ is on the stack when $j$ is processed; everything above it is $≤ nums[k] < nums[j]$, so $j$ pops all of it and then $nums[k]$, and `two` $≥ nums[k]$. Either way, when $i$ is reached (or earlier), `two` $≥ nums[k] > nums[i]$, so the method returns `True`. Each value is pushed and popped once: $O(n)$. ∎' },
      ],
      tests: [
        { input: 'find_132_pattern([1, 2, 3, 4])', expected: 'False' },
        { input: 'find_132_pattern([3, 1, 4, 2])', expected: 'True' },
        { input: 'find_132_pattern([-1, 3, 2, 0])', expected: 'True' },
        { input: 'find_132_pattern([1, 0, 1, -4, -3])', expected: 'False' },
        { input: 'find_132_pattern([3, 5, 0, 3, 4])', expected: 'True' },
        { input: 'find_132_pattern([1, 1, 1])', expected: 'False' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'trace', id: 'kc-trace', prompt: [{ t: 'p', text: 'What does this print?' }], code: `a = [4, 5, 2, 25]
ans = [-1] * len(a)
stack = []
for i, x in enumerate(a):
    while stack and a[stack[-1]] < x:
        ans[stack.pop()] = x
    stack.append(i)
print(ans, stack)`, answer: '[5, 25, 25, -1] [3]',
        why: '5 pops 4; 2 waits; 25 pops 2 and then 5. Only index 3 is left on the stack.' },
      { type: 'truefalse', id: 'kc-amortized', prompt: [{ t: 'p', text: 'The next-greater loop is $O(n)$ even though one iteration of the outer loop can pop $n − 1$ indices.' }], answer: true, why: 'Each index is pushed once and popped at most once, so all iterations of the inner loop together pop at most $n$ times.' },
      { type: 'mcq', id: 'kc-previous', prompt: [{ t: 'p', text: 'Scanning left to right, how do you read the **previous strictly greater** element of `a[i]`?' }], options: [
        { text: 'Pop while `a[top] <= a[i]`; then the top (if any) is the answer.', correct: true, why: 'Everything not strictly greater is removed; the nearest remaining earlier element is strictly greater.' },
        { text: 'Pop while `a[top] < a[i]`; the popped elements are the answers.', correct: false, why: 'Popped elements get their **next** greater-or-equal (`a[i]`), not `a[i]`\'s previous greater; and an equal top would stay and be reported as "greater".' },
        { text: 'Pop while `a[top] > a[i]`; then read the top.', correct: false, why: 'That leaves smaller-or-equal elements: it gives the previous smaller-or-equal.' },
        { text: 'It needs a right-to-left scan.', correct: false, why: 'A right-to-left scan gives **next** elements from the top; previous ones come from a left-to-right scan.' },
      ] },
    ],
    mcqs: [
      { type: 'mcq', id: 'mcq-ties', prompt: [{ t: 'p', text: 'Sum of subarray minimums of `[2, 2]` (correct answer 6). A version uses previous strictly smaller **and** next strictly smaller. What does it return?' }], options: [
        { text: '8: both 2s count `[2, 2]` as theirs.', correct: true, why: 'Index 0 gets $1 · 2$ subarrays and index 1 gets $2 · 1$: $2 · 2 + 2 · 2 = 8$.' },
        { text: '6: ties do not matter for sums.', correct: false, why: 'They do: the tie rule decides who owns subarrays with repeated minimums.' },
        { text: '4: nobody counts `[2, 2]`.', correct: false, why: 'That happens with non-strict comparisons on both sides.' },
        { text: '2.', correct: false, why: 'Each single-element subarray alone already contributes 2 + 2.' },
      ] },
      { type: 'complexity', id: 'cx-histogram', prompt: [{ t: 'p', text: 'The one-pass histogram algorithm with a sentinel, for $n$ bars:' }], options: [
        { text: '$O(n)$ time, $O(n)$ space', correct: true, why: 'Each bar is pushed once and popped once; the stack can hold all bars (increasing heights).' },
        { text: '$O(n log n)$ time', correct: false, why: 'There is no sorting or halving; pops are amortized $O(1)$.' },
        { text: '$O(n²)$ time', correct: false, why: 'That is the brute force that tries every range.' },
        { text: '$O(n)$ time, $O(1)$ space', correct: false, why: 'The stack itself is $O(n)$ in the worst case.' },
      ] },
      { type: 'mcq', id: 'mcq-circular', prompt: [{ t: 'p', text: 'After both passes of the circular next-greater loop, which indices can still be on the stack?' }], options: [
        { text: 'Only indices holding the maximum value: nothing anywhere is strictly larger.', correct: true, why: 'Any other index has a strictly larger element within the next $n − 1$ positions around the circle, which the second pass reaches, so it is popped.' },
        { text: 'None: the second pass always empties the stack.', correct: false, why: 'The maximum is never popped, because nothing is strictly greater than it.' },
        { text: 'Indices whose next greater element is to their left.', correct: false, why: 'Those are exactly what the second pass answers.' },
        { text: 'Only the last index.', correct: false, why: 'The last index can be answered in the second pass (by the first element, for example).' },
      ] },
      { type: 'mcq', id: 'mcq-sentinel', prompt: [{ t: 'p', text: 'You drop the `+ [0]` sentinel from listing 4 and change nothing else. What does `largest_rectangle([1, 2, 3, 4, 5])` return?' }], options: [
        { text: '0: no bar is ever popped, so no rectangle is evaluated.', correct: true, why: 'Increasing heights never trigger the pop condition; the sentinel is what flushes them (the answer should be 9).' },
        { text: '9, the same as before.', correct: false, why: 'Only popped bars are evaluated, and nothing is popped.' },
        { text: '5: only the last bar.', correct: false, why: 'Not even the last bar is evaluated.' },
        { text: '15, the sum of the heights.', correct: false, why: 'No rectangle has that area; the sum is not computed anywhere.' },
      ] },
      { type: 'mcq', id: 'mcq-water', prompt: [{ t: 'p', text: 'Trapping rain water: which statement about the two methods is right?' }], options: [
        { text: 'Two pointers add water column by column in $O(1)$ space; the stack adds horizontal layers in $O(n)$ space and also works when bars arrive one at a time.', correct: true, why: 'Same total, different decomposition.' },
        { text: 'The stack is $O(n log n)$.', correct: false, why: 'Each bar is popped at most once: $O(n)$.' },
        { text: 'The stack method is wrong when heights repeat.', correct: false, why: 'Equal heights give layers of depth 0, which add nothing.' },
        { text: 'Two pointers need the heights sorted.', correct: false, why: 'They use the running maxima from both ends, not sortedness.' },
      ] },
    ],
    conceptual: [
      { id: 'con-proof', question: 'Prove that the next-greater stack algorithm assigns each index its first strictly greater element to the right, and that it runs in O(n).',
        modelAnswer: [{ t: 'p', text: 'Invariant: the stack holds increasing indices with non-increasing values, exactly the indices seen so far without a greater element after them. If $j$ is popped at $i$, then $a[j] < a[i]$; if some $k$ in $(j, i)$ had $a[k] > a[j]$, then at step $k$ every entry above $j$ (values $≤ a[j] < a[k]$) and then $j$ itself would have been popped, so $j$ could not still be waiting at $i$. Hence $a[i]$ is the first greater element. An index left at the end would have been popped at its first greater element if it had one, so $−1$ is right. Time: each index is pushed once and popped at most once, so the inner loop runs at most $n$ times in total: $O(n)$ (potential $Φ$ = stack size gives amortized cost 2 per step).' }],
        rubric: ['States the invariant (order + meaning).', 'Contradiction argument for the first greater element.', 'Aggregate or potential argument for $O(n)$.'] },
      { id: 'con-contribution', question: 'Explain the contribution technique for the sum of subarray minimums, including why one side must be strict and the other non-strict.',
        modelAnswer: [{ t: 'p', text: 'Rewrite the sum over subarrays of $min$ as $Σ a[i] · cᵢ$ over indices, where $cᵢ$ is the number of subarrays whose minimum is attributed to $i$. With $L$ = previous strictly smaller and $R$ = next smaller-or-equal, $i$ owns the subarrays starting in $(L, i]$ and ending in $[i, R)$: $cᵢ = (i − L)(R − i)$. In each of them, everything left of $i$ is $≥ a[i]$ and everything right of $i$ is $> a[i]$, so $i$ is the rightmost minimum; every subarray has exactly one rightmost minimum, so it is counted once. With strict on both sides, every copy of a repeated minimum owns the subarray (double count: `[2, 2]` gives 8); with non-strict on both, none does (4 instead of 6). One stack pass computes $L$ and $R$, so the total is $O(n)$.' }],
        rubric: ['Rewriting the sum per element.', 'Formula $(i − L)(R − i)$.', 'Tie rule justified (rightmost minimum) with a counterexample.'] },
      { id: 'con-histogram', question: 'Why does the one-pass histogram algorithm find the largest rectangle even though a bar popped by an equal bar gets too small a width?',
        modelAnswer: [{ t: 'p', text: 'Take an optimal rectangle of height $H$ over $[s, e]$, maximal so the bars just outside are lower than $H$ (or absent). Let $j$ be the rightmost bar in $[s, e]$ with height exactly $H$. Bars right of $j$ inside the range are taller than $H$, so none of them pops $j$; bar $e + 1$ (or the sentinel) is lower, so it pops $j$, giving right boundary $e + 1$. After popping, the top is the previous strictly lower bar, which is $s − 1$ because all bars in $[s, j)$ are $≥ H$. So the algorithm evaluates $H(e − s + 1)$ for $j$. Other bars of height $H$ in the range may be evaluated with smaller widths, but the maximum is still found.' }],
        rubric: ['Chooses the rightmost minimum bar.', 'Shows its boundaries are exactly $s − 1$ and $e + 1$.', 'Explains why narrower evaluations are harmless.'] },
    ],
    codingExercises: [
      { id: 'ex-prev-greater', prompt: [{ t: 'p', text: 'Write `previous_greater(a)`: for each index, the nearest value to its **left** that is strictly greater, or $−1$. One left-to-right pass.' }],
        starterCode: `def previous_greater(a):
    # your code here
    pass`,
        solution: `def previous_greater(a):
    out = []
    stack = []                        # values, strictly decreasing upward
    for x in a:
        while stack and stack[-1] <= x:
            stack.pop()               # not strictly greater: can never be anyone's answer again
        out.append(stack[-1] if stack else -1)
        stack.append(x)
    return out`,
        tests: [
          { input: 'previous_greater([10, 4, 2, 20, 40, 12, 30])', expected: '[-1, 10, 4, -1, -1, 40, 40]' },
          { input: 'previous_greater([5, 5, 5])', expected: '[-1, -1, -1]' },
          { input: 'previous_greater([])', expected: '[]' },
          { input: 'previous_greater([3, 1, 2])', expected: '[-1, 3, 3]' },
        ] },
      { id: 'ex-final-prices', prompt: [{ t: 'p', text: 'Item $i$ costs `prices[i]`. If there is a later item $j > i$ with `prices[j] <= prices[i]`, the first such item\'s price is taken off item $i$\'s price. Write `final_prices(prices)` in $O(n)$.' }],
        starterCode: `def final_prices(prices):
    # your code here
    pass`,
        solution: `def final_prices(prices):
    out = prices[:]
    stack = []                        # indices waiting for a smaller-or-equal price
    for i, p in enumerate(prices):
        while stack and prices[stack[-1]] >= p:
            j = stack.pop()
            out[j] = prices[j] - p
        stack.append(i)
    return out`,
        tests: [
          { input: 'final_prices([8, 4, 6, 2, 3])', expected: '[4, 2, 4, 2, 3]' },
          { input: 'final_prices([1, 2, 3, 4, 5])', expected: '[1, 2, 3, 4, 5]' },
          { input: 'final_prices([10, 1, 1, 6])', expected: '[9, 0, 1, 6]' },
        ] },
      { id: 'ex-width-ramp', prompt: [{ t: 'p', text: 'A ramp is a pair $i < j$ with `a[i] <= a[j]`; its width is $j − i$. Write `max_width_ramp(a)` returning the largest width (0 if there is none) in $O(n)$. Hint: only indices that are smaller than everything before them can be the best left end.' }],
        starterCode: `def max_width_ramp(a):
    # your code here
    pass`,
        solution: `def max_width_ramp(a):
    stack = []                        # left-end candidates: strictly decreasing values
    for i, x in enumerate(a):
        if not stack or a[stack[-1]] > x:
            stack.append(i)
    best = 0
    for j in range(len(a) - 1, -1, -1):          # right ends from the far right
        while stack and a[stack[-1]] <= a[j]:
            best = max(best, j - stack.pop())    # no later j can beat this for that i
    return best`,
        tests: [
          { input: 'max_width_ramp([6, 0, 8, 2, 1, 5])', expected: '4' },
          { input: 'max_width_ramp([9, 8, 1, 0, 1, 9, 4, 0, 4, 1])', expected: '7' },
          { input: 'max_width_ramp([5, 4, 3])', expected: '0' },
          { input: 'max_width_ramp([1, 1])', expected: '1' },
        ] },
    ],
    masteryChallenge: {
      id: 'monotonic-stack/visible-people', title: 'Number of visible people in a queue', level: 'interview', patterns: ['monotonic-stack'],
      statement: [{ t: 'p', text: '$n$ people stand in a row facing right, with **distinct** heights. Person $i$ can see person $j > i$ if everyone strictly between them is shorter than **both** of them. Return, for every person, how many people they can see. Aim for $O(n)$ and prove it correct.' }],
      examples: [
        { input: 'heights = [10, 6, 8, 5, 11, 9]', output: '[3, 1, 2, 1, 1, 0]', explanation: 'Person 0 (10) sees 6, 8 and 11; 5 and 9 are hidden.' },
        { input: 'heights = [5, 1, 2, 3, 10]', output: '[4, 1, 1, 1, 0]' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁵$', 'heights distinct, $1 ≤$ height $≤ 10⁵$'],
      hints: [
        'Which people to the right of $i$ can $i$ see? Each visible person must be taller than everyone between.',
        'They are the "record setters" of the part to the right of $i$, read left to right, up to and including the first person taller than $i$.',
        'Scan from the right with a stack that is decreasing from bottom to top. For person $i$, pop everyone shorter (each is visible), then count one more if someone is left (the first taller person).',
      ],
      bruteForce: {
        idea: 'For each pair, check the people in between, keeping a running maximum.',
        code: `def can_see_persons_count(heights):
    n = len(heights)
    out = [0] * n
    for i in range(n):
        tallest_between = 0
        for j in range(i + 1, n):
            if tallest_between < min(heights[i], heights[j]):
                out[i] += 1
            tallest_between = max(tallest_between, heights[j])
            if tallest_between > heights[i]:
                break                    # nobody further right is visible
    return out`,
        time: '$O(n²)$', space: '$O(1)$ extra',
      },
      optimized: {
        idea: 'Right-to-left monotonic stack; each person counts the people they pop plus the first taller one.',
        code: `def can_see_persons_count(heights):
    n = len(heights)
    out = [0] * n
    stack = []                           # heights to the right, decreasing upward
    for i in range(n - 1, -1, -1):
        h = heights[i]
        while stack and stack[-1] < h:
            stack.pop()                  # shorter than i: visible to i, hidden from everyone left of i
            out[i] += 1
        if stack:
            out[i] += 1                  # the first person taller than i
        stack.append(h)
    return out`,
        time: '$O(n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Who $i$ sees.** Build a chain to the right of $i$: its first member is person $i + 1$, and each next member is the first person after the previous member who is taller than that member. A person $j > i$ who is not in the chain has a taller chain member somewhere between $i$ and $j$, so $i$ cannot see them. A chain member is taller than everyone between $i$ and them (that is how the chain is built), so $i$ sees a chain member exactly when no **earlier** chain member is taller than $h[i]$. So $i$ sees the chain members shorter than $h[i]$, plus the first chain member taller than $h[i]$ if there is one.' },
        { t: 'p', text: '**The stack is the chain.** Invariant: before processing $i$, the stack holds exactly the chain of $i + 1$ (as defined above, starting at $i + 1$), with $i + 1$ on top and heights increasing downward. Processing $i$ pops the chain members shorter than $h[i]$ (they are on top) and counts them, counts one more if a taller member remains, and pushes $h[i]$. The new stack is $i$ followed by the chain members taller than $h[i]$, which is exactly the chain of $i$. Popped people are hidden from everyone further left by $i$ itself, who is taller, so discarding them is safe. Heights are distinct, so "shorter" and "taller" cover every case. Each person is pushed once and popped at most once: $O(n)$. ∎' },
      ],
      tests: [
        { input: 'can_see_persons_count([10, 6, 8, 5, 11, 9])', expected: '[3, 1, 2, 1, 1, 0]' },
        { input: 'can_see_persons_count([5, 1, 2, 3, 10])', expected: '[4, 1, 1, 1, 0]' },
        { input: 'can_see_persons_count([7])', expected: '[0]' },
        { input: 'can_see_persons_count([1, 2, 3])', expected: '[1, 1, 0]' },
        { input: 'can_see_persons_count([3, 2, 1])', expected: '[1, 1, 0]' },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      '**Monotonic stack:** a stack of indices kept sorted by value; each new element first pops everything that breaks the order. Popped indices get their **next** answer (the new element); the top after popping is the new element\'s **previous** answer.',
      '**Correctness:** an index waits until the first element that beats it; anything between would have popped it earlier. Indices left at the end have no answer.',
      '**$O(n)$:** each index is pushed once and popped at most once (aggregate), or $Φ$ = stack size (potential). Brute force is $Θ(n²)$ on a decreasing array (11.9 s vs 0.003 s at $2 × 10⁴$).',
      '**Variants:** pop on `<` for next strictly greater, `<=` for next greater-or-equal, `>`/`>=` for smaller. Decide strictness from the problem and test duplicates.',
      '**Circular:** loop `range(2 * n)` with `a[i % n]`, push only when `i < n`.',
      '**Contribution:** the sum of subarray minimums is $Σ a[i] · (i − L)(R − i)$ with previous **strictly** smaller and next smaller-**or-equal** (each subarray counted at its rightmost minimum). Ranges = maxes − mins.',
      '**Histogram:** pop bars $≥ h$; width $i − left − 1$; a 0 sentinel flushes. Maximal rectangle = a histogram per row. **Rain water:** layers between walls (two pointers do columns in $O(1)$ space).',
      '**Greedy:** remove $k$ digits pops a larger digit before a smaller one; smallest distinct subsequence pops only letters that appear again.',
    ],
    complexity: [
      { operation: 'any nearest greater/smaller variant', worst: '$Θ(n)$', space: '$O(n)$', why: 'Each index pushed and popped at most once.' },
      { operation: 'histogram / contribution sums', worst: '$Θ(n)$', space: '$O(n)$', why: 'One or two neighbour passes.' },
      { operation: 'maximal rectangle', worst: '$Θ(RC)$', space: '$O(C)$', why: 'A histogram per row.' },
    ],
    templates: [
      { id: 'tpl-next', title: 'Next greater (answer at pop time)', code: `ans = [-1] * len(a)
stack = []                            # indices
for i, x in enumerate(a):
    while stack and a[stack[-1]] < x: # < : strictly greater;  <= : greater or equal
        ans[stack.pop()] = x          # or i - j for a distance, or i for an index
    stack.append(i)` },
      { id: 'tpl-prev', title: 'Previous strictly smaller (answer from the top)', code: `left = []
stack = []
for i, x in enumerate(a):
    while stack and a[stack[-1]] >= x:
        stack.pop()
    left.append(stack[-1] if stack else -1)
    stack.append(i)` },
      { id: 'tpl-contribution', title: 'Contribution: sum over subarrays of the minimum', code: `left, right = [-1] * n, [n] * n
stack = []
for i, x in enumerate(a):
    while stack and a[stack[-1]] >= x:
        right[stack.pop()] = i               # next smaller-or-equal
    left[i] = stack[-1] if stack else -1     # previous strictly smaller
    stack.append(i)
total = sum(a[i] * (i - left[i]) * (right[i] - i) for i in range(n))` },
      { id: 'tpl-histogram', title: 'Largest rectangle in a histogram', code: `stack, best = [], 0
for i, h in enumerate(heights + [0]):
    while stack and heights[stack[-1]] >= h:
        top = stack.pop()
        left = stack[-1] if stack else -1
        best = max(best, heights[top] * (i - left - 1))
    stack.append(i)` },
    ],
  },

  flashcards: [
    { id: 'fc-what', front: 'What is a monotonic stack?', back: 'A stack of indices whose values stay sorted; each push first pops the entries that would break the order.' },
    { id: 'fc-next', front: 'Next greater: when is j answered?', back: 'When it is popped: the element that pops it is its first strictly greater element to the right.' },
    { id: 'fc-prev', front: 'Previous smaller: where is the answer?', back: 'The top of the stack after popping every value $≥ x$.' },
    { id: 'fc-amortized', front: 'Why O(n)?', back: 'Each index is pushed once and popped at most once: at most $2n$ stack operations.' },
    { id: 'fc-strict', front: '`<` vs `<=` in the pop?', back: '`<`: next strictly greater (equal values wait together). `<=`: next greater-or-equal.' },
    { id: 'fc-circular', front: 'Circular next greater?', back: '`for i in range(2 * n)`, `x = a[i % n]`, push only if `i < n`.' },
    { id: 'fc-contribution', front: 'Sum of subarray minimums?', back: '$Σ a[i] (i − L)(R − i)$, $L$ previous strictly smaller, $R$ next smaller-or-equal.' },
    { id: 'fc-ties', front: 'Why asymmetric strictness?', back: 'Each subarray is counted at its rightmost minimum; both strict double-counts, both non-strict misses.' },
    { id: 'fc-histogram', front: 'Histogram width when popping top?', back: '$i − left − 1$, where `left` is the new top (previous lower bar) or $−1$.' },
    { id: 'fc-sentinel', front: 'Why the 0 sentinel?', back: 'It pops every remaining bar at the end; without it increasing histograms evaluate nothing.' },
    { id: 'fc-rain', front: 'Rain water with a stack?', back: 'Pop the floor; walls are the new top and the current bar; add width × (min wall − floor).' },
    { id: 'fc-remove-k', front: 'Remove k digits rule?', back: 'Pop while the top is larger than the next digit and removals remain; trim the end; strip zeros.' },
  ],
};
