// Progress store: a small pub/sub store persisted to localStorage, with JSON export/import.
// Views call the recording functions and subscribe to re-render. Mastery comes only from
// assessments: reading a chapter makes it "in progress", never "mastered".
import { storage, storageAvailable } from './storage.js';
import { mergeRecord, mergeState } from './merge.js';

const KEY = 'dsa.progress.v1';
const FORMAT = 'dsa-mastery-progress';
export const MASTERY_THRESHOLD = 0.8;   // share of the chapter's questions answered correctly
export const WEAK_THRESHOLD = 0.6;

/**
 * @typedef {{ ok: boolean, choice?: string|number|boolean, at: number }} Answer
 * @typedef {'attempted'|'solved'|'review'} ProblemStatus
 * @typedef {{ status: ProblemStatus, level: string, title?: string, at: number }} ProblemRecord
 * @typedef {{
 *   visitedAt: number, updatedAt: number,
 *   sections: { total: number, seen: string[] },
 *   quiz: { total: number, answers: Record<string, Answer> },
 *   challenge: string|null,
 *   problems: Record<string, ProblemRecord>
 * }} ChapterRecord
 * @typedef {{ v: 1, chapters: Record<string, ChapterRecord>, days: Record<string, number>, last: string|null, updatedAt: number, resetAt: number }} State
 */

const empty = () => ({ v: 1, chapters: {}, days: {}, last: null, updatedAt: 0, resetAt: 0 });
const subs = new Set();
const persistent = storageAvailable();

/** @type {State} */
let state = sanitize(storage.get(KEY)) ?? empty();

/** Local calendar day, e.g. "2026-12-16". */
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function chapter(id) {
  return (state.chapters[id] ??= { visitedAt: 0, updatedAt: 0, sections: { total: 0, seen: [] }, quiz: { total: 0, answers: {} }, quizResetAt: 0, challenge: null, problems: {}, cleared: {} });
}

function commit(id, { activity = false } = {}) {
  const now = Date.now();
  if (id) chapter(id).updatedAt = now;
  if (activity) { const k = dayKey(); state.days[k] = (state.days[k] ?? 0) + 1; }
  state.updatedAt = now;
  storage.set(KEY, state);
  subs.forEach((fn) => { try { fn(state); } catch (e) { console.error(e); } });
}

export const progress = {
  /** False when the browser refuses storage: progress then lasts only until the tab closes. */
  persistent,
  subscribe(fn) { subs.add(fn); return () => subs.delete(fn); },
  get state() { return state; },
  get last() { return state.last; },
  record(id) { return state.chapters[id] ?? null; },

  visit(id) {
    state.last = id;
    if (id !== 'prologue') chapter(id).visitedAt = Date.now();
    commit(id === 'prologue' ? null : id);
  },

  /** Store the chapter's shape so status can be computed without loading the chapter file. */
  register(id, { sections, quizIds, challengeId }) {
    const c = chapter(id);
    if (c.sections.total === sections.length && c.quiz.total === quizIds.length && c.challenge === challengeId) return;
    c.sections.total = sections.length;
    c.sections.seen = c.sections.seen.filter((s) => sections.includes(s));
    c.quiz.total = quizIds.length;
    for (const k of Object.keys(c.quiz.answers)) if (!quizIds.includes(k)) delete c.quiz.answers[k];
    c.challenge = challengeId;
    commit(id);
  },

  seeSection(id, sectionId) {
    const c = chapter(id);
    if (c.sections.seen.includes(sectionId)) return;
    c.sections.seen.push(sectionId);
    commit(id, { activity: true });
  },

  answer(id, itemId, ok, choice) {
    chapter(id).quiz.answers[itemId] = { ok, choice, at: Date.now() };
    commit(id, { activity: true });
  },

  resetQuiz(id) {
    chapter(id).quiz.answers = {};
    chapter(id).quizResetAt = Date.now();
    commit(id);
  },

  /** @param {ProblemStatus|null} status  null clears the record ("not started") */
  setProblem(id, pid, { level, title }, status) {
    const c = chapter(id);
    if (!status) { delete c.problems[pid]; c.cleared[pid] = Date.now(); }
    else c.problems[pid] = { status, level, title, at: Date.now() };
    commit(id, { activity: !!status });
  },

  problem(id, pid) { return state.chapters[id]?.problems[pid]?.status ?? null; },
  answerFor(id, itemId) { return state.chapters[id]?.quiz.answers[itemId] ?? null; },

  /** @returns {{ answered: number, correct: number, total: number }} */
  quizScore(id) {
    const q = state.chapters[id]?.quiz;
    if (!q) return { answered: 0, correct: 0, total: 0 };
    const a = Object.values(q.answers);
    return { answered: a.length, correct: a.filter((x) => x.ok).length, total: q.total };
  },

  /** Fraction of the chapter's sections the reader has scrolled through. */
  readFraction(id) {
    const s = state.chapters[id]?.sections;
    return s?.total ? s.seen.length / s.total : 0;
  },

  /**
   * none → started (opened, reading or answering) → mastered (every question answered,
   * at least 80% correct, and the mastery challenge solved).
   * @returns {'none'|'started'|'mastered'}
   */
  status(id) {
    const c = state.chapters[id];
    if (!c || !c.visitedAt) return 'none';
    const { answered, correct, total } = this.quizScore(id);
    const challengeOk = !c.challenge || c.problems[c.challenge]?.status === 'solved';
    if (total > 0 && answered === total && correct / total >= MASTERY_THRESHOLD && challengeOk) return 'mastered';
    return 'started';
  },

  /** Weak: enough answers to judge and under 60% correct, or a problem flagged for review. */
  isWeak(id) {
    const c = state.chapters[id];
    if (!c) return false;
    const { answered, correct, total } = this.quizScore(id);
    const judged = answered >= Math.max(3, Math.ceil(total / 2));
    return (judged && correct / answered < WEAK_THRESHOLD) || Object.values(c.problems).some((p) => p.status === 'review');
  },

  /** Consecutive active days ending today (or yesterday, so the streak survives until tonight). */
  streak() {
    const active = (d) => (state.days[dayKey(d)] ?? 0) > 0;
    const d = new Date();
    if (!active(d)) d.setDate(d.getDate() - 1);
    let current = 0;
    while (active(d)) { current++; d.setDate(d.getDate() - 1); }
    const recent = [];
    for (let i = 13; i >= 0; i--) { const x = new Date(); x.setDate(x.getDate() - i); recent.push({ day: dayKey(x), count: state.days[dayKey(x)] ?? 0 }); }
    return { current, activeDays: Object.keys(state.days).length, recent };
  },

  export() {
    return JSON.stringify({ format: FORMAT, exportedAt: new Date().toISOString(), ...state }, null, 1);
  },

  /**
   * Merge a backup into the current progress (rules in merge.js): the newer answer and problem
   * status win, and activity days keep the larger count. Never throws; returns a message for the UI.
   * @returns {{ ok: boolean, message: string }}
   */
  import(text) {
    let data;
    try { data = JSON.parse(text); } catch { return { ok: false, message: 'That is not valid JSON. Paste the whole backup, starting with {.' }; }
    if (data?.format !== FORMAT) return { ok: false, message: 'This JSON is not a DSA Mastery progress backup.' };
    const incoming = sanitize(data);
    if (!incoming) return { ok: false, message: 'The backup is damaged: its chapter records are missing.' };
    let n = 0;
    for (const [id, rec] of Object.entries(incoming.chapters)) {
      const merged = mergeRecord(state.chapters[id], rec);
      if (JSON.stringify(merged) === JSON.stringify(state.chapters[id])) continue;
      // Stamped now, so a restore made after "reset all" is not treated as older than the reset.
      state.chapters[id] = { ...merged, updatedAt: Date.now() };
      n++;
    }
    for (const [d, c] of Object.entries(incoming.days)) state.days[d] = Math.max(state.days[d] ?? 0, c);
    if (incoming.updatedAt > state.updatedAt && incoming.last) state.last = incoming.last;
    commit(null);
    return { ok: true, message: n ? `Restored ${n} chapter record${n === 1 ? '' : 's'}.` : 'Nothing new: your current progress is already as recent.' };
  },

  reset() { state = { ...empty(), resetAt: Date.now() }; commit(null); },

  /** A copy of everything, for sync. */
  snapshot() { return JSON.parse(JSON.stringify(state)); },

  /** Fold in progress stored elsewhere; the views redraw only if something changed. */
  applyRemote(incoming) {
    const clean = sanitize(incoming);
    if (!clean) return;
    const merged = mergeState(state, clean);
    if (JSON.stringify(merged) === JSON.stringify(state)) return;
    state = merged;
    storage.set(KEY, state);
    subs.forEach((fn) => { try { fn(state); } catch (e) { console.error(e); } });
  },
};

/** Accepts only the known shape, so a bad backup or old cache can't break rendering. */
function sanitize(x) {
  if (!x || typeof x !== 'object' || typeof x.chapters !== 'object' || x.chapters === null) return null;
  const out = empty();
  out.updatedAt = Number(x.updatedAt) || 0;
  out.resetAt = Number(x.resetAt) || 0;
  out.last = typeof x.last === 'string' ? x.last : null;
  for (const [d, c] of Object.entries(x.days ?? {})) if (/^\d{4}-\d{2}-\d{2}$/.test(d) && Number(c) > 0) out.days[d] = Number(c);
  for (const [id, r] of Object.entries(x.chapters)) {
    if (!r || typeof r !== 'object') continue;
    out.chapters[id] = {
      visitedAt: Number(r.visitedAt) || 0,
      updatedAt: Number(r.updatedAt) || 0,
      sections: { total: Number(r.sections?.total) || 0, seen: Array.isArray(r.sections?.seen) ? r.sections.seen.filter((s) => typeof s === 'string') : [] },
      quiz: { total: Number(r.quiz?.total) || 0, answers: Object.fromEntries(Object.entries(r.quiz?.answers ?? {}).filter(([, a]) => a && typeof a.ok === 'boolean')) },
      quizResetAt: Number(r.quizResetAt) || 0,
      cleared: Object.fromEntries(Object.entries(r.cleared ?? {}).filter(([, at]) => Number(at) > 0)),
      challenge: typeof r.challenge === 'string' ? r.challenge : null,
      problems: Object.fromEntries(Object.entries(r.problems ?? {}).filter(([, p]) => ['attempted', 'solved', 'review'].includes(p?.status))),
    };
  }
  return out;
}
