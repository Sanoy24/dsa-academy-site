// Final exam, form B: 42 written questions (36 essential, 6 advanced) and 3 coding problems.
import { mcq, cost, short, trace } from './build.js';

const questions = [
  // ── I Foundations
  cost('b-f1', 'time-complexity', 'What is the worst-case running time of `repeats` on a list of $n$ items?', [
    ['$Θ(n²)$', '`x in seen` scans a list. If all items differ, `seen` grows to $n$ items and the scans add up to $0 + 1 + … + (n−1)$.'],
    ['$Θ(n)$', 'There is one visible loop, but `x in seen` is a hidden second one. It would be linear if `seen` were a set.'],
    ['$Θ(n log n)$', 'That would fit a binary search in a sorted list. `in` on a list checks one item after another.'],
    ['$Θ(n³)$', 'There are only two levels of repetition: the loop and the scan inside `in`. Appending is $O(1)$ amortized.'],
  ], `def repeats(a):
    seen, count = [], 0
    for x in a:
        if x in seen:
            count += 1
        else:
            seen.append(x)
    return count`),
  mcq('b-f2', 'asymptotic-notation', 'Which list is in order from slowest to fastest growth?', [
    ['$log₂(n²)$, $√n$, $n log n$, $n^1.5$, $2ⁿ$, $n!$', '$log₂(n²)$ is only $2 log₂ n$, and any power of $n$ outgrows a logarithm. So $√n$ beats it, and $n·√n$ beats $n log n$.'],
    ['$√n$, $log₂(n²)$, $n log n$, $n^1.5$, $2ⁿ$, $n!$', 'The square inside the logarithm only doubles it, so $√n$ grows faster.'],
    ['$log₂(n²)$, $√n$, $n^1.5$, $n log n$, $2ⁿ$, $n!$', 'Divide both middle terms by $n$: $√n$ grows faster than $log n$.'],
    ['$log₂(n²)$, $√n$, $n log n$, $n^1.5$, $n!$, $2ⁿ$', '$n!$ multiplies by ever larger factors and $2ⁿ$ always by 2, so $n!$ is faster.'],
  ]),
  trace('b-f3', 'recursion', `def f(n):
    if n == 0:
        return ""
    return f(n // 2) + str(n % 2)

print(f(13))`, '1101', 'The calls are f(13), f(6), f(3), f(1), f(0), and their remainders are 1, 0, 1, 1. Each call adds its digit after the recursive result, so the last remainder comes first. This is 13 in binary.'),
  mcq('b-f4', 'python-toolkit', 'Each container holds $n$ items. Which operation takes $O(1)$ time?', [
    ['`d.popleft()` on a deque', 'A deque removes from either end without moving the other items.'],
    ['`a.pop(0)` on a list', 'All the other items move one place to the left: $Θ(n)$.'],
    ['`heapq.heappop(h)` on a heap', 'The new root is sifted down through up to $log₂ n$ levels.'],
    ['`min(s)` on a set', 'A set has no order, so every item has to be looked at.'],
  ]),
  trace('b-f5', 'memory-and-references', `grid = [[0] * 2] * 3
grid[0][1] = 7
row = grid[1][:]
row[0] = 5
print(grid, row)`, '[[0, 7], [0, 7], [0, 7]] [5, 7]', '`* 3` repeats a reference to one inner list, so the 7 shows up in all three rows. The slice makes a new list, so changing `row` does not affect the grid.'),
  cost('b-f6', 'analyzing-recursion', 'Solve $T(n) = 2T(n/2) + n²$.', [
    ['$Θ(n²)$', 'Level $i$ costs $2ⁱ · (n/2ⁱ)² = n²/2ⁱ$. The levels shrink by half each time, so all of them together cost less than $2n²$.'],
    ['$Θ(n² log n)$', 'This would need every level to cost $n²$. Here each level costs half as much as the one above.'],
    ['$Θ(n log n)$', 'That is the answer when the work outside the recursion is $n$. The root alone already costs $n²$ here.'],
    ['$Θ(n³)$', 'The number of levels is $log₂ n$ and not $n$, and the levels get cheaper.'],
  ]),

  // ── II Data Structures
  mcq('b-d1', 'queues-and-deques', 'A queue is built from two stacks. New items are pushed on `inbox`, and items leave from the top of `outbox`. What goes wrong if `inbox` is poured into `outbox` while `outbox` still holds items?', [
    ['Items leave in the wrong order.', 'The newer items land on top of older ones that are still waiting, so they leave first.'],
    ['Only the cost: a dequeue is no longer $O(1)$ amortized.', 'Each item is still moved at most once. The problem is the order and not the cost.'],
    ['Some items leave the queue twice.', 'Pouring pops an item from one stack and pushes it on the other, so it is never in both.'],
    ['Nothing, because pouring always reverses the order correctly.', 'Pouring puts the poured items in the right order among themselves, but not relative to those already in `outbox`.'],
  ]),
  short('b-d2', 'tree-traversals', 'A binary tree has preorder `A B D E C F` and inorder `D B E A F C`. What is its postorder?', ['D E B F C A', 'DEBFCA', 'D, E, B, F, C, A'], 'A is the root, with `D B E` on its left and `F C` on its right. B is the root of the left part, with children D and E. C is the root of the right part, with left child F.'),
  mcq('b-d3', 'heaps', 'Building a heap by sifting down from the last parent to the root takes $O(n)$ time, although one sift-down can take $log₂ n$ steps. Why?', [
    ['Most nodes are near the bottom and can only sink a short way.', 'At most about $n/2^(h+1)$ nodes have height $h$, and $Σ h/2^(h+1)$ is bounded by a constant.'],
    ['Each sift-down takes $O(1)$ steps in the worst case.', 'The root can sink through all $log₂ n$ levels.'],
    ['Only the root has to be sifted down.', 'That is enough after removing the minimum, when both subtrees are heaps already. Here nothing is ordered yet.'],
    ['Inserting an item into a heap takes $O(1)$ time even in the worst case.', 'This method does not insert at all, and an insertion can climb $log₂ n$ levels.'],
  ]),
  mcq('b-d4', 'tries', 'You store 100,000 words. For each query prefix of length $m$, you must say how many words start with it. Which structure answers in $O(m)$, whatever the number of words?', [
    ['A trie that keeps in each node the number of words passing through it', 'Walk down $m$ letters and read the count.'],
    ['A hash set of the words', 'A hash set finds whole words. Counting by prefix would mean checking every word.'],
    ['A sorted list of the words, with binary search', 'Two binary searches work, but they take $O(m log n)$, which depends on the number of words.'],
    ['A binary search tree of the words', 'Finding where the prefix range begins takes at least $log n$ comparisons, so it also depends on the number of words.'],
  ]),
  mcq('b-d5', 'hashing-internals', 'A hash table uses open addressing with linear probing. To delete a key, someone simply marks its slot as empty. What goes wrong?', [
    ['Later searches can miss keys that are still in the table.', 'A search stops at the first empty slot. Keys that were pushed past the deleted one can no longer be reached. A “deleted” marker fixes this.'],
    ['The next insertion can overwrite a key that is still in use.', 'Insertions write only into free slots, and this slot really is free.'],
    ['The load factor becomes too high.', 'A deletion lowers the load factor.'],
    ['Nothing, as long as the table is never resized.', 'Resizing would actually repair the damage, because it places every key again. The searches before it are wrong.'],
  ]),
  short('b-dx', 'red-black-trees', 'In a red-black tree, the shortest path from the root to an empty leaf passes 3 keys, all of them black. What is the largest number of keys that a path from the root to an empty leaf of this tree can pass?', ['6', 'six'], 'Every path has the same number of black nodes, 3 here. A red node cannot have a red child and the root is black, so at most one red node follows each black one: 3 + 3.'),

  // ── III Core Algorithms & Patterns
  trace('b-a1', 'sliding-window', `s = "abcbda"
last, start, best = {}, 0, 0
for i, ch in enumerate(s):
    if last.get(ch, -1) >= start:
        start = last[ch] + 1
    last[ch] = i
    best = max(best, i - start + 1)
print(start, best)`, '2 4', 'The second `b` moves `start` to 2. The second `a` was last seen at 0, before the window, so it moves nothing. The longest stretch without repeats is `cbda`.'),
  short('b-a2', 'prefix-sums', 'How many contiguous subarrays of `[1, 2, 1, -1, 3]` have a sum of exactly 3?', ['5', 'five'], 'The prefix sums are 0, 1, 3, 4, 3, 6. Count the pairs that differ by 3: 0 with each 3, 1 with 4, and each 3 with 6. That is 2 + 1 + 2.'),
  mcq('b-a3', 'sorting-fundamentals', 'Records have a name and a score. You sort them by name and then sort the result by score, both times with a stable sort. What is the final order?', [
    ['By score, and by name among equal scores', 'The second sort decides the main order. Being stable, it leaves equal scores in the order they had, which was by name.'],
    ['By name, and by score among equal names', 'The last sort decides the main order, and it was by score. For this result, sort by score first.'],
    ['By score, with equal scores in no particular order', 'That is all an unstable sort would promise.'],
    ['By score, with equal scores in their original input order', 'The first sort has already replaced the input order. Stability keeps the order that the second sort receives.'],
  ]),
  mcq('b-a4', 'heap-patterns', 'You must keep the $k$ largest of a long stream of $n$ numbers, using only $O(k)$ memory. What is the usual choice?', [
    ['A min-heap of size $k$', 'Its root is the smallest number kept, which is the one to compare with and replace. That takes $O(n log k)$ in total.'],
    ['A max-heap of size $k$', 'Its root is the largest number kept, which must never be dropped. The one to replace is somewhere among the leaves.'],
    ['A max-heap of all the numbers', 'Taking $k$ items from it gives the right answer, but it needs $O(n)$ memory.'],
    ['A sorted list of $k$ numbers', 'It fits in memory, but each insertion moves up to $k$ items, so it takes $O(n · k)$ in the worst case.'],
  ]),
  mcq('b-a5', 'backtracking', 'This code lists the distinct subsets of a sorted list with repeated values. What happens if `j > start` is changed to `j > 0`?', [
    ['Subsets that contain a value twice disappear.', 'For `[2, 2]`, the second 2 is now skipped even just after the first was chosen, so `[2, 2]` is never built.'],
    ['Some subsets are listed twice.', 'The new test skips at least as often as the old one, so it cannot add duplicates.'],
    ['Nothing changes, because the list is sorted.', 'Sorting puts equal values side by side. The test must still tell “same level” from “one level deeper”.'],
    ['The recursion never ends.', 'Each call starts at `j + 1`, which grows, so it still ends.'],
  ], `def go(start, chosen):
    out.append(chosen[:])
    for j in range(start, len(a)):
        if j > start and a[j] == a[j - 1]:
            continue
        chosen.append(a[j])
        go(j + 1, chosen)
        chosen.pop()`),
  trace('b-a6', 'bit-manipulation', `x = 44
x &= x - 1
print(x, x & -x, x ^ 8)`, '40 8 32', '44 is 101100 in binary. The second line clears the lowest set bit, which leaves 101000 = 40. `x & -x` keeps only the lowest set bit, 8. XOR with 8 switches that bit off.'),

  // ── IV Graphs
  mcq('b-g1', 'graph-basics', 'A graph has 100,000 vertices and 200,000 undirected edges. You will run several breadth-first searches on it. How should you store it?', [
    ['As adjacency lists', 'They hold 400,000 entries, and a search reads each one once: $O(V + E)$.'],
    ['As an adjacency matrix, because testing an edge takes $O(1)$', 'It would need 10¹⁰ cells, and listing the neighbours of one vertex would read a row of 100,000.'],
    ['As a list of edges, because it is the smallest', 'It is small, but finding the neighbours of one vertex means reading all the edges.'],
    ['Any of these: the search takes $O(V + E)$ in every case', 'That bound assumes that neighbours can be listed directly. With a matrix the search takes $O(V²)$.'],
  ]),
  short('b-g2', 'union-find', 'A union-find structure starts with 7 separate items, 0 to 6. After union(0, 1), union(2, 3), union(1, 3), union(0, 2) and union(4, 5), how many groups are there?', ['3', 'three'], 'union(0, 2) changes nothing, because both are already in {0, 1, 2, 3}. So four unions merge something: 7 − 4 = 3. The groups are {0, 1, 2, 3}, {4, 5} and {6}.'),
  mcq('b-g3', 'dijkstra', 'The directed edges are `S→A` 2, `S→B` 3, `B→A` −2 and `A→C` 5. Dijkstra’s algorithm runs from S and never changes a vertex once it is final. Which distance does it report for C?', [
    ['7', 'A becomes final at 2, before B is processed. The cheaper route to A, 3 − 2 = 1, is found too late, so C keeps 2 + 5.'],
    ['6', 'That is the true distance, 3 − 2 + 5. The algorithm misses it because of the negative edge.'],
    ['It never ends', 'Every vertex becomes final once, so it always ends. A graph with a negative edge can only make its answers wrong.'],
    ['8', 'This would need an edge from B to C, and there is none.'],
  ]),
  mcq('b-g4', 'bipartite', 'Which of these graphs is not bipartite?', [
    ['A cycle of 5 vertices', 'Two colours must alternate around the cycle. With an odd number of vertices, the last and the first get the same colour.'],
    ['A tree of 5 vertices', 'A tree has no cycles, so colouring by depth always works.'],
    ['A cycle of 6 vertices', 'The colours alternate and meet correctly, because 6 is even.'],
    ['A 4 × 4 grid with edges between side-by-side cells', 'Colour it like a chessboard: every step changes the colour.'],
  ]),
  mcq('b-g5', 'shortest-paths-intro', 'Every edge of a large graph costs 0 or 1. Which method finds the cheapest paths from one vertex with the best worst-case running time?', [
    ['Breadth-first search with a deque: cost-0 moves go to the front, cost-1 moves to the back', 'The deque stays sorted by distance, so no heap is needed: $O(V + E)$.'],
    ['Plain breadth-first search with a queue', 'It is as fast, but it finds the fewest edges. A path of five free edges is cheaper than one edge of cost 1.'],
    ['Dijkstra’s algorithm with a binary heap', 'It is correct, but the heap adds a logarithmic factor that these weights do not need.'],
    ['Bellman-Ford', 'It is correct, but takes $O(V · E)$. It is meant for negative weights.'],
  ]),
  mcq('b-gx', 'bridges-articulation', 'In a depth-first search of an undirected graph, `disc` is the discovery time, and `low[v]` is the earliest discovery time reachable from the subtree of `v` using at most one back edge. The tree edge from `u` down to `v` is a bridge exactly when:', [
    ['`low[v] > disc[u]`', 'Nothing in the subtree of `v` reaches `u` or anything above it except through this edge.'],
    ['`low[v] >= disc[u]`', 'This is the test for an articulation point. If the two are equal, a back edge reaches `u` itself, so removing the edge disconnects nothing.'],
    ['`low[v] < disc[u]`', 'This says that the subtree reaches above `u` some other way, so the edge is on a cycle.'],
    ['`disc[v] > low[u]`', 'This holds for almost every tree edge, because `v` is discovered after `u`.'],
  ]),

  // ── V Dynamic Programming
  cost('b-p1', 'memoization-and-tabulation', 'A memoized function `f(i, j)` has $0 ≤ i ≤ n$ and $0 ≤ j ≤ m$. Besides its recursive calls, each evaluation loops over up to $m$ choices. What is the total running time?', [
    ['$O(n · m²)$', 'There are about $n·m$ states. Each is evaluated once and does $O(m)$ work. Repeated calls only look up the answer.'],
    ['$O(n · m)$', 'This counts the states but not the loop inside each one.'],
    ['$O(mⁿ)$', 'That is the cost without memoization, when every path of choices is followed separately.'],
    ['$O(n² · m)$', 'The loop is over $m$ choices, so the factor $m$ is the one that appears twice.'],
  ]),
  short('b-p2', 'dp-2d', 'Moving only right or down, what is the smallest path sum from the top left to the bottom right of the grid `[[2, 1, 4], [3, 9, 1], [1, 2, 1]]`?', ['9', 'nine'], 'The table of best sums is 2 3 7, then 5 12 8, then 6 8 9. Two paths reach 9: along the top and down, or down and along the bottom.'),
  mcq('b-p3', 'dp-state-machine', 'You trade one stock, and after selling you must wait one day before buying again. Each day has the best totals `hold`, `sold` (sold today) and `rest` (own nothing and free to buy). What happens if buying is written as `hold = max(hold, sold - price)`, using yesterday’s `sold`?', [
    ['It allows buying on the day right after a sale.', 'Yesterday’s `sold` means that yesterday was the sale. Buying must come from `rest`, which already includes the waiting day.'],
    ['It allows holding two shares at once.', 'Buying still starts from a state that owns nothing.'],
    ['It allows selling and buying on the same day.', 'The formula uses the value from yesterday, so at least one day has passed.'],
    ['Nothing: `sold` and `rest` always have the same value.', '`rest` can be larger, for example when the last sale was long ago and selling today would bring less.'],
  ]),
  trace('b-p4', 'dp-space-optimization', `row = [1] * 4
for _ in range(2):
    for c in range(1, 4):
        row[c] += row[c - 1]
print(row)`, '[1, 3, 6, 10]', 'This counts grid paths with one row of memory. When `row[c]` is updated it still holds the value from above, and `row[c - 1]` already holds the new value from the left. The row becomes `[1, 2, 3, 4]` and then `[1, 3, 6, 10]`.'),
  mcq('b-p5', 'recognizing-dp', 'Which of these problems needs dynamic programming, because no simple greedy rule solves it?', [
    ['Choose non-overlapping jobs with the largest total pay', 'Taking a job can block two that pay more together, so both choices must be compared: take it or skip it.'],
    ['Choose as many non-overlapping jobs as possible', 'Always taking the job that ends first is optimal, by an exchange argument.'],
    ['Find the fewest rooms that can hold a set of meetings', 'The answer is the largest number of meetings going on at once, which one sweep finds.'],
    ['Fill a bag with the most valuable mix when items can be cut', 'Taking items by value per weight is optimal when fractions are allowed.'],
  ]),
  mcq('b-px', 'bitmask-dp', 'The bitmask DP for the shortest round trip through $n$ cities builds a route one city at a time. What must its state contain?', [
    ['The set of visited cities and the current city', 'The set says where you can still go, and the current city gives the cost of the next step. That makes $2ⁿ · n$ states.'],
    ['Only the set of visited cities', 'The cost of the next step depends on where you are, and the set does not say.'],
    ['The visited cities in the order they were visited', 'This is enough but wasteful. There can be $n!$ orders, and the order of earlier cities does not affect later costs.'],
    ['The current city and how many cities were visited', 'This does not say which cities are left, so the route could visit one twice.'],
  ]),

  // ── VI Advanced Topics
  mcq('b-v1', 'gcd-and-primes', 'For each prime $p$, the Sieve of Eratosthenes starts crossing out at $p²$ and not at $2p$. Why is that correct?', [
    ['Every smaller multiple of $p$ has a smaller prime factor and is crossed out already.', 'A multiple $k·p$ with $1 < k < p$ has a prime factor of $k$, which is less than $p$.'],
    ['No multiple of $p$ lies between $p$ and $p²$.', 'There are $p − 2$ of them, from $2p$ up to $(p − 1)p$. They are skipped because smaller primes have crossed them out.'],
    ['The smaller multiples of $p$ are all even.', '$3 · 5 = 15$ is odd and less than 25. It was crossed out as a multiple of 3.'],
    ['It skips some composite numbers, but a later step removes them.', 'Nothing is skipped, and there is no later step.'],
  ]),
  trace('b-v2', 'gcd-and-primes', `a, b = 48, 180
steps = 0
while b:
    a, b = b, a % b
    steps += 1
print(a, steps)`, '12 4', 'The pairs are (48, 180), (180, 48), (48, 36), (36, 12), (12, 0). The first step only swaps the two numbers, because 48 % 180 is 48.'),
  short('b-v3', 'modular-arithmetic', 'What is the last digit of $7^2026$?', ['9', 'nine'], 'The last digits of the powers of 7 repeat: 7, 9, 3, 1. Since 2026 leaves remainder 2 when divided by 4, take the second one.'),
  mcq('b-vx1', 'segment-trees', 'What does lazy propagation do when a segment tree adds a value to a whole range?', [
    ['It updates the nodes that cover the range and passes the change to their children only when they are needed.', 'Only $O(log n)$ nodes are touched. A pending value is pushed down when a later operation has to go below that node.'],
    ['It collects the updates and rebuilds the tree before the next query.', 'A rebuild takes $O(n)$, so alternating updates and queries would be slow.'],
    ['It updates every leaf in the range and leaves the inner nodes out of date.', 'Up to $n$ leaves would change, which is exactly the cost that laziness avoids.'],
    ['It answers a query approximately until the change has reached the leaves.', 'Answers are always exact, because pending values are taken into account on the way down.'],
  ]),
  mcq('b-vx2', 'string-hashing', 'In the Rabin-Karp algorithm, the hash of a window equals the hash of the pattern. What should happen next?', [
    ['Compare the window with the pattern letter by letter.', 'Equal strings always have equal hashes, but different strings can share one, so the match must be confirmed.'],
    ['Report a match, because equal hashes mean equal strings.', 'There are more strings than hash values, so some different strings must share a hash.'],
    ['Skip the window, because it is probably a collision.', 'With a good modulus collisions are rare, so this is probably a real match.'],
    ['Pick a larger modulus and start again.', 'That makes collisions rarer but never impossible, and one equal hash is no reason to restart.'],
  ]),
  short('b-vx3', 'geometry', 'Let $P = (1, 1)$, $Q = (4, 2)$ and $R = (2, 5)$. What is the cross product of the vector from $P$ to $Q$ with the vector from $P$ to $R$?', ['11', '+11'], 'The vectors are (3, 1) and (1, 4), and 3 · 4 − 1 · 1 = 11. It is positive, so going from P to Q to R turns left.'),

  // ── VII Interview Mastery
  mcq('b-i1', 'understanding-the-problem', 'You are asked to merge overlapping intervals, and no examples are given. Which question settles something the statement leaves open?', [
    ['Do `[1, 3]` and `[3, 5]` overlap?', 'They share only an end point. Both readings are reasonable, and the answer decides between `<` and `<=`.'],
    ['Do `[1, 5]` and `[2, 3]` overlap?', 'One lies inside the other, so they overlap under any reading.'],
    ['Do `[1, 4]` and `[3, 6]` overlap?', 'They share everything from 3 to 4, so they overlap under any reading.'],
    ['Do `[1, 2]` and `[5, 6]` overlap?', 'There is a wide gap between them, so they do not overlap under any reading.'],
  ]),
  mcq('b-i2', 'choosing-patterns', 'You process 100,000 requests in order. Each one either connects two computers or asks whether two computers are connected, directly or through others. Which technique fits best?', [
    ['Union-find', 'Connections are only ever added, and both kinds of request take almost constant time.'],
    ['A breadth-first search for each question', 'It is correct, but each question could visit the whole network: up to $O(V + E)$ every time.'],
    ['Topological sort', 'It puts directed dependencies in order. These connections have no direction.'],
    ['A hash map from each computer to its direct neighbours', 'It answers only for direct connections, not for those through other computers.'],
  ]),
  mcq('b-i3', 'data-structure-design', 'A set must support insert, delete and “return a random member” in $O(1)$ on average. It keeps the values in a list, and a hash map from each value to its position. How does it delete a value in $O(1)$?', [
    ['Move the last value into its place, update that value’s position, and drop the last slot.', 'The order in the list does not matter, so one move closes the gap.'],
    ['Call `list.remove(value)` and delete the value from the map.', '`remove` searches the list and moves everything after the value: $O(n)$. The stored positions would also become wrong.'],
    ['Put `None` in its place and delete the value from the map.', 'The gaps stay. After many deletions a random choice hits mostly gaps and has to be repeated.'],
    ['Delete it from the map only, and leave the list unchanged.', 'The random choice reads the list, so it could still return the deleted value.'],
  ]),
  trace('b-i4', 'edge-cases-and-traps', `a = [1, 2, 3]
print(a[-1:], a[5:], "10" < "9", a.index(max(a)))`, '[3] [] True 2', 'A slice outside the list is empty and raises no error. Strings compare letter by letter, and `"1"` comes before `"9"`, so numbers read as text sort wrongly.'),
  mcq('b-i5', 'interview-code', 'With ten minutes left, your code gives a wrong answer on one of the examples. What should you do first?', [
    ['Trace the smallest failing input by hand and find the first wrong value.', 'This locates the fault, and your reasoning stays visible. A small input makes the trace short.'],
    ['Change `<` to `<=` or shift an index by one, and run it again.', 'Without knowing the cause, a change that fixes this example can break another one.'],
    ['Delete the code and write a different solution.', 'Most bugs are one line. Ten minutes are enough to find it, but rarely enough to start over.'],
    ['Add a special case that returns the expected answer.', 'The fault is still there for every other input, and the interviewer will see it.'],
  ]),
  mcq('b-i6', 'brute-force-to-optimal', 'This finds the largest sum of `k` consecutive values, all positive. Which observation leads to an $O(n)$ solution?', [
    ['Neighbouring windows share $k − 1$ values, which are added up again each time.', 'This is the repeated work. Add the value that enters, subtract the one that leaves, and each step takes constant time.'],
    ['The slice copies $k$ values, so the sum should use indexes.', 'That saves memory, but adding $k$ values for every window still takes $O(n · k)$.'],
    ['`max` is called once per window.', 'Comparing two numbers takes constant time, so this adds only $O(n)$ in total.'],
    ['Sorting the values first would put the largest ones together.', 'The $k$ values must be consecutive in the original order, and sorting destroys it.'],
  ], `def best(a, k):
    top = 0
    for i in range(len(a) - k + 1):
        top = max(top, sum(a[i:i + k]))
    return top`),
];

const problems = [
  {
    id: 'final-exam/checkout-counters', title: 'Checkout counters', level: 'medium', patterns: ['top-k'],
    statement: [
      { t: 'p', text: 'A shop has `k` counters, numbered from 0, all free at time 0. Customers wait in one queue, and `times[i]` is how many minutes customer `i` needs. The first customer in the queue goes to the counter that becomes free first. If several are free at the same moment, the customer takes the one with the lowest number.' },
      { t: 'p', text: 'Return a list with the counter that serves each customer.' },
    ],
    examples: [
      { input: 'k = 2, times = [5, 2, 1, 4, 3]', output: '[0, 1, 1, 1, 0]', explanation: 'Counter 1 is free at 2, then at 3, then at 7. Counter 0 is free at 5, so it takes the last customer.' },
      { input: 'k = 3, times = [2, 2, 2, 1]', output: '[0, 1, 2, 0]', explanation: 'All counters are free again at 2, so the lowest number wins.' },
    ],
    constraints: ['$1 ≤ k ≤ 100,000$', '$0 ≤$ number of customers $≤ 100,000$', '$1 ≤$ `times[i]` $≤ 10⁶$'],
    hints: ['Which facts about the counters decide where the next customer goes?', 'You repeatedly need the smallest item of a changing collection. Which structure is made for that?', 'Store pairs (time when free, counter number). How do pairs compare when the times are equal?'],
    bruteForce: {
      idea: 'Keep the time at which each counter becomes free, and look at all of them for each customer.',
      code: `def assign_counters(k, times):
    free_at = [0] * k
    out = []
    for t in times:
        c = free_at.index(min(free_at))
        out.append(c)
        free_at[c] += t
    return out`,
      time: '$O(n · k)$', space: '$O(k)$',
    },
    optimized: {
      idea: 'Keep the pairs (time when free, counter) in a min-heap. Pairs compare by time first and by number second, which is exactly the rule.',
      code: `import heapq

def assign_counters(k, times):
    heap = [(0, c) for c in range(k)]    # already in heap order
    out = []
    for t in times:
        free_at, c = heap[0]
        out.append(c)
        heapq.heapreplace(heap, (free_at + t, c))
    return out`,
      time: '$O(k + n log k)$', space: '$O(k)$',
    },
    whyItWorks: [
      { t: 'p', text: 'Before each customer, the heap holds one pair for every counter, with the time at which it becomes free. This is true at the start, when every time is 0. Serving a customer changes only the chosen counter, and `heapreplace` replaces exactly that pair.' },
      { t: 'p', text: 'The root is the smallest pair: the earliest time and, among equal times, the lowest number. That is the counter the rule names, so every choice is right.' },
      { t: 'p', text: 'The first list is sorted, so it is a valid heap without extra work. Each customer costs one replacement, which takes $O(log k)$.' },
    ],
    tests: [
      { input: 'assign_counters(2, [5, 2, 1, 4, 3])', expected: '[0, 1, 1, 1, 0]' },
      { input: 'assign_counters(3, [2, 2, 2, 1])', expected: '[0, 1, 2, 0]' },
      { input: 'assign_counters(4, [])', expected: '[]' },
      { input: 'assign_counters(1, [3, 1, 2])', expected: '[0, 0, 0]' },
      { input: 'assign_counters(5, [9, 9])', expected: '[0, 1]' },
      { input: 'assign_counters(3, [4, 2, 2, 2, 5, 1, 1])', expected: '[0, 1, 2, 1, 2, 0, 1]' },
      { input: 'sum(assign_counters(50000, [i % 7 + 1 for i in range(100000)])) > 0', expected: 'True' },
    ],
  },
  {
    id: 'final-exam/fire-escape', title: 'Fire escape', level: 'hard', patterns: ['bfs', 'matrix-traversal'],
    statement: [
      { t: 'p', text: 'A building is a list of strings of equal length: `#` is a wall, `.` is floor, `P` is you and `F` is fire. Every minute you move one cell up, down, left or right. In the same minute, the fire spreads from every burning cell to its neighbours in those four directions. Neither you nor the fire can pass through walls.' },
      { t: 'p', text: 'You cannot enter a cell that is burning, or that catches fire in the minute you arrive. From a cell on the edge of the building, one more move takes you outside, and you are safe.' },
      { t: 'p', text: 'Return the fewest minutes you need to get outside, or `-1` if you cannot.' },
    ],
    examples: [
      { input: 'grid = ["####", "#PF#", "#..#", "#..#"]', output: '3', explanation: 'Go down twice, just ahead of the fire, and then leave through the bottom edge.' },
      { input: 'grid = ["###", "#P#", "#F#", "#.#"]', output: '-1', explanation: 'The fire is in the only way out.' },
    ],
    constraints: ['$1 ≤$ rows, columns $≤ 500$', 'There is exactly one `P`. There may be no `F` or several.'],
    hints: ['When does each cell catch fire? Does that depend on what you do?', 'One breadth-first search can start from every burning cell at once.', 'Then search from your own position, and enter a cell only if you arrive before the fire does.'],
    bruteForce: {
      idea: 'Simulate minute by minute: spread the fire over the whole grid, then move to every cell you could be in.',
      code: `def escape_time(grid):
    rows, cols = len(grid), len(grid[0])
    cells = [(r, c) for r in range(rows) for c in range(cols)]
    fire = {(r, c) for r, c in cells if grid[r][c] == "F"}
    here = {(r, c) for r, c in cells if grid[r][c] == "P"}
    near = lambda r, c: [(r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)]
    is_open = lambda r, c: 0 <= r < rows and 0 <= c < cols and grid[r][c] != "#"
    seen, minute = set(here), 0
    while here:
        minute += 1
        if any(r in (0, rows - 1) or c in (0, cols - 1) for r, c in here):
            return minute
        fire |= {q for p in cells if p in fire for q in near(*p) if is_open(*q)}
        here = {q for p in here for q in near(*p) if is_open(*q) and q not in fire and q not in seen}
        seen |= here
    return -1`,
      time: '$O((R · C)²)$ in the worst case', space: '$O(R · C)$',
    },
    optimized: {
      idea: 'Run one breadth-first search from all the fires to find when each cell burns. Run a second one from your position, entering a cell only if you arrive strictly earlier.',
      code: `from collections import deque

def escape_time(grid):
    rows, cols = len(grid), len(grid[0])
    INF = float("inf")

    def neighbours(r, c):
        for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
            if 0 <= nr < rows and 0 <= nc < cols and grid[nr][nc] != "#":
                yield nr, nc

    burns = [[INF] * cols for _ in range(rows)]
    fires, start = deque(), None
    for r in range(rows):
        for c in range(cols):
            if grid[r][c] == "F":
                burns[r][c] = 0
                fires.append((r, c))
            elif grid[r][c] == "P":
                start = (r, c)
    while fires:
        r, c = fires.popleft()
        for nr, nc in neighbours(r, c):
            if burns[nr][nc] == INF:
                burns[nr][nc] = burns[r][c] + 1
                fires.append((nr, nc))

    arrive = {start: 0}
    queue = deque([start])
    while queue:
        r, c = queue.popleft()
        t = arrive[(r, c)]
        if r in (0, rows - 1) or c in (0, cols - 1):
            return t + 1
        for cell in neighbours(r, c):
            if cell not in arrive and t + 1 < burns[cell[0]][cell[1]]:
                arrive[cell] = t + 1
                queue.append(cell)
    return -1`,
      time: '$O(R · C)$', space: '$O(R · C)$',
    },
    whyItWorks: [
      { t: 'p', text: 'The fire does not react to you, so the minute in which each cell starts to burn is fixed. A breadth-first search that starts from all the fires at once finds it, because it reaches every cell from the nearest fire.' },
      { t: 'p', text: 'You may enter a cell at minute $t$ exactly when $t$ is less than its burning time. Arriving earlier is never worse: any route that is safe after a late arrival is also safe after an early one. So only the earliest arrival at each cell matters, and the second search finds it.' },
      { t: 'p', text: 'Cells leave the queue in order of arrival time. The first edge cell to come out is therefore the nearest one you can reach safely, and one more move takes you outside. Each search visits every cell at most once.' },
    ],
    tests: [
      { input: 'escape_time(["####", "#PF#", "#..#", "#..#"])', expected: '3' },
      { input: 'escape_time(["###", "#P#", "#F#", "#.#"])', expected: '-1' },
      { input: 'escape_time(["P"])', expected: '1' },
      { input: 'escape_time(["#####", "#P..#", "###.#", "###.#"])', expected: '5' },
      { input: 'escape_time(["#####", "#P..#", "#F#.#", "###.#"])', expected: '5' },
      { input: 'escape_time(["######", "#P...#", "####.#", "#F...#", "####.#"])', expected: '-1' },
      { input: 'escape_time(["#" * 301] + ["#" + "." * 299 + "#"] * 149 + ["#" + "." * 149 + "P" + "." * 149 + "#"] + ["#" + "." * 299 + "#"] * 149 + ["#" * 300 + "."])', expected: '-1' },
      { input: 'escape_time(["." * 301] * 150 + ["." * 150 + "P" + "." * 150] + ["." * 301] * 149 + ["F" + "." * 300])', expected: '151' },
    ],
  },
  {
    id: 'final-exam/two-lanes', title: 'Two toll lanes', level: 'interview', patterns: ['dp-state-machine'],
    statement: [
      { t: 'p', text: 'A motorway has two lanes and is divided into sections. Driving section `i` costs `a[i]` in lane A and `b[i]` in lane B. You may start in either lane. Between two sections you may change lanes, which costs `fee` each time, but you can do so at most `k` times in total.' },
      { t: 'p', text: 'Return the lowest total cost of driving the whole motorway.' },
    ],
    examples: [
      { input: 'a = [1, 9, 1, 9], b = [9, 1, 9, 1], fee = 2, k = 2', output: '14', explanation: 'Drive the first section in lane A, then change to lane B and stay there: 1 + 1 + 9 + 1 for the sections, plus 2 for one change. A second change would save nothing here.' },
      { input: 'a = [3, 3], b = [1, 9], fee = 10, k = 1', output: '6', explanation: 'Changing lanes costs more than it saves, so stay in lane A.' },
    ],
    constraints: ['$1 ≤$ number of sections $≤ 5,000$, the same for both lanes', '$0 ≤$ `a[i]`, `b[i]`, `fee` $≤ 10,000$', '$0 ≤ k ≤ 50$'],
    hints: ['Suppose you have just driven section `i`. Which facts about the past affect what you can do next?', 'Only the current lane and the number of changes used so far matter.', 'Let `in_a[j]` be the lowest cost so far when you are in lane A and have used at most `j` changes. How does it follow from the previous section?'],
    bruteForce: {
      idea: 'Try staying and changing before every section.',
      code: `def cheapest_drive(a, b, fee, k):
    tolls = (a, b)

    def solve(i, lane, left):
        if i == len(a):
            return 0
        stay = tolls[lane][i] + solve(i + 1, lane, left)
        if i == 0 or left == 0:
            return stay
        change = fee + tolls[1 - lane][i] + solve(i + 1, 1 - lane, left - 1)
        return min(stay, change)

    return min(solve(0, 0, k), solve(0, 1, k))`,
      time: '$O(2ⁿ)$', space: '$O(n)$',
    },
    optimized: {
      idea: 'Keep the lowest cost for each lane and each number of changes allowed so far. Go through the sections once and update both lanes together.',
      code: `def cheapest_drive(a, b, fee, k):
    INF = float("inf")
    in_a, in_b = [0] * (k + 1), [0] * (k + 1)
    for toll_a, toll_b in zip(a, b):
        for j in range(k, -1, -1):       # downwards: j - 1 still belongs to the last section
            from_a = in_a[j - 1] + fee if j else INF
            from_b = in_b[j - 1] + fee if j else INF
            in_a[j], in_b[j] = min(in_a[j], from_b) + toll_a, min(in_b[j], from_a) + toll_b
    return min(in_a[k], in_b[k])`,
      time: '$O(n · k)$', space: '$O(k)$',
    },
    whyItWorks: [
      { t: 'p', text: 'After each section, `in_a[j]` is the lowest cost of a drive that ends in lane A with at most `j` changes, and `in_b[j]` is the same for lane B. Before the first section all costs are 0, because you may start in either lane.' },
      { t: 'p', text: 'A drive that ends in lane A was either in lane A one section earlier, with the same limit, or in lane B with one change fewer and then paid the fee. These are the only two cases, and what came before affects neither the toll nor the fee. So the smaller of the two, plus the toll, is the lowest cost.' },
      { t: 'p', text: 'The loop over `j` runs downwards, so index `j - 1` still holds the value from the previous section. Running upwards would allow a change into a lane and back within one section. The final answer allows all `k` changes and either lane.' },
    ],
    tests: [
      { input: 'cheapest_drive([1, 9, 1, 9], [9, 1, 9, 1], 2, 2)', expected: '14' },
      { input: 'cheapest_drive([3, 3], [1, 9], 10, 1)', expected: '6' },
      { input: 'cheapest_drive([5], [4], 1, 0)', expected: '4' },
      { input: 'cheapest_drive([1, 9, 1, 9], [9, 1, 9, 1], 2, 0)', expected: '20' },
      { input: 'cheapest_drive([1, 9, 1, 9], [9, 1, 9, 1], 2, 9)', expected: '10' },
      { input: 'cheapest_drive([0, 5, 5, 0], [5, 0, 0, 5], 0, 1)', expected: '5' },
      { input: 'cheapest_drive([i % 10 for i in range(5000)], [9 - i % 10 for i in range(5000)], 3, 50)', expected: '22022' },
    ],
  },
];

export default { questions, problems };
