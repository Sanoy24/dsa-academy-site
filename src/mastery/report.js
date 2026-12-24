// Weakness analysis report, generated from everything in the progress store.
import { el, icon } from '../core/dom.js';
import { meter, sectionHead, statusIcon } from '../ui/kit.js';
import { progress } from '../core/progress.js';
import { PROBLEMS } from '../views/practice.js';
import { PARTS, CHAPTERS, PATTERNS, chapterById } from '../data/curriculum.js';
import { analyze, FIX_BELOW } from './analysis.js';
import { masteryPage } from './page.js';

const SHOWN = 12;
const pct = (a, b) => (b ? `${Math.round((a / b) * 100)}%` : '–');

export const currentReport = () => analyze({ state: progress.state, chapters: CHAPTERS, problems: PROBLEMS, status: (id) => progress.status(id) });

const table = (head, rows) => el('div', { class: 'table-wrap' }, el('table', { class: 'stats-table' },
  el('thead', {}, el('tr', {}, head.map((h) => el('th', { scope: 'col' }, h)))),
  el('tbody', {}, rows.map(([first, ...rest]) => el('tr', {}, el('th', { scope: 'row' }, first), rest.map((v) => el('td', { class: 'mono' }, v)))))));

function build() {
  const r = currentReport();
  const sum = (key) => r.parts.reduce((n, p) => n + p[key], 0);
  const essential = r.chapters.filter((c) => c.label === 'essential');
  const fig = (value, label, note) => el('div', { class: 'figure-stat' }, el('span', { class: 'fig-value mono' }, value), el('span', { class: 'fig-label' }, label), el('span', { class: 'fig-note' }, note));
  const timed = r.sessions.flatMap((s) => s.items);
  const patterns = r.patterns.map((s) => ({ ...s, meta: PATTERNS.find((p) => p.id === s.id) })).filter((s) => s.meta && (s.drilled || s.solved || s.review))
    .sort((a, b) => (a.drilled ? a.right / a.drilled : 2) - (b.drilled ? b.right / b.drilled : 2) || b.review - a.review);
  const done = essential.filter((c) => c.status === 'mastered').length;

  return [
    el('section', { class: 'dash-section figures', 'aria-label': 'Summary figures' },
      fig(`${done}/${essential.length}`, 'essential chapters mastered', 'the interview-critical core'),
      fig(pct(sum('correct'), sum('answered')), 'questions correct', sum('answered') ? `${sum('correct')} of ${sum('answered')} answered` : 'none answered yet'),
      fig(String(sum('solved')), 'problems solved', `of ${PROBLEMS.length} in the course`),
      fig(pct(timed.filter((i) => i.outcome === 'solved').length, timed.length), 'solved against the clock', timed.length ? `${timed.length} timed problems` : 'no timed rounds yet')),

    el('section', { class: 'dash-section' },
      sectionHead('Weak topics', 'What is holding you back'),
      el('p', { class: 'section-note' }, `Ranked by severity. A chapter is listed when fewer than ${FIX_BELOW * 100}% of at least three answers are correct, a problem is marked for review or was missed on the clock, or two or more of its flashcards keep slipping.`),
      r.weak.length ? el('ul', { class: 'topic-list attention' }, r.weak.slice(0, SHOWN).map((f) => el('li', {},
        statusIcon(f.status, progress.readFraction(f.id)),
        el('div', {}, el('a', { href: `#${f.id}` }, `${chapterById.get(f.id).num}. ${chapterById.get(f.id).title}`), el('span', { class: 'topic-detail' }, f.reasons.join(' · '))))))
        : el('p', { class: 'muted-p' }, sum('answered') ? 'Nothing flagged in what you have done so far. Unstudied chapters are not counted as weak: check the coverage below.' : 'There is nothing to analyse yet. Answer the check at the end of a chapter and the results appear here.'),
      r.weak.length > SHOWN ? el('p', { class: 'topic-detail' }, `And ${r.weak.length - SHOWN} more.`) : null,
      el('p', { class: 'page-aside' }, el('a', { href: '#revision-plan' }, 'Turn this into a revision plan', icon('arrow')))),

    el('section', { class: 'dash-section' },
      sectionHead('Coverage', 'Where you stand, part by part'),
      el('ul', { class: 'coverage' }, r.parts.map((p) => {
        const title = PARTS.find((x) => x.id === p.id).title;
        return el('li', {},
          el('div', { class: 'history-head' }, el('strong', {}, title), el('span', { class: 'mono history-score' }, `${p.mastered}/${p.lessons} mastered`)),
          meter(p.mastered / p.lessons, { label: `${title}: chapters mastered`, tone: 'good' }),
          el('span', { class: 'topic-detail' }, `${p.started} in progress · ${p.answered ? `${pct(p.correct, p.answered)} of answers correct` : 'no answers yet'} · ${p.solved} ${p.solved === 1 ? 'problem' : 'problems'} solved`));
      }))),

    el('section', { class: 'dash-section' },
      sectionHead('Patterns', 'Recognition and solving'),
      patterns.length ? table(['Pattern', 'Drill', 'Solved'],
        patterns.map((s) => [el('a', { href: `#${s.meta.chapter}` }, s.meta.title), s.drilled ? `${pct(s.right, s.drilled)} of ${s.drilled}` : '–', `${s.solved}/${s.total}${s.review ? `, ${s.review} to review` : ''}`]))
        : el('p', { class: 'muted-p' }, 'No pattern data yet.'),
      el('p', { class: 'page-aside' }, el('a', { href: '#pattern-drill' }, 'Practise recognising patterns', icon('arrow')))),
  ];
}

export function renderReport() {
  const body = el('div', {});
  const draw = () => body.replaceChildren(...build());
  const node = masteryPage('readiness-report', { title: 'Weakness analysis', dek: 'Built from your answers, problem results, flashcard grades, drill rounds and timed sessions. Every line points at something you can do next.' }, body);
  draw();
  return { node, destroy: progress.subscribe(draw) };
}
