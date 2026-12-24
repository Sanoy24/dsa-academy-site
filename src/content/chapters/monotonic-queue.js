// Chapter 44 · Monotonic Queue. Data only (schema v1).
// Chapter 18 (queues-and-deques) owns `collections.deque`; chapter 38 (sliding-window) explained why a
// window cannot track its maximum by subtraction and promised the deque; chapter 26 (heaps) solved
// window maximum with a lazy-deletion heap in O(n log n); chapter 14 (amortized-analysis) built a
// max-queue from two stacks; chapter 43 (monotonic-stack) owns the domination idea and the
// "pushed once, popped once" bound. This chapter adds removal from the old end: the window-maximum
// deque with its invariant proof, a general MaxQueue (and why ties need `<`), two deques for
// max − min windows, shortest subarray with sum ≥ k when items can be negative (prefix sums from
// chapter 40 + an increasing deque, both pop rules proved), and deques inside DP recurrences [Advanced].

const A = (values, highlight = [], pointers = {}) => ({ kind: 'array', values, highlight, pointers });
const Q = (values) => ({ kind: 'queue', values });

const WIN = [1, 3, -1, -3, 5, 3, 6, 7];

export default {
  schemaVersion: 1,
  id: 'monotonic-queue',

  // A — objectives
  objectives: [
    'Compute the **maximum (or minimum) of every window** of size $k$ in $O(n)$ with a deque of indices whose values decrease from front to back, and prove that the front is always the window\'s maximum.',
    'Explain the two removal rules: **expire from the front** (the index left the window) and **dominate from the back** (a newer, at-least-as-large value makes an older one useless), and why each index is pushed once and popped at most once.',
    'Build a general **max-queue** (push, pop, max in amortized $O(1)$) and choose the tie rule that keeps it correct with duplicates.',
    'Combine deques with the variable windows of [Sliding Window](#sliding-window): longest subarray with $max − min ≤$ limit, counting such subarrays.',
    'Solve **shortest subarray with sum $≥ k$ when items can be negative** with prefix sums and an increasing deque, proving both pop rules.',
    'Use a deque to speed up recurrences of the form $best[i] = value[i] + max(best[i − k … i − 1])$ from $O(nk)$ to $O(n)$. [Advanced]',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'queues-and-deques': 'You need `collections.deque`: `append`, `pop` (back), `popleft` (front), `dq[0]` and `dq[-1]`, all $O(1)$. A plain list would make `pop(0)` $O(n)$.',
    'sliding-window': 'You need the fixed window (add `a[r]`, drop `a[r − k]`) and the variable window (grow `r`, shrink `l` while invalid), the shrink-safe condition that makes the longest template correct, and the reason window maxima did not fit: max has no inverse, so the new maximum is unknown when the old one leaves.',
    'monotonic-stack': 'You need the waiting-index idea: pop from the top every index that the new element beats, push the new index, and the amortized bound (each index pushed once, popped at most once). A monotonic queue is the same structure with one more exit at the old end.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'A rowing club picks the strongest of the last $k$ members to join, every time someone joins. Notice who can **never** be picked again: anyone who joined before a stronger member. The stronger member stays in the group at least as long as they do (members leave in the order they joined), so the older, weaker member is useless from that moment on. The only people worth remembering are those **stronger than everyone who joined after them**, and they form a line ordered from strongest (oldest) to weakest (newest). The strongest of the group is always at the front of that line, unless they have just left the group.' },
    { t: 'p', text: 'That line is a **monotonic queue**: a deque that removes dominated values from the back, like the monotonic stack, and also removes **expired** values from the front, because a sliding window forgets its oldest items. It gives the maximum of every window in $O(n)$ total, whatever $k$ is. Measured in CPython on $10⁵$ numbers with $k = 10⁴$: taking `max` of every window slice took **19.9 s**, a lazy-deletion heap ([Heaps](#heaps)) **0.076 s**, and the deque **0.057 s**.' },
    { t: 'predict', prompt: 'For `[1, 3, -1, -3, 5, 3, 6, 7]` and $k = 3$, what is the maximum of the window that starts at index 2 (items −1, −3, 5)?', accept: ['5'], numeric: true, placeholder: 'a number', explain: '**5**. All six window maxima are `[3, 3, 5, 5, 6, 7]`. When the 5 arrives, the −1 and −3 before it can never be a window maximum again: they will leave before 5 does.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'why', title: 'Why window maximum needs a new structure', label: 'essential',
      blocks: [
        { t: 'p', text: '**Problem.** Given `nums` and $1 ≤ k ≤ n$, return the maximum of each window `nums[i − k + 1 … i]` for $i = k − 1 … n − 1$. A sum window updates by adding the new item and subtracting the old one. A maximum cannot be updated that way: when the current maximum leaves, nothing in a single number tells you the next largest ([Sliding Window](#sliding-window)).' },
        { t: 'table', head: ['method', 'time', 'measured, $n = 10⁵$, $k = 10³$ / $k = 10⁴$'], rows: [
          ['`max` of every slice', '$O(nk)$', '2.4 s / 19.9 s'],
          ['max-heap with lazy deletion ([Heaps](#heaps))', '$O(n log n)$', '0.090 s / 0.076 s'],
          ['two-stack max-queue ([Amortized Analysis](#amortized-analysis))', '$O(n)$ amortized', '(not timed; about 4 moves per item)'],
          ['monotonic deque', '$O(n)$', '0.056 s / 0.057 s'],
        ], caption: 'The slice method grows with $k$; the others do not. In CPython the heap\'s $log n$ factor costs about 1.5× here ($10⁶$ items, $k = 1000$: heap 0.88 s, deque 0.60 s), so theory and practice agree in direction, with a modest constant.' },
        { t: 'p', text: '**The key observation: domination.** If $j < t$ are both in the window and $a[j] ≤ a[t]$, then $j$ can never be the answer again: every future window that contains $j$ also contains $t$ ($t$ is newer, so it leaves later), and $a[t]$ is at least as large. So $j$ can be discarded the moment $t$ arrives. What survives are the indices that are **larger than everything after them** in the window: a strictly decreasing sequence of values, oldest first.' },
      ],
    },
    {
      id: 'deque', title: 'The monotonic deque and its invariant', label: 'essential',
      blocks: [
        { t: 'p', text: 'Keep a deque `dq` of indices. For each new index $i$ (listing 1):' },
        { t: 'list', ordered: true, items: [
          '**Dominate from the back:** while `nums[dq[-1]] <= nums[i]`, pop from the back. Those indices are dominated by $i$.',
          '**Push** $i$ at the back.',
          '**Expire from the front:** if `dq[0] <= i - k`, the front index has left the window; pop it from the front.',
          '**Read** the answer `nums[dq[0]]` once the first window is complete ($i ≥ k − 1$).',
        ] },
        { t: 'figure', diagram: Q(['3', '-1', '-3']), caption: 'The deque for `[1, 3, -1, -3, 5, 3, 6, 7]`, $k = 3$, after index 3: indices 1, 2, 3, front first. Values decrease from front to back; the window is indices 1–3, and its maximum 3 is at the front. When the 5 arrives at index 4, it pops all three from the back (the front 3 would also have expired).' },
        { t: 'callout', tone: 'proof', title: 'Invariant: the deque holds exactly the window\'s undominated indices, front = maximum', blocks: [
          { t: 'p', text: '**Invariant (after step $i$):** `dq` holds, in increasing order of index, exactly the indices $j$ in the window $[i − k + 1, i]$ such that $a[j] > a[t]$ for every $t$ with $j < t ≤ i$. Their values are therefore strictly decreasing from front to back.' },
          { t: 'p', text: '**It is maintained.** Before step $i$ it holds for the window ending at $i − 1$. An old index $j$ stays undominated after $a[i]$ arrives iff $a[j] > a[i]$; the back pops remove exactly those with $a[j] ≤ a[i]$, and they are at the back because values decrease towards the back (the loop stops at the first value $> a[i]$, and everything in front of it is larger still). Index $i$ itself is undominated (nothing after it) and is pushed. The only index that leaves the window is $i − k$; if it is still in the deque it is the oldest, hence at the front, and the expiry check removes it. So after step $i$ the deque is exactly the undominated set of the new window.' },
          { t: 'p', text: '**The front is the maximum.** Let $j$ be the **last** index in the window holding the window\'s maximum value $M$. Everything after $j$ in the window is $< M$, so $j$ is undominated and in the deque. Any index in front of $j$ in the deque would have a value $> a[j] = M$, which is impossible. So $j$ is the front, and `nums[dq[0]]` $= M$. ∎' },
        ] },
        { t: 'callout', tone: 'proof', title: 'O(n) total: each index is pushed once and popped at most once', blocks: [
          { t: 'p', text: 'Each index enters the deque once (step 2) and leaves at most once, either from the back (dominated) or from the front (expired). So all `while` iterations together do at most $n$ pops: $O(n)$ time overall, $O(1)$ amortized per item, independent of $k$. The deque holds at most $k$ indices (all in the window), so the extra space is $O(k)$, plus the output. The worst case for space is a strictly decreasing input, where nothing is ever dominated.' },
        ] },
        { t: 'p', text: '**Minimum instead of maximum:** reverse the comparison (`>=` in the back pop), and the deque\'s values increase from front to back. **Ties:** with `<=` an older equal value is dropped, which is fine here because the answer is read as a value and the newer equal value lives longer. The general queue below needs the other choice.' },
      ],
    },
    {
      id: 'max-queue', title: 'A general max-queue, and the tie rule', label: 'essential',
      blocks: [
        { t: 'p', text: 'The window loop knows which index leaves (always $i − k$). A **max-queue** offers the same power to any FIFO usage: `push(x)` at the back, `pop()` from the front, `max()` of everything currently inside, each $O(1)$ amortized (listing 2). It keeps the real queue `items` plus a deque `cand` of maximum candidates. Push appends to `items` and pops smaller candidates from the back of `cand`. Pop removes the front of `items`, and also the front of `cand` **if it is the same value**.' },
        { t: 'callout', tone: 'counterexample', title: 'Why the back pop must be strict (`<`, not `<=`)', blocks: [
          { t: 'p', text: 'Push 2, then 2. With `<=`, the second 2 pops the first from `cand`, so `cand = [2]` holds only the **second** copy. Now `pop()` removes the first 2 from `items`, sees that it equals `cand[0]`, and removes it from `cand` as well. The queue still holds a 2, but `cand` is empty and `max()` fails. With `<`, equal values are both kept (`cand = [2, 2]`), and each pop removes exactly one copy.' },
        ] },
        { t: 'callout', tone: 'proof', title: 'Why "pop the front of cand if it equals the removed value" is right', blocks: [
          { t: 'p', text: 'With strict pops, `cand` holds (in queue order) exactly the items that are $≥$ every item behind them, and `cand[0]` is the maximum. Let $x$ be the item being removed, the oldest one. If $x$ is still in `cand`, it is the oldest element of `cand`, i.e. its front, and it must be removed. If $x$ is not in `cand`, it was removed by a later push of some $y > x$; then `cand[0]` is the maximum, which is at least $y > x$, so the comparison `x == cand[0]` is false and nothing is removed. So the test removes $x$ from `cand` exactly when it is there. ∎' },
        ] },
        { t: 'p', text: '**Compared with the two-stack max-queue** of [Amortized Analysis](#amortized-analysis): both are $O(1)$ amortized. The deque version is shorter and touches each item at most twice; the two-stack version generalises to any associative summary (gcd, min and max together) where domination does not apply.' },
      ],
    },
    {
      id: 'two-deques', title: 'Variable windows with two deques: max − min ≤ limit', label: 'essential',
      blocks: [
        { t: 'p', text: '**Longest subarray with $max − min ≤ limit$** (listing 3). The condition is **shrink-safe**: removing items from either end never raises the maximum or lowers the minimum, so a sub-window of a valid window is valid. That is exactly what the longest-window template of [Sliding Window](#sliding-window) needs. The missing piece was reading the window\'s max and min in $O(1)$ while the left end moves; two deques provide it, one decreasing (max at the front) and one increasing (min at the front).' },
        { t: 'p', text: 'When `left` moves past the front index of a deque, that front has expired and is popped. Because `left` moves by one at a time, checking only the fronts is enough: every other index in a deque is newer than its front. Each index enters each deque once and leaves at most once, and `left` moves at most $n$ times in total, so the whole run is $O(n)$.' },
        { t: 'p', text: '**Counting** subarrays with $max − min ≤ limit$ (practice problem 3) uses the same window and adds `right - left + 1` at each step: every valid window ending at `right` starts somewhere in `[left, right]`, exactly the counting rule from [Sliding Window](#sliding-window).' },
      ],
    },
    {
      id: 'prefix-deque', title: 'Shortest subarray with sum ≥ k when items can be negative', label: 'essential',
      blocks: [
        { t: 'p', text: '[Sliding Window](#sliding-window) showed that the shortest-window template breaks with negative items (`[1, −1, 5]`, target 5), and [Prefix Sums](#prefix-sums) rewrote subarray sums as $P[j] − P[i]$. Combining them: for each end $j$ we want the **largest** start $i < j$ with $P[i] ≤ P[j] − k$. Listing 4 keeps a deque of prefix indices with **increasing** $P$ values and applies two rules at each $j$:' },
        { t: 'list', ordered: true, items: [
          '**Front rule (done):** while $P[j] − P[dq[0]] ≥ k$, record $j − dq[0]$ and pop the front. That start has found its best partner.',
          '**Back rule (dominated):** while $P[dq[-1]] ≥ P[j]$, pop the back. Then push $j$.',
        ] },
        { t: 'callout', tone: 'proof', title: 'Both rules are safe, and the optimum is found', blocks: [
          { t: 'p', text: '**Front rule.** If $P[j] − P[i] ≥ k$ for the front $i$, then any later end $j′ > j$ that also works with $i$ gives a longer subarray $j′ − i > j − i$. So $i$ cannot improve the answer any more and can be dropped after recording $j − i$.' },
          { t: 'p', text: '**Back rule.** If $t < j$ and $P[t] ≥ P[j]$, then for any future end $j′$: $P[j′] − P[j] ≥ P[j′] − P[t]$ (start $j$ gives at least as large a sum) and $j′ − j < j′ − t$ (and a shorter subarray). So $t$ is dominated by $j$ forever and can be dropped.' },
          { t: 'p', text: '**Optimality.** Fix an end $j$ and let $i*$ be the largest $i < j$ with $P[i] ≤ P[j] − k$, if any. $i*$ was not removed by the back rule: that would need some $t$ with $i* < t < j$ and $P[t] ≤ P[i*] ≤ P[j] − k$, contradicting the choice of $i*$. If the front rule removed it at an earlier end $j₀ < j$, the shorter length $j₀ − i*$ was already recorded. Otherwise $i*$ is in the deque at step $j$, and every index in front of it has a smaller $P$ (the deque is increasing), so the front rule pops them all and then $i*$, recording $j − i*$. Every end therefore has its best length recorded or beaten, and the minimum over all ends is the answer. Each prefix index is pushed and popped once: $O(n)$. ∎' },
        ] },
        { t: 'p', text: 'Measured: $n = 5000$ with no valid subarray (every pair must be tried), trying all pairs took 1.22 s; the deque took 0.0036 s. With only non-negative items $P$ is non-decreasing, the back rule never fires except on equal prefixes, and the method reduces to the ordinary shortest window.' },
      ],
    },
    {
      id: 'dp', title: 'Deques inside recurrences: jump game VI', label: 'advanced',
      blocks: [
        { t: 'p', text: '**Jump game VI** (listing 5): start at index 0, each move jumps forward between 1 and $k$ positions, and the score is the sum of the values on every index you land on, including the first and the last. Let $best[i]$ be the highest score of a path from 0 that ends at $i$. The last jump into $i$ came from some $j$ in $[i − k, i − 1]$, and the path up to $j$ should itself be as good as possible, so' },
        { t: 'formula', text: 'best[i] = nums[i] + max(best[j] for j in [i − k, i − 1]),     best[0] = nums[0]', caption: 'A **recurrence**: each answer is built from earlier answers. Later chapters call this dynamic programming ([1D Dynamic Programming](#dp-1d)); here it is enough that the values are computed left to right.' },
        { t: 'p', text: 'Computed directly, each $best[i]$ scans $k$ earlier values: $O(nk)$, up to $10¹⁰$ for $n = k = 10⁵$. But the $max$ is over a window of the $best$ array that slides by one each step: exactly the window maximum. Keep a decreasing deque of indices into $best$; expire indices older than $i − k$; read the front; then push $i$ with the back rule. Total $O(n)$. The same trick applies to any recurrence that takes the max or min of the previous $k$ values; [Advanced DP](#advanced-dp) calls it the **monotonic-queue optimisation**. The hard practice problem and the interview problem are two more instances.' },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { viz: 'stack-queue', state: { mode: 'window-max' }, caption: 'Step through the window maximum. Indices leave the back when dominated and the front when expired, each at most once.' },
    { diagram: A(WIN, [1, 2, 3], { l: 1, r: 3 }), caption: 'Window indices 1–3 of `[1, 3, -1, -3, 5, 3, 6, 7]` ($k = 3$). Every index in it is undominated (3 > −1 > −3), so the deque holds all three, and the maximum 3 is at the front.' },
    { diagram: Q(['5', '3']), caption: 'After index 5 the deque holds indices 4 and 5 (values 5 and 3): the 5 popped −3, −1 and 3 from the back when it arrived (each was older and not larger). The window 3–5 has maximum 5, at the front.' },
    { diagram: A([0, 2, 1, 3], [1, 3], { 'dq front': 1 }), caption: 'Prefix sums of `[2, −1, 2]` are $P = [0, 2, 1, 3]$. With $k = 3$, only $P[3] − P[0] = 3$ reaches $k$, giving length 3. When $P[2] = 1$ arrived, it removed $P[1] = 2$ from the back: a later start with a smaller prefix is better for every future end.' },
  ],

  // F — code
  code: [
    {
      id: 'window-max', title: 'Sliding window maximum with a monotonic deque',
      code: `from collections import deque

def max_sliding_window(nums, k):
    """Maximum of every window of k consecutive items, left to right (1 <= k <= len(nums))."""
    dq = deque()                   # indices; their values strictly decrease from front to back
    out = []
    for i, x in enumerate(nums):
        while dq and nums[dq[-1]] <= x:
            dq.pop()               # dominated: x is newer and at least as large
        dq.append(i)
        if dq[0] <= i - k:
            dq.popleft()           # the front index has left the window
        if i >= k - 1:
            out.append(nums[dq[0]])
    return out

print(max_sliding_window([1, 3, -1, -3, 5, 3, 6, 7], 3))   # [3, 3, 5, 5, 6, 7]
print(max_sliding_window([9, 8, 7, 6], 2))                 # [9, 8, 7]
print(max_sliding_window([4], 1))                          # [4]`,
      walkthrough: [
        { lines: [5, 5], text: 'Indices, not values: the expiry test needs to know **where** the front came from.' },
        { lines: [8, 10], text: 'Back rule: an older index whose value is not larger than `x` can never be a window maximum again, because `x` stays in every future window at least as long. Then push `i`.' },
        { lines: [11, 12], text: 'Front rule: the only index that leaves at step `i` is `i - k`. If it survived the back pops it is the oldest in the deque, so it is at the front; `if` is enough because at most one index expires per step.' },
        { lines: [13, 14], text: 'The front is the window maximum (proof in section D). Every index is pushed once and popped at most once: $O(n)$ for any $k$.' },
      ],
      tests: [
        { input: 'max_sliding_window([1, -1], 1)', expected: '[1, -1]' },
        { input: 'max_sliding_window([1, 2, 3, 4], 4)', expected: '[4]' },
        { input: 'max_sliding_window([5, 5, 5, 5], 2)', expected: '[5, 5, 5]' },
        { input: 'max_sliding_window([7, 2, 4], 2)', expected: '[7, 4]' },
        { input: 'max_sliding_window([1, 3, 1, 2, 0, 5], 3)', expected: '[3, 3, 2, 5]' },
      ],
    },
    {
      id: 'max-queue', title: 'A FIFO queue with O(1) amortized max',
      code: `from collections import deque

class MaxQueue:
    def __init__(self):
        self.items = deque()           # the queue itself
        self.cand = deque()            # maximum candidates, non-increasing front to back

    def push(self, x):
        self.items.append(x)
        while self.cand and self.cand[-1] < x:   # strict: equal values are both kept
            self.cand.pop()
        self.cand.append(x)

    def pop(self):
        x = self.items.popleft()       # raises IndexError when empty, like deque
        if x == self.cand[0]:
            self.cand.popleft()        # x was the oldest candidate
        return x

    def max(self):
        return self.cand[0]            # raises IndexError when empty

    def __len__(self):
        return len(self.items)

q = MaxQueue()
for x in [1, 3, 2]:
    q.push(x)
print(q.max(), q.pop(), q.max(), q.pop(), q.max())   # 3 1 3 3 2`,
      walkthrough: [
        { lines: [8, 12], text: 'Push: drop candidates that are **strictly** smaller than `x` (they leave before `x` and are smaller). Equal values stay, so each copy has its own entry.' },
        { lines: [14, 18], text: 'Pop: the removed item is the oldest. It is in `cand` exactly when it equals `cand[0]` (proof in section D), and then it is `cand`\'s front.' },
        { lines: [20, 21], text: 'The front of `cand` is the maximum of everything still queued.' },
      ],
      tests: [
        { input: '(lambda q: (q.push(2), q.push(2), q.pop(), q.max())[-1])(MaxQueue())', expected: '2' },
        { input: '(lambda q: (q.push(5), q.push(1), q.pop(), q.max(), len(q))[-2:])(MaxQueue())', expected: '(1, 1)' },
        { input: '(lambda q: ([q.push(x) for x in [4, 2, 12, 3]], [q.max(), q.pop(), q.pop(), q.max(), q.pop(), q.max()])[1])(MaxQueue())', expected: '[12, 4, 2, 12, 12, 3]' },
      ],
    },
    {
      id: 'limit', title: 'Longest subarray with max − min ≤ limit (two deques)',
      code: `from collections import deque

def longest_subarray(nums, limit):
    """Length of the longest contiguous subarray whose max - min <= limit."""
    maxq, minq = deque(), deque()      # indices: values decreasing / increasing front to back
    left = best = 0
    for right, x in enumerate(nums):
        while maxq and nums[maxq[-1]] <= x:
            maxq.pop()
        maxq.append(right)
        while minq and nums[minq[-1]] >= x:
            minq.pop()
        minq.append(right)
        while nums[maxq[0]] - nums[minq[0]] > limit:   # invalid: shrink from the left
            left += 1
            if maxq[0] < left:
                maxq.popleft()
            if minq[0] < left:
                minq.popleft()
        best = max(best, right - left + 1)
    return best

print(longest_subarray([8, 2, 4, 7], 4))                  # 2
print(longest_subarray([10, 1, 2, 4, 7, 2], 5))           # 4
print(longest_subarray([4, 2, 2, 2, 4, 4, 2, 2], 0))      # 3`,
      walkthrough: [
        { lines: [8, 13], text: 'Add `nums[right]` to both deques with the back rule: the max deque drops values $≤ x$, the min deque values $≥ x$.' },
        { lines: [14, 19], text: 'The longest-window template: while the window is invalid, move `left`. Only a front can expire when `left` moves by one (the fronts are the oldest indices). The loop ends at the latest when `left == right`, where max − min is 0.' },
        { lines: [20, 20], text: 'The window is now the longest valid one ending at `right` (shrink-safe condition). $O(n)$ in total.' },
      ],
      tests: [
        { input: 'longest_subarray([1], 0)', expected: '1' },
        { input: 'longest_subarray([1, 5, 9], 3)', expected: '1' },
        { input: 'longest_subarray([3, 3, 3], 0)', expected: '3' },
        { input: 'longest_subarray([1, 2, 3, 4, 5], 2)', expected: '3' },
      ],
    },
    {
      id: 'shortest-k', title: 'Shortest subarray with sum ≥ k, negatives allowed',
      code: `from collections import deque

def shortest_subarray(nums, k):
    """Length of the shortest non-empty subarray with sum >= k, or -1. Items may be negative."""
    P = [0]
    for x in nums:
        P.append(P[-1] + x)            # P[j] - P[i] = sum of nums[i:j]
    best = len(nums) + 1
    dq = deque()                       # prefix indices with increasing P values
    for j in range(len(P)):
        while dq and P[j] - P[dq[0]] >= k:
            best = min(best, j - dq.popleft())   # that start is done: later ends are longer
        while dq and P[dq[-1]] >= P[j]:
            dq.pop()                   # j is later and no larger: a better start forever
        dq.append(j)
    return best if best <= len(nums) else -1

print(shortest_subarray([2, -1, 2], 3))                 # 3
print(shortest_subarray([1, 2], 4))                     # -1
print(shortest_subarray([84, -37, 32, 40, 95], 167))    # 3
print(shortest_subarray([1, -1, 5], 5))                 # 1`,
      walkthrough: [
        { lines: [5, 7], text: 'Prefix sums with $P[0] = 0$ ([Prefix Sums](#prefix-sums)): a subarray is a pair of prefixes.' },
        { lines: [11, 12], text: 'Front rule: the oldest start that works with `j` has found its shortest partner, because any later end is farther away. Record and drop it; repeat for the next front.' },
        { lines: [13, 15], text: 'Back rule: a start `t < j` with $P[t] ≥ P[j]$ is worse than `j` for every future end (smaller sum and longer). Then push `j`; the deque stays increasing in $P$.' },
        { lines: [16, 16], text: 'If nothing was recorded, `best` is still $n + 1$. The last example is the window counterexample from chapter 38: the answer is `[5]`, length 1.' },
      ],
      tests: [
        { input: 'shortest_subarray([1], 1)', expected: '1' },
        { input: 'shortest_subarray([-1, -2], 1)', expected: '-1' },
        { input: 'shortest_subarray([2, -1, 2, -1, 2], 3)', expected: '3' },
        { input: 'shortest_subarray([-28, 81, -20, 28, -29], 89)', expected: '3' },
        { input: 'shortest_subarray([5, -10, 6], 6)', expected: '1' },
      ],
    },
    {
      id: 'jump-game', title: 'Jump game VI: a deque inside a recurrence [Advanced]',
      code: `from collections import deque

def max_result(nums, k):
    """Start at index 0, jump 1..k positions forward each move, finish at the last index.
    Return the largest possible sum of the values you land on."""
    n = len(nums)
    best = [0] * n                     # best[i] = best score of a path from 0 ending at i
    best[0] = nums[0]
    dq = deque([0])                    # indices into best, values decreasing front to back
    for i in range(1, n):
        if dq[0] < i - k:
            dq.popleft()               # too far back to jump from
        best[i] = nums[i] + best[dq[0]]
        while dq and best[dq[-1]] <= best[i]:
            dq.pop()
        dq.append(i)
    return best[-1]

print(max_result([1, -1, -2, 4, -7, 3], 2))           # 7
print(max_result([10, -5, -2, 4, 0, 3], 3))           # 17
print(max_result([1, -5, -20, 4, -1, 3, -6, -3], 2))  # 0`,
      walkthrough: [
        { lines: [7, 8], text: 'The recurrence from section D: the only way to start is at index 0.' },
        { lines: [11, 13], text: 'The window of possible previous positions is $[i − k, i − 1]$; after expiring the front, the front holds the largest $best$ in it.' },
        { lines: [14, 16], text: 'The back rule on $best$ values, then push. $O(n)$ instead of $O(nk)$.' },
      ],
      tests: [
        { input: 'max_result([5], 3)', expected: '5' },
        { input: 'max_result([1, 2, 3], 1)', expected: '6' },
        { input: 'max_result([1, -10, -10, 5], 3)', expected: '6' },
        { input: 'max_result([0, -1, -1, -1, 0], 2)', expected: '-1' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'window maximum / minimum (deque)', best: '$Θ(n)$', average: '$Θ(n)$', worst: '$Θ(n)$', space: '$O(k)$ + output', why: 'Each index is pushed once and popped at most once (from the back if dominated, from the front if expired). The deque only holds indices of the current window.' },
      { operation: 'max-queue push / pop / max', worst: '$O(1)$ amortized (push), $O(1)$ (pop, max)', space: '$O(n)$', why: 'A push can pop many candidates, but each candidate is popped at most once after its own push.' },
      { operation: 'longest / count windows with max − min ≤ limit', worst: '$Θ(n)$', space: '$O(n)$', why: 'Two deques, each index in and out of each once; `left` moves at most $n$ times.' },
      { operation: 'shortest subarray with sum ≥ k (negatives)', worst: '$Θ(n)$', space: '$O(n)$', why: '$n + 1$ prefix indices, each pushed and popped at most once.' },
      { operation: 'recurrence over the last $k$ values', worst: '$Θ(n)$', space: '$O(n)$', why: 'Window maximum over the computed values; direct evaluation is $Θ(nk)$.' },
      { operation: 'window maximum by slices / heap', worst: '$Θ(nk)$ / $O(n log n)$', space: '$O(k)$ / $O(n)$', why: 'Slices rescan $k$ items per window. The lazy heap keeps stale entries until they reach the top, so it can hold up to $n$ items.' },
    ],
    notes: [
      { t: 'p', text: '**Theory against practice.** The deque is the only method whose time does not depend on $k$ and has no $log$ factor, and the measurements agree: 0.056 s and 0.057 s for $k = 10³$ and $10⁴$ on $10⁵$ items, against 2.4 s and 19.9 s for slices. The heap is within a factor of about 1.5 in CPython (0.88 s vs 0.60 s for $10⁶$ items), so in an interview the heap is an acceptable first answer and the deque is the expected optimum. The deque\'s worst-case memory is $k$ indices (a decreasing input); on random input it holds only about $ln k + 0.58$ on average (measured 7.46 for $k = 1000$).' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Window maximum, step by step', level: 'beginner',
      problem: [{ t: 'p', text: 'Run listing 1 on `[1, 3, -1, -3, 5, 3, 6, 7]`, $k = 3$. Show the deque (values, with indices) after each step.' }],
      steps: [
        { text: '$i = 0$ (1): push. $i = 1$ (3): 1 ≤ 3, pop it; push. Deque `3(1)`. $i = 2$ (−1): push. Deque `3(1) −1(2)`; first window complete: output **3**.', state: Q(['3', '-1']) },
        { text: '$i = 3$ (−3): push. Front index 1 > $3 − 3 = 0$, not expired. Deque `3(1) −1(2) −3(3)`; output **3**.', state: Q(['3', '-1', '-3']) },
        { text: '$i = 4$ (5): pops −3, −1 and 3 from the back; push. Deque `5(4)`; output **5**. (Index 1 would have expired now anyway.)', state: Q(['5']) },
        { text: '$i = 5$ (3): push, deque `5(4) 3(5)`, output **5**. $i = 6$ (6): pops 3 and 5; deque `6(6)`, output **6**. $i = 7$ (7): pops 6; output **7**. Result `[3, 3, 5, 5, 6, 7]`.', state: Q(['7']) },
      ],
      takeaway: 'The deque only ever holds values that could still be a future maximum; the front is the current one.',
    },
    {
      title: 'The tie rule in a max-queue', level: 'easy',
      problem: [{ t: 'p', text: 'Push 2, 2, 1 into listing 2\'s `MaxQueue`, then pop twice and read `max()` each time. Then redo it with `<=` in the back pop.' }],
      steps: [
        { text: 'With `<`: push 2 → `cand = [2]`; push 2 (2 is not $< 2$) → `[2, 2]`; push 1 → `[2, 2, 1]`.', state: Q(['2', '2', '1']) },
        { text: '`pop()` removes the first 2; it equals `cand[0]`, so `cand = [2, 1]`; `max()` = 2 ✓ (a 2 is still queued). `pop()` removes the second 2; `cand = [1]`; `max()` = 1 ✓.', state: Q(['1']) },
        { text: 'With `<=`: the second 2 pops the first, `cand = [2]`, then 1 is pushed: `cand = [2, 1]`. The first `pop()` removes the first 2, and because it equals `cand[0]` it removes the **second** copy\'s entry: `cand = [1]`. `max()` = 1, but a 2 is still in the queue. ✗', state: Q(['1']) },
        { text: 'The window loop of listing 1 can use `<=` safely, because it compares **indices** when expiring, not values.' },
      ],
      takeaway: 'When removal is decided by comparing values, keep equal values as separate candidates.',
    },
    {
      title: 'Shortest subarray with a negative number', level: 'medium',
      problem: [{ t: 'p', text: 'Run listing 4 on `[2, −1, 2]` with $k = 3$. Prefix sums $P = [0, 2, 1, 3]$.' }],
      steps: [
        { text: '$j = 0$ ($P = 0$): push. Deque `[0]` (prefix values `0`).', state: A([0, 2, 1, 3], [0], { j: 0 }) },
        { text: '$j = 1$ ($P = 2$): $2 − 0 < 3$, no front pop; $0 < 2$, no back pop; push. Deque `[0, 1]` (values `0, 2`).', state: A([0, 2, 1, 3], [0, 1], { j: 1 }) },
        { text: '$j = 2$ ($P = 1$): $1 − 0 < 3$; back: $P[1] = 2 ≥ 1$, pop index 1 (a later start with a smaller prefix is better). Push. Deque `[0, 2]` (values `0, 1`).', state: A([0, 2, 1, 3], [0, 2], { j: 2 }) },
        { text: '$j = 3$ ($P = 3$): front $3 − 0 ≥ 3$: record length 3, pop. Next front $3 − 1 = 2 < 3$, stop. Answer **3**, the whole array. A plain window would have dropped the 2 at the start as soon as the sum fell, and could not be sure of anything shorter.', state: A([0, 2, 1, 3], [0, 3], { i: 0, j: 3 }) },
      ],
      takeaway: 'With negatives, compare prefix sums: the deque keeps only starts that are both later and smaller than everything before them.',
    },
    {
      title: 'Jump game VI: the recurrence and the deque', level: 'hard',
      problem: [{ t: 'p', text: 'Run listing 5 on `[1, −1, −2, 4, −7, 3]` with $k = 2$.' }],
      steps: [
        { text: '$best[0] = 1$. $i = 1$: window {0}: $best[1] = −1 + 1 = 0$. Deque (by best values) `1(0) 0(1)`.', state: A([1, 0, '', '', '', ''], [0, 1]) },
        { text: '$i = 2$: window {0, 1}, front index 0: $best[2] = −2 + 1 = −1$. Push: deque `1(0) 0(1) −1(2)`.', state: A([1, 0, -1, '', '', ''], [0, 1, 2]) },
        { text: '$i = 3$: index 0 < $3 − 2$ expires; front index 1: $best[3] = 4 + 0 = 4$; it pops −1 and 0. Deque `4(3)`. $i = 4$: $best[4] = −7 + 4 = −3$; deque `4(3) −3(4)`.', state: A([1, 0, -1, 4, -3, ''], [3, 4]) },
        { text: '$i = 5$: front 3 is still in $[3, 4]$: $best[5] = 3 + 4 = 7$. Answer **7** (path 0 → 1 → 3 → 5: $1 − 1 + 4 + 3$). Direct evaluation would compare $k$ values per step; the deque reads one.', state: A([1, 0, -1, 4, -3, 7], [5]) },
      ],
      takeaway: 'Any recurrence that needs the best of the last $k$ computed values is a window maximum in disguise.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Storing values instead of indices in the window deque', blocks: [
      { t: 'p', text: 'The expiry test `dq[0] <= i - k` needs the front\'s position. With values only, you cannot tell whether the front has left the window (and with duplicates you cannot tell which copy it is). Store indices; read `nums[dq[0]]`.' },
    ] },
    { kind: 'mistake', title: 'Reading the front before expiring it', blocks: [
      { t: 'p', text: 'Expire first, then read. Reading `nums[dq[0]]` before the front check can report a maximum that is no longer in the window, for example `[9, 1, 1]` with $k = 2$ would output 9 for the window `[1, 1]`.' },
    ] },
    { kind: 'mistake', title: 'Wrong tie rule in a value-based max-queue', blocks: [
      { t: 'p', text: 'If `pop()` decides by comparing values, the back pop must be strict (`<`), or a duplicate maximum disappears too early (section D counterexample). The index-based window loop can use either.' },
    ] },
    { kind: 'misconception', title: '"A monotonic stack is enough for windows"', blocks: [
      { t: 'p', text: 'A stack only removes at one end. In a window the **oldest** element must also leave, from the other end, so you need a deque. Conversely, if nothing ever expires (next greater element), a stack suffices.' },
    ] },
    { kind: 'edge-case', title: 'k = 1, k = n, duplicates, all decreasing', blocks: [
      { t: 'list', items: [
        '$k = 1$: every window is one item; the deque holds one index and the output equals the input.',
        '$k = n$: one window; the output is `[max(nums)]`.',
        'All equal: with `<=` every new item pops the previous one, the deque has size 1.',
        'Strictly decreasing input: nothing is dominated, so the deque grows to $k$ and only expiry removes items: the space worst case.',
        'Shortest sum ≥ k: return $−1$ when nothing works, and handle a single item $≥ k$ (length 1).',
      ] },
    ] },
    { kind: 'interview-pitfall', title: 'Stopping at the heap', blocks: [
      { t: 'p', text: 'The lazy heap is a fine first answer ("$O(n log n)$: push `(-value, index)`, pop stale tops"). Then improve: "an older value that is not larger than a newer one can never be the maximum again, so I keep a decreasing deque of indices; each index is pushed once and popped at most once, so it is $O(n)$, and the front is the maximum." Naming the domination argument is what interviewers look for.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'monotonic-queue', note: 'The chapter\'s pattern. Signals: max or min of every window, "the best of the last $k$", a variable window whose validity depends on max/min, shortest subarray with sum $≥ k$ and negative items, recurrences over a sliding range.' },
    { pattern: 'sliding-window', note: 'The deque is the missing $O(1)$ window summary for max and min; the window templates are unchanged ([Sliding Window](#sliding-window)).' },
    { pattern: 'monotonic-stack', note: 'Same domination rule, one more exit: a stack when nothing expires, a deque when the oldest leaves ([Monotonic Stack](#monotonic-stack)).' },
    { pattern: 'prefix-sum', note: 'Shortest sum $≥ k$ and circular maximum subarray run the deque over prefix sums ([Prefix Sums](#prefix-sums)).' },
    { pattern: 'top-k', note: 'A heap with lazy deletion also gives window maxima, in $O(n log n)$ ([Heaps](#heaps)).' },
    { pattern: 'dp-1d', note: 'Recurrences of the form $best[i] = value[i] + max(best[i − k … i − 1])$ become $O(n)$ with a deque ([1D Dynamic Programming](#dp-1d), [Advanced DP](#advanced-dp)).' },
  ],

  // K — problems
  problems: [
    {
      id: 'monotonic-queue/window-min', title: 'Sliding window minimum', level: 'beginner', patterns: ['monotonic-queue', 'sliding-window'],
      statement: [{ t: 'p', text: 'Return the minimum of every window of $k$ consecutive items of `nums`, from left to right ($1 ≤ k ≤ n$).' }],
      examples: [
        { input: 'nums = [4, 2, 12, 3, 8, 1, 7], k = 3', output: '[2, 2, 3, 1, 1]' },
        { input: 'nums = [5, 5, 5], k = 2', output: '[5, 5]' },
      ],
      constraints: ['$1 ≤ k ≤ n ≤ 10⁵$'],
      hints: [
        'Mirror listing 1: which older values can never be the minimum again?',
        'An older value $≥$ a newer one is dominated. Keep values increasing from front to back.',
      ],
      bruteForce: {
        idea: 'Take `min` of every window slice.',
        code: `def min_sliding_window(nums, k):
    return [min(nums[i:i + k]) for i in range(len(nums) - k + 1)]`,
        time: '$O(nk)$', space: '$O(k)$ per slice',
      },
      optimized: {
        idea: 'Increasing deque of indices: back pop on `>=`, expire the front, read the front.',
        code: `from collections import deque

def min_sliding_window(nums, k):
    dq, out = deque(), []
    for i, x in enumerate(nums):
        while dq and nums[dq[-1]] >= x:
            dq.pop()
        dq.append(i)
        if dq[0] <= i - k:
            dq.popleft()
        if i >= k - 1:
            out.append(nums[dq[0]])
    return out`,
        time: '$O(n)$', space: '$O(k)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Section D\'s proof with every comparison reversed: an older index whose value is $≥$ a newer one in the window can never be a window minimum again, so the deque holds exactly the indices smaller than everything after them in the window, in increasing order of value. The front is the last occurrence of the minimum. Each index is pushed and popped at most once.' },
      ],
      tests: [
        { input: 'min_sliding_window([4, 2, 12, 3, 8, 1, 7], 3)', expected: '[2, 2, 3, 1, 1]' },
        { input: 'min_sliding_window([5, 5, 5], 2)', expected: '[5, 5]' },
        { input: 'min_sliding_window([3], 1)', expected: '[3]' },
        { input: 'min_sliding_window([1, 2, 3, 4], 2)', expected: '[1, 2, 3]' },
      ],
    },
    {
      id: 'monotonic-queue/window-spread', title: 'Largest spread in a window of size k', level: 'easy', patterns: ['monotonic-queue', 'sliding-window'],
      statement: [{ t: 'p', text: 'The spread of a window is its maximum minus its minimum. Return the largest spread over all windows of exactly $k$ consecutive items.' }],
      examples: [
        { input: 'nums = [1, 5, 2, 8, 3], k = 2', output: '6', explanation: 'Window `[2, 8]`.' },
        { input: 'nums = [4, 4, 4], k = 3', output: '0' },
      ],
      constraints: ['$1 ≤ k ≤ n ≤ 10⁵$', '$−10⁹ ≤ nums[i] ≤ 10⁹$'],
      hints: [
        'You need the max **and** the min of each window.',
        'Run a decreasing deque and an increasing deque side by side, with the same expiry index.',
      ],
      bruteForce: {
        idea: 'Compute max and min of every window slice.',
        code: `def max_spread(nums, k):
    return max(max(nums[i:i + k]) - min(nums[i:i + k]) for i in range(len(nums) - k + 1))`,
        time: '$O(nk)$', space: '$O(k)$',
      },
      optimized: {
        idea: 'Two monotonic deques over the same fixed window.',
        code: `from collections import deque

def max_spread(nums, k):
    maxq, minq = deque(), deque()
    best = 0
    for i, x in enumerate(nums):
        while maxq and nums[maxq[-1]] <= x:
            maxq.pop()
        maxq.append(i)
        while minq and nums[minq[-1]] >= x:
            minq.pop()
        minq.append(i)
        if maxq[0] <= i - k:
            maxq.popleft()
        if minq[0] <= i - k:
            minq.popleft()
        if i >= k - 1:
            best = max(best, nums[maxq[0]] - nums[minq[0]])
    return best`,
        time: '$O(n)$', space: '$O(k)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Each deque independently satisfies section D\'s invariant for the current window, so after expiry `nums[maxq[0]]` is the window maximum and `nums[minq[0]]` the window minimum. The spread of each window is read in $O(1)$ and the best is kept; the spread is never negative, so starting `best` at 0 is safe. Each index enters and leaves each deque at most once: $O(n)$.' },
      ],
      tests: [
        { input: 'max_spread([1, 5, 2, 8, 3], 2)', expected: '6' },
        { input: 'max_spread([4, 4, 4], 3)', expected: '0' },
        { input: 'max_spread([7], 1)', expected: '0' },
        { input: 'max_spread([1, 9, 1, 9, 1], 3)', expected: '8' },
        { input: 'max_spread([-5, 5, 0], 2)', expected: '10' },
      ],
    },
    {
      id: 'monotonic-queue/continuous-subarrays', title: 'Count subarrays with max − min ≤ limit', level: 'medium', patterns: ['monotonic-queue', 'sliding-window'],
      statement: [{ t: 'p', text: 'Count the non-empty contiguous subarrays of `nums` in which the largest and the smallest value differ by at most `limit`.' }],
      examples: [
        { input: 'nums = [5, 4, 2, 4], limit = 2', output: '8', explanation: 'Four of length 1, three of length 2, one of length 3 (`[4, 2, 4]`).' },
        { input: 'nums = [1, 2, 3], limit = 2', output: '6' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁵$', '$0 ≤ limit ≤ 10⁹$'],
      hints: [
        'The condition is shrink-safe: a sub-window of a valid window is valid.',
        'For each `right`, find the smallest valid `left`; then every start in `[left, right]` works.',
        'Track the window\'s max and min with two deques while `left` moves.',
      ],
      bruteForce: {
        idea: 'Extend each start to the right with a running max and min, stopping at the first violation.',
        code: `def count_subarrays(nums, limit):
    count = 0
    for i in range(len(nums)):
        lo = hi = nums[i]
        for j in range(i, len(nums)):
            lo, hi = min(lo, nums[j]), max(hi, nums[j])
            if hi - lo > limit:
                break
            count += 1
    return count`,
        time: '$O(n²)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'Longest-window template with two deques; add `right - left + 1` per step.',
        code: `from collections import deque

def count_subarrays(nums, limit):
    maxq, minq = deque(), deque()
    left = count = 0
    for right, x in enumerate(nums):
        while maxq and nums[maxq[-1]] <= x:
            maxq.pop()
        maxq.append(right)
        while minq and nums[minq[-1]] >= x:
            minq.pop()
        minq.append(right)
        while nums[maxq[0]] - nums[minq[0]] > limit:
            left += 1
            if maxq[0] < left:
                maxq.popleft()
            if minq[0] < left:
                minq.popleft()
        count += right - left + 1           # windows [s, right] for s in [left, right]
    return count`,
        time: '$O(n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Shrink-safe:** removing items cannot raise the max or lower the min, so if `[s, right]` is valid, so is `[s′, right]` for every $s′ ≥ s$. The valid starts for a fixed `right` therefore form an interval `[left, right]`, and as `right` grows the smallest valid start never moves left: if `[s, right + 1]` is valid then its sub-window `[s, right]` is valid too, so $s$ is at least the old `left`. The loop finds that `left` and adds the $right − left + 1$ windows ending at `right`. The deques give the window\'s max and min in $O(1)$ (section D). Every index enters and leaves each deque once and `left` moves at most $n$ times: $O(n)$.' },
      ],
      tests: [
        { input: 'count_subarrays([5, 4, 2, 4], 2)', expected: '8' },
        { input: 'count_subarrays([1, 2, 3], 2)', expected: '6' },
        { input: 'count_subarrays([1, 10, 1], 0)', expected: '3' },
        { input: 'count_subarrays([3, 3, 3, 3], 0)', expected: '10' },
        { input: 'count_subarrays([1, 3, 6, 4, 1, 2], 2)', expected: '9' },
      ],
    },
    {
      id: 'monotonic-queue/circular-max-subarray', title: 'Maximum sum circular subarray', level: 'medium', patterns: ['monotonic-queue', 'prefix-sum'],
      statement: [{ t: 'p', text: '`nums` is circular: after the last item comes the first. Return the largest sum of a non-empty subarray, where a subarray may wrap around but may use each item at most once (length at most $n$).' }],
      examples: [
        { input: 'nums = [5, -3, 5]', output: '10', explanation: '`[5, 5]` wrapping around.' },
        { input: 'nums = [1, -2, 3, -2]', output: '3' },
        { input: 'nums = [-3, -2, -3]', output: '-2' },
      ],
      constraints: ['$1 ≤ n ≤ 3 × 10⁴$', '$−3 × 10⁴ ≤ nums[i] ≤ 3 × 10⁴$'],
      hints: [
        'Write the array twice. Every circular subarray is an ordinary subarray of the doubled array with length at most $n$.',
        'With prefix sums $P$ of the doubled array, the best subarray ending at $j$ is $P[j] − min(P[i])$ over $j − n ≤ i < j$.',
        'That minimum is over a sliding window of prefix indices: an increasing deque.',
      ],
      bruteForce: {
        idea: 'Try every start and every length up to $n$.',
        code: `def max_subarray_circular(nums):
    n = len(nums)
    best = nums[0]
    for i in range(n):
        s = 0
        for length in range(1, n + 1):
            s += nums[(i + length - 1) % n]
            best = max(best, s)
    return best`,
        time: '$O(n²)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'Prefix sums of the doubled array and a window-minimum deque of prefix indices.',
        code: `from collections import deque

def max_subarray_circular(nums):
    n = len(nums)
    P = [0]
    for i in range(2 * n):
        P.append(P[-1] + nums[i % n])
    best = nums[0]
    dq = deque([0])                     # prefix indices, increasing P values
    for j in range(1, 2 * n + 1):
        if dq[0] < j - n:
            dq.popleft()                # start too far back: length would exceed n
        best = max(best, P[j] - P[dq[0]])
        while dq and P[dq[-1]] >= P[j]:
            dq.pop()
        dq.append(j)
    return best`,
        time: '$O(n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'A circular subarray starting at $s$ with length $L ≤ n$ is the subarray $[s, s + L)$ of the doubled array, with sum $P[s + L] − P[s]$. Conversely every subarray of the doubled array of length $≤ n$ is a circular subarray. So the answer is the maximum of $P[j] − P[i]$ over $j − n ≤ i < j$. For each $j$ the deque front is the index of the smallest $P[i]$ in that window (the minimum version of section D\'s invariant, with expiry at $j − n$). The front is read **before** $j$ is pushed, so $i < j$ and the subarray is non-empty. Each prefix index is pushed and popped once: $O(n)$. (Kadane\'s algorithm with "total minus the minimum subarray" also works in $O(1)$ space, but needs a special case when every item is negative; the deque version needs none.)' },
      ],
      tests: [
        { input: 'max_subarray_circular([5, -3, 5])', expected: '10' },
        { input: 'max_subarray_circular([1, -2, 3, -2])', expected: '3' },
        { input: 'max_subarray_circular([-3, -2, -3])', expected: '-2' },
        { input: 'max_subarray_circular([7])', expected: '7' },
        { input: 'max_subarray_circular([3, -1, 2, -1])', expected: '4' },
      ],
    },
    {
      id: 'monotonic-queue/constrained-subsequence', title: 'Constrained subsequence sum', level: 'hard', patterns: ['monotonic-queue', 'dp-1d'],
      statement: [{ t: 'p', text: 'Choose a non-empty subsequence of `nums` such that any two **consecutive chosen** indices are at most $k$ apart. Return the largest possible sum.' }],
      examples: [
        { input: 'nums = [10, 2, -10, 5, 20], k = 2', output: '37', explanation: '10, 2, 5, 20.' },
        { input: 'nums = [-1, -2, -3], k = 1', output: '-1' },
        { input: 'nums = [10, -2, -10, -5, 20], k = 2', output: '23', explanation: '10, −2, −5, 20.' },
      ],
      constraints: ['$1 ≤ k ≤ n ≤ 10⁵$', '$−10⁴ ≤ nums[i] ≤ 10⁴$'],
      hints: [
        'Let $best[i]$ be the largest sum of a valid subsequence that **ends** at $i$.',
        'Either $i$ is the first chosen index, or the previous chosen index is within $[i − k, i − 1]$: $best[i] = nums[i] + max(0, max(best[i − k … i − 1]))$.',
        'The inner max is a sliding window maximum over $best$.',
      ],
      bruteForce: {
        idea: 'Evaluate the recurrence directly, scanning the last $k$ values each time.',
        code: `def constrained_subset_sum(nums, k):
    n = len(nums)
    best = [0] * n
    for i in range(n):
        prev = max(best[max(0, i - k):i], default=0)
        best[i] = nums[i] + max(prev, 0)
    return max(best)`,
        time: '$O(nk)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Same recurrence with a decreasing deque over $best$.',
        code: `from collections import deque

def constrained_subset_sum(nums, k):
    best = []
    dq = deque()                        # indices into best, values decreasing
    for i, x in enumerate(nums):
        if dq and dq[0] < i - k:
            dq.popleft()
        prev = best[dq[0]] if dq else 0
        best.append(x + max(prev, 0))   # start fresh if every earlier option is negative
        while dq and best[dq[-1]] <= best[i]:
            dq.pop()
        dq.append(i)
    return max(best)`,
        time: '$O(n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**The recurrence.** In an optimal subsequence ending at $i$, either $i$ is the only element ($nums[i]$) or the previous chosen index $j$ satisfies $i − k ≤ j < i$, and the part ending at $j$ must itself be optimal (otherwise replacing it would improve the total). So $best[i] = nums[i] + max(0, max over the window of best[j])$, and the answer is the largest $best[i]$ over all possible last indices.' },
        { t: 'p', text: '**The deque.** Before computing $best[i]$, the deque holds the undominated indices among $[i − k, i − 1]$ (after expiring index $i − k − 1$), so its front is the window maximum (section D). Using `max(prev, 0)` both handles an empty window ($i = 0$) and "start fresh". Each index is pushed and popped once: $O(n)$ instead of $O(nk)$.' },
      ],
      tests: [
        { input: 'constrained_subset_sum([10, 2, -10, 5, 20], 2)', expected: '37' },
        { input: 'constrained_subset_sum([-1, -2, -3], 1)', expected: '-1' },
        { input: 'constrained_subset_sum([10, -2, -10, -5, 20], 2)', expected: '23' },
        { input: 'constrained_subset_sum([5], 1)', expected: '5' },
        { input: 'constrained_subset_sum([6, -5, -5, 6], 2)', expected: '7' },
      ],
    },
    {
      id: 'monotonic-queue/max-equation', title: 'Maximum value of an equation', level: 'interview', patterns: ['monotonic-queue', 'sliding-window'],
      statement: [{ t: 'p', text: '`points` is a list of `[x, y]` sorted by strictly increasing `x`. Return the maximum of $yᵢ + yⱼ + |xᵢ − xⱼ|$ over pairs $i < j$ with $|xᵢ − xⱼ| ≤ k$. At least one such pair exists. Explain why one pass suffices.' }],
      examples: [
        { input: 'points = [[1, 3], [2, 0], [5, 10], [6, -10]], k = 1', output: '4', explanation: 'Pairs (1, 2): $3 + 0 + 1 = 4$; (5, 6): $10 − 10 + 1 = 1$.' },
        { input: 'points = [[0, 0], [3, 0], [9, 2]], k = 3', output: '3' },
      ],
      constraints: ['$2 ≤ n ≤ 10⁵$', '$−10⁸ ≤ x, y ≤ 10⁸$', '$0 ≤ k ≤ 2 × 10⁸$'],
      hints: [
        'With $i < j$ and increasing $x$, $|xᵢ − xⱼ| = xⱼ − xᵢ$. Rewrite the expression as $(yⱼ + xⱼ) + (yᵢ − xᵢ)$.',
        'For a fixed $j$, you need the largest $yᵢ − xᵢ$ among earlier points with $xᵢ ≥ xⱼ − k$.',
        'That set is a sliding window by $x$: a decreasing deque of $y − x$ values, expiring by $x$.',
      ],
      bruteForce: {
        idea: 'Try every pair within distance $k$.',
        code: `def find_max_value_of_equation(points, k):
    best = float('-inf')
    for j in range(len(points)):
        xj, yj = points[j]
        for i in range(j):
            xi, yi = points[i]
            if xj - xi <= k:
                best = max(best, yi + yj + xj - xi)
    return best`,
        time: '$O(n²)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'Rewrite as $(yⱼ + xⱼ) + max(yᵢ − xᵢ)$ over a window by $x$; keep that maximum with a deque.',
        code: `from collections import deque

def find_max_value_of_equation(points, k):
    dq = deque()                       # (x, y - x), with y - x decreasing front to back
    best = float('-inf')
    for x, y in points:
        while dq and dq[0][0] < x - k:
            dq.popleft()               # too far to the left
        if dq:
            best = max(best, y + x + dq[0][1])
        while dq and dq[-1][1] <= y - x:
            dq.pop()                   # dominated: farther left and no better
        dq.append((x, y - x))
    return best`,
        time: '$O(n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Rewriting.** For $i < j$, $xᵢ < xⱼ$, so the expression is $(yⱼ + xⱼ) + (yᵢ − xᵢ)$, and the constraint is $xᵢ ≥ xⱼ − k$. For a fixed $j$ the first part is a constant, so the best partner is the earlier point with the largest $yᵢ − xᵢ$ inside the window $[xⱼ − k, xⱼ)$.' },
        { t: 'p', text: '**The deque.** The window\'s left end $xⱼ − k$ only moves right as $j$ advances, so expired points leave from the front, exactly like index expiry. A point $i$ is dominated by a later point $t$ whose value $y − x$ is at least $yᵢ − xᵢ$: $t$ stays in the window at least as long and is at least as good. So the deque holds undominated points with decreasing $y − x$, and the front is the window maximum (section D). Reading the front **before** pushing point $j$ ensures $i < j$. Each point is pushed and popped once: $O(n)$, against $O(n²)$ for all pairs.' },
      ],
      tests: [
        { input: 'find_max_value_of_equation([[1, 3], [2, 0], [5, 10], [6, -10]], 1)', expected: '4' },
        { input: 'find_max_value_of_equation([[0, 0], [3, 0], [9, 2]], 3)', expected: '3' },
        { input: 'find_max_value_of_equation([[1, 1], [2, 2]], 5)', expected: '4' },
        { input: 'find_max_value_of_equation([[-19, 9], [-15, -19], [-5, -8]], 10)', expected: '-6' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'trace', id: 'kc-trace', prompt: [{ t: 'p', text: 'What does this print? (The deque holds indices.)' }], code: `from collections import deque
nums, k = [4, 2, 5, 1, 1], 3
dq = deque()
for i, x in enumerate(nums):
    while dq and nums[dq[-1]] <= x:
        dq.pop()
    dq.append(i)
    if dq[0] <= i - k:
        dq.popleft()
print(list(dq))`, answer: '[2, 4]',
        why: '5 at index 2 pops 2 and 4. Then 1 (index 3) is pushed. The second 1 (index 4) pops index 3 (`1 <= 1`). Index 2 has not expired ($2 > 4 − 3$). Deque `[2, 4]`.' },
      { type: 'truefalse', id: 'kc-amortized', prompt: [{ t: 'p', text: 'The window-maximum deque runs in $O(n)$ time for every $k$, because each index is pushed once and popped at most once.' }], answer: true, why: 'Pops from the back (dominated) and from the front (expired) together are at most $n$.' },
      { type: 'mcq', id: 'kc-why-deque', prompt: [{ t: 'p', text: 'Why does window maximum need a deque rather than the monotonic stack of chapter 43?' }], options: [
        { text: 'The oldest index must also be removed when it leaves the window, which happens at the other end.', correct: true, why: 'Domination removes from the back; expiry removes from the front.' },
        { text: 'A stack cannot hold indices.', correct: false, why: 'Monotonic stacks hold indices all the time.' },
        { text: 'A deque sorts its contents.', correct: false, why: 'Nothing sorts it; the order comes from the back-pop rule.' },
        { text: 'Python lists cannot pop from the end in $O(1)$.', correct: false, why: 'They can; the problem is the front.' },
      ] },
    ],
    mcqs: [
      { type: 'mcq', id: 'mcq-ties', prompt: [{ t: 'p', text: 'In listing 2 someone changes the back pop to `self.cand[-1] <= x`. After `push(2)`, `push(2)`, `pop()`, what does `max()` do?' }], options: [
        { text: 'Raises IndexError: the only candidate was removed together with the first 2, although a 2 is still queued.', correct: true, why: 'The second 2 replaced the first in `cand`, and the value comparison on pop removed it.' },
        { text: 'Returns 2.', correct: false, why: 'That is the behaviour with the strict `<`.' },
        { text: 'Returns None.', correct: false, why: '`cand[0]` on an empty deque raises, it does not return None.' },
        { text: 'The first `pop()` raises.', correct: false, why: '`items` still has both 2s; the pop succeeds.' },
      ] },
      { type: 'complexity', id: 'cx-heap', prompt: [{ t: 'p', text: 'Window maximum with a max-heap of `(-value, index)` and lazy deletion of stale tops, for $n$ items:' }], options: [
        { text: '$O(n log n)$ time, $O(n)$ space', correct: true, why: 'Each item is pushed and popped at most once at $O(log n)$ each; stale entries can pile up to $O(n)$.' },
        { text: '$O(n)$ time', correct: false, why: 'Heap operations cost $O(log n)$; only the deque is linear.' },
        { text: '$O(nk)$ time', correct: false, why: 'That is rescanning each window.' },
        { text: '$O(n log k)$ time, $O(k)$ space', correct: false, why: 'Lazy deletion does not keep the heap at size $k$; a heap with real deletions (indexed heap) would.' },
      ] },
      { type: 'mcq', id: 'mcq-negatives', prompt: [{ t: 'p', text: 'Shortest subarray with sum $≥ 5$ in `[1, −1, 5]`. What does the usual shortest-window template (grow right, shrink while valid) return, and what is right?' }], options: [
        { text: 'It returns 3; the answer is 1. With a negative item, shrinking can make a window valid again, so the template stops too early. Prefix sums with a deque find `[5]`.', correct: true, why: 'This is chapter 38\'s counterexample; listing 4 returns 1.' },
        { text: 'Both give 1.', correct: false, why: 'The template never examines `[5]` alone: after removing the 1 the sum is 4 < 5 and it stops shrinking.' },
        { text: 'It returns −1.', correct: false, why: 'It does find the whole array (sum 5).' },
        { text: 'The template is right; negatives only matter for "longest".', correct: false, why: 'Both templates rely on monotone sums; negatives break them.' },
      ] },
      { type: 'mcq', id: 'mcq-front-rule', prompt: [{ t: 'p', text: 'In listing 4, why may the front start $i$ be popped as soon as $P[j] − P[i] ≥ k$?' }], options: [
        { text: 'Any later end that works with $i$ gives a longer subarray, so $i$ cannot improve the answer any more.', correct: true, why: 'We minimise length; $j$ is the closest end that works for $i$.' },
        { text: 'Because $P$ is increasing.', correct: false, why: '$P$ is not increasing when items are negative; only the deque\'s $P$ values are.' },
        { text: 'Because no other start can work with $j$.', correct: false, why: 'Later starts may also work with $j$; the loop keeps popping to find them.' },
        { text: 'To keep the deque size at most $k$.', correct: false, why: '$k$ here is a sum threshold, not a window size.' },
      ] },
      { type: 'complexity', id: 'cx-jump', prompt: [{ t: 'p', text: 'Jump game VI evaluated directly, scanning the previous $k$ values of $best$ for each $i$:' }], options: [
        { text: '$O(nk)$; the deque reduces it to $O(n)$', correct: true, why: 'Each step takes a max over a window of $k$ values.' },
        { text: '$O(n log k)$', correct: false, why: 'That would be a heap or balanced tree over the window.' },
        { text: '$O(2ⁿ)$', correct: false, why: 'Trying every path is exponential, but the recurrence avoids that.' },
        { text: '$O(n)$', correct: false, why: 'Only with the deque.' },
      ] },
    ],
    conceptual: [
      { id: 'con-invariant', question: 'State the invariant of the window-maximum deque, show that it is maintained, and prove that the front is the window maximum and that the algorithm is O(n).',
        modelAnswer: [{ t: 'p', text: 'After step $i$ the deque holds, in index order, exactly the indices $j$ of the window $[i − k + 1, i]$ with $a[j] > a[t]$ for all $j < t ≤ i$ (undominated), so values decrease from front to back. When $a[i]$ arrives, old indices with $a[j] ≤ a[i]$ become dominated; they are at the back, and the back loop removes exactly them; $i$ is pushed; index $i − k$ leaves the window and, if present, is the front, which the expiry check removes. The last index $j$ holding the window maximum $M$ is undominated and no deque index before it can exceed $M$, so it is the front. Each index is pushed once and popped at most once (back or front), so the total work is $O(n)$ for any $k$, with $O(k)$ extra space.' }],
        rubric: ['Precise invariant (in window + undominated).', 'Both removal rules justified.', 'Front = maximum argument.', 'Aggregate $O(n)$.'] },
      { id: 'con-shortest', question: 'Prove that the deque method for shortest subarray with sum ≥ k (negatives allowed) is correct.',
        modelAnswer: [{ t: 'p', text: 'Use prefix sums; a subarray $[i, j)$ has sum $P[j] − P[i]$. Front rule: if the front $i$ satisfies $P[j] − P[i] ≥ k$, record $j − i$ and drop $i$, since later ends only give longer subarrays with $i$. Back rule: if $t < j$ and $P[t] ≥ P[j]$, drop $t$: for every future end, start $j$ gives a sum at least as large and a shorter length. For optimality, fix $j$ and let $i*$ be the largest start with $P[i*] ≤ P[j] − k$. The back rule never removed $i*$ (that would need a later $t < j$ with $P[t] ≤ P[i*]$, contradicting maximality). If the front rule removed it earlier, a shorter length was recorded then. Otherwise it is in the deque at $j$, all entries before it have smaller $P$, so the front loop pops through it and records $j − i*$. Each index is pushed and popped once: $O(n)$.' }],
        rubric: ['Front rule justified.', 'Back rule (domination) justified.', 'Optimality via the largest valid start.', 'Linear time.'] },
      { id: 'con-choose', question: 'Compare four ways to get the maximum of every window of size k (slices, heap, two-stack max-queue, monotonic deque): time, space and when you would use each.',
        modelAnswer: [{ t: 'p', text: 'Slices: $O(nk)$ time, simplest, fine for tiny $k$ (measured 19.9 s for $n = 10⁵$, $k = 10⁴$). Heap with lazy deletion: $O(n log n)$ time, $O(n)$ space, easy to get right and extends to "k-th largest in a window" with more machinery; within about 1.5× of the deque in CPython. Two-stack max-queue: $O(1)$ amortized per operation, works for any associative summary (gcd, sums, min and max together), not just max. Monotonic deque: $O(n)$ time and $O(k)$ space, the fastest and the expected interview answer, but it relies on domination, so it only works for max/min-like summaries.' }],
        rubric: ['Correct complexities.', 'Mentions the domination requirement of the deque.', 'A sensible use case for each.'] },
    ],
    codingExercises: [
      { id: 'ex-sum-of-max', prompt: [{ t: 'p', text: 'Write `sum_of_window_max(nums, k)`: the sum, over all windows of $k$ consecutive items, of each window\'s maximum. $O(n)$.' }],
        starterCode: `def sum_of_window_max(nums, k):
    # your code here
    pass`,
        solution: `from collections import deque

def sum_of_window_max(nums, k):
    dq = deque()
    total = 0
    for i, x in enumerate(nums):
        while dq and nums[dq[-1]] <= x:
            dq.pop()
        dq.append(i)
        if dq[0] <= i - k:
            dq.popleft()
        if i >= k - 1:
            total += nums[dq[0]]
    return total`,
        tests: [
          { input: 'sum_of_window_max([1, 3, -1, -3, 5, 3, 6, 7], 3)', expected: '29' },
          { input: 'sum_of_window_max([2, 2], 1)', expected: '4' },
          { input: 'sum_of_window_max([5, 1, 4], 3)', expected: '5' },
        ] },
      { id: 'ex-min-queue', prompt: [{ t: 'p', text: 'Write a class `MinQueue` with `push(x)`, `pop()` (remove and return the oldest item) and `min()`, each $O(1)$ amortized, correct with duplicate values.' }],
        starterCode: `class MinQueue:
    # your code here
    pass`,
        solution: `from collections import deque

class MinQueue:
    def __init__(self):
        self.items = deque()
        self.cand = deque()            # non-decreasing front to back

    def push(self, x):
        self.items.append(x)
        while self.cand and self.cand[-1] > x:   # strict: keep equal values
            self.cand.pop()
        self.cand.append(x)

    def pop(self):
        x = self.items.popleft()
        if x == self.cand[0]:
            self.cand.popleft()
        return x

    def min(self):
        return self.cand[0]`,
        tests: [
          { input: '(lambda q: ([q.push(x) for x in [3, 1, 2]], [q.min(), q.pop(), q.min(), q.pop(), q.min()])[1])(MinQueue())', expected: '[1, 3, 1, 1, 2]' },
          { input: '(lambda q: ([q.push(x) for x in [1, 1]], [q.pop(), q.min()])[1])(MinQueue())', expected: '[1, 1]' },
          { input: '(lambda q: ([q.push(x) for x in [5, 4, 6]], [q.min(), q.pop(), q.pop(), q.min()])[1])(MinQueue())', expected: '[4, 5, 4, 6]' },
        ] },
      { id: 'ex-min-cost-jumps', prompt: [{ t: 'p', text: 'Stones `cost[0 … n − 1]`. You start on stone 0 and must reach stone $n − 1$; each jump moves forward 1 to $k$ stones. The cost of a route is the sum of `cost` over every stone you stand on (including the first and last). Write `min_jump_cost(cost, k)` in $O(n)$.' }],
        starterCode: `def min_jump_cost(cost, k):
    # your code here
    pass`,
        solution: `from collections import deque

def min_jump_cost(cost, k):
    best = [0] * len(cost)
    best[0] = cost[0]
    dq = deque([0])                    # indices into best, values increasing
    for i in range(1, len(cost)):
        if dq[0] < i - k:
            dq.popleft()
        best[i] = cost[i] + best[dq[0]]
        while dq and best[dq[-1]] >= best[i]:
            dq.pop()
        dq.append(i)
    return best[-1]`,
        tests: [
          { input: 'min_jump_cost([1, 100, 1, 1, 100, 1], 2)', expected: '4' },
          { input: 'min_jump_cost([7], 1)', expected: '7' },
          { input: 'min_jump_cost([1, 2, 3, 4], 1)', expected: '10' },
          { input: 'min_jump_cost([5, 9, 9, 9, 5], 4)', expected: '10' },
        ] },
    ],
    masteryChallenge: {
      id: 'monotonic-queue/robots-budget', title: 'Maximum number of consecutive robots within budget', level: 'interview', patterns: ['monotonic-queue', 'sliding-window'],
      statement: [{ t: 'p', text: 'Robot $i$ has charge time `charge[i]` and running cost `run[i]` (both positive). Running a group of $m$ **consecutive** robots costs $max(charge) + m · sum(run)$ over the group. Return the largest $m$ such that some group of $m$ consecutive robots costs at most `budget` (0 if none). Aim for $O(n)$ and prove that your window method is correct.' }],
      examples: [
        { input: 'charge = [3, 6, 1, 3, 4], run = [2, 1, 3, 4, 5], budget = 25', output: '3', explanation: 'Robots 0–2: $6 + 3 · (2 + 1 + 3) = 24 ≤ 25$.' },
        { input: 'charge = [11, 12, 19], run = [10, 8, 7], budget = 19', output: '0' },
      ],
      constraints: ['$1 ≤ n ≤ 5 × 10⁴$', '$1 ≤ charge[i], run[i] ≤ 10⁵$', '$1 ≤ budget ≤ 10¹⁵$'],
      hints: [
        'Is the condition shrink-safe? What happens to each of $max(charge)$, $m$ and $sum(run)$ when you remove a robot from either end?',
        'Use the longest-window template: grow `right`, shrink `left` while the cost exceeds the budget.',
        'Keep a running sum of `run` and a decreasing deque for $max(charge)$ in the window.',
      ],
      bruteForce: {
        idea: 'Try every group, extending each start with a running max and sum.',
        code: `def maximum_robots(charge, run, budget):
    best = 0
    n = len(charge)
    for i in range(n):
        top = total = 0
        for j in range(i, n):
            top = max(top, charge[j])
            total += run[j]
            if top + (j - i + 1) * total <= budget:
                best = max(best, j - i + 1)
    return best`,
        time: '$O(n²)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'Longest window with a running sum and a max deque.',
        code: `from collections import deque

def maximum_robots(charge, run, budget):
    dq = deque()                         # indices, charge values decreasing
    left = total = best = 0
    for right in range(len(charge)):
        while dq and charge[dq[-1]] <= charge[right]:
            dq.pop()
        dq.append(right)
        total += run[right]
        while dq and charge[dq[0]] + (right - left + 1) * total > budget:
            total -= run[left]           # shrink: remove robot 'left'
            left += 1
            if dq[0] < left:
                dq.popleft()
        best = max(best, right - left + 1)
    return best`,
        time: '$O(n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Shrink-safe.** Removing a robot from a group never increases $max(charge)$, strictly decreases $m$, and decreases $sum(run)$ (all costs are positive). So every term of $max(charge) + m · sum(run)$ is no larger: if a group is within budget, so is every sub-group. Hence for each `right` the valid starts form an interval ending at `right`, and its left end never moves back as `right` grows (if `[s, right + 1]` is valid then `[s, right]` is too). That is exactly the condition under which the longest-window template of [Sliding Window](#sliding-window) finds, for every `right`, the smallest valid `left`, and therefore the longest valid group.' },
        { t: 'p', text: '**The window summary.** `total` is updated by adding `run[right]` and subtracting `run[left]` (sums have an inverse). The maximum does not, so the deque supplies it: by section D\'s invariant, after expiring indices below `left`, `charge[dq[0]]` is the window maximum. When `left` passes `right` the window is empty and the deque is empty too; the guard `while dq and …` stops there, and `best` records 0 for that step. **Cost:** each index enters and leaves the deque once, and `left` advances at most $n$ times: $O(n)$, against $O(n²)$ for all groups. ∎' },
      ],
      tests: [
        { input: 'maximum_robots([3, 6, 1, 3, 4], [2, 1, 3, 4, 5], 25)', expected: '3' },
        { input: 'maximum_robots([11, 12, 19], [10, 8, 7], 19)', expected: '0' },
        { input: 'maximum_robots([1], [1], 2)', expected: '1' },
        { input: 'maximum_robots([1, 1, 1, 1], [1, 1, 1, 1], 17)', expected: '4' },
        { input: 'maximum_robots([8, 76, 74, 9, 75, 71, 71, 42, 15, 58, 88, 38, 56, 59, 10, 11], [1, 92, 41, 63, 22, 37, 37, 8, 68, 97, 39, 59, 45, 50, 29, 37], 412)', expected: '3' },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      '**Monotonic queue:** a deque of indices with values decreasing (for max) from front to back. **Back rule:** pop indices whose value is $≤$ the new one (dominated forever). **Front rule:** pop the front when it leaves the window. **Read** the front.',
      '**Invariant:** the deque holds exactly the window\'s undominated indices; the last occurrence of the window maximum is the front.',
      '**$O(n)$ for any $k$:** each index pushed once, popped at most once. Space $O(k)$ (worst case a decreasing input). Measured: 0.057 s vs 19.9 s for slices ($n = 10⁵$, $k = 10⁴$); heap 1.5× slower.',
      '**Max-queue for any FIFO:** a candidate deque beside the real queue; pop the candidate front when it equals the removed value, so the back pop must be **strict** (`<`) to keep duplicates.',
      '**Variable windows:** two deques (max and min) make "$max − min ≤ limit$" an ordinary shrink-safe window: longest, or count with `right − left + 1`.',
      '**Shortest sum $≥ k$ with negatives:** prefix sums + an increasing deque; front rule (record and drop), back rule (drop $t$ if $P[t] ≥ P[j]$).',
      '**Recurrences over the last $k$ values** ($best[i] = value[i] + max(best[i − k … i − 1])$): window maximum over $best$, $O(nk) → O(n)$. [Advanced]',
    ],
    complexity: [
      { operation: 'window max / min', worst: '$Θ(n)$', space: '$O(k)$', why: 'Each index pushed and popped at most once.' },
      { operation: 'max-queue push / pop / max', worst: '$O(1)$ amortized', space: '$O(n)$', why: 'Each candidate popped at most once.' },
      { operation: 'shortest sum ≥ k (negatives)', worst: '$Θ(n)$', space: '$O(n)$', why: 'Each prefix index pushed and popped once.' },
    ],
    templates: [
      { id: 'tpl-window-max', title: 'Maximum of every window of size k', code: `from collections import deque

dq, out = deque(), []
for i, x in enumerate(nums):
    while dq and nums[dq[-1]] <= x:      # >= for the minimum
        dq.pop()
    dq.append(i)
    if dq[0] <= i - k:
        dq.popleft()
    if i >= k - 1:
        out.append(nums[dq[0]])` },
      { id: 'tpl-max-queue', title: 'Max-queue (value-based, duplicates safe)', code: `def push(x):
    items.append(x)
    while cand and cand[-1] < x:         # strict
        cand.pop()
    cand.append(x)

def pop():
    x = items.popleft()
    if x == cand[0]:
        cand.popleft()
    return x` },
      { id: 'tpl-shortest', title: 'Shortest subarray with sum ≥ k (negatives allowed)', code: `dq = deque()
for j in range(len(P)):                  # P = prefix sums with P[0] = 0
    while dq and P[j] - P[dq[0]] >= k:
        best = min(best, j - dq.popleft())
    while dq and P[dq[-1]] >= P[j]:
        dq.pop()
    dq.append(j)` },
      { id: 'tpl-dp', title: 'Recurrence over the last k values', code: `best[0] = value[0]
dq = deque([0])
for i in range(1, n):
    if dq[0] < i - k:
        dq.popleft()
    best[i] = value[i] + best[dq[0]]
    while dq and best[dq[-1]] <= best[i]:
        dq.pop()
    dq.append(i)` },
    ],
  },

  flashcards: [
    { id: 'fc-what', front: 'What is a monotonic queue?', back: 'A deque of indices kept in decreasing (or increasing) value order, popping dominated items at the back and expired items at the front.' },
    { id: 'fc-dominated', front: 'When is an index dominated (window max)?', back: 'When a newer index in the window has a value at least as large: it lives longer and is no worse.' },
    { id: 'fc-front', front: 'Why is the front the window maximum?', back: 'The last occurrence of the maximum is undominated, and nothing before it in the deque can be larger.' },
    { id: 'fc-order', front: 'Expire or read first?', back: 'Expire the front (`dq[0] <= i - k`), then read `nums[dq[0]]`.' },
    { id: 'fc-cost', front: 'Cost of window maximum with a deque?', back: '$O(n)$ time for any $k$ (each index pushed and popped once), $O(k)$ space.' },
    { id: 'fc-heap', front: 'Heap alternative?', back: 'Max-heap of `(-value, index)`, pop stale tops: $O(n log n)$, about 1.5× slower in CPython.' },
    { id: 'fc-ties', front: 'Tie rule in a value-based max-queue?', back: 'Strict back pop (`<`): equal values each keep a candidate, or a duplicate max vanishes on pop.' },
    { id: 'fc-two-deques', front: 'Longest subarray with max − min ≤ limit?', back: 'Shrink-safe window with a max deque and a min deque; pop fronts that fall behind `left`.' },
    { id: 'fc-shortest', front: 'Shortest sum ≥ k with negatives?', back: 'Prefix sums + increasing deque. Front: record and drop while $P[j] − P[front] ≥ k$. Back: drop while $P[back] ≥ P[j]$.' },
    { id: 'fc-dp', front: 'Monotonic-queue optimisation?', back: '$best[i] = value[i] + max(best[i − k … i − 1])$: window max over $best$, $O(nk) → O(n)$.' },
  ],
};
