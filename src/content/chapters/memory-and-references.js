// Chapter 3 · Memory, References and Mutability in Python. Data only (schema v1): no functions, no markup.
export default {
  schemaVersion: 1,
  id: 'memory-and-references',

  // A — objectives
  objectives: [
    'Explain the Python model exactly: **names** refer to **objects**, and assignment binds a name without copying anything.',
    'Tell **identity** (`is`, `id`) from **equality** (`==`), and know when each is the right test.',
    'Classify the built-in types as **mutable** or **immutable**, and tell *rebinding* a name from *mutating* an object.',
    'Predict the effects of **aliasing**, including the `[[0] * m] * n` grid trap and mutable default arguments.',
    'Explain how arguments are passed (**by object reference**) and use that to predict what a function can change for its caller.',
    'Choose between no copy, a **shallow** copy and a **deep** copy, and state what each costs.',
    'Explain why `dict` keys and `set` members must be **hashable**, and how that ties to immutability.',
    'Describe how CPython frees memory: reference counting plus a cycle collector. [Advanced]',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'how-programs-run': 'Memory as numbered bytes, and a **reference** (pointer) as a stored address. This chapter shows that every Python variable is one.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'Two flatmates share one fridge. One of them calls it "the fridge"; the other calls it "the big white thing". If either of them puts milk in it, the milk is there for both, because there is only one fridge with two names.' },
    { t: 'p', text: 'Python variables work exactly like those names. A variable does not *contain* a list; it **refers to** a list object that lives somewhere in memory. Write `b = a` and you have not made a second list; you have given the same list a second name. Change the list through one name and the other name sees the change.' },
    { t: 'code', code: `a = [1, 2, 3]
b = a
b.append(4)
print(a)`, caption: 'Most people new to Python expect `[1, 2, 3]`.' },
    { t: 'predict', prompt: 'What does this print?', accept: ['[1, 2, 3, 4]', '[1,2,3,4]'], placeholder: 'Output', explain: '`[1, 2, 3, 4]`. `a` and `b` are two names for one list object, so appending through `b` changes the only list there is.' },
    { t: 'p', text: 'This one idea explains a whole family of bugs: grids where changing one cell changes a whole column, functions that "secretly" change their arguments, default values that remember previous calls, and backtracking code that returns a list of identical empty lists. It is also the foundation for linked lists, trees and graphs, which are nothing but objects referring to other objects.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'names-objects', title: 'Names, objects and assignment', label: 'essential',
      blocks: [
        { t: 'p', text: 'Everything a Python program works with is an **object**: an integer, a string, a list, a function. Each object lives at some place in memory and has three things: an **identity** (where it is; it never changes while the object exists), a **type** (what it is), and a **value** (what it holds).' },
        { t: 'p', text: 'A **name** (a variable) is a label attached to an object. Internally it is a reference: the stored address of the object, as in [Chapter 2](#how-programs-run). The statement `x = expression` does two things:' },
        { t: 'list', ordered: true, items: [
          'Evaluate the right side to get an object (perhaps a new one, perhaps an existing one).',
          'Make the name `x` refer to that object. Whatever `x` referred to before is not touched.',
        ] },
        { t: 'p', text: 'Assignment **never copies an object**. `b = a` copies one reference, which is why it is $O(1)$ even if `a` is a list of a million elements. The same holds for every other way a name gets bound: a function parameter, a `for` loop variable, an element stored in a list, a key or value in a dict.' },
        { t: 'callout', tone: 'note', title: 'Containers hold references too', blocks: [
          { t: 'p', text: 'A list does not contain its elements; it contains references to them ([Chapter 2](#how-programs-run) showed why: equal-sized slots make indexing $O(1)$). So `outer = [inner, inner]` holds two references to *one* list, and `nums[0] = x` stores a reference to the object `x` refers to.' },
        ] },
      ],
    },
    {
      id: 'identity-equality', title: 'Identity versus equality: `is` and `==`', label: 'essential',
      blocks: [
        { t: 'p', text: 'Two different questions can be asked about two references:' },
        { t: 'table', head: ['Question', 'Operator', 'How it is answered', 'Cost'], rows: [
          ['Are these the **same object**?', '`a is b`', 'compare the two references (addresses)', '$O(1)$'],
          ['Do these objects have **equal values**?', '`a == b`', 'ask the objects to compare their contents', 'up to $O(n)$ for containers'],
        ], caption: '`id(x)` returns a number identifying the object, unique among objects that exist at the same time. `a is b` means `id(a) == id(b)`.' },
        { t: 'code', code: `a = [1, 2, 3]
b = a            # same object, second name
c = [1, 2, 3]    # a new object with an equal value

print(a == b, a is b)   # True True
print(a == c, a is c)   # True False`, caption: '`c` looks like `a` but is a separate object: changing `c` would never affect `a`.' },
        { t: 'p', text: 'Use `==` whenever you care about values, which is almost always. Use `is` for the questions that really are about identity: `x is None` (there is exactly one `None` object), and "is this the very same node?" when walking linked structures.' },
        { t: 'callout', tone: 'counterexample', title: 'Counterexample: `is` on numbers and strings', blocks: [
          { t: 'p', text: 'CPython reuses some objects for speed: small integers from −5 to 256, and many short strings. So `x = 7; y = 7; x is y` is `True`, which tempts people to write `if count is 7`. But two equal larger values, such as two results of `int("1000")`, are typically different objects, so `is` is `False` while `==` is `True`. Which values get reused is an implementation detail that changes between versions. Never use `is` to compare numbers or strings; recent Pythons even warn about `is` with a literal.' },
        ] },
      ],
    },
    {
      id: 'mutability', title: 'Mutable and immutable objects', label: 'essential',
      blocks: [
        { t: 'p', text: 'An object is **mutable** if its value can change after it is created, and **immutable** if it cannot. The identity never changes either way.' },
        { t: 'table', head: ['Immutable', 'Mutable'], rows: [
          ['`int`, `float`, `bool`, `complex`', '`list`'],
          ['`str`', '`dict`'],
          ['`tuple`', '`set`'],
          ['`frozenset`, `bytes`, `None`', '`bytearray`, and most objects of your own classes'],
        ], caption: 'The built-in types, by mutability.' },
        { t: 'p', text: 'This gives two different things that both look like "changing a variable", and keeping them apart is the key to this chapter.' },
        { t: 'list', items: [
          '**Rebinding** makes a *name* refer to a different object: `x = x + 1`, `s = s + "!"`, `nums = []`. Other names for the old object are unaffected, because the old object did not change.',
          '**Mutating** changes an *object* in place: `nums.append(5)`, `nums[0] = 9`, `d["k"] = 1`, `s.add(3)`. Every name for that object sees the change, because there is still only one object.',
        ] },
        { t: 'p', text: 'Immutable objects can only be "changed" by building a new object and rebinding, which is why `x += 1` on an integer can never affect another variable that referred to the old integer. With immutable objects, aliasing is harmless: if nobody can change the object, it does not matter how many names share it.' },
        { t: 'h', text: 'The special case: `+=`' },
        { t: 'p', text: '`a += b` *asks the object* to update itself in place if it knows how, and otherwise falls back to `a = a + b`. Lists know how: `nums += [4]` extends the same list, exactly like `nums.extend([4])`, so aliases see it. Integers, strings and tuples do not, so `+=` builds a new object and rebinds.' },
        { t: 'code', code: `a = [1, 2]
b = a
a += [3]        # mutates: same object
print(b)        # [1, 2, 3]

a = a + [4]     # builds a new list and rebinds a
print(b)        # [1, 2, 3]: b still refers to the old list
print(a)        # [1, 2, 3, 4]`, caption: 'For lists, `a += x` and `a = a + x` are *not* the same thing.' },
        { t: 'p', text: 'There is a cost difference too: `a += x` on a list copies only the new elements, $O(len(x))$ amortized, while `a = a + x` builds a whole new list, $O(len(a) + len(x))$. Inside a loop, the second is quadratic.' },
      ],
    },
    {
      id: 'aliasing', title: 'Aliasing: one object, many names', label: 'essential',
      blocks: [
        { t: 'p', text: 'Two or more references to the same mutable object are **aliases**. Aliasing is not a bug in itself; it is how Python shares data cheaply. It becomes a bug when you *think* you have separate objects but do not. The classic case is building a grid.' },
        { t: 'code', code: `grid = [[0] * 3] * 3      # looks like a 3 x 3 grid of zeros
grid[0][0] = 9
print(grid)               # [[9, 0, 0], [9, 0, 0], [9, 0, 0]]`, caption: 'Setting one cell changed a whole column.' },
        { t: 'p', text: '`[0] * 3` builds one row. Multiplying a list by 3 repeats its *references*, so `[row] * 3` is an outer list holding three references to the **same** row. `grid[0][0] = 9` mutates that one row, and all three slots show it. The inner `[0] * 3` is fine only because integers are immutable: three references to one `0` can never disagree.' },
        { t: 'code', code: `grid = [[0] * 3 for _ in range(3)]   # a new row on every iteration
grid[0][0] = 9
print(grid)               # [[9, 0, 0], [0, 0, 0], [0, 0, 0]]`, caption: 'The fix: the comprehension evaluates `[0] * 3` afresh each time, creating three distinct rows.' },
        { t: 'h', text: 'Mutating a list while looping over it' },
        { t: 'p', text: 'A `for` loop over a list walks it by index. Removing elements during the loop shifts the remaining elements left under the loop\'s feet, so it skips some.' },
        { t: 'code', code: `nums = [2, 4, 6, 8]
for x in nums:
    if x % 2 == 0:
        nums.remove(x)
print(nums)               # [4, 8], not []`, caption: 'Position 0: 2 is removed and 4 shifts to position 0. The loop moves on to position 1, which now holds 6. 4 was never examined.' },
        { t: 'p', text: 'Build a new list instead (`nums = [x for x in nums if x % 2 != 0]`), or loop over a copy (`for x in nums[:]`), or use the two-pointer method in Practice, which works in place in $O(n)$.' },
      ],
    },
    {
      id: 'arguments', title: 'How arguments are passed', label: 'essential',
      blocks: [
        { t: 'p', text: 'When you call `f(nums)`, the parameter inside `f` is bound to the **same object** the caller passed. Nothing is copied. This is called **call by object reference** (or call by sharing). Its consequences follow directly from the rules above:' },
        { t: 'list', items: [
          'If the function **mutates** the object (`xs.append(1)`, `xs[0] = 0`, `xs.sort()`), the caller sees the change: it is the same object.',
          'If the function **rebinds** its parameter (`xs = [0]`, `n = n + 1`), only the function\'s local name changes. The caller\'s name still refers to the original object.',
        ] },
        { t: 'code', code: `def change(xs, n):
    xs.append(n)      # mutates the caller's list
    n = n + 1         # rebinds the local name n only
    xs = [0]          # rebinds the local name xs only
    xs.append(99)     # mutates the new local list

nums, k = [1], 5
change(nums, k)
print(nums, k)        # [1, 5] 5`, caption: 'Only the first line inside `change` has an effect the caller can see.' },
        { t: 'callout', tone: 'counterexample', title: 'Neither "by value" nor "by reference"', blocks: [
          { t: 'p', text: '**Not by value:** if Python copied arguments, `xs.append(n)` would change only a copy, and `nums` would stay `[1]`. It became `[1, 5]`.' },
          { t: 'p', text: '**Not by reference** (in the C++ sense, where the parameter *is* the caller\'s variable): then `xs = [0]` would make the caller\'s `nums` refer to `[0]`. It did not. This is also why a Python function cannot swap two of its caller\'s variables: `def swap(a, b): a, b = b, a` only swaps the local names.' },
        ] },
        { t: 'p', text: 'Passing an argument is therefore $O(1)$ whatever its size, which is why Python can pass huge lists around freely. The price is responsibility: a function that mutates its input should say so, and Python\'s convention is that such functions return `None` (as `list.sort()` does) so nobody mistakes them for functions that return a new object (as `sorted()` does).' },
      ],
    },
    {
      id: 'copying', title: 'Shallow and deep copies', label: 'essential',
      blocks: [
        { t: 'p', text: 'When you genuinely need an independent object, you copy. There are two depths.' },
        { t: 'list', items: [
          'A **shallow copy** creates a new outer container holding the *same references* as the original: `a[:]`, `list(a)`, `a.copy()`, `dict(d)`, `copy.copy(x)`. Cost: $O(n)$ for $n$ top-level elements.',
          'A **deep copy** creates a new outer container *and* recursively copies every mutable object inside it: `copy.deepcopy(x)`. Cost: $O(N)$ for $N$ objects in the whole structure.',
        ] },
        { t: 'code', code: `import copy

grid = [[1, 2], [3, 4]]
shallow = grid[:]               # new outer list, same row objects
deep = copy.deepcopy(grid)      # new outer list, new rows

grid[0].append(99)              # mutate a row
grid.append([5, 6])             # mutate the outer list

print(shallow)   # [[1, 2, 99], [3, 4]]: shares the rows
print(deep)      # [[1, 2], [3, 4]]: fully independent`, caption: 'The shallow copy is protected from changes to the *outer* list, not to the objects inside it.' },
        { t: 'p', text: 'For a list of immutable values (numbers, strings, tuples of numbers), a shallow copy is already fully independent, because there is nothing inside that could change. Reach for `deepcopy` only when the elements themselves are mutable, and remember it is the most expensive option.' },
        { t: 'callout', tone: 'tip', title: 'Choosing', blocks: [
          { t: 'list', items: [
            'Only reading the data? **No copy.** Pass the reference.',
            'Need to add, remove or reorder elements without affecting the caller, and the elements are immutable? **Shallow copy.**',
            'Need to change nested mutable parts independently? **Deep copy**, or better, build the new structure directly.',
          ] },
        ] },
        { t: 'p', text: '`copy.deepcopy` also handles structures where one object appears in several places, or where an object eventually contains itself (a *cycle*). It remembers every object it has already copied, keyed by `id`, and reuses that copy instead of copying again or recursing forever. Practice problem *Deep copy with sharing* asks you to build exactly this.' },
      ],
    },
    {
      id: 'defaults', title: 'Mutable default arguments', label: 'essential',
      blocks: [
        { t: 'p', text: 'A default value is evaluated **once**, when the `def` statement runs, not each time the function is called. Every call that uses the default receives the *same object*. With an immutable default (`n=0`, `name=""`, `None`) that is harmless. With a mutable one it is a famous bug.' },
        { t: 'code', code: `def add_item(item, items=[]):      # one list, created at def time
    items.append(item)
    return items

print(add_item("a"))   # ['a']
print(add_item("b"))   # ['a', 'b']: the same list again`, caption: 'The second call "remembers" the first.' },
        { t: 'code', call: '[add_item(1), add_item(2)]', code: `def add_item(item, items=None):
    if items is None:
        items = []                     # a new list on every call
    items.append(item)
    return items`, caption: 'The standard fix: use `None` as the default and create the object inside the function.' },
        { t: 'p', text: 'Here `items is None` is the correct use of `is`: we are asking whether the argument is *the* `None` object, not whether it equals something.' },
      ],
    },
    {
      id: 'hashability', title: 'Why dict keys must be immutable', label: 'essential',
      blocks: [
        { t: 'p', text: 'A `dict` or `set` finds an item by computing a number from it, its **hash**, and looking in the one place that number points to ([Chapter 1](#intro-to-dsa) sketched this; [Chapter 20](#hashing-internals) builds it). That only works if an object\'s hash never changes while it is stored. If you could put a list in a set and then append to it, its hash would change and the set would look in the wrong place: the item would be inside the set but impossible to find.' },
        { t: 'p', text: 'So Python allows only **hashable** objects as keys and set members. The built-in immutable types are hashable; the built-in mutable types are not.' },
        { t: 'code', code: `seen = set()
seen.add((1, 2))          # fine: a tuple of ints is hashable
seen.add("ab")            # fine
seen.add([1, 2])          # TypeError: unhashable type: 'list'
hash(([1], 2))            # TypeError: a tuple is hashable only if everything in it is`, caption: 'When you need a list-like key, convert it: `tuple(xs)`, or `"".join(chars)` for characters.' },
        { t: 'p', text: 'Objects of your own classes are hashable by default, and their hash is based on **identity**: two different `Node` objects are different keys even if their fields are equal. That is exactly what you want when mapping "this node" to "its copy" (the mastery challenge). If a class defines `__eq__` to compare values, Python sets its `__hash__` to `None`, making it unhashable unless you also define `__hash__` consistently.' },
      ],
    },
    {
      id: 'memory-management', title: 'How Python frees memory', label: 'advanced',
      blocks: [
        { t: 'p', text: 'You never free memory yourself in Python. CPython keeps a **reference count** in every object: how many references currently point to it. Binding a name, storing the object in a list or passing it to a function adds one; rebinding the name, removing it from the list or returning from the function subtracts one. When the count reaches zero, nothing can reach the object any more, so it is freed immediately.' },
        { t: 'p', text: 'Reference counting alone cannot free a **cycle**: two objects that refer to each other (`a.other = b; b.other = a`) keep each other\'s counts at one or more even after every outside name is gone. CPython therefore also runs a **cycle collector** (the `gc` module) from time to time, which finds groups of objects reachable only from each other and frees them.' },
        { t: 'list', items: [
          '`sys.getrefcount(x)` shows the count (one higher than you expect, because passing `x` to the function adds a reference).',
          '`sys.getsizeof(x)` shows the size of one object only. For a list it counts the array of references, not the objects they point to, so `sys.getsizeof([big_string])` is small.',
          '`del x` removes a *name*, not an object. The object is freed only if that was its last reference.',
        ] },
        { t: 'p', text: 'For algorithm analysis the practical lesson is this: memory you can still reach is memory you are still using. A dict that keeps growing with entries you no longer need is an $O(n)$ space cost even if you never look at them again.' },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { diagram: { kind: 'graph', nodes: ['a', 'b', 'L', 'c', 'L2'], edges: [['a', 'L'], ['b', 'L'], ['c', 'L2']], directed: true, highlight: ['L'] }, caption: 'After `a = [1, 2, 3]; b = a; c = [1, 2, 3]`: `a` and `b` refer to one list object `L`; `c` refers to a separate, equal list `L2`. `a is b` is `True`; `a is c` is `False`; all three are `==`.' },
    { diagram: { kind: 'graph', nodes: ['grid', 'row'], edges: [['grid', 'row', '×3']], directed: true, highlight: ['row'] }, caption: 'The trap `grid = [[0] * 3] * 3`: all three slots of the outer list refer to the *same* row object (the arrow marked ×3). Writing `grid[0][0]` changes what every "row" shows.' },
    { diagram: { kind: 'graph', nodes: ['grid', 'r0', 'r1', 'cp'], edges: [['grid', 'r0'], ['grid', 'r1'], ['cp', 'r0'], ['cp', 'r1']], directed: true, highlight: ['r0', 'r1'] }, caption: 'A shallow copy `cp = grid[:]` is a new outer list whose slots refer to the *same* rows `r0` and `r1`. Appending to `grid` does not affect `cp`; appending to a row affects both.' },
  ],

  // F — code
  code: [
    {
      id: 'aliasing-demo', title: 'Rebinding versus mutating',
      code: `a = [1, 2, 3]
b = a                 # alias: b refers to the same list
print(a is b)         # True

b.append(4)           # mutate through b
print(a)              # [1, 2, 3, 4]

b = [9]               # rebind b to a new list
print(a, b)           # [1, 2, 3, 4] [9]
print(a is b)         # False

x = 10
y = x                 # y refers to the same int object
y += 1                # ints are immutable: builds 11, rebinds y
print(x, y)           # 10 11`,
      walkthrough: [
        { lines: [1, 3], text: 'One list object, two names. `is` compares identities, so it is `True`.' },
        { lines: [5, 6], text: '`append` mutates the object. There is only one object, so `a` shows the change too.' },
        { lines: [8, 10], text: 'Assignment to `b` rebinds the name. The list `a` refers to is untouched, and the two names now refer to different objects.' },
        { lines: [12, 15], text: 'The same steps with an int behave differently only because an int cannot be mutated: `y += 1` has no in-place option, so it creates a new object and rebinds `y`.' },
      ],
    },
    {
      id: 'grid-trap', title: 'The grid trap and its fix',
      code: `rows, cols = 3, 3

bad = [[0] * cols] * rows
print(bad[0] is bad[1])         # True: one row, three references

good = [[0] * cols for _ in range(rows)]
print(good[0] is good[1])       # False: three separate rows

bad[1][2] = 7
good[1][2] = 7
print(bad)    # [[0, 0, 7], [0, 0, 7], [0, 0, 7]]
print(good)   # [[0, 0, 0], [0, 0, 7], [0, 0, 0]]`,
      walkthrough: [
        { lines: [3, 4], text: '`[row] * rows` repeats the *reference* to one row. `is` proves the rows are the same object.' },
        { lines: [6, 7], text: 'A comprehension runs its expression once per iteration, so `[0] * cols` creates a fresh row each time.' },
        { lines: [9, 12], text: 'The same assignment shows the difference: in `bad`, changing "one" cell changes column 2 of every row.' },
      ],
    },
    {
      id: 'arguments-demo', title: 'What a function can change for its caller',
      code: `def append_one(xs):
    xs.append(1)          # mutation: visible to the caller

def replace(xs):
    xs = [0, 0, 0]        # rebinding: local only

def replace_contents(xs):
    xs[:] = [0, 0, 0]     # slice assignment: mutates in place

nums = [5]
append_one(nums)
print(nums)               # [5, 1]

replace(nums)
print(nums)               # [5, 1]: unchanged

replace_contents(nums)
print(nums)               # [0, 0, 0]`,
      walkthrough: [
        { lines: [1, 2], text: 'The parameter `xs` and the caller\'s `nums` refer to one object, so mutating through `xs` is visible outside.' },
        { lines: [4, 5], text: 'Assigning to `xs` points the local name at a new list. The caller\'s name is a different name and is not affected.' },
        { lines: [7, 8], text: '`xs[:] = ...` is not assignment to the name; it replaces the *contents* of the object `xs` refers to. Use it when a function must replace a list\'s contents for its caller.' },
        { lines: [10, 18], text: 'The output confirms each rule. If you can say which of the three each call is, you understand argument passing.' },
      ],
    },
    {
      id: 'copy-demo', title: 'Shallow and deep copies',
      code: `import copy

original = {"name": "ana", "tags": ["admin"]}
alias = original
shallow = dict(original)        # or original.copy()
deep = copy.deepcopy(original)

original["name"] = "bea"        # rebinds a key in the outer dict
original["tags"].append("dev")  # mutates the inner list

print(alias)    # {'name': 'bea', 'tags': ['admin', 'dev']}
print(shallow)  # {'name': 'ana', 'tags': ['admin', 'dev']}
print(deep)     # {'name': 'ana', 'tags': ['admin']}`,
      walkthrough: [
        { lines: [4, 4], text: 'Not a copy at all: a second name for the same dict.' },
        { lines: [5, 5], text: 'A new dict whose values are the *same objects*: the same string `"ana"` and the same `tags` list.' },
        { lines: [6, 6], text: 'A new dict with a new `tags` list. Strings are immutable, so `deepcopy` may share them safely.' },
        { lines: [8, 9], text: 'Two different kinds of change: storing a new value under `"name"` changes the outer dict; `append` changes the inner list.' },
        { lines: [11, 13], text: 'The alias sees both changes. The shallow copy has its own outer dict, so it keeps `"ana"`, but shares the list. The deep copy shares nothing mutable.' },
      ],
    },
    {
      id: 'default-fix', title: 'Fixing a mutable default argument',
      code: `def add_item_buggy(item, items=[]):
    items.append(item)
    return items

def add_item(item, items=None):
    if items is None:
        items = []
    items.append(item)
    return items

print(add_item_buggy("a"), add_item_buggy("b"))   # ['a', 'b'] ['a', 'b']
print(add_item("a"), add_item("b"))               # ['a'] ['b']`,
      walkthrough: [
        { lines: [1, 1], text: 'The `[]` is evaluated once, when `def` runs. Every call that omits `items` gets that one list.' },
        { lines: [5, 7], text: '`None` is immutable, so sharing it is harmless. A new list is created inside the body, on every call that needs one.' },
        { lines: [11, 11], text: 'Both calls return the *same* list object, so `print` shows its final state twice: `[\'a\', \'b\']` both times.' },
      ],
      tests: [{ input: 'add_item("x")', expected: "['x']" }],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'Assignment `b = a`', best: '$O(1)$', worst: '$O(1)$', space: '$O(1)$', why: 'Copies one reference, never the object, whatever its size.' },
      { operation: 'Passing an argument', best: '$O(1)$', worst: '$O(1)$', space: '$O(1)$', why: 'The parameter is bound to the caller\'s object: one reference.' },
      { operation: '`a is b`, `id(a)`', best: '$O(1)$', worst: '$O(1)$', space: '$O(1)$', why: 'Compares or returns an identity; contents are never looked at.' },
      { operation: '`a == b` for lists of length $n$', best: '$O(1)$', worst: '$O(n)$', space: '$O(1)$', why: 'Different lengths or a difference at index 0 ends it at once; equal lists must compare every element. (Nested containers compare recursively, so the true worst case is their total size.)' },
      { operation: 'Shallow copy `a[:]`, `list(a)`, `a.copy()`', best: '$O(n)$', worst: '$O(n)$', space: '$O(n)$', why: 'A new container with all $n$ references copied into it; the elements themselves are shared.' },
      { operation: '`copy.deepcopy(x)`', best: '$O(N)$', worst: '$O(N)$', space: '$O(N)$', why: 'Visits and copies every one of the $N$ objects reachable from `x`, keeping a memo dict of what it has copied.' },
      { operation: '`a += b` (lists)', average: '$O(len(b))$ amortized', worst: '$O(len(a) + len(b))$', space: '$O(len(b))$', why: 'Extends in place; occasionally the list must move to a bigger block of memory (Chapter 13). No new list is built.' },
      { operation: '`a = a + b` (lists)', best: '$O(len(a) + len(b))$', worst: '$O(len(a) + len(b))$', space: '$O(len(a) + len(b))$', why: 'Builds a new list and copies both into it, every time. In a loop this is quadratic.' },
    ],
    notes: [
      { t: 'p', text: 'The two rows that matter most in practice: assignment and argument passing are free, and copies are not. When an analysis says "$O(1)$ extra space", check that nothing in the loop slices, copies or concatenates.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Tracing names and objects', level: 'beginner',
      problem: [
        { t: 'p', text: 'Track which object each name refers to. What is printed?' },
        { t: 'code', code: `p = [0, 0]
q = p
p[0] = 5
q = [7, 7]
q[1] = 8
print(p, q)` },
      ],
      steps: [
        { text: '`p = [0, 0]`: create list object A, holding `[0, 0]`. `p` → A.' },
        { text: '`q = p`: `q` → A as well. One object, two names.' },
        { text: '`p[0] = 5`: mutate A. A is now `[5, 0]`, seen through both names.', state: { kind: 'array', values: [5, 0], pointers: { 'p q': 0 } } },
        { text: '`q = [7, 7]`: create list object B and rebind `q` → B. A is untouched; `p` still → A.' },
        { text: '`q[1] = 8`: mutate B to `[7, 8]`. A is unaffected. Output: `[5, 0] [7, 8]`.' },
      ],
      takeaway: 'Keep two columns in your head: names and objects. Assignment to a name moves an arrow; `x[i] = …` and methods like `append` change an object.',
    },
    {
      title: 'What a function did to its arguments', level: 'easy',
      problem: [
        { t: 'p', text: 'What is printed?' },
        { t: 'code', code: `def f(xs, n, s):
    xs.append(n)
    n += 1
    s += "!"
    xs = xs + [n]
    return xs

a, k, t = [1], 10, "hi"
r = f(a, k, t)
print(a, k, t, r)` },
      ],
      steps: [
        { text: 'On entry, the parameters are bound to the caller\'s objects: `xs` → the list `a` refers to, `n` → 10, `s` → `"hi"`.' },
        { text: '`xs.append(n)` mutates the shared list: it is now `[1, 10]`, and the caller\'s `a` sees it.' },
        { text: '`n += 1`: ints are immutable, so this creates 11 and rebinds the *local* `n`. The caller\'s `k` still refers to 10. Likewise `s += "!"` creates `"hi!"` and rebinds the local `s`; `t` is still `"hi"`.' },
        { text: '`xs = xs + [n]` builds a *new* list `[1, 10, 11]` and rebinds the local `xs` to it. The caller\'s list is unchanged from here on.' },
        { text: 'The function returns the new list. Output: `[1, 10] 10 hi [1, 10, 11]`.' },
      ],
      takeaway: 'Only mutation crosses the function boundary. `+=` on an immutable type and `x = x + …` on any type rebind locally and are invisible to the caller.',
    },
    {
      title: 'The backtracking aliasing bug', level: 'medium',
      problem: [
        { t: 'p', text: 'This is meant to return every prefix of `nums`: for `[1, 2]`, `[[1], [1, 2]]`. What does it actually return, and why?' },
        { t: 'code', code: `def prefixes(nums):
    result = []
    path = []
    for x in nums:
        path.append(x)
        result.append(path)
    return result

print(prefixes([1, 2]))` },
      ],
      steps: [
        { text: 'Iteration 1: `path` becomes `[1]`, and `result.append(path)` stores a *reference to the `path` list*, not a snapshot of its current value.' },
        { text: 'Iteration 2: `path` becomes `[1, 2]`. `result` now holds two references to the same list: `result[0] is result[1]` is `True`.', state: { kind: 'array', values: ['path', 'path'], pointers: { 'result[0]': 0, 'result[1]': 1 } } },
        { text: 'Printing shows the list\'s *final* state through both references: `[[1, 2], [1, 2]]`. In real backtracking code, `path` is usually emptied again at the end, so the output becomes a list of identical empty lists, which is even more confusing.' },
        { text: 'Fix: store a snapshot. `result.append(path[:])` (or `list(path)`) appends a new shallow copy, which later changes to `path` cannot reach. Output: `[[1], [1, 2]]`.' },
        { text: 'Cost of the fix: each snapshot copies the current path, so the total is $1 + 2 + … + n = O(n²)$ for $n$ prefixes. That is not waste: the output itself contains $n(n + 1)/2$ numbers, and no method can produce it faster than it can be written down.' },
      ],
      takeaway: 'When you store a mutable object you are still changing, store a copy. This exact bug appears in nearly every first attempt at subsets and permutations ([Backtracking](#backtracking)).',
    },
    {
      title: 'The tuple that changes and raises an error', level: 'hard',
      problem: [
        { t: 'p', text: 'Tuples are immutable. What happens here, and what is `t` afterwards?' },
        { t: 'code', code: `t = ([1, 2], 3)
try:
    t[0] += [4]
except TypeError as e:
    print("error:", e)
print(t)` },
      ],
      steps: [
        { text: 'The tuple holds two references: to a list and to the int 3. The tuple is immutable, meaning those *references* can never change. The list they point to is still mutable.' },
        { text: '`t[0] += [4]` runs in two steps, as for any augmented assignment to an item: first `result = t[0].__iadd__([4])`, then `t[0] = result`.' },
        { text: 'Step 1 succeeds: the list knows how to extend itself in place, so it becomes `[1, 2, 4]` and returns itself.' },
        { text: 'Step 2 fails: storing into a tuple slot is not allowed, so Python raises `TypeError: \'tuple\' object does not support item assignment`. But the list has *already* been mutated.' },
        { text: 'Output: `error: \'tuple\' object does not support item assignment`, then `([1, 2, 4], 3)`. The operation both raised an error and had its effect. `t[0].append(4)` or `t[0].extend([4])` would have done the same mutation without the error, because they never try to store into the tuple.' },
      ],
      takeaway: 'An immutable container fixes *which* objects it refers to, not the values of those objects. That is also why `([1], 2)` is unhashable: a tuple is only as immutable as everything inside it.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: '`[[0] * m] * n` for a grid', blocks: [
      { t: 'p', text: 'Creates $n$ references to one row. Use `[[0] * m for _ in range(n)]`. The same trap appears as `[[]] * n` and `[set()] * n`; `[0] * n` is fine because ints are immutable.' },
    ] },
    { kind: 'mistake', title: 'Mutable default arguments', blocks: [
      { t: 'p', text: '`def f(x, seen=set())` shares one set across every call that uses the default. Use `None` as the default and create the object inside the function.' },
    ] },
    { kind: 'misconception', title: '"`is` is a faster `==`"', blocks: [
      { t: 'p', text: 'They answer different questions. `is` asks "the same object?", and for numbers and strings the answer depends on caching details. Use `is` only with `None` and when you really mean identity, such as comparing nodes.' },
    ] },
    { kind: 'mistake', title: '`x = x.sort()` and `x = x.append(1)`', blocks: [
      { t: 'p', text: 'Methods that mutate in place return `None` by convention, so this sets `x` to `None`. Either mutate (`x.sort()`) or build a new object (`x = sorted(x)`), not both.' },
    ] },
    { kind: 'edge-case', title: 'Removing items while iterating', blocks: [
      { t: 'p', text: 'Removing from a list inside `for x in that_list` skips the element after each removal. For a dict or set it is worse: changing its size during iteration raises `RuntimeError`. Iterate over a copy (`list(d)`) or build a new container.' },
    ] },
    { kind: 'interview-pitfall', title: 'Saying "Python passes by reference"', blocks: [
      { t: 'p', text: 'Interviewers ask this to test precision. The accurate answer: arguments are passed by object reference. The function receives references to the caller\'s objects, so mutation is visible to the caller and rebinding is not. Back it up with a two-line example of each.' },
    ] },
    { kind: 'interview-pitfall', title: 'Returning an alias to internal state', blocks: [
      { t: 'p', text: 'A class method `def items(self): return self._items` hands the caller a reference to the internal list, which they can then mutate. In design questions, return a copy (`list(self._items)`) or an immutable view (`tuple(...)`), and say why.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'linked-list', note: 'Linked-list surgery is reference manipulation and nothing else: `node.next = other` rebinds one reference, and the order in which you rebind decides whether you lose the rest of the list.' },
    { pattern: 'backtracking', note: 'Backtracking mutates one shared `path` and must append `path[:]`, a snapshot, to the results. Forgetting the copy is the most common backtracking bug.' },
    { pattern: 'two-pointers', note: 'In-place array problems (reverse, remove element, rotate) must *mutate* the caller\'s list. Rebinding the parameter to a new list passes local tests and fails the real ones.' },
    { pattern: 'hash-counting', note: 'Grouping by a computed key needs a hashable key: turn lists into tuples or strings, as in Group Anagrams.' },
  ],

  // K — problems
  problems: [
    {
      id: 'memory-and-references/reverse-in-place', title: 'Reverse a list in place', level: 'beginner', patterns: ['two-pointers'],
      statement: [
        { t: 'p', text: 'Write `reverse_in_place(nums)` that reverses the list `nums` **in place**: the caller\'s list object must end up reversed, and the function returns `None`. Do not use `reverse()`, `reversed()` or slicing with a negative step.' },
        { t: 'p', text: 'Then explain why `nums = nums[::-1]` inside the function would not work.' },
      ],
      examples: [
        { input: 'nums = [1, 2, 3, 4]', output: 'nums becomes [4, 3, 2, 1]' },
        { input: 'nums = [7]', output: 'nums stays [7]' },
        { input: 'nums = []', output: 'nums stays []' },
      ],
      constraints: ['0 ≤ len(nums) ≤ 10⁵', 'Use $O(1)$ extra space for the optimized version.'],
      hints: [
        'The first and last elements must swap places. Then the second and second-to-last.',
        'Use two indices, one from each end, moving towards each other. When should they stop?',
      ],
      bruteForce: {
        idea: 'Build a reversed copy, then write its values back into the original list one by one, so the caller\'s object changes.',
        code: `def reverse_in_place(nums):
    backwards = []
    for i in range(len(nums) - 1, -1, -1):
        backwards.append(nums[i])
    for i in range(len(nums)):
        nums[i] = backwards[i]       # mutate the caller's list`,
        time: '$O(n)$', space: '$O(n)$ for the copy',
      },
      optimized: {
        idea: 'Two pointers: swap `nums[i]` and `nums[j]`, then move both inward until they meet.',
        code: `def reverse_in_place(nums):
    i, j = 0, len(nums) - 1
    while i < j:
        nums[i], nums[j] = nums[j], nums[i]
        i += 1
        j -= 1`,
        time: '$O(n)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Invariant:** before each loop test, positions outside `[i, j]` already hold their final values: position `p` holds what was originally at `n − 1 − p`. Each swap fixes two more positions and shrinks the window by two. When `i ≥ j`, at most one middle element remains, and it is already in its final place. The loop runs $⌊n/2⌋$ times.' },
        { t: 'p', text: '**Why `nums = nums[::-1]` fails:** it builds a new reversed list and rebinds the *local* name `nums` to it. The caller\'s name still refers to the original, unchanged object. `nums[:] = nums[::-1]` would work (it mutates), but uses $O(n)$ extra space.' },
      ],
      tests: [
        { input: '(lambda a: (reverse_in_place(a), a)[1])([1, 2, 3, 4])', expected: '[4, 3, 2, 1]' },
        { input: '(lambda a: (reverse_in_place(a), a)[1])([])', expected: '[]' },
        { input: 'reverse_in_place([1, 2])', expected: 'None' },
      ],
    },
    {
      id: 'memory-and-references/remove-value', title: 'Remove a value in place', level: 'easy', patterns: ['two-pointers'],
      statement: [{ t: 'p', text: 'Write `remove_value(nums, val)` that removes every occurrence of `val` from the list `nums` **in place**, keeping the other elements in their original order. The caller\'s list must change; the function returns `None`.' }],
      examples: [
        { input: 'nums = [3, 2, 2, 3], val = 3', output: 'nums becomes [2, 2]' },
        { input: 'nums = [0, 1, 2, 2, 3, 0, 4, 2], val = 2', output: 'nums becomes [0, 1, 3, 0, 4]' },
        { input: 'nums = [], val = 1', output: 'nums stays []' },
      ],
      constraints: ['0 ≤ len(nums) ≤ 10⁵'],
      hints: [
        '`nums.remove(val)` removes one copy, but it searches and then shifts everything after it. How much does that cost in a loop?',
        'Keep a `write` index: the next position where a kept element should go.',
        'Read every element once; copy kept ones to `nums[write]`. At the end, cut off the tail with `del nums[write:]`.',
      ],
      bruteForce: {
        idea: 'While `val` is still in the list, remove one occurrence.',
        code: `def remove_value(nums, val):
    while val in nums:       # O(n) search
        nums.remove(val)     # another O(n) search plus a shift`,
        time: '$O(n²)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'Two pointers moving the same way: a read position (the loop) and a write position. Every kept element is copied forward once; then the leftover tail is deleted.',
        code: `def remove_value(nums, val):
    write = 0
    for x in nums:
        if x != val:
            nums[write] = x
            write += 1
    del nums[write:]         # one O(n) cut at the end`,
        time: '$O(n)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Invariant:** after reading the first $r$ elements, `nums[0:write]` holds exactly the kept elements among them, in order. A kept element is written to position `write`, and `write ≤ r` always, so we only ever overwrite positions we have already read: nothing unread is lost. The length does not change during the loop (we assign, never insert or remove), so the iteration is safe. After the loop, `del nums[write:]` removes the stale tail.' },
        { t: 'p', text: '**Why the brute force is quadratic:** with $k$ copies of `val`, each round does an $O(n)$ membership test and an $O(n)$ remove. For $k ≈ n$ that is $O(n²)$. The aliasing trap: `nums = [x for x in nums if x != val]` is linear and looks right, but it rebinds the local name, so the caller sees no change. `nums[:] = [...]` would work, with $O(n)$ extra space.' },
      ],
      tests: [
        { input: '(lambda a: (remove_value(a, 3), a)[1])([3, 2, 2, 3])', expected: '[2, 2]' },
        { input: '(lambda a: (remove_value(a, 2), a)[1])([0, 1, 2, 2, 3, 0, 4, 2])', expected: '[0, 1, 3, 0, 4]' },
        { input: '(lambda a: (remove_value(a, 1), a)[1])([])', expected: '[]' },
      ],
    },
    {
      id: 'memory-and-references/rotate-in-place', title: 'Rotate a list in place', level: 'medium', patterns: ['two-pointers'],
      statement: [{ t: 'p', text: 'Write `rotate(nums, k)` that rotates the list `nums` to the right by `k` steps **in place**: each element moves `k` positions right, wrapping around from the end to the start. Use $O(1)$ extra space.' }],
      examples: [
        { input: 'nums = [1, 2, 3, 4, 5, 6, 7], k = 3', output: 'nums becomes [5, 6, 7, 1, 2, 3, 4]' },
        { input: 'nums = [1, 2], k = 5', output: 'nums becomes [2, 1]', explanation: 'Rotating a length-2 list by 5 is the same as rotating by 5 % 2 = 1.' },
        { input: 'nums = [], k = 3', output: 'nums stays []' },
      ],
      constraints: ['0 ≤ len(nums) ≤ 10⁵', '0 ≤ k ≤ 10⁹'],
      hints: [
        'Rotating by `len(nums)` changes nothing. Reduce `k` first, and watch out for an empty list.',
        'Moving one element at a time costs $O(n)$ per step. Look at what reversing the whole list does to `[1, 2, 3, 4, 5, 6, 7]`.',
        'Reverse everything, then reverse the first `k` elements, then reverse the rest.',
      ],
      bruteForce: {
        idea: 'Rotate by one step `k` times: take the last element off and insert it at the front.',
        code: `def rotate(nums, k):
    if not nums:
        return
    for _ in range(k % len(nums)):
        nums.insert(0, nums.pop())   # insert(0, …) shifts every element`,
        time: '$O(n · k)$ with $k < n$ after reducing, so $O(n²)$ worst case', space: '$O(1)$',
      },
      optimized: {
        idea: 'Three in-place reversals. Reversing the whole list puts the last `k` elements first, but backwards; reversing each part fixes the order within it.',
        code: `def rotate(nums, k):
    n = len(nums)
    if n == 0:
        return
    k %= n

    def reverse(i, j):                # reverse nums[i..j] in place
        while i < j:
            nums[i], nums[j] = nums[j], nums[i]
            i += 1
            j -= 1

    reverse(0, n - 1)
    reverse(0, k - 1)
    reverse(k, n - 1)`,
        time: '$O(n)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Write the list as two blocks, $A$ (the first $n − k$ elements) then $B$ (the last $k$). The rotated list is $B$ then $A$. Reversing the whole list gives $rev(B)$ then $rev(A)$, because reversal flips both the order of the blocks and the order inside each. Reversing the first $k$ positions turns $rev(B)$ back into $B$, and reversing the rest turns $rev(A)$ back into $A$. Result: $B$ then $A$.' },
        { t: 'p', text: 'Each reversal touches each position at most once, and together they touch each position at most twice: $O(n)$ time. The helper `reverse` mutates the outer `nums` through a reference it can see, and only rebinds its own local `i` and `j`. When `k` reduces to 0, `reverse(0, −1)` does nothing and the other two reversals undo each other.' },
        { t: 'p', text: '`nums[:] = nums[-k:] + nums[:-k]` is a correct one-liner, but it builds two slices and a new list: $O(n)$ extra space. It also needs `k %= n` first: with `k = 5` and $n = 2$, `nums[-5:]` is the whole list and `nums[:-5]` is empty, so nothing rotates.' },
      ],
      tests: [
        { input: '(lambda a: (rotate(a, 3), a)[1])([1, 2, 3, 4, 5, 6, 7])', expected: '[5, 6, 7, 1, 2, 3, 4]' },
        { input: '(lambda a: (rotate(a, 5), a)[1])([1, 2])', expected: '[2, 1]' },
        { input: '(lambda a: (rotate(a, 3), a)[1])([])', expected: '[]' },
        { input: '(lambda a: (rotate(a, 0), a)[1])([1, 2, 3])', expected: '[1, 2, 3]' },
      ],
    },
    {
      id: 'memory-and-references/deep-copy', title: 'Deep copy with sharing and cycles', level: 'hard', patterns: [],
      statement: [
        { t: 'p', text: 'Write `deep_copy(x)` for nested lists whose leaves are immutable values (ints, strings). The copy must be fully independent of the original, and it must keep the original\'s **shape of sharing**:' },
        { t: 'list', items: [
          'If the same inner list object appears in several places in the original, the copy must have one new list appearing in the corresponding places.',
          'If a list contains itself (directly or indirectly), the copy must contain *itself* in the same way, and your function must not loop forever.',
        ] },
        { t: 'p', text: 'Do not use the `copy` module.' },
      ],
      examples: [
        { input: 'x = [1, [2, 3]]', output: '[1, [2, 3]], with c[1] is not x[1]' },
        { input: 'row = [0]; x = [row, row]', output: 'c == [[0], [0]], with c[0] is c[1] and c[0] is not row' },
        { input: 'x = [1]; x.append(x)', output: 'c[1] is c (a cycle in the copy, not in the original)' },
      ],
      constraints: ['The structure contains at most 10⁴ list objects and 10⁵ leaves.', 'Nesting may be cyclic.'],
      hints: [
        'Start with the simple recursive copy: a list becomes a new list of copied elements; a leaf is returned as it is. Which example breaks it, and how?',
        'You need to remember which original lists you have already copied, and what their copies are. Key that memory by *identity*.',
        'Lists are unhashable, but `id(lst)` is an int. Record the new copy in the memo *before* copying its elements, so a cycle finds it.',
      ],
      bruteForce: {
        idea: 'Plain recursion: copy each list element by element. Correct for trees of lists, but it turns shared lists into separate copies and recurses forever on a cycle.',
        code: `def deep_copy(x):
    if not isinstance(x, list):
        return x                  # immutable leaf: safe to share
    return [deep_copy(item) for item in x]`,
        time: '$O(N)$ without sharing; exponential with repeated sharing; never ends on a cycle', space: '$O(N)$',
      },
      optimized: {
        idea: 'The same recursion with a memo dict from `id(original)` to its copy. Register each new list before filling it; on meeting an original already in the memo, return its existing copy.',
        code: `def deep_copy(x, memo=None):
    if memo is None:
        memo = {}                 # id(original list) -> its copy
    if not isinstance(x, list):
        return x                  # immutable leaf: safe to share
    if id(x) in memo:
        return memo[id(x)]        # already copied: reuse, keep sharing
    new = []
    memo[id(x)] = new             # register BEFORE recursing: handles cycles
    for item in x:
        new.append(deep_copy(item, memo))
    return new`,
        time: '$O(N)$ for $N$ list objects and leaves', space: '$O(N)$ for the memo, the copy and the recursion',
      },
      whyItWorks: [
        { t: 'p', text: '**Each original list is copied exactly once.** The first time a list is met, a new list is created and recorded under its `id`; every later meeting, from anywhere in the structure, returns that same new list. So two references to one original become two references to one copy: the sharing is preserved. Leaves are immutable, so sharing them is safe and indistinguishable from copying.' },
        { t: 'p', text: '**Cycles terminate.** For `x = [1, x]`, the call registers `new` for `x` *before* reading `x`\'s elements. When it reaches the inner reference to `x`, the memo already holds `new`, so it returns immediately and `new` ends up containing itself. Registering after the loop would recurse forever.' },
        { t: 'p', text: '**Why `id` is safe here:** an `id` can be reused only after an object is freed, and every original stays alive (the caller holds it) for the whole copy. `copy.deepcopy` uses exactly this memo idea, and also keeps a reference to each original in the memo to make that guarantee explicit.' },
        { t: 'p', text: '**Why the brute force can be exponential:** `a = [0]; b = [a, a]; c = [b, b]; …` with $k$ levels has $k + 1$ lists, but the plain recursion copies the bottom list $2^k$ times, because it follows both references at every level.' },
        { t: 'note', text: 'This problem uses recursion, which [Chapter 10](#recursion) teaches properly. If recursion is new to you, come back to it after that chapter.' },
      ],
      tests: [
        { input: '(lambda x: (lambda c: (c == x, c[1] is x[1]))(deep_copy(x)))([1, [2, 3]])', expected: '(True, False)' },
        { input: '(lambda r: (lambda c: (c[0] is c[1], c[0] is r))(deep_copy([r, r])))([0])', expected: '(True, False)' },
        { input: '(lambda x: (x.append(x), (lambda c: (c[1] is c, c is x))(deep_copy(x)))[1])([1])', expected: '(True, False)' },
      ],
    },
    {
      id: 'memory-and-references/group-anagrams', title: 'Group anagrams', level: 'interview', patterns: ['hash-counting'],
      statement: [{ t: 'p', text: 'Given a list of lowercase words, group the words that are anagrams of each other (the same letters in a different order). Return the groups as a list of lists. Order the groups by the first appearance of any of their words, and keep words within a group in input order.' }],
      examples: [
        { input: 'words = ["eat", "tea", "tan", "ate", "nat", "bat"]', output: '[["eat", "tea", "ate"], ["tan", "nat"], ["bat"]]' },
        { input: 'words = [""]', output: '[[""]]' },
        { input: 'words = []', output: '[]' },
      ],
      constraints: ['0 ≤ len(words) ≤ 10⁴', '0 ≤ len(word) ≤ 100', 'Lowercase English letters only.'],
      hints: [
        'Two words are anagrams exactly when sorting their letters gives the same result.',
        'Use that sorted form as a dict key. What type is `sorted("tea")`, and can it be a key?',
        '`sorted` returns a list, which is unhashable. Convert it: `"".join(sorted(w))` or `tuple(sorted(w))`.',
      ],
      bruteForce: {
        idea: 'Keep a list of groups. For each word, compare its sorted letters with the sorted letters of each group\'s first word; join the first match or start a new group.',
        code: `def group_anagrams(words):
    groups = []
    for w in words:
        key = sorted(w)
        for g in groups:
            if sorted(g[0]) == key:      # re-sorts g[0] every time
                g.append(w)
                break
        else:
            groups.append([w])
    return groups`,
        time: '$O(n · g · k log k)$ for $g$ groups: $O(n² k log k)$ worst case', space: '$O(n k)$',
      },
      optimized: {
        idea: 'A dict from a hashable signature (the sorted letters as a string) to the list of words with that signature. One pass; dicts keep insertion order, which gives the required group order.',
        code: `def group_anagrams(words):
    groups = {}                          # signature -> list of words
    for w in words:
        key = "".join(sorted(w))         # a str: hashable
        groups.setdefault(key, []).append(w)
    return list(groups.values())`,
        time: '$O(n · k log k)$ average', space: '$O(n k)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Correctness:** two words are anagrams if and only if they contain each letter the same number of times, which holds if and only if their sorted letters are equal. So equal keys mean the same group, and each group gets exactly one dict entry. `setdefault(key, [])` returns the existing list for a key, or stores and returns a *new* empty list the first time: a fresh list per group, never one list shared by all.' },
        { t: 'p', text: '**Cost:** each of $n$ words of length up to $k$ is sorted ($O(k log k)$) and joined ($O(k)$), then looked up in $O(1)$ on average after hashing the $k$-character key. A faster key is a tuple of 26 letter counts, $O(k)$ per word, giving $O(n k)$ overall.' },
        { t: 'callout', tone: 'interview', blocks: [
          { t: 'p', text: 'If you write `groups[sorted(w)]`, Python raises `TypeError: unhashable type: \'list\'`. Explaining *why* (a list could change after being stored, so its hash could change) shows the interviewer you understand hash tables, not just the API.' },
        ] },
      ],
      tests: [
        { input: 'group_anagrams(["eat", "tea", "tan", "ate", "nat", "bat"])', expected: "[['eat', 'tea', 'ate'], ['tan', 'nat'], ['bat']]" },
        { input: 'group_anagrams([""])', expected: "[['']]" },
        { input: 'group_anagrams([])', expected: '[]' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'truefalse', id: 'kc-assign-copies', prompt: [{ t: 'p', text: 'After `b = a`, where `a` is a list, `b` is an independent copy of `a`.' }], answer: false,
        why: 'Assignment copies a reference, never an object. `a` and `b` are two names for one list; mutating through either is visible through both.' },
      { type: 'mcq', id: 'kc-immutable', prompt: [{ t: 'p', text: 'Which of these types is **mutable**?' }], options: [
        { text: '`set`', correct: true, why: '`add`, `remove` and `discard` change a set in place.' },
        { text: '`str`', correct: false, why: 'Every string "change" builds a new string; `s.upper()` returns a new object and leaves `s` alone.' },
        { text: '`tuple`', correct: false, why: 'A tuple\'s references can never change, though an object it refers to (such as a list) might.' },
        { text: '`int`', correct: false, why: '`x += 1` creates a new int and rebinds `x`; the old int object is unchanged.' },
      ] },
      { type: 'trace', id: 'kc-trace-alias', prompt: [{ t: 'p', text: 'What does this print?' }],
        code: `x = [1, 2]
y = x
y = y + [3]
print(x)`, answer: '[1, 2]',
        why: '`y + [3]` builds a new list and rebinds `y`. `x` still refers to the original `[1, 2]`. With `y += [3]` the answer would be `[1, 2, 3]`.' },
    ],
    mcqs: [
      { type: 'trace', id: 'trace-grid', prompt: [{ t: 'p', text: 'What does this print?' }],
        code: `g = [[0] * 2] * 2
g[0][1] = 5
print(g)`, answer: '[[0, 5], [0, 5]]',
        why: 'Both slots of `g` refer to the same row, so the single mutation shows up in "both" rows.' },
      { type: 'mcq', id: 'mcq-pass', prompt: [{ t: 'p', text: 'Which statement describes how Python passes arguments?' }], options: [
        { text: 'The parameter is bound to the caller\'s object; mutations are visible to the caller, rebinding the parameter is not.', correct: true, why: 'That is call by object reference: one shared object, two separate names.' },
        { text: 'Arguments are copied, so the caller never sees changes.', correct: false, why: 'Then `xs.append(1)` inside a function could not change the caller\'s list, but it does.' },
        { text: 'The parameter is an alias for the caller\'s *variable*, so assigning to it changes the caller\'s variable.', correct: false, why: 'That is C++-style pass by reference. In Python, `xs = []` inside the function leaves the caller\'s name untouched.' },
        { text: 'Mutable objects are passed by reference and immutable ones by value.', correct: false, why: 'A common half-truth. Everything is passed the same way; immutable objects simply cannot be mutated, so only rebinding is possible.' },
      ] },
      { type: 'mcq', id: 'mcq-default', prompt: [{ t: 'p', text: 'Why does `def f(x, acc=[])` accumulate values across separate calls?' }], options: [
        { text: 'The default list is created once, when `def` runs, and every call that omits `acc` uses that same list.', correct: true, why: 'Defaults are evaluated once at definition time, so a mutable default is shared state.' },
        { text: 'Python caches the return value of every function.', correct: false, why: 'There is no automatic caching. The shared object is the default list itself.' },
        { text: 'Lists are global variables in Python.', correct: false, why: 'Lists are ordinary objects. This one is reachable from the function object, which lives as long as the function.' },
        { text: '`acc` is not reset because the function has no `return`.', correct: false, why: 'Returning or not makes no difference; the default object persists either way.' },
      ] },
      { type: 'complexity', id: 'mcq-concat-loop', prompt: [{ t: 'p', text: 'What is the time complexity, with $n$ = `len(nums)`?' }],
        code: `result = []
for x in nums:
    result = result + [x]`,
        options: [
          { text: '$O(n)$', correct: false, why: 'True for `result += [x]` or `result.append(x)`, which extend in place. Here a new list is built each time.' },
          { text: '$O(n²)$', correct: true, why: 'Iteration $i$ copies the $i$ elements already in `result` into a new list: $0 + 1 + … + (n − 1) = n(n − 1)/2$ copies.' },
          { text: '$O(n log n)$', correct: false, why: 'Nothing halves or sorts; the copies grow linearly with each iteration.' },
          { text: '$O(1)$', correct: false, why: 'The loop alone runs $n$ times.' },
        ] },
      { type: 'mcq', id: 'mcq-hashable', prompt: [{ t: 'p', text: 'Which of these can be stored in a `set`?' }], options: [
        { text: '`(1, "a", (2, 3))`', correct: true, why: 'A tuple whose elements are all hashable is hashable.' },
        { text: '`[1, 2]`', correct: false, why: 'Lists are mutable, so their hash could change after being stored: Python forbids it.' },
        { text: '`(1, [2])`', correct: false, why: 'Tempting because it is a tuple, but it contains a list, so its value can still change. Hashing it raises `TypeError`.' },
        { text: '`{"a": 1}`', correct: false, why: 'Dicts are mutable and unhashable.' },
      ] },
      { type: 'mcq', id: 'mcq-shallow', prompt: [{ t: 'p', text: '`b = a[:]` where `a = [[1], [2]]`. Then `a[0].append(9)`. What is `b`?' }], options: [
        { text: '`[[1, 9], [2]]`', correct: true, why: 'A slice is a shallow copy: a new outer list holding references to the same inner lists, so mutating an inner list shows through `b`.' },
        { text: '`[[1], [2]]`', correct: false, why: 'That would be true of a deep copy. The shallow copy only protects against changes to the outer list.' },
        { text: '`[[1], [2], 9]`', correct: false, why: '`append` was called on the inner list `a[0]`, not on `a`.' },
        { text: 'It raises an error.', correct: false, why: 'Nothing here is invalid; both lists are ordinary mutable lists.' },
      ] },
    ],
    conceptual: [
      { id: 'con-rebind-mutate', question: 'Explain the difference between rebinding a name and mutating an object, and use it to explain why a function can change a caller\'s list but not a caller\'s integer.',
        modelAnswer: [
          { t: 'p', text: 'Rebinding (`x = …`, including `x += 1` on an immutable type) makes a name refer to a different object; it never changes any object, so other names for the old object see nothing. Mutating (`xs.append`, `xs[i] = …`, `d[k] = …`) changes an object in place, so every name for that object sees it.' },
          { t: 'p', text: 'A function\'s parameter is a new name bound to the caller\'s object. If the object is a list, the function can mutate it, and the caller sees the change because it is the same object. An integer is immutable, so the only thing the function can do is rebind its own parameter, which affects only its local name.' },
        ],
        rubric: ['Defines rebinding as changing which object a name refers to.', 'Defines mutation as changing the object itself, visible through all aliases.', 'States that parameters are bound to the caller\'s objects (no copy).', 'Concludes that immutables can only be rebound, so the caller is unaffected.'] },
      { id: 'con-copy-choice', question: 'When would you use no copy, a shallow copy, or a deep copy of a list of lists? Give the cost of each.',
        modelAnswer: [{ t: 'p', text: 'No copy, $O(1)$, when you only read the data or deliberately want to share changes. A shallow copy, $O(n)$ for $n$ rows, when you need to add, remove or reorder rows independently but will not change the rows themselves: the copy has its own outer list but shares the rows. A deep copy, $O(N)$ for all $N$ elements, when you will change individual cells and need the original untouched, as when exploring a modified board in a search. Often the cheapest correct option is to build only the parts you change.' }],
        rubric: ['No copy is $O(1)$ and shares everything.', 'Shallow copy is $O(n)$ and shares the inner lists.', 'Deep copy is $O(N)$ in the total size and shares nothing mutable.', 'Matches each to a concrete situation.'] },
    ],
    codingExercises: [
      { id: 'ex-make-grid',
        prompt: [{ t: 'p', text: 'Write `make_grid(rows, cols, fill)` returning a grid (a list of lists) in which every row is a separate list object, so changing one cell changes only that cell.' }],
        starterCode: `def make_grid(rows, cols, fill):
    # rows x cols grid of fill, with independent rows.
    pass`,
        solution: `def make_grid(rows, cols, fill):
    return [[fill] * cols for _ in range(rows)]`,
        tests: [
          { input: 'make_grid(2, 3, 0)', expected: '[[0, 0, 0], [0, 0, 0]]' },
          { input: '(lambda g: (g[0].__setitem__(0, 9), g)[1])(make_grid(2, 2, 0))', expected: '[[9, 0], [0, 0]]' },
          { input: 'make_grid(0, 5, 1)', expected: '[]' },
        ] },
      { id: 'ex-safe-append',
        prompt: [{ t: 'p', text: 'This function has a mutable default argument. Fix it so that each call without `bucket` starts from a new empty list, while a caller-provided list is still appended to.' }, { t: 'code', run: false, code: `def collect(item, bucket=[]):
    bucket.append(item)
    return bucket` }],
        starterCode: `def collect(item, bucket=[]):
    bucket.append(item)
    return bucket`,
        solution: `def collect(item, bucket=None):
    if bucket is None:
        bucket = []
    bucket.append(item)
    return bucket`,
        tests: [
          { input: '(collect(1), collect(2))', expected: '([1], [2])' },
          { input: '(lambda b: (collect(3, b), b)[1])([0])', expected: '[0, 3]' },
        ] },
    ],
    masteryChallenge: {
      id: 'memory-and-references/copy-random-list', title: 'Copy a list with random pointers', level: 'medium', patterns: ['hash-counting', 'linked-list'],
      statement: [
        { t: 'p', text: 'Each node of a chain has a value, a `next` reference to the following node (or `None`), and a `random` reference to *any* node in the chain (or `None`):' },
        { t: 'code', run: false, code: `class Node:
    def __init__(self, val, next=None, random=None):
        self.val = val
        self.next = next
        self.random = random` },
        { t: 'p', text: 'Write `copy_random_list(head)` that returns the head of a **deep copy**: a new node for every original node, with every `next` and `random` reference pointing at the corresponding *new* node. No reference in the copy may point into the original chain.' },
      ],
      examples: [
        { input: 'values 7 → 13 → 11; randoms: 7 → None, 13 → 7, 11 → 13', output: 'a new chain 7 → 13 → 11 whose 13 points to the new 7 and whose 11 points to the new 13' },
        { input: 'head = None', output: 'None' },
        { input: 'a single node whose random points to itself', output: 'a single new node whose random points to the new node' },
      ],
      constraints: ['0 ≤ number of nodes ≤ 10⁴', 'Values may repeat, so a node cannot be identified by its value.'],
      hints: [
        'Creating the new nodes and their `next` links is easy. The hard part is `random`: given an original node\'s `random`, which *new* node should the copy point to?',
        'Values repeat, so you cannot look nodes up by value. What uniquely identifies a node?',
        'Its identity. Your `Node` objects are hashable by identity, so a dict can map each original node to its copy.',
      ],
      bruteForce: {
        idea: 'Copy the nodes into a list in order. For each original `random`, find its position by scanning the originals with `is`, then point to the copy at that position.',
        code: `def copy_random_list(head):
    originals = []
    node = head
    while node:
        originals.append(node)
        node = node.next
    copies = [Node(o.val) for o in originals]
    for i in range(len(copies) - 1):
        copies[i].next = copies[i + 1]
    for i, o in enumerate(originals):
        if o.random is not None:
            for j, other in enumerate(originals):
                if other is o.random:          # identity, not value
                    copies[i].random = copies[j]
                    break
    return copies[0] if copies else None`,
        time: '$O(n²)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Two passes with a dict from original node to new node. Pass 1 creates every copy. Pass 2 wires `next` and `random` by looking up the originals\' targets.',
        code: `def copy_random_list(head):
    clone = {}                     # original node -> its copy
    node = head
    while node:
        clone[node] = Node(node.val)
        node = node.next
    node = head
    while node:
        clone[node].next = clone.get(node.next)       # None maps to None
        clone[node].random = clone.get(node.random)
        node = node.next
    return clone.get(head)`,
        time: '$O(n)$ average', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Identity is the right key.** Values can repeat, so two different nodes with value 7 must map to two different copies. `Node` defines no `__eq__`, so its hash and equality come from identity: the dict maps *this object* to *its copy*, exactly as `deep_copy`\'s memo did with `id`. If `Node` defined value-based `__eq__`, it would become unhashable and this would fail loudly rather than silently mixing nodes up.' },
        { t: 'p', text: '**Every reference in the copy points into the copy.** After pass 1, `clone` has an entry for every original node. In pass 2, each original `next` or `random` is either `None` or some original node; `clone.get` turns it into `None` or that node\'s copy, never an original. Two passes are needed because a `random` can point *forward* to a node whose copy would not exist yet in a single pass.' },
        { t: 'p', text: '**Cost:** each pass visits $n$ nodes and does $O(1)$ average dict work per node: $O(n)$ time and $O(n)$ space for the dict. An $O(1)$-extra-space method exists that interleaves copies into the original chain; it is a linked-list surgery exercise for [Chapter 16](#linked-lists).' },
      ],
    },
  },

  // M — summary sheet
  summary: {
    keyIdeas: [
      'Names refer to objects. **Assignment binds a name; it never copies an object**, so `b = a` is $O(1)$ and creates an alias.',
      '`is` asks "same object?"; `==` asks "equal values?". Use `is` only for `None` and true identity checks.',
      'Immutable: int, float, bool, str, tuple, frozenset, bytes, None. Mutable: list, dict, set, bytearray, most custom objects.',
      '**Rebinding** (`x = …`) changes what a name refers to; **mutating** (`append`, `x[i] = …`) changes the object, and every alias sees it.',
      'On lists, `a += b` mutates in place; `a = a + b` builds a new list. They differ in effect *and* cost.',
      'Arguments are passed **by object reference**: functions can mutate the caller\'s objects but cannot rebind the caller\'s names.',
      'Shallow copy ($O(n)$) shares inner objects; deep copy ($O(N)$) shares nothing mutable. Copy only what you will change.',
      'Traps: `[[0] * m] * n`, mutable defaults, removing while iterating, storing `path` instead of `path[:]`.',
      'Dict keys and set members must be **hashable**: immutable all the way down. Custom objects hash by identity.',
    ],
    complexity: [
      { operation: '`b = a`, passing an argument', worst: '$O(1)$', space: '$O(1)$', why: 'One reference copied.' },
      { operation: 'Shallow copy', worst: '$O(n)$', space: '$O(n)$', why: 'Copies $n$ references.' },
      { operation: 'Deep copy', worst: '$O(N)$', space: '$O(N)$', why: 'Copies every reachable object.' },
      { operation: '`a = a + b` in a loop', worst: '$O(n²)$ total', space: '$O(n)$', why: 'A new list every iteration.' },
    ],
    templates: [
      { id: 'tpl-grid', title: 'A grid with independent rows', code: `grid = [[0] * cols for _ in range(rows)]` },
      { id: 'tpl-none-default', title: 'Mutable default, done right', code: `def f(x, acc=None):
    if acc is None:
        acc = []
    acc.append(x)
    return acc` },
      { id: 'tpl-identity-map', title: 'Map original objects to copies', code: `clone = {}                     # object -> its copy (identity-keyed)
for obj in originals:
    clone[obj] = make_copy(obj)
for obj in originals:
    clone[obj].link = clone.get(obj.link)` },
    ],
  },

  flashcards: [
    { id: 'fc-assign', front: 'What does `b = a` copy?', back: 'One reference. `a` and `b` now name the same object; nothing is copied.' },
    { id: 'fc-is-eq', front: '`is` versus `==`?', back: '`is`: the same object (identity). `==`: equal values. Use `is` for `None`.' },
    { id: 'fc-mutable', front: 'Name four mutable and four immutable built-in types.', back: 'Mutable: list, dict, set, bytearray. Immutable: int, str, tuple, frozenset (also float, bool, bytes, None).' },
    { id: 'fc-rebind', front: 'Rebinding versus mutating?', back: 'Rebinding points a name at another object. Mutating changes the object itself, visible through every alias.' },
    { id: 'fc-pass', front: 'How does Python pass arguments?', back: 'By object reference: the parameter is bound to the caller\'s object. Mutation is visible to the caller; rebinding is not.' },
    { id: 'fc-grid', front: 'Why is `[[0] * 3] * 3` a bug?', back: 'The outer list holds three references to one row. Use `[[0] * 3 for _ in range(3)]`.' },
    { id: 'fc-default', front: 'When is a default argument evaluated?', back: 'Once, when `def` runs. Use `None` for mutable defaults.' },
    { id: 'fc-copy', front: 'Shallow versus deep copy?', back: 'Shallow: new container, same inner objects, $O(n)$. Deep: everything mutable copied, $O(N)$.' },
    { id: 'fc-iadd', front: '`a += b` versus `a = a + b` for lists?', back: '`+=` extends the same list in place (aliases see it). `a + b` builds a new list and rebinds `a`.' },
    { id: 'fc-hashable', front: 'Why can\'t a list be a dict key?', back: 'Its value, and so its hash, could change after it is stored, making it unfindable. Use a tuple or string.' },
  ],
};
