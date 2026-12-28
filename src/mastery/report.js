// Readiness score and weakness analysis, generated from everything in the progress store.
import { el, icon } from '../core/dom.js';
import { disclosure, meter, sectionHead, statusIcon } from '../ui/kit.js';
import { progress } from '../core/progress.js';
import { PROBLEMS } from '../views/practice.js';
import { PARTS, CHAPTERS, PATTERNS, chapterById } from '../data/curriculum.js';
import { analyze, FIX_BELOW } from './analysis.js';
import { BANDS, readiness } from './readiness.js';
import { masteryPage } from './page.js';
import { blockers, REASONS } from '../core/attempts.js';

const SHOWN = 12;
const pct = (a, b) => (b ? `${Math.round((a / b) * 100)}%` : '–');

export const currentReport = () => analyze({ state: progress.state, chapters: CHAPTERS, problems: PROBLEMS, status: (id) => progress.status(id) });

const table = (head, rows) => el('div', { class: 'table-wrap' }, el('table', { class: 'stats-table' },
  el('thead', {}, el('tr', {}, head.map((h) => el('th', { scope: 'col' }, h)))),
  el('tbody', {}, rows.map(([first, ...rest]) => el('tr', {}, el('th', { scope: 'row' }, first), rest.map((v) => el('td', { class: 'mono' }, v)))))));

function scoreSection(r) {
  const s = readiness({ report: r, state: progress.state, problems: PROBLEMS, patternCount: PATTERNS.length });
  const gaps = s.parts.map((p) => ({ ...p, gap: p.max - p.points })).filter((p) => p.gap >= 0.5).sort((a, b) => b.gap - a.gap);
  const num = (n) => String(Math.round(n * 10) / 10);
  return el('section', { class: 'dash-section' },
    sectionHead('Your interview-readiness score'),
    el('div', { class: 'score' },
      el('div', { class: 'score-row' }, el('span', { class: 'fig-value mono' }, `${s.score}/100`), el('span', { class: 'score-num' }, s.band.name)),
      meter(s.score / 100, { label: 'Readiness score', tone: s.band === BANDS[0] ? 'good' : 'accent' }),
      el('p', { class: 'score-msg' }, s.held ? 'You have the points for “Interview ready”, but not every condition below is met yet.' : s.band.note)),
    el('ul', { class: 'coverage' }, s.parts.map((p) => el('li', {},
      el('div', { class: 'history-head' }, el('strong', {}, p.title), el('span', { class: 'mono history-score' }, `${num(p.points)}/${p.max}`)),
      meter(p.points / p.max, { label: p.title, tone: p.points === p.max ? 'good' : 'accent' }),
      el('span', { class: 'topic-detail' }, p.detail)))),
    gaps.length ? el('p', { class: 'page-aside' }, el('a', { href: gaps[0].href }, `Most to gain: ${gaps[0].action.toLowerCase()} (up to ${num(gaps[0].gap)} points)`, icon('arrow'))) : null,
    disclosure({ summary: 'How the score works', body: [
      el('p', {}, 'The score adds up five kinds of evidence from your own results. Reading alone earns nothing.'),
      el('ul', {}, s.parts.map((p) => el('li', {}, el('strong', {}, `${p.title}, ${p.max} points. `), p.rule))),
      el('p', {}, el('strong', {}, 'Bands. '), `${BANDS.map((b, i) => `${b.name}: ${i ? `${b.from} to ${BANDS[i - 1].from - 1}` : `${b.from} or more`}`).join('. ')}.`),
      el('p', {}, el('strong', {}, `“${BANDS[0].name}” also needs all of these. `), 'Points from one area cannot make up for them.'),
      el('ul', { class: 'topic-list' }, s.conditions.map((c) => el('li', {}, statusIcon(c.ok ? 'mastered' : 'none', 0, c.ok ? 'Met' : 'Not met'), el('span', {}, c.text)))),
      el('p', {}, el('strong', {}, 'What it cannot tell you. '), 'The weights are a judgement, not a statistic, and the score is not the chance of an offer. Some of the evidence is what you marked yourself, so it is only as honest as you are. It does not measure how well you explain your thinking: practise that aloud, with another person if you can.'),
    ] }));
}

/** What stopped the reader on problems they needed help with, and what to do about the most common reason. */
const ENOUGH = 3, NOTES = 5;
function stoppedSection() {
  const { total, reasons, notes } = blockers(progress.state);
  const of = (value) => REASONS.find((r) => r.value === value);
  const top = total >= ENOUGH ? { ...reasons[0], ...of(reasons[0].value) } : null;
  const title = (n) => PROBLEMS.find((p) => p.id === n.problem)?.title ?? progress.record(n.chapter)?.problems[n.problem]?.title ?? n.problem;
  return el('section', { class: 'dash-section' },
    sectionHead('What stops you on problems'),
    top ? [
      el('p', { class: 'practice-line' }, el('strong', {}, `Most often: ${top.label.toLowerCase()} (${top.count} of ${total}). `), top.fix),
      el('p', { class: 'page-aside' }, el('a', { href: top.href }, top.action, icon('arrow'))),
      table(['Reason', 'Problems'], reasons.map((r) => [of(r.value).label, String(r.count)])),
    ] : el('p', { class: 'muted-p' }, `When you use a hint or a solution, or mark a problem for review, the problem asks what stopped you. After ${ENOUGH} answers the most common reason appears here, with what to do about it.${total ? ` So far: ${total}.` : ''}`),
    notes.length ? [
      el('div', { class: 'topic-col' }, el('h3', {}, 'What you said you would do next time'),
      el('ul', { class: 'topic-list notes-list' }, notes.slice(0, NOTES).map((n) => el('li', {}, el('span', {}, n.text), el('a', { class: 'topic-detail', href: `#${n.chapter}` }, title(n)))))),
    ] : null);
}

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
    scoreSection(r),
    el('section', { class: 'dash-section figures', 'aria-label': 'Summary figures' },
      fig(`${done}/${essential.length}`, 'essential chapters mastered', 'the interview-critical core'),
      fig(pct(sum('correct'), sum('answered')), 'questions correct', sum('answered') ? `${sum('correct')} of ${sum('answered')} answered` : 'none answered yet'),
      fig(String(sum('solved')), 'problems solved', `of ${PROBLEMS.length} in the course`),
      fig(pct(timed.filter((i) => i.outcome === 'solved').length, timed.length), 'solved against the clock', timed.length ? `${timed.length} timed problems` : 'no timed rounds yet')),

    el('section', { class: 'dash-section' },
      sectionHead('What is holding you back'),
      el('p', { class: 'section-note' }, `Ranked by severity. A chapter is listed when fewer than ${FIX_BELOW * 100}% of at least three answers are correct, a problem is marked for review or was missed on the clock, a question on it was missed in the final exam, or two or more of its flashcards keep slipping.`),
      r.weak.length ? el('ul', { class: 'topic-list attention' }, r.weak.slice(0, SHOWN).map((f) => el('li', {},
        statusIcon(f.status, progress.readFraction(f.id)),
        el('div', {}, el('a', { href: `#${f.id}` }, `${chapterById.get(f.id).num}. ${chapterById.get(f.id).title}`), el('span', { class: 'topic-detail' }, f.reasons.join(' · '))))))
        : el('p', { class: 'muted-p' }, sum('answered') ? 'Nothing flagged in what you have done so far. Unstudied chapters are not counted as weak: check the coverage below.' : 'There is nothing to analyse yet. Answer the check at the end of a chapter and the results appear here.'),
      r.weak.length > SHOWN ? el('p', { class: 'topic-detail' }, `And ${r.weak.length - SHOWN} more.`) : null,
      el('p', { class: 'page-aside' }, el('a', { href: '#revision-plan' }, 'Turn this into a revision plan', icon('arrow')))),

    stoppedSection(),

    el('section', { class: 'dash-section' },
      sectionHead('Where you stand, part by part'),
      el('ul', { class: 'coverage' }, r.parts.map((p) => {
        const title = PARTS.find((x) => x.id === p.id).title;
        return el('li', {},
          el('div', { class: 'history-head' }, el('strong', {}, title), el('span', { class: 'mono history-score' }, `${p.mastered}/${p.lessons} mastered`)),
          meter(p.mastered / p.lessons, { label: `${title}: chapters mastered`, tone: 'good' }),
          el('span', { class: 'topic-detail' }, `${p.started} in progress · ${p.answered ? `${pct(p.correct, p.answered)} of answers correct` : 'no answers yet'} · ${p.solved} ${p.solved === 1 ? 'problem' : 'problems'} solved`));
      }))),

    el('section', { class: 'dash-section' },
      sectionHead('Recognising and solving patterns'),
      patterns.length ? table(['Pattern', 'Drill', 'Solved'],
        patterns.map((s) => [el('a', { href: `#${s.meta.chapter}` }, s.meta.title), s.drilled ? `${pct(s.right, s.drilled)} of ${s.drilled}` : '–', `${s.solved}/${s.total}${s.review ? `, ${s.review} to review` : ''}`]))
        : el('p', { class: 'muted-p' }, 'No pattern data yet.'),
      el('p', { class: 'page-aside' }, el('a', { href: '#pattern-drill' }, 'Practise recognising patterns', icon('arrow')))),
  ];
}

export function renderReport() {
  const body = el('div', {});
  const draw = () => body.replaceChildren(...build());
  const node = masteryPage('readiness-report', { title: 'Are you ready?', dek: 'Built from your answers, problem results, flashcard grades, drill rounds, timed sessions and the final exam. Every line points at something you can do next.' }, body);
  draw();
  return { node, destroy: progress.subscribe(draw) };
}
