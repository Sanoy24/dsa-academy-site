// Lazy chapter loading: a chapter file is imported only when it is opened, then cached.
// Each load is validated against the schema; problems are returned for the author banner.
import { CHAPTERS, PATTERNS, chapterById } from '../data/curriculum.js';
import { validateChapter } from '../content/schema.js';

const cache = new Map();
const ctx = { chapterIds: new Set(CHAPTERS.map((c) => c.id)), patternIds: new Set(PATTERNS.map((p) => p.id)) };

/** @returns {Promise<{ chapter: import('../content/schema.js').Chapter, problems: string[] }>} */
export function loadChapter(id) {
  if (!cache.has(id)) {
    const p = import(`../content/chapters/${id}.js`).then((m) => ({
      chapter: m.default,
      problems: validateChapter(m.default, { ...ctx, prereqs: chapterById.get(id)?.prereqs }),
    }));
    p.catch(() => cache.delete(id));   // a failed load can be retried
    cache.set(id, p);
  }
  return cache.get(id);
}
