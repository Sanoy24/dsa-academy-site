// Chapter 13 · Dynamic Arrays. Data only (schema v1): no functions, no markup.
export default {
  schemaVersion: 1,
  id: 'dynamic-arrays',

  // A — objectives
  objectives: [
    'Explain why a fixed array cannot simply "grow", and describe the resize step: allocate a larger block, copy, release the old one.',
    'Prove that growing by a constant amount makes $n$ appends cost $Θ(n²)$, while growing by a constant factor $r > 1$ makes them cost $O(n)$, with fewer than $r/(r − 1) · n$ copies.',
    'Implement a dynamic array with `append`, `pop`, `get`, `set`, `insert` and `delete`, including a shrinking rule that cannot thrash.',
    'State the cost of each operation as best, worst and amortized, and explain why one append can take $O(n)$ even though appends are "$O(1)$".',
    'Read CPython\'s actual growth policy (about 1.125×) from `sys.getsizeof`, and connect it to the measured copy counts.',
    'Choose between appending, preallocating and building with a comprehension, and say what each costs.',
    'Compare growth factors (2 versus 1.5 versus 1.125), and describe how to remove the occasional long pause (incremental copying). [Advanced]',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'arrays': 'Capacity versus size, the address formula, shifting costs for `insert` and `delete`, and the fact that an array\'s block has a fixed number of slots. This chapter removes that last limitation.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'A restaurant seats a party of four at a table for four. Two more friends arrive. The waiter cannot stretch the table: the tables around it are taken. The only move is to find a bigger free table elsewhere, walk everyone over, and give the old table back. If a seventh friend arrives a minute later and the new table seats exactly six, the whole party moves again.' },
    { t: 'p', text: 'A sensible waiter moves the party to a table **much** bigger than needed right now, so that the next several arrivals sit down without a move. That one decision, *how much bigger*, separates a list that appends a million items in milliseconds from one that takes minutes. This chapter is about making that decision correctly and proving that it works.' },
    { t: 'p', text: 'A **dynamic array** is an array that grows (and optionally shrinks) by itself. Python\'s `list`, Java\'s `ArrayList`, C++\'s `std::vector`, Go\'s slices and JavaScript\'s arrays are all dynamic arrays. You have used `append` hundreds of times; here you build it yourself.' },
    { t: 'predict', prompt: 'A dynamic array starts with capacity 1 and doubles its capacity whenever it is full. After 1,000 appends, how many times has it resized (allocated a new block)?', accept: ['10', 'ten'], numeric: true, placeholder: 'number of resizes', explain: '**10 times.** The capacity goes 1 → 2 → 4 → … → 1024: one resize each time an append finds the array full, at sizes 1, 2, 4, …, 512. That is $⌈log₂ 1000⌉ = 10$ resizes for 1,000 appends. Resizes are rare because each one doubles the room.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'resize', title: 'The problem: an array cannot grow in place', label: 'essential',
      blocks: [
        { t: 'p', text: 'An array is one contiguous block of fixed capacity ([Arrays](#arrays)). When it is full and another element arrives, the memory just after the block usually belongs to something else, so the block cannot be extended. The only general solution is the **resize**:' },
        { t: 'list', ordered: true, items: [
          'Allocate a new, larger block of capacity $c\'$.',
          'Copy the $n$ existing elements into the first $n$ slots of the new block.',
          'Release the old block, and write the new element into slot $n$.',
        ] },
        { t: 'p', text: 'A **dynamic array** wraps an ordinary array and does this automatically. It stores three things: the current block, its **capacity** $c$ (slots allocated) and its **size** $n$ (slots in use, always $n ≤ c$). An append writes into slot $n$ if $n < c$, which costs $O(1)$; otherwise it resizes first, which costs $O(n)$ for the copy.' },
        { t: 'figure', diagram: { kind: 'array', values: [10, 20, 30, 40, 50, '·', '·', '·'], pointers: { 'new: size 5': 4 }, highlight: [0, 1, 2, 3] }, caption: 'Appending 50 to a full array of capacity 4: a block of capacity 8 is allocated, the four old elements (highlighted) are copied across, then 50 is written into slot 4. The next three appends need no copying at all.' },
        { t: 'p', text: 'So every append is cheap *except* the ones that trigger a resize. Whether `append` is fast overall depends entirely on **how often** resizes happen and **how much** each copies, which is decided by the growth policy.' },
      ],
    },
    {
      id: 'growth', title: 'Growth policy: add a constant or multiply by a factor?', label: 'essential',
      blocks: [
        { t: 'p', text: 'Count the total work of $n$ appends into an initially empty array. Each append writes one element: $n$ writes. On top of that, each resize copies every element present. The question is how many copies all the resizes add up to.' },
        { t: 'h', text: 'Constant growth: c → c + k' },
        { t: 'p', text: 'Suppose each resize adds $k$ slots (with $k = 1$, the array grows by exactly one slot every time). Starting from capacity $k$, resizes happen at sizes $k, 2k, 3k, …$, copying $k, 2k, 3k, …$ elements. For $n$ appends there are about $n/k$ resizes, and the copies total:' },
        { t: 'formula', text: 'k + 2k + 3k + … + (n/k)k = k · (n/k)(n/k + 1)/2 ≈ n²/(2k)', caption: 'Constant growth: $Θ(n²/k)$ copies. Any fixed $k$, even $k = 1000$, only divides the quadratic by a constant.' },
        { t: 'p', text: 'This is the counterexample to "grow by a fixed amount": it makes each append cost $Θ(n/k)$ on average, which is $Θ(n)$ for a constant $k$. Measured with the hand-written class of this chapter and $k = 100$: 20,000 appends took 0.20 s, 40,000 took 0.84 s and 80,000 took 3.3 s. Doubling $n$ quadrupled the time: quadratic.' },
        { t: 'h', text: 'Geometric growth: c → r · c' },
        { t: 'p', text: 'Now suppose each resize **multiplies** the capacity by a constant factor $r > 1$, for example $r = 2$. Starting from capacity 1, the capacities are $1, 2, 4, 8, …$ and resizes copy $1, 2, 4, …$ elements. For $n$ appends the last resize copies fewer than $n$ elements, so the copies form a geometric series whose largest term is below $n$:' },
        { t: 'formula', text: '1 + 2 + 4 + … + 2ᵏ < 2 · 2ᵏ ≤ 2n    (where 2ᵏ < n is the last capacity copied)', caption: 'Doubling: fewer than $2n$ copies in total for $n$ appends.' },
        { t: 'p', text: 'Total work for $n$ appends: $n$ writes plus fewer than $2n$ copies, **fewer than $3n$ operations**, so the average cost per append is less than 3: $O(1)$. Measured with $r = 2$: 20,000 appends 0.011 s, 40,000 0.020 s, 80,000 0.045 s. Doubling $n$ doubled the time: linear. Worked example 4 proves the general bound: for any factor $r > 1$, fewer than $r/(r − 1) · n$ copies.' },
        { t: 'table', head: ['Policy', 'Resizes for $n = 10⁶$', 'Elements copied', 'Copies per append'], rows: [
          ['$c → c + 1$', '999,999', '≈ $5.0 × 10¹¹$', '≈ 500,000'],
          ['$c → c + 100$', '10,000', '≈ $5.0 × 10⁹$', '≈ 5,000'],
          ['$c → 1.5c$ (rounded up)', '33', '2,099,719', '2.1'],
          ['$c → 2c$', '20', '1,048,575', '1.05'],
        ], caption: 'Simulated copy counts for one million appends from capacity 1. The constant-growth rows are $Θ(n²)$; the geometric rows are $Θ(n)$, and the constant depends on $r$.' },
      ],
    },
    {
      id: 'amortized', title: 'Amortized O(1): cheap on average over any sequence', label: 'essential',
      blocks: [
        { t: 'p', text: 'With geometric growth, **one** append can cost $Θ(n)$ (the one that triggers a resize), but **any sequence** of $n$ appends costs $O(n)$ in total. We say `append` takes **$O(1)$ amortized time**: the total cost of the sequence, divided by its length, is bounded by a constant.' },
        { t: 'callout', tone: 'warning', title: 'Amortized is not "average case"', blocks: [
          { t: 'p', text: '"Average case" ([Chapter 7](#asymptotic-notation)) averages over random inputs, and a bad input can still be slow. "Amortized" involves no probability at all: it is a **worst-case guarantee for the whole sequence**. No sequence of $n$ appends, however chosen, costs more than $3n$ operations with doubling. The expensive steps are paid for by the cheap ones around them.' },
        ] },
        { t: 'p', text: 'The amortized bound does not make the expensive append disappear. In CPython, appending ten million integers one by one, the slowest single `append` took **48 ms** (at about 9.9 million elements, a resize), while a typical one takes tens of nanoseconds. For a batch job that is irrelevant; for a game frame or an audio callback that must finish in a few milliseconds, it matters. The advanced section shows how to remove the pause.' },
        { t: 'p', text: 'This chapter proves the bound by counting directly. [Amortized Analysis](#amortized-analysis), the next chapter, gives three general methods (aggregate, accounting and potential) and applies them to this array and to other structures.' },
      ],
    },
    {
      id: 'shrinking', title: 'Shrinking without thrashing', label: 'essential',
      blocks: [
        { t: 'p', text: 'After many `pop`s, a dynamic array may be using a small fraction of a huge block. To return memory, it can **shrink**: allocate a smaller block and copy the remaining elements. The obvious rule, "halve the capacity when the array becomes half full", is wrong.' },
        { t: 'callout', tone: 'counterexample', title: 'Halving at one half thrashes', blocks: [
          { t: 'p', text: 'Take capacity 8 holding 8 elements. **Append:** full, so grow to 16 and copy 8; size 9. **Pop:** size 8, which is half of 16, so shrink to 8 and copy 8. **Append:** full again, grow and copy 8. Alternating append and pop at this boundary makes **every** operation copy $n/2$ elements: $Θ(n)$ per operation, forever.' },
        ] },
        { t: 'p', text: 'The fix is to leave a gap between the growth point and the shrink point. **Grow when full (double); shrink when the array is a quarter full (halve).** After either kind of resize the array is exactly half full, so at least $c/4$ operations must happen before the next resize of either kind, and those operations pay for it: shrinking is also amortized $O(1)$. The next chapter proves this with a potential function.' },
        { t: 'table', head: ['Event', 'Size after', 'Capacity after', 'Operations until the next possible resize'], rows: [
          ['grow from $c$ to $2c$', '$c + 1$', '$2c$', 'about $c$ appends or $c/2$ pops'],
          ['shrink from $c$ to $c/2$', '$c/4$', '$c/2$', 'about $c/4$ appends or $c/8$ pops'],
        ], caption: 'With "double when full, halve at one quarter", every resize is followed by $Ω(c)$ cheap operations.' },
        { t: 'p', text: 'The general principle: **after a resize of capacity $c$, $Ω(c)$ operations must pass before the next one.** Any policy with that property (CPython\'s included, below) has $O(1)$ amortized append and pop.' },
      ],
    },
    {
      id: 'implementation', title: 'Building it: the DynamicArray class', label: 'essential',
      blocks: [
        { t: 'p', text: 'Listing 1 implements the full structure on top of a fixed-length Python list, which stands in for a raw block of memory: the class never calls `append` on its internal list, it only reads and writes slots and allocates new blocks with `[None] * capacity`. It counts every element it copies during a resize, so you can check the $< 2n$ bound yourself.' },
        { t: 'table', head: ['Method', 'What it does', 'Cost'], rows: [
          ['`get(i)`, `set(i, x)`', 'bounds check, then one slot', '$O(1)$'],
          ['`append(x)`', 'resize to $2c$ if full, then write slot $n$', '$O(1)$ amortized, $O(n)$ worst'],
          ['`pop()`', 'take slot $n − 1$; halve if a quarter full', '$O(1)$ amortized, $O(n)$ worst'],
          ['`insert(i, x)`', 'grow if full, shift $n − i$ right, write', '$O(n − i)$ plus amortized growth'],
          ['`delete(i)`', 'shift $n − i − 1$ left; maybe shrink', '$O(n − i)$ plus amortized shrink'],
        ] },
        { t: 'p', text: 'Note what dynamic growth does **not** change: inserting or deleting in the middle still shifts elements, exactly as in a fixed array. A dynamic array fixes the *capacity* problem, not the *shifting* problem.' },
      ],
    },
    {
      id: 'cpython', title: 'Python\'s list: growth by about 12.5%', label: 'essential',
      blocks: [
        { t: 'p', text: '`sys.getsizeof(a)` reports the bytes a list object uses, including its block of references (8 bytes each) but not the objects they point to. An empty list is 56 bytes on 64-bit CPython 3.13, so `(sys.getsizeof(a) − 56) // 8` is the capacity. Appending one element at a time, the capacity changes at these sizes:' },
        { t: 'table', head: ['Size reached', '1', '5', '9', '17', '25', '33', '41', '53', '65', '77', '93', '109', '129'], rows: [
          ['New capacity', '4', '8', '16', '24', '32', '40', '52', '64', '76', '92', '108', '128', '148'],
        ], caption: 'Measured on CPython 3.13. Early growth looks like doubling; later each step adds about one eighth.' },
        { t: 'p', text: 'The rule in CPython\'s source (`list_resize` in `Objects/listobject.c`) is: when the list must grow to `newsize`, allocate about `newsize + newsize // 8 + 6` slots, rounded down to a multiple of 4. That is a growth factor of about **1.125**, plus a small constant that matters for short lists. It is still geometric, so `append` is amortized $O(1)$, with a larger constant: the bound $r/(r − 1)$ gives fewer than $9n$ copies. Measured for $10⁶$ appends: 86 resizes, which would copy about **8.4 elements per append** if every resize moved the block. Often the C allocator can extend the block in place (`realloc`), so the real copying is lower still.' },
        { t: 'p', text: 'Why so small a factor? Python programs create millions of small lists, and a factor of 2 would leave up to half of every list\'s block empty. A factor of 1.125 wastes at most about 11% of the block, trading a few more copies for much less memory. **Shrinking:** CPython shrinks only when the size falls below half the capacity, and then to about $1.125 ×$ the size. That still leaves $Ω(n)$ operations between resizes, so `pop()` is amortized $O(1)$ as well.' },
        { t: 'h', text: 'Appending versus preallocating versus a comprehension' },
        { t: 'list', items: [
          '`[None] * n` and `list(range(n))` know the final size and allocate **exactly** $n$ slots once: no resizes, no spare capacity.',
          'Appending in a loop resizes $O(log n)$ times. Measured for $10⁶$ elements, filling a preallocated list by index (0.30 s) and appending (0.31 s) cost the same: the resizes are a negligible share once amortized. Choose by clarity.',
          'A list comprehension, `[i * i for i in range(n)]`, ran in 0.15 s: twice as fast, because the loop itself runs in specialized bytecode with no method lookup per element. Use it whenever the list is built in one expression.',
          '`a.extend(b)` grows once by `len(b)` (when the length is known) instead of once per element.',
        ] },
      ],
    },
    {
      id: 'when', title: 'Strengths, weaknesses and alternatives', label: 'essential',
      blocks: [
        { t: 'table', head: ['Strengths', 'Weaknesses'], rows: [
          ['$O(1)$ indexing, like any array', 'An individual append can take $O(n)$ (a resize)'],
          ['Amortized $O(1)$ append and pop at the end', 'Insert and delete in the middle are still $O(n)$'],
          ['No capacity to choose in advance', 'Spare capacity wastes memory: up to half the block with $r = 2$'],
          ['Contiguous: fast scans, cache-friendly', 'A resize moves elements, so pointers *into* the old block become invalid (in languages that have them)'],
        ] },
        { t: 'p', text: '**Use a dynamic array** as the default sequence: stacks ([Stacks](#stacks)), building results, buffers, adjacency lists, DP rows. **Prefer something else** when you need fast operations at the front (`collections.deque`), hard per-operation time limits (preallocate the maximum size, or use incremental copying), or many insertions in the middle (a linked list when you already hold the position, or a balanced tree for sorted data).' },
        { t: 'p', text: '**Real uses:** every Python list, `std::vector` in C++, `ArrayList` in Java, `Vec` in Rust, slices in Go, arrays in JavaScript. The resize-and-copy idea also governs hash tables, which grow by a factor when they get too full ([Inside a Hash Table](#hashing-internals)), and the same amortized argument proves their insertion is $O(1)$ on average.' },
      ],
    },
    {
      id: 'other-languages', title: 'Growth in other languages, and why the factor varies', label: 'advanced',
      blocks: [
        { t: 'table', head: ['Implementation', 'Growth factor (current versions)'], rows: [
          ['CPython `list`', '≈ 1.125, plus a small constant'],
          ['Java `ArrayList`', '1.5 (`old + old >> 1`)'],
          ['C++ `std::vector`', '2 in GCC and Clang\'s libraries, 1.5 in Microsoft\'s'],
          ['Go slices (`append`)', '2 up to 256 elements, then tapering towards 1.25'],
          ['Rust `Vec`', '2'],
        ], caption: 'All geometric, so all amortized $O(1)$. They differ in the memory-versus-copying trade-off.' },
        { t: 'p', text: '**The memory-reuse argument for factors below 2.** With $r = 2$, the blocks freed so far have sizes $1, 2, …, 2^(k−1)$, which sum to $2ᵏ − 1$: always smaller than the next request $2^(k+1)$, so the allocator can never satisfy a new request from the space the array itself released. With a factor below the golden ratio $φ ≈ 1.618$, the released blocks eventually add up to more than the next request, so (if they are adjacent) the space can be reused. That is one reason several libraries chose 1.5. It is a heuristic about allocators, not a complexity result: every $r > 1$ gives $O(1)$ amortized appends.' },
        { t: 'p', text: '**Go makes capacity visible**, which shows what a resize really does. A slice is a view (pointer, length, capacity) onto a backing array, and `append` writes into the same array when there is room, or allocates a new one when there is not:' },
        { t: 'code', lang: 'go', code: `a := make([]int, 3, 4) // length 3, capacity 4: [0 0 0]
b := append(a, 99)     // room left: b shares a's backing array
c := append(b, 100)    // full: c gets a new, larger array (a copy)
b[0] = 7               // a[0] is now 7 as well; c[0] is still 0` },
        { t: 'p', text: 'Python hides this by giving each list exactly one owner of its block, so a resize is invisible. In Go the aliasing is part of the language, and forgetting it is a classic bug.' },
      ],
    },
    {
      id: 'deamortize', title: 'Removing the pause: incremental copying', label: 'advanced',
      blocks: [
        { t: 'p', text: 'Amortized $O(1)$ allows an occasional $O(n)$ step. If every operation must be $O(1)$ in the **worst case**, the copying can be spread out: when the array becomes **half** full, allocate the next block (twice the size) immediately, and with every following append, copy **one** old element into it (and write the new element into both blocks). The old block has $c/2$ elements to copy and there are $c/2$ appends before it fills, so the copy is finished exactly when it is needed, and the switch to the new block costs nothing extra.' },
        { t: 'p', text: 'The price: two blocks are alive at once (about 1.5× the memory), every append does a few more writes, and the code is more complex. Real-time systems, some garbage collectors and some hash tables (incremental rehashing, as in the Redis database) use this idea. The *hard* practice problem implements it and checks that no append copies more than one element. One caveat specific to Python: `[None] * c` itself writes $c$ slots, so the measured guarantee is about element copies; in C, allocating memory does not touch it.' },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { diagram: { kind: 'array', values: [1, 2, 3, 4, '·', '·', '·', '·'], pointers: { size: 3 }, highlight: [4, 5, 6, 7] }, caption: 'Just after a resize from capacity 4 to 8: four elements copied, four empty slots (highlighted) available. The next four appends cost $O(1)$ each; the fifth triggers a resize copying 8.' },
    { diagram: { kind: 'tree', root: 'n', nodes: [
      { id: 'n', label: '≤n', children: ['h'] },
      { id: 'h', label: 'n/2', children: ['q'] },
      { id: 'q', label: 'n/4', children: ['e'] },
      { id: 'e', label: '…', children: ['o'] },
      { id: 'o', label: '1' },
    ] }, caption: 'The copies made by the resizes during $n$ appends with doubling, largest first: below $n$, then half that, a quarter, … down to 1. A halving chain sums to less than twice its first term: fewer than $2n$ copies in total.' },
    { diagram: { kind: 'array', values: [1, 2, '·', '·', '·', '·', '·', '·'], pointers: { 'size 2 = c/4': 1 }, highlight: [0, 1] }, caption: 'The quarter rule. Capacity 8 with 2 elements is a quarter full, so the array halves to capacity 4, leaving it exactly half full. In general a shrink from $c$ is followed by about $c/4$ appends or $c/8$ pops before the next resize.' },
  ],

  // F — code
  code: [
    {
      id: 'dynamic-array', title: 'A dynamic array with growth and shrinking',
      code: `class DynamicArray:
    """Doubles when full, halves when a quarter full."""

    def __init__(self):
        self.capacity = 1
        self.size = 0
        self.slots = [None] * self.capacity
        self.copies = 0                      # elements copied by resizes

    def _resize(self, new_capacity):
        new_slots = [None] * new_capacity    # allocate a new block
        for i in range(self.size):           # copy the elements across
            new_slots[i] = self.slots[i]
        self.copies += self.size
        self.slots = new_slots               # the old block is released
        self.capacity = new_capacity

    def get(self, i):
        if not 0 <= i < self.size:
            raise IndexError(i)
        return self.slots[i]

    def set(self, i, x):
        if not 0 <= i < self.size:
            raise IndexError(i)
        self.slots[i] = x

    def append(self, x):
        if self.size == self.capacity:
            self._resize(2 * self.capacity)
        self.slots[self.size] = x
        self.size += 1

    def pop(self):
        if self.size == 0:
            raise IndexError("pop from empty array")
        self.size -= 1
        x = self.slots[self.size]
        self.slots[self.size] = None
        if self.capacity > 1 and 4 * self.size <= self.capacity:
            self._resize(self.capacity // 2)
        return x

    def insert(self, i, x):
        if not 0 <= i <= self.size:
            raise IndexError(i)
        if self.size == self.capacity:
            self._resize(2 * self.capacity)
        for j in range(self.size, i, -1):    # shift right, from the end
            self.slots[j] = self.slots[j - 1]
        self.slots[i] = x
        self.size += 1

    def delete(self, i):
        if not 0 <= i < self.size:
            raise IndexError(i)
        x = self.slots[i]
        for j in range(i, self.size - 1):    # shift left, from the gap
            self.slots[j] = self.slots[j + 1]
        self.size -= 1
        self.slots[self.size] = None
        if self.capacity > 1 and 4 * self.size <= self.capacity:
            self._resize(self.capacity // 2)
        return x

    def to_list(self):
        return [self.slots[i] for i in range(self.size)]

a = DynamicArray()
for x in range(9):
    a.append(x)
print(a.size, a.capacity, a.copies)  # 9 16 15
for _ in range(6):
    a.pop()
print(a.to_list(), a.capacity)       # [0, 1, 2] 8
a.insert(1, 99)
print(a.to_list(), a.delete(0))      # [0, 99, 1, 2] 0`,
      walkthrough: [
        { lines: [4, 8], text: 'Start with capacity 1 and no elements. `copies` is instrumentation: it lets you check the claim that $n$ appends copy fewer than $2n$ elements.' },
        { lines: [10, 16], text: 'The resize is the whole idea: a new block, a loop that copies `size` elements ($O(n)$), then the old block is dropped (Python frees it when nothing refers to it).' },
        { lines: [18, 26], text: 'Indexing is unchanged from a fixed array: check against `size` (not `capacity`), then one slot. $O(1)$.' },
        { lines: [28, 32], text: 'Append. If full, double first; then write slot `size`. The doubling is what makes the total copying over $n$ appends a geometric series, below $2n$.' },
        { lines: [34, 42], text: 'Pop removes the last element and clears its slot. Then the **quarter rule**: if the array is at most a quarter full, halve it. After halving it is half full, so no immediate regrowth can happen. Halving at one half instead would thrash (Section D).' },
        { lines: [44, 52], text: 'Insertion grows first if needed, then shifts exactly as in a fixed array. Growth does not remove the $O(n − i)$ shifting cost.' },
        { lines: [54, 64], text: 'Deletion shifts left from the gap, then applies the same shrink rule as `pop`.' },
        { lines: [69, 77], text: '9 appends: capacity 1 → 2 → 4 → 8 → 16, copying $1 + 2 + 4 + 8 = 15$ elements, below $2 × 9 = 18$. Six pops: at size 4, $4 × 4 ≤ 16$, so the capacity halves to 8; at size 3, $12 ≤ 8$ is false, so it stays 8. Then an insert and a delete in the middle.' },
      ],
      tests: [
        { input: '(lambda a: ([a.append(i) for i in range(9)], (a.size, a.capacity, a.copies))[-1])(DynamicArray())', expected: '(9, 16, 15)' },
        { input: '(lambda a: ([a.append(i) for i in range(1000)], a.copies < 2 * 1000)[-1])(DynamicArray())', expected: 'True' },
        { input: '(lambda a: ([a.append(i) for i in range(5)], a.insert(0, -1), a.delete(3), a.to_list())[-1])(DynamicArray())', expected: '[-1, 0, 1, 3, 4]' },
        { input: '(lambda a: ([a.append(i) for i in range(8)], [a.pop() for _ in range(8)], (a.size, a.capacity))[-1])(DynamicArray())', expected: '(0, 1)' },
      ],
    },
    {
      id: 'growth-policies', title: 'Counting copies under different growth policies',
      code: `def total_copies(n, grow):
    """Copies made by n appends from capacity 1, where grow(c) is the new capacity."""
    capacity, size, copies = 1, 0, 0
    for _ in range(n):
        if size == capacity:
            copies += size              # a resize copies every element
            capacity = grow(capacity)
        size += 1
    return copies

double = lambda c: 2 * c
one_and_half = lambda c: max(c + 1, (3 * c + 1) // 2)   # 1.5c rounded up
plus_100 = lambda c: c + 100

for n in (1_000, 10_000, 100_000):
    print(n, total_copies(n, double), total_copies(n, one_and_half),
          total_copies(n, plus_100))
# 1000 1023 2120 4510
# 10000 16383 24261 495100
# 100000 131071 276492 49951000`,
      walkthrough: [
        { lines: [1, 9], text: 'A simulation that tracks only numbers, not elements: each resize adds `size` to the copy count. It runs in $O(n)$ whatever the policy, so it can price policies that would be far too slow to run for real.' },
        { lines: [11, 13], text: 'Three policies. `(3 * c + 1) // 2` is $1.5c$ rounded **up** (the proof in worked example 4 assumes the capacity grows by at least the factor); `max(c + 1, …)` makes sure capacity 1 grows to 2.' },
        { lines: [15, 20], text: 'Read the columns as $n$ grows tenfold. Doubling and 1.5× grow about tenfold (linear: fewer than $2n$ and $3n$). The `+100` column grows about a hundredfold (quadratic, $≈ n²/200$).' },
      ],
      tests: [
        { input: 'total_copies(9, lambda c: 2 * c)', expected: '15' },
        { input: 'total_copies(1, lambda c: 2 * c)', expected: '0' },
        { input: 'total_copies(10, lambda c: c + 1)', expected: '45' },
        { input: 'all(total_copies(n, lambda c: 2 * c) < 2 * n for n in range(1, 2000))', expected: 'True' },
      ],
    },
    {
      id: 'watch-cpython', title: 'Watching a Python list grow',
      code: `import sys

def capacity(a):
    """Slots allocated by a list (64-bit CPython: 8 bytes per reference)."""
    return (sys.getsizeof(a) - sys.getsizeof([])) // 8

a = []
changes = []
for i in range(130):
    before = capacity(a)
    a.append(i)
    if capacity(a) != before:
        changes.append((len(a), capacity(a)))
print(changes)
# [(1, 4), (5, 8), (9, 16), (17, 24), (25, 32), (33, 40), (41, 52),
#  (53, 64), (65, 76), (77, 92), (93, 108), (109, 128), (129, 148)]

print(capacity([None] * 10), capacity(list(range(10))))   # 10 10`,
      walkthrough: [
        { lines: [3, 5], text: '`sys.getsizeof` counts the list object and its block of references, not the objects referenced. Subtracting an empty list\'s size and dividing by 8 gives the capacity. This depends on CPython\'s layout; it is a measuring trick, not something to use in real code.' },
        { lines: [7, 16], text: 'Each tuple is (size that triggered growth, new capacity). The steps grow: +4, +8, +8, +8, …, +16, +20: roughly one eighth of the size each time, which is geometric with $r ≈ 1.125$.' },
        { lines: [18, 18], text: 'When the final size is known up front, CPython allocates exactly that many slots: no spare capacity.' },
      ],
      tests: [
        { input: 'capacity([None] * 10)', expected: '10' },
        { input: 'changes[:3]', expected: '[(1, 4), (5, 8), (9, 16)]' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: '`get(i)`, `set(i, x)`', best: '$O(1)$', worst: '$O(1)$', space: '$O(1)$', why: 'An ordinary array access via the address formula.' },
      { operation: '`append(x)`', best: '$O(1)$', average: '$O(1)$ amortized', worst: '$O(n)$', space: '$O(n)$ during a resize', why: 'Usually a write into a free slot. When full, a resize copies all $n$ elements. With geometric growth, $n$ appends copy fewer than $r/(r − 1) · n$ elements in total, so the amortized cost is $O(1)$. The resize briefly holds two blocks.' },
      { operation: '`pop()` with the quarter rule', best: '$O(1)$', average: '$O(1)$ amortized', worst: '$O(n)$', space: '$O(1)$', why: 'A shrink copies the remaining $c/4$ elements, but it leaves the array half full, so $Ω(c)$ cheap operations must precede the next resize.' },
      { operation: '`insert(i, x)`, `delete(i)`', best: '$O(1)$ at the end', worst: '$O(n)$', space: '$O(1)$', why: '$n − i$ elements shift, as in any array; the occasional resize adds only amortized $O(1)$.' },
      { operation: '$n$ appends with constant growth $c → c + k$', worst: '$Θ(n²/k)$', space: '$O(n)$', why: 'Resizes at $k, 2k, 3k, …$ copy $k + 2k + … ≈ n²/(2k)$ elements.' },
      { operation: '$n$ appends with geometric growth $c → rc$', worst: '$Θ(n)$', space: '$O(n)$', why: 'The copies form a geometric series whose largest term is below $n$: total $< r/(r − 1) · n$.' },
      { operation: 'Memory', worst: '$c ≤ r · n$ after growth; $c ≤ 4n$ with the quarter rule', space: '', why: 'Right after growing, the array is $1/r$ full. The quarter rule keeps it at least a quarter full (once it holds more than one element).' },
    ],
    notes: [
      { t: 'p', text: '"Amortized" means: for **every** sequence of $m$ operations starting from an empty array, the total cost is $O(m)$. It is a worst-case statement about sequences, not an average over random inputs. A single operation can still be $O(n)$.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Tracing nine appends with doubling', level: 'beginner',
      problem: [
        { t: 'p', text: 'Starting from capacity 1, append 9 elements to a doubling dynamic array. List each resize, count the copies, and compare the total work with $3n$.' },
      ],
      steps: [
        { text: '**Append 1:** size 0 < capacity 1, write it. Size 1, capacity 1. No copy.' },
        { text: '**Append 2:** full. Resize to 2, copying 1 element. **Append 3:** full again; resize to 4, copying 2.', state: { kind: 'array', values: [1, 2, 3, '·'], pointers: { size: 2 } } },
        { text: '**Append 4:** fits. **Append 5:** full; resize to 8, copying 4. **Appends 6–8:** fit.', state: { kind: 'array', values: [1, 2, 3, 4, 5, 6, 7, 8], pointers: { size: 7 } } },
        { text: '**Append 9:** full; resize to 16, copying 8. Final: size 9, capacity 16.', state: { kind: 'array', values: [1, 2, 3, 4, 5, 6, 7, 8, 9, '·', '·', '·', '·', '·', '·', '·'], pointers: { size: 8 }, highlight: [0, 1, 2, 3, 4, 5, 6, 7] } },
        { text: '**Totals.** Copies: $1 + 2 + 4 + 8 = 15$, below $2n = 18$. Writes: 9. Total work: 24, below $3n = 27$. Four of the nine appends did extra work (appends 2, 3, 5, 9, the ones arriving at sizes 1, 2, 4, 8); the other five cost one write each.' },
      ],
      takeaway: 'Resizes happen at sizes 1, 2, 4, 8, …: only $⌈log₂ n⌉$ of them, and their copies sum to less than $2n$. That is why append is amortized $O(1)$.',
    },
    {
      title: 'Why growing by a constant is quadratic', level: 'easy',
      problem: [
        { t: 'p', text: 'A dynamic array starts at capacity 4 and grows by 4 slots when full. Count the copies for $n = 20$ appends, then find the general formula and compare with doubling.' },
      ],
      steps: [
        { text: '**Resizes** happen when size reaches the capacity: at sizes 4, 8, 12 and 16 (the 5th, 9th, 13th and 17th appends). Each copies the current size.' },
        { text: '**Copies for $n = 20$:** $4 + 8 + 12 + 16 = 40$. With doubling from capacity 4, the resizes would be at 4, 8 and 16: $4 + 8 + 16 = 28$. Not a dramatic difference yet.' },
        { text: '**General formula.** With growth $k$, the resizes copy $k, 2k, …, mk$ where $m = ⌈n/k⌉ − 1$ is the number of resizes. Sum: $k · m(m + 1)/2 ≈ k · (n/k)²/2 = n²/(2k)$.' },
        { text: '**At scale.** For $n = 10⁶$ and $k = 4$: about $1.25 × 10¹¹$ copies, hours of work in Python. Doubling: under $2 × 10⁶$. The ratio between them grows linearly with $n$: one policy is $Θ(n²)$, the other $Θ(n)$.' },
        { text: '**The intuition.** With constant growth, the gaps between resizes stay the same size ($k$ appends) while the cost of each resize keeps growing. With doubling, the gaps grow as fast as the cost: a resize that copies $c$ elements is followed by $c$ free appends, which is exactly enough to pay for it.' },
      ],
      takeaway: 'The growth must be **proportional to the current size**, so that the number of cheap appends between resizes grows as fast as the cost of a resize.',
    },
    {
      title: 'The thrashing counterexample and the quarter rule', level: 'medium',
      problem: [
        { t: 'p', text: 'An array has capacity 4 and holds 4 elements. The operations alternate: append, pop, append, pop, … Count the copies per operation under "halve when half full" and under "halve when a quarter full".' },
      ],
      steps: [
        { text: '**Halve at one half. Append:** full, so grow to 8 and copy 4; size 5.', state: { kind: 'array', values: ['a', 'b', 'c', 'd', 'e', '·', '·', '·'], pointers: { size: 4 } } },
        { text: '**Pop:** size 4, which is half of 8, so shrink to 4 and copy 4.', state: { kind: 'array', values: ['a', 'b', 'c', 'd'], pointers: { size: 3 } } },
        { text: '**Append:** full again: grow, copy 4. **Pop:** shrink, copy 4. Every operation copies $n$ elements. For $m$ alternating operations at size $n$, the total is $Θ(mn)$: the amortized cost per operation is $Θ(n)$, not $O(1)$.' },
        { text: '**Quarter rule.** Append: grow to 8, copy 4, size 5. Pop: size 4; is $4 × 4 ≤ 8$? No, so no shrink. Every further append/pop pair just moves between sizes 4 and 5 at no copying cost. A shrink only happens if the size drops to 2, after 3 pops in a row; a regrowth only on the 4th append in a row (sizes 6, 7, 8 fit).' },
        { text: '**The principle.** Thrashing happens when the shrink threshold equals the size right after growth. The quarter rule separates the two thresholds by a factor of 2 in each direction, so after any resize the array is half full and $Ω(c)$ operations must happen before the next resize.' },
      ],
      takeaway: 'Never shrink at the same fill level where you grow. Double when full, halve when a quarter full.',
    },
    {
      title: 'Proof: factor r gives fewer than r/(r − 1) · n copies', level: 'hard',
      problem: [
        { t: 'p', text: 'A dynamic array starts at capacity $c₀ ≥ 1$ and multiplies its capacity by $r > 1$ when full (rounding up to an integer). Prove that $n$ appends copy fewer than $r/(r − 1) · n$ elements in total, and check the bound against CPython\'s measured 8.4 copies per append.' },
      ],
      steps: [
        { text: '**Which resizes happen.** A resize copies the current capacity $C$ (the array is full), and it happens only when an append arrives at a full array. During $n$ appends the size never exceeds $n − 1$ before the last append, so every capacity copied satisfies $C ≤ n − 1 < n$.' },
        { text: '**Their sizes shrink geometrically going backwards.** List the copied capacities from the last resize backwards: $C₁ > C₂ > C₃ > …$. Each capacity is at least $r$ times the one before it (rounding up only makes it larger), so $C₂ ≤ C₁/r$, $C₃ ≤ C₁/r²$, and in general $C_j ≤ C₁/r^(j−1)$.' },
        { text: '**Sum.** Total copies $= C₁ + C₂ + … ≤ C₁ (1 + 1/r + 1/r² + …) = C₁ · 1/(1 − 1/r) = C₁ · r/(r − 1)$. Since $C₁ < n$, the total is less than $r/(r − 1) · n$. ∎' },
        { text: '**Plug in factors.** $r = 2$: fewer than $2n$. $r = 1.5$: fewer than $3n$. $r = 1.125$: fewer than $9n$. CPython measured 8.4 copies per append (counting every resize as a full copy), just under the bound of 9. Simulated $r = 1.5$ gave 2.1 per append, under 3; $r = 2$ gave 1.05, under 2. How close the total comes to the bound depends on where $n$ falls: just after a resize it is nearly reached (doubling, $n = 1025$: 2,047 copies, almost $2n$); just before one ($n = 10⁶$, just under $2²⁰$) it is about half.' },
        { text: '**The trade-off this exposes.** Memory: right after growing, only $1/r$ of the capacity is in use, so up to a fraction $(r − 1)/r$ is wasted: half for $r = 2$, a third for $1.5$, about 11% for $1.125$. Copies: $r/(r − 1)$ per append, which grows as $r → 1$. Every $r > 1$ gives $O(1)$ amortized time; the choice of $r$ moves cost between time and space.' },
      ],
      takeaway: 'The total copying is a geometric series dominated by its largest term, which is below $n$. The factor $r$ only changes the constant: time $r/(r − 1)$ per append against up to $(r − 1)/r$ wasted space.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'misconception', title: '"append is always O(1)"', blocks: [
      { t: 'p', text: 'It is $O(1)$ **amortized**. A single append that triggers a resize is $O(n)$: measured 48 ms for one append near ten million elements. Say "amortized $O(1)$" in interviews, and know when the difference matters (latency-critical loops).' },
    ] },
    { kind: 'misconception', title: '"Amortized means average over random inputs"', blocks: [
      { t: 'p', text: 'No randomness is involved. Amortized $O(1)$ means every sequence of $m$ operations costs $O(m)$ in the worst case. Average-case $O(1)$ (as for hash tables) can be broken by bad inputs; an amortized bound cannot.' },
    ] },
    { kind: 'mistake', title: 'Growing by a fixed amount', blocks: [
      { t: 'p', text: '`capacity += 1000` looks generous, but it makes $n$ appends cost $Θ(n²/1000)$: still quadratic. Growth must be proportional to the current capacity.' },
    ] },
    { kind: 'mistake', title: 'Shrinking at half full', blocks: [
      { t: 'p', text: 'Alternating append and pop at the boundary copies $n/2$ elements per operation. Shrink at a quarter (or any threshold strictly below $1/r$).' },
    ] },
    { kind: 'mistake', title: 'Checking indices against capacity instead of size', blocks: [
      { t: 'p', text: 'Slots between `size` and `capacity` exist but hold no element (or stale ones). `get(i)` must reject $i ≥ size$; otherwise it returns `None` or old data instead of raising `IndexError`.' },
    ] },
    { kind: 'edge-case', title: 'Capacity 1 and the factor 1.5', blocks: [
      { t: 'p', text: '`c * 3 // 2` is 1 when `c` is 1, so the array never grows: the next write goes past the end. Use `max(c + 1, c * 3 // 2)`, or start from a capacity of at least 2. Similarly, the shrink rule must keep capacity $≥ 1$.' },
    ] },
    { kind: 'edge-case', title: 'Popping from an empty array', blocks: [
      { t: 'p', text: 'Decrementing `size` below 0 makes the next index $−1$, which Python accepts silently as the last slot. Check `size == 0` first and raise, as `list.pop` does (`IndexError: pop from empty list`).' },
    ] },
    { kind: 'interview-pitfall', title: 'Forgetting that the middle is still O(n)', blocks: [
      { t: 'p', text: 'Dynamic growth solves the *capacity* problem only. `insert(0, x)` on a Python list is $O(n)$, not "amortized $O(1)$". Using a list as a queue with `pop(0)` is still $O(n)$ per operation: use `collections.deque`.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'stack', note: 'A dynamic array is the standard stack: push = `append`, pop = `pop()`, both amortized $O(1)$. [Stacks](#stacks) builds on this.' },
    { pattern: 'design', note: '"Design a structure with $O(1)$ amortized operations" questions (dynamic array, circular queue, LRU cache) all rely on resize-and-copy reasoning or a fixed ring buffer. The *interview* problem and the mastery challenge are two of them.' },
    { pattern: 'monotonic-stack', note: 'Monotonic stacks push and pop each element once; their $O(n)$ total is the same "count the whole sequence" argument used here for appends.' },
  ],

  // K — problems
  problems: [
    {
      id: 'dynamic-arrays/capacity-after', title: 'Capacity after n appends', level: 'beginner', patterns: ['design'],
      statement: [{ t: 'p', text: 'A dynamic array starts empty with capacity 1 and doubles its capacity whenever an append finds it full. Return its capacity after `n` appends.' }],
      examples: [
        { input: 'n = 0', output: '1' },
        { input: 'n = 5', output: '8', explanation: 'Capacities 1 → 2 → 4 → 8; the 5th append triggered the last resize.' },
        { input: 'n = 8', output: '8', explanation: 'The 8th append fills capacity 8 exactly; no resize yet.' },
      ],
      constraints: ['$0 ≤ n ≤ 10¹⁸$'],
      hints: [
        'Simulate the appends. Is that fast enough for $n = 10¹⁸$?',
        'The capacity is always a power of two. Which one?',
        'It is the smallest power of two that is at least $n$ (and 1 when $n = 0$). Double until it is big enough.',
      ],
      bruteForce: {
        idea: 'Simulate every append.',
        code: `def capacity_after(n):
    capacity, size = 1, 0
    for _ in range(n):
        if size == capacity:
            capacity *= 2
        size += 1
    return capacity`,
        time: '$O(n)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'The capacity is the smallest power of two that is at least n: double until it is.',
        code: `def capacity_after(n):
    capacity = 1
    while capacity < n:
        capacity *= 2
    return capacity`,
        time: '$O(log n)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: 'A resize happens exactly when an append finds `size == capacity`, so after $n$ appends the capacity is at least $n$ (everything fits). It is never more than needed: the last resize happened when the size was $capacity/2 < n$, so $capacity/2 < n ≤ capacity$. Starting from 1 and doubling, the capacity is always a power of two, and the unique power of two with $c/2 < n ≤ c$ is the smallest one $≥ n$. The loop finds it by doubling from 1. For $n = 0$ or $1$ it returns 1. ∎' },
        { t: 'p', text: 'The loop runs $⌈log₂ n⌉$ times: about 60 iterations for $n = 10¹⁸$, against $10¹⁸$ for the simulation. Python integers have no overflow, so doubling is safe at any size.' },
      ],
      tests: [
        { input: 'capacity_after(0)', expected: '1' },
        { input: 'capacity_after(5)', expected: '8' },
        { input: 'capacity_after(8)', expected: '8' },
        { input: 'capacity_after(1)', expected: '1' },
        { input: 'capacity_after(1000)', expected: '1024' },
      ],
    },
    {
      id: 'dynamic-arrays/total-copies', title: 'Total copies under doubling', level: 'easy', patterns: ['design'],
      statement: [{ t: 'p', text: 'For the same array (capacity 1, doubling when full), return the total number of elements copied by resizes during `n` appends. Then show that the answer is always less than $2n$.' }],
      examples: [
        { input: 'n = 1', output: '0' },
        { input: 'n = 9', output: '15', explanation: 'Resizes copy 1 + 2 + 4 + 8.' },
        { input: 'n = 8', output: '7', explanation: 'Resizes copy 1 + 2 + 4; the 8th append fits.' },
      ],
      constraints: ['$0 ≤ n ≤ 10¹⁸$'],
      hints: [
        'Simulate and add `size` at every resize.',
        'The copies are $1 + 2 + 4 + …$ up to some power of two. Which is the last one?',
        'A sum of powers of two $1 + 2 + … + 2ᵏ$ equals $2^(k+1) − 1$. How does $2^(k+1)$ relate to the final capacity?',
      ],
      bruteForce: {
        idea: 'Simulate the appends and add up each resize\'s copies.',
        code: `def total_copies(n):
    capacity, size, copies = 1, 0, 0
    for _ in range(n):
        if size == capacity:
            copies += size
            capacity *= 2
        size += 1
    return copies`,
        time: '$O(n)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'The copies are 1 + 2 + … + c/2 where c is the final capacity, which sums to c − 1.',
        code: `def total_copies(n):
    if n == 0:
        return 0
    capacity = 1
    while capacity < n:
        capacity *= 2
    return capacity - 1`,
        time: '$O(log n)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Every resize copies the capacity it is leaving: $1, 2, 4, …$ up to $c/2$, where $c$ is the final capacity (the previous problem: the smallest power of two $≥ n$). A sum of consecutive powers of two from 1 is one less than the next power: $1 + 2 + … + c/2 = c − 1$. For $n = 1$, $c = 1$ and there were no resizes: $c − 1 = 0$. ∎' },
        { t: 'p', text: '**The bound.** $c/2 < n$ (the last resize happened at size $c/2$, before the $n$-th append), so $c − 1 < 2n − 1 < 2n$. That is the "fewer than $2n$ copies" claim, now with an exact formula.' },
      ],
      tests: [
        { input: 'total_copies(1)', expected: '0' },
        { input: 'total_copies(9)', expected: '15' },
        { input: 'total_copies(8)', expected: '7' },
        { input: 'total_copies(0)', expected: '0' },
        { input: 'total_copies(1025)', expected: '2047' },
      ],
    },
    {
      id: 'dynamic-arrays/shrink-policy', title: 'Price a shrinking policy', level: 'medium', patterns: ['design'],
      statement: [
        { t: 'p', text: 'Simulate a dynamic array that starts empty with capacity 1. `"push"` doubles the capacity if the array is full (copying every element), then adds one. `"pop"` removes one; then, if `capacity > 1` and `size * shrink_at <= capacity`, it halves the capacity (copying the remaining elements). Return the total number of elements copied for the list of operations `ops`. Every `"pop"` is valid.' },
        { t: 'p', text: 'Use it to show that `shrink_at = 2` thrashes while `shrink_at = 4` does not.' },
      ],
      examples: [
        { input: 'ops = ["push"] * 4, shrink_at = 4', output: '3', explanation: 'Resizes at sizes 1 and 2 copy 1 + 2.' },
        { input: 'ops = ["push"] * 5 + ["pop", "push"] * 3, shrink_at = 2', output: '31', explanation: '7 for the first five pushes, then 4 per pop and 4 per push.' },
        { input: 'ops = ["push"] * 5 + ["pop", "push"] * 3, shrink_at = 4', output: '7' },
      ],
      constraints: ['$0 ≤ len(ops) ≤ 10⁵$', '`shrink_at` is 2 or 4.'],
      hints: [
        'You do not need the elements, only `size`, `capacity` and a copy counter.',
        'A resize copies the elements that are in the array at that moment. For a shrink, that is the size *after* the pop.',
        'Trace the thrashing example by hand at size 4/5 with capacity 4/8.',
      ],
      bruteForce: {
        idea: 'Keep a real list of slots and copy elements one by one at every resize.',
        code: `def shrink_copies(ops, shrink_at):
    slots, size, copies = [None], 0, 0
    for op in ops:
        if op == "push":
            if size == len(slots):
                new = [None] * (2 * len(slots))
                for i in range(size):
                    new[i] = slots[i]
                    copies += 1
                slots = new
            slots[size] = op
            size += 1
        else:
            size -= 1
            slots[size] = None
            if len(slots) > 1 and size * shrink_at <= len(slots):
                new = [None] * (len(slots) // 2)
                for i in range(size):
                    new[i] = slots[i]
                    copies += 1
                slots = new
    return copies`,
        time: '$O(m)$ plus one step per element copied: up to $O(m · n)$ when thrashing', space: '$O(n)$',
      },
      optimized: {
        idea: 'Track only the size, the capacity and the copy count.',
        code: `def shrink_copies(ops, shrink_at):
    capacity, size, copies = 1, 0, 0
    for op in ops:
        if op == "push":
            if size == capacity:
                copies += size
                capacity *= 2
            size += 1
        else:
            size -= 1
            if capacity > 1 and size * shrink_at <= capacity:
                copies += size
                capacity //= 2
    return copies`,
        time: '$O(m)$ for $m$ operations', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: 'The cost of a resize depends only on how many elements are present, not on their values, so the counters reproduce the brute force exactly: every branch updates `size`, `capacity` and `copies` the same way the brute force does by moving elements.' },
        { t: 'p', text: '**Thrashing with `shrink_at = 2`:** after 5 pushes, size 5, capacity 8 (copies 1 + 2 + 4 = 7). A pop makes size 4, and $4 × 2 ≤ 8$: shrink to 4, copy 4. A push finds $4 = 4$: grow to 8, copy 4. Each pair copies 8, so the example totals $7 + 3 × 8 = 31$, and $m$ such pairs cost $Θ(mn)$. **With `shrink_at = 4`:** the pop needs $4 × 4 ≤ 8$, false, so the pairs copy nothing: total 7. After any resize the array is half full, so $Ω(capacity)$ operations separate consecutive resizes, which is what makes the amortized cost $O(1)$.' },
      ],
      tests: [
        { input: 'shrink_copies(["push"] * 4, 4)', expected: '3' },
        { input: 'shrink_copies(["push"] * 5 + ["pop", "push"] * 3, 2)', expected: '31' },
        { input: 'shrink_copies(["push"] * 5 + ["pop", "push"] * 3, 4)', expected: '7' },
        { input: 'shrink_copies([], 4)', expected: '0' },
        { input: 'shrink_copies(["push"] * 8 + ["pop"] * 8, 4)', expected: '10' },
      ],
    },
    {
      id: 'dynamic-arrays/steady-append', title: 'Append with no long pauses', level: 'hard', patterns: ['design'],
      statement: [
        { t: 'p', text: 'Implement `SteadyArray` with `append(x)`, `get(i)` and `len()`, where **no single append copies more than one existing element**, while the array still grows without bound and `get` stays $O(1)$. Track the largest number of elements any single append copied in an attribute `max_copies`.' },
        { t: 'p', text: 'Use fixed-length Python lists (`[None] * c`) as raw blocks: never call `append` on them.' },
      ],
      examples: [
        { input: 'append 0, 1, …, 999; then [s.get(i) for i in range(1000)]', output: '[0, 1, …, 999]' },
        { input: 'the same, then s.max_copies', output: '1', explanation: 'An ordinary doubling array would report 512 here (the resize at size 512).' },
      ],
      constraints: ['$1 ≤$ number of appends $≤ 10⁵$'],
      hints: [
        'An ordinary doubling array copies $c$ elements in one append. You need to spread those copies over many appends.',
        'Start building the next block **before** the current one is full. When is the earliest sensible moment?',
        'When the block of capacity $c$ becomes half full, allocate a block of $2c$. There are $c/2$ old elements to move and $c/2$ appends left before the old block is full.',
        'On each of those appends: write the new element into both blocks, and copy one old element (index `moved`). When the old block fills, the new block is complete: switch to it.',
      ],
      bruteForce: {
        idea: 'An ordinary doubling array: correct contents, but one append copies everything.',
        code: `class SteadyArray:
    def __init__(self):
        self.slots, self.n, self.max_copies = [None], 0, 0

    def append(self, x):
        if self.n == len(self.slots):
            new = [None] * (2 * len(self.slots))
            for i in range(self.n):
                new[i] = self.slots[i]
            self.slots = new
            self.max_copies = max(self.max_copies, self.n)
        self.slots[self.n] = x
        self.n += 1

    def get(self, i):
        if not 0 <= i < self.n:
            raise IndexError(i)
        return self.slots[i]

    def len(self):
        return self.n`,
        time: '$O(1)$ amortized, $O(n)$ worst per append', space: '$O(n)$',
      },
      optimized: {
        idea: 'Allocate the next block at half full and copy one old element per append, so the copy finishes exactly when the old block fills.',
        code: `class SteadyArray:
    def __init__(self):
        self.cur = [None] * 2        # the block that serves get()
        self.new = None              # the next block, while it is being filled
        self.n = 0
        self.moved = 0               # old elements copied into new so far
        self.max_copies = 0

    def append(self, x):
        cap = len(self.cur)
        if self.new is None and self.n == cap // 2:
            self.new = [None] * (2 * cap)     # start early, at half full
            self.moved = 0
        self.cur[self.n] = x
        copies = 0
        if self.new is not None:
            self.new[self.n] = x              # new elements go to both blocks
            self.new[self.moved] = self.cur[self.moved]   # one old element
            self.moved += 1
            copies = 1
        self.n += 1
        if self.n == cap:                     # cur is full; new is complete
            self.cur, self.new = self.new, None
        self.max_copies = max(self.max_copies, copies)

    def get(self, i):
        if not 0 <= i < self.n:
            raise IndexError(i)
        return self.cur[i]

    def len(self):
        return self.n`,
        time: '$O(1)$ worst case per append (in element copies)', space: '$O(n)$, up to about $3n$ slots while two blocks are alive',
      },
      whyItWorks: [
        { t: 'p', text: '**The copy finishes in time.** Let the current block have capacity $c$ (even, starting at 2). The next block is allocated when $n = c/2$, and the old elements to move are those at indices $0 … c/2 − 1$: exactly $c/2$ of them. Between that moment and the switch (when $n$ reaches $c$) there are exactly $c/2$ appends, and each copies index `moved` and increments it. So when the switch happens, `moved` $= c/2$ and indices $0 … c/2 − 1$ have all been copied. Indices $c/2 … c − 1$ were written directly into the new block by those same appends. Hence the new block holds all $c$ elements in order. ∎' },
        { t: 'p', text: '**`get` is always right.** Every element is written into `cur` when appended (there is always room: $n < cap$ before the write, because the switch happens as soon as $n = cap$). So `cur` holds all $n$ elements at all times, and `get` reads it in $O(1)$.' },
        { t: 'p', text: '**Cost.** Each append does at most 3 writes and 1 copy, whatever $n$ is: no long pause. Right after a switch the array is exactly half full, so the next block is allocated immediately, and two blocks ($c$ and $2c$) coexist most of the time. The brute force passes the contents tests but reports `max_copies = 512` after 1000 appends. Caveat: `[None] * (2 * cap)` writes $2c$ slots in Python; in C, allocating memory is $O(1)$ and the bound holds for all work, not just copies.' },
      ],
      tests: [
        { input: '(lambda s: ([s.append(i) for i in range(1000)], [s.get(i) for i in range(1000)] == list(range(1000)))[-1])(SteadyArray())', expected: 'True' },
        { input: '(lambda s: ([s.append(i) for i in range(1000)], s.max_copies)[-1])(SteadyArray())', expected: '1' },
        { input: '(lambda s: (s.append("a"), s.len(), s.get(0))[1:])(SteadyArray())', expected: "(1, 'a')" },
        { input: '(lambda s: ([s.append(i) for i in range(5)], s.len())[-1])(SteadyArray())', expected: '5' },
      ],
    },
    {
      id: 'dynamic-arrays/circular-queue', title: 'Design a circular queue', level: 'interview', patterns: ['design'],
      statement: [
        { t: 'p', text: 'Design a fixed-capacity FIFO queue on top of an array of `k` slots, with every operation $O(1)$ in the worst case:' },
        { t: 'list', items: [
          '`enqueue(x)`: add `x` at the back; return `False` if full, else `True`.',
          '`dequeue()`: remove the front element; return `False` if empty, else `True`.',
          '`front()`, `rear()`: the front or back element, or `-1` if empty.',
          '`is_empty()`, `is_full()`.',
        ] },
      ],
      examples: [
        { input: 'q = CircularQueue(3); enqueue 1, 2, 3, 4', output: 'True, True, True, False' },
        { input: 'then rear(), is_full(), dequeue(), enqueue(4), rear()', output: '3, True, True, True, 4' },
        { input: 'CircularQueue(1): front() on empty', output: '-1' },
      ],
      constraints: ['$1 ≤ k ≤ 1000$', 'At most 3000 calls.'],
      hints: [
        'A list with `append` and `pop(0)` works. What does `pop(0)` cost?',
        'Instead of moving elements, move the *front*: keep an index `head` of the front element.',
        'When the back reaches the end of the array, continue at index 0: index `(head + count) % k` is the next free slot.',
        'Keep a `count` of elements. Without it, "empty" and "full" both look like `head == tail`.',
      ],
      bruteForce: {
        idea: 'A Python list: append to enqueue, pop(0) to dequeue.',
        code: `class CircularQueue:
    def __init__(self, k):
        self.k, self.items = k, []

    def enqueue(self, x):
        if len(self.items) == self.k:
            return False
        self.items.append(x)
        return True

    def dequeue(self):
        if not self.items:
            return False
        self.items.pop(0)               # O(n) shift
        return True

    def front(self):
        return self.items[0] if self.items else -1

    def rear(self):
        return self.items[-1] if self.items else -1

    def is_empty(self):
        return not self.items

    def is_full(self):
        return len(self.items) == self.k`,
        time: '$O(k)$ dequeue, $O(1)$ others', space: '$O(k)$',
      },
      optimized: {
        idea: 'Ring buffer: a fixed array, a head index and a count; positions wrap around with % k.',
        code: `class CircularQueue:
    def __init__(self, k):
        self.slots = [None] * k
        self.head = 0                    # index of the front element
        self.count = 0

    def enqueue(self, x):
        if self.count == len(self.slots):
            return False
        tail = (self.head + self.count) % len(self.slots)
        self.slots[tail] = x
        self.count += 1
        return True

    def dequeue(self):
        if self.count == 0:
            return False
        self.slots[self.head] = None
        self.head = (self.head + 1) % len(self.slots)
        self.count -= 1
        return True

    def front(self):
        return self.slots[self.head] if self.count else -1

    def rear(self):
        if self.count == 0:
            return -1
        return self.slots[(self.head + self.count - 1) % len(self.slots)]

    def is_empty(self):
        return self.count == 0

    def is_full(self):
        return self.count == len(self.slots)`,
        time: '$O(1)$ worst case for every operation', space: '$O(k)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Invariant:** the queue\'s elements, front to back, are in slots `head, head + 1, …, head + count − 1`, each taken modulo $k$. Enqueue writes to the next slot after the last, `(head + count) % k`, which is free because `count < k`. Dequeue advances `head` by one (mod $k$) and decrements `count`, removing exactly the front element. Neither moves any other element, so both are $O(1)$. ∎' },
        { t: 'p', text: '**Why the count.** With only `head` and `tail` indices, an empty queue and a full one both have `head == tail`. Keeping `count` (or leaving one slot always unused) distinguishes them. **Why modulo:** the array is treated as a circle, so space freed at the front by dequeues is reused by later enqueues; no element ever shifts. `collections.deque` uses a similar idea with linked blocks, and growing this queue by copying into a larger ring is the mastery challenge.' },
      ],
      tests: [
        { input: '(lambda q: [q.enqueue(1), q.enqueue(2), q.enqueue(3), q.enqueue(4), q.rear(), q.is_full(), q.dequeue(), q.enqueue(4), q.rear(), q.front()])(CircularQueue(3))', expected: '[True, True, True, False, 3, True, True, True, 4, 2]' },
        { input: '(lambda q: [q.front(), q.rear(), q.dequeue(), q.is_empty()])(CircularQueue(1))', expected: '[-1, -1, False, True]' },
        { input: '(lambda q: [q.enqueue(5), q.dequeue(), q.enqueue(6), q.enqueue(7), q.front(), q.rear()])(CircularQueue(2))', expected: '[True, True, True, True, 6, 7]' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'mcq', id: 'kc-why-resize', prompt: [{ t: 'p', text: 'Why can a full array not simply be extended by one slot where it is?' }], options: [
        { text: 'The memory right after its block usually belongs to something else, so a larger block must be allocated elsewhere and the elements copied.', correct: true, why: 'Contiguity requires all slots in one block; the neighbouring memory is generally in use.' },
        { text: 'Arrays are read-only once created.', correct: false, why: 'Slots can be written freely; only the number of slots is fixed.' },
        { text: 'Python forbids it for safety.', correct: false, why: 'This is about memory layout in every language, not a Python rule.' },
        { text: 'It can: extending in place is always possible.', correct: false, why: 'Only sometimes (`realloc` may succeed); in general the block must move.' },
      ] },
      { type: 'short', id: 'kc-copies-9', prompt: [{ t: 'p', text: 'A doubling array starts at capacity 1. How many elements in total are copied by resizes during 9 appends?' }], accept: ['15', 'fifteen'],
        why: 'Resizes at sizes 1, 2, 4 and 8 copy $1 + 2 + 4 + 8 = 15$ elements, below $2n = 18$.' },
      { type: 'truefalse', id: 'kc-amortized-random', prompt: [{ t: 'p', text: '"Amortized $O(1)$" means that each operation is $O(1)$ on average over random inputs.' }], answer: false,
        why: 'Amortized bounds involve no randomness: they guarantee that every sequence of $m$ operations costs $O(m)$ in total, in the worst case.' },
    ],
    mcqs: [
      { type: 'complexity', id: 'cx-plus-k', prompt: [{ t: 'p', text: 'A dynamic array grows by 1,000 slots whenever it is full. What is the total cost of $n$ appends?' }], options: [
        { text: '$Θ(n²)$', correct: true, why: 'Resizes at $1000, 2000, 3000, …$ copy about $n²/2000$ elements: quadratic with a small constant.' },
        { text: '$Θ(n)$', correct: false, why: 'Only proportional growth gives linear total cost; a fixed increment does not.' },
        { text: '$Θ(n log n)$', correct: false, why: 'There are $n/1000$ resizes, not $log n$, and each copies a growing amount.' },
        { text: '$Θ(n/1000)$', correct: false, why: 'That is the number of resizes, not the number of copies.' },
      ] },
      { type: 'complexity', id: 'cx-single-append', prompt: [{ t: 'p', text: 'For a doubling dynamic array holding $n$ elements, what is the **worst-case** time of a single `append`?' }], options: [
        { text: '$O(n)$', correct: true, why: 'If the array is full, the append copies all $n$ elements into a new block.' },
        { text: '$O(1)$', correct: false, why: '$O(1)$ is the amortized cost; one particular append can be a resize.' },
        { text: '$O(log n)$', correct: false, why: '$log n$ is the number of resizes over $n$ appends, not the cost of one.' },
        { text: '$O(n²)$', correct: false, why: 'One resize copies each element once.' },
      ] },
      { type: 'mcq', id: 'mcq-thrash', prompt: [{ t: 'p', text: 'An array doubles when full and halves when **half** full. Which sequence makes every operation cost $Θ(n)$?' }], options: [
        { text: 'Starting full, alternate append and pop.', correct: true, why: 'The append grows (copy $n$); the pop brings it back to half full and shrinks (copy $n$); repeat.' },
        { text: '$n$ appends in a row.', correct: false, why: 'Appends alone are amortized $O(1)$ with doubling.' },
        { text: '$n$ pops in a row.', correct: false, why: 'Each shrink halves the capacity, so the copies form a geometric series: $O(n)$ total.' },
        { text: 'Reading `a[i]` repeatedly.', correct: false, why: 'Reading never resizes.' },
      ] },
      { type: 'mcq', id: 'mcq-bound', prompt: [{ t: 'p', text: 'With growth factor $r = 1.5$, fewer than how many elements are copied in total during $n$ appends?' }], options: [
        { text: '$3n$', correct: true, why: '$r/(r − 1) = 1.5/0.5 = 3$: a geometric series with ratio $2/3$ and largest term below $n$.' },
        { text: '$1.5n$', correct: false, why: 'That is $r · n$; the sum of the whole series is $n · r/(r − 1)$.' },
        { text: '$2n$', correct: false, why: 'That is the bound for $r = 2$. A smaller factor means more resizes and more copying.' },
        { text: '$n log₁.₅ n$', correct: false, why: 'The copies shrink geometrically going back in time; they do not each cost $n$.' },
      ] },
      { type: 'trace', id: 'trace-capacities', prompt: [{ t: 'p', text: 'What does this print?' }], code: `cap, size, caps = 1, 0, []
for _ in range(6):
    if size == cap:
        cap *= 2
        caps.append(cap)
    size += 1
print(caps)`, answer: '[2, 4, 8]',
        why: 'Resizes happen on appends 2, 3 and 5 (sizes 1, 2 and 4): capacities 2, 4, 8. The 6th append fits in capacity 8.' },
      { type: 'mcq', id: 'mcq-cpython-factor', prompt: [{ t: 'p', text: 'CPython grows lists by about 1.125× instead of 2×. What does that trade?' }], options: [
        { text: 'Less wasted memory (at most about 11%) for more copying (fewer than 9 copies per append instead of 2).', correct: true, why: 'Waste is up to $(r − 1)/r$; copies are below $r/(r − 1)$ per append. Both stay $O(1)$.' },
        { text: 'It makes append $O(log n)$ instead of $O(1)$.', correct: false, why: 'Any factor $r > 1$ gives amortized $O(1)$; only the constant changes.' },
        { text: 'It makes append $O(1)$ in the worst case.', correct: false, why: 'A resize still copies the whole list; the worst case remains $O(n)$.' },
        { text: 'Nothing: the factor has no effect.', correct: false, why: 'The factor sets the constants for both copying and memory waste.' },
      ] },
      { type: 'mcq', id: 'mcq-insert-middle', prompt: [{ t: 'p', text: 'What does `a.insert(0, x)` cost on a Python list of $n$ elements?' }], options: [
        { text: '$O(n)$: all elements shift right; growth does not change that.', correct: true, why: 'Dynamic arrays fix capacity, not shifting.' },
        { text: '$O(1)$ amortized, like `append`.', correct: false, why: 'Amortization covers resizes. The shift happens on every insertion at the front.' },
        { text: '$O(log n)$', correct: false, why: 'Nothing halves; every element after the position moves.' },
        { text: '$O(1)$ worst case', correct: false, why: 'Only a deque gives $O(1)$ at the front.' },
      ] },
      { type: 'trace', id: 'trace-ring', prompt: [{ t: 'p', text: 'A ring buffer of capacity 4 has `head = 3` and `count = 2`. Which slots hold the front and the back element? Print them.' }], code: `k, head, count = 4, 3, 2
front = head
back = (head + count - 1) % k
print(front, back)`, answer: '3 0',
        why: 'The elements are in slots 3 and $(3 + 1) % 4 = 0$: the queue wraps around the end of the array.' },
      { type: 'mcq', id: 'mcq-deamortize', prompt: [{ t: 'p', text: '[Advanced] How does incremental copying give $O(1)$ worst-case appends?' }], options: [
        { text: 'It allocates the next block at half full and copies one old element per append, finishing exactly when the old block fills.', correct: true, why: '$c/2$ elements to copy, $c/2$ appends to do it in.' },
        { text: 'It never copies, by linking blocks together.', correct: false, why: 'That gives a different structure (like a deque) whose indexing is no longer a single address computation.' },
        { text: 'It preallocates the maximum size.', correct: false, why: 'That works only when the maximum is known, and is not incremental copying.' },
        { text: 'It uses a factor of 1.125.', correct: false, why: 'Any factor still copies everything in a single append.' },
      ] },
    ],
    conceptual: [
      { id: 'con-why-geometric', question: 'Explain, without formulas if you like, why growing by a constant amount makes $n$ appends quadratic while growing by a constant factor makes them linear.',
        modelAnswer: [{ t: 'p', text: 'A resize costs as much as the number of elements present, so resizes get more expensive as the array grows. With constant growth $k$, a resize happens every $k$ appends no matter how big the array is: there are about $n/k$ resizes and they copy $k, 2k, 3k, …$ elements, a sum of about $n²/(2k)$. The cheap appends between resizes stay fixed in number while the cost of each resize keeps growing. With a factor $r$, each resize leaves room for a number of appends proportional to the current size, so the stretch of cheap appends grows as fast as the resize cost. Looking back from the end, the resizes copied fewer than $n$, then fewer than $n/r$, $n/r²$, … elements: a geometric series that sums to less than $r/(r − 1) · n$. That is $O(n)$ total, or $O(1)$ amortized per append.' }],
        rubric: ['States that a resize costs the current size.', 'Constant growth: resizes every $k$ appends, total ≈ $n²/(2k)$.', 'Factor growth: cheap stretches grow with the size; geometric series.', 'Concludes $O(n)$ total, $O(1)$ amortized.'] },
      { id: 'con-amortized-vs-worst', question: 'A game engine appends to a Python list in every frame and must finish each frame in 16 ms. A teammate says "append is $O(1)$, so this is safe". What is right and wrong about that, and what would you do?',
        modelAnswer: [{ t: 'p', text: 'Append is $O(1)$ **amortized**: any sequence of $m$ appends costs $O(m)$ in total, so throughput is fine. But a single append that triggers a resize copies the whole list, $O(n)$; with millions of elements that can take tens of milliseconds (measured 48 ms near ten million), which would blow one frame\'s budget. The fix depends on the situation: preallocate the maximum size if it is known (`[None] * max_n` and an index), reuse a list between frames instead of letting it grow, cap its size with a ring buffer, or use a structure with worst-case $O(1)$ appends such as incremental copying or a chunked list.' }],
        rubric: ['Distinguishes amortized from worst-case per operation.', 'Identifies the resize as the $O(n)$ spike.', 'Explains why that matters for a per-frame deadline.', 'Proposes a fix (preallocation, reuse, ring buffer, or incremental copying).'] },
    ],
    codingExercises: [
      { id: 'ex-stack',
        prompt: [{ t: 'p', text: 'Write a class `ArrayStack` with `push(x)`, `pop()` (raise `IndexError` when empty), `peek()` and `__len__`, backed by a fixed-length list that doubles when full. Do not call `append` or `pop` on the internal list.' }],
        starterCode: `class ArrayStack:
    def __init__(self):
        pass`,
        solution: `class ArrayStack:
    def __init__(self):
        self.slots = [None] * 1
        self.n = 0

    def push(self, x):
        if self.n == len(self.slots):
            new = [None] * (2 * len(self.slots))
            for i in range(self.n):
                new[i] = self.slots[i]
            self.slots = new
        self.slots[self.n] = x
        self.n += 1

    def pop(self):
        if self.n == 0:
            raise IndexError("pop from empty stack")
        self.n -= 1
        x = self.slots[self.n]
        self.slots[self.n] = None
        return x

    def peek(self):
        if self.n == 0:
            raise IndexError("peek at empty stack")
        return self.slots[self.n - 1]

    def __len__(self):
        return self.n`,
        tests: [
          { input: '(lambda s: ([s.push(i) for i in range(5)], s.pop(), s.peek(), len(s))[1:])(ArrayStack())', expected: '(4, 3, 4)' },
          { input: '(lambda s: (s.push("x"), s.pop(), len(s))[1:])(ArrayStack())', expected: "('x', 0)" },
          { input: '(lambda s: ([s.push(i) for i in range(100)], [s.pop() for _ in range(100)] == list(range(99, -1, -1)), len(s))[1:])(ArrayStack())', expected: '(True, 0)' },
        ] },
      { id: 'ex-copies-factor',
        prompt: [{ t: 'p', text: 'Write `copies_with_factor(n, r)` that returns the total elements copied by $n$ appends from capacity 1 when each resize sets the capacity to `max(c + 1, math.ceil(c * r))` (rounding up, as the proof assumes; with `int`, which rounds down, the $3n$ bound for $r = 1.5$ can fail). Check that it stays below $r/(r − 1) · n$ for $r = 2$ and $r = 1.5$.' }],
        starterCode: `def copies_with_factor(n, r):
    pass`,
        solution: `import math

def copies_with_factor(n, r):
    capacity, size, copies = 1, 0, 0
    for _ in range(n):
        if size == capacity:
            copies += size
            capacity = max(capacity + 1, math.ceil(capacity * r))
        size += 1
    return copies`,
        tests: [
          { input: 'copies_with_factor(9, 2)', expected: '15' },
          { input: 'copies_with_factor(0, 2)', expected: '0' },
          { input: 'all(copies_with_factor(n, 1.5) < 3 * n for n in range(1, 3000))', expected: 'True' },
          { input: 'all(copies_with_factor(n, 2) < 2 * n for n in range(1, 3000))', expected: 'True' },
        ] },
    ],
    masteryChallenge: {
      id: 'dynamic-arrays/growable-deque', title: 'A growable circular deque', level: 'interview', patterns: ['design'],
      statement: [
        { t: 'p', text: 'Implement `RingDeque`, a double-ended queue backed by **one** array (a fixed-length Python list used as a raw block), with:' },
        { t: 'list', items: [
          '`push_back(x)`, `push_front(x)`, `pop_back()`, `pop_front()`: amortized $O(1)$; pops raise `IndexError` when empty.',
          '`get(i)`: the $i$-th element from the front, $O(1)$ worst case.',
          '`__len__`.',
        ] },
        { t: 'p', text: 'When the array is full, double it. Explain why the resize cannot simply copy the old block slot by slot into the start of the new one.' },
      ],
      examples: [
        { input: 'push_back 1, push_back 2, push_front 0, push_front -1; contents', output: '[-1, 0, 1, 2]' },
        { input: 'then pop_front(), pop_back(), contents', output: '-1, 2, [0, 1]' },
        { input: 'push_front 0 … 99 alternating with push_back; len', output: '200' },
      ],
      constraints: ['Up to $10⁵$ operations.', 'Do not use `collections.deque`, `insert` or `pop(0)`.'],
      hints: [
        'A Python list with `insert(0, x)` is correct but $O(n)$ at the front. How did the circular queue avoid shifting?',
        'Keep `head` (index of the front) and `count`. Element $i$ lives at `(head + i) % capacity`. Pushing at the front moves `head` one step back, modulo the capacity.',
        'When full, the elements may wrap around the end of the block. Copying the block slot by slot keeps the wrap, but the capacity used for `%` changes, so the positions become wrong.',
        'Resize by copying in **logical** order: new slot `i` gets `get(i)` for `i` in `0 … count − 1`, then set `head = 0`.',
      ],
      bruteForce: {
        idea: 'A Python list: append/pop at the back, insert(0)/pop(0) at the front.',
        code: `class RingDeque:
    def __init__(self):
        self.items = []

    def push_back(self, x):
        self.items.append(x)

    def push_front(self, x):
        self.items.insert(0, x)         # O(n) shift

    def pop_back(self):
        if not self.items:
            raise IndexError("pop from empty deque")
        return self.items.pop()

    def pop_front(self):
        if not self.items:
            raise IndexError("pop from empty deque")
        return self.items.pop(0)        # O(n) shift

    def get(self, i):
        if not 0 <= i < len(self.items):
            raise IndexError(i)
        return self.items[i]

    def __len__(self):
        return len(self.items)`,
        time: '$O(n)$ at the front, $O(1)$ amortized at the back', space: '$O(n)$',
      },
      optimized: {
        idea: 'A ring buffer with head and count; double when full by copying in logical order so that head becomes 0.',
        code: `class RingDeque:
    def __init__(self):
        self.slots = [None] * 4
        self.head = 0
        self.count = 0

    def _grow(self):
        new = [None] * (2 * len(self.slots))
        for i in range(self.count):           # logical order: unwrap
            new[i] = self.slots[(self.head + i) % len(self.slots)]
        self.slots, self.head = new, 0

    def push_back(self, x):
        if self.count == len(self.slots):
            self._grow()
        self.slots[(self.head + self.count) % len(self.slots)] = x
        self.count += 1

    def push_front(self, x):
        if self.count == len(self.slots):
            self._grow()
        self.head = (self.head - 1) % len(self.slots)
        self.slots[self.head] = x
        self.count += 1

    def pop_back(self):
        if self.count == 0:
            raise IndexError("pop from empty deque")
        i = (self.head + self.count - 1) % len(self.slots)
        x, self.slots[i] = self.slots[i], None
        self.count -= 1
        return x

    def pop_front(self):
        if self.count == 0:
            raise IndexError("pop from empty deque")
        x, self.slots[self.head] = self.slots[self.head], None
        self.head = (self.head + 1) % len(self.slots)
        self.count -= 1
        return x

    def get(self, i):
        if not 0 <= i < self.count:
            raise IndexError(i)
        return self.slots[(self.head + i) % len(self.slots)]

    def __len__(self):
        return self.count`,
        time: '$O(1)$ amortized pushes, $O(1)$ pops and `get`', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Invariant:** element $i$ from the front (for $0 ≤ i < count$) is in slot `(head + i) % cap`. `push_back` writes at logical position `count`; `push_front` moves `head` back one step, so the old element $i$ becomes element $i + 1$ and the new one is element 0; the pops undo these. Python\'s `%` returns a non-negative result for a positive modulus, so `(0 − 1) % cap` is `cap − 1`: the front wraps to the end of the block. None of these moves any other element. ∎' },
        { t: 'p', text: '**Why the resize must unwrap.** Suppose capacity 4, `head = 2`, holding `[a, b, c, d]` in slots 2, 3, 0, 1. Copying slot by slot into a block of 8 puts `c`, `d` in slots 0, 1 and `a`, `b` in slots 2, 3, still with `head = 2`. Now element 2 is read from slot $(2 + 2) % 8 = 4$, which is empty: the wrap point moved because the modulus changed. Copying in logical order (`new[i] = get(i)`) and setting `head = 0` restores the invariant for the new capacity.' },
        { t: 'p', text: '**Cost.** Each resize copies `count` elements and doubles the capacity, so by the argument of this chapter $n$ pushes copy fewer than $2n$ elements: amortized $O(1)$. Pops and `get` do constant work. This is the design behind array-based deques in many libraries (Java\'s `ArrayDeque`, Rust\'s `VecDeque`); CPython\'s `deque` uses linked blocks instead.' },
      ],
      tests: [
        { input: '(lambda d: (d.push_back(1), d.push_back(2), d.push_front(0), d.push_front(-1), [d.get(i) for i in range(len(d))])[-1])(RingDeque())', expected: '[-1, 0, 1, 2]' },
        { input: '(lambda d: (d.push_back(1), d.push_back(2), d.push_front(0), d.push_front(-1), d.pop_front(), d.pop_back(), [d.get(i) for i in range(len(d))])[4:])(RingDeque())', expected: '(-1, 2, [0, 1])' },
        { input: '(lambda d: ([(d.push_front(i), d.push_back(i)) for i in range(100)], len(d), d.get(0), d.get(199))[1:])(RingDeque())', expected: '(200, 99, 99)' },
        { input: '(lambda d: ([d.push_back(i) for i in range(3)], d.pop_front(), d.pop_front(), [d.push_back(i) for i in range(3, 9)], [d.get(i) for i in range(len(d))])[-1])(RingDeque())', expected: '[2, 3, 4, 5, 6, 7, 8]' },
      ],
    },
  },

  // M — summary sheet
  summary: {
    keyIdeas: [
      'A **dynamic array** = a fixed array + size + capacity. When full, **resize**: allocate a bigger block, copy all $n$ elements ($O(n)$), release the old one.',
      '**Constant growth** ($c → c + k$) makes $n$ appends cost $Θ(n²/k)$. **Geometric growth** ($c → rc$, $r > 1$) makes them cost $Θ(n)$: fewer than $r/(r − 1) · n$ copies ($2n$ for doubling).',
      '`append` is **amortized $O(1)$** and **worst-case $O(n)$**. Amortized = every sequence of $m$ operations costs $O(m)$; no probability involved.',
      '**Shrink at a quarter, not a half.** Halving at half full thrashes ($Θ(n)$ per operation for alternating append/pop). After any resize the array should be half full, so $Ω(c)$ operations precede the next.',
      'Growth fixes capacity, not shifting: `insert(i, x)` and `delete(i)` are still $O(n − i)$.',
      '**CPython** grows lists by about 1.125× (`newsize + newsize//8 + 6`, rounded to a multiple of 4): less wasted memory, more copies (still $< 9n$). It shrinks below half full.',
      '`[None] * n`, `list(range(n))` and comprehensions allocate the right size up front. Comprehensions are about twice as fast as an append loop.',
      'A **ring buffer** (head index + count, positions mod capacity) gives $O(1)$ operations at both ends; when it grows, copy in logical order.',
      'Worst-case $O(1)$ append is possible by **incremental copying**: allocate at half full, copy one element per append. [Advanced]',
    ],
    complexity: [
      { operation: '`get` / `set`', worst: '$O(1)$', why: 'Array indexing.' },
      { operation: '`append`, `pop` (quarter rule)', average: '$O(1)$ amortized', worst: '$O(n)$', why: 'Rare resizes, paid for by the $Ω(c)$ cheap operations around them.' },
      { operation: '`insert(i)`, `delete(i)`', worst: '$O(n)$', why: 'Shifting.' },
      { operation: '$n$ appends, factor $r$', worst: '$< (1 + r/(r − 1)) · n$ operations', why: 'Geometric series of copies plus $n$ writes.' },
      { operation: 'Ring buffer ends', worst: '$O(1)$ ($O(1)$ amortized if growable)', why: 'Move the head index instead of the elements.' },
    ],
    templates: [
      { id: 'tpl-append', title: 'Append with doubling', code: `if size == capacity:
    new = [None] * (2 * capacity)
    for i in range(size):
        new[i] = slots[i]
    slots, capacity = new, 2 * capacity
slots[size] = x
size += 1` },
      { id: 'tpl-shrink', title: 'Pop with the quarter rule', code: `size -= 1
x, slots[size] = slots[size], None
if capacity > 1 and 4 * size <= capacity:
    resize(capacity // 2)` },
      { id: 'tpl-ring', title: 'Ring buffer indexing', code: `back_slot  = (head + count) % cap        # next free slot at the back
head       = (head - 1) % cap            # push_front: move head back
element_i  = slots[(head + i) % cap]` },
    ],
  },

  flashcards: [
    { id: 'fc-resize', front: 'What does a dynamic array do when it is full?', back: 'Allocates a larger block (usually $r ×$ the capacity), copies all $n$ elements, releases the old block.' },
    { id: 'fc-const-growth', front: 'Total cost of $n$ appends with growth $c → c + k$?', back: '$Θ(n²/k)$: quadratic for any fixed $k$.' },
    { id: 'fc-geo-growth', front: 'Total copies for $n$ appends with factor $r$?', back: 'Fewer than $r/(r − 1) · n$: $2n$ for $r = 2$, $3n$ for $1.5$, $9n$ for $1.125$.' },
    { id: 'fc-append-cost', front: '`append` on a dynamic array: amortized and worst case?', back: 'Amortized $O(1)$; worst case $O(n)$ (a resize).' },
    { id: 'fc-amortized-def', front: 'What does "amortized $O(1)$" guarantee?', back: 'Every sequence of $m$ operations costs $O(m)$ in total, in the worst case. No randomness.' },
    { id: 'fc-thrash', front: 'Why not halve the capacity when the array is half full?', back: 'Alternating append/pop at the boundary resizes every time: $Θ(n)$ per operation. Halve at one quarter.' },
    { id: 'fc-cpython-growth', front: 'CPython\'s list growth factor?', back: 'About 1.125 (`newsize + newsize//8 + 6`, rounded down to a multiple of 4).' },
    { id: 'fc-waste', front: 'Memory waste right after growing by factor $r$?', back: 'Up to $(r − 1)/r$ of the capacity: half for 2, a third for 1.5.' },
    { id: 'fc-ring', front: 'Where is element $i$ of a ring buffer?', back: 'Slot `(head + i) % capacity`.' },
    { id: 'fc-ring-grow', front: 'How must a ring buffer be copied when it grows?', back: 'In logical order (`new[i] = get(i)`), then `head = 0`: the modulus changes, so a slot-by-slot copy breaks the wrap.' },
    { id: 'fc-incremental', front: 'How do you get worst-case $O(1)$ appends?', back: 'Incremental copying: allocate the next block at half full, copy one old element per append.' },
  ],
};
