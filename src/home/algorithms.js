// The real computations behind the home page scene. Pure data, no drawing.
// One set of N values plays every part: value i is node i of a balanced search tree, bar i of
// the sort, and item i of the sorted list that binary search cuts down.
export const N = 1023; // 2^10 − 1: a perfect tree of 10 levels

/** Small seeded generator, so every visit shows the same shuffle. */
export function random(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Balanced search tree over 0…N−1, laid out on nested spheres: each subtree owns a patch of the sphere. */
export function buildTree() {
  const parent = new Int16Array(N).fill(-1), depth = new Uint8Array(N), pos = new Float32Array(N * 3);
  const place = (lo, hi, d, up, y0, y1, a0, a1) => {
    if (lo > hi) return;
    const mid = (lo + hi) >> 1, y = (y0 + y1) / 2, a = (a0 + a1) / 2, ring = Math.sqrt(1 - y * y), r = (d / 9) ** 0.85;
    const turn = a + 2.4 * y + 1.1 * r; // a twist, so the borders between subtrees never line up into a gap
    parent[mid] = up; depth[mid] = d;
    pos.set([Math.cos(turn) * ring * r, y * r, Math.sin(turn) * ring * r], mid * 3);
    if ((a1 - a0) * ring > (y1 - y0) / Math.max(ring, 0.2)) {
      place(lo, mid - 1, d + 1, mid, y0, y1, a0, a); place(mid + 1, hi, d + 1, mid, y0, y1, a, a1);
    } else {
      place(lo, mid - 1, d + 1, mid, y0, y, a0, a1); place(mid + 1, hi, d + 1, mid, y, y1, a0, a1);
    }
  };
  place(0, N - 1, 0, -1, -1, 1, 0, 2 * Math.PI);
  return { parent, depth, pos };
}

/** Bottom-up merge sort of a shuffle. slots[p][v] = where value v is after p passes;
 *  compared[p][s] = comparisons made once pass p has written slots 0…s−1 (all earlier passes included). */
export function recordMergeSort(seed = 7) {
  const rnd = random(seed);
  let a = Array.from({ length: N }, (_, i) => i);
  for (let i = N - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  const where = (arr) => { const s = new Int16Array(N); arr.forEach((v, i) => { s[v] = i; }); return s; };
  const slots = [where(a)], compared = [new Int32Array(N + 1)];
  let count = 0;
  for (let w = 1; w < N; w *= 2) {
    const out = [], c = new Int32Array(N + 1);
    c[0] = count;
    for (let lo = 0; lo < N; lo += 2 * w) {
      const mid = Math.min(lo + w, N), hi = Math.min(lo + 2 * w, N);
      let i = lo, j = mid;
      while (i < mid || j < hi) {
        if (i < mid && j < hi) { count++; out.push(a[i] <= a[j] ? a[i++] : a[j++]); }
        else out.push(i < mid ? a[i++] : a[j++]);
        c[out.length] = count;
      }
    }
    a = out;
    slots.push(where(a)); compared.push(c);
  }
  return { slots, compared, passes: slots.length - 1, total: count, sorted: a.every((v, i) => v === i) };
}

/** Every range binary search looks at on the way to `target`. */
export function recordSearch(target) {
  const looks = [];
  let lo = 0, hi = N - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    looks.push({ lo, hi, mid });
    if (mid === target) break;
    if (mid < target) lo = mid + 1; else hi = mid - 1;
  }
  return looks;
}
