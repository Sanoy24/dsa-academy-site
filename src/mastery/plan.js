// Long-term revision plan: spreads the work that analysis.js found over dated study sessions.
// Pure function of the analysis, the reader's choices and today's date, so it is rebuilt from
// the latest results every time and never goes stale.

import { DAILY, GAPS, pickRedos } from '../revision/redo.js';

const CARD_MINUTES = 10;
const COST = { fix: 30, resolve: 20, learn: 50, recall: 15, drill: 10, redo: 15 };
/** A repaired chapter is recalled again this many days later (expanding spacing). */
const SPACING = [3, 10];

const addDays = (date, n) => { const d = new Date(date); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + n); return d; };
const dayGap = (a, b) => Math.round((b - a) / 86_400_000);

/**
 * @param {ReturnType<import('./analysis.js').analyze>} report
 * @param {{ weeks: number, days: number, minutes: number }} opts  days = sessions per week
 * @param {Date} today
 * @returns {{ weeks: { sessions: { date: Date, tasks: Task[] }[] }[], left: number }}
 * @typedef {{ kind: 'cards'|'redo'|'fix'|'resolve'|'learn'|'recall'|'drill'|'test'|'mixed', chapter?: string, detail?: string, minutes: number }} Task
 */
export function buildPlan(report, { weeks, days, minutes }, today = new Date()) {
  const start = addDays(today, 0);
  const sessions = [];
  for (let w = 0; w < weeks; w++) {
    for (let d = 0; d < days; d++) sessions.push({ date: addDays(start, w * 7 + Math.floor((d * 7) / days)), week: w, last: d === days - 1, tasks: [], used: 0 });
  }

  const add = (s, task) => { s.tasks.push(task); s.used += task.minutes; };
  // A task longer than what is left still fits a session that has nothing but cards in it.
  const fits = (s, cost) => s.used + cost <= minutes || s.used <= CARD_MINUTES;

  // 1. Fixed rhythm: cards first every session, then a weekly drill and a timed or mixed set.
  for (const s of sessions) {
    add(s, { kind: 'cards', minutes: CARD_MINUTES });
    if (!s.last) continue;
    // Every other week a mixed set, if the session is long enough for one.
    const big = s.week % 2 && minutes >= 60 ? { kind: 'mixed', minutes: 50 } : { kind: 'test', minutes: minutes >= 90 ? 60 : 30 };
    // A timed round that fills the session replaces that day's cards: it cannot be interrupted.
    if (big.minutes + CARD_MINUTES > minutes) { s.tasks.length = 0; s.used = 0; }
    add(s, big);
    if (s.used + COST.drill <= minutes) add(s, { kind: 'drill', minutes: COST.drill });
  }

  // 2. Solved problems that are due again, on the redo queue's own dates (revision/redo.js). A
  //    long session has room for redos and a new chapter; shorter ones take turns, so redos never
  //    crowd out new work. The plan assumes each one goes well; it is rebuilt from what really happened.
  let waiting = report.redos ?? [], justRedone = false;
  const both = minutes >= CARD_MINUTES + COST.redo + COST.learn;
  for (const s of sessions) {
    const room = both ? minutes - COST.learn : justRedone ? 0 : minutes;
    const n = Math.min(DAILY, Math.floor((room - s.used) / COST.redo));
    const picked = n > 0 ? pickRedos(waiting, { now: s.date.getTime(), n }) : [];
    justRedone = picked.length > 0;
    if (!picked.length) continue;
    add(s, { kind: 'redo', detail: picked.map((x) => x.title).join(', '), minutes: picked.length * COST.redo });
    waiting = waiting.filter((x) => !picked.includes(x))
      .concat(picked.filter((x) => x.step + 1 < GAPS.length).map((x) => ({ ...x, step: x.step + 1, due: addDays(s.date, GAPS[x.step + 1]).getTime() })))
      .sort((a, b) => a.due - b.due);
  }

  // 3. One-off work, most urgent first: repair weak chapters, redo flagged problems, then
  //    finish essential chapters in course order.
  const queue = [
    ...report.weak.map((f) => ({ kind: 'fix', chapter: f.id, detail: f.reasons.join(', '), minutes: COST.fix })),
    ...report.weak.flatMap((f) => f.review.map((p) => ({ kind: 'resolve', chapter: f.id, detail: p.title, minutes: COST.resolve }))),
    ...report.chapters.filter((f) => f.label === 'essential' && f.status !== 'mastered' && !f.reasons.length)
      .map((f) => ({ kind: 'learn', chapter: f.id, detail: f.status === 'started' ? 'finish it and pass the mastery check' : 'read it and pass the mastery check', minutes: COST.learn })),
  ];
  const recalls = [];   // { after: Date, task }
  let next = 0;
  for (const s of sessions) {
    for (let i = 0; i < recalls.length;) {
      if (recalls[i].after <= s.date && fits(s, COST.recall)) add(s, recalls.splice(i, 1)[0].task);
      else i++;
    }
    while (next < queue.length && fits(s, queue[next].minutes)) {
      const task = queue[next++];
      add(s, task);
      if (task.kind === 'fix' || task.kind === 'learn') {
        for (const gap of SPACING) recalls.push({ after: addDays(s.date, gap), task: { kind: 'recall', chapter: task.chapter, minutes: COST.recall } });
      }
    }
  }

  // 4. Spare time goes to mastered chapters, the longest untouched first.
  const old = report.chapters.filter((f) => f.status === 'mastered' && !f.reasons.length).sort((a, b) => a.updatedAt - b.updatedAt);
  let o = 0;
  const seen = new Map();   // chapter → date last planned
  for (const s of sessions) {
    for (let tries = 0; tries < old.length && s.used + COST.recall <= minutes; tries++) {
      const f = old[o++ % old.length];
      if (seen.has(f.id) && dayGap(seen.get(f.id), s.date) < 14) continue;
      seen.set(f.id, s.date);
      add(s, { kind: 'recall', chapter: f.id, minutes: COST.recall });
    }
  }

  return {
    weeks: Array.from({ length: weeks }, (_, w) => ({ sessions: sessions.filter((s) => s.week === w).map(({ date, tasks }) => ({ date, tasks })) })),
    left: queue.length - next,
  };
}
