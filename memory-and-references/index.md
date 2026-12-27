---
title: "Memory, References and Mutability in Python"
description: "How Python names, objects and references work: is vs ==, aliasing, shallow vs deep copy and the mutable default argument trap. 5 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/memory-and-references/
chapter: 3
part: "Foundations"
label: Essential
prerequisites: ["how-programs-run"]
updated: 2026-12-25
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Memory, References and Mutability in Python

Names, objects, aliasing and why mutation surprises people.

Chapter 3 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Explain the Python model exactly: **names** refer to **objects**, and assignment binds a name without copying anything.
- Tell **identity** (`is`, `id`) from **equality** (`==`), and know when each is the right test.
- Classify the built-in types as **mutable** or **immutable**, and tell *rebinding* a name from *mutating* an object.
- Predict the effects of **aliasing**, including the `[[0] * m] * n` grid trap and mutable default arguments.
- Explain how arguments are passed (**by object reference**) and use that to predict what a function can change for its caller.
- Choose between no copy, a **shallow** copy and a **deep** copy, and state what each costs.
- Explain why `dict` keys and `set` members must be **hashable**, and how that ties to immutability.
- Describe how CPython frees memory: reference counting plus a cycle collector. [Advanced]

**Builds on:**

- [How Programs Run: The Machine Model](https://sanoy24.github.io/dsa-academy-site/how-programs-run/index.md): Memory as numbered bytes, and a **reference** (pointer) as a stored address. This chapter shows that every Python variable is one.

## Introduction

Two flatmates share one fridge. One of them calls it "the fridge"; the other calls it "the big white thing". If either of them puts milk in it, the milk is there for both, because there is only one fridge with two names.

Python variables work exactly like those names. A variable does not *contain* a list; it **refers to** a list object that lives somewhere in memory. Write `b = a` and you have not made a second list; you have given the same list a second name. Change the list through one name and the other name sees the change.

```python
a = [1, 2, 3]
b = a
b.append(4)
print(a)
```

Most people new to Python expect `[1, 2, 3]`.

**Predict:** What does this print?

**Answer:** [1, 2, 3, 4]. `[1, 2, 3, 4]`. `a` and `b` are two names for one list object, so appending through `b` changes the only list there is.

This one idea explains a whole family of bugs: grids where changing one cell changes a whole column, functions that "secretly" change their arguments, default values that remember previous calls, and backtracking code that returns a list of identical empty lists. It is also the foundation for linked lists, trees and graphs, which are nothing but objects referring to other objects.

## Names, objects and assignment

Everything a Python program works with is an **object**: an integer, a string, a list, a function. Each object lives at some place in memory and has three things: an **identity** (where it is; it never changes while the object exists), a **type** (what it is), and a **value** (what it holds).

A **name** (a variable) is a label attached to an object. Internally it is a reference: the stored address of the object, as in [Chapter 2](https://sanoy24.github.io/dsa-academy-site/how-programs-run/index.md). The statement `x = expression` does two things:

1. Evaluate the right side to get an object (perhaps a new one, perhaps an existing one).
2. Make the name `x` refer to that object. Whatever `x` referred to before is not touched.

Assignment **never copies an object**. `b = a` copies one reference, which is why it is `O(1)` even if `a` is a list of a million elements. The same holds for every other way a name gets bound: a function parameter, a `for` loop variable, an element stored in a list, a key or value in a dict.

> **Containers hold references too**
>
> A list does not contain its elements; it contains references to them ([Chapter 2](https://sanoy24.github.io/dsa-academy-site/how-programs-run/index.md) showed why: equal-sized slots make indexing `O(1)`). So `outer = [inner, inner]` holds two references to *one* list, and `nums[0] = x` stores a reference to the object `x` refers to.

## Identity versus equality: `is` and `==`

Two different questions can be asked about two references:

`id(x)` returns a number identifying the object, unique among objects that exist at the same time. `a is b` means `id(a) == id(b)`.

| Question | Operator | How it is answered | Cost |
| --- | --- | --- | --- |
| Are these the **same object**? | `a is b` | compare the two references (addresses) | `O(1)` |
| Do these objects have **equal values**? | `a == b` | ask the objects to compare their contents | up to `O(n)` for containers |

```python
a = [1, 2, 3]
b = a            # same object, second name
c = [1, 2, 3]    # a new object with an equal value

print(a == b, a is b)   # True True
print(a == c, a is c)   # True False
```

`c` looks like `a` but is a separate object: changing `c` would never affect `a`.

Use `==` whenever you care about values, which is almost always. Use `is` for the questions that really are about identity: `x is None` (there is exactly one `None` object), and "is this the very same node?" when walking linked structures.

> **Counterexample: `is` on numbers and strings**
>
> CPython reuses some objects for speed: small integers from −5 to 256, and many short strings. So `x = 7; y = 7; x is y` is `True`, which tempts people to write `if count is 7`. But two equal larger values, such as two results of `int("1000")`, are typically different objects, so `is` is `False` while `==` is `True`. Which values get reused is an implementation detail that changes between versions. Never use `is` to compare numbers or strings; recent Pythons even warn about `is` with a literal.

## Mutable and immutable objects

An object is **mutable** if its value can change after it is created, and **immutable** if it cannot. The identity never changes either way.

The built-in types, by mutability.

| Immutable | Mutable |
| --- | --- |
| `int`, `float`, `bool`, `complex` | `list` |
| `str` | `dict` |
| `tuple` | `set` |
| `frozenset`, `bytes`, `None` | `bytearray`, and most objects of your own classes |

This gives two different things that both look like "changing a variable", and keeping them apart is the key to this chapter.

- **Rebinding** makes a *name* refer to a different object: `x = x + 1`, `s = s + "!"`, `nums = []`. Other names for the old object are unaffected, because the old object did not change.
- **Mutating** changes an *object* in place: `nums.append(5)`, `nums[0] = 9`, `d["k"] = 1`, `s.add(3)`. Every name for that object sees the change, because there is still only one object.

Immutable objects can only be "changed" by building a new object and rebinding, which is why `x += 1` on an integer can never affect another variable that referred to the old integer. With immutable objects, aliasing is harmless: if nobody can change the object, it does not matter how many names share it.

### The special case: `+=`

`a += b` *asks the object* to update itself in place if it knows how, and otherwise falls back to `a = a + b`. Lists know how: `nums += [4]` extends the same list, exactly like `nums.extend([4])`, so aliases see it. Integers, strings and tuples do not, so `+=` builds a new object and rebinds.

```python
a = [1, 2]
b = a
a += [3]        # mutates: same object
print(b)        # [1, 2, 3]

a = a + [4]     # builds a new list and rebinds a
print(b)        # [1, 2, 3]: b still refers to the old list
print(a)        # [1, 2, 3, 4]
```

For lists, `a += x` and `a = a + x` are *not* the same thing.

There is a cost difference too: `a += x` on a list copies only the new elements, `O(len(x))` amortized, while `a = a + x` builds a whole new list, `O(len(a) + len(x))`. Inside a loop, the second is quadratic.

## Aliasing: one object, many names

Two or more references to the same mutable object are **aliases**. Aliasing is not a bug in itself; it is how Python shares data cheaply. It becomes a bug when you *think* you have separate objects but do not. The classic case is building a grid.

```python
grid = [[0] * 3] * 3      # looks like a 3 x 3 grid of zeros
grid[0][0] = 9
print(grid)               # [[9, 0, 0], [9, 0, 0], [9, 0, 0]]
```

Setting one cell changed a whole column.

`[0] * 3` builds one row. Multiplying a list by 3 repeats its *references*, so `[row] * 3` is an outer list holding three references to the **same** row. `grid[0][0] = 9` mutates that one row, and all three slots show it. The inner `[0] * 3` is fine only because integers are immutable: three references to one `0` can never disagree.

```python
grid = [[0] * 3 for _ in range(3)]   # a new row on every iteration
grid[0][0] = 9
print(grid)               # [[9, 0, 0], [0, 0, 0], [0, 0, 0]]
```

The fix: the comprehension evaluates `[0] * 3` afresh each time, creating three distinct rows.

### Mutating a list while looping over it

A `for` loop over a list walks it by index. Removing elements during the loop shifts the remaining elements left under the loop's feet, so it skips some.

```python
nums = [2, 4, 6, 8]
for x in nums:
    if x % 2 == 0:
        nums.remove(x)
print(nums)               # [4, 8], not []
```

Position 0: 2 is removed and 4 shifts to position 0. The loop moves on to position 1, which now holds 6. 4 was never examined.

Build a new list instead (`nums = [x for x in nums if x % 2 != 0]`), or loop over a copy (`for x in nums[:]`), or use the two-pointer method in Practice, which works in place in `O(n)`.

## How arguments are passed

When you call `f(nums)`, the parameter inside `f` is bound to the **same object** the caller passed. Nothing is copied. This is called **call by object reference** (or call by sharing). Its consequences follow directly from the rules above:

- If the function **mutates** the object (`xs.append(1)`, `xs[0] = 0`, `xs.sort()`), the caller sees the change: it is the same object.
- If the function **rebinds** its parameter (`xs = [0]`, `n = n + 1`), only the function's local name changes. The caller's name still refers to the original object.

```python
def change(xs, n):
    xs.append(n)      # mutates the caller's list
    n = n + 1         # rebinds the local name n only
    xs = [0]          # rebinds the local name xs only
    xs.append(99)     # mutates the new local list

nums, k = [1], 5
change(nums, k)
print(nums, k)        # [1, 5] 5
```

Only the first line inside `change` has an effect the caller can see.

> **Neither "by value" nor "by reference"**
>
> **Not by value:** if Python copied arguments, `xs.append(n)` would change only a copy, and `nums` would stay `[1]`. It became `[1, 5]`.
>
> **Not by reference** (in the C++ sense, where the parameter *is* the caller's variable): then `xs = [0]` would make the caller's `nums` refer to `[0]`. It did not. This is also why a Python function cannot swap two of its caller's variables: `def swap(a, b): a, b = b, a` only swaps the local names.

Passing an argument is therefore `O(1)` whatever its size, which is why Python can pass huge lists around freely. The price is responsibility: a function that mutates its input should say so, and Python's convention is that such functions return `None` (as `list.sort()` does) so nobody mistakes them for functions that return a new object (as `sorted()` does).

## Shallow and deep copies

When you genuinely need an independent object, you copy. There are two depths.

- A **shallow copy** creates a new outer container holding the *same references* as the original: `a[:]`, `list(a)`, `a.copy()`, `dict(d)`, `copy.copy(x)`. Cost: `O(n)` for `n` top-level elements.
- A **deep copy** creates a new outer container *and* recursively copies every mutable object inside it: `copy.deepcopy(x)`. Cost: `O(N)` for `N` objects in the whole structure.

```python
import copy

grid = [[1, 2], [3, 4]]
shallow = grid[:]               # new outer list, same row objects
deep = copy.deepcopy(grid)      # new outer list, new rows

grid[0].append(99)              # mutate a row
grid.append([5, 6])             # mutate the outer list

print(shallow)   # [[1, 2, 99], [3, 4]]: shares the rows
print(deep)      # [[1, 2], [3, 4]]: fully independent
```

The shallow copy is protected from changes to the *outer* list, not to the objects inside it.

For a list of immutable values (numbers, strings, tuples of numbers), a shallow copy is already fully independent, because there is nothing inside that could change. Reach for `deepcopy` only when the elements themselves are mutable, and remember it is the most expensive option.

> **Choosing**
>
> - Only reading the data? **No copy.** Pass the reference.
> - Need to add, remove or reorder elements without affecting the caller, and the elements are immutable? **Shallow copy.**
> - Need to change nested mutable parts independently? **Deep copy**, or better, build the new structure directly.

`copy.deepcopy` also handles structures where one object appears in several places, or where an object eventually contains itself (a *cycle*). It remembers every object it has already copied, keyed by `id`, and reuses that copy instead of copying again or recursing forever. Practice problem *Deep copy with sharing* asks you to build exactly this.

## Mutable default arguments

A default value is evaluated **once**, when the `def` statement runs, not each time the function is called. Every call that uses the default receives the *same object*. With an immutable default (`n=0`, `name=""`, `None`) that is harmless. With a mutable one it is a famous bug.

```python
def add_item(item, items=[]):      # one list, created at def time
    items.append(item)
    return items

print(add_item("a"))   # ['a']
print(add_item("b"))   # ['a', 'b']: the same list again
```

The second call "remembers" the first.

```python
def add_item(item, items=None):
    if items is None:
        items = []                     # a new list on every call
    items.append(item)
    return items
```

The standard fix: use `None` as the default and create the object inside the function.

Here `items is None` is the correct use of `is`: we are asking whether the argument is *the* `None` object, not whether it equals something.

## Why dict keys must be immutable

A `dict` or `set` finds an item by computing a number from it, its **hash**, and looking in the one place that number points to ([Chapter 1](https://sanoy24.github.io/dsa-academy-site/intro-to-dsa/index.md) sketched this; [Chapter 20](https://sanoy24.github.io/dsa-academy-site/hashing-internals/index.md) builds it). That only works if an object's hash never changes while it is stored. If you could put a list in a set and then append to it, its hash would change and the set would look in the wrong place: the item would be inside the set but impossible to find.

So Python allows only **hashable** objects as keys and set members. The built-in immutable types are hashable; the built-in mutable types are not.

```python
seen = set()
seen.add((1, 2))          # fine: a tuple of ints is hashable
seen.add("ab")            # fine
seen.add([1, 2])          # TypeError: unhashable type: 'list'
hash(([1], 2))            # TypeError: a tuple is hashable only if everything in it is
```

When you need a list-like key, convert it: `tuple(xs)`, or `"".join(chars)` for characters.

Objects of your own classes are hashable by default, and their hash is based on **identity**: two different `Node` objects are different keys even if their fields are equal. That is exactly what you want when mapping "this node" to "its copy" (the mastery challenge). If a class defines `__eq__` to compare values, Python sets its `__hash__` to `None`, making it unhashable unless you also define `__hash__` consistently.

## How Python frees memory

*Advanced/Optional*

You never free memory yourself in Python. CPython keeps a **reference count** in every object: how many references currently point to it. Binding a name, storing the object in a list or passing it to a function adds one; rebinding the name, removing it from the list or returning from the function subtracts one. When the count reaches zero, nothing can reach the object any more, so it is freed immediately.

Reference counting alone cannot free a **cycle**: two objects that refer to each other (`a.other = b; b.other = a`) keep each other's counts at one or more even after every outside name is gone. CPython therefore also runs a **cycle collector** (the `gc` module) from time to time, which finds groups of objects reachable only from each other and frees them.

- `sys.getrefcount(x)` shows the count (one higher than you expect, because passing `x` to the function adds a reference).
- `sys.getsizeof(x)` shows the size of one object only. For a list it counts the array of references, not the objects they point to, so `sys.getsizeof([big_string])` is small.
- `del x` removes a *name*, not an object. The object is freed only if that was its last reference.

For algorithm analysis the practical lesson is this: memory you can still reach is memory you are still using. A dict that keeps growing with entries you no longer need is an `O(n)` space cost even if you never look at them again.

## See it

```text
directed graph, nodes: a, b, L, c, L2
a -> L
b -> L
c -> L2
highlighted nodes: L
```

After `a = [1, 2, 3]; b = a; c = [1, 2, 3]`: `a` and `b` refer to one list object `L`; `c` refers to a separate, equal list `L2`. `a is b` is `True`; `a is c` is `False`; all three are `==`.

```text
directed graph, nodes: grid, row
grid -> row (×3)
highlighted nodes: row
```

The trap `grid = [[0] * 3] * 3`: all three slots of the outer list refer to the *same* row object (the arrow marked ×3). Writing `grid[0][0]` changes what every "row" shows.

```text
directed graph, nodes: grid, r0, r1, cp
grid -> r0
grid -> r1
cp -> r0
cp -> r1
highlighted nodes: r0, r1
```

A shallow copy `cp = grid[:]` is a new outer list whose slots refer to the *same* rows `r0` and `r1`. Appending to `grid` does not affect `cp`; appending to a row affects both.

## The code

### Listing 1: Rebinding versus mutating

```python
a = [1, 2, 3]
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
print(x, y)           # 10 11
```

- Lines 1–3: One list object, two names. `is` compares identities, so it is `True`.
- Lines 5–6: `append` mutates the object. There is only one object, so `a` shows the change too.
- Lines 8–10: Assignment to `b` rebinds the name. The list `a` refers to is untouched, and the two names now refer to different objects.
- Lines 12–15: The same steps with an int behave differently only because an int cannot be mutated: `y += 1` has no in-place option, so it creates a new object and rebinds `y`.

### Listing 2: The grid trap and its fix

```python
rows, cols = 3, 3

bad = [[0] * cols] * rows
print(bad[0] is bad[1])         # True: one row, three references

good = [[0] * cols for _ in range(rows)]
print(good[0] is good[1])       # False: three separate rows

bad[1][2] = 7
good[1][2] = 7
print(bad)    # [[0, 0, 7], [0, 0, 7], [0, 0, 7]]
print(good)   # [[0, 0, 0], [0, 0, 7], [0, 0, 0]]
```

- Lines 3–4: `[row] * rows` repeats the *reference* to one row. `is` proves the rows are the same object.
- Lines 6–7: A comprehension runs its expression once per iteration, so `[0] * cols` creates a fresh row each time.
- Lines 9–12: The same assignment shows the difference: in `bad`, changing "one" cell changes column 2 of every row.

### Listing 3: What a function can change for its caller

```python
def append_one(xs):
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
print(nums)               # [0, 0, 0]
```

- Lines 1–2: The parameter `xs` and the caller's `nums` refer to one object, so mutating through `xs` is visible outside.
- Lines 4–5: Assigning to `xs` points the local name at a new list. The caller's name is a different name and is not affected.
- Lines 7–8: `xs[:] = ...` is not assignment to the name; it replaces the *contents* of the object `xs` refers to. Use it when a function must replace a list's contents for its caller.
- Lines 10–18: The output confirms each rule. If you can say which of the three each call is, you understand argument passing.

### Listing 4: Shallow and deep copies

```python
import copy

original = {"name": "ana", "tags": ["admin"]}
alias = original
shallow = dict(original)        # or original.copy()
deep = copy.deepcopy(original)

original["name"] = "bea"        # rebinds a key in the outer dict
original["tags"].append("dev")  # mutates the inner list

print(alias)    # {'name': 'bea', 'tags': ['admin', 'dev']}
print(shallow)  # {'name': 'ana', 'tags': ['admin', 'dev']}
print(deep)     # {'name': 'ana', 'tags': ['admin']}
```

- Line 4: Not a copy at all: a second name for the same dict.
- Line 5: A new dict whose values are the *same objects*: the same string `"ana"` and the same `tags` list.
- Line 6: A new dict with a new `tags` list. Strings are immutable, so `deepcopy` may share them safely.
- Lines 8–9: Two different kinds of change: storing a new value under `"name"` changes the outer dict; `append` changes the inner list.
- Lines 11–13: The alias sees both changes. The shallow copy has its own outer dict, so it keeps `"ana"`, but shares the list. The deep copy shares nothing mutable.

### Listing 5: Fixing a mutable default argument

```python
def add_item_buggy(item, items=[]):
    items.append(item)
    return items

def add_item(item, items=None):
    if items is None:
        items = []
    items.append(item)
    return items

print(add_item_buggy("a"), add_item_buggy("b"))   # ['a', 'b'] ['a', 'b']
print(add_item("a"), add_item("b"))               # ['a'] ['b']
```

- Line 1: The `[]` is evaluated once, when `def` runs. Every call that omits `items` gets that one list.
- Lines 5–7: `None` is immutable, so sharing it is harmless. A new list is created inside the body, on every call that needs one.
- Line 11: Both calls return the *same* list object, so `print` shows its final state twice: `['a', 'b']` both times.

## What it costs

| Operation | Best | Average | Worst | Space | Why |
| --- | --- | --- | --- | --- | --- |
| Assignment `b = a` | `O(1)` | – | `O(1)` | `O(1)` | Copies one reference, never the object, whatever its size. |
| Passing an argument | `O(1)` | – | `O(1)` | `O(1)` | The parameter is bound to the caller's object: one reference. |
| `a is b`, `id(a)` | `O(1)` | – | `O(1)` | `O(1)` | Compares or returns an identity; contents are never looked at. |
| `a == b` for lists of length `n` | `O(1)` | – | `O(n)` | `O(1)` | Different lengths or a difference at index 0 ends it at once; equal lists must compare every element. (Nested containers compare recursively, so the true worst case is their total size.) |
| Shallow copy `a[:]`, `list(a)`, `a.copy()` | `O(n)` | – | `O(n)` | `O(n)` | A new container with all `n` references copied into it; the elements themselves are shared. |
| `copy.deepcopy(x)` | `O(N)` | – | `O(N)` | `O(N)` | Visits and copies every one of the `N` objects reachable from `x`, keeping a memo dict of what it has copied. |
| `a += b` (lists) | – | `O(len(b))` amortized | `O(len(a) + len(b))` | `O(len(b))` | Extends in place; occasionally the list must move to a bigger block of memory (Chapter 13). No new list is built. |
| `a = a + b` (lists) | `O(len(a) + len(b))` | – | `O(len(a) + len(b))` | `O(len(a) + len(b))` | Builds a new list and copies both into it, every time. In a loop this is quadratic. |

The two rows that matter most in practice: assignment and argument passing are free, and copies are not. When an analysis says "`O(1)` extra space", check that nothing in the loop slices, copies or concatenates.

## Worked examples

### Tracing names and objects

Track which object each name refers to. What is printed?

```python
p = [0, 0]
q = p
p[0] = 5
q = [7, 7]
q[1] = 8
print(p, q)
```

**Step 1.** `p = [0, 0]`: create list object A, holding `[0, 0]`. `p` → A.

**Step 2.** `q = p`: `q` → A as well. One object, two names.

**Step 3.** `p[0] = 5`: mutate A. A is now `[5, 0]`, seen through both names.

```text
array: [5, 0]
p q -> index 0
```

**Step 4.** `q = [7, 7]`: create list object B and rebind `q` → B. A is untouched; `p` still → A.

**Step 5.** `q[1] = 8`: mutate B to `[7, 8]`. A is unaffected. Output: `[5, 0] [7, 8]`.

**Takeaway:** Keep two columns in your head: names and objects. Assignment to a name moves an arrow; `x[i] = …` and methods like `append` change an object.

### What a function did to its arguments

What is printed?

```python
def f(xs, n, s):
    xs.append(n)
    n += 1
    s += "!"
    xs = xs + [n]
    return xs

a, k, t = [1], 10, "hi"
r = f(a, k, t)
print(a, k, t, r)
```

**Step 1.** On entry, the parameters are bound to the caller's objects: `xs` → the list `a` refers to, `n` → 10, `s` → `"hi"`.

**Step 2.** `xs.append(n)` mutates the shared list: it is now `[1, 10]`, and the caller's `a` sees it.

**Step 3.** `n += 1`: ints are immutable, so this creates 11 and rebinds the *local* `n`. The caller's `k` still refers to 10. Likewise `s += "!"` creates `"hi!"` and rebinds the local `s`; `t` is still `"hi"`.

**Step 4.** `xs = xs + [n]` builds a *new* list `[1, 10, 11]` and rebinds the local `xs` to it. The caller's list is unchanged from here on.

**Step 5.** The function returns the new list. Output: `[1, 10] 10 hi [1, 10, 11]`.

**Takeaway:** Only mutation crosses the function boundary. `+=` on an immutable type and `x = x + …` on any type rebind locally and are invisible to the caller.

### The backtracking aliasing bug

This is meant to return every prefix of `nums`: for `[1, 2]`, `[[1], [1, 2]]`. What does it actually return, and why?

```python
def prefixes(nums):
    result = []
    path = []
    for x in nums:
        path.append(x)
        result.append(path)
    return result

print(prefixes([1, 2]))
```

**Step 1.** Iteration 1: `path` becomes `[1]`, and `result.append(path)` stores a *reference to the `path` list*, not a snapshot of its current value.

**Step 2.** Iteration 2: `path` becomes `[1, 2]`. `result` now holds two references to the same list: `result[0] is result[1]` is `True`.

```text
array: [path, path]
result[0] -> index 0
result[1] -> index 1
```

**Step 3.** Printing shows the list's *final* state through both references: `[[1, 2], [1, 2]]`. In real backtracking code, `path` is usually emptied again at the end, so the output becomes a list of identical empty lists, which is even more confusing.

**Step 4.** Fix: store a snapshot. `result.append(path[:])` (or `list(path)`) appends a new shallow copy, which later changes to `path` cannot reach. Output: `[[1], [1, 2]]`.

**Step 5.** Cost of the fix: each snapshot copies the current path, so the total is `1 + 2 + … + n = O(n²)` for `n` prefixes. That is not waste: the output itself contains `n(n + 1)/2` numbers, and no method can produce it faster than it can be written down.

**Takeaway:** When you store a mutable object you are still changing, store a copy. This exact bug appears in nearly every first attempt at subsets and permutations ([Backtracking](https://sanoy24.github.io/dsa-academy-site/backtracking/index.md)).

### The tuple that changes and raises an error

Tuples are immutable. What happens here, and what is `t` afterwards?

```python
t = ([1, 2], 3)
try:
    t[0] += [4]
except TypeError as e:
    print("error:", e)
print(t)
```

**Step 1.** The tuple holds two references: to a list and to the int 3. The tuple is immutable, meaning those *references* can never change. The list they point to is still mutable.

**Step 2.** `t[0] += [4]` runs in two steps, as for any augmented assignment to an item: first `result = t[0].__iadd__([4])`, then `t[0] = result`.

**Step 3.** Step 1 succeeds: the list knows how to extend itself in place, so it becomes `[1, 2, 4]` and returns itself.

**Step 4.** Step 2 fails: storing into a tuple slot is not allowed, so Python raises `TypeError: 'tuple' object does not support item assignment`. But the list has *already* been mutated.

**Step 5.** Output: `error: 'tuple' object does not support item assignment`, then `([1, 2, 4], 3)`. The operation both raised an error and had its effect. `t[0].append(4)` or `t[0].extend([4])` would have done the same mutation without the error, because they never try to store into the tuple.

**Takeaway:** An immutable container fixes *which* objects it refers to, not the values of those objects. That is also why `([1], 2)` is unhashable: a tuple is only as immutable as everything inside it.

## Mistakes and edge cases

### `[[0] * m] * n` for a grid

Creates `n` references to one row. Use `[[0] * m for _ in range(n)]`. The same trap appears as `[[]] * n` and `[set()] * n`; `[0] * n` is fine because ints are immutable.

### Mutable default arguments

`def f(x, seen=set())` shares one set across every call that uses the default. Use `None` as the default and create the object inside the function.

### "`is` is a faster `==`"

They answer different questions. `is` asks "the same object?", and for numbers and strings the answer depends on caching details. Use `is` only with `None` and when you really mean identity, such as comparing nodes.

### `x = x.sort()` and `x = x.append(1)`

Methods that mutate in place return `None` by convention, so this sets `x` to `None`. Either mutate (`x.sort()`) or build a new object (`x = sorted(x)`), not both.

### Removing items while iterating

Removing from a list inside `for x in that_list` skips the element after each removal. For a dict or set it is worse: changing its size during iteration raises `RuntimeError`. Iterate over a copy (`list(d)`) or build a new container.

### Saying "Python passes by reference"

Interviewers ask this to test precision. The accurate answer: arguments are passed by object reference. The function receives references to the caller's objects, so mutation is visible to the caller and rebinding is not. Back it up with a two-line example of each.

### Returning an alias to internal state

A class method `def items(self): return self._items` hands the caller a reference to the internal list, which they can then mutate. In design questions, return a copy (`list(self._items)`) or an immutable view (`tuple(...)`), and say why.

## Summary

- Names refer to objects. **Assignment binds a name; it never copies an object**, so `b = a` is `O(1)` and creates an alias.
- `is` asks "same object?"; `==` asks "equal values?". Use `is` only for `None` and true identity checks.
- Immutable: int, float, bool, str, tuple, frozenset, bytes, None. Mutable: list, dict, set, bytearray, most custom objects.
- **Rebinding** (`x = …`) changes what a name refers to; **mutating** (`append`, `x[i] = …`) changes the object, and every alias sees it.
- On lists, `a += b` mutates in place; `a = a + b` builds a new list. They differ in effect *and* cost.
- Arguments are passed **by object reference**: functions can mutate the caller's objects but cannot rebind the caller's names.
- Shallow copy (`O(n)`) shares inner objects; deep copy (`O(N)`) shares nothing mutable. Copy only what you will change.
- Traps: `[[0] * m] * n`, mutable defaults, removing while iterating, storing `path` instead of `path[:]`.
- Dict keys and set members must be **hashable**: immutable all the way down. Custom objects hash by identity.

### Templates

#### A grid with independent rows

```python
grid = [[0] * cols for _ in range(rows)]
```

#### Mutable default, done right

```python
def f(x, acc=None):
    if acc is None:
        acc = []
    acc.append(x)
    return acc
```

#### Map original objects to copies

```python
clone = {}                     # object -> its copy (identity-keyed)
for obj in originals:
    clone[obj] = make_copy(obj)
for obj in originals:
    clone[obj].link = clone.get(obj.link)
```

## Practice problems

### Reverse a list in place

- Level: beginner
- Patterns: Two pointers
- On the page: https://sanoy24.github.io/dsa-academy-site/memory-and-references/#pr-memory-and-references-reverse-in-place

Write `reverse_in_place(nums)` that reverses the list `nums` **in place**: the caller's list object must end up reversed, and the function returns `None`. Do not use `reverse()`, `reversed()` or slicing with a negative step.

Then explain why `nums = nums[::-1]` inside the function would not work.

#### Examples

```text
nums = [1, 2, 3, 4]
=> nums becomes [4, 3, 2, 1]

nums = [7]
=> nums stays [7]

nums = []
=> nums stays []
```

#### Constraints

- 0 ≤ len(nums) ≤ 10⁵
- Use `O(1)` extra space for the optimized version.

#### Hints

1. The first and last elements must swap places. Then the second and second-to-last.
2. Use two indices, one from each end, moving towards each other. When should they stop?

#### Brute force

Build a reversed copy, then write its values back into the original list one by one, so the caller's object changes.

```python
def reverse_in_place(nums):
    backwards = []
    for i in range(len(nums) - 1, -1, -1):
        backwards.append(nums[i])
    for i in range(len(nums)):
        nums[i] = backwards[i]       # mutate the caller's list
```

Time: `O(n)`. Space: `O(n)` for the copy.

#### Optimized solution

Two pointers: swap `nums[i]` and `nums[j]`, then move both inward until they meet.

```python
def reverse_in_place(nums):
    i, j = 0, len(nums) - 1
    while i < j:
        nums[i], nums[j] = nums[j], nums[i]
        i += 1
        j -= 1
```

Time: `O(n)`. Space: `O(1)`.

#### Why it works

**Invariant:** before each loop test, positions outside `[i, j]` already hold their final values: position `p` holds what was originally at `n − 1 − p`. Each swap fixes two more positions and shrinks the window by two. When `i ≥ j`, at most one middle element remains, and it is already in its final place. The loop runs `⌊n/2⌋` times.

**Why `nums = nums[::-1]` fails:** it builds a new reversed list and rebinds the *local* name `nums` to it. The caller's name still refers to the original, unchanged object. `nums[:] = nums[::-1]` would work (it mutates), but uses `O(n)` extra space.

### Remove a value in place

- Level: easy
- Patterns: Two pointers
- On the page: https://sanoy24.github.io/dsa-academy-site/memory-and-references/#pr-memory-and-references-remove-value

Write `remove_value(nums, val)` that removes every occurrence of `val` from the list `nums` **in place**, keeping the other elements in their original order. The caller's list must change; the function returns `None`.

#### Examples

```text
nums = [3, 2, 2, 3], val = 3
=> nums becomes [2, 2]

nums = [0, 1, 2, 2, 3, 0, 4, 2], val = 2
=> nums becomes [0, 1, 3, 0, 4]

nums = [], val = 1
=> nums stays []
```

#### Constraints

- 0 ≤ len(nums) ≤ 10⁵

#### Hints

1. `nums.remove(val)` removes one copy, but it searches and then shifts everything after it. How much does that cost in a loop?
2. Keep a `write` index: the next position where a kept element should go.
3. Read every element once; copy kept ones to `nums[write]`. At the end, cut off the tail with `del nums[write:]`.

#### Brute force

While `val` is still in the list, remove one occurrence.

```python
def remove_value(nums, val):
    while val in nums:       # O(n) search
        nums.remove(val)     # another O(n) search plus a shift
```

Time: `O(n²)`. Space: `O(1)`.

#### Optimized solution

Two pointers moving the same way: a read position (the loop) and a write position. Every kept element is copied forward once; then the leftover tail is deleted.

```python
def remove_value(nums, val):
    write = 0
    for x in nums:
        if x != val:
            nums[write] = x
            write += 1
    del nums[write:]         # one O(n) cut at the end
```

Time: `O(n)`. Space: `O(1)`.

#### Why it works

**Invariant:** after reading the first `r` elements, `nums[0:write]` holds exactly the kept elements among them, in order. A kept element is written to position `write`, and `write ≤ r` always, so we only ever overwrite positions we have already read: nothing unread is lost. The length does not change during the loop (we assign, never insert or remove), so the iteration is safe. After the loop, `del nums[write:]` removes the stale tail.

**Why the brute force is quadratic:** with `k` copies of `val`, each round does an `O(n)` membership test and an `O(n)` remove. For `k ≈ n` that is `O(n²)`. The aliasing trap: `nums = [x for x in nums if x != val]` is linear and looks right, but it rebinds the local name, so the caller sees no change. `nums[:] = [...]` would work, with `O(n)` extra space.

### Rotate a list in place

- Level: medium
- Patterns: Two pointers
- On the page: https://sanoy24.github.io/dsa-academy-site/memory-and-references/#pr-memory-and-references-rotate-in-place

Write `rotate(nums, k)` that rotates the list `nums` to the right by `k` steps **in place**: each element moves `k` positions right, wrapping around from the end to the start. Use `O(1)` extra space.

#### Examples

```text
nums = [1, 2, 3, 4, 5, 6, 7], k = 3
=> nums becomes [5, 6, 7, 1, 2, 3, 4]

nums = [1, 2], k = 5
=> nums becomes [2, 1]

nums = [], k = 3
=> nums stays []
```

- Rotating a length-2 list by 5 is the same as rotating by 5 % 2 = 1.

#### Constraints

- 0 ≤ len(nums) ≤ 10⁵
- 0 ≤ k ≤ 10⁹

#### Hints

1. Rotating by `len(nums)` changes nothing. Reduce `k` first, and watch out for an empty list.
2. Moving one element at a time costs `O(n)` per step. Look at what reversing the whole list does to `[1, 2, 3, 4, 5, 6, 7]`.
3. Reverse everything, then reverse the first `k` elements, then reverse the rest.

#### Brute force

Rotate by one step `k` times: take the last element off and insert it at the front.

```python
def rotate(nums, k):
    if not nums:
        return
    for _ in range(k % len(nums)):
        nums.insert(0, nums.pop())   # insert(0, …) shifts every element
```

Time: `O(n · k)` with `k < n` after reducing, so `O(n²)` worst case. Space: `O(1)`.

#### Optimized solution

Three in-place reversals. Reversing the whole list puts the last `k` elements first, but backwards; reversing each part fixes the order within it.

```python
def rotate(nums, k):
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
    reverse(k, n - 1)
```

Time: `O(n)`. Space: `O(1)`.

#### Why it works

Write the list as two blocks, `A` (the first `n − k` elements) then `B` (the last `k`). The rotated list is `B` then `A`. Reversing the whole list gives `rev(B)` then `rev(A)`, because reversal flips both the order of the blocks and the order inside each. Reversing the first `k` positions turns `rev(B)` back into `B`, and reversing the rest turns `rev(A)` back into `A`. Result: `B` then `A`.

Each reversal touches each position at most once, and together they touch each position at most twice: `O(n)` time. The helper `reverse` mutates the outer `nums` through a reference it can see, and only rebinds its own local `i` and `j`. When `k` reduces to 0, `reverse(0, −1)` does nothing and the other two reversals undo each other.

`nums[:] = nums[-k:] + nums[:-k]` is a correct one-liner, but it builds two slices and a new list: `O(n)` extra space. It also needs `k %= n` first: with `k = 5` and `n = 2`, `nums[-5:]` is the whole list and `nums[:-5]` is empty, so nothing rotates.

### Deep copy with sharing and cycles

- Level: hard
- On the page: https://sanoy24.github.io/dsa-academy-site/memory-and-references/#pr-memory-and-references-deep-copy

Write `deep_copy(x)` for nested lists whose leaves are immutable values (ints, strings). The copy must be fully independent of the original, and it must keep the original's **shape of sharing**:

- If the same inner list object appears in several places in the original, the copy must have one new list appearing in the corresponding places.
- If a list contains itself (directly or indirectly), the copy must contain *itself* in the same way, and your function must not loop forever.

Do not use the `copy` module.

#### Examples

```text
x = [1, [2, 3]]
=> [1, [2, 3]], with c[1] is not x[1]

row = [0]; x = [row, row]
=> c == [[0], [0]], with c[0] is c[1] and c[0] is not row

x = [1]; x.append(x)
=> c[1] is c (a cycle in the copy, not in the original)
```

#### Constraints

- The structure contains at most 10⁴ list objects and 10⁵ leaves.
- Nesting may be cyclic.

#### Hints

1. Start with the simple recursive copy: a list becomes a new list of copied elements; a leaf is returned as it is. Which example breaks it, and how?
2. You need to remember which original lists you have already copied, and what their copies are. Key that memory by *identity*.
3. Lists are unhashable, but `id(lst)` is an int. Record the new copy in the memo *before* copying its elements, so a cycle finds it.

#### Brute force

Plain recursion: copy each list element by element. Correct for trees of lists, but it turns shared lists into separate copies and recurses forever on a cycle.

```python
def deep_copy(x):
    if not isinstance(x, list):
        return x                  # immutable leaf: safe to share
    return [deep_copy(item) for item in x]
```

Time: `O(N)` without sharing; exponential with repeated sharing; never ends on a cycle. Space: `O(N)`.

#### Optimized solution

The same recursion with a memo dict from `id(original)` to its copy. Register each new list before filling it; on meeting an original already in the memo, return its existing copy.

```python
def deep_copy(x, memo=None):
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
    return new
```

Time: `O(N)` for `N` list objects and leaves. Space: `O(N)` for the memo, the copy and the recursion.

#### Why it works

**Each original list is copied exactly once.** The first time a list is met, a new list is created and recorded under its `id`; every later meeting, from anywhere in the structure, returns that same new list. So two references to one original become two references to one copy: the sharing is preserved. Leaves are immutable, so sharing them is safe and indistinguishable from copying.

**Cycles terminate.** For `x = [1, x]`, the call registers `new` for `x` *before* reading `x`'s elements. When it reaches the inner reference to `x`, the memo already holds `new`, so it returns immediately and `new` ends up containing itself. Registering after the loop would recurse forever.

**Why `id` is safe here:** an `id` can be reused only after an object is freed, and every original stays alive (the caller holds it) for the whole copy. `copy.deepcopy` uses exactly this memo idea, and also keeps a reference to each original in the memo to make that guarantee explicit.

**Why the brute force can be exponential:** `a = [0]; b = [a, a]; c = [b, b]; …` with `k` levels has `k + 1` lists, but the plain recursion copies the bottom list `2^k` times, because it follows both references at every level.

This problem uses recursion, which [Chapter 10](https://sanoy24.github.io/dsa-academy-site/recursion/index.md) teaches properly. If recursion is new to you, come back to it after that chapter.

### Group anagrams

- Level: interview
- Patterns: Hash map counting / lookup
- On the page: https://sanoy24.github.io/dsa-academy-site/memory-and-references/#pr-memory-and-references-group-anagrams

Given a list of lowercase words, group the words that are anagrams of each other (the same letters in a different order). Return the groups as a list of lists. Order the groups by the first appearance of any of their words, and keep words within a group in input order.

#### Examples

```text
words = ["eat", "tea", "tan", "ate", "nat", "bat"]
=> [["eat", "tea", "ate"], ["tan", "nat"], ["bat"]]

words = [""]
=> [[""]]

words = []
=> []
```

#### Constraints

- 0 ≤ len(words) ≤ 10⁴
- 0 ≤ len(word) ≤ 100
- Lowercase English letters only.

#### Hints

1. Two words are anagrams exactly when sorting their letters gives the same result.
2. Use that sorted form as a dict key. What type is `sorted("tea")`, and can it be a key?
3. `sorted` returns a list, which is unhashable. Convert it: `"".join(sorted(w))` or `tuple(sorted(w))`.

#### Brute force

Keep a list of groups. For each word, compare its sorted letters with the sorted letters of each group's first word; join the first match or start a new group.

```python
def group_anagrams(words):
    groups = []
    for w in words:
        key = sorted(w)
        for g in groups:
            if sorted(g[0]) == key:      # re-sorts g[0] every time
                g.append(w)
                break
        else:
            groups.append([w])
    return groups
```

Time: `O(n · g · k log k)` for `g` groups: `O(n² k log k)` worst case. Space: `O(n k)`.

#### Optimized solution

A dict from a hashable signature (the sorted letters as a string) to the list of words with that signature. One pass; dicts keep insertion order, which gives the required group order.

```python
def group_anagrams(words):
    groups = {}                          # signature -> list of words
    for w in words:
        key = "".join(sorted(w))         # a str: hashable
        groups.setdefault(key, []).append(w)
    return list(groups.values())
```

Time: `O(n · k log k)` average. Space: `O(n k)`.

#### Why it works

**Correctness:** two words are anagrams if and only if they contain each letter the same number of times, which holds if and only if their sorted letters are equal. So equal keys mean the same group, and each group gets exactly one dict entry. `setdefault(key, [])` returns the existing list for a key, or stores and returns a *new* empty list the first time: a fresh list per group, never one list shared by all.

**Cost:** each of `n` words of length up to `k` is sorted (`O(k log k)`) and joined (`O(k)`), then looked up in `O(1)` on average after hashing the `k`-character key. A faster key is a tuple of 26 letter counts, `O(k)` per word, giving `O(n k)` overall.

> **In interviews**
>
> If you write `groups[sorted(w)]`, Python raises `TypeError: unhashable type: 'list'`. Explaining *why* (a list could change after being stored, so its hash could change) shows the interviewer you understand hash tables, not just the API.

Next chapter: [Math You Need: Logs, Sums and Growth](https://sanoy24.github.io/dsa-academy-site/math-foundations/index.md)
