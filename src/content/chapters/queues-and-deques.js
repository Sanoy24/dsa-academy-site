// Chapter 18 · Queues and Deques. Data only (schema v1): no functions, no markup.
export default {
  schemaVersion: 1,
  id: 'queues-and-deques',

  // A — objectives
  objectives: [
    'Define the queue as an abstract data type (enqueue, dequeue, peek, is-empty) with first-in, first-out order, and contrast it with the stack.',
    'Explain why `list.pop(0)` makes a Python list an $O(n)$-per-operation queue, and measure the difference against `collections.deque`.',
    'Implement a queue three ways (circular buffer, linked list with a tail pointer, two stacks), prove each operation\'s cost, including the amortized $O(1)$ of the two-stack queue.',
    'Use the double-ended queue (deque): which operations are $O(1)$, which are $O(n)$ (indexing in the middle), and how `maxlen` gives a bounded "last $k$ items" buffer.',
    'Recognise queue problems (process in arrival order, simulate turns, explore level by level) and explain why a FIFO queue explores in order of distance.',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'stacks': 'The queue is the stack\'s mirror image, and this chapter builds a queue out of two stacks. You need the stack ADT, the list-backed stack with the top at the end, and the "each item pushed and popped at most once" argument for amortized cost.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'At a ticket counter the rule is the opposite of a pile of plates: the person who has waited longest is served next. New arrivals join at the **back**; service happens at the **front**. Nobody overtakes.' },
    { t: 'p', text: 'A **queue** is that line as a data structure: values are added (**enqueued**) at the back and removed (**dequeued**) from the front. The rule is **FIFO**, first in, first out. Where a [stack](#stacks) always answers "what is the most recent unresolved thing?", a queue answers "what has been waiting longest?". That is the right question for printers, network packets, web-server requests, CPU scheduling, and for exploring a graph or a maze level by level, which is how you find the fewest moves to anywhere.' },
    { t: 'p', text: 'The surprise for Python programmers is that the obvious implementation, a `list` with `append` and `pop(0)`, is slow: every `pop(0)` shifts the whole list. This chapter shows why, builds the structures that fix it, and introduces the **deque** (pronounced "deck"), which can add and remove at both ends in $O(1)$.' },
    { t: 'predict', prompt: 'Enqueue 1, enqueue 2, enqueue 3, dequeue, enqueue 4, dequeue, dequeue. Which value is left in the queue?', accept: ['4'], numeric: true, placeholder: 'the remaining value', explain: '**4.** After three enqueues the queue is `1 2 3` (front on the left). Dequeue removes 1; enqueue 4 gives `2 3 4`; dequeue removes 2; dequeue removes 3. Only 4 remains. The same sequence on a stack leaves 1: the two structures remove from opposite ends.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'adt', title: 'The queue as an abstract data type', label: 'essential',
      blocks: [
        { t: 'p', text: 'Like the stack, the queue is an **abstract data type**: a set of operations with promised behaviour, independent of storage.' },
        { t: 'table', head: ['Operation', 'Effect', 'On an empty queue'], rows: [
          ['`enqueue(x)`', 'add `x` at the back', 'fine'],
          ['`dequeue()`', 'remove and return the front value', 'error (underflow)'],
          ['`peek()` (or `front()`)', 'return the front value without removing it', 'error'],
          ['`is_empty()`', 'whether the queue holds no values', '`True`'],
        ], caption: 'Often also `size()`. Python\'s `deque` calls these `append`, `popleft`, `q[0]` and `not q`.' },
        { t: 'p', text: '**The FIFO property, stated precisely:** `dequeue` always returns the value enqueued **earliest** among those not yet dequeued. Equivalently, values leave in exactly the order they arrived. A stack reverses order; a queue preserves it.' },
        { t: 'figure', diagram: { kind: 'queue', values: [1, 2, 3] }, caption: 'After `enqueue(1)`, `enqueue(2)`, `enqueue(3)`. The front is 1, the oldest value; `dequeue()` returns 1, then 2, then 3: the same order they went in.' },
        { t: 'table', head: ['', 'Stack', 'Queue'], rows: [
          ['Removes', 'the newest value (LIFO)', 'the oldest value (FIFO)'],
          ['Ends used', 'one (the top)', 'two (back for adding, front for removing)'],
          ['Output order', 'reverse of input', 'same as input'],
          ['Typical question', '"what is the most recent open item?"', '"what has waited longest?"'],
          ['Graph exploration', 'depth-first ([DFS](#dfs))', 'breadth-first ([BFS](#bfs))'],
        ] },
        { t: 'p', text: 'Because a queue uses **two** ends, implementing it is harder than implementing a stack. A dynamic array is fast at one end only, so something has to give: the next three sections show three ways around it.' },
      ],
    },
    {
      id: 'list-trap', title: 'Why a Python list is a poor queue', label: 'essential',
      blocks: [
        { t: 'p', text: 'A `list` stores its elements contiguously, element 0 first ([Arrays](#arrays)). `append(x)` writes past the end: amortized $O(1)$. But `pop(0)` removes element 0, and to keep the elements contiguous starting at index 0 it must shift every remaining element one slot left: $n − 1$ moves. `insert(0, x)` has the same problem in the other direction.' },
        { t: 'p', text: 'So a queue of $n$ values drained with `pop(0)` costs $(n − 1) + (n − 2) + … + 0 = n(n − 1)/2$ element moves: $Θ(n²)$ in total. It is still a *correct* queue, which is exactly what makes the bug dangerous: tests on small inputs pass.' },
        { t: 'table', head: ['$n$ enqueues, then $n$ dequeues', '`list` with `pop(0)`', '`deque` with `popleft()`'], rows: [
          ['$n = 10⁵$', '3.97 s', '0.02 s'],
          ['$n = 2 × 10⁵$', '26.9 s', '0.03 s'],
        ], caption: 'Measured on CPython 3.13. Doubling $n$ multiplied the list time by about 7 (at least the 4 that $Θ(n²)$ predicts; larger arrays also fall out of the CPU cache), while the deque time roughly doubled.' },
        { t: 'callout', tone: 'counterexample', title: '"Just keep a head index" leaks memory', blocks: [
          { t: 'p', text: 'One fix is to never remove anything: keep a list and an integer `head`, read `items[head]` and increment `head`. Each dequeue is $O(1)$, but the dequeued values are never freed. A long-running queue that has processed $10⁹$ items but holds 10 still occupies memory for $10⁹$. The fix is to compact occasionally (copy the live part when `head` passes half the list), which is the circular buffer\'s idea done less neatly.' },
        ] },
        { t: 'callout', tone: 'tip', title: 'In interviews', blocks: [
          { t: 'p', text: 'Write `from collections import deque` and use `q.append(x)`, `q.popleft()`, `q[0]` and `while q:`. Saying "I use a deque because `list.pop(0)` is $O(n)$" is a small point that interviewers notice.' },
        ] },
      ],
    },
    {
      id: 'circular-buffer', title: 'The circular buffer (ring buffer)', label: 'essential',
      blocks: [
        { t: 'p', text: 'The problem with the list was that the front is pinned to index 0. A **circular buffer** lets the front move. Keep a fixed-capacity array `a`, an index `head` of the front element and a count `size`. The elements occupy `size` consecutive slots starting at `head`, **wrapping around** from the last slot to slot 0, as if the array were bent into a ring.' },
        { t: 'list', items: [
          '**Front** is `a[head]`.',
          '**Back slot** (where the next value goes) is `(head + size) % cap`.',
          '**Enqueue:** write at the back slot, `size += 1`.',
          '**Dequeue:** read `a[head]`, clear the slot, `head = (head + 1) % cap`, `size −= 1`.',
        ] },
        { t: 'p', text: 'The `% cap` (remainder) is what makes the array circular: index `cap` becomes 0, `cap + 1` becomes 1, and so on. No element ever moves, so both operations are $O(1)$ in the worst case while the buffer is not full.' },
        { t: 'figure', diagram: { kind: 'array', values: ['E', '·', '·', 'B', 'C', 'D'], pointers: { head: 3 }, highlight: [3, 4, 5, 0] }, caption: 'Capacity 6, `head = 3`, `size = 4`: the queue is B C D E, read from `head` and wrapping past the end to slot 0. The next enqueue goes to slot $(3 + 4) \% 6 = 1$.' },
        { t: 'callout', tone: 'counterexample', title: 'Two indices alone cannot tell empty from full', blocks: [
          { t: 'p', text: 'A common design keeps `head` and `tail` (one past the back) and no count. Then "empty" means `head == tail`. But after `cap` enqueues on an empty buffer, `tail` has wrapped all the way around and again `head == tail`. The two states look identical. The fixes: store `size` (as here), or keep one slot always unused so "full" is `(tail + 1) % cap == head`.' },
        ] },
        { t: 'h', text: 'When it fills up: grow by a factor' },
        { t: 'p', text: 'A bounded buffer can refuse new values (the audio and network buffers in operating systems do). An unbounded queue grows instead: allocate an array twice as large and copy the elements **in queue order**, from `head` around the ring, into slots `0 … size − 1` of the new array, then set `head = 0`. Copying the old array slot by slot would be wrong, since a wrapped queue would come out with its back before its front. As with [dynamic arrays](#dynamic-arrays), doubling makes the total copying over $n$ enqueues less than $2n$, so enqueue is $O(1)$ amortized.' },
        { t: 'callout', tone: 'proof', title: 'The circular buffer is a correct queue', blocks: [
          { t: 'p', text: '**Invariant:** the queue\'s values, front to back, are `a[head], a[(head+1) % cap], …, a[(head+size−1) % cap]`, and `0 ≤ size ≤ cap`. Enqueue writes the new value at `(head + size) % cap`, the slot right after the back, and increments `size`: the sequence gains the value at its end. Dequeue returns `a[head]`, the first value, and advances `head` by one while decrementing `size`: the sequence loses exactly its first value. Growth copies the sequence in order into a fresh array with `head = 0`, which preserves it. So every operation does what the ADT promises. ∎' },
        ] },
      ],
    },
    {
      id: 'linked-queue', title: 'A linked list with a tail pointer', label: 'essential',
      blocks: [
        { t: 'p', text: 'A singly linked list ([Linked Lists](#linked-lists)) removes from the head in $O(1)$. Adding at the far end is $O(n)$ if you have to walk there, so keep a second reference, `tail`, to the last node. Then enqueue links a new node after `tail` and moves `tail` to it; dequeue moves `head` to `head.next`. Both are $O(1)$ in the worst case, with no resize ever.' },
        { t: 'figure', diagram: { kind: 'linked-list', values: [1, 2, 3], pointers: { head: 0, tail: 2 } }, caption: 'A linked queue holding 1 2 3. Dequeue removes at `head`; enqueue attaches after `tail`. Neither walks the list.' },
        { t: 'callout', tone: 'warning', title: 'The last node: reset the tail', blocks: [
          { t: 'p', text: 'When the queue becomes empty, `head` becomes `None` but `tail` still points at the node just removed. The next enqueue would link the new node after that dead node, and `head` would stay `None`. Dequeue must set `tail = None` when `head` becomes `None`, and enqueue on an empty queue must set **both** `head` and `tail`.' },
        ] },
        { t: 'p', text: 'Which ends play which role matters. Dequeuing at the **tail** of a singly linked list would need the node before the tail, which only a walk from the head can find: $O(n)$. So the front of the queue is the list\'s head and the back is its tail.' },
      ],
    },
    {
      id: 'two-stacks', title: 'A queue from two stacks, and why it is amortized O(1)', label: 'essential',
      blocks: [
        { t: 'p', text: 'A classic interview question: build a queue using only stacks. One stack cannot do it (it returns the newest value), but **two** can, because reversing a reversal restores the original order.' },
        { t: 'list', items: [
          'Keep an `inbox` stack and an `outbox` stack.',
          '**Enqueue:** push onto `inbox`.',
          '**Dequeue:** if `outbox` is empty, pop every value from `inbox` and push it onto `outbox` (this reverses them, so the oldest value ends on top). Then pop from `outbox`.',
        ] },
        { t: 'p', text: '**Why the order is right.** The values in `outbox`, top to bottom, are older than everything in `inbox`, and among themselves are ordered oldest first, because they arrived in `inbox` in age order (oldest at the bottom) and the transfer flipped them. So the top of `outbox`, when it is non-empty, is always the oldest value overall. The transfer happens only when `outbox` is empty: transferring while `outbox` still holds values would put newer values on top of older ones.' },
        { t: 'callout', tone: 'proof', title: 'Amortized cost: each value is moved at most four times', blocks: [
          { t: 'p', text: 'A single dequeue can cost $Θ(n)$: the transfer moves everything in `inbox`. But follow one value through its whole life: it is pushed onto `inbox` once, popped from `inbox` at most once (during one transfer), pushed onto `outbox` at most once, and popped from `outbox` at most once. That is at most **4** stack operations per value. So any sequence of $n$ enqueues and any number of dequeues costs at most $4n$ stack operations in total: $O(1)$ amortized per operation ([Amortized Analysis](#amortized-analysis)). ∎' },
          { t: 'p', text: '**The same with a potential function:** let $Φ = 2 × |inbox|$. An enqueue costs 1 and raises $Φ$ by 2: amortized 3. A transfer of $k$ values costs $2k$ and lowers $Φ$ by $2k$: amortized 0. A pop from `outbox` costs 1 and leaves $Φ$ unchanged. Every operation has amortized cost at most 3, and $Φ ≥ 0$ always.' },
        ] },
        { t: 'callout', tone: 'counterexample', title: 'Moving everything back after each dequeue', blocks: [
          { t: 'p', text: 'A tempting variant pours `inbox` into `outbox`, pops, and pours the rest back so that `inbox` is again "the queue". Each dequeue then moves every value twice: alternating enqueue and dequeue on a queue of $n$ values costs $Θ(n)$ per operation. The amortized argument only works because a value, once in `outbox`, stays there until it leaves.' },
        ] },
        { t: 'p', text: 'In Python the two-stack queue is slower than `deque` (0.66 s against 0.23 s for $10⁶$ enqueues then $10⁶$ dequeues), so use it when the question demands it, or in settings where stacks are what you have, such as purely functional languages, where it is the standard immutable queue.' },
      ],
    },
    {
      id: 'deque', title: 'The double-ended queue and Python\'s collections.deque', label: 'essential',
      blocks: [
        { t: 'p', text: 'A **deque** (double-ended queue) allows adding and removing at **both** ends. It can act as a stack (one end), a queue (add at one end, remove at the other), or both at once. Python\'s `collections.deque` is the structure to reach for:' },
        { t: 'table', head: ['Operation', '`deque`', '`list`', 'Why'], rows: [
          ['`append(x)` / `pop()` (right end)', '$O(1)$', '$O(1)$ amortized', 'both are fast at the right end'],
          ['`appendleft(x)` / `popleft()`', '$O(1)$', '$O(n)$ (`insert(0, x)`, `pop(0)`)', 'the list shifts every element'],
          ['`d[0]`, `d[-1]`', '$O(1)$', '$O(1)$', 'both ends are directly reachable'],
          ['`d[i]` in the middle', '$O(n)$', '$O(1)$', 'the deque walks block by block from the nearer end'],
          ['`x in d`, `d.remove(x)`', '$O(n)$', '$O(n)$', 'linear search in both'],
          ['`d.rotate(k)`', '$O(|k|)$', 'slicing: $O(n)$', 'moves $|k|$ items from one end to the other'],
        ] },
        { t: 'h', text: 'How it is built' },
        { t: 'p', text: 'CPython\'s deque is a **doubly linked list of blocks**, each block an array of 64 slots, with indices marking where the used part of the first and last blocks begins and ends. Adding at either end writes into the end block, allocating a new block only every 64 operations, and no element ever moves. That is why both ends are $O(1)$ in the **worst** case (not just amortized). The price is indexing: `d[i]` must hop through $i / 64$ blocks. Measured: $10⁵$ reads of the middle of a $10⁵$-element deque took 1.18 s; the same reads on a list took 0.017 s.' },
        { t: 'h', text: 'maxlen: a bounded window for free' },
        { t: 'p', text: '`deque(maxlen=k)` holds at most `k` items. Appending to a full deque silently drops the item at the **other** end. So `recent = deque(maxlen=5)` always holds the last 5 values appended: a sliding window over a stream, in $O(1)$ per append, with no bookkeeping.' },
        { t: 'code', code: `from collections import deque

d = deque([2, 3])
d.appendleft(1)          # deque([1, 2, 3])
d.append(4)              # deque([1, 2, 3, 4])
d.rotate(1)              # deque([4, 1, 2, 3])   last item moved to the front
d.rotate(-1)             # deque([1, 2, 3, 4])   and back
print(d.popleft(), d.pop(), d)     # 1 4 deque([2, 3])

recent = deque(maxlen=3)
for x in range(1, 6):
    recent.append(x)
print(recent)            # deque([3, 4, 5], maxlen=3)` },
        { t: 'callout', tone: 'warning', title: 'Do not mutate a deque while iterating over it', blocks: [
          { t: 'p', text: '`for x in d: d.append(…)` raises `RuntimeError: deque mutated during iteration`. Queue-processing loops are written `while d: x = d.popleft(); …`, which is safe because it never iterates over the deque itself.' },
        ] },
      ],
    },
    {
      id: 'uses', title: 'What queues are used for', label: 'essential',
      blocks: [
        { t: 'table', head: ['Use', 'What waits in the queue'], rows: [
          ['Breadth-first search', 'discovered nodes whose neighbours are not yet explored ([BFS](#bfs))'],
          ['Level-order tree traversal', 'nodes of the current and next level ([Tree Traversals](#tree-traversals))'],
          ['CPU and job scheduling (round robin)', 'processes waiting for their next time slice'],
          ['Printers, web servers, message brokers', 'requests in arrival order'],
          ['Buffers between producer and consumer', 'data produced but not yet consumed (keyboard input, network packets, audio)'],
          ['"Last $k$" windows and rate limiters', 'recent events, oldest dropped first'],
        ] },
        { t: 'h', text: 'Why a queue explores in order of distance' },
        { t: 'p', text: 'Searching outward from a start node, enqueue the start, then repeatedly dequeue a node and enqueue each neighbour not seen before. Because the queue is FIFO, all nodes one step away are dequeued before any node two steps away, those before any three steps away, and so on. The first time a node is reached, it is reached by a fewest-steps path. A stack in the same loop would dive down one path first and give no such guarantee. Worked example 4 traces this; [Breadth-First Search](#bfs) proves it in full and builds on it.' },
        { t: 'callout', tone: 'proof', title: 'The queue holds at most two consecutive distances', blocks: [
          { t: 'p', text: 'Let $d(v)$ be the number of steps at which $v$ was discovered (the start has $d = 0$, and a node discovered from $u$ gets $d(u) + 1$). **Claim:** at all times the queue, front to back, has non-decreasing $d$ values, and the last differs from the first by at most 1. Initially it holds only the start. Dequeuing the front $u$ (with the smallest value, $d(u)$) and enqueuing nodes with $d(u) + 1$ at the back keeps both properties, because every value in the queue was between $d(u)$ and $d(u) + 1$. So nodes are dequeued in non-decreasing order of $d$. ∎' },
        ] },
        { t: 'h', text: 'What is not a FIFO queue' },
        { t: 'p', text: 'A **priority queue** removes the value with the highest priority (for example the smallest), not the oldest. Despite the name it is not a queue in this chapter\'s sense, and it is built on a heap ([Heaps](#heaps)). `queue.Queue` from the standard library is a FIFO queue with locks, for passing work between **threads**; in single-threaded code it only adds overhead, so use `deque`.' },
      ],
    },
    {
      id: 'producer-consumer', title: 'Bounded buffers and producer–consumer queues', label: 'advanced',
      blocks: [
        { t: 'p', text: 'When one part of a system produces work faster than another consumes it, a queue between them absorbs bursts. If it is unbounded, a producer that is permanently faster makes it grow until memory runs out. Real systems therefore bound the queue and choose a policy when it is full: **block** the producer until there is room (`queue.Queue(maxsize=k).put` does this), **drop** the newest item, or **drop** the oldest (a `deque(maxlen=k)`). This choice, called back-pressure, is a design decision, not an implementation detail: dropping the oldest suits a live video feed, blocking suits a job queue where no job may be lost.' },
        { t: 'p', text: 'In CPython, `deque.append` and `deque.popleft` are atomic, so one thread can append while another pops without corrupting the deque. That is not the same as being a full producer–consumer queue: there is no way to *wait* for an item without spinning, which is what `queue.Queue` adds with its locks and condition variables.' },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { viz: 'stack-queue', state: { mode: 'two-stacks' }, caption: 'Step through a queue built from two stacks. One dequeue can move many values, but each value moves only once.' },
    { diagram: { kind: 'queue', values: ['A', 'B', 'C', 'D'] }, caption: 'A FIFO queue: A arrived first and leaves first; a new value joins behind D.' },
    { diagram: { kind: 'array', values: ['G', 'H', '·', '·', 'E', 'F'], pointers: { head: 4 }, highlight: [4, 5, 0, 1] }, caption: 'A circular buffer of capacity 6 after wrapping: `head = 4`, `size = 4`, queue E F G H. The back slot is $(4 + 4) \% 6 = 2$.' },
    { diagram: { kind: 'array', values: ['E', 'F', 'G', 'H', '·', '·', '·', '·'], pointers: { head: 0 } }, caption: 'The same queue after growing to capacity 8: the elements are copied in queue order starting at slot 0, so the wrap disappears and `head = 0`.' },
  ],

  // F — code
  code: [
    {
      id: 'circular-queue', title: 'A growable circular-buffer queue',
      code: `class CircularQueue:
    """FIFO queue on a ring buffer that doubles when full."""

    def __init__(self, capacity=4):
        self._a = [None] * capacity
        self._head = 0                 # index of the front element
        self._size = 0                 # number of elements stored

    def enqueue(self, x):
        if self._size == len(self._a):
            self._grow()
        back = (self._head + self._size) % len(self._a)
        self._a[back] = x
        self._size += 1

    def dequeue(self):
        if self._size == 0:
            raise IndexError("dequeue from empty queue")
        x = self._a[self._head]
        self._a[self._head] = None     # let the value be freed
        self._head = (self._head + 1) % len(self._a)
        self._size -= 1
        return x

    def peek(self):
        if self._size == 0:
            raise IndexError("peek at empty queue")
        return self._a[self._head]

    def is_empty(self):
        return self._size == 0

    def __len__(self):
        return self._size

    def _grow(self):
        old, cap = self._a, len(self._a)
        # copy in QUEUE order, front first, so the wrap disappears
        self._a = [old[(self._head + i) % cap] for i in range(self._size)]
        self._a += [None] * cap        # capacity doubles
        self._head = 0

q = CircularQueue(capacity=2)
for x in "abc":
    q.enqueue(x)                       # the third enqueue grows the buffer
print(q.dequeue(), q.peek(), len(q))   # a b 2
q.enqueue("d"); q.enqueue("e")
print([q.dequeue() for _ in range(len(q))])   # ['b', 'c', 'd', 'e']`,
      walkthrough: [
        { lines: [4, 7], text: 'Three fields describe the whole queue: the array, where the front is, and how many elements there are. Storing `_size` is what distinguishes an empty buffer from a full one.' },
        { lines: [9, 14], text: 'The back slot is `head + size`, wrapped by `% len`. When the buffer is full, grow first. Writing the slot and incrementing the size is $O(1)$.' },
        { lines: [16, 23], text: 'Read the front, clear its slot so the queue does not keep a reference to a value it no longer holds, and advance `head` one step around the ring. Nothing shifts: $O(1)$ worst case.' },
        { lines: [36, 41], text: 'Growth copies the elements in queue order, from `head` around the ring, so they occupy slots `0 … size − 1` of the new array, then doubles the capacity and resets `head`. Copying `old` slot by slot instead would scramble a wrapped queue. Doubling makes enqueue amortized $O(1)$.' },
        { lines: [43, 48], text: 'Starting at capacity 2 forces a growth on the third enqueue; the order `a b c d e` survives it.' },
      ],
      tests: [
        { input: '(lambda q: ([q.enqueue(i) for i in range(10)], [q.dequeue() for _ in range(10)])[1])(CircularQueue(1))', expected: '[0, 1, 2, 3, 4, 5, 6, 7, 8, 9]' },
        { input: '(lambda q: (q.enqueue(1), q.enqueue(2), q.dequeue(), q.enqueue(3), q.enqueue(4), q.enqueue(5), [q.dequeue() for _ in range(4)])[-1])(CircularQueue(3))', expected: '[2, 3, 4, 5]' },
        { input: '(lambda q: (q.enqueue("x"), q.peek(), len(q), q.is_empty())[1:])(CircularQueue())', expected: "('x', 1, False)" },
        { input: 'CircularQueue().is_empty()', expected: 'True' },
      ],
    },
    {
      id: 'linked-and-two-stack', title: 'A linked queue and a queue from two stacks',
      code: `class _Node:
    __slots__ = ("val", "next")

    def __init__(self, val):
        self.val = val
        self.next = None

class LinkedQueue:
    """FIFO queue on a singly linked list: dequeue at head, enqueue at tail."""

    def __init__(self):
        self._head = None
        self._tail = None
        self._size = 0

    def enqueue(self, x):
        node = _Node(x)
        if self._tail is None:         # empty queue: the node is both ends
            self._head = self._tail = node
        else:
            self._tail.next = node
            self._tail = node
        self._size += 1

    def dequeue(self):
        if self._head is None:
            raise IndexError("dequeue from empty queue")
        node = self._head
        self._head = node.next
        if self._head is None:         # removed the last node
            self._tail = None
        self._size -= 1
        return node.val

    def __len__(self):
        return self._size

class TwoStackQueue:
    """FIFO queue from two LIFO stacks: amortized O(1) per operation."""

    def __init__(self):
        self._inbox = []               # newest on top
        self._outbox = []              # oldest on top

    def enqueue(self, x):
        self._inbox.append(x)

    def dequeue(self):
        if not self._outbox:
            if not self._inbox:
                raise IndexError("dequeue from empty queue")
            while self._inbox:         # reverse inbox into outbox
                self._outbox.append(self._inbox.pop())
        return self._outbox.pop()

    def __len__(self):
        return len(self._inbox) + len(self._outbox)

for q in (LinkedQueue(), TwoStackQueue()):
    q.enqueue(1); q.enqueue(2)
    first = q.dequeue()
    q.enqueue(3)
    print(first, q.dequeue(), q.dequeue(), len(q))   # 1 2 3 0`,
      walkthrough: [
        { lines: [8, 14], text: 'Two references, one per end. `_tail` exists only so that enqueue does not have to walk the list.' },
        { lines: [16, 23], text: 'On an empty queue the new node is both the head and the tail. Otherwise link it after the current tail and move the tail. Two assignments: $O(1)$ worst case.' },
        { lines: [25, 33], text: 'Remove at the head. If that empties the queue, `_tail` must be cleared too; forgetting this leaves `_tail` pointing at a removed node, and the next enqueue would attach to it while `_head` stays `None`.' },
        { lines: [38, 46], text: 'The two-stack queue: enqueue is a plain push onto `_inbox`.' },
        { lines: [48, 54], text: 'Transfer only when `_outbox` is empty. Popping `_inbox` into `_outbox` reverses it, so the oldest value lands on top. A single dequeue can move many values, but each value is moved at most once in its life, so the amortized cost is $O(1)$.' },
        { lines: [59, 63], text: 'Interleaving enqueues and dequeues checks the subtle case: 3 is enqueued after a transfer and must wait behind 2, which it does because `_outbox` still holds 2.' },
      ],
      tests: [
        { input: '(lambda q: ([q.enqueue(i) for i in range(5)], [q.dequeue() for _ in range(5)])[1])(LinkedQueue())', expected: '[0, 1, 2, 3, 4]' },
        { input: '(lambda q: (q.enqueue(1), q.dequeue(), q.enqueue(2), q.dequeue(), len(q)))(LinkedQueue())[1:]', expected: '(1, None, 2, 0)' },
        { input: '(lambda q: (q.enqueue(1), q.enqueue(2), q.dequeue(), q.enqueue(3), q.enqueue(4), q.dequeue(), q.dequeue(), q.dequeue()))(TwoStackQueue())', expected: '(None, None, 1, None, None, 2, 3, 4)' },
      ],
    },
    {
      id: 'bfs-preview', title: 'Exploring by distance with a deque',
      code: `from collections import deque

def hops_from(graph, start):
    """Fewest edges from start to every reachable node (unweighted graph)."""
    dist = {start: 0}
    q = deque([start])
    while q:
        u = q.popleft()                # the oldest discovered node
        for v in graph[u]:
            if v not in dist:          # first discovery = fewest hops
                dist[v] = dist[u] + 1
                q.append(v)
    return dist

graph = {
    "A": ["B", "C"],
    "B": ["A", "D"],
    "C": ["A", "D", "E"],
    "D": ["B", "C", "F"],
    "E": ["C", "F"],
    "F": ["D", "E"],
}
print(hops_from(graph, "A"))
# {'A': 0, 'B': 1, 'C': 1, 'D': 2, 'E': 2, 'F': 3}`,
      walkthrough: [
        { lines: [3, 6], text: '`dist` records each node the first time it is discovered, and doubles as the "seen" set. The queue starts with just the start node.' },
        { lines: [7, 12], text: 'Dequeue the oldest discovered node and discover its unseen neighbours one step further away. Because the queue is FIFO, nodes leave in non-decreasing order of distance, so the first discovery of a node is along a fewest-hops path. Each node is enqueued once and each adjacency list is scanned once: $O(V + E)$ for $V$ nodes and $E$ edges.' },
        { lines: [15, 24], text: 'The graph as a dict of neighbour lists. `F` is 3 hops away (`A → B → D → F` or `A → C → E → F`), even though there are longer routes too. [Breadth-First Search](#bfs) develops this loop fully.' },
      ],
      tests: [
        { input: 'hops_from({"A": ["B", "C"], "B": ["A", "D"], "C": ["A", "D", "E"], "D": ["B", "C", "F"], "E": ["C", "F"], "F": ["D", "E"]}, "A")["F"]', expected: '3' },
        { input: 'hops_from({1: [2], 2: [3], 3: [], 4: [1]}, 1)', expected: '{1: 0, 2: 1, 3: 2}' },
        { input: 'hops_from({0: []}, 0)', expected: '{0: 0}' },
      ],
    },
    {
      id: 'round-robin', title: 'Round-robin scheduling with a deque',
      code: `from collections import deque

def round_robin(jobs, quantum):
    """jobs: list of (name, time needed). Returns (name, finish time) in finishing order."""
    q = deque(jobs)
    clock = 0
    finished = []
    while q:
        name, left = q.popleft()
        run = min(quantum, left)
        clock += run
        if left > run:
            q.append((name, left - run))   # unfinished: back of the line
        else:
            finished.append((name, clock))
    return finished

print(round_robin([("A", 5), ("B", 2), ("C", 4)], quantum=2))
# [('B', 4), ('C', 10), ('A', 11)]`,
      walkthrough: [
        { lines: [3, 7], text: 'Each job needs some amount of CPU time. A **round-robin** scheduler gives each job at most `quantum` units in turn; operating systems use this so that no job waits forever behind a long one.' },
        { lines: [8, 15], text: 'Take the job at the front, run it for up to one quantum, and if it still needs time put it at the back with the reduced amount. The FIFO order is what makes the scheduler fair: a job waits at most one round of every other job.' },
        { lines: [18, 19], text: 'Trace: A runs 0–2, B runs 2–4 and finishes, C runs 4–6, A 6–8, C 8–10 and finishes, A 10–11 and finishes. With total work $W$ and quantum $q$ there are at most $W/q + n$ turns, each $O(1)$.' },
      ],
      tests: [
        { input: 'round_robin([("A", 5), ("B", 2), ("C", 4)], 2)', expected: "[('B', 4), ('C', 10), ('A', 11)]" },
        { input: 'round_robin([("A", 3)], 10)', expected: "[('A', 3)]" },
        { input: 'round_robin([], 1)', expected: '[]' },
        { input: 'round_robin([("A", 1), ("B", 1)], 1)', expected: "[('A', 1), ('B', 2)]" },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'enqueue / dequeue (`collections.deque`)', worst: '$O(1)$', space: '$O(1)$ per element', why: 'Both ends of a linked list of 64-slot blocks are directly reachable; no element ever moves, and a new block is allocated every 64 operations.' },
      { operation: 'dequeue with `list.pop(0)`', worst: '$Θ(n)$', space: '$O(1)$', why: 'Every remaining element shifts one slot left. Draining $n$ values costs $n(n − 1)/2$ moves.' },
      { operation: 'enqueue (circular buffer)', best: '$O(1)$', average: '$O(1)$ amortized', worst: '$O(n)$ on growth', space: '$O(n)$', why: 'Writing at `(head + size) % cap` is $O(1)$; doubling on full makes the copies total less than $2n$ over $n$ enqueues.' },
      { operation: 'dequeue / peek (circular buffer)', worst: '$O(1)$', space: '$O(1)$', why: 'Read `a[head]` and advance `head` modulo the capacity; nothing shifts.' },
      { operation: 'enqueue / dequeue (linked list with tail)', worst: '$O(1)$', space: '$O(1)$ per node', why: 'Attach after `tail`, remove at `head`: a constant number of reference updates.' },
      { operation: 'dequeue (two stacks)', best: '$O(1)$', average: '$O(1)$ amortized', worst: '$Θ(n)$ on a transfer', space: '$O(n)$', why: 'A transfer moves everything in `inbox`, but each value is transferred at most once, so $n$ operations cost at most $4n$ stack steps.' },
      { operation: '`deque[i]` in the middle', worst: '$O(n)$', space: '$O(1)$', why: 'The deque walks about $\min(i, n − i) / 64$ blocks from the nearer end. Use a list if you need random access.' },
      { operation: 'Exploring by distance (BFS)', worst: '$O(V + E)$', space: '$O(V)$', why: 'Each node is enqueued and dequeued once, and each edge is examined once from each end.' },
    ],
    notes: [
      { t: 'p', text: '$n$ is the number of elements currently in the queue (or processed, for totals). "Amortized" means averaged over any sequence of operations starting from an empty structure, not averaged over random inputs.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'The same operations on a queue and on a stack', level: 'beginner',
      problem: [
        { t: 'p', text: 'Apply `add a`, `add b`, `remove`, `add c`, `add d`, `remove`, `remove` to an empty queue and to an empty stack. List the removed values in each case.' },
      ],
      steps: [
        { text: '**Queue: add a, add b.** Front `a`, back `b`.', state: { kind: 'queue', values: ['a', 'b'] } },
        { text: '**remove** returns `a`, the oldest. Queue: `b`.', state: { kind: 'queue', values: ['b'] } },
        { text: '**add c, add d.** Queue: `b c d`.', state: { kind: 'queue', values: ['b', 'c', 'd'] } },
        { text: '**remove, remove** return `b`, `c`. Queue: `d`. **Removed in order: a, b, c**, the arrival order.', state: { kind: 'queue', values: ['d'] } },
        { text: '**Stack, same operations:** push a, push b, pop → `b`; push c, push d, pop → `d`, pop → `c`. Removed: **b, d, c**, and `a` is left. The queue never reorders values; the stack always hands back the newest.' },
      ],
      takeaway: 'A queue outputs values in the order they arrived. When a trace looks reversed, you have used a stack.',
    },
    {
      title: 'A circular buffer wrapping around and growing', level: 'easy',
      problem: [
        { t: 'p', text: 'Start a `CircularQueue` with capacity 4. Enqueue 10, 20, 30; dequeue twice; enqueue 40, 50, 60; then enqueue 70. Track `head`, `size` and the array.' },
      ],
      steps: [
        { text: '**Enqueue 10, 20, 30** into slots 0, 1, 2. `head = 0`, `size = 3`.', state: { kind: 'array', values: [10, 20, 30, '·'], pointers: { head: 0 } } },
        { text: '**Dequeue twice:** returns 10 then 20; their slots are cleared and `head` advances to 2. `size = 1`.', state: { kind: 'array', values: ['·', '·', 30, '·'], pointers: { head: 2 } } },
        { text: '**Enqueue 40:** back slot $(2 + 1) \% 4 = 3$. **Enqueue 50:** back slot $(2 + 2) \% 4 = 0$, the wrap. **Enqueue 60:** slot $(2 + 3) \% 4 = 1$. Now `size = 4 = cap`: full. Queue order: 30 40 50 60.', state: { kind: 'array', values: [50, 60, 30, 40], pointers: { head: 2 } } },
        { text: '**Enqueue 70:** the buffer is full, so grow. Copy in queue order, starting at `head`: slots 2, 3, 0, 1 → 30, 40, 50, 60 into new slots 0–3; capacity 8; `head = 0`. Then 70 goes to slot $(0 + 4) \% 8 = 4$.', state: { kind: 'array', values: [30, 40, 50, 60, 70, '·', '·', '·'], pointers: { head: 0 } } },
        { text: '**Check:** dequeuing everything returns 30, 40, 50, 60, 70: FIFO survived the wrap and the growth. If the growth had copied slot by slot (50, 60, 30, 40), the next dequeue would wrongly return 50.' },
      ],
      takeaway: 'In a ring buffer, positions are `(head + i) % cap`. When growing, copy in that order, never slot by slot.',
    },
    {
      title: 'Tracing the two-stack queue and counting its work', level: 'medium',
      problem: [
        { t: 'p', text: 'Run `enqueue 1, 2, 3`, `dequeue`, `enqueue 4`, `dequeue`, `dequeue`, `dequeue` on a `TwoStackQueue`. Count the stack operations and compare with the $4n$ bound.' },
      ],
      steps: [
        { text: '**Enqueue 1, 2, 3:** three pushes onto `inbox` (3 operations). `inbox` = `1 2 3` (top 3), `outbox` empty.', state: { kind: 'stack', values: [1, 2, 3] } },
        { text: '**Dequeue:** `outbox` is empty, so transfer: pop 3, push 3; pop 2, push 2; pop 1, push 1 (6 operations). `outbox` = `3 2 1` with **1 on top**. Pop it: returns **1** (1 operation).', state: { kind: 'stack', values: [3, 2] } },
        { text: '**Enqueue 4:** push onto `inbox` (1 operation). It must not go onto `outbox`, where it would jump ahead of 2 and 3.', state: { kind: 'stack', values: [4] } },
        { text: '**Dequeue, dequeue:** `outbox` is non-empty, so just pop: returns **2**, then **3** (2 operations).', state: { kind: 'stack', values: [] } },
        { text: '**Dequeue:** `outbox` is empty again; transfer 4 (2 operations) and pop it: returns **4** (1 operation). Output 1, 2, 3, 4: FIFO.' },
        { text: '**Count:** $3 + 6 + 1 + 1 + 2 + 2 + 1 = 16$ stack operations for $n = 4$ values, exactly $4n$: each value was pushed in, popped from `inbox`, pushed onto `outbox` and popped from it, once each. The expensive dequeue (7 operations) was paid for by the cheap ones around it.' },
      ],
      takeaway: 'Charge each value for its whole life (four stack operations) instead of charging each dequeue for its transfer. Expensive steps are then provably rare.',
    },
    {
      title: 'Why a queue finds fewest hops and a stack does not', level: 'hard',
      problem: [
        { t: 'p', text: 'Run `hops_from` (listing 3) from `A` on the graph `A–B, A–C, B–D, C–D, C–E, D–F, E–F`. Then replace the deque with a stack (`pop()` instead of `popleft()`) and show that it reports a wrong distance.' },
      ],
      steps: [
        { text: '**Start:** `dist = {A: 0}`, queue `A`. Dequeue A; discover B and C at distance 1.', state: { kind: 'queue', values: ['B', 'C'] } },
        { text: '**Dequeue B** (distance 1): its neighbours are A (seen) and D, discovered at 2. **Dequeue C:** A and D are seen; E is discovered at 2.', state: { kind: 'queue', values: ['D', 'E'] } },
        { text: '**Dequeue D:** F is discovered at 3. **Dequeue E:** C and F are seen. **Dequeue F:** nothing new. Result: B 1, C 1, D 2, E 2, F 3. At every step the queue held at most two consecutive distances (1 and 2, then 2 and 3), as the proof in the deep dive says.', state: { kind: 'queue', values: ['F'] } },
        { text: '**With a stack on the same graph:** pop A; discover B, C at 1; stack `B C`. Pop C (the newest): discover D and E at 2; stack `B D E`. Pop E: discover F at 3. Every distance happens to come out right here, because each node\'s first discovery is still along a shortest path. That is luck, not a guarantee.', state: { kind: 'stack', values: ['B', 'D', 'E'] } },
        { text: '**A graph where the stack fails** (directed): `A: [B, C]`, `B: [E]`, `C: [D]`, `D: [E]`, `E: []`. Stack: pop A, discover B and C at 1, stack `B C`. Pop C: discover D at 2. Pop D: discover **E at 3**. Pop B: E is already seen, so its distance stays 3. But `A → B → E` is 2 hops. The stack explored the newest branch first and fixed E\'s distance through the longer path.', state: { kind: 'stack', values: ['B'] } },
        { text: '**Why the queue cannot make that mistake:** B (distance 1) is dequeued before D (distance 2), so E is discovered from B, at distance 2. In general, everything at distance $k$ is dequeued before anything at distance $k + 1$, so the first discovery of a node comes from a node at the smallest possible distance.' },
      ],
      takeaway: 'FIFO order processes nodes in order of distance, so first discovery means fewest hops. LIFO order does not, so a stack-based search can lock in a longer path.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Using `list.pop(0)` as dequeue', blocks: [
      { t: 'p', text: 'Correct but $O(n)$ per dequeue and $Θ(n²)$ overall: 3.97 s for $10⁵$ values against 0.02 s with `deque.popleft()`. The same goes for `list.insert(0, x)` as "add to front".' },
    ] },
    { kind: 'mistake', title: 'Forgetting to reset the tail in a linked queue', blocks: [
      { t: 'p', text: 'Dequeuing the last node must set `tail = None`; otherwise the next enqueue links onto a removed node and the queue looks empty forever. Test the sequence enqueue, dequeue, enqueue, dequeue.' },
    ] },
    { kind: 'edge-case', title: 'Empty versus full in a ring buffer', blocks: [
      { t: 'p', text: 'With only `head` and `tail`, `head == tail` means both. Store a size (or leave one slot unused). Also remember that the back slot is `(head + size) % cap`, not `head + size`.' },
    ] },
    { kind: 'mistake', title: 'Copying a wrapped ring buffer slot by slot when growing', blocks: [
      { t: 'p', text: 'A wrapped queue occupies slots `head … cap − 1` then `0 …`. Copy in queue order, `(head + i) % cap` for `i` in `range(size)`, and set `head = 0`.' },
    ] },
    { kind: 'mistake', title: 'Transferring between the two stacks too often', blocks: [
      { t: 'p', text: 'Transfer only when `outbox` is empty. Transferring on every dequeue (or pouring back afterwards) makes each operation $Θ(n)$, and transferring while `outbox` is non-empty breaks FIFO order.' },
    ] },
    { kind: 'misconception', title: '"A deque is a list with fast ends"', blocks: [
      { t: 'p', text: 'It is a linked list of blocks. The ends are $O(1)$ but `d[i]` in the middle is $O(n)$ (1.18 s against 0.017 s for $10⁵$ middle reads), and slicing is not supported. If you index into the middle, you wanted a list.' },
    ] },
    { kind: 'misconception', title: '"A priority queue is a kind of queue"', blocks: [
      { t: 'p', text: 'It removes the highest-priority item, not the oldest: a heap, not FIFO. Using `heapq` where arrival order matters reorders the items; using a deque where priority matters ignores it.' },
    ] },
    { kind: 'edge-case', title: 'Mutating a deque while iterating over it', blocks: [
      { t: 'p', text: '`for x in d:` with appends inside raises `RuntimeError`. Process queues with `while d: x = d.popleft()`.' },
    ] },
    { kind: 'interview-pitfall', title: 'Not recognising a queue problem', blocks: [
      { t: 'p', text: 'Signals: "in the order received", "first come, first served", "each in turn", "simulate rounds", "the last $k$ events", "fewest moves" or "minimum steps" in an unweighted setting, "level by level". When the oldest waiting item is the next one to handle, use a queue, and in Python that means `deque`.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'bfs', note: 'Breadth-first search is a FIFO queue of discovered nodes; the queue\'s order is what makes it find fewest-step paths in unweighted graphs and grids ([Breadth-First Search](#bfs)). Open the Lock (the mastery challenge) is a BFS over states.' },
    { pattern: 'tree-traversal', note: 'Level-order traversal of a tree is BFS on the tree: dequeue a node, enqueue its children ([Tree Traversals](#tree-traversals)).' },
    { pattern: 'monotonic-queue', note: 'A deque whose contents are kept in decreasing order gives the maximum of every sliding window in $O(n)$ total ([Monotonic Queue](#monotonic-queue)); it needs exactly the two-ended access this chapter introduces.' },
    { pattern: 'sliding-window', note: '`deque(maxlen=k)` and "pop from the front while the oldest item is out of the window" (the recent-calls problem) are the simplest sliding windows ([Sliding Window](#sliding-window)).' },
    { pattern: 'design', note: 'Circular queues, queues from stacks and the front-middle-back queue are standard design questions: compose simple structures and maintain an invariant between them ([Designing Data Structures](#data-structure-design)).' },
  ],

  // K — problems
  problems: [
    {
      id: 'queues-and-deques/recent-calls', title: 'Number of recent calls', level: 'beginner', patterns: ['sliding-window'],
      statement: [{ t: 'p', text: 'Write a class `RecentCounter` with a method `ping(t)` that records a request at time `t` (in milliseconds) and returns how many requests happened in the inclusive range `[t − 3000, t]`. Every call uses a strictly larger `t` than the previous one.' }],
      examples: [
        { input: 'ping(1), ping(100), ping(3001), ping(3002)', output: '1, 2, 3, 3', explanation: 'At 3002 the window is [2, 3002], which excludes the ping at 1.' },
        { input: 'ping(5000)', output: '1' },
        { input: 'ping(1), ping(3001)', output: '1, 2', explanation: 'The range is inclusive: 3001 − 3000 = 1.' },
      ],
      constraints: ['$1 ≤ t ≤ 10⁹$', 'at most $10⁴$ calls', '`t` strictly increases'],
      hints: [
        'Since times only increase, once a ping is older than `t − 3000` it can never count again.',
        'The oldest pings leave first. Which structure removes the oldest item cheaply?',
        'Append `t` to a deque, then `popleft()` while the front is less than `t − 3000`. The answer is the deque\'s length.',
      ],
      bruteForce: {
        idea: 'Keep every ping in a list and count those inside the window on each call.',
        code: `class RecentCounter:
    def __init__(self):
        self.pings = []

    def ping(self, t):
        self.pings.append(t)
        return sum(1 for p in self.pings if p >= t - 3000)`,
        time: '$O(n)$ per call, $O(n²)$ for $n$ calls', space: '$O(n)$',
      },
      optimized: {
        idea: 'A deque holds only the pings inside the window; expired pings leave from the front.',
        code: `from collections import deque

class RecentCounter:
    def __init__(self):
        self.window = deque()

    def ping(self, t):
        self.window.append(t)
        while self.window[0] < t - 3000:
            self.window.popleft()       # expired: older than the window
        return len(self.window)`,
        time: '$O(1)$ amortized per call', space: '$O(w)$ for $w$ pings inside one window',
      },
      whyItWorks: [
        { t: 'p', text: '**Invariant:** after each call the deque holds exactly the pings in `[t − 3000, t]`, in increasing order. The deque is sorted because times arrive in increasing order and are appended at the back. So the pings outside the new window (those below `t − 3000`) form a prefix at the front, and popping from the front while the front is too old removes exactly them. The loop always stops, because the new ping `t` itself satisfies `t ≥ t − 3000`. Once removed, a ping is never needed again, since later windows start even later.' },
        { t: 'p', text: '**Cost:** each ping is appended once and popped at most once, so $n$ calls do at most $2n$ deque operations: $O(1)$ amortized per call.' },
      ],
      tests: [
        { input: '(lambda r: [r.ping(t) for t in (1, 100, 3001, 3002)])(RecentCounter())', expected: '[1, 2, 3, 3]' },
        { input: '(lambda r: [r.ping(t) for t in (5000,)])(RecentCounter())', expected: '[1]' },
        { input: '(lambda r: [r.ping(t) for t in (1, 3001, 3002, 10000)])(RecentCounter())', expected: '[1, 2, 2, 1]' },
      ],
    },
    {
      id: 'queues-and-deques/ticket-time', title: 'Time needed to buy tickets', level: 'easy', patterns: [],
      statement: [{ t: 'p', text: 'People stand in a line; person `i` wants `tickets[i]` tickets. Each second, the person at the front buys one ticket; if they still need more, they go to the back of the line, otherwise they leave. Return the number of seconds until the person at index `k` has bought all their tickets.' }],
      examples: [
        { input: 'tickets = [2, 3, 2], k = 2', output: '6', explanation: 'Order of purchases: 0, 1, 2, 0, 1, 2. Person 2 finishes at second 6.' },
        { input: 'tickets = [5, 1, 1, 1], k = 0', output: '8' },
        { input: 'tickets = [1], k = 0', output: '1' },
      ],
      constraints: ['$1 ≤ n ≤ 100$', '$1 ≤$ `tickets[i]` $≤ 100$', '$0 ≤ k < n$'],
      hints: [
        'Simulate the line directly with a queue of (person, remaining) pairs.',
        'Can you count without simulating? Ask how many tickets each other person buys before person `k` finishes.',
        'People in front of `k` (index ≤ k) buy up to `tickets[k]` each; people behind `k` buy up to `tickets[k] − 1`, because `k` finishes in that last round before they get their turn.',
      ],
      bruteForce: {
        idea: 'Simulate one second at a time with a deque.',
        code: `from collections import deque

def time_required(tickets, k):
    q = deque(enumerate(tickets))
    seconds = 0
    while True:
        i, left = q.popleft()
        seconds += 1
        if left > 1:
            q.append((i, left - 1))
        elif i == k:
            return seconds`,
        time: '$O(T)$ for the $T$ seconds simulated; at most $n × max(tickets)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Count each person\'s purchases before k finishes: min(t, tickets[k]) for those at or before k, min(t, tickets[k] − 1) for those after.',
        code: `def time_required(tickets, k):
    need = tickets[k]
    total = 0
    for i, t in enumerate(tickets):
        if i <= k:
            total += min(t, need)
        else:
            total += min(t, need - 1)
    return total`,
        time: '$O(n)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: 'The line works in rounds: in each round every remaining person buys one ticket, in their original order (a person who goes to the back keeps their relative position). Person `k` finishes during round `tickets[k]`. By then, a person at index $i ≤ k$ has had their turn in every one of those rounds (they come before `k` in each round), so they bought `min(tickets[i], tickets[k])`. A person with $i > k$ has their turn after `k` in each round, so in the final round `k` finishes first and they bought only `min(tickets[i], tickets[k] − 1)`. Each second is exactly one purchase, so the total is the answer.' },
        { t: 'p', text: 'The simulation is the safest first answer in an interview and runs within the constraints ($100 × 100$ seconds at most); the formula is the follow-up.' },
      ],
      tests: [
        { input: 'time_required([2, 3, 2], 2)', expected: '6' },
        { input: 'time_required([5, 1, 1, 1], 0)', expected: '8' },
        { input: 'time_required([1], 0)', expected: '1' },
        { input: 'time_required([84, 49, 5, 24, 70, 77, 87, 8], 3)', expected: '154' },
      ],
    },
    {
      id: 'queues-and-deques/circular-queue', title: 'Design a fixed-capacity circular queue', level: 'medium', patterns: ['design'],
      statement: [{ t: 'p', text: 'Implement `MyCircularQueue(k)` with capacity `k` and the methods `en_queue(x)` and `de_queue()` (each returns `True` on success, `False` if the queue is full or empty), `front()` and `rear()` (return the value, or −1 if empty), `is_empty()` and `is_full()`. Every method must be $O(1)$ and the queue must not grow beyond `k` slots.' }],
      examples: [
        { input: 'k = 3: en_queue(1), en_queue(2), en_queue(3), en_queue(4), rear(), is_full(), de_queue(), en_queue(4), rear()', output: 'True, True, True, False, 3, True, True, True, 4' },
        { input: 'k = 1: front(), en_queue(5), front(), rear()', output: '-1, True, 5, 5' },
        { input: 'k = 2: de_queue()', output: 'False' },
      ],
      constraints: ['$1 ≤ k ≤ 1000$', '$0 ≤ x ≤ 1000$', 'at most 3000 calls'],
      hints: [
        'A list with `pop(0)` works but costs $O(k)$ per dequeue. Avoid shifting.',
        'Use an array of `k` slots, a `head` index and a `size`. The back slot is `(head + size) % k`.',
        'The rear element is the one just before the back slot: `(head + size − 1) % k`.',
      ],
      bruteForce: {
        idea: 'A plain list: append at the back, pop(0) at the front, refuse when the length reaches k.',
        code: `class MyCircularQueue:
    def __init__(self, k):
        self.k = k
        self.items = []

    def en_queue(self, x):
        if len(self.items) == self.k:
            return False
        self.items.append(x)
        return True

    def de_queue(self):
        if not self.items:
            return False
        self.items.pop(0)               # O(k): shifts everything
        return True

    def front(self):
        return self.items[0] if self.items else -1

    def rear(self):
        return self.items[-1] if self.items else -1

    def is_empty(self):
        return not self.items

    def is_full(self):
        return len(self.items) == self.k`,
        time: '$O(k)$ per dequeue', space: '$O(k)$',
      },
      optimized: {
        idea: 'A ring buffer of k slots with head and size.',
        code: `class MyCircularQueue:
    def __init__(self, k):
        self.a = [0] * k
        self.head = 0
        self.size = 0

    def en_queue(self, x):
        if self.size == len(self.a):
            return False
        self.a[(self.head + self.size) % len(self.a)] = x
        self.size += 1
        return True

    def de_queue(self):
        if self.size == 0:
            return False
        self.head = (self.head + 1) % len(self.a)
        self.size -= 1
        return True

    def front(self):
        return -1 if self.size == 0 else self.a[self.head]

    def rear(self):
        if self.size == 0:
            return -1
        return self.a[(self.head + self.size - 1) % len(self.a)]

    def is_empty(self):
        return self.size == 0

    def is_full(self):
        return self.size == len(self.a)`,
        time: '$O(1)$ per method', space: '$O(k)$',
      },
      whyItWorks: [
        { t: 'p', text: 'This is the circular buffer of the deep dive without growth. Its invariant: the queue, front to back, is `a[(head + i) % k]` for `i` in `0 … size − 1`. Enqueue writes just past the back and increments `size`; dequeue advances `head` and decrements `size`; both preserve the invariant. `front` is index $i = 0$ and `rear` is $i = size − 1$. Storing `size` makes `is_empty` (`size == 0`) and `is_full` (`size == k`) unambiguous.' },
        { t: 'p', text: '**Edge cases:** `k = 1` (front and rear are the same slot); dequeue on empty and enqueue on full return `False` without changing anything; values stored in dequeued slots can be left there, since they are outside the live range and will be overwritten.' },
      ],
      tests: [
        { input: '(lambda q: [q.en_queue(1), q.en_queue(2), q.en_queue(3), q.en_queue(4), q.rear(), q.is_full(), q.de_queue(), q.en_queue(4), q.rear()])(MyCircularQueue(3))', expected: '[True, True, True, False, 3, True, True, True, 4]' },
        { input: '(lambda q: [q.front(), q.en_queue(5), q.front(), q.rear()])(MyCircularQueue(1))', expected: '[-1, True, 5, 5]' },
        { input: '(lambda q: [q.de_queue(), q.is_empty()])(MyCircularQueue(2))', expected: '[False, True]' },
        { input: '(lambda q: [q.en_queue(1), q.en_queue(2), q.de_queue(), q.en_queue(3), q.front(), q.rear(), q.de_queue(), q.de_queue(), q.rear()])(MyCircularQueue(2))', expected: '[True, True, True, True, 2, 3, True, True, -1]' },
      ],
    },
    {
      id: 'queues-and-deques/front-middle-back', title: 'Design a front-middle-back queue', level: 'hard', patterns: ['design'],
      statement: [
        { t: 'p', text: 'Implement `FrontMiddleBackQueue` with `push_front`, `push_middle`, `push_back`, `pop_front`, `pop_middle` and `pop_back`. A pop on an empty queue returns −1. When there are two middle positions, choose the **frontmost**: `push_middle(6)` on `[1, 2, 3, 4, 5]` gives `[1, 2, 6, 3, 4, 5]`, and `pop_middle` on `[1, 2, 3, 4, 5, 6]` removes 3.' },
        { t: 'p', text: 'Every operation must be $O(1)$ (amortized is fine).' },
      ],
      examples: [
        { input: 'push_front(1), push_back(2), push_middle(3), push_middle(4), pop_front(), pop_middle(), pop_middle(), pop_back(), pop_front()', output: '1, 3, 4, 2, -1', explanation: 'The queue goes [1] → [1, 2] → [1, 3, 2] → [1, 4, 3, 2]; then pops return 1, 3 (middle of [4, 3, 2]), 4, 2, and −1 on empty.' },
        { input: 'push_middle(1), push_middle(2), pop_middle()', output: '2' },
        { input: 'pop_middle()', output: '-1' },
      ],
      constraints: ['$1 ≤$ value $≤ 10⁹$', 'at most 1000 calls'],
      hints: [
        'A single list makes `push_middle` $O(n)$. Split the queue into two halves so that the middle is at a boundary.',
        'Keep a `left` deque and a `right` deque with `len(left) == len(right)` or `len(left) == len(right) − 1`, i.e. the right half is never shorter and at most one longer.',
        'With that balance, the frontmost middle is the last of `left` when the total is even, and the first of `right` when it is odd. After every operation, move one element across the boundary if the balance broke.',
      ],
      bruteForce: {
        idea: 'One Python list; compute the middle index with integer division and insert or pop there.',
        code: `class FrontMiddleBackQueue:
    def __init__(self):
        self.a = []

    def push_front(self, x):
        self.a.insert(0, x)

    def push_middle(self, x):
        self.a.insert(len(self.a) // 2, x)

    def push_back(self, x):
        self.a.append(x)

    def pop_front(self):
        return self.a.pop(0) if self.a else -1

    def pop_middle(self):
        return self.a.pop((len(self.a) - 1) // 2) if self.a else -1

    def pop_back(self):
        return self.a.pop() if self.a else -1`,
        time: '$O(n)$ for front and middle operations', space: '$O(n)$',
      },
      optimized: {
        idea: 'Two deques split at the middle, rebalanced after every operation so that 0 ≤ len(right) − len(left) ≤ 1.',
        code: `from collections import deque

class FrontMiddleBackQueue:
    def __init__(self):
        self.left = deque()             # front half
        self.right = deque()            # back half, same size or one longer

    def _balance(self):
        if len(self.left) > len(self.right):
            self.right.appendleft(self.left.pop())
        elif len(self.right) > len(self.left) + 1:
            self.left.append(self.right.popleft())

    def push_front(self, x):
        self.left.appendleft(x)
        self._balance()

    def push_middle(self, x):
        if len(self.left) < len(self.right):
            self.left.append(x)         # odd total: new middle joins the left
        else:
            self.right.appendleft(x)    # even total: it becomes right's first
        self._balance()

    def push_back(self, x):
        self.right.append(x)
        self._balance()

    def pop_front(self):
        if not self.right:
            return -1                   # right empty means the queue is empty
        x = self.left.popleft() if self.left else self.right.popleft()
        self._balance()
        return x

    def pop_middle(self):
        if not self.right:
            return -1
        if len(self.left) == len(self.right):
            x = self.left.pop()         # even total: frontmost middle
        else:
            x = self.right.popleft()    # odd total: the exact middle
        self._balance()
        return x

    def pop_back(self):
        if not self.right:
            return -1
        x = self.right.pop()
        self._balance()
        return x`,
        time: '$O(1)$ per operation', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Invariant:** the queue is `left` followed by `right`, and $0 ≤ |right| − |left| ≤ 1$. So with $n$ elements, $|left| = ⌊n/2⌋$. If $n$ is odd, the middle (index $⌊n/2⌋$) is the first element of `right`. If $n$ is even, the frontmost middle (index $n/2 − 1$) is the last element of `left`. Because `right` is never shorter, an empty `right` means an empty queue.' },
        { t: 'p', text: '**Each operation keeps the invariant.** Every push or pop changes one length by 1, so afterwards $|right| − |left|$ is between −1 and 2. `_balance` handles the two broken cases: −1 (move left\'s last to the front of right) and 2 (move right\'s first to the end of left). Moving an element across the boundary does not change the order of the whole sequence, only where the split is. `push_middle` puts the new value at index $⌊n/2⌋$ of the old queue: at the end of `left` when $n$ is odd, or the start of `right` when $n$ is even. All deque end operations are $O(1)$, and `_balance` does at most one move, so every operation is $O(1)$ worst case.' },
      ],
      tests: [
        { input: '(lambda q: [q.push_front(1), q.push_back(2), q.push_middle(3), q.push_middle(4), q.pop_front(), q.pop_middle(), q.pop_middle(), q.pop_back(), q.pop_front()][4:])(FrontMiddleBackQueue())', expected: '[1, 3, 4, 2, -1]' },
        { input: '(lambda q: [q.push_middle(1), q.push_middle(2), q.pop_middle()][2:])(FrontMiddleBackQueue())', expected: '[2]' },
        { input: '(lambda q: [q.pop_middle()])(FrontMiddleBackQueue())', expected: '[-1]' },
        { input: '(lambda q: ([q.push_back(i) for i in range(1, 6)], q.push_middle(6), [q.pop_front() for _ in range(6)])[2])(FrontMiddleBackQueue())', expected: '[1, 2, 6, 3, 4, 5]' },
      ],
    },
    {
      id: 'queues-and-deques/reveal-cards', title: 'Reveal cards in increasing order', level: 'interview', patterns: ['design'],
      statement: [
        { t: 'p', text: 'You are given a deck of distinct integers and may order it however you like. Then you repeat: reveal the top card and remove it; if cards remain, move the next top card to the bottom of the deck. Return an ordering of the deck (top first) such that the cards are revealed in **increasing** order.' },
      ],
      examples: [
        { input: 'deck = [17, 13, 11, 2, 3, 5, 7]', output: '[2, 13, 3, 11, 5, 17, 7]', explanation: 'Reveal 2, move 13 to the bottom; reveal 3, move 11; reveal 5, move 17; reveal 7, move 13; reveal 11, move 17; reveal 13; reveal 17.' },
        { input: 'deck = [1, 1000]', output: '[1, 1000]' },
        { input: 'deck = [5]', output: '[5]' },
      ],
      constraints: ['$1 ≤ n ≤ 1000$', 'values distinct, $1 ≤$ value $≤ 10⁶$'],
      hints: [
        'The process does not depend on the card values, only on positions. Which **position** is revealed first, second, third…?',
        'Simulate the process on the positions `0 … n − 1` with a deque: reveal the front position, then move the next front position to the back.',
        'The $i$-th revealed position must receive the $i$-th smallest card.',
      ],
      bruteForce: {
        idea: 'Try every permutation, simulate the reveal for each, and return the first that reveals in sorted order.',
        code: `from collections import deque
from itertools import permutations

def deck_revealed_increasing(deck):
    target = sorted(deck)
    for perm in permutations(deck):
        q, shown = deque(perm), []
        while q:
            shown.append(q.popleft())
            if q:
                q.append(q.popleft())
        if shown == target:
            return list(perm)`,
        time: '$O(n! × n)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Simulate the reveal order on positions with a deque, then place the sorted cards into the positions in that order.',
        code: `from collections import deque

def deck_revealed_increasing(deck):
    n = len(deck)
    positions = deque(range(n))
    result = [0] * n
    for card in sorted(deck):
        result[positions.popleft()] = card   # this position is revealed next
        if positions:
            positions.append(positions.popleft())   # next one goes to the bottom
    return result`,
        time: '$O(n log n)$ for the sort; the simulation is $O(n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'The reveal process moves cards by position only; it never looks at values. So running it on the labels `0 … n − 1` produces a fixed sequence $p₁, p₂, …, pₙ$: the position (in the starting deck) of the card revealed first, second, and so on. The deque mirrors the deck exactly, with each label standing in for whatever card sits at that position. For the reveals to be increasing, the card at $p₁$ must be the smallest, the card at $p₂$ the second smallest, and so on, and the loop assigns exactly that. Since the values are distinct, this ordering is the only one that works.' },
        { t: 'p', text: '**Why a deque:** the process removes from the top and adds to the bottom, a FIFO queue. Each of the $n$ steps does at most three $O(1)$ deque operations; the sort dominates. Thinking in positions instead of values, then filling them in, is a standard trick for "find an input that makes this process output X".' },
      ],
      tests: [
        { input: 'deck_revealed_increasing([17, 13, 11, 2, 3, 5, 7])', expected: '[2, 13, 3, 11, 5, 17, 7]' },
        { input: 'deck_revealed_increasing([1, 1000])', expected: '[1, 1000]' },
        { input: 'deck_revealed_increasing([5])', expected: '[5]' },
        { input: 'deck_revealed_increasing([4, 3, 2, 1])', expected: '[1, 3, 2, 4]' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'mcq', id: 'kc-fifo', prompt: [{ t: 'p', text: 'A queue receives `enqueue(5)`, `enqueue(7)`, `dequeue()`, `enqueue(9)`. What does the next `dequeue()` return?' }], options: [
        { text: '7', correct: true, why: 'After removing 5, the oldest value left is 7.' },
        { text: '9', correct: false, why: '9 is the newest; returning it would be LIFO, a stack.' },
        { text: '5', correct: false, why: '5 was already removed by the first dequeue.' },
        { text: 'An error, because the queue is empty', correct: false, why: 'Two values (7 and 9) are still in the queue.' },
      ] },
      { type: 'short', id: 'kc-ring-slot', prompt: [{ t: 'p', text: 'A circular buffer has capacity 8, `head = 6` and `size = 3`. At which index does the next enqueue write?' }], accept: ['1'],
        why: '$(6 + 3) \% 8 = 9 \% 8 = 1$. The three values sit in slots 6, 7 and 0, so the next free slot wraps to 1.' },
      { type: 'truefalse', id: 'kc-pop0', prompt: [{ t: 'p', text: '`list.pop(0)` is $O(1)$ because it only removes one element.' }], answer: false,
        why: 'Removing element 0 shifts the remaining $n − 1$ elements left so the list stays contiguous from index 0: $O(n)$. Use `deque.popleft()`.' },
      { type: 'truefalse', id: 'kc-deque-index', prompt: [{ t: 'p', text: 'Reading `d[len(d) // 2]` on a `collections.deque` is $O(1)$, like on a list.' }], answer: false,
        why: 'A deque is a linked list of 64-slot blocks; reaching the middle walks about $n/128$ blocks from the nearer end: $O(n)$. Only the ends are $O(1)$.' },
    ],
    mcqs: [
      { type: 'trace', id: 'trace-deque', prompt: [{ t: 'p', text: 'What does this print?' }], code: `from collections import deque
d = deque([1, 2, 3])
d.append(4)
d.appendleft(0)
d.rotate(2)
print(d.popleft(), d.pop(), list(d))`, answer: '3 2 [4, 0, 1]',
        why: 'After the appends the deque is `0 1 2 3 4`. `rotate(2)` moves the last two items to the front: `3 4 0 1 2`. `popleft()` returns 3, `pop()` returns 2, leaving `[4, 0, 1]`.' },
      { type: 'trace', id: 'trace-maxlen', prompt: [{ t: 'p', text: 'What does this print?' }], code: `from collections import deque
d = deque(maxlen=3)
for x in "abcde":
    d.append(x)
d.appendleft("z")
print("".join(d))`, answer: 'zcd',
        why: 'Appending `a`–`e` keeps the last three: `c d e`. `appendleft("z")` on a full deque drops an item from the **other** end (the right), so `e` goes: `z c d`.' },
      { type: 'complexity', id: 'cx-two-stack', prompt: [{ t: 'p', text: 'A two-stack queue processes $n$ enqueues and $n$ dequeues in some order. What is the total number of stack operations in the worst case?' }], options: [
        { text: '$O(n)$: each value is pushed and popped at most twice.', correct: true, why: 'Each value is pushed onto `inbox`, popped from it, pushed onto `outbox` and popped from it at most once: at most $4n$ operations.' },
        { text: '$O(n²)$: a dequeue can transfer $n$ values, and there are $n$ dequeues.', correct: false, why: 'Transfers happen only when `outbox` is empty, and a value is transferred at most once, so the transfers total at most $n$ values over the whole run.' },
        { text: '$O(n log n)$', correct: false, why: 'Nothing halves or sorts; the bound is linear.' },
        { text: '$O(1)$ in total', correct: false, why: 'Every value needs at least a push and a pop.' },
      ] },
      { type: 'mcq', id: 'mcq-ring-empty-full', prompt: [{ t: 'p', text: 'A ring buffer stores only `head` and `tail` (one past the back) and uses `head == tail` for "empty". What goes wrong?' }], options: [
        { text: 'A full buffer also has `head == tail`, so full and empty cannot be told apart.', correct: true, why: 'After `cap` enqueues, `tail` wraps back to `head`. Store a size, or leave one slot unused.' },
        { text: 'Enqueue becomes $O(n)$.', correct: false, why: 'The indices still update in $O(1)$; the problem is ambiguity, not speed.' },
        { text: 'Values come out in LIFO order.', correct: false, why: 'Order is unaffected; dequeue still reads from `head`.' },
        { text: 'Nothing: `head == tail` only happens when the buffer is empty.', correct: false, why: 'It also happens when the buffer is exactly full.' },
      ] },
      { type: 'mcq', id: 'mcq-linked-ends', prompt: [{ t: 'p', text: 'In a queue built on a **singly** linked list with `head` and `tail` references, why is the front of the queue the head rather than the tail?' }], options: [
        { text: 'Removing the tail needs the node before it, which takes an $O(n)$ walk; removing the head is $O(1)$.', correct: true, why: 'A singly linked node has no back pointer. Adding after the tail is $O(1)$ thanks to the `tail` reference, so the tail is the back.' },
        { text: 'Adding at the head is impossible.', correct: false, why: 'Adding at the head is $O(1)$; it is removal at the tail that is slow.' },
        { text: 'It does not matter; both choices are $O(1)$.', correct: false, why: 'Dequeuing at the tail would be $O(n)$ per operation.' },
        { text: 'Python requires the head to be the front.', correct: false, why: 'This is about the structure, not about Python.' },
      ] },
      { type: 'mcq', id: 'mcq-fewest-moves', prompt: [{ t: 'p', text: 'You need the fewest moves for a knight to reach a square on an empty board (every move counts 1). Which structure should hold the squares waiting to be explored?' }], options: [
        { text: 'A FIFO queue (`deque`), giving breadth-first search.', correct: true, why: 'FIFO processes squares in order of distance, so the first time a square is reached is along a fewest-moves path.' },
        { text: 'A stack, giving depth-first search.', correct: false, why: 'A stack explores the newest branch first and can reach a square by a long path before a short one, as worked example 4 shows.' },
        { text: 'A heap keyed by square number.', correct: false, why: 'Square numbers have nothing to do with distance; this explores in an arbitrary order.' },
        { text: 'A set.', correct: false, why: 'A set has no order at all; it is useful for "seen", not for the frontier.' },
      ] },
      { type: 'complexity', id: 'cx-ring-growth', prompt: [{ t: 'p', text: 'A circular-buffer queue starts with capacity 1 and doubles when full. What is the total cost of $n$ enqueues?' }], options: [
        { text: '$O(n)$: growth copies total $1 + 2 + 4 + … < 2n$.', correct: true, why: 'A growth copies the current size, and the sizes at growth are powers of two below $n$, summing to less than $2n$. Add $n$ writes: $O(n)$, so $O(1)$ amortized.' },
        { text: '$O(n²)$: each growth copies everything.', correct: false, why: 'Growths are rare: there are only about $\log₂ n$ of them, and the early ones are small.' },
        { text: '$O(n log n)$: $log n$ growths of $n$ each.', correct: false, why: 'Only the last growth copies about $n$; earlier ones copy $n/2$, $n/4$, …, a geometric series.' },
        { text: '$O(1)$', correct: false, why: 'Each enqueue writes at least one slot, so the total is at least $n$.' },
      ] },
      { type: 'mcq', id: 'mcq-queue-queue', prompt: [{ t: 'p', text: 'In a single-threaded BFS, a teammate uses `queue.Queue` from the standard library. What is the best comment?' }], options: [
        { text: 'Use `collections.deque`: `queue.Queue` adds locking for threads that this code does not need.', correct: true, why: '`queue.Queue` is FIFO and correct, but every `put` and `get` acquires a lock; `deque` gives the same order with less overhead.' },
        { text: '`queue.Queue` is LIFO, so BFS will be wrong.', correct: false, why: '`queue.Queue` is FIFO; `queue.LifoQueue` is the LIFO variant.' },
        { text: '`queue.Queue` is a priority queue.', correct: false, why: 'That is `queue.PriorityQueue`.' },
        { text: 'Nothing; it is the recommended choice.', correct: false, why: 'It works, but it is the wrong tool without threads.' },
      ] },
    ],
    conceptual: [
      { id: 'con-impls', question: 'Compare three queue implementations (circular buffer, linked list with a tail, two stacks). Give each one\'s costs, its main advantage, and its main drawback.',
        modelAnswer: [{ t: 'p', text: 'A **circular buffer** keeps elements in an array with a moving `head` and a `size`; positions wrap modulo the capacity. Dequeue and peek are $O(1)$ worst case; enqueue is $O(1)$ amortized if the buffer doubles when full ($O(n)$ on a growth). It is compact and cache-friendly; its drawbacks are the occasional growth pause and the fiddly empty/full and wrap-around logic. A **linked list with head and tail** dequeues at the head and enqueues after the tail, both $O(1)$ worst case with no resizing; the cost is a node per element (more memory, worse locality) and the easily forgotten reset of `tail` when the queue empties. A **two-stack queue** pushes onto an inbox and pops from an outbox, refilling the outbox by reversing the inbox only when it is empty; every operation is $O(1)$ amortized (each value is moved at most four times) but a single dequeue can be $Θ(n)$. It is useful when only stacks are available (for example immutable stacks in functional languages) and is a common interview question. In Python, `collections.deque` (a linked list of blocks) gives worst-case $O(1)$ at both ends and is the practical choice.' }],
        rubric: ['States correct costs for all three, distinguishing worst case from amortized.', 'Explains the circular buffer\'s wrap-around and empty/full handling.', 'Explains the tail reset in the linked version.', 'Justifies the two-stack amortized bound (each value moved at most a constant number of times).'] },
      { id: 'con-bfs-order', question: 'Explain why exploring a graph with a FIFO queue reaches every node first along a path with the fewest edges, and why a stack does not.',
        modelAnswer: [{ t: 'p', text: 'Give the start distance 0 and each newly discovered node the distance of the node it was discovered from plus one. With a FIFO queue, the queue always holds nodes in non-decreasing order of that distance, spanning at most two consecutive values: initially it holds only the start, and each step removes a node of the smallest distance $d$ from the front and appends nodes of distance $d + 1$ at the back. So all nodes at distance $d$ are processed before any at $d + 1$. A node at true distance $k$ has a neighbour at true distance $k − 1$, which is processed before every node at distance $k$ or more, so the node is discovered from it, with distance $k$, before any longer path can reach it. A stack processes the newest node first, so it can follow one branch deep and discover a node through a long path before the short path\'s nodes are processed; the recorded distance is then too large, as with `A: [B, C], C: [D], D: [E], B: [E]`, where a stack reports E at 3 instead of 2.' }],
        rubric: ['States that FIFO processes nodes in non-decreasing distance order.', 'Gives an argument (invariant or induction) for why first discovery is shortest.', 'Explains why LIFO breaks the guarantee, ideally with a counterexample.'] },
    ],
    codingExercises: [
      { id: 'ex-moving-average',
        prompt: [{ t: 'p', text: 'Write a class `MovingAverage(size)` whose method `next(val)` adds `val` to a stream and returns the average of the last `size` values (or of all values, if fewer have arrived). Each call must be $O(1)$.' }],
        starterCode: `class MovingAverage:
    def __init__(self, size):
        pass

    def next(self, val):
        pass`,
        solution: `from collections import deque

class MovingAverage:
    def __init__(self, size):
        self.size = size
        self.window = deque()
        self.total = 0

    def next(self, val):
        self.window.append(val)
        self.total += val
        if len(self.window) > self.size:
            self.total -= self.window.popleft()   # oldest value leaves
        return self.total / len(self.window)`,
        tests: [
          { input: '(lambda m: [m.next(x) for x in (1, 10, 3, 5)])(MovingAverage(3))', expected: '[1.0, 5.5, 4.666666666666667, 6.0]' },
          { input: '(lambda m: [m.next(x) for x in (4, 8)])(MovingAverage(1))', expected: '[4.0, 8.0]' },
          { input: '(lambda m: [m.next(x) for x in (2, 4, 6)])(MovingAverage(5))', expected: '[2.0, 3.0, 4.0]' },
        ] },
      { id: 'ex-stack-from-queue',
        prompt: [{ t: 'p', text: 'Implement a stack `QueueStack` with `push(x)`, `pop()`, `top()` and `empty()` using a single `deque` used **only as a queue** (`append`, `popleft`, `q[0]`, `len`). Make `push` $O(n)$ and the other operations $O(1)$.' }],
        starterCode: `from collections import deque

class QueueStack:
    def __init__(self):
        self.q = deque()

    def push(self, x):
        pass

    def pop(self):
        pass

    def top(self):
        pass

    def empty(self):
        pass`,
        solution: `from collections import deque

class QueueStack:
    def __init__(self):
        self.q = deque()

    def push(self, x):
        self.q.append(x)
        for _ in range(len(self.q) - 1):
            self.q.append(self.q.popleft())   # rotate x to the front

    def pop(self):
        return self.q.popleft()

    def top(self):
        return self.q[0]

    def empty(self):
        return not self.q`,
        tests: [
          { input: '(lambda s: (s.push(1), s.push(2), s.top(), s.pop(), s.empty(), s.pop(), s.empty())[2:])(QueueStack())', expected: '(2, 2, False, 1, True)' },
          { input: '(lambda s: ([s.push(i) for i in range(5)], [s.pop() for _ in range(5)])[1])(QueueStack())', expected: '[4, 3, 2, 1, 0]' },
        ] },
    ],
    masteryChallenge: {
      id: 'queues-and-deques/open-the-lock', title: 'Open the lock', level: 'interview', patterns: ['bfs'],
      statement: [
        { t: 'p', text: 'A lock has 4 wheels, each showing a digit 0–9. One **move** turns one wheel by one step up or down, and the wheels wrap around (`9` up is `0`, `0` down is `9`). The lock starts at `"0000"`. Some combinations are `deadends`: if the lock shows one, it jams and you cannot continue from it. Return the minimum number of moves to reach `target`, or −1 if it is impossible.' },
        { t: 'p', text: 'Explain why your search returns the **minimum** and bound its running time.' },
      ],
      examples: [
        { input: 'deadends = ["0201","0101","0102","1212","2002"], target = "0202"', output: '6', explanation: 'For example 0000 → 1000 → 1100 → 1200 → 1201 → 1202 → 0202. The route 0000 → 0001 → 0002 → 0102 → 0202 is shorter but passes the dead end 0102.' },
        { input: 'deadends = ["8888"], target = "0009"', output: '1', explanation: 'Turn the last wheel down once: 0 → 9.' },
        { input: 'deadends = ["8887","8889","8878","8898","8788","8988","7888","9888"], target = "8888"', output: '-1', explanation: 'Every neighbour of 8888 is a dead end.' },
        { input: 'deadends = ["0000"], target = "8888"', output: '-1', explanation: 'The lock is jammed from the start.' },
      ],
      constraints: ['$1 ≤$ `len(deadends)` $≤ 500$', 'every combination has exactly 4 digits', '`target` is not a dead end'],
      hints: [
        'Treat each of the 10,000 combinations as a node, with an edge for each single move. Every move costs 1. What does that make the question?',
        'Fewest moves in an unweighted graph: explore outward with a FIFO queue, level by level.',
        'Each combination has 8 neighbours (4 wheels × 2 directions). Mark combinations as seen when you **enqueue** them, and put the dead ends in the seen set from the start, so they are never entered.',
        'Handle the start itself: if `"0000"` is a dead end, the answer is −1; if it is the target, the answer is 0.',
      ],
      bruteForce: {
        idea: 'Depth-first search over move sequences up to a growing depth limit (iterative deepening), without remembering visited states across branches.',
        code: `def open_lock(deadends, target):
    dead = set(deadends)
    if "0000" in dead:
        return -1

    def neighbours(s):
        for i in range(4):
            d = int(s[i])
            for step in (1, -1):
                yield s[:i] + str((d + step) % 10) + s[i + 1:]

    def reachable(s, depth, path):
        if s == target:
            return True
        if depth == 0:
            return False
        for nxt in neighbours(s):
            if nxt not in dead and nxt not in path:
                path.add(nxt)
                if reachable(nxt, depth - 1, path):
                    return True
                path.remove(nxt)
        return False

    for limit in range(0, 21):          # a 4-wheel lock needs at most 20 moves
        if reachable("0000", limit, {"0000"}):
            return limit
    return -1`,
        time: 'up to $8ᵈ$ paths for answer depth $d$: exponential', space: '$O(d)$',
      },
      optimized: {
        idea: 'Breadth-first search from "0000" with a deque; dead ends pre-seeded as seen; the level at which target is first dequeued is the answer.',
        code: `from collections import deque

def open_lock(deadends, target):
    seen = set(deadends)
    if "0000" in seen:
        return -1
    seen.add("0000")
    q = deque([("0000", 0)])
    while q:
        state, moves = q.popleft()
        if state == target:
            return moves
        for i in range(4):
            d = int(state[i])
            for step in (1, -1):
                nxt = state[:i] + str((d + step) % 10) + state[i + 1:]
                if nxt not in seen:
                    seen.add(nxt)       # mark on enqueue: never queued twice
                    q.append((nxt, moves + 1))
    return -1`,
        time: '$O(10⁴ × 8 × 4)$: each state enqueued once, 8 neighbours of 4 characters each', space: '$O(10⁴)$ for the seen set and the queue',
      },
      whyItWorks: [
        { t: 'p', text: '**The model.** The 10,000 combinations are nodes; two are joined if one move turns one into the other. A sequence of moves is a path, and its length is the number of moves. Dead ends are nodes that may not be entered, so removing them from the graph (by pre-marking them as seen) gives exactly the legal paths.' },
        { t: 'p', text: '**Minimality.** Each queue entry carries the number of moves at which its state was discovered. As in the deep dive\'s proof, the queue is FIFO, so its entries are in non-decreasing order of `moves` and states are dequeued level by level: every state reachable in $k$ moves is discovered before any state that needs $k + 1$. A state is discovered the first time any already-dequeued state is one move away from it, which happens while processing the earliest level that can reach it. So the `moves` recorded for `target` is the fewest possible. If the queue empties without dequeuing `target`, no legal path exists and the answer is −1.' },
        { t: 'p', text: '**Cost.** Marking states as seen when they are enqueued guarantees each of the 10,000 states is enqueued at most once. Each dequeue builds 8 neighbour strings of length 4, so the work is bounded by a constant times 10,000, plus $O(|deadends|)$ to build the set. Marking on **dequeue** instead would still be correct, but a state could then sit in the queue many times, wasting time and memory.' },
      ],
      tests: [
        { input: 'open_lock(["0201", "0101", "0102", "1212", "2002"], "0202")', expected: '6' },
        { input: 'open_lock(["8888"], "0009")', expected: '1' },
        { input: 'open_lock(["8887", "8889", "8878", "8898", "8788", "8988", "7888", "9888"], "8888")', expected: '-1' },
        { input: 'open_lock(["0000"], "8888")', expected: '-1' },
        { input: 'open_lock([], "0000")', expected: '0' },
        { input: 'open_lock([], "5555")', expected: '20' },
      ],
    },
  },

  // M — summary sheet
  summary: {
    keyIdeas: [
      'A **queue** is an ADT with enqueue (at the back), dequeue and peek (at the front) and is-empty: **first in, first out**. Values leave in the order they arrived.',
      '**In Python, use `collections.deque`:** `append`, `popleft`, `q[0]`, `while q:`. `list.pop(0)` is $O(n)$ and makes a drained queue $Θ(n²)$.',
      '**Circular buffer:** array + `head` + `size`; front `a[head]`, back slot `(head + size) % cap`. Store the size to tell empty from full; on growth copy in queue order and reset `head = 0`.',
      '**Linked queue:** dequeue at the head, enqueue after the tail; both $O(1)$ worst case. Reset `tail` when the last node leaves.',
      '**Two-stack queue:** push to inbox; pop from outbox, refilling it by reversing inbox only when empty. Each value moves at most 4 times: $O(1)$ amortized.',
      '**Deque:** $O(1)$ at both ends (worst case), $O(n)$ indexing in the middle; `rotate(k)` is $O(|k|)$; `deque(maxlen=k)` keeps the last $k$ items.',
      '**Queues explore in order of distance:** with FIFO, all nodes at distance $d$ are processed before any at $d + 1$, so first discovery means fewest steps (BFS). Mark nodes seen when enqueued.',
      'A **priority queue** is not FIFO (it is a heap); `queue.Queue` is FIFO with locks for threads only.',
    ],
    complexity: [
      { operation: 'deque append / popleft / pop / appendleft', worst: '$O(1)$', why: 'Block-linked list; nothing moves.' },
      { operation: 'list pop(0) / insert(0, x)', worst: '$O(n)$', why: 'Shifts every element.' },
      { operation: 'circular buffer enqueue / dequeue', worst: '$O(1)$ amortized / $O(1)$', why: 'Modular indices; doubling on full.' },
      { operation: 'two-stack dequeue', worst: '$O(1)$ amortized', why: 'Each value transferred at most once.' },
      { operation: 'BFS over $V$ nodes and $E$ edges', worst: '$O(V + E)$', space: '$O(V)$', why: 'Each node enqueued once; each edge examined once per end.' },
    ],
    templates: [
      { id: 'tpl-queue', title: 'Queue loop', code: `from collections import deque

q = deque([start])
while q:
    item = q.popleft()
    process(item)
    for nxt in follow_ups(item):
        q.append(nxt)` },
      { id: 'tpl-bfs', title: 'Fewest steps (BFS with levels)', code: `from collections import deque

seen = {start}
q = deque([(start, 0)])
while q:
    node, steps = q.popleft()
    if node == goal:
        return steps
    for nxt in neighbours(node):
        if nxt not in seen:
            seen.add(nxt)            # mark on enqueue
            q.append((nxt, steps + 1))
return -1` },
      { id: 'tpl-ring', title: 'Circular buffer indices', code: `front = a[head]
back_slot = (head + size) % cap
rear = a[(head + size - 1) % cap]
# dequeue: head = (head + 1) % cap; size -= 1
# enqueue: a[back_slot] = x; size += 1` },
      { id: 'tpl-window', title: 'Expire the oldest from a window', code: `window.append(t)
while window[0] < t - width:
    window.popleft()
count = len(window)` },
    ],
  },

  flashcards: [
    { id: 'fc-fifo', front: 'What does FIFO mean for a queue?', back: 'First in, first out: dequeue returns the oldest value still present.' },
    { id: 'fc-python-queue', front: 'Queue in Python?', back: '`collections.deque`: `append`, `popleft`, `q[0]`, `while q:`. All $O(1)$.' },
    { id: 'fc-pop0', front: 'Why is `list.pop(0)` a bad dequeue?', back: 'It shifts every remaining element: $O(n)$ per call, $Θ(n²)$ to drain.' },
    { id: 'fc-ring-back', front: 'Circular buffer: where does the next enqueue write?', back: '`(head + size) % cap`.' },
    { id: 'fc-ring-full', front: 'How do you tell a full ring buffer from an empty one?', back: 'Store `size` (or keep one slot always empty). `head == tail` alone is ambiguous.' },
    { id: 'fc-ring-grow', front: 'How must a ring buffer copy when it grows?', back: 'In queue order, `(head + i) % cap` for each `i`, into slots 0…size − 1, then `head = 0`.' },
    { id: 'fc-linked-tail', front: 'Linked queue: what must dequeue do when it removes the last node?', back: 'Set `tail = None` as well as `head`.' },
    { id: 'fc-two-stack', front: 'When does a two-stack queue transfer, and why is it amortized $O(1)$?', back: 'Only when the outbox is empty. Each value is pushed and popped at most twice in total.' },
    { id: 'fc-deque-middle', front: 'Cost of `d[i]` in the middle of a deque?', back: '$O(n)$: it walks 64-slot blocks from the nearer end.' },
    { id: 'fc-maxlen', front: 'What does `deque(maxlen=k)` do when full?', back: 'Drops an item from the opposite end of the one appended to: it keeps the last $k$.' },
    { id: 'fc-bfs-order', front: 'Why does a FIFO queue give fewest-step paths?', back: 'It processes all nodes at distance $d$ before any at $d + 1$, so first discovery is along a shortest path.' },
    { id: 'fc-mark-enqueue', front: 'In BFS, when should a node be marked as seen?', back: 'When it is enqueued, so it is never queued twice.' },
    { id: 'fc-priority', front: 'Is a priority queue FIFO?', back: 'No. It removes the highest-priority item; it is a heap.' },
  ],
};
