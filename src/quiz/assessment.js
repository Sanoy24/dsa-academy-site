// Chapter mastery check (schema section L): quick checks, questions, explain-it prompts,
// coding exercises and the mastery challenge, under a live score. Mastery is earned here only.
import { el } from '../core/dom.js';
import { inline } from '../render/inline.js';
import { renderBlocks } from '../render/blocks.js';
import { codePanel, confirmButton, disclosure, meter, statusIcon, toast } from '../ui/kit.js';
import { renderQuizItem } from './quiz.js';
import { renderProblem } from '../practice/problem.js';
import { playground } from '../playground/playground.js';
import { progress, MASTERY_THRESHOLD } from '../core/progress.js';

/** @param {import('../content/schema.js').Chapter} ch */
export function renderAssessment(ch) {
  const host = el('div', { class: 'assessment' });
  const build = () => host.replaceChildren(...content(ch, build));
  build();
  return host;
}

function content(ch, rebuild) {
  const a = ch.assessment;
  const score = el('div', { class: 'score' });
  let wasMastered = progress.status(ch.id) === 'mastered';
  const sync = () => {
    const { answered, correct, total } = progress.quizScore(ch.id);
    const status = progress.status(ch.id);
    const challengeSolved = progress.problem(ch.id, a.masteryChallenge.id) === 'solved';
    const need = Math.ceil(total * MASTERY_THRESHOLD);
    const msg = status === 'mastered' ? 'Mastered. You can always retake the check to test yourself again.'
      : answered < total ? `Answer all ${total} questions; you need ${need} correct and the mastery challenge solved.`
        : correct < need ? `${correct} of ${total} correct; mastery needs ${need}. Reread the sections behind the misses, then retake.`
          : challengeSolved ? '' : 'Questions passed. Solve the mastery challenge below to finish.';
    score.replaceChildren(
      el('div', { class: 'score-row' },
        statusIcon(status === 'mastered' ? 'mastered' : answered ? 'started' : 'none', total ? answered / total : 0),
        el('span', { class: 'score-num mono' }, `${correct}/${total}`),
        el('span', { class: 'score-label' }, 'correct', el('span', { class: 'muted' }, ` · ${answered} answered`)),
        answered ? confirmButton({ label: 'Retake', confirmLabel: 'Clear answers', message: 'Clear your answers and start the check again?', onConfirm: () => { progress.resetQuiz(ch.id); rebuild(); } }) : null),
      meter(total ? correct / total : 0, { label: 'Share of questions correct', tone: status === 'mastered' ? 'good' : 'accent' }),
      msg ? el('p', { class: 'score-msg' }, msg) : null);
    if (status === 'mastered' && !wasMastered) toast('Chapter mastered.', { tone: 'good' });
    wasMastered = status === 'mastered';
  };
  sync();

  let n = 0;
  const item = (q) => renderQuizItem(q, { chapterId: ch.id, number: ++n, onAnswer: sync });
  return [
    score,
    group('Quick checks', 'Short questions on the ideas you just read.', a.knowledgeChecks.map(item)),
    group('Questions', 'Every option explains itself once you answer, wrong ones included.', a.mcqs.map(item)),
    group('Explain it', 'Write your answer first, then compare it with the model answer. Explaining aloud is what interviews test.', a.conceptual.map(conceptual)),
    group('Code it', 'Write each function and make every test pass.', a.codingExercises.map((x) => exercise(ch.id, x))),
    group('Mastery challenge', 'One last problem that combines the chapter. Mark it solved when your solution passes the examples.',
      [renderProblem(a.masteryChallenge, { chapterId: ch.id, challenge: true, open: false, onStatus: sync })]),
  ];
}

const group = (title, intro, items) => el('section', { class: 'check-group' },
  el('h3', {}, title), el('p', { class: 'group-intro' }, intro), el('div', { class: 'check-items' }, items));

function conceptual(c) {
  const id = `ans-${c.id}`;
  return el('div', { class: 'quiz-item conceptual' },
    el('label', { class: 'quiz-prompt', for: id }, ...inline(c.question)),
    el('textarea', { id, class: 'answer-box', rows: 4, placeholder: 'Your explanation, in two or three sentences' }),
    disclosure({
      summary: 'Compare with the model answer',
      body: [renderBlocks(c.modelAnswer, 4), el('div', { class: 'rubric' }, el('span', { class: 'label' }, 'A complete answer'), el('ul', {}, c.rubric.map((r) => el('li', {}, ...inline(r)))))],
    }));
}

function exercise(chapterId, x) {
  return el('div', { class: 'quiz-item exercise' },
    el('div', { class: 'quiz-prompt' }, renderBlocks(x.prompt, 4)),
    x.tests?.length ? el('div', { class: 'table-wrap' }, el('table', { class: 'tests' },
      el('thead', {}, el('tr', {}, el('th', { scope: 'col' }, 'Call'), el('th', { scope: 'col' }, 'Expected'))),
      el('tbody', {}, x.tests.map((t) => el('tr', {}, el('td', { class: 'mono' }, t.input), el('td', { class: 'mono' }, t.expected)))))) : null,
    playground({ key: `${chapterId}/ex/${x.id}`, summary: 'Write and run your solution', starter: x.starterCode, tests: x.tests }),
    disclosure({ summary: 'Show a solution', className: 'solution', body: codePanel(x.solution, { title: 'Solution' }) }));
}
