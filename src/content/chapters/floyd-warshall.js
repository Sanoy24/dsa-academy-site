// Chapter 76 · Floyd–Warshall: All-Pairs Shortest Paths [Advanced]. Data only (schema v1).
// DP over allowed intermediate vertices: after outer iteration k, d[i][j] = shortest path whose
// intermediates lie in {0, …, k}. Proof, k-outermost vs k-innermost (counterexample 0 → 1 → 3 → 2:
// 17 vs ∞; wrong on 407 of 1000 random 6-vertex graphs), in-place safety (row and column k are fixed
// during iteration k), O(V³) measured (0.045 / 0.32 / 2.97 s for V = 100 / 200 / 400), negative cycles
// via the diagonal with proof and −∞ marking, next[] reconstruction, transitive closure (bool
// 0.77 s vs Python-int bitset 0.029 s at V = 400), semiring variants, and when V × Dijkstra or
// Johnson is better (sparse V = 800: 32.2 s vs 1.07 s; dense V = 400 still 2.94 vs 2.07 s in CPython).
// Uses V and E like 57–59. Static diagrams; tables ≤ 8 columns. CPython 3.13.5.

const G = (cells, highlight = []) => ({ kind: 'grid', cells, highlight });
const HEAD = ['', '0', '1', '2', '3'];
const M = (rows, highlight = []) => G([HEAD, ...rows.map((r, i) => [String(i), ...r.map(String)])], highlight);

// Example graph: 0→1 (3), 0→3 (7), 1→2 (2), 2→0 (5), 2→3 (1), 3→1 (4).
const GRAPH = { kind: 'graph', nodes: ['0', '1', '2', '3'], edges: [['0', '1', 3], ['0', '3', 7], ['1', '2', 2], ['2', '0', 5], ['2', '3', 1], ['3', '1', 4]], directed: true };
const D_INIT = [[0, 3, '∞', 7], ['∞', 0, 2, '∞'], [5, '∞', 0, 1], ['∞', 4, '∞', 0]];
const D_K0 = [[0, 3, '∞', 7], ['∞', 0, 2, '∞'], [5, 8, 0, 1], ['∞', 4, '∞', 0]];
const D_K1 = [[0, 3, 5, 7], ['∞', 0, 2, '∞'], [5, 8, 0, 1], ['∞', 4, 6, 0]];
const D_K2 = [[0, 3, 5, 6], [7, 0, 2, 3], [5, 8, 0, 1], [11, 4, 6, 0]];
const D_K3 = [[0, 3, 5, 6], [7, 0, 2, 3], [5, 5, 0, 1], [11, 4, 6, 0]];
const KINNER = { kind: 'graph', nodes: ['0', '1', '2', '3'], edges: [['0', '1', 3], ['1', '3', 5], ['3', '2', 9]], directed: true };
const NEG = { kind: 'graph', nodes: ['0', '1', '2', '3'], edges: [['0', '1', 1], ['1', '2', -3], ['2', '3', 1], ['3', '1', 1]], directed: true, highlight: ['1', '2', '3'] };

export default {
  schemaVersion: 1,
  id: 'floyd-warshall',

  // A — objectives
  objectives: [
    'State the Floyd–Warshall DP over **allowed intermediate vertices** and prove the invariant: after outer iteration $k$, `d[i][j]` is the weight of a shortest path from $i$ to $j$ whose intermediate vertices all lie in ${0, …, k}$.',
    'Explain why the $k$ loop must be **outermost**, and break the $k$-innermost version with a concrete graph (0 → 1 → 3 → 2: 17 vs ∞).',
    'Prove that updating **one matrix in place** is safe: row $k$ and column $k$ do not change during iteration $k$.',
    'Justify $Θ(V³)$ time and $Θ(V²)$ memory, and measure them (×8 per doubling of $V$).',
    'Detect **negative cycles** from the diagonal ($d[i][i] < 0$) with a proof, and mark every pair whose distance is $−∞$.',
    'Reconstruct paths with a `next` matrix, compute the **transitive closure** (Warshall) with Python-int bitsets, and adapt the recurrence to other "path algebras" (widest path, products).',
    'Choose between Floyd–Warshall, $V$ runs of Dijkstra and Johnson\'s algorithm from $V$, $E$ and the signs of the weights, with measured crossovers.',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'shortest-paths-intro': 'Graph convention: **V** vertices numbered $0 … V − 1$ and **E** directed weighted edges, as in chapters 57–59. Needed: distances $δ(i, j)$ ($∞$ if unreachable, $−∞$ if a negative cycle lies on some walk from $i$ to $j$), relaxation, estimates are always weights of real walks (Lemma 1), optimal substructure of shortest paths, and simple shortest paths with at most $V − 1$ edges when there is no negative cycle. Through [Bellman–Ford](#bellman-ford): negative-cycle detection and Johnson\'s reweighting, which this chapter compares against.',
    'dp-2d': 'A table indexed by two values, filled in an order chosen from the dependency arrows, and rolled into one table when the next layer reads only the previous one. Floyd–Warshall is a three-index DP $(k, i, j)$ rolled over $k$ into one $V × V$ matrix.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'A travel site wants a table of the cheapest fare between every pair of its 300 airports. One idea: run [Dijkstra](#dijkstra) from every airport. Another, older and stranger: start with direct flights only, then ask, airport by airport, "may connections pass through **this** airport too?" After allowing Amsterdam, every pair whose best route improves by connecting in Amsterdam is updated. After allowing every airport, the table is complete. Three nested loops and no priority queue, and it even copes with negative "fares" (rebates).' },
    { t: 'p', text: 'That is the **Floyd–Warshall** algorithm (published by Floyd and, for transitive closure, by Warshall, both in 1962; Roy described it in 1959): a DP whose stages are **sets of allowed intermediate vertices**. Its correctness hangs on one detail, the order of the loops, which is the first thing interviewers ask about and the first thing people get wrong.' },
    { t: 'predict', prompt: 'Edges 0 → 1 (3), 1 → 3 (5), 3 → 2 (9). Someone writes Floyd–Warshall with the loops in the order `for i`, `for j`, `for k` (k innermost) on one matrix. What does it report for `d[0][2]`? (Write `inf` if unreachable.)', accept: ['inf', '∞', 'infinity'], placeholder: 'a number or inf', explain: 'It reports **∞**, while the true distance is 17. When the pair (0, 2) is processed (i = 0, j = 2), `d[0][3]` and `d[1][2]` are still ∞: they are filled later (at j = 3 and i = 1). Each pair gets one chance, and that chance comes too early. With k outermost the answer is 17 (deep dive 2).' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'recurrence', title: 'The DP over intermediate vertices', label: 'essential',
      blocks: [
        { t: 'p', text: '**All-pairs shortest paths.** Given a directed graph with $V$ vertices and real edge weights (assume first: no negative cycle), compute $δ(i, j)$ for every pair. The **intermediate** vertices of a path $i → v₁ → … → v_m → j$ are $v₁, …, v_m$ (not the endpoints).' },
        { t: 'list', items: [
          '**State.** $Dₖ(i, j)$ = weight of a shortest path from $i$ to $j$ whose intermediate vertices all lie in ${0, 1, …, k − 1}$ ($∞$ if none). $D₀$ allows no intermediate vertex: the direct edge, or 0 on the diagonal.',
          '**Transition.** $Dₖ₊₁(i, j) = min(Dₖ(i, j), Dₖ(i, k) + Dₖ(k, j))$: either vertex $k$ is not used, or it is used once, splitting the path into $i ⇝ k$ and $k ⇝ j$.',
          '**Answer.** $D_V(i, j) = δ(i, j)$: with all vertices allowed, every path counts.',
          '**Order.** Layer $k + 1$ reads only layer $k$: $k$ must be the **outer** loop; $i$ and $j$ in any order inside.',
        ] },
        { t: 'callout', tone: 'proof', title: 'Why the recurrence is right (no negative cycles)', blocks: [
          { t: 'p', text: 'With no negative cycle, among the shortest paths with intermediates in ${0, …, k}$ there is a **simple** one (removing a cycle never increases the weight). Take such a path $P$ from $i$ to $j$. **If $k$ is not an intermediate of $P$,** all its intermediates lie in ${0, …, k − 1}$, so $w(P) ≥ Dₖ(i, j)$. **If $k$ is,** it appears exactly once ($P$ is simple), so $P$ splits at $k$ into $P₁: i ⇝ k$ and $P₂: k ⇝ j$, whose intermediates lie in ${0, …, k − 1}$; hence $w(P) ≥ Dₖ(i, k) + Dₖ(k, j)$. So $Dₖ₊₁(i, j) ≥$ the minimum of the two options. **Conversely**, both options are weights of walks with intermediates in ${0, …, k}$ (the concatenation of two paths through $k$ may repeat a vertex, but then it contains a simple path of no larger weight, because cycles are non-negative). So equality holds. Induction on $k$ from $D₀$.' },
        ] },
        { t: 'figure', diagram: GRAPH, caption: 'Running example: 0 → 1 (3), 0 → 3 (7), 1 → 2 (2), 2 → 0 (5), 2 → 3 (1), 3 → 1 (4). Worked example 1 fills its tables.' },
        { t: 'figure', diagram: M(D_K1, [[1, 3], [4, 3]]), caption: 'After allowing intermediates {0, 1}: d[0][2] = d[0][1] + d[1][2] = 3 + 2 = 5 and d[3][2] = 4 + 2 = 6 are new. Row 1 still has ∞ in columns 0 and 3: those routes need vertex 2.' },
        { t: 'p', text: '**Cost.** $V$ layers × $V²$ pairs × $O(1)$ = $Θ(V³)$ time, whatever the number of edges. Memory $Θ(V²)$ with the in-place update (deep dive 3). The matrix itself is the input format: an adjacency matrix with $∞$ for missing edges, $0$ on the diagonal, and the **minimum** weight for parallel edges.' },
      ],
    },
    {
      id: 'loop-order', title: 'Why k must be the outer loop', label: 'essential',
      blocks: [
        { t: 'p', text: 'The DP layers are indexed by $k$. With $k$ outermost, every pair is revisited once per layer, and in layer $k$ the values it reads, $d[i][k]$ and $d[k][j]$, already account for all intermediates below $k$. With $k$ innermost (`for i: for j: for k:`), each pair $(i, j)$ is finalized in one visit, and the values it reads are whatever the earlier pairs happened to produce.' },
        { t: 'callout', tone: 'counterexample', title: 'k innermost misses a three-edge path', blocks: [
          { t: 'p', text: 'Edges 0 → 1 (3), 1 → 3 (5), 3 → 2 (9). The only path from 0 to 2 is 0 → 1 → 3 → 2 = 17. With `i`, `j`, `k` order: pair (0, 2) is processed before pair (0, 3) and before every pair with $i = 1$. At that moment $d[0][k] + d[k][2] = ∞$ for every $k$ ($d[0][1] = 3$ but $d[1][2] = ∞$; $d[0][3] = ∞$ still), so $d[0][2]$ stays $∞$ forever. Measured: the $k$-innermost version is wrong on **407 of 1000** random 6-vertex graphs.' },
        ] },
        { t: 'figure', diagram: KINNER, caption: 'The path 0 → 1 → 3 → 2 needs d[0][3] (from 0 → 1 → 3) and d[1][2] (from 1 → 3 → 2) before the pair (0, 2) is decided. Only the k-outer order guarantees that.' },
        { t: 'p', text: '**Rule of thumb.** "The loop over the DP stage goes outside." In [Knapsack](#knapsack) the stage is the item; here it is the set of allowed intermediates. A wrong order does not crash: it silently returns too-large distances, which is why the counterexample is worth remembering.' },
      ],
    },
    {
      id: 'in-place', title: 'One matrix: why the in-place update is safe', label: 'essential',
      blocks: [
        { t: 'p', text: 'The recurrence reads layer $k$ and writes layer $k + 1$. Two matrices would be obviously correct; the standard code overwrites one. During iteration $k$, some entries already hold layer $k + 1$ when others are read. Is that a problem?' },
        { t: 'callout', tone: 'proof', title: 'Row k and column k are fixed during iteration k', blocks: [
          { t: 'p', text: 'The update at $(i, j)$ reads only $d[i][k]$ and $d[k][j]$. Consider an entry of column $k$: its update is $d[i][k] = min(d[i][k], d[i][k] + d[k][k])$. With no negative cycle, $d[k][k] = 0$ (it starts at 0, only decreases, and a negative value would be the weight of a negative closed walk). So $d[i][k] + 0$ is never smaller: **column $k$ does not change** in iteration $k$; likewise row $k$ ($d[k][j] = min(d[k][j], d[k][k] + d[k][j])$). Every read in iteration $k$ therefore sees the same value whether its entry was already visited or not, namely $Dₖ$. So one matrix computes exactly the two-matrix result.' },
        ] },
        { t: 'p', text: '**A sandwich argument also works, and covers negative edges loosely:** every value ever stored is the weight of some walk from $i$ to $j$ (so never below $δ$ when there is no negative cycle), and after iteration $k$ it is at most $Dₖ₊₁(i, j)$ (values only decrease, and the reads are at most $Dₖ$). Hence at the end $d = δ$.' },
        { t: 'p', text: '**Practical consequence in Python:** hoist `dk = d[k]` and `dik = d[i][k]` out of the inner loop; they are constant during iteration $k$ (and if `dik` is $∞$, the whole row $i$ can be skipped). Measured on random dense graphs: plain triple loop 0.078 / 0.57 / 4.56 s for $V$ = 100 / 200 / 400; hoisted 0.045 / 0.32 / 2.97 s. Both grow about **×8 per doubling**, the cubic signature.' },
      ],
    },
    {
      id: 'negative-cycles', title: 'Negative cycles: read the diagonal', label: 'essential',
      blocks: [
        { t: 'p', text: 'Floyd–Warshall accepts negative edges. If the graph has a negative cycle, distances through it are $−∞$, and the algorithm cannot return them as numbers, but it **detects** them: after the run, the graph has a negative cycle **iff** some $d[i][i] < 0$.' },
        { t: 'callout', tone: 'proof', title: 'Detection: both directions', blocks: [
          { t: 'p', text: '**If $d[i][i] < 0$:** every stored value is the weight of some walk (it starts as an edge or 0 and is only replaced by sums of stored values), so there is a closed walk through $i$ of negative weight, and every negative closed walk contains a negative simple cycle.' },
          { t: 'p', text: '**If a negative cycle $C$ exists:** the induction from deep dive 1 never used simplicity for the upper bound: for every path $P$ from $i$ to $j$ whose intermediates are distinct and lie in ${0, …, k − 1}$, after $k$ iterations $d[i][j] ≤ w(P)$ (split $P$ at $k$ if it passes through it). Let $h$ be the highest-numbered vertex of $C$, and read $C$ as a path from $h$ to $h$: its intermediates are distinct and all $< h$. After iteration $h − 1$ (or at the start if $h = 0$, where $C$ is a self-loop), $d[h][h] ≤ w(C) < 0$, and values never increase.' },
        ] },
        { t: 'p', text: '**Which pairs are $−∞$?** $δ(i, j) = −∞$ iff some walk from $i$ to $j$ passes through a vertex $k$ on a negative cycle, i.e. iff there is $k$ with $d[i][k] < ∞$, $d[k][k] < 0$ and $d[k][j] < ∞$. One extra $O(V³)$ pass marks them (coding exercise 2). Do not trust the other finite values blindly in that case: they are correct for pairs not touched by a negative cycle (any walk improving them would pass through a marked $k$).' },
        { t: 'figure', diagram: NEG, caption: 'The cycle 1 → 2 → 3 → 1 weighs −3 + 1 + 1 = −1. After the run d[1][1] = −1, d[2][2] = −1, d[3][3] = −2 (closed walks around the cycle, repeated), while d[0][0] = 0: vertex 0 reaches the cycle but no cycle returns to it. So (0, 1), (0, 2), (0, 3) and all pairs among 1, 2, 3 are −∞; pairs (x, 0) with x ≠ 0 stay ∞.' },
        { t: 'callout', tone: 'warning', title: 'Magnitudes can explode', blocks: [
          { t: 'p', text: 'With a negative cycle, values keep doubling-style decreases across iterations (a walk can go around the cycle once per layer and then concatenate). In Python integers grow without limit, but in languages with 64-bit integers the entries can overflow and wrap to large positive numbers. Detect first, or clamp values at some $−LIMIT$.' },
        ] },
      ],
    },
    {
      id: 'reconstruct', title: 'Reconstructing paths with next[i][j]', label: 'essential',
      blocks: [
        { t: 'p', text: 'Distances alone do not say which route to take. Keep a second matrix `nxt[i][j]` = the vertex that follows $i$ on a best known path to $j$. Initialize `nxt[i][j] = j` for every edge and `nxt[i][i] = i`; whenever the update improves $d[i][j]$ through $k$, set `nxt[i][j] = nxt[i][k]` (the path to $j$ now starts the way the path to $k$ starts). To list the path, start at $i$ and repeatedly jump to `nxt[cur][j]` until reaching $j$: at most $V − 1$ steps.' },
        { t: 'callout', tone: 'proof', title: 'Invariant of nxt', blocks: [
          { t: 'p', text: 'Whenever $d[i][j] < ∞$ ($i ≠ j$), $x = nxt[i][j]$ is a neighbour of $i$ with $d[i][j] = w(i, x) + d[x][j]$ for the **final** values when there is no negative cycle. Sketch: when the entry is set (as $j$ itself, or copied from `nxt[i][k]`), it is the first edge of the walk whose weight is stored; after the algorithm ends, all values are exact, and a first edge of some shortest path to $k$ followed by shortest paths is a shortest path. Following `nxt` therefore strictly decreases the remaining distance along a shortest path and ends at $j$ in at most $V − 1$ steps.' },
        ] },
        { t: 'p', text: 'An alternative stores the **last intermediate** `via[i][j] = k` and reconstructs recursively (path(i, k) + path(k, j)); `nxt` is simpler and iterative. Both cost $O(V²)$ extra memory.' },
      ],
    },
    {
      id: 'closure', title: 'Transitive closure and other path algebras', label: 'advanced',
      blocks: [
        { t: 'p', text: '**Transitive closure** (Warshall 1962): `reach[i][j]` = is there a path from $i$ to $j$? Replace `min` by **or** and `+` by **and**: `reach[i][j] |= reach[i][k] and reach[k][j]`. The same invariant and loop order apply. With rows as Python integers (bit $j$ of `row[i]` = reach), the inner loop over $j$ becomes one big **or**: `if row[i] >> k & 1: row[i] |= row[k]`. Measured on random graphs with $E = 2V$: $V = 400$, boolean lists 0.77 s vs bitsets 0.029 s; $V = 1000$ bitsets 0.20 s. The work is $V³/64$ machine-word operations. (For a single source, plain BFS is $O(V + E)$; the closure is for many queries.)' },
        { t: 'code', lang: 'python', code: `def closure(V, edges):
    row = [1 << i for i in range(V)]           # every vertex reaches itself
    for u, v in edges:
        row[u] |= 1 << v
    for k in range(V):
        bit = 1 << k
        for i in range(V):
            if row[i] & bit:                   # i reaches k ...
                row[i] |= row[k]               # ... so i reaches all that k reaches
    return row

r = closure(4, [(0, 1), (1, 2), (3, 0)])
print([bin(x) for x in r])
print(bool(r[3] >> 2 & 1), bool(r[2] >> 0 & 1))
# ['0b111', '0b110', '0b100', '0b1111']
# True False`, caption: 'Bit j of r[i] says whether i reaches j. The update reads row k, which does not change during iteration k (it can only gain bits it already has).' },
        { t: 'p', text: '**Other path algebras.** The proof only used that "combine along a path" ($+$) is associative and that "choose between paths" ($min$) is associative, commutative and distributes over it; for $min$ and $+$ it also needs no negative cycles. Replacing the pair gives other all-pairs problems with the same three loops:' },
        { t: 'table', head: ['problem', 'along a path', 'between paths', 'start values'], rows: [
          ['shortest path', '$+$', '$min$', 'edge weight, 0 on the diagonal, $∞$ otherwise'],
          ['reachability', 'and', 'or', 'edge = true, diagonal true'],
          ['widest (bottleneck) path', '$min$ of capacities', '$max$', 'capacity, $∞$ on the diagonal, 0 otherwise'],
          ['most reliable path', '$×$ of probabilities', '$max$', 'probability, 1 on the diagonal, 0 otherwise'],
          ['ratios (evaluate division)', '$×$', 'any known value', 'given ratios and their inverses'],
        ] },
      ],
    },
    {
      id: 'choosing', title: 'Floyd–Warshall, V × Dijkstra or Johnson?', label: 'advanced',
      blocks: [
        { t: 'table', head: ['method', 'time', 'negative edges', 'best when'], rows: [
          ['Floyd–Warshall', '$Θ(V³)$', 'yes; detects negative cycles', 'dense graphs, $V ≤$ a few hundred in Python, matrix input, closure-style variants'],
          ['$V ×$ Dijkstra (binary heap)', '$O(V (V + E) log V)$', 'no', 'sparse graphs with non-negative weights'],
          ['Johnson', '$O(V E log V)$ + one Bellman–Ford $O(V E)$', 'yes (no negative cycles)', 'sparse graphs with negative edges'],
          ['$V ×$ BFS', '$O(V (V + E))$', 'unweighted only', 'unit weights'],
        ] },
        { t: 'p', text: '**Measured (CPython 3.13.5, random graphs, both returning all $V²$ distances):** $V = 400$, $E ≈ 1,600$: Floyd 3.35 s vs $V ×$ Dijkstra 0.18 s. $V = 800$, $E ≈ 3,200$: 32.2 s vs 1.07 s. Dense $V = 400$, $E ≈ 80,000$: Floyd 2.94 s, Dijkstra still 2.07 s. In theory the dense case favours Floyd ($V³ = 6.4 × 10⁷$ vs $V · E · log V ≈ 2.8 × 10⁸$), but in CPython every Floyd step is interpreted bytecode while `heapq` runs in C. In C++ or Java, where both loops are compiled, Floyd\'s tight, cache-friendly loops usually win on dense graphs. **Theory says what scales; measurement says what is fast in your language.**' },
        { t: 'p', text: '**Johnson** ([Bellman–Ford](#bellman-ford)) reweights with potentials $h$ from one Bellman–Ford run, $w′(u, v) = w(u, v) + h(u) − h(v) ≥ 0$, runs Dijkstra from every vertex, and corrects the distances back. It is the method of choice for sparse graphs with negative edges. In interviews, Floyd–Warshall is usually the expected answer when $V ≤ 100$–$400$ and all pairs are needed; say why and state the cubic cost.' },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { diagram: GRAPH, caption: 'The running example. The interactive dijkstra visualizer (Stage 4) is single-source; these figures are static.' },
    { diagram: M(D_INIT), caption: 'D₀: direct edges only (0 on the diagonal, ∞ for missing edges). Rows are sources, columns targets.' },
    { diagram: M(D_K3, [[3, 2]]), caption: 'Final distances. The last iteration (k = 3) improves only d[2][1]: 2 → 3 → 1 = 1 + 4 = 5 beats 2 → 0 → 1 = 8.' },
    { diagram: NEG, caption: 'A negative cycle 1 → 2 → 3 → 1 (weight −1): the diagonal entries of 1, 2, 3 end negative.' },
  ],

  // F — code
  code: [
    {
      id: 'floyd', title: 'Floyd–Warshall with negative-cycle detection',
      code: `INF = float('inf')

def floyd_warshall(V, edges):
    d = [[INF] * V for _ in range(V)]
    for i in range(V):
        d[i][i] = 0
    for u, v, w in edges:
        d[u][v] = min(d[u][v], w)               # parallel edges: keep the lightest
    for k in range(V):                          # allow k as an intermediate
        dk = d[k]                               # row k is fixed in this iteration
        for i in range(V):
            dik = d[i][k]                       # column k is fixed too
            if dik == INF:
                continue
            di = d[i]
            for j in range(V):
                if dik + dk[j] < di[j]:
                    di[j] = dik + dk[j]
    has_negative_cycle = any(d[i][i] < 0 for i in range(V))
    return d, has_negative_cycle

edges = [(0, 1, 3), (0, 3, 7), (1, 2, 2), (2, 0, 5), (2, 3, 1), (3, 1, 4)]
d, neg = floyd_warshall(4, edges)
for row in d:
    print(row)
print(neg)
# [0, 3, 5, 6]
# [7, 0, 2, 3]
# [5, 5, 0, 1]
# [11, 4, 6, 0]
# False`,
      walkthrough: [
        { lines: [4, 8], text: '$D₀$: 0 on the diagonal, the lightest direct edge, $∞$ elsewhere.' },
        { lines: [9, 9], text: 'The stage loop is outermost: after iteration $k$, `d[i][j]` is the shortest path with intermediates in ${0, …, k}$.' },
        { lines: [10, 14], text: 'Row $k$ and column $k$ do not change during iteration $k$ (deep dive 3), so they can be read once. If $i$ cannot reach $k$, nothing in row $i$ can improve through $k$.' },
        { lines: [15, 18], text: 'The relaxation $d[i][j] = min(d[i][j], d[i][k] + d[k][j])$ for every target $j$.' },
        { lines: [19, 19], text: 'A negative diagonal entry exists iff the graph has a negative cycle.' },
      ],
      tests: [
        { input: 'floyd_warshall(1, [])', expected: '([[0]], False)' },
        { input: 'floyd_warshall(2, [(0, 1, 4), (0, 1, 2)])[0]', expected: '[[0, 2], [inf, 0]]' },
        { input: 'floyd_warshall(3, [(0, 1, 1), (1, 2, -1), (2, 0, -1)])[1]', expected: 'True' },
        { input: 'floyd_warshall(3, [(0, 1, 2), (1, 2, -1), (0, 2, 5)])[0][0]', expected: '[0, 2, 1]' },
      ],
    },
    {
      id: 'loop-order', title: 'k outermost vs k innermost',
      code: `INF = float('inf')

def start(V, edges):
    d = [[INF] * V for _ in range(V)]
    for i in range(V):
        d[i][i] = 0
    for u, v, w in edges:
        d[u][v] = min(d[u][v], w)
    return d

def k_outer(V, edges):
    d = start(V, edges)
    for k in range(V):
        for i in range(V):
            for j in range(V):
                d[i][j] = min(d[i][j], d[i][k] + d[k][j])
    return d

def k_inner(V, edges):                          # WRONG: each pair decided once
    d = start(V, edges)
    for i in range(V):
        for j in range(V):
            for k in range(V):
                d[i][j] = min(d[i][j], d[i][k] + d[k][j])
    return d

edges = [(0, 1, 3), (1, 3, 5), (3, 2, 9)]
print(k_outer(4, edges)[0][2], k_inner(4, edges)[0][2])
# 17 inf`,
      walkthrough: [
        { lines: [11, 17], text: 'Correct: every pair is revisited in every stage $k$.' },
        { lines: [19, 25], text: 'Wrong: pair $(i, j)$ is finished in one visit and uses whatever earlier pairs produced. Pair (0, 2) is decided before (0, 3) and (1, 2) are known.' },
        { lines: [27, 29], text: 'The path 0 → 1 → 3 → 2 (17) is found only by the correct order.' },
      ],
      tests: [
        { input: 'k_outer(3, [(0, 1, 1), (1, 2, 1)])[0][2], k_inner(3, [(0, 1, 1), (1, 2, 1)])[0][2]', expected: '(2, 2)' },
        { input: 'k_outer(4, [(0, 1, 3), (1, 3, 5), (3, 2, 9)])[1][2]', expected: '14' },
      ],
    },
    {
      id: 'paths', title: 'Path reconstruction with nxt',
      code: `INF = float('inf')

def floyd_paths(V, edges):
    d = [[INF] * V for _ in range(V)]
    nxt = [[None] * V for _ in range(V)]
    for i in range(V):
        d[i][i], nxt[i][i] = 0, i
    for u, v, w in edges:
        if w < d[u][v]:
            d[u][v], nxt[u][v] = w, v
    for k in range(V):
        for i in range(V):
            for j in range(V):
                if d[i][k] + d[k][j] < d[i][j]:
                    d[i][j] = d[i][k] + d[k][j]
                    nxt[i][j] = nxt[i][k]       # start the way the path to k starts
    return d, nxt

def path(nxt, i, j):
    if nxt[i][j] is None:
        return []                               # unreachable
    out = [i]
    while i != j:
        i = nxt[i][j]
        out.append(i)
    return out

edges = [(0, 1, 3), (0, 3, 7), (1, 2, 2), (2, 0, 5), (2, 3, 1), (3, 1, 4)]
d, nxt = floyd_paths(4, edges)
print(d[3][0], path(nxt, 3, 0))
print(d[0][3], path(nxt, 0, 3))
# 11 [3, 1, 2, 0]
# 6 [0, 1, 2, 3]`,
      walkthrough: [
        { lines: [5, 10], text: '`nxt[i][j]` is the first step of the best known route; for a direct edge it is $j$ itself.' },
        { lines: [14, 16], text: 'When the route through $k$ wins, the new route begins with the first step of the route from $i$ to $k$.' },
        { lines: [19, 26], text: 'Follow first steps until the target. Each step moves along a shortest path, so at most $V − 1$ steps.' },
      ],
      tests: [
        { input: 'path(floyd_paths(3, [(0, 1, 1)])[1], 0, 2)', expected: '[]' },
        { input: 'path(floyd_paths(3, [(0, 1, 1), (1, 2, 1), (0, 2, 5)])[1], 0, 2)', expected: '[0, 1, 2]' },
        { input: 'path(floyd_paths(2, [])[1], 1, 1)', expected: '[1]' },
      ],
    },
    {
      id: 'neg-inf', title: 'Marking the pairs whose distance is −∞',
      code: `INF = float('inf')

def all_pairs_with_cycles(V, edges):
    d = [[INF] * V for _ in range(V)]
    for i in range(V):
        d[i][i] = 0
    for u, v, w in edges:
        d[u][v] = min(d[u][v], w)
    for k in range(V):
        for i in range(V):
            for j in range(V):
                if d[i][k] + d[k][j] < d[i][j]:
                    d[i][j] = d[i][k] + d[k][j]
    on_cycle = [k for k in range(V) if d[k][k] < 0]
    for i in range(V):
        for j in range(V):
            if any(d[i][k] < INF and d[k][j] < INF for k in on_cycle):
                d[i][j] = -INF                  # a walk i -> k -> (around) -> j
    return d

for row in all_pairs_with_cycles(4, [(0, 1, 1), (1, 2, -3), (2, 3, 1), (3, 1, 1)]):
    print(row)
# [0, -inf, -inf, -inf]
# [inf, -inf, -inf, -inf]
# [inf, -inf, -inf, -inf]
# [inf, -inf, -inf, -inf]`,
      walkthrough: [
        { lines: [9, 13], text: 'The ordinary run. Values involving the cycle are finite but meaningless.' },
        { lines: [14, 18], text: 'Vertex $k$ lies on a negative cycle iff $d[k][k] < 0$. A pair is $−∞$ iff it can reach such a $k$ and $k$ can reach $j$: go around the cycle as often as you like in between.' },
        { lines: [21, 27], text: 'Vertex 0 reaches the cycle but nothing returns to 0: $d[0][0]$ stays 0 and row 0 is $−∞$ elsewhere; column 0 stays $∞$.' },
      ],
      tests: [
        { input: 'all_pairs_with_cycles(2, [(0, 1, -5)])', expected: '[[0, -5], [inf, 0]]' },
        { input: 'all_pairs_with_cycles(2, [(0, 1, -1), (1, 0, -1)])', expected: '[[-inf, -inf], [-inf, -inf]]' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'Floyd–Warshall', best: '$Θ(V³)$', average: '$Θ(V³)$', worst: '$Θ(V³)$', space: '$Θ(V²)$', why: '$V$ stages × $V²$ pairs, $O(1)$ each, independent of $E$ (skipping $d[i][k] = ∞$ rows only helps on graphs with poor reachability). One matrix suffices because row and column $k$ are fixed in stage $k$. Measured 0.045 / 0.32 / 2.97 s for $V$ = 100 / 200 / 400 (×8 per doubling).' },
      { operation: 'with `nxt` reconstruction', worst: '$Θ(V³)$ + $O(V)$ per path', space: '$Θ(V²)$', why: 'One more assignment per improvement; listing a path follows at most $V − 1$ first steps.' },
      { operation: 'negative-cycle check / −∞ marking', worst: '$O(V)$ / $O(V³)$', space: '$Θ(V²)$', why: 'Scan the diagonal; marking checks every pair against every cycle vertex.' },
      { operation: 'transitive closure (bitsets)', worst: '$Θ(V³ / w)$ word operations', space: '$Θ(V² / w)$ words', why: 'Each "i reaches k" adds a whole row with one big-integer or. Measured $V = 400$: 0.029 s vs 0.77 s with booleans.' },
      { operation: '$V ×$ Dijkstra', worst: '$O(V (V + E) log V)$', space: '$Θ(V²)$ output', why: 'Non-negative weights only. Measured sparse $V = 800$, $E ≈ 3,200$: 1.07 s vs Floyd 32.2 s.' },
      { operation: 'Johnson', worst: '$O(V E log V)$', space: '$Θ(V²)$ output', why: 'One Bellman–Ford ($O(V E)$) for potentials, then $V$ Dijkstras on non-negative reweighted edges.' },
    ],
    notes: [
      { t: 'p', text: '**No best case.** Floyd–Warshall runs all $V³$ steps whatever the graph; only the row skip for unreachable $k$ varies. That predictability is a strength (simple, cache-friendly, easy to reason about) and a weakness (a sparse graph with $V = 10⁴$ needs $10¹²$ steps, far beyond any language).' },
      { t: 'p', text: '**Theory vs practice.** On a dense $V = 400$ graph theory favours Floyd by about 4× in step counts, yet CPython measured Dijkstra faster (2.07 vs 2.94 s) because `heapq` is C code and Floyd\'s inner loop is interpreted. In a compiled language the ranking flips. Quote the asymptotics, then measure in the language you use.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Filling the matrix stage by stage', level: 'beginner',
      problem: [{ t: 'p', text: 'Run Floyd–Warshall on the running example (0 → 1 (3), 0 → 3 (7), 1 → 2 (2), 2 → 0 (5), 2 → 3 (1), 3 → 1 (4)) and record what each stage changes.' }],
      steps: [
        { text: 'Start: direct edges.', state: M(D_INIT) },
        { text: 'k = 0 (paths may pass through 0): only 2 → 0 → 1 = 5 + 3 = 8 improves d[2][1] (∞ → 8). Nothing else enters 0 except from 2.', state: M(D_K0, [[3, 2]]) },
        { text: 'k = 1: d[0][2] = 3 + 2 = 5, d[3][2] = 4 + 2 = 6.', state: M(D_K1, [[1, 3], [4, 3]]) },
        { text: 'k = 2: d[0][3] = 5 + 1 = 6 (beats 7), d[1][0] = 2 + 5 = 7, d[1][3] = 2 + 1 = 3, d[3][0] = 6 + 5 = 11.', state: M(D_K2, [[1, 4], [2, 1], [2, 4], [4, 1]]) },
        { text: 'k = 3: d[2][1] = 1 + 4 = 5 (beats 8). Final matrix; no negative diagonal entry.', state: M(D_K3, [[3, 2]]) },
      ],
      takeaway: 'Stage k answers one question for every pair: does going through k help, given the best routes through 0 … k − 1?',
    },
    {
      title: 'Watching the k-innermost version fail', level: 'easy',
      problem: [{ t: 'p', text: 'Edges 0 → 1 (3), 1 → 3 (5), 3 → 2 (9). Trace the `i`, `j`, `k` order for the pairs with $i = 0$.' }],
      steps: [
        { text: '(0, 1): already 3. (0, 2): try k = 0…3: $d[0][1] + d[1][2] = 3 + ∞$, $d[0][3] + d[3][2] = ∞ + 9$. Stays ∞, and pair (0, 2) is never visited again.', state: KINNER },
        { text: '(0, 3): $d[0][1] + d[1][3] = 3 + 5 = 8$. Now known, but too late for (0, 2).' },
        { text: 'Row 1 later finds $d[1][2] = 5 + 9 = 14$. Correct answer for (0, 2): 17; the k-inner result: ∞.' },
        { text: 'With k outer: k = 1 gives d[0][3] = 8; k = 3 gives d[0][2] = d[0][3] + d[3][2] = 17.' },
      ],
      takeaway: 'The stage index must be outermost so every pair sees every stage.',
    },
    {
      title: 'Detecting a negative cycle', level: 'medium',
      problem: [{ t: 'p', text: 'Edges 0 → 1 (1), 1 → 2 (−3), 2 → 3 (1), 3 → 1 (1). Trace the diagonal.' }],
      steps: [
        { text: 'k = 0: nothing enters 0, so nothing improves. k = 1: d[3][2] = 1 + (−3) = −2 and d[0][2] = 1 + (−3) = −2. The diagonal is still [0, 0, 0, 0].', state: NEG },
        { text: 'k = 2: d[3][3] = d[3][2] + d[2][3] = −2 + 1 = **−1**. That is the closed walk 3 → 1 → 2 → 3 with intermediates 1 and 2, all below 3, exactly as the proof predicts for the highest vertex of the cycle (after stage h − 1 = 2). Also d[1][3] = −2 and d[0][3] = −1.' },
        { text: 'k = 3: d[1][1] = d[1][3] + d[3][1] = −2 + 1 = −1; d[2][2] = d[2][3] + d[3][2] = 1 − 2 = −1; d[3][3] = d[3][3] + d[3][3] = −2 (around the cycle twice). Final diagonal [0, −1, −1, −2].' },
        { text: 'Vertices 1, 2, 3 lie on the negative cycle; 0 does not (d[0][0] = 0) but reaches it, so row 0 is −∞ except d[0][0]. Report "negative cycle", or mark the −∞ pairs (listing 4).' },
      ],
      takeaway: 'Negative cycles show up on the diagonal; mark pairs through them as −∞ instead of reporting numbers.',
    },
    {
      title: 'Reconstructing 3 → 0', level: 'hard',
      problem: [{ t: 'p', text: 'In the running example, the final `nxt` matrix is `[[0, 1, 1, 1], [2, 1, 2, 2], [0, 3, 2, 3], [1, 1, 1, 3]]`. List the shortest path from 3 to 0 and check its weight.' }],
      steps: [
        { text: '`nxt[3][0] = 1`: the path starts 3 → 1. (It was copied at k = 2 from `nxt[3][2] = 1`, which came from `nxt[3][1] = 1` at k = 1.)' },
        { text: '`nxt[1][0] = 2`: 1 → 2. `nxt[2][0] = 0`: 2 → 0. Path 3 → 1 → 2 → 0.' },
        { text: 'Weight 4 + 2 + 5 = 11 = d[3][0]. ✓', state: M(D_K3, [[4, 1]]) },
        { text: 'Each jump moves to a vertex whose own distance to 0 is smaller by exactly the edge weight: 11 → 7 → 5 → 0.' },
      ],
      takeaway: 'nxt stores only first steps; following them traces a shortest path in O(path length).',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'k inside the i/j loops', blocks: [
      { t: 'p', text: 'The stage loop must be outermost. `for i: for j: for k:` misses paths (0 → 1 → 3 → 2: ∞ instead of 17; wrong on 407/1000 random 6-vertex graphs). The code still looks plausible, so the error survives casual testing.' },
    ] },
    { kind: 'mistake', title: 'Forgetting the diagonal or parallel edges', blocks: [
      { t: 'p', text: 'Initialize `d[i][i] = 0` and keep the **minimum** of parallel edges (`min`, not overwrite). An undirected graph needs both directions. A self-loop with negative weight is a negative cycle: `d[i][i] = min(0, w)`.' },
    ] },
    { kind: 'edge-case', title: 'Infinity arithmetic', blocks: [
      { t: 'p', text: 'With `float(\'inf\')`, `inf + x` stays `inf` and comparisons work; with a large integer sentinel like $10⁹$, `INF + INF` may exceed `INF` harmlessly but `INF + (negative)` can become "less than INF" and fake a path. Skip the update when either term is the sentinel, or use real infinity.' },
    ] },
    { kind: 'misconception', title: '"Floyd–Warshall fails with negative edges"', blocks: [
      { t: 'p', text: 'It handles negative edges; only negative **cycles** make distances undefined, and it detects those through the diagonal. Dijkstra is the one that fails on negative edges.' },
    ] },
    { kind: 'misconception', title: '"For dense graphs Floyd is always faster"', blocks: [
      { t: 'p', text: 'True in step count, not necessarily in CPython: dense $V = 400$ measured Floyd 2.94 s vs $V ×$ Dijkstra 2.07 s. On sparse graphs Dijkstra wins by far (32.2 s vs 1.07 s at $V = 800$). Choose by $V$, $E$, weight signs, and language.' },
    ] },
    { kind: 'edge-case', title: 'Undirected negative edge', blocks: [
      { t: 'p', text: 'An undirected edge of weight −1 is two directed edges forming a negative 2-cycle: every pair that can reach it becomes −∞. Undirected shortest paths with negative edges are a different (matching-based) problem.' },
    ] },
    { kind: 'interview-pitfall', title: 'Using it when V is large', blocks: [
      { t: 'p', text: 'State the cost before coding: $V³$. $V = 100$ is $10⁶$ steps (instant), $V = 500$ is $1.25 × 10⁸$ (seconds in Python), $V = 10⁴$ is out of reach. For one source, or for sparse graphs, use BFS / Dijkstra / Bellman–Ford instead.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'shortest-path', note: 'All-pairs shortest paths on small or dense graphs, with negative edges allowed and negative cycles detected on the diagonal.' },
    { pattern: 'dp-2d', note: 'A three-index DP (stage $k$, pair $i, j$) rolled into one $V × V$ table; the stage loop goes outside.' },
    { pattern: 'bit-manipulation', note: 'Transitive closure with rows as Python-int bitsets: 0.029 s vs 0.77 s at $V = 400$.' },
    { pattern: 'dfs', note: 'Reachability queries: one DFS/BFS per query is the alternative when queries are few.' },
  ],

  // K — problems
  problems: [
    {
      id: 'floyd-warshall/all-pairs', title: 'All-pairs distance matrix', level: 'beginner', patterns: ['shortest-path'],
      statement: [{ t: 'p', text: 'Given $V$ and a list of directed weighted edges `(u, v, w)` with non-negative weights, return the $V × V$ matrix of shortest distances, with `-1` for unreachable pairs.' }],
      examples: [
        { input: 'V = 3, edges = [(0, 1, 4), (1, 2, 1), (0, 2, 7)]', output: '[[0, 4, 5], [-1, 0, 1], [-1, -1, 0]]' },
        { input: 'V = 2, edges = []', output: '[[0, -1], [-1, 0]]' },
      ],
      constraints: ['$1 ≤ V ≤ 100$', '$0 ≤ E ≤ V²$', '$0 ≤ w ≤ 10⁶$; parallel edges allowed'],
      hints: [
        'Start from direct edges: 0 on the diagonal, the lightest edge where one exists.',
        'Allow vertex $k$ as an intermediate: $d[i][j] = min(d[i][j], d[i][k] + d[k][j])$.',
        'Put $k$ in the outer loop; convert $∞$ to −1 at the end.',
      ],
      bruteForce: {
        idea: 'Bellman–Ford from every source: $V − 1$ rounds of relaxing all edges.',
        code: `def all_pairs(V, edges):
    INF = float('inf')
    out = []
    for s in range(V):
        d = [INF] * V
        d[s] = 0
        for _ in range(V - 1):
            for u, v, w in edges:
                if d[u] + w < d[v]:
                    d[v] = d[u] + w
        out.append([x if x < INF else -1 for x in d])
    return out`,
        time: '$O(V² E)$', space: '$O(V²)$',
      },
      optimized: {
        idea: 'Floyd–Warshall on one matrix.',
        code: `def all_pairs(V, edges):
    INF = float('inf')
    d = [[INF] * V for _ in range(V)]
    for i in range(V):
        d[i][i] = 0
    for u, v, w in edges:
        d[u][v] = min(d[u][v], w)
    for k in range(V):
        for i in range(V):
            for j in range(V):
                if d[i][k] + d[k][j] < d[i][j]:
                    d[i][j] = d[i][k] + d[k][j]
    return [[x if x < INF else -1 for x in row] for row in d]`,
        time: '$Θ(V³)$', space: '$Θ(V²)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Invariant: after stage $k$, $d[i][j]$ is the shortest path with intermediates in ${0, …, k}$ (deep dive 1: a shortest simple path either avoids $k$ or splits at it into two paths with smaller intermediates). In-place is safe because row and column $k$ are fixed during stage $k$. After all $V$ stages every path is allowed, so $d = δ$. Non-negative weights rule out negative cycles.' },
      ],
      tests: [
        { input: 'all_pairs(3, [(0, 1, 4), (1, 2, 1), (0, 2, 7)])', expected: '[[0, 4, 5], [-1, 0, 1], [-1, -1, 0]]' },
        { input: 'all_pairs(2, [])', expected: '[[0, -1], [-1, 0]]' },
        { input: 'all_pairs(2, [(0, 1, 5), (0, 1, 2), (1, 0, 0)])', expected: '[[0, 2], [0, 0]]' },
        { input: 'all_pairs(4, [(0, 1, 3), (1, 3, 5), (3, 2, 9)])[0]', expected: '[0, 3, 17, 8]' },
      ],
    },
    {
      id: 'floyd-warshall/city-threshold', title: 'City with the fewest neighbours within a threshold', level: 'easy', patterns: ['shortest-path'],
      statement: [{ t: 'p', text: '$n$ cities and undirected weighted roads `[u, v, w]`. For each city count the other cities reachable with total distance at most `threshold`. Return the city with the **smallest** count; on ties, the one with the **largest** number.' }],
      examples: [
        { input: 'n = 4, edges = [[0, 1, 3], [1, 2, 1], [1, 3, 4], [2, 3, 1]], threshold = 4', output: '3' },
        { input: 'n = 5, edges = [[0, 1, 2], [0, 4, 8], [1, 2, 3], [1, 4, 2], [2, 3, 1], [3, 4, 1]], threshold = 2', output: '0' },
      ],
      constraints: ['$2 ≤ n ≤ 100$', '$1 ≤ w, threshold ≤ 10⁴$', 'roads are undirected; at most one road per pair'],
      hints: [
        'You need distances between all pairs, and $n ≤ 100$.',
        'Undirected: set both `d[u][v]` and `d[v][u]`.',
        'Iterate cities in increasing order and use `<=` when comparing counts, so the largest index wins ties.',
      ],
      bruteForce: {
        idea: 'Dijkstra from every city.',
        code: `import heapq

def find_the_city(n, edges, threshold):
    adj = [[] for _ in range(n)]
    for u, v, w in edges:
        adj[u].append((v, w))
        adj[v].append((u, w))
    best_city, best_count = -1, n + 1
    for s in range(n):
        dist = {s: 0}
        heap = [(0, s)]
        while heap:
            d, u = heapq.heappop(heap)
            if d > dist[u]:
                continue
            for v, w in adj[u]:
                if d + w < dist.get(v, float('inf')):
                    dist[v] = d + w
                    heapq.heappush(heap, (d + w, v))
        count = sum(1 for v, d in dist.items() if v != s and d <= threshold)
        if count <= best_count:
            best_city, best_count = s, count
    return best_city`,
        time: '$O(n (n + E) log n)$', space: '$O(n + E)$',
      },
      optimized: {
        idea: 'Floyd–Warshall, then count per row.',
        code: `def find_the_city(n, edges, threshold):
    INF = float('inf')
    d = [[INF] * n for _ in range(n)]
    for i in range(n):
        d[i][i] = 0
    for u, v, w in edges:
        d[u][v] = d[v][u] = min(d[u][v], w)
    for k in range(n):
        for i in range(n):
            for j in range(n):
                if d[i][k] + d[k][j] < d[i][j]:
                    d[i][j] = d[i][k] + d[k][j]
    best_city, best_count = -1, n + 1
    for i in range(n):
        count = sum(1 for j in range(n) if j != i and d[i][j] <= threshold)
        if count <= best_count:                 # ties: the later city wins
            best_city, best_count = i, count
    return best_city`,
        time: '$Θ(n³)$', space: '$Θ(n²)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Floyd–Warshall gives exact distances for every pair (positive weights, so no negative cycles; both directions of each road are edges). The count for city $i$ is the number of $j ≠ i$ with $d[i][j] ≤ threshold$. Scanning cities in increasing order with `<=` makes a later city replace an earlier one with the same count, so the largest index wins ties.' },
      ],
      tests: [
        { input: 'find_the_city(4, [[0, 1, 3], [1, 2, 1], [1, 3, 4], [2, 3, 1]], 4)', expected: '3' },
        { input: 'find_the_city(5, [[0, 1, 2], [0, 4, 8], [1, 2, 3], [1, 4, 2], [2, 3, 1], [3, 4, 1]], 2)', expected: '0' },
        { input: 'find_the_city(2, [[0, 1, 5]], 4)', expected: '1' },
        { input: 'find_the_city(3, [[0, 1, 1], [1, 2, 1]], 1)', expected: '2' },
      ],
    },
    {
      id: 'floyd-warshall/course-prerequisites', title: 'Course schedule IV (prerequisite queries)', level: 'medium', patterns: ['shortest-path', 'topological-sort'],
      statement: [{ t: 'p', text: 'There are `n` courses; `prerequisites[i] = [a, b]` means $a$ must be taken before $b$ (the graph is a DAG). Prerequisites are transitive. Answer `queries[j] = [u, v]`: is $u$ a (direct or indirect) prerequisite of $v$? Return a list of booleans.' }],
      examples: [
        { input: 'n = 3, prerequisites = [[1, 2], [1, 0], [2, 0]], queries = [[1, 0], [1, 2]]', output: '[True, True]' },
        { input: 'n = 2, prerequisites = [[1, 0]], queries = [[0, 1], [1, 0]]', output: '[False, True]' },
      ],
      constraints: ['$2 ≤ n ≤ 100$', '$0 ≤$ prerequisites $≤ n(n − 1)/2$', '$1 ≤$ queries $≤ 10⁴$', 'no query asks $u = v$'],
      hints: [
        'One DFS per query costs $O(n + E)$ each: up to $10⁴$ of them.',
        'Precompute reachability for all pairs: the transitive closure.',
        'Warshall: `reach[i] |= reach[k]` whenever $i$ reaches $k$, with $k$ outermost. Rows as integers make it fast.',
      ],
      bruteForce: {
        idea: 'DFS from $u$ for each query.',
        code: `def check_if_prerequisite(n, prerequisites, queries):
    adj = [[] for _ in range(n)]
    for a, b in prerequisites:
        adj[a].append(b)
    out = []
    for u, v in queries:
        seen, stack = {u}, [u]
        while stack:
            x = stack.pop()
            for y in adj[x]:
                if y not in seen:
                    seen.add(y)
                    stack.append(y)
        out.append(v in seen)
    return out`,
        time: '$O(Q (n + E))$', space: '$O(n + E)$',
      },
      optimized: {
        idea: 'Transitive closure with bitset rows, then $O(1)$ per query.',
        code: `def check_if_prerequisite(n, prerequisites, queries):
    row = [0] * n
    for a, b in prerequisites:
        row[a] |= 1 << b
    for k in range(n):
        bit = 1 << k
        for i in range(n):
            if row[i] & bit:
                row[i] |= row[k]
    return [bool(row[u] >> v & 1) for u, v in queries]`,
        time: '$O(n³ / w + Q)$', space: '$O(n² / w)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Warshall\'s invariant: after stage $k$, bit $j$ of `row[i]` is set iff there is a path from $i$ to $j$ (of at least one edge) whose intermediates lie in ${0, …, k}$. A path through $k$ splits into $i ⇝ k$ and $k ⇝ j$ with smaller intermediates, which the update `row[i] |= row[k]` combines; reading `row[k]` in stage $k$ is safe because it can only gain bits it already contains ($k$ reaching itself adds nothing new). After $n$ stages, the bit means "$u$ is a prerequisite of $v$". Each query is a bit test.' },
      ],
      tests: [
        { input: 'check_if_prerequisite(3, [[1, 2], [1, 0], [2, 0]], [[1, 0], [1, 2]])', expected: '[True, True]' },
        { input: 'check_if_prerequisite(2, [[1, 0]], [[0, 1], [1, 0]])', expected: '[False, True]' },
        { input: 'check_if_prerequisite(2, [], [[1, 0], [0, 1]])', expected: '[False, False]' },
        { input: 'check_if_prerequisite(5, [[0, 1], [1, 2], [2, 3], [3, 4]], [[0, 4], [4, 0], [1, 3]])', expected: '[True, False, True]' },
      ],
    },
    {
      id: 'floyd-warshall/evaluate-division', title: 'Evaluate division', level: 'medium', patterns: ['shortest-path', 'hash-counting'],
      statement: [{ t: 'p', text: 'You are given equations `a / b = value` (variables are strings, values positive floats) and queries `c / d`. Return each query\'s value if it can be derived from the equations, else `-1.0`. A variable that never appears gives `-1.0`, even for `x / x`.' }],
      examples: [
        { input: 'equations = [["a", "b"], ["b", "c"]], values = [2.0, 3.0], queries = [["a", "c"], ["b", "a"], ["a", "e"], ["a", "a"], ["x", "x"]]', output: '[6.0, 0.5, -1.0, 1.0, -1.0]' },
      ],
      constraints: ['$1 ≤$ equations $≤ 20$ (so at most 40 variables)', 'values in $(0, 20]$', 'the equations are consistent'],
      hints: [
        'Make a graph: $a → b$ with weight $value$ and $b → a$ with weight $1/value$.',
        'A query is the product of weights along any path: consistency makes every path give the same product.',
        'Floyd–Warshall with "×" instead of "+" and "any known value" instead of "min".',
      ],
      bruteForce: {
        idea: 'DFS from the numerator for each query, multiplying weights.',
        code: `def calc_equation(equations, values, queries):
    adj = {}
    for (a, b), v in zip(equations, values):
        adj.setdefault(a, []).append((b, v))
        adj.setdefault(b, []).append((a, 1 / v))
    out = []
    for c, d in queries:
        if c not in adj or d not in adj:
            out.append(-1.0)
            continue
        seen, stack, found = {c}, [(c, 1.0)], -1.0
        while stack:
            x, prod = stack.pop()
            if x == d:
                found = prod
                break
            for y, w in adj[x]:
                if y not in seen:
                    seen.add(y)
                    stack.append((y, prod * w))
        out.append(found)
    return out`,
        time: '$O(Q (V + E))$', space: '$O(V + E)$',
      },
      optimized: {
        idea: 'Index the variables; Floyd–Warshall over ratios fills every derivable pair.',
        code: `def calc_equation(equations, values, queries):
    index = {}
    for a, b in equations:
        for x in (a, b):
            index.setdefault(x, len(index))
    V = len(index)
    r = [[None] * V for _ in range(V)]
    for i in range(V):
        r[i][i] = 1.0
    for (a, b), v in zip(equations, values):
        r[index[a]][index[b]] = v
        r[index[b]][index[a]] = 1 / v
    for k in range(V):
        for i in range(V):
            if r[i][k] is None:
                continue
            for j in range(V):
                if r[i][j] is None and r[k][j] is not None:
                    r[i][j] = r[i][k] * r[k][j]
    out = []
    for c, d in queries:
        if c in index and d in index and r[index[c]][index[d]] is not None:
            out.append(r[index[c]][index[d]])
        else:
            out.append(-1.0)
    return out`,
        time: '$O(V³ + Q)$', space: '$O(V²)$',
      },
      whyItWorks: [
        { t: 'p', text: 'Consistency means every path from $c$ to $d$ multiplies to the same ratio $c/d$ (each edge weight is the true ratio of its endpoints, and the product telescopes). So "choose between paths" can be "keep any known value", and the Floyd invariant becomes: after stage $k$, $r[i][j]$ is known iff some path from $i$ to $j$ has intermediates in ${0, …, k}$, and then it equals $i/j$. The proof is Warshall\'s reachability argument, carrying the telescoping product along. Unknown variables are absent from `index` and answer −1.0.' },
      ],
      tests: [
        { input: 'calc_equation([["a", "b"], ["b", "c"]], [2.0, 3.0], [["a", "c"], ["b", "a"], ["a", "e"], ["a", "a"], ["x", "x"]])', expected: '[6.0, 0.5, -1.0, 1.0, -1.0]' },
        { input: 'calc_equation([["a", "b"], ["c", "d"]], [4.0, 2.0], [["a", "d"], ["d", "c"]])', expected: '[-1.0, 0.5]' },
        { input: 'calc_equation([["x", "y"], ["y", "z"], ["z", "w"]], [2.0, 2.0, 2.0], [["x", "w"], ["w", "x"]])', expected: '[8.0, 0.125]' },
      ],
    },
    {
      id: 'floyd-warshall/closing-branches', title: 'Number of possible sets of closing branches', level: 'hard', patterns: ['shortest-path', 'bit-manipulation'],
      statement: [
        { t: 'p', text: 'A company has `n` branches joined by undirected roads `[u, v, w]` (parallel roads allowed). It may close any set of branches (roads touching a closed branch disappear). A set of remaining branches is **valid** if every pair of remaining branches is at distance at most `max_distance` using only remaining branches. Count the subsets of branches that can be closed so that the remaining set is valid (closing all branches, or all but one, is valid).' },
      ],
      examples: [
        { input: 'n = 3, max_distance = 5, roads = [[0, 1, 2], [1, 2, 10], [0, 2, 10]]', output: '5' },
        { input: 'n = 3, max_distance = 5, roads = [[0, 1, 20], [0, 1, 10], [1, 2, 2], [0, 2, 2]]', output: '7' },
        { input: 'n = 1, max_distance = 10, roads = []', output: '2' },
      ],
      constraints: ['$1 ≤ n ≤ 10$', '$1 ≤ w ≤ 1000$, $1 ≤$ `max_distance` $≤ 10⁵$', '$0 ≤$ roads $≤ 1000$'],
      hints: [
        '$n ≤ 10$: there are only $2¹⁰ = 1024$ subsets of remaining branches.',
        'For each subset, you need all-pairs distances among the remaining branches.',
        'Run Floyd–Warshall with $k$, $i$, $j$ restricted to the subset: $O(2ⁿ · n³) ≈ 10⁶$ steps.',
      ],
      bruteForce: {
        idea: 'For each subset, Bellman–Ford from every remaining branch using only remaining roads.',
        code: `def number_of_sets(n, max_distance, roads):
    INF = float('inf')
    count = 0
    for mask in range(1 << n):
        alive = [i for i in range(n) if mask >> i & 1]
        live_roads = [(u, v, w) for u, v, w in roads if mask >> u & 1 and mask >> v & 1]
        ok = True
        for s in alive:
            d = [INF] * n
            d[s] = 0
            for _ in range(max(len(alive) - 1, 0)):
                for u, v, w in live_roads:
                    if d[u] + w < d[v]:
                        d[v] = d[u] + w
                    if d[v] + w < d[u]:
                        d[u] = d[v] + w
            if any(d[t] > max_distance for t in alive):
                ok = False
                break
        count += ok
    return count`,
        time: '$O(2ⁿ · n² · R)$ for $R$ roads', space: '$O(n + R)$',
      },
      optimized: {
        idea: 'Base matrix with the lightest road per pair, then per subset a Floyd–Warshall restricted to the alive vertices.',
        code: `def number_of_sets(n, max_distance, roads):
    INF = float('inf')
    base = [[INF] * n for _ in range(n)]
    for i in range(n):
        base[i][i] = 0
    for u, v, w in roads:
        if w < base[u][v]:
            base[u][v] = base[v][u] = w
    count = 0
    for mask in range(1 << n):
        alive = [i for i in range(n) if mask >> i & 1]
        d = [row[:] for row in base]
        for k in alive:
            for i in alive:
                for j in alive:
                    if d[i][k] + d[k][j] < d[i][j]:
                        d[i][j] = d[i][k] + d[k][j]
        if all(d[i][j] <= max_distance for i in alive for j in alive):
            count += 1
    return count`,
        time: '$O(2ⁿ · n³)$', space: '$O(n²)$',
      },
      whyItWorks: [
        { t: 'p', text: 'A subset $S$ of remaining branches defines the induced subgraph. Floyd–Warshall with $k$ ranging over $S$ in the outer loop and $i, j ∈ S$ computes shortest paths of that subgraph: the invariant is the usual one with "intermediates in the first $t$ alive vertices", and vertices outside $S$ are never used as intermediates, while edges between alive vertices come from `base` (the lightest parallel road). Entries for dead vertices are never read in a way that matters. The subset is valid iff every alive pair has distance $≤$ `max_distance` (unreachable pairs are $∞$ and fail). Counting valid $S$ counts closing sets, since closing set = complement of $S$. The empty set and single branches are valid automatically.' },
      ],
      tests: [
        { input: 'number_of_sets(3, 5, [[0, 1, 2], [1, 2, 10], [0, 2, 10]])', expected: '5' },
        { input: 'number_of_sets(3, 5, [[0, 1, 20], [0, 1, 10], [1, 2, 2], [0, 2, 2]])', expected: '7' },
        { input: 'number_of_sets(1, 10, [])', expected: '2' },
        { input: 'number_of_sets(2, 3, [])', expected: '3' },
      ],
    },
    {
      id: 'floyd-warshall/min-weight-cycle', title: 'Minimum-weight directed cycle', level: 'interview', patterns: ['shortest-path'],
      statement: [
        { t: 'p', text: 'Given $V$ and directed edges `(u, v, w)` with **positive** weights, return the weight of the lightest directed cycle, or −1 if the graph is acyclic. Self-loops count as cycles.' },
        { t: 'p', text: 'Adapt Floyd–Warshall with a one-line change to its initialization and prove it.' },
      ],
      examples: [
        { input: 'V = 3, edges = [(0, 1, 2), (1, 2, 3), (2, 0, 4), (1, 0, 10)]', output: '9' },
        { input: 'V = 2, edges = [(0, 1, 1)]', output: '-1' },
      ],
      constraints: ['$1 ≤ V ≤ 150$', '$1 ≤ w ≤ 10⁶$'],
      hints: [
        'A cycle through $i$ is a path from $i$ back to $i$ of at least one edge.',
        'Initialize the diagonal with self-loop weights (or $∞$) instead of 0.',
        'After Floyd–Warshall, $d[i][i]$ is the lightest closed walk through $i$; take the minimum.',
      ],
      bruteForce: {
        idea: 'Enumerate simple cycles by DFS, each started from its smallest vertex.',
        code: `def min_cycle(V, edges):
    adj = [[] for _ in range(V)]
    for u, v, w in edges:
        adj[u].append((v, w))
    best = float('inf')
    def dfs(start, u, total, on_path):
        nonlocal best
        for v, w in adj[u]:
            if v == start:
                best = min(best, total + w)
            elif v > start and v not in on_path:
                on_path.add(v)
                dfs(start, v, total + w, on_path)
                on_path.discard(v)
    for s in range(V):
        dfs(s, s, 0, {s})
    return best if best < float('inf') else -1`,
        time: 'exponential (number of simple paths)', space: '$O(V)$',
      },
      optimized: {
        idea: 'Floyd–Warshall with $d[i][i] = ∞$ (or the self-loop weight) at the start; answer $min d[i][i]$.',
        code: `def min_cycle(V, edges):
    INF = float('inf')
    d = [[INF] * V for _ in range(V)]          # diagonal NOT 0
    for u, v, w in edges:
        d[u][v] = min(d[u][v], w)
    for k in range(V):
        dk = d[k]
        for i in range(V):
            dik = d[i][k]
            if dik == INF:
                continue
            di = d[i]
            for j in range(V):
                if dik + dk[j] < di[j]:
                    di[j] = dik + dk[j]
    best = min(d[i][i] for i in range(V))
    return best if best < INF else -1`,
        time: '$Θ(V³)$', space: '$Θ(V²)$',
      },
      whyItWorks: [
        { t: 'p', text: 'With the diagonal at $∞$, `d[i][j]` means "lightest walk of **at least one edge**". The Floyd invariant still holds for this meaning: a shortest such walk with all weights positive is a simple path when $i ≠ j$, or a simple cycle when $i = j$ (repeating a vertex would contain a positive cycle that can be removed). In both cases its intermediates are distinct, so the split-at-$k$ argument applies unchanged. Reading row and column $k$ in place is still safe: they could change only via $d[k][k] + …$, which only adds a positive cycle and never improves. So after all stages $d[i][i]$ is the lightest cycle through $i$, and the minimum over $i$ is the lightest cycle overall. Positive weights mean no negative cycles.' },
      ],
      tests: [
        { input: 'min_cycle(3, [(0, 1, 2), (1, 2, 3), (2, 0, 4), (1, 0, 10)])', expected: '9' },
        { input: 'min_cycle(2, [(0, 1, 1)])', expected: '-1' },
        { input: 'min_cycle(3, [(1, 1, 7), (0, 1, 1), (1, 0, 1)])', expected: '2' },
        { input: 'min_cycle(4, [(0, 1, 5), (1, 2, 5), (2, 3, 5), (3, 0, 5), (2, 0, 30)])', expected: '20' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'mcq', id: 'kc-invariant', prompt: [{ t: 'p', text: 'After the outer iteration for $k$ (0-based) finishes, what does `d[i][j]` hold?' }], options: [
        { text: 'The shortest path from $i$ to $j$ using only intermediates in ${0, …, k}$', correct: true, why: 'That is the DP state; stage $k$ adds vertex $k$ to the allowed set.' },
        { text: 'The shortest path using at most $k + 1$ edges', correct: false, why: 'That is the Bellman–Ford round invariant.' },
        { text: 'The final distance, already for every pair', correct: false, why: 'Only after all $V$ stages.' },
        { text: 'The shortest path through vertex $k$', correct: false, why: 'Paths may also avoid $k$.' },
      ] },
      { type: 'truefalse', id: 'kc-diag', prompt: [{ t: 'p', text: 'After Floyd–Warshall, the graph has a negative cycle if and only if some diagonal entry $d[i][i]$ is negative.' }], answer: true, why: 'A negative diagonal is a negative closed walk; conversely the highest vertex $h$ of a negative cycle gets $d[h][h] ≤ w(C) < 0$ by the end of stage $h$.' },
      { type: 'short', id: 'kc-stage', prompt: [{ t: 'p', text: 'Running example, stage $k = 2$: $d[0][3] = 7$, $d[0][2] = 5$, $d[2][3] = 1$. What is $d[0][3]$ after the update?' }], accept: ['6'], why: '$min(7, 5 + 1) = 6$: route 0 → 1 → 2 → 3.' },
      { type: 'mcq', id: 'kc-inplace', prompt: [{ t: 'p', text: 'Why can Floyd–Warshall update one matrix in place?' }], options: [
        { text: 'Row $k$ and column $k$ do not change during stage $k$ (they would need $d[k][k] < 0$)', correct: true, why: 'Every value read in stage $k$ is the same before and after its own update.' },
        { text: 'Because the $k$ loop is outermost', correct: false, why: 'Outermost $k$ is about stages; in-place needs the row/column argument too.' },
        { text: 'Because the graph is directed', correct: false, why: 'Direction is irrelevant.' },
        { text: 'It cannot; two matrices are required', correct: false, why: 'One suffices, by the row/column argument.' },
      ] },
    ],
    mcqs: [
      { type: 'mcq', id: 'mcq-choose', prompt: [{ t: 'p', text: 'All-pairs distances on $V = 5,000$, $E = 20,000$, non-negative weights. Best choice?' }], options: [
        { text: 'Dijkstra from every vertex: $O(V (V + E) log V) ≈ 1.5 × 10⁹$ basic steps vs $1.25 × 10¹¹$', correct: true, why: 'Sparse, non-negative: Dijkstra per source wins by about 80× in steps.' },
        { text: 'Floyd–Warshall', correct: false, why: '$V³ = 1.25 × 10¹¹$ steps.' },
        { text: 'Bellman–Ford from every vertex', correct: false, why: '$V² E = 5 × 10¹¹$.' },
        { text: 'BFS from every vertex', correct: false, why: 'Only for unit weights.' },
      ] },
      { type: 'mcq', id: 'mcq-next', prompt: [{ t: 'p', text: 'When `d[i][k] + d[k][j] < d[i][j]`, how should `nxt[i][j]` be updated?' }], options: [
        { text: '`nxt[i][j] = nxt[i][k]`', correct: true, why: 'The new route starts with the route to $k$, so its first step is that route\'s first step.' },
        { text: '`nxt[i][j] = k`', correct: false, why: '$k$ is somewhere in the middle, not necessarily adjacent to $i$; that is the `via` scheme, which needs recursive reconstruction.' },
        { text: '`nxt[i][j] = nxt[k][j]`', correct: false, why: 'That is the first step after $k$, not after $i$.' },
        { text: '`nxt[i][j] = j`', correct: false, why: 'Only true for a direct edge.' },
      ] },
      { type: 'trace', id: 'trace-fw', prompt: [{ t: 'p', text: 'What does this print?' }], code: `INF = float('inf')
d = [[0, 4, INF], [INF, 0, -2], [1, INF, 0]]
for k in range(3):
    for i in range(3):
        for j in range(3):
            d[i][j] = min(d[i][j], d[i][k] + d[k][j])
print(d[0][2], d[2][1], d[1][0])`, answer: '2 5 -1', why: 'Edges 0 → 1 (4), 1 → 2 (−2), 2 → 0 (1); the cycle weighs 3 > 0. d[0][2] = 4 − 2 = 2; d[2][1] = 1 + 4 = 5; d[1][0] = −2 + 1 = −1.' },
      { type: 'complexity', id: 'cx-closure', prompt: [{ t: 'p', text: 'Transitive closure with rows stored as $V$-bit integers (Warshall). Number of word operations?' }], options: [
        { text: '$Θ(V³ / w)$ for word size $w$', correct: true, why: '$V²$ (i, k) pairs, each an or of $V/w$ words.' },
        { text: '$Θ(V³)$', correct: false, why: 'That is the boolean-list version (0.77 s vs 0.029 s at $V = 400$).' },
        { text: '$Θ(V²)$', correct: false, why: 'Each or still touches $V/w$ words.' },
        { text: '$Θ(V + E)$', correct: false, why: 'That is one BFS, for a single source.' },
      ] },
      { type: 'truefalse', id: 'tf-undirected-neg', prompt: [{ t: 'p', text: 'Floyd–Warshall computes correct shortest paths on an **undirected** graph with one edge of weight −1 and all others positive.' }], answer: false, why: 'The undirected edge is two directed edges forming a 2-cycle of weight −2: a negative cycle, so the distances touching it are −∞.' },
      { type: 'mcq', id: 'mcq-widest', prompt: [{ t: 'p', text: 'To compute, for all pairs, the path maximizing the **smallest** capacity along it (widest path), how do you change the update?' }], options: [
        { text: '`cap[i][j] = max(cap[i][j], min(cap[i][k], cap[k][j]))`', correct: true, why: 'Along a path take the min; between paths take the max. Same loops, same order.' },
        { text: '`cap[i][j] = min(cap[i][j], cap[i][k] + cap[k][j])`', correct: false, why: 'That is shortest path.' },
        { text: '`cap[i][j] = max(cap[i][j], cap[i][k] + cap[k][j])`', correct: false, why: 'Longest paths: wrong algebra, and cycles make it unbounded.' },
        { text: 'It cannot be done with Floyd–Warshall', correct: false, why: '(max, min) satisfies the needed algebraic laws.' },
      ] },
    ],
    conceptual: [
      { id: 'con-proof', question: 'State the Floyd–Warshall invariant and prove it. Where does the proof use "no negative cycles"?',
        modelAnswer: [
          { t: 'p', text: 'After stage $k$, $d[i][j]$ is the weight of a shortest path from $i$ to $j$ with intermediates in ${0, …, k}$. Base: direct edges. Step: a shortest such path can be taken simple (no negative cycles, so removing a cycle never hurts); either it avoids $k$, so its weight is the previous $d[i][j]$, or it contains $k$ exactly once and splits into two paths with intermediates in ${0, …, k − 1}$, so its weight is at least $d[i][k] + d[k][j]$; both options are realizable (a concatenation with repeated vertices contains a simple path no heavier). Simplicity, and hence "no negative cycles", is used to say $k$ appears once and to drop cycles in the concatenation. In-place updates are safe because row and column $k$ need $d[k][k] < 0$ to change.' },
        ],
        rubric: ['Invariant on intermediate sets', 'Case split: avoid k / pass through k once', 'Where simplicity (no negative cycles) is used', 'In-place argument'] },
      { id: 'con-order', question: 'Why must $k$ be the outermost loop? Give a counterexample for $k$ innermost.',
        modelAnswer: [
          { t: 'p', text: 'The DP layers are indexed by $k$; layer $k + 1$ needs all of layer $k$. With $k$ inside, each pair is decided once, before many pairs it depends on. Example: 0 → 1 (3), 1 → 3 (5), 3 → 2 (9). Pair (0, 2) is decided when $d[0][3]$ and $d[1][2]$ are still $∞$, so it stays $∞$ instead of 17. Random 6-vertex graphs: 407 of 1000 wrong.' },
        ],
        rubric: ['Stage = k', 'Each pair visited once in the wrong order', 'Concrete counterexample', 'Silent failure'] },
      { id: 'con-choose', question: 'When would you choose Floyd–Warshall over $V$ runs of Dijkstra, and over Johnson? Use asymptotics and the measurements.',
        modelAnswer: [
          { t: 'p', text: 'Floyd–Warshall: $Θ(V³)$, handles negative edges, detects negative cycles, trivial to write, matrix input; good for dense graphs and $V$ up to a few hundred (in Python), and for closure-style variants (reachability, widest path). $V ×$ Dijkstra: $O(V (V + E) log V)$, non-negative weights only, much faster on sparse graphs (measured 1.07 s vs 32.2 s at $V = 800$, $E ≈ 3,200$); in CPython even competitive on dense graphs (2.07 vs 2.94 s at $V = 400$) because `heapq` is C. Johnson: sparse graphs with negative edges, one Bellman–Ford plus $V$ Dijkstras. Interviews with $V ≤ 100$–$400$ and all pairs: Floyd.' },
        ],
        rubric: ['Complexities of the three', 'Weight-sign requirements', 'Sparse vs dense', 'Language/constant-factor caveat'] },
    ],
    codingExercises: [
      { id: 'ex-widest', prompt: [{ t: 'p', text: 'Write `widest_paths(V, edges)`: `edges` are directed `(u, v, capacity)`. Return the matrix `cap` where `cap[i][j]` is the largest bottleneck (minimum capacity along the path) over all paths from $i$ to $j$; `cap[i][i] = inf`, unreachable = 0.' }],
        starterCode: `def widest_paths(V, edges):
    # your code here
    pass`,
        solution: `def widest_paths(V, edges):
    INF = float('inf')
    cap = [[0] * V for _ in range(V)]
    for i in range(V):
        cap[i][i] = INF
    for u, v, c in edges:
        cap[u][v] = max(cap[u][v], c)
    for k in range(V):
        for i in range(V):
            for j in range(V):
                through = min(cap[i][k], cap[k][j])
                if through > cap[i][j]:
                    cap[i][j] = through
    return cap`,
        tests: [
          { input: 'widest_paths(3, [(0, 1, 5), (1, 2, 3), (0, 2, 2)])', expected: '[[inf, 5, 3], [0, inf, 3], [0, 0, inf]]' },
          { input: 'widest_paths(2, [])', expected: '[[inf, 0], [0, inf]]' },
          { input: 'widest_paths(4, [(0, 1, 10), (1, 3, 1), (0, 2, 4), (2, 3, 4)])[0][3]', expected: '4' },
        ] },
      { id: 'ex-neg-inf', prompt: [{ t: 'p', text: 'Write `shortest_or_minus_inf(V, edges)`: all-pairs distances, with `-inf` for pairs whose distance is unbounded below because of a negative cycle and `inf` for unreachable pairs.' }],
        starterCode: `def shortest_or_minus_inf(V, edges):
    # your code here
    pass`,
        solution: `def shortest_or_minus_inf(V, edges):
    INF = float('inf')
    d = [[INF] * V for _ in range(V)]
    for i in range(V):
        d[i][i] = 0
    for u, v, w in edges:
        d[u][v] = min(d[u][v], w)
    for k in range(V):
        for i in range(V):
            for j in range(V):
                if d[i][k] + d[k][j] < d[i][j]:
                    d[i][j] = d[i][k] + d[k][j]
    bad = [k for k in range(V) if d[k][k] < 0]
    for i in range(V):
        for j in range(V):
            for k in bad:
                if d[i][k] < INF and d[k][j] < INF:
                    d[i][j] = -INF
                    break
    return d`,
        tests: [
          { input: 'shortest_or_minus_inf(3, [(0, 1, 2), (1, 2, -1)])', expected: '[[0, 2, 1], [inf, 0, -1], [inf, inf, 0]]' },
          { input: 'shortest_or_minus_inf(3, [(0, 1, 1), (1, 1, -1), (2, 0, 3)])', expected: '[[0, -inf, inf], [inf, -inf, inf], [3, -inf, 0]]' },
          { input: 'shortest_or_minus_inf(1, [(0, 0, -2)])', expected: '[[-inf]]' },
        ] },
      { id: 'ex-convert', prompt: [{ t: 'p', text: 'Write `minimum_cost(source, target, original, changed, cost)`: strings of equal length over a–z; you may change character `original[i]` into `changed[i]` at cost `cost[i]` (any number of times, chaining allowed). Return the minimum total cost to turn `source` into `target`, or −1.' }],
        starterCode: `def minimum_cost(source, target, original, changed, cost):
    # your code here
    pass`,
        solution: `def minimum_cost(source, target, original, changed, cost):
    INF = float('inf')
    d = [[INF] * 26 for _ in range(26)]
    for i in range(26):
        d[i][i] = 0
    for a, b, c in zip(original, changed, cost):
        x, y = ord(a) - 97, ord(b) - 97
        d[x][y] = min(d[x][y], c)
    for k in range(26):
        for i in range(26):
            for j in range(26):
                if d[i][k] + d[k][j] < d[i][j]:
                    d[i][j] = d[i][k] + d[k][j]
    total = 0
    for s, t in zip(source, target):
        step = d[ord(s) - 97][ord(t) - 97]
        if step == INF:
            return -1
        total += step
    return total`,
        tests: [
          { input: 'minimum_cost("abcd", "acbe", ["a", "b", "c", "c", "e", "d"], ["b", "c", "b", "e", "b", "e"], [2, 5, 5, 1, 2, 20])', expected: '28' },
          { input: 'minimum_cost("aaaa", "bbbb", ["a", "c"], ["c", "b"], [1, 2])', expected: '12' },
          { input: 'minimum_cost("abcd", "abce", ["a"], ["e"], [10000])', expected: '-1' },
        ] },
    ],
    masteryChallenge: {
      id: 'floyd-warshall/remove-vertices', title: 'Shrinking graph: sums of all-pairs distances', level: 'hard', patterns: ['shortest-path', 'dp-2d'],
      statement: [
        { t: 'p', text: 'A complete directed graph on $V$ vertices is given as a matrix `w` (`w[i][j]` ≥ 1 for $i ≠ j$, `w[i][i] = 0`). Vertices are deleted one by one in the order `order` (a permutation of $0 … V − 1$). **Before** each deletion, report the sum of shortest-path distances over all ordered pairs of vertices still present, where paths may use only vertices still present. Return the list of $V$ sums.' },
        { t: 'p', text: 'Running Floyd–Warshall from scratch at every step costs $O(V⁴)$. Get $O(V³)$, and prove it using the Floyd invariant.' },
      ],
      examples: [
        { input: 'w = [[0, 3, 1], [2, 0, 5], [4, 1, 0]], order = [0, 1, 2]', output: '[12, 6, 0]', explanation: 'All three present: distances 0→1 2 (via 2), 0→2 1, 1→0 2, 1→2 3 (via 0), 2→0 3 (via 1), 2→1 1: sum 12. Without 0: 1→2 5, 2→1 1: 6.' },
      ],
      constraints: ['$1 ≤ V ≤ 300$', '$1 ≤$ `w[i][j]` $≤ 10⁵$ for $i ≠ j$'],
      hints: [
        'Deleting is hard; adding is what Floyd–Warshall does. Read `order` backwards.',
        'Floyd processes intermediate vertices in **any** fixed order. Use the reverse deletion order as the order of $k$.',
        'After adding vertex $k$ as an intermediate, the distances among the added vertices are exact for the graph induced on them. Sum only those pairs.',
      ],
      bruteForce: {
        idea: 'For each step, run Floyd–Warshall on the vertices still present.',
        code: `def shrinking_sums(w, order):
    V = len(w)
    out = []
    for step in range(V):
        alive = order[step:]
        d = [row[:] for row in w]
        for k in alive:
            for i in alive:
                for j in alive:
                    if d[i][k] + d[k][j] < d[i][j]:
                        d[i][j] = d[i][k] + d[k][j]
        out.append(sum(d[i][j] for i in alive for j in alive))
    return out`,
        time: '$O(V⁴)$', space: '$O(V²)$',
      },
      optimized: {
        idea: 'Floyd–Warshall with $k$ in reverse deletion order; after each stage, sum the pairs among vertices added so far.',
        code: `def shrinking_sums(w, order):
    V = len(w)
    d = [row[:] for row in w]
    added = []
    sums = []
    for k in reversed(order):
        added.append(k)
        dk = d[k]
        for i in range(V):                      # all pairs, not only added ones
            dik = d[i][k]
            di = d[i]
            for j in range(V):
                if dik + dk[j] < di[j]:
                    di[j] = dik + dk[j]
        sums.append(sum(d[i][j] for i in added for j in added))
    return sums[::-1]`,
        time: '$O(V³)$', space: '$O(V²)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Any order of $k$ works.** The Floyd proof never used that the intermediate vertices are $0, 1, 2, …$: for any sequence $k₁, k₂, …$, after stage $t$ the matrix holds, for **every** pair $(i, j)$, the shortest path whose intermediates lie in ${k₁, …, k_t}$ (same split argument; positive weights, so no negative cycles; row and column $k_t$ are fixed during stage $t$). Updating all pairs, not only added ones, is what keeps this invariant for pairs whose endpoints are added later.' },
        { t: 'p', text: '**Reading the answer.** Let $S_t = {k₁, …, k_t}$ be the last $t$ vertices of the deletion order: exactly the vertices present when $V − t$ deletions remain. For $i, j ∈ S_t$, a path inside the induced subgraph on $S_t$ is a path whose intermediates lie in $S_t$, and conversely. So $d[i][j]$ after stage $t$ is the distance in the graph that exists before the deletion of $k_t$, and summing over $i, j ∈ S_t$ gives the required value. Reversing the list of sums restores the deletion order. Total: $V$ stages of $V²$ updates, plus $O(t²)$ to sum each stage, so $O(V³)$.' },
      ],
      tests: [
        { input: 'shrinking_sums([[0, 3, 1], [2, 0, 5], [4, 1, 0]], [0, 1, 2])', expected: '[12, 6, 0]' },
        { input: 'shrinking_sums([[0]], [0])', expected: '[0]' },
        { input: 'shrinking_sums([[0, 5], [4, 0]], [1, 0])', expected: '[9, 0]' },
        { input: 'shrinking_sums([[0, 1, 9, 9], [9, 0, 1, 9], [9, 9, 0, 1], [1, 9, 9, 0]], [3, 0, 1, 2])', expected: '[24, 31, 10, 0]' },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      '**State:** $Dₖ(i, j)$ = shortest path with intermediates in ${0, …, k − 1}$. **Transition:** $Dₖ₊₁(i, j) = min(Dₖ(i, j), Dₖ(i, k) + Dₖ(k, j))$. Proof: a shortest simple path avoids $k$ or splits at it once.',
      '**k outermost.** $k$ innermost decides each pair once, too early: 0 → 1 → 3 → 2 gives ∞ instead of 17; 407 of 1000 random 6-vertex graphs wrong.',
      '**In place is safe:** row and column $k$ cannot change in stage $k$ unless $d[k][k] < 0$. Hoist `d[k]` and `d[i][k]`.',
      '**Cost:** $Θ(V³)$ time, $Θ(V²)$ memory, no best case. Measured 0.045 / 0.32 / 2.97 s for $V$ = 100 / 200 / 400.',
      '**Negative cycles:** exist iff some $d[i][i] < 0$ (the highest cycle vertex gets it). Pair $(i, j)$ is $−∞$ iff $d[i][k], d[k][j] < ∞$ for some $k$ with $d[k][k] < 0$.',
      '**Paths:** `nxt[i][j] = j` for edges; on improvement `nxt[i][j] = nxt[i][k]`; follow first steps.',
      '**Variants:** closure (or/and; bitsets 0.029 s vs 0.77 s at $V = 400$), widest path (max/min), ratios (×), minimum cycle (diagonal starts at $∞$), any order of $k$ (reverse deletions).',
      '**Choose:** sparse non-negative → $V ×$ Dijkstra (1.07 s vs 32.2 s at $V = 800$); sparse with negative edges → Johnson; dense or small $V$, matrix input, negative edges → Floyd. Measure in your language.',
    ],
    complexity: [
      { operation: 'Floyd–Warshall', worst: '$Θ(V³)$', space: '$Θ(V²)$', why: '$V$ stages × $V²$ pairs.' },
      { operation: 'transitive closure (bitsets)', worst: '$Θ(V³ / w)$', space: '$Θ(V² / w)$', why: 'One big-int or per (i, k).' },
      { operation: '$V ×$ Dijkstra / Johnson', worst: '$O(V (V + E) log V)$', space: '$Θ(V²)$', why: 'Sparse graphs; Johnson adds one Bellman–Ford.' },
    ],
    templates: [
      { id: 'tpl-fw', title: 'Floyd–Warshall', code: `def floyd(V, edges):
    INF = float('inf')
    d = [[INF] * V for _ in range(V)]
    for i in range(V):
        d[i][i] = 0
    for u, v, w in edges:
        d[u][v] = min(d[u][v], w)
    for k in range(V):                       # stage outermost
        for i in range(V):
            for j in range(V):
                if d[i][k] + d[k][j] < d[i][j]:
                    d[i][j] = d[i][k] + d[k][j]
    return d                                 # negative cycle iff some d[i][i] < 0

print(floyd(3, [(0, 1, 4), (1, 2, -1), (0, 2, 5)]))
# [[0, 4, 3], [inf, 0, -1], [inf, inf, 0]]` },
      { id: 'tpl-closure', title: 'Transitive closure with bitsets', code: `def closure(V, edges):
    row = [1 << i for i in range(V)]
    for u, v in edges:
        row[u] |= 1 << v
    for k in range(V):
        for i in range(V):
            if row[i] >> k & 1:
                row[i] |= row[k]
    return row

print([bin(r) for r in closure(3, [(0, 1), (1, 2)])])
# ['0b111', '0b110', '0b100']` },
    ],
  },

  flashcards: [
    { id: 'fc-state', front: 'Floyd–Warshall state?', back: 'D_k(i, j): shortest i → j path with intermediates in {0, …, k − 1}.' },
    { id: 'fc-trans', front: 'Floyd–Warshall update?', back: 'd[i][j] = min(d[i][j], d[i][k] + d[k][j]), k outermost.' },
    { id: 'fc-order', front: 'Counterexample for k innermost?', back: '0 → 1 (3), 1 → 3 (5), 3 → 2 (9): d[0][2] stays ∞ instead of 17.' },
    { id: 'fc-inplace', front: 'Why is one matrix enough?', back: 'Row and column k are unchanged during stage k (they would need d[k][k] < 0).' },
    { id: 'fc-cost', front: 'Floyd–Warshall cost?', back: 'Θ(V³) time, Θ(V²) memory, independent of E; ×8 per doubling of V.' },
    { id: 'fc-neg', front: 'Negative-cycle test?', back: 'Some d[i][i] < 0 after the run.' },
    { id: 'fc-minf', front: 'When is d(i, j) = −∞?', back: 'Some k with d[i][k] < ∞, d[k][k] < 0, d[k][j] < ∞.' },
    { id: 'fc-next', front: 'Path reconstruction update?', back: 'nxt[i][j] = nxt[i][k] when the route through k wins; start nxt[i][j] = j for edges.' },
    { id: 'fc-closure', front: 'Warshall with bitsets?', back: 'if row[i] has bit k: row[i] |= row[k]. V³/w word operations.' },
    { id: 'fc-choose', front: 'Sparse graph, non-negative weights, all pairs?', back: 'Dijkstra from every vertex (1.07 s vs 32.2 s for Floyd at V = 800 sparse).' },
    { id: 'fc-cycle', front: 'Minimum-weight directed cycle with Floyd?', back: 'Start the diagonal at ∞; the answer is min d[i][i].' },
  ],
};
