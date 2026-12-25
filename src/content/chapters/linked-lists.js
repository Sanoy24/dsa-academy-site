// Chapter 16 · Linked Lists: Singly and Doubly. Data only (schema v1): no functions, no markup.
export default {
  schemaVersion: 1,
  id: 'linked-lists',

  // A — objectives
  objectives: [
    'Build a singly linked list from nodes and references in Python, and traverse it safely to the end.',
    'State and justify the cost of every list operation: $O(1)$ at the head and after a known node, $O(i)$ to reach position $i$, and why deleting the tail of a singly linked list is $O(n)$.',
    'Perform pointer surgery in the right order (insert, delete, reverse, merge) and prove it correct with an invariant.',
    'Use a dummy (sentinel) node to remove every special case for the head, and a pair of sentinels to make a doubly linked list with $O(1)$ removal of any node.',
    'Solve the classic interview problems: reverse, merge, remove the $n$-th node from the end in one pass, add numbers digit by digit, and reorder in place.',
    'Explain why, on real hardware and in Python, arrays usually beat linked lists even where the Big-O is equal, and name the situations where linked lists still win. [Advanced]',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'memory-and-references': 'A linked list is nothing but objects holding references to other objects. You need the model of names pointing at objects, aliasing (two names, one node) and `is` versus `==`. Every pointer-surgery bug is a reference that was overwritten before it was saved.',
    arrays: 'The linked list is defined by contrast with the array: it gives up contiguous storage, and with it $O(1)$ indexing, to get $O(1)$ insertion and deletion at a known position without shifting.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'A treasure hunt does not hand you a map of every location. It hands you one clue, and each clue tells you where the next one is hidden. To reach the fifth clue you must visit the first four. But adding a new stop in the middle is easy: change one clue to point to the new location, and leave a clue there that points to where the old one used to lead. Nothing else moves.' },
    { t: 'p', text: 'A **linked list** is that treasure hunt in memory. Each element lives in its own small object, a **node**, which holds a value and a reference to the next node. The nodes can be anywhere in memory. This is the opposite trade to an [array](#arrays): an array finds position $i$ in one step but must shift elements to make room; a linked list makes room in one step but must walk to position $i$.' },
    { t: 'p', text: 'Linked lists are rarely the fastest choice in Python programs, yet they are a staple of interviews, for a good reason: they test whether you can manipulate references precisely, in the right order, without losing anything. The same skill builds trees, graphs and LRU caches later in the course.' },
    { t: 'predict', prompt: 'A singly linked list has 1,000 nodes, and you hold a reference only to the first node (the head). How many nodes must you visit to read the value of the last node?', accept: ['1000', '1,000', 'all', 'all of them', 'n', '1000 nodes'], placeholder: 'how many nodes?', explain: '**All 1,000.** The only way to find a node is to follow `next` references from the head, one at a time. Reaching position $i$ costs $i + 1$ visits, so the last node costs $n$. (If the list also keeps a **tail** reference, reading the last node is one step; reaching the node *before* it is still $n − 1$ steps.)' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'what', title: 'Nodes and references', label: 'essential',
      blocks: [
        { t: 'p', text: 'A **node** is a small object with two fields: `val`, the element, and `next`, a reference to the following node, or `None` if it is the last. The list as a whole is identified by a reference to its first node, the **head**. An empty list is `head = None`.' },
        { t: 'code', code: `class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

# build 3 -> 7 -> 1 -> None, from the back
head = ListNode(3, ListNode(7, ListNode(1)))
print(head.val, head.next.val, head.next.next.val)   # 3 7 1
print(head.next.next.next)                           # None` },
        { t: 'figure', diagram: { kind: 'linked-list', values: [3, 7, 1], pointers: { head: 0 } }, caption: 'Three nodes. Each arrow is a `next` reference; the last node\'s `next` is `None`. The nodes need not be adjacent in memory: the references are what make them a sequence.' },
        { t: 'p', text: '`next` stores a **reference**, not a copy ([Memory and References](#memory-and-references)). `a = head.next` makes `a` a second name for the node holding 7; changing `a.val` changes what `head.next.val` reads. This aliasing is what makes linked lists work, and it is also where the bugs come from.' },
        { t: 'h', text: 'Traversal' },
        { t: 'p', text: 'Almost every linked-list function contains the same loop: start a cursor at the head and follow `next` until it becomes `None`.' },
        { t: 'code', run: false, code: `def to_list(head):
    out = []
    cur = head                  # a second name for the head; head itself is not changed
    while cur is not None:      # stop after the last node
        out.append(cur.val)
        cur = cur.next          # step forward
    return out

print(to_list(ListNode(3, ListNode(7, ListNode(1)))))   # [3, 7, 1]
print(to_list(None))                                    # []` },
        { t: 'p', text: 'Two details matter. The loop tests `cur is not None` **before** touching `cur.val`, so it is safe on an empty list. And it moves a separate cursor, so the caller\'s `head` still refers to the first node afterwards. Reading `cur.next` when `cur` is `None` raises `AttributeError: \'NoneType\' object has no attribute \'next\'`, the most common linked-list crash.' },
        { t: 'h', text: 'Singly and doubly linked' },
        { t: 'p', text: 'In a **singly** linked list each node knows only its successor, so you can only walk forwards. In a **doubly** linked list each node also has a `prev` reference to its predecessor. That costs one more reference per node and one more update per insertion, and buys the ability to walk backwards and to remove a node knowing only the node itself.' },
        { t: 'figure', diagram: { kind: 'linked-list', values: ['A', 'B', 'C'], doubly: true, pointers: { head: 0, tail: 2 } }, caption: 'A doubly linked list: each link goes both ways. `head.prev` and `tail.next` are `None` (or sentinels, as shown later).' },
      ],
    },
    {
      id: 'costs', title: 'What each operation costs, and why', label: 'essential',
      blocks: [
        { t: 'p', text: 'The costs follow from one fact: **the only way to reach a node is to follow references from one you already hold.** Holding the head gives $O(1)$ access to the front. Holding a **tail** reference as well gives $O(1)$ access to the back. Everything else requires a walk.' },
        { t: 'table', head: ['Operation', 'Singly', 'Doubly', 'Array (for contrast)', 'Why'], rows: [
          ['Read position $i$', '$O(i)$', '$O(min(i, n − i))$', '$O(1)$', 'walk $i$ links from the head (a doubly list with a tail can walk from whichever end is nearer)'],
          ['Search by value', '$O(n)$', '$O(n)$', '$O(n)$', 'scan until found; even a sorted list cannot binary search, because the middle is $n/2$ links away'],
          ['Insert or delete at the head', '$O(1)$', '$O(1)$', '$O(n)$', 'redirect the head reference; nothing shifts'],
          ['Insert at the tail (with a tail reference)', '$O(1)$', '$O(1)$', '$O(1)$ amortized', 'link the old tail to the new node'],
          ['Delete the tail', '$O(n)$', '$O(1)$', '$O(1)$', 'singly: the new tail is the node *before* the old one, which only a walk can find'],
          ['Insert after a node you hold', '$O(1)$', '$O(1)$', '$O(n)$', 'two reference assignments'],
          ['Delete a node you hold', '$O(n)$ (need its predecessor)', '$O(1)$', '$O(n)$', 'singly: the predecessor\'s `next` must change, and finding it is a walk'],
          ['Length', '$O(1)$ if stored, else $O(n)$', 'same', '$O(1)$', 'keep a `size` counter updated on every insert and delete'],
        ], caption: '$n$ is the number of nodes. "A node you hold" means you already have a reference to it, for example from a dict or from an earlier step of the same loop.' },
        { t: 'callout', tone: 'warning', title: '"Linked lists have O(1) insertion" needs a qualifier', blocks: [
          { t: 'p', text: 'Insertion is $O(1)$ **once you hold the node to insert after**. Inserting "at position $i$" means walking there first, $O(i)$, which is $O(n)$ in the worst and average case: no better than an array\'s shift. Linked lists win when the positions come for free: the front, the back, or a node you already reached during a traversal or looked up in a hash map.' },
        ] },
      ],
    },
    {
      id: 'surgery', title: 'Pointer surgery: save before you overwrite', label: 'essential',
      blocks: [
        { t: 'p', text: 'Every change to a linked list is a small number of reference assignments. The one rule: **a reference you overwrite is gone, so save anything you still need first.** Draw the boxes and arrows before you write the code, and number the assignments.' },
        { t: 'h', text: 'Insert after a node' },
        { t: 'p', text: 'To insert `new` after `node`, `new` must point to what `node` pointed to, and then `node` must point to `new`. The order is forced:' },
        { t: 'code', run: false, code: `new = ListNode(x)
new.next = node.next      # 1. new points at the rest of the list
node.next = new           # 2. node points at new` },
        { t: 'p', text: '**Counterexample: the wrong order.** `node.next = new` first overwrites the only reference to the rest of the list. Then `new.next = node.next` sets `new.next` to `new` itself: the rest of the list is lost (and garbage-collected), and `new` points at itself, so any traversal loops forever. Worked example 1 traces both.' },
        { t: 'h', text: 'Delete the node after a node' },
        { t: 'code', run: false, code: `node.next = node.next.next   # skip over the deleted node` },
        { t: 'p', text: 'One assignment: the predecessor now points past the deleted node, which nothing references any more. This needs the **predecessor**. To delete a node in a singly linked list you must stop one node early, which is why deletion loops look at `cur.next.val` rather than `cur.val`.' },
        { t: 'h', text: 'Reverse a list in place' },
        { t: 'p', text: 'Reversal flips every `next` reference. Walking forwards with `cur`, you want `cur.next = prev`, but that overwrites the only way forward, so save it first. Three references are needed: `prev` (the reversed part), `cur` (the node being flipped) and `nxt` (the rest).' },
        { t: 'code', code: `def reverse(head):
    prev = None
    cur = head
    while cur is not None:
        nxt = cur.next        # 1. save the rest
        cur.next = prev       # 2. flip this link
        prev = cur            # 3. the reversed part grows by one
        cur = nxt             # 4. move to the rest
    return prev               # the old tail is the new head` },
        { t: 'p', text: '**Invariant:** at the top of the loop, `prev` is the head of the already-reversed prefix of the original list (the nodes before `cur`, in reverse order, ending in `None`), and `cur` is the head of the untouched suffix. Initially the prefix is empty (`prev = None`) and the suffix is the whole list. One iteration moves the node `cur` from the front of the suffix to the front of the reversed prefix, which preserves the invariant. When `cur` is `None`, the suffix is empty, so `prev` heads the whole list reversed. ∎ Each node is visited once: $O(n)$ time, $O(1)$ extra space.' },
      ],
    },
    {
      id: 'sentinels', title: 'Dummy and sentinel nodes', label: 'essential',
      blocks: [
        { t: 'p', text: 'Deleting "the node after `prev`" works for every node except the first, which has no predecessor; then the **head** itself must change. Code that builds a list has the same problem: the first node is attached differently from the rest. The standard fix is a **dummy node** (also called a **sentinel**): an extra node placed before the real head, holding no real value. Now every real node has a predecessor, and the head is simply `dummy.next` at the end.' },
        { t: 'code', code: `def remove_all(head, val):
    dummy = ListNode(0, head)       # dummy.next is the real head
    prev = dummy
    while prev.next is not None:
        if prev.next.val == val:
            prev.next = prev.next.next      # delete; prev stays, to test the new next
        else:
            prev = prev.next                # keep; advance
    return dummy.next                       # may differ from the old head` },
        { t: 'figure', diagram: { kind: 'linked-list', values: ['dummy', 6, 1, 6, 2], pointers: { prev: 0 } }, caption: 'Removing every 6 from `6 → 1 → 6 → 2`. With the dummy in front, deleting the first node is the same `prev.next = prev.next.next` as deleting any other. Worked example 2 traces it.' },
        { t: 'p', text: 'Without the dummy you need a separate loop that strips matching nodes from the front, then the general loop, and an `if head is None` check in between. Each special case is a place for a bug. The dummy costs one node and removes all of them.' },
        { t: 'h', text: 'Two sentinels for a doubly linked list' },
        { t: 'p', text: 'A doubly linked list with a sentinel at **each** end (`head` before the first real node, `tail` after the last) never has a `None` neighbour for a real node. Inserting between two nodes and removing a node are then the same four or two assignments everywhere:' },
        { t: 'code', run: false, code: `# remove node (not a sentinel) from a doubly linked list: O(1)
node.prev.next = node.next
node.next.prev = node.prev` },
        { t: 'p', text: 'This is the operation singly linked lists cannot do in $O(1)$, and it is why doubly linked lists with sentinels appear inside LRU caches ([Designing Data Structures](#data-structure-design)): a hash map finds the node in $O(1)$, and the list unlinks it and moves it to the front in $O(1)$.' },
      ],
    },
    {
      id: 'techniques', title: 'Interview techniques: two pointers, merging and recursion', label: 'essential',
      blocks: [
        { t: 'h', text: 'Two pointers with a gap' },
        { t: 'p', text: 'You cannot index from the end of a singly linked list, but you can move a `lead` pointer $n$ steps ahead and then move `lead` and `trail` together. When `lead` reaches the last node, `trail` is $n$ nodes behind it. This finds the $n$-th node from the end in **one pass** (worked example 4). Moving one pointer twice as fast as the other finds the middle and detects cycles; that family has its own chapter, [Fast and Slow Pointers](#fast-slow-pointers).' },
        { t: 'h', text: 'Merging with a dummy tail' },
        { t: 'p', text: 'To merge two sorted lists, keep a `tail` pointer to the last node of the output (starting at a dummy) and repeatedly attach the smaller of the two front nodes. No nodes are created: the existing nodes are relinked. This is the merge step of [Merge Sort](#merge-sort), which is the best sort for linked lists because it never needs random access.' },
        { t: 'h', text: 'Recursion on lists' },
        { t: 'p', text: 'A list is either empty or a node followed by a smaller list, so many list functions have short recursive forms. Reversal: reverse the rest, then hook the current node onto the end of the reversed rest.' },
        { t: 'code', code: `def reverse_rec(head):
    if head is None or head.next is None:
        return head                    # 0 or 1 node: already reversed
    new_head = reverse_rec(head.next)  # reverse everything after head
    head.next.next = head              # the old second node now points back at head
    head.next = None                   # head is now the last node
    return new_head` },
        { t: 'p', text: 'It is elegant and uses $O(n)$ call-stack space ([Space Complexity](#space-complexity)). Python\'s default recursion limit is about 1,000 frames, so `reverse_rec` raises `RecursionError` on a list of a few thousand nodes. In Python, prefer the iterative form for anything long.' },
      ],
    },
    {
      id: 'python', title: 'Linked lists in Python', label: 'essential',
      blocks: [
        { t: 'p', text: 'Python has no built-in linked list type that you can manipulate node by node. You write the node class yourself, as interview problems do (LeetCode\'s `ListNode` is the `val`/`next` class above). Two practical points:' },
        { t: 'list', items: [
          '**`__slots__`** fixes the attributes of a class and stores them in the object itself instead of a per-object dict. Measured on CPython 3.13, a million nodes take **48 MB** with `__slots__ = ("val", "next")` and **88 MB** without it. Use it for any node class you create in large numbers.',
          '**`collections.deque`** is what to use when you need fast operations at both ends in real code. Internally it is a doubly linked list of blocks of 64 slots, which gives $O(1)$ `append`, `appendleft`, `pop` and `popleft` with far less overhead than one node per element ([Queues and Deques](#queues-and-deques)).',
        ] },
        { t: 'p', text: '**Use `is None`, not `== None` or truthiness, when it matters.** `while cur:` works for nodes (an ordinary object is truthy), and you will see it in many solutions. But a node class that defines `__len__` or `__bool__` would change its meaning, and `is None` states exactly what you are testing. Compare nodes with `is` too: two different nodes with equal values are not the same node.' },
      ],
    },
    {
      id: 'when', title: 'Strengths, weaknesses, alternatives and real uses', label: 'essential',
      blocks: [
        { t: 'table', head: ['Strengths', 'Weaknesses'], rows: [
          ['$O(1)$ insert and delete at the head, and after (or, doubly, at) a node you hold', '$O(n)$ access by position; no binary search'],
          ['Never shifts or copies elements; no resize spikes', 'One or two extra references per element, plus an object header per node'],
          ['References to nodes stay valid while the list changes around them', 'Scattered nodes are slow to traverse on real hardware'],
          ['Lists can be split and spliced in $O(1)$ by relinking', 'Easy to corrupt: one wrong assignment loses data or creates a cycle'],
        ] },
        { t: 'p', text: '**Use a linked list** when you hold references to nodes and need to remove or move them in $O(1)$ (an LRU cache, an ordered dict, a scheduler\'s run queue), when you splice whole sequences together, or as the building block of other structures (the chains of a hash table, adjacency lists, free lists in a memory allocator, the Linux kernel\'s `list_head`). **Use an array or a deque instead** for almost everything else: indexing, scanning, sorting, appending, and both-ends queues.' },
        { t: 'table', head: ['If you need…', 'Use'], rows: [
          ['fast ends only (a queue, a stack, a deque)', '`collections.deque` or a `list`'],
          ['$O(1)$ find *and* $O(1)$ remove or move by key', 'a hash map to doubly linked nodes (LRU)'],
          ['sorted order with fast insertion', 'a balanced search tree or a skip list'],
          ['indexing and scanning', 'an array (`list`)'],
        ] },
      ],
    },
    {
      id: 'practice', title: 'Theory versus practice: why arrays usually win anyway', label: 'advanced',
      blocks: [
        { t: 'p', text: 'Traversing a linked list and an array are both $Θ(n)$. Measured on CPython 3.13 with a million integers: iterating a `list` took 0.090 s; walking a linked list of `__slots__` nodes took 0.115 s when the nodes had been allocated in order, and **0.95 s** when the same nodes were linked in a shuffled order. Same nodes, same number of steps, eight times slower.' },
        { t: 'p', text: 'The difference is the memory system ([Arrays](#arrays), Advanced section). Nodes allocated one after another tend to sit next to each other, so the hardware\'s caches and prefetchers still help. Once the links jump around memory, nearly every step waits for main memory. Long-lived linked lists in real programs, with insertions and deletions scattered over time, drift toward the slow case.' },
        { t: 'p', text: 'Where the Big-O differs, the linked list does win. Inserting $10⁵$ values at the front took 5.3 s with `list.insert(0, x)` (each insertion shifts everything) against 0.21 s for a hand-written linked list, and **0.018 s** for `deque.appendleft`, which has the linked list\'s $O(1)$ without a Python object per element. The lesson: choose by Big-O first, then let constant factors decide between structures with the same Big-O, and in Python reach for the C-implemented structure that already has the shape you need.' },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { viz: 'linked-list', state: { mode: 'reverse' }, caption: 'Pointer surgery one assignment at a time. In *Reverse*, say which arrow changes before pressing *Next step*; then try *Remove*, where the dummy node takes the special case away.' },
    { diagram: { kind: 'linked-list', values: [1, 2, 3, 4], pointers: { head: 0 } }, caption: 'A singly linked list `1 → 2 → 3 → 4`.' },
    { diagram: { kind: 'linked-list', values: [2, 1, 3, 4], pointers: { prev: 1, cur: 2 } }, caption: 'Reversal midway. The reversed prefix is `2 → 1 → None` (headed by `prev`); `cur` heads the untouched suffix `3 → 4`. Read the first two nodes as pointing *left*: `2.next` is 1 and `1.next` is `None`. Each step moves one node from the suffix to the front of the prefix.' },
    { diagram: { kind: 'linked-list', values: ['head', 'A', 'B', 'C', 'tail'], doubly: true, pointers: { sentinel: 0, 'sentinel ': 4 } }, caption: 'A doubly linked list with two sentinels. Every real node has a real `prev` and `next`, so insertion and removal never test for `None`.' },
  ],

  // F — code
  code: [
    {
      id: 'singly-list', title: 'A singly linked list with head, tail and size',
      code: `class Node:
    __slots__ = ("val", "next")

    def __init__(self, val, next=None):
        self.val = val
        self.next = next

class LinkedList:
    def __init__(self):
        self.head = None
        self.tail = None
        self.size = 0

    def push_front(self, val):
        self.head = Node(val, self.head)
        if self.tail is None:            # the list was empty
            self.tail = self.head
        self.size += 1

    def push_back(self, val):
        node = Node(val)
        if self.tail is None:
            self.head = self.tail = node
        else:
            self.tail.next = node
            self.tail = node
        self.size += 1

    def pop_front(self):
        if self.head is None:
            raise IndexError("pop from empty list")
        node = self.head
        self.head = node.next
        if self.head is None:            # removed the only node
            self.tail = None
        self.size -= 1
        return node.val

    def insert_after(self, node, val):
        new = Node(val, node.next)       # 1. new points at the rest
        node.next = new                  # 2. node points at new
        if node is self.tail:
            self.tail = new
        self.size += 1
        return new

    def get(self, i):
        if not 0 <= i < self.size:
            raise IndexError(i)
        cur = self.head
        for _ in range(i):               # walk i links
            cur = cur.next
        return cur.val

    def __iter__(self):
        cur = self.head
        while cur is not None:
            yield cur.val
            cur = cur.next

lst = LinkedList()
for x in [2, 3]:
    lst.push_back(x)
lst.push_front(1)
lst.insert_after(lst.tail, 4)
print(list(lst), lst.size, lst.get(2))   # [1, 2, 3, 4] 4 3
print(lst.pop_front(), list(lst))        # 1 [2, 3, 4]`,
      walkthrough: [
        { lines: [1, 6], text: 'A node holds a value and a reference. `__slots__` stores the two fields inside the object, without a per-object dict: 48 bytes per node instead of 88 (measured, CPython 3.13).' },
        { lines: [8, 12], text: 'The list object keeps three things: `head` for $O(1)$ access to the front, `tail` for $O(1)$ appends, and `size` so that `len` is $O(1)$. Every method must keep all three correct.' },
        { lines: [14, 18], text: '`Node(val, self.head)` makes the new node point at the old head, then `self.head` is moved to it: the right order, because the right-hand side is evaluated before the assignment. If the list was empty, the new node is also the tail.' },
        { lines: [20, 27], text: 'Appending links the old tail to the new node and moves `tail`. Without a tail reference this would be a walk to the end, $O(n)$. The empty case must set both `head` and `tail`.' },
        { lines: [29, 37], text: 'Removing the head is $O(1)$. If that was the only node, `tail` must be cleared too; forgetting this leaves `tail` pointing at a removed node, and the next `push_back` attaches to a node no longer in the list.' },
        { lines: [39, 45], text: 'Insertion after a node you already hold: two assignments, in the forced order. If `node` was the tail, the new node becomes the tail.' },
        { lines: [47, 53], text: '`get(i)` walks $i$ links: $O(i)$. This is the price of giving up the array\'s address formula.' },
        { lines: [55, 59], text: 'A generator that walks the list, so `list(lst)` and `for x in lst` work. The cursor `cur` moves; `self.head` does not.' },
      ],
      tests: [
        { input: '(lambda l: (l.push_back(2), l.push_back(3), l.push_front(1), list(l))[-1])(LinkedList())', expected: '[1, 2, 3]' },
        { input: '(lambda l: (l.push_back(5), l.pop_front(), l.tail, l.size))(LinkedList())[2:]', expected: '(None, 0)' },
        { input: '(lambda l: (l.push_back(1), l.insert_after(l.head, 9), l.push_back(2), list(l))[-1])(LinkedList())', expected: '[1, 9, 2]' },
        { input: '(lambda l: (l.push_front("a"), l.push_front("b"), l.get(1))[-1])(LinkedList())', expected: "'a'" },
      ],
    },
    {
      id: 'surgery-tools', title: 'Pointer surgery: remove, reverse and merge',
      code: `class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

def build(vals):                       # helper: [1, 2] -> 1 -> 2 -> None
    dummy = tail = ListNode()
    for v in vals:
        tail.next = ListNode(v)
        tail = tail.next
    return dummy.next

def to_list(head):                     # helper: 1 -> 2 -> None -> [1, 2]
    out = []
    while head is not None:
        out.append(head.val)
        head = head.next
    return out

def remove_all(head, val):
    dummy = ListNode(0, head)
    prev = dummy
    while prev.next is not None:
        if prev.next.val == val:
            prev.next = prev.next.next
        else:
            prev = prev.next
    return dummy.next

def reverse(head):
    prev, cur = None, head
    while cur is not None:
        nxt = cur.next
        cur.next = prev
        prev = cur
        cur = nxt
    return prev

def merge(a, b):
    """Merge two sorted lists by relinking their nodes."""
    dummy = tail = ListNode()
    while a is not None and b is not None:
        if a.val <= b.val:
            tail.next, a = a, a.next
        else:
            tail.next, b = b, b.next
        tail = tail.next
    tail.next = a if a is not None else b     # attach whatever is left
    return dummy.next

print(to_list(remove_all(build([6, 1, 6, 2]), 6)))   # [1, 2]
print(to_list(reverse(build([1, 2, 3]))))            # [3, 2, 1]
print(to_list(merge(build([1, 4]), build([2, 3, 5]))))  # [1, 2, 3, 4, 5]`,
      walkthrough: [
        { lines: [1, 18], text: 'The interview-style node (as on LeetCode) and two helpers that convert from and to Python lists, used by the tests. `build` itself uses a dummy and a tail pointer, so the first node is attached like every other.' },
        { lines: [20, 28], text: 'Delete-by-value with a dummy. `prev` always points to a node that is kept; we test its **successor**. After a deletion `prev` does not move, because the new successor has not been tested yet (two 6s in a row would otherwise leave the second). Returning `dummy.next` handles a deleted head.' },
        { lines: [30, 37], text: 'Iterative reversal with the save-flip-advance order. The invariant (see "Pointer surgery") proves `prev` ends as the head of the reversed list.' },
        { lines: [39, 48], text: 'Merge: `tail` is the last node of the output. The tuple assignment `tail.next, a = a, a.next` evaluates the right side first (the current `a` and its successor), then assigns: attach `a`, advance `a`. `<=` takes from `a` on ties, so the merge is **stable**: equal values keep their original order, which merge sort relies on.' },
        { lines: [49, 50], text: 'When one list runs out, the rest of the other is already sorted and already linked: attach it in one assignment. $O(m + n)$ time, $O(1)$ extra space.' },
      ],
      tests: [
        { input: 'to_list(remove_all(build([6, 1, 6, 2]), 6))', expected: '[1, 2]' },
        { input: 'to_list(remove_all(build([7, 7, 7]), 7))', expected: '[]' },
        { input: 'to_list(remove_all(build([1, 2, 2, 3]), 2))', expected: '[1, 3]' },
        { input: 'to_list(reverse(build([1, 2, 3])))', expected: '[3, 2, 1]' },
        { input: 'to_list(reverse(None))', expected: '[]' },
        { input: 'to_list(merge(build([1, 4]), build([2, 3, 5])))', expected: '[1, 2, 3, 4, 5]' },
        { input: 'to_list(merge(None, build([1])))', expected: '[1]' },
      ],
    },
    {
      id: 'doubly-list', title: 'A doubly linked list with two sentinels',
      code: `class DNode:
    __slots__ = ("val", "prev", "next")

    def __init__(self, val=None):
        self.val = val
        self.prev = None
        self.next = None

class DoublyLinkedList:
    def __init__(self):
        self.head = DNode()              # sentinel before the first real node
        self.tail = DNode()              # sentinel after the last real node
        self.head.next = self.tail
        self.tail.prev = self.head
        self.size = 0

    def _link_between(self, node, left, right):
        node.prev = left
        node.next = right
        left.next = node
        right.prev = node
        self.size += 1
        return node

    def push_front(self, val):
        return self._link_between(DNode(val), self.head, self.head.next)

    def push_back(self, val):
        return self._link_between(DNode(val), self.tail.prev, self.tail)

    def remove(self, node):
        """Unlink a real node in O(1). Returns its value."""
        node.prev.next = node.next
        node.next.prev = node.prev
        node.prev = node.next = None     # drop stale links
        self.size -= 1
        return node.val

    def pop_back(self):
        if self.size == 0:
            raise IndexError("pop from empty list")
        return self.remove(self.tail.prev)

    def move_to_front(self, node):
        self.remove(node)
        self._link_between(node, self.head, self.head.next)

    def __iter__(self):
        cur = self.head.next
        while cur is not self.tail:
            yield cur.val
            cur = cur.next

d = DoublyLinkedList()
a = d.push_back("a")
b = d.push_back("b")
c = d.push_back("c")
d.move_to_front(c)
print(list(d))                  # ['c', 'a', 'b']
d.remove(a)
print(list(d), d.pop_back())    # ['c', 'b'] b
print(list(d), d.size)          # ['c'] 1`,
      walkthrough: [
        { lines: [9, 15], text: 'Two sentinels linked to each other make the empty list. Real nodes always live strictly between them, so every real node has a real `prev` and a real `next`. Sentinels hold no value and are never removed.' },
        { lines: [17, 23], text: 'The only insertion routine. The new node is linked first (it references both neighbours), then the neighbours are redirected to it. No `if` for an empty list or for the ends: the sentinels make every position look like the middle.' },
        { lines: [25, 29], text: '`push_front` inserts between the head sentinel and the first real node; `push_back` between the last real node and the tail sentinel. Both return the node, so the caller can hold it and remove it later in $O(1)$.' },
        { lines: [31, 37], text: 'Removal is two assignments: each neighbour skips over the node. Clearing the node\'s own links is not needed for correctness, but it makes accidental use of a removed node fail fast instead of quietly walking into the list.' },
        { lines: [39, 46], text: '`pop_back` removes the node before the tail sentinel: $O(1)$, which a singly linked list cannot do. `move_to_front` is remove plus insert, the core of an LRU cache.' },
        { lines: [48, 52], text: 'Iteration stops at the tail **sentinel**, not at `None`. Using `is` matters here: compare node identity, not values.' },
      ],
      tests: [
        { input: '(lambda d: (d.push_back(1), d.push_back(2), d.push_front(0), list(d))[-1])(DoublyLinkedList())', expected: '[0, 1, 2]' },
        { input: '(lambda d: (lambda m: (d.push_back(3), d.remove(m), list(d), d.size)[2:])(d.push_back(2)))((lambda d: (d.push_back(1), d)[-1])(DoublyLinkedList()))', expected: '([1, 3], 2)' },
        { input: '(lambda d: (d.push_back("x"), d.pop_back(), list(d), d.size)[1:])(DoublyLinkedList())', expected: "('x', [], 0)" },
        { input: '(lambda d: (lambda z: (d.move_to_front(z), list(d))[-1])((d.push_back(1), d.push_back(2), d.push_back(3))[-1]))(DoublyLinkedList())', expected: '[3, 1, 2]' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'Access position $i$', best: '$O(1)$ ($i = 0$)', worst: '$O(n)$', average: '$Θ(n)$', space: '$O(1)$', why: 'Walk $i$ links from the head; for a uniformly random $i$, $n/2$ on average.' },
      { operation: 'Search by value', best: '$O(1)$', worst: '$O(n)$', space: '$O(1)$', why: 'Scan from the head. Sorting does not help: binary search needs $O(1)$ access to the middle.' },
      { operation: 'Insert or delete at the head', worst: '$O(1)$', space: '$O(1)$', why: 'Redirect `head`; nothing else changes.' },
      { operation: 'Append at the tail', worst: '$O(1)$ with a tail reference, $O(n)$ without', space: '$O(1)$', why: 'Link the old tail to the new node. Without `tail`, finding the end is a walk.' },
      { operation: 'Delete the tail', worst: 'singly $O(n)$, doubly $O(1)$', space: '$O(1)$', why: 'The new tail is the predecessor: `tail.prev` in a doubly list, a walk in a singly list.' },
      { operation: 'Insert after a held node', worst: '$O(1)$', space: '$O(1)$', why: 'Two assignments: `new.next = node.next`, then `node.next = new`.' },
      { operation: 'Delete a held node', worst: 'singly $O(n)$, doubly $O(1)$', space: '$O(1)$', why: 'The predecessor\'s link must change; doubly lists store it in `node.prev`.' },
      { operation: 'Reverse (iterative / recursive)', worst: '$O(n)$', space: '$O(1)$ / $O(n)$ stack', why: 'Each node\'s link is flipped once. The recursion is $n$ frames deep.' },
      { operation: 'Merge two sorted lists', worst: '$O(m + n)$', space: '$O(1)$', why: 'Each step attaches one node to the output; nodes are relinked, not copied.' },
      { operation: '$n$-th from the end (gap pointers)', worst: '$O(L)$, one pass', space: '$O(1)$', why: '`lead` walks the whole list of length $L$ once; `trail` follows $n$ behind.' },
      { operation: 'Memory per element', worst: '$Θ(1)$, but large', why: 'Each node is an object with a header plus one (singly) or two (doubly) references: 48 bytes per `__slots__` node in CPython versus 8 bytes per list slot.' },
    ],
    notes: [
      { t: 'p', text: '$n$ is the number of nodes. "Held node" means a reference you already have. All the $O(1)$ claims assume that; the walk to find a position is a separate $O(i)$ cost.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Insert after a node, and the wrong order', level: 'beginner',
      problem: [
        { t: 'p', text: 'The list is `1 → 2 → 3` and `node` refers to the node holding 1. Insert 9 after it. Trace the correct two assignments, then trace the reversed order and say exactly what goes wrong.' },
      ],
      steps: [
        { text: '**Start.** `node` is the first node; `node.next` is the node holding 2.', state: { kind: 'linked-list', values: [1, 2, 3], pointers: { node: 0 } } },
        { text: '**`new = ListNode(9)`; `new.next = node.next`.** The new node now points at 2. The list itself is unchanged; 9 is not yet reachable from the head, but it already holds a reference to the rest.', state: { kind: 'linked-list', values: [9, 2, 3], pointers: { new: 0 } } },
        { text: '**`node.next = new`.** Now `1 → 9 → 2 → 3`. Two assignments, $O(1)$, and nothing was lost because the reference to 2 was copied into `new.next` before `node.next` was overwritten.', state: { kind: 'linked-list', values: [1, 9, 2, 3], pointers: { node: 0, new: 1 } } },
        { text: '**The wrong order.** Start again from `1 → 2 → 3`. `node.next = new` first: `1 → 9`, and the only reference to the node holding 2 is gone. Then `new.next = node.next` reads `node.next`, which is now `new` itself, so `9.next = 9`: a one-node cycle. The list is `1 → 9 → 9 → 9 → …`, and nodes 2 and 3 are unreachable and will be freed.', state: { kind: 'linked-list', values: [1, 9, 9, '…'], pointers: { node: 0 } } },
        { text: '**The rule.** Before overwriting a reference, ask: "is this the only way to reach something I still need?" If yes, save it first. For insertion, the new node grabs the rest of the list before the old node lets go.' },
      ],
      takeaway: 'Pointer surgery is ordering. Link the new node to the rest first, then redirect the old node. Drawing boxes and arrows catches the wrong order immediately.',
    },
    {
      title: 'Removing every match, including the head, with a dummy', level: 'easy',
      problem: [
        { t: 'p', text: 'Trace `remove_all(head, 6)` from listing 2 on `6 → 6 → 1 → 6 → 2`. Show why `prev` must not advance after a deletion, and why the function returns `dummy.next` rather than `head`.' },
      ],
      steps: [
        { text: '**Start.** `dummy → 6 → 6 → 1 → 6 → 2`, `prev = dummy`. The first real node now has a predecessor like every other.', state: { kind: 'linked-list', values: ['dummy', 6, 6, 1, 6, 2], pointers: { prev: 0 } } },
        { text: '**`prev.next.val` is 6:** delete it with `prev.next = prev.next.next`. `prev` stays on the dummy, because its new successor (the second 6) has not been tested. If `prev` advanced here, it would step onto the second 6 and never test it.', state: { kind: 'linked-list', values: ['dummy', 6, 1, 6, 2], pointers: { prev: 0 } } },
        { text: '**6 again:** delete. Now `dummy → 1 → 6 → 2`. **1 is kept:** `prev` advances to it.', state: { kind: 'linked-list', values: ['dummy', 1, 6, 2], pointers: { prev: 1 } } },
        { text: '**6:** delete, `prev` stays on 1. **2 is kept:** `prev` advances to 2. `prev.next` is `None`: stop.', state: { kind: 'linked-list', values: ['dummy', 1, 2], pointers: { prev: 2 } } },
        { text: '**Return `dummy.next`**, the node holding 1. The caller\'s old `head` still refers to the first 6, which has been unlinked: returning `head` would return a removed node. **Invariant:** every node strictly before `prev.next` is kept and differs from 6; each step either deletes the tested node or adds it to that kept prefix. **Cost:** each step deletes a node or advances `prev`, so at most $n$ steps: $O(n)$ time, $O(1)$ space.' },
      ],
      takeaway: 'A dummy node turns "delete the head" into an ordinary deletion. Test the successor, advance only when you keep it, and return `dummy.next`.',
    },
    {
      title: 'Reversing a list, one link at a time', level: 'medium',
      problem: [
        { t: 'p', text: 'Trace the iterative `reverse` on `1 → 2 → 3 → None`, showing `prev`, `cur` and `nxt` after each iteration, and check the invariant at each step.' },
      ],
      steps: [
        { text: '**Start.** `prev = None`, `cur = 1`. Reversed prefix: empty. Untouched suffix: `1 → 2 → 3`.', state: { kind: 'linked-list', values: [1, 2, 3], pointers: { cur: 0 } } },
        { text: '**Iteration 1.** `nxt = 2` (saved). `1.next = None` (flipped). `prev = 1`, `cur = 2`. Reversed prefix `1 → None`; suffix `2 → 3`. The invariant holds: the prefix is the nodes before `cur`, reversed.', state: { kind: 'linked-list', values: [1, 2, 3], pointers: { prev: 0, cur: 1 } } },
        { text: '**Iteration 2.** `nxt = 3`. `2.next = 1`. `prev = 2`, `cur = 3`. Prefix `2 → 1 → None`; suffix `3`.', state: { kind: 'linked-list', values: [2, 1, 3], pointers: { prev: 0, cur: 2 } } },
        { text: '**Iteration 3.** `nxt = None`. `3.next = 2`. `prev = 3`, `cur = None`. Prefix `3 → 2 → 1 → None`; suffix empty. The loop ends and `prev` is returned.', state: { kind: 'linked-list', values: [3, 2, 1], pointers: { prev: 0 } } },
        { text: '**What breaks without `nxt`.** If you write `cur.next = prev` and then `cur = cur.next`, the second line reads the link you just flipped, so `cur` moves *backwards* to `prev`. On the first iteration that is `None`: the loop ends having reversed one node and lost the rest. **Edge cases:** an empty list returns `None` (the loop never runs); a single node returns itself with `next = None`.' },
      ],
      takeaway: 'Reversal is "save, flip, advance". The invariant, a reversed prefix plus an untouched suffix, tells you what each variable means at every moment.',
    },
    {
      title: 'Remove the n-th node from the end in one pass', level: 'hard',
      problem: [
        { t: 'p', text: 'Remove the $n$-th node from the end of a list and return the head. For `1 → 2 → 3 → 4 → 5` and $n = 2$, remove 4. Do it in a single pass, and handle removing the head ($n$ equal to the length).' },
      ],
      steps: [
        { text: '**Two-pass baseline.** Count the length $L$ in one pass; the target is at index $L − n$, so walk to index $L − n − 1$ and delete its successor. $O(L)$ time, correct, but two passes. With a dummy, "index $−1$" is the dummy, which handles $n = L$.' },
        { text: '**One pass: a gap of $n$.** Put `lead` and `trail` on a dummy before the head. Move `lead` forward $n$ times. Now `lead` is $n$ nodes ahead of `trail`. For $n = 2$: `lead` is on 2, `trail` on the dummy.', state: { kind: 'linked-list', values: ['dummy', 1, 2, 3, 4, 5], pointers: { trail: 0, lead: 2 } } },
        { text: '**Move both** until `lead.next` is `None`: `lead` 3, 4, 5 and `trail` 1, 2, 3. `lead` is on the last node; `trail` is on 3, the node **before** the target.', state: { kind: 'linked-list', values: ['dummy', 1, 2, 3, 4, 5], pointers: { trail: 3, lead: 5 } } },
        { text: '**Delete** with `trail.next = trail.next.next`: `1 → 2 → 3 → 5`. Return `dummy.next`.', state: { kind: 'linked-list', values: ['dummy', 1, 2, 3, 5], pointers: { trail: 3 } } },
        { text: '**Why `trail` lands right.** The gap is $n$ links and never changes. When `lead` is on the last node (position $L$, counting the dummy as 0), `trail` is at position $L − n$, the predecessor of the node at position $L − n + 1$, which is the $n$-th from the end. **Removing the head:** $n = L = 5$ sends `lead` to 5 immediately; the loop does not run; `trail` is the dummy, and `dummy.next = 2`. Without the dummy this case needs special code.' },
      ],
      takeaway: 'To measure from the end of a singly linked list, lay down a gap at the start and move both ends together. Start both on a dummy so that the head can be removed like any node.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Overwriting a link before saving it', blocks: [
      { t: 'p', text: '`node.next = new` before `new.next = node.next` loses the rest of the list and creates a self-loop. `cur.next = prev` before saving `cur.next` loses the way forward during reversal. Save first, then overwrite.' },
    ] },
    { kind: 'mistake', title: 'Dereferencing `None`', blocks: [
      { t: 'p', text: '`cur.next.val` crashes when `cur.next` is `None`; `fast.next.next` crashes when `fast` is `None`. Before each `.next`, ask which reference could be `None` here, and test it first: `while cur is not None and cur.next is not None`. `and` stops at the first false operand, so the second test is only evaluated when the first passed.' },
    ] },
    { kind: 'mistake', title: 'Forgetting to update `head`, `tail` or `size`', blocks: [
      { t: 'p', text: 'Deleting the first node must move `head`; deleting the only node must clear `tail`; every insert and delete must change `size`. A stale `tail` is the classic one: the next append attaches to a node that is no longer in the list, and the new value silently disappears.' },
    ] },
    { kind: 'mistake', title: 'Advancing after a deletion', blocks: [
      { t: 'p', text: 'In delete-by-value loops, after `prev.next = prev.next.next` the new `prev.next` has not been tested. Advancing anyway skips it, so two adjacent matches leave the second one in the list.' },
    ] },
    { kind: 'misconception', title: '"Linked lists are faster than arrays for insertion"', blocks: [
      { t: 'p', text: 'Only at the head, at the tail with a tail pointer, or after a node you already hold. Inserting at position $i$ starts with an $O(i)$ walk. And on real hardware, scattered nodes are slow even where the Big-O is equal (Advanced section).' },
    ] },
    { kind: 'edge-case', title: 'Empty, one node, two nodes, and the head itself', blocks: [
      { t: 'p', text: 'Test every list function on `None`, a single node, two nodes, and a case where the head is the node to change (deleted, moved or reversed). Most bugs appear in exactly these cases. A dummy node removes many of them.' },
    ] },
    { kind: 'edge-case', title: 'Recursion depth', blocks: [
      { t: 'p', text: 'Recursive list functions use one stack frame per node. Python stops at about 1,000 frames by default, so `reverse_rec` on a 5,000-node list raises `RecursionError`. Mention it, and write the iterative version when lists can be long.' },
    ] },
    { kind: 'mistake', title: 'Creating a cycle by accident', blocks: [
      { t: 'p', text: 'A forgotten `node.next = None` (for example on the node that becomes the new tail after reversing or splitting) leaves an old link in place, which can point back into the list. Any traversal then runs forever. After surgery, make sure the last node\'s `next` is `None`.' },
    ] },
    { kind: 'interview-pitfall', title: 'Coding before drawing', blocks: [
      { t: 'p', text: 'Interviewers expect you to draw the nodes and arrows, then write the assignments in order, then trace a small case aloud (including the empty list). Candidates who code pointer surgery straight from memory make ordering errors they cannot debug without a drawing.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'linked-list', note: 'Reverse, merge, split, reorder and delete in place by relinking nodes. The tools: save-before-overwrite, a dummy head, and a tail pointer for building output.' },
    { pattern: 'fast-slow', note: 'Two pointers moving at different speeds find the middle of a list (used by the mastery challenge) and detect cycles. [Fast and Slow Pointers](#fast-slow-pointers) covers it fully.' },
    { pattern: 'two-pointers', note: 'The gap technique (lead $n$ ahead of trail) measures from the end of a list in one pass.' },
    { pattern: 'k-way-merge', note: 'Merging two sorted lists generalizes to merging $k$ with a heap ([Heap Patterns](#heap-patterns)).' },
    { pattern: 'design', note: 'A hash map from keys to doubly linked nodes gives $O(1)$ get, put and eviction: the LRU cache ([Designing Data Structures](#data-structure-design)).' },
  ],

  // K — problems
  problems: [
    {
      id: 'linked-lists/binary-to-int', title: 'Binary number in a linked list', level: 'beginner', patterns: ['linked-list'],
      statement: [
        { t: 'p', text: 'Each node of a non-empty list holds a 0 or a 1, and the list read from head to tail is a binary number, most significant bit first. Return its value as an integer.' },
        { t: 'p', text: 'The code defines `ListNode` and two test helpers: `build([1, 0, 1])` makes the list `1 → 0 → 1`, and `to_list(head)` turns a list back into a Python list.' },
      ],
      examples: [
        { input: 'head = 1 → 0 → 1', output: '5' },
        { input: 'head = 0', output: '0' },
        { input: 'head = 1 → 1 → 0 → 0', output: '12' },
      ],
      constraints: ['$1 ≤ n ≤ 30$', 'each value is 0 or 1'],
      hints: [
        'You meet the most significant bit first, before you know how many bits there are. How does a number change when you append a digit on the right?',
        'In decimal, appending digit $d$ to $x$ gives $10x + d$. In binary?',
        'Start at 0; for each node, `value = 2 * value + node.val`.',
      ],
      bruteForce: {
        idea: 'Collect the bits into a string and let int(s, 2) convert it.',
        code: `class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

def build(vals):
    dummy = tail = ListNode()
    for v in vals:
        tail.next = ListNode(v)
        tail = tail.next
    return dummy.next

def binary_to_int(head):
    bits = []
    while head is not None:
        bits.append(str(head.val))
        head = head.next
    return int("".join(bits), 2)`,
        time: '$O(n)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Horner\'s rule: value = 2 × value + bit, one node at a time.',
        code: `class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

def build(vals):
    dummy = tail = ListNode()
    for v in vals:
        tail.next = ListNode(v)
        tail = tail.next
    return dummy.next

def binary_to_int(head):
    value = 0
    cur = head
    while cur is not None:
        value = 2 * value + cur.val
        cur = cur.next
    return value`,
        time: '$O(n)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Invariant:** after reading the first $k$ nodes, `value` is the number written by those $k$ bits. Initially $k = 0$ and the value is 0. Appending a bit $b$ on the right of a binary number $x$ shifts every existing bit one place left (multiplying by 2) and adds $b$: $2x + b$. So the update keeps the invariant, and after the last node `value` is the whole number. ∎ One pass, $O(1)$ extra space; the string version stores all $n$ bits.' },
      ],
      tests: [
        { input: 'binary_to_int(build([1, 0, 1]))', expected: '5' },
        { input: 'binary_to_int(build([0]))', expected: '0' },
        { input: 'binary_to_int(build([1, 1, 0, 0]))', expected: '12' },
        { input: 'binary_to_int(build([1] * 30))', expected: '1073741823' },
      ],
    },
    {
      id: 'linked-lists/merge-two-sorted', title: 'Merge two sorted lists', level: 'easy', patterns: ['linked-list', 'two-pointers'],
      statement: [
        { t: 'p', text: 'Merge two sorted linked lists into one sorted list by **relinking** their nodes, and return its head. Do not create new nodes for the values.' },
      ],
      examples: [
        { input: 'a = 1 → 2 → 4, b = 1 → 3 → 4', output: '1 → 1 → 2 → 3 → 4 → 4' },
        { input: 'a = None, b = None', output: 'None' },
        { input: 'a = None, b = 0', output: '0' },
      ],
      constraints: ['$0 ≤ m, n ≤ 50$', 'both lists are sorted in non-decreasing order'],
      hints: [
        'Which node comes first in the output? It must be the head of `a` or the head of `b`.',
        'The first node is a special case: there is no output list yet to attach it to. How can you avoid that case?',
        'Start the output at a dummy node with a `tail` pointer; attach the smaller front node each time, then attach the leftover list in one step.',
      ],
      bruteForce: {
        idea: 'Collect every value, sort, and build a new list. Correct, but it creates new nodes and sorts what was already sorted.',
        code: `class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

def build(vals):
    dummy = tail = ListNode()
    for v in vals:
        tail.next = ListNode(v)
        tail = tail.next
    return dummy.next

def to_list(head):
    out = []
    while head is not None:
        out.append(head.val)
        head = head.next
    return out

def merge_two(a, b):
    return build(sorted(to_list(a) + to_list(b)))`,
        time: '$O((m + n) log(m + n))$', space: '$O(m + n)$',
      },
      optimized: {
        idea: 'Dummy head and a tail pointer; repeatedly attach the smaller front node.',
        code: `class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

def build(vals):
    dummy = tail = ListNode()
    for v in vals:
        tail.next = ListNode(v)
        tail = tail.next
    return dummy.next

def to_list(head):
    out = []
    while head is not None:
        out.append(head.val)
        head = head.next
    return out

def merge_two(a, b):
    dummy = ListNode()
    tail = dummy
    while a is not None and b is not None:
        if a.val <= b.val:
            tail.next = a
            a = a.next
        else:
            tail.next = b
            b = b.next
        tail = tail.next
    tail.next = a if a is not None else b
    return dummy.next`,
        time: '$O(m + n)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Invariant:** the output `dummy.next … tail` holds, in sorted order, every node already removed from the fronts of `a` and `b`, and each of those is $≤$ every node still in `a` and `b`. Each step takes the smaller of the two fronts; since both lists are sorted, that front is the smallest remaining node overall, so appending it keeps the output sorted and the invariant true. When one list is empty, the other is sorted and all its nodes are $≥$ the output\'s, so attaching it whole finishes the merge. ∎' },
        { t: 'p', text: 'Each iteration attaches one node: at most $m + n$ iterations, no new nodes, $O(1)$ extra space. Taking from `a` on ties makes the merge stable.' },
      ],
      tests: [
        { input: 'to_list(merge_two(build([1, 2, 4]), build([1, 3, 4])))', expected: '[1, 1, 2, 3, 4, 4]' },
        { input: 'to_list(merge_two(None, None))', expected: '[]' },
        { input: 'to_list(merge_two(None, build([0])))', expected: '[0]' },
        { input: 'to_list(merge_two(build([5]), build([1, 2, 3])))', expected: '[1, 2, 3, 5]' },
      ],
    },
    {
      id: 'linked-lists/add-two-numbers', title: 'Add two numbers stored as lists', level: 'medium', patterns: ['linked-list'],
      statement: [
        { t: 'p', text: 'Two non-negative integers are stored as linked lists of digits in **reverse** order: the head is the ones digit. `342` is `2 → 4 → 3`. Return their sum as a list in the same format.' },
      ],
      examples: [
        { input: 'a = 2 → 4 → 3, b = 5 → 6 → 4', output: '7 → 0 → 8', explanation: '342 + 465 = 807.' },
        { input: 'a = 0, b = 0', output: '0' },
        { input: 'a = 9 → 9 → 9, b = 1', output: '0 → 0 → 0 → 1', explanation: '999 + 1 = 1000: the final carry adds a node.' },
      ],
      constraints: ['each list has $1$ to $100$ nodes', 'digits 0–9; no leading zeros except the number 0 itself'],
      hints: [
        'Why is reverse order convenient? Think about how you add numbers on paper.',
        'Add digit by digit from the ones place, keeping a carry of 0 or 1.',
        'Continue while either list has digits **or** the carry is 1; treat a missing digit as 0. Build the output with a dummy and a tail.',
      ],
      bruteForce: {
        idea: 'Convert both lists to Python ints, add, convert back. Works in Python only because its integers have no size limit; a 100-digit number overflows a 64-bit integer in most languages.',
        code: `class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

def build(vals):
    dummy = tail = ListNode()
    for v in vals:
        tail.next = ListNode(v)
        tail = tail.next
    return dummy.next

def to_list(head):
    out = []
    while head is not None:
        out.append(head.val)
        head = head.next
    return out

def add_two(a, b):
    def to_int(head):
        digits = to_list(head)
        return int("".join(str(d) for d in reversed(digits)))
    total = to_int(a) + to_int(b)
    return build([int(d) for d in reversed(str(total))])`,
        time: '$O(n²)$ in the worst case for the conversions of $n$-digit numbers, $O(n)$ for small ones', space: '$O(n)$',
      },
      optimized: {
        idea: 'Schoolbook addition: walk both lists together with a carry, one output node per digit.',
        code: `class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

def build(vals):
    dummy = tail = ListNode()
    for v in vals:
        tail.next = ListNode(v)
        tail = tail.next
    return dummy.next

def to_list(head):
    out = []
    while head is not None:
        out.append(head.val)
        head = head.next
    return out

def add_two(a, b):
    dummy = ListNode()
    tail = dummy
    carry = 0
    while a is not None or b is not None or carry:
        total = carry
        if a is not None:
            total += a.val
            a = a.next
        if b is not None:
            total += b.val
            b = b.next
        carry, digit = divmod(total, 10)
        tail.next = ListNode(digit)
        tail = tail.next
    return dummy.next`,
        time: '$O(max(m, n))$', space: '$O(max(m, n))$ for the output',
      },
      whyItWorks: [
        { t: 'p', text: 'This is the paper algorithm. **Invariant:** after processing $k$ digit positions, the output holds the lowest $k$ digits of the sum and `carry` is the amount (0 or 1) carried into position $k$. At position $k$ the column sum is at most $9 + 9 + 1 = 19$, so `divmod(total, 10)` gives a digit 0–9 and a carry 0 or 1. The loop continues while any input digits or a carry remain, so the final carry becomes a last node (999 + 1). ∎' },
        { t: 'p', text: 'Each position costs $O(1)$; there are $max(m, n)$ or $max(m, n) + 1$ of them. The brute force relies on Python\'s arbitrary-size integers; converting a long decimal string to an int is itself more than linear in CPython, and in a fixed-width language it simply overflows.' },
      ],
      tests: [
        { input: 'to_list(add_two(build([2, 4, 3]), build([5, 6, 4])))', expected: '[7, 0, 8]' },
        { input: 'to_list(add_two(build([0]), build([0])))', expected: '[0]' },
        { input: 'to_list(add_two(build([9, 9, 9]), build([1])))', expected: '[0, 0, 0, 1]' },
        { input: 'to_list(add_two(build([5]), build([5])))', expected: '[0, 1]' },
      ],
    },
    {
      id: 'linked-lists/reverse-k-group', title: 'Reverse nodes in groups of k', level: 'hard', patterns: ['linked-list'],
      statement: [
        { t: 'p', text: 'Reverse the nodes of the list `k` at a time and return the new head. If the number of remaining nodes at the end is less than `k`, leave them as they are. Change links only, not values, and use $O(1)$ extra space.' },
      ],
      examples: [
        { input: 'head = 1 → 2 → 3 → 4 → 5, k = 2', output: '2 → 1 → 4 → 3 → 5' },
        { input: 'head = 1 → 2 → 3 → 4 → 5, k = 3', output: '3 → 2 → 1 → 4 → 5' },
        { input: 'head = 1 → 2, k = 1', output: '1 → 2' },
      ],
      constraints: ['$1 ≤ k ≤ n ≤ 5000$'],
      hints: [
        'Solve one group first: given the node before a group and the group\'s $k$-th node, reverse just those $k$ nodes and reconnect both ends.',
        'Before reversing a group, check that it has $k$ nodes. If not, stop.',
        'Keep `group_prev`, the node before the current group (start at a dummy). After reversing, the group\'s old first node is its new last node, and it becomes the next `group_prev`.',
      ],
      bruteForce: {
        idea: 'Copy the values into a Python list, reverse each full chunk of k, and write the values back. O(n) extra space, and it changes values rather than links.',
        code: `class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

def build(vals):
    dummy = tail = ListNode()
    for v in vals:
        tail.next = ListNode(v)
        tail = tail.next
    return dummy.next

def to_list(head):
    out = []
    while head is not None:
        out.append(head.val)
        head = head.next
    return out

def reverse_k_group(head, k):
    vals = to_list(head)
    for start in range(0, len(vals) - k + 1, k):
        vals[start:start + k] = vals[start:start + k][::-1]
    cur = head
    for v in vals:
        cur.val = v
        cur = cur.next
    return head`,
        time: '$O(n)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'For each full group: find its k-th node, reverse the group in place with its successor as the initial prev, then splice it in after group_prev.',
        code: `class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

def build(vals):
    dummy = tail = ListNode()
    for v in vals:
        tail.next = ListNode(v)
        tail = tail.next
    return dummy.next

def to_list(head):
    out = []
    while head is not None:
        out.append(head.val)
        head = head.next
    return out

def reverse_k_group(head, k):
    dummy = ListNode(0, head)
    group_prev = dummy
    while True:
        kth = group_prev                 # find the k-th node of this group
        for _ in range(k):
            kth = kth.next
            if kth is None:
                return dummy.next        # fewer than k left: done
        group_next = kth.next
        first = group_prev.next          # becomes the group's last node
        prev, cur = group_next, first    # reversed nodes point onward to group_next
        while cur is not group_next:
            nxt = cur.next
            cur.next = prev
            prev = cur
            cur = nxt
        group_prev.next = kth            # the old k-th node now leads the group
        group_prev = first`,
        time: '$O(n)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: '**One group.** The group is `first … kth`, preceded by `group_prev` and followed by `group_next`. Reversal starts with `prev = group_next` instead of `None`, so after flipping, `first.next` is `group_next`: the reversed group is already connected to the rest. The loop stops when `cur` reaches `group_next`. Then `group_prev.next = kth` connects the front. The group now reads `kth … first`, between the same neighbours.' },
        { t: 'p', text: '**Invariant across groups:** `dummy … group_prev` is the final answer for every full group processed so far, and `group_prev.next` is the first unprocessed node. Each full group is reversed and spliced, and `group_prev` moves to `first`, its new last node. When fewer than $k$ nodes remain, the search for `kth` hits `None` and returns them untouched. ∎' },
        { t: 'p', text: '**Cost.** Each node is visited twice: once while searching for `kth` and once while being reversed. $O(n)$ time, a constant number of references: $O(1)$ extra space.' },
      ],
      tests: [
        { input: 'to_list(reverse_k_group(build([1, 2, 3, 4, 5]), 2))', expected: '[2, 1, 4, 3, 5]' },
        { input: 'to_list(reverse_k_group(build([1, 2, 3, 4, 5]), 3))', expected: '[3, 2, 1, 4, 5]' },
        { input: 'to_list(reverse_k_group(build([1, 2]), 1))', expected: '[1, 2]' },
        { input: 'to_list(reverse_k_group(build([1, 2, 3, 4]), 4))', expected: '[4, 3, 2, 1]' },
        { input: 'to_list(reverse_k_group(build([1, 2, 3, 4, 5, 6]), 3))', expected: '[3, 2, 1, 6, 5, 4]' },
      ],
    },
    {
      id: 'linked-lists/copy-random-list', title: 'Copy a list with random pointers', level: 'interview', patterns: ['linked-list', 'hash-counting'],
      statement: [
        { t: 'p', text: 'Each node has `val`, `next`, and `random`, which points to any node in the list or is `None`. Return a **deep copy**: new nodes only, with the same values, whose `next` and `random` links have the same shape as the original\'s. No pointer in the copy may refer to an original node.' },
        { t: 'p', text: 'Test helpers: `build_random(pairs)` builds a list from `[value, random_index]` pairs, and `describe(head)` turns a list back into such pairs. `nodes(head)` lists the node objects.' },
      ],
      examples: [
        { input: 'pairs = [[7, None], [13, 0], [11, 4], [10, 2], [1, 0]]', output: 'a new list described by the same pairs' },
        { input: 'pairs = [[1, 1], [2, 1]]', output: '[[1, 1], [2, 1]]', explanation: 'Node 1\'s random is node 2; node 2\'s random is itself.' },
        { input: 'pairs = []', output: '[]' },
      ],
      constraints: ['$0 ≤ n ≤ 1000$'],
      hints: [
        'Copying `next` links is easy. The difficulty is `random`: when you copy a node, the node its `random` points to may not have been copied yet.',
        'Do it in two passes. What would you need to look up in the second pass?',
        'First pass: create a copy of every node and store `original → copy` in a dict. Second pass: set `copy.next = map[orig.next]` and `copy.random = map[orig.random]`.',
      ],
      bruteForce: {
        idea: 'Copy values and next links, then for each original node find its random target\'s position by walking from the head, and walk the copy to the same position.',
        code: `class Node:
    def __init__(self, val, next=None, random=None):
        self.val = val
        self.next = next
        self.random = random

def nodes(head):
    out = []
    while head is not None:
        out.append(head)
        head = head.next
    return out

def build_random(pairs):
    made = [Node(v) for v, _ in pairs]
    for i, (_, r) in enumerate(pairs):
        if i + 1 < len(made):
            made[i].next = made[i + 1]
        made[i].random = made[r] if r is not None else None
    return made[0] if made else None

def describe(head):
    ns = nodes(head)
    return [[n.val, None if n.random is None else next(i for i, m in enumerate(ns) if m is n.random)] for n in ns]

def copy_random_list(head):
    dummy = tail = Node(0)
    cur = head
    while cur is not None:                   # copy values and next links
        tail.next = Node(cur.val)
        tail = tail.next
        cur = cur.next
    orig, copy = head, dummy.next
    while orig is not None:
        if orig.random is not None:
            pos, p = 0, head                 # position of the random target: O(n)
            while p is not orig.random:
                p = p.next
                pos += 1
            q = dummy.next                   # same position in the copy: O(n)
            for _ in range(pos):
                q = q.next
            copy.random = q
        orig, copy = orig.next, copy.next
    return dummy.next`,
        time: '$O(n²)$', space: '$O(n)$ for the copy',
      },
      optimized: {
        idea: 'Two passes with a dict from original node to its copy.',
        code: `class Node:
    def __init__(self, val, next=None, random=None):
        self.val = val
        self.next = next
        self.random = random

def nodes(head):
    out = []
    while head is not None:
        out.append(head)
        head = head.next
    return out

def build_random(pairs):
    made = [Node(v) for v, _ in pairs]
    for i, (_, r) in enumerate(pairs):
        if i + 1 < len(made):
            made[i].next = made[i + 1]
        made[i].random = made[r] if r is not None else None
    return made[0] if made else None

def describe(head):
    ns = nodes(head)
    return [[n.val, None if n.random is None else next(i for i, m in enumerate(ns) if m is n.random)] for n in ns]

def copy_random_list(head):
    copy_of = {None: None}                  # so that copy_of[None] is None
    cur = head
    while cur is not None:                  # pass 1: one copy per node
        copy_of[cur] = Node(cur.val)
        cur = cur.next
    cur = head
    while cur is not None:                  # pass 2: wire the copies
        copy_of[cur].next = copy_of[cur.next]
        copy_of[cur].random = copy_of[cur.random]
        cur = cur.next
    return copy_of[head]`,
        time: '$O(n)$', space: '$O(n)$ for the dict (plus the copy)',
      },
      whyItWorks: [
        { t: 'p', text: '**Correctness.** After pass 1, every original node $u$ has exactly one copy `copy_of[u]`, and the dict maps `None` to `None`. Pass 2 sets `copy_of[u].next = copy_of[u.next]` and the same for `random`, so for every link $u → v$ in the original there is a link `copy_of[u] → copy_of[v]` in the copy, and nothing else. The copy therefore has the same shape, and since every target is taken from `copy_of`, no copy refers to an original node. ∎ Nodes are hashable by identity (the default for objects without `__eq__`), so two nodes with equal values are still separate keys.' },
        { t: 'p', text: '**Cost.** Two passes, each with $O(1)$ average dict operations per node: $O(n)$ time, $O(n)$ extra space for the dict. The brute force spends $O(n)$ per random pointer to find positions.' },
        { t: 'p', text: '**Follow-up: $O(1)$ extra space.** Weave each copy directly after its original (`A → A\' → B → B\' …`); then `orig.next.random = orig.random.next` sets every random link, because the copy of any node is that node\'s `next`. Finally unweave the two lists. Same $O(n)$ time; the only extra memory is the copy itself.' },
        { t: 'code', code: `def copy_random_list_woven(head):
    cur = head
    while cur is not None:                       # A -> A' -> B -> B' ...
        cur.next = Node(cur.val, cur.next)
        cur = cur.next.next
    cur = head
    while cur is not None:                       # copy's random = original's random's copy
        if cur.random is not None:
            cur.next.random = cur.random.next
        cur = cur.next.next
    dummy = tail = Node(0)
    cur = head
    while cur is not None:                       # unweave, restoring the original
        tail.next = cur.next
        tail = tail.next
        cur.next = cur.next.next
        cur = cur.next
    return dummy.next` },
      ],
      tests: [
        { input: 'describe(copy_random_list(build_random([[7, None], [13, 0], [11, 4], [10, 2], [1, 0]])))', expected: '[[7, None], [13, 0], [11, 4], [10, 2], [1, 0]]' },
        { input: 'describe(copy_random_list(build_random([[1, 1], [2, 1]])))', expected: '[[1, 1], [2, 1]]' },
        { input: 'describe(copy_random_list(build_random([])))', expected: '[]' },
        { input: '(lambda h: not ({id(x) for x in nodes(copy_random_list(h))} & {id(x) for x in nodes(h)}))(build_random([[3, 2], [3, 0], [3, None]]))', expected: 'True' },
        { input: '(lambda h: (copy_random_list(h), describe(h))[1])(build_random([[5, 1], [6, 0]]))', expected: '[[5, 1], [6, 0]]' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'mcq', id: 'kc-tail-delete', prompt: [{ t: 'p', text: 'A singly linked list keeps both `head` and `tail` references. Why is deleting the last node still $O(n)$?' }], options: [
        { text: 'The new tail is the node *before* the old tail, and only a walk from the head can find it.', correct: true, why: 'The predecessor\'s `next` must become `None` and `tail` must move to it; a singly list has no `prev` link.' },
        { text: 'The deleted node must be freed by walking the list.', correct: false, why: 'Python frees an unreachable node automatically; no walk is needed for that.' },
        { text: 'It is $O(1)$ because we have a tail reference.', correct: false, why: 'The tail reference reaches the last node, not its predecessor, which is the node that must change.' },
        { text: 'All the other nodes shift left.', correct: false, why: 'Linked lists never shift; the cost is finding the predecessor.' },
      ] },
      { type: 'short', id: 'kc-insert-order', prompt: [{ t: 'p', text: 'To insert `new` after `node`, which assignment must come first: `node.next = new` or `new.next = node.next`?' }], accept: ['new.next = node.next', 'new.next=node.next', 'the second', 'new.next'],
        why: '`new.next = node.next` saves the reference to the rest of the list into the new node. Doing `node.next = new` first would lose it.' },
      { type: 'truefalse', id: 'kc-dummy', prompt: [{ t: 'p', text: 'With a dummy node placed before the head, deleting the first real node uses exactly the same code as deleting any other node.' }], answer: true,
        why: 'Every real node now has a predecessor, so `prev.next = prev.next.next` works everywhere; return `dummy.next` as the new head.' },
    ],
    mcqs: [
      { type: 'complexity', id: 'cx-get-loop', prompt: [{ t: 'p', text: 'What is the total cost of this loop over a linked list of $n$ nodes, where `get(i)` walks from the head?' }], code: `for i in range(lst.size):
    print(lst.get(i))`, options: [
        { text: '$Θ(n²)$', correct: true, why: '`get(i)` costs $i + 1$ steps, so the total is $1 + 2 + … + n = n(n + 1)/2$. Iterate with a cursor (`for x in lst`) for $Θ(n)$.' },
        { text: '$Θ(n)$', correct: false, why: 'Each `get` starts again from the head; the walks are not shared.' },
        { text: '$Θ(n log n)$', correct: false, why: 'Nothing halves; the $i$-th call costs $Θ(i)$.' },
        { text: '$Θ(1)$ per call', correct: false, why: 'That is true for arrays, not for linked lists.' },
      ] },
      { type: 'trace', id: 'trace-reverse-bug', prompt: [{ t: 'p', text: 'This reversal forgot to save `cur.next`. What does it print?' }], code: `class N:
    def __init__(self, v, n=None):
        self.val, self.next = v, n

def bad_reverse(head):
    prev, cur = None, head
    while cur is not None:
        cur.next = prev
        prev = cur
        cur = cur.next
    return prev

h = bad_reverse(N(1, N(2, N(3))))
out = []
while h:
    out.append(h.val)
    h = h.next
print(out)`, answer: '[1]',
        why: 'On the first iteration `1.next` becomes `None`, then `cur = cur.next` reads that new `None`, and the loop ends. Nodes 2 and 3 are lost; the result is the single node 1.' },
      { type: 'mcq', id: 'mcq-doubly-why', prompt: [{ t: 'p', text: 'An LRU cache must find an entry by key and move it to the front in $O(1)$. Why does it use a *doubly* linked list?' }], options: [
        { text: 'Unlinking a node you hold needs its predecessor; a doubly linked node stores it in `prev`.', correct: true, why: 'The hash map gives the node in $O(1)$; `node.prev.next = node.next` and `node.next.prev = node.prev` unlink it in $O(1)$.' },
        { text: 'Doubly linked lists can be binary searched.', correct: false, why: 'Neither kind supports $O(1)$ access to the middle, so neither can be binary searched efficiently.' },
        { text: 'They use less memory.', correct: false, why: 'They use more: one extra reference per node.' },
        { text: 'A singly linked list cannot be stored in a dict.', correct: false, why: 'Nodes of either kind can be dict values; the issue is the cost of unlinking.' },
      ] },
      { type: 'mcq', id: 'mcq-gap', prompt: [{ t: 'p', text: 'To find the 3rd node from the end in one pass, `lead` starts 3 nodes ahead of `trail` and both move until `lead` is `None`. Where is `trail`?' }], options: [
        { text: 'On the 3rd node from the end.', correct: true, why: 'When `lead` is one step past the last node, a gap of 3 puts `trail` on the node 3 from the end. To *delete* it, stop one earlier (when `lead.next` is `None`, starting from a dummy) so that `trail` is its predecessor.' },
        { text: 'On the 4th node from the end.', correct: false, why: 'That is where it is when the loop stops at `lead.next is None` with both starting on the head; here `lead` runs on to `None`.' },
        { text: 'On the 2nd node from the end.', correct: false, why: 'The gap is 3 links, not 2.' },
        { text: 'It depends on the length of the list.', correct: false, why: 'The gap is fixed, so the position from the end is fixed regardless of length.' },
      ] },
      { type: 'complexity', id: 'cx-recursive-reverse-space', prompt: [{ t: 'p', text: 'What extra space does the recursive `reverse_rec` use on a list of $n$ nodes?' }], options: [
        { text: '$O(n)$: one stack frame per node', correct: true, why: 'The recursion goes $n$ calls deep before the first one returns. In Python it raises `RecursionError` beyond about 1,000 nodes by default.' },
        { text: '$O(1)$: it only changes links', correct: false, why: 'The links are changed in place, but each pending call keeps a frame on the stack.' },
        { text: '$O(log n)$', correct: false, why: 'Each call handles one node, so the depth is $n$, not halved.' },
        { text: '$O(n²)$', correct: false, why: 'Each frame is $O(1)$; there are $n$ of them.' },
      ] },
      { type: 'mcq', id: 'mcq-sorted-insert-list', prompt: [{ t: 'p', text: 'You insert a value into a **sorted** linked list so it stays sorted. What does it cost?' }], options: [
        { text: '$O(n)$: walking to the position is $O(n)$; the link change is $O(1)$.', correct: true, why: 'The walk dominates. A sorted array costs $O(n)$ too, but there the shift dominates and the search is $O(log n)$.' },
        { text: '$O(log n)$ with binary search', correct: false, why: 'Binary search needs the middle in $O(1)$; in a linked list it is $n/2$ links away.' },
        { text: '$O(1)$, because linked-list insertion is $O(1)$', correct: false, why: 'Only once you hold the predecessor; finding it is the walk.' },
        { text: '$O(n log n)$, because the list is re-sorted', correct: false, why: 'No re-sort is needed; the node is spliced into its place.' },
      ] },
      { type: 'trace', id: 'trace-merge', prompt: [{ t: 'p', text: 'Using `build`, `to_list` and `merge` from listing 2, what does this print?' }], code: `class ListNode:
    def __init__(self, val=0, next=None):
        self.val, self.next = val, next

def build(vals):
    dummy = tail = ListNode()
    for v in vals:
        tail.next = ListNode(v)
        tail = tail.next
    return dummy.next

def merge(a, b):
    dummy = tail = ListNode()
    while a and b:
        if a.val <= b.val:
            tail.next, a = a, a.next
        else:
            tail.next, b = b, b.next
        tail = tail.next
    tail.next = a or b
    return dummy.next

h = merge(build([2, 9]), build([1, 3, 4]))
vals = []
while h:
    vals.append(h.val)
    h = h.next
print(vals)`, answer: '[1, 2, 3, 4, 9]',
        why: 'Take 1 (b), 2 (a), 3 (b), 4 (b); `b` is empty, so the rest of `a` (9) is attached in one step.' },
      { type: 'mcq', id: 'mcq-locality-list', prompt: [{ t: 'p', text: '[Advanced] Walking a million-node linked list took 0.115 s when the nodes were allocated in order and 0.95 s when the same nodes were linked in shuffled order. Why?' }], options: [
        { text: 'Shuffled links jump around memory, so caches and prefetching stop helping and most steps wait for main memory.', correct: true, why: 'Same number of steps; the difference is the memory system, a constant factor that Big-O does not show.' },
        { text: 'The shuffled list has more nodes.', correct: false, why: 'It has exactly the same nodes.' },
        { text: 'Python re-sorts the nodes during traversal.', correct: false, why: 'Traversal only follows `next` links.' },
        { text: 'The shuffled walk is $Θ(n log n)$.', correct: false, why: 'Both walks visit each node once: $Θ(n)$.' },
      ] },
    ],
    conceptual: [
      { id: 'con-list-vs-array', question: 'Compare a linked list and a dynamic array for (a) reading the 500th element, (b) inserting at the front, (c) appending, and (d) deleting an element you have found during a scan. For each, give the cost and the reason. Then say which you would use for a queue in Python, and why.',
        modelAnswer: [{ t: 'p', text: '(a) Array $O(1)$ by the address formula; linked list $O(i)$, walking 500 links. (b) Array $O(n)$, every element shifts right; linked list $O(1)$, the new node points at the old head. (c) Array $O(1)$ amortized (occasional resize); linked list $O(1)$ with a tail reference, $O(n)$ without. (d) Array $O(n)$, the elements after it shift left; singly linked list $O(1)$ if the scan kept the predecessor (`prev.next = cur.next`), and doubly linked $O(1)$ from the node alone. For a queue in Python, use `collections.deque`: it gives the linked list\'s $O(1)$ at both ends, but stores elements in blocks, so it avoids a Python object per element and is much faster in practice; a `list` would make `pop(0)` $O(n)$.' }],
        rubric: ['Correct cost and reason for indexing (address formula vs walk).', 'Correct front-insertion costs (shift vs relink).', 'Mentions the tail reference for appends and the predecessor for deletion.', 'Recommends `deque` for a queue with a reason (O(1) both ends, low overhead).'] },
      { id: 'con-sentinel', question: 'What is a dummy (sentinel) node, what problem does it solve, and why does a doubly linked list with two sentinels never need to test for `None` when inserting or removing a real node?',
        modelAnswer: [{ t: 'p', text: 'A dummy node is an extra node with no real value placed before the first real node (and, in a doubly linked list, another after the last). Without it, the first node is special: it has no predecessor, so deleting or inserting at the front changes the `head` variable instead of a `next` field, and building a list needs a special case for the first node. With the dummy, every real node has a predecessor and all positions are handled by the same code; the real head is `dummy.next`. In a doubly linked list with sentinels at both ends, every real node lies strictly between two nodes that exist (real or sentinel), so `node.prev` and `node.next` are never `None`; insertion between `left` and `right` and removal (`node.prev.next = node.next`, `node.next.prev = node.prev`) work identically at the front, the back and the middle, and on a one-element list.' }],
        rubric: ['Defines the dummy as a valueless node before the head.', 'Explains the head special case it removes.', 'Explains that with two sentinels every real node has non-None neighbours.', 'Gives the uniform insert/remove assignments.'] },
    ],
    codingExercises: [
      { id: 'ex-kth-from-end',
        prompt: [{ t: 'p', text: 'Write `kth_from_end(head, k)` returning the **value** of the $k$-th node from the end ($k = 1$ is the last node) in one pass, or `None` if the list has fewer than $k$ nodes. `ListNode`, `build` and `to_list` are defined as in listing 2.' }],
        starterCode: `class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

def build(vals):
    dummy = tail = ListNode()
    for v in vals:
        tail.next = ListNode(v)
        tail = tail.next
    return dummy.next

def kth_from_end(head, k):
    pass`,
        solution: `class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

def build(vals):
    dummy = tail = ListNode()
    for v in vals:
        tail.next = ListNode(v)
        tail = tail.next
    return dummy.next

def kth_from_end(head, k):
    lead = head
    for _ in range(k):
        if lead is None:
            return None             # fewer than k nodes
        lead = lead.next
    trail = head
    while lead is not None:
        lead = lead.next
        trail = trail.next
    return trail.val`,
        tests: [
          { input: 'kth_from_end(build([1, 2, 3, 4, 5]), 2)', expected: '4' },
          { input: 'kth_from_end(build([1, 2, 3]), 3)', expected: '1' },
          { input: 'kth_from_end(build([1, 2]), 3)', expected: 'None' },
          { input: 'kth_from_end(build([7]), 1)', expected: '7' },
        ] },
      { id: 'ex-dedupe-sorted-list',
        prompt: [{ t: 'p', text: 'Write `dedupe(head)` for a **sorted** linked list: delete nodes so that each value appears once, and return the head. Relink nodes; do not build a new list.' }],
        starterCode: `class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

def build(vals):
    dummy = tail = ListNode()
    for v in vals:
        tail.next = ListNode(v)
        tail = tail.next
    return dummy.next

def to_list(head):
    out = []
    while head is not None:
        out.append(head.val)
        head = head.next
    return out

def dedupe(head):
    pass`,
        solution: `class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

def build(vals):
    dummy = tail = ListNode()
    for v in vals:
        tail.next = ListNode(v)
        tail = tail.next
    return dummy.next

def to_list(head):
    out = []
    while head is not None:
        out.append(head.val)
        head = head.next
    return out

def dedupe(head):
    cur = head
    while cur is not None and cur.next is not None:
        if cur.next.val == cur.val:
            cur.next = cur.next.next    # drop the duplicate; test the new next
        else:
            cur = cur.next
    return head`,
        tests: [
          { input: 'to_list(dedupe(build([1, 1, 2, 3, 3])))', expected: '[1, 2, 3]' },
          { input: 'to_list(dedupe(build([])))', expected: '[]' },
          { input: 'to_list(dedupe(build([4, 4, 4])))', expected: '[4]' },
          { input: 'to_list(dedupe(build([1, 2])))', expected: '[1, 2]' },
        ] },
    ],
    masteryChallenge: {
      id: 'linked-lists/reorder-list', title: 'Reorder a list in place', level: 'interview', patterns: ['linked-list', 'fast-slow'],
      statement: [
        { t: 'p', text: 'Given a list $L0 → L1 → … → L(n−1)$, reorder it in place to $L0 → L(n−1) → L1 → L(n−2) → L2 → …$. Change links only, return nothing, and use $O(1)$ extra space.' },
        { t: 'p', text: 'The solution combines three techniques from this chapter. Name them, and prove that the first half is never shorter than the second.' },
      ],
      examples: [
        { input: 'head = 1 → 2 → 3 → 4', output: '1 → 4 → 2 → 3' },
        { input: 'head = 1 → 2 → 3 → 4 → 5', output: '1 → 5 → 2 → 4 → 3' },
        { input: 'head = 1', output: '1' },
      ],
      constraints: ['$1 ≤ n ≤ 5 × 10⁴$'],
      hints: [
        'With an array of the nodes, two indices from both ends would solve it. Why does that use $O(n)$ space?',
        'The output alternates between the first half (in order) and the second half (in reverse order). How could you make the second half run forwards?',
        'Find the middle: move `slow` one step and `fast` two steps at a time; when `fast` cannot move, `slow` is at the end of the first half.',
        'Cut the list after `slow`, reverse the second half, then merge the two halves by alternating nodes.',
      ],
      bruteForce: {
        idea: 'Store the nodes in a Python list and relink them with two indices from both ends.',
        code: `class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

def build(vals):
    dummy = tail = ListNode()
    for v in vals:
        tail.next = ListNode(v)
        tail = tail.next
    return dummy.next

def to_list(head):
    out = []
    while head is not None:
        out.append(head.val)
        head = head.next
    return out

def reorder_list(head):
    nodes = []
    cur = head
    while cur is not None:
        nodes.append(cur)
        cur = cur.next
    lo, hi = 0, len(nodes) - 1
    while lo < hi:
        nodes[lo].next = nodes[hi]
        lo += 1
        if lo == hi:
            break
        nodes[hi].next = nodes[lo]
        hi -= 1
    if nodes:
        nodes[lo].next = None`,
        time: '$O(n)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Find the middle with slow/fast pointers, reverse the second half, then interleave the halves.',
        code: `class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

def build(vals):
    dummy = tail = ListNode()
    for v in vals:
        tail.next = ListNode(v)
        tail = tail.next
    return dummy.next

def to_list(head):
    out = []
    while head is not None:
        out.append(head.val)
        head = head.next
    return out

def reorder_list(head):
    if head is None or head.next is None:
        return
    # 1. find the end of the first half
    slow = fast = head
    while fast.next is not None and fast.next.next is not None:
        slow = slow.next
        fast = fast.next.next
    # 2. cut, and reverse the second half
    second = slow.next
    slow.next = None
    prev = None
    while second is not None:
        nxt = second.next
        second.next = prev
        prev = second
        second = nxt
    # 3. interleave: first, second, first, second, ...
    first, second = head, prev
    while second is not None:
        n1, n2 = first.next, second.next
        first.next = second
        second.next = n1
        first, second = n1, n2`,
        time: '$O(n)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: '**The three techniques:** fast and slow pointers to find the middle, in-place reversal, and a merge that alternates nodes. Each is $O(n)$ time and $O(1)$ space, so the whole is too.' },
        { t: 'p', text: '**The halves.** `fast` moves two steps for each step of `slow`. After $t$ iterations `slow` is on node $t$ and `fast` on node $2t$ (0-based), and the loop stops when node $2t + 2$ does not exist, i.e. $2t + 2 ≥ n$, at the smallest such $t$: $t = ⌈n/2⌉ − 1$. So the first half `head … slow` has $⌈n/2⌉$ nodes and the second has $⌊n/2⌋$: the first is never shorter, and longer by one exactly when $n$ is odd. (For $n = 4$, `slow` stops on node 1, the second node; for $n = 5$, on node 2, the middle.)' },
        { t: 'p', text: '**The interleave.** After reversing, the second half is $L(n−1) → L(n−2) → …$. Each iteration takes one node from each half: `first` keeps its place, `second` is spliced after it, and both advance, with the next nodes saved first (`n1`, `n2`) so that no link is lost. Since the second half is never longer, `second` runs out first or together with `first`; the last node of the first half keeps `next = None` from the cut, or is followed by the last spliced node, whose `next` was set to `n1 = None`. So the result ends correctly in both parities, giving $L0, L(n−1), L1, L(n−2), …$ ∎' },
      ],
      tests: [
        { input: '(lambda h: (reorder_list(h), to_list(h))[1])(build([1, 2, 3, 4]))', expected: '[1, 4, 2, 3]' },
        { input: '(lambda h: (reorder_list(h), to_list(h))[1])(build([1, 2, 3, 4, 5]))', expected: '[1, 5, 2, 4, 3]' },
        { input: '(lambda h: (reorder_list(h), to_list(h))[1])(build([1]))', expected: '[1]' },
        { input: '(lambda h: (reorder_list(h), to_list(h))[1])(build([1, 2]))', expected: '[1, 2]' },
        { input: '(lambda h: (reorder_list(h), to_list(h))[1])(build([1, 2, 3]))', expected: '[1, 3, 2]' },
      ],
    },
  },

  // M — summary sheet
  summary: {
    keyIdeas: [
      'A **linked list** is a chain of nodes, each holding a value and a reference to the next; the list is its **head** (`None` when empty). Nodes can be anywhere in memory.',
      'You reach a node only by following links: position $i$ costs $O(i)$, search $O(n)$, no binary search.',
      '**$O(1)$ operations:** insert or delete at the head; append with a **tail** reference; insert after a held node. Deleting a held node or the tail needs the predecessor: $O(n)$ singly, $O(1)$ doubly.',
      '**Pointer surgery rule:** save any reference you still need before overwriting it. Insert: `new.next = node.next`, then `node.next = new`. Reverse: save, flip, advance.',
      'A **dummy node** before the head makes the head an ordinary node; return `dummy.next`. **Two sentinels** make every doubly linked insert and remove free of `None` checks.',
      '**Techniques:** gap pointers ($n$-th from the end, one pass), merge with a dummy tail, fast/slow pointers for the middle, iterative reversal (recursion costs $O(n)$ stack).',
      'Keep `head`, `tail` and `size` consistent on every change; test empty, one node, two nodes, and changes at the head.',
      'In Python, use `__slots__` for node classes and `collections.deque` for real queues. Arrays usually beat linked lists in practice because of locality; linked lists win where you hold nodes and need $O(1)$ unlink or splice (LRU caches). [Advanced]',
    ],
    complexity: [
      { operation: 'Access $i$ / search', worst: '$O(n)$', why: 'Walk from the head.' },
      { operation: 'Insert/delete at head; append with tail', worst: '$O(1)$', why: 'Redirect one or two references.' },
      { operation: 'Insert after a held node', worst: '$O(1)$', why: 'Two assignments.' },
      { operation: 'Delete held node / tail', worst: 'singly $O(n)$, doubly $O(1)$', why: 'Needs the predecessor.' },
      { operation: 'Reverse, merge, gap pointers', worst: '$O(n)$', space: '$O(1)$', why: 'One pass; relinking, no copies.' },
    ],
    templates: [
      { id: 'tpl-traverse', title: 'Traverse', code: `cur = head
while cur is not None:
    visit(cur.val)
    cur = cur.next` },
      { id: 'tpl-dummy-delete', title: 'Delete with a dummy', code: `dummy = ListNode(0, head)
prev = dummy
while prev.next is not None:
    if should_delete(prev.next):
        prev.next = prev.next.next
    else:
        prev = prev.next
return dummy.next` },
      { id: 'tpl-reverse', title: 'Reverse in place', code: `prev, cur = None, head
while cur is not None:
    nxt = cur.next
    cur.next = prev
    prev, cur = cur, nxt
return prev` },
      { id: 'tpl-build', title: 'Build output with a dummy tail', code: `dummy = tail = ListNode()
for node_or_value in source:
    tail.next = make_or_take(node_or_value)
    tail = tail.next
tail.next = None
return dummy.next` },
      { id: 'tpl-gap', title: 'Gap pointers (n-th from the end)', code: `lead = trail = dummy
for _ in range(n):
    lead = lead.next
while lead.next is not None:
    lead, trail = lead.next, trail.next
# trail is the predecessor of the n-th node from the end` },
    ],
  },

  flashcards: [
    { id: 'fc-node', front: 'What does a singly linked node hold?', back: 'A value and a reference to the next node (`None` at the end).' },
    { id: 'fc-access', front: 'Cost to read position $i$ of a linked list?', back: '$O(i)$: walk $i$ links from the head.' },
    { id: 'fc-o1', front: 'Which singly linked operations are $O(1)$?', back: 'Insert/delete at the head, append with a tail reference, insert after a held node.' },
    { id: 'fc-tail-delete', front: 'Why is deleting the tail $O(n)$ in a singly list?', back: 'The new tail is the predecessor, found only by walking from the head.' },
    { id: 'fc-insert-order', front: 'Insert `new` after `node`: the order?', back: '`new.next = node.next`, then `node.next = new`.' },
    { id: 'fc-reverse', front: 'Iterative reversal in four steps?', back: 'Save `nxt = cur.next`; flip `cur.next = prev`; `prev = cur`; `cur = nxt`. Return `prev`.' },
    { id: 'fc-dummy', front: 'Why use a dummy node?', back: 'The head gets a predecessor, so head changes need no special case; return `dummy.next`.' },
    { id: 'fc-sentinels', front: 'Remove a node from a doubly list with sentinels?', back: '`node.prev.next = node.next`; `node.next.prev = node.prev`. $O(1)$, no `None` checks.' },
    { id: 'fc-gap', front: 'Find the $n$-th node from the end in one pass?', back: 'Move `lead` $n$ ahead, then move both until `lead` reaches the end.' },
    { id: 'fc-merge', front: 'Merge two sorted lists in $O(1)$ space?', back: 'Dummy plus tail; attach the smaller front node; attach the leftover list at the end.' },
    { id: 'fc-rec-depth', front: 'Risk of recursive list functions in Python?', back: '$O(n)$ stack; `RecursionError` beyond about 1,000 nodes.' },
    { id: 'fc-slots', front: 'Why `__slots__` on a node class?', back: 'No per-object dict: 48 vs 88 bytes per node in CPython 3.13.' },
    { id: 'fc-deque', front: 'Linked list for a queue in real Python code?', back: 'Use `collections.deque`: $O(1)$ at both ends, stored in blocks, much faster.' },
  ],
};
