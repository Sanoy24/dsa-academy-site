// The course as a graph: which chapters a goal needs, found by breadth-first search backwards along
// "builds on" links, and where each chapter sits on the map. Pure data, no drawing.
import { CHAPTERS } from '../data/curriculum.js';

export const LESSONS = CHAPTERS.filter((c) => c.kind === 'lesson');
export const byId = new Map(LESSONS.map((c) => [c.id, c]));
const place = new Map(LESSONS.map((c, i) => [c.id, i]));

/** The topics most interviews draw on; a goal like any single chapter. */
export const CORE = ['asymptotic-notation', 'hash-map-patterns', 'two-pointers', 'sliding-window', 'binary-search', 'bfs', 'dfs', 'heap-patterns', 'dp-foundations'];

/**
 * @param {string[]} goals
 * @returns {{ waves: string[][], order: string[] }}  waves[k]: chapters first reached k links back from a goal.
 *   order: the same chapters in course order. That is a topological order, because every chapter
 *   comes later in the course than all it builds on (tools/check.mjs enforces it).
 */
export function pathTo(goals) {
  const seen = new Set(goals), waves = [[...goals]];
  for (;;) {
    const next = [];
    for (const id of waves.at(-1)) for (const p of byId.get(id).prereqs) if (!seen.has(p)) { seen.add(p); next.push(p); }
    if (!next.length) break;
    waves.push(next);
  }
  return { waves, order: [...seen].sort((a, b) => place.get(a) - place.get(b)) };
}

/** Level of each chapter: the longest chain of chapters under it. */
export const LEVEL = new Map();
for (const c of LESSONS) LEVEL.set(c.id, 1 + Math.max(-1, ...c.prereqs.map((p) => LEVEL.get(p))));
export const LEVELS = 1 + Math.max(...LEVEL.values());

/** Order inside each level: repeatedly move a chapter to the average place of its neighbors, so fewer lines cross. */
function arrange() {
  const rows = Array.from({ length: LEVELS }, (_, k) => LESSONS.filter((c) => LEVEL.get(c.id) === k).map((c) => c.id));
  const near = new Map(LESSONS.map((c) => [c.id, [...c.prereqs]]));
  for (const c of LESSONS) for (const p of c.prereqs) near.get(p).push(c.id);
  const at = new Map();
  const settle = () => rows.forEach((row) => row.forEach((id, i) => at.set(id, (i + 1) / (row.length + 1))));
  settle();
  for (let round = 0; round < 24; round++) {
    for (const row of rows) {
      const want = new Map(row.map((id) => [id, near.get(id).reduce((s, x) => s + at.get(x), 0) / near.get(id).length]));
      row.sort((a, b) => want.get(a) - want.get(b) || place.get(a) - place.get(b));
    }
    settle();
  }
  return at;
}
/** 0…1 across the level. */
export const ACROSS = arrange();
