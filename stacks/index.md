---
title: "Stacks"
description: "How stacks work, balanced brackets, postfix evaluation, and replacing recursion with a stack. With an interactive visualizer. 5 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/stacks/
chapter: 17
part: "Data Structures"
label: Essential
prerequisites: ["dynamic-arrays","linked-lists"]
updated: 2026-12-24
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Stacks

LIFO, the call stack and matching problems.

Chapter 17 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Define the stack as an abstract data type (push, pop, peek, is-empty) with last-in, first-out order, and separate the interface from its implementations.
- Implement a stack on a Python list and on a linked list, prove every operation is `O(1)` (amortized for the list), and explain why the "wrong end" makes it `O(n)`.
- Explain how the call stack runs recursion, and convert a recursive function into a loop with an explicit stack when the depth would exceed Python's limit.
- Solve matching problems with a stack (brackets, adjacent removals, nested decoding) and prove the bracket checker correct.
- Evaluate postfix expressions and parse infix expressions with + − × ÷ and parentheses, handling operand order and integer division correctly.
- Design stacks with extra guarantees, such as `O(1)` minimum, using an auxiliary stack of summaries.

**Builds on:**

- [Dynamic Arrays](https://sanoy24.github.io/dsa-academy-site/dynamic-arrays/index.md): `list.append` and `list.pop()` are amortized `O(1)` because the list grows by a factor, which makes a list the natural stack in Python. You need that result, and the reason `insert(0, x)` and `pop(0)` are `O(n)`.
- [Linked Lists: Singly and Doubly](https://sanoy24.github.io/dsa-academy-site/linked-lists/index.md): Pushing and popping at the head of a linked list are `O(1)` worst case, which gives the second classic stack implementation. You need head insertion and deletion.

## Introduction

A pile of plates in a cafeteria has one rule: you can only take the plate on top, and a clean plate goes on top. The last plate put down is the first one picked up. Nobody reaches into the middle of the pile.

A **stack** is that pile as a data structure: a collection where you add (**push**) and remove (**pop**) only at one end, the **top**. The rule is called **LIFO**, last in, first out. Restricting access to one end sounds like a limitation, but it is exactly the shape of many problems: the most recently opened bracket must be closed first, the most recent edit is the first to undo, and the function called most recently is the first to return.

That last one is not a metaphor. Every running program keeps a stack of function calls, and [Recursion](https://sanoy24.github.io/dsa-academy-site/recursion/index.md) works because of it. This chapter builds stacks, shows when a problem is secretly a stack problem, and uses an explicit stack to do what recursion does without its depth limit.

**Predict:** Push 1, push 2, push 3, pop, push 4, pop, pop. Which value is left on the stack?

**Answer:** 1. **1.** After three pushes the stack is `1 2 3` (top on the right). Pop removes 3; push 4 gives `1 2 4`; pop removes 4; pop removes 2. Only 1 remains. The pops returned 3, 4, 2: each pop returns the most recent value not yet popped.

## The stack as an abstract data type

An **abstract data type** (ADT) is defined by its operations and their behaviour, not by how it is stored. The stack ADT has four operations:

Often also `size()`. Every operation touches only the top, so every operation can be `O(1)`.

| Operation | Effect | On an empty stack |
| --- | --- | --- |
| `push(x)` | put `x` on top | fine |
| `pop()` | remove and return the top value | error (underflow) |
| `peek()` (or `top()`) | return the top value without removing it | error |
| `is_empty()` | whether the stack holds no values | `True` |

**The LIFO property, stated precisely:** `pop` always returns the value pushed most recently among those not yet popped. Equivalently, if `x` was pushed before `y` and both are still on the stack, `y` comes off first. Everything a stack is good for follows from this.

```text
stack, bottom to top: [1, 2, 3]
```

After `push(1)`, `push(2)`, `push(3)`. The top (highlighted) is 3, the most recent push. `pop()` returns 3, then 2, then 1: the reverse of the push order.

Separating the ADT from its implementation is a habit worth forming now. Code that only calls `push`, `pop`, `peek` and `is_empty` works with any implementation, and the reasoning about it (a bracket checker is correct, an expression is evaluated in the right order) depends only on LIFO, not on lists or nodes.

## Implementations and their costs

### On a Python list: the top is the end

Use the **end** of the list as the top: `append` is push, `pop()` with no argument is pop, and `stack[-1]` is peek. All three are `O(1)`, `append` amortized ([Dynamic Arrays](https://sanoy24.github.io/dsa-academy-site/dynamic-arrays/index.md)): occasional resizes copy the whole list, but doubling makes the total copying over `n` pushes `O(n)`, so the average per push is `O(1)`.

**The wrong end.** Using the front as the top (`insert(0, x)` and `pop(0)`) is still a correct stack, but each operation shifts every element: `O(n)` per operation, `Θ(n²)` for `n` pushes and pops. Measured on CPython 3.13: `10⁶` pushes and pops at the end took 0.21 s; only `10⁵` at the front took **9.1 s**.

### On a linked list: the top is the head

Push creates a node pointing at the old head; pop moves the head to `head.next` ([Linked Lists](https://sanoy24.github.io/dsa-academy-site/linked-lists/index.md)). Both are `O(1)` in the **worst** case, never just amortized, because nothing is ever copied. In C or Java, where a resize pause matters (real-time systems), that guarantee is a reason to choose it. In Python it is about four times slower than the list (0.93 s against 0.21 s for `10⁶` pushes and pops), because each push allocates a Python object.

Times are for `10⁶` pushes followed by `10⁶` pops on CPython 3.13.

| Implementation | push | pop / peek | Extra memory per value | Notes |
| --- | --- | --- | --- | --- |
| `list`, top at the end | `O(1)` amortized, `O(n)` worst (resize) | `O(1)` | 8-byte slot plus spare capacity | the default in Python |
| linked list, top at the head | `O(1)` worst | `O(1)` worst | a node: 48 bytes with `__slots__` | no resize spikes |
| `collections.deque` | `O(1)` | `O(1)` | slots in 64-element blocks | same speed as `list` here (0.22 s); use it when you also need the other end |
| `list`, top at the front | `O(n)` | `O(n)` | as `list` | never do this |

> **In interviews**
>
> Say "I'll use a Python list as a stack: append and pop at the end are amortized `O(1)`." Check for emptiness before `pop()` or `stack[-1]`: on an empty list both raise `IndexError`. `if stack:` is the idiomatic test.

## The call stack, and replacing recursion with a stack

When a function is called, the interpreter pushes a **frame** holding its local variables and the place to return to; when it returns, the frame is popped and execution resumes in the caller ([How Programs Run](https://sanoy24.github.io/dsa-academy-site/how-programs-run/index.md), [Recursion](https://sanoy24.github.io/dsa-academy-site/recursion/index.md)). The **call stack** is a stack in exactly this chapter's sense: the most recent call is the first to finish. Recursion is the call stack doing the bookkeeping for you.

CPython limits the call stack to about **1,000 frames** by default (`sys.getrecursionlimit()` returns 1000). A recursive function on input that nests 10,000 deep raises `RecursionError`. You can raise the limit with `sys.setrecursionlimit`, but past a point the interpreter itself can crash, so the robust fix is to manage the stack yourself.

### The conversion recipe

1. Decide what a frame needs: the arguments of the call (and, if work happens after the recursive call returns, enough state to resume).
2. Start with a stack holding the frame for the original call.
3. Loop while the stack is not empty: pop a frame, do its work, and push frames for the calls it would have made.
4. Push children in **reverse** order if the original visited them left to right, so that the leftmost is popped first.

For computations where results simply combine by addition, counting or collection (summing a nested list, visiting every node of a tree, depth-first search of a graph), nothing needs to happen after a child returns, and the conversion is mechanical. Worked example 4 converts a nested-list sum this way; [Tree Traversals](https://sanoy24.github.io/dsa-academy-site/tree-traversals/index.md) and [Depth-First Search](https://sanoy24.github.io/dsa-academy-site/dfs/index.md) use the same loop. Functions that combine children's results in a specific order (postorder) need a frame to be visited twice, which those chapters cover.

## Matching: brackets and other nested structure

A string of brackets such as `{[()()]}` is **balanced** if every opening bracket is closed by a closing bracket of the same type, and pairs nest properly: whatever opens inside a pair closes inside it. The key observation: **when a closing bracket arrives, it must match the most recently opened bracket that is still open.** "Most recent, still open" is LIFO, so the open brackets belong on a stack.

- Opening bracket: push it.
- Closing bracket: the stack must be non-empty and its top must be the matching opener; pop it. Otherwise the string is unbalanced.
- At the end: the stack must be empty (no bracket left open).

> **Why counting is not enough**
>
> For a single bracket type, a counter works: add 1 for `(`, subtract 1 for `)`, fail if it goes negative, succeed if it ends at 0. With several types, separate counters accept `([)]`: each type is opened once and closed once, and no counter goes negative, but `)` closes a `(` while `[` is still open inside it. Only a stack remembers the **order** in which the brackets were opened.

> **The stack checker is correct**
>
> **Invariant:** after processing a prefix of the string, the stack holds exactly the opening brackets of that prefix that have not been matched, in the order they were opened, and every matched pair so far is properly nested. A push adds the newest unmatched opener at the top. A closing bracket can only legally match the newest unmatched opener (anything older would leave the newer one open inside the pair, which is improper nesting), and that is exactly the top: the checker pops it if it has the right type and rejects otherwise. So the checker rejects exactly when a closing bracket has no legal partner. At the end, the string is balanced if and only if no opener is unmatched, i.e. the stack is empty. ∎

The same shape appears whenever something **opens** and must later be **closed** in reverse order: HTML and XML tags, nested function calls in a parser, `k[...]` repetition in the decode-string problem, and "remove adjacent equal pairs" (each character either closes the top or opens a new one).

## Evaluating expressions: postfix notation

We write arithmetic in **infix** notation, operators between operands: `(3 + 4) × 2`. Evaluating it needs precedence rules and parentheses. **Postfix** notation (also called Reverse Polish notation, RPN) puts each operator **after** its operands: `3 4 + 2 ×`. It needs no parentheses and no precedence, and a stack evaluates it in one left-to-right pass:

- A number: push it.
- An operator: pop the **right** operand, then pop the **left** operand, apply the operator, push the result.
- At the end the stack holds exactly one value: the answer.

```text
stack, bottom to top: [7, 2]
```

Evaluating `3 4 + 2 ×`: after `3 4 +` the stack holds 7; after pushing 2 it holds `7 2`. The `×` pops 2 (right) and 7 (left) and pushes 14.

**Operand order matters.** For `8 3 −` the stack is `8 3` with 3 on top. The first pop gives 3, the **right** operand. Computing `first − second` would give `3 − 8 = −5` instead of 5. Name the pops `right` and `left` in your code and the bug cannot happen.

> **Integer division in Python rounds down, not towards zero**
>
> Python's `//` is **floor** division: `-7 // 2` is −4. Many problems (and C, Java and Go) want division that **truncates towards zero**: −7 / 2 = −3. Write it explicitly: `q = abs(a) // abs(b)`, then negate `q` if exactly one of `a`, `b` is negative. `int(a / b)` also truncates but goes through floating point, which loses precision for integers above `2⁵³`.

Why does the postfix algorithm work? By induction on the expression: a number leaves its value on the stack, and a postfix expression `E₁ E₂ op` first leaves the value of `E₁` on the stack, then the value of `E₂` above it (without disturbing what is below), and `op` replaces those two with their combination. So every well-formed postfix expression leaves exactly its value on top of whatever was there before.

## From infix to postfix: the shunting-yard algorithm

*Advanced/Optional*

Edsger Dijkstra's **shunting-yard** algorithm converts infix to postfix with one stack of operators, named after a railway yard where carriages are shunted onto a side track and back. Scan the tokens left to right:

- **Number:** append to the output.
- **Operator `o`:** while the operator on top of the stack is not `(` and has precedence **greater than or equal to** `o`, pop it to the output; then push `o`. ("Greater than or equal" makes operators of equal precedence left-associative: `8 − 3 − 2` means `(8 − 3) − 2`.)
- **`(`:** push it.
- **`)`:** pop operators to the output until `(`, then discard the `(`.
- **End:** pop all remaining operators to the output.

For `3 + 4 × (2 − 1)`: output `3`; push `+`; output `4`; `×` has higher precedence than `+`, so push it; push `(`; output `2`; push `−` (the top is `(`); output `1`; `)` pops `−`; the end pops `×` then `+`. Postfix: `3 4 2 1 − × +`, which evaluates to 7. Listing 4 implements it. Interview "basic calculator" problems are usually solved more directly with a single pass and a stack (the mastery challenge), but shunting-yard is how real parsers and calculators handle arbitrary precedence.

## Undo, browsing history and other real uses

**Undo and redo** use two stacks. Each edit is pushed onto the undo stack and the redo stack is cleared. Undo pops from the undo stack, reverses the edit, and pushes it onto the redo stack; redo does the opposite. A browser's Back and Forward buttons work the same way with pages.

```python
undo, redo = [], []

def do(action):
    undo.append(action)
    redo.clear()                 # a new action invalidates the redo history

def undo_last():
    if undo:
        redo.append(undo.pop())

def redo_last():
    if redo:
        undo.append(redo.pop())

for a in ["type a", "type b", "type c"]:
    do(a)
undo_last(); undo_last()
print(undo, redo)                # ['type a'] ['type c', 'type b']
redo_last()
print(undo, redo)                # ['type a', 'type b'] ['type c']
```

| Use | What is on the stack |
| --- | --- |
| Function calls | frames: locals and return addresses |
| Depth-first search, backtracking | nodes or choices still to explore ([DFS](https://sanoy24.github.io/dsa-academy-site/dfs/index.md), [Backtracking](https://sanoy24.github.io/dsa-academy-site/backtracking/index.md)) |
| Parsers and compilers | open brackets, tags, operators, nested scopes |
| Undo / redo, Back / Forward | past actions or pages |
| "Next greater element" problems | indices still waiting for an answer ([Monotonic Stack](https://sanoy24.github.io/dsa-academy-site/monotonic-stack/index.md)) |
| Stack-based virtual machines | operands: CPython's bytecode interpreter itself is one |

**When not to use a stack:** when you need the **oldest** item first (a queue, [Queues and Deques](https://sanoy24.github.io/dsa-academy-site/queues-and-deques/index.md)), the smallest item first (a heap), or access to items in the middle. If you find yourself searching through a stack, it is the wrong structure.

## See it

*Interactive figure on the page: Step through the bracket check. Watch the running total: no character is pushed or popped more than once.*

```text
stack, bottom to top: [{, [, (]
```

Checking `{[()]}` after reading `{[(`: the top is `(`, the most recently opened bracket, which the next character `)` must match.

```text
stack, bottom to top: [(2, −1), (1, +1)]
```

The basic-calculator stack (mastery challenge) inside `2 − (1 + (4 …`: each entry saves the result so far and the sign in front of a `(`, to be restored at the matching `)`.

```text
stack, bottom to top: [[1, [2, [3]]]]
```

An explicit stack replacing recursion (worked example 4): it starts with the whole nested list; each pop pushes the sublists it contains, so the stack holds the work still to do.

## The code

### Listing 1: Two stack implementations with one interface

```python
class ArrayStack:
    """Stack on a Python list; the top is the end of the list."""

    def __init__(self):
        self._items = []

    def push(self, x):
        self._items.append(x)           # amortized O(1)

    def pop(self):
        if not self._items:
            raise IndexError("pop from empty stack")
        return self._items.pop()        # O(1): removes the last element

    def peek(self):
        if not self._items:
            raise IndexError("peek at empty stack")
        return self._items[-1]

    def is_empty(self):
        return not self._items

    def __len__(self):
        return len(self._items)

class _Node:
    __slots__ = ("val", "next")

    def __init__(self, val, next):
        self.val = val
        self.next = next

class LinkedStack:
    """Stack on a singly linked list; the top is the head."""

    def __init__(self):
        self._top = None
        self._size = 0

    def push(self, x):
        self._top = _Node(x, self._top) # O(1) worst case
        self._size += 1

    def pop(self):
        if self._top is None:
            raise IndexError("pop from empty stack")
        node = self._top
        self._top = node.next
        self._size -= 1
        return node.val

    def peek(self):
        if self._top is None:
            raise IndexError("peek at empty stack")
        return self._top.val

    def is_empty(self):
        return self._top is None

    def __len__(self):
        return self._size

for s in (ArrayStack(), LinkedStack()):
    for x in [1, 2, 3]:
        s.push(x)
    print(s.pop(), s.peek(), len(s), s.is_empty())   # 3 2 2 False
```

- Lines 1–8: The list is private (`_items`), so callers can only use the stack operations: no peeking into the middle by accident. The top is the end because `append` and `pop()` at the end never shift anything.
- Lines 10–18: Both `pop` and `peek` check for emptiness and raise a clear error. A bare `self._items.pop()` would raise too, but with the message "pop from empty list", which leaks the implementation.
- Lines 20–24: `not self._items` is `True` for an empty list. Defining `__len__` lets callers write `len(s)` and `if s:`.
- Lines 26–31: A minimal node with `__slots__`, private to this module (the leading underscore is a convention).
- Lines 33–43: The top is the head. Push makes a new node point at the old top and moves `_top` to it: two assignments, never a copy, so `O(1)` in the worst case.
- Lines 45–51: Pop saves the top node, moves `_top` down one, and returns the saved value. The old node becomes unreachable and is freed.
- Lines 61–64: The same client code runs on both implementations: that is the point of an abstract data type.

### Listing 2: Balanced brackets and postfix evaluation

```python
PAIRS = {")": "(", "]": "[", "}": "{"}

def is_balanced(s):
    stack = []
    for c in s:
        if c in "([{":
            stack.append(c)
        elif c in PAIRS:
            if not stack or stack[-1] != PAIRS[c]:
                return False            # nothing open, or the wrong type
            stack.pop()
    return not stack                    # anything still open is unbalanced

def div_trunc(a, b):
    """Integer division rounding towards zero (as in C, Java, Go)."""
    q = abs(a) // abs(b)
    return q if (a >= 0) == (b >= 0) else -q

def eval_rpn(tokens):
    stack = []
    for t in tokens:
        if t in ("+", "-", "*", "/"):
            right = stack.pop()         # the top is the RIGHT operand
            left = stack.pop()
            if t == "+":
                stack.append(left + right)
            elif t == "-":
                stack.append(left - right)
            elif t == "*":
                stack.append(left * right)
            else:
                stack.append(div_trunc(left, right))
        else:
            stack.append(int(t))
    return stack.pop()

print(is_balanced("{[()()]}"), is_balanced("([)]"), is_balanced("(("))   # True False False
print(eval_rpn("3 4 + 2 *".split()))                                     # 14
print(eval_rpn(["4", "13", "5", "/", "+"]))                              # 6
print(eval_rpn(["7", "-2", "/"]), -7 // 2)                               # -3 -4
```

- Line 1: A dict from each closing bracket to its opener: the matching rule in one place, and `c in PAIRS` is the test for "closing bracket".
- Lines 3–12: Push openers. For a closer, the stack must be non-empty **and** its top must be the matching opener; `not stack or …` short-circuits, so `stack[-1]` is never read on an empty stack. Other characters are ignored. At the end the stack must be empty: `"(("` passes every step but leaves two openers.
- Lines 14–17: Python's `//` rounds down (`-7 // 2 == -4`). Dividing the absolute values and fixing the sign rounds towards zero instead. `(a >= 0) == (b >= 0)` is `True` when the signs agree.
- Lines 19–35: Postfix evaluation. The first pop is the **right** operand; naming it `right` prevents the classic `8 3 -` → −5 bug. Each operator replaces the top two values with one, so a well-formed expression ends with exactly one value. `int(t)` handles negative literals like `"-2"`, which is why operators are recognised by exact match rather than by "starts with `-`".

### Listing 3: Replacing recursion with an explicit stack

```python
def nested_sum_rec(item):
    """Sum every number in an arbitrarily nested list (recursive)."""
    if isinstance(item, int):
        return item
    return sum(nested_sum_rec(x) for x in item)

def nested_sum(item):
    """The same sum, with an explicit stack instead of the call stack."""
    total = 0
    stack = [item]                      # work still to do
    while stack:
        cur = stack.pop()
        if isinstance(cur, int):
            total += cur
        else:
            stack.extend(cur)           # push the children
    return total

def flatten(item):
    """All numbers in left-to-right order, iteratively."""
    out = []
    stack = [item]
    while stack:
        cur = stack.pop()
        if isinstance(cur, int):
            out.append(cur)
        else:
            stack.extend(reversed(cur)) # leftmost child must come off first
    return out

data = [1, [2, [3, 4]], 5]
print(nested_sum_rec(data), nested_sum(data), flatten(data))   # 15 15 [1, 2, 3, 4, 5]

deep = 7
for _ in range(10_000):
    deep = [deep]                       # 10,000 levels of nesting
print(nested_sum(deep))                 # 7
try:
    nested_sum_rec(deep)
except RecursionError:
    print("RecursionError")             # the call stack is limited to ~1000 frames
```

- Lines 1–5: The natural recursive version: a number is its own sum; a list sums its elements' sums. Each level of nesting adds a frame (two, in fact, because the generator expression has its own frame).
- Lines 7–17: The explicit version. The stack holds items whose numbers have not been added yet. Popping a list replaces it by its elements. Every item is pushed once and popped once, so the time is linear in the total number of items and lists; the stack can hold up to that many items, the same order as the recursion's frames, but on the heap, with no 1,000 limit.
- Lines 19–29: When **order** matters, push the children in reverse: the stack returns the last pushed first, so pushing `reversed(cur)` makes the leftmost child come off next. This is the same rule iterative preorder traversal of a tree uses.
- Lines 34–42: With 10,000 levels of nesting the recursive version exceeds CPython's default limit of 1,000 frames; the explicit stack does not care.

### Listing 4: Infix to postfix (shunting-yard) [Advanced]

```python
PREC = {"+": 1, "-": 1, "*": 2, "/": 2}

def to_postfix(tokens):
    out, ops = [], []
    for t in tokens:
        if t in PREC:
            # pop operators that bind at least as tightly (left-associative)
            while ops and ops[-1] != "(" and PREC[ops[-1]] >= PREC[t]:
                out.append(ops.pop())
            ops.append(t)
        elif t == "(":
            ops.append(t)
        elif t == ")":
            while ops[-1] != "(":
                out.append(ops.pop())
            ops.pop()                   # discard the "("
        else:
            out.append(t)               # a number
    while ops:
        out.append(ops.pop())
    return out

print(" ".join(to_postfix("3 + 4 * ( 2 - 1 )".split())))   # 3 4 2 1 - * +
print(" ".join(to_postfix("8 - 3 - 2".split())))           # 8 3 - 2 -
print(" ".join(to_postfix("( 1 + 2 ) * 3".split())))       # 1 2 + 3 *
```

- Line 1: Precedence levels: `*` and `/` bind more tightly than `+` and `-`.
- Lines 6–10: Before pushing an operator, move to the output every stacked operator that must be applied first: those with higher precedence, and those with **equal** precedence (left-associativity). A `(` acts as a floor that nothing pops past.
- Lines 11–16: `(` is pushed as a marker. `)` flushes the operators of the bracketed sub-expression and removes the marker. Mismatched parentheses would make `ops[-1]` fail; a production parser checks and reports that.
- Lines 17–21: Numbers go straight to the output: postfix keeps operands in their original order. Remaining operators are flushed at the end. Each token is pushed and popped at most once: `O(n)`.

## What it costs

| Operation | Best | Average | Worst | Space | Why |
| --- | --- | --- | --- | --- | --- |
| push (list, top at the end) | `O(1)` | `O(1)` amortized | `O(n)` on a resize | `O(1)` amortized | Appending writes one slot; doubling capacity makes resize copies total `O(n)` over `n` pushes ([Amortized Analysis](https://sanoy24.github.io/dsa-academy-site/amortized-analysis/index.md)). |
| pop / peek (list) | – | – | `O(1)` | `O(1)` | Remove or read the last slot; nothing shifts. |
| push / pop / peek (linked list, top at the head) | – | – | `O(1)` | `O(1)` per node | One or two reference assignments; never a copy. |
| push / pop at the front of a list | – | – | `O(n)` | `O(1)` | `insert(0, x)` and `pop(0)` shift every element. Use the end. |
| Balanced-bracket check | – | – | `O(n)` | `O(n)` | Each character is pushed and popped at most once; the stack holds up to `n` openers (`((((…`). |
| Postfix evaluation | – | – | `O(n)` | `O(n)` | One push per number, two pops and one push per operator; the stack holds at most the numbers. |
| Shunting-yard conversion | – | – | `O(n)` | `O(n)` | Every operator and parenthesis is pushed once and popped once. |
| Recursion replaced by an explicit stack | – | – | same as the recursion | same order as the recursion depth, but on the heap | The loop does the same work; frames become stack entries without the ~1,000-frame limit. |
| Min stack: push, pop, get_min | – | – | `O(1)` | `O(n)` | Each entry stores the minimum of itself and everything below, computed from the previous top in `O(1)`. |

`n` is the number of elements (or tokens, or characters). Space for the algorithms is the stack's maximum size; the input is not counted.

## Worked examples

### Tracing pushes and pops

Run `push("a")`, `push("b")`, `pop()`, `push("c")`, `push("d")`, `pop()`, `pop()`, `pop()` on an empty stack. Show the stack after each step and the sequence of popped values.

**Step 1.** **push a, push b.** The stack is `a b`, top `b`.

```text
stack, bottom to top: [a, b]
```

**Step 2.** **pop** returns `b`. Stack: `a`.

```text
stack, bottom to top: [a]
```

**Step 3.** **push c, push d.** Stack: `a c d`, top `d`.

```text
stack, bottom to top: [a, c, d]
```

**Step 4.** **pop, pop, pop** return `d`, `c`, `a`. The stack is empty. A fifth pop would be an underflow error.

```text
stack, bottom to top: []
```

**Step 5.** **Popped sequence:** `b, d, c, a`. Check LIFO at each pop: `b` was the newest still present; after `c` and `d` arrived, `d` was the newest; and so on. A stack can turn the push order `a b c d` into some orders (like `b d c a`) but not others: `c a b …` is impossible, because once `c` is popped, `b` is above `a` and must come off first.

**Takeaway:** A pop always returns the most recent value still on the stack. Trace with the stack drawn vertically, top highlighted, and check each pop against that rule.

### Checking brackets, and why the stack beats counters

Trace `is_balanced` on `"{[()]}"` and on `"([)]"`. Then show that three separate counters (one per bracket type) wrongly accept the second.

**Step 1.** **`{[()]}`: push `{`, `[`, `(`.** The top is `(`, the most recent opener.

```text
stack, bottom to top: [{, [, (]
```

**Step 2.** **`)`** matches the top `(`: pop. **`]`** matches `[`: pop. **`}`** matches `{`: pop. The stack is empty at the end: balanced.

```text
stack, bottom to top: []
```

**Step 3.** **`([)]`: push `(`, push `[`.** The top is `[`.

```text
stack, bottom to top: [(, []
```

**Step 4.** **`)`** arrives, but the top is `[`: the most recently opened bracket is still open, so `)` cannot close the `(` below it. Return `False`.

```text
stack, bottom to top: [(, []
```

**Step 5.** **Counters.** Round: +1, +1 … `(` → 1, `[` → square 1, `)` → round 0, `]` → square 0. No counter went negative and all end at 0, so counters say "balanced". They know **how many** of each type are open, not **which was opened last**, and nesting is about order.

**Takeaway:** When the newest open item must be closed first, use a stack. Counters suffice only when there is one kind of item and order cannot be violated.

### Evaluating postfix, with subtraction and division

Evaluate `["15", "7", "1", "1", "+", "-", "/", "3", "*", "2", "1", "1", "+", "+", "-"]` with `eval_rpn`. Track the stack, and point out where operand order decides the answer.

**Step 1.** **Push 15, 7, 1, 1.** `+` pops 1 (right) and 1 (left), pushes 2.

```text
stack, bottom to top: [15, 7, 2]
```

**Step 2.** **`-`** pops right = 2, left = 7, pushes `7 − 2 = 5`. Popping in the wrong order would give `2 − 7 = −5`.

```text
stack, bottom to top: [15, 5]
```

**Step 3.** **`/`** pops right = 5, left = 15, pushes `15 / 5 = 3`. **Push 3; `*`** gives 9.

```text
stack, bottom to top: [9]
```

**Step 4.** **Push 2, 1, 1. `+`** → 2. **`+`** pops 2 and 2, pushes 4.

```text
stack, bottom to top: [9, 4]
```

**Step 5.** **`-`** pops right = 4, left = 9, pushes 5. One value remains: the answer is **5**. In infix this was `((15 / (7 − (1 + 1))) × 3) − (2 + (1 + 1))`. **Cost:** 15 tokens, each one push or two pops and a push: `O(n)` time; the stack never held more than 4 values.

```text
stack, bottom to top: [5]
```

**Takeaway:** In postfix, the top of the stack is the right operand. Name the pops `right` and `left`, and use truncating division when the problem asks for it.

### Turning recursion into a loop with an explicit stack

Convert the recursive `nested_sum_rec` from listing 3 into a loop, trace it on `[1, [2, [3]], 4]`, and explain why the loop works on input nested 10,000 deep when the recursion does not.

**Step 1.** **What a frame needs.** A call `nested_sum_rec(item)` only needs `item`, and nothing happens after a child returns except adding to a total. So a stack entry can be just the item, and a single running `total` replaces all the returned values.

**Step 2.** **Start** with `stack = [[1, [2, [3]], 4]]`, `total = 0`. Pop the list; it is not a number, so push its elements `1, [2, [3]], 4`.

```text
stack, bottom to top: [1, [2, [3]], 4]
```

**Step 3.** **Pop 4**: total 4. **Pop `[2, [3]]`**: push `2`, `[3]`.

```text
stack, bottom to top: [1, 2, [3]]
```

**Step 4.** **Pop `[3]`**: push 3. **Pop 3**: total 7. **Pop 2**: total 9. **Pop 1**: total 10. The stack is empty: return 10.

```text
stack, bottom to top: []
```

**Step 5.** **Why it is correct.** Invariant: `total` plus the sum of all numbers inside the items on the stack equals the sum of the original input. Popping a number moves it from the stack into `total`; popping a list replaces it by its elements, which contain the same numbers. Initially `total = 0` and the stack holds the input; at the end the stack is empty, so `total` is the answer. ∎

**Step 6.** **Why depth no longer matters.** The recursion keeps one frame per open level on the interpreter's call stack, which CPython caps at about 1,000. The loop keeps its pending work in a Python list on the heap, limited only by memory. For `[[[…[7]…]]]` nested 10,000 deep, the stack never holds more than one item at a time. **Order:** this version adds numbers right to left (it pushes children left to right and pops the last); for an ordered result such as `flatten`, push `reversed(children)`.

**Takeaway:** Any recursion is a stack of pending work. When the depth can exceed about 1,000 in Python, keep that stack yourself: pop a task, do it, push its subtasks.

## Mistakes and edge cases

### Popping or peeking an empty stack

`stack.pop()` and `stack[-1]` raise `IndexError` on an empty list. In matching problems a closing bracket with nothing open is a normal input, not an exception: test `if not stack` (or `if stack and …`) first.

### Forgetting the final emptiness check

A bracket checker that only verifies each closer returns `True` for `"(("`. After the loop, anything still on the stack is unmatched: return `not stack`.

### Using the front of a list as the top

`insert(0, x)` and `pop(0)` make every operation `O(n)`. The stack is still correct, so tests pass and only large inputs reveal it (9.1 s for `10⁵` operations versus 0.21 s for `10⁶` at the end).

### Swapping operands in postfix evaluation

The first pop is the right operand. `a, b = stack.pop(), stack.pop()` followed by `a - b` computes right minus left. Name them `right` and `left`.

### Floor versus truncating division

`-7 // 2` is −4 in Python; most problem statements (and C, Java, Go) expect −3. Use the sign-fixing `div_trunc` from listing 2. Also check for division by zero if the input can contain it.

### "Counters can replace a stack for brackets"

Only for one bracket type. With several types, counters accept `([)]`. The stack is needed because nesting is about the order of opening.

### Multi-digit and negative numbers in expressions

When scanning characters, build numbers digit by digit (`num = num * 10 + int(c)`) and only use them when a non-digit arrives, including at the very end of the string. A leading `-` can be a unary minus (`-(2 + 3)`), not a subtraction; the mastery challenge handles it.

### Not recognising a stack problem

Signals: matching or nesting (brackets, tags, `k[…]`), "undo", "the most recent", "remove adjacent pairs", "simplify a path", evaluate an expression, or a recursion that might be too deep. When the newest unresolved item is the one the next input interacts with, reach for a stack.

## Summary

- A **stack** is an ADT with push, pop, peek and is-empty, all at one end (the top): **last in, first out**. Pop returns the most recent value still present.
- **Python:** a `list` with the top at the **end** (`append`, `pop()`, `[-1]`): amortized `O(1)`. A linked list with the top at the head gives worst-case `O(1)`. Never use the front of a list (`O(n)`).
- Check emptiness before `pop()` or `[-1]`; in matching problems an empty stack is a normal case, and a non-empty stack at the end means something was left open.
- **The call stack** runs recursion: one frame per active call. CPython stops at about 1,000 frames; replace deep recursion with an explicit stack (pop a task, do it, push subtasks; push children reversed to keep left-to-right order).
- **Matching:** push openers, pop on a matching closer, fail on a mismatch or an empty stack, succeed if empty at the end. Counters fail for several types (`([)]`).
- **Postfix:** push numbers; an operator pops **right** then **left** and pushes the result. Python `//` floors; truncate towards zero explicitly when asked.
- **Nested context** (decode `k[…]`, calculators with parentheses): at the opener push the outer state and start fresh; at the closer pop it and combine.
- **Summaries per entry** (min stack) give `O(1)` queries about everything below. Pushing and popping each element at most once makes stack loops amortized `O(n)` even when one step pops many.
- Shunting-yard converts infix to postfix with one operator stack in `O(n)`. [Advanced]

### Templates

#### Matching with a stack

```python
PAIRS = {")": "(", "]": "[", "}": "{"}
stack = []
for c in s:
    if c in "([{":
        stack.append(c)
    elif c in PAIRS:
        if not stack or stack[-1] != PAIRS[c]:
            return False
        stack.pop()
return not stack
```

#### Recursion as an explicit stack

```python
stack = [start]
while stack:
    task = stack.pop()
    process(task)
    stack.extend(reversed(subtasks(task)))   # reversed keeps left-to-right order
```

#### Save and restore context at brackets

```python
stack = []
state = fresh()
for c in s:
    if c == "(":
        stack.append(state)
        state = fresh()
    elif c == ")":
        outer = stack.pop()
        state = combine(outer, state)
    else:
        state = step(state, c)
```

#### Postfix evaluation

```python
for t in tokens:
    if t in OPS:
        right = stack.pop()
        left = stack.pop()
        stack.append(apply(t, left, right))
    else:
        stack.append(int(t))
return stack.pop()
```

## Practice problems

### Reverse a string with a stack

- Level: beginner
- Patterns: Stack simulation
- On the page: https://sanoy24.github.io/dsa-academy-site/stacks/#pr-stacks-reverse-with-stack

Reverse the string `s` by pushing its characters onto a stack and popping them off. Do not use slicing or `reversed`.

#### Examples

```text
s = "stack"
=> "kcats"

s = "a"
=> "a"

s = ""
=> ""
```

#### Constraints

- `0 ≤ n ≤ 10⁵`

#### Hints

1. Push the characters in order. In what order do they come off?
2. Pop until the stack is empty, collecting the characters.
3. Collect into a list and `"".join` it, so the build is linear.

#### Brute force

Prepend each character to the result string.

```python
def reverse_string(s):
    out = ""
    for c in s:
        out = c + out          # copies the whole string each time
    return out
```

Time: `Θ(n²)`. Space: `O(n)`.

#### Optimized solution

Push every character, then pop them all into a list and join.

```python
def reverse_string(s):
    stack = []
    for c in s:
        stack.append(c)
    out = []
    while stack:
        out.append(stack.pop())
    return "".join(out)
```

Time: `O(n)`. Space: `O(n)`.

#### Why it works

By LIFO, the characters come off in the reverse of the order they went on: the last character of `s` is popped first and the first is popped last, so `out` is `s` reversed. Each character is pushed and popped once and `join` copies each once: `O(n)`. The prepending version is correct too, but [Strings](https://sanoy24.github.io/dsa-academy-site/strings/index.md) showed why `c + out` is quadratic.

### Backspace string compare

- Level: easy
- Patterns: Stack simulation, Two pointers
- On the page: https://sanoy24.github.io/dsa-academy-site/stacks/#pr-stacks-backspace-compare

Two strings are typed into empty text editors, where `#` means backspace (it deletes the previous character, if any). Return `True` if the two results are equal.

#### Examples

```text
s = "ab#c", t = "ad#c"
=> True

s = "ab##", t = "c#d#"
=> True

s = "a#c", t = "b"
=> False
```

- Both become `"ac"`.
- Both become `""`.

#### Constraints

- `1 ≤ n, m ≤ 200`
- lowercase letters and `#`

#### Hints

1. Simulate typing. What does a backspace remove?
2. The character a backspace removes is the most recently typed one still present. Which structure gives you that?
3. Push letters; on `#`, pop if the stack is non-empty. Compare the two stacks.

#### Brute force

Simulate with string slicing: remove the last character with out[:-1], copying the string each time.

```python
def backspace_compare(s, t):
    def typed(x):
        out = ""
        for c in x:
            out = out[:-1] if c == "#" else out + c
        return out
    return typed(s) == typed(t)
```

Time: `O(n²)` in general (each edit copies). Space: `O(n)`.

#### Optimized solution

A stack per string: push letters, pop on #, then compare.

```python
def backspace_compare(s, t):
    def typed(x):
        stack = []
        for c in x:
            if c != "#":
                stack.append(c)
            elif stack:
                stack.pop()             # backspace on an empty editor does nothing
        return stack
    return typed(s) == typed(t)
```

Time: `O(n + m)`. Space: `O(n + m)`.

#### Why it works

**Invariant:** after processing a prefix, the stack holds exactly the editor's text for that prefix. A letter is appended at the end of the text (push). A backspace deletes the last character of the text, which is the top of the stack (pop), and does nothing if the text is empty. So the final stacks are the final texts, and comparing them answers the question. `O(1)` amortized per character.

**Follow-up, `O(1)` space:** scan both strings from the **end** with two pointers, counting pending backspaces and skipping that many letters, then compare the next surviving characters. A backspace only ever affects characters before it, which is why reading backwards works.

### Min stack

- Level: medium
- Patterns: Stack simulation, Data-structure design
- On the page: https://sanoy24.github.io/dsa-academy-site/stacks/#pr-stacks-min-stack

Design a stack class `MinStack` with `push(x)`, `pop()`, `top()` and `get_min()`, where `get_min` returns the smallest value currently on the stack. **Every operation must be `O(1)`.** `pop`, `top` and `get_min` are only called on a non-empty stack.

#### Examples

```text
push(-2), push(0), push(-3), get_min(), pop(), top(), get_min()
=> -3, 0, -2

push(5), push(5), pop(), get_min()
=> 5

push(1), get_min()
=> 1
```

- Duplicates of the minimum must be handled.

#### Constraints

- up to `3 × 10⁴` operations
- values fit in a 32-bit signed integer

#### Hints

1. Keeping one variable `current_min` works for pushes. What goes wrong on a pop of the minimum?
2. After popping, you need the minimum of what remains below. That depends only on the elements below, which do not change while they are below.
3. Store, with each element, the minimum of the stack **up to and including** that element: `(x, min(x, previous_min))`.

#### Brute force

A plain list; get_min scans it.

```python
class MinStack:
    def __init__(self):
        self.items = []

    def push(self, x):
        self.items.append(x)

    def pop(self):
        self.items.pop()

    def top(self):
        return self.items[-1]

    def get_min(self):
        return min(self.items)      # O(n)
```

Time: `O(1)` push/pop/top, `O(n)` get_min. Space: `O(n)`.

#### Optimized solution

Each entry stores (value, minimum of the stack up to here).

```python
class MinStack:
    def __init__(self):
        self.items = []             # (value, min of this and everything below)

    def push(self, x):
        current = x if not self.items else min(x, self.items[-1][1])
        self.items.append((x, current))

    def pop(self):
        self.items.pop()

    def top(self):
        return self.items[-1][0]

    def get_min(self):
        return self.items[-1][1]
```

Time: `O(1)` for every operation. Space: `O(n)`.

#### Why it works

**Invariant:** the entry at position `i` stores `items[i][1] = min(items[0][0], …, items[i][0])`. A push computes it from the entry below in `O(1)`: the minimum of a set plus one new value is the smaller of the old minimum and the new value. A pop removes the top entry and does not touch the ones below, whose stored minima describe exactly the elements still present (the elements below an entry never change while it exists). So `get_min` reads the answer from the top in `O(1)`. ∎

**Why one variable fails:** after `push(1)`, `push(0)`, the minimum is 0; popping 0 requires knowing the minimum of the rest (1), which a single variable has already forgotten. The per-entry summary is the stack's memory of every earlier minimum. A variant stores minima in a second stack only when a new minimum (or a tie) is pushed, saving space when the minimum rarely changes.

### Decode a nested repetition string

- Level: hard
- Patterns: Stack simulation
- On the page: https://sanoy24.github.io/dsa-academy-site/stacks/#pr-stacks-decode-string

An encoded string uses the rule `k[text]`, meaning `text` repeated `k` times, and the rule can nest. Decode it. `k` is a positive integer (possibly several digits); the input is always valid, and letters outside brackets are copied as they are.

#### Examples

```text
s = "3[a]2[bc]"
=> "aaabcbc"

s = "3[a2[c]]"
=> "accaccacc"

s = "2[abc]3[cd]ef"
=> "abcabccdcdcdef"
```

#### Constraints

- `1 ≤ n ≤ 30`
- the output has at most `10⁵` characters
- `1 ≤ k ≤ 300`

#### Hints

1. A `]` closes the most recent `[` that is still open. That is the bracket-matching shape.
2. When you meet `[`, the text built so far and the number before the bracket must be saved, and you start building the inside from scratch.
3. At `]`, pop the saved text and `k`; the new current text is `saved + inside × k`. Build texts as lists of parts.

#### Brute force

Repeatedly find the innermost k[...] (the first "]" and the "[" before it), expand it in the string, and repeat until no brackets remain.

```python
def decode_string(s):
    while "[" in s:
        close = s.index("]")
        open_ = s.rindex("[", 0, close)
        start = open_
        while start > 0 and s[start - 1].isdigit():
            start -= 1
        k = int(s[start:open_])
        s = s[:start] + s[open_ + 1:close] * k + s[close + 1:]
    return s
```

Time: `O(B × L)` for `B` bracket pairs and output length `L` (each expansion rebuilds the string). Space: `O(L)`.

#### Optimized solution

One pass with a stack of (text before the bracket, repeat count).

```python
def decode_string(s):
    stack = []                  # (parts built before this "[", its k)
    parts, k = [], 0
    for c in s:
        if c.isdigit():
            k = k * 10 + int(c)         # multi-digit counts
        elif c == "[":
            stack.append((parts, k))
            parts, k = [], 0            # start the inside fresh
        elif c == "]":
            before, times = stack.pop()
            before.append("".join(parts) * times)
            parts = before
        else:
            parts.append(c)
    return "".join(parts)
```

Time: `O(n + L)` for output length `L`, plus the cost of re-joining nested parts (at most `O(L × depth)`). Space: `O(L)`.

#### Why it works

**Invariant:** `parts` is the decoded text of the innermost open bracket, from its `[` up to the current position; each stack entry holds the decoded text that came before one of the open brackets (at its own level) and that bracket's count. At `[` the current level is saved and a new one begins. At `]` the inner text is complete: repeating it `times` times and appending it to the saved text gives the decoded text of the enclosing level up to this point, which becomes current again. Letters extend the current level. At the end every bracket is closed, so `parts` is the whole decoded string. ∎

**Cost.** Each input character is processed once. Each closing bracket joins its inner text once and repeats it; a character nested `d` deep is copied once per enclosing level, so the total copying is at most `L × d`. The brute force rescans and rebuilds the entire string for every bracket pair.

### Asteroid collision

- Level: interview
- Patterns: Stack simulation, Monotonic stack
- On the page: https://sanoy24.github.io/dsa-academy-site/stacks/#pr-stacks-asteroid-collision

Asteroids move along a line at the same speed. Each value's absolute size is its mass, and its sign is its direction: positive moves right, negative moves left. When a right-mover meets a left-mover, the smaller one explodes; equal sizes both explode. Asteroids moving the same way never meet. Return the asteroids left after all collisions, in order.

#### Examples

```text
asteroids = [5, 10, -5]
=> [5, 10]

asteroids = [8, -8]
=> []

asteroids = [10, 2, -5]
=> [10]

asteroids = [-2, -1, 1, 2]
=> [-2, -1, 1, 2]
```

- 10 and −5 collide; −5 explodes.
- −5 destroys 2, then 10 destroys −5.
- Left-movers on the left and right-movers on the right move apart.

#### Constraints

- `2 ≤ n ≤ 10⁴`
- `−1000 ≤` value `≤ 1000`, never 0

#### Hints

1. Only a right-mover followed (somewhere to its right) by a left-mover can collide. Which right-mover does a new left-mover hit first?
2. It hits the **nearest surviving** right-mover to its left, the most recent one. Keep the survivors on a stack.
3. For a new left-mover: while the top is a smaller right-mover, pop it; if the top is an equal right-mover, pop it and the new one dies; if it is larger, the new one dies; otherwise push it.

#### Brute force

Repeatedly scan for an adjacent pair (right-mover, left-mover), resolve that collision, and start over until no such pair exists.

```python
def asteroid_collision(asteroids):
    a = list(asteroids)
    changed = True
    while changed:
        changed = False
        for i in range(len(a) - 1):
            if a[i] > 0 and a[i + 1] < 0:
                if a[i] > -a[i + 1]:
                    del a[i + 1]
                elif a[i] < -a[i + 1]:
                    del a[i]
                else:
                    del a[i:i + 2]
                changed = True
                break
    return a
```

Time: `O(n²)` (up to `n` collisions, each found by a rescan and resolved by a shift). Space: `O(n)`.

#### Optimized solution

A stack of survivors; a new left-mover fights the right-movers on top until it dies or none are left.

```python
def asteroid_collision(asteroids):
    stack = []
    for a in asteroids:
        alive = True
        while alive and a < 0 and stack and stack[-1] > 0:
            if stack[-1] < -a:
                stack.pop()             # the right-mover explodes; a keeps going
            elif stack[-1] == -a:
                stack.pop()             # both explode
                alive = False
            else:
                alive = False           # a explodes
        if alive:
            stack.append(a)
    return stack
```

Time: `O(n)`. Space: `O(n)`.

#### Why it works

**Invariant:** after processing a prefix, the stack is exactly the set of survivors of that prefix, in order, and it contains no colliding pair, so it has the form (left-movers…, right-movers…). A new right-mover cannot hit anything to its left (they are moving away or in the same direction), so it is pushed. A new left-mover meets the right-movers on the stack from nearest to farthest, which is top to bottom, and the loop resolves exactly those collisions in that order, stopping when it dies or reaches a left-mover or the bottom (then it survives and is pushed). Asteroids to the right have not arrived yet, so future inputs cannot change this order of events. ∎

**Cost.** Every asteroid is pushed at most once and popped at most once, so the total work of the `while` loop over the whole run is `O(n)`, even though one left-mover may pop many: an amortized argument ([Amortized Analysis](https://sanoy24.github.io/dsa-academy-site/amortized-analysis/index.md)). The stack's right-movers part is in no particular order, but each pop is "the top is smaller than the newcomer", the step at the heart of [Monotonic Stack](https://sanoy24.github.io/dsa-academy-site/monotonic-stack/index.md) problems.

Next chapter: [Queues and Deques](https://sanoy24.github.io/dsa-academy-site/queues-and-deques/index.md)
