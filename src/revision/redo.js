// Redo queue: a solved problem comes back after growing gaps, to be solved again from nothing.
// Pure (no DOM, no storage): progress.recordRedo() saves what nextRedo() returns.
// The queue is worked out from the solved problems, so problems solved before it existed join too.
import { dayStart } from './srs.js';
import { isHelp } from '../core/attempts.js';

/** Days before each return. Our choice: research supports spacing, not these exact numbers. */
export const GAPS = [3, 7, 21, 60];
/** Redos suggested for one day. Advice: the page lets the reader do more. */
export const DAILY = 3;
const LOG_MAX = 12;

/**
 * `step` is the gap being waited for; GAPS.length means every gap is done and the problem rests.
 * `log` holds the latest results, oldest first.
 * @typedef {{ step: number, due: number, at: number, log: { at: number, help: import('../core/attempts.js').Help }[] }} RedoState
 * @typedef {{ id: string, chapter: string, title: string, level: string, pattern: string, step: number, due: number }} Redo
 */

/** The step after a redo: alone → the next gap; with hints → the same gap; solution needed → the first. */
export const stepAfter = (step, help) => help === 'none' ? Math.min(step + 1, GAPS.length) : help === 'hints' ? Math.min(step, GAPS.length - 1) : 0;

/** @param {RedoState|null} redo  @param {import('../core/attempts.js').Help} help  @returns {RedoState} */
export function nextRedo(redo, help, now = Date.now()) {
  const step = stepAfter(redo?.step ?? 0, help);
  return { step, due: dayStart(now, GAPS[step] ?? 0), at: now, log: [...(redo?.log ?? []), { at: now, help }].slice(-LOG_MAX) };
}

/** How the latest redo went, or undefined. */
export const lastRedo = (redo) => redo?.log.at(-1)?.help;

/** Every solved problem still in the queue, due or not, the earliest first. @returns {Redo[]} */
export function redoList(state, problems) {
  const out = [];
  for (const p of problems) {
    const r = state.chapters[p.chapter], solved = r?.problems?.[p.id];
    if (solved?.status !== 'solved') continue;
    const redo = r.redos?.[p.id];
    const step = redo?.step ?? 0;
    if (step >= GAPS.length) continue;
    // Never sooner than the first gap after it was last solved, in a lesson or against the clock.
    const due = Math.max(redo?.due ?? 0, dayStart(solved.at || 0, GAPS[0]));
    out.push({ id: p.id, chapter: p.chapter, title: p.title, level: p.level, pattern: p.patterns[0] ?? '', step, due });
  }
  return out.sort((a, b) => a.due - b.due);   // stable: course order breaks ties
}

/** Redos finished today, and the pattern of the latest one. */
export function doneToday(state, problems, now = Date.now()) {
  const from = dayStart(now, 0);
  let count = 0, last = 0, pattern = '';
  for (const p of problems) {
    for (const x of state.chapters[p.chapter]?.redos?.[p.id]?.log ?? []) {
      if (x.at < from) continue;
      count++;
      if (x.at >= last) { last = x.at; pattern = p.patterns[0] ?? ''; }
    }
  }
  return { count, pattern };
}

/** Redos of the last `days` days, and how many were solved without help. */
export function redoScore(state, now = Date.now(), days = 30) {
  const from = dayStart(now, 1 - days);
  const log = Object.values(state.chapters).flatMap((r) => Object.values(r.redos ?? {})).flatMap((r) => r.log).filter((x) => x.at >= from);
  return { alone: log.filter((x) => x.help === 'none').length, total: log.length };
}

/**
 * The next `n` redos due at `now`: the most overdue first, but not the same pattern twice in a row
 * while another pattern is waiting.
 * @param {Redo[]} list  from redoList (earliest first)
 * @param {{ now?: number, n?: number, after?: string }} [opts]  after: the pattern just practised
 */
export function pickRedos(list, { now = Date.now(), n = DAILY, after = '' } = {}) {
  const due = list.filter((x) => x.due <= now), out = [];
  while (out.length < n && due.length) {
    const other = due.findIndex((x) => !x.pattern || x.pattern !== after);
    const [next] = due.splice(Math.max(other, 0), 1);
    out.push(next);
    after = next.pattern;
  }
  return out;
}

/** Only known fields with the right types, so a damaged backup cannot break a page. */
export function cleanRedo(r) {
  if (!r || typeof r !== 'object' || !(Number(r.at) > 0) || !Number.isFinite(Number(r.due))) return null;
  const step = Math.min(GAPS.length, Math.max(0, Math.floor(Number(r.step)) || 0));
  const log = (Array.isArray(r.log) ? r.log : []).filter((x) => Number(x?.at) > 0 && isHelp(x.help)).map((x) => ({ at: Number(x.at), help: x.help })).slice(-LOG_MAX);
  return { step, due: Number(r.due), at: Number(r.at), log };
}
