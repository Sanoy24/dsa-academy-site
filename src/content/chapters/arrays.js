// Chapter 12 · Arrays. Data only (schema v1): no functions, no markup.
export default {
  schemaVersion: 1,
  id: 'arrays',

  // A — objectives
  objectives: [
    'Define an array by its three properties (one contiguous block, a fixed number of slots, equal-size slots) and explain what each property buys and costs.',
    'Derive the address formula `base + i × s` and use it to prove that indexing is $O(1)$ for every index.',
    'Implement insertion and deletion at any position by shifting, in the correct direction, and prove their $O(n − i)$ cost and $Θ(n)$ average.',
    'Use the in-place techniques every later chapter relies on: swapping from both ends, the read/write pointer for compaction, and rotation by three reversals.',
    'Explain how a Python list differs from a textbook array (it stores references), and when `array.array` or `bytearray` is the better tool.',
    'Store a 2D grid in one flat array with row-major indexing, and avoid the `[[0] * m] * n` aliasing bug.',
    'Explain why sequential access is faster than scattered access on real hardware, and separate that constant factor from the Big-O. [Advanced]',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'python-toolkit': 'The price list for `list`: indexing and `append` are cheap, `insert(i, x)` and `pop(i)` shift, `x in a` scans. This chapter explains *why* by building an array by hand, and the next one explains how `append` stays cheap.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'A street of identical houses numbered 0, 1, 2, … has a useful property: if every plot is 20 metres wide and the street starts at the corner, house 37 is exactly $37 × 20 = 740$ metres from the corner. You do not need to walk past houses 0 to 36 to find it. You compute where it is and go straight there.' },
    { t: 'p', text: 'An **array** is that street in memory: a row of equal-size slots laid out one after another, so the position of any slot is a single multiplication away. That one property, finding element $i$ without looking at any other element, is why the array is the most used data structure in computing, and why almost every other structure in this course (dynamic arrays, heaps, hash tables, matrices, DP tables) is built on top of one.' },
    { t: 'p', text: 'The same street also shows the array\'s weakness. To fit a new house between numbers 3 and 4, every house from 4 onward must move one plot down the street. Arrays are superb at **finding** a position and poor at **making room** in the middle. This chapter makes both facts precise and teaches the techniques that work with the layout instead of against it.' },
    { t: 'predict', prompt: 'An array holds 1,000 elements and has room for more. Inserting a new element at index 0 means some elements must move. How many?', accept: ['1000', '1,000', 'all', 'all of them', 'all 1000', 'n'], numeric: false, placeholder: 'how many move?', explain: '**All 1,000.** Index 0 is occupied, so the element there moves to index 1, which pushes the element at 1 to 2, and so on to the end. Inserting at index $i$ moves the $n − i$ elements from $i$ onward; at the front that is all $n$. Inserting at the end moves none.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'what', title: 'What an array is', label: 'essential',
      blocks: [
        { t: 'p', text: 'An **array** is a sequence of elements stored in **one contiguous block of memory**, divided into **slots of equal size**, with a **fixed number of slots** chosen when the block is created. Each slot is identified by its **index**: the first slot is index 0, the last is index $n − 1$.' },
        { t: 'table', head: ['Property', 'What it buys', 'What it costs'], rows: [
          ['**Contiguous**: one block, no gaps', 'The position of slot $i$ is computable; the hardware reads neighbouring slots fast', 'Making room in the middle means moving elements; growing means finding a new, larger block'],
          ['**Equal-size slots**', 'Every slot is the same distance from the next, so one formula finds them all', 'Elements of different sizes cannot be stored directly (store fixed-size *references* to them instead)'],
          ['**Fixed number of slots**', 'No bookkeeping: the block never changes size', 'You must know the capacity in advance; when it is full, you cannot add (the next chapter solves this)'],
        ], caption: 'Every cost in this chapter follows from one of these three properties.' },
        { t: 'p', text: 'Two numbers describe an array at any moment: its **capacity** (how many slots the block has) and its **size** or **length** (how many of them currently hold elements, always the first `size` slots). In a strict textbook array, size equals capacity. In practice, most arrays keep some free slots at the end so that adding an element is cheap; that is how this chapter\'s code works, and it is the starting point of [Dynamic Arrays](#dynamic-arrays).' },
        { t: 'figure', diagram: { kind: 'array', values: [10, 20, 30, 40, '·', '·'], pointers: { 'size = 4': 3 }, highlight: [4, 5] }, caption: 'Capacity 6, size 4. Slots 0 to 3 hold elements; the highlighted slots 4 and 5 are allocated but unused. Elements always occupy a prefix: there are no holes in the middle.' },
      ],
    },
    {
      id: 'indexing', title: 'Why indexing is O(1): the address formula', label: 'essential',
      blocks: [
        { t: 'p', text: 'Memory is a long row of numbered bytes ([Chapter 2](#how-programs-run)). Suppose the array starts at byte address `base` and every slot is `s` bytes wide. Slot 0 occupies bytes `base` to `base + s − 1`, slot 1 starts right after it at `base + s`, slot 2 at `base + 2s`, and in general:' },
        { t: 'formula', text: 'address(i) = base + i × s', caption: 'The address of slot $i$. One multiplication and one addition, whatever $i$ and $n$ are.' },
        { t: 'table', head: ['Index', '0', '1', '2', '3', '…', 'i'], rows: [
          ['Address (base = 1000, s = 8)', '1000', '1008', '1016', '1024', '…', '1000 + 8i'],
        ], caption: 'An array of 8-byte slots starting at byte 1000.' },
        { t: 'p', text: '**Claim:** reading or writing `a[i]` costs $O(1)$. **Proof:** computing `base + i × s` is a constant number of arithmetic operations, and in the machine model reading or writing one word at a known address is one step. Neither depends on $i$ or on $n$, so the cost is bounded by a constant. ∎ Contrast a linked list ([Linked Lists](#linked-lists)), where element $i$ can only be reached by following $i$ links from the start: $O(i)$.' },
        { t: 'callout', tone: 'note', title: 'Why indices start at 0', blocks: [
          { t: 'p', text: 'With 0-based indices the formula is `base + i × s`. With 1-based indices it would be `base + (i − 1) × s`: an extra subtraction on every access. Zero-based indexing makes the index mean "how many slots past the start", which is also why `a[i:j]` has $j − i$ elements and why `range(n)` is $0 … n − 1$.' },
        ] },
        { t: 'p', text: '**Bounds.** The formula happily computes an address for $i = n$ or $i = −5$, but that memory belongs to something else. Languages like C do not check, and reading past the end is a classic source of bugs and security holes. Python checks every index and raises `IndexError`, with one twist: **negative indices count from the end**, so `a[-1]` is the last element. That is convenient, and it also means an index computed as `i − 1` at $i = 0$ silently reads the last element instead of failing (see Pitfalls).' },
      ],
    },
    {
      id: 'operations', title: 'Operations and their costs: search, insert, delete', label: 'essential',
      blocks: [
        { t: 'h', text: 'Search by value' },
        { t: 'p', text: 'The address formula finds a *position*. It cannot find a *value*: nothing about the layout says where 42 is. In an unsorted array the only option is **linear search**, checking slots $0, 1, 2, …$ until a match: $O(1)$ in the best case (found at index 0), $O(n)$ in the worst (absent, or last). If the array is **sorted**, binary search halves the range each step and needs only $O(log n)$ ([Binary Search](#binary-search)). Keeping an array sorted is therefore a trade: faster search, but every insertion must put the new element in its place.' },
        { t: 'h', text: 'Insert at index i' },
        { t: 'p', text: 'Slots $i$ to $n − 1$ are occupied and there must be no hole, so each of those $n − i$ elements moves one slot right, and then the new element is written into slot $i$. The shifting must go **from the end backwards**: copy slot $n − 1$ into slot $n$, then $n − 2$ into $n − 1$, and so on down to $i$. Going forwards would copy slot $i$ into $i + 1$ first and overwrite the element that was there before it had been moved.' },
        { t: 'figure', diagram: { kind: 'array', values: ['A', 'B', 'X', 'C', 'D', '·'], pointers: { 'i = 2': 2 }, highlight: [3, 4] }, caption: 'Inserting `X` at index 2 into `[A, B, C, D]`: `D` moved from 3 to 4, then `C` from 2 to 3 (highlighted), then `X` was written into slot 2. Two moves: $n − i = 4 − 2$.' },
        { t: 'h', text: 'Delete at index i' },
        { t: 'p', text: 'Removing the element in slot $i$ leaves a hole, which is closed by moving each of the $n − i − 1$ elements after it one slot **left**, this time **from the gap forwards**: copy $i + 1$ into $i$, then $i + 2$ into $i + 1$, and so on.' },
        { t: 'h', text: 'The costs, and the average case' },
        { t: 'table', head: ['Operation', 'Best', 'Worst', 'Why'], rows: [
          ['Read / write `a[i]`', '$O(1)$', '$O(1)$', 'address formula'],
          ['Search by value (unsorted)', '$O(1)$', '$O(n)$', 'linear scan until found'],
          ['Search by value (sorted)', '$O(1)$', '$O(log n)$', 'binary search halves the range'],
          ['Insert at the end (room left)', '$O(1)$', '$O(1)$', 'nothing to shift'],
          ['Insert at index $i$', '$O(1)$ ($i = n$)', '$O(n)$ ($i = 0$)', '$n − i$ elements shift right'],
          ['Delete at index $i$', '$O(1)$ ($i = n − 1$)', '$O(n)$ ($i = 0$)', '$n − i − 1$ elements shift left'],
        ], caption: 'A fixed-capacity array of size $n$. Inserting into a full array is impossible without a bigger block: see [Dynamic Arrays](#dynamic-arrays).' },
        { t: 'p', text: '**Average case.** If the insertion position is equally likely to be any of the $n + 1$ positions $0, 1, …, n$, the expected number of moves is the average of $n, n − 1, …, 0$:' },
        { t: 'formula', text: '(1/(n + 1)) × (0 + 1 + … + n) = (1/(n + 1)) × n(n + 1)/2 = n/2', caption: 'Expected shifts for a uniformly random insertion position. $n/2$ is still $Θ(n)$: on average, half the array moves.' },
        { t: 'p', text: 'Measured on CPython 3.13 (50,000 insertions into a growing list): always at the front 1.34 s, always in the middle 0.70 s, always at the end 4.5 ms. The middle costs half the front, as the formula predicts; the end is about 300 times faster because nothing moves.' },
      ],
    },
    {
      id: 'in-place', title: 'Working in place: swaps, read/write pointers and reversals', label: 'essential',
      blocks: [
        { t: 'p', text: 'An algorithm is **in place** if it uses only $O(1)$ extra memory beyond its input: a few index variables, no second array. Since shifting is expensive and copying costs memory, the classic array techniques rearrange elements *within* the array by moving each one a small, bounded number of times. Three of them recur through the whole course.' },
        { t: 'h', text: '1. Two indices moving towards each other' },
        { t: 'p', text: 'To reverse an array, swap the first and last elements, then the second and second-to-last, moving `lo` right and `hi` left until they meet. Each swap puts two elements in their final place, so $⌊n/2⌋$ swaps reverse the whole array: $O(n)$ time, $O(1)$ extra space. This is the simplest form of the [Two Pointers](#two-pointers) pattern.' },
        { t: 'h', text: '2. The read/write pointer (compaction)' },
        { t: 'p', text: 'To remove every element that fails a test while keeping the order of the rest, do not delete them one by one: each deletion shifts the tail, and $k$ deletions cost $O(nk)$. Instead, scan once with a **read** index, and copy each element you want to keep to a **write** index that only advances when something is kept. Elements are moved at most once, so the pass is $O(n)$.' },
        { t: 'p', text: '**Invariant:** after the read index has passed position $r$, slots `a[0:write]` hold exactly the kept elements of `a[0:r+1]`, in their original order. It holds at the start (nothing read, nothing kept) and each step preserves it (a kept element is appended at `write`; a dropped one is skipped). When the scan ends, `a[0:write]` is the answer. Because `write ≤ read` always, the write never overwrites an element that has not been read yet.' },
        { t: 'h', text: '3. Rotation by three reversals' },
        { t: 'p', text: 'Rotating right by $k$ moves the last $k$ elements to the front: `[1, 2, 3, 4, 5, 6, 7]` rotated by 3 is `[5, 6, 7, 1, 2, 3, 4]`. The in-place method: reverse the whole array, then reverse the first $k$ elements, then reverse the rest. Worked example 3 traces it and proves it correct. It costs $O(n)$ time (each element is swapped at most twice) and $O(1)$ extra space, against $O(n)$ extra space for `a[-k:] + a[:-k]`.' },
        { t: 'callout', tone: 'tip', title: 'In place is not free of cost, and not always required', blocks: [
          { t: 'p', text: 'In place saves memory, but it destroys the input, which the caller may still need. In Python, a fresh list built by a comprehension is often clearer and, because the loop runs in C, sometimes faster. Use in-place techniques when the problem demands $O(1)$ extra space (interviewers often do) or when the data is too large to copy.' },
        ] },
      ],
    },
    {
      id: 'python', title: 'Arrays in Python: list, array.array and bytearray', label: 'essential',
      blocks: [
        { t: 'p', text: 'Python has no built-in type called "array" in the textbook sense. The **list** is an array, but its slots hold **references** (8-byte addresses on a 64-bit machine), not the values themselves. The objects live elsewhere in memory ([Memory and References](#memory-and-references)). That is how a list holds values of different types and sizes: every slot is the same size because every slot holds an address.' },
        { t: 'figure', diagram: { kind: 'tree', root: 'L', nodes: [{ id: 'L', label: 'list', children: ['a', 'b', 'c'] }, { id: 'a', label: 's0', children: ['x'] }, { id: 'b', label: 's1', children: ['y'] }, { id: 'c', label: 's2', children: ['z'] }, { id: 'x', label: '7' }, { id: 'y', label: '"hi"' }, { id: 'z', label: '3.5' }] }, caption: 'The list `[7, "hi", 3.5]`: three equal-size slots (`s0`–`s2`, the middle row) in one block, each holding a reference to an object stored somewhere else. Indexing finds the slot in $O(1)$; following the reference is one more step.' },
        { t: 'p', text: 'This costs memory. A list of a million distinct integers uses about **40 MB** measured with `tracemalloc`: 8 MB for the slots, plus about 32 bytes for each integer object. The standard-library **`array.array`** stores the values themselves in the slots, like a C array, so all elements must have one numeric type (`\'i\'` for C ints, `\'q\'` for 64-bit ints, `\'d\'` for floats). The same million 64-bit integers take about **8 MB**. **`bytearray`** is the same idea for bytes (values 0–255), mutable, one byte per slot.' },
        { t: 'table', head: ['Type', 'Slots hold', 'Element types', 'Memory for $10⁶$ ints', 'Use for'], rows: [
          ['`list`', 'references', 'anything, mixed', '≈ 40 MB', 'almost everything in interviews and everyday code'],
          ['`array.array(\'q\')`', 'the values', 'one numeric type', '≈ 8 MB', 'large homogeneous numeric data in pure Python'],
          ['`bytearray`', 'bytes', '0–255', '1 MB per $10⁶$ bytes', 'binary data, mutable byte buffers'],
          ['`tuple`', 'references', 'anything', 'as `list`, no spare slots', 'fixed records, dict keys'],
        ], caption: 'Measured on 64-bit CPython 3.13. All four index in $O(1)$ and insert in the middle in $O(n)$: they are all arrays.' },
        { t: 'p', text: 'For numerical work, the third-party library **NumPy** provides arrays of values with operations that loop in C; it is the reason Python is used for scientific computing. Interviews and this course use plain lists. The asymptotic costs are the same for all of them; the differences are memory and constant factors.' },
      ],
    },
    {
      id: 'two-d', title: 'Two-dimensional arrays: row-major layout', label: 'essential',
      blocks: [
        { t: 'p', text: 'A grid of $R$ rows and $C$ columns can be stored in **one** array of $R × C$ slots by laying the rows end to end: row 0 first, then row 1, and so on. This is **row-major** order. Cell $(r, c)$ is preceded by $r$ full rows of $C$ cells and then $c$ cells of its own row, so:' },
        { t: 'formula', text: 'index(r, c) = r × C + c        and back:  r = index // C,  c = index % C', caption: 'Row-major indexing for an $R × C$ grid. Still $O(1)$ per access.' },
        { t: 'figure', diagram: { kind: 'array', values: ['0,0', '0,1', '0,2', '1,0', '1,1', '1,2'], pointers: { 'index(1, 1) = 4': 4 }, highlight: [3, 4, 5] }, caption: 'A $2 × 3$ grid flattened row by row. Cell $(1, 1)$ is at $1 × 3 + 1 = 4$. Row 1 (highlighted) is one contiguous run of slots.' },
        { t: 'p', text: 'In Python the usual representation is a **list of lists**, `grid[r][c]`: an outer list of references to row lists. Each row is contiguous, the rows are not adjacent to each other, and access is two $O(1)$ indexings. The flat form saves the outer list and keeps everything in one block; the list of lists is easier to read. Both are fine; [Grids and Matrices](#matrices) uses the list of lists.' },
        { t: 'callout', tone: 'counterexample', title: '`[[0] * C] * R` makes R references to one row', blocks: [
          { t: 'p', text: '`[0] * C` builds one row. Multiplying the *outer* list copies the **reference** to that row $R$ times, so every "row" is the same list object, and writing one cell changes the whole column:' },
          { t: 'code', code: `grid = [[0] * 3] * 2
grid[0][0] = 9
print(grid)            # [[9, 0, 0], [9, 0, 0]]  both rows changed

grid = [[0] * 3 for _ in range(2)]   # a new list per row
grid[0][0] = 9
print(grid)            # [[9, 0, 0], [0, 0, 0]]` },
          { t: 'p', text: '`[0] * C` itself is safe because integers are immutable: assigning to a cell replaces the reference in that slot, it does not change the shared `0` object.' },
        ] },
      ],
    },
    {
      id: 'when', title: 'Strengths, weaknesses, alternatives and real uses', label: 'essential',
      blocks: [
        { t: 'table', head: ['Strengths', 'Weaknesses'], rows: [
          ['$O(1)$ access to any index', '$O(n)$ insertion and deletion except at the end'],
          ['Compact: no per-element pointers (for value arrays)', 'Fixed capacity; growing needs a new block and a copy'],
          ['Sequential scans are very fast on real hardware (caches)', 'Search by value is $O(n)$ unless the array is kept sorted'],
          ['Simple, and the base of most other structures', 'Inserting into a sorted array to keep it sorted is $O(n)$ per insertion'],
        ] },
        { t: 'p', text: '**Use an array** when you access elements by position, scan them in order, or add and remove mostly at the end. That describes most data. **Look elsewhere** when the workload is dominated by something an array is slow at:' },
        { t: 'table', head: ['If you need…', 'Use', 'Chapter'], rows: [
          ['fast insert and remove at both ends', '`collections.deque`', '[Queues and Deques](#queues-and-deques)'],
          ['fast insert and remove in the middle, given a position', 'a linked list', '[Linked Lists](#linked-lists)'],
          ['"is this value present?" in $O(1)$', 'a hash set', '[Hash Maps and Hash Sets](#hash-tables)'],
          ['the smallest element, repeatedly, under insertions', 'a heap', '[Heaps](#heaps)'],
          ['sorted order under insertions and deletions', 'a balanced search tree', '[Balanced Trees](#avl-trees)'],
        ] },
        { t: 'p', text: '**Real uses:** image pixels (a flat row-major array of colour values), audio samples, the buffer behind every string, network packets (`bytearray`), lookup tables indexed by a small integer (counting sort, a 26-slot letter count), the storage of heaps and hash tables, and every DP table. Whenever the key is a small integer, an array indexed by it is the fastest map there is.' },
      ],
    },
    {
      id: 'locality', title: 'Theory versus practice: caches reward contiguity', label: 'advanced',
      blocks: [
        { t: 'p', text: 'The RAM model says every memory access costs one step. Real hardware does not: the processor keeps small, fast **caches** close to it and fetches memory in **cache lines** of 64 bytes at a time. Reading `a[i]` from main memory brings `a[i + 1]`, `a[i + 2]`, … (whatever fits in the line) into the cache as a side effect, so a sequential scan pays the slow trip roughly once per 64 bytes. Hardware **prefetchers** also notice sequential patterns and fetch ahead. Scattered accesses, as in following linked-list pointers, can pay the full trip every time.' },
        { t: 'p', text: 'You can see this even through Python\'s interpreter overhead. Summing a $3000 × 3000$ list of lists of floats **row by row** took 1.05 s; the same loop **column by column** (`for c …: for r …: grid[r][c]`) took 2.55 s. Same number of additions, same $Θ(R × C)$; the column order jumps to a different row list on every access. In C, where the interpreter cost disappears, the gap is often 5–10×.' },
        { t: 'p', text: 'The lesson is the one from [Chapter 9](#python-toolkit): Big-O decides how cost *grows*; constant factors, including memory layout, decide which of two algorithms with the same growth is faster. Traverse arrays in storage order, and prefer arrays to pointer-based structures when both have the same complexity.' },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { viz: 'array-pointers', state: { mode: 'reverse' }, caption: 'Step through two pointers on an array. The **Reverse in place** tab runs `reverse_range`; **Move zeroes** shows the read and write pointers of compaction (a practice problem below: try it first if you want to solve it unaided).' },
    { diagram: { kind: 'array', values: [12, 7, 3, 9, 5], pointers: { 'base + 3 × 8': 3 }, highlight: [3] }, caption: 'Indexing: `a[3]` is found at `base + 3 × 8` without looking at slots 0–2.' },
    { diagram: { kind: 'array', values: [3, 1, 3, 2, 3, 4], pointers: { write: 2, read: 4 }, highlight: [0, 1] }, caption: 'Compaction, removing every 3 from `[3, 1, 3, 2, 3, 4]`. The read index has reached 4; the kept values 1 and 2 have been copied to slots 0 and 1 (highlighted), and `write` = 2 is where the next kept value goes. `write ≤ read` always.' },
    { diagram: { kind: 'array', values: [7, 6, 5, 1, 2, 3, 4], pointers: { 'k = 3': 2 }, highlight: [0, 1, 2] }, caption: 'Rotation by 3, midway. After reversing everything (`[7, 6, 5, 4, 3, 2, 1]`) and then the last four (`[1, 2, 3, 4]`), one reversal remains: the first three, `7 6 5` → `5 6 7`, giving `[5, 6, 7, 1, 2, 3, 4]`.' },
    { diagram: { kind: 'grid', cells: [[0, 1, 2, 3], [4, 5, 6, 7], [8, 9, 10, 11]], highlight: [[1, 2]] }, caption: 'Row-major numbering of a $3 × 4$ grid: each cell shows its flat index. Cell $(1, 2)$ is $1 × 4 + 2 = 6$; going back, $6 // 4 = 1$ and $6 % 4 = 2$.' },
  ],

  // F — code
  code: [
    {
      id: 'fixed-array', title: 'A fixed-capacity array, built by hand',
      code: `class FixedArray:
    """An array of fixed capacity. Slots 0 .. size-1 hold the elements."""

    def __init__(self, capacity):
        self.slots = [None] * capacity      # one block, allocated once
        self.size = 0

    def get(self, i):
        if not 0 <= i < self.size:
            raise IndexError(i)
        return self.slots[i]

    def insert(self, i, x):
        if self.size == len(self.slots):
            raise OverflowError("array is full")
        if not 0 <= i <= self.size:
            raise IndexError(i)
        for j in range(self.size, i, -1):   # shift right, from the end
            self.slots[j] = self.slots[j - 1]
        self.slots[i] = x
        self.size += 1

    def delete(self, i):
        if not 0 <= i < self.size:
            raise IndexError(i)
        x = self.slots[i]
        for j in range(i, self.size - 1):   # shift left, from the gap
            self.slots[j] = self.slots[j + 1]
        self.size -= 1
        self.slots[self.size] = None        # clear the vacated slot
        return x

    def find(self, x):
        for j in range(self.size):          # linear search
            if self.slots[j] == x:
                return j
        return -1

a = FixedArray(5)
for x in [10, 20, 40]:
    a.insert(a.size, x)                     # append: nothing shifts
a.insert(2, 30)                             # 40 moves right
print(a.slots, a.size)                      # [10, 20, 30, 40, None] 4
print(a.delete(0), a.slots)                 # 10 [20, 30, 40, None, None]
print(a.find(40), a.find(99))               # 2 -1`,
      walkthrough: [
        { lines: [4, 6], text: '`[None] * capacity` allocates every slot at once; the block never grows. `size` counts the slots in use, always a prefix `0 .. size − 1`.' },
        { lines: [8, 11], text: 'Indexing checks the bounds, then reads one slot: $O(1)$. The check uses `size`, not the capacity: slots past `size` exist but hold no element.' },
        { lines: [13, 17], text: 'Insertion can fail two ways: the array is full, or `i` is outside $0 … size$. Note `i == size` is allowed: that is an append.' },
        { lines: [18, 21], text: 'The shift runs `j = size, size − 1, …, i + 1`, copying slot `j − 1` into slot `j`. Going **backwards** matters: each slot is copied before it is overwritten. That is $size − i$ moves, then one write: $O(n − i)$.' },
        { lines: [23, 31], text: 'Deletion saves the element, then copies `j + 1` into `j` for `j = i … size − 2`, **forwards** from the gap: $size − i − 1$ moves. Clearing the old last slot is not needed for correctness, but it drops the reference so the object can be freed.' },
        { lines: [33, 37], text: 'Search by value has no shortcut in an unsorted array: check each slot. $O(1)$ if found first, $O(n)$ if absent.' },
        { lines: [39, 45], text: 'Inserting 30 at index 2 moves only 40 (one element after the position). Deleting index 0 moves the three elements after it.' },
      ],
      tests: [
        { input: '(lambda f: (f.insert(0, 1), f.insert(0, 2), f.insert(1, 3), f.slots)[-1])(FixedArray(4))', expected: '[2, 3, 1, None]' },
        { input: '(lambda f: (f.insert(0, "a"), f.insert(1, "b"), f.delete(0), f.get(0))[-1])(FixedArray(2))', expected: "'b'" },
        { input: 'FixedArray(3).find(1)', expected: '-1' },
      ],
    },
    {
      id: 'in-place-tools', title: 'In place: reverse, compact and rotate',
      code: `def reverse_range(a, lo, hi):
    """Reverse a[lo..hi] (inclusive) in place."""
    while lo < hi:
        a[lo], a[hi] = a[hi], a[lo]
        lo += 1
        hi -= 1

def remove_all(a, val):
    """Remove every val from a in place, keeping order. Returns the new length."""
    write = 0
    for read in range(len(a)):
        if a[read] != val:
            a[write] = a[read]          # keep it: copy down to write
            write += 1
    del a[write:]                       # drop the leftover tail once
    return write

def rotate_right(a, k):
    """Rotate a right by k positions in place."""
    n = len(a)
    if n == 0:
        return
    k %= n                              # rotating by n changes nothing
    reverse_range(a, 0, n - 1)          # whole array
    reverse_range(a, 0, k - 1)          # first k
    reverse_range(a, k, n - 1)          # the rest

nums = [1, 2, 3, 4, 5, 6, 7]
rotate_right(nums, 3)
print(nums)                             # [5, 6, 7, 1, 2, 3, 4]
vals = [3, 1, 3, 2, 3, 4]
print(remove_all(vals, 3), vals)        # 3 [1, 2, 4]`,
      walkthrough: [
        { lines: [1, 6], text: 'Swap the two ends and move both indices inwards. Each swap fixes two elements; the loop stops when the indices meet or cross. $⌊(hi − lo + 1)/2⌋$ swaps, $O(1)$ extra space. Python\'s tuple assignment `a[lo], a[hi] = a[hi], a[lo]` swaps without a temporary variable you have to name.' },
        { lines: [8, 16], text: 'The read/write pointer. `read` visits every slot once; `write` advances only for kept values, so `write ≤ read` and nothing unread is overwritten. Each element is copied at most once: $O(n)$. `del a[write:]` removes the stale tail in one $O(n − write)$ operation, instead of one deletion per removed value.' },
        { lines: [18, 26], text: '`k %= n` handles $k ≥ n$ (rotating by $n$ is the identity) and makes $k = 0$ a no-op: `reverse_range(a, 0, −1)` does nothing because `lo < hi` fails. Three reversals, each element swapped at most twice: $O(n)$ time, $O(1)$ extra space. Worked example 3 proves the result is correct.' },
      ],
      tests: [
        { input: '(lambda a: (rotate_right(a, 3), a)[-1])([1, 2, 3, 4, 5, 6, 7])', expected: '[5, 6, 7, 1, 2, 3, 4]' },
        { input: '(lambda a: (rotate_right(a, 10), a)[-1])([1, 2, 3])', expected: '[3, 1, 2]' },
        { input: '(lambda a: (rotate_right(a, 2), a)[-1])([])', expected: '[]' },
        { input: '(lambda a: (remove_all(a, 3), a))([3, 1, 3, 2, 3, 4])', expected: '(3, [1, 2, 4])' },
        { input: '(lambda a: (remove_all(a, 7), a))([7, 7])', expected: '(0, [])' },
      ],
    },
    {
      id: 'grid', title: 'A grid stored in one flat array',
      code: `class Grid:
    """An R x C grid stored row by row (row-major) in one flat list."""

    def __init__(self, rows, cols, fill=0):
        self.rows, self.cols = rows, cols
        self.cells = [fill] * (rows * cols)

    def _index(self, r, c):
        if not (0 <= r < self.rows and 0 <= c < self.cols):
            raise IndexError((r, c))
        return r * self.cols + c

    def get(self, r, c):
        return self.cells[self._index(r, c)]

    def set(self, r, c, value):
        self.cells[self._index(r, c)] = value

    def row(self, r):
        start = r * self.cols
        return self.cells[start:start + self.cols]   # one contiguous slice

g = Grid(2, 3)
g.set(1, 1, 5)
g.set(0, 2, 7)
print(g.cells)          # [0, 0, 7, 0, 5, 0]
print(g.row(1))         # [0, 5, 0]
print(divmod(4, 3))     # (1, 1): flat index 4 is cell (1, 1)`,
      walkthrough: [
        { lines: [4, 6], text: 'One list of $R × C$ slots. Because `fill` is shared by every slot, use an immutable value (a number, `None`); the aliasing danger of `[[0] * C] * R` does not arise here because there are no row lists to share.' },
        { lines: [8, 11], text: 'The bounds check must test `r` and `c` separately. Checking only `0 <= r * C + c < R * C` would accept $(0, C)$, which is really $(1, 0)$: the flat index wraps into the next row.' },
        { lines: [19, 21], text: 'A row is a contiguous run of $C$ slots starting at $r × C$, so it can be sliced out directly ($O(C)$ for the copy). A column is not contiguous: its cells are $C$ slots apart.' },
        { lines: [28, 28], text: '`divmod(i, C)` returns `(i // C, i % C)`, the inverse of the formula: flat index back to $(r, c)$.' },
      ],
      tests: [
        { input: '(lambda g: (g.set(1, 1, 5), g.set(0, 2, 7), g.cells)[-1])(Grid(2, 3))', expected: '[0, 0, 7, 0, 5, 0]' },
        { input: '(lambda g: (g.set(2, 0, 9), g.row(2))[-1])(Grid(3, 2))', expected: '[9, 0]' },
        { input: 'Grid(4, 5)._index(3, 4)', expected: '19' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'Read or write `a[i]`', best: '$O(1)$', average: '$O(1)$', worst: '$O(1)$', space: '$O(1)$', why: 'The address `base + i × s` takes a constant number of operations for any $i$.' },
      { operation: 'Search by value, unsorted', best: '$O(1)$', average: '$Θ(n)$', worst: '$O(n)$', space: '$O(1)$', why: 'Linear scan. Best: found at index 0. If the target is at a uniformly random position, about $n/2$ checks on average; absent means all $n$.' },
      { operation: 'Search by value, sorted', best: '$O(1)$', worst: '$O(log n)$', space: '$O(1)$', why: 'Binary search halves the candidate range each step ([Binary Search](#binary-search)).' },
      { operation: 'Insert at the end (room left)', best: '$O(1)$', worst: '$O(1)$', space: '$O(1)$', why: 'Write into slot `size`; nothing shifts. If the array is full, a fixed array cannot grow: see Dynamic Arrays.' },
      { operation: 'Insert at index $i$', best: '$O(1)$ at the end', average: '$Θ(n)$', worst: '$O(n)$ at the front', space: '$O(1)$', why: '$n − i$ elements shift right. A uniformly random position shifts $n/2$ on average.' },
      { operation: 'Delete at index $i$', best: '$O(1)$ at the end', average: '$Θ(n)$', worst: '$O(n)$ at the front', space: '$O(1)$', why: '$n − i − 1$ elements shift left to close the gap.' },
      { operation: 'Reverse; rotate by $k$ (three reversals)', worst: '$O(n)$', space: '$O(1)$', why: '$⌊n/2⌋$ swaps; rotation is three reversals, each element swapped at most twice.' },
      { operation: 'Remove all matches (read/write compaction)', worst: '$O(n)$', space: '$O(1)$', why: 'One pass; each element is copied at most once. Deleting matches one by one would be $O(nk)$ for $k$ matches.' },
      { operation: 'Grid cell $(r, c)$, row-major', worst: '$O(1)$', space: '$O(R × C)$ total', why: 'Index $r × C + c$, then an ordinary array access.' },
    ],
    notes: [
      { t: 'p', text: '$n$ is the number of elements. "Average" here assumes the position (or the target\'s position) is uniformly random; it is a statement about inputs, not about luck in the algorithm. Space is *extra* space beyond the array itself, which takes $Θ(n)$.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Tracing an insertion, and why the shift goes backwards', level: 'beginner',
      problem: [
        { t: 'p', text: 'An array of capacity 6 holds `[A, B, C, D]`. Insert `X` at index 1. Trace the shifting, count the moves, and show what goes wrong if you shift forwards.' },
      ],
      steps: [
        { text: '**Start.** size = 4. The elements at indices 1, 2, 3 (`B`, `C`, `D`) must each move one slot right: $n − i = 4 − 1 = 3$ moves.', state: { kind: 'array', values: ['A', 'B', 'C', 'D', '·', '·'], pointers: { i: 1 } } },
        { text: '**j = 4:** copy slot 3 into slot 4. `D` now appears twice; that is fine, slot 3 will be overwritten next.', state: { kind: 'array', values: ['A', 'B', 'C', 'D', 'D', '·'], highlight: [4] } },
        { text: '**j = 3, j = 2:** copy `C` into slot 3, then `B` into slot 2.', state: { kind: 'array', values: ['A', 'B', 'B', 'C', 'D', '·'], highlight: [2, 3] } },
        { text: '**Write:** `X` into slot 1, size becomes 5. Three moves and one write, as predicted.', state: { kind: 'array', values: ['A', 'X', 'B', 'C', 'D', '·'], highlight: [1] } },
        { text: '**Counterexample: shifting forwards.** Copy slot 1 into 2 first: `[A, B, B, D]`. `C` is gone before it was moved. Continuing, slot 2 into 3 gives `[A, B, B, B]`, and so on: every element after the position becomes `B`. Copy **away from** the gap\'s direction of growth: when making room on the right, start at the right end.', state: { kind: 'array', values: ['A', 'B', 'B', 'B', 'B', '·'], highlight: [2, 3, 4] } },
      ],
      takeaway: 'Insertion at $i$ costs $n − i$ moves. Shift right from the end; shift left (deletion) from the gap. The rule: never overwrite a slot before its element has been copied.',
    },
    {
      title: 'Remove duplicates from a sorted array, in place', level: 'easy',
      problem: [
        { t: 'p', text: 'Given a **sorted** list `a`, keep one copy of each value at the front, in order, using $O(1)$ extra space. Return the number of distinct values $k$; the first $k$ slots must hold them. Trace `a = [1, 1, 2, 3, 3, 3, 4]`.' },
      ],
      steps: [
        { text: '**Idea.** Because the list is sorted, equal values are adjacent, so a value is new exactly when it differs from the last value *kept*. Use the read/write pointer: `write` is the number of distinct values kept so far; the last kept value is `a[write − 1]`. Start with `write = 1` (the first element is always kept; an empty list returns 0).', state: { kind: 'array', values: [1, 1, 2, 3, 3, 3, 4], pointers: { write: 1, read: 1 } } },
        { text: '**read = 1:** `a[1] = 1` equals the last kept `a[0] = 1`: skip. **read = 2:** `2 ≠ 1`: copy to slot 1, write = 2.', state: { kind: 'array', values: [1, 2, 2, 3, 3, 3, 4], pointers: { write: 2, read: 2 }, highlight: [1] } },
        { text: '**read = 3:** `3 ≠ 2`: copy to slot 2, write = 3. **read = 4, 5:** both 3, equal to the last kept: skip.', state: { kind: 'array', values: [1, 2, 3, 3, 3, 3, 4], pointers: { write: 3, read: 5 }, highlight: [2] } },
        { text: '**read = 6:** `4 ≠ 3`: copy to slot 3, write = 4. Done: $k = 4$, and `a[0:4] = [1, 2, 3, 4]`. The rest of the list is leftover and can be ignored or deleted with `del a[4:]`.', state: { kind: 'array', values: [1, 2, 3, 4, 3, 3, 4], pointers: { write: 4 }, highlight: [0, 1, 2, 3] } },
        { text: '**Why it is correct.** Invariant: after reading position $r$, `a[0:write]` holds each distinct value of `a[0:r+1]` once, in order. A value equal to `a[write − 1]` is a repeat (sorted input puts all copies together), and one that differs is larger than everything kept, so appending it keeps the order. **Cost:** one pass, $O(n)$ time, $O(1)$ extra space. Calling `a.pop(i)` on each duplicate instead would cost $O(n)$ per duplicate, $O(n²)$ for a list of mostly duplicates.' },
      ],
      takeaway: 'When an array operation would shift the tail many times, look for a single pass that moves each element once. The read/write pointer is that pass.',
    },
    {
      title: 'Rotation by three reversals, with a proof', level: 'medium',
      problem: [
        { t: 'p', text: 'Rotate `a = [1, 2, 3, 4, 5, 6, 7]` right by $k = 3$ in place, giving `[5, 6, 7, 1, 2, 3, 4]`. Trace the three-reversal method and prove it works for every $n$ and $k$.' },
      ],
      steps: [
        { text: '**Name the two blocks.** Split `a` into $X$ = the first $n − k$ elements and $Y$ = the last $k$: $X = [1, 2, 3, 4]$, $Y = [5, 6, 7]$. The array is $XY$; the goal is $YX$.' },
        { text: '**Reverse everything.** Reversing a concatenation reverses the order of the blocks *and* each block: $rev(XY) = rev(Y) rev(X)$. Result: `[7, 6, 5, 4, 3, 2, 1]`.', state: { kind: 'array', values: [7, 6, 5, 4, 3, 2, 1], highlight: [0, 1, 2] } },
        { text: '**Reverse the first $k$.** The first $k$ slots hold $rev(Y)$; reversing it gives $Y$: `[5, 6, 7, 4, 3, 2, 1]`.', state: { kind: 'array', values: [5, 6, 7, 4, 3, 2, 1], highlight: [3, 4, 5, 6] } },
        { text: '**Reverse the rest.** The last $n − k$ slots hold $rev(X)$; reversing gives $X$: `[5, 6, 7, 1, 2, 3, 4]` = $YX$. ∎', state: { kind: 'array', values: [5, 6, 7, 1, 2, 3, 4] } },
        { text: '**Proof in general.** The only fact used is $rev(XY) = rev(Y) rev(X)$: in $XY$ the last element is the last of $Y$, which reversal puts first, and so on; the $k$ elements of $Y$ end up, reversed, in the first $k$ slots. Then $rev(rev(Y)) = Y$ and $rev(rev(X)) = X$. Nothing depends on the values, on $n$ or on $k$, as long as $0 ≤ k < n$, which `k %= n` guarantees. **Edge cases:** $k = 0$ gives $Y$ empty, and all three reversals together restore the original; $n = 0$ returns early.' },
        { text: '**Cost.** The three reversals perform $⌊n/2⌋ + ⌊k/2⌋ + ⌊(n − k)/2⌋ ≤ n$ swaps: $O(n)$ time, $O(1)$ extra. **Alternatives:** `a[:] = a[-k:] + a[:-k]` is $O(n)$ time but $O(n)$ extra space; rotating by one position $k$ times is $O(nk)$, which is $O(n²)$ when $k ≈ n/2$.' },
      ],
      takeaway: 'Rotation is "swap two blocks", and two blocks can be swapped in place by reversing the whole and then each part. The proof is one identity: $rev(XY) = rev(Y) rev(X)$.',
    },
    {
      title: 'Deleting many positions: one at a time versus one pass', level: 'hard',
      problem: [
        { t: 'p', text: 'A list of $n$ readings must have every position in a set `bad` removed, $|bad| = k$. A colleague writes `for i in sorted(bad, reverse=True): del a[i]`. Analyse it, explain why it deletes from the back, and give a better method.' },
      ],
      steps: [
        { text: '**Why reverse order?** Deleting index $i$ shifts every later element one slot left, so every index *greater* than $i$ in `bad` would now point at the wrong element. Deleting the largest index first only shifts elements that come after it, which have already been dealt with. **Counterexample in forward order:** `a = [10, 20, 30]`, `bad = {0, 1}`: `del a[0]` gives `[20, 30]`, then `del a[1]` removes 30 instead of 20.' },
        { text: '**Cost.** `del a[i]` costs $n − i − 1$ shifts (where $n$ is the current length). If the bad positions are spread evenly, each deletion shifts about half of what remains: $Θ(n)$ per deletion, $Θ(nk)$ in total. When $k$ is a constant fraction of $n$ (say every second reading), that is $Θ(n²)$.' },
        { text: '**One pass instead.** Build the result with the read/write pointer, or in Python with a comprehension: `a[:] = [x for i, x in enumerate(a) if i not in bad]`. `bad` must be a set so that `i not in bad` is $O(1)$ on average; with a list it would be $O(k)$ and the "one pass" would be $O(nk)$ again.' },
        { text: '**Cost of the pass.** $n$ iterations, each $O(1)$ average: $O(n)$ time. The comprehension uses $O(n)$ extra space for the new list; the read/write version uses $O(1)$.' },
        { text: '**Measured** (CPython 3.13, $n = 200,000$, every second index bad): one-by-one deletion 6.5 s, the comprehension 0.037 s. A 175-fold difference, and the gap grows linearly with $n$.' },
      ],
      takeaway: 'Repeated middle deletions cost $Θ(n)$ each. When many elements must go, rebuild in one pass, and keep the "which ones?" test $O(1)$ with a set.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'misconception', title: '"Arrays have O(1) insertion"', blocks: [
      { t: 'p', text: 'Only at the end, and only when there is room. Insertion at index $i$ shifts $n − i$ elements: $O(n)$ at the front, $Θ(n)$ on average. $O(1)$ insertion *at a known position* belongs to linked lists, which pay with $O(n)$ indexing instead.' },
    ] },
    { kind: 'mistake', title: 'Shifting in the wrong direction', blocks: [
      { t: 'p', text: 'Making room by copying slot $i$ into $i + 1$ first overwrites the element at $i + 1$ before it moves (worked example 1). Shift right starting from the end; shift left starting from the gap.' },
    ] },
    { kind: 'mistake', title: 'Removing from a list while iterating over it', blocks: [
      { t: 'p', text: '`for x in a: if x < 0: a.remove(x)` skips elements: after a removal, everything shifts left and the loop\'s internal index moves past the element that slid into the current slot. On `[-1, -2, 3]` it leaves `[-2, 3]`. It is also $O(n²)$. Build a new list, or use the read/write pointer.' },
      { t: 'code', code: `a = [-1, -2, 3]
for x in a:
    if x < 0:
        a.remove(x)
print(a)    # [-2, 3]   -2 slid into slot 0 and was never examined` },
    ] },
    { kind: 'mistake', title: '`[[0] * C] * R`', blocks: [
      { t: 'p', text: 'All $R$ rows are the same list object; writing `grid[0][0]` changes every row. Use `[[0] * C for _ in range(R)]`.' },
    ] },
    { kind: 'edge-case', title: 'Negative indices wrap silently', blocks: [
      { t: 'p', text: 'In Python `a[-1]` is the last element, so an off-by-one such as `a[i - 1]` at $i = 0$ reads the end of the array instead of raising an error. When you look at a neighbour, check the bound explicitly: `if i > 0 and a[i - 1] …`.' },
    ] },
    { kind: 'edge-case', title: 'Empty arrays, k ≥ n and k = 0', blocks: [
      { t: 'p', text: 'Rotation by $k ≥ n$ must reduce $k$ modulo $n$, and $n = 0$ must be handled before the modulo (division by zero). Compaction on an empty list returns 0. "Remove duplicates" on an empty list must not read `a[0]`. Test these three inputs on every array function.' },
    ] },
    { kind: 'mistake', title: 'Slicing inside a loop or a recursion', blocks: [
      { t: 'p', text: '`a[1:]` copies $n − 1$ references. A recursion that passes `a[1:]` down does $(n − 1) + (n − 2) + … = Θ(n²)$ copying, and a loop that slices each iteration is quadratic too. Pass indices (`lo`, `hi`) instead of slices.' },
    ] },
    { kind: 'interview-pitfall', title: 'Ignoring the "in place, O(1) extra space" requirement', blocks: [
      { t: 'p', text: 'Many array questions say "modify the array in place". Building a new list and returning it, or `a = new_list` (which only rebinds the local name, [Chapter 3](#memory-and-references)), does not satisfy it. If you must build a new list, copy back with `a[:] = new_list`, and say that it uses $O(n)$ extra space.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'two-pointers', note: 'Reversal (indices from both ends), compaction (read/write pointers in the same direction) and merging from the back are all two-pointer techniques on arrays. [Two Pointers](#two-pointers) generalizes them.' },
    { pattern: 'prefix-sum', note: 'The *interview* problem builds prefix and suffix products in one array. Prefix sums are the same idea with addition: a precomputed array that answers range questions in $O(1)$.' },
    { pattern: 'binary-search', note: 'A sorted array supports $O(log n)$ search because the address formula gives $O(1)$ access to the middle. On a linked list, binary search would be $O(n)$.' },
    { pattern: 'matrix-traversal', note: 'Row-major indexing and the list-of-lists layout are the base of every grid problem in [Grids and Matrices](#matrices).' },
  ],

  // K — problems
  problems: [
    {
      id: 'arrays/reverse-in-place', title: 'Reverse an array in place', level: 'beginner', patterns: ['two-pointers'],
      statement: [{ t: 'p', text: 'Reverse the list `a` in place, using $O(1)$ extra space. Do not use `a.reverse()`, `reversed` or slicing. Return nothing.' }],
      examples: [
        { input: 'a = [1, 2, 3, 4, 5]', output: 'a becomes [5, 4, 3, 2, 1]' },
        { input: 'a = ["h", "i"]', output: 'a becomes ["i", "h"]' },
        { input: 'a = []', output: 'a stays []' },
      ],
      constraints: ['$0 ≤ n ≤ 10⁵$'],
      hints: [
        'Where does `a[0]` end up? And `a[n − 1]`?',
        'Swap the two ends, then move inwards. When do you stop?',
        'Stop when the two indices meet or cross; the middle element of an odd-length list stays put.',
      ],
      bruteForce: {
        idea: 'Build a reversed copy, then copy it back into `a`.',
        code: `def reverse_in_place(a):
    n = len(a)
    copy = [a[n - 1 - i] for i in range(n)]
    for i in range(n):
        a[i] = copy[i]`,
        time: '$O(n)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Swap a[lo] and a[hi] and move the indices towards each other until they meet.',
        code: `def reverse_in_place(a):
    lo, hi = 0, len(a) - 1
    while lo < hi:
        a[lo], a[hi] = a[hi], a[lo]
        lo += 1
        hi -= 1`,
        time: '$O(n)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Invariant:** at the start of each iteration, the elements outside `lo..hi` are already in their reversed positions, and `a[lo..hi]` is the original middle segment, unchanged. Initially the outside is empty. A swap places the original `a[lo]` at position `hi` and vice versa, which are their reversed positions ($i ↔ n − 1 − i$, and `lo + hi = n − 1` throughout), so the invariant holds after the indices move. When `lo ≥ hi`, at most one element remains in the middle, and a single element is its own reverse. ∎' },
        { t: 'p', text: '$⌊n/2⌋$ swaps, each $O(1)$: $O(n)$ time, two integer variables: $O(1)$ space. For $n = 0$, `hi = −1` and the loop never runs.' },
      ],
      tests: [
        { input: '(lambda a: (reverse_in_place(a), a)[-1])([1, 2, 3, 4, 5])', expected: '[5, 4, 3, 2, 1]' },
        { input: '(lambda a: (reverse_in_place(a), a)[-1])(["h", "i"])', expected: "['i', 'h']" },
        { input: '(lambda a: (reverse_in_place(a), a)[-1])([])', expected: '[]' },
        { input: '(lambda a: (reverse_in_place(a), a)[-1])([7])', expected: '[7]' },
      ],
    },
    {
      id: 'arrays/remove-element', title: 'Remove element', level: 'easy', patterns: ['two-pointers'],
      statement: [{ t: 'p', text: 'Remove every occurrence of `val` from `a` **in place**. Return $k$, the number of elements that are not equal to `val`; the first $k$ slots of `a` must hold them in their original order. What is left after slot $k$ does not matter. Use $O(1)$ extra space.' }],
      examples: [
        { input: 'a = [3, 2, 2, 3], val = 3', output: '2, a starts with [2, 2]' },
        { input: 'a = [0, 1, 2, 2, 3, 0, 4, 2], val = 2', output: '5, a starts with [0, 1, 3, 0, 4]' },
        { input: 'a = [], val = 1', output: '0' },
      ],
      constraints: ['$0 ≤ n ≤ 10⁵$'],
      hints: [
        'Deleting each match with `a.pop(i)` works. What does it cost when most elements match?',
        'You never need to move a kept element more than once. Where should the next kept element go?',
        'Keep a `write` index: the number of kept elements so far. Scan with `read`; copy kept elements to `write`.',
      ],
      bruteForce: {
        idea: 'Scan; whenever a[i] == val, pop it (everything after shifts left) and do not advance i.',
        code: `def remove_element(a, val):
    i = 0
    while i < len(a):
        if a[i] == val:
            a.pop(i)          # O(n - i) shift
        else:
            i += 1
    return len(a)`,
        time: '$O(n²)$ worst (e.g. every element matches near the front)', space: '$O(1)$',
      },
      optimized: {
        idea: 'Read/write pointer: copy each kept element down to the write index.',
        code: `def remove_element(a, val):
    write = 0
    for read in range(len(a)):
        if a[read] != val:
            a[write] = a[read]
            write += 1
    return write`,
        time: '$O(n)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Invariant:** after processing `a[0..read]`, slots `a[0:write]` hold exactly the elements of `a[0..read]` that differ from `val`, in order. Each kept element is written to slot `write` and `write` increases; a match is skipped. Since `write ≤ read`, the slot being written has already been read, so no unread element is lost. At the end, `a[0:write]` is the answer and $k$ = `write`. ∎' },
        { t: 'p', text: 'Each element is read once and written at most once: $O(n)$. The brute force is correct too, but each `pop(i)` shifts the tail; with $m$ matches it costs up to $O(nm)$, which is $O(n²)$ when $m$ grows with $n$.' },
      ],
      tests: [
        { input: '(lambda a: (remove_element(a, 3), a[:2]))([3, 2, 2, 3])', expected: '(2, [2, 2])' },
        { input: '(lambda a: (lambda k: (k, a[:k]))(remove_element(a, 2)))([0, 1, 2, 2, 3, 0, 4, 2])', expected: '(5, [0, 1, 3, 0, 4])' },
        { input: 'remove_element([], 1)', expected: '0' },
        { input: 'remove_element([4, 4, 4], 4)', expected: '0' },
      ],
    },
    {
      id: 'arrays/move-zeroes', title: 'Move zeroes to the end', level: 'medium', patterns: ['two-pointers'],
      statement: [{ t: 'p', text: 'Move all zeros in `a` to the end, **in place**, keeping the relative order of the non-zero elements. Use $O(1)$ extra space and $O(n)$ time.' }],
      examples: [
        { input: 'a = [0, 1, 0, 3, 12]', output: 'a becomes [1, 3, 12, 0, 0]' },
        { input: 'a = [0]', output: 'a stays [0]' },
        { input: 'a = [4, 0, 5, 0, 0, 6]', output: 'a becomes [4, 5, 6, 0, 0, 0]' },
      ],
      constraints: ['$0 ≤ n ≤ 10⁵$'],
      hints: [
        'Compare with "remove element" with `val = 0`. What is different?',
        'After compaction, the first $k$ slots hold the non-zeros in order. What should the remaining slots hold?',
        'Alternatively, swap `a[read]` with `a[write]` instead of copying: each zero is pushed right as the non-zeros are pulled left.',
      ],
      bruteForce: {
        idea: 'Collect the non-zeros, count the zeros, and write both back.',
        code: `def move_zeroes(a):
    nonzero = [x for x in a if x != 0]
    zeros = len(a) - len(nonzero)
    a[:] = nonzero + [0] * zeros`,
        time: '$O(n)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Read/write pointer that swaps: every non-zero is swapped down to the write index.',
        code: `def move_zeroes(a):
    write = 0
    for read in range(len(a)):
        if a[read] != 0:
            a[write], a[read] = a[read], a[write]
            write += 1`,
        time: '$O(n)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Invariant:** after processing position `read`, `a[0:write]` holds the non-zeros of the original `a[0..read]` in order, and `a[write..read]` holds only zeros. Initially both are empty. If `a[read]` is non-zero, it is swapped with `a[write]`, which is a zero (it lies in the all-zero region) unless `write == read`, in which case the swap does nothing. Either way the non-zero joins the prefix and the zero region shifts one to the right. If `a[read]` is zero, the zero region simply grows. At the end, the prefix holds every non-zero in order and the rest is all zeros. ∎' },
        { t: 'p', text: 'One pass, at most one swap per element: $O(n)$ time, $O(1)$ space. Order is preserved because non-zeros are placed at `write` in the order they are read. A tempting wrong answer, swapping each zero with the *last* element, is $O(n)$ but breaks the order: `[0, 1, 2]` becomes `[2, 1, 0]`.' },
      ],
      tests: [
        { input: '(lambda a: (move_zeroes(a), a)[-1])([0, 1, 0, 3, 12])', expected: '[1, 3, 12, 0, 0]' },
        { input: '(lambda a: (move_zeroes(a), a)[-1])([0])', expected: '[0]' },
        { input: '(lambda a: (move_zeroes(a), a)[-1])([4, 0, 5, 0, 0, 6])', expected: '[4, 5, 6, 0, 0, 0]' },
        { input: '(lambda a: (move_zeroes(a), a)[-1])([])', expected: '[]' },
      ],
    },
    {
      id: 'arrays/first-missing-positive', title: 'First missing positive', level: 'hard', patterns: ['hash-counting'],
      statement: [
        { t: 'p', text: 'Given an unsorted list `a` of integers, return the smallest positive integer that does **not** appear in it. Your solution must run in $O(n)$ time and use $O(1)$ extra space (you may modify `a`).' },
      ],
      examples: [
        { input: 'a = [1, 2, 0]', output: '3' },
        { input: 'a = [3, 4, -1, 1]', output: '2' },
        { input: 'a = [7, 8, 9, 11, 12]', output: '1' },
      ],
      constraints: ['$1 ≤ n ≤ 10⁵$', '$−2³¹ ≤ a[i] ≤ 2³¹ − 1$'],
      hints: [
        'With a set this is easy: try $1, 2, 3, …$ until one is missing. What extra space does that use?',
        'The answer is at most $n + 1$. Why? So only values in $1 … n$ matter.',
        'Use the array itself as the set: try to put each value $v$ in $1 … n$ at index $v − 1$. Then scan for the first index $i$ with `a[i] != i + 1`.',
        'Place values by swapping `a[i]` into its home `a[a[i] − 1]`, repeating at the same $i$ until `a[i]` is out of range or its home already holds the right value.',
      ],
      bruteForce: {
        idea: 'Put the values in a set and test 1, 2, 3, … in turn.',
        code: `def first_missing_positive(a):
    present = set(a)
    k = 1
    while k in present:
        k += 1
    return k`,
        time: '$O(n)$ average', space: '$O(n)$',
      },
      optimized: {
        idea: 'Cyclic placement: swap each value v in 1..n to index v − 1, then the first index whose value is wrong gives the answer.',
        code: `def first_missing_positive(a):
    n = len(a)
    for i in range(n):
        while 1 <= a[i] <= n and a[a[i] - 1] != a[i]:
            home = a[i] - 1
            a[i], a[home] = a[home], a[i]
    for i in range(n):
        if a[i] != i + 1:
            return i + 1
    return n + 1`,
        time: '$O(n)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: '**The answer is in $1 … n + 1$.** $n$ values can cover at most the $n$ numbers $1 … n$. If they all appear, the answer is $n + 1$; otherwise it is the smallest missing one in $1 … n$. Values $≤ 0$ or $> n$ can never be the answer and never block it, so they can be ignored.' },
        { t: 'p', text: '**After the placement loop, every value $v$ in $1 … n$ that occurs in `a` sits at index $v − 1$.** The `while` stops at position $i$ only when `a[i]` is out of range or `a[a[i] − 1]` already equals `a[i]`. Each swap puts a value at its home index, where it stays forever (a value at home fails the `while` condition, so it is never swapped away). Hence when the loop ends, every in-range value has been placed at home, or a copy of it is already there. The second loop then returns the first $i$ whose home does not hold $i + 1$, which is the smallest missing positive. ∎' },
        { t: 'p', text: '**Why $O(n)$ despite the nested loop:** every swap puts at least one value at its home index permanently, and there are only $n$ homes, so the total number of swaps over the *whole* run is at most $n$. The `while` tests that fail cost one per outer iteration. Total: $O(n)$. (This "count the total work, not the work per iteration" argument is [Amortized Analysis](#amortized-analysis), the chapter after next.) The condition `a[a[i] − 1] != a[i]` (not `a[i] != i + 1`) is what stops an infinite loop on duplicates: with `[1, 1]`, at $i = 1$ the home of 1 already holds 1, so we stop.' },
      ],
      tests: [
        { input: 'first_missing_positive([1, 2, 0])', expected: '3' },
        { input: 'first_missing_positive([3, 4, -1, 1])', expected: '2' },
        { input: 'first_missing_positive([7, 8, 9, 11, 12])', expected: '1' },
        { input: 'first_missing_positive([1, 1])', expected: '2' },
        { input: 'first_missing_positive([2, 1])', expected: '3' },
      ],
    },
    {
      id: 'arrays/product-except-self', title: 'Product of array except self', level: 'interview', patterns: ['prefix-sum'],
      statement: [
        { t: 'p', text: 'Given a list `a` of $n ≥ 2$ integers, return a list `out` where `out[i]` is the product of every element of `a` **except** `a[i]`. Do it in $O(n)$ time **without using division**. Follow-up: use $O(1)$ extra space besides the output list.' },
      ],
      examples: [
        { input: 'a = [1, 2, 3, 4]', output: '[24, 12, 8, 6]' },
        { input: 'a = [-1, 1, 0, -3, 3]', output: '[0, 0, 9, 0, 0]' },
        { input: 'a = [2, 3]', output: '[3, 2]' },
      ],
      constraints: ['$2 ≤ n ≤ 10⁵$', 'Every product fits in a 32-bit integer (in Python, ints never overflow anyway).'],
      hints: [
        'The brute force multiplies $n − 1$ numbers for each $i$. What work is repeated between neighbouring $i$?',
        'Why is "total product divided by `a[i]`" not allowed, and what breaks when `a` contains a zero?',
        '`out[i]` = (product of everything left of $i$) × (product of everything right of $i$). Can you compute all the left products in one pass?',
        'Fill `out` with left products in a forward pass, then sweep backwards with a running right product, multiplying it in.',
      ],
      bruteForce: {
        idea: 'For each i, multiply every other element.',
        code: `def product_except_self(a):
    n = len(a)
    out = []
    for i in range(n):
        p = 1
        for j in range(n):
            if j != i:
                p *= a[j]
        out.append(p)
    return out`,
        time: '$O(n²)$', space: '$O(1)$ besides the output',
      },
      optimized: {
        idea: 'Prefix products from the left into out, then multiply in suffix products with one running variable from the right.',
        code: `def product_except_self(a):
    n = len(a)
    out = [1] * n
    left = 1
    for i in range(n):          # out[i] = a[0] * ... * a[i-1]
        out[i] = left
        left *= a[i]
    right = 1
    for i in range(n - 1, -1, -1):   # times a[i+1] * ... * a[n-1]
        out[i] *= right
        right *= a[i]
    return out`,
        time: '$O(n)$', space: '$O(1)$ besides the output',
      },
      whyItWorks: [
        { t: 'p', text: '**Decomposition.** The product of all elements except `a[i]` is $L_i × R_i$, where $L_i = a[0] ⋯ a[i − 1]$ (empty product 1 for $i = 0$) and $R_i = a[i + 1] ⋯ a[n − 1]$ (1 for $i = n − 1$). Multiplication is commutative and associative, so grouping the left and right parts separately gives the same product.' },
        { t: 'p', text: '**First loop invariant:** at the top of iteration $i$, `left` $= L_i$. True for $i = 0$; after `left *= a[i]` it is $L_(i+1)$. So `out[i]` $= L_i$. **Second loop invariant:** at the top of iteration $i$ (going down), `right` $= R_i$; after the loop body `out[i]` $= L_i × R_i$. ∎' },
        { t: 'p', text: '**Why not division?** `total // a[i]` fails when `a[i] = 0` (division by zero), and with one zero every other entry must be 0 while the entry at the zero is the product of the rest, so a division solution needs special cases for zero, one zero and two or more zeros. The prefix/suffix method needs none. **Space:** the output list is required anyway; besides it, only `left` and `right`.' },
      ],
      tests: [
        { input: 'product_except_self([1, 2, 3, 4])', expected: '[24, 12, 8, 6]' },
        { input: 'product_except_self([-1, 1, 0, -3, 3])', expected: '[0, 0, 9, 0, 0]' },
        { input: 'product_except_self([2, 3])', expected: '[3, 2]' },
        { input: 'product_except_self([0, 0, 5])', expected: '[0, 0, 0]' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'mcq', id: 'kc-index-o1', prompt: [{ t: 'p', text: 'Why does reading `a[i]` take the same time for $i = 0$ and $i = 999,999$?' }], options: [
        { text: 'Its address is `base + i × s`: one multiplication and one addition, whatever $i$ is.', correct: true, why: 'The address is computed, not searched for.' },
        { text: 'Python caches recently used elements.', correct: false, why: 'Caching affects constant factors on real hardware, not the $O(1)$ bound; the formula alone gives $O(1)$.' },
        { text: 'The array is sorted.', correct: false, why: 'Indexing works on any array. Sorting matters for search by *value*, not by position.' },
        { text: 'It does not: larger indices take longer.', correct: false, why: 'That is true for linked lists, where element $i$ is $i$ links away, not for arrays.' },
      ] },
      { type: 'short', id: 'kc-shifts', prompt: [{ t: 'p', text: 'An array holds 10 elements. How many elements move when a new one is inserted at index 3?' }], accept: ['7', 'seven'],
        why: 'The elements at indices 3 to 9 shift right: $n − i = 10 − 3 = 7$.' },
      { type: 'truefalse', id: 'kc-row-major', prompt: [{ t: 'p', text: 'In a $4 × 5$ grid stored row-major in a flat array, cell $(2, 3)$ is at index 13.' }], answer: true,
        why: '$r × C + c = 2 × 5 + 3 = 13$. Two full rows of 5 come before row 2, then 3 cells of row 2.' },
    ],
    mcqs: [
      { type: 'complexity', id: 'cx-insert-front-loop', prompt: [{ t: 'p', text: 'What is the time complexity of building a list of $n$ elements this way?' }], code: `a = []
for x in data:          # n items
    a.insert(0, x)`, options: [
        { text: '$Θ(n²)$', correct: true, why: 'Insertion number $k$ shifts the $k − 1$ elements already there: $0 + 1 + … + (n − 1) = n(n − 1)/2$.' },
        { text: '$Θ(n)$', correct: false, why: 'That would be `append`. Inserting at the front shifts every element already in the list.' },
        { text: '$Θ(n log n)$', correct: false, why: 'Nothing halves; each step does work proportional to the current length.' },
        { text: '$Θ(1)$ per insertion, because lists are arrays', correct: false, why: 'Arrays give $O(1)$ *indexing*; making room at the front is $O(n)$.' },
      ] },
      { type: 'mcq', id: 'mcq-average-insert', prompt: [{ t: 'p', text: 'If every insertion position $0 … n$ is equally likely, how many elements does an insertion shift on average?' }], options: [
        { text: '$n/2$', correct: true, why: 'The average of $n, n − 1, …, 0$ over $n + 1$ positions is $n/2$. Still $Θ(n)$.' },
        { text: '$log₂ n$', correct: false, why: 'There is no halving: each position shifts everything to its right.' },
        { text: '$1$', correct: false, why: 'Only an insertion just before the last element shifts exactly one.' },
        { text: '$n$', correct: false, why: 'That is the worst case (insertion at the front), not the average.' },
      ] },
      { type: 'trace', id: 'trace-alias-grid', prompt: [{ t: 'p', text: 'What does this print?' }], code: `g = [[0] * 2] * 3
g[1][0] = 5
print(g)`, answer: '[[5, 0], [5, 0], [5, 0]]',
        why: 'The outer `* 3` copies the reference to one row three times; all three "rows" are the same list, so the write shows up in each.' },
      { type: 'trace', id: 'trace-rotate', prompt: [{ t: 'p', text: 'This is rotation right by $k = 2$ with the three reversals (whole, first $k$, rest). What does it print?' }], code: `a = [1, 2, 3, 4, 5]
a.reverse()
a[0:2] = a[0:2][::-1]
a[2:] = a[2:][::-1]
print(a)`, answer: '[4, 5, 1, 2, 3]',
        why: 'Reverse all: `[5, 4, 3, 2, 1]`. First two: `[4, 5, 3, 2, 1]`. Last three: `[4, 5, 1, 2, 3]`. The last two elements moved to the front.' },
      { type: 'mcq', id: 'mcq-remove-while-iterating', prompt: [{ t: 'p', text: 'Why does `for x in a: if x % 2 == 0: a.remove(x)` leave `[2, 3]` when `a = [2, 2, 3]`?' }], options: [
        { text: 'After removing the first 2, the second 2 slides into slot 0, and the loop moves on to slot 1 without examining it.', correct: true, why: 'The loop keeps an index; removals shift elements underneath it, so the element that slides into the current slot is skipped.' },
        { text: '`remove` deletes the last occurrence, not the first.', correct: false, why: '`remove(x)` deletes the first occurrence. The problem is the shifting during iteration.' },
        { text: 'Python iterates over a copy of the list.', correct: false, why: 'If it did, both 2s would be examined and removed. It iterates over the live list.' },
        { text: '`2 % 2` is not 0.', correct: false, why: 'It is 0; the first 2 was removed. The second one was never looked at.' },
      ] },
      { type: 'complexity', id: 'cx-compaction', prompt: [{ t: 'p', text: 'The read/write compaction pass removes all $k$ matches from a list of length $n$. What is its time?' }], options: [
        { text: '$O(n)$, independent of $k$', correct: true, why: 'Each element is read once and written at most once; matches cost nothing extra.' },
        { text: '$O(nk)$', correct: false, why: 'That is deleting matches one at a time, with a shift for each.' },
        { text: '$O(k)$', correct: false, why: 'Every element must be examined to find the matches.' },
        { text: '$O(n log n)$', correct: false, why: 'No sorting or halving is involved.' },
      ] },
      { type: 'mcq', id: 'mcq-array-module', prompt: [{ t: 'p', text: 'A program stores 50 million 64-bit integer readings and runs out of memory with a list. What is the most direct fix in the standard library?' }], options: [
        { text: '`array.array(\'q\', …)`, which stores the 8-byte values directly in the slots.', correct: true, why: 'A list stores an 8-byte reference *plus* a separate integer object (about 32 bytes) per element: roughly 40 bytes against 8.' },
        { text: 'A tuple instead of a list.', correct: false, why: 'A tuple also stores references to separate integer objects; it saves only the spare capacity.' },
        { text: 'A dict from index to value.', correct: false, why: 'A hash table adds keys, hashes and empty slots: far more memory, not less.' },
        { text: 'A `deque`.', correct: false, why: 'A deque also holds references, in blocks; it helps with fast ends, not memory per element.' },
      ] },
      { type: 'mcq', id: 'mcq-sorted-insert', prompt: [{ t: 'p', text: 'You keep an array sorted so that search is $O(log n)$. What does each insertion cost?' }], options: [
        { text: '$O(n)$: finding the position is $O(log n)$, but shifting to make room is $O(n)$.', correct: true, why: 'The shift dominates. This is why `bisect.insort` is $O(n)$.' },
        { text: '$O(log n)$, because binary search finds the position.', correct: false, why: 'Finding the position is only half the work; the elements after it must still move.' },
        { text: '$O(1)$, because insertion only touches one slot.', correct: false, why: 'Only an insertion at the end touches one slot.' },
        { text: '$O(n log n)$, because the array is re-sorted.', correct: false, why: 'No re-sort is needed: the new element is placed directly at its position.' },
      ] },
      { type: 'mcq', id: 'mcq-locality', prompt: [{ t: 'p', text: '[Advanced] Both loops are $Θ(R × C)$. Why is summing a large grid row by row faster than column by column?' }], options: [
        { text: 'Row order reads memory sequentially, so each cache line fetched serves several accesses; column order jumps between rows.', correct: true, why: 'Measured 1.05 s against 2.55 s for a $3000 × 3000$ grid in CPython; the difference is a constant factor, not the growth rate.' },
        { text: 'Column order does more additions.', correct: false, why: 'Both do exactly $R × C$ additions.' },
        { text: 'Python optimizes row loops into C.', correct: false, why: 'Both are ordinary Python loops; the difference comes from the memory system.' },
        { text: 'Column order is $Θ(R × C²)$.', correct: false, why: 'Each cell is visited once in either order.' },
      ] },
    ],
    conceptual: [
      { id: 'con-array-tradeoff', question: 'Explain, from the three defining properties of an array, why indexing is $O(1)$ but inserting at the front is $O(n)$. Which property would you have to give up to make front insertion $O(1)$, and what would it cost?',
        modelAnswer: [{ t: 'p', text: 'Because the slots are contiguous and all the same size, the address of slot $i$ is `base + i × s`, computed in constant time, so indexing is $O(1)$. The same contiguity means elements occupy a prefix with no holes: to put a new element at index 0, the elements in slots $0 … n − 1$ must each move one slot right to free slot 0, which is $n$ moves, $O(n)$. To make front insertion $O(1)$ you must give up contiguity, as a linked list does: each element points to the next, so a new first node just points at the old one. But then element $i$ can only be reached by following $i$ links, so indexing becomes $O(i)$, and every node pays for a pointer. (A deque or a circular buffer keeps blocks contiguous but lets the start move, which gives $O(1)$ at both ends while keeping $O(1)$ or near-$O(1)$ indexing; that is a different compromise.)' }],
        rubric: ['Derives $O(1)$ indexing from contiguity and equal slot size via the address formula.', 'Explains that inserting at the front shifts all $n$ elements.', 'Identifies contiguity as the property to give up (linked list).', 'States the cost: $O(n)$ indexing and per-node pointer overhead.'] },
      { id: 'con-in-place', question: 'What does "in place" mean for an array algorithm, why do interviewers ask for it, and why is `a = [x for x in a if x != v]` inside a function not in place even though it "changes a"?',
        modelAnswer: [{ t: 'p', text: 'An in-place algorithm uses $O(1)$ extra memory beyond its input: it rearranges the elements inside the given array using a few index variables, rather than building a second array of size $n$. Interviewers ask for it because it tests whether you can work with the array layout (shifting, swapping, read/write pointers) and because in real systems the data can be too large to copy. The comprehension builds a brand-new list of up to $n$ elements, which is $O(n)$ extra space, and `a = …` only rebinds the function\'s local name `a` to that new list: the caller\'s list is not modified at all. `a[:] = …` would modify the caller\'s list, but it still uses $O(n)$ extra space while the new list is built.' }],
        rubric: ['Defines in place as $O(1)$ extra space.', 'Gives a reason it matters (memory, or testing array technique).', 'Explains that the comprehension allocates a new $O(n)$ list.', 'Explains that rebinding a local name does not change the caller\'s list.'] },
    ],
    codingExercises: [
      { id: 'ex-rotate-left',
        prompt: [{ t: 'p', text: 'Write `rotate_left(a, k)` that rotates `a` **left** by `k` positions in place with $O(1)$ extra space: `[1, 2, 3, 4, 5]` rotated left by 2 is `[3, 4, 5, 1, 2]`. Handle $k ≥ n$ and empty lists. Return nothing.' }],
        starterCode: `def rotate_left(a, k):
    pass`,
        solution: `def rotate_left(a, k):
    n = len(a)
    if n == 0:
        return
    k %= n

    def rev(lo, hi):
        while lo < hi:
            a[lo], a[hi] = a[hi], a[lo]
            lo += 1
            hi -= 1

    rev(0, k - 1)       # first k
    rev(k, n - 1)       # the rest
    rev(0, n - 1)       # whole array`,
        tests: [
          { input: '(lambda a: (rotate_left(a, 2), a)[-1])([1, 2, 3, 4, 5])', expected: '[3, 4, 5, 1, 2]' },
          { input: '(lambda a: (rotate_left(a, 7), a)[-1])([1, 2, 3])', expected: '[2, 3, 1]' },
          { input: '(lambda a: (rotate_left(a, 3), a)[-1])([])', expected: '[]' },
          { input: '(lambda a: (rotate_left(a, 0), a)[-1])([9, 8])', expected: '[9, 8]' },
        ] },
      { id: 'ex-dedupe-sorted',
        prompt: [{ t: 'p', text: 'Write `dedupe_sorted(a)` for a **sorted** list: keep one copy of each value at the front, in order, in place, and return the number of distinct values $k$. Worked example 2 explains the method.' }],
        starterCode: `def dedupe_sorted(a):
    pass`,
        solution: `def dedupe_sorted(a):
    if not a:
        return 0
    write = 1
    for read in range(1, len(a)):
        if a[read] != a[write - 1]:
            a[write] = a[read]
            write += 1
    return write`,
        tests: [
          { input: '(lambda a: (lambda k: (k, a[:k]))(dedupe_sorted(a)))([1, 1, 2, 3, 3, 3, 4])', expected: '(4, [1, 2, 3, 4])' },
          { input: 'dedupe_sorted([])', expected: '0' },
          { input: '(lambda a: (lambda k: (k, a[:k]))(dedupe_sorted(a)))([5, 5, 5])', expected: '(1, [5])' },
          { input: '(lambda a: (lambda k: (k, a[:k]))(dedupe_sorted(a)))([1, 2, 3])', expected: '(3, [1, 2, 3])' },
        ] },
    ],
    masteryChallenge: {
      id: 'arrays/merge-sorted-in-place', title: 'Merge two sorted arrays in place', level: 'interview', patterns: ['two-pointers'],
      statement: [
        { t: 'p', text: 'You are given two sorted lists. `a` has length $m + n$: its first $m$ slots hold sorted values and its last $n$ slots are placeholders (zeros). `b` has length $n$ and is sorted. Merge `b` into `a` so that `a` holds all $m + n$ values in sorted order. Do it in $O(m + n)$ time and $O(1)$ extra space. Return nothing.' },
        { t: 'p', text: 'Explain why merging from the front fails to be $O(1)$ space, and prove that merging from the back never overwrites a value of `a` that has not been used yet.' },
      ],
      examples: [
        { input: 'a = [1, 2, 3, 0, 0, 0], m = 3, b = [2, 5, 6], n = 3', output: 'a becomes [1, 2, 2, 3, 5, 6]' },
        { input: 'a = [1], m = 1, b = [], n = 0', output: 'a stays [1]' },
        { input: 'a = [0], m = 0, b = [1], n = 1', output: 'a becomes [1]' },
      ],
      constraints: ['$0 ≤ m, n ≤ 10⁵$', '`len(a) == m + n`', 'Both inputs are sorted in non-decreasing order.'],
      hints: [
        'Copying `b` into the tail and sorting is correct. What does it cost?',
        'Merging from the front, where does the smaller element go, and what happens to the value of `a` already sitting in that slot?',
        'Where does the largest of all $m + n$ values belong? Is that slot free?',
        'Fill `a` from position $m + n − 1$ downwards, taking the larger of `a[i]` and `b[j]` each time. When `b` runs out, stop: the rest of `a` is already in place.',
      ],
      bruteForce: {
        idea: 'Copy b into the placeholder slots and sort the whole list.',
        code: `def merge_in_place(a, m, b, n):
    a[m:] = b
    a.sort()`,
        time: '$O((m + n) log(m + n))$', space: '$O(m + n)$ worst for Timsort\'s buffer',
      },
      optimized: {
        idea: 'Three indices from the back: i over a\'s values, j over b, w the slot to write. Place the larger of a[i] and b[j] at w.',
        code: `def merge_in_place(a, m, b, n):
    i, j, w = m - 1, n - 1, m + n - 1
    while j >= 0:
        if i >= 0 and a[i] > b[j]:
            a[w] = a[i]
            i -= 1
        else:
            a[w] = b[j]
            j -= 1
        w -= 1`,
        time: '$O(m + n)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Why not from the front.** The smallest value belongs in slot 0, which already holds `a[0]`. If `b[0]` is smaller, writing it there destroys `a[0]` unless you first save it somewhere, and in the worst case every value of `a` must be saved: $O(m)$ extra space, or $O(m)$ shifting per element of `b` ($O(mn)$ time) if you shift instead.' },
        { t: 'p', text: '**No unread value is overwritten.** At every step, `w = i + j + 1`: initially $(m + n − 1) = (m − 1) + (n − 1) + 1$, and each iteration decreases `w` and exactly one of `i`, `j` by 1. While `j ≥ 0`, `w = i + j + 1 > i`, so the write slot is strictly to the right of every unused value of `a` (which live in `a[0..i]`). ∎' },
        { t: 'p', text: '**The result is sorted.** Invariant: `a[w+1 .. m+n−1]` holds the largest $m + n − 1 − w$ values of both inputs, in sorted order. Each step writes the larger of the two largest remaining values, which is the largest remaining overall because both inputs are sorted; it is at most everything already placed. When `j < 0`, every value of `b` has been placed and the remaining `a[0..i]` are the smallest values, already sorted and already in their final slots (because `w = i` at that moment). If `i < 0` first, the `else` branch copies the rest of `b`. Ties go to `b` (the `>` is strict), which does not affect the result. Each iteration places one value of `b` or `a`: at most $m + n$ iterations, $O(1)$ extra variables.' },
      ],
      tests: [
        { input: '(lambda a: (merge_in_place(a, 3, [2, 5, 6], 3), a)[-1])([1, 2, 3, 0, 0, 0])', expected: '[1, 2, 2, 3, 5, 6]' },
        { input: '(lambda a: (merge_in_place(a, 1, [], 0), a)[-1])([1])', expected: '[1]' },
        { input: '(lambda a: (merge_in_place(a, 0, [1], 1), a)[-1])([0])', expected: '[1]' },
        { input: '(lambda a: (merge_in_place(a, 3, [1, 2], 2), a)[-1])([4, 5, 6, 0, 0])', expected: '[1, 2, 4, 5, 6]' },
        { input: '(lambda a: (merge_in_place(a, 2, [3, 4], 2), a)[-1])([1, 2, 0, 0])', expected: '[1, 2, 3, 4]' },
      ],
    },
  },

  // M — summary sheet
  summary: {
    keyIdeas: [
      'An **array** is one contiguous block of equal-size slots with a fixed number of slots. Elements occupy a prefix `0 … size − 1`; **capacity** is the number of slots allocated.',
      '**Indexing is $O(1)$** because `address(i) = base + i × s`: arithmetic, not search. Python checks bounds; negative indices count from the end.',
      '**Search by value** is $O(n)$ unsorted, $O(log n)$ sorted. Keeping an array sorted makes each insertion $O(n)$.',
      '**Insert at $i$** shifts $n − i$ elements right (from the end backwards); **delete at $i$** shifts $n − i − 1$ left (from the gap forwards). $O(1)$ at the end, $O(n)$ at the front, $n/2$ on average.',
      '**In place** = $O(1)$ extra space. Three techniques: swap from both ends (reverse), read/write pointer (compaction, $O(n)$ instead of $O(nk)$), rotation by three reversals.',
      'A **Python list** stores references (≈ 40 bytes per int including the object); `array.array` stores values (8 bytes per 64-bit int); `bytearray` stores bytes.',
      '**Row-major**: cell $(r, c)$ of an $R × C$ grid is at $r × C + c$; back with `divmod(i, C)`. Build grids with `[[0] * C for _ in range(R)]`, never `[[0] * C] * R`.',
      'Never remove from a list while iterating over it, and never slice inside a loop or recursion when indices will do.',
      'Real hardware rewards sequential access (cache lines); traverse in storage order. It changes constants, not Big-O. [Advanced]',
    ],
    complexity: [
      { operation: '`a[i]` read / write', worst: '$O(1)$', why: 'Address formula.' },
      { operation: 'Search unsorted / sorted', worst: '$O(n)$ / $O(log n)$', why: 'Linear scan / binary search.' },
      { operation: 'Insert or delete at $i$', average: '$Θ(n)$', worst: '$O(n)$', why: '$n − i$ shifts; $n/2$ on average.' },
      { operation: 'Append (room left), pop last', worst: '$O(1)$', why: 'Nothing shifts.' },
      { operation: 'Reverse, rotate, compact', worst: '$O(n)$', space: '$O(1)$', why: 'Each element moves a bounded number of times.' },
    ],
    templates: [
      { id: 'tpl-two-ends', title: 'Two indices from both ends', code: `lo, hi = 0, len(a) - 1
while lo < hi:
    a[lo], a[hi] = a[hi], a[lo]     # or: compare, then move one side
    lo += 1
    hi -= 1` },
      { id: 'tpl-compact', title: 'Read/write compaction', code: `write = 0
for read in range(len(a)):
    if keep(a[read]):
        a[write] = a[read]
        write += 1
del a[write:]          # optional: drop the tail` },
      { id: 'tpl-rotate', title: 'Rotate right by k in place', code: `k %= n                   # after checking n > 0
reverse(a, 0, n - 1)
reverse(a, 0, k - 1)
reverse(a, k, n - 1)` },
      { id: 'tpl-grid', title: 'Grid creation and row-major index', code: `grid = [[0] * C for _ in range(R)]     # independent rows
flat_index = r * C + c
r, c = divmod(flat_index, C)` },
    ],
  },

  flashcards: [
    { id: 'fc-def', front: 'The three defining properties of an array?', back: 'One contiguous block; equal-size slots; a fixed number of slots.' },
    { id: 'fc-address', front: 'Address of `a[i]`?', back: '`base + i × s` for slot size `s`: computed in $O(1)$.' },
    { id: 'fc-insert-cost', front: 'Cost of inserting at index $i$ into an array of size $n$?', back: '$n − i$ shifts: $O(1)$ at the end, $O(n)$ at the front, $n/2$ on average.' },
    { id: 'fc-shift-dir', front: 'Which direction do you shift when inserting? When deleting?', back: 'Insert: copy right starting from the end. Delete: copy left starting from the gap. Never overwrite before copying.' },
    { id: 'fc-in-place', front: 'What does "in place" mean?', back: '$O(1)$ extra space beyond the input: rearrange inside the array with a few indices.' },
    { id: 'fc-compact', front: 'Remove all matches from an array in $O(n)$?', back: 'Read/write pointer: copy each kept element to `a[write]`, then `write += 1`.' },
    { id: 'fc-rotate', front: 'Rotate right by $k$ in place?', back: 'Reverse all, reverse the first $k$, reverse the rest (after `k %= n`). Proof: $rev(XY) = rev(Y) rev(X)$.' },
    { id: 'fc-row-major', front: 'Row-major index of $(r, c)$ in an $R × C$ grid?', back: '$r × C + c$; inverse `divmod(i, C)`.' },
    { id: 'fc-grid-bug', front: 'What is wrong with `[[0] * C] * R`?', back: 'All rows are one shared list. Use `[[0] * C for _ in range(R)]`.' },
    { id: 'fc-list-vs-array', front: 'Python `list` versus `array.array`?', back: 'list: references to objects, any types, ≈ 40 bytes per int. array: values inline, one numeric type, 8 bytes per 64-bit int.' },
    { id: 'fc-remove-iter', front: 'Why not `a.remove(x)` inside `for x in a`?', back: 'Shifting under the loop skips elements, and it is $O(n²)$.' },
    { id: 'fc-sorted-insert', front: 'Cost of an insertion that keeps an array sorted?', back: '$O(n)$: $O(log n)$ to find the spot, $O(n)$ to shift.' },
  ],
};
