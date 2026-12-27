---
title: "Computational Geometry Basics"
description: "Orientation, segment intersection, polygon area, point in polygon and convex hull, all built from the cross product. 5 problems with solutions."
url: https://sanoy24.github.io/dsa-academy-site/geometry/
chapter: 90
part: "Advanced Topics"
label: Advanced/Optional
prerequisites: ["math-foundations","sorting-fundamentals"]
updated: 2026-12-24
license: "Text: CC BY-NC-SA 4.0. Code: MIT."
---

# Computational Geometry Basics

Cross products, orientation, segment intersection and convex hull.

Chapter 90 of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/). All chapters: [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt).

## What you will learn

- Derive the **cross product** of two plane vectors and read its sign as left turn, right turn or straight.
- Decide whether two segments intersect, including touching and collinear cases, and **prove** that no case is missed.
- Compute the area of a simple polygon with the shoelace formula and locate a point relative to it.
- Build a **convex hull** with the monotone chain algorithm in `O(n log n)` and prove it correct.
- Use the hull to find the farthest pair and the largest triangle.
- Keep geometry **exact** with integers or fractions, and show with a real example how floating point gives the wrong turn direction.

**Builds on:**

- [Math You Need: Logs, Sums and Growth](https://sanoy24.github.io/dsa-academy-site/math-foundations/index.md): You need exact integer arithmetic, absolute value, and the difference between an integer and its floating-point approximation.
- [Sorting Fundamentals](https://sanoy24.github.io/dsa-academy-site/sorting-fundamentals/index.md): You need sorting by a key, lexicographic order of tuples (first by `x`, then by `y`) and the `Ω(n log n)` lower bound for comparison sorting.

## Introduction

A delivery robot stands at a corner and drives from `(0, 0)` to `(4, 1)`. Its next waypoint is `(5, 4)`. Must it steer left or right? A map service asks whether a planned road crosses a river. A game asks whether a click landed inside an irregular button. A logistics tool wants the shortest fence around a set of warehouses.

All four questions look as if they need angles, slopes and square roots. They do not. One small expression, two multiplications and one subtraction, answers "left, right or straight", and nearly everything in this chapter is built from it. With integer coordinates it is **exact**, which matters more than it sounds: in geometry a rounding error does not make an answer slightly wrong, it flips it.

**Predict:** You walk east from `(0, 0)` to `(4, 1)` (slightly north of east) and then head to `(5, 4)`. Do you turn left or right?

**Answer:** left. **Left.** The first leg climbs 1 in 4, the second 3 in 1: the direction rotates counterclockwise. The next section turns this picture into one formula, `4 · 4 − 1 · 5 = 11 > 0`.

## Points, vectors and the dot product

A **point** `(x, y)` is a position. A **vector** is a displacement: "3 right, 2 up". The vector from point `p` to point `q` is `q − p = (q.x − p.x, q.y − p.y)`. Its length is `|v| = √(x² + y²)` (Pythagoras).

The **dot product** of `u = (a, b)` and `v = (c, d)` is `u · v = ac + bd`. Three facts follow directly from the definition:

- `u · u = a² + b² = |u|²`.
- It distributes: `(s u + t w) · v = s (u · v) + t (w · v)`.
- `u · v = 0` exactly when the vectors are perpendicular: by Pythagoras they are perpendicular when `|u − v|² = |u|² + |v|²`, and expanding the left side gives `|u|² + |v|² − 2 (u · v)`.

To **compare** distances you never need the square root: `|u| < |v|` exactly when `u · u < v · v`. With integer coordinates the squared length is an exact integer.

## The cross product, from scratch

Question: given `u = (a, b)` and `v = (c, d)`, is `v` to the **left** (counterclockwise) or to the **right** of `u`, and by how much?

Turn `u` by 90° counterclockwise. East `(1, 0)` becomes north `(0, 1)`, north becomes west `(−1, 0)`, so in general `(a, b)` becomes `u⊥ = (−b, a)`. Check: `u · u⊥ = −ab + ba = 0`, so it is perpendicular, and it has the same length as `u`.

Now split `v` into a part along `u` and a part perpendicular to it. Both parts are measured in units of length, so divide `u` and `u⊥` by `|u|`:

```text
v = s · u/|u| + h · u⊥/|u|
```

s = how far v reaches along u; h = its height above the line of u, positive on the left.

Take the dot product of both sides with `u⊥`. The first term vanishes because `u · u⊥ = 0`, and `u⊥ · u⊥ = |u|²`. So `v · u⊥ = h · |u|`. The right side is **base times height**, the signed area of the parallelogram spanned by `u` and `v`. The left side is `c · (−b) + d · a`:

```text
cross(u, v) = a·d − b·c = |u| · h
```

Signed area of the parallelogram. The triangle with sides u and v has half of it.

Since `|u| > 0`, the sign of `cross(u, v)` is the sign of the height `h`:

| `cross(u, v)` | Meaning | Example with `u = (4, 1)` |
| --- | --- | --- |
| `> 0` | `v` is left of `u` (counterclockwise, less than 180°) | `v = (1, 3)`: `12 − 1 = 11` |
| `< 0` | `v` is right of `u` (clockwise) | `v = (3, −1)`: `−4 − 3 = −7` |
| `= 0` | parallel: same or opposite direction | `v = (−8, −2)`: `−8 + 8 = 0` |

Two consequences of the formula: `cross(v, u) = −cross(u, v)` (swapping swaps left and right), and it is **linear** in each argument, `cross(u, s v + t w) = s · cross(u, v) + t · cross(u, w)`.

**Cross and dot together** describe the whole angle from `u` to `v`: the dot product is positive for less than 90° either way, the cross product tells the side. So `cross = 0` with `dot < 0` means "straight back".

## Orientation: the one primitive

For three points, `orient(o, a, b)` is the cross product of `a − o` and `b − o`. It answers: walking from `o` to `a`, is `b` on the left (positive), on the right (negative) or on the line (zero)? It is also twice the signed area of the triangle `oab`.

```text
· · · · · B
· · · · · ·
· · · · · ·
· · · · A ·
O · · C · ·
highlighted (row, column): (4, 0) (3, 4)
```

Line from O to A. B is on the left: orient(O, A, B) = 4·4 − 1·5 = 11. C is on the right: 4·0 − 1·3 = −3.

This replaces slopes. A slope `Δy/Δx` needs a special case for vertical lines, a division (rounding), and still does not say which **side** a point is on. `orient` has none of these problems: three points are collinear exactly when it is 0.

**Sorting by angle** also needs no trigonometry. Around a centre, first compare the half-plane (angles in `[0°, 180°)` before `[180°, 360°)`), then within a half-plane `a` comes before `b` when `cross(a, b) > 0`. The half-plane test is necessary: over the full circle "is left of" is not transitive (`0°`, `120°`, `240°` are each left of the previous one).

## Segment intersection

Do the closed segments `ab` and `cd` share at least one point? Compute four orientations: `d₁ = orient(a, b, c)`, `d₂ = orient(a, b, d)`, `d₃ = orient(c, d, a)`, `d₄ = orient(c, d, b)`. A **proper crossing** (an inner point of both) is `d₁ · d₂ < 0` and `d₃ · d₄ < 0`: each segment has its ends strictly on both sides of the other's line. Every other way of meeting involves an endpoint that lies **on** the other segment.

For a point `p` already known to be on the line `ab`, "on the segment" means that it is inside the bounding box of `a` and `b`. Listing 2 does exactly these two things.

> **Theorem: the two tests together are exactly right**
>
> **A yes answer is correct.** An endpoint on the other segment is a common point. For the proper case: `c` and `d` are on opposite sides of line `ab`, so segment `cd` meets that line; `a` and `b` are on opposite sides of line `cd`, so segment `ab` meets that line. The two lines are not parallel (otherwise `d₁ = d₂`), so they meet in one point only, and both meetings are that point.
>
> **No intersection is missed.** Let `X` be a common point and suppose no endpoint lies on the other segment. Then `d₁ ≠ 0`: if `c` were on line `ab` and `d` too, the segments would be two overlapping intervals on one line, and two overlapping intervals always contain an endpoint of one of them; if `d` were not on the line, `cd` would meet line `ab` only at `c`, so `X = c` would be an endpoint on `ab`. Likewise `d₂, d₃, d₄` are not 0. Now `orient(a, b, p)` is linear in `p`, so at `X = c + t(d − c)`, `0 < t < 1`, it equals `(1 − t) d₁ + t d₂ = 0`. That forces `d₁` and `d₂` to have opposite signs. The same holds for `d₃`, `d₄`. ∎

> **Two tempting shortcuts**
>
> **Only one pair of signs.** `d₁ · d₂ < 0` tests whether the **line** `ab` separates `c` and `d`. For `a = (0, 0)`, `b = (1, 0)`, `c = (5, −1)`, `d = (5, 1)` it says yes, although the segments are 4 apart.
>
> **Using ≤ instead of <.** "`d₁ · d₂ ≤ 0` and `d₃ · d₄ ≤ 0`" handles touching in one stroke, until all four values are 0: it then reports that `(0, 0)`–`(1, 0)` and `(2, 0)`–`(3, 0)` intersect. Collinear segments need the on-segment test.

The function also handles segments of length zero (a point) without extra code: all orientations involving that line are 0, and the box test reduces to equality or to "the point is on the other segment".

## Polygon area: the shoelace formula

A polygon is given by its vertices `p₀, …, p(n−1)` in order around the boundary. It is **simple** if the boundary does not touch or cross itself. Its **signed area** is

```text
area = ½ · Σ (xᵢ · yᵢ₊₁ − xᵢ₊₁ · yᵢ)
```

Indices wrap around: after the last vertex comes the first. Positive for counterclockwise order.

> **Why it holds for every simple polygon**
>
> Take a counterclockwise polygon, so the inside is always on the left when walking the boundary. Cut it with a vertical line at some `x` that misses all vertices. The line crosses edges at heights `y₁ < y₂ < … < y₂ₘ`, and the inside of the line is `[y₁, y₂]`, `[y₃, y₄]`, …. The bottom edge of each interval is walked to the right (inside on its left = above), the top edge to the left. So the inside length `(y₂ − y₁) + (y₄ − y₃) + …` equals the sum of the crossing heights, counted **plus** for leftward edges and **minus** for rightward edges.
>
> The area is this length summed (integrated) over all `x`. Edge by edge, that is the area of the trapezoid under the edge, with a minus sign if walked rightwards: `−(x₂ − x₁)(y₁ + y₂)/2`. Expanded:
>
> ```text
> −(x₂ − x₁)(y₁ + y₂) = (x₁y₂ − x₂y₁) + (x₁y₁ − x₂y₂)
> ```
>
> Summed around the closed polygon, the second bracket cancels: each vertex appears once with plus and once with minus. What remains is the shoelace sum. ∎ (A clockwise polygon gives the same with the sign reversed.)

Each term is `cross(pᵢ, pᵢ₊₁)`. With integer vertices **twice** the area is an integer, so return that and halve only when printing. The sign tells the orientation of the whole polygon.

> **Simple polygons only**
>
> The bow tie `(0, 0), (2, 2), (2, 0), (0, 2)` crosses itself. The formula gives 0, although the two triangles cover area 2: they are walked in opposite directions and cancel. A shuffled vertex list usually produces such a polygon.

## Is a point inside?

*Advanced/Optional*

**Ray casting.** Shoot a ray from `p` to the right and count how often it crosses the boundary. Far away you are outside, and every crossing switches between inside and outside, so an **odd** count means inside. Cost `O(n)`, for any simple polygon.

The difficulty is a ray through a vertex, which belongs to two edges. The **half-open rule** solves it: an edge counts only if one end is strictly above `p` and the other is not. At a vertex where the boundary passes through the ray's height, exactly one of the two edges counts. Where it only touches and returns, both or neither count, so the parity is unchanged. Horizontal edges never count. Points on the boundary are reported separately, before counting.

Whether the crossing is to the right of `p` needs no division: for an upward edge it means `p` is on its left, for a downward edge on its right. See listing 3.

For a **convex** polygon and many query points, binary search on the triangles around one vertex answers each query in `O(log n)` (medium problem). **Pick's theorem**, stated without proof: for a simple polygon with integer vertices, `area = I + B/2 − 1`, where `I` counts integer points strictly inside and `B` those on the boundary.

## Convex hull: monotone chain

A set is **convex** if it contains the whole segment between any two of its points. The **convex hull** of a set of points is the smallest convex set containing them: a rubber band stretched around nails. Its boundary is a convex polygon whose corners are input points, and the task is to list them in order.

Sort the points by `x`, then by `y`. The first and last are certainly corners, and they split the boundary into a **lower chain** and an **upper chain**. Build the lower chain from left to right with a stack: before adding `p`, pop the top while the last two stack points and `p` do **not** make a strict left turn. The upper chain is the same loop from right to left.

```text
· · · · E ·
· B · · · ·
· · · D · ·
A · · · · F
· · C · · ·
highlighted (row, column): (3, 0) (4, 2) (3, 5) (0, 4) (1, 1)
```

Six points; the hull corners (highlighted) are A, C, F, E, B counterclockwise. D lies inside. The third worked example traces the stack.

> **Theorem: the stack ends as the lower chain of the hull**
>
> **Claim**, after processing each point `p`: the stack runs from the first point to `p`, turns strictly left at every inner vertex, and no processed point lies below it.
>
> **Left turns** hold because the loop pops until `p` makes one. **No point below:** let `a` be the vertex that stays under `p`, and `b₁, …, bₖ` the popped ones above it, `bₖ` on top. `b₁` was popped with predecessor `a`: in sorted order `a, b₁, p` is not a left turn, so `b₁` is on or above segment `ap`. `b₂` was popped with predecessor `b₁`, so it is on or above `b₁p`, which is itself on or above `ap`; and so on up to `bₖ`. Hence the whole old chain after `a` is on or above the new edge `ap`. The points between `a` and `p` in sorted order were on or above that old chain, so they are on or above `ap`. Points up to `a` are not affected.
>
> **Conclusion.** A chain that runs from the first to the last point and only turns left is convex, so the region on and above it is convex. It contains every input point, hence the hull. So the hull never goes below the chain. The chain's vertices are input points, so the chain is inside the hull. Therefore it **is** the hull's lower boundary. ∎

Rotating the picture by 180° turns "upper chain, right to left" into "lower chain, left to right", so the same proof covers it.

**Cost.** Sorting is `O(n log n)`. In each chain every point is pushed once and popped at most once, so the loops are `O(n)` together. This is optimal for comparison-based methods: the hull of the points `(xᵢ, xᵢ²)` on a parabola lists the `xᵢ` in sorted order, so a faster hull would break the sorting bound. Measured in CPython on `10⁵` random points (hull of 31 corners): 0.17 s, about a third of it spent removing duplicates and sorting.

> **Collinear points: decide what you want**
>
> Popping on `<= 0` removes points that lie in the middle of a hull edge: only corners remain. Popping on `< 0` keeps them, which is right for "list every point on the fence". The catch: if **all** points are on one line, both chains then contain every point, and concatenating them lists the inner ones twice. Put the result in a set.

**Alternatives.** Gift wrapping repeatedly takes the most clockwise next point: `O(n h)` for `h` corners, good when `h` is tiny, `O(n²)` when all points are on a circle. Graham scan sorts by angle around the lowest point and uses the same stack; sorting by coordinates avoids the angle comparisons and their ties.

## Working on the hull: rotating calipers

*Advanced/Optional*

Once the points are a convex polygon, "farthest" questions become cheap. Fix an edge and walk around the hull: the distance to the edge's line **rises, then falls** (the chain bends one way only). And when you move to the next edge counterclockwise, the farthest vertex also moves only counterclockwise, because the direction "away from the edge" has rotated that way.

So a second pointer chases the first, never backwards, and all edges are served in `O(h)` total. It is the [two pointers](https://sanoy24.github.io/dsa-academy-site/two-pointers/index.md) idea on a circle, and it finds the **diameter** (farthest pair), the width and the smallest enclosing rectangle. The interview problem below proves the diameter case.

## Integers versus floating point

A float stores about 16 significant digits. `orient` subtracts two nearly equal products exactly when the points are nearly collinear, which is when the few surviving digits are all rounding error. Three points that look collinear in decimal:

```python
from fractions import Fraction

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
print(float(a[0]) * float(b[1]) - float(a[1]) * float(b[0]))   # 0.0
```

Three separate failures. The decimals 0.1, 0.2, … are not stored exactly, so the first triple is reported as a turn, and the same three points give a **different** value when listed in another order. In the second case `p` is above the line, the floats say it is below: the sign is simply wrong. Of the 65,536 points `(0.5 + i*u, 0.5 + j*u)` with `i, j < 256`, floating point got the sign wrong for 11,972. In the third case the true value is −1 but the two products, near `10¹⁶`, round to the same float.

- **Keep integers** as long as possible. Python integers never overflow or round. In Java, C++ or Go the products of 32-bit coordinates need 64-bit integers; in JavaScript use `BigInt` beyond `2⁵³`.
- **Decimal input** with a fixed number of places: multiply by `10ᵏ` while parsing the text, or use `Fraction("0.1")`. Both are exact; `Fraction(0.1)` preserves the rounding error.
- **An epsilon** (`abs(x) < 1e-9`) is a patch, not a fix: the right tolerance depends on the size of the coordinates, and "nearly equal" is not transitive, which can break a sort or a hull loop. Use it only when the input is inexact measurement anyway.
- **Avoid** `sqrt`, `atan2` and division in decisions. Compare squared lengths, and compare fractions `a/b < c/d` (with `b, d > 0`) as `a d < c b`.

## See it

```text
· · · · · W
· V · · · ·
· · · · · ·
· · · · U ·
O · · · · ·
highlighted (row, column): (4, 0) (0, 5)
```

The parallelogram O, U, W, V for u = (4, 1) and v = (1, 3) has area cross(u, v) = 4·3 − 1·1 = 11.

```text
· · · · B
C · · · ·
· · · · ·
· · · · ·
A · · D ·
```

A proper crossing: C and D are on different sides of line AB, and A and B on different sides of line CD.

```text
· · · C ·
· · · · ·
A · · B ·
· · · · ·
highlighted (row, column): (2, 3)
```

A touching case: D is the same point as B (only one label fits). d₄ = orient(C, D, B) = 0 and B is on segment CD.

```text
· · · · E ·
· B · · · ·
· · · D · ·
A · · · · F
· · C · · ·
```

The point set of the hull trace, sorted by x: A, B, C, D, E, F.

## The code

### Listing 1: Vectors: dot, cross, orient

```python
def sub(p, q):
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
print(dist2((1, 1), (4, 5)))                          # 25
```

- Lines 1–3: Points are tuples. A difference of two points is a vector.
- Lines 5–10: The two products of the plane: dot measures "along", cross measures "across", with a sign.
- Lines 12–14: Move the origin to `o`, then take the cross product. Every later listing is built on this function.
- Lines 16–18: Squared distance: exact, and enough for every comparison of distances.

### Listing 2: Do two segments intersect?

```python
def orient(o, a, b):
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
print(segments_intersect((0, 0), (2, 0), (1, 0), (3, 0)))   # True
```

- Lines 4–7: The bounding-box test is valid only for points on the line.
- Lines 10–13: Both segments must be split by the other's line. Strict inequalities.
- Lines 14–17: Every remaining way to meet puts some endpoint on the other segment, including all collinear overlaps.

### Listing 3: Polygon area and point location

```python
def orient(o, a, b):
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
print(locate(ell, (1, 2)), locate(ell, (3, 2)))     # inside boundary
```

- Lines 4–10: `poly[i - 1]` with `i = 0` is the last vertex, so the edges close up without a modulo.
- Lines 18–20: On the line and inside the box: on the boundary. Stop at once.
- Lines 21–23: The edge counts if it spans the height of `p` (one end above, one not) and the crossing is to the right.
- Line 29: The ray from `(1, 2)` runs along the edge from `(4, 2)` to `(2, 2)`: that edge is ignored, and the neighbours give the right parity.

### Listing 4: Convex hull by monotone chain

```python
def orient(o, a, b):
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
print(convex_hull([(2, 2), (0, 0), (1, 1), (3, 3)]))  # [(0, 0), (3, 3)]
```

- Lines 6–8: Duplicates would create zero-length edges; remove them. One or two points are their own hull.
- Lines 10–16: The stack loop: pop while the turn at the top is not strictly left.
- Lines 18–20: The same loop in both directions. The last point of each chain is the first of the other, so drop it.

## What it costs

| Operation | Best | Worst | Space | Why |
| --- | --- | --- | --- | --- |
| dot, cross, orient, segment intersection | – | `O(1)` | `O(1)` | A fixed number of multiplications and comparisons (for coordinates of bounded size). |
| shoelace area, ray casting | `Θ(n)` / `O(1)` | `Θ(n)` | `O(1)` | One pass over the edges; ray casting may stop early on a boundary hit. |
| point in convex polygon, binary search | – | `O(log n)` | `O(1)` | The triangle containing the point is found by halving. |
| monotone chain | `Θ(n log n)` | `Θ(n log n)` | `Θ(n)` | Sorting dominates (removing duplicates through a set also loses any order the input had); each chain pushes and pops each point at most once. |
| gift wrapping | – | `O(n h)` | `O(h)` | One scan of all points for each of the `h` corners. |
| diameter by rotating calipers | – | `O(n log n)` | `O(n)` | Hull, then two pointers that each go around once. |
| all pairs of segments | – | `Θ(n²)` | – | One `O(1)` test per pair. A sweep line (not covered here) detects whether any two intersect in `O(n log n)`. |

Python integers of unbounded size cost more than `O(1)` to multiply when coordinates have hundreds of digits. For machine-sized coordinates the products are effectively constant time.

## Worked examples

### Which way does the path turn, and how big is the triangle?

A path goes from `A = (1, 1)` to `B = (4, 2)` to `C = (2, 5)`. Is the turn at `B` left or right? What is the area of the triangle?

**Step 1.** Move the origin to `A`: `u = B − A = (3, 1)`, `v = C − A = (1, 4)`.

```text
· · C · ·
· · · · ·
· · · · ·
· · · · B
· A · · ·
· · · · ·
```

**Step 2.** `cross(u, v) = 3 · 4 − 1 · 1 = 11`. Positive: `C` is left of the line `AB`, so the path turns **left** at `B`.

**Step 3.** The triangle is half the parallelogram: area `= 11/2 = 5.5`.

**Step 4.** Check with the shoelace sum over `(1,1), (4,2), (2,5)`: `(1·2 − 4·1) + (4·5 − 2·2) + (2·1 − 1·5) = −2 + 16 − 3 = 11`. ✓

**Takeaway:** One number gives both the side (its sign) and the area (half its size).

### Three segment pairs

With `a = (0, 0)` and `b = (4, 0)`, decide for `cd` = `(1, −1)(1, 1)`, then `(4, 0)(4, 2)`, then `(5, 0)(7, 0)`.

**Step 1.** First pair: `d₁ = orient(a, b, c) = 4 · (−1) = −4`, `d₂ = 4`. `d₃ = orient(c, d, a)`: `d − c = (0, 2)`, `a − c = (−1, 1)`, so `0·1 − 2·(−1) = 2`, and `d₄ = −6`. Both products are negative: a **proper crossing**.

**Step 2.** Second pair: `c = b`. `d₁ = 0`, `d₂ = 8`, so the proper test fails. But `d₁ = 0` and `c = (4, 0)` is inside the box of `ab`: they **touch**.

```text
· · · · d
· · · · ·
a · · · c
highlighted (row, column): (2, 4)
```

**Step 3.** Third pair: all four orientations are 0 (one line). No endpoint of one is inside the box of the other: `x = 5` and `7` are outside `[0, 4]`, and 0 and 4 are outside `[5, 7]`. **No** intersection.

```text
array: [a, ·, ·, ·, b, c, ·, d]
```

**Takeaway:** Signs decide the general case; the box test decides everything where a sign is zero.

### Trace the monotone chain

Find the hull of A(0, 1), B(1, 3), C(2, 0), D(3, 2), E(4, 4), F(5, 1), already in sorted order.

**Step 1.** Lower chain. Push A, B. For C: orient(A, B, C) = −5, a right turn, so pop B; push C.

```text
stack, bottom to top: [A, C]
```

**Step 2.** D: orient(A, C, D) = 5, push. E: orient(C, D, E) = 0, the three are collinear, pop D; orient(A, C, E) = 10, push.

```text
stack, bottom to top: [A, C, E]
```

**Step 3.** F: orient(C, E, F) = −10, pop E; orient(A, C, F) = 5, push. Lower chain: A, C, F.

```text
stack, bottom to top: [A, C, F]
```

**Step 4.** Upper chain, from the right: push F, E, D (orient(F, E, D) = 5). C: orient(E, D, C) = 0, pop D; orient(F, E, C) = 10, push.

```text
stack, bottom to top: [F, E, C]
```

**Step 5.** B: orient(E, C, B) = −10, pop C; push B. A: orient(E, B, A) = 5, push. Upper chain: F, E, B, A.

```text
stack, bottom to top: [F, E, B, A]
```

**Step 6.** Join without the repeated ends: **A, C, F, E, B**, counterclockwise.

```text
array: [A, C, F, E, B]
```

**Takeaway:** A popped point is never needed again: it lies on or above a segment between two other input points.

## Mistakes and edge cases

### Comparing floating-point slopes

Slopes need a vertical-line special case, and different lines can round to the same float: for `k = 10⁹`, `k / (k + 1)` equals `(k - 1) / k`. Use `orient`, or a direction reduced by the gcd as a dictionary key.

### Forgetting the collinear cases

Random tests rarely produce three collinear points, grid-based test data produces them constantly. Test touching ends, overlapping and disjoint collinear segments, and repeated points.

### Shoelace without the closing edge or without order

The edge from the last vertex back to the first is part of the sum. And the vertices must be in boundary order: for an unordered point set compute the hull first.

### "All turns in the same direction means convex"

Only if the polygon is known to be simple. A five-pointed star drawn in one stroke turns left at every vertex, yet it crosses itself: the boundary winds around twice.

### Degenerate inputs

- One point, two points, all points equal: the hull has fewer than three corners, and formulas that assume a polygon must not divide by its size.
- All points collinear: the area is 0 and the hull is a segment.
- Choose and state whether the boundary counts as inside and whether touching counts as intersecting.

### Not asking about the coordinates

Ask: "Are the coordinates integers, and how large? Do collinear points on the hull count?" Then say: "I will use cross products, so everything stays in exact integer arithmetic." In fixed-width languages mention the product's size: coordinates up to `10⁹` give values up to `8 · 10¹⁸`, just inside 64 bits.

## Summary

- **Cross product:** `cross((a, b), (c, d)) = ad − bc` = base × signed height. Positive: the second vector is to the left.
- **orient(o, a, b)** = cross of `a − o` and `b − o`: left turn, right turn or collinear; also twice the triangle's signed area. Use it instead of slopes and angles.
- **Segments:** proper crossing if both orientation products are negative; otherwise some endpoint with orientation 0 must lie in the other segment's bounding box.
- **Area:** half the sum of `cross(pᵢ, pᵢ₊₁)` around a **simple** polygon; the sign gives the direction.
- **Convex hull:** sort; keep a stack that only turns left; once left to right, once right to left. `O(n log n)`, optimal.
- **On a hull** the distance from an edge rises then falls and its maximum moves one way: rotating calipers.
- **Exactness:** stay in integers (or fractions). Floats can report the wrong sign for nearly collinear points; an epsilon does not repair this in general.

### Templates

#### Orientation and segment intersection

```python
def orient(o, a, b):
    return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])

def in_box(a, b, p):
    return all(min(a[i], b[i]) <= p[i] <= max(a[i], b[i]) for i in (0, 1))

def intersect(a, b, c, d):
    d1, d2 = orient(a, b, c), orient(a, b, d)
    d3, d4 = orient(c, d, a), orient(c, d, b)
    if d1 * d2 < 0 and d3 * d4 < 0:
        return True
    return any(turn == 0 and in_box(p, q, r) for turn, p, q, r in
               ((d1, a, b, c), (d2, a, b, d), (d3, c, d, a), (d4, c, d, b)))
```

#### Monotone chain

```python
def hull(points):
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
    return out                                  # counterclockwise
```

## Practice problems

### Count the turns of a route

- Level: beginner
- Patterns: Math / number theory
- On the page: https://sanoy24.github.io/dsa-academy-site/geometry/#pr-geometry-count-turns

A route visits the integer points `path` in order. Return the pair (number of left turns, number of right turns). Going straight on or straight back is neither.

#### Examples

```text
path = [(0, 0), (2, 0), (2, 2), (4, 2), (6, 2)]
=> (1, 1)
```

- Left at (2, 0), right at (2, 2), straight at (4, 2).

#### Constraints

- `1 ≤ len(path) ≤ 10⁵`
- Consecutive points differ; coordinates are integers up to `10⁶` in size.

#### Hints

1. A turn is decided by three consecutive points.
2. No angle is needed, only a sign.
3. The sign of `orient(a, b, c)` at each inner point.

#### Brute force

Compute both headings with `atan2` and compare the angle difference, with a tolerance.

```python
from math import atan2, pi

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
    return (left, right)
```

Time: `O(n)`. Space: `O(n)` for the slices.

#### Optimized solution

One cross product per inner point, exact.

```python
def count_turns(path):
    left = right = 0
    for a, b, c in zip(path, path[1:], path[2:]):
        turn = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
        left += turn > 0
        right += turn < 0
    return (left, right)
```

Time: `O(n)`. Space: `O(n)` for the slices.

#### Why it works

`turn` is `orient(a, b, c)`, positive exactly when `c` is left of the directed line `ab`, which is what a left turn at `b` means. It is 0 both for straight on and for straight back, as required. The `atan2` version needs a tolerance that depends on the coordinate size: with coordinates near `10⁶` a real turn can be as small as about `10⁻¹³` radians, close to the rounding error. The cross product has no such limit.

### Is the polygon convex?

- Level: easy
- Patterns: Math / number theory
- On the page: https://sanoy24.github.io/dsa-academy-site/geometry/#pr-geometry-convex-polygon

The vertices of a **simple** polygon are given in order (clockwise or counterclockwise). Return `True` if the polygon is convex. Three consecutive vertices may be collinear.

#### Examples

```text
poly = [(0, 0), (4, 0), (4, 4), (0, 4)]
=> True

poly = [(0, 0), (4, 0), (2, 1), (2, 4)]
=> False
```

- The vertex (2, 1) pokes inwards.

#### Constraints

- `3 ≤ n ≤ 10⁴`
- The boundary does not touch or cross itself.

#### Hints

1. Where do the other vertices of a convex polygon lie, seen from one edge?
2. For an inward dent, what happens to the turn direction there?
3. All non-zero turns must have the same sign.

#### Brute force

For every edge, all vertices must be on one side of its line.

```python
def is_convex(poly):
    for i in range(len(poly)):
        a, b = poly[i - 1], poly[i]
        sides = [(b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])
                 for p in poly]
        if min(sides) < 0 < max(sides):
            return False
    return True
```

Time: `O(n²)`. Space: `O(n)`.

#### Optimized solution

Check the turn at every vertex.

```python
def is_convex(poly):
    signs = set()
    for i in range(len(poly)):
        o, a, b = poly[i - 2], poly[i - 1], poly[i]
        turn = (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
        if turn:
            signs.add(turn > 0)
    return len(signs) == 1
```

Time: `O(n)`. Space: `O(1)`.

#### Why it works

**Convex ⇒ one sign:** going around a convex polygon the inside is always on the same side, so every real turn goes towards it.

**One sign ⇒ convex**, for a simple polygon. Suppose it is counterclockwise and not convex. Then some edge `PQ` of its convex hull is not part of the polygon, and the boundary chain from `P` to `Q` dips inside the hull, leaving a pocket between itself and `PQ` that is **outside** the polygon. Take an end of the deepest part of the chain, measured from the line `PQ`. Near that vertex the polygon's inside covers everything on the far side of the chain, which is more than a half-plane there, so the turn is to the right. Far-away hull corners turn left, so the signs differ.

Without simplicity the claim is false (the star). That is why the constraint matters.

### Many points against one convex polygon

- Level: medium
- Patterns: Binary search
- On the page: https://sanoy24.github.io/dsa-academy-site/geometry/#pr-geometry-many-points-inside

`poly` is a strictly convex polygon (no three collinear vertices) in **counterclockwise** order. For each query point return `True` if it is inside or on the boundary.

#### Examples

```text
poly = [(0, 0), (4, 0), (6, 3), (3, 6), (0, 4)], queries = [(3, 3), (6, 4), (4, 0), (7, 3)]
=> [True, False, True, False]
```

#### Constraints

- `3 ≤ n ≤ 10⁵`
- `1 ≤ len(queries) ≤ 10⁵`
- Integer coordinates.

#### Hints

1. Testing all edges costs `O(n)` per query.
2. Draw the diagonals from vertex 0. They cut the polygon into triangles, ordered by angle.
3. First check that the point is inside the angle at vertex 0, then binary search for the last vertex that has the point on its left.

#### Brute force

Inside means: on the left of (or on) every edge.

```python
def inside_convex(poly, queries):
    def orient(o, a, b):
        return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])

    n = len(poly)
    return [all(orient(poly[i - 1], poly[i], p) >= 0 for i in range(n))
            for p in queries]
```

Time: `O(n q)`. Space: `O(q)`.

#### Optimized solution

Binary search over the triangle fan at vertex 0.

```python
def inside_convex(poly, queries):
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
    return out
```

Time: `O(q log n)`. Space: `O(q)`.

#### Why it works

The interior angle at the apex is less than 180° and contains all the polygon, so a point outside this angle is outside. Inside the angle the rays to `poly[1]`, …, `poly[n - 1]` are in strictly increasing angular order, so "p is left of or on ray `i`" is true for `i` up to some point and false afterwards: a binary search finds the last such `i`. Then `p` lies in the wedge between rays `i` and `i + 1`. Within that wedge the polygon is exactly the triangle cut off by the edge from `poly[i]` to `poly[i + 1]`, so one more test decides. A point exactly on the last ray gets `i = n − 2` and is tested against the last edge of the fan.

### Every post on the fence

- Level: hard
- Patterns: Sort first, Stack simulation
- On the page: https://sanoy24.github.io/dsa-academy-site/geometry/#pr-geometry-fence

Given distinct integer points (posts), a fence is stretched tightly around all of them. Return **all** posts that touch the fence, including those in the middle of a straight stretch, as a sorted list.

#### Examples

```text
posts = [(1, 1), (2, 2), (2, 0), (2, 4), (3, 3), (4, 2)]
=> [(1, 1), (2, 0), (2, 4), (3, 3), (4, 2)]
```

- (2, 2) is inside. (3, 3) is in the middle of an edge and counts.

#### Constraints

- `1 ≤ len(posts) ≤ 10⁵`
- All posts are distinct.

#### Hints

1. This is the convex hull, with one change.
2. Which turn value must now be kept instead of popped?
3. Pop only on a strict right turn. What happens when all posts are on one line?

#### Brute force

A post is on the fence if some line through it and another post has every post on one side.

```python
def fence(posts):
    def orient(o, a, b):
        return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])

    if len(posts) == 1:
        return list(posts)
    return sorted(p for p in posts
                  if any(all(orient(p, q, r) >= 0 for r in posts)
                         for q in posts if q != p))
```

Time: `O(n³)`. Space: `O(n)`.

#### Optimized solution

Monotone chain popping only on right turns; a set removes repeats.

```python
def fence(posts):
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
    return sorted(on_fence)
```

Time: `O(n log n)`. Space: `O(n)`.

#### Why it works

With `< 0`, the stack turns left or goes straight, and by the proof in the text (with "strictly above" for popped points) it follows the lower hull. A point popped on a strict right turn lies strictly above a segment between two input points, so it is not on the lower boundary. So a point lying **on** the lower boundary is never popped from the lower chain. The same holds for the upper chain and the upper boundary.

A vertical edge on the left needs a closer look. Among points with the same `x`, sorted order goes bottom to top, so the lower chain first climbs that edge and then pops all but its bottom point. Those points lie directly above the bottom one, so they belong to the upper chain, which walks down the edge at its end and keeps them all. A vertical edge on the right is the mirror case: the lower chain keeps it. So the union of both chains is complete.

### The farthest pair of points

- Level: interview
- Patterns: Sort first, Two pointers
- On the page: https://sanoy24.github.io/dsa-academy-site/geometry/#pr-geometry-farthest-pair

Return the largest **squared** distance between two of the given integer points.

#### Examples

```text
points = [(0, 0), (3, 4), (1, 1), (5, 0), (2, 3)]
=> 25
```

#### Constraints

- `1 ≤ len(points) ≤ 10⁵`
- Coordinates up to `10⁶` in size.

#### Hints

1. Can a point strictly inside the hull belong to the farthest pair?
2. On the hull, take one edge. Which vertex is farthest from its line, and where is that vertex for the next edge?
3. Keep a second index that only moves forward, and compare both ends of the edge with the farthest vertex.

#### Brute force

All pairs.

```python
def farthest(points):
    return max((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2
               for a in points for b in points)
```

Time: `O(n²)`. Space: `O(1)`.

#### Optimized solution

Hull, then rotating calipers.

```python
def farthest(points):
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
    return best
```

Time: `O(n log n)`. Space: `O(n)`.

#### Why it works

**Only corners matter.** For a fixed point, the distance along a segment is largest at one of its ends, so a farthest partner can always be pushed out to a hull corner.

**Every candidate is seen.** Let `P, Q` be a farthest pair. The lines through `P` and through `Q` perpendicular to `PQ` have the whole hull between them, or some point would be farther. Rotate both lines together, keeping them in contact, until one lies along a hull edge `e`; say it is the line at `P`, so `P` is an end of `e`. The other line is parallel to `e` and still touches `Q`: so `Q` is a vertex **farthest from the line of** `e`. The loop visits every edge with its farthest vertex, including the second one when a parallel edge gives two.

**Cost.** Height above the edge rises then falls around the hull, so climbing finds the maximum, and the maximum only moves forward from edge to edge. `j` goes around about once: `O(h)`.

Next chapter: [Meet in the Middle](https://sanoy24.github.io/dsa-academy-site/meet-in-the-middle/index.md)
