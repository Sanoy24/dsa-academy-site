// Chapter · Computational Geometry Basics [Advanced]. Data only (schema v1).
// Builds on math-foundations (exact integer arithmetic) and sorting-fundamentals (sort by a key).
// Contents: points and vectors; the cross product derived from the dot product; orientation; segment
// intersection with a completeness proof; polygon area (trapezoid proof) and point location; the convex
// hull by monotone chain with a correctness proof; rotating calipers; integer versus float arithmetic.
// Convention: points are (x, y) tuples, y axis upwards, so "left turn" = counterclockwise.
// Static diagrams only: points are plotted on grid diagrams (at most 8 columns).

// Plot labelled points on a grid: x = 0 … w − 1 from left to right, y = 0 … h − 1 from bottom to top.
const PLOT = (pts, w, h, lit = []) => ({
  kind: 'grid',
  cells: Array.from({ length: h }, (_, r) => Array.from({ length: w }, (_, x) => {
    const y = h - 1 - r;
    const hit = Object.entries(pts).find(([, p]) => p[0] === x && p[1] === y);
    return hit ? hit[0] : '·';
  })),
  ...(lit.length ? { highlight: lit.map((n) => [h - 1 - pts[n][1], pts[n][0]]) } : {}),
});
const S = (values) => ({ kind: 'stack', values });
const H = { A: [0, 1], B: [1, 3], C: [2, 0], D: [3, 2], E: [4, 4], F: [5, 1] };

export default {
  schemaVersion: 1,
  id: 'geometry',

  // A — objectives
  objectives: [
    'Derive the **cross product** of two plane vectors and read its sign as left turn, right turn or straight.',
    'Decide whether two segments intersect, including touching and collinear cases, and **prove** that no case is missed.',
    'Compute the area of a simple polygon with the shoelace formula and locate a point relative to it.',
    'Build a **convex hull** with the monotone chain algorithm in $O(n log n)$ and prove it correct.',
    'Use the hull to find the farthest pair and the largest triangle.',
    'Keep geometry **exact** with integers or fractions, and show with a real example how floating point gives the wrong turn direction.',
  ],

  // B — prerequisites
  prerequisiteNotes: {
    'math-foundations': 'You need exact integer arithmetic, absolute value, and the difference between an integer and its floating-point approximation.',
    'sorting-fundamentals': 'You need sorting by a key, lexicographic order of tuples (first by $x$, then by $y$) and the $Ω(n log n)$ lower bound for comparison sorting.',
  },

  // C — intro
  intro: [
    { t: 'p', text: 'A delivery robot stands at a corner and drives from $(0, 0)$ to $(4, 1)$. Its next waypoint is $(5, 4)$. Must it steer left or right? A map service asks whether a planned road crosses a river. A game asks whether a click landed inside an irregular button. A logistics tool wants the shortest fence around a set of warehouses.' },
    { t: 'p', text: 'All four questions look as if they need angles, slopes and square roots. They do not. One small expression, two multiplications and one subtraction, answers "left, right or straight", and nearly everything in this chapter is built from it. With integer coordinates it is **exact**, which matters more than it sounds: in geometry a rounding error does not make an answer slightly wrong, it flips it.' },
    { t: 'predict', prompt: 'You walk east from $(0, 0)$ to $(4, 1)$ (slightly north of east) and then head to $(5, 4)$. Do you turn left or right?', accept: ['left', 'turn left', 'to the left'], placeholder: 'left or right', explain: '**Left.** The first leg climbs 1 in 4, the second 3 in 1: the direction rotates counterclockwise. The next section turns this picture into one formula, $4 · 4 − 1 · 5 = 11 > 0$.' },
  ],

  // D — deep dive
  deep: [
    {
      id: 'vectors', title: 'Points, vectors and the dot product', label: 'essential',
      blocks: [
        { t: 'p', text: 'A **point** $(x, y)$ is a position. A **vector** is a displacement: "3 right, 2 up". The vector from point $p$ to point $q$ is $q − p = (q.x − p.x, q.y − p.y)$. Its length is $|v| = √(x² + y²)$ (Pythagoras).' },
        { t: 'p', text: 'The **dot product** of $u = (a, b)$ and $v = (c, d)$ is $u · v = ac + bd$. Three facts follow directly from the definition:' },
        { t: 'list', items: [
          '$u · u = a² + b² = |u|²$.',
          'It distributes: $(s u + t w) · v = s (u · v) + t (w · v)$.',
          '$u · v = 0$ exactly when the vectors are perpendicular: by Pythagoras they are perpendicular when $|u − v|² = |u|² + |v|²$, and expanding the left side gives $|u|² + |v|² − 2 (u · v)$.',
        ] },
        { t: 'p', text: 'To **compare** distances you never need the square root: $|u| < |v|$ exactly when $u · u < v · v$. With integer coordinates the squared length is an exact integer.' },
      ],
    },
    {
      id: 'cross', title: 'The cross product, from scratch', label: 'essential',
      blocks: [
        { t: 'p', text: 'Question: given $u = (a, b)$ and $v = (c, d)$, is $v$ to the **left** (counterclockwise) or to the **right** of $u$, and by how much?' },
        { t: 'p', text: 'Turn $u$ by 90° counterclockwise. East $(1, 0)$ becomes north $(0, 1)$, north becomes west $(−1, 0)$, so in general $(a, b)$ becomes $u⊥ = (−b, a)$. Check: $u · u⊥ = −ab + ba = 0$, so it is perpendicular, and it has the same length as $u$.' },
        { t: 'p', text: 'Now split $v$ into a part along $u$ and a part perpendicular to it. Both parts are measured in units of length, so divide $u$ and $u⊥$ by $|u|$:' },
        { t: 'formula', text: 'v = s · u/|u| + h · u⊥/|u|', caption: 's = how far v reaches along u; h = its height above the line of u, positive on the left.' },
        { t: 'p', text: 'Take the dot product of both sides with $u⊥$. The first term vanishes because $u · u⊥ = 0$, and $u⊥ · u⊥ = |u|²$. So $v · u⊥ = h · |u|$. The right side is **base times height**, the signed area of the parallelogram spanned by $u$ and $v$. The left side is $c · (−b) + d · a$:' },
        { t: 'formula', text: 'cross(u, v) = a·d − b·c = |u| · h', caption: 'Signed area of the parallelogram. The triangle with sides u and v has half of it.' },
        { t: 'p', text: 'Since $|u| > 0$, the sign of $cross(u, v)$ is the sign of the height $h$:' },
        { t: 'table', head: ['$cross(u, v)$', 'Meaning', 'Example with $u = (4, 1)$'], rows: [
          ['$> 0$', '$v$ is left of $u$ (counterclockwise, less than 180°)', '$v = (1, 3)$: $12 − 1 = 11$'],
          ['$< 0$', '$v$ is right of $u$ (clockwise)', '$v = (3, −1)$: $−4 − 3 = −7$'],
          ['$= 0$', 'parallel: same or opposite direction', '$v = (−8, −2)$: $−8 + 8 = 0$'],
        ] },
        { t: 'p', text: 'Two consequences of the formula: $cross(v, u) = −cross(u, v)$ (swapping swaps left and right), and it is **linear** in each argument, $cross(u, s v + t w) = s · cross(u, v) + t · cross(u, w)$.' },
        { t: 'p', text: '**Cross and dot together** describe the whole angle from $u$ to $v$: the dot product is positive for less than 90° either way, the cross product tells the side. So $cross = 0$ with $dot < 0$ means "straight back".' },
      ],
    },
    {
      id: 'orient', title: 'Orientation: the one primitive', label: 'essential',
      blocks: [
        { t: 'p', text: 'For three points, `orient(o, a, b)` is the cross product of $a − o$ and $b − o$. It answers: walking from $o$ to $a$, is $b$ on the left (positive), on the right (negative) or on the line (zero)? It is also twice the signed area of the triangle $oab$.' },
        { t: 'figure', diagram: PLOT({ O: [0, 0], A: [4, 1], B: [5, 4], C: [3, 0] }, 6, 5, ['O', 'A']), caption: 'Line from O to A. B is on the left: orient(O, A, B) = 4·4 − 1·5 = 11. C is on the right: 4·0 − 1·3 = −3.' },
        { t: 'p', text: 'This replaces slopes. A slope $Δy/Δx$ needs a special case for vertical lines, a division (rounding), and still does not say which **side** a point is on. `orient` has none of these problems: three points are collinear exactly when it is 0.' },
        { t: 'p', text: '**Sorting by angle** also needs no trigonometry. Around a centre, first compare the half-plane (angles in $[0°, 180°)$ before $[180°, 360°)$), then within a half-plane $a$ comes before $b$ when $cross(a, b) > 0$. The half-plane test is necessary: over the full circle "is left of" is not transitive ($0°$, $120°$, $240°$ are each left of the previous one).' },
      ],
    },
    {
      id: 'segments', title: 'Segment intersection', label: 'essential',
      blocks: [
        { t: 'p', text: 'Do the closed segments $ab$ and $cd$ share at least one point? Compute four orientations: $d₁ = orient(a, b, c)$, $d₂ = orient(a, b, d)$, $d₃ = orient(c, d, a)$, $d₄ = orient(c, d, b)$. A **proper crossing** (an inner point of both) is $d₁ · d₂ < 0$ and $d₃ · d₄ < 0$: each segment has its ends strictly on both sides of the other\'s line. Every other way of meeting involves an endpoint that lies **on** the other segment.' },
        { t: 'p', text: 'For a point $p$ already known to be on the line $ab$, "on the segment" means that it is inside the bounding box of $a$ and $b$. Listing 2 does exactly these two things.' },
        { t: 'callout', tone: 'proof', title: 'Theorem: the two tests together are exactly right', blocks: [
          { t: 'p', text: '**A yes answer is correct.** An endpoint on the other segment is a common point. For the proper case: $c$ and $d$ are on opposite sides of line $ab$, so segment $cd$ meets that line; $a$ and $b$ are on opposite sides of line $cd$, so segment $ab$ meets that line. The two lines are not parallel (otherwise $d₁ = d₂$), so they meet in one point only, and both meetings are that point.' },
          { t: 'p', text: '**No intersection is missed.** Let $X$ be a common point and suppose no endpoint lies on the other segment. Then $d₁ ≠ 0$: if $c$ were on line $ab$ and $d$ too, the segments would be two overlapping intervals on one line, and two overlapping intervals always contain an endpoint of one of them; if $d$ were not on the line, $cd$ would meet line $ab$ only at $c$, so $X = c$ would be an endpoint on $ab$. Likewise $d₂, d₃, d₄$ are not 0. Now $orient(a, b, p)$ is linear in $p$, so at $X = c + t(d − c)$, $0 < t < 1$, it equals $(1 − t) d₁ + t d₂ = 0$. That forces $d₁$ and $d₂$ to have opposite signs. The same holds for $d₃$, $d₄$. ∎' },
        ] },
        { t: 'callout', tone: 'counterexample', title: 'Two tempting shortcuts', blocks: [
          { t: 'p', text: '**Only one pair of signs.** $d₁ · d₂ < 0$ tests whether the **line** $ab$ separates $c$ and $d$. For $a = (0, 0)$, $b = (1, 0)$, $c = (5, −1)$, $d = (5, 1)$ it says yes, although the segments are 4 apart.' },
          { t: 'p', text: '**Using ≤ instead of <.** "$d₁ · d₂ ≤ 0$ and $d₃ · d₄ ≤ 0$" handles touching in one stroke, until all four values are 0: it then reports that $(0, 0)$–$(1, 0)$ and $(2, 0)$–$(3, 0)$ intersect. Collinear segments need the on-segment test.' },
        ] },
        { t: 'p', text: 'The function also handles segments of length zero (a point) without extra code: all orientations involving that line are 0, and the box test reduces to equality or to "the point is on the other segment".' },
      ],
    },
    {
      id: 'area', title: 'Polygon area: the shoelace formula', label: 'essential',
      blocks: [
        { t: 'p', text: 'A polygon is given by its vertices $p₀, …, p(n−1)$ in order around the boundary. It is **simple** if the boundary does not touch or cross itself. Its **signed area** is' },
        { t: 'formula', text: 'area = ½ · Σ (xᵢ · yᵢ₊₁ − xᵢ₊₁ · yᵢ)', caption: 'Indices wrap around: after the last vertex comes the first. Positive for counterclockwise order.' },
        { t: 'callout', tone: 'proof', title: 'Why it holds for every simple polygon', blocks: [
          { t: 'p', text: 'Take a counterclockwise polygon, so the inside is always on the left when walking the boundary. Cut it with a vertical line at some $x$ that misses all vertices. The line crosses edges at heights $y₁ < y₂ < … < y₂ₘ$, and the inside of the line is $[y₁, y₂]$, $[y₃, y₄]$, …. The bottom edge of each interval is walked to the right (inside on its left = above), the top edge to the left. So the inside length $(y₂ − y₁) + (y₄ − y₃) + …$ equals the sum of the crossing heights, counted **plus** for leftward edges and **minus** for rightward edges.' },
          { t: 'p', text: 'The area is this length summed (integrated) over all $x$. Edge by edge, that is the area of the trapezoid under the edge, with a minus sign if walked rightwards: $−(x₂ − x₁)(y₁ + y₂)/2$. Expanded:' },
          { t: 'formula', text: '−(x₂ − x₁)(y₁ + y₂) = (x₁y₂ − x₂y₁) + (x₁y₁ − x₂y₂)' },
          { t: 'p', text: 'Summed around the closed polygon, the second bracket cancels: each vertex appears once with plus and once with minus. What remains is the shoelace sum. ∎ (A clockwise polygon gives the same with the sign reversed.)' },
        ] },
        { t: 'p', text: 'Each term is $cross(pᵢ, pᵢ₊₁)$. With integer vertices **twice** the area is an integer, so return that and halve only when printing. The sign tells the orientation of the whole polygon.' },
        { t: 'callout', tone: 'warning', title: 'Simple polygons only', blocks: [
          { t: 'p', text: 'The bow tie $(0, 0), (2, 2), (2, 0), (0, 2)$ crosses itself. The formula gives 0, although the two triangles cover area 2: they are walked in opposite directions and cancel. A shuffled vertex list usually produces such a polygon.' },
        ] },
      ],
    },
    {
      id: 'locate', title: 'Is a point inside?', label: 'advanced',
      blocks: [
        { t: 'p', text: '**Ray casting.** Shoot a ray from $p$ to the right and count how often it crosses the boundary. Far away you are outside, and every crossing switches between inside and outside, so an **odd** count means inside. Cost $O(n)$, for any simple polygon.' },
        { t: 'p', text: 'The difficulty is a ray through a vertex, which belongs to two edges. The **half-open rule** solves it: an edge counts only if one end is strictly above $p$ and the other is not. At a vertex where the boundary passes through the ray\'s height, exactly one of the two edges counts. Where it only touches and returns, both or neither count, so the parity is unchanged. Horizontal edges never count. Points on the boundary are reported separately, before counting.' },
        { t: 'p', text: 'Whether the crossing is to the right of $p$ needs no division: for an upward edge it means $p$ is on its left, for a downward edge on its right. See listing 3.' },
        { t: 'p', text: 'For a **convex** polygon and many query points, binary search on the triangles around one vertex answers each query in $O(log n)$ (medium problem). **Pick\'s theorem**, stated without proof: for a simple polygon with integer vertices, $area = I + B/2 − 1$, where $I$ counts integer points strictly inside and $B$ those on the boundary.' },
      ],
    },
    {
      id: 'hull', title: 'Convex hull: monotone chain', label: 'essential',
      blocks: [
        { t: 'p', text: 'A set is **convex** if it contains the whole segment between any two of its points. The **convex hull** of a set of points is the smallest convex set containing them: a rubber band stretched around nails. Its boundary is a convex polygon whose corners are input points, and the task is to list them in order.' },
        { t: 'p', text: 'Sort the points by $x$, then by $y$. The first and last are certainly corners, and they split the boundary into a **lower chain** and an **upper chain**. Build the lower chain from left to right with a stack: before adding $p$, pop the top while the last two stack points and $p$ do **not** make a strict left turn. The upper chain is the same loop from right to left.' },
        { t: 'figure', diagram: PLOT(H, 6, 5, ['A', 'C', 'F', 'E', 'B']), caption: 'Six points; the hull corners (highlighted) are A, C, F, E, B counterclockwise. D lies inside. The third worked example traces the stack.' },
        { t: 'callout', tone: 'proof', title: 'Theorem: the stack ends as the lower chain of the hull', blocks: [
          { t: 'p', text: '**Claim**, after processing each point $p$: the stack runs from the first point to $p$, turns strictly left at every inner vertex, and no processed point lies below it.' },
          { t: 'p', text: '**Left turns** hold because the loop pops until $p$ makes one. **No point below:** let $a$ be the vertex that stays under $p$, and $b₁, …, bₖ$ the popped ones above it, $bₖ$ on top. $b₁$ was popped with predecessor $a$: in sorted order $a, b₁, p$ is not a left turn, so $b₁$ is on or above segment $ap$. $b₂$ was popped with predecessor $b₁$, so it is on or above $b₁p$, which is itself on or above $ap$; and so on up to $bₖ$. Hence the whole old chain after $a$ is on or above the new edge $ap$. The points between $a$ and $p$ in sorted order were on or above that old chain, so they are on or above $ap$. Points up to $a$ are not affected.' },
          { t: 'p', text: '**Conclusion.** A chain that runs from the first to the last point and only turns left is convex, so the region on and above it is convex. It contains every input point, hence the hull. So the hull never goes below the chain. The chain\'s vertices are input points, so the chain is inside the hull. Therefore it **is** the hull\'s lower boundary. ∎' },
        ] },
        { t: 'p', text: 'Rotating the picture by 180° turns "upper chain, right to left" into "lower chain, left to right", so the same proof covers it.' },
        { t: 'p', text: '**Cost.** Sorting is $O(n log n)$. In each chain every point is pushed once and popped at most once, so the loops are $O(n)$ together. This is optimal for comparison-based methods: the hull of the points $(xᵢ, xᵢ²)$ on a parabola lists the $xᵢ$ in sorted order, so a faster hull would break the sorting bound. Measured in CPython on $10⁵$ random points (hull of 31 corners): 0.17 s, about a third of it spent removing duplicates and sorting.' },
        { t: 'callout', tone: 'note', title: 'Collinear points: decide what you want', blocks: [
          { t: 'p', text: 'Popping on `<= 0` removes points that lie in the middle of a hull edge: only corners remain. Popping on `< 0` keeps them, which is right for "list every point on the fence". The catch: if **all** points are on one line, both chains then contain every point, and concatenating them lists the inner ones twice. Put the result in a set.' },
        ] },
        { t: 'p', text: '**Alternatives.** Gift wrapping repeatedly takes the most clockwise next point: $O(n h)$ for $h$ corners, good when $h$ is tiny, $O(n²)$ when all points are on a circle. Graham scan sorts by angle around the lowest point and uses the same stack; sorting by coordinates avoids the angle comparisons and their ties.' },
      ],
    },
    {
      id: 'calipers', title: 'Working on the hull: rotating calipers', label: 'advanced',
      blocks: [
        { t: 'p', text: 'Once the points are a convex polygon, "farthest" questions become cheap. Fix an edge and walk around the hull: the distance to the edge\'s line **rises, then falls** (the chain bends one way only). And when you move to the next edge counterclockwise, the farthest vertex also moves only counterclockwise, because the direction "away from the edge" has rotated that way.' },
        { t: 'p', text: 'So a second pointer chases the first, never backwards, and all edges are served in $O(h)$ total. It is the [two pointers](#two-pointers) idea on a circle, and it finds the **diameter** (farthest pair), the width and the smallest enclosing rectangle. The interview problem below proves the diameter case.' },
      ],
    },
    {
      id: 'exact', title: 'Integers versus floating point', label: 'essential',
      blocks: [
        { t: 'p', text: 'A float stores about 16 significant digits. `orient` subtracts two nearly equal products exactly when the points are nearly collinear, which is when the few surviving digits are all rounding error. Three points that look collinear in decimal:' },
        { t: 'code', code: `from fractions import Fraction

def orient(o, a, b):
    return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])

p, q, r = (0.1, 0.2), (0.3, 0.4), (0.5, 0.6)
print(orient(p, q, r))                                     # -2.7755575615628914e-17
print(orient(q, r, p))                                     # -2.0816681711721685e-17
print(orient((1, 2), (3, 4), (5, 6)))                      # 0

u = 2.0 ** -53
p, q, r = (0.5 + 41 * u, 0.5 + 48 * u), (12.0, 12.0), (24.0, 24.0)
print(orient(p, q, r) < 0)                                 # True
exact = [tuple(map(Fraction, point)) for point in (p, q, r)]
print(orient(*exact) > 0)                                  # True

k = 10 ** 8
a, b = (k + 1, k), (k, k - 1)
print(orient((0, 0), a, b))                                # -1
print(float(a[0]) * float(b[1]) - float(a[1]) * float(b[0]))   # 0.0` },
        { t: 'p', text: 'Three separate failures. The decimals 0.1, 0.2, … are not stored exactly, so the first triple is reported as a turn, and the same three points give a **different** value when listed in another order. In the second case `p` is above the line, the floats say it is below: the sign is simply wrong. Of the 65,536 points `(0.5 + i*u, 0.5 + j*u)` with $i, j < 256$, floating point got the sign wrong for 11,972. In the third case the true value is −1 but the two products, near $10¹⁶$, round to the same float.' },
        { t: 'list', items: [
          '**Keep integers** as long as possible. Python integers never overflow or round. In Java, C++ or Go the products of 32-bit coordinates need 64-bit integers; in JavaScript use `BigInt` beyond $2⁵³$.',
          '**Decimal input** with a fixed number of places: multiply by $10ᵏ$ while parsing the text, or use `Fraction("0.1")`. Both are exact; `Fraction(0.1)` preserves the rounding error.',
          '**An epsilon** (`abs(x) < 1e-9`) is a patch, not a fix: the right tolerance depends on the size of the coordinates, and "nearly equal" is not transitive, which can break a sort or a hull loop. Use it only when the input is inexact measurement anyway.',
          '**Avoid** `sqrt`, `atan2` and division in decisions. Compare squared lengths, and compare fractions $a/b < c/d$ (with $b, d > 0$) as $a d < c b$.',
        ] },
      ],
    },
  ],

  // E — visuals
  visuals: [
    { diagram: PLOT({ O: [0, 0], U: [4, 1], V: [1, 3], W: [5, 4] }, 6, 5, ['O', 'W']), caption: 'The parallelogram O, U, W, V for u = (4, 1) and v = (1, 3) has area cross(u, v) = 4·3 − 1·1 = 11.' },
    { diagram: PLOT({ A: [0, 0], B: [4, 4], C: [0, 3], D: [3, 0] }, 5, 5), caption: 'A proper crossing: C and D are on different sides of line AB, and A and B on different sides of line CD.' },
    { diagram: PLOT({ A: [0, 1], B: [3, 1], C: [3, 3], D: [3, 1] }, 5, 4, ['B']), caption: 'A touching case: D is the same point as B (only one label fits). d₄ = orient(C, D, B) = 0 and B is on segment CD.' },
    { diagram: PLOT(H, 6, 5), caption: 'The point set of the hull trace, sorted by x: A, B, C, D, E, F.' },
  ],

  // F — code
  code: [
    {
      id: 'primitives', title: 'Vectors: dot, cross, orient',
      code: `def sub(p, q):
    """The vector from q to p."""
    return (p[0] - q[0], p[1] - q[1])

def dot(u, v):
    return u[0] * v[0] + u[1] * v[1]

def cross(u, v):
    """Signed area of the parallelogram spanned by u and v."""
    return u[0] * v[1] - u[1] * v[0]

def orient(o, a, b):
    """> 0: o -> a -> b turns left. < 0: right. 0: on one line."""
    return cross(sub(a, o), sub(b, o))

def dist2(p, q):
    d = sub(p, q)
    return dot(d, d)

print(cross((4, 1), (1, 3)), cross((1, 3), (4, 1)))   # 11 -11
print(orient((0, 0), (4, 1), (5, 4)))                 # 11
print(orient((0, 0), (4, 1), (3, 0)))                 # -3
print(dist2((1, 1), (4, 5)))                          # 25`,
      walkthrough: [
        { lines: [1, 3], text: 'Points are tuples. A difference of two points is a vector.' },
        { lines: [5, 10], text: 'The two products of the plane: dot measures "along", cross measures "across", with a sign.' },
        { lines: [12, 14], text: 'Move the origin to $o$, then take the cross product. Every later listing is built on this function.' },
        { lines: [16, 18], text: 'Squared distance: exact, and enough for every comparison of distances.' },
      ],
      tests: [
        { input: 'orient((0, 0), (1, 1), (2, 2))', expected: '0' },
        { input: 'orient((0, 0), (0, 1), (1, 1))', expected: '-1' },
        { input: 'dot((4, 1), (-1, 4))', expected: '0' },
      ],
    },
    {
      id: 'segments', title: 'Do two segments intersect?',
      code: `def orient(o, a, b):
    return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])

def on_segment(a, b, p):
    """For p already known to be on the line through a and b."""
    return (min(a[0], b[0]) <= p[0] <= max(a[0], b[0])
            and min(a[1], b[1]) <= p[1] <= max(a[1], b[1]))

def segments_intersect(a, b, c, d):
    d1, d2 = orient(a, b, c), orient(a, b, d)
    d3, d4 = orient(c, d, a), orient(c, d, b)
    if d1 * d2 < 0 and d3 * d4 < 0:            # proper crossing
        return True
    return ((d1 == 0 and on_segment(a, b, c)) or
            (d2 == 0 and on_segment(a, b, d)) or
            (d3 == 0 and on_segment(c, d, a)) or
            (d4 == 0 and on_segment(c, d, b)))

print(segments_intersect((0, 0), (4, 4), (0, 3), (3, 0)))   # True
print(segments_intersect((0, 1), (3, 1), (3, 3), (3, 1)))   # True
print(segments_intersect((0, 0), (1, 0), (2, 0), (3, 0)))   # False
print(segments_intersect((0, 0), (2, 0), (1, 0), (3, 0)))   # True`,
      walkthrough: [
        { lines: [4, 7], text: 'The bounding-box test is valid only for points on the line.' },
        { lines: [10, 13], text: 'Both segments must be split by the other\'s line. Strict inequalities.' },
        { lines: [14, 17], text: 'Every remaining way to meet puts some endpoint on the other segment, including all collinear overlaps.' },
      ],
      tests: [
        { input: 'segments_intersect((0, 0), (1, 0), (5, -1), (5, 1))', expected: 'False' },
        { input: 'segments_intersect((0, 0), (2, 2), (1, 1), (1, 1))', expected: 'True' },
        { input: 'segments_intersect((0, 0), (0, 0), (1, 1), (1, 1))', expected: 'False' },
        { input: 'segments_intersect((0, 0), (5, 0), (1, 0), (2, 0))', expected: 'True' },
      ],
    },
    {
      id: 'polygon', title: 'Polygon area and point location',
      code: `def orient(o, a, b):
    return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])

def twice_area(poly):
    """Signed: positive if the vertices run counterclockwise."""
    total = 0
    for i in range(len(poly)):
        (x1, y1), (x2, y2) = poly[i - 1], poly[i]
        total += x1 * y2 - x2 * y1
    return total

def locate(poly, p):
    """'inside', 'outside' or 'boundary' for a simple polygon."""
    inside = False
    for i in range(len(poly)):
        a, b = poly[i - 1], poly[i]
        side = orient(a, b, p)
        if (side == 0 and min(a[0], b[0]) <= p[0] <= max(a[0], b[0])
                and min(a[1], b[1]) <= p[1] <= max(a[1], b[1])):
            return 'boundary'
        if (a[1] > p[1]) != (b[1] > p[1]):         # half-open rule
            if (side > 0) == (b[1] > a[1]):        # crossing is right of p
                inside = not inside
    return 'inside' if inside else 'outside'

ell = [(0, 0), (4, 0), (4, 2), (2, 2), (2, 4), (0, 4)]
print(twice_area(ell), twice_area(ell[::-1]))       # 24 -24
print(locate(ell, (1, 3)), locate(ell, (3, 3)))     # inside outside
print(locate(ell, (1, 2)), locate(ell, (3, 2)))     # inside boundary`,
      walkthrough: [
        { lines: [4, 10], text: '`poly[i - 1]` with `i = 0` is the last vertex, so the edges close up without a modulo.' },
        { lines: [18, 20], text: 'On the line and inside the box: on the boundary. Stop at once.' },
        { lines: [21, 23], text: 'The edge counts if it spans the height of $p$ (one end above, one not) and the crossing is to the right.' },
        { lines: [29, 29], text: 'The ray from $(1, 2)$ runs along the edge from $(4, 2)$ to $(2, 2)$: that edge is ignored, and the neighbours give the right parity.' },
      ],
      tests: [
        { input: 'twice_area([(0, 0), (2, 2), (2, 0), (0, 2)])', expected: '0' },
        { input: 'locate([(0, 0), (4, 0), (2, 2)], (-1, 2))', expected: "'outside'" },
        { input: 'locate([(0, 0), (4, 0), (2, 2)], (0, 2))', expected: "'outside'" },
        { input: 'locate([(0, 0), (4, 0), (2, 2)], (2, 1))', expected: "'inside'" },
      ],
    },
    {
      id: 'hull', title: 'Convex hull by monotone chain',
      code: `def orient(o, a, b):
    return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])

def convex_hull(points):
    """Corners counterclockwise, starting at the smallest (x, y)."""
    pts = sorted(set(points))
    if len(pts) <= 2:
        return pts

    def chain(ordered):
        stack = []
        for p in ordered:
            while len(stack) >= 2 and orient(stack[-2], stack[-1], p) <= 0:
                stack.pop()
            stack.append(p)
        return stack

    lower = chain(pts)
    upper = chain(reversed(pts))
    return lower[:-1] + upper[:-1]      # each end appears in both chains

six = [(0, 1), (1, 3), (2, 0), (3, 2), (4, 4), (5, 1)]
print(convex_hull(six))          # [(0, 1), (2, 0), (5, 1), (4, 4), (1, 3)]
print(convex_hull([(2, 2), (0, 0), (1, 1), (3, 3)]))  # [(0, 0), (3, 3)]`,
      walkthrough: [
        { lines: [6, 8], text: 'Duplicates would create zero-length edges; remove them. One or two points are their own hull.' },
        { lines: [10, 16], text: 'The stack loop: pop while the turn at the top is not strictly left.' },
        { lines: [18, 20], text: 'The same loop in both directions. The last point of each chain is the first of the other, so drop it.' },
      ],
      tests: [
        { input: 'convex_hull([(0, 0), (2, 0), (1, 0), (1, 1), (2, 2), (0, 2)])', expected: '[(0, 0), (2, 0), (2, 2), (0, 2)]' },
        { input: 'convex_hull([(5, 5), (5, 5)])', expected: '[(5, 5)]' },
        { input: 'convex_hull([(0, 2), (0, 0), (0, 1)])', expected: '[(0, 0), (0, 2)]' },
      ],
    },
  ],

  // G — complexity
  complexity: {
    rows: [
      { operation: 'dot, cross, orient, segment intersection', worst: '$O(1)$', space: '$O(1)$', why: 'A fixed number of multiplications and comparisons (for coordinates of bounded size).' },
      { operation: 'shoelace area, ray casting', best: '$Θ(n)$ / $O(1)$', worst: '$Θ(n)$', space: '$O(1)$', why: 'One pass over the edges; ray casting may stop early on a boundary hit.' },
      { operation: 'point in convex polygon, binary search', worst: '$O(log n)$', space: '$O(1)$', why: 'The triangle containing the point is found by halving.' },
      { operation: 'monotone chain', best: '$Θ(n log n)$', worst: '$Θ(n log n)$', space: '$Θ(n)$', why: 'Sorting dominates (removing duplicates through a set also loses any order the input had); each chain pushes and pops each point at most once.' },
      { operation: 'gift wrapping', worst: '$O(n h)$', space: '$O(h)$', why: 'One scan of all points for each of the $h$ corners.' },
      { operation: 'diameter by rotating calipers', worst: '$O(n log n)$', space: '$O(n)$', why: 'Hull, then two pointers that each go around once.' },
      { operation: 'all pairs of segments', worst: '$Θ(n²)$', why: 'One $O(1)$ test per pair. A sweep line (not covered here) detects whether any two intersect in $O(n log n)$.' },
    ],
    notes: [
      { t: 'p', text: 'Python integers of unbounded size cost more than $O(1)$ to multiply when coordinates have hundreds of digits. For machine-sized coordinates the products are effectively constant time.' },
    ],
  },

  // H — worked examples
  workedExamples: [
    {
      title: 'Which way does the path turn, and how big is the triangle?', level: 'easy',
      problem: [{ t: 'p', text: 'A path goes from $A = (1, 1)$ to $B = (4, 2)$ to $C = (2, 5)$. Is the turn at $B$ left or right? What is the area of the triangle?' }],
      steps: [
        { text: 'Move the origin to $A$: $u = B − A = (3, 1)$, $v = C − A = (1, 4)$.', state: PLOT({ A: [1, 1], B: [4, 2], C: [2, 5] }, 5, 6) },
        { text: '$cross(u, v) = 3 · 4 − 1 · 1 = 11$. Positive: $C$ is left of the line $AB$, so the path turns **left** at $B$.' },
        { text: 'The triangle is half the parallelogram: area $= 11/2 = 5.5$.' },
        { text: 'Check with the shoelace sum over $(1,1), (4,2), (2,5)$: $(1·2 − 4·1) + (4·5 − 2·2) + (2·1 − 1·5) = −2 + 16 − 3 = 11$. ✓' },
      ],
      takeaway: 'One number gives both the side (its sign) and the area (half its size).',
    },
    {
      title: 'Three segment pairs', level: 'medium',
      problem: [{ t: 'p', text: 'With $a = (0, 0)$ and $b = (4, 0)$, decide for $cd$ = $(1, −1)(1, 1)$, then $(4, 0)(4, 2)$, then $(5, 0)(7, 0)$.' }],
      steps: [
        { text: 'First pair: $d₁ = orient(a, b, c) = 4 · (−1) = −4$, $d₂ = 4$. $d₃ = orient(c, d, a)$: $d − c = (0, 2)$, $a − c = (−1, 1)$, so $0·1 − 2·(−1) = 2$, and $d₄ = −6$. Both products are negative: a **proper crossing**.' },
        { text: 'Second pair: $c = b$. $d₁ = 0$, $d₂ = 8$, so the proper test fails. But $d₁ = 0$ and $c = (4, 0)$ is inside the box of $ab$: they **touch**.', state: PLOT({ a: [0, 0], c: [4, 0], d: [4, 2] }, 5, 3, ['c']) },
        { text: 'Third pair: all four orientations are 0 (one line). No endpoint of one is inside the box of the other: $x = 5$ and $7$ are outside $[0, 4]$, and 0 and 4 are outside $[5, 7]$. **No** intersection.', state: { kind: 'array', values: ['a', '·', '·', '·', 'b', 'c', '·', 'd'] } },
      ],
      takeaway: 'Signs decide the general case; the box test decides everything where a sign is zero.',
    },
    {
      title: 'Trace the monotone chain', level: 'hard',
      problem: [{ t: 'p', text: 'Find the hull of A(0, 1), B(1, 3), C(2, 0), D(3, 2), E(4, 4), F(5, 1), already in sorted order.' }],
      steps: [
        { text: 'Lower chain. Push A, B. For C: orient(A, B, C) = −5, a right turn, so pop B; push C.', state: S(['A', 'C']) },
        { text: 'D: orient(A, C, D) = 5, push. E: orient(C, D, E) = 0, the three are collinear, pop D; orient(A, C, E) = 10, push.', state: S(['A', 'C', 'E']) },
        { text: 'F: orient(C, E, F) = −10, pop E; orient(A, C, F) = 5, push. Lower chain: A, C, F.', state: S(['A', 'C', 'F']) },
        { text: 'Upper chain, from the right: push F, E, D (orient(F, E, D) = 5). C: orient(E, D, C) = 0, pop D; orient(F, E, C) = 10, push.', state: S(['F', 'E', 'C']) },
        { text: 'B: orient(E, C, B) = −10, pop C; push B. A: orient(E, B, A) = 5, push. Upper chain: F, E, B, A.', state: S(['F', 'E', 'B', 'A']) },
        { text: 'Join without the repeated ends: **A, C, F, E, B**, counterclockwise.', state: { kind: 'array', values: ['A', 'C', 'F', 'E', 'B'] } },
      ],
      takeaway: 'A popped point is never needed again: it lies on or above a segment between two other input points.',
    },
  ],

  // I — pitfalls
  pitfalls: [
    { kind: 'mistake', title: 'Comparing floating-point slopes', blocks: [
      { t: 'p', text: 'Slopes need a vertical-line special case, and different lines can round to the same float: for $k = 10⁹$, `k / (k + 1)` equals `(k - 1) / k`. Use `orient`, or a direction reduced by the gcd as a dictionary key.' },
    ] },
    { kind: 'mistake', title: 'Forgetting the collinear cases', blocks: [
      { t: 'p', text: 'Random tests rarely produce three collinear points, grid-based test data produces them constantly. Test touching ends, overlapping and disjoint collinear segments, and repeated points.' },
    ] },
    { kind: 'mistake', title: 'Shoelace without the closing edge or without order', blocks: [
      { t: 'p', text: 'The edge from the last vertex back to the first is part of the sum. And the vertices must be in boundary order: for an unordered point set compute the hull first.' },
    ] },
    { kind: 'misconception', title: '"All turns in the same direction means convex"', blocks: [
      { t: 'p', text: 'Only if the polygon is known to be simple. A five-pointed star drawn in one stroke turns left at every vertex, yet it crosses itself: the boundary winds around twice.' },
    ] },
    { kind: 'edge-case', title: 'Degenerate inputs', blocks: [
      { t: 'list', items: [
        'One point, two points, all points equal: the hull has fewer than three corners, and formulas that assume a polygon must not divide by its size.',
        'All points collinear: the area is 0 and the hull is a segment.',
        'Choose and state whether the boundary counts as inside and whether touching counts as intersecting.',
      ] },
    ] },
    { kind: 'interview-pitfall', title: 'Not asking about the coordinates', blocks: [
      { t: 'p', text: 'Ask: "Are the coordinates integers, and how large? Do collinear points on the hull count?" Then say: "I will use cross products, so everything stays in exact integer arithmetic." In fixed-width languages mention the product\'s size: coordinates up to $10⁹$ give values up to $8 · 10¹⁸$, just inside 64 bits.' },
    ] },
  ],

  // J — patterns
  patterns: [
    { pattern: 'sorting', note: 'Sort by coordinates or by angle first: hulls, sweeps and closest-pair methods all start there.' },
    { pattern: 'stack', note: 'The monotone chain is a monotonic stack whose "order" is the turn direction.' },
    { pattern: 'two-pointers', note: 'Rotating calipers: two indices moving one way around a convex polygon.' },
    { pattern: 'binary-search', note: 'A convex polygon is sorted by angle around any vertex, so point location is a binary search.' },
    { pattern: 'math', note: 'Cross products, gcd-reduced directions and exact rational comparison replace slopes and angles.' },
  ],

  // K — problems
  problems: [
    {
      id: 'geometry/count-turns', title: 'Count the turns of a route', level: 'beginner', patterns: ['math'],
      statement: [{ t: 'p', text: 'A route visits the integer points `path` in order. Return the pair (number of left turns, number of right turns). Going straight on or straight back is neither.' }],
      examples: [
        { input: 'path = [(0, 0), (2, 0), (2, 2), (4, 2), (6, 2)]', output: '(1, 1)', explanation: 'Left at (2, 0), right at (2, 2), straight at (4, 2).' },
      ],
      constraints: ['$1 ≤ len(path) ≤ 10⁵$', 'Consecutive points differ; coordinates are integers up to $10⁶$ in size.'],
      hints: [
        'A turn is decided by three consecutive points.',
        'No angle is needed, only a sign.',
        'The sign of `orient(a, b, c)` at each inner point.',
      ],
      bruteForce: {
        idea: 'Compute both headings with `atan2` and compare the angle difference, with a tolerance.',
        code: `from math import atan2, pi

def count_turns(path):
    left = right = 0
    for a, b, c in zip(path, path[1:], path[2:]):
        first = atan2(b[1] - a[1], b[0] - a[0])
        second = atan2(c[1] - b[1], c[0] - b[0])
        turn = (second - first) % (2 * pi)
        if 1e-14 < turn < pi - 1e-14:
            left += 1
        elif pi + 1e-14 < turn < 2 * pi - 1e-14:
            right += 1
    return (left, right)`,
        time: '$O(n)$', space: '$O(n)$ for the slices',
      },
      optimized: {
        idea: 'One cross product per inner point, exact.',
        code: `def count_turns(path):
    left = right = 0
    for a, b, c in zip(path, path[1:], path[2:]):
        turn = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
        left += turn > 0
        right += turn < 0
    return (left, right)`,
        time: '$O(n)$', space: '$O(n)$ for the slices',
      },
      whyItWorks: [
        { t: 'p', text: '`turn` is $orient(a, b, c)$, positive exactly when $c$ is left of the directed line $ab$, which is what a left turn at $b$ means. It is 0 both for straight on and for straight back, as required. The `atan2` version needs a tolerance that depends on the coordinate size: with coordinates near $10⁶$ a real turn can be as small as about $10⁻¹³$ radians, close to the rounding error. The cross product has no such limit.' },
      ],
      tests: [
        { input: 'count_turns([(0, 0), (2, 0), (2, 2), (4, 2), (6, 2)])', expected: '(1, 1)' },
        { input: 'count_turns([(0, 0)])', expected: '(0, 0)' },
        { input: 'count_turns([(0, 0), (3, 3), (1, 1), (1, 5)])', expected: '(0, 1)' },
      ],
    },
    {
      id: 'geometry/convex-polygon', title: 'Is the polygon convex?', level: 'easy', patterns: ['math'],
      statement: [{ t: 'p', text: 'The vertices of a **simple** polygon are given in order (clockwise or counterclockwise). Return `True` if the polygon is convex. Three consecutive vertices may be collinear.' }],
      examples: [
        { input: 'poly = [(0, 0), (4, 0), (4, 4), (0, 4)]', output: 'True' },
        { input: 'poly = [(0, 0), (4, 0), (2, 1), (2, 4)]', output: 'False', explanation: 'The vertex (2, 1) pokes inwards.' },
      ],
      constraints: ['$3 ≤ n ≤ 10⁴$', 'The boundary does not touch or cross itself.'],
      hints: [
        'Where do the other vertices of a convex polygon lie, seen from one edge?',
        'For an inward dent, what happens to the turn direction there?',
        'All non-zero turns must have the same sign.',
      ],
      bruteForce: {
        idea: 'For every edge, all vertices must be on one side of its line.',
        code: `def is_convex(poly):
    for i in range(len(poly)):
        a, b = poly[i - 1], poly[i]
        sides = [(b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])
                 for p in poly]
        if min(sides) < 0 < max(sides):
            return False
    return True`,
        time: '$O(n²)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Check the turn at every vertex.',
        code: `def is_convex(poly):
    signs = set()
    for i in range(len(poly)):
        o, a, b = poly[i - 2], poly[i - 1], poly[i]
        turn = (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
        if turn:
            signs.add(turn > 0)
    return len(signs) == 1`,
        time: '$O(n)$', space: '$O(1)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Convex ⇒ one sign:** going around a convex polygon the inside is always on the same side, so every real turn goes towards it.' },
        { t: 'p', text: '**One sign ⇒ convex**, for a simple polygon. Suppose it is counterclockwise and not convex. Then some edge $PQ$ of its convex hull is not part of the polygon, and the boundary chain from $P$ to $Q$ dips inside the hull, leaving a pocket between itself and $PQ$ that is **outside** the polygon. Take an end of the deepest part of the chain, measured from the line $PQ$. Near that vertex the polygon\'s inside covers everything on the far side of the chain, which is more than a half-plane there, so the turn is to the right. Far-away hull corners turn left, so the signs differ.' },
        { t: 'p', text: 'Without simplicity the claim is false (the star). That is why the constraint matters.' },
      ],
      tests: [
        { input: 'is_convex([(0, 0), (4, 0), (4, 4), (0, 4)])', expected: 'True' },
        { input: 'is_convex([(0, 0), (4, 0), (2, 1), (2, 4)])', expected: 'False' },
        { input: 'is_convex([(0, 0), (0, 2), (0, 4), (4, 0), (2, 0)])', expected: 'True' },
      ],
    },
    {
      id: 'geometry/many-points-inside', title: 'Many points against one convex polygon', level: 'medium', patterns: ['binary-search'],
      statement: [{ t: 'p', text: '`poly` is a strictly convex polygon (no three collinear vertices) in **counterclockwise** order. For each query point return `True` if it is inside or on the boundary.' }],
      examples: [
        { input: 'poly = [(0, 0), (4, 0), (6, 3), (3, 6), (0, 4)], queries = [(3, 3), (6, 4), (4, 0), (7, 3)]', output: '[True, False, True, False]' },
      ],
      constraints: ['$3 ≤ n ≤ 10⁵$', '$1 ≤ len(queries) ≤ 10⁵$', 'Integer coordinates.'],
      hints: [
        'Testing all edges costs $O(n)$ per query.',
        'Draw the diagonals from vertex 0. They cut the polygon into triangles, ordered by angle.',
        'First check that the point is inside the angle at vertex 0, then binary search for the last vertex that has the point on its left.',
      ],
      bruteForce: {
        idea: 'Inside means: on the left of (or on) every edge.',
        code: `def inside_convex(poly, queries):
    def orient(o, a, b):
        return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])

    n = len(poly)
    return [all(orient(poly[i - 1], poly[i], p) >= 0 for i in range(n))
            for p in queries]`,
        time: '$O(n q)$', space: '$O(q)$',
      },
      optimized: {
        idea: 'Binary search over the triangle fan at vertex 0.',
        code: `def inside_convex(poly, queries):
    def orient(o, a, b):
        return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])

    n, apex = len(poly), poly[0]
    out = []
    for p in queries:
        if orient(apex, poly[1], p) < 0 or orient(apex, poly[-1], p) > 0:
            out.append(False)                  # outside the angle at the apex
            continue
        lo, hi = 1, n - 2                      # last i with p left of apex->poly[i]
        while lo < hi:
            mid = (lo + hi + 1) // 2
            if orient(apex, poly[mid], p) >= 0:
                lo = mid
            else:
                hi = mid - 1
        out.append(orient(poly[lo], poly[lo + 1], p) >= 0)
    return out`,
        time: '$O(q log n)$', space: '$O(q)$',
      },
      whyItWorks: [
        { t: 'p', text: 'The interior angle at the apex is less than 180° and contains all the polygon, so a point outside this angle is outside. Inside the angle the rays to `poly[1]`, …, `poly[n - 1]` are in strictly increasing angular order, so "p is left of or on ray $i$" is true for $i$ up to some point and false afterwards: a binary search finds the last such $i$. Then $p$ lies in the wedge between rays $i$ and $i + 1$. Within that wedge the polygon is exactly the triangle cut off by the edge from `poly[i]` to `poly[i + 1]`, so one more test decides. A point exactly on the last ray gets $i = n − 2$ and is tested against the last edge of the fan.' },
      ],
      tests: [
        { input: 'inside_convex([(0, 0), (4, 0), (6, 3), (3, 6), (0, 4)], [(3, 3), (6, 4), (4, 0), (7, 3)])', expected: '[True, False, True, False]' },
        { input: 'inside_convex([(0, 0), (2, 0), (0, 2)], [(0, 0), (1, 1), (0, 3), (3, 0), (-1, 0)])', expected: '[True, True, False, False, False]' },
        { input: 'inside_convex([(0, 0), (4, 0), (4, 4), (0, 4)], [(0, 4), (2, 2), (5, 5), (4, 4)])', expected: '[True, True, False, True]' },
      ],
    },
    {
      id: 'geometry/fence', title: 'Every post on the fence', level: 'hard', patterns: ['sorting', 'stack'],
      statement: [{ t: 'p', text: 'Given distinct integer points (posts), a fence is stretched tightly around all of them. Return **all** posts that touch the fence, including those in the middle of a straight stretch, as a sorted list.' }],
      examples: [
        { input: 'posts = [(1, 1), (2, 2), (2, 0), (2, 4), (3, 3), (4, 2)]', output: '[(1, 1), (2, 0), (2, 4), (3, 3), (4, 2)]', explanation: '(2, 2) is inside. (3, 3) is in the middle of an edge and counts.' },
      ],
      constraints: ['$1 ≤ len(posts) ≤ 10⁵$', 'All posts are distinct.'],
      hints: [
        'This is the convex hull, with one change.',
        'Which turn value must now be kept instead of popped?',
        'Pop only on a strict right turn. What happens when all posts are on one line?',
      ],
      bruteForce: {
        idea: 'A post is on the fence if some line through it and another post has every post on one side.',
        code: `def fence(posts):
    def orient(o, a, b):
        return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])

    if len(posts) == 1:
        return list(posts)
    return sorted(p for p in posts
                  if any(all(orient(p, q, r) >= 0 for r in posts)
                         for q in posts if q != p))`,
        time: '$O(n³)$', space: '$O(n)$',
      },
      optimized: {
        idea: 'Monotone chain popping only on right turns; a set removes repeats.',
        code: `def fence(posts):
    def orient(o, a, b):
        return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])

    pts = sorted(posts)
    on_fence = set()
    for ordered in (pts, pts[::-1]):
        stack = []
        for p in ordered:
            while len(stack) >= 2 and orient(stack[-2], stack[-1], p) < 0:
                stack.pop()
            stack.append(p)
        on_fence.update(stack)
    return sorted(on_fence)`,
        time: '$O(n log n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: 'With `< 0`, the stack turns left or goes straight, and by the proof in the text (with "strictly above" for popped points) it follows the lower hull. A point popped on a strict right turn lies strictly above a segment between two input points, so it is not on the lower boundary. So a point lying **on** the lower boundary is never popped from the lower chain. The same holds for the upper chain and the upper boundary.' },
        { t: 'p', text: 'A vertical edge on the left needs a closer look. Among points with the same $x$, sorted order goes bottom to top, so the lower chain first climbs that edge and then pops all but its bottom point. Those points lie directly above the bottom one, so they belong to the upper chain, which walks down the edge at its end and keeps them all. A vertical edge on the right is the mirror case: the lower chain keeps it. So the union of both chains is complete.' },
      ],
      tests: [
        { input: 'fence([(1, 1), (2, 2), (2, 0), (2, 4), (3, 3), (4, 2)])', expected: '[(1, 1), (2, 0), (2, 4), (3, 3), (4, 2)]' },
        { input: 'fence([(0, 0), (1, 1), (2, 2)])', expected: '[(0, 0), (1, 1), (2, 2)]' },
        { input: 'fence([(0, 0), (0, 1), (0, 2), (1, 1), (2, 0), (2, 2)])', expected: '[(0, 0), (0, 1), (0, 2), (2, 0), (2, 2)]' },
        { input: 'fence([(7, 7)])', expected: '[(7, 7)]' },
      ],
    },
    {
      id: 'geometry/farthest-pair', title: 'The farthest pair of points', level: 'interview', patterns: ['sorting', 'two-pointers'],
      statement: [{ t: 'p', text: 'Return the largest **squared** distance between two of the given integer points.' }],
      examples: [
        { input: 'points = [(0, 0), (3, 4), (1, 1), (5, 0), (2, 3)]', output: '25' },
      ],
      constraints: ['$1 ≤ len(points) ≤ 10⁵$', 'Coordinates up to $10⁶$ in size.'],
      hints: [
        'Can a point strictly inside the hull belong to the farthest pair?',
        'On the hull, take one edge. Which vertex is farthest from its line, and where is that vertex for the next edge?',
        'Keep a second index that only moves forward, and compare both ends of the edge with the farthest vertex.',
      ],
      bruteForce: {
        idea: 'All pairs.',
        code: `def farthest(points):
    return max((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2
               for a in points for b in points)`,
        time: '$O(n²)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'Hull, then rotating calipers.',
        code: `def farthest(points):
    def orient(o, a, b):
        return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])

    def dist2(a, b):
        return (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2

    pts = sorted(set(points))
    hull = []
    for ordered in (pts, pts[::-1]):
        chain = []
        for p in ordered:
            while len(chain) >= 2 and orient(chain[-2], chain[-1], p) <= 0:
                chain.pop()
            chain.append(p)
        hull += chain[:-1]
    h = len(hull)
    if h < 3:                                   # one point or a segment
        return dist2(pts[0], pts[-1])

    best, j = 0, 1
    for i in range(h):
        a, b = hull[i], hull[(i + 1) % h]
        while orient(a, b, hull[(j + 1) % h]) > orient(a, b, hull[j]):
            j = (j + 1) % h                     # farther from the line of the edge
        for far in (hull[j], hull[(j + 1) % h]):
            best = max(best, dist2(a, far), dist2(b, far))
    return best`,
        time: '$O(n log n)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Only corners matter.** For a fixed point, the distance along a segment is largest at one of its ends, so a farthest partner can always be pushed out to a hull corner.' },
        { t: 'p', text: '**Every candidate is seen.** Let $P, Q$ be a farthest pair. The lines through $P$ and through $Q$ perpendicular to $PQ$ have the whole hull between them, or some point would be farther. Rotate both lines together, keeping them in contact, until one lies along a hull edge $e$; say it is the line at $P$, so $P$ is an end of $e$. The other line is parallel to $e$ and still touches $Q$: so $Q$ is a vertex **farthest from the line of** $e$. The loop visits every edge with its farthest vertex, including the second one when a parallel edge gives two.' },
        { t: 'p', text: '**Cost.** Height above the edge rises then falls around the hull, so climbing finds the maximum, and the maximum only moves forward from edge to edge. `j` goes around about once: $O(h)$.' },
      ],
      tests: [
        { input: 'farthest([(0, 0), (3, 4), (1, 1), (5, 0), (2, 3)])', expected: '25' },
        { input: 'farthest([(2, 2)])', expected: '0' },
        { input: 'farthest([(0, 0), (1, 1), (2, 2), (5, 5)])', expected: '50' },
        { input: 'farthest([(0, 0), (6, 0), (6, 1), (0, 1)])', expected: '37' },
      ],
    },
  ],

  // L — assessment
  assessment: {
    knowledgeChecks: [
      { type: 'trace', id: 'kc-orient', prompt: [{ t: 'p', text: 'What does this print?' }], code: `def orient(o, a, b):
    return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])

o, a = (1, 1), (3, 2)
print([orient(o, a, b) for b in [(4, 4), (5, 3), (4, 1)]])`, answer: '[3, 0, -3]',
        why: '$a − o = (2, 1)$. For $(3, 3)$: $2·3 − 1·3 = 3$ (left). For $(4, 2)$: $2·2 − 1·4 = 0$ (on the line). For $(3, 0)$: $2·0 − 1·3 = −3$ (right).' },
      { type: 'truefalse', id: 'kc-slopes', prompt: [{ t: 'p', text: 'If `orient(a, b, c)` and `orient(a, b, d)` have opposite signs, the segments $ab$ and $cd$ intersect.' }], answer: false, why: 'It only shows that the **line** through $a$ and $b$ separates $c$ and $d$. The line through $c$ and $d$ must also separate $a$ and $b$.' },
      { type: 'mcq', id: 'kc-area', prompt: [{ t: 'p', text: 'The shoelace sum of a polygon with vertices in order is −30. What does that mean?' }], options: [
        { text: 'The area is 15 and the vertices run clockwise.', correct: true, why: 'The sum is twice the signed area; the sign gives the direction.' },
        { text: 'The area is 30 and the vertices run clockwise.', correct: false, why: 'The sum is **twice** the area.' },
        { text: 'The polygon crosses itself.', correct: false, why: 'A negative sign is normal for clockwise order. Self-crossing is not detected by the sign.' },
        { text: 'Some coordinates are negative.', correct: false, why: 'The area does not depend on where the polygon is placed; translation does not change the sum.' },
      ] },
    ],
    mcqs: [
      { type: 'mcq', id: 'mcq-pop', prompt: [{ t: 'p', text: 'In the monotone chain, what changes if the loop pops on `< 0` instead of `<= 0`?' }], options: [
        { text: 'Points in the middle of hull edges are kept.', correct: true, why: 'A zero turn is no longer popped. With all points collinear the two chains then repeat points.' },
        { text: 'The hull becomes non-convex.', correct: false, why: 'Going straight on is still convex: no right turn is kept.' },
        { text: 'The running time becomes $O(n²)$.', correct: false, why: 'Each point is still pushed once and popped at most once.' },
        { text: 'The corners are listed clockwise.', correct: false, why: 'The direction comes from the order of processing, not from the comparison.' },
      ] },
      { type: 'mcq', id: 'mcq-exact', prompt: [{ t: 'p', text: 'Coordinates are integers up to $10⁹$ in Python. Which collinearity test is safe?' }], options: [
        { text: '`(b-a) × (c-a) == 0` with integer products', correct: true, why: 'Python integers are exact at any size.' },
        { text: 'Compare the two slopes as floats', correct: false, why: 'Different slopes of large integers can round to the same float, and vertical lines divide by zero.' },
        { text: '`abs(angle1 - angle2) < 1e-9` with `atan2`', correct: false, why: 'Real differences can be around $10⁻¹⁸$ radians, far below the tolerance.' },
        { text: 'Compare `dist(a, b) + dist(b, c)` with `dist(a, c)`', correct: false, why: 'Square roots are rounded, and the test also assumes that $b$ is the middle point.' },
      ] },
      { type: 'complexity', id: 'cx-gift', prompt: [{ t: 'p', text: 'Gift wrapping on $n$ points that all lie on a circle costs:' }], options: [
        { text: '$Θ(n²)$', correct: true, why: 'All $n$ points are corners, and each corner costs a scan of all points.' },
        { text: '$Θ(n log n)$', correct: false, why: 'That is the monotone chain.' },
        { text: '$Θ(n)$', correct: false, why: 'Only if the number of corners is a constant.' },
        { text: '$Θ(n³)$', correct: false, why: 'One scan of $n$ points finds each next corner; no pair search is needed.' },
      ] },
      { type: 'mcq', id: 'mcq-ray', prompt: [{ t: 'p', text: 'In ray casting, why does an edge count only if exactly one end is **strictly** above the point?' }], options: [
        { text: 'So that a vertex shared by two edges is counted the right number of times.', correct: true, why: 'Once where the boundary passes through the ray\'s height, zero or two times where it only touches.' },
        { text: 'To skip edges to the left of the point.', correct: false, why: 'That is the separate side test.' },
        { text: 'To detect points on the boundary.', correct: false, why: 'The boundary is tested before counting.' },
        { text: 'To make the method work only for convex polygons.', correct: false, why: 'It works for every simple polygon.' },
      ] },
    ],
    conceptual: [
      { id: 'con-cross', question: 'Explain why $ad − bc$ is the signed area of the parallelogram spanned by $(a, b)$ and $(c, d)$.',
        modelAnswer: [{ t: 'p', text: 'Let $u⊥ = (−b, a)$, $u$ turned left by 90°, of the same length. Write $v$ as a part along $u$ plus $h$ units along $u⊥/|u|$; $h$ is the signed height over the base $u$. Dotting with $u⊥$ removes the part along $u$ and leaves $h |u|$, which is base times height. And $v · u⊥ = −bc + ad$.' }],
        rubric: ['Perpendicular vector of equal length.', 'Height obtained by projection.', 'Base times height; sign = side.'] },
      { id: 'con-hull', question: 'Why is a point that the monotone chain pops never a corner of the lower hull, and why is no point left below the chain?',
        modelAnswer: [{ t: 'p', text: 'A point $b$ popped between $a$ and $p$ makes no left turn, so it lies on or above segment $ap$, which belongs to the hull: it cannot be a corner of the lower boundary. By induction over the popped points, the whole old chain after $a$ is on or above $ap$, so everything that was above the old chain is above the new one. The final chain turns only left, has input points as vertices and no input point below it: it is the lower boundary.' }],
        rubric: ['Popped point on or above a segment of input points.', 'Invariant: no processed point below.', 'Convex chain conclusion.'] },
      { id: 'con-float', question: 'A colleague fixes a failing hull by replacing `== 0` with `abs(x) < 1e-9`. What would you say?',
        modelAnswer: [{ t: 'p', text: 'The products scale with the square of the coordinates, so one tolerance cannot fit all inputs. "Nearly zero" is not transitive, so the hull loop can see inconsistent turns. If the input is integer or fixed-precision decimal, compute in integers and the problem disappears; if it is measured data, choose the tolerance from the measurement accuracy and say which near-degenerate cases are being merged.' }],
        rubric: ['Scale dependence.', 'Non-transitivity.', 'Exact arithmetic as the preferred fix.'] },
    ],
    codingExercises: [
      { id: 'ex-angle', prompt: [{ t: 'p', text: 'Write `sort_by_angle(points)`: sort integer points (none equal to the origin) counterclockwise by angle, starting at the positive x axis; points in the same direction are ordered by distance. No floating point.' }],
        starterCode: `def sort_by_angle(points):
    # your code here
    pass`,
        solution: `from functools import cmp_to_key

def sort_by_angle(points):
    def half(p):                        # 0 for angles [0, 180), 1 for [180, 360)
        return 0 if p[1] > 0 or (p[1] == 0 and p[0] > 0) else 1

    def compare(p, q):
        if half(p) != half(q):
            return half(p) - half(q)
        turn = p[0] * q[1] - p[1] * q[0]
        if turn:
            return -turn                # q left of p: p comes first
        return (p[0] ** 2 + p[1] ** 2) - (q[0] ** 2 + q[1] ** 2)

    return sorted(points, key=cmp_to_key(compare))`,
        tests: [
          { input: 'sort_by_angle([(0, -1), (-1, 0), (0, 1), (1, 0)])', expected: '[(1, 0), (0, 1), (-1, 0), (0, -1)]' },
          { input: 'sort_by_angle([(2, 2), (1, 1), (-3, 0), (3, -1)])', expected: '[(1, 1), (2, 2), (-3, 0), (3, -1)]' },
        ] },
      { id: 'ex-simple', prompt: [{ t: 'p', text: 'Write `is_simple(poly)` for at least 3 distinct vertices: `False` if two edges that are **not** neighbours share a point, or two neighbouring edges overlap. $O(n²)$ is fine.' }],
        starterCode: `def is_simple(poly):
    # your code here
    pass`,
        solution: `def is_simple(poly):
    def orient(o, a, b):
        return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])

    def on(a, b, p):
        return (orient(a, b, p) == 0 and min(a[0], b[0]) <= p[0] <= max(a[0], b[0])
                and min(a[1], b[1]) <= p[1] <= max(a[1], b[1]))

    def meet(a, b, c, d):
        if orient(a, b, c) * orient(a, b, d) < 0 and orient(c, d, a) * orient(c, d, b) < 0:
            return True
        return on(a, b, c) or on(a, b, d) or on(c, d, a) or on(c, d, b)

    n = len(poly)
    edges = [(poly[i], poly[(i + 1) % n]) for i in range(n)]
    for i in range(n):
        a, b = edges[i]
        c = edges[(i + 1) % n][1]                 # neighbours a-b and b-c
        if on(a, b, c) or on(b, c, a):            # they fold back onto each other
            return False
        for j in range(i + 2, n):
            if (j + 1) % n != i and meet(a, b, *edges[j]):
                return False
    return True`,
        tests: [
          { input: 'is_simple([(0, 0), (4, 0), (4, 4), (0, 4)])', expected: 'True' },
          { input: 'is_simple([(0, 0), (2, 2), (2, 0), (0, 2)])', expected: 'False' },
          { input: 'is_simple([(0, 0), (4, 0), (2, 0)])', expected: 'False' },
          { input: 'is_simple([(0, 0), (4, 0), (4, 4), (2, 0), (0, 4)])', expected: 'False' },
        ] },
      { id: 'ex-lattice', prompt: [{ t: 'p', text: 'Write `lattice_counts(poly)` for a simple polygon with integer vertices: return (integer points on the boundary, integer points strictly inside). Use a gcd for the boundary and Pick\'s theorem.' }],
        starterCode: `def lattice_counts(poly):
    # your code here
    pass`,
        solution: `from math import gcd

def lattice_counts(poly):
    twice, boundary = 0, 0
    for i in range(len(poly)):
        (x1, y1), (x2, y2) = poly[i - 1], poly[i]
        twice += x1 * y2 - x2 * y1
        boundary += gcd(x2 - x1, y2 - y1)    # points on the edge, one end excluded
    inside = (abs(twice) - boundary + 2) // 2
    return (boundary, inside)`,
        tests: [
          { input: 'lattice_counts([(0, 0), (4, 0), (4, 4), (0, 4)])', expected: '(16, 9)' },
          { input: 'lattice_counts([(0, 0), (1, 0), (0, 1)])', expected: '(3, 0)' },
          { input: 'lattice_counts([(0, 0), (6, 0), (0, 4)])', expected: '(12, 7)' },
        ] },
    ],
    masteryChallenge: {
      id: 'geometry/largest-triangle', title: 'The largest triangle', level: 'interview', patterns: ['sorting', 'two-pointers'],
      statement: [
        { t: 'p', text: 'Return **twice** the largest area of a triangle whose corners are three of the given integer points (0 if all are on one line). There may be up to $10⁵$ points, spread at random, so their hull has few corners; aim for $O(n log n + h²)$ with $h$ hull corners.' },
        { t: 'p', text: 'Prove that only hull corners are needed, and that your third index never has to move backwards.' },
      ],
      examples: [
        { input: 'points = [(0, 0), (4, 0), (2, 1), (0, 3), (3, 3)]', output: '12' },
      ],
      constraints: ['$3 ≤ len(points) ≤ 10⁵$', '$h ≤ 2000$', 'Coordinates up to $10⁶$ in size.'],
      hints: [
        'Fix two corners of a triangle. As a function of the third point, what is the area?',
        'With two corners $i < j$ on the hull, the height of the third one rises then falls from $j$ back to $i$.',
        'For fixed $i$, advance $j$; the best third corner only moves forward.',
      ],
      bruteForce: {
        idea: 'All triples.',
        code: `from itertools import combinations

def largest_triangle(points):
    return max(abs((a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]))
               for o, a, b in combinations(points, 3))`,
        time: '$O(n³)$', space: '$O(1)$',
      },
      optimized: {
        idea: 'Hull, then for each first corner two forward-moving indices.',
        code: `def largest_triangle(points):
    def orient(o, a, b):
        return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])

    pts = sorted(set(points))
    hull = []
    for ordered in (pts, pts[::-1]):
        chain = []
        for p in ordered:
            while len(chain) >= 2 and orient(chain[-2], chain[-1], p) <= 0:
                chain.pop()
            chain.append(p)
        hull += chain[:-1]

    h, best = len(hull), 0
    for i in range(h - 2):
        k = i + 2
        for j in range(i + 1, h - 1):
            a, b = hull[i], hull[j]
            k = max(k, j + 1)
            while k + 1 < h and orient(a, b, hull[k + 1]) >= orient(a, b, hull[k]):
                k += 1
            best = max(best, orient(a, b, hull[k]))
    return best`,
        time: '$O(n log n + h²)$', space: '$O(n)$',
      },
      whyItWorks: [
        { t: 'p', text: '**Hull corners suffice.** With corners $A, B$ fixed, the signed double area $orient(A, B, p)$ is linear in $p$, so its absolute value is largest at a corner of the hull. Replace each of the three corners in turn: the area never drops.' },
        { t: 'p', text: '**Every triangle of hull corners** can be named with indices $i < j < k$, and in counterclockwise order its orientation is positive.' },
        { t: 'p', text: '**The climb is right.** For fixed $i < j$, the corners after $j$ lie on one side of line $ij$ and their height rises then falls, so climbing while it does not decrease reaches a maximum. Corners before $i$ can be ignored: a triangle that uses one of them is found when that corner is the first index.' },
        { t: 'p', text: '**No moving back.** The best $k$ is the corner extreme in the direction perpendicular to chord $ij$, away from it. Moving $j$ forward rotates the chord counterclockwise around corner $i$, hence that direction too, and the extreme corner of a convex polygon moves counterclockwise with the direction. So the previous $k$ is never past the new maximum. If $h < 3$ the loops do nothing and the answer is 0.' },
      ],
      tests: [
        { input: 'largest_triangle([(0, 0), (4, 0), (2, 1), (0, 3), (3, 3)])', expected: '12' },
        { input: 'largest_triangle([(0, 0), (1, 1), (2, 2)])', expected: '0' },
        { input: 'largest_triangle([(0, 0), (10, 0), (10, 10), (0, 10), (5, 5)])', expected: '100' },
        { input: 'largest_triangle([(1, 0), (0, 0), (0, 1)])', expected: '1' },
      ],
    },
  },

  // M — summary
  summary: {
    keyIdeas: [
      '**Cross product:** $cross((a, b), (c, d)) = ad − bc$ = base × signed height. Positive: the second vector is to the left.',
      '**orient(o, a, b)** = cross of $a − o$ and $b − o$: left turn, right turn or collinear; also twice the triangle\'s signed area. Use it instead of slopes and angles.',
      '**Segments:** proper crossing if both orientation products are negative; otherwise some endpoint with orientation 0 must lie in the other segment\'s bounding box.',
      '**Area:** half the sum of $cross(pᵢ, pᵢ₊₁)$ around a **simple** polygon; the sign gives the direction.',
      '**Convex hull:** sort; keep a stack that only turns left; once left to right, once right to left. $O(n log n)$, optimal.',
      '**On a hull** the distance from an edge rises then falls and its maximum moves one way: rotating calipers.',
      '**Exactness:** stay in integers (or fractions). Floats can report the wrong sign for nearly collinear points; an epsilon does not repair this in general.',
    ],
    complexity: [
      { operation: 'orient, segment test', worst: '$O(1)$', why: 'Constant arithmetic.' },
      { operation: 'area, point location', worst: '$O(n)$', why: 'One pass over the edges.' },
      { operation: 'convex hull', worst: '$O(n log n)$', space: '$O(n)$', why: 'Sorting plus an amortized linear scan.' },
    ],
    templates: [
      { id: 'tpl-orient', title: 'Orientation and segment intersection', code: `def orient(o, a, b):
    return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])

def in_box(a, b, p):
    return all(min(a[i], b[i]) <= p[i] <= max(a[i], b[i]) for i in (0, 1))

def intersect(a, b, c, d):
    d1, d2 = orient(a, b, c), orient(a, b, d)
    d3, d4 = orient(c, d, a), orient(c, d, b)
    if d1 * d2 < 0 and d3 * d4 < 0:
        return True
    return any(turn == 0 and in_box(p, q, r) for turn, p, q, r in
               ((d1, a, b, c), (d2, a, b, d), (d3, c, d, a), (d4, c, d, b)))` },
      { id: 'tpl-hull', title: 'Monotone chain', code: `def hull(points):
    def turn(o, a, b):
        return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])

    pts = sorted(set(points))
    if len(pts) <= 2:
        return pts
    out = []
    for ordered in (pts, pts[::-1]):
        chain = []
        for p in ordered:
            while len(chain) >= 2 and turn(chain[-2], chain[-1], p) <= 0:
                chain.pop()
            chain.append(p)
        out += chain[:-1]
    return out                                  # counterclockwise` },
    ],
  },

  flashcards: [
    { id: 'fc-cross', front: 'Cross product of $(a, b)$ and $(c, d)$, and its sign?', back: '$ad − bc$. Positive: second vector left (counterclockwise) of the first; negative: right; zero: parallel.' },
    { id: 'fc-orient', front: 'Test that three points are collinear?', back: '`orient(o, a, b) == 0` in exact arithmetic. No slopes.' },
    { id: 'fc-seg', front: 'Segment intersection: the two parts of the test?', back: 'Proper: both sign products negative. Else: an endpoint with orientation 0 inside the other segment\'s box.' },
    { id: 'fc-shoelace', front: 'Area of a simple polygon?', back: '$|Σ (xᵢ yᵢ₊₁ − xᵢ₊₁ yᵢ)| / 2$, indices wrapping.' },
    { id: 'fc-hull', front: 'Monotone chain in one line?', back: 'Sort by (x, y); push each point after popping while the top turn is not strictly left; do it in both directions.' },
    { id: 'fc-collinear', front: '`<= 0` or `< 0` in the hull loop?', back: '`<= 0`: corners only. `< 0`: keep collinear boundary points (beware all-collinear duplicates).' },
    { id: 'fc-dist', front: 'Compare distances exactly?', back: 'Compare squared distances; no square root.' },
    { id: 'fc-float', front: 'Why not floats for orientation?', back: 'Near-collinear points cancel almost all digits; the sign can be wrong.' },
  ],
};
