// Weakness analysis: turns the whole progress state into per-part, per-pattern and per-chapter
// findings. Pure (no DOM, no storage) so the report, the revision plan and Node checks share it.

import { redoList } from '../revision/redo.js';

/** A chapter needs work when fewer than this share of its answers are right. */
export const FIX_BELOW = 0.8;
/** A flashcard is shaky once its SM-2 ease has fallen this low, or it was just forgotten. */
const SHAKY_EF = 2.0;
const MIN_ANSWERS = 3;

/** Questions missed per chapter in the latest written exam, unless that chapter's check was retaken and passed since. */
function examMisses(state, status) {
  const paper = state.chapters['final-exam']?.quiz.answers.written?.choice;
  const out = new Map();
  for (const id of Array.isArray(paper?.missed) ? paper.missed : []) {
    if ((state.chapters[id]?.quizResetAt ?? 0) > paper.at && status(id) === 'mastered') continue;
    out.set(id, (out.get(id) ?? 0) + 1);
  }
  return out;
}

const isShaky = (card) => card.ef <= SHAKY_EF || card.reps === 0;

/**
 * @param {{ state: import('../core/progress.js').State, chapters: { id: string, part: string, label: string, kind: string }[],
 *   problems: { id: string, chapter: string, title: string, level: string, patterns: string[] }[], status: (id: string) => string }} input
 */
export function analyze({ state, chapters, problems, status }) {
  const lessons = chapters.filter((c) => c.kind === 'lesson');
  const sessions = Object.values(state.sessions ?? {}).sort((a, b) => b.at - a.at);

  // Latest result per problem in timed rounds: a later success clears an earlier miss.
  const timed = new Map();
  for (const s of [...sessions].reverse()) for (const i of s.items) timed.set(i.problem, i);

  const exam = examMisses(state, status);
  const findings = lessons.map((c, order) => {
    const r = state.chapters[c.id];
    const answers = Object.values(r?.quiz.answers ?? {});
    const answered = answers.length, correct = answers.filter((a) => a.ok).length;
    const review = Object.entries(r?.problems ?? {}).filter(([, p]) => p.status === 'review').map(([id, p]) => ({ id, title: p.title ?? id }));
    const solved = Object.values(r?.problems ?? {}).filter((p) => p.status === 'solved').length;
    const cards = Object.values(r?.cards ?? {});
    const shaky = cards.filter(isShaky).length;
    const missed = [...timed.values()].filter((i) => i.chapter === c.id && i.outcome !== 'solved' && !['solved', 'review'].includes(r?.problems?.[i.problem]?.status)).length;   // 'review' is counted above
    const low = answered >= MIN_ANSWERS && correct / answered < FIX_BELOW;

    const reasons = [];
    if (low) reasons.push(`${correct} of ${answered} answers correct`);
    if (review.length) reasons.push(`${review.length} ${review.length === 1 ? 'problem' : 'problems'} marked for review`);
    if (missed) reasons.push(`${missed} missed against the clock`);
    const examMissed = exam.get(c.id) ?? 0;
    if (examMissed) reasons.push(`missed ${examMissed} in the final exam`);
    if (shaky >= 2) reasons.push(`${shaky} shaky flashcards`);
    // Wrong answers weigh most: they are the direct evidence of a gap in understanding.
    const severity = (low ? 10 * (FIX_BELOW - correct / answered) + 2 : 0) + review.length + missed + 2 * examMissed + (shaky >= 2 ? shaky / 4 : 0);

    return { id: c.id, part: c.part, label: c.label, order, status: status(c.id), answered, correct, solved, review, shaky, cards: cards.length, reasons, severity, updatedAt: r?.updatedAt ?? 0 };
  });

  const parts = new Map();
  for (const f of findings) {
    const p = parts.get(f.part) ?? parts.set(f.part, { id: f.part, lessons: 0, mastered: 0, started: 0, answered: 0, correct: 0, solved: 0 }).get(f.part);
    p.lessons++;
    if (f.status === 'mastered') p.mastered++;
    else if (f.status === 'started') p.started++;
    p.answered += f.answered;
    p.correct += f.correct;
    p.solved += f.solved;
  }

  return {
    chapters: findings,
    parts: [...parts.values()],
    weak: findings.filter((f) => f.reasons.length).sort((a, b) => b.severity - a.severity || a.order - b.order),
    patterns: patternStats(state, problems),
    redos: redoList(state, problems),
    sessions,
  };
}

/**
 * Per pattern: the latest drill answer on each problem, and problem statuses. A problem counts
 * under every pattern it is tagged with; a drill answer under its first (the one the drill asks).
 */
export function patternStats(state, problems) {
  const drill = state.chapters['pattern-drill']?.quiz.answers ?? {};
  const stats = new Map();
  const of = (id) => stats.get(id) ?? stats.set(id, { id, drilled: 0, right: 0, solved: 0, review: 0, total: 0 }).get(id);
  for (const p of problems) {
    if (!p.patterns.length) continue;
    const answer = drill[p.id];
    if (answer) { const s = of(p.patterns[0]); s.drilled++; if (answer.ok) s.right++; }
    const status = state.chapters[p.chapter]?.problems[p.id]?.status;
    for (const id of p.patterns) {
      const s = of(id);
      s.total++;
      if (status === 'solved') s.solved++;
      if (status === 'review') s.review++;
    }
  }
  return [...stats.values()];
}
