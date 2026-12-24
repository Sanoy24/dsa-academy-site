// Curriculum: the single source of truth for chapter order, ids, labels and prerequisites.
// Ids are stable kebab-case slugs (they are URL hashes and progress keys), so never rename one;
// numbers are derived from order. `content` is set by Stage 3: null → 'draft' → 'complete'.
//
// Changes from docs/prompts/curriculum.md (one line each):
//  · Big O/Ω/Θ + Best/avg/worst case → one chapter: bounds and cases are confused together, so they are untangled together.
//  · "Programming fundamentals for DSA" → "Python's Built-ins and What They Cost": the student already programs; what they lack is the cost model of list/dict/set/str.
//  · + "Proving Code Correct: Invariants and Induction" (new): the quality rules demand correctness arguments, so the tool is taught once, early.
//  · Amortized analysis moved from Foundations to right after Dynamic Arrays: it needs a concrete example to make sense.
//  · Linked lists (singly/doubly) merged; Queues + Deques merged; Hash tables/maps/sets merged into one ADT chapter.
//  · Trees + Binary trees merged; Heaps + Priority queues merged (the ADT and its implementation).
//  · Balanced trees + AVL merged; Red-Black kept separate and optional.
//  · Union-Find and all graph-representation topics moved to Part IV: their motivating problems are graph connectivity.
//  · Linear search folded into Binary Search as the baseline it improves on.
//  · Divide & conquer moved before Merge/Quick sort, which are taught as its instances.
//  · Quickselect added to Quick Sort; Counting/Radix/Bucket merged into one chapter.
//  · + Hash Map Patterns, Grids & Matrices, Heap Patterns (Top-K / K-way merge / two heaps): high-frequency interview patterns missing from the draft.
//  · Prefix sums + Difference arrays merged (same idea, forward and inverse).
//  · Bit manipulation moved from Part VI to Part III: bitmask DP and subset enumeration need it first.
//  · Generic "Traversal" folded into BFS and DFS; "Shortest paths" became an intro chapter that also teaches 0-1 BFS.
//  · MST + Kruskal + Prim merged: both rest on the same cut-property proof.
//  · Floyd-Warshall moved to Part V: it is a DP and needs DP taught first.
//  · Understanding DP / Identifying DP split: foundations first, "Recognizing DP Problems" last, once the patterns are known.
//  · Memoization + Tabulation merged (one recurrence, two evaluation orders); 2D + Grid DP merged.
//  · Subsequence + LCS + String DP merged into "String DP"; LIS kept separate (its O(n log n) method is distinct).
//  · + State-Machine DP (new): stock and house-robber families are interview staples.
//  · Math algorithms + Number theory + GCD/LCM + Primes/sieves merged into "GCD, LCM, Primes and Sieves"; fast exponentiation joins Modular Arithmetic.
//  · KMP + Z merged (both are prefix-function ideas); Rabin-Karp became "Rolling Hash and Rabin-Karp"; "Advanced strings" became Suffix Arrays + Manacher.
//  · "Advanced problem solving" dropped as a chapter: it is what Part VIII's mixed challenges exercise.
//  · Part VII's 16 items merged into 9 (e.g. reading + clarifying; brute force + spotting optimizations; patterns + choosing data structures; explaining + complexity + communication).
//  · + "Designing Data Structures: LRU, Min Stack and More" (new): a common interview category the draft lacked.
//  · Part VIII entries are app features (kind: 'assessment'), not reading chapters; mixed challenges + advanced sets merged; weakness analysis + readiness merged.

export const CURRICULUM_VERSION = 1;

/** @typedef {'essential'|'advanced'} Label */
/** @typedef {{ id: string, part: string, title: string, blurb: string, label: Label, prereqs: string[], kind?: 'lesson'|'assessment', viz?: string[], content: null|'draft'|'complete' }} ChapterMeta */

export const PARTS = [
  { id: 'foundations', num: 'I', title: 'Foundations', blurb: 'How code runs, how to measure it, and how to reason about it.' },
  { id: 'data-structures', num: 'II', title: 'Data Structures', blurb: 'The containers every algorithm is built on, and what each operation costs.' },
  { id: 'algorithms', num: 'III', title: 'Core Algorithms & Patterns', blurb: 'Searching, sorting and the patterns behind most interview problems.' },
  { id: 'graphs', num: 'IV', title: 'Graphs', blurb: 'Traversal, ordering, connectivity and shortest paths.' },
  { id: 'dynamic-programming', num: 'V', title: 'Dynamic Programming', blurb: 'Turning exponential recursion into polynomial tables.' },
  { id: 'advanced', num: 'VI', title: 'Advanced Topics', blurb: 'Number theory, range queries and string algorithms.' },
  { id: 'interview', num: 'VII', title: 'Interview Mastery', blurb: 'The process that turns knowledge into an offer.' },
  { id: 'mastery', num: 'VIII', title: 'Mastery & Assessment', blurb: 'Prove it: drills, timed sets and the final exam.' },
];

const c = (part, id, title, blurb, label, prereqs, extra = {}) => ({ id, part, title, blurb, label, prereqs, kind: 'lesson', content: null, ...extra });
const E = 'essential', A = 'advanced';

/** @type {ChapterMeta[]} */
export const CHAPTERS = [
  // ── I Foundations
  c('foundations', 'intro-to-dsa', 'What DSA Is and How to Learn It', 'Why data structures and algorithms matter, and how this course works.', E, [], { content: 'complete' }),
  c('foundations', 'how-programs-run', 'How Programs Run: The Machine Model', 'Memory, the CPU and the cost of a basic step.', E, ['intro-to-dsa'], { content: 'complete' }),
  c('foundations', 'memory-and-references', 'Memory, References and Mutability in Python', 'Names, objects, aliasing and why mutation surprises people.', E, ['how-programs-run'], { content: 'complete' }),
  c('foundations', 'math-foundations', 'Math You Need: Logs, Sums and Growth', 'Exponents, logarithms, series and floors, from scratch.', E, [], { content: 'complete' }),
  c('foundations', 'correctness-and-invariants', 'Proving Code Correct: Invariants and Induction', 'Loop invariants and induction as everyday tools.', E, ['math-foundations'], { content: 'complete' }),
  c('foundations', 'time-complexity', 'Time Complexity: Counting Work', 'Counting steps and seeing how they grow with input size.', E, ['how-programs-run', 'math-foundations'], { content: 'complete' }),
  c('foundations', 'asymptotic-notation', 'Big O, Ω and Θ, and Best/Average/Worst Case', 'Bounds versus cases, kept apart precisely.', E, ['time-complexity'], { content: 'complete' }),
  c('foundations', 'space-complexity', 'Space Complexity', 'Auxiliary space, input space and the call stack.', E, ['time-complexity', 'memory-and-references'], { content: 'complete' }),
  c('foundations', 'python-toolkit', "Python's Built-ins and What They Cost", 'list, dict, set, str, deque, heapq and bisect, priced.', E, ['asymptotic-notation', 'memory-and-references'], { content: 'complete' }),
  c('foundations', 'recursion', 'Recursion', 'Base cases, the call stack and trusting the recursive call.', E, ['how-programs-run', 'correctness-and-invariants'], { content: 'complete' }),
  c('foundations', 'analyzing-recursion', 'Analyzing Recursion: Recurrences and the Master Theorem', 'Recursion trees, substitution and the Master Theorem.', E, ['recursion', 'asymptotic-notation'], { content: 'complete' }),

  // ── II Data Structures
  c('data-structures', 'arrays', 'Arrays', 'Contiguous memory, O(1) indexing and the cost of shifting.', E, ['python-toolkit'], { viz: ['array-pointers'], content: 'complete' }),
  c('data-structures', 'dynamic-arrays', 'Dynamic Arrays', 'How a list grows: capacity, doubling and copying.', E, ['arrays'], { content: 'complete' }),
  c('data-structures', 'amortized-analysis', 'Amortized Analysis', 'Aggregate, accounting and potential methods on real examples.', E, ['dynamic-arrays', 'asymptotic-notation'], { content: 'complete' }),
  c('data-structures', 'strings', 'Strings', 'Immutability, building strings efficiently and character encodings.', E, ['arrays'], { content: 'complete' }),
  c('data-structures', 'linked-lists', 'Linked Lists: Singly and Doubly', 'Nodes, pointers, sentinels and pointer surgery.', E, ['memory-and-references', 'arrays'], { viz: ['linked-list'], content: 'complete' }),
  c('data-structures', 'stacks', 'Stacks', 'LIFO, the call stack and matching problems.', E, ['dynamic-arrays', 'linked-lists'], { viz: ['stack-queue'], content: 'complete' }),
  c('data-structures', 'queues-and-deques', 'Queues and Deques', 'FIFO, circular buffers and double-ended queues.', E, ['stacks'], { viz: ['stack-queue'], content: 'complete' }),
  c('data-structures', 'hash-tables', 'Hash Maps and Hash Sets', 'Average O(1) lookup: the most useful structure in interviews.', E, ['arrays'], { content: 'complete' }),
  c('data-structures', 'hashing-internals', 'Inside a Hash Table: Hashing and Collisions', 'Hash functions, chaining, open addressing, load factor and resizing.', E, ['hash-tables', 'amortized-analysis'], { viz: ['hash-table'], content: 'complete' }),
  c('data-structures', 'trees', 'Trees and Binary Trees', 'Terminology, shapes, heights and representations.', E, ['recursion', 'linked-lists'], { content: 'complete' }),
  c('data-structures', 'tree-traversals', 'Tree Traversals', 'Preorder, inorder, postorder and level order: recursive and iterative.', E, ['trees', 'stacks', 'queues-and-deques'], { viz: ['bst'], content: 'complete' }),
  c('data-structures', 'binary-search-trees', 'Binary Search Trees', 'The ordering invariant and search, insert and delete.', E, ['tree-traversals'], { viz: ['bst'], content: 'complete' }),
  c('data-structures', 'avl-trees', 'Balanced Trees and AVL Rotations', 'Why height matters and how rotations restore balance.', A, ['binary-search-trees', 'analyzing-recursion'], { content: 'complete' }),
  c('data-structures', 'red-black-trees', 'Red-Black Trees', 'The balancing scheme behind most library ordered maps.', A, ['avl-trees'], { content: 'complete' }),
  c('data-structures', 'heaps', 'Heaps and Priority Queues', 'The heap property, sift up/down and O(n) heapify.', E, ['trees', 'arrays'], { viz: ['heap'], content: 'complete' }),
  c('data-structures', 'tries', 'Tries', 'Prefix trees for words, autocomplete and prefix queries.', E, ['trees', 'hash-tables', 'strings'], { content: 'complete' }),

  // ── III Core Algorithms & Patterns
  c('algorithms', 'binary-search', 'Linear and Binary Search', 'Halving the search space, with invariants that prevent off-by-one bugs.', E, ['arrays', 'correctness-and-invariants'], { viz: ['binary-search'], content: 'complete' }),
  c('algorithms', 'sorting-fundamentals', 'Sorting Fundamentals', 'Stability, in-place sorting, the Ω(n log n) bound and Python sorting.', E, ['arrays', 'asymptotic-notation'], { viz: ['sorting'], content: 'complete' }),
  c('algorithms', 'elementary-sorts', 'Bubble, Selection and Insertion Sort', 'Three quadratic sorts and when insertion sort still wins.', E, ['sorting-fundamentals', 'correctness-and-invariants'], { viz: ['sorting'], content: 'complete' }),
  c('algorithms', 'divide-and-conquer', 'Divide and Conquer', 'Split, solve, combine, and how to analyze it.', E, ['recursion', 'analyzing-recursion'], { content: 'complete' }),
  c('algorithms', 'merge-sort', 'Merge Sort', 'Guaranteed O(n log n), stable, and the merge step.', E, ['divide-and-conquer', 'elementary-sorts'], { viz: ['sorting'], content: 'complete' }),
  c('algorithms', 'quick-sort', 'Quick Sort and Quickselect', 'Partitioning, pivot choice and expected linear-time selection.', E, ['merge-sort'], { viz: ['sorting'], content: 'complete' }),
  c('algorithms', 'heap-sort', 'Heap Sort', 'In-place O(n log n) using a heap.', A, ['heaps', 'sorting-fundamentals'], { viz: ['sorting'], content: 'complete' }),
  c('algorithms', 'linear-time-sorts', 'Counting, Radix and Bucket Sort', 'Beating n log n by not comparing.', E, ['sorting-fundamentals', 'hash-tables'], { content: 'complete' }),
  c('algorithms', 'hash-map-patterns', 'Hash Map Patterns: Counting, Lookup, Grouping', 'Frequency maps, complement lookups and grouping by key.', E, ['hash-tables'], { content: 'complete' }),
  c('algorithms', 'two-pointers', 'Two Pointers', 'Opposite-end and same-direction pointers on arrays and strings.', E, ['arrays', 'sorting-fundamentals'], { viz: ['array-pointers'], content: 'complete' }),
  c('algorithms', 'sliding-window', 'Sliding Window', 'Fixed and variable windows over contiguous ranges.', E, ['two-pointers', 'hash-map-patterns'], { viz: ['sliding-window'], content: 'complete' }),
  c('algorithms', 'fast-slow-pointers', 'Fast and Slow Pointers', 'Cycle detection, middles and Floyd\'s algorithm.', E, ['linked-lists', 'two-pointers'], { viz: ['linked-list'], content: 'complete' }),
  c('algorithms', 'prefix-sums', 'Prefix Sums and Difference Arrays', 'O(1) range sums and O(1) range updates.', E, ['arrays', 'hash-map-patterns'], { content: 'complete' }),
  c('algorithms', 'matrices', 'Grids and Matrices', 'Indexing, neighbors, rotation, spiral order and in-place tricks.', E, ['arrays'], { content: 'complete' }),
  c('algorithms', 'binary-search-on-answer', 'Binary Search on the Answer', 'Searching a monotone yes/no space instead of an array.', E, ['binary-search'], { viz: ['binary-search'], content: 'complete' }),
  c('algorithms', 'monotonic-stack', 'Monotonic Stack', 'Next greater element and its many disguises.', E, ['stacks'], { viz: ['stack-queue'], content: 'complete' }),
  c('algorithms', 'monotonic-queue', 'Monotonic Queue', 'Sliding-window maximum in O(n).', E, ['queues-and-deques', 'sliding-window', 'monotonic-stack'], { content: 'complete' }),
  c('algorithms', 'heap-patterns', 'Heap Patterns: Top-K, K-Way Merge, Two Heaps', 'The three heap patterns that cover most heap problems.', E, ['heaps'], { viz: ['heap'], content: 'complete' }),
  c('algorithms', 'intervals', 'Intervals', 'Sorting by start, merging, overlap and sweep lines.', E, ['sorting-fundamentals', 'heaps'], { content: 'complete' }),
  c('algorithms', 'greedy', 'Greedy Algorithms and Their Proofs', 'When a local choice is safe, proved by exchange arguments.', E, ['sorting-fundamentals', 'correctness-and-invariants'], { content: 'complete' }),
  c('algorithms', 'backtracking', 'Backtracking', 'Subsets, permutations and combinations, with pruning.', E, ['recursion'], { content: 'complete' }),
  c('algorithms', 'bit-manipulation', 'Bit Manipulation', 'Binary representation, masks, XOR tricks and subset enumeration.', E, ['math-foundations'], { content: 'complete' }),

  // ── IV Graphs
  c('graphs', 'graph-basics', 'Graphs: Vocabulary and Representations', 'Directed or undirected, weighted or not: adjacency lists versus matrices.', E, ['hash-tables', 'linked-lists'], { content: 'complete' }),
  c('graphs', 'bfs', 'Breadth-First Search', 'Level by level: shortest paths in unweighted graphs and grids.', E, ['graph-basics', 'queues-and-deques'], { viz: ['graph-search'], content: 'complete' }),
  c('graphs', 'dfs', 'Depth-First Search', 'Going deep: components, flood fill and edge classification.', E, ['graph-basics', 'recursion', 'stacks'], { viz: ['graph-search'], content: 'complete' }),
  c('graphs', 'cycle-detection', 'Cycle Detection', 'Cycles in undirected and directed graphs, and why they differ.', E, ['dfs', 'bfs'], { content: 'complete' }),
  c('graphs', 'topological-sort', 'Topological Sort', "Ordering dependencies: Kahn's algorithm and DFS finishing order.", E, ['cycle-detection'], { content: 'complete' }),
  c('graphs', 'union-find', 'Union-Find (Disjoint Set Union)', 'Near-constant-time connectivity with path compression and union by rank.', E, ['graph-basics', 'amortized-analysis'], { content: 'complete' }),
  c('graphs', 'bipartite', 'Bipartite Graphs', 'Two-coloring and odd-cycle detection.', E, ['bfs', 'dfs'], { content: 'complete' }),
  c('graphs', 'shortest-paths-intro', 'Shortest Paths: The Problem, BFS and 0-1 BFS', 'What "shortest" means and which algorithm fits which graph.', E, ['bfs'], { content: 'complete' }),
  c('graphs', 'dijkstra', "Dijkstra's Algorithm", 'Non-negative weights, a heap, and the greedy proof.', E, ['shortest-paths-intro', 'heaps', 'greedy'], { viz: ['dijkstra'], content: 'complete' }),
  c('graphs', 'bellman-ford', 'Bellman-Ford', 'Negative edges, negative cycles and k-edge-limited paths.', E, ['dijkstra'], { content: 'complete' }),
  c('graphs', 'mst', 'Minimum Spanning Trees: Kruskal and Prim', 'The cut property and the two classic greedy MST algorithms.', E, ['union-find', 'heaps', 'greedy'], { content: 'complete' }),
  c('graphs', 'scc', 'Strongly Connected Components', "Kosaraju's and Tarjan's algorithms.", A, ['dfs', 'topological-sort'], { content: 'complete' }),
  c('graphs', 'bridges-articulation', 'Bridges and Articulation Points', 'Low-link values and critical connections.', A, ['dfs'], { content: 'complete' }),
  c('graphs', 'advanced-graphs', 'Advanced Graph Problems', 'State-space search, A*, Eulerian paths and multi-criteria paths.', A, ['dijkstra', 'topological-sort', 'union-find'], { content: 'complete' }),

  // ── V Dynamic Programming
  c('dynamic-programming', 'dp-foundations', 'What Dynamic Programming Is', 'Overlapping subproblems and optimal substructure.', E, ['recursion', 'analyzing-recursion'], { viz: ['dp-table'], content: 'complete' }),
  c('dynamic-programming', 'memoization-and-tabulation', 'Memoization and Tabulation', 'One recurrence, two evaluation orders: top-down and bottom-up.', E, ['dp-foundations', 'hash-tables'], { viz: ['dp-table'], content: 'complete' }),
  c('dynamic-programming', 'dp-states', 'Designing States and Transitions', 'A repeatable method: state, transition, base case, order, answer.', E, ['memoization-and-tabulation'], { content: 'complete' }),
  c('dynamic-programming', 'dp-1d', '1D DP', 'Climbing stairs, house robber, decode ways and coin change.', E, ['dp-states'], { viz: ['dp-table'], content: 'complete' }),
  c('dynamic-programming', 'dp-state-machine', 'State-Machine DP', 'Stock trading and other problems with modes.', E, ['dp-1d'], { content: 'complete' }),
  c('dynamic-programming', 'dp-2d', '2D and Grid DP', 'Unique paths, minimum path sum and two-index states.', E, ['dp-1d', 'matrices'], { viz: ['dp-table'], content: 'complete' }),
  c('dynamic-programming', 'knapsack', 'Knapsack Problems', '0/1, unbounded and subset-sum variants.', E, ['dp-2d'], { viz: ['dp-table'], content: 'complete' }),
  c('dynamic-programming', 'lis', 'Longest Increasing Subsequence', 'The O(n²) DP and the O(n log n) patience method.', E, ['dp-1d', 'binary-search'], { content: 'complete' }),
  c('dynamic-programming', 'string-dp', 'String DP: LCS, Edit Distance, Palindromes', 'Two-string and one-string table DP.', E, ['dp-2d', 'strings'], { viz: ['dp-table'], content: 'complete' }),
  c('dynamic-programming', 'dp-space-optimization', 'DP Space Optimization', 'Rolling arrays and iteration order.', E, ['dp-2d', 'knapsack'], { content: 'complete' }),
  c('dynamic-programming', 'interval-dp', 'Interval DP', 'Solving over ranges: burst balloons, matrix-chain multiplication.', A, ['dp-2d'], { content: 'complete' }),
  c('dynamic-programming', 'tree-dp', 'Tree DP', 'Combining child answers: diameter, house robber III, path sums.', E, ['dp-states', 'tree-traversals'], { content: 'complete' }),
  c('dynamic-programming', 'floyd-warshall', 'Floyd-Warshall: All-Pairs Shortest Paths', 'A three-loop DP over intermediate vertices.', A, ['dp-2d', 'shortest-paths-intro'], { content: 'complete' }),
  c('dynamic-programming', 'bitmask-dp', 'Bitmask DP', 'States over subsets: TSP and assignment problems.', A, ['dp-states', 'bit-manipulation'], { content: 'complete' }),
  c('dynamic-programming', 'digit-dp', 'Digit DP', 'Counting numbers in a range that satisfy a digit property.', A, ['dp-states'], { content: 'complete' }),
  c('dynamic-programming', 'advanced-dp', 'Advanced DP: DAGs, Probability and Optimizations', 'DP on DAGs, expected values and monotonic-queue optimization.', A, ['dp-states', 'topological-sort', 'monotonic-queue'], { content: 'complete' }),
  c('dynamic-programming', 'recognizing-dp', 'Recognizing DP Problems', 'Signals, a decision procedure and the main DP families side by side.', E, ['knapsack', 'lis', 'string-dp', 'tree-dp', 'dp-state-machine'], { content: 'complete' }),

  // ── VI Advanced Topics
  c('advanced', 'gcd-and-primes', 'GCD, LCM, Primes and Sieves', "Euclid's algorithm and the Sieve of Eratosthenes.", E, ['math-foundations', 'asymptotic-notation'], { content: 'complete' }),
  c('advanced', 'modular-arithmetic', 'Modular Arithmetic and Fast Exponentiation', 'Mod rules, binary exponentiation and modular inverses.', E, ['gcd-and-primes'], { content: 'complete' }),
  c('advanced', 'combinatorics', 'Combinatorics for Counting Problems', 'Permutations, combinations and inclusion-exclusion, computed mod p.', A, ['modular-arithmetic', 'backtracking'], { content: 'complete' }),
  c('advanced', 'segment-trees', 'Segment Trees', 'Range queries with point and range updates in O(log n).', A, ['trees', 'divide-and-conquer', 'prefix-sums'], { content: 'complete' }),
  c('advanced', 'fenwick-trees', 'Fenwick Trees', 'Prefix sums under updates, using the lowest set bit.', A, ['prefix-sums', 'bit-manipulation'], { content: 'complete' }),
  c('advanced', 'sparse-tables', 'Sparse Tables', 'O(1) range-minimum queries on static arrays.', A, ['prefix-sums', 'dp-foundations'], { content: 'complete' }),
  c('advanced', 'string-hashing', 'Rolling Hash and Rabin-Karp', 'Polynomial hashing for substring comparison.', A, ['hash-tables', 'modular-arithmetic', 'strings'], { content: 'complete' }),
  c('advanced', 'kmp-and-z', 'KMP and the Z-Algorithm', 'Linear-time pattern matching with prefix functions.', A, ['strings', 'two-pointers'], { content: 'complete' }),
  c('advanced', 'advanced-strings', "Suffix Arrays and Manacher's Algorithm", 'Substring structure and longest palindromes in linear time.', A, ['kmp-and-z', 'string-hashing'], { content: 'complete' }),
  c('advanced', 'geometry', 'Computational Geometry Basics', 'Cross products, orientation, segment intersection and convex hull.', A, ['math-foundations', 'sorting-fundamentals'], { content: 'complete' }),
  c('advanced', 'meet-in-the-middle', 'Meet in the Middle', 'Splitting exponential searches into two halves.', A, ['backtracking', 'binary-search', 'bit-manipulation'], { content: 'complete' }),

  // ── VII Interview Mastery
  c('interview', 'how-interviews-work', 'How Coding Interviews Work', 'Formats, what is scored, and how companies differ.', E, [], { content: 'complete' }),
  c('interview', 'understanding-the-problem', 'Reading and Clarifying the Problem', 'Restating, clarifying questions and pinning down constraints.', E, ['how-interviews-work'], { content: 'complete' }),
  c('interview', 'brute-force-to-optimal', 'From Brute Force to Optimal', 'Start correct, then find the bottleneck and remove it.', E, ['understanding-the-problem', 'time-complexity'], { content: 'complete' }),
  c('interview', 'choosing-patterns', 'Choosing the Pattern and the Data Structure', 'Mapping problem signals to techniques.', E, ['brute-force-to-optimal', 'hash-map-patterns', 'two-pointers', 'sliding-window', 'heap-patterns', 'bfs', 'dp-foundations'], { content: 'complete' }),
  c('interview', 'data-structure-design', 'Designing Data Structures: LRU, Min Stack and More', 'Composing structures to meet stated complexity targets.', E, ['hash-tables', 'linked-lists', 'stacks', 'heaps'], { content: 'complete' }),
  c('interview', 'interview-code', 'Writing and Testing Code Under Pressure', 'Clean structure, dry runs, test cases and live debugging.', E, ['understanding-the-problem'], { content: 'complete' }),
  c('interview', 'edge-cases-and-traps', 'Edge Cases and Common Traps', 'Empty input, overflow-style limits, duplicates and off-by-one errors.', E, ['interview-code'], { content: 'complete' }),
  c('interview', 'communicating', 'Explaining Your Reasoning and Complexity', 'Thinking aloud, stating trade-offs and the behavioral round.', E, ['brute-force-to-optimal'], { content: 'complete' }),
  c('interview', 'mock-interviews', 'Mock Interviews', 'Full simulated rounds with a scoring rubric.', E, ['choosing-patterns', 'interview-code', 'communicating'], { content: 'complete' }),

  // ── VIII Mastery & Assessment (app features built in Stage 8, not reading chapters)
  c('mastery', 'pattern-drill', 'Pattern Recognition Drill', 'See a problem, name the pattern, check your reasoning.', E, ['choosing-patterns'], { kind: 'assessment', content: 'complete' }),
  c('mastery', 'mixed-challenges', 'Mixed Challenge Sets', 'Problems drawn across every part, including advanced sets.', E, ['choosing-patterns'], { kind: 'assessment', content: 'complete' }),
  c('mastery', 'timed-assessments', 'Timed Coding Assessments', 'Interview-length sets against the clock.', E, ['mock-interviews'], { kind: 'assessment', content: 'complete' }),
  c('mastery', 'final-exam', 'Final Exam', 'A comprehensive exam covering every part.', E, ['mixed-challenges'], { kind: 'assessment', content: 'complete' }),
  c('mastery', 'readiness-report', 'Weakness Analysis and Readiness', 'A readiness score with its rubric, and your weak topics, from your own results.', E, [], { kind: 'assessment', content: 'complete' }),
  c('mastery', 'revision-plan', 'Long-Term Revision Plan', 'A spaced schedule built from your own results.', E, [], { kind: 'assessment', content: 'complete' }),
];

/**
 * Interview patterns (section J links, practice filters, the Stage 8 pattern drill).
 * `signal` is the cue in a problem statement that should make the student think of the pattern.
 */
export const PATTERNS = [
  { id: 'hash-counting', title: 'Hash map counting / lookup', chapter: 'hash-map-patterns', signal: 'Seen-before checks, pair sums, frequencies, anagrams or grouping.' },
  { id: 'two-pointers', title: 'Two pointers', chapter: 'two-pointers', signal: 'Sorted input, pairs or triplets, or in-place partitioning.' },
  { id: 'sliding-window', title: 'Sliding window', chapter: 'sliding-window', signal: 'Longest or shortest contiguous subarray or substring under a constraint.' },
  { id: 'fast-slow', title: 'Fast & slow pointers', chapter: 'fast-slow-pointers', signal: 'Cycle in a list or sequence, a middle element, or a duplicate in 1..n.' },
  { id: 'prefix-sum', title: 'Prefix sums', chapter: 'prefix-sums', signal: 'Many range-sum queries, or subarrays summing to k.' },
  { id: 'difference-array', title: 'Difference array', chapter: 'prefix-sums', signal: 'Many range increments followed by one final read.' },
  { id: 'matrix-traversal', title: 'Matrix traversal', chapter: 'matrices', signal: 'A 2D grid with neighbors, rotation or spiral order.' },
  { id: 'binary-search', title: 'Binary search', chapter: 'binary-search', signal: 'Sorted or rotated data, or the first or last position satisfying something.' },
  { id: 'binary-search-answer', title: 'Binary search on answer', chapter: 'binary-search-on-answer', signal: '"Minimum possible maximum", or a monotone feasibility check.' },
  { id: 'monotonic-stack', title: 'Monotonic stack', chapter: 'monotonic-stack', signal: 'Next or previous greater/smaller element, or spans and histograms.' },
  { id: 'monotonic-queue', title: 'Monotonic queue', chapter: 'monotonic-queue', signal: 'Max or min of every window.' },
  { id: 'top-k', title: 'Top-K with a heap', chapter: 'heap-patterns', signal: 'k largest, smallest, most frequent or closest.' },
  { id: 'k-way-merge', title: 'K-way merge', chapter: 'heap-patterns', signal: 'Merging k sorted lists or streams.' },
  { id: 'two-heaps', title: 'Two heaps', chapter: 'heap-patterns', signal: 'A running median or balancing two halves.' },
  { id: 'intervals', title: 'Intervals / sweep line', chapter: 'intervals', signal: 'Overlapping ranges, meetings, or merging and inserting intervals.' },
  { id: 'greedy', title: 'Greedy', chapter: 'greedy', signal: 'A locally best choice that can be proved safe (scheduling, jumps).' },
  { id: 'backtracking', title: 'Backtracking', chapter: 'backtracking', signal: 'Generate all subsets, permutations or placements with constraints.' },
  { id: 'divide-and-conquer', title: 'Divide and conquer', chapter: 'divide-and-conquer', signal: 'Split in halves and combine answers.' },
  { id: 'sorting', title: 'Sort first', chapter: 'sorting-fundamentals', signal: 'Order makes the problem easy; O(n log n) is affordable.' },
  { id: 'bit-manipulation', title: 'Bit manipulation', chapter: 'bit-manipulation', signal: 'A single number among pairs, subsets as masks, or powers of two.' },
  { id: 'linked-list', title: 'Linked-list surgery', chapter: 'linked-lists', signal: 'Reverse, reorder or merge nodes in place.' },
  { id: 'stack', title: 'Stack simulation', chapter: 'stacks', signal: 'Matching brackets, undo, or evaluating expressions.' },
  { id: 'tree-traversal', title: 'Tree DFS/BFS', chapter: 'tree-traversals', signal: 'Any binary-tree question about paths, depths or levels.' },
  { id: 'bst', title: 'BST property', chapter: 'binary-search-trees', signal: 'Ordered tree: validate, k-th smallest or lowest common ancestor.' },
  { id: 'trie', title: 'Trie', chapter: 'tries', signal: 'Prefix lookups, word dictionaries or autocomplete.' },
  { id: 'bfs', title: 'Graph BFS', chapter: 'bfs', signal: 'Fewest steps or moves in an unweighted graph or grid.' },
  { id: 'dfs', title: 'Graph DFS', chapter: 'dfs', signal: 'Count islands or components, flood fill, or explore every path.' },
  { id: 'topological-sort', title: 'Topological sort', chapter: 'topological-sort', signal: 'Prerequisites, build order or dependency scheduling.' },
  { id: 'union-find', title: 'Union-Find', chapter: 'union-find', signal: 'Dynamic connectivity, or merging groups and accounts.' },
  { id: 'shortest-path', title: 'Weighted shortest path', chapter: 'dijkstra', signal: 'Cheapest or fastest route with weights.' },
  { id: 'dp-1d', title: '1D DP', chapter: 'dp-1d', signal: 'Count ways or find the best value along a sequence with choices.' },
  { id: 'dp-2d', title: '2D / grid DP', chapter: 'dp-2d', signal: 'Paths in a grid, or two indices into one or two sequences.' },
  { id: 'dp-state-machine', title: 'State-machine DP', chapter: 'dp-state-machine', signal: 'Modes such as holding, sold or cooldown.' },
  { id: 'knapsack', title: 'Knapsack', chapter: 'knapsack', signal: 'Choose items under a capacity, or reach a target sum.' },
  { id: 'dp-subsequence', title: 'Subsequence DP', chapter: 'string-dp', signal: 'LCS, edit distance or palindromic subsequence.' },
  { id: 'dp-interval', title: 'Interval DP', chapter: 'interval-dp', signal: 'The best way to split or merge a range.' },
  { id: 'dp-tree', title: 'Tree DP', chapter: 'tree-dp', signal: "An optimal value on a tree that combines children's answers." },
  { id: 'dp-bitmask', title: 'Bitmask DP', chapter: 'bitmask-dp', signal: 'n ≤ 20 and the state is a set of chosen items.' },
  { id: 'design', title: 'Data-structure design', chapter: 'data-structure-design', signal: '"Design a class supporting … in O(1)."' },
  { id: 'math', title: 'Math / number theory', chapter: 'gcd-and-primes', signal: 'Primes, gcd, modular answers or counting formulas.' },
  { id: 'string-matching', title: 'String matching', chapter: 'kmp-and-z', signal: 'Find a pattern in text, or repeated substrings.' },
];

/** Visualizers planned for Stage 4, in build order. Chapters reference these ids in `viz`. */
export const VISUALIZERS = ['array-pointers', 'sliding-window', 'binary-search', 'linked-list', 'stack-queue', 'sorting', 'bst', 'heap', 'hash-table', 'graph-search', 'dijkstra', 'dp-table'];

/** App views routed by hash. Chapter ids must never collide with these or with claude.ai's reserved names. */
export const VIEW_IDS = ['home', 'dashboard', 'practice', 'revision', 'interview', 'assessment', 'playground'];
export const RESERVED_HASHES = ['settings', 'sidebar', 'customize', 'upgrade', 'downloads'];

export const chapterById = new Map(CHAPTERS.map((ch, i) => [ch.id, { ...ch, num: i + 1 }]));
