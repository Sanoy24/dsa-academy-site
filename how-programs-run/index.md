---
title: "How Programs Run: The Machine Model"
description: "How memory, the CPU and the call stack work, what counts as one step, and why indexing an array is instant. 5 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/how-programs-run/
chapter: 2
part: "Foundations"
label: Essential
prerequisites: ["intro-to-dsa"]
updated: 2026-12-25
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# How Programs Run: The Machine Model

Memory, the CPU and the cost of a basic step.

Chapter 2 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Describe memory as a long row of numbered bytes, and explain what an **address** is.
- Explain what the CPU does on every tick (fetch, decode, execute) and what a **program counter** is.
- State the **RAM model**: which operations count as one basic step, and what that model deliberately ignores.
- Compute the address of `a[i]` from the start address and element size, and explain why that makes indexing `O(1)`.
- Explain how Python runs your code (source → bytecode → interpreter), and why one line of Python can be many machine steps or a hidden loop.
- Trace the **call stack** through nested function calls, and explain `RecursionError`.
- Know the rough cost ladder of the memory hierarchy, and why memory that sits close together is read faster. [Advanced]

**Builds on:**

- [What DSA Is and How to Learn It](https://sanoy24.github.io/dsa-academy-site/intro-to-dsa/index.md): Counting basic steps as a function of `n`, and the informal meaning of `O(1)`, `O(n)` and `O(n²)`. This chapter says what a "basic step" actually is.

## Introduction

Picture a chef in a small kitchen. The chef can only work on what is on the counter in front of them. Ingredients they need often sit on a shelf within arm's reach. Everything else is in a fridge across the room, and rarer things must be fetched from a shop down the street.

A computer works the same way. The **CPU** is the chef: it does all the actual work, one small instruction at a time. **Memory** is the fridge: a huge store of numbered boxes the CPU can read from and write to. Between them sit small, fast **caches**, the shelf within reach. The disk is the shop.

In [Chapter 1](https://sanoy24.github.io/dsa-academy-site/intro-to-dsa/index.md) we measured algorithms by counting "basic steps". That only makes sense if we agree what a basic step is. This chapter builds the simple model of a computer that the rest of the course uses, shows how Python fits on top of it, and points out the places where the simple model and the real machine disagree.

**Predict:** A list of 1,000,000 numbers is stored in memory. Roughly how many steps does it take to read the element at index 700,000: about 1, about 1,000, or about 700,000?

**Answer:** 1. About **one**. The computer does not walk to position 700,000. It *calculates* where that element lives from the start address and the element size, and reads that one place. This chapter shows exactly how.

## Memory: a long row of numbered boxes

At the lowest level a computer stores everything as **bits**: values that are either 0 or 1. Eight bits make a **byte**, which can hold one of `2⁸ = 256` different values. Bigger values use several bytes: a 64-bit integer uses 8 bytes and can hold `2⁶⁴` different values.

Main memory, also called **RAM**, is best pictured as one very long row of bytes. Each byte has a number, its **address**, starting from 0. A machine with 16 GB of memory has about 16 billion bytes, numbered from 0 up to about 16 billion.

Two operations are all memory offers: **read** the value at an address, and **write** a value to an address. The key property, and the reason it is called *Random Access* Memory, is that reading address 5 costs about the same as reading address 5,000,000,000. The CPU sends the address and the memory hardware selects that location directly; it does not walk past the earlier ones.

The vocabulary used for the rest of the course.

| Term | Meaning |
| --- | --- |
| bit | one 0 or 1 |
| byte | 8 bits; the smallest addressable unit of memory |
| word | the CPU's natural chunk size: 8 bytes (64 bits) on most current machines |
| address | the number of a byte in memory |
| pointer (or reference) | a value that *is* an address: it says where something else is stored |

The last row matters most. Because an address is just a number, it can itself be stored in memory. A stored address is called a **pointer**; Python calls the same idea a **reference**. A pointer lets one piece of data say "the rest of me is over there". Python's lists, linked lists, trees and graphs are all built from pointers, and [Chapter 3](https://sanoy24.github.io/dsa-academy-site/memory-and-references/index.md) shows how Python's variables are pointers too.

## The CPU: fetch, decode, execute

The CPU understands only very simple **instructions**, such as "load the 8 bytes at address 4096 into a register", "add these two registers", "compare these two registers" and "if the last comparison was *less than*, continue at instruction 37". A **register** is one of a few dozen tiny storage slots inside the CPU itself, where values must be before the CPU can compute with them.

A compiled program is a list of such instructions stored in memory. The CPU keeps a special register, the **program counter**, that holds the address of the next instruction. Then it repeats one cycle, billions of times per second:

1. **Fetch** the instruction at the program counter.
2. **Decode** it: which operation, which registers or addresses.
3. **Execute** it, then move the program counter to the next instruction, or to a different one if the instruction was a jump.

Every `if`, `while` and `for` you write ends up as comparisons and **jumps**: a loop is a block of instructions whose last instruction jumps back to the first while some condition holds. The mastery challenge at the end of this chapter asks you to write a tiny machine that runs exactly this cycle.

A 3 GHz processor ticks 3 × 10⁹ times per second, and modern CPUs often finish several simple instructions per tick. Real CPUs also overlap and reorder instructions; the one-at-a-time cycle is the right mental model, not a literal description.

## The RAM model: what counts as one step

To analyse algorithms without caring which machine runs them, we use a simplified computer called the **RAM model** (Random Access Machine). It makes three assumptions.

1. **Each simple operation takes one step**: arithmetic on a number that fits in a word (`+`, `−`, `×`, `//`, `%`), a comparison, an assignment, reading or writing one memory location, following a pointer, a jump, calling or returning from a function.
2. **Memory access is uniform**: reading any address costs one step, wherever it is and whatever was read before.
3. **Loops and function calls are not simple operations.** Their cost is the total cost of all the steps they run.

Under this model, "how fast is this algorithm?" becomes "how many steps does it take, as a function of the input size `n`?". Constant factors (whether an addition is one step or three) do not change how the count *grows*, which is why the shorthand of [Chapter 1](https://sanoy24.github.io/dsa-academy-site/intro-to-dsa/index.md) drops them.

> **The fine print: "fits in a word"**
>
> Adding two numbers is one step only when each fits in a machine word. Python integers can be arbitrarily large: adding two numbers with `d` digits takes about `d` steps, and multiplying them takes more. For the numbers in almost every interview problem (below about `2⁶³`) the one-step assumption is accurate. For huge numbers, such as `2^{100000}`, it is not.

### What the model ignores

The RAM model is a deliberate simplification. It ignores caches (some reads are 100 times faster than others), the fact that real CPUs do several things at once, and the overhead of an interpreter like Python. None of these change which algorithm wins for large `n`, which is the question the model is built to answer. They do explain why measured times are never exactly proportional to step counts. Keep the two ideas separate: **the model predicts growth; measurement reveals constants.**

## Why indexing is one step: arrays in memory

An **array** stores its elements side by side in memory, each taking the same number of bytes. If the array starts at address `base` and each element takes `size` bytes, then element 0 is at `base`, element 1 at `base + size`, and in general:

```text
address(a[i]) = base + i × size
```

One multiplication, one addition, one read: a constant number of steps for any `i`.

That is the whole reason `a[i]` is `O(1)`: the position is *computed*, not *searched for*. It works only because two conditions hold: the elements are **contiguous** (no gaps) and **equally sized**. Break either and indexing stops being arithmetic.

A Python `list` keeps both conditions in a clever way. Its elements can be anything (an int, a string, another list) and of any size, so the list does not store the elements themselves. It stores a contiguous array of **references**, each exactly 8 bytes, and each reference points to an object stored elsewhere. Indexing computes the address of reference `i`, reads it, and follows it to the object: still a constant number of steps.

> **Two-dimensional data**
>
> Memory is one-dimensional, so a grid with `rows` rows and `cols` columns is laid out row after row (**row-major order**). Cell `(r, c)` is at flat position `r × cols + c`, and back again, `r, c = divmod(k, cols)`. A Python list of lists is different: each row is a separate list object with its own array, and the outer list holds references to the rows. Indexing `grid[r][c]` follows two references, still `O(1)`.

Contiguity has a cost too. Inserting at the front of an array means moving every element one place along, which is `O(n)`. That trade-off, fast indexing against slow insertion in the middle, is the subject of [Chapter 12](https://sanoy24.github.io/dsa-academy-site/arrays/index.md).

## How Python runs your code

The CPU cannot run Python directly. When you run a script, CPython (the standard Python) does two things.

1. **Compile** your source code into **bytecode**: a list of simple instructions for an imaginary machine, such as "push the value of local variable `a`" or "add the top two values".
2. **Interpret** the bytecode: a loop written in C, the *interpreter loop*, fetches each bytecode instruction, decides what it means, and carries it out. It is the fetch-decode-execute cycle again, one level up.

You can see the bytecode with the standard `dis` module (see *The code*). A line like `return a + b` becomes about four bytecode instructions, and each bytecode instruction costs many CPU instructions: it must check the types of `a` and `b`, find the right addition for those types, create a new integer object for the result, and update bookkeeping. This is why a plain Python loop runs roughly 10 to 100 times slower than the same loop in C.

It is also why **built-ins are fast**. `sum(nums)` does the same `O(n)` additions as a Python `for` loop, but its loop runs in C, so each step skips the interpreter. Same growth, much smaller constant.

### One line is not one step

Under the RAM model, a line of Python costs the steps *it causes*, and some lines cause a lot.

A line costs what it causes. Copies and scans hide inside innocent-looking syntax.

| Line | What it really does | Cost |
| --- | --- | --- |
| `x = nums[i]` | compute an address, read a reference | `O(1)` |
| `n = len(nums)` | read a length the list stores | `O(1)` |
| `part = nums[a:b]` | build a new list and copy `b − a` references into it | `O(b − a)` |
| `t = s + u` | build a new string and copy both into it | `O(len(s) + len(u))` |
| `x in nums` | compare against elements one by one | `O(n)` |
| `nums.insert(0, x)` | move every reference one place right | `O(n)` |
| `f(x)` | create a frame, run the body, return | `O(1)` plus the body |

## Function calls and the call stack

When a function is called, Python needs somewhere to keep that call's local variables and a note of where to continue when it returns. It creates a **frame** (also called an activation record) holding exactly that. Frames are kept on the **call stack**: a stack because the most recent call is always the first to finish.

- **Call:** create a frame for the new call and put it on top. Execution moves into the function.
- **Return:** remove the top frame, hand the return value to the frame below, and continue there, exactly where it left off.
- Only the top frame is running. Every frame below is paused, waiting for the call above it to return.

Each frame takes memory, so the call stack has a limit. Python stops at a depth of 1,000 frames by default (`sys.getrecursionlimit()`) and raises `RecursionError`, rather than letting the program crash. This is why a function that calls itself `n` times uses `O(n)` memory even if it stores nothing else, a cost [Chapter 8](https://sanoy24.github.io/dsa-academy-site/space-complexity/index.md) counts explicitly.

> **In interviews**
>
> When an interviewer asks "what is the space complexity?" of a recursive solution, the call stack counts. A recursive walk down a path of length `n` is `O(n)` space. If `n` can be 10⁵, mention that Python's recursion limit forces an iterative version with an explicit stack.

In CPython the frames themselves live in ordinary memory, not in the CPU's hardware stack. What makes it a call stack is the order: last called, first returned.

## The memory hierarchy and locality

*Advanced/Optional*

The RAM model says every memory read costs the same. Real memory does not. A read from main memory takes around 100 nanoseconds, during which the CPU could have done hundreds of instructions. To hide that delay, CPUs keep copies of recently used memory in small, fast **caches**.

Orders of magnitude only; exact figures vary by machine. Each level down is larger and slower.

| Where the data is | Typical size | Rough time to read |
| --- | --- | --- |
| register | a few hundred bytes | under 1 ns |
| L1 cache | tens of KB | ≈ 1 ns |
| L2 cache | hundreds of KB to a few MB | ≈ 4 ns |
| L3 cache | several to tens of MB | ≈ 10–20 ns |
| main memory (RAM) | GBs | ≈ 100 ns |
| SSD | hundreds of GB to TBs | ≈ 100,000 ns (0.1 ms) |

Memory moves between RAM and cache in blocks called **cache lines**, usually 64 bytes. Reading one byte brings its 63 neighbours along for free. So code that reads memory **sequentially** (an array from left to right) mostly hits the cache, while code that **jumps around** (following pointers to scattered objects) keeps missing it. This effect is called **locality**, and it can make two `O(n)` loops differ several-fold in practice.

In Python the effect is smaller than in C, because interpreter overhead dominates and list elements are references to objects that may be scattered anyway. It becomes large in libraries such as NumPy, which store raw numbers contiguously and loop in C. The lesson for this course: locality is a real constant factor, it never changes the growth rate, and it is one reason arrays often beat linked structures in practice even when their Big-O costs match.

## See it

```text
array: [1000, 1008, 1016, 1024, 1032, 1040, 1048]
a[5] -> index 5
highlighted indexes: 5
```

An array of 8-byte values starting at address 1000. Each cell shows the *address* where that element lives. `a[5]` is at 1000 + 5 × 8 = 1040: computed, not searched for.

```text
0 1 2 3
4 5 6 7
8 9 10 11
highlighted (row, column): (1, 2)
```

A 3 × 4 grid in row-major order: each cell shows its flat position. Cell (1, 2) is at 1 × 4 + 2 = 6, and `divmod(6, 4)` gives (1, 2) back.

```text
stack, bottom to top: [<module>, sum_squares(nums), square(x=2)]
```

The call stack while `square(2)` runs, called from `sum_squares`, called from the script itself. Only the top frame is running; the others wait for it to return.

## The code

### Listing 1: Simulating memory and address arithmetic

```python
# Memory as one long row of cells. Each "element" takes SIZE cells.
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
print(base + 2 * SIZE)             # 416: where a[2] lives
```

- Lines 2–3: A Python list stands in for RAM: index = address. Every cell can be read or written in one step, which is the RAM model's uniform-access assumption.
- Lines 5–6: Writing element `i` computes its address with one multiplication and one addition. Nothing depends on how large `i` is.
- Lines 8–9: Reading is the same arithmetic. This is exactly what happens, in hardware, when you write `a[i]`.
- Lines 11–13: Store four values. They land at 400, 408, 416 and 424: contiguous and equally spaced, the two conditions indexing needs.
- Lines 15–16: Reading `a[2]` goes straight to cell 416 without touching cells 400 or 408.

### Listing 2: Looking at Python's bytecode

```python
import dis

def add(a, b):
    return a + b

dis.dis(add)
# Typical output (Python 3.11; other versions differ in the details):
#   RESUME        0
#   LOAD_FAST     0 (a)
#   LOAD_FAST     1 (b)
#   BINARY_OP     0 (+)
#   RETURN_VALUE
```

- Line 1: `dis` ("disassembler") is in the standard library. It prints the bytecode CPython compiled your function into.
- Line 6: Disassemble `add` without calling it. Compilation already happened when the `def` ran.
- Lines 9–10: Push the two arguments onto the interpreter's own small value stack.
- Line 11: Pop two values, add them, push the result. This single bytecode checks both types, picks integer (or string, or list) addition, and creates a new object: many CPU instructions.
- Line 12: Return the value on top. The frame is removed from the call stack.

### Listing 3: Watching the call stack, and hitting its limit

```python
import sys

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
    print("too deep: the call stack hit its limit")
```

- Lines 6–10: `sum_squares` has its own frame holding `nums`, `total` and `x`. Each `square(x)` call pushes a frame on top, computes, and is popped; the stack never gets deeper than two function frames.
- Lines 14–17: `depth(n)` calls itself before it can finish, so `depth(500)` has 500 frames waiting at once. Memory used grows with `n` even though no list is created.
- Line 19: The default limit is 1,000 frames. It is a safety net against runaway recursion, not a hardware limit.
- Lines 21–24: Going past the limit raises `RecursionError`, which can be caught like any other exception. The fix in real code is to rewrite the recursion as a loop with an explicit stack (Practice: *Nested list weight sum*).

### Listing 4: Same growth, different constants

```python
import time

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
        print(f"n={n:>9,}  {f.__name__:10} {ms:9.2f} ms")
```

- Lines 3–7: An `O(n)` loop in Python: about `n` additions, each paying interpreter overhead.
- Line 11: The built-in `sum` does the same `n` additions, but its loop is compiled C.
- Lines 9–15: Read the output two ways. Down a column, each time grows about 10× when `n` grows 10×: both are linear. Across a row, `sum` is several times faster: a smaller constant. The RAM model predicts the first; only measurement shows the second.

## What it costs

| Operation | Best | Worst | Space | Why |
| --- | --- | --- | --- | --- |
| Read or write `a[i]` | `O(1)` | `O(1)` | `O(1)` | The address is computed as `base + i × size`: one multiply, one add, one memory access, whatever `i` and `n` are. |
| `len(a)` | `O(1)` | `O(1)` | `O(1)` | The list stores its length and updates it on every change; `len` just reads it. It never counts. |
| Add or compare two small ints | `O(1)` | `O(1)` | `O(1)` | Numbers that fit in a machine word are handled by single CPU instructions (plus Python's fixed overhead). |
| Add two `d`-digit ints | `O(d)` | `O(d)` | `O(d)` | Python stores big integers as many word-sized pieces and must add piece by piece, carrying, like long addition by hand. |
| Slice `a[i:j]` | `O(j − i)` | `O(j − i)` | `O(j − i)` | A slice is a new list: `j − i` references are copied into it. It is not a view of the original. |
| Concatenate `s + t` (strings) | `O(len(s) + len(t))` | `O(len(s) + len(t))` | `O(len(s) + len(t))` | Strings cannot change, so a new string is built and both inputs are copied into it. |
| Function call `f(x)` | `O(1)` + body | `O(1)` + body | `O(1)` per frame | Creating and removing one frame is constant work; the body's own steps are added on top. A chain of `d` nested calls holds `d` frames: `O(d)` space. |

Every row assumes the RAM model: uniform memory access and word-sized numbers. Caches and interpreter overhead change the constants in these rows, never the growth. The `append` operation is missing on purpose: it is `O(1)` *amortized* but occasionally `O(n)`, and explaining that properly takes [Chapter 13](https://sanoy24.github.io/dsa-academy-site/dynamic-arrays/index.md) and [Chapter 14](https://sanoy24.github.io/dsa-academy-site/amortized-analysis/index.md).

## Worked examples

### Finding an element by arithmetic

An array of 8-byte integers starts at address 2000. Where is `a[0]`? Where is `a[6]`? Which element is stored at address 2072?

**Step 1.** `a[0]`: `2000 + 0 × 8 = 2000`. The first element is at the start address, which is why indexing starts at 0: the index is the *offset* from the start.

**Step 2.** `a[6]`: `2000 + 6 × 8 = 2048`. One multiplication and one addition, the same work as for `a[0]`.

```text
array: [2000, 2008, 2016, 2024, 2032, 2040, 2048]
a[6] -> index 6
highlighted indexes: 6
```

**Step 3.** Address 2072: run the formula backwards. `(2072 − 2000) / 8 = 72 / 8 = 9`, so it holds `a[9]`. An address that does not land on a multiple of 8 from the start would be in the *middle* of an element.

**Takeaway:** Indexing is arithmetic on addresses, so its cost does not depend on `i` or on the array's length. Zero-based indexing falls straight out of the formula.

### Tracing the call stack

Trace the call stack while this runs. What is the deepest the stack gets?

```python
def square(x):
    return x * x

def sum_squares(nums):
    total = 0
    for x in nums:
        total += square(x)
    return total

print(sum_squares([1, 2]))
```

**Step 1.** The script itself runs in a frame called `<module>`. It calls `sum_squares([1, 2])`: a new frame on top, with `nums = [1, 2]` and `total = 0`.

```text
stack, bottom to top: [<module>, sum_squares]
```

**Step 2.** First iteration, `x = 1`: call `square(1)`. A third frame goes on top with its own `x = 1`. The `x` in `sum_squares` is a different variable in a different frame.

```text
stack, bottom to top: [<module>, sum_squares, square(x=1)]
```

**Step 3.** `square` returns 1. Its frame is removed and `sum_squares` resumes mid-line: `total` becomes 1.

```text
stack, bottom to top: [<module>, sum_squares]
```

**Step 4.** Second iteration: `square(2)` pushes a frame, returns 4, and is popped. `total` becomes 5.

```text
stack, bottom to top: [<module>, sum_squares, square(x=2)]
```

**Step 5.** `sum_squares` returns 5 and its frame is removed. `<module>` resumes and prints 5. The deepest the stack got was 3 frames.

```text
stack, bottom to top: [<module>]
```

**Takeaway:** Calls in sequence reuse the same depth; only calls *inside* calls make the stack deeper. Every call gets its own local variables, even with the same names.

### Counting steps and estimating time

Count the basic steps under the RAM model, then estimate the time in Python for `n = 10⁷`.

```python
total = 0
for i in range(n):
    total += i * i
```

**Step 1.** `total = 0`: one step, once.

**Step 2.** Each iteration: produce the next `i` (one step), multiply (one), add (one), store into `total` (one). About 4 steps, `n` times: `4n`. Plus a final check that the range is exhausted.

**Step 3.** Total: about `4n + 2` steps. Drop the constant factor and the constant term: the work grows like `n`, so the loop is `O(n)`. Whether we counted 4 or 6 steps per iteration does not change that.

**Step 4.** Time: plain Python manages roughly 10⁷ loop iterations of this size per second, so `n = 10⁷` takes on the order of a second. In C, the same loop would take a few milliseconds. The model told us *linear*; the constant came from Python.

**Step 5.** Check against the model's fine print: `i * i` stays below `10¹⁴`, which fits in a 64-bit word, so "one step per multiplication" is accurate here.

**Takeaway:** Count steps per iteration, multiply by the number of iterations, then drop constants. Use a rough steps-per-second figure only at the very end, to turn growth into a time estimate.

### Why building a string with + can be quadratic

This builds a string of `n` characters. Under the RAM model, counting every character copied, how much work does it do?

```python
s = ""
for i in range(n):
    s = s + "x"
```

**Step 1.** Strings cannot be changed in place (they are *immutable*, [Chapter 3](https://sanoy24.github.io/dsa-academy-site/memory-and-references/index.md)). So `s + "x"` creates a new string and copies every character of `s` into it, then the `"x"`.

**Step 2.** Iteration 1 copies 1 character, iteration 2 copies 2, iteration `k` copies `k`. The total is `1 + 2 + … + n = n(n + 1)/2`, the same sum as the all-pairs count in Chapter 1.

**Step 3.** So the loop is `O(n²)`, even though it looks like one loop of constant-time lines. For `n = 10⁵` that is about 5 × 10⁹ character copies.

**Step 4.** The fix: collect the pieces in a list (each `append` is cheap) and join them once at the end with `"".join(parts)`, which computes the total length, allocates once, and copies each character once: `O(n)`.

**Step 5.** Theory versus practice: CPython has an optimisation for exactly this loop. When no other variable refers to `s`, it can sometimes grow the string in place, and the loop runs in about linear time. That is an implementation detail, not a guarantee; it vanishes as soon as a second reference to `s` exists, and other Pythons do not have it. Python's own style guide says to use `join`.

**Takeaway:** An operation that copies its input, repeated inside a loop, turns `O(n)` into `O(n²)`. Ask of every line in a loop: does this copy something that grows?

## Mistakes and edge cases

### "Each line of code is one step"

A line costs the steps it causes. `x in nums`, `nums[1:]`, `s + t` and `nums.insert(0, x)` all hide work proportional to a length. Read every line asking: does this scan, copy or shift something whose size grows with the input?

### Slicing inside a loop

`for i in range(len(a)): rest = a[i + 1:]` copies the rest of the list on every iteration: `(n − 1) + (n − 2) + … = O(n²)` time. Loop over indices instead (`for j in range(i + 1, len(a))`), which copies nothing.

### "`len()` counts the elements"

For lists, strings, tuples, dicts and sets, the length is stored and kept up to date, so `len()` is `O(1)`. There is no need to save it in a variable for speed, only for readability.

### Very large numbers

Python integers never overflow, but they stop being one-step values once they outgrow a machine word. An algorithm that multiplies ever-larger numbers (factorials, `2ⁿ` for large `n`) is slower than its step count suggests. In Java, C++ or Go the same code would overflow silently instead, which is the bug interviewers probe for.

### Forgetting the call stack in space complexity

A recursive function with no lists still uses memory: one frame per pending call. Recursing `n` levels deep is `O(n)` space, and in Python it fails beyond about 1,000 levels by default. Say both things when you present a recursive solution.

### "Big-O tells you the running time"

The RAM model ignores caches and interpreter overhead on purpose. Two `O(n)` loops can differ 10× in seconds (a Python loop against `sum`, or sequential against scattered memory access). Big-O predicts how time *grows*; only measurement gives seconds.

## Summary

- Memory is a long row of bytes, each with a numbered **address**. Reading any address costs about the same. A stored address is a **pointer** (Python: a **reference**).
- The CPU repeats **fetch → decode → execute**, guided by the **program counter**. Loops and `if`s become comparisons and jumps.
- The **RAM model**: word-sized arithmetic, comparisons, assignments, one memory access, calls and returns each cost one step. Loops cost the sum of their steps.
- `a[i]` is `O(1)` because its address is `base + i × size`: computed, not searched. That needs contiguous, equal-sized elements; Python lists store equal-sized references.
- Python compiles to **bytecode** and interprets it, so each step costs much more than in C. Built-ins like `sum` loop in C: same growth, smaller constant.
- A line costs what it causes: slices and `s + t` copy, `in` and `insert(0, x)` scan or shift. Copies inside loops turn `O(n)` into `O(n²)`.
- Each call gets a **frame** on the **call stack**; returns pop it. `d` nested calls use `O(d)` space, and Python stops at about 1,000 by default.
- [Advanced] Caches make nearby memory cheaper to read (**locality**). That is a constant factor: real, but never a change in growth.

### Templates

#### Build a string in linear time

```python
parts = []
for piece in pieces:
    parts.append(piece)      # O(1) amortized, no copying of earlier pieces
result = "".join(parts)       # one allocation, each character copied once
```

#### Recursion → explicit stack

```python
stack = [start]
while stack:
    item = stack.pop()
    # process item; push the sub-items it would have recursed into
    for child in children(item):
        stack.append(child)
```

## Practice problems

### Address of an element

- Level: beginner
- On the page: https://sanoy24.github.io/dsa-academy-site/how-programs-run/#pr-how-programs-run-element-address

An array starts at address `base`, and every element takes `size` bytes. Write `element_address(base, size, i)` that returns the address of element `i`.

#### Examples

```text
base = 1000, size = 8, i = 5
=> 1040

base = 1000, size = 8, i = 0
=> 1000

base = 64, size = 4, i = 3
=> 76
```

- Element 0 sits at the start: its offset is 0.

#### Constraints

- 0 ≤ base ≤ 10¹²
- 1 ≤ size ≤ 64
- 0 ≤ i ≤ 10⁹

#### Hints

1. Where is element 1, relative to element 0?
2. Each step along the array moves `size` bytes. How many steps to reach element `i`?

#### Brute force

Start at `base` and move forward one element at a time, `i` times.

```python
def element_address(base, size, i):
    addr = base
    for _ in range(i):
        addr += size
    return addr
```

Time: `O(i)`. Space: `O(1)`.

#### Optimized solution

The `i` moves of `size` bytes each add up to `i × size`, so compute it directly.

```python
def element_address(base, size, i):
    return base + i * size
```

Time: `O(1)`. Space: `O(1)`.

#### Why it works

Elements are contiguous and equally sized, so element 0 is at `base` and each later element starts exactly `size` bytes after the one before. By induction, element `i` starts at `base + i × size`. The brute force adds `size` exactly `i` times, which is the same sum done the slow way; with `i` up to 10⁹ it would take minutes in Python.

### Flatten and unflatten grid positions

- Level: easy
- Patterns: Matrix traversal
- On the page: https://sanoy24.github.io/dsa-academy-site/how-programs-run/#pr-how-programs-run-row-major

A grid with `cols` columns is stored in one flat list in row-major order: row 0 first, then row 1, and so on. Write two functions:

- `to_flat(r, c, cols)` returns the flat position of cell `(r, c)`.
- `from_flat(k, cols)` returns the cell `(r, c)` stored at flat position `k`, as a tuple.

#### Examples

```text
to_flat(1, 2, 4)
=> 6

from_flat(6, 4)
=> (1, 2)

from_flat(3, 4)
=> (0, 3)
```

- Position 3 is still in row 0, its last column.

#### Constraints

- 1 ≤ cols ≤ 10⁹
- 0 ≤ c < cols
- 0 ≤ r, k ≤ 10¹⁸

#### Hints

1. Before row `r` begins, how many full rows have been stored, and how many cells is that?
2. For the reverse: how many full rows fit into `k` cells, and how many cells are left over?
3. That is a division with remainder. Python has `divmod`.

#### Brute force

Walk the grid cell by cell in row-major order, counting, until reaching the target.

```python
def to_flat(r, c, cols):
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
    return (r, c)
```

Time: `O(r)` and `O(k)`. Space: `O(1)`.

#### Optimized solution

`r` full rows of `cols` cells come before row `r`, so add `r × cols` and then `c`. Reverse it with integer division and remainder.

```python
def to_flat(r, c, cols):
    return r * cols + c

def from_flat(k, cols):
    return divmod(k, cols)     # (k // cols, k % cols)
```

Time: `O(1)`. Space: `O(1)`.

#### Why it works

Cell `(r, c)` comes after the `r` complete rows above it (`r × cols` cells) and the `c` cells to its left in its own row, so its position is `r × cols + c`. Conversely, write `k = q × cols + m` with `0 ≤ m < cols`; this split is unique (it is division with remainder), so `q = k // cols` is the row and `m = k % cols` the column. Because `0 ≤ c < cols`, the two functions undo each other exactly.

### Run-length encoding

- Level: medium
- On the page: https://sanoy24.github.io/dsa-academy-site/how-programs-run/#pr-how-programs-run-run-length

Given a string `s`, return its run-length encoding: each maximal run of the same character becomes the character followed by the length of the run. Your solution must be `O(n)` even on Pythons without the in-place string optimisation, so think about how the output string is built.

#### Examples

```text
s = "aaabcc"
=> "a3b1c2"

s = "z"
=> "z1"

s = ""
=> ""
```

- No runs, so nothing to encode.

#### Constraints

- 0 ≤ len(s) ≤ 10⁵
- `s` contains only letters.

#### Hints

1. Find each run with a pointer: from the start of a run, move forward while the character stays the same.
2. Building the answer with `out = out + piece` copies the whole answer each time. How many characters does that copy in total?
3. Append pieces to a list and call `"".join(...)` once at the end.

#### Brute force

Find each run and append its encoding to the output string with `+`. Correct, but each `+` copies everything built so far.

```python
def rle(s):
    out = ""
    i = 0
    while i < len(s):
        j = i
        while j < len(s) and s[j] == s[i]:
            j += 1
        out = out + s[i] + str(j - i)   # copies all of out
        i = j
    return out
```

Time: `O(n²)` worst case, by the RAM model. Space: `O(n)`.

#### Optimized solution

Same scan, but collect the pieces in a list and join once. Each character of the output is copied a constant number of times.

```python
def rle(s):
    parts = []
    i = 0
    while i < len(s):
        j = i
        while j < len(s) and s[j] == s[i]:
            j += 1
        parts.append(s[i])
        parts.append(str(j - i))
        i = j
    return "".join(parts)
```

Time: `O(n)`. Space: `O(n)`.

#### Why it works

**Correctness:** `i` always marks the start of a run. The inner loop moves `j` to the first position whose character differs from `s[i]` (or to the end), so `s[i:j]` is a maximal run of length `j − i`. Setting `i = j` starts the next run. Every character belongs to exactly one run, so every run is encoded once, in order.

**Why the scan is linear despite two loops:** `j` only ever moves forward, from 0 to `n`, and `i` jumps to `j`. So the inner loop runs `n` times *in total* across the whole function, not `n` times per run.

**Why the brute force is quadratic:** with no repeated characters (`"abcd…"`), the output grows by 2 characters per run and there are `n` runs, so the copies total about `2 + 4 + … + 2n = n(n + 1)` characters. `join` first adds up the lengths, allocates once and copies each piece once.

### Maximum depth of a call log

- Level: hard
- Patterns: Stack simulation
- On the page: https://sanoy24.github.io/dsa-academy-site/how-programs-run/#pr-how-programs-run-call-log-depth

A profiler records every function call as `"enter NAME"` and every return as `"exit NAME"`. Given the list of records `log`, return the maximum depth of the call stack during the run.

If the log is impossible (a function exits that is not the most recent unfinished call, or calls are still unfinished at the end), return `-1`.

#### Examples

```text
log = ["enter main", "enter f", "exit f", "enter g", "enter h", "exit h", "exit g", "exit main"]
=> 3

log = ["enter main", "enter f", "exit main"]
=> -1

log = []
=> 0
```

- main → g → h is three frames deep.
- `main` cannot return while `f`, called from it, is still running.

#### Constraints

- 0 ≤ len(log) ≤ 10⁵
- Each record is `"enter NAME"` or `"exit NAME"`; names contain no spaces.

#### Hints

1. The depth alone is easy: +1 on enter, −1 on exit. The validity check is the hard part.
2. Which unfinished call must the next `exit` belong to?
3. Keep the unfinished calls in a list used as a stack: push on enter, and on exit check and pop the top.

#### Brute force

Track depth with a counter. For validity, repeatedly find an adjacent pair `enter X`, `exit X` and delete it; a valid log shrinks to nothing.

```python
def max_call_depth(log):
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
    return deepest if not events else -1
```

Time: `O(n²)`. Space: `O(n)`.

#### Optimized solution

Simulate the call stack itself. Push the name on `enter`; on `exit` the top must have the same name, then pop. The stack's largest size is the answer.

```python
def max_call_depth(log):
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
    return deepest if not stack else -1
```

Time: `O(n)`. Space: `O(n)`.

#### Why it works

**Invariant:** after each record, `stack` holds the unfinished calls in the order they started, which is exactly the real call stack at that moment. `enter` pushes a new frame on top, as a call does. A real return always removes the *top* frame, so an `exit` is possible only if its name is on top; otherwise the log is impossible and `-1` is correct. At the end, a non-empty stack means some call never returned.

Since the list mirrors the call stack, its largest size is the largest depth. Each record does `O(1)` work (`append`, `pop` and `[-1]` on a list are constant time), so the total is `O(n)`.

The brute force is also correct (deleting an innermost matched pair keeps a valid log valid, and any log that shrinks to nothing can be rebuilt by inserting matched pairs), but each deletion restarts a scan: up to `n/2` deletions times `O(n)` per scan.

### Nested list weight sum

- Level: interview
- Patterns: Stack simulation
- On the page: https://sanoy24.github.io/dsa-academy-site/how-programs-run/#pr-how-programs-run-nested-weight-sum

You are given a nested list whose elements are integers or further lists. Each integer's **depth** is how many lists it is inside: integers in the outer list have depth 1. Return the sum of every integer multiplied by its depth.

Follow-up an interviewer will ask: the nesting can be 10,000 levels deep. Does your solution still work in Python?

#### Examples

```text
nested = [[1, 1], 2, [1, 1]]
=> 10

nested = [1, [4, [6]]]
=> 27

nested = []
=> 0
```

- Four 1s at depth 2 give 8, and 2 at depth 1 gives 2.
- 1 × 1 + 4 × 2 + 6 × 3.

#### Constraints

- The total number of integers and lists `N` is at most 10⁵.
- Nesting depth `D` can be as large as `N`.
- −100 ≤ each integer ≤ 100

#### Hints

1. The natural solution is recursive: a helper takes a list and its depth.
2. Recursion uses one frame per level of nesting. What happens at depth 10,000?
3. Keep your own stack of "where I am in each open list": `(iterator, depth)` pairs. An iterator remembers its position, so you can pause a list, go into a child, and resume.

#### Brute force

Recursion: walk a list; add plain integers times the depth, and recurse into sub-lists with depth + 1. Correct and `O(N)`, but limited by the recursion limit.

```python
def depth_sum(nested):
    def walk(items, depth):
        total = 0
        for x in items:
            if isinstance(x, list):
                total += walk(x, depth + 1)
            else:
                total += x * depth
        return total
    return walk(nested, 1)
```

Time: `O(N)`. Space: `O(D)` call stack; fails past ≈ 1,000 levels.

#### Optimized solution

Do what the call stack did, with a list. Each entry is an open list's iterator and its depth. Read from the top entry; push a child when one appears; pop an entry when its iterator runs out.

```python
def depth_sum(nested):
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
    return total
```

Time: `O(N)`. Space: `O(D)`, on the heap: no recursion limit.

#### Why it works

**It visits elements in the same order as the recursion.** An iterator remembers its position, so each stack entry is exactly what a paused recursive frame held: which list, how far through it, and at what depth. Meeting a sub-list pushes a new entry and `break`s, just as the recursive call would start the child before continuing the parent. Python runs a `for` loop's `else` block only when the loop finishes without `break`, so the entry is popped exactly when its list is exhausted, like a return.

**Cost:** each integer is added once and each list is pushed and popped once, so the work is `O(N)`. The stack holds one entry per currently open list, at most `D`. The difference from the recursion is not the Big-O but where the memory lives: an ordinary list can grow until memory runs out, while the call stack stops at Python's recursion limit.

> **In interviews**
>
> Present the recursive version first: it is clear and correct. Then raise the depth issue yourself and offer the explicit-stack version. Volunteering a limitation of your own solution is strong evidence of seniority.

Next chapter: [Memory, References and Mutability in Python](https://sanoy24.github.io/dsa-academy-site/memory-and-references/index.md)
