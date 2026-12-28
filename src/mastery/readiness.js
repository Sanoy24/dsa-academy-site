// The interview-readiness score: five kinds of evidence, 100 points, and conditions that no
// amount of points can replace. Pure, so the page, the rubric text and Node checks agree.
import { paperResult } from './exam-score.js';

const TARGET = { drill: 40, solved: 100, timed: 10 };
const EXAM_DAYS = 90;
const HARD_ENOUGH = new Set(['medium', 'hard', 'interview']);
const share = (a, b) => (b ? Math.min(1, a / b) : 0);

export const BANDS = [
  { from: 85, name: 'Interview ready', note: 'Keep it warm with timed rounds and the revision plan.' },
  { from: 65, name: 'Nearly ready', note: 'The base is there. Close the gaps below, mostly under time pressure.' },
  { from: 40, name: 'Developing', note: 'You know a good part of the material. Widen it, and practise on unseen problems.' },
  { from: 0, name: 'Building foundations', note: 'Work through the essential chapters in order. The score will follow.' },
];

/**
 * @param {{ report: ReturnType<import('./analysis.js').analyze>, state: import('../core/progress.js').State,
 *   problems: { id: string, chapter: string, level: string, patterns: string[] }[], patternCount: number, now?: number }} input
 * @returns {{ score: number, band: typeof BANDS[number], held: boolean,
 *   parts: { id: string, title: string, max: number, points: number, rule: string, detail: string, href: string, action: string }[],
 *   conditions: { ok: boolean, text: string }[] }}
 */
export function readiness({ report, state, problems, patternCount, now = Date.now() }) {
  const essential = report.chapters.filter((c) => c.label === 'essential');
  const mastered = essential.filter((c) => c.status === 'mastered').length;

  const drilled = report.patterns.reduce((n, p) => n + p.drilled, 0);
  const recognised = report.patterns.reduce((n, p) => n + p.right, 0);

  // Solved after reading the solution is not counted. Records without `help` are older, or problems the reader judged: they count.
  const marked = problems.filter((p) => HARD_ENOUGH.has(p.level) && state.chapters[p.chapter]?.problems[p.id]?.status === 'solved');
  const solved = marked.filter((p) => state.chapters[p.chapter].problems[p.id].help !== 'solution');
  const helped = marked.length - solved.length;
  const covered = new Set(solved.flatMap((p) => p.patterns)).size;

  // The latest timed problems only: old rounds say little about today.
  const timed = report.sessions.flatMap((s) => s.items).slice(0, TARGET.timed);
  const inTime = timed.filter((i) => i.outcome === 'solved').length;

  const written = paperResult(state, 'written'), coding = paperResult(state, 'coding');
  const fresh = (r) => !!r?.passed && now - r.at <= EXAM_DAYS * 86_400_000;

  const parts = [
    { id: 'knowledge', title: 'Essential chapters mastered', max: 25, value: share(mastered, essential.length),
      rule: `The share of the ${essential.length} essential chapters whose check is passed and whose mastery challenge is solved.`,
      detail: `${mastered} of ${essential.length} chapters`, href: '#dashboard', action: 'Continue with the next chapter' },
    { id: 'patterns', title: 'Pattern recognition', max: 15, value: share(recognised, Math.max(drilled, TARGET.drill)),
      rule: `Your accuracy in the pattern drill. Full points need at least ${TARGET.drill} different problems.`,
      detail: drilled ? `${recognised} right of ${drilled} drilled` : 'no drill rounds yet', href: '#pattern-drill', action: 'Do a pattern drill' },
    { id: 'solving', title: 'Problem solving', max: 20, value: (share(solved.length, TARGET.solved) + share(covered, patternCount)) / 2,
      rule: `Problems of medium level or harder marked solved. Half the points are for number, up to ${TARGET.solved}, and half for how many of the ${patternCount} patterns they cover. A problem solved after reading its solution does not count until you solve it again without it.`,
      detail: `${solved.length} solved · ${covered} of ${patternCount} patterns${helped ? ` · ${helped} more after reading the solution` : ''}`, href: '#practice', action: 'Solve problems in a pattern you have not covered' },
    { id: 'timed', title: 'Solving against the clock', max: 15, value: share(inTime, TARGET.timed),
      rule: `Problems solved among your latest ${TARGET.timed} in interview mode and the timed assessments. With fewer than ${TARGET.timed}, the missing ones count as not solved.`,
      detail: timed.length ? `${inTime} of the latest ${timed.length}` : 'no timed rounds yet', href: '#timed-assessments', action: 'Take a timed assessment' },
    { id: 'exam', title: 'Final exam', max: 25, value: ((written ? share(written.right, written.of) : 0) + (coding ? share(coding.right, coding.of) : 0)) / 2,
      rule: 'Your latest result in each paper. The written and the coding paper count equally.',
      detail: [written ? `written ${written.right} of ${written.of}` : 'written paper not taken', coding ? `coding ${coding.right} of ${coding.of}` : 'coding paper not taken'].join(' · '), href: '#final-exam', action: 'Take the final exam' },
  ].map(({ value, ...p }) => ({ ...p, points: Math.round(p.max * value * 10) / 10 }));

  // Rounded down, so a band is never reached by rounding.
  const score = Math.floor(parts.reduce((n, p) => n + p.points, 0) + 1e-9);
  const conditions = [
    { ok: fresh(written), text: `Written paper passed in the last ${EXAM_DAYS} days` },
    { ok: fresh(coding), text: `Coding paper passed in the last ${EXAM_DAYS} days` },
    { ok: inTime >= 6, text: 'At least 6 of your latest 10 timed problems solved' },
  ];
  const earned = BANDS.findIndex((b) => score >= b.from);
  const held = earned === 0 && conditions.some((c) => !c.ok);
  return { score, band: BANDS[held ? 1 : earned], held, parts, conditions };
}
