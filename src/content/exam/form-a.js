// Final exam, form A: 42 written questions (36 essential, 6 advanced) and 3 coding problems.
import { mcq, cost, short, trace } from './build.js';

const questions = [
  // ── I Foundations
  cost('a-f1', 'time-complexity', 'How does the running time of `f` grow with $n$, the length of `a`?', [
    ['$Θ(n)$', 'The inner loop runs 1, 2, 4, … times, doubling up to less than $n$. That sum is less than $2n$, and its last term alone is at least $n/2$.'],
    ['$Θ(n log n)$', 'This multiplies about $log₂ n$ rounds by $n$ steps each, but only the last round is anywhere near $n$ steps long.'],
    ['$Θ(n²)$', 'Two nested loops suggest a square, but the outer loop runs only about $log₂ n$ times.'],
    ['$Θ(log n)$', 'This counts the rounds of the outer loop and ignores the work inside them.'],
  ], `def f(a):
    n, total, i = len(a), 0, 1
    while i < n:
        for j in range(i):
            total += a[j]
        i *= 2
    return total`),
  mcq('a-f2', 'asymptotic-notation', 'All you know about an algorithm is that its worst-case running time is $Θ(n²)$. Which statement must be true?', [
    ['For every large $n$, some input of size $n$ takes at least $c·n²$ steps, for a fixed $c > 0$.', 'This is what the lower half of $Θ$ says about the worst case: the worst input of each size really is that slow.'],
    ['Its average-case running time is $Θ(n²)$ too.', 'The worst case only bounds the average from above. Quick sort with a fixed pivot is quadratic at worst and $Θ(n log n)$ on average.'],
    ['Every input of size $n$ takes at least $c·n²$ steps, for a fixed $c > 0$.', 'That would be a statement about the best case. Insertion sort is quadratic at worst but linear on sorted input.'],
    ['On inputs of size 100 it is slower than any $O(n log n)$ algorithm.', 'Asymptotic bounds hide constants and say nothing about one particular size.'],
  ]),
  cost('a-f3', 'space-complexity', 'How much extra memory does `total` hold at its deepest call, for a list of $n$ numbers?', [
    ['$Θ(n²)$', 'Every call keeps its own slice alive until it returns. At the deepest point the slices hold $(n−1) + (n−2) + … + 0$ items together.'],
    ['$Θ(n)$', 'This counts the $n$ stack frames but not the slice that each frame is holding.'],
    ['$Θ(1)$', 'There are no named data structures, but both the call stack and the slices take memory.'],
    ['$Θ(n log n)$', 'That would fit slices that halve each time. These shrink by only one item per call.'],
  ], `def total(a):
    if not a:
        return 0
    return a[0] + total(a[1:])`),
  trace('a-f4', 'memory-and-references', `def note(row, seen=[]):
    seen.append(len(row))
    return seen

x = note([1, 2])
y = note([3], [])
z = note([4, 5, 6])
print(x, y, z)`, '[2, 3] [1] [2, 3]', 'The default list is created once, when the function is defined. The first and third calls share it, so `x` and `z` are the same list. The second call passes its own list.'),
  cost('a-f5', 'analyzing-recursion', 'Solve $T(n) = 3T(n/2) + n$.', [
    ['$Θ(n^(log₂ 3))$, about $n^1.585$', 'Level $i$ of the recursion tree costs $n·(3/2)ⁱ$. The levels grow, so the leaves dominate, and there are $3^(log₂ n) = n^(log₂ 3)$ of them.'],
    ['$Θ(n log n)$', 'That is the answer for two subproblems, where every level costs the same. With three, the levels grow.'],
    ['$Θ(n²)$', 'That would need four subproblems of half the size: $log₂ 4 = 2$.'],
    ['$Θ(n)$', 'That would need the root to dominate. Here the work grows from level to level.'],
  ]),
  mcq('a-f6', 'correctness-and-invariants', 'Which statement holds every time the loop condition is tested, and also proves the result when the loop ends?', [
    ['`best` is the largest of the first `i` values.', 'It is true at the start ($i = 1$), each round keeps it true, and at the end $i = n$, so it covers the whole list.'],
    ['`best` is the largest of the first `i + 1` values.', 'At the first test $i = 1$, and `a[1]` has not been looked at yet. The statement fails for `[1, 9]`.'],
    ['`best` is at least `a[0]`.', 'This is always true, but too weak: it does not say that `best` is the maximum when the loop ends.'],
    ['`best` is the largest value in the list.', 'This is the goal. It is true at the end but not during the loop, so it is not an invariant.'],
  ], `best, i = a[0], 1
while i < len(a):
    if a[i] > best:
        best = a[i]
    i += 1`),

  // ── II Data Structures
  mcq('a-d1', 'hashing-internals', 'A class defines `__eq__` to compare two fields, and `__hash__` to return `id(self)`. Its objects are used as dictionary keys. What goes wrong?', [
    ['Looking up a key with an equal but separate object usually misses.', 'Equal objects must have equal hashes. Here they get different ones, so the search looks in the wrong place and never calls `__eq__`.'],
    ['Lookups still work, but every key collides.', 'Collisions come from equal hashes. Here the hashes are nearly always different.'],
    ['Python raises `TypeError` when the first key is stored.', 'That happens when a class defines `__eq__` and no `__hash__`. Python cannot check that the two agree.'],
    ['Nothing: the dictionary tests equality before it uses the hash.', 'It is the other way round. The hash chooses where to look, and equality is tested only there.'],
  ]),
  short('a-d2', 'heaps', 'A min-heap is stored as `[2, 5, 3, 9, 6, 8]`. Remove the minimum: move the last item to the root and sift it down. Write the array that remains.', ['[3, 5, 8, 9, 6]', '3, 5, 8, 9, 6', '3 5 8 9 6'], 'The 8 moves to the root, giving `[8, 5, 3, 9, 6]`. Its smaller child is 3, so they swap. Index 2 has no children in a heap of five, so 8 stays there.'),
  mcq('a-d3', 'linked-lists', 'A singly linked list keeps references to both its head and its tail. Which operation still takes $Θ(n)$ time in the worst case?', [
    ['Removing the last node', 'The new tail is the node before the last one. With no backward links, finding it means walking from the head.'],
    ['Adding a node after the last one', 'Link the old tail to the new node and move the tail reference: constant time.'],
    ['Removing the first node', 'Move the head to the second node: constant time.'],
    ['Adding a node before the first one', 'Point the new node at the head and move the head: constant time.'],
  ]),
  short('a-d4', 'binary-search-trees', 'Insert 8, 3, 10, 1, 6, 4, 7, 14 into an empty binary search tree, in that order. Then delete 3, replacing it with its inorder successor. Which key now stands where 3 was?', ['4', 'four'], 'The inorder successor is the smallest key in the right subtree of 3. That subtree is 6 with children 4 and 7, so the successor is 4.'),
  cost('a-d5', 'amortized-analysis', 'A dynamic array grows by 100 slots whenever it is full, instead of doubling. What does an append cost, amortized over $n$ appends?', [
    ['$Θ(n)$', 'There are $n/100$ resizes, and they copy $100 + 200 + … + n$ items. That is $Θ(n²)$ in total, so $Θ(n)$ per append.'],
    ['$Θ(1)$, because only one append in 100 copies anything', 'The copies become rarer in number but keep getting larger, so spreading each over 100 appends does not make it constant.'],
    ['$Θ(log n)$', 'Logarithmic counts come from doubling, which resizes $log₂ n$ times. This scheme resizes $n/100$ times.'],
    ['$Θ(100)$, which is $Θ(1)$', '100 is the number of free slots gained. The cost of a resize is the number of items copied, which grows with the array.'],
  ]),
  mcq('a-dx', 'avl-trees', 'Insert 30, then 10, then 20 into an empty AVL tree. What restores the balance?', [
    ['A left rotation at 10, then a right rotation at 30', 'The new key is in the right subtree of the left child: the left-right case. The two rotations make 20 the root, with 10 and 30 below it.'],
    ['A single right rotation at 30', '10 would become the root with 30 on its right and 20 below 30. The height is still 3, so nothing was gained.'],
    ['A single left rotation at 30', 'A left rotation needs a right child to lift, and 30 has none.'],
    ['Nothing: the tree is already balanced', 'The left side of 30 has height 2 and the right side is empty. AVL allows a difference of at most 1.'],
  ]),

  // ── III Core Algorithms & Patterns
  mcq('a-a1', 'binary-search', 'This function should return the first index whose value is at least `x`, or `len(a)` if there is none. What is wrong with it?', [
    ['It can loop forever.', 'When `hi` is `lo + 1`, `mid` equals `lo`. If `a[lo] < x`, then `lo = mid` changes nothing. The line must be `lo = mid + 1`.'],
    ['`hi` must start at `len(a) - 1`.', 'The answer may be `len(a)`, so the range has to include it.'],
    ['`hi = mid` can skip the correct index.', 'When `a[mid] >= x`, `mid` may be the answer, and `hi = mid` keeps it inside the range.'],
    ['Nothing: it is correct.', 'Try `a = [1]` and `x = 2`: `lo` stays 0 and `hi` stays 1 forever.'],
  ], `def first_at_least(a, x):
    lo, hi = 0, len(a)
    while lo < hi:
        mid = (lo + hi) // 2
        if a[mid] < x:
            lo = mid
        else:
            hi = mid
    return lo`),
  mcq('a-a2', 'sliding-window', 'You want the longest subarray whose sum is at most $k$. Why does the usual grow-and-shrink window fail once values can be negative?', [
    ['A window that is over the limit may come back under it by growing.', 'Shrinking is safe only if extending can never help. With negative values it can, so the window drops left ends that belong to the best answer.'],
    ['The window sum can no longer be updated in constant time.', 'Adding and subtracting one value takes constant time whatever its sign.'],
    ['It stays correct, but its running time becomes $Θ(n²)$.', 'Each pointer still only moves forward, so it stays linear. The answer is what goes wrong.'],
    ['It fails only when $k$ itself is negative.', 'For `[5, -4, 1]` and $k = 2$ the whole array sums to 2, but the window drops the 5 at once and finds length 2.'],
  ]),
  cost('a-a3', 'quick-sort', 'Quick sort picks a random pivot and splits the rest into “at most the pivot” and “greater than the pivot”. How long does it take on $n$ equal values?', [
    ['$Θ(n²)$, whatever pivots are drawn', 'Every other value goes to the same side, so each round removes only the pivot. Three-way partitioning fixes this.'],
    ['$Θ(n log n)$ expected, because the pivot is random', 'Randomness protects against bad orders of distinct values. When all values are equal, every pivot is equally bad.'],
    ['$Θ(n)$, because the input is already sorted', 'This partition does not notice sorted input. It still recurses on $n − 1$ items.'],
    ['$Θ(n²)$, but only with tiny probability', 'That describes distinct values. With equal values the bad split happens every time.'],
  ]),
  trace('a-a4', 'monotonic-stack', `a = [3, 1, 4, 2, 5]
stack, ans = [], [-1] * len(a)
for i, x in enumerate(a):
    while stack and a[stack[-1]] < x:
        ans[stack.pop()] = x
    stack.append(i)
print(ans)`, '[4, 4, 5, 5, -1]', 'It finds the next greater value for each position. The 4 answers both 1 and 3, and the 5 answers 2 and 4. Nothing follows the 5, so its entry stays −1.'),
  mcq('a-a5', 'greedy', 'To attend as many non-overlapping meetings as possible, someone proposes: always take the shortest remaining meeting that fits. Which set of meetings proves this wrong?', [
    ['`[1, 5)`, `[4, 7)`, `[6, 10)`', 'The shortest is `[4, 7)`, and it overlaps both of the others, so the rule attends one meeting. Taking the outer two attends two.'],
    ['`[1, 3)`, `[3, 6)`, `[6, 10)`', 'None of these overlap, so any rule attends all three.'],
    ['`[1, 10)`, `[2, 4)`, `[5, 7)`', 'The rule takes the two short meetings, which is the best possible.'],
    ['`[1, 4)`, `[2, 6)`, `[5, 9)`', 'The rule takes `[1, 4)` and then `[5, 9)`: two meetings, which is the best possible.'],
  ]),
  short('a-a6', 'binary-search-on-answer', 'Packages of weight `[3, 2, 2, 4, 1, 4]` must be shipped in this order within 3 days. Each day takes the next few packages, up to the ship’s capacity. What is the smallest capacity that works?', ['6', 'six'], 'Capacity 6 works: `3 2`, `2 4`, `1 4`. Capacity 5 needs four days: `3 2`, `2`, `4 1`, `4`. More capacity never needs more days, so nothing below 5 works either.'),

  // ── IV Graphs
  mcq('a-g1', 'bfs', 'A breadth-first search marks a vertex as visited when it is taken out of the queue, not when it is put in. Vertices already visited are skipped when they come out. What changes?', [
    ['Distances stay correct, but a vertex can be in the queue many times.', 'Several neighbours can add it before its first copy comes out. The first copy still has the shortest distance, but the queue can grow to $Θ(E)$.'],
    ['Some distances come out too long.', 'The queue still releases vertices in order of distance, so the first copy to come out is a nearest one.'],
    ['It never ends on a graph with a cycle.', 'Copies of visited vertices are skipped, so each vertex is expanded once and the search ends.'],
    ['Nothing: the queue never holds more than $V$ entries.', 'That guarantee comes from marking on entry. Here one vertex can be added once per incoming edge.'],
  ]),
  mcq('a-g2', 'cycle-detection', 'A depth-first search on a directed graph reports a cycle whenever it reaches a vertex it has visited before. On which graph is its report wrong?', [
    ['`A→B`, `A→C`, `B→D`, `C→D`', 'D is reached twice, but nothing leads back to A. Only an edge to a vertex still on the current path closes a cycle.'],
    ['`A→B`, `B→C`, `C→A`', 'It reaches A again and reports a cycle, and there is one.'],
    ['`A→B`, `B→C`, `C→D`', 'No vertex is reached twice, so it reports nothing, correctly.'],
    ['`A→B`, `B→A`', 'In a directed graph, two opposite edges do form a cycle, so the report is right.'],
  ]),
  short('a-g3', 'dijkstra', 'Dijkstra’s algorithm starts at S on the directed edges `S→A` 4, `S→B` 1, `B→A` 2, `A→T` 1, `B→T` 6. List the four vertices in the order their distances become final.', ['S, B, A, T', 'S B A T', 'SBAT', 'S→B→A→T', 'S -> B -> A -> T'], 'S is final at 0 and B at 1. B improves A from 4 to 3, so A is next, and A improves T from 7 to 4.'),
  mcq('a-g4', 'topological-sort', 'Kahn’s algorithm runs on a directed graph of 10 vertices and stops after outputting 7. What do you know about the other 3?', [
    ['Each one is on a cycle or can be reached from a cycle.', 'A vertex is held back only by a predecessor that was never output. Following such predecessors backwards must eventually repeat, which gives a cycle.'],
    ['The three of them form one cycle.', 'Two could form a cycle with the third merely downstream of it.'],
    ['They are not connected to the other 7.', 'An isolated vertex has in-degree 0 and is output at once.'],
    ['Starting from another source would output them.', 'The algorithm starts from every source at once. The order of the output can vary, but not which vertices are in it.'],
  ]),
  mcq('a-g5', 'mst', 'You add 10 to the weight of every edge of a connected undirected graph. All weights were positive. What stays the same?', [
    ['Every minimum spanning tree is still one, but shortest paths can change.', 'All spanning trees have $V − 1$ edges, so all grow by the same amount. Paths have different numbers of edges, so longer ones are penalised more.'],
    ['Every shortest path is still one, but minimum spanning trees can change.', 'It is the reverse. Kruskal’s algorithm uses only the order of the weights, and that has not changed.'],
    ['Both stay the same, because the order of the edges is the same.', 'Order is enough for spanning trees. Paths add weights up, and a two-edge path gains 20 while a direct edge gains 10.'],
    ['Neither is certain to stay the same.', 'Spanning trees all have the same number of edges, so their ranking cannot change.'],
  ]),
  short('a-gx', 'scc', 'How many strongly connected components does this directed graph have? Vertices 1 to 6, edges `1→2`, `2→3`, `3→1`, `3→4`, `4→5`, `5→4`, `6→5`.', ['3', 'three'], 'They are {1, 2, 3}, {4, 5} and {6}. Nothing leads back from 4 to 3, and nothing leads into 6.'),

  // ── V Dynamic Programming
  short('a-p1', 'dp-1d', 'Coins are worth 1, 4 and 5, and you have as many of each as you like. What is the fewest coins that make exactly 12?', ['3', 'three'], '4 + 4 + 4. Taking the largest coin first gives 5 + 5 + 1 + 1, which is four coins. That is why this problem needs dynamic programming.'),
  mcq('a-p2', 'knapsack', '`best` starts as `cap + 1` zeros, and all weights are positive. Which problem does this code solve?', [
    ['Knapsack where each item can be used any number of times', 'Going upwards, `best[c - w]` may already include the current item, so the item can be taken again.'],
    ['Knapsack where each item can be used at most once', 'That needs the capacity loop to go downwards, so that `best[c - w]` still belongs to the previous items.'],
    ['Knapsack where a fraction of an item can be taken', 'Every update adds a whole item. The fractional version is solved greedily by value per weight.'],
    ['Knapsack where the bag must be filled exactly', 'That needs every entry except `best[0]` to start at minus infinity. Starting from zeros allows spare room.'],
  ], `for w, v in items:
    for c in range(w, cap + 1):
        best[c] = max(best[c], best[c - w] + v)`),
  trace('a-p3', 'lis', `from bisect import bisect_left

tails = []
for x in [4, 10, 3, 8, 9, 2]:
    i = bisect_left(tails, x)
    tails[i:i + 1] = [x]
print(tails)`, '[2, 8, 9]', '`tails` goes `[4]`, `[4, 10]`, `[3, 10]`, `[3, 8]`, `[3, 8, 9]`, `[2, 8, 9]`. Its length is the answer, 3. The list itself is not a subsequence, because 2 comes last in the input.'),
  short('a-p4', 'string-dp', 'What is the edit distance between `plan` and `clean`? An insertion, a deletion and a replacement each cost 1.', ['2', 'two'], 'Replace `p` with `c`, then insert `e` after the `l`. One edit is not enough: the lengths differ, so it would have to be a single insertion, and the first letters differ as well.'),
  mcq('a-p5', 'dp-states', 'Houses stand in a row. You may rob at most $k$ of them and never two neighbours. Which is the smallest state that is enough to find the best total?', [
    ['How many houses have been considered, and how many robbed', 'The choices are to skip house $i$, or to rob it and continue from house $i − 2$ with one robbery fewer. Nothing else about the past matters.'],
    ['How many houses have been considered', 'This cannot tell whether another robbery is still allowed, so it cannot enforce $k$.'],
    ['How many houses have been robbed', 'This does not say which houses are left or whether the next one is a neighbour.'],
    ['How many have been considered, and exactly which were robbed', 'This is enough, but it stores far more than the future needs and has exponentially many states.'],
  ]),
  mcq('a-px', 'interval-dp', 'In matrix-chain multiplication, `cost[i][j]` is computed from `cost[i][k]` and `cost[k + 1][j]` for every `k` with $i ≤ k < j$. In which order can the table be filled?', [
    ['By increasing length `j - i`', 'Both parts are shorter than the whole range, so they are always ready.'],
    ['By decreasing length `j - i`', 'The long ranges would be computed before the short ones they are built from.'],
    ['`i` upwards and, for each `i`, `j` upwards', '`cost[k + 1][j]` is in a later row, which has not been filled yet.'],
    ['`i` downwards and, for each `i`, `j` downwards', '`cost[i][k]` has a smaller `j` in the same row, which comes later in this order.'],
  ]),

  // ── VI Advanced Topics
  short('a-v1', 'gcd-and-primes', 'What is the least common multiple of 84 and 120?', ['840'], 'Euclid: gcd(120, 84) = gcd(84, 36) = gcd(36, 12) = 12. Then 84 · 120 / 12 = 840.'),
  mcq('a-v2', 'modular-arithmetic', 'About how many multiplications does binary exponentiation need for `pow(a, 10**18, m)`?', [
    ['At most about 120', '10¹⁸ has 60 binary digits. Each digit costs one squaring, plus one more multiplication if the digit is 1.'],
    ['About 18', 'That is one per decimal digit, but the method halves the exponent rather than dividing it by ten.'],
    ['About 10⁹', 'A square root appears in trial division for primes, not here.'],
    ['About 10¹⁸', 'That is the simple loop that multiplies by `a` once per unit of the exponent.'],
  ]),
  mcq('a-v3', 'modular-arithmetic', '$p$ is prime, $b$ divides $a$, and $p$ does not divide $b$. You only have `x = a % p` and `y = b % p`. Which expression gives `(a // b) % p`?', [
    ['`x * pow(y, p - 2, p) % p`', 'By Fermat’s little theorem, $y^(p−1)$ is 1 modulo $p$. So $y^(p−2)$ is the inverse of $y$, and multiplying by it divides.'],
    ['`(x // y) % p`', 'Remainders do not divide like that. With $a = 10$, $b = 5$, $p = 7$ it gives 3 // 5 = 0 instead of 2.'],
    ['`x * pow(y, p - 1, p) % p`', '$y^(p−1)$ is 1 modulo $p$, so this just returns `x`.'],
    ['`(x - y) % p`', 'This gives $(a − b)$ modulo $p$, a difference and not a quotient.'],
  ]),
  mcq('a-vx1', 'sparse-tables', 'An array of 100,000 numbers never changes. You must answer 5,000,000 queries for the minimum of a range. Which structure does the least work per query?', [
    ['A sparse table', 'After an $O(n log n)$ build, two overlapping blocks cover any range, so a query is $O(1)$. Overlap does no harm for a minimum.'],
    ['A segment tree', 'It works, but each query is $O(log n)$. Its advantage is fast updates, which are not needed here.'],
    ['An array of prefix minimums', 'Prefix sums can be subtracted, but minimums cannot. The minimum of a prefix says nothing certain about a range inside it.'],
    ['A hash map from every range to its answer', 'There are about 5 billion ranges, far too many to compute or store.'],
  ]),
  short('a-vx2', 'kmp-and-z', 'Write the prefix function (failure table) of `aabaaab`: for each position, the length of the longest proper prefix that is also a suffix ending there.', ['[0, 1, 0, 1, 2, 2, 3]', '0, 1, 0, 1, 2, 2, 3', '0 1 0 1 2 2 3', '0101223'], 'The sixth letter is the hard one. After length 2 the next letter would have to be `b`, but it is `a`. Fall back to length 1, where `a` matches, which gives 2 again.'),
  short('a-vx3', 'fenwick-trees', 'In a 1-based Fenwick tree, which cells are read to get the sum of the first 13 values?', ['13, 12, 8', '13 12 8', '8, 12, 13', '8 12 13', '[13, 12, 8]', '[8, 12, 13]', '13, 12 and 8', '8, 12 and 13'], 'Remove the lowest set bit until nothing is left: 13 = 1101₂, then 1100₂ = 12, then 1000₂ = 8, then 0.'),

  // ── VII Interview Mastery
  mcq('a-i1', 'understanding-the-problem', 'A problem says $n ≤ 20$. Which is the slowest running time that still finishes comfortably?', [
    ['$O(2ⁿ · n)$', '2²⁰ · 20 is about 20 million steps. A limit this small usually hints at trying every subset.'],
    ['$O(n!)$', '20! is about 2.4 · 10¹⁸, which no computer finishes in time. Factorial algorithms stop near $n = 10$.'],
    ['$O(3ⁿ · n)$', '3²⁰ · 20 is about 70 billion steps, far too many for a time limit of seconds.'],
    ['$O(n²)$', 'It would run instantly, but it is not the slowest that fits. The small limit suggests much more work is expected.'],
  ]),
  mcq('a-i2', 'choosing-patterns', 'You have the rainfall for each day, never negative, for up to 100,000 days. Find the shortest run of consecutive days with at least $T$ mm in total. Which technique fits best?', [
    ['Sliding window', 'With no negative values, growing never lowers the total and shrinking never raises it, so two pointers find every candidate in $O(n)$.'],
    ['Prefix sums with a hash map', 'A hash map finds pairs with an exact difference. “At least $T$” is not an exact match.'],
    ['Monotonic stack', 'A stack finds the next larger or smaller item. Nothing here depends on that.'],
    ['Dynamic programming over days and totals', 'It would work, but a table with a column for each total is far more work than needed.'],
  ]),
  mcq('a-i3', 'data-structure-design', 'An LRU cache uses a hash map and a doubly linked list. Why must the list be doubly linked?', [
    ['So that a node found through the map can be unlinked in $O(1)$', 'Unlinking needs the previous node. A backward link gives it at once; without one you would walk from the head.'],
    ['So that a key can be searched for from both ends', 'The list is never searched. The hash map finds the node directly.'],
    ['So that the list can keep a reference to its tail', 'A singly linked list can keep a tail reference as well. It just cannot step back from it.'],
    ['So that the hash map can be rebuilt if it is lost', 'Any list that stores the keys could do that. It has nothing to do with the direction of the links.'],
  ]),
  trace('a-i4', 'edge-cases-and-traps', 'print(-7 // 2, -7 % 2, int(-7 / 2))', '-4 1 -3', '`//` rounds down, towards minus infinity, so −3.5 becomes −4. The remainder makes up the difference: −4 · 2 + 1 = −7. `int` cuts off the fraction, towards zero.'),
  mcq('a-i5', 'communicating', 'Your $O(n²)$ solution to a pairs problem works. The interviewer asks: “What if the array were sorted?” What is the best response?', [
    ['Say what sorted order would allow, then check that sorting is affordable and loses nothing you need.', 'The question is a hint. Reasoning aloud about it shows how you use new information, including its cost.'],
    ['Point out that the input is not sorted, so the case does not apply.', 'You could sort it yourself. This turns down a hint that was meant to help.'],
    ['Add a sort at once and rewrite the loops as a binary search.', 'It may work, but coding before you explain hides your reasoning, and you have not checked whether the original positions matter.'],
    ['Ask whether sorting is the intended solution.', 'This asks the interviewer to do the reasoning you are being scored on.'],
  ]),
  mcq('a-i6', 'interview-code', 'This function should remove repeated values from a sorted list. Which test shows that it is wrong?', [
    ['`[]`', 'The loop does nothing, and then `a[-1]` raises `IndexError`.'],
    ['`[5]`', 'The loop does nothing and the last line adds 5, which is correct.'],
    ['`[1, 1]`', 'The two values are equal, so only the last line adds a 1, which is correct.'],
    ['`[1, 2, 2, 3]`', 'It adds 1 and 2 in the loop and 3 at the end, which is correct.'],
  ], `def dedupe(a):
    out = []
    for i in range(1, len(a)):
        if a[i] != a[i - 1]:
            out.append(a[i - 1])
    out.append(a[-1])
    return out`),
];

const problems = [
  {
    id: 'final-exam/badge-alerts', title: 'Badge alerts', level: 'medium', patterns: ['hash-counting', 'sliding-window'],
    statement: [
      { t: 'p', text: 'A door records every badge swipe as `[name, minute]`. The records are in no particular order. Raise an alert for every person who swiped at least three times within some period of 60 minutes. Two swipes exactly 60 minutes apart are within the same period.' },
      { t: 'p', text: 'Return the names of these people in alphabetical order.' },
    ],
    examples: [
      { input: 'swipes = [["ana", 100], ["bo", 10], ["ana", 160], ["ana", 130], ["bo", 20]]', output: "['ana']", explanation: 'Ana swiped at 100, 130 and 160, which is exactly 60 minutes. Bo swiped only twice.' },
      { input: 'swipes = [["cy", 0], ["cy", 40], ["cy", 80], ["cy", 120]]', output: '[]', explanation: 'Any three of these swipes span at least 80 minutes.' },
    ],
    constraints: ['$0 ≤$ number of swipes $≤ 100,000$', '$0 ≤$ minute $≤ 10⁹$', 'One person can swipe several times in the same minute.'],
    hints: ['Each person can be judged separately. Which structure splits the records by person?', 'Put one person’s times in order. Which three swipes are the closest together?', 'In sorted order, it is enough to compare each time with the one two places before it.'],
    bruteForce: {
      idea: 'Collect each person’s times and try every group of three.',
      code: `from itertools import combinations

def badge_alerts(swipes):
    times = {}
    for name, minute in swipes:
        times.setdefault(name, []).append(minute)
    out = []
    for name, ts in times.items():
        if any(max(c) - min(c) <= 60 for c in combinations(ts, 3)):
            out.append(name)
    return sorted(out)`,
      time: '$O(n³)$', space: '$O(n)$',
    },
    optimized: {
      idea: 'Group the times by person and sort each group. Three swipes fit in 60 minutes exactly when some time is at most 60 after the one two places before it.',
      code: `def badge_alerts(swipes):
    times = {}
    for name, minute in swipes:
        times.setdefault(name, []).append(minute)
    out = []
    for name, ts in times.items():
        ts.sort()
        if any(ts[i] - ts[i - 2] <= 60 for i in range(2, len(ts))):
            out.append(name)
    return sorted(out)`,
      time: '$O(n log n)$', space: '$O(n)$',
    },
    whyItWorks: [
      { t: 'p', text: 'If the check succeeds, the times at positions `i - 2`, `i - 1` and `i` are three swipes within 60 minutes, so the alert is right.' },
      { t: 'p', text: 'Now suppose some three swipes fit within 60 minutes, and let the last of them be at sorted position `i`. The first of them is at position `i - 2` or earlier, so `ts[i - 2]` is at least as late as it. The difference `ts[i] - ts[i - 2]` is then at most 60, and the check finds it.' },
      { t: 'p', text: 'Sorting the groups costs $O(n log n)$ in total, because the group sizes add up to $n$. Everything else is linear, apart from sorting the names.' },
    ],
    tests: [
      { input: 'badge_alerts([["ana", 100], ["bo", 10], ["ana", 160], ["ana", 130], ["bo", 20]])', expected: "['ana']" },
      { input: 'badge_alerts([["cy", 0], ["cy", 40], ["cy", 80], ["cy", 120]])', expected: '[]' },
      { input: 'badge_alerts([])', expected: '[]' },
      { input: 'badge_alerts([["zed", 5], ["zed", 5], ["amy", 61], ["zed", 5], ["amy", 0], ["amy", 30]])', expected: "['zed']" },
      { input: 'badge_alerts([["kim", 500], ["kim", 0], ["kim", 440], ["kim", 100], ["kim", 470], ["abe", 60], ["abe", 0], ["abe", 1]])', expected: "['abe', 'kim']" },
      { input: 'badge_alerts([["p" + str(i % 2), i * 25] for i in range(50000)])', expected: '[]' },
      { input: 'badge_alerts([["solo", i * 31] for i in range(50000)] + [["solo", 7]])', expected: "['solo']" },
    ],
  },
  {
    id: 'final-exam/charging-stop', title: 'Delivery with a charging stop', level: 'hard', patterns: ['shortest-path'],
    statement: [
      { t: 'p', text: 'Places are numbered from 0 to `n - 1`. Each road `[u, v, w]` goes one way, from `u` to `v`, and takes `w` minutes. An electric van drives from `start` to `goal` and must pass through at least one place in `chargers` on the way. The start and the goal count if they have a charger. Charging takes no time, and places and roads can be used more than once.' },
      { t: 'p', text: 'Return the fewest minutes the trip can take, or `-1` if it is impossible.' },
    ],
    examples: [
      { input: 'n = 4, roads = [[0, 1, 1], [1, 3, 1], [0, 2, 4], [2, 3, 3], [1, 2, 2]], start = 0, goal = 3, chargers = [2]', output: '6', explanation: 'The fastest route, 0 → 1 → 3, has no charger. The best route that has one is 0 → 1 → 2 → 3, which takes 1 + 2 + 3 minutes.' },
      { input: 'n = 3, roads = [[0, 1, 5], [0, 2, 1]], start = 0, goal = 1, chargers = [2]', output: '-1', explanation: 'No road leaves the charger at 2.' },
    ],
    constraints: ['$1 ≤ n ≤ 20,000$', '$0 ≤$ number of roads $≤ 50,000$', '$0 ≤ w ≤ 10,000$', '`chargers` may be empty or contain every place.'],
    hints: ['Fix the charger that is used. What are the two halves of the trip?', 'One run of Dijkstra’s algorithm gives the distance from the start to every charger. You also need the distance from every charger to the goal.', 'The distance from every place to the goal is one more run, on the graph with all roads reversed.'],
    bruteForce: {
      idea: 'For each charger, run Dijkstra’s algorithm from the start to the charger and again from the charger to the goal.',
      code: `import heapq

def fastest_with_charge(n, roads, start, goal, chargers):
    adj = [[] for _ in range(n)]
    for u, v, w in roads:
        adj[u].append((v, w))

    def distance(a, b):
        dist, heap = {a: 0}, [(0, a)]
        while heap:
            d, u = heapq.heappop(heap)
            if u == b:
                return d
            if d > dist[u]:
                continue
            for v, w in adj[u]:
                if d + w < dist.get(v, float("inf")):
                    dist[v] = d + w
                    heapq.heappush(heap, (d + w, v))
        return float("inf")

    best = min((distance(start, c) + distance(c, goal) for c in chargers), default=float("inf"))
    return best if best < float("inf") else -1`,
      time: '$O(c · (n + m) log n)$ for $c$ chargers and $m$ roads', space: '$O(n + m)$',
    },
    optimized: {
      idea: 'Run Dijkstra’s algorithm twice: from the start, and from the goal with every road reversed. Then add the two distances at each charger and take the smallest sum.',
      code: `import heapq

def fastest_with_charge(n, roads, start, goal, chargers):
    out, back = [[] for _ in range(n)], [[] for _ in range(n)]
    for u, v, w in roads:
        out[u].append((v, w))
        back[v].append((u, w))

    def distances(source, adj):
        dist = [float("inf")] * n
        dist[source] = 0
        heap = [(0, source)]
        while heap:
            d, u = heapq.heappop(heap)
            if d > dist[u]:
                continue
            for v, w in adj[u]:
                if d + w < dist[v]:
                    dist[v] = d + w
                    heapq.heappush(heap, (d + w, v))
        return dist

    from_start = distances(start, out)
    to_goal = distances(goal, back)
    best = min((from_start[c] + to_goal[c] for c in chargers), default=float("inf"))
    return best if best < float("inf") else -1`,
      time: '$O((n + m) log n)$', space: '$O(n + m)$',
    },
    whyItWorks: [
      { t: 'p', text: 'Every valid trip passes through some charger $c$. Cut it at $c$: the first part takes at least the shortest distance from the start to $c$, and the second at least the shortest distance from $c$ to the goal. So no trip beats the smallest sum.' },
      { t: 'p', text: 'That sum can be reached. Joining the two shortest paths at the best $c$ is allowed, because places and roads can be used more than once.' },
      { t: 'p', text: 'Reversing every road turns each path from $c$ to the goal into a path from the goal to $c$ of the same length. One run from the goal on the reversed graph therefore gives all the second halves. Dijkstra’s algorithm is valid because no weight is negative.' },
    ],
    tests: [
      { input: 'fastest_with_charge(4, [[0, 1, 1], [1, 3, 1], [0, 2, 4], [2, 3, 3], [1, 2, 2]], 0, 3, [2])', expected: '6' },
      { input: 'fastest_with_charge(3, [[0, 1, 5], [0, 2, 1]], 0, 1, [2])', expected: '-1' },
      { input: 'fastest_with_charge(2, [[0, 1, 7]], 0, 1, [0])', expected: '7' },
      { input: 'fastest_with_charge(1, [], 0, 0, [0])', expected: '0' },
      { input: 'fastest_with_charge(2, [[0, 1, 7]], 0, 1, [])', expected: '-1' },
      { input: 'fastest_with_charge(3, [[0, 1, 2], [0, 2, 3], [2, 0, 4]], 0, 1, [2])', expected: '9' },
      { input: 'fastest_with_charge(20000, [[i, i + 1, 1] for i in range(19999)] + [[i, i + 2, 1] for i in range(19998)], 0, 19999, list(range(1, 20000, 2)))', expected: '10000' },
    ],
  },
  {
    id: 'final-exam/reading-days', title: 'Even reading days', level: 'interview', patterns: ['dp-1d'],
    statement: [
      { t: 'p', text: 'You read a book over as many days as you like. `chapters[i]` is the length of chapter `i` in pages. Each day you read one or more whole chapters, in order, and at most `cap` pages. A day on which you read `p` pages has a penalty of `(cap - p) ** 2`. The last day has no penalty.' },
      { t: 'p', text: 'Return the smallest possible total penalty.' },
    ],
    examples: [
      { input: 'chapters = [3, 2, 2, 5], cap = 6', output: '13', explanation: 'Read 3 pages, then 2 + 2, then 5. The penalty is 9 + 4, and the last day is free. Filling the first day with 3 + 2 is worse: 1 + 16 = 17.' },
      { input: 'chapters = [4, 1], cap = 5', output: '0', explanation: 'Everything fits on one day, and the last day is free.' },
    ],
    constraints: ['$1 ≤$ number of chapters $≤ 5,000$', '$1 ≤$ `chapters[i]` $≤$ `cap` $≤ 1,000$'],
    hints: ['Filling each day as full as possible is not always best. Can you find a case where it fails?', 'Once you decide which chapters the first day covers, what is left is the same problem on fewer chapters.', 'Let `best[i]` be the smallest penalty for reading from chapter `i` to the end. Compute it from the last chapter backwards.'],
    bruteForce: {
      idea: 'Try every possible first day and solve the rest recursively.',
      code: `def least_penalty(chapters, cap):
    def solve(i):
        if sum(chapters[i:]) <= cap:
            return 0
        best, pages = float("inf"), 0
        for j in range(i, len(chapters)):
            pages += chapters[j]
            if pages > cap:
                break
            best = min(best, (cap - pages) ** 2 + solve(j + 1))
        return best

    return solve(0)`,
      time: '$O(2ⁿ · n)$', space: '$O(n²)$',
    },
    optimized: {
      idea: 'Fill `best` from the end. If the remaining chapters fit in one day, that day is the last and costs nothing. Otherwise, try every number of chapters for today.',
      code: `def least_penalty(chapters, cap):
    n = len(chapters)
    best = [0] * (n + 1)
    left = 0
    for i in range(n - 1, -1, -1):
        left += chapters[i]
        if left <= cap:
            continue            # the rest fits on the last day: best[i] stays 0
        best[i], pages = float("inf"), 0
        for j in range(i, n):
            pages += chapters[j]
            if pages > cap:
                break
            best[i] = min(best[i], (cap - pages) ** 2 + best[j + 1])
    return best[0]`,
      time: '$O(n · min(n, cap))$', space: '$O(n)$',
    },
    whyItWorks: [
      { t: 'p', text: 'The proof is by induction from the last chapter backwards: `best[i]` is the smallest penalty for the chapters from `i` on. If they all fit on one day, the penalty is 0, and no penalty is negative.' },
      { t: 'p', text: 'Otherwise today is not the last day. It covers chapters `i` to `j` for some `j` that keeps the total within `cap`, and it costs `(cap - pages) ** 2`. What follows does not depend on how today was chosen, only on where it stopped, so its best cost is `best[j + 1]`. The loop tries every `j`, so it finds the minimum.' },
      { t: 'p', text: 'Every chapter has at least one page, so the inner loop runs at most `cap + 1` times. A greedy rule fails because a full day now can force a nearly empty one later, and the penalty is squared.' },
    ],
    tests: [
      { input: 'least_penalty([3, 2, 2, 5], 6)', expected: '13' },
      { input: 'least_penalty([4, 1], 5)', expected: '0' },
      { input: 'least_penalty([1, 3, 3, 2, 6], 7)', expected: '13' },
      { input: 'least_penalty([6, 6, 6], 6)', expected: '0' },
      { input: 'least_penalty([1], 9)', expected: '0' },
      { input: 'least_penalty([2, 2, 2, 2, 2], 5)', expected: '2' },
      { input: 'least_penalty([i * 37 % 50 + 1 for i in range(5000)], 1000)', expected: '18826' },
    ],
  },
];

export default { questions, problems };
