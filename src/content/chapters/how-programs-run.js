// Chapter 2 · How Programs Run: The Machine Model. Data only (schema v1): no functions, no markup.
export default {
  schemaVersion: 1,
  id: 'how-programs-run',

  // A — objectives
  objectives: [
    'Describe memory as a long row of numbered bytes, and explain what an **address** is.',
    'Explain what the CPU does on every tick (fetch, decode, execute) and what a **program counter** is.',
    'State the **RAM model**: which operations count as one basic step, and what that model deliberately ignores.',
    'Compute the address of `a[i]` from the start address and element size, and explain why that makes indexing $O(1)$.',
    'Explain how Python runs your code (source → bytecode → interpreter), and why one line of Python can be many machine steps or a hidden loop.',
    'Trace the **call stack** through nested function calls, and explain `RecursionError`.',
    'Know the rough cost ladder of the memory hierarchy, and why memory that sits close together is read faster. [Advanced]',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'intro-to-dsa': 'Counting basic steps as a function of $n$, and the informal meaning of $O(1)$, $O(n)$ and $O(n²)$. This chapter says what a "basic step" actually is.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'Picture a chef in a small kitchen. The chef can only work on what is on the counter in front of them. Ingredients they need often sit on a shelf within arm\'s reach. Everything else is in a fridge across the room, and rarer things must be fetched from a shop down the street.' },
    { t: 'p', text: 'A computer works the same way. The **CPU** is the chef: it does all the actual work, one small instruction at a time. **Memory** is the fridge: a huge store of numbered boxes the CPU can read from and write to. Between them sit small, fast **caches**, the shelf within reach. The disk is the shop.' },
    { t: 'p', text: 'In [Chapter 1](#intro-to-dsa) we measured algorithms by counting "basic steps". That only makes sense if we agree what a basic step is. This chapter builds the simple model of a computer that the rest of the course uses, shows how Python fits on top of it, and points out the places where the simple model and the real machine disagree.' },
    { t: 'predict', prompt: 'A list of 1,000,000 numbers is stored in memory. Roughly how many steps does it take to read the element at index 700,000: about 1, about 1,000, or about 700,000?', accept: ['1', 'one', 'about 1', 'o(1)'], placeholder: '1, 1000 or 700000', explain: 'About **one**. The computer does not walk to position 700,000. It *calculates* where that element lives from the start address and the element size, and reads that one place. This chapter shows exactly how.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'memory', title: 'Memory: a long row of numbered boxes', label: 'essential',
      blocks: [
        { t: 'p', text: 'At the lowest level a computer stores everything as **bits**: values that are either 0 or 1. Eight bits make a **byte**, which can hold one of $2⁸ = 256$ different values. Bigger values use several bytes: a 64-bit integer uses 8 bytes and can hold $2⁶⁴$ different values.' },
        { t: 'p', text: 'Main memory, also called **RAM**, is best pictured as one very long row of bytes. Each byte has a number, its **address**, starting from 0. A machine with 16 GB of memory has about 16 billion bytes, numbered from 0 up to about 16 billion.' },
        { t: 'p', text: 'Two operations are all memory offers: **read** the value at an address, and **write** a value to an address. The key property, and the reason it is called *Random Access* Memory, is that reading address 5 costs about the same as reading address 5,000,000,000. The CPU sends the address and the memory hardware selects that location directly; it does not walk past the earlier ones.' },
        { t: 'table', head: ['Term', 'Meaning'], rows: [
          ['bit', 'one 0 or 1'],
          ['byte', '8 bits; the smallest addressable unit of memory'],
          ['word', 'the CPU\'s natural chunk size: 8 bytes (64 bits) on most current machines'],
          ['address', 'the number of a byte in memory'],
          ['pointer (or reference)', 'a value that *is* an address: it says where something else is stored'],
        ], caption: 'The vocabulary used for the rest of the course.' },
        { t: 'p', text: 'The last row matters most. Because an address is just a number, it can itself be stored in memory. A stored address is called a **pointer**; Python calls the same idea a **reference**. A pointer lets one piece of data say "the rest of me is over there". Python\'s lists, linked lists, trees and graphs are all built from pointers, and [Chapter 3](#memory-and-references) shows how Python\'s variables are pointers too.' },
      ],
    },
    {
      id: 'cpu', title: 'The CPU: fetch, decode, execute', label: 'essential',
      blocks: [
        { t: 'p', text: 'The CPU understands only very simple **instructions**, such as "load the 8 bytes at address 4096 into a register", "add these two registers", "compare these two registers" and "if the last comparison was *less than*, continue at instruction 37". A **register** is one of a few dozen tiny storage slots inside the CPU itself, where values must be before the CPU can compute with them.' },
        { t: 'p', text: 'A compiled program is a list of such instructions stored in memory. The CPU keeps a special register, the **program counter**, that holds the address of the next instruction. Then it repeats one cycle, billions of times per second:' },
        { t: 'list', ordered: true, items: [
          '**Fetch** the instruction at the program counter.',
          '**Decode** it: which operation, which registers or addresses.',
          '**Execute** it, then move the program counter to the next instruction, or to a different one if the instruction was a jump.',
        ] },
        { t: 'p', text: 'Every `if`, `while` and `for` you write ends up as comparisons and **jumps**: a loop is a block of instructions whose last instruction jumps back to the first while some condition holds. The mastery challenge at the end of this chapter asks you to write a tiny machine that runs exactly this cycle.' },
        { t: 'note', text: 'A 3 GHz processor ticks 3 × 10⁹ times per second, and modern CPUs often finish several simple instructions per tick. Real CPUs also overlap and reorder instructions; the one-at-a-time cycle is the right mental model, not a literal description.' },
      ],
    },
    {
      id: 'ram-model', title: 'The RAM model: what counts as one step', label: 'essential',
      blocks: [
        { t: 'p', text: 'To analyse algorithms without caring which machine runs them, we use a simplified computer called the **RAM model** (Random Access Machine). It makes three assumptions.' },
        { t: 'list', ordered: true, items: [
          '**Each simple operation takes one step**: arithmetic on a number that fits in a word (`+`, `−`, `×`, `//`, `%`), a comparison, an assignment, reading or writing one memory location, following a pointer, a jump, calling or returning from a function.',
          '**Memory access is uniform**: reading any address costs one step, wherever it is and whatever was read before.',
          '**Loops and function calls are not simple operations.** Their cost is the total cost of all the steps they run.',
        ] },
        { t: 'p', text: 'Under this model, "how fast is this algorithm?" becomes "how many steps does it take, as a function of the input size $n$?". Constant factors (whether an addition is one step or three) do not change how the count *grows*, which is why the shorthand of [Chapter 1](#intro-to-dsa) drops them.' },
        { t: 'callout', tone: 'warning', title: 'The fine print: "fits in a word"', blocks: [
          { t: 'p', text: 'Adding two numbers is one step only when each fits in a machine word. Python integers can be arbitrarily large: adding two numbers with $d$ digits takes about $d$ steps, and multiplying them takes more. For the numbers in almost every interview problem (below about $2⁶³$) the one-step assumption is accurate. For huge numbers, such as $2^{100000}$, it is not.' },
        ] },
        { t: 'h', text: 'What the model ignores' },
        { t: 'p', text: 'The RAM model is a deliberate simplification. It ignores caches (some reads are 100 times faster than others), the fact that real CPUs do several things at once, and the overhead of an interpreter like Python. None of these change which algorithm wins for large $n$, which is the question the model is built to answer. They do explain why measured times are never exactly proportional to step counts. Keep the two ideas separate: **the model predicts growth; measurement reveals constants.**' },
      ],
    },
    {
      id: 'arrays-in-memory', title: 'Why indexing is one step: arrays in memory', label: 'essential',
      blocks: [
        { t: 'p', text: 'An **array** stores its elements side by side in memory, each taking the same number of bytes. If the array starts at address `base` and each element takes `size` bytes, then element 0 is at `base`, element 1 at `base + size`, and in general:' },
        { t: 'formula', text: 'address(a[i]) = base + i × size', caption: 'One multiplication, one addition, one read: a constant number of steps for any $i$.' },
        { t: 'p', text: 'That is the whole reason `a[i]` is $O(1)$: the position is *computed*, not *searched for*. It works only because two conditions hold: the elements are **contiguous** (no gaps) and **equally sized**. Break either and indexing stops being arithmetic.' },
        { t: 'p', text: 'A Python `list` keeps both conditions in a clever way. Its elements can be anything (an int, a string, another list) and of any size, so the list does not store the elements themselves. It stores a contiguous array of **references**, each exactly 8 bytes, and each reference points to an object stored elsewhere. Indexing computes the address of reference $i$, reads it, and follows it to the object: still a constant number of steps.' },
        { t: 'callout', tone: 'note', title: 'Two-dimensional data', blocks: [
          { t: 'p', text: 'Memory is one-dimensional, so a grid with `rows` rows and `cols` columns is laid out row after row (**row-major order**). Cell `(r, c)` is at flat position `r × cols + c`, and back again, `r, c = divmod(k, cols)`. A Python list of lists is different: each row is a separate list object with its own array, and the outer list holds references to the rows. Indexing `grid[r][c]` follows two references, still $O(1)$.' },
        ] },
        { t: 'p', text: 'Contiguity has a cost too. Inserting at the front of an array means moving every element one place along, which is $O(n)$. That trade-off, fast indexing against slow insertion in the middle, is the subject of [Chapter 12](#arrays).' },
      ],
    },
    {
      id: 'python', title: 'How Python runs your code', label: 'essential',
      blocks: [
        { t: 'p', text: 'The CPU cannot run Python directly. When you run a script, CPython (the standard Python) does two things.' },
        { t: 'list', ordered: true, items: [
          '**Compile** your source code into **bytecode**: a list of simple instructions for an imaginary machine, such as "push the value of local variable `a`" or "add the top two values".',
          '**Interpret** the bytecode: a loop written in C, the *interpreter loop*, fetches each bytecode instruction, decides what it means, and carries it out. It is the fetch-decode-execute cycle again, one level up.',
        ] },
        { t: 'p', text: 'You can see the bytecode with the standard `dis` module (see *The code*). A line like `return a + b` becomes about four bytecode instructions, and each bytecode instruction costs many CPU instructions: it must check the types of `a` and `b`, find the right addition for those types, create a new integer object for the result, and update bookkeeping. This is why a plain Python loop runs roughly 10 to 100 times slower than the same loop in C.' },
        { t: 'p', text: 'It is also why **built-ins are fast**. `sum(nums)` does the same $O(n)$ additions as a Python `for` loop, but its loop runs in C, so each step skips the interpreter. Same growth, much smaller constant.' },
        { t: 'h', text: 'One line is not one step' },
        { t: 'p', text: 'Under the RAM model, a line of Python costs the steps *it causes*, and some lines cause a lot.' },
        { t: 'table', head: ['Line', 'What it really does', 'Cost'], rows: [
          ['`x = nums[i]`', 'compute an address, read a reference', '$O(1)$'],
          ['`n = len(nums)`', 'read a length the list stores', '$O(1)$'],
          ['`part = nums[a:b]`', 'build a new list and copy $b − a$ references into it', '$O(b − a)$'],
          ['`t = s + u`', 'build a new string and copy both into it', '$O(len(s) + len(u))$'],
          ['`x in nums`', 'compare against elements one by one', '$O(n)$'],
          ['`nums.insert(0, x)`', 'move every reference one place right', '$O(n)$'],
          ['`f(x)`', 'create a frame, run the body, return', '$O(1)$ plus the body'],
        ], caption: 'A line costs what it causes. Copies and scans hide inside innocent-looking syntax.' },
      ],
    },
    {
      id: 'call-stack', title: 'Function calls and the call stack', label: 'essential',
      blocks: [
        { t: 'p', text: 'When a function is called, Python needs somewhere to keep that call\'s local variables and a note of where to continue when it returns. It creates a **frame** (also called an activation record) holding exactly that. Frames are kept on the **call stack**: a stack because the most recent call is always the first to finish.' },
        { t: 'list', items: [
          '**Call:** create a frame for the new call and put it on top. Execution moves into the function.',
          '**Return:** remove the top frame, hand the return value to the frame below, and continue there, exactly where it left off.',
          'Only the top frame is running. Every frame below is paused, waiting for the call above it to return.',
        ] },
        { t: 'p', text: 'Each frame takes memory, so the call stack has a limit. Python stops at a depth of 1,000 frames by default (`sys.getrecursionlimit()`) and raises `RecursionError`, rather than letting the program crash. This is why a function that calls itself $n$ times uses $O(n)$ memory even if it stores nothing else, a cost [Chapter 8](#space-complexity) counts explicitly.' },
        { t: 'callout', tone: 'interview', blocks: [
          { t: 'p', text: 'When an interviewer asks "what is the space complexity?" of a recursive solution, the call stack counts. A recursive walk down a path of length $n$ is $O(n)$ space. If $n$ can be 10⁵, mention that Python\'s recursion limit forces an iterative version with an explicit stack.' },
        ] },
        { t: 'note', text: 'In CPython the frames themselves live in ordinary memory, not in the CPU\'s hardware stack. What makes it a call stack is the order: last called, first returned.' },
      ],
    },
    {
      id: 'memory-hierarchy', title: 'The memory hierarchy and locality', label: 'advanced',
      blocks: [
        { t: 'p', text: 'The RAM model says every memory read costs the same. Real memory does not. A read from main memory takes around 100 nanoseconds, during which the CPU could have done hundreds of instructions. To hide that delay, CPUs keep copies of recently used memory in small, fast **caches**.' },
        { t: 'table', head: ['Where the data is', 'Typical size', 'Rough time to read'], rows: [
          ['register', 'a few hundred bytes', 'under 1 ns'],
          ['L1 cache', 'tens of KB', '≈ 1 ns'],
          ['L2 cache', 'hundreds of KB to a few MB', '≈ 4 ns'],
          ['L3 cache', 'several to tens of MB', '≈ 10–20 ns'],
          ['main memory (RAM)', 'GBs', '≈ 100 ns'],
          ['SSD', 'hundreds of GB to TBs', '≈ 100,000 ns (0.1 ms)'],
        ], caption: 'Orders of magnitude only; exact figures vary by machine. Each level down is larger and slower.' },
        { t: 'p', text: 'Memory moves between RAM and cache in blocks called **cache lines**, usually 64 bytes. Reading one byte brings its 63 neighbours along for free. So code that reads memory **sequentially** (an array from left to right) mostly hits the cache, while code that **jumps around** (following pointers to scattered objects) keeps missing it. This effect is called **locality**, and it can make two $O(n)$ loops differ several-fold in practice.' },
        { t: 'p', text: 'In Python the effect is smaller than in C, because interpreter overhead dominates and list elements are references to objects that may be scattered anyway. It becomes large in libraries such as NumPy, which store raw numbers contiguously and loop in C. The lesson for this course: locality is a real constant factor, it never changes the growth rate, and it is one reason arrays often beat linked structures in practice even when their Big-O costs match.' },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { diagram: { kind: 'array', values: [1000, 1008, 1016, 1024, 1032, 1040, 1048], pointers: { 'a[5]': 5 }, highlight: [5] }, caption: 'An array of 8-byte values starting at address 1000. Each cell shows the *address* where that element lives. `a[5]` is at 1000 + 5 × 8 = 1040: computed, not searched for.' },
    { diagram: { kind: 'grid', cells: [[0, 1, 2, 3], [4, 5, 6, 7], [8, 9, 10, 11]], highlight: [[1, 2]] }, caption: 'A 3 × 4 grid in row-major order: each cell shows its flat position. Cell (1, 2) is at 1 × 4 + 2 = 6, and `divmod(6, 4)` gives (1, 2) back.' },
    { diagram: { kind: 'stack', values: ['<module>', 'sum_squares(nums)', 'square(x=2)'] }, caption: 'The call stack while `square(2)` runs, called from `sum_squares`, called from the script itself. Only the top frame is running; the others wait for it to return.' },
  ],

  // F — code
  code: [
    {
      id: 'address-sim', title: 'Simulating memory and address arithmetic',
      code: `# Memory as one long row of cells. Each "element" takes SIZE cells.
SIZE = 8
memory = [0] * 1000          # 1,000 cells, all 0

def write_element(base, i, value):
    memory[base + i * SIZE] = value     # one computed address, one write

def read_element(base, i):
    return memory[base + i * SIZE]      # one computed address, one read

base = 400                   # our array starts at cell 400
for i, v in enumerate([7, 3, 9, 4]):
    write_element(base, i, v)

print(read_element(base, 2))       # 9
print(base + 2 * SIZE)             # 416: where a[2] lives`,
      walkthrough: [
        { lines: [2, 3], text: 'A Python list stands in for RAM: index = address. Every cell can be read or written in one step, which is the RAM model\'s uniform-access assumption.' },
        { lines: [5, 6], text: 'Writing element `i` computes its address with one multiplication and one addition. Nothing depends on how large `i` is.' },
        { lines: [8, 9], text: 'Reading is the same arithmetic. This is exactly what happens, in hardware, when you write `a[i]`.' },
        { lines: [11, 13], text: 'Store four values. They land at 400, 408, 416 and 424: contiguous and equally spaced, the two conditions indexing needs.' },
        { lines: [15, 16], text: 'Reading `a[2]` goes straight to cell 416 without touching cells 400 or 408.' },
      ],
      tests: [{ input: 'read_element(400, 3)', expected: '4' }],
    },
    {
      id: 'bytecode', title: 'Looking at Python\'s bytecode',
      code: `import dis

def add(a, b):
    return a + b

dis.dis(add)
# Typical output (Python 3.11; other versions differ in the details):
#   RESUME        0
#   LOAD_FAST     0 (a)
#   LOAD_FAST     1 (b)
#   BINARY_OP     0 (+)
#   RETURN_VALUE`,
      walkthrough: [
        { lines: [1, 1], text: '`dis` ("disassembler") is in the standard library. It prints the bytecode CPython compiled your function into.' },
        { lines: [6, 6], text: 'Disassemble `add` without calling it. Compilation already happened when the `def` ran.' },
        { lines: [9, 10], text: 'Push the two arguments onto the interpreter\'s own small value stack.' },
        { lines: [11, 11], text: 'Pop two values, add them, push the result. This single bytecode checks both types, picks integer (or string, or list) addition, and creates a new object: many CPU instructions.' },
        { lines: [12, 12], text: 'Return the value on top. The frame is removed from the call stack.' },
      ],
    },
    {
      id: 'call-stack-demo', title: 'Watching the call stack, and hitting its limit',
      code: `import sys

def square(x):
    return x * x

def sum_squares(nums):
    total = 0
    for x in nums:
        total += square(x)        # a new frame for each call
    return total

print(sum_squares([1, 2, 3]))     # 14

def depth(n):
    if n == 0:
        return 0
    return 1 + depth(n - 1)       # each call waits for the next

print(sys.getrecursionlimit())    # 1000 by default
print(depth(500))                 # 500: fine
try:
    depth(5000)
except RecursionError:
    print("too deep: the call stack hit its limit")`,
      walkthrough: [
        { lines: [6, 10], text: '`sum_squares` has its own frame holding `nums`, `total` and `x`. Each `square(x)` call pushes a frame on top, computes, and is popped; the stack never gets deeper than two function frames.' },
        { lines: [14, 17], text: '`depth(n)` calls itself before it can finish, so `depth(500)` has 500 frames waiting at once. Memory used grows with $n$ even though no list is created.' },
        { lines: [19, 19], text: 'The default limit is 1,000 frames. It is a safety net against runaway recursion, not a hardware limit.' },
        { lines: [21, 24], text: 'Going past the limit raises `RecursionError`, which can be caught like any other exception. The fix in real code is to rewrite the recursion as a loop with an explicit stack (Practice: *Nested list weight sum*).' },
      ],
    },
    {
      id: 'constant-factors', title: 'Same growth, different constants',
      code: `import time

def python_sum(nums):
    total = 0
    for x in nums:            # interpreted: every step goes through bytecode
        total += x
    return total

for n in [10**4, 10**5, 10**6]:
    nums = list(range(n))
    for f in [python_sum, sum]:   # sum's loop runs in C
        start = time.perf_counter()
        f(nums)
        ms = (time.perf_counter() - start) * 1000
        print(f"n={n:>9,}  {f.__name__:10} {ms:9.2f} ms")`,
      walkthrough: [
        { lines: [3, 7], text: 'An $O(n)$ loop in Python: about $n$ additions, each paying interpreter overhead.' },
        { lines: [11, 11], text: 'The built-in `sum` does the same $n$ additions, but its loop is compiled C.' },
        { lines: [9, 15], text: 'Read the output two ways. Down a column, each time grows about 10× when $n$ grows 10×: both are linear. Across a row, `sum` is several times faster: a smaller constant. The RAM model predicts the first; only measurement shows the second.' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'Read or write `a[i]`', best: '$O(1)$', worst: '$O(1)$', space: '$O(1)$', why: 'The address is computed as `base + i × size`: one multiply, one add, one memory access, whatever $i$ and $n$ are.' },
      { operation: '`len(a)`', best: '$O(1)$', worst: '$O(1)$', space: '$O(1)$', why: 'The list stores its length and updates it on every change; `len` just reads it. It never counts.' },
      { operation: 'Add or compare two small ints', best: '$O(1)$', worst: '$O(1)$', space: '$O(1)$', why: 'Numbers that fit in a machine word are handled by single CPU instructions (plus Python\'s fixed overhead).' },
      { operation: 'Add two $d$-digit ints', best: '$O(d)$', worst: '$O(d)$', space: '$O(d)$', why: 'Python stores big integers as many word-sized pieces and must add piece by piece, carrying, like long addition by hand.' },
      { operation: 'Slice `a[i:j]`', best: '$O(j − i)$', worst: '$O(j − i)$', space: '$O(j − i)$', why: 'A slice is a new list: $j − i$ references are copied into it. It is not a view of the original.' },
      { operation: 'Concatenate `s + t` (strings)', best: '$O(len(s) + len(t))$', worst: '$O(len(s) + len(t))$', space: '$O(len(s) + len(t))$', why: 'Strings cannot change, so a new string is built and both inputs are copied into it.' },
      { operation: 'Function call `f(x)`', best: '$O(1)$ + body', worst: '$O(1)$ + body', space: '$O(1)$ per frame', why: 'Creating and removing one frame is constant work; the body\'s own steps are added on top. A chain of $d$ nested calls holds $d$ frames: $O(d)$ space.' },
    ],
    notes: [
      { t: 'p', text: 'Every row assumes the RAM model: uniform memory access and word-sized numbers. Caches and interpreter overhead change the constants in these rows, never the growth. The `append` operation is missing on purpose: it is $O(1)$ *amortized* but occasionally $O(n)$, and explaining that properly takes [Chapter 13](#dynamic-arrays) and [Chapter 14](#amortized-analysis).' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Finding an element by arithmetic', level: 'beginner',
      problem: [{ t: 'p', text: 'An array of 8-byte integers starts at address 2000. Where is `a[0]`? Where is `a[6]`? Which element is stored at address 2072?' }],
      steps: [
        { text: '`a[0]`: $2000 + 0 × 8 = 2000$. The first element is at the start address, which is why indexing starts at 0: the index is the *offset* from the start.' },
        { text: '`a[6]`: $2000 + 6 × 8 = 2048$. One multiplication and one addition, the same work as for `a[0]`.', state: { kind: 'array', values: [2000, 2008, 2016, 2024, 2032, 2040, 2048], pointers: { 'a[6]': 6 }, highlight: [6] } },
        { text: 'Address 2072: run the formula backwards. $(2072 − 2000) / 8 = 72 / 8 = 9$, so it holds `a[9]`. An address that does not land on a multiple of 8 from the start would be in the *middle* of an element.' },
      ],
      takeaway: 'Indexing is arithmetic on addresses, so its cost does not depend on $i$ or on the array\'s length. Zero-based indexing falls straight out of the formula.',
    },
    {
      title: 'Tracing the call stack', level: 'easy',
      problem: [
        { t: 'p', text: 'Trace the call stack while this runs. What is the deepest the stack gets?' },
        { t: 'code', code: `def square(x):
    return x * x

def sum_squares(nums):
    total = 0
    for x in nums:
        total += square(x)
    return total

print(sum_squares([1, 2]))` },
      ],
      steps: [
        { text: 'The script itself runs in a frame called `<module>`. It calls `sum_squares([1, 2])`: a new frame on top, with `nums = [1, 2]` and `total = 0`.', state: { kind: 'stack', values: ['<module>', 'sum_squares'] } },
        { text: 'First iteration, `x = 1`: call `square(1)`. A third frame goes on top with its own `x = 1`. The `x` in `sum_squares` is a different variable in a different frame.', state: { kind: 'stack', values: ['<module>', 'sum_squares', 'square(x=1)'] } },
        { text: '`square` returns 1. Its frame is removed and `sum_squares` resumes mid-line: `total` becomes 1.', state: { kind: 'stack', values: ['<module>', 'sum_squares'] } },
        { text: 'Second iteration: `square(2)` pushes a frame, returns 4, and is popped. `total` becomes 5.', state: { kind: 'stack', values: ['<module>', 'sum_squares', 'square(x=2)'] } },
        { text: '`sum_squares` returns 5 and its frame is removed. `<module>` resumes and prints 5. The deepest the stack got was 3 frames.', state: { kind: 'stack', values: ['<module>'] } },
      ],
      takeaway: 'Calls in sequence reuse the same depth; only calls *inside* calls make the stack deeper. Every call gets its own local variables, even with the same names.',
    },
    {
      title: 'Counting steps and estimating time', level: 'medium',
      problem: [
        { t: 'p', text: 'Count the basic steps under the RAM model, then estimate the time in Python for $n = 10⁷$.' },
        { t: 'code', run: false, code: `total = 0
for i in range(n):
    total += i * i` },
      ],
      steps: [
        { text: '`total = 0`: one step, once.' },
        { text: 'Each iteration: produce the next `i` (one step), multiply (one), add (one), store into `total` (one). About 4 steps, $n$ times: $4n$. Plus a final check that the range is exhausted.' },
        { text: 'Total: about $4n + 2$ steps. Drop the constant factor and the constant term: the work grows like $n$, so the loop is $O(n)$. Whether we counted 4 or 6 steps per iteration does not change that.' },
        { text: 'Time: plain Python manages roughly 10⁷ loop iterations of this size per second, so $n = 10⁷$ takes on the order of a second. In C, the same loop would take a few milliseconds. The model told us *linear*; the constant came from Python.' },
        { text: 'Check against the model\'s fine print: `i * i` stays below $10¹⁴$, which fits in a 64-bit word, so "one step per multiplication" is accurate here.' },
      ],
      takeaway: 'Count steps per iteration, multiply by the number of iterations, then drop constants. Use a rough steps-per-second figure only at the very end, to turn growth into a time estimate.',
    },
    {
      title: 'Why building a string with + can be quadratic', level: 'hard',
      problem: [
        { t: 'p', text: 'This builds a string of $n$ characters. Under the RAM model, counting every character copied, how much work does it do?' },
        { t: 'code', run: false, code: `s = ""
for i in range(n):
    s = s + "x"` },
      ],
      steps: [
        { text: 'Strings cannot be changed in place (they are *immutable*, [Chapter 3](#memory-and-references)). So `s + "x"` creates a new string and copies every character of `s` into it, then the `"x"`.' },
        { text: 'Iteration 1 copies 1 character, iteration 2 copies 2, iteration $k$ copies $k$. The total is $1 + 2 + … + n = n(n + 1)/2$, the same sum as the all-pairs count in Chapter 1.' },
        { text: 'So the loop is $O(n²)$, even though it looks like one loop of constant-time lines. For $n = 10⁵$ that is about 5 × 10⁹ character copies.' },
        { text: 'The fix: collect the pieces in a list (each `append` is cheap) and join them once at the end with `"".join(parts)`, which computes the total length, allocates once, and copies each character once: $O(n)$.' },
        { text: 'Theory versus practice: CPython has an optimisation for exactly this loop. When no other variable refers to `s`, it can sometimes grow the string in place, and the loop runs in about linear time. That is an implementation detail, not a guarantee; it vanishes as soon as a second reference to `s` exists, and other Pythons do not have it. Python\'s own style guide says to use `join`.' },
      ],
      takeaway: 'An operation that copies its input, repeated inside a loop, turns $O(n)$ into $O(n²)$. Ask of every line in a loop: does this copy something that grows?',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'misconception', title: '"Each line of code is one step"', blocks: [
      { t: 'p', text: 'A line costs the steps it causes. `x in nums`, `nums[1:]`, `s + t` and `nums.insert(0, x)` all hide work proportional to a length. Read every line asking: does this scan, copy or shift something whose size grows with the input?' },
    ] },
    { kind: 'mistake', title: 'Slicing inside a loop', blocks: [
      { t: 'p', text: '`for i in range(len(a)): rest = a[i + 1:]` copies the rest of the list on every iteration: $(n − 1) + (n − 2) + … = O(n²)$ time. Loop over indices instead (`for j in range(i + 1, len(a))`), which copies nothing.' },
    ] },
    { kind: 'misconception', title: '"`len()` counts the elements"', blocks: [
      { t: 'p', text: 'For lists, strings, tuples, dicts and sets, the length is stored and kept up to date, so `len()` is $O(1)$. There is no need to save it in a variable for speed, only for readability.' },
    ] },
    { kind: 'edge-case', title: 'Very large numbers', blocks: [
      { t: 'p', text: 'Python integers never overflow, but they stop being one-step values once they outgrow a machine word. An algorithm that multiplies ever-larger numbers (factorials, $2ⁿ$ for large $n$) is slower than its step count suggests. In Java, C++ or Go the same code would overflow silently instead, which is the bug interviewers probe for.' },
    ] },
    { kind: 'interview-pitfall', title: 'Forgetting the call stack in space complexity', blocks: [
      { t: 'p', text: 'A recursive function with no lists still uses memory: one frame per pending call. Recursing $n$ levels deep is $O(n)$ space, and in Python it fails beyond about 1,000 levels by default. Say both things when you present a recursive solution.' },
    ] },
    { kind: 'misconception', title: '"Big-O tells you the running time"', blocks: [
      { t: 'p', text: 'The RAM model ignores caches and interpreter overhead on purpose. Two $O(n)$ loops can differ 10× in seconds (a Python loop against `sum`, or sequential against scattered memory access). Big-O predicts how time *grows*; only measurement gives seconds.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'stack', note: 'The call stack is the first stack you meet. Replacing recursion with an explicit stack (Practice: nested list weight sum) and checking that calls and returns match (Practice: call-log depth) are both stack simulations.' },
    { pattern: 'matrix-traversal', note: 'Row-major order, `r × cols + c` and `divmod(k, cols)`, is how grid problems flatten and unflatten cells, for example to number cells or to store a grid in one list.' },
  ],

  // K — problems
  problems: [
    {
      id: 'how-programs-run/element-address', title: 'Address of an element', level: 'beginner', patterns: [],
      statement: [{ t: 'p', text: 'An array starts at address `base`, and every element takes `size` bytes. Write `element_address(base, size, i)` that returns the address of element `i`.' }],
      examples: [
        { input: 'base = 1000, size = 8, i = 5', output: '1040' },
        { input: 'base = 1000, size = 8, i = 0', output: '1000', explanation: 'Element 0 sits at the start: its offset is 0.' },
        { input: 'base = 64, size = 4, i = 3', output: '76' },
      ],
      constraints: ['0 ≤ base ≤ 10¹²', '1 ≤ size ≤ 64', '0 ≤ i ≤ 10⁹'],
      hints: [
        'Where is element 1, relative to element 0?',
        'Each step along the array moves `size` bytes. How many steps to reach element `i`?',
      ],
      bruteForce: {
        idea: 'Start at `base` and move forward one element at a time, `i` times.',
        code: `def element_address(base, size, i):
    addr = base
    for _ in range(i):
        addr += size
    return addr`,
        time: '$O(i)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'The `i` moves of `size` bytes each add up to `i × size`, so compute it directly.',
        code: `def element_address(base, size, i):
    return base + i * size`,
        time: '$O(1)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Elements are contiguous and equally sized, so element 0 is at `base` and each later element starts exactly `size` bytes after the one before. By induction, element `i` starts at `base + i × size`. The brute force adds `size` exactly `i` times, which is the same sum done the slow way; with `i` up to 10⁹ it would take minutes in Python.' },
      ],
      tests: [{ input: 'element_address(1000, 8, 5)', expected: '1040' }, { input: 'element_address(64, 4, 3)', expected: '76' }],
    },
    {
      id: 'how-programs-run/row-major', title: 'Flatten and unflatten grid positions', level: 'easy', patterns: ['matrix-traversal'],
      statement: [
        { t: 'p', text: 'A grid with `cols` columns is stored in one flat list in row-major order: row 0 first, then row 1, and so on. Write two functions:' },
        { t: 'list', items: ['`to_flat(r, c, cols)` returns the flat position of cell `(r, c)`.', '`from_flat(k, cols)` returns the cell `(r, c)` stored at flat position `k`, as a tuple.'] },
      ],
      examples: [
        { input: 'to_flat(1, 2, 4)', output: '6' },
        { input: 'from_flat(6, 4)', output: '(1, 2)' },
        { input: 'from_flat(3, 4)', output: '(0, 3)', explanation: 'Position 3 is still in row 0, its last column.' },
      ],
      constraints: ['1 ≤ cols ≤ 10⁹', '0 ≤ c < cols', '0 ≤ r, k ≤ 10¹⁸'],
      hints: [
        'Before row `r` begins, how many full rows have been stored, and how many cells is that?',
        'For the reverse: how many full rows fit into `k` cells, and how many cells are left over?',
        'That is a division with remainder. Python has `divmod`.',
      ],
      bruteForce: {
        idea: 'Walk the grid cell by cell in row-major order, counting, until reaching the target.',
        code: `def to_flat(r, c, cols):
    k = 0
    for _ in range(r):
        k += cols          # skip one full row
    return k + c

def from_flat(k, cols):
    r, c = 0, 0
    for _ in range(k):     # step one cell at a time
        c += 1
        if c == cols:
            r, c = r + 1, 0
    return (r, c)`,
        time: '$O(r)$ and $O(k)$', space: '$O(1)$',
      },
      optimized: {
        idea: '`r` full rows of `cols` cells come before row `r`, so add `r × cols` and then `c`. Reverse it with integer division and remainder.',
        code: `def to_flat(r, c, cols):
    return r * cols + c

def from_flat(k, cols):
    return divmod(k, cols)     # (k // cols, k % cols)`,
        time: '$O(1)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Cell `(r, c)` comes after the `r` complete rows above it (`r × cols` cells) and the `c` cells to its left in its own row, so its position is `r × cols + c`. Conversely, write `k = q × cols + m` with `0 ≤ m < cols`; this split is unique (it is division with remainder), so `q = k // cols` is the row and `m = k % cols` the column. Because `0 ≤ c < cols`, the two functions undo each other exactly.' },
      ],
      tests: [{ input: 'to_flat(1, 2, 4)', expected: '6' }, { input: 'from_flat(6, 4)', expected: '(1, 2)' }, { input: 'from_flat(0, 5)', expected: '(0, 0)' }],
    },
    {
      id: 'how-programs-run/run-length', title: 'Run-length encoding', level: 'medium', patterns: [],
      statement: [{ t: 'p', text: 'Given a string `s`, return its run-length encoding: each maximal run of the same character becomes the character followed by the length of the run. Your solution must be $O(n)$ even on Pythons without the in-place string optimisation, so think about how the output string is built.' }],
      examples: [
        { input: 's = "aaabcc"', output: '"a3b1c2"' },
        { input: 's = "z"', output: '"z1"' },
        { input: 's = ""', output: '""', explanation: 'No runs, so nothing to encode.' },
      ],
      constraints: ['0 ≤ len(s) ≤ 10⁵', '`s` contains only letters.'],
      hints: [
        'Find each run with a pointer: from the start of a run, move forward while the character stays the same.',
        'Building the answer with `out = out + piece` copies the whole answer each time. How many characters does that copy in total?',
        'Append pieces to a list and call `"".join(...)` once at the end.',
      ],
      bruteForce: {
        idea: 'Find each run and append its encoding to the output string with `+`. Correct, but each `+` copies everything built so far.',
        code: `def rle(s):
    out = ""
    i = 0
    while i < len(s):
        j = i
        while j < len(s) and s[j] == s[i]:
            j += 1
        out = out + s[i] + str(j - i)   # copies all of out
        i = j
    return out`,
        time: '$O(n²)$ worst case, by the RAM model', space: '$O(n)$',
      },
      optimized: {
        idea: 'Same scan, but collect the pieces in a list and join once. Each character of the output is copied a constant number of times.',
        code: `def rle(s):
    parts = []
    i = 0
    while i < len(s):
        j = i
        while j < len(s) and s[j] == s[i]:
            j += 1
        parts.append(s[i])
        parts.append(str(j - i))
        i = j
    return "".join(parts)`,
        time: '$O(n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Correctness:** `i` always marks the start of a run. The inner loop moves `j` to the first position whose character differs from `s[i]` (or to the end), so `s[i:j]` is a maximal run of length `j − i`. Setting `i = j` starts the next run. Every character belongs to exactly one run, so every run is encoded once, in order.' },
        { t: 'p', text: '**Why the scan is linear despite two loops:** `j` only ever moves forward, from 0 to $n$, and `i` jumps to `j`. So the inner loop runs $n$ times *in total* across the whole function, not $n$ times per run.' },
        { t: 'p', text: '**Why the brute force is quadratic:** with no repeated characters (`"abcd…"`), the output grows by 2 characters per run and there are $n$ runs, so the copies total about $2 + 4 + … + 2n = n(n + 1)$ characters. `join` first adds up the lengths, allocates once and copies each piece once.' },
      ],
      tests: [{ input: 'rle("aaabcc")', expected: "'a3b1c2'" }, { input: 'rle("")', expected: "''" }],
    },
    {
      id: 'how-programs-run/call-log-depth', title: 'Maximum depth of a call log', level: 'hard', patterns: ['stack'],
      statement: [
        { t: 'p', text: 'A profiler records every function call as `"enter NAME"` and every return as `"exit NAME"`. Given the list of records `log`, return the maximum depth of the call stack during the run.' },
        { t: 'p', text: 'If the log is impossible (a function exits that is not the most recent unfinished call, or calls are still unfinished at the end), return `-1`.' },
      ],
      examples: [
        { input: 'log = ["enter main", "enter f", "exit f", "enter g", "enter h", "exit h", "exit g", "exit main"]', output: '3', explanation: 'main → g → h is three frames deep.' },
        { input: 'log = ["enter main", "enter f", "exit main"]', output: '-1', explanation: '`main` cannot return while `f`, called from it, is still running.' },
        { input: 'log = []', output: '0' },
      ],
      constraints: ['0 ≤ len(log) ≤ 10⁵', 'Each record is `"enter NAME"` or `"exit NAME"`; names contain no spaces.'],
      hints: [
        'The depth alone is easy: +1 on enter, −1 on exit. The validity check is the hard part.',
        'Which unfinished call must the next `exit` belong to?',
        'Keep the unfinished calls in a list used as a stack: push on enter, and on exit check and pop the top.',
      ],
      bruteForce: {
        idea: 'Track depth with a counter. For validity, repeatedly find an adjacent pair `enter X`, `exit X` and delete it; a valid log shrinks to nothing.',
        code: `def max_call_depth(log):
    events = [line.split() for line in log]
    depth = deepest = 0
    for action, _ in events:
        depth += 1 if action == "enter" else -1
        if depth < 0:
            return -1
        deepest = max(deepest, depth)
    changed = True
    while changed:                 # delete matched pairs until none remain
        changed = False
        for i in range(len(events) - 1):
            if events[i][0] == "enter" and events[i + 1] == ["exit", events[i][1]]:
                del events[i:i + 2]
                changed = True
                break
    return deepest if not events else -1`,
        time: '$O(n²)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Simulate the call stack itself. Push the name on `enter`; on `exit` the top must have the same name, then pop. The stack\'s largest size is the answer.',
        code: `def max_call_depth(log):
    stack = []                     # names of unfinished calls
    deepest = 0
    for line in log:
        action, name = line.split()
        if action == "enter":
            stack.append(name)
            deepest = max(deepest, len(stack))
        else:
            if not stack or stack[-1] != name:
                return -1          # exit that is not the most recent call
            stack.pop()
    return deepest if not stack else -1`,
        time: '$O(n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Invariant:** after each record, `stack` holds the unfinished calls in the order they started, which is exactly the real call stack at that moment. `enter` pushes a new frame on top, as a call does. A real return always removes the *top* frame, so an `exit` is possible only if its name is on top; otherwise the log is impossible and `-1` is correct. At the end, a non-empty stack means some call never returned.' },
        { t: 'p', text: 'Since the list mirrors the call stack, its largest size is the largest depth. Each record does $O(1)$ work (`append`, `pop` and `[-1]` on a list are constant time), so the total is $O(n)$.' },
        { t: 'p', text: 'The brute force is also correct (deleting an innermost matched pair keeps a valid log valid, and any log that shrinks to nothing can be rebuilt by inserting matched pairs), but each deletion restarts a scan: up to $n/2$ deletions times $O(n)$ per scan.' },
      ],
      tests: [
        { input: 'max_call_depth(["enter main", "enter f", "exit f", "enter g", "enter h", "exit h", "exit g", "exit main"])', expected: '3' },
        { input: 'max_call_depth(["enter main", "enter f", "exit main"])', expected: '-1' },
        { input: 'max_call_depth(["enter a"])', expected: '-1' },
      ],
    },
    {
      id: 'how-programs-run/nested-weight-sum', title: 'Nested list weight sum', level: 'interview', patterns: ['stack'],
      statement: [
        { t: 'p', text: 'You are given a nested list whose elements are integers or further lists. Each integer\'s **depth** is how many lists it is inside: integers in the outer list have depth 1. Return the sum of every integer multiplied by its depth.' },
        { t: 'p', text: 'Follow-up an interviewer will ask: the nesting can be 10,000 levels deep. Does your solution still work in Python?' },
      ],
      examples: [
        { input: 'nested = [[1, 1], 2, [1, 1]]', output: '10', explanation: 'Four 1s at depth 2 give 8, and 2 at depth 1 gives 2.' },
        { input: 'nested = [1, [4, [6]]]', output: '27', explanation: '1 × 1 + 4 × 2 + 6 × 3.' },
        { input: 'nested = []', output: '0' },
      ],
      constraints: ['The total number of integers and lists $N$ is at most 10⁵.', 'Nesting depth $D$ can be as large as $N$.', '−100 ≤ each integer ≤ 100'],
      hints: [
        'The natural solution is recursive: a helper takes a list and its depth.',
        'Recursion uses one frame per level of nesting. What happens at depth 10,000?',
        'Keep your own stack of "where I am in each open list": `(iterator, depth)` pairs. An iterator remembers its position, so you can pause a list, go into a child, and resume.',
      ],
      bruteForce: {
        idea: 'Recursion: walk a list; add plain integers times the depth, and recurse into sub-lists with depth + 1. Correct and $O(N)$, but limited by the recursion limit.',
        code: `def depth_sum(nested):
    def walk(items, depth):
        total = 0
        for x in items:
            if isinstance(x, list):
                total += walk(x, depth + 1)
            else:
                total += x * depth
        return total
    return walk(nested, 1)`,
        time: '$O(N)$', space: '$O(D)$ call stack; fails past ≈ 1,000 levels',
      },
      optimized: {
        idea: 'Do what the call stack did, with a list. Each entry is an open list\'s iterator and its depth. Read from the top entry; push a child when one appears; pop an entry when its iterator runs out.',
        code: `def depth_sum(nested):
    total = 0
    stack = [(iter(nested), 1)]    # open lists: (position, depth)
    while stack:
        items, depth = stack[-1]
        for x in items:            # resumes where this list left off
            if isinstance(x, list):
                stack.append((iter(x), depth + 1))
                break              # go into the child first
            total += x * depth
        else:
            stack.pop()            # loop ran out: this list is finished
    return total`,
        time: '$O(N)$', space: '$O(D)$, on the heap: no recursion limit',
      },
      whyItWorks: [
        { t: 'p', text: '**It visits elements in the same order as the recursion.** An iterator remembers its position, so each stack entry is exactly what a paused recursive frame held: which list, how far through it, and at what depth. Meeting a sub-list pushes a new entry and `break`s, just as the recursive call would start the child before continuing the parent. Python runs a `for` loop\'s `else` block only when the loop finishes without `break`, so the entry is popped exactly when its list is exhausted, like a return.' },
        { t: 'p', text: '**Cost:** each integer is added once and each list is pushed and popped once, so the work is $O(N)$. The stack holds one entry per currently open list, at most $D$. The difference from the recursion is not the Big-O but where the memory lives: an ordinary list can grow until memory runs out, while the call stack stops at Python\'s recursion limit.' },
        { t: 'callout', tone: 'interview', blocks: [
          { t: 'p', text: 'Present the recursive version first: it is clear and correct. Then raise the depth issue yourself and offer the explicit-stack version. Volunteering a limitation of your own solution is strong evidence of seniority.' },
        ] },
      ],
      tests: [{ input: 'depth_sum([[1, 1], 2, [1, 1]])', expected: '10' }, { input: 'depth_sum([1, [4, [6]]])', expected: '27' }, { input: 'depth_sum([])', expected: '0' }],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'short', id: 'kc-address', prompt: [{ t: 'p', text: 'An array of 4-byte values starts at address 100. At what address is element 10?' }], accept: ['140'],
        why: '$100 + 10 × 4 = 140$. The index is the number of elements to skip from the start.' },
      { type: 'truefalse', id: 'kc-len', prompt: [{ t: 'p', text: '`len(nums)` on a Python list counts the elements, so it takes $O(n)$ time.' }], answer: false,
        why: 'The list stores its length and keeps it updated, so `len` just reads one number: $O(1)$.' },
      { type: 'mcq', id: 'kc-frame', prompt: [{ t: 'p', text: 'What does Python put on the call stack when a function is called?' }], options: [
        { text: 'A frame holding the call\'s local variables and where to resume afterwards.', correct: true, why: 'That is exactly what a frame is for: each call gets its own locals, and the return goes back to the right place.' },
        { text: 'A copy of the function\'s source code.', correct: false, why: 'The code exists once. Each call needs only its own variables and a place to continue.' },
        { text: 'A copy of every list passed as an argument.', correct: false, why: 'Arguments are passed as references, not copied (Chapter 3 shows this in detail). The frame holds the references.' },
        { text: 'Nothing; only recursive calls use the stack.', correct: false, why: 'Every call uses a frame. Recursion just makes many frames wait at once.' },
      ] },
    ],
    mcqs: [
      { type: 'mcq', id: 'mcq-why-o1', prompt: [{ t: 'p', text: 'Why is `a[i]` an $O(1)$ operation on an array?' }], options: [
        { text: 'The address of element `i` is computed from the start address and the element size.', correct: true, why: '`base + i × size` is a constant amount of arithmetic, then one memory read, whatever $i$ is.' },
        { text: 'The computer walks to position `i` very quickly.', correct: false, why: 'Walking would take $i$ steps: $O(n)$, however fast each step. Indexing does not walk.' },
        { text: 'Python caches every element after the first access.', correct: false, why: 'No cache is involved in the guarantee; the first access to any index is already constant time.' },
        { text: 'Arrays are always small.', correct: false, why: 'Arrays can hold billions of elements; the cost does not depend on size at all.' },
      ] },
      { type: 'complexity', id: 'mcq-slice-loop', prompt: [{ t: 'p', text: 'What is the time complexity, with $n$ = `len(a)`?' }],
        code: `count = 0
for i in range(len(a)):
    rest = a[i + 1:]
    count += len(rest)`,
        options: [
          { text: '$O(n)$', correct: false, why: 'Tempting because there is one loop and `len` is $O(1)$. But the slice copies $n − i − 1$ elements on every iteration.' },
          { text: '$O(n²)$', correct: true, why: 'The slices copy $(n − 1) + (n − 2) + … + 0 = n(n − 1)/2$ references in total.' },
          { text: '$O(n log n)$', correct: false, why: 'Nothing halves here. Each slice is a full copy of the remaining tail.' },
          { text: '$O(1)$', correct: false, why: 'The loop alone runs $n$ times.' },
        ] },
      { type: 'mcq', id: 'mcq-ram-model', prompt: [{ t: 'p', text: 'Which of these does the RAM model count as a single basic step?' }], options: [
        { text: 'Reading one memory location.', correct: true, why: 'Uniform memory access is the model\'s central assumption: any address, one step.' },
        { text: 'Sorting a list with `sorted()`.', correct: false, why: 'A built-in call is not a basic step; its cost is all the steps it performs, $O(n log n)$ for sorting.' },
        { text: 'Adding two 10,000-digit integers.', correct: false, why: 'Only word-sized numbers are one step. Big integers are added piece by piece: hundreds of word-sized operations here.' },
        { text: 'Checking `x in nums` for a list.', correct: false, why: 'Membership in a list is a loop of comparisons: $O(n)$ steps.' },
      ] },
      { type: 'trace', id: 'trace-stack-depth', prompt: [{ t: 'p', text: 'Counting the `<module>` frame, what is the largest number of frames on the call stack while this runs?' }],
        code: `def c():
    return 1

def b():
    return c() + c()

def a():
    return b()

a()`, answer: '4',
        why: '`<module>` → `a` → `b` → `c` is four frames. The two calls to `c` happen one after the other, so they reuse the same depth.' },
      { type: 'mcq', id: 'mcq-sum-faster', prompt: [{ t: 'p', text: 'The built-in `sum(nums)` runs several times faster than a hand-written `for` loop that adds the same numbers. Why?' }], options: [
        { text: 'Its loop is written in C, so each step avoids the bytecode interpreter.', correct: true, why: 'Same $O(n)$ additions, much less overhead per addition: a smaller constant factor.' },
        { text: '`sum` uses an $O(log n)$ algorithm.', correct: false, why: 'Every number must be read at least once, so no correct sum can be faster than $O(n)$.' },
        { text: '`sum` adds the numbers in parallel on all CPU cores.', correct: false, why: 'CPython\'s `sum` runs on one core, in order. The speed-up is only lower overhead.' },
        { text: '`sum` remembers previous results.', correct: false, why: 'There is no caching; a new list is summed from scratch every time.' },
      ] },
      { type: 'mcq', id: 'mcq-recursion-limit', prompt: [{ t: 'p', text: 'A recursive function works for inputs of size 500 but raises `RecursionError` at size 5,000. What is the best fix?' }], options: [
        { text: 'Rewrite it as a loop with an explicit stack (or a plain loop, if possible).', correct: true, why: 'A list used as a stack lives in ordinary memory and has no depth limit, and the algorithm\'s cost is unchanged.' },
        { text: 'Raise the limit with `sys.setrecursionlimit(10**9)`.', correct: false, why: 'Tempting, but deep enough recursion can then crash the whole interpreter when the real stack runs out. Raising it a little can be acceptable; it is not a fix.' },
        { text: 'Run it on a faster computer.', correct: false, why: 'The limit is on depth, not time. A faster machine reaches the same limit sooner.' },
        { text: 'Wrap the call in `try`/`except` and return 0.', correct: false, why: 'That hides the error and returns a wrong answer.' },
      ] },
    ],
    conceptual: [
      { id: 'con-ram-model', question: 'What is the RAM model, what does it assume, and why is it still useful when real machines have caches and interpreters?',
        modelAnswer: [{ t: 'p', text: 'The RAM model is an idealised computer in which every simple operation (word-sized arithmetic, a comparison, an assignment, one memory read or write, a call or return) costs one step, and every memory address costs the same to reach. Loops and function calls cost the sum of the steps they run. It ignores caches, parallelism inside the CPU and interpreter overhead. It is useful because those effects change costs by constant factors, while the model captures how the number of steps *grows* with input size, which decides which algorithm wins on large inputs. For seconds, you still measure.' }],
        rubric: ['Simple operations cost one step; loops and calls cost the sum of their steps.', 'Memory access is uniform.', 'Names at least one thing it ignores (caches, interpreter overhead, parallelism).', 'Explains that ignored effects are constant factors, while growth is what the model predicts.'] },
      { id: 'con-indexing', question: 'Explain why reading `a[i]` takes the same time for every `i`, and what would break that guarantee.',
        modelAnswer: [{ t: 'p', text: 'An array stores its elements contiguously and each takes the same number of bytes, so element `i` is at `base + i × size`. Computing that is one multiplication and one addition, and RAM can read any address in about the same time, so the cost does not depend on `i`. If elements had different sizes, or were not stored side by side (as in a linked list, where each element only knows where the next one is), you would have to walk from the start to find element `i`, which takes $O(i)$ steps. Python lists keep the guarantee for mixed objects by storing equal-sized references to them.' }],
        rubric: ['States the address formula.', 'Names both conditions: contiguous and equal-sized.', 'Gives a structure where indexing is not $O(1)$, such as a linked list.', 'Explains how Python lists handle objects of different sizes (references).'] },
    ],
    codingExercises: [
      { id: 'ex-grid-address',
        prompt: [{ t: 'p', text: 'A grid with `cols` columns is stored in row-major order starting at address `base`, with every cell taking `size` bytes. Write `cell_address(base, cols, size, r, c)` returning the address of cell `(r, c)`.' }],
        starterCode: `def cell_address(base, cols, size, r, c):
    # Address of cell (r, c) in a row-major grid.
    pass`,
        solution: `def cell_address(base, cols, size, r, c):
    return base + (r * cols + c) * size`,
        tests: [
          { input: 'cell_address(1000, 4, 8, 1, 2)', expected: '1048' },
          { input: 'cell_address(0, 3, 1, 0, 0)', expected: '0' },
          { input: 'cell_address(500, 10, 4, 2, 9)', expected: '616' },
        ] },
      { id: 'ex-max-nesting',
        prompt: [{ t: 'p', text: 'Write `max_nesting(s)`: given a balanced string of `(` and `)`, return the greatest nesting depth. This is the call-stack depth of a program whose calls are `(` and returns are `)`.' }],
        starterCode: `def max_nesting(s):
    # Greatest depth of nested parentheses in a balanced string.
    pass`,
        solution: `def max_nesting(s):
    depth = deepest = 0
    for ch in s:
        if ch == "(":
            depth += 1
            deepest = max(deepest, depth)
        else:
            depth -= 1
    return deepest`,
        tests: [
          { input: 'max_nesting("(()(()))")', expected: '3' },
          { input: 'max_nesting("()()")', expected: '1' },
          { input: 'max_nesting("")', expected: '0' },
        ] },
    ],
    masteryChallenge: {
      id: 'how-programs-run/tiny-machine', title: 'Build a tiny machine', level: 'medium', patterns: ['hash-counting'],
      statement: [
        { t: 'p', text: 'Write `run(program)` that executes a program for a tiny machine and returns `(registers, steps)`: a dict of register values and the number of instructions executed. Registers are named by words and start at 0. Each line of `program` is one instruction:' },
        { t: 'table', head: ['Instruction', 'Effect'], rows: [
          ['`set X n`', 'register X becomes the integer n'],
          ['`add X Y`', 'X becomes X + Y'],
          ['`dec X`', 'X becomes X − 1'],
          ['`label L`', 'does nothing; marks a place to jump to'],
          ['`jnz X L`', 'if X is not 0, continue at the line `label L`; otherwise continue with the next line'],
        ] },
        { t: 'p', text: 'The machine follows the fetch-decode-execute cycle with a program counter, starting at line 0, and stops when the program counter moves past the last line. Every executed instruction, including `label`, counts as one step. Only registers that were written appear in the result.' },
      ],
      examples: [
        { input: 'program = ["set a 0", "set b 4", "set c 3", "label loop", "add a b", "dec c", "jnz c loop"]', output: "({'a': 12, 'b': 4, 'c': 0}, 15)", explanation: 'Three `set`s, then three passes of 4 instructions: `a` = 3 × 4.' },
        { input: 'program = ["set x 5"]', output: "({'x': 5}, 1)" },
        { input: 'program = []', output: '({}, 0)' },
      ],
      constraints: ['0 ≤ len(program) ≤ 10⁴', 'Every program halts within 10⁶ executed steps.', 'Every `jnz` names a label that exists, and label names are unique.'],
      hints: [
        'Keep `pc`, the index of the next line. Most instructions end with `pc += 1`; a taken jump sets `pc` instead.',
        'A jump needs the line number of its label. Searching the program for it on every jump costs $O(p)$ per jump.',
        'Labels never change, so find them all once, before running, and store them in a dict.',
      ],
      bruteForce: {
        idea: 'Run the cycle directly. On a taken `jnz`, scan the program from the top for the matching `label` line.',
        code: `def run(program):
    code = [line.split() for line in program]
    regs = {}
    pc = steps = 0
    while pc < len(code):
        ins = code[pc]
        steps += 1
        op = ins[0]
        if op == "set":
            regs[ins[1]] = int(ins[2])
        elif op == "add":
            regs[ins[1]] = regs.get(ins[1], 0) + regs.get(ins[2], 0)
        elif op == "dec":
            regs[ins[1]] = regs.get(ins[1], 0) - 1
        elif op == "jnz" and regs.get(ins[1], 0) != 0:
            for i, other in enumerate(code):      # search for the label: O(p)
                if other == ["label", ins[2]]:
                    pc = i
                    break
            continue
        pc += 1
    return regs, steps`,
        time: '$O(S · p)$ for $S$ executed steps and $p$ lines', space: '$O(p)$',
      },
      optimized: {
        idea: 'Precompute a dict from label name to line number in one pass. Each executed instruction, including a jump, is then $O(1)$.',
        code: `def run(program):
    code = [line.split() for line in program]
    labels = {ins[1]: i for i, ins in enumerate(code) if ins[0] == "label"}
    regs = {}
    pc = 0          # program counter: index of the next instruction
    steps = 0
    while pc < len(code):
        ins = code[pc]                 # fetch
        steps += 1
        op = ins[0]                    # decode
        if op == "set":                # execute
            regs[ins[1]] = int(ins[2])
        elif op == "add":
            regs[ins[1]] = regs.get(ins[1], 0) + regs.get(ins[2], 0)
        elif op == "dec":
            regs[ins[1]] = regs.get(ins[1], 0) - 1
        elif op == "jnz" and regs.get(ins[1], 0) != 0:
            pc = labels[ins[2]]        # jump: the next fetch is the label
            continue
        pc += 1                        # otherwise, the next line
    return regs, steps`,
        time: '$O(p + S)$', space: '$O(p)$',
      },
      whyItWorks: [
        { t: 'p', text: '**It is the CPU cycle, literally.** Each pass of the `while` loop fetches the instruction at `pc`, decodes its operation and executes it. Every path either sets `pc` to a label (a taken jump) or advances it by one, which is exactly the program counter\'s behaviour. The loop ends when `pc` passes the last line, as specified.' },
        { t: 'p', text: '**Why the dict is safe:** labels are fixed before the program runs and unique, so the line number of each label never changes. Looking it up in a dict ($O(1)$ on average) gives the same line the brute force\'s scan would find. Note that a jump lands *on* the label line, which then executes as a step: that is why the example\'s loop body costs 4 steps per pass.' },
        { t: 'p', text: '**Cost:** splitting the lines and building the label dict is $O(p)$. Each of the $S$ executed steps does constant work. Total $O(p + S)$, against $O(S · p)$ when every jump searches.' },
      ],
      tests: [
        { input: 'run(["set a 0", "set b 4", "set c 3", "label loop", "add a b", "dec c", "jnz c loop"])', expected: "({'a': 12, 'b': 4, 'c': 0}, 15)" },
        { input: 'run(["set x 5"])', expected: "({'x': 5}, 1)" },
        { input: 'run([])', expected: '({}, 0)' },
      ],
    },
  },

  // M — summary sheet
  summary: {
    keyIdeas: [
      'Memory is a long row of bytes, each with a numbered **address**. Reading any address costs about the same. A stored address is a **pointer** (Python: a **reference**).',
      'The CPU repeats **fetch → decode → execute**, guided by the **program counter**. Loops and `if`s become comparisons and jumps.',
      'The **RAM model**: word-sized arithmetic, comparisons, assignments, one memory access, calls and returns each cost one step. Loops cost the sum of their steps.',
      '`a[i]` is $O(1)$ because its address is `base + i × size`: computed, not searched. That needs contiguous, equal-sized elements; Python lists store equal-sized references.',
      'Python compiles to **bytecode** and interprets it, so each step costs much more than in C. Built-ins like `sum` loop in C: same growth, smaller constant.',
      'A line costs what it causes: slices and `s + t` copy, `in` and `insert(0, x)` scan or shift. Copies inside loops turn $O(n)$ into $O(n²)$.',
      'Each call gets a **frame** on the **call stack**; returns pop it. $d$ nested calls use $O(d)$ space, and Python stops at about 1,000 by default.',
      '[Advanced] Caches make nearby memory cheaper to read (**locality**). That is a constant factor: real, but never a change in growth.',
    ],
    complexity: [
      { operation: '`a[i]`, `len(a)`', worst: '$O(1)$', space: '$O(1)$', why: 'Address arithmetic; stored length.' },
      { operation: 'Slice `a[i:j]`, `s + t`', worst: '$O(k)$ for $k$ items copied', space: '$O(k)$', why: 'Both build a new object and copy into it.' },
      { operation: '$d$ nested calls', worst: '$O(1)$ each + bodies', space: '$O(d)$', why: 'One frame per pending call.' },
    ],
    templates: [
      { id: 'tpl-build-string', title: 'Build a string in linear time', code: `parts = []
for piece in pieces:
    parts.append(piece)      # O(1) amortized, no copying of earlier pieces
result = "".join(parts)       # one allocation, each character copied once` },
      { id: 'tpl-explicit-stack', title: 'Recursion → explicit stack', code: `stack = [start]
while stack:
    item = stack.pop()
    # process item; push the sub-items it would have recursed into
    for child in children(item):
        stack.append(child)` },
    ],
  },

  flashcards: [
    { id: 'fc-address', front: 'What is a memory address?', back: 'The number of a byte in memory. RAM can read any address in about the same time.' },
    { id: 'fc-pointer', front: 'What is a pointer (reference)?', back: 'A stored value that *is* an address: it says where something else lives.' },
    { id: 'fc-cycle', front: 'The CPU\'s basic cycle?', back: 'Fetch the instruction at the program counter, decode it, execute it; then advance or jump.' },
    { id: 'fc-ram', front: 'What counts as one step in the RAM model?', back: 'Word-sized arithmetic or comparison, assignment, one memory read/write, a call or return. Loops cost the sum of their steps.' },
    { id: 'fc-index', front: 'Formula for the address of `a[i]`?', back: '`base + i × size`. Constant work, so indexing is $O(1)$.' },
    { id: 'fc-row-major', front: 'Row-major position of cell (r, c) with `cols` columns?', back: '`r × cols + c`; back again with `divmod(k, cols)`.' },
    { id: 'fc-bytecode', front: 'How does CPython run a script?', back: 'Compiles it to bytecode, then a C loop interprets the bytecode instruction by instruction.' },
    { id: 'fc-slice', front: 'Cost of `a[i:j]`?', back: '$O(j − i)$ time and space: a slice is a new list, a copy.' },
    { id: 'fc-frame', front: 'What is a stack frame?', back: 'One call\'s local variables and where to resume after it returns. Pushed on call, popped on return.' },
    { id: 'fc-recursion-limit', front: 'Python\'s default recursion limit, and the fix when you hit it?', back: 'About 1,000 frames. Rewrite with a loop and an explicit stack.' },
  ],
};
