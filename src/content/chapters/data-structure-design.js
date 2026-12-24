// Chapter · Designing Data Structures [Essential]. Data only (schema v1).
// Builds on hash-tables, linked-lists, stacks and heaps.
// Contents: a method for composing structures; LRU cache (hash map + doubly linked list, and
// OrderedDict); LFU cache; min stack; randomized set; first unique value in a stream. Each design
// states its invariants and proves that every operation preserves them.
// Static diagrams only.

const A = (values, highlight, pointers) => ({ kind: 'array', values, ...(highlight ? { highlight } : {}), ...(pointers ? { pointers } : {}) });
const DL = (values) => ({ kind: 'linked-list', values, doubly: true });

export default {
  schemaVersion: 1,
  id: 'data-structure-design',

  // A — objectives
  objectives: [
    'Turn a list of operations with required costs into a combination of structures, each covering what another lacks.',
    'State the **invariants** of a composite structure and prove that every operation preserves them.',
    'Implement an **LRU cache** by hand (hash map and doubly linked list) and with `OrderedDict`.',
    'Implement an **LFU cache** with $O(1)$ operations and explain why its minimum frequency needs no search.',
    'Design a **min stack**, a **randomized set** and a **first-unique** tracker.',
    'Say precisely whether a bound is worst case, amortized or expected, and test a design against a slow reference model.',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'hash-tables': 'You need expected $O(1)$ lookup, insert and delete by key, and what a hash table cannot do: keep an order of recency or give a random element.',
    'linked-lists': 'You need doubly linked lists with sentinels and $O(1)$ removal of a node you already hold a reference to.',
    'stacks': 'You need LIFO order, and the idea of storing a summary next to each entry.',
    'heaps': 'You need $O(log n)$ push and pop of the minimum, and lazy deletion of stale entries.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'A librarian keeps the 100 most recently requested books on a trolley next to the desk. Two questions come up all day: "is this book on the trolley?" and, when the trolley is full, "which book has gone unused the longest?" A catalogue sorted by title answers the first. A pile in order of use answers the second. Neither answers both, but a catalogue card that says **where in the pile** the book lies does.' },
    { t: 'p', text: 'That is the whole art of this chapter. A design question states the operations and how fast each must be. No single basic structure meets them all, so you keep two or three views of the same data and make sure they never disagree.' },
    { t: 'predict', prompt: 'A cache must find an entry by key and also remove the least recently used entry, both in constant time. A dict gives the first. Which structure do you add for the second?', accept: ['doubly linked list', 'a doubly linked list', 'linked list', 'ordereddict', 'dll'], placeholder: 'a structure', explain: 'A **doubly linked list** in order of use. The dict maps each key to its list node, so a used entry can be cut out and moved to the front without searching.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'method', title: 'A method for composing structures', label: 'essential',
      blocks: [
        { t: 'list', ordered: true, items: [
          '**Write the interface.** Every operation, its arguments, what it returns in the edge cases, and the required cost.',
          '**Pick a structure for the hardest operation**, then list what it cannot do.',
          '**Add a second structure** for the missing ability, and decide how one points into the other (a key, an index, a node reference).',
          '**State the invariants:** what must be true between any two operations.',
          '**Write each operation** so that, starting from a state where the invariants hold, it ends in one. Check the edge cases: empty, full, one element, repeated key.',
          '**Test against a reference model:** a slow, obviously correct version, driven by the same random operations.',
        ] },
        { t: 'table', head: ['Structure', 'Gives cheaply', 'Cannot do cheaply'], rows: [
          ['`dict` / `set`', 'find, insert, delete by key', 'order by use or size; random element'],
          ['`list`', 'index, append, pop at the end', 'find by value; delete in the middle'],
          ['doubly linked list', 'remove or move a **held** node, both ends', 'find by key or position'],
          ['stack / `deque`', 'the newest or oldest element', 'anything in the middle'],
          ['heap', 'the current minimum', 'find or remove another element'],
          ['sorted list + `bisect`', 'predecessor, rank, ranges', 'insert or delete ($O(n)$)'],
        ] },
        { t: 'p', text: 'The last two columns are the recipe: "find by key" from a dict plus "reorder" from a linked list; "random element" from a list plus "find" from a dict.' },
        { t: 'callout', tone: 'note', title: 'What the invariant proof looks like', blocks: [
          { t: 'p', text: 'It is induction over the sequence of operations, the [loop invariant](#correctness-and-invariants) idea applied to an object. **Initially:** the constructor establishes the invariants. **Preservation:** if they hold before an operation, they hold after it. Then they hold after any number of operations, and each return value can be justified from them.' },
        ] },
        { t: 'p', text: '**Be exact about costs.** Every "$O(1)$" that relies on a hash table is **expected** $O(1)$. A `list.append` is amortized $O(1)$. A lazy-deletion loop is amortized $O(1)$ although one call may take $O(n)$. Say which you mean.' },
      ],
    },
    {
      id: 'lru', title: 'LRU cache: hash map + doubly linked list', label: 'essential',
      blocks: [
        { t: 'p', text: 'A cache holds at most `capacity` ≥ 1 key–value pairs. `get(key)` returns the value or −1. `put(key, value)` inserts or updates. When a new key arrives and the cache is full, the **least recently used** key is evicted. A successful `get` and every `put` count as a use. Both operations must be $O(1)$.' },
        { t: 'h', text: 'Why the obvious designs fail' },
        { t: 'list', items: [
          '**Dict only:** knows nothing about recency. Storing a time stamp per key still needs an $O(n)$ scan to find the oldest.',
          '**List of keys in order of use:** eviction is at one end, but a used key must first be **found** and removed from the middle: $O(n)$. Measured with 100,000 operations at capacity 10,000: 3.7 s, against 0.055 s for the design below.',
          '**Heap of (time, key):** the old time of a used key cannot be removed cheaply; with lazy deletion it works, but in $O(log n)$ amortized.',
          '**Singly linked list:** to remove a node you need its predecessor, which costs a walk.',
        ] },
        { t: 'h', text: 'The design' },
        { t: 'p', text: 'A doubly linked list holds one node per cached key, most recently used at the front. A dict maps each key **to its node**. Two sentinel nodes, `head` and `tail`, mark the ends so that no operation needs a `None` check.' },
        { t: 'figure', diagram: DL(['head', '3:30', '1:10', '2:20', 'tail']), caption: 'Three entries. Key 3 was used last, key 2 is next to be evicted. The dict holds {1: node 1:10, 2: node 2:20, 3: node 3:30}.' },
        { t: 'callout', tone: 'proof', title: 'Invariants, and why every operation keeps them', blocks: [
          { t: 'p', text: '**I1.** The nodes between the sentinels and the keys of the dict correspond one to one: `nodes[k]` is the node whose key is `k`. **I2.** The list is ordered by time of last use, newest first. **I3.** There are at most `capacity` nodes.' },
          { t: 'p', text: 'The constructor makes an empty list and dict: all three hold. Two helpers change only links: `_unlink` removes one node and keeps the order of the others; `_push_front` inserts a node right after `head`.' },
          { t: 'p', text: '**get, miss:** nothing changes. **get, hit:** unlink and push front moves one node to the front. It is now the newest, and the others keep their relative order: I2. The set of nodes is unchanged: I1, I3.' },
          { t: 'p', text: '**put, existing key:** the value changes and the node moves to the front, as for a hit. **put, new key:** if full, the last node is the oldest by I2; it leaves both the list and the dict (I1), so there is room. The new node enters both, at the front. I1, I2 and I3 hold. ∎' },
        ] },
        { t: 'p', text: 'The return values follow: by I1 `get` finds exactly the cached keys, and by I2 the evicted key is the least recently used one. Each operation is a constant number of dict operations and pointer writes: expected $O(1)$, $O(capacity)$ memory.' },
        { t: 'p', text: '**Why does a node store its key?** Eviction starts from the list end. Without the key in the node, you could not delete the dict entry without searching for it.' },
        { t: 'h', text: 'The same with OrderedDict' },
        { t: 'p', text: '`collections.OrderedDict` is a dict that keeps its keys in a doubly linked list, so it is this design ready-made: `move_to_end(key)` marks a use and `popitem(last=False)` removes the oldest, both $O(1)$. Measured on 100,000 operations at capacity 10,000: 0.043 s against 0.055 s for the hand-written class. In production use it, or `functools.lru_cache` to memoize a function. In an interview, offer it and then ask whether you should build the list yourself.' },
        { t: 'p', text: 'A plain `dict` keeps insertion order too, and `d[k] = d.pop(k)` moves a key to the end. Reading the oldest key with `next(iter(d))` is risky for performance, though: deleted slots accumulate at the front until the next resize, and each such read skips over them.' },
      ],
    },
    {
      id: 'lfu', title: 'LFU cache: a list per frequency', label: 'essential',
      blocks: [
        { t: 'p', text: '**Least frequently used:** each key counts its uses (the first `put` counts 1, every later `get` or `put` adds 1). Eviction removes a key with the smallest count, and among those the least recently used. Both operations in $O(1)$.' },
        { t: 'p', text: 'A heap of (count, time, key) with lazy deletion works in $O(log n)$ amortized. For $O(1)$, note that a count only ever grows **by one**. So group the keys by count, each group an `OrderedDict` in order of arrival, and remember the smallest count `low`.' },
        { t: 'table', head: ['State', 'Meaning'], rows: [
          ['`entry[key]`', '`[value, uses]`'],
          ['`groups[u]`', 'the keys with exactly `u` uses, least recently used first'],
          ['`low`', 'the smallest count present (when the cache is not empty)'],
        ] },
        { t: 'callout', tone: 'proof', title: 'Invariants and preservation', blocks: [
          { t: 'p', text: '**I1.** Every cached key is in exactly one group, the one numbered `entry[key][1]`. No group is empty. **I2.** Inside a group, keys are in order of last use. **I3.** `low` is the smallest group number. **I4.** At most `capacity` keys.' },
          { t: 'p', text: '**Using a key** with count $u$: it leaves group $u$ (deleted if now empty) and joins the **end** of group $u + 1$: I1 and, being the newest use of all, I2. For I3: if group $u$ did not become empty, or $u > low$, the minimum is unchanged. If group `low` = $u$ became empty, no key has a count below $u + 1$ (there was none below $u$, and group $u$ is gone), and our key has $u + 1$. So `low = u + 1` is right, without any search.' },
          { t: 'p', text: '**Inserting a new key:** if full, remove the first key of group `low` (the least used, and among those the oldest, by I2 and I3). The minimum may now be wrong for a moment, but the new key enters group 1 and `low = 1`, the smallest possible count. All invariants hold. ∎' },
        ] },
        { t: 'callout', tone: 'counterexample', title: 'The shortcut depends on the operation set', blocks: [
          { t: 'p', text: 'Add a `delete(key)` operation and `low` breaks: deleting the only key of count 1 leaves the next minimum anywhere, say 57, and finding it means a search. Then the groups themselves must be kept in a sorted doubly linked list, so that the next count is a neighbour (the interview problem below uses exactly that structure).' },
        ] },
        { t: 'p', text: 'LRU or LFU? LFU protects items that are popular over a long time against a burst of one-off requests; but an item that was popular last week stays, unless counts are aged. Real caches mix the two ideas and often only approximate them.' },
      ],
    },
    {
      id: 'min-stack', title: 'Min stack: remember the answer for every height', label: 'essential',
      blocks: [
        { t: 'p', text: 'A stack with `push`, `pop`, `top` and `get_min`, all $O(1)$. A single variable `current_min` fails: after popping the minimum you do not know the second smallest.' },
        { t: 'p', text: 'The key property of a stack: the elements **below** an entry never change while that entry exists. So the minimum of "this entry and everything below" can be computed once, when it is pushed.' },
        { t: 'table', head: ['Operation', 'values', 'mins', 'get_min()'], rows: [
          ['push 5', '[5]', '[5]', '5'],
          ['push 3', '[5, 3]', '[5, 3]', '3'],
          ['push 7', '[5, 3, 7]', '[5, 3, 3]', '3'],
          ['push 3', '[5, 3, 7, 3]', '[5, 3, 3, 3]', '3'],
          ['pop', '[5, 3, 7]', '[5, 3, 3]', '3'],
          ['pop, pop', '[5]', '[5]', '5'],
        ] },
        { t: 'p', text: '**Invariant:** both lists have the same length and `mins[i] = min(values[0 … i])` for every $i$. A push appends $min(mins[−1], x)$, which by the invariant is the minimum of the new prefix; a pop removes one entry of each and leaves all other prefixes untouched.' },
        { t: 'p', text: '**Saving space.** Store on the second stack only the values that were a minimum when pushed, and pop it only when the popped value equals its top.' },
        { t: 'callout', tone: 'counterexample', title: 'It must be ≤, not <', blocks: [
          { t: 'p', text: 'Push 3, push 3, pop. With `<` the second stack holds one 3, the pop removes it, and `get_min` finds nothing although a 3 remains. With `<=` it holds both.' },
        ] },
        { t: 'p', text: 'The same argument gives a max stack. It does **not** give a min **queue**: removing the oldest element changes every prefix. There a [monotonic queue](#monotonic-queue) or two min stacks are needed (coding exercise).' },
      ],
    },
    {
      id: 'randomized', title: 'Randomized set: delete by swapping with the last', label: 'essential',
      blocks: [
        { t: 'p', text: '`insert(x)`, `remove(x)` and `get_random()` (each present value with equal probability), all $O(1)$. A set cannot pick a random element: `random.choice(list(s))` copies everything, and `set.pop()` removes an **arbitrary**, not a random, element. A list picks at random in $O(1)$ but deletes from the middle in $O(n)$.' },
        { t: 'p', text: 'Keep both: the values in a list `items` in any order, and `pos[x]` = index of `x`. Because the order is free, delete by **moving the last element into the hole**.' },
        { t: 'figure', diagram: A([10, 20, 30, 40], [1, 3]), caption: 'remove(20): move 40 to index 1, set pos[40] = 1, shorten the list. Result [10, 40, 30].' },
        { t: 'p', text: '**Invariant:** `items` has no duplicates, `pos` has exactly these values as keys, and `items[pos[x]] == x`. Insert appends and records the index. Remove takes $i = pos.pop(x)$ and pops the last element $y$. If $i$ is still inside the list, then $y ≠ x$ and writing $y$ at $i$ with $pos[y] = i$ restores the invariant; all other entries never moved. If $i$ equals the new length, $x$ **was** the last element and there is nothing more to do.' },
        { t: 'p', text: 'Uniformity: `get_random` draws an index uniformly, and every value occupies exactly one index.' },
      ],
    },
    {
      id: 'unique', title: 'First unique value in a stream', label: 'essential',
      blocks: [
        { t: 'p', text: 'Values arrive one at a time. At any moment, report the earliest value that has occurred exactly once, or `None`. Rescanning costs $O(n)$ per question. Two designs do better.' },
        { t: 'list', items: [
          '**Exact order:** a set `seen` and an `OrderedDict` of the values that are still unique. A new value enters both; a repeat is deleted from the second, if it is still there. The first key is the answer: worst-case $O(1)$ apart from hashing.',
          '**Lazy deletion:** a `Counter` and a `deque` of candidates. A repeat only raises the count; when asked, discard candidates from the front whose count is above 1.',
        ] },
        { t: 'p', text: '**Invariant of the lazy version:** the queue contains every value with count 1, in order of first appearance, possibly mixed with repeated ones. Adding keeps it: a new value goes to the end; a repeat changes no order. Dropping a front value with count ≥ 2 is safe **forever**, since counts never fall. After the loop the front has count 1 and everything before it in arrival order has been discarded for that reason: it is the answer. Each value is appended and removed at most once, so $m$ operations cost $O(m)$ in total: amortized $O(1)$.' },
      ],
    },
    {
      id: 'beyond', title: 'More compositions to recognize', label: 'advanced',
      blocks: [
        { t: 'table', head: ['Required', 'Composition', 'Cost'], rows: [
          ['value of a key at an earlier time', 'dict of sorted time lists, `bisect`', '$O(log n)$'],
          ['running median', 'two heaps ([heap patterns](#heap-patterns))', '$O(log n)$ add, $O(1)$ read'],
          ['pop the most frequent value', 'count dict + one stack per count', '$O(1)$'],
          ['change counts, read max and min key', 'dict + sorted linked list of count buckets', '$O(1)$'],
          ['entries that expire', 'dict + heap of expiry times, lazy deletion', '$O(log n)$ amortized'],
          ['prefix queries over words', '[trie](#tries), with summaries in nodes', '$O(length)$'],
        ] },
        { t: 'p', text: 'These are the problems below. In a real service there are further questions that interviews often raise as follow-ups: thread safety (the dict and the list must change together, so lock around the whole operation), memory per entry, and eviction by size instead of count.' },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { diagram: DL(['head', '1:1', '2:2', 'tail']), caption: 'An LRU cache of capacity 2 after put(2, 2) and put(1, 1).' },
    { diagram: { kind: 'grid', cells: [['1', 'c', 'd'], ['2', 'b', '·'], ['5', 'a', '·']] }, caption: 'LFU groups: count, then its keys from least to most recently used. Here low = 1 and the next victim is c.' },
    { diagram: A(['A', 'B', 'C', 'D'], [1]), caption: 'Randomized set: positions are meaningless, so a hole may be filled by the last element.' },
  ],

  // F — code
  code: [
    {
      id: 'lru', title: 'LRU cache by hand',
      code: `class Node:
    __slots__ = ('key', 'value', 'prev', 'next')

    def __init__(self, key=None, value=None):
        self.key, self.value = key, value
        self.prev = self.next = None

class LRUCache:
    def __init__(self, capacity):              # capacity >= 1
        self.capacity = capacity
        self.nodes = {}                        # key -> its node in the list
        self.head, self.tail = Node(), Node()  # sentinels
        self.head.next, self.tail.prev = self.tail, self.head

    def _unlink(self, node):
        node.prev.next = node.next
        node.next.prev = node.prev

    def _push_front(self, node):
        node.prev, node.next = self.head, self.head.next
        node.prev.next = node
        node.next.prev = node

    def get(self, key):
        node = self.nodes.get(key)
        if node is None:
            return -1
        self._unlink(node)
        self._push_front(node)
        return node.value

    def put(self, key, value):
        node = self.nodes.get(key)
        if node is None:
            if len(self.nodes) == self.capacity:
                oldest = self.tail.prev
                self._unlink(oldest)
                del self.nodes[oldest.key]
            node = self.nodes[key] = Node(key, value)
        else:
            node.value = value
            self._unlink(node)
        self._push_front(node)

def run(capacity, ops):
    cache = LRUCache(capacity)
    return [getattr(cache, name)(*args) for name, *args in ops]

ops = [('put', 1, 1), ('put', 2, 2), ('get', 1),
       ('put', 3, 3), ('get', 2), ('get', 3)]
print(run(2, ops))                             # [None, None, 1, None, -1, 3]`,
      walkthrough: [
        { lines: [1, 6], text: 'A node knows its key, so that eviction can remove the dict entry. `__slots__` saves memory.' },
        { lines: [9, 13], text: 'The empty list is two sentinels pointing at each other.' },
        { lines: [15, 22], text: 'Unlinking joins the neighbours. Pushing sets the two links of the new node first, then redirects the neighbours.' },
        { lines: [24, 30], text: 'A hit is a use: move the node to the front.' },
        { lines: [32, 43], text: 'For a new key, evict first if full, then create. For a known key, update and unlink. Both paths end at the front. An update never evicts.' },
        { lines: [45, 47], text: 'A small driver that applies a list of operations, used in the tests.' },
      ],
      tests: [
        { input: 'run(1, [("put", 1, 1), ("put", 2, 2), ("get", 1), ("get", 2)])', expected: '[None, None, -1, 2]' },
        { input: 'run(2, [("put", 1, 1), ("put", 2, 2), ("put", 1, 9), ("put", 3, 3), ("get", 1), ("get", 2)])', expected: '[None, None, None, None, 9, -1]' },
      ],
    },
    {
      id: 'lru-ordered', title: 'LRU cache with OrderedDict',
      code: `from collections import OrderedDict

class LRUCache:
    def __init__(self, capacity):
        self.capacity = capacity
        self.data = OrderedDict()              # oldest first

    def get(self, key):
        if key not in self.data:
            return -1
        self.data.move_to_end(key)
        return self.data[key]

    def put(self, key, value):
        if key in self.data:
            self.data.move_to_end(key)
        self.data[key] = value                 # a new key goes to the end
        if len(self.data) > self.capacity:
            self.data.popitem(last=False)

c = LRUCache(2)
c.put(1, 1); c.put(2, 2); c.get(1); c.put(3, 3)
print(c.get(2), c.get(1), c.get(3), list(c.data))    # -1 1 3 [1, 3]`,
      walkthrough: [
        { lines: [8, 12], text: 'The order of the keys is the recency order.' },
        { lines: [14, 19], text: 'Assigning to an existing key does not move it, hence the explicit `move_to_end`. Here the eviction happens after inserting; the newest key is never the one removed.' },
      ],
    },
    {
      id: 'lfu', title: 'LFU cache',
      code: `from collections import OrderedDict

class LFUCache:
    def __init__(self, capacity):
        self.capacity = capacity
        self.entry = {}                        # key -> [value, uses]
        self.groups = {}                       # uses -> keys, oldest first
        self.low = 0                           # smallest uses present

    def _use(self, key):
        uses = self.entry[key][1]
        del self.groups[uses][key]
        if not self.groups[uses]:
            del self.groups[uses]
            if self.low == uses:
                self.low = uses + 1
        self.entry[key][1] = uses + 1
        self.groups.setdefault(uses + 1, OrderedDict())[key] = None

    def get(self, key):
        if key not in self.entry:
            return -1
        self._use(key)
        return self.entry[key][0]

    def put(self, key, value):
        if self.capacity == 0:
            return
        if key in self.entry:
            self.entry[key][0] = value
            self._use(key)
            return
        if len(self.entry) == self.capacity:
            old, _ = self.groups[self.low].popitem(last=False)
            if not self.groups[self.low]:
                del self.groups[self.low]
            del self.entry[old]
        self.entry[key] = [value, 1]
        self.groups.setdefault(1, OrderedDict())[key] = None
        self.low = 1

def run(capacity, ops):
    cache = LFUCache(capacity)
    return [getattr(cache, name)(*args) for name, *args in ops]

ops = [('put', 1, 1), ('put', 2, 2), ('get', 1),
       ('put', 3, 3), ('get', 2), ('get', 3)]
print(run(2, ops))                             # [None, None, 1, None, -1, 3]`,
      walkthrough: [
        { lines: [10, 18], text: 'Move a key up one group. If the lowest group disappears, the new lowest is exactly one higher.' },
        { lines: [29, 32], text: 'An update is a use.' },
        { lines: [33, 37], text: 'Evict the oldest key of the lowest group **before** inserting, or the newcomer (count 1) would evict itself.' },
        { lines: [38, 40], text: 'A new key has count 1, the smallest possible.' },
      ],
      tests: [
        { input: 'run(0, [("put", 1, 1), ("get", 1)])', expected: '[None, -1]' },
        { input: 'run(2, [("put", 1, 1), ("put", 2, 2), ("get", 1), ("get", 2), ("put", 3, 3), ("get", 1), ("get", 2)])', expected: '[None, None, 1, 2, None, -1, 2]' },
        { input: 'run(2, [("put", 1, 1), ("put", 1, 5), ("put", 2, 2), ("put", 3, 3), ("get", 1), ("get", 2)])', expected: '[None, None, None, None, 5, -1]' },
      ],
    },
    {
      id: 'min-stack', title: 'Min stack',
      code: `class MinStack:
    def __init__(self):
        self.values, self.mins = [], []        # mins[i] = min(values[:i + 1])

    def push(self, x):
        self.values.append(x)
        self.mins.append(x if not self.mins else min(x, self.mins[-1]))

    def pop(self):
        self.mins.pop()
        return self.values.pop()

    def top(self):
        return self.values[-1]

    def get_min(self):
        return self.mins[-1]

s = MinStack()
for x in (5, 3, 7, 3):
    s.push(x)
print(s.mins)                                 # [5, 3, 3, 3]
print(s.pop(), s.get_min())                   # 3 3
s.pop(); s.pop()
print(s.get_min())                            # 5`,
      walkthrough: [
        { lines: [3, 7], text: 'Each entry records the minimum of the stack up to its height.' },
        { lines: [9, 17], text: 'Popping both lists keeps them aligned. On an empty stack these raise `IndexError`, like `list.pop`.' },
      ],
    },
    {
      id: 'randomized', title: 'Randomized set',
      code: `import random

class RandomizedSet:
    def __init__(self):
        self.items, self.pos = [], {}          # items[pos[x]] == x

    def insert(self, x):
        if x in self.pos:
            return False
        self.pos[x] = len(self.items)
        self.items.append(x)
        return True

    def remove(self, x):
        if x not in self.pos:
            return False
        i = self.pos.pop(x)
        last = self.items.pop()
        if i < len(self.items):                # x was not the last element
            self.items[i] = last
            self.pos[last] = i
        return True

    def get_random(self):
        return random.choice(self.items)       # the set must not be empty

s = RandomizedSet()
print([s.insert(x) for x in (10, 20, 30, 40, 20)])   # [True, True, True, True, False]
print(s.remove(20), s.items, s.pos[40])              # True [10, 40, 30] 1
print(s.remove(30), s.remove(30), s.items)           # True False [10, 40]`,
      walkthrough: [
        { lines: [7, 12], text: 'The new index is the old length.' },
        { lines: [17, 21], text: 'Take out the last element and, unless it was `x` itself, put it into the hole.' },
        { lines: [24, 25], text: 'A uniform index into a list without holes.' },
      ],
    },
    {
      id: 'first-unique', title: 'First unique value in a stream',
      code: `from collections import Counter, deque

class FirstUnique:
    def __init__(self):
        self.count = Counter()
        self.queue = deque()                   # candidates in order of arrival

    def add(self, x):
        self.count[x] += 1
        if self.count[x] == 1:
            self.queue.append(x)

    def first(self):
        while self.queue and self.count[self.queue[0]] > 1:
            self.queue.popleft()               # can never become unique again
        return self.queue[0] if self.queue else None

f = FirstUnique()
out = []
for x in [4, 7, 4, 9, 7, 9]:
    f.add(x)
    out.append(f.first())
print(out)                                     # [4, 4, 7, 7, 9, None]`,
      walkthrough: [
        { lines: [8, 11], text: 'Only the first occurrence enters the queue, so no value is queued twice.' },
        { lines: [13, 16], text: 'Lazy deletion: repeated values are removed when they reach the front.' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'LRU `get`, `put`', average: '$O(1)$', worst: '$O(n)$', space: '$O(capacity)$', why: 'A constant number of dict operations and pointer writes. The worst case is only that of the hash table.' },
      { operation: 'LFU `get`, `put`', average: '$O(1)$', worst: '$O(n)$', space: '$O(capacity)$', why: 'One move between neighbouring groups; `low` is updated without a search.' },
      { operation: 'min stack, every operation', best: '$O(1)$', worst: '$O(1)$ amortized', space: '$O(n)$', why: 'Appends and pops at the end of two lists; a single append may resize.' },
      { operation: 'randomized set: insert, remove', average: '$O(1)$', worst: '$O(n)$', space: '$O(n)$', why: 'One dict operation and one append or pop; no element shifts.' },
      { operation: 'randomized set: `get_random`', worst: '$O(1)$', why: 'One random index.' },
      { operation: 'first unique: `add`', average: '$O(1)$', space: '$O(n)$', why: 'One counter update and at most one append.' },
      { operation: 'first unique: `first`', best: '$O(1)$', average: '$O(1)$ amortized', worst: '$O(n)$', why: 'One call may discard many candidates, but each value is discarded once in total.' },
    ],
    notes: [
      { t: 'p', text: '**Memory is where compositions pay.** Every extra view stores each element again: a dict entry plus a linked node per cached key. That is the price of the speed, and it grows with the capacity, not with the number of requests (check this for lazy deletion, where stale entries can pile up).' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'An LRU cache, operation by operation', level: 'easy',
      problem: [{ t: 'p', text: 'Capacity 2: put(1, 1), put(2, 2), get(1), put(3, 3), get(2), get(3).' }],
      steps: [
        { text: 'put(1, 1), put(2, 2): each new node goes to the front.', state: DL(['head', '2:2', '1:1', 'tail']) },
        { text: 'get(1): hit, returns 1, and node 1 moves to the front. Key 2 is now the oldest.', state: DL(['head', '1:1', '2:2', 'tail']) },
        { text: 'put(3, 3): new key and the cache is full. The node before `tail` is 2: remove it from list and dict, then insert 3.', state: DL(['head', '3:3', '1:1', 'tail']) },
        { text: 'get(2): not in the dict, −1. get(3): 3, already at the front.', state: DL(['head', '3:3', '1:1', 'tail']) },
      ],
      takeaway: 'A get changes the order. Forget that, and the cache evicts by last **write**: a key that is read constantly but never rewritten gets thrown out.',
    },
    {
      title: 'Removing from a randomized set', level: 'easy',
      problem: [{ t: 'p', text: 'With `items = [A, B, C]`, remove A, then remove B.' }],
      steps: [
        { text: 'Start: pos = {A: 0, B: 1, C: 2}.', state: A(['A', 'B', 'C']) },
        { text: 'remove(A): i = 0, pop C. 0 < 2, so write C at index 0 and set pos[C] = 0.', state: A(['C', 'B'], [0]) },
        { text: 'remove(B): i = 1, pop B itself. The new length is 1, not above i: done. Writing it back would be a bug.', state: A(['C']) },
      ],
      takeaway: 'Test "remove the last element" and "remove the only element" first.',
    },
    {
      title: 'LFU with a tie', level: 'medium',
      problem: [{ t: 'p', text: 'Capacity 2: put(a), put(b), get(a), get(b), put(c), put(d). Which keys are evicted?' }],
      steps: [
        { text: 'After the two puts both keys have count 1, `low` = 1. get(a) moves a to group 2; group 1 still holds b.', state: { kind: 'grid', cells: [['1', 'b'], ['2', 'a']] } },
        { text: 'get(b): group 1 empties and is deleted, so `low` = 2. Group 2 is a, b in order of last use.', state: { kind: 'grid', cells: [['2', 'a', 'b']] } },
        { text: 'put(c): full. The victim is the first key of group `low` = 2: **a** (both used twice, a longer ago). Then c enters group 1, `low` = 1.', state: { kind: 'grid', cells: [['1', 'c'], ['2', 'b']] } },
        { text: 'put(d): the victim is now **c**, the only key with count 1, although it is the newest. d takes its place.', state: { kind: 'grid', cells: [['1', 'd'], ['2', 'b']] } },
      ],
      takeaway: 'Count first, recency only as the tie breaker. A newcomer is the most vulnerable key in LFU.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Updating one view and forgetting the other', blocks: [
      { t: 'p', text: 'Evicting from the list but not from the dict, or moving an element without updating its stored index. Write the invariant as a method that asserts it, and call it in tests after every operation.' },
    ] },
    { kind: 'mistake', title: 'Treating an update of an existing key as an insert', blocks: [
      { t: 'p', text: 'If `put` checks "full?" before "is the key already there?", updating a key in a full cache evicts an innocent entry.' },
    ] },
    { kind: 'mistake', title: 'Using −1 or 0 as "missing" inside the structure', blocks: [
      { t: 'p', text: '`if not self.data.get(key)` treats a stored 0 as absent. Test membership with `key in` or compare with `None` when `None` cannot be a value.' },
    ] },
    { kind: 'misconception', title: '"O(1) means the same as constant time every call"', blocks: [
      { t: 'p', text: 'Hashing gives an expected bound, resizing an amortized one, lazy deletion an amortized one. A real-time system may care about the difference.' },
    ] },
    { kind: 'misconception', title: '"A heap can do recency"', blocks: [
      { t: 'p', text: 'A heap removes the minimum, not a chosen element. Every use would add a new entry; the old ones stay, and without compaction memory grows with the number of operations, not with the capacity.' },
    ] },
    { kind: 'edge-case', title: 'Boundaries', blocks: [
      { t: 'list', items: [
        'Capacity 1 (and 0 if allowed): the eviction path runs on every new key.',
        'Empty structure: what do `pop`, `get_min`, `get_random`, `first` return?',
        'Removing an absent value; inserting a present one.',
        'Equal values in a min stack; a repeated value in a stream that was already discarded.',
      ] },
    ] },
    { kind: 'interview-pitfall', title: 'Coding before stating the design', blocks: [
      { t: 'p', text: 'First say the interface, the two structures, what points to what and the invariant; get agreement; then write small helpers (`_unlink`, `_push_front`) and compose them. Offer `OrderedDict` and be ready to replace it.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'design', note: 'The signal is "design a class supporting these operations in O(1) or O(log n)".' },
    { pattern: 'hash-counting', note: 'The dict is nearly always one half: it turns a key into a node, an index or a count.' },
    { pattern: 'linked-list', note: 'Reordering in O(1) means holding a node of a doubly linked list.' },
    { pattern: 'stack', note: 'Values that depend only on what lies below can be stored with each entry.' },
    { pattern: 'binary-search', note: 'Histories appended in time order are already sorted: bisect for "as of time t".' },
    { pattern: 'two-heaps', note: 'Running medians and similar order statistics on a stream.' },
  ],

  // K — problems
  problems: [
    {
      id: 'data-structure-design/moving-average', title: 'Moving average of a stream', level: 'beginner', patterns: ['design', 'sliding-window'],
      statement: [{ t: 'p', text: 'Design `MovingAverage(size)` with `next(value)`, which returns the average of the last `size` values seen so far (fewer at the start). `next` must be $O(1)$.' }],
      examples: [{ input: 'size = 3, ops = [("next", 1), ("next", 10), ("next", 4), ("next", 7)]', output: '[1.0, 5.5, 5.0, 7.0]' }],
      constraints: ['$1 ≤ size ≤ 10⁵$', 'Integer values; at most $10⁵$ calls.'],
      hints: [
        'Summing the window each time costs `size` per call.',
        'When the window slides, how does the sum change?',
        'Keep the window in a `deque` and its sum in a variable.',
      ],
      bruteForce: {
        idea: 'Keep everything and sum the last `size` values.',
        code: `class MovingAverage:
    def __init__(self, size):
        self.size, self.all = size, []

    def next(self, value):
        self.all.append(value)
        window = self.all[-self.size:]
        return sum(window) / len(window)

def run(size, ops):
    obj = MovingAverage(size)
    return [getattr(obj, name)(*args) for name, *args in ops]`,
        time: '$O(size)$ per call', space: '$O(n)$',
      },
      optimized: {
        idea: 'A queue and a running sum.',
        code: `from collections import deque

class MovingAverage:
    def __init__(self, size):
        self.size, self.window, self.total = size, deque(), 0

    def next(self, value):
        self.window.append(value)
        self.total += value
        if len(self.window) > self.size:
            self.total -= self.window.popleft()
        return self.total / len(self.window)

def run(size, ops):
    obj = MovingAverage(size)
    return [getattr(obj, name)(*args) for name, *args in ops]`,
        time: '$O(1)$ per call', space: '$O(size)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Invariant:** `window` holds the last $min(size, n)$ values in order and `total` is their sum. Appending adds the new value to both; if the window is then too long, its oldest value leaves both. So the invariant holds and the quotient is the average. With integers the running sum is exact; with floats it would slowly drift and should be recomputed now and then.' },
      ],
      tests: [
        { input: 'run(3, [("next", 1), ("next", 10), ("next", 4), ("next", 7)])', expected: '[1.0, 5.5, 5.0, 7.0]' },
        { input: 'run(1, [("next", 5), ("next", -2)])', expected: '[5.0, -2.0]' },
      ],
    },
    {
      id: 'data-structure-design/increment-stack', title: 'Stack with bulk increment', level: 'easy', patterns: ['design', 'stack'],
      statement: [{ t: 'p', text: 'Design a stack with `push(x)`, `pop()` (returns −1 if empty) and `increment(k, val)`, which adds `val` to the bottom $k$ elements (all of them if there are fewer). All three in $O(1)$.' }],
      examples: [{ input: 'ops = [("push", 1), ("push", 2), ("push", 3), ("increment", 2, 10), ("pop",), ("pop",), ("pop",), ("pop",)]', output: '[None, None, None, None, 3, 12, 11, -1]' }],
      constraints: ['At most $10⁵$ operations.', '$k ≥ 1$'],
      hints: [
        'Adding to $k$ elements one by one costs $O(k)$.',
        'The increment matters only when an element is popped. Where can you note it?',
        'Store `add[i]`: "add this to element $i$ **and everything below**". On a pop, pass it down one level.',
      ],
      bruteForce: {
        idea: 'Add to each of the bottom elements.',
        code: `class IncrementStack:
    def __init__(self):
        self.items = []

    def push(self, x):
        self.items.append(x)

    def pop(self):
        return self.items.pop() if self.items else -1

    def increment(self, k, val):
        for i in range(min(k, len(self.items))):
            self.items[i] += val

def run(ops):
    obj = IncrementStack()
    return [getattr(obj, name)(*args) for name, *args in ops]`,
        time: '$O(k)$ per increment', space: '$O(n)$',
      },
      optimized: {
        idea: 'Record the increment at the highest affected position and push it down when popping.',
        code: `class IncrementStack:
    def __init__(self):
        self.items, self.add = [], []

    def push(self, x):
        self.items.append(x)
        self.add.append(0)

    def pop(self):
        if not self.items:
            return -1
        extra = self.add.pop()
        if self.add:
            self.add[-1] += extra          # still owed to everything below
        return self.items.pop() + extra

    def increment(self, k, val):
        if self.items:
            self.add[min(k, len(self.items)) - 1] += val

def run(ops):
    obj = IncrementStack()
    return [getattr(obj, name)(*args) for name, *args in ops]`,
        time: '$O(1)$ per operation (amortized for `push`)', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Invariant:** the true value at position $i$ is `items[i]` plus the sum of `add[j]` for all $j ≥ i$. A push adds a zero at the top: nothing changes. An increment at position $p = min(k, n) − 1$ raises exactly the true values with $i ≤ p$. A pop returns the top, whose true value is `items[-1] + add[-1]`, and moves `add[-1]` down one level, so the sum seen by every lower element is unchanged.' },
      ],
      tests: [
        { input: 'run([("push", 1), ("push", 2), ("push", 3), ("increment", 2, 10), ("pop",), ("pop",), ("pop",), ("pop",)])', expected: '[None, None, None, None, 3, 12, 11, -1]' },
        { input: 'run([("increment", 5, 3), ("push", 4), ("increment", 9, 1), ("increment", 1, 1), ("push", 0), ("pop",), ("pop",)])', expected: '[None, None, None, None, None, 0, 6]' },
      ],
    },
    {
      id: 'data-structure-design/time-map', title: 'Values as of a time', level: 'medium', patterns: ['design', 'binary-search'],
      statement: [{ t: 'p', text: 'Design a store with `set(key, value, time)` and `get(key, time)`, which returns the value set for `key` at the latest time $≤$ `time`, or `""`. The times passed to `set` for one key are strictly increasing.' }],
      examples: [{ input: 'ops = [("set", "a", "x", 1), ("get", "a", 1), ("get", "a", 3), ("set", "a", "y", 4), ("get", "a", 3), ("get", "a", 9), ("get", "a", 0)]', output: '[None, "x", "x", None, "x", "y", ""]' }],
      constraints: ['At most $2 · 10⁵$ operations.'],
      hints: [
        'Group by key first.',
        'For one key the times arrive in increasing order. What does that make the list?',
        '`bisect_right(times, time)` counts the entries not later than `time`.',
      ],
      bruteForce: {
        idea: 'Scan the history of the key.',
        code: `class TimeMap:
    def __init__(self):
        self.history = {}

    def set(self, key, value, time):
        self.history.setdefault(key, []).append((time, value))

    def get(self, key, time):
        found = ""
        for t, value in self.history.get(key, []):
            if t <= time:
                found = value
        return found

def run(ops):
    obj = TimeMap()
    return [getattr(obj, name)(*args) for name, *args in ops]`,
        time: '$O(n)$ per get', space: '$O(n)$',
      },
      optimized: {
        idea: 'Two parallel lists per key and a binary search.',
        code: `from bisect import bisect_right

class TimeMap:
    def __init__(self):
        self.times, self.values = {}, {}

    def set(self, key, value, time):
        self.times.setdefault(key, []).append(time)
        self.values.setdefault(key, []).append(value)

    def get(self, key, time):
        i = bisect_right(self.times.get(key, []), time)
        return self.values[key][i - 1] if i else ""

def run(ops):
    obj = TimeMap()
    return [getattr(obj, name)(*args) for name, *args in ops]`,
        time: '$O(1)$ amortized set, $O(log n)$ get', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Invariant:** for each key, `times[key]` is strictly increasing and `values[key][i]` was set at `times[key][i]`. Appending a later time keeps it, which is exactly why the constraint matters: with arbitrary times you would need `insort`, $O(n)$ per set. `bisect_right` returns the number of times $≤$ the query, so index $i − 1$ is the latest of them; $i = 0$ means none, including the case of an unknown key.' },
      ],
      tests: [
        { input: 'run([("set", "a", "x", 1), ("get", "a", 1), ("get", "a", 3), ("set", "a", "y", 4), ("get", "a", 3), ("get", "a", 9), ("get", "a", 0)])', expected: "[None, 'x', 'x', None, 'x', 'y', '']" },
        { input: 'run([("get", "z", 5)])', expected: "['']" },
      ],
    },
    {
      id: 'data-structure-design/freq-stack', title: 'Pop the most frequent', level: 'hard', patterns: ['design', 'stack', 'hash-counting'],
      statement: [{ t: 'p', text: 'Design a structure with `push(x)` and `pop()`. `pop` removes and returns the value that occurs most often; among several such values, the one whose most recent copy was pushed last. Both in $O(1)$. `pop` is never called when empty.' }],
      examples: [{ input: 'ops = [("push", 5), ("push", 7), ("push", 5), ("push", 7), ("push", 4), ("push", 5), ("pop",), ("pop",), ("pop",), ("pop",)]', output: '[None, None, None, None, None, None, 5, 7, 5, 4]' }],
      constraints: ['At most $2 · 10⁵$ operations.'],
      hints: [
        'A heap of (frequency, time) works in $O(log n)$. The counts change only by one.',
        'When $x$ is pushed for the $f$-th time, remember that copy as "a copy at level $f$".',
        'One stack per level, and the current highest level.',
      ],
      bruteForce: {
        idea: 'Keep the pushes in a list and search for the winner.',
        code: `class FreqStack:
    def __init__(self):
        self.items = []

    def push(self, x):
        self.items.append(x)

    def pop(self):
        counts = {}
        for x in self.items:
            counts[x] = counts.get(x, 0) + 1
        most = max(counts.values())
        for i in range(len(self.items) - 1, -1, -1):
            if counts[self.items[i]] == most:
                return self.items.pop(i)

def run(ops):
    obj = FreqStack()
    return [getattr(obj, name)(*args) for name, *args in ops]`,
        time: '$O(n)$ per pop', space: '$O(n)$',
      },
      optimized: {
        idea: 'A stack of values for each frequency level.',
        code: `class FreqStack:
    def __init__(self):
        self.count = {}
        self.level = {}                     # f -> stack of values pushed an f-th time
        self.top = 0                        # highest non-empty level

    def push(self, x):
        f = self.count.get(x, 0) + 1
        self.count[x] = f
        self.level.setdefault(f, []).append(x)
        self.top = max(self.top, f)

    def pop(self):
        x = self.level[self.top].pop()
        self.count[x] -= 1
        if not self.level[self.top]:
            self.top -= 1
        return x

def run(ops):
    obj = FreqStack()
    return [getattr(obj, name)(*args) for name, *args in ops]`,
        time: '$O(1)$ per operation (expected, amortized)', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Invariant:** a value with count $c$ appears once in each of the levels 1 to $c$; its entry on level $f$ stands for its $f$-th copy; every level stack is in push order; `top` is the largest count.' },
        { t: 'p', text: 'A push adds the next copy on level $c + 1$, at the end of that stack. For a pop: the values on level `top` are exactly those with the maximum count, and the last one pushed there has the most recent latest copy. It is removed from its highest level only, so its count drops by one. If level `top` empties, level `top − 1` is not empty (the value just popped is still on it, unless `top` was 1), so lowering `top` by one is exact.' },
        { t: 'p', text: 'No structure stores "the whole stack": the levels together do.' },
      ],
      tests: [
        { input: 'run([("push", 5), ("push", 7), ("push", 5), ("push", 7), ("push", 4), ("push", 5), ("pop",), ("pop",), ("pop",), ("pop",)])', expected: '[None, None, None, None, None, None, 5, 7, 5, 4]' },
        { input: 'run([("push", 1), ("push", 2), ("pop",), ("pop",), ("push", 3), ("pop",)])', expected: '[None, None, 2, 1, None, 3]' },
      ],
    },
    {
      id: 'data-structure-design/all-o-one', title: 'Counts with max and min in O(1)', level: 'interview', patterns: ['design', 'linked-list', 'hash-counting'],
      statement: [{ t: 'p', text: 'Keys are strings with positive counts. Design `inc(key)` (add 1, creating the key), `dec(key)` (subtract 1 from an existing key; delete it at 0), `max_count()` and `min_count()`, which return a pair (count, number of keys with that count), or `(0, 0)` if empty. Every operation in $O(1)$.' }],
      examples: [{ input: 'ops = [("inc", "a"), ("inc", "b"), ("inc", "b"), ("max_count",), ("min_count",), ("dec", "a"), ("min_count",), ("dec", "b"), ("max_count",)]', output: '[None, None, None, (2, 1), (1, 1), None, (2, 1), None, (1, 1)]' }],
      constraints: ['At most $2 · 10⁵$ operations.', '`dec` is only called on a present key.'],
      hints: [
        'A heap cannot delete or change an arbitrary entry cheaply, and a dict has no order.',
        'Counts change by one, so a key moves to a **neighbouring** bucket.',
        'Keep non-empty buckets in a doubly linked list sorted by count, and a dict from key to its bucket.',
      ],
      bruteForce: {
        idea: 'A dict of counts, scanned for every query.',
        code: `class Counts:
    def __init__(self):
        self.count = {}

    def inc(self, key):
        self.count[key] = self.count.get(key, 0) + 1

    def dec(self, key):
        self.count[key] -= 1
        if not self.count[key]:
            del self.count[key]

    def _best(self, pick):
        if not self.count:
            return (0, 0)
        c = pick(self.count.values())
        return (c, sum(v == c for v in self.count.values()))

    def max_count(self):
        return self._best(max)

    def min_count(self):
        return self._best(min)

def run(ops):
    obj = Counts()
    return [getattr(obj, name)(*args) for name, *args in ops]`,
        time: '$O(n)$ per query', space: '$O(n)$',
      },
      optimized: {
        idea: 'Buckets in a sorted doubly linked list with one circular sentinel.',
        code: `class Bucket:
    def __init__(self, count):
        self.count, self.keys = count, set()
        self.prev = self.next = self

class Counts:
    def __init__(self):
        self.root = Bucket(0)               # root.next is smallest, root.prev largest
        self.where = {}                     # key -> bucket

    def _after(self, node, count):
        """The bucket with this count right after node, created if needed."""
        if node.next is not self.root and node.next.count == count:
            return node.next
        new = Bucket(count)
        new.prev, new.next = node, node.next
        node.next.prev = new
        node.next = new
        return new

    def _leave(self, bucket, key):
        bucket.keys.discard(key)
        if not bucket.keys:
            bucket.prev.next, bucket.next.prev = bucket.next, bucket.prev

    def inc(self, key):
        old = self.where.get(key, self.root)
        new = self._after(old, old.count + 1)
        new.keys.add(key)
        self.where[key] = new
        if old is not self.root:
            self._leave(old, key)

    def dec(self, key):
        old = self.where.pop(key)
        if old.count > 1:
            before = old.prev
            if before is self.root or before.count != old.count - 1:
                before = self._after(before, old.count - 1)
            before.keys.add(key)
            self.where[key] = before
        self._leave(old, key)

    def max_count(self):
        last = self.root.prev
        return (last.count, len(last.keys))

    def min_count(self):
        first = self.root.next
        return (first.count, len(first.keys))

def run(ops):
    obj = Counts()
    return [getattr(obj, name)(*args) for name, *args in ops]`,
        time: '$O(1)$ expected per operation', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Invariants:** the list holds one bucket for each count that occurs, none empty, in increasing order; `where[key]` is the bucket containing the key.' },
        { t: 'p', text: '**inc:** the target count is one above the old one (the root counts as 0). Since counts are integers in increasing order, that bucket is the next one if it exists; otherwise a new bucket belongs exactly between the old one and its successor. **dec:** symmetrically, the bucket for one less is the previous one, or is created between the previous one and the old one. The old bucket is unlinked if it became empty. So order, non-emptiness and `where` are preserved.' },
        { t: 'p', text: 'Smallest and largest counts are then the two neighbours of the sentinel. The empty list makes both the sentinel itself, with count 0 and no keys, which yields `(0, 0)` without a special case.' },
      ],
      tests: [
        { input: 'run([("inc", "a"), ("inc", "b"), ("inc", "b"), ("max_count",), ("min_count",), ("dec", "a"), ("min_count",), ("dec", "b"), ("max_count",)])', expected: '[None, None, None, (2, 1), (1, 1), None, (2, 1), None, (1, 1)]' },
        { input: 'run([("max_count",), ("inc", "x"), ("dec", "x"), ("min_count",)])', expected: '[(0, 0), None, None, (0, 0)]' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'trace', id: 'kc-lru', prompt: [{ t: 'p', text: 'Capacity 2. What does this print?' }], code: `from collections import OrderedDict

d = OrderedDict()
for key in "ababcab":
    if key in d:
        d.move_to_end(key)
    else:
        d[key] = 1
        if len(d) > 2:
            d.popitem(last=False)
    print(key, end=":" + "".join(d) + " ")`, answer: 'a:a b:ab a:ba b:ab c:bc a:ca b:ab',
        why: 'The string shows the keys from oldest to newest. `c` evicts `a`, the older of the two; then `a` evicts `b`, and `b` evicts `c`.' },
      { type: 'truefalse', id: 'kc-single', prompt: [{ t: 'p', text: 'A min stack only needs one variable holding the current minimum, updated on every push.' }], answer: false, why: 'After popping the minimum the variable cannot be restored without scanning. A minimum is needed for every height.' },
      { type: 'mcq', id: 'kc-doubly', prompt: [{ t: 'p', text: 'Why is the LRU list **doubly** linked?' }], options: [
        { text: 'To remove a node found through the dict, its predecessor is needed at once.', correct: true, why: 'With `prev` links the neighbours are joined in $O(1)$.' },
        { text: 'To search the list from both ends.', correct: false, why: 'The list is never searched; the dict finds nodes.' },
        { text: 'To store the key and the value separately.', correct: false, why: 'Fields have nothing to do with the number of links.' },
        { text: 'Because a singly linked list cannot insert at the front.', correct: false, why: 'It can, in $O(1)$.' },
      ] },
    ],
    mcqs: [
      { type: 'mcq', id: 'mcq-random', prompt: [{ t: 'p', text: 'In the randomized set, why may `remove` move the last element into the hole?' }], options: [
        { text: 'The order of `items` carries no meaning; only its membership and the indices in `pos` matter.', correct: true, why: 'So any permutation is as good, and filling the hole avoids shifting.' },
        { text: 'The last element is the least likely to be drawn.', correct: false, why: 'Every index is equally likely.' },
        { text: '`list.pop(i)` is $O(1)$ anyway.', correct: false, why: 'It is $O(n − i)$: everything after $i$ shifts.' },
        { text: 'The dict keeps the elements sorted.', correct: false, why: 'A dict does not sort.' },
      ] },
      { type: 'mcq', id: 'mcq-low', prompt: [{ t: 'p', text: 'In LFU, after an eviction `low` may be wrong. Why is that harmless?' }], options: [
        { text: 'Eviction only happens before inserting a new key, which sets `low = 1`.', correct: true, why: 'No operation reads `low` in between.' },
        { text: 'The next `get` searches for the true minimum.', correct: false, why: 'Nothing searches.' },
        { text: 'Groups are never empty after eviction.', correct: false, why: 'The evicted key may have been the only one in its group.' },
        { text: '`low` is only used for statistics.', correct: false, why: 'It chooses the victim.' },
      ] },
      { type: 'complexity', id: 'cx-lazy', prompt: [{ t: 'p', text: 'First-unique with a lazy queue: worst-case cost of one `first()` call, and cost of $m$ operations in total?' }], options: [
        { text: '$O(n)$ for one call, $O(m)$ for all', correct: true, why: 'Many stale values may be dropped at once, but each only once.' },
        { text: '$O(1)$ for one call, $O(m)$ for all', correct: false, why: 'One call can remove arbitrarily many candidates.' },
        { text: '$O(n)$ for one call, $O(m²)$ for all', correct: false, why: 'That ignores that a removed value never returns.' },
        { text: '$O(log n)$ for one call, $O(m log m)$ for all', correct: false, why: 'There is no tree or heap.' },
      ] },
      { type: 'mcq', id: 'mcq-fifo', prompt: [{ t: 'p', text: 'An "LRU" cache that does not move a node on `get` behaves like:' }], options: [
        { text: 'eviction in order of last write', correct: true, why: 'Only `put` would refresh a key; reads would not protect it. (Without refreshing on update too, it would be pure first-in, first-out.)' },
        { text: 'LFU', correct: false, why: 'No counts are kept.' },
        { text: 'random eviction', correct: false, why: 'The order is deterministic.' },
        { text: 'a stack: newest evicted first', correct: false, why: 'The tail is still the oldest write.' },
      ] },
    ],
    conceptual: [
      { id: 'con-lru', question: 'State the invariants of the LRU cache and show that `put` of a new key into a full cache preserves them.',
        modelAnswer: [{ t: 'p', text: 'Nodes and dict keys correspond one to one; the list is ordered by last use, newest first; size at most capacity. The node before the tail is therefore the least recently used. Removing it from list and dict keeps the correspondence and order and makes size capacity − 1. Adding the new node to both, at the front, restores size capacity, and it is indeed the newest.' }],
        rubric: ['Three invariants.', 'Victim justified by the order.', 'Both structures updated.'] },
      { id: 'con-compose', question: 'You need insert, delete, find, and "give me the smallest". Which compositions would you consider, and what do they cost?',
        modelAnswer: [{ t: 'p', text: 'A dict plus a heap with lazy deletion: $O(log n)$ amortized insert and delete, expected $O(1)$ find, and the heap may need compaction. A balanced search tree (or a sorted-container library) does all four in $O(log n)$ worst case, plus predecessor queries. A sorted list with bisect is simple but $O(n)$ per insert. No composition gives all four in $O(1)$ for arbitrary values, since that would sort by comparisons in $O(n)$.' }],
        rubric: ['Dict + heap with lazy deletion.', 'Tree alternative.', 'Lower-bound argument.'] },
      { id: 'con-amortized', question: 'What is the difference between expected, amortized and worst-case $O(1)$? Give an example of each from this chapter.',
        modelAnswer: [{ t: 'p', text: 'Worst case: every call is bounded (unlinking a held node). Expected: bounded on average over hashing or randomness (any dict lookup). Amortized: a sequence of $m$ calls costs $O(m)$ although single calls may be expensive (dropping stale candidates in first-unique; list appends).' }],
        rubric: ['Three definitions.', 'One correct example each.'] },
    ],
    codingExercises: [
      { id: 'ex-minqueue', prompt: [{ t: 'p', text: 'Write class `MinQueue` with `push(x)`, `pop()` (oldest) and `get_min()`, all amortized $O(1)$, using two min stacks.' }],
        starterCode: `class MinQueue:
    pass  # your code here

def run(ops):
    q = MinQueue()
    return [getattr(q, name)(*args) for name, *args in ops]`,
        solution: `class MinQueue:
    def __init__(self):
        self.inbox, self.outbox = [], []       # entries (value, min of stack so far)

    def _push(self, stack, x):
        stack.append((x, min(x, stack[-1][1]) if stack else x))

    def push(self, x):
        self._push(self.inbox, x)

    def pop(self):
        if not self.outbox:                    # reverse the inbox
            while self.inbox:
                self._push(self.outbox, self.inbox.pop()[0])
        return self.outbox.pop()[0]

    def get_min(self):
        return min(s[-1][1] for s in (self.inbox, self.outbox) if s)

def run(ops):
    q = MinQueue()
    return [getattr(q, name)(*args) for name, *args in ops]`,
        tests: [
          { input: 'run([("push", 3), ("push", 1), ("push", 2), ("get_min",), ("pop",), ("get_min",), ("pop",), ("get_min",)])', expected: '[None, None, None, 1, 3, 1, 1, 2]' },
          { input: 'run([("push", 1), ("pop",), ("push", 5), ("get_min",)])', expected: '[None, 1, None, 5]' },
        ] },
      { id: 'ex-bag', prompt: [{ t: 'p', text: 'Extend the randomized set to allow duplicates: `insert(x)` returns `True` if `x` was absent, `remove(x)` removes **one** copy and returns whether there was one, and `get_random()` picks every copy with equal probability. All $O(1)$.' }],
        starterCode: `import random

class Bag:
    pass  # your code here

def run(ops):
    b = Bag()
    return [getattr(b, name)(*args) for name, *args in ops]`,
        solution: `import random

class Bag:
    def __init__(self):
        self.items, self.pos = [], {}          # pos[x] = set of indices of x

    def insert(self, x):
        new = x not in self.pos
        self.pos.setdefault(x, set()).add(len(self.items))
        self.items.append(x)
        return new

    def remove(self, x):
        if x not in self.pos:
            return False
        i = self.pos[x].pop()
        last = self.items.pop()
        end = len(self.items)
        if i < end:                            # move the last element into the hole
            self.items[i] = last
            self.pos[last].add(i)
            self.pos[last].discard(end)
        if not self.pos[x]:
            del self.pos[x]
        return True

    def get_random(self):
        return random.choice(self.items)

def run(ops):
    b = Bag()
    return [getattr(b, name)(*args) for name, *args in ops]`,
        tests: [
          { input: 'run([("insert", 1), ("insert", 1), ("insert", 2), ("remove", 1), ("remove", 1), ("remove", 1), ("get_random",)])', expected: '[True, False, True, True, True, False, 2]' },
          { input: 'run([("insert", 4), ("insert", 4), ("remove", 4), ("get_random",), ("remove", 4), ("insert", 4)])', expected: '[True, False, True, 4, True, True]' },
        ] },
      { id: 'ex-delete', prompt: [{ t: 'p', text: 'Write an `OrderedDict` LRU cache with an extra operation `delete(key)` that returns whether the key was present. `capacity` ≥ 1.' }],
        starterCode: `class Cache:
    pass  # your code here

def run(capacity, ops):
    c = Cache(capacity)
    return [getattr(c, name)(*args) for name, *args in ops]`,
        solution: `from collections import OrderedDict

class Cache:
    def __init__(self, capacity):
        self.capacity, self.data = capacity, OrderedDict()

    def get(self, key):
        if key not in self.data:
            return -1
        self.data.move_to_end(key)
        return self.data[key]

    def put(self, key, value):
        if key in self.data:
            self.data.move_to_end(key)
        self.data[key] = value
        if len(self.data) > self.capacity:
            self.data.popitem(last=False)

    def delete(self, key):
        if key not in self.data:               # a stored value may itself be None
            return False
        del self.data[key]
        return True

def run(capacity, ops):
    c = Cache(capacity)
    return [getattr(c, name)(*args) for name, *args in ops]`,
        tests: [
          { input: 'run(2, [("put", 1, 0), ("put", 2, 2), ("delete", 1), ("delete", 1), ("put", 3, 3), ("get", 2), ("get", 3)])', expected: '[None, None, True, False, None, 2, 3]' },
          { input: 'run(1, [("put", 1, None), ("delete", 1), ("delete", 1)])', expected: '[None, True, False]' },
        ] },
    ],
    masteryChallenge: {
      id: 'data-structure-design/expiring-cache', title: 'An LRU cache with expiry', level: 'interview', patterns: ['design', 'linked-list', 'top-k'],
      statement: [
        { t: 'p', text: 'Design a cache of `capacity` ≥ 1 with `put(key, value, ttl, now)` and `get(key, now)`. An entry is alive while `now` < time of its last put + `ttl`; `get` returns its value or −1. A `put` into a cache that holds `capacity` **alive** other keys evicts the least recently used one; expired entries never take up space. A successful `get` and every `put` are uses. `now` never decreases.' },
        { t: 'p', text: 'Each operation must be $O(log c)$ amortized for capacity $c$, and **memory must stay $O(c)$** however often the same key is written. State your invariants and prove both bounds.' },
      ],
      examples: [{ input: 'capacity = 2, ops = [("put", "a", 1, 10, 0), ("put", "b", 2, 3, 1), ("get", "a", 2), ("put", "c", 3, 10, 5), ("get", "a", 6), ("get", "b", 6), ("get", "c", 6)]', output: '[None, None, 1, None, 1, -1, 3]', explanation: 'At time 5, b has expired, so c fits without evicting a.' }],
      constraints: ['At most $2 · 10⁵$ operations.', '$ttl ≥ 1$'],
      hints: [
        'LRU order answers "whom to evict", not "who has expired".',
        'Which structure gives the entry that expires first?',
        'A heap of (expiry, key) with lazy deletion. Rebuild it from the live entries when it grows past $2c$.',
      ],
      bruteForce: {
        idea: 'A list in order of use, filtered before every operation.',
        code: `class ExpiringCache:
    def __init__(self, capacity):
        self.capacity, self.rows = capacity, []    # [key, value, expiry], oldest first

    def _take(self, key, now):
        self.rows = [r for r in self.rows if r[2] > now]
        for i, row in enumerate(self.rows):
            if row[0] == key:
                return self.rows.pop(i)
        return None

    def get(self, key, now):
        row = self._take(key, now)
        if row is None:
            return -1
        self.rows.append(row)
        return row[1]

    def put(self, key, value, ttl, now):
        if self._take(key, now) is None and len(self.rows) == self.capacity:
            self.rows.pop(0)
        self.rows.append([key, value, now + ttl])

def run(capacity, ops):
    c = ExpiringCache(capacity)
    return [getattr(c, name)(*args) for name, *args in ops]`,
        time: '$O(c)$ per operation', space: '$O(c)$',
      },
      optimized: {
        idea: '`OrderedDict` for recency, a heap for expiry, compaction of the heap.',
        code: `from collections import OrderedDict
from heapq import heapify, heappop, heappush

class ExpiringCache:
    def __init__(self, capacity):
        self.capacity = capacity
        self.data = OrderedDict()          # key -> (value, expiry), oldest use first
        self.queue = []                    # (expiry, key), may contain stale pairs

    def _purge(self, now):
        while self.queue and self.queue[0][0] <= now:
            expiry, key = heappop(self.queue)
            if key in self.data and self.data[key][1] == expiry:
                del self.data[key]         # the pair was still current

    def get(self, key, now):
        self._purge(now)
        if key not in self.data:
            return -1
        self.data.move_to_end(key)
        return self.data[key][0]

    def put(self, key, value, ttl, now):
        self._purge(now)
        if key in self.data:
            self.data.move_to_end(key)
        elif len(self.data) == self.capacity:
            self.data.popitem(last=False)
        self.data[key] = (value, now + ttl)
        heappush(self.queue, (now + ttl, key))
        if len(self.queue) > 2 * self.capacity:          # drop stale pairs
            self.queue = [(e, k) for k, (_, e) in self.data.items()]
            heapify(self.queue)

def run(capacity, ops):
    c = ExpiringCache(capacity)
    return [getattr(c, name)(*args) for name, *args in ops]`,
        time: '$O(log c)$ amortized', space: '$O(c)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Invariants** between operations: (1) `data` holds at most $c$ entries in order of last use; (2) for every entry in `data`, the pair (its expiry, its key) is in the heap; (3) the heap holds at most $2c$ pairs.' },
        { t: 'p', text: '**Purge** pops all pairs with expiry $≤ now$. By (2) every expired entry has such a pair and is deleted. A popped pair deletes only if the expiry still matches, so an entry that was rewritten with a later time survives its old pair; that new pair is still in the heap. Afterwards `data` contains exactly the alive entries: since `now` never decreases, a removed entry is never needed again. Then `get` and the eviction rule are those of a plain LRU cache.' },
        { t: 'p', text: '**put** records the new pair (2) and compacts if the heap exceeds $2c$: the rebuilt heap has one pair per entry, at most $c$, so (2) and (3) hold.' },
        { t: 'p', text: '**Cost.** Each pushed pair is popped at most once: $O(log c)$ each. A compaction costs $O(c)$ and happens only when more than $2c$ pairs are present after having been at most $c$ after the previous one, so at least $c$ puts lie between two compactions: $O(1)$ per put amortized. Keys must be comparable with each other for equal expiry times.' },
      ],
      tests: [
        { input: 'run(2, [("put", "a", 1, 10, 0), ("put", "b", 2, 3, 1), ("get", "a", 2), ("put", "c", 3, 10, 5), ("get", "a", 6), ("get", "b", 6), ("get", "c", 6)])', expected: '[None, None, 1, None, 1, -1, 3]' },
        { input: 'run(1, [("put", "a", 1, 2, 0), ("put", "a", 2, 9, 1), ("get", "a", 3), ("get", "a", 10)])', expected: '[None, None, 2, -1]' },
        { input: 'run(2, [("put", "a", 1, 9, 0), ("put", "b", 2, 9, 0), ("get", "a", 1), ("put", "c", 3, 9, 2), ("get", "b", 3), ("get", "a", 3)])', expected: '[None, None, 1, None, -1, 1]' },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      '**Method:** list the operations and costs; choose a structure for the hardest; add one for what it cannot do; state invariants; prove each operation keeps them; test against a slow model.',
      '**LRU:** dict key → node, doubly linked list in order of use with two sentinels; or `OrderedDict` with `move_to_end` and `popitem(last=False)`.',
      '**LFU:** key → [value, uses], one ordered group per count, `low`; counts grow by one, so `low` never needs a search (until you add delete).',
      '**Min stack:** store the minimum for every height; nothing below an entry can change.',
      '**Randomized set:** list + index dict; delete by moving the last element into the hole.',
      '**First unique:** ordered set of unique values, or counts plus a queue cleaned lazily.',
      '**Name the bound:** worst case, amortized or expected.',
    ],
    complexity: [
      { operation: 'LRU / LFU get, put', average: '$O(1)$', space: '$O(capacity)$', why: 'Dict lookups and pointer changes.' },
      { operation: 'min stack', worst: '$O(1)$ amortized', space: '$O(n)$', why: 'Ends of two lists.' },
      { operation: 'randomized set', average: '$O(1)$', space: '$O(n)$', why: 'Index dict and swap with the last.' },
      { operation: 'first unique', average: '$O(1)$ amortized', space: '$O(n)$', why: 'Each candidate leaves once.' },
    ],
    templates: [
      { id: 'tpl-dll', title: 'Doubly linked list with sentinels (LRU core)', code: `class Node:
    def __init__(self, key=None, value=None):
        self.key, self.value = key, value
        self.prev = self.next = self

def unlink(node):
    node.prev.next, node.next.prev = node.next, node.prev

def push_front(root, node):          # one circular sentinel: root.prev is the oldest
    node.prev, node.next = root, root.next
    root.next.prev = node
    root.next = node` },
      { id: 'tpl-swap', title: 'Delete from a list by index map', code: `def remove(items, pos, x):           # items[pos[v]] == v, no duplicates
    i = pos.pop(x)
    last = items.pop()
    if i < len(items):
        items[i] = last
        pos[last] = i` },
    ],
  },

  flashcards: [
    { id: 'fc-lru', front: 'The two structures of an LRU cache?', back: 'Dict key → node, and a doubly linked list in order of use.' },
    { id: 'fc-key', front: 'Why does an LRU node store its key?', back: 'Eviction starts at the list end and must delete the dict entry.' },
    { id: 'fc-od', front: 'LRU with `OrderedDict`: the two calls?', back: '`move_to_end(key)` on a use, `popitem(last=False)` to evict.' },
    { id: 'fc-lfu', front: 'How does LFU find the victim in O(1)?', back: 'Oldest key of the group `low`; counts only grow by one, and a new key resets `low` to 1.' },
    { id: 'fc-min', front: 'Min stack invariant?', back: '`mins[i] = min(values[:i + 1])`.' },
    { id: 'fc-rand', front: 'O(1) removal in a randomized set?', back: 'Move the last element into the hole and update its index.' },
    { id: 'fc-unique', front: 'Why is discarding a repeated candidate safe?', back: 'Counts never fall, so it can never be unique again.' },
    { id: 'fc-bounds', front: 'Expected vs amortized?', back: 'Expected: averaged over hashing or randomness. Amortized: averaged over a sequence of operations.' },
  ],
};
