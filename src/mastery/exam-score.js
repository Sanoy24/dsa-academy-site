// Marking rules of the final exam, and access to its saved results. Pure apart from its inputs,
// so Node checks can run it. A result is saved as the answer to "question" written or coding of
// the chapter final-exam, so it syncs, merges and exports like any other answer.
import { chapterById } from '../data/curriculum.js';
import { isCorrect } from '../quiz/quiz.js';

export const PASS = { core: 0.8, part: 0.5, coding: 2 };

/**
 * Only essential questions decide the result; advanced ones are reported separately.
 * @returns {{ right: number, of: number, advanced: { right: number, of: number },
 *   parts: Record<string, { right: number, of: number }>, missed: string[], passed: boolean }}
 */
export function markWritten(questions, answers) {
  const core = { right: 0, of: 0 }, advanced = { right: 0, of: 0 }, parts = {}, missed = [];
  for (const q of questions) {
    const { label, part } = chapterById.get(q.chapter);
    const ok = isCorrect(q, answers[q.id]);
    const buckets = label === 'advanced' ? [advanced] : [core, (parts[part] ??= { right: 0, of: 0 })];
    for (const b of buckets) { b.of++; if (ok) b.right++; }
    if (!ok) missed.push(q.chapter);
  }
  const passed = core.right / core.of >= PASS.core && Object.values(parts).every((p) => p.right / p.of >= PASS.part);
  return { ...core, advanced, parts, missed, passed };
}

export const markCoding = (items) => {
  const right = items.filter((i) => i.solved).length;
  return { right, of: items.length, passed: right >= PASS.coding };
};

/** The latest saved result of a paper, or null. Checked, because a backup file can hold anything. */
export function paperResult(state, paper) {
  const r = state.chapters['final-exam']?.quiz.answers[paper]?.choice;
  return r && r.of > 0 && r.right >= 0 && r.at > 0 && Array.isArray(r.history)
    && (paper === 'written' ? r.answers && r.parts && r.advanced : Array.isArray(r.items)) ? r : null;
}
