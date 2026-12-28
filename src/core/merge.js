// Pure merge rules for progress from two places (another device, or a backup). Merging field by
// field matters: merely opening a chapter on a second device must not discard the answers given on
// the first. Removals (retake, "not started", full reset) leave a timestamp so they stay removed.

/** Newest entry per key; entries at or before the key's removal time are dropped. */
function newest(a = {}, b = {}, removedAt = () => 0) {
  const out = {};
  for (const src of [a, b]) {
    for (const [k, v] of Object.entries(src)) if (v.at > removedAt(k) && !(out[k]?.at >= v.at)) out[k] = v;
  }
  return out;
}

/** The newest `max` interview sessions, keyed by start time. */
export const latestSessions = (sessions, max = 30) =>
  Object.fromEntries(Object.entries(sessions).sort(([a], [b]) => Number(b) - Number(a)).slice(0, max));

export function mergeRecord(a, b) {
  if (!a) return b;
  if (!b) return a;
  const [older, newer] = a.updatedAt > b.updatedAt ? [b, a] : [a, b];
  const cleared = { ...older.cleared };
  for (const [k, at] of Object.entries(newer.cleared ?? {})) cleared[k] = Math.max(at, cleared[k] ?? 0);
  const quizResetAt = Math.max(a.quizResetAt ?? 0, b.quizResetAt ?? 0);
  return {
    visitedAt: Math.max(a.visitedAt, b.visitedAt),
    updatedAt: newer.updatedAt,
    sections: { total: newer.sections.total || older.sections.total, seen: [...new Set([...older.sections.seen, ...newer.sections.seen])] },
    quiz: { total: newer.quiz.total || older.quiz.total, answers: newest(older.quiz.answers, newer.quiz.answers, () => quizResetAt) },
    quizResetAt,
    challenge: newer.challenge ?? older.challenge,
    problems: newest(older.problems, newer.problems, (k) => cleared[k] ?? 0),
    cleared,
    cards: newest(older.cards, newer.cards),
    attempts: newest(older.attempts, newer.attempts, (k) => cleared[k] ?? 0),
    redos: newest(older.redos, newer.redos, (k) => cleared[k] ?? 0),
  };
}

/** Two whole states. Anything from before the latest full reset is left behind. */
export function mergeState(a, b) {
  const resetAt = Math.max(a.resetAt ?? 0, b.resetAt ?? 0);
  const out = { v: 1, chapters: {}, days: {}, sessions: {}, last: null, updatedAt: Math.max(a.updatedAt, b.updatedAt), resetAt };
  const [older, newer] = a.updatedAt > b.updatedAt ? [b, a] : [a, b];
  out.last = newer.last ?? older.last;
  for (const s of [older, newer]) {
    if ((s.resetAt ?? 0) < resetAt && s.updatedAt <= resetAt) continue;
    for (const [d, c] of Object.entries(s.days)) out.days[d] = Math.max(out.days[d] ?? 0, c);
  }
  out.sessions = latestSessions(Object.fromEntries(Object.entries({ ...a.sessions, ...b.sessions }).filter(([at]) => Number(at) > resetAt)));
  for (const id of new Set([...Object.keys(a.chapters), ...Object.keys(b.chapters)])) {
    const [x, y] = [a.chapters[id], b.chapters[id]].map((r) => (r && (!resetAt || r.updatedAt > resetAt) ? r : undefined));
    const merged = mergeRecord(x, y);
    if (merged) out.chapters[id] = merged;
  }
  return out;
}
