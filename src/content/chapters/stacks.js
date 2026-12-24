// Chapter 17 · Stacks. Data only (schema v1): no functions, no markup.
export default {
  schemaVersion: 1,
  id: 'stacks',

  // A — objectives
  objectives: [
    'Define the stack as an abstract data type (push, pop, peek, is-empty) with last-in, first-out order, and separate the interface from its implementations.',
    'Implement a stack on a Python list and on a linked list, prove every operation is $O(1)$ (amortized for the list), and explain why the "wrong end" makes it $O(n)$.',
    'Explain how the call stack runs recursion, and convert a recursive function into a loop with an explicit stack when the depth would exceed Python\'s limit.',
    'Solve matching problems with a stack (brackets, adjacent removals, nested decoding) and prove the bracket checker correct.',
    'Evaluate postfix expressions and parse infix expressions with + − × ÷ and parentheses, handling operand order and integer division correctly.',
    'Design stacks with extra guarantees, such as $O(1)$ minimum, using an auxiliary stack of summaries.',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'dynamic-arrays': '`list.append` and `list.pop()` are amortized $O(1)$ because the list grows by a factor, which makes a list the natural stack in Python. You need that result, and the reason `insert(0, x)` and `pop(0)` are $O(n)$.',
    'linked-lists': 'Pushing and popping at the head of a linked list are $O(1)$ worst case, which gives the second classic stack implementation. You need head insertion and deletion.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'A pile of plates in a cafeteria has one rule: you can only take the plate on top, and a clean plate goes on top. The last plate put down is the first one picked up. Nobody reaches into the middle of the pile.' },
    { t: 'p', text: 'A **stack** is that pile as a data structure: a collection where you add (**push**) and remove (**pop**) only at one end, the **top**. The rule is called **LIFO**, last in, first out. Restricting access to one end sounds like a limitation, but it is exactly the shape of many problems: the most recently opened bracket must be closed first, the most recent edit is the first to undo, and the function called most recently is the first to return.' },
    { t: 'p', text: 'That last one is not a metaphor. Every running program keeps a stack of function calls, and [Recursion](#recursion) works because of it. This chapter builds stacks, shows when a problem is secretly a stack problem, and uses an explicit stack to do what recursion does without its depth limit.' },
    { t: 'predict', prompt: 'Push 1, push 2, push 3, pop, push 4, pop, pop. Which value is left on the stack?', accept: ['1'], numeric: true, placeholder: 'the remaining value', explain: '**1.** After three pushes the stack is `1 2 3` (top on the right). Pop removes 3; push 4 gives `1 2 4`; pop removes 4; pop removes 2. Only 1 remains. The pops returned 3, 4, 2: each pop returns the most recent value not yet popped.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'adt', title: 'The stack as an abstract data type', label: 'essential',
      blocks: [
        { t: 'p', text: 'An **abstract data type** (ADT) is defined by its operations and their behaviour, not by how it is stored. The stack ADT has four operations:' },
        { t: 'table', head: ['Operation', 'Effect', 'On an empty stack'], rows: [
          ['`push(x)`', 'put `x` on top', 'fine'],
          ['`pop()`', 'remove and return the top value', 'error (underflow)'],
          ['`peek()` (or `top()`)', 'return the top value without removing it', 'error'],
          ['`is_empty()`', 'whether the stack holds no values', '`True`'],
        ], caption: 'Often also `size()`. Every operation touches only the top, so every operation can be $O(1)$.' },
        { t: 'p', text: '**The LIFO property, stated precisely:** `pop` always returns the value pushed most recently among those not yet popped. Equivalently, if `x` was pushed before `y` and both are still on the stack, `y` comes off first. Everything a stack is good for follows from this.' },
        { t: 'figure', diagram: { kind: 'stack', values: [1, 2, 3] }, caption: 'After `push(1)`, `push(2)`, `push(3)`. The top (highlighted) is 3, the most recent push. `pop()` returns 3, then 2, then 1: the reverse of the push order.' },
        { t: 'p', text: 'Separating the ADT from its implementation is a habit worth forming now. Code that only calls `push`, `pop`, `peek` and `is_empty` works with any implementation, and the reasoning about it (a bracket checker is correct, an expression is evaluated in the right order) depends only on LIFO, not on lists or nodes.' },
      ],
    },
    {
      id: 'implementations', title: 'Implementations and their costs', label: 'essential',
      blocks: [
        { t: 'h', text: 'On a Python list: the top is the end' },
        { t: 'p', text: 'Use the **end** of the list as the top: `append` is push, `pop()` with no argument is pop, and `stack[-1]` is peek. All three are $O(1)$, `append` amortized ([Dynamic Arrays](#dynamic-arrays)): occasional resizes copy the whole list, but doubling makes the total copying over $n$ pushes $O(n)$, so the average per push is $O(1)$.' },
        { t: 'p', text: '**The wrong end.** Using the front as the top (`insert(0, x)` and `pop(0)`) is still a correct stack, but each operation shifts every element: $O(n)$ per operation, $Θ(n²)$ for $n$ pushes and pops. Measured on CPython 3.13: $10⁶$ pushes and pops at the end took 0.21 s; only $10⁵$ at the front took **9.1 s**.' },
        { t: 'h', text: 'On a linked list: the top is the head' },
        { t: 'p', text: 'Push creates a node pointing at the old head; pop moves the head to `head.next` ([Linked Lists](#linked-lists)). Both are $O(1)$ in the **worst** case, never just amortized, because nothing is ever copied. In C or Java, where a resize pause matters (real-time systems), that guarantee is a reason to choose it. In Python it is about four times slower than the list (0.93 s against 0.21 s for $10⁶$ pushes and pops), because each push allocates a Python object.' },
        { t: 'table', head: ['Implementation', 'push', 'pop / peek', 'Extra memory per value', 'Notes'], rows: [
          ['`list`, top at the end', '$O(1)$ amortized, $O(n)$ worst (resize)', '$O(1)$', '8-byte slot plus spare capacity', 'the default in Python'],
          ['linked list, top at the head', '$O(1)$ worst', '$O(1)$ worst', 'a node: 48 bytes with `__slots__`', 'no resize spikes'],
          ['`collections.deque`', '$O(1)$', '$O(1)$', 'slots in 64-element blocks', 'same speed as `list` here (0.22 s); use it when you also need the other end'],
          ['`list`, top at the front', '$O(n)$', '$O(n)$', 'as `list`', 'never do this'],
        ], caption: 'Times are for $10⁶$ pushes followed by $10⁶$ pops on CPython 3.13.' },
        { t: 'callout', tone: 'tip', title: 'In interviews', blocks: [
          { t: 'p', text: 'Say "I\'ll use a Python list as a stack: append and pop at the end are amortized $O(1)$." Check for emptiness before `pop()` or `stack[-1]`: on an empty list both raise `IndexError`. `if stack:` is the idiomatic test.' },
        ] },
      ],
    },
    {
      id: 'call-stack', title: 'The call stack, and replacing recursion with a stack', label: 'essential',
      blocks: [
        { t: 'p', text: 'When a function is called, the interpreter pushes a **frame** holding its local variables and the place to return to; when it returns, the frame is popped and execution resumes in the caller ([How Programs Run](#how-programs-run), [Recursion](#recursion)). The **call stack** is a stack in exactly this chapter\'s sense: the most recent call is the first to finish. Recursion is the call stack doing the bookkeeping for you.' },
        { t: 'p', text: 'CPython limits the call stack to about **1,000 frames** by default (`sys.getrecursionlimit()` returns 1000). A recursive function on input that nests 10,000 deep raises `RecursionError`. You can raise the limit with `sys.setrecursionlimit`, but past a point the interpreter itself can crash, so the robust fix is to manage the stack yourself.' },
        { t: 'h', text: 'The conversion recipe' },
        { t: 'list', ordered: true, items: [
          'Decide what a frame needs: the arguments of the call (and, if work happens after the recursive call returns, enough state to resume).',
          'Start with a stack holding the frame for the original call.',
          'Loop while the stack is not empty: pop a frame, do its work, and push frames for the calls it would have made.',
          'Push children in **reverse** order if the original visited them left to right, so that the leftmost is popped first.',
        ] },
        { t: 'p', text: 'For computations where results simply combine by addition, counting or collection (summing a nested list, visiting every node of a tree, depth-first search of a graph), nothing needs to happen after a child returns, and the conversion is mechanical. Worked example 4 converts a nested-list sum this way; [Tree Traversals](#tree-traversals) and [Depth-First Search](#dfs) use the same loop. Functions that combine children\'s results in a specific order (postorder) need a frame to be visited twice, which those chapters cover.' },
      ],
    },
    {
      id: 'matching', title: 'Matching: brackets and other nested structure', label: 'essential',
      blocks: [
        { t: 'p', text: 'A string of brackets such as `{[()()]}` is **balanced** if every opening bracket is closed by a closing bracket of the same type, and pairs nest properly: whatever opens inside a pair closes inside it. The key observation: **when a closing bracket arrives, it must match the most recently opened bracket that is still open.** "Most recent, still open" is LIFO, so the open brackets belong on a stack.' },
        { t: 'list', items: [
          'Opening bracket: push it.',
          'Closing bracket: the stack must be non-empty and its top must be the matching opener; pop it. Otherwise the string is unbalanced.',
          'At the end: the stack must be empty (no bracket left open).',
        ] },
        { t: 'callout', tone: 'counterexample', title: 'Why counting is not enough', blocks: [
          { t: 'p', text: 'For a single bracket type, a counter works: add 1 for `(`, subtract 1 for `)`, fail if it goes negative, succeed if it ends at 0. With several types, separate counters accept `([)]`: each type is opened once and closed once, and no counter goes negative, but `)` closes a `(` while `[` is still open inside it. Only a stack remembers the **order** in which the brackets were opened.' },
        ] },
        { t: 'callout', tone: 'proof', title: 'The stack checker is correct', blocks: [
          { t: 'p', text: '**Invariant:** after processing a prefix of the string, the stack holds exactly the opening brackets of that prefix that have not been matched, in the order they were opened, and every matched pair so far is properly nested. A push adds the newest unmatched opener at the top. A closing bracket can only legally match the newest unmatched opener (anything older would leave the newer one open inside the pair, which is improper nesting), and that is exactly the top: the checker pops it if it has the right type and rejects otherwise. So the checker rejects exactly when a closing bracket has no legal partner. At the end, the string is balanced if and only if no opener is unmatched, i.e. the stack is empty. ∎' },
        ] },
        { t: 'p', text: 'The same shape appears whenever something **opens** and must later be **closed** in reverse order: HTML and XML tags, nested function calls in a parser, `k[...]` repetition in the decode-string problem, and "remove adjacent equal pairs" (each character either closes the top or opens a new one).' },
      ],
    },
    {
      id: 'expressions', title: 'Evaluating expressions: postfix notation', label: 'essential',
      blocks: [
        { t: 'p', text: 'We write arithmetic in **infix** notation, operators between operands: `(3 + 4) × 2`. Evaluating it needs precedence rules and parentheses. **Postfix** notation (also called Reverse Polish notation, RPN) puts each operator **after** its operands: `3 4 + 2 ×`. It needs no parentheses and no precedence, and a stack evaluates it in one left-to-right pass:' },
        { t: 'list', items: [
          'A number: push it.',
          'An operator: pop the **right** operand, then pop the **left** operand, apply the operator, push the result.',
          'At the end the stack holds exactly one value: the answer.',
        ] },
        { t: 'figure', diagram: { kind: 'stack', values: [7, 2] }, caption: 'Evaluating `3 4 + 2 ×`: after `3 4 +` the stack holds 7; after pushing 2 it holds `7 2`. The `×` pops 2 (right) and 7 (left) and pushes 14.' },
        { t: 'p', text: '**Operand order matters.** For `8 3 −` the stack is `8 3` with 3 on top. The first pop gives 3, the **right** operand. Computing `first − second` would give $3 − 8 = −5$ instead of 5. Name the pops `right` and `left` in your code and the bug cannot happen.' },
        { t: 'callout', tone: 'warning', title: 'Integer division in Python rounds down, not towards zero', blocks: [
          { t: 'p', text: 'Python\'s `//` is **floor** division: `-7 // 2` is −4. Many problems (and C, Java and Go) want division that **truncates towards zero**: −7 / 2 = −3. Write it explicitly: `q = abs(a) // abs(b)`, then negate `q` if exactly one of `a`, `b` is negative. `int(a / b)` also truncates but goes through floating point, which loses precision for integers above $2⁵³$.' },
        ] },
        { t: 'p', text: 'Why does the postfix algorithm work? By induction on the expression: a number leaves its value on the stack, and a postfix expression `E₁ E₂ op` first leaves the value of `E₁` on the stack, then the value of `E₂` above it (without disturbing what is below), and `op` replaces those two with their combination. So every well-formed postfix expression leaves exactly its value on top of whatever was there before.' },
      ],
    },
    {
      id: 'infix', title: 'From infix to postfix: the shunting-yard algorithm', label: 'advanced',
      blocks: [
        { t: 'p', text: 'Edsger Dijkstra\'s **shunting-yard** algorithm converts infix to postfix with one stack of operators, named after a railway yard where carriages are shunted onto a side track and back. Scan the tokens left to right:' },
        { t: 'list', items: [
          '**Number:** append to the output.',
          '**Operator `o`:** while the operator on top of the stack is not `(` and has precedence **greater than or equal to** `o`, pop it to the output; then push `o`. ("Greater than or equal" makes operators of equal precedence left-associative: `8 − 3 − 2` means `(8 − 3) − 2`.)',
          '**`(`:** push it.',
          '**`)`:** pop operators to the output until `(`, then discard the `(`.',
          '**End:** pop all remaining operators to the output.',
        ] },
        { t: 'p', text: 'For `3 + 4 × (2 − 1)`: output `3`; push `+`; output `4`; `×` has higher precedence than `+`, so push it; push `(`; output `2`; push `−` (the top is `(`); output `1`; `)` pops `−`; the end pops `×` then `+`. Postfix: `3 4 2 1 − × +`, which evaluates to 7. Listing 4 implements it. Interview "basic calculator" problems are usually solved more directly with a single pass and a stack (the mastery challenge), but shunting-yard is how real parsers and calculators handle arbitrary precedence.' },
      ],
    },
    {
      id: 'more-uses', title: 'Undo, browsing history and other real uses', label: 'essential',
      blocks: [
        { t: 'p', text: '**Undo and redo** use two stacks. Each edit is pushed onto the undo stack and the redo stack is cleared. Undo pops from the undo stack, reverses the edit, and pushes it onto the redo stack; redo does the opposite. A browser\'s Back and Forward buttons work the same way with pages.' },
        { t: 'code', code: `undo, redo = [], []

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
print(undo, redo)                # ['type a', 'type b'] ['type c']` },
        { t: 'table', head: ['Use', 'What is on the stack'], rows: [
          ['Function calls', 'frames: locals and return addresses'],
          ['Depth-first search, backtracking', 'nodes or choices still to explore ([DFS](#dfs), [Backtracking](#backtracking))'],
          ['Parsers and compilers', 'open brackets, tags, operators, nested scopes'],
          ['Undo / redo, Back / Forward', 'past actions or pages'],
          ['"Next greater element" problems', 'indices still waiting for an answer ([Monotonic Stack](#monotonic-stack))'],
          ['Stack-based virtual machines', 'operands: CPython\'s bytecode interpreter itself is one'],
        ] },
        { t: 'p', text: '**When not to use a stack:** when you need the **oldest** item first (a queue, [Queues and Deques](#queues-and-deques)), the smallest item first (a heap), or access to items in the middle. If you find yourself searching through a stack, it is the wrong structure.' },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { viz: 'stack-queue', state: { mode: 'brackets' }, caption: 'Step through the bracket check. Watch the running total: no character is pushed or popped more than once.' },
    { diagram: { kind: 'stack', values: ['{', '[', '('] }, caption: 'Checking `{[()]}` after reading `{[(`: the top is `(`, the most recently opened bracket, which the next character `)` must match.' },
    { diagram: { kind: 'stack', values: ['(2, −1)', '(1, +1)'] }, caption: 'The basic-calculator stack (mastery challenge) inside `2 − (1 + (4 …`: each entry saves the result so far and the sign in front of a `(`, to be restored at the matching `)`.' },
    { diagram: { kind: 'stack', values: ['[1, [2, [3]]]'] }, caption: 'An explicit stack replacing recursion (worked example 4): it starts with the whole nested list; each pop pushes the sublists it contains, so the stack holds the work still to do.' },
  ],

  // F — code
  code: [
    {
      id: 'stack-classes', title: 'Two stack implementations with one interface',
      code: `class ArrayStack:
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
    print(s.pop(), s.peek(), len(s), s.is_empty())   # 3 2 2 False`,
      walkthrough: [
        { lines: [1, 8], text: 'The list is private (`_items`), so callers can only use the stack operations: no peeking into the middle by accident. The top is the end because `append` and `pop()` at the end never shift anything.' },
        { lines: [10, 18], text: 'Both `pop` and `peek` check for emptiness and raise a clear error. A bare `self._items.pop()` would raise too, but with the message "pop from empty list", which leaks the implementation.' },
        { lines: [20, 24], text: '`not self._items` is `True` for an empty list. Defining `__len__` lets callers write `len(s)` and `if s:`.' },
        { lines: [26, 31], text: 'A minimal node with `__slots__`, private to this module (the leading underscore is a convention).' },
        { lines: [33, 43], text: 'The top is the head. Push makes a new node point at the old top and moves `_top` to it: two assignments, never a copy, so $O(1)$ in the worst case.' },
        { lines: [45, 51], text: 'Pop saves the top node, moves `_top` down one, and returns the saved value. The old node becomes unreachable and is freed.' },
        { lines: [61, 64], text: 'The same client code runs on both implementations: that is the point of an abstract data type.' },
      ],
      tests: [
        { input: '(lambda s: (s.push(1), s.push(2), s.pop(), s.pop(), s.is_empty())[2:])(ArrayStack())', expected: '(2, 1, True)' },
        { input: '(lambda s: (s.push(1), s.push(2), s.pop(), s.pop(), s.is_empty())[2:])(LinkedStack())', expected: '(2, 1, True)' },
        { input: '(lambda s: (s.push("a"), s.peek(), len(s))[1:])(LinkedStack())', expected: "('a', 1)" },
        { input: '(lambda s: [s.push(i) for i in range(5)] and [s.pop() for _ in range(5)])(ArrayStack())', expected: '[4, 3, 2, 1, 0]' },
      ],
    },
    {
      id: 'brackets-rpn', title: 'Balanced brackets and postfix evaluation',
      code: `PAIRS = {")": "(", "]": "[", "}": "{"}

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
print(eval_rpn(["7", "-2", "/"]), -7 // 2)                               # -3 -4`,
      walkthrough: [
        { lines: [1, 1], text: 'A dict from each closing bracket to its opener: the matching rule in one place, and `c in PAIRS` is the test for "closing bracket".' },
        { lines: [3, 12], text: 'Push openers. For a closer, the stack must be non-empty **and** its top must be the matching opener; `not stack or …` short-circuits, so `stack[-1]` is never read on an empty stack. Other characters are ignored. At the end the stack must be empty: `"(("` passes every step but leaves two openers.' },
        { lines: [14, 17], text: 'Python\'s `//` rounds down (`-7 // 2 == -4`). Dividing the absolute values and fixing the sign rounds towards zero instead. `(a >= 0) == (b >= 0)` is `True` when the signs agree.' },
        { lines: [19, 35], text: 'Postfix evaluation. The first pop is the **right** operand; naming it `right` prevents the classic `8 3 -` → −5 bug. Each operator replaces the top two values with one, so a well-formed expression ends with exactly one value. `int(t)` handles negative literals like `"-2"`, which is why operators are recognised by exact match rather than by "starts with `-`".' },
      ],
      tests: [
        { input: 'is_balanced("{[()()]}")', expected: 'True' },
        { input: 'is_balanced("([)]")', expected: 'False' },
        { input: 'is_balanced("((")', expected: 'False' },
        { input: 'is_balanced(")(")', expected: 'False' },
        { input: 'is_balanced("")', expected: 'True' },
        { input: 'eval_rpn("3 4 + 2 *".split())', expected: '14' },
        { input: 'eval_rpn(["4", "13", "5", "/", "+"])', expected: '6' },
        { input: 'eval_rpn(["8", "3", "-"])', expected: '5' },
        { input: 'eval_rpn(["7", "-2", "/"])', expected: '-3' },
        { input: 'eval_rpn(["10", "6", "9", "3", "+", "-11", "*", "/", "*", "17", "+", "5", "+"])', expected: '22' },
      ],
    },
    {
      id: 'explicit-stack', title: 'Replacing recursion with an explicit stack',
      code: `def nested_sum_rec(item):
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
    print("RecursionError")             # the call stack is limited to ~1000 frames`,
      walkthrough: [
        { lines: [1, 5], text: 'The natural recursive version: a number is its own sum; a list sums its elements\' sums. Each level of nesting adds a frame (two, in fact, because the generator expression has its own frame).' },
        { lines: [7, 17], text: 'The explicit version. The stack holds items whose numbers have not been added yet. Popping a list replaces it by its elements. Every item is pushed once and popped once, so the time is linear in the total number of items and lists; the stack can hold up to that many items, the same order as the recursion\'s frames, but on the heap, with no 1,000 limit.' },
        { lines: [19, 29], text: 'When **order** matters, push the children in reverse: the stack returns the last pushed first, so pushing `reversed(cur)` makes the leftmost child come off next. This is the same rule iterative preorder traversal of a tree uses.' },
        { lines: [34, 42], text: 'With 10,000 levels of nesting the recursive version exceeds CPython\'s default limit of 1,000 frames; the explicit stack does not care.' },
      ],
      tests: [
        { input: 'nested_sum([1, [2, [3, 4]], 5])', expected: '15' },
        { input: 'nested_sum([])', expected: '0' },
        { input: 'nested_sum([[[]], 3, [[-1]]])', expected: '2' },
        { input: 'flatten([1, [2, [3, 4]], 5])', expected: '[1, 2, 3, 4, 5]' },
        { input: 'flatten([[[1], 2], [], [3, [4, [5]]]])', expected: '[1, 2, 3, 4, 5]' },
      ],
    },
    {
      id: 'shunting-yard', title: 'Infix to postfix (shunting-yard) [Advanced]',
      code: `PREC = {"+": 1, "-": 1, "*": 2, "/": 2}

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
print(" ".join(to_postfix("( 1 + 2 ) * 3".split())))       # 1 2 + 3 *`,
      walkthrough: [
        { lines: [1, 1], text: 'Precedence levels: `*` and `/` bind more tightly than `+` and `-`.' },
        { lines: [6, 10], text: 'Before pushing an operator, move to the output every stacked operator that must be applied first: those with higher precedence, and those with **equal** precedence (left-associativity). A `(` acts as a floor that nothing pops past.' },
        { lines: [11, 16], text: '`(` is pushed as a marker. `)` flushes the operators of the bracketed sub-expression and removes the marker. Mismatched parentheses would make `ops[-1]` fail; a production parser checks and reports that.' },
        { lines: [17, 21], text: 'Numbers go straight to the output: postfix keeps operands in their original order. Remaining operators are flushed at the end. Each token is pushed and popped at most once: $O(n)$.' },
      ],
      tests: [
        { input: '" ".join(to_postfix("3 + 4 * ( 2 - 1 )".split()))', expected: "'3 4 2 1 - * +'" },
        { input: '" ".join(to_postfix("8 - 3 - 2".split()))', expected: "'8 3 - 2 -'" },
        { input: '" ".join(to_postfix("( 1 + 2 ) * 3".split()))', expected: "'1 2 + 3 *'" },
        { input: '" ".join(to_postfix("2 * 3 + 4 * 5".split()))', expected: "'2 3 * 4 5 * +'" },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'push (list, top at the end)', best: '$O(1)$', average: '$O(1)$ amortized', worst: '$O(n)$ on a resize', space: '$O(1)$ amortized', why: 'Appending writes one slot; doubling capacity makes resize copies total $O(n)$ over $n$ pushes ([Amortized Analysis](#amortized-analysis)).' },
      { operation: 'pop / peek (list)', worst: '$O(1)$', space: '$O(1)$', why: 'Remove or read the last slot; nothing shifts.' },
      { operation: 'push / pop / peek (linked list, top at the head)', worst: '$O(1)$', space: '$O(1)$ per node', why: 'One or two reference assignments; never a copy.' },
      { operation: 'push / pop at the front of a list', worst: '$O(n)$', space: '$O(1)$', why: '`insert(0, x)` and `pop(0)` shift every element. Use the end.' },
      { operation: 'Balanced-bracket check', worst: '$O(n)$', space: '$O(n)$', why: 'Each character is pushed and popped at most once; the stack holds up to $n$ openers (`((((…`).' },
      { operation: 'Postfix evaluation', worst: '$O(n)$', space: '$O(n)$', why: 'One push per number, two pops and one push per operator; the stack holds at most the numbers.' },
      { operation: 'Shunting-yard conversion', worst: '$O(n)$', space: '$O(n)$', why: 'Every operator and parenthesis is pushed once and popped once.' },
      { operation: 'Recursion replaced by an explicit stack', worst: 'same as the recursion', space: 'same order as the recursion depth, but on the heap', why: 'The loop does the same work; frames become stack entries without the ~1,000-frame limit.' },
      { operation: 'Min stack: push, pop, get_min', worst: '$O(1)$', space: '$O(n)$', why: 'Each entry stores the minimum of itself and everything below, computed from the previous top in $O(1)$.' },
    ],
    notes: [
      { t: 'p', text: '$n$ is the number of elements (or tokens, or characters). Space for the algorithms is the stack\'s maximum size; the input is not counted.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Tracing pushes and pops', level: 'beginner',
      problem: [
        { t: 'p', text: 'Run `push("a")`, `push("b")`, `pop()`, `push("c")`, `push("d")`, `pop()`, `pop()`, `pop()` on an empty stack. Show the stack after each step and the sequence of popped values.' },
      ],
      steps: [
        { text: '**push a, push b.** The stack is `a b`, top `b`.', state: { kind: 'stack', values: ['a', 'b'] } },
        { text: '**pop** returns `b`. Stack: `a`.', state: { kind: 'stack', values: ['a'] } },
        { text: '**push c, push d.** Stack: `a c d`, top `d`.', state: { kind: 'stack', values: ['a', 'c', 'd'] } },
        { text: '**pop, pop, pop** return `d`, `c`, `a`. The stack is empty. A fifth pop would be an underflow error.', state: { kind: 'stack', values: [] } },
        { text: '**Popped sequence:** `b, d, c, a`. Check LIFO at each pop: `b` was the newest still present; after `c` and `d` arrived, `d` was the newest; and so on. A stack can turn the push order `a b c d` into some orders (like `b d c a`) but not others: `c a b …` is impossible, because once `c` is popped, `b` is above `a` and must come off first.' },
      ],
      takeaway: 'A pop always returns the most recent value still on the stack. Trace with the stack drawn vertically, top highlighted, and check each pop against that rule.',
    },
    {
      title: 'Checking brackets, and why the stack beats counters', level: 'easy',
      problem: [
        { t: 'p', text: 'Trace `is_balanced` on `"{[()]}"` and on `"([)]"`. Then show that three separate counters (one per bracket type) wrongly accept the second.' },
      ],
      steps: [
        { text: '**`{[()]}`: push `{`, `[`, `(`.** The top is `(`, the most recent opener.', state: { kind: 'stack', values: ['{', '[', '('] } },
        { text: '**`)`** matches the top `(`: pop. **`]`** matches `[`: pop. **`}`** matches `{`: pop. The stack is empty at the end: balanced.', state: { kind: 'stack', values: [] } },
        { text: '**`([)]`: push `(`, push `[`.** The top is `[`.', state: { kind: 'stack', values: ['(', '['] } },
        { text: '**`)`** arrives, but the top is `[`: the most recently opened bracket is still open, so `)` cannot close the `(` below it. Return `False`.', state: { kind: 'stack', values: ['(', '['] } },
        { text: '**Counters.** Round: +1, +1 … `(` → 1, `[` → square 1, `)` → round 0, `]` → square 0. No counter went negative and all end at 0, so counters say "balanced". They know **how many** of each type are open, not **which was opened last**, and nesting is about order.' },
      ],
      takeaway: 'When the newest open item must be closed first, use a stack. Counters suffice only when there is one kind of item and order cannot be violated.',
    },
    {
      title: 'Evaluating postfix, with subtraction and division', level: 'medium',
      problem: [
        { t: 'p', text: 'Evaluate `["15", "7", "1", "1", "+", "-", "/", "3", "*", "2", "1", "1", "+", "+", "-"]` with `eval_rpn`. Track the stack, and point out where operand order decides the answer.' },
      ],
      steps: [
        { text: '**Push 15, 7, 1, 1.** `+` pops 1 (right) and 1 (left), pushes 2.', state: { kind: 'stack', values: [15, 7, 2] } },
        { text: '**`-`** pops right = 2, left = 7, pushes $7 − 2 = 5$. Popping in the wrong order would give $2 − 7 = −5$.', state: { kind: 'stack', values: [15, 5] } },
        { text: '**`/`** pops right = 5, left = 15, pushes $15 / 5 = 3$. **Push 3; `*`** gives 9.', state: { kind: 'stack', values: [9] } },
        { text: '**Push 2, 1, 1. `+`** → 2. **`+`** pops 2 and 2, pushes 4.', state: { kind: 'stack', values: [9, 4] } },
        { text: '**`-`** pops right = 4, left = 9, pushes 5. One value remains: the answer is **5**. In infix this was `((15 / (7 − (1 + 1))) × 3) − (2 + (1 + 1))`. **Cost:** 15 tokens, each one push or two pops and a push: $O(n)$ time; the stack never held more than 4 values.', state: { kind: 'stack', values: [5] } },
      ],
      takeaway: 'In postfix, the top of the stack is the right operand. Name the pops `right` and `left`, and use truncating division when the problem asks for it.',
    },
    {
      title: 'Turning recursion into a loop with an explicit stack', level: 'hard',
      problem: [
        { t: 'p', text: 'Convert the recursive `nested_sum_rec` from listing 3 into a loop, trace it on `[1, [2, [3]], 4]`, and explain why the loop works on input nested 10,000 deep when the recursion does not.' },
      ],
      steps: [
        { text: '**What a frame needs.** A call `nested_sum_rec(item)` only needs `item`, and nothing happens after a child returns except adding to a total. So a stack entry can be just the item, and a single running `total` replaces all the returned values.' },
        { text: '**Start** with `stack = [[1, [2, [3]], 4]]`, `total = 0`. Pop the list; it is not a number, so push its elements `1, [2, [3]], 4`.', state: { kind: 'stack', values: [1, '[2, [3]]', 4] } },
        { text: '**Pop 4**: total 4. **Pop `[2, [3]]`**: push `2`, `[3]`.', state: { kind: 'stack', values: [1, 2, '[3]'] } },
        { text: '**Pop `[3]`**: push 3. **Pop 3**: total 7. **Pop 2**: total 9. **Pop 1**: total 10. The stack is empty: return 10.', state: { kind: 'stack', values: [] } },
        { text: '**Why it is correct.** Invariant: `total` plus the sum of all numbers inside the items on the stack equals the sum of the original input. Popping a number moves it from the stack into `total`; popping a list replaces it by its elements, which contain the same numbers. Initially `total = 0` and the stack holds the input; at the end the stack is empty, so `total` is the answer. ∎' },
        { text: '**Why depth no longer matters.** The recursion keeps one frame per open level on the interpreter\'s call stack, which CPython caps at about 1,000. The loop keeps its pending work in a Python list on the heap, limited only by memory. For `[[[…[7]…]]]` nested 10,000 deep, the stack never holds more than one item at a time. **Order:** this version adds numbers right to left (it pushes children left to right and pops the last); for an ordered result such as `flatten`, push `reversed(children)`.' },
      ],
      takeaway: 'Any recursion is a stack of pending work. When the depth can exceed about 1,000 in Python, keep that stack yourself: pop a task, do it, push its subtasks.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Popping or peeking an empty stack', blocks: [
      { t: 'p', text: '`stack.pop()` and `stack[-1]` raise `IndexError` on an empty list. In matching problems a closing bracket with nothing open is a normal input, not an exception: test `if not stack` (or `if stack and …`) first.' },
    ] },
    { kind: 'mistake', title: 'Forgetting the final emptiness check', blocks: [
      { t: 'p', text: 'A bracket checker that only verifies each closer returns `True` for `"(("`. After the loop, anything still on the stack is unmatched: return `not stack`.' },
    ] },
    { kind: 'mistake', title: 'Using the front of a list as the top', blocks: [
      { t: 'p', text: '`insert(0, x)` and `pop(0)` make every operation $O(n)$. The stack is still correct, so tests pass and only large inputs reveal it (9.1 s for $10⁵$ operations versus 0.21 s for $10⁶$ at the end).' },
    ] },
    { kind: 'mistake', title: 'Swapping operands in postfix evaluation', blocks: [
      { t: 'p', text: 'The first pop is the right operand. `a, b = stack.pop(), stack.pop()` followed by `a - b` computes right minus left. Name them `right` and `left`.' },
    ] },
    { kind: 'edge-case', title: 'Floor versus truncating division', blocks: [
      { t: 'p', text: '`-7 // 2` is −4 in Python; most problem statements (and C, Java, Go) expect −3. Use the sign-fixing `div_trunc` from listing 2. Also check for division by zero if the input can contain it.' },
    ] },
    { kind: 'misconception', title: '"Counters can replace a stack for brackets"', blocks: [
      { t: 'p', text: 'Only for one bracket type. With several types, counters accept `([)]`. The stack is needed because nesting is about the order of opening.' },
    ] },
    { kind: 'edge-case', title: 'Multi-digit and negative numbers in expressions', blocks: [
      { t: 'p', text: 'When scanning characters, build numbers digit by digit (`num = num * 10 + int(c)`) and only use them when a non-digit arrives, including at the very end of the string. A leading `-` can be a unary minus (`-(2 + 3)`), not a subtraction; the mastery challenge handles it.' },
    ] },
    { kind: 'interview-pitfall', title: 'Not recognising a stack problem', blocks: [
      { t: 'p', text: 'Signals: matching or nesting (brackets, tags, `k[…]`), "undo", "the most recent", "remove adjacent pairs", "simplify a path", evaluate an expression, or a recursion that might be too deep. When the newest unresolved item is the one the next input interacts with, reach for a stack.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'stack', note: 'Matching brackets, decoding nested structure, evaluating expressions, simulating undo and processing "the most recent unresolved item". This chapter\'s problems are all this pattern.' },
    { pattern: 'monotonic-stack', note: 'A stack kept in sorted order answers "next greater (or smaller) element" for every position in $O(n)$. The asteroid problem is a first taste; [Monotonic Stack](#monotonic-stack) develops it.' },
    { pattern: 'dfs', note: 'Depth-first search is recursion over a graph, or a loop over an explicit stack exactly like worked example 4 ([Depth-First Search](#dfs)).' },
    { pattern: 'tree-traversal', note: 'Iterative preorder, inorder and postorder traversals replace the call stack with an explicit one ([Tree Traversals](#tree-traversals)).' },
    { pattern: 'design', note: 'The min stack shows the design technique of storing a summary alongside each element, used again in max-stacks, queues built from two stacks and LRU caches ([Designing Data Structures](#data-structure-design)).' },
  ],

  // K — problems
  problems: [
    {
      id: 'stacks/reverse-with-stack', title: 'Reverse a string with a stack', level: 'beginner', patterns: ['stack'],
      statement: [{ t: 'p', text: 'Reverse the string `s` by pushing its characters onto a stack and popping them off. Do not use slicing or `reversed`.' }],
      examples: [
        { input: 's = "stack"', output: '"kcats"' },
        { input: 's = "a"', output: '"a"' },
        { input: 's = ""', output: '""' },
      ],
      constraints: ['$0 ≤ n ≤ 10⁵$'],
      hints: [
        'Push the characters in order. In what order do they come off?',
        'Pop until the stack is empty, collecting the characters.',
        'Collect into a list and `"".join` it, so the build is linear.',
      ],
      bruteForce: {
        idea: 'Prepend each character to the result string.',
        code: `def reverse_string(s):
    out = ""
    for c in s:
        out = c + out          # copies the whole string each time
    return out`,
        time: '$Θ(n²)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Push every character, then pop them all into a list and join.',
        code: `def reverse_string(s):
    stack = []
    for c in s:
        stack.append(c)
    out = []
    while stack:
        out.append(stack.pop())
    return "".join(out)`,
        time: '$O(n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'By LIFO, the characters come off in the reverse of the order they went on: the last character of `s` is popped first and the first is popped last, so `out` is `s` reversed. Each character is pushed and popped once and `join` copies each once: $O(n)$. The prepending version is correct too, but [Strings](#strings) showed why `c + out` is quadratic.' },
      ],
      tests: [
        { input: 'reverse_string("stack")', expected: "'kcats'" },
        { input: 'reverse_string("a")', expected: "'a'" },
        { input: 'reverse_string("")', expected: "''" },
        { input: 'reverse_string("ab cd")', expected: "'dc ba'" },
      ],
    },
    {
      id: 'stacks/backspace-compare', title: 'Backspace string compare', level: 'easy', patterns: ['stack', 'two-pointers'],
      statement: [{ t: 'p', text: 'Two strings are typed into empty text editors, where `#` means backspace (it deletes the previous character, if any). Return `True` if the two results are equal.' }],
      examples: [
        { input: 's = "ab#c", t = "ad#c"', output: 'True', explanation: 'Both become `"ac"`.' },
        { input: 's = "ab##", t = "c#d#"', output: 'True', explanation: 'Both become `""`.' },
        { input: 's = "a#c", t = "b"', output: 'False' },
      ],
      constraints: ['$1 ≤ n, m ≤ 200$', 'lowercase letters and `#`'],
      hints: [
        'Simulate typing. What does a backspace remove?',
        'The character a backspace removes is the most recently typed one still present. Which structure gives you that?',
        'Push letters; on `#`, pop if the stack is non-empty. Compare the two stacks.',
      ],
      bruteForce: {
        idea: 'Simulate with string slicing: remove the last character with out[:-1], copying the string each time.',
        code: `def backspace_compare(s, t):
    def typed(x):
        out = ""
        for c in x:
            out = out[:-1] if c == "#" else out + c
        return out
    return typed(s) == typed(t)`,
        time: '$O(n²)$ in general (each edit copies)', space: '$O(n)$',
      },
      optimized: {
        idea: 'A stack per string: push letters, pop on #, then compare.',
        code: `def backspace_compare(s, t):
    def typed(x):
        stack = []
        for c in x:
            if c != "#":
                stack.append(c)
            elif stack:
                stack.pop()             # backspace on an empty editor does nothing
        return stack
    return typed(s) == typed(t)`,
        time: '$O(n + m)$', space: '$O(n + m)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Invariant:** after processing a prefix, the stack holds exactly the editor\'s text for that prefix. A letter is appended at the end of the text (push). A backspace deletes the last character of the text, which is the top of the stack (pop), and does nothing if the text is empty. So the final stacks are the final texts, and comparing them answers the question. $O(1)$ amortized per character.' },
        { t: 'p', text: '**Follow-up, $O(1)$ space:** scan both strings from the **end** with two pointers, counting pending backspaces and skipping that many letters, then compare the next surviving characters. A backspace only ever affects characters before it, which is why reading backwards works.' },
      ],
      tests: [
        { input: 'backspace_compare("ab#c", "ad#c")', expected: 'True' },
        { input: 'backspace_compare("ab##", "c#d#")', expected: 'True' },
        { input: 'backspace_compare("a#c", "b")', expected: 'False' },
        { input: 'backspace_compare("###a", "a")', expected: 'True' },
      ],
    },
    {
      id: 'stacks/min-stack', title: 'Min stack', level: 'medium', patterns: ['stack', 'design'],
      statement: [{ t: 'p', text: 'Design a stack class `MinStack` with `push(x)`, `pop()`, `top()` and `get_min()`, where `get_min` returns the smallest value currently on the stack. **Every operation must be $O(1)$.** `pop`, `top` and `get_min` are only called on a non-empty stack.' }],
      examples: [
        { input: 'push(-2), push(0), push(-3), get_min(), pop(), top(), get_min()', output: '-3, 0, -2' },
        { input: 'push(5), push(5), pop(), get_min()', output: '5', explanation: 'Duplicates of the minimum must be handled.' },
        { input: 'push(1), get_min()', output: '1' },
      ],
      constraints: ['up to $3 × 10⁴$ operations', 'values fit in a 32-bit signed integer'],
      hints: [
        'Keeping one variable `current_min` works for pushes. What goes wrong on a pop of the minimum?',
        'After popping, you need the minimum of what remains below. That depends only on the elements below, which do not change while they are below.',
        'Store, with each element, the minimum of the stack **up to and including** that element: `(x, min(x, previous_min))`.',
      ],
      bruteForce: {
        idea: 'A plain list; get_min scans it.',
        code: `class MinStack:
    def __init__(self):
        self.items = []

    def push(self, x):
        self.items.append(x)

    def pop(self):
        self.items.pop()

    def top(self):
        return self.items[-1]

    def get_min(self):
        return min(self.items)      # O(n)`,
        time: '$O(1)$ push/pop/top, $O(n)$ get_min', space: '$O(n)$',
      },
      optimized: {
        idea: 'Each entry stores (value, minimum of the stack up to here).',
        code: `class MinStack:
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
        return self.items[-1][1]`,
        time: '$O(1)$ for every operation', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Invariant:** the entry at position $i$ stores `items[i][1] = min(items[0][0], …, items[i][0])`. A push computes it from the entry below in $O(1)$: the minimum of a set plus one new value is the smaller of the old minimum and the new value. A pop removes the top entry and does not touch the ones below, whose stored minima describe exactly the elements still present (the elements below an entry never change while it exists). So `get_min` reads the answer from the top in $O(1)$. ∎' },
        { t: 'p', text: '**Why one variable fails:** after `push(1)`, `push(0)`, the minimum is 0; popping 0 requires knowing the minimum of the rest (1), which a single variable has already forgotten. The per-entry summary is the stack\'s memory of every earlier minimum. A variant stores minima in a second stack only when a new minimum (or a tie) is pushed, saving space when the minimum rarely changes.' },
      ],
      tests: [
        { input: '(lambda t: (t[3], t[5], t[6]))((lambda m: (m.push(-2), m.push(0), m.push(-3), m.get_min(), m.pop(), m.top(), m.get_min()))(MinStack()))', expected: '(-3, 0, -2)' },
        { input: '(lambda m: (m.push(5), m.push(5), m.pop(), m.get_min()))(MinStack())[-1]', expected: '5' },
        { input: '(lambda m: (m.push(1), m.get_min()))(MinStack())[-1]', expected: '1' },
        { input: '(lambda m: (m.push(3), m.push(1), m.push(2), m.pop(), m.pop(), m.get_min()))(MinStack())[-1]', expected: '3' },
      ],
    },
    {
      id: 'stacks/decode-string', title: 'Decode a nested repetition string', level: 'hard', patterns: ['stack'],
      statement: [{ t: 'p', text: 'An encoded string uses the rule `k[text]`, meaning `text` repeated `k` times, and the rule can nest. Decode it. `k` is a positive integer (possibly several digits); the input is always valid, and letters outside brackets are copied as they are.' }],
      examples: [
        { input: 's = "3[a]2[bc]"', output: '"aaabcbc"' },
        { input: 's = "3[a2[c]]"', output: '"accaccacc"' },
        { input: 's = "2[abc]3[cd]ef"', output: '"abcabccdcdcdef"' },
      ],
      constraints: ['$1 ≤ n ≤ 30$', 'the output has at most $10⁵$ characters', '$1 ≤ k ≤ 300$'],
      hints: [
        'A `]` closes the most recent `[` that is still open. That is the bracket-matching shape.',
        'When you meet `[`, the text built so far and the number before the bracket must be saved, and you start building the inside from scratch.',
        'At `]`, pop the saved text and `k`; the new current text is `saved + inside × k`. Build texts as lists of parts.',
      ],
      bruteForce: {
        idea: 'Repeatedly find the innermost k[...] (the first "]" and the "[" before it), expand it in the string, and repeat until no brackets remain.',
        code: `def decode_string(s):
    while "[" in s:
        close = s.index("]")
        open_ = s.rindex("[", 0, close)
        start = open_
        while start > 0 and s[start - 1].isdigit():
            start -= 1
        k = int(s[start:open_])
        s = s[:start] + s[open_ + 1:close] * k + s[close + 1:]
    return s`,
        time: '$O(B × L)$ for $B$ bracket pairs and output length $L$ (each expansion rebuilds the string)', space: '$O(L)$',
      },
      optimized: {
        idea: 'One pass with a stack of (text before the bracket, repeat count).',
        code: `def decode_string(s):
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
    return "".join(parts)`,
        time: '$O(n + L)$ for output length $L$, plus the cost of re-joining nested parts (at most $O(L × depth)$)', space: '$O(L)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Invariant:** `parts` is the decoded text of the innermost open bracket, from its `[` up to the current position; each stack entry holds the decoded text that came before one of the open brackets (at its own level) and that bracket\'s count. At `[` the current level is saved and a new one begins. At `]` the inner text is complete: repeating it `times` times and appending it to the saved text gives the decoded text of the enclosing level up to this point, which becomes current again. Letters extend the current level. At the end every bracket is closed, so `parts` is the whole decoded string. ∎' },
        { t: 'p', text: '**Cost.** Each input character is processed once. Each closing bracket joins its inner text once and repeats it; a character nested $d$ deep is copied once per enclosing level, so the total copying is at most $L × d$. The brute force rescans and rebuilds the entire string for every bracket pair.' },
      ],
      tests: [
        { input: 'decode_string("3[a]2[bc]")', expected: "'aaabcbc'" },
        { input: 'decode_string("3[a2[c]]")', expected: "'accaccacc'" },
        { input: 'decode_string("2[abc]3[cd]ef")', expected: "'abcabccdcdcdef'" },
        { input: 'decode_string("10[a]")', expected: "'aaaaaaaaaa'" },
        { input: 'decode_string("abc")', expected: "'abc'" },
      ],
    },
    {
      id: 'stacks/asteroid-collision', title: 'Asteroid collision', level: 'interview', patterns: ['stack', 'monotonic-stack'],
      statement: [{ t: 'p', text: 'Asteroids move along a line at the same speed. Each value\'s absolute size is its mass, and its sign is its direction: positive moves right, negative moves left. When a right-mover meets a left-mover, the smaller one explodes; equal sizes both explode. Asteroids moving the same way never meet. Return the asteroids left after all collisions, in order.' }],
      examples: [
        { input: 'asteroids = [5, 10, -5]', output: '[5, 10]', explanation: '10 and −5 collide; −5 explodes.' },
        { input: 'asteroids = [8, -8]', output: '[]' },
        { input: 'asteroids = [10, 2, -5]', output: '[10]', explanation: '−5 destroys 2, then 10 destroys −5.' },
        { input: 'asteroids = [-2, -1, 1, 2]', output: '[-2, -1, 1, 2]', explanation: 'Left-movers on the left and right-movers on the right move apart.' },
      ],
      constraints: ['$2 ≤ n ≤ 10⁴$', '$−1000 ≤$ value $≤ 1000$, never 0'],
      hints: [
        'Only a right-mover followed (somewhere to its right) by a left-mover can collide. Which right-mover does a new left-mover hit first?',
        'It hits the **nearest surviving** right-mover to its left, the most recent one. Keep the survivors on a stack.',
        'For a new left-mover: while the top is a smaller right-mover, pop it; if the top is an equal right-mover, pop it and the new one dies; if it is larger, the new one dies; otherwise push it.',
      ],
      bruteForce: {
        idea: 'Repeatedly scan for an adjacent pair (right-mover, left-mover), resolve that collision, and start over until no such pair exists.',
        code: `def asteroid_collision(asteroids):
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
    return a`,
        time: '$O(n²)$ (up to $n$ collisions, each found by a rescan and resolved by a shift)', space: '$O(n)$',
      },
      optimized: {
        idea: 'A stack of survivors; a new left-mover fights the right-movers on top until it dies or none are left.',
        code: `def asteroid_collision(asteroids):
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
    return stack`,
        time: '$O(n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Invariant:** after processing a prefix, the stack is exactly the set of survivors of that prefix, in order, and it contains no colliding pair, so it has the form (left-movers…, right-movers…). A new right-mover cannot hit anything to its left (they are moving away or in the same direction), so it is pushed. A new left-mover meets the right-movers on the stack from nearest to farthest, which is top to bottom, and the loop resolves exactly those collisions in that order, stopping when it dies or reaches a left-mover or the bottom (then it survives and is pushed). Asteroids to the right have not arrived yet, so future inputs cannot change this order of events. ∎' },
        { t: 'p', text: '**Cost.** Every asteroid is pushed at most once and popped at most once, so the total work of the `while` loop over the whole run is $O(n)$, even though one left-mover may pop many: an amortized argument ([Amortized Analysis](#amortized-analysis)). The stack\'s right-movers part is in no particular order, but each pop is "the top is smaller than the newcomer", the step at the heart of [Monotonic Stack](#monotonic-stack) problems.' },
      ],
      tests: [
        { input: 'asteroid_collision([5, 10, -5])', expected: '[5, 10]' },
        { input: 'asteroid_collision([8, -8])', expected: '[]' },
        { input: 'asteroid_collision([10, 2, -5])', expected: '[10]' },
        { input: 'asteroid_collision([-2, -1, 1, 2])', expected: '[-2, -1, 1, 2]' },
        { input: 'asteroid_collision([1, -2, -2, -2])', expected: '[-2, -2, -2]' },
        { input: 'asteroid_collision([3, 5, -6, 2, -1, 4])', expected: '[-6, 2, 4]' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'mcq', id: 'kc-list-end', prompt: [{ t: 'p', text: 'You implement a stack with a Python list. Which end should be the top, and why?' }], options: [
        { text: 'The end: `append` and `pop()` there are amortized $O(1)$ and shift nothing.', correct: true, why: 'Operations at the end touch one slot; resizes average out to $O(1)$ per push.' },
        { text: 'The front: the top should be index 0.', correct: false, why: '`insert(0, x)` and `pop(0)` shift every element: $O(n)$ per operation.' },
        { text: 'Either: both ends are $O(1)$ for lists.', correct: false, why: 'Only the end is. `deque` is $O(1)$ at both ends; `list` is not.' },
        { text: 'The middle, to balance the work.', correct: false, why: 'A stack only ever needs one end; the middle is the most expensive place to insert.' },
      ] },
      { type: 'short', id: 'kc-rpn', prompt: [{ t: 'p', text: 'What is the value of the postfix expression `6 2 / 3 -`?' }], accept: ['0'],
        why: '`6 2 /` gives 3 (right operand 2, left 6); then `3 3 -` gives 0.' },
      { type: 'truefalse', id: 'kc-counters', prompt: [{ t: 'p', text: 'Three counters, one per bracket type, are enough to check whether a string of `()[]{}` is balanced.' }], answer: false,
        why: 'Counters accept `([)]`: each type opens and closes once without going negative, but the nesting is wrong. A stack records the order of opening.' },
    ],
    mcqs: [
      { type: 'trace', id: 'trace-stack-ops', prompt: [{ t: 'p', text: 'What does this print?' }], code: `s = []
for x in [1, 2, 3, 4]:
    s.append(x)
    if x % 2 == 0:
        s.pop()
s.append(5)
print(s)`, answer: '[1, 3, 5]',
        why: 'Push 1; push 2 and pop it; push 3; push 4 and pop it; push 5. The stack is `[1, 3, 5]`.' },
      { type: 'mcq', id: 'mcq-impossible-order', prompt: [{ t: 'p', text: 'The values 1, 2, 3 are pushed in that order, with pops allowed at any time in between. Which pop order is **impossible**?' }], options: [
        { text: '3, 1, 2', correct: true, why: 'Popping 3 first means 1 and 2 were both pushed and are still on the stack, with 2 above 1. So 2 must come off before 1.' },
        { text: '1, 2, 3', correct: false, why: 'Push 1, pop; push 2, pop; push 3, pop.' },
        { text: '3, 2, 1', correct: false, why: 'Push all three, then pop three times.' },
        { text: '2, 3, 1', correct: false, why: 'Push 1, push 2, pop 2; push 3, pop 3; pop 1.' },
      ] },
      { type: 'complexity', id: 'cx-amortized-pops', prompt: [{ t: 'p', text: 'In the asteroid solution, one incoming asteroid can pop many others in its `while` loop. What is the total time for $n$ asteroids?' }], options: [
        { text: '$O(n)$: each asteroid is pushed at most once and popped at most once.', correct: true, why: 'The total number of pops over the whole run is at most the total number of pushes, $n$. A single step can be expensive, but the sum is linear.' },
        { text: '$O(n²)$: each asteroid can pop up to $n$ others.', correct: false, why: 'That bounds one step, but an asteroid that has been popped can never be popped again, so the steps cannot all be expensive.' },
        { text: '$O(n log n)$', correct: false, why: 'There is no sorting or halving.' },
        { text: '$O(1)$ per asteroid, worst case', correct: false, why: 'A single asteroid can pop many; it is $O(1)$ amortized, not worst case.' },
      ] },
      { type: 'trace', id: 'trace-floor-div', prompt: [{ t: 'p', text: 'What does this print?' }], code: `def div_trunc(a, b):
    q = abs(a) // abs(b)
    return q if (a >= 0) == (b >= 0) else -q

print(-7 // 2, div_trunc(-7, 2), div_trunc(7, -2), div_trunc(-8, -2))`, answer: '-4 -3 -3 4',
        why: '`//` floors: −3.5 → −4. `div_trunc` divides 7 by 2 to get 3, then negates for mixed signs: −3, −3. Two negatives give a positive: 4.' },
      { type: 'mcq', id: 'mcq-recursion-limit', prompt: [{ t: 'p', text: 'A recursive function works on small inputs but raises `RecursionError` on a list nested 5,000 deep. What is the most robust fix?' }], options: [
        { text: 'Rewrite it as a loop with an explicit stack of pending work.', correct: true, why: 'The pending work then lives in a heap-allocated list, limited only by memory.' },
        { text: '`sys.setrecursionlimit(10**9)`', correct: false, why: 'The limit protects the interpreter\'s own stack; set far too high, the process can crash instead of raising an error.' },
        { text: 'Use `@lru_cache`.', correct: false, why: 'Memoization avoids repeated work; it does not reduce the depth of a chain of distinct calls.' },
        { text: 'Catch `RecursionError` and retry.', correct: false, why: 'The retry hits the same limit.' },
      ] },
      { type: 'mcq', id: 'mcq-min-stack', prompt: [{ t: 'p', text: 'Why does a min stack store a minimum with **every** entry rather than one `current_min` variable?' }], options: [
        { text: 'After popping the minimum, the minimum of the remaining elements must be known in $O(1)$; each entry remembers the minimum below it.', correct: true, why: 'The elements below an entry never change while it is on the stack, so the stored minimum stays valid.' },
        { text: 'One variable cannot hold negative numbers.', correct: false, why: 'Variables hold any integer; the problem is forgetting earlier minima.' },
        { text: 'Pushing would otherwise be $O(n)$.', correct: false, why: 'Pushing with one variable is $O(1)$; it is popping the minimum that breaks.' },
        { text: 'To make `top()` $O(1)$.', correct: false, why: '`top()` is $O(1)$ on any list-backed stack.' },
      ] },
      { type: 'complexity', id: 'cx-shunting', prompt: [{ t: 'p', text: '[Advanced] What is the time of the shunting-yard conversion for $n$ tokens?' }], options: [
        { text: '$O(n)$', correct: true, why: 'Each operator or parenthesis is pushed once and popped at most once; numbers go straight to the output.' },
        { text: '$O(n²)$, because of the inner `while` loop', correct: false, why: 'The inner loop pops; over the whole run it cannot pop more than was pushed.' },
        { text: '$O(n log n)$', correct: false, why: 'Precedence comparisons are $O(1)$; nothing is sorted.' },
        { text: '$O(n × p)$ for $p$ precedence levels', correct: false, why: 'The number of levels does not multiply the work; each token is moved a constant number of times.' },
      ] },
      { type: 'mcq', id: 'mcq-when-stack', prompt: [{ t: 'p', text: 'Which task is **not** naturally a stack problem?' }], options: [
        { text: 'Serving customers in the order they arrived.', correct: true, why: 'That is first in, first out: a queue ([Queues and Deques](#queues-and-deques)).' },
        { text: 'Checking that HTML tags are properly nested.', correct: false, why: 'A closing tag must match the most recently opened tag: a stack.' },
        { text: 'Undoing the last edit in an editor.', correct: false, why: 'Undo reverses the most recent action first: a stack.' },
        { text: 'Evaluating `5 1 2 + 4 * + 3 -`.', correct: false, why: 'Postfix evaluation is the textbook stack algorithm.' },
      ] },
    ],
    conceptual: [
      { id: 'con-adt', question: 'What is the difference between the stack abstract data type and a stack implementation? Give two implementations, their costs, and a situation in which you would choose each.',
        modelAnswer: [{ t: 'p', text: 'The ADT is the contract: push, pop, peek and is-empty with last-in, first-out behaviour, and nothing about storage. An implementation is a concrete way to meet it. (1) A dynamic array (Python list) with the top at the end: push is $O(1)$ amortized but $O(n)$ on a resize; pop and peek are $O(1)$; memory is compact and access is cache-friendly. It is the default in Python and the fastest in practice. (2) A singly linked list with the top at the head: every operation is $O(1)$ in the worst case because nothing is ever copied, at the cost of a node object per element. Choose it when a resize pause is unacceptable (real-time code, in a language like C) or when you are already working with nodes. Code written against the ADT works with either, and its correctness depends only on LIFO.' }],
        rubric: ['Defines the ADT as operations plus LIFO behaviour, independent of storage.', 'Gives list-based costs including amortized push.', 'Gives linked-list costs with worst-case $O(1)$.', 'Gives a sensible reason to choose each.'] },
      { id: 'con-call-stack', question: 'Explain how the call stack makes recursion work, why deep recursion fails in Python, and how an explicit stack removes the problem. What has to be stored in each explicit stack entry?',
        modelAnswer: [{ t: 'p', text: 'Each function call pushes a frame with the call\'s local variables and the place to resume in the caller; returning pops it. Because the most recent call always finishes first, a stack is exactly the right structure, and recursion is just many frames of the same function. CPython caps the depth at about 1,000 frames by default, so input that nests more deeply raises `RecursionError`, and raising the limit too far risks crashing the interpreter. An explicit stack moves the pending work into an ordinary list on the heap: loop while the stack is non-empty, pop a task, do it, and push its subtasks. Each entry must store whatever the original call needed: its arguments, and, if work happens after a child returns, enough state to resume (for example a "visited" flag). For sums or traversals where nothing happens after the children, the arguments alone suffice.' }],
        rubric: ['Describes frames being pushed on call and popped on return.', 'States the recursion limit and its consequence.', 'Describes the pop-process-push loop.', 'Says what an entry must store, including state for post-child work.'] },
    ],
    codingExercises: [
      { id: 'ex-remove-adjacent',
        prompt: [{ t: 'p', text: 'Write `remove_adjacent(s)`: repeatedly remove pairs of adjacent equal letters until none remain, and return the result. `"abbaca"` → remove `bb` → `"aaca"` → remove `aa` → `"ca"`. Use one pass.' }],
        starterCode: `def remove_adjacent(s):
    pass`,
        solution: `def remove_adjacent(s):
    stack = []
    for c in s:
        if stack and stack[-1] == c:
            stack.pop()             # c cancels the letter before it
        else:
            stack.append(c)
    return "".join(stack)`,
        tests: [
          { input: 'remove_adjacent("abbaca")', expected: "'ca'" },
          { input: 'remove_adjacent("azxxzy")', expected: "'ay'" },
          { input: 'remove_adjacent("aa")', expected: "''" },
          { input: 'remove_adjacent("abc")', expected: "'abc'" },
        ] },
      { id: 'ex-simplify-path',
        prompt: [{ t: 'p', text: 'Write `simplify_path(path)` for an absolute Unix path. `.` means the current directory, `..` the parent (staying at `/` if already there), and repeated slashes are one slash. Return the canonical path: it starts with `/`, has single slashes, no trailing slash, and no `.` or `..`. `"/a/./b/../../c/"` → `"/c"`.' }],
        starterCode: `def simplify_path(path):
    pass`,
        solution: `def simplify_path(path):
    stack = []
    for part in path.split("/"):
        if part == "..":
            if stack:
                stack.pop()         # go up, unless already at the root
        elif part and part != ".":
            stack.append(part)      # a real directory name
    return "/" + "/".join(stack)`,
        tests: [
          { input: 'simplify_path("/a/./b/../../c/")', expected: "'/c'" },
          { input: 'simplify_path("/../")', expected: "'/'" },
          { input: 'simplify_path("/home//foo/")', expected: "'/home/foo'" },
          { input: 'simplify_path("/a/../../b/../c//.//")', expected: "'/c'" },
          { input: 'simplify_path("/...")', expected: "'/...'" },
        ] },
    ],
    masteryChallenge: {
      id: 'stacks/basic-calculator', title: 'Basic calculator with parentheses', level: 'interview', patterns: ['stack'],
      statement: [
        { t: 'p', text: 'Evaluate a string expression containing non-negative integers, `+`, `-`, parentheses and spaces. `-` may also be **unary**: `"-(2 + 3)"` and `"1 - (-2)"` are valid. Do not use `eval`. The expression is always valid: a unary minus appears only at the start or right after a `(`, so two operators never stand next to each other. Every intermediate result fits in a 32-bit integer.' },
        { t: 'p', text: 'Solve it in one left-to-right pass in $O(n)$ time. Explain what the stack stores and prove that the value restored at each `)` is correct.' },
      ],
      examples: [
        { input: 's = "1 + 1"', output: '2' },
        { input: 's = " 2-1 + 2 "', output: '3' },
        { input: 's = "(1+(4+5+2)-3)+(6+8)"', output: '23' },
        { input: 's = "-(2 + 3)"', output: '-5' },
      ],
      constraints: ['$1 ≤ n ≤ 3 × 10⁵$', 'digits, `+`, `-`, `(`, `)` and spaces'],
      hints: [
        'Without parentheses: keep a running `result`, the current `sign` (+1 or −1) and the number being read. When an operator arrives, add `sign × number` to `result`.',
        'A parenthesised group is a sub-expression whose value is added to the outer result with the sign written before the `(`. What must you remember while evaluating the inside?',
        'At `(`, push the outer `result` and `sign`, and start a fresh `result = 0`, `sign = +1`. At `)`, finish the inner result, pop, and combine: `outer_result + outer_sign × inner_result`.',
        'Unary minus needs no special case: at the start, or right after `(`, the pending number is 0, so `-` simply sets the sign.',
      ],
      bruteForce: {
        idea: 'Repeatedly evaluate the innermost parenthesised group (the first ")" and the "(" before it) as a flat expression and substitute its value into the string.',
        code: `def calculate(s):
    s = s.replace(" ", "")

    def flat(e):
        """Evaluate digits with + and - only; '--' and '+-' may appear."""
        total, num, sign, in_num = 0, 0, 1, False
        for c in e:
            if c.isdigit():
                num = num * 10 + int(c)
                in_num = True
            else:
                if in_num:
                    total += sign * num
                    num, sign, in_num = 0, 1, False
                if c == "-":
                    sign = -sign
        return total + sign * num if in_num else total

    while "(" in s:
        close = s.index(")")
        open_ = s.rindex("(", 0, close)
        s = s[:open_] + str(flat(s[open_ + 1:close])) + s[close + 1:]
    return flat(s)`,
        time: '$O(n²)$ (each substitution rebuilds the string)', space: '$O(n)$',
      },
      optimized: {
        idea: 'One pass with result, sign and number; a stack saves (result, sign) at each "(" and restores them at the matching ")".',
        code: `def calculate(s):
    stack = []                  # (result before "(", sign in front of "(")
    result, sign, num = 0, 1, 0
    for c in s:
        if c.isdigit():
            num = num * 10 + int(c)
        elif c in "+-":
            result += sign * num        # finish the previous number
            num = 0
            sign = 1 if c == "+" else -1
        elif c == "(":
            stack.append((result, sign))
            result, sign = 0, 1         # evaluate the group from scratch
        elif c == ")":
            result += sign * num        # finish the group
            num = 0
            outer, outer_sign = stack.pop()
            result = outer + outer_sign * result
        # spaces are skipped
    return result + sign * num`,
        time: '$O(n)$', space: '$O(n)$ (the stack is as deep as the nesting)',
      },
      whyItWorks: [
        { t: 'p', text: '**State.** Within one level of parentheses, the expression is a sum of signed terms. Invariant: after reading a prefix of the current level, `result` is the sum of the completed terms of that level, `sign` is the sign of the term being read, and `num` is its digits so far. A `+` or `-` completes the current term (`result += sign × num`) and sets the next sign. A term that is a parenthesised group has its value computed separately and folded in at `)`; afterwards `num` is 0, so the next operator adds nothing extra.' },
        { t: 'p', text: '**The stack, by induction on nesting depth.** At `(` the outer level\'s `result` and the sign written before the group are pushed, and evaluation restarts with `result = 0`, `sign = +1`. Assume (inductive hypothesis) that when the matching `)` is reached, `result + sign × num` is the value $v$ of the group; this holds for a group with no inner parentheses by the invariant above, and for deeper groups because each inner group is folded in correctly first. Groups close in the reverse order they open, so the top of the stack is exactly this group\'s saved outer state (the same LIFO argument as the bracket checker). The outer level\'s sum continues as `outer + outer_sign × v`, which is the assignment made. ∎' },
        { t: 'p', text: '**Unary minus.** At the start or right after `(`, `num` is 0, so `-` adds $0$ and sets `sign = −1`: `"-(2 + 3)"` pushes $(0, −1)$, the group gives 5, and $0 + (−1) × 5 = −5$. **Cost:** one pass, $O(1)$ per character, and each `(` is pushed and popped once: $O(n)$ time, stack depth equal to the nesting depth.' },
      ],
      tests: [
        { input: 'calculate("1 + 1")', expected: '2' },
        { input: 'calculate(" 2-1 + 2 ")', expected: '3' },
        { input: 'calculate("(1+(4+5+2)-3)+(6+8)")', expected: '23' },
        { input: 'calculate("-(2 + 3)")', expected: '-5' },
        { input: 'calculate("1 - (-2)")', expected: '3' },
        { input: 'calculate("2-(5-6)")', expected: '3' },
        { input: 'calculate("- (3 + (4 + 5))")', expected: '-12' },
        { input: 'calculate("42")', expected: '42' },
      ],
    },
  },

  // M — summary sheet
  summary: {
    keyIdeas: [
      'A **stack** is an ADT with push, pop, peek and is-empty, all at one end (the top): **last in, first out**. Pop returns the most recent value still present.',
      '**Python:** a `list` with the top at the **end** (`append`, `pop()`, `[-1]`): amortized $O(1)$. A linked list with the top at the head gives worst-case $O(1)$. Never use the front of a list ($O(n)$).',
      'Check emptiness before `pop()` or `[-1]`; in matching problems an empty stack is a normal case, and a non-empty stack at the end means something was left open.',
      '**The call stack** runs recursion: one frame per active call. CPython stops at about 1,000 frames; replace deep recursion with an explicit stack (pop a task, do it, push subtasks; push children reversed to keep left-to-right order).',
      '**Matching:** push openers, pop on a matching closer, fail on a mismatch or an empty stack, succeed if empty at the end. Counters fail for several types (`([)]`).',
      '**Postfix:** push numbers; an operator pops **right** then **left** and pushes the result. Python `//` floors; truncate towards zero explicitly when asked.',
      '**Nested context** (decode `k[…]`, calculators with parentheses): at the opener push the outer state and start fresh; at the closer pop it and combine.',
      '**Summaries per entry** (min stack) give $O(1)$ queries about everything below. Pushing and popping each element at most once makes stack loops amortized $O(n)$ even when one step pops many.',
      'Shunting-yard converts infix to postfix with one operator stack in $O(n)$. [Advanced]',
    ],
    complexity: [
      { operation: 'push / pop / peek (list)', worst: '$O(1)$ amortized', why: 'End of a dynamic array.' },
      { operation: 'push / pop / peek (linked)', worst: '$O(1)$', why: 'Head of a linked list.' },
      { operation: 'Brackets, postfix, decode, calculator', worst: '$O(n)$', space: '$O(n)$', why: 'Each item pushed and popped at most once.' },
      { operation: 'Min stack', worst: '$O(1)$ per operation', space: '$O(n)$', why: 'Minimum stored with each entry.' },
    ],
    templates: [
      { id: 'tpl-matching', title: 'Matching with a stack', code: `PAIRS = {")": "(", "]": "[", "}": "{"}
stack = []
for c in s:
    if c in "([{":
        stack.append(c)
    elif c in PAIRS:
        if not stack or stack[-1] != PAIRS[c]:
            return False
        stack.pop()
return not stack` },
      { id: 'tpl-explicit', title: 'Recursion as an explicit stack', code: `stack = [start]
while stack:
    task = stack.pop()
    process(task)
    stack.extend(reversed(subtasks(task)))   # reversed keeps left-to-right order` },
      { id: 'tpl-nested', title: 'Save and restore context at brackets', code: `stack = []
state = fresh()
for c in s:
    if c == "(":
        stack.append(state)
        state = fresh()
    elif c == ")":
        outer = stack.pop()
        state = combine(outer, state)
    else:
        state = step(state, c)` },
      { id: 'tpl-rpn', title: 'Postfix evaluation', code: `for t in tokens:
    if t in OPS:
        right = stack.pop()
        left = stack.pop()
        stack.append(apply(t, left, right))
    else:
        stack.append(int(t))
return stack.pop()` },
    ],
  },

  flashcards: [
    { id: 'fc-lifo', front: 'What does LIFO mean for a stack?', back: 'Last in, first out: pop returns the most recently pushed value still present.' },
    { id: 'fc-ops', front: 'The four stack operations?', back: 'push, pop, peek (top) and is-empty. All $O(1)$.' },
    { id: 'fc-python', front: 'Stack in Python?', back: 'A list: `append`, `pop()`, `stack[-1]`, `if stack:`. Amortized $O(1)$ at the end.' },
    { id: 'fc-wrong-end', front: 'Cost of `insert(0, x)` / `pop(0)` as stack operations?', back: '$O(n)$ each: every element shifts.' },
    { id: 'fc-linked', front: 'Advantage of a linked-list stack?', back: 'Worst-case $O(1)$ push and pop (no resize copies); slower in Python in practice.' },
    { id: 'fc-call-stack', front: 'What does the call stack hold, and what is Python\'s default limit?', back: 'One frame per active call (locals, return point); about 1,000 frames.' },
    { id: 'fc-explicit', front: 'Recipe for replacing recursion with a stack?', back: 'Push the first task; loop: pop, process, push subtasks (reversed for left-to-right order).' },
    { id: 'fc-brackets', front: 'Three rules of the bracket checker?', back: 'Push openers; a closer needs a non-empty stack with the matching top, then pop; the stack must end empty.' },
    { id: 'fc-counters', front: 'Why do counters fail for `([)]`?', back: 'They track how many of each type are open, not the order of opening.' },
    { id: 'fc-rpn', front: 'Postfix: which pop is the right operand?', back: 'The first pop. `8 3 -` → right 3, left 8, result 5.' },
    { id: 'fc-floordiv', front: '`-7 // 2` in Python, and division towards zero?', back: '−4 (floor). Truncate: `abs(a) // abs(b)`, negated if the signs differ: −3.' },
    { id: 'fc-min-stack', front: '$O(1)$ get_min on a stack?', back: 'Store `(value, min so far)` with each entry; the top holds the current minimum.' },
    { id: 'fc-amortized-pops', front: 'Why is a loop that pops many items per step still $O(n)$ total?', back: 'Each item is pushed once and popped at most once, so total pops ≤ $n$.' },
  ],
};
