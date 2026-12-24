// Mixed challenge sets: fixed sets of five problems from five different places, with pattern
// tags hidden. Sets are built from the problem index the same way every time, and progress is
// the ordinary per-problem status, so nothing new is stored.
import { el } from '../core/dom.js';
import { disclosure, sectionHead } from '../ui/kit.js';
import { renderProblem } from '../practice/problem.js';
import { loadChapter } from '../core/loader.js';
import { progress } from '../core/progress.js';
import { optionOrder } from '../quiz/quiz.js';
import { PROBLEMS } from '../views/practice.js';
import { chapterById } from '../data/curriculum.js';
import { masteryPage } from './page.js';

/**
 * `count` sets; each set takes one problem per level in `levels`, every one from a different
 * group. No problem appears in two sets.
 * @param {typeof PROBLEMS} pool
 * @param {{ count: number, levels: string[], group: (p: any) => string, seed: string }} opts
 */
export function buildSets(pool, { count, levels, group, seed }) {
  const byLevel = new Map(levels.map((l) => {
    const list = pool.filter((p) => p.level === l);
    return [l, optionOrder(list.length, `${seed}/${l}`).map((i) => list[i])];
  }));
  const used = new Set();
  const sets = [];
  for (let n = 0; n < count; n++) {
    const set = [], groups = new Set();
    for (const level of levels) {
      const p = byLevel.get(level).find((x) => !used.has(x.id) && !groups.has(group(x)));
      if (!p) return sets;
      used.add(p.id);
      groups.add(group(p));
      set.push(p);
    }
    sets.push(set);
  }
  return sets;
}

const usable = () => PROBLEMS.filter((p) => p.hasTests && !p.challenge && chapterById.get(p.chapter).part !== 'interview');

export const mixedSets = () => buildSets(usable(), { count: 12, levels: ['easy', 'medium', 'medium', 'hard', 'interview'], group: (p) => chapterById.get(p.chapter).part, seed: 'mixed' });
export const advancedSets = () => buildSets(usable().filter((p) => chapterById.get(p.chapter).label === 'advanced'), { count: 4, levels: ['medium', 'hard', 'hard', 'interview', 'interview'], group: (p) => p.chapter, seed: 'advanced' });

const solved = (p) => progress.problem(p.chapter, p.id) === 'solved';

export function renderChallenges() {
  const counters = [];
  const sets = (list, name) => el('div', { class: 'problem-list' }, list.map((set, n) => {
    const count = el('span', { class: 'mono topic-detail' });
    counters.push(() => { count.textContent = `${set.filter(solved).length}/${set.length} solved`; });
    const body = el('div', { class: 'problem-list' });
    const d = disclosure({ summary: el('span', { class: 'set-summary' }, el('strong', {}, `${name} ${n + 1}`), count), body, className: 'problem' });
    let loading = false;
    d.addEventListener('toggle', async () => {
      if (!d.open || loading || d.dataset.built) return;
      loading = true;
      body.replaceChildren(el('p', { class: 'muted-p', role: 'status' }, 'Loading the problems…'));
      try {
        const full = await Promise.all(set.map(async (p) => {
          const { chapter } = await loadChapter(p.chapter);
          return chapter.problems.find((x) => x.id === p.id);
        }));
        // Tags stripped: naming the pattern is part of the challenge.
        body.replaceChildren(...full.map((p, i) => renderProblem({ ...p, patterns: [] }, { chapterId: set[i].chapter })));
        d.dataset.built = '1';
      } catch (e) {
        console.error(e);
        body.replaceChildren(el('p', { class: 'muted-p' }, 'These problems could not load. Close the set and open it again.'));
      }
      loading = false;
    });
    return d;
  }));

  const node = masteryPage('mixed-challenges', { title: 'Mixed challenge sets', dek: 'Five problems from five different corners of the course, with no pattern tags. Nothing tells you which chapter you are in, just as in an interview.' },
    el('section', { class: 'dash-section' },
      sectionHead('Across every part', 'Mixed sets'),
      el('p', { class: 'section-note' }, 'Each set goes from easy to interview level. Allow about an hour, and finish one before opening the next.'),
      sets(mixedSets(), 'Set')),
    el('section', { class: 'dash-section' },
      sectionHead('Advanced/Optional topics', 'Advanced sets'),
      el('p', { class: 'section-note' }, 'Harder sets drawn only from the advanced chapters. Skip these until the mixed sets feel manageable.'),
      sets(advancedSets(), 'Advanced set')));
  const sync = () => counters.forEach((fn) => fn());
  sync();
  return { node, destroy: progress.subscribe(sync) };
}
