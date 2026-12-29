// Revision plan page: the reader picks how long and how often; plan.js does the scheduling.
import { el } from '../core/dom.js';
import { disclosure, segmented } from '../ui/kit.js';
import { storage } from '../core/storage.js';
import { chapterById } from '../data/curriculum.js';
import { openTab } from '../views/revision.js';
import { buildPlan, buildToday, TODAY_MINUTES } from './plan.js';
import { progress } from '../core/progress.js';
import { continueOnClick, getPosition } from '../core/position.js';
import { doneToday, redoScore } from '../revision/redo.js';
import { PROBLEMS } from '../views/practice.js';
import { currentReport } from './report.js';
import { masteryPage } from './page.js';

const KEY = 'dsa.plan.v1';
const CHOICES = [
  { key: 'weeks', label: 'Length', values: [2, 4, 8, 12], text: (v) => `${v} weeks`, fallback: 4 },
  { key: 'days', label: 'Sessions a week', values: [3, 5, 7], text: (v) => `${v} a week`, fallback: 5 },
  { key: 'minutes', label: 'Session length', values: [30, 60, 90], text: (v) => `${v} min`, fallback: 60 },
];

const WORDS = {
  cards: ['Review due flashcards', () => '#revision', 'review'],
  redo: ['Redo solved problems', () => '#revision', 'redo'],
  fix: ['Repair', (t) => `#${t.chapter}`],
  resolve: ['Re-solve', (t) => `#${t.chapter}`],
  learn: ['Study', (t) => `#${t.chapter}`],
  recall: ['Recall from memory, then check the summary', (t) => `#${t.chapter}`],
  drill: ['Pattern recognition round', () => '#pattern-drill'],
  test: ['Timed assessment', () => '#timed-assessments'],
  mixed: ['Mixed challenge set', () => '#mixed-challenges'],
  exam: ['Take the final exam', () => '#final-exam'],
};

const day = (d) => d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });

function task(t) {
  const [verb, href, tab] = WORDS[t.kind];
  const chapter = t.chapter ? chapterById.get(t.chapter) : null;
  return el('li', {},
    el('span', { class: 'plan-min mono' }, `${t.minutes} min`),
    el('div', {},
      el('a', { href: href(t), onclick: tab ? () => openTab(tab) : null }, chapter ? `${verb}: ${chapter.num}. ${chapter.title}` : verb),
      t.detail ? el('span', { class: 'topic-detail' }, t.detail) : null));
}

/** Fewer redos than this say nothing about memory yet. */
const SCORE_FROM = 5;
const TODAY_KEY = 'dsa.today.v1';

function todayTask(t) {
  const [verb, href, tab] = WORDS[t.kind];
  const chapter = t.chapter ? chapterById.get(t.chapter) : null;
  const place = chapter ? getPosition(chapter.id) : null;
  const read = chapter ? progress.readFraction(chapter.id) : 0;
  const words = t.kind === 'redo' ? `Redo ${t.redos === 1 ? 'a solved problem' : `${t.redos} solved problems`}` : t.kind === 'cards' ? 'Review flashcards' : verb;
  const detail = chapter
    ? (place ? `from ${place.title}` : read ? `${Math.round(read * 100)}% read` : chapter.blurb)
    : t.detail ?? { cards: 'answer from memory first', test: 'your weekly round against the clock', mixed: 'problems from across the course', exam: 'every lesson is mastered' }[t.kind];
  const click = chapter ? continueOnClick(chapter.id) : tab ? () => openTab(tab) : null;
  return el('li', {},
    el('span', { class: 'plan-min mono' }, `${t.minutes} min`),
    el('div', {},
      el('a', { href: href(t), onclick: click }, chapter ? `${t.verb}: ${chapter.num}. ${chapter.title}` : words),
      detail ? el('span', { class: 'topic-detail' }, detail) : null));
}

/** The first thing on the dashboard: how long the reader has, and what to do with it. */
export function renderToday() {
  const saved = storage.get(TODAY_KEY, {})?.minutes;
  let minutes = TODAY_MINUTES.includes(saved) ? saved : 45;
  const list = el('ul', { class: 'plan-tasks' });
  const report = currentReport();
  const doneRedos = doneToday(progress.state, PROBLEMS);
  const draw = () => list.replaceChildren(...buildToday(report, { state: progress.state, minutes, doneRedos }).map(todayTask));
  draw();

  const fresh = !report.sessions.length && !Object.values(progress.state.chapters).some((r) => r.visitedAt);
  const score = redoScore(progress.state);
  return el('section', { class: 'today', 'aria-label': 'What to do today' },
    el('div', { class: 'today-head' },
      el('h2', { class: 'label' }, 'Today'),
      fresh ? null : segmented({
        label: 'Time you have', value: minutes,
        options: TODAY_MINUTES.map((v) => ({ value: v, label: `${v} min` })),
        onChange: (v) => { minutes = Number(v); storage.set(TODAY_KEY, { minutes }); draw(); },
      })),
    list,
    score.total < SCORE_FROM ? null : el('p', { class: 'today-score' },
      el('strong', { class: 'mono' }, `${Math.round((score.alone / score.total) * 100)}%`),
      ` of redos solved without help in the last 30 days (${score.alone} of ${score.total}).`));
}

export function renderPlan() {
  const saved = storage.get(KEY, {}) ?? {};
  const opts = Object.fromEntries(CHOICES.map((c) => [c.key, c.values.includes(saved[c.key]) ? saved[c.key] : c.fallback]));
  const out = el('div', { class: 'problem-list' });
  const line = el('p', { class: 'practice-line', 'aria-live': 'polite' });

  const draw = () => {
    const plan = buildPlan(currentReport(), opts);
    line.textContent = plan.left ? `${plan.left} items do not fit in this plan. The most urgent are scheduled first; lengthen the plan or add sessions to cover the rest.` : 'Everything outstanding fits in this plan.';
    out.replaceChildren(...plan.weeks.map((w, i) => disclosure({
      className: 'problem', open: i === 0,
      summary: el('span', { class: 'set-summary' }, el('strong', {}, `Week ${i + 1}`), el('span', { class: 'topic-detail' }, `from ${day(w.sessions[0].date)}`)),
      body: el('div', { class: 'plan-week' }, w.sessions.map((s) => el('section', {},
        el('h3', { class: 'label' }, day(s.date)),
        el('ul', { class: 'plan-tasks' }, s.tasks.map(task))))),
    })));
  };

  const controls = CHOICES.map((c) => el('div', { class: 'field' },
    el('span', { class: 'label' }, c.label),
    segmented({ label: c.label, value: opts[c.key], options: c.values.map((v) => ({ value: v, label: c.text(v) })), onChange: (v) => { opts[c.key] = Number(v); storage.set(KEY, opts); draw(); } })));

  const node = masteryPage('revision-plan', { title: 'Your revision plan', dek: 'Solved problems return when they are due. Weak topics come first, then what you have not finished, with each repaired chapter recalled again a few days and then a week or more later. It is rebuilt from your latest results every time you open it.' },
    el('div', { class: 'tab-body' }, el('div', { class: 'plan-controls' }, controls), line, out));
  draw();
  return { node };
}
