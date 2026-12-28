// The final exam: a written and a coding paper, each with its own clock and two forms that take
// turns, so a retake is not the same questions. Nothing is marked until time is called. A running
// paper survives a reload; the latest result of each paper is kept in progress.
import { el, icon } from '../core/dom.js';
import { confirmButton, meter, sectionHead, segmented, statusIcon } from '../ui/kit.js';
import { playground } from '../playground/playground.js';
import { renderProblem } from '../practice/problem.js';
import { renderQuizItem } from '../quiz/quiz.js';
import { bareProblem, countdown } from '../views/interview.js';
import { storage } from '../core/storage.js';
import { progress } from '../core/progress.js';
import { FORMS, PAPERS, loadForm } from '../content/exam/index.js';
import { PARTS, chapterById } from '../data/curriculum.js';
import { PASS, markCoding, markWritten, paperResult } from './exam-score.js';
import { masteryPage } from './page.js';

const ID = 'final-exam';
const KEY = 'dsa.exam.v1';
const HISTORY = 8;
let live = null;   // the running paper, also held here for browsers that refuse storage

const day = (at) => new Date(at).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
const partOf = (q) => chapterById.get(q.chapter).part;
const answered = (a) => a !== undefined && a !== '';

export function renderExam() {
  progress.register(ID, { sections: [], quizIds: Object.keys(PAPERS), challengeId: null });
  let current = live ?? storage.get(KEY);
  if (!(current?.paper in PAPERS) || !FORMS.includes(current.form)) current = null;
  let stopClock = null, gone = false;
  const body = el('div', { class: 'tab-body' });

  const save = () => { live = current; if (current) storage.set(KEY, current); else storage.remove(KEY); };
  const stop = () => { stopClock?.(); stopClock = null; };
  const put = (...nodes) => { stop(); body.replaceChildren(...nodes.flat().filter(Boolean)); scrollTo(0, 0); };
  const end = () => current.startedAt + PAPERS[current.paper].minutes * 60_000;

  /** Load a form, then draw. The exam cannot be shown without it, so failure offers a retry. */
  async function withForm(form, draw) {
    put(el('p', { class: 'muted-p', role: 'status' }, 'Loading the paper…'));
    let content;
    try { content = await loadForm(form); } catch (e) {
      console.error(e);
      if (!gone) put(el('p', { class: 'muted-p', role: 'alert' }, 'The paper could not load. A paper you have started is kept.'), el('button', { class: 'btn', type: 'button', onclick: () => withForm(form, draw) }, 'Try again'));
      return;
    }
    if (!gone) draw(content);
  }

  // ── Overview
  function overview() {
    put(
      el('ul', { class: 'presets' }, Object.values(PAPERS).map((paper) => {
        const r = paperResult(progress.state, paper.id);
        const what = paper.id === 'written'
          ? `42 questions from all seven parts · ${paper.minutes} minutes. Pass with ${PASS.core * 100}% of the 36 essential questions, and at least half in every part. The 6 advanced questions are marked separately.`
          : `3 new problems, medium to interview level · ${paper.minutes} minutes. Pass with ${PASS.coding} of 3 solved. A problem is solved when its tests pass in time.`;
        return el('li', {},
          el('div', {}, el('h3', {}, paper.title), el('p', { class: 'muted-p' }, what),
            r ? el('p', { class: 'practice-line' }, el('strong', {}, `${r.passed ? 'Passed' : 'Not passed'}: ${r.right} of ${r.of}`), ` on ${day(r.at)}. `, el('button', { class: 'btn btn-sm', type: 'button', onclick: () => review(paper.id) }, 'See the marked paper')) : null),
          el('button', { class: 'btn btn-primary', type: 'button', onclick: () => start(paper.id) }, r ? 'Retake' : 'Start'));
      })),
      el('section', { class: 'dash-section' },
        sectionHead('How the exam works'),
        el('ul', { class: 'constraints' }, [
          'Take the papers in any order, on the same day or not. Each has its own clock, which keeps running if you leave the page.',
          'Nothing is marked until you hand in or time runs out. Then every answer is explained.',
          'Work without notes, the chapters or other tools. Paper and pencil are fine.',
          'There are two forms, and a retake uses the other one. Your latest result counts.',
          'Missed questions go into your weakness analysis, and both results into your readiness score.',
        ].map((t) => el('li', {}, t)))),
      history());
  }

  function history() {
    const rows = Object.values(PAPERS).flatMap((p) => (paperResult(progress.state, p.id)?.history ?? []).map((h) => ({ ...h, title: p.title }))).sort((a, b) => b.at - a.at);
    return rows.length ? el('section', { class: 'dash-section' },
      sectionHead('Your attempts'),
      el('ul', { class: 'history' }, rows.map((h) => el('li', {}, el('div', { class: 'history-head' },
        el('strong', {}, h.title), el('span', { class: 'topic-detail' }, `${day(h.at)} · form ${String(h.form).toUpperCase()} · ${h.passed ? 'passed' : 'not passed'}`), el('span', { class: 'mono history-score' }, `${h.right}/${h.of}`)))))) : null;
  }

  function start(paper) {
    const last = paperResult(progress.state, paper);
    const form = last ? FORMS[(FORMS.indexOf(last.form) + 1) % FORMS.length] : FORMS[0];
    withForm(form, (content) => {   // the clock starts only once the paper is there
      current = { paper, form, startedAt: Date.now(), answers: {}, items: content.problems.map((p) => ({ id: p.id, notes: '' })) };
      save();
      run(content);
    });
  }

  // ── Running
  function run(content) {
    if (Date.now() >= end()) return finish(content);
    const written = current.paper === 'written';
    const count = el('span', { class: 'topic-detail' });
    const sync = () => {
      count.textContent = written ? `${content.questions.filter((q) => answered(current.answers[q.id])).length} of ${content.questions.length} answered` : PAPERS.coding.title;
    };
    sync();
    const time = countdown(end(), () => finish(content));
    put(
      el('div', { class: 'iv-bar' }, time.nodes, count,
        confirmButton({ label: 'Hand in', confirmLabel: 'Hand in', message: 'Hand in the paper and see it marked?', tone: 'primary', onConfirm: () => finish(content) })),
      written ? questionSheet(content, sync) : problemSheet(content),
      el('div', { class: 'iv-abandon' }, confirmButton({ label: 'Discard this attempt', confirmLabel: 'Discard', message: 'Stop without a result?', onConfirm: () => { current = null; save(); overview(); } })));
    stopClock = time.stop;
  }

  /** Panels are built once and kept, so answers and editors survive switching tabs. */
  function tabs(label, names, build) {
    const host = el('div', {}), built = new Map();
    const show = (i) => {
      if (!built.has(i)) built.set(i, build(i));
      host.replaceChildren(built.get(i));
      seg.setValue(i);
      next.hidden = i === names.length - 1;
      next.onclick = () => { show(i + 1); seg.scrollIntoView({ block: 'center' }); };
    };
    const seg = segmented({ label, value: 0, options: names.map((name, i) => ({ value: i, label: name })), onChange: (i) => show(i) });
    const next = el('button', { class: 'btn', type: 'button' }, 'Next', icon('arrow'));
    show(0);
    return [seg, host, el('div', { class: 'more-row' }, next)];
  }

  function questionSheet({ questions }, onChange) {
    const parts = PARTS.filter((p) => questions.some((q) => partOf(q) === p.id));
    return tabs('Part', parts.map((p) => `Part ${p.num}`), (i) => el('section', { class: 'check-group' },
      el('h2', {}, parts[i].title),
      el('div', { class: 'check-items' }, questions.map((q, n) => (partOf(q) !== parts[i].id ? null : renderQuizItem(q, {
        chapterId: ID, number: n + 1, chosen: current.answers[q.id],
        onChoose: (choice) => { if (!current) return; current.answers[q.id] = choice; save(); onChange(); },
      }))))));
  }

  function problemSheet({ problems }) {
    return tabs('Problem', problems.map((_, i) => `Problem ${i + 1}`), (i) => {
      const p = problems[i], item = current.items[i];
      const notes = el('textarea', { class: 'answer-box', rows: 5, 'aria-label': 'Your notes', placeholder: 'Notes: your approach and its complexity…' });
      notes.value = item.notes;
      notes.addEventListener('input', () => { item.notes = notes.value; if (current) save(); });
      return el('div', { class: 'iv-problem' }, ...bareProblem(p), notes,
        playground({ key: `exam.${current.startedAt}.${p.id}`, summary: 'Write and run your solution', starter: async () => (await import('../playground/starters.js')).default[p.id] ?? '', tests: p.tests,
          onRun: ({ passed }) => {
            if (!current || Date.now() > end()) return;
            item.ran = true;
            if (passed) item.solved = true;
            save();
          } }));
    });
  }

  // ── Marking
  function record(paper, result) {
    const before = paperResult(progress.state, paper)?.history ?? [];
    const entry = { at: result.at, form: result.form, right: result.right, of: result.of, passed: result.passed };
    progress.answer(ID, paper, result.passed, { ...result, history: [entry, ...before.filter((h) => h.at !== result.at)].slice(0, HISTORY) });
  }

  function finish(content) {
    const { paper, form, startedAt: at } = current;
    const used = Math.max(1, Math.round((Math.min(Date.now(), end()) - at) / 60_000));
    if (paper === 'written') record(paper, { form, at, used, answers: current.answers, ...markWritten(content.questions, current.answers) });
    else {
      record(paper, { form, at, used, items: current.items, ...markCoding(current.items) });
      current.items.forEach((i, n) => progress.setProblem(ID, i.id, content.problems[n], ...(i.solved ? ['solved', 'none'] : ['review'])));
    }
    current = null;
    save();
    review(paper);
  }

  // ── Marked paper
  function review(paper) {
    const r = paperResult(progress.state, paper);
    if (!r) return overview();
    withForm(r.form, (content) => put(
      paper === 'written' ? markedQuestions(content, r) : markedProblems(content, r),
      el('div', { class: 'more-row' }, el('button', { class: 'btn', type: 'button', onclick: overview }, 'Back to the exam'), el('a', { class: 'btn btn-primary', href: '#readiness-report' }, 'See your readiness score'))));
  }

  const verdict = (r, unit, msg) => el('div', { class: 'score' },
    el('div', { class: 'score-row' }, statusIcon(r.passed ? 'mastered' : 'started', r.right / r.of),
      el('span', { class: 'score-num mono' }, `${r.right}/${r.of}`), el('span', { class: 'score-label' }, unit, el('span', { class: 'muted' }, ` · ${r.passed ? 'passed' : 'not passed'} · ${r.used} ${r.used === 1 ? 'minute' : 'minutes'}`))),
    meter(r.right / r.of, { label: unit, tone: r.passed ? 'good' : 'accent' }),
    el('p', { class: 'score-msg' }, msg));

  function markedQuestions({ questions }, r) {
    const parts = PARTS.filter((p) => r.parts[p.id]);
    const low = parts.filter((p) => r.parts[p.id].right / r.parts[p.id].of < PASS.part);
    const need = Math.ceil(r.of * PASS.core);
    const msg = r.passed ? 'You passed the written paper. Read the explanations of anything you missed.'
      : [r.right < need ? `You need ${need} essential questions right.` : '', low.length ? `At least half is needed in every part; too few in ${low.map((p) => p.title).join(', ')}.` : ''].filter(Boolean).join(' ');
    return [
      verdict(r, 'essential questions correct', msg),
      el('ul', { class: 'coverage' }, parts.map((p) => {
        const s = r.parts[p.id];
        return el('li', {}, el('div', { class: 'history-head' }, el('strong', {}, p.title), el('span', { class: 'mono history-score' }, `${s.right}/${s.of}`)), meter(s.right / s.of, { label: p.title, tone: s.right / s.of >= PASS.core ? 'good' : 'accent' }));
      })),
      el('p', { class: 'practice-line' }, `Advanced/Optional questions, not counted above: ${r.advanced.right} of ${r.advanced.of} correct.`),
      ...tabs('Part', parts.map((p) => `Part ${p.num}`), (i) => el('section', { class: 'check-group' },
        el('h2', {}, parts[i].title),
        el('div', { class: 'check-items' }, questions.map((q, n) => (partOf(q) !== parts[i].id ? null : el('div', {},
          renderQuizItem(q, { chapterId: ID, number: n + 1, review: r.answers[q.id] === '' ? null : r.answers[q.id] ?? null }),
          el('p', { class: 'topic-detail' }, 'Taught in ', el('a', { href: `#${q.chapter}` }, chapterById.get(q.chapter).title), chapterById.get(q.chapter).label === 'advanced' ? ' (Advanced/Optional)' : ''))))))),
    ];
  }

  function markedProblems({ problems }, r) {
    // Code that never ran (no Python in this browser) may be judged by the reader; code that failed may not.
    const judge = (i, solved) => {
      const items = r.items.map((x, n) => (n === i ? { ...x, solved, judged: true } : x));
      progress.setProblem(ID, items[i].id, problems[i], ...(solved ? ['solved', 'none'] : ['review']));
      record('coding', { ...r, items, ...markCoding(items) });
      review('coding');
    };
    return [
      verdict(r, 'problems solved', r.passed ? 'You passed the coding paper. Compare your code with the solutions.' : `You need ${PASS.coding} problems solved. Study the solutions, then write them again tomorrow without looking.`),
      ...problems.map((p, i) => {
        const item = r.items[i] ?? {};
        return el('section', { class: 'iv-review' },
          el('h2', {}, `Problem ${i + 1}: ${p.title}`),
          el('p', { class: 'practice-line' }, el('strong', {}, item.solved ? 'Solved' : 'Not solved'), item.judged ? ', by your own judgement.' : item.ran ? (item.solved ? ': all tests passed in time.' : ': the tests did not all pass in time.') : ': the code was never run.'),
          item.notes ? el('pre', { class: 'iv-notes' }, item.notes) : null,
          renderProblem(p, { chapterId: ID, codeKey: `exam.${r.at}.${p.id}`, afterwards: true }),
          item.ran ? null : el('div', { class: 'problem-foot' }, el('span', { class: 'label' }, 'If Python could not run, trace the tests by hand'),
            segmented({ label: `Result for ${p.title}`, value: item.judged ? (item.solved ? 'yes' : 'no') : '', options: [{ value: 'yes', label: 'My code was right' }, { value: 'no', label: 'It was not' }], onChange: (v) => judge(i, v === 'yes') })));
      }),
    ];
  }

  const node = masteryPage(ID, { title: 'The final exam', dek: 'Two papers on everything you have studied: one to show that you understand it, one to show that you can use it. No hints, and nothing is marked until the end.' }, body);
  if (current) withForm(current.form, run); else overview();
  return { node, destroy: () => { gone = true; stop(); } };
}
