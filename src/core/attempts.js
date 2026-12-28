// Honest attempts: what help the reader used on a problem, how long it took, and what stopped them.
// Pure (no DOM, no storage), shared by the progress store, the problem view and the readiness report.

/**
 * The latest attempt at one problem. Hints and solutions count only while the problem is unsolved:
 * reading a solution after your own code passed is study, not help.
 * @typedef {{ hints: number, solution: boolean, passed: boolean, minutes: number, nudged?: boolean,
 *   why?: string, next?: string, at: number }} Attempt
 * @typedef {'none'|'hints'|'solution'} Help
 */

export const HELP = [
  { value: 'none', label: 'On your own', solved: 'solved on your own' },
  { value: 'hints', label: 'With hints', solved: 'solved with hints' },
  { value: 'solution', label: 'After reading the solution', solved: 'solved after reading the solution' },
];
export const helpLabel = (help) => HELP.find((h) => h.value === help)?.solved ?? 'solved';

/** Minutes on one problem before the page suggests a hint. A judgement, not a measured threshold. */
export const NUDGE_MINUTES = 20;
const NEXT_MAX = 200;

/** `label` answers "What stopped you?"; `fix` and the link say what to do about it in the report. */
export const REASONS = [
  { value: 'understand', label: 'Did not understand the problem', fix: 'Before any code, work the examples by hand and restate the question in one sentence. If you cannot, the code cannot be right yet.', href: '#practice', action: 'Try it on an easy problem' },
  { value: 'pattern', label: 'Did not see the pattern', fix: 'Practise only the first step: read a problem, name the pattern, check, move on.', href: '#pattern-drill', action: 'Do a pattern drill' },
  { value: 'write', label: 'Knew the idea, could not write it', fix: 'Take the pattern’s template, close it, write it from memory, compare. Repeat tomorrow.', href: '#revision', action: 'Open the templates' },
  { value: 'bug', label: 'Bug or missed edge case', fix: 'Before you run anything, trace the empty input, a single element, and repeated values by hand.', href: '#correctness-and-invariants', action: 'Reread how to argue that code is right' },
  { value: 'slow', label: 'Too slow', fix: 'Read the limits first. They tell you which running time you need before you choose an approach.', href: '#time-complexity', action: 'Reread how to work out a running time' },
  { value: 'time', label: 'Ran out of time', fix: 'Practise with a clock, and say the simplest approach aloud in the first five minutes.', href: '#timed-assessments', action: 'Take a timed assessment' },
];
const reasonIds = new Set(REASONS.map((r) => r.value));
const helpIds = new Set(HELP.map((h) => h.value));
export const isHelp = (x) => helpIds.has(x);

export const newAttempt = () => ({ hints: 0, solution: false, passed: false, minutes: 0 });

/**
 * The help an attempt used. Without tests, opening the solution is the only way to check your own
 * answer, so it proves nothing: the reader has to say (undefined).
 * @returns {Help|undefined}
 */
export function helpOf(attempt, hasTests = true) {
  if (!attempt) return undefined;
  if (attempt.solution) return hasTests ? 'solution' : undefined;
  return attempt.hints ? 'hints' : 'none';
}

/** Help is forgotten after this many days: coming back later and solving it alone is a new attempt. */
export const FRESH_DAYS = 3;
export const isOver = (attempt, now = Date.now()) => !!attempt && now - attempt.at > FRESH_DAYS * 86_400_000;
const rank = (help) => HELP.findIndex((h) => h.value === help);
/** Less help than the recorded result, so worth recording. */
export const isBetter = (help, recorded) => !!help && !!recorded && rank(help) < rank(recorded);

/** Only known fields with the right types, so a damaged backup cannot break a page. */
export function cleanAttempt(a) {
  if (!a || typeof a !== 'object' || !(Number(a.at) > 0)) return null;
  const count = (x) => Math.max(0, Math.floor(Number(x)) || 0);
  const out = { hints: count(a.hints), solution: a.solution === true, passed: a.passed === true, minutes: count(a.minutes) };
  if (a.nudged === true) out.nudged = true;
  if (reasonIds.has(a.why)) out.why = a.why;
  if (typeof a.next === 'string' && a.next.trim()) out.next = a.next.slice(0, NEXT_MAX);
  out.at = Number(a.at);
  return out;
}

/**
 * What stopped the reader, over every problem's latest attempt. Problems since solved without help
 * no longer count, unless the latest redo went wrong. Most common first; the more recent reason wins a tie.
 * @returns {{ total: number, reasons: { value: string, count: number, last: number }[],
 *   notes: { chapter: string, problem: string, text: string, at: number }[] }}
 */
export function blockers(state) {
  const by = new Map(), notes = [];
  let total = 0;
  for (const [chapter, r] of Object.entries(state.chapters)) {
    for (const [problem, a] of Object.entries(r.attempts ?? {})) {
      const p = r.problems[problem];
      const redone = r.redos?.[problem]?.log.at(-1)?.help ?? 'none';
      if (p?.status === 'solved' && p.help === 'none' && redone === 'none') continue;
      if (a.next) notes.push({ chapter, problem, text: a.next, at: a.at });
      if (!reasonIds.has(a.why)) continue;
      total++;
      const s = by.get(a.why) ?? { value: a.why, count: 0, last: 0 };
      by.set(a.why, { ...s, count: s.count + 1, last: Math.max(s.last, a.at) });
    }
  }
  return { total, reasons: [...by.values()].sort((a, b) => b.count - a.count || b.last - a.last), notes: notes.sort((a, b) => b.at - a.at) };
}
