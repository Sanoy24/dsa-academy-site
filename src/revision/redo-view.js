// Redo tab of the Revision page. A redo is blind: the title, the statement and a fresh editor, with
// no pattern, chapter name, solution or earlier code until the reader stops. A redo in progress
// survives a reload, and each one has its own editor entry, so earlier code is never overwritten.
import { el, icon } from '../core/dom.js';
import { inline } from '../render/inline.js';
import { codePanel, confirmButton, disclosure, levelBadge, sectionHead, segmented } from '../ui/kit.js';
import { playground } from '../playground/playground.js';
import { hints, patternTitle, solutions, whatStopped } from '../practice/problem.js';
import { bareProblem } from '../views/interview.js';
import { PROBLEMS } from '../views/practice.js';
import { loadChapter } from '../core/loader.js';
import { progress } from '../core/progress.js';
import { storage } from '../core/storage.js';
import { codeStore, savedCode } from '../core/code-store.js';
import { chapterById } from '../data/curriculum.js';
import { DAILY, doneToday, GAPS, pickRedos, redoList, stepAfter } from './redo.js';

const KEY = 'dsa.redo.v1';
const RESULTS = [
  { value: 'none', label: 'Solved on my own' },
  { value: 'hints', label: 'Solved with hints' },
  { value: 'solution', label: 'Could not solve it' },
];
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const date = (t) => new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

/** @type {{ chapter: string, problem: string, startedAt: number, hints: number, ran: boolean, passed: boolean, finished: boolean, help: string }|null} */
let run = storage.get(KEY);   // also held here for browsers that refuse storage
const save = () => { if (run) storage.set(KEY, run); else storage.remove(KEY); };
const codeKey = (r) => `redo.${r.problem}.${r.startedAt}`;

/** The newest code from before this redo: an earlier redo's, else what was written in the lesson. */
function earlierCode({ problem, startedAt }) {
  const all = savedCode(), prefix = `redo.${problem}.`;
  const last = Object.keys(all).filter((k) => k.startsWith(prefix)).map((k) => Number(k.slice(prefix.length))).filter((t) => t < startedAt).sort((a, b) => b - a)[0];
  return last ? { code: all[prefix + last], title: `Your redo of ${date(last)}` } : all[problem] ? { code: all[problem], title: 'Your code from the lesson' } : null;
}

export function redoTab() {
  const body = el('div', { class: 'tab-body redo' });
  const top = () => { draw(); scrollTo(0, 0); body.querySelector('h2, .practice-line')?.focus({ preventScroll: true }); };
  const heading = (nodes) => { nodes[0].tabIndex = -1; return nodes; };

  function draw() {
    // Progress was reset, or the problem was set to "not started", since this redo began.
    if (run && progress.problem(run.chapter, run.problem) !== 'solved') { run = null; save(); }
    if (!run) { body.replaceChildren(...queue()); return; }
    const mine = run;
    body.replaceChildren(el('p', { class: 'muted-p', role: 'status' }, 'Loading the problem…'));
    loadChapter(run.chapter).then(({ chapter }) => {
      if (run !== mine) return;
      const p = [...chapter.problems, chapter.assessment.masteryChallenge].find((x) => x.id === mine.problem);
      body.replaceChildren(...heading(mine.finished ? compare(p) : solve(p)));
    }).catch((e) => {
      console.error(e);
      if (run === mine) body.replaceChildren(el('p', { class: 'muted-p' }, 'This problem could not load. Reload the page; your redo is kept.'));
    });
  }

  function queue() {
    const list = redoList(progress.state, PROBLEMS), today = doneToday(progress.state, PROBLEMS);
    const due = list.filter((x) => x.due <= Date.now()).length;
    const enough = today.count >= DAILY;
    const picked = pickRedos(list, { n: enough ? 1 : DAILY - today.count, after: today.pattern });
    const start = (x) => {
      run = { chapter: x.chapter, problem: x.id, startedAt: Date.now(), hints: 0, ran: false, passed: false, finished: false, help: '' };
      save();
      top();
    };
    const line = el('p', { class: 'practice-line', tabindex: -1 });
    if (!list.length) line.append('Nothing to redo yet. ', el('a', { href: '#practice' }, 'Solve a problem'), `, and it comes back here ${GAPS[0]} days later.`);
    else if (!due) line.append(el('strong', {}, today.count ? 'Done for today.' : 'Nothing to redo today.'), ` Next one: ${date(list[0].due)}.`);
    else if (enough) line.append(el('strong', {}, `${plural(today.count, 'problem')} redone today. That is enough.`), ' The rest can wait for another day.');
    else line.append(el('strong', {}, `${plural(picked.length, 'problem')} for today.`), due > picked.length ? ' The others wait for later days.' : '');
    const rows = el('ul', { class: 'presets' }, picked.map((x) => el('li', {},
      el('div', {}, el('h3', {}, ...inline(x.title)), el('p', {}, levelBadge(x.level))),
      el('button', { class: 'btn', type: 'button', 'aria-label': `Redo ${x.title}`, onclick: () => start(x) }, 'Redo'))));
    return [
      line,
      picked.length && enough ? disclosure({ summary: 'Do one more anyway', body: rows }) : picked.length ? rows : null,
      el('section', { class: 'dash-section' },
        sectionHead('How problems come back'),
        el('p', { class: 'section-note' }, `A solved problem returns after ${GAPS.slice(0, -1).join(', ')} and ${GAPS.at(-1)} days, then rests. Solve it on your own and it moves to the next gap. With hints, it repeats the same gap. If you could not solve it, it starts again at ${GAPS[0]} days. Research supports spreading practice out, but these exact numbers are our choice.`)),
    ].filter(Boolean);
  }

  function solve(p) {
    const tested = !!p.tests?.length;
    const stop = el('button', { class: 'btn', type: 'button' });
    const passed = el('p', { class: 'practice-line', 'aria-live': 'polite' });
    const sync = () => {
      const done = run.passed || !tested;
      stop.textContent = done ? 'Finish and compare' : 'Stop and see the solution';
      stop.classList.toggle('btn-primary', done);
      passed.textContent = run.passed ? 'All tests pass.' : '';
    };
    stop.addEventListener('click', () => {
      run.finished = true;
      run.help = run.passed ? (run.hints ? 'hints' : 'none') : run.ran ? 'solution' : '';
      save();
      top();
    });
    const mine = run;
    const editor = playground({
      key: codeKey(run), summary: 'Write and run your solution', tests: p.tests,
      starter: async () => (await import('../playground/starters.js')).default[p.id] ?? '',
      onRun: ({ edited, passed: ok }) => {
        if (run !== mine || run.finished || !edited) return;
        run.ran = true;
        if (ok) run.passed = true;
        save();
        sync();
      },
    });
    editor.open = true;
    // Hints opened after the tests pass are study, not help.
    const help = hints(p.hints, (n) => { if (run === mine && !run.passed) { run.hints = Math.max(run.hints, n); save(); } });
    sync();
    return [
      ...bareProblem(p),
      editor,
      help ? disclosure({ summary: 'Stuck?', body: [el('p', { class: 'muted-p' }, 'Try to remember for a few minutes first: that effort is what makes it stick. If you take a hint, the problem repeats the same gap.'), help.node] }) : null,
      passed,
      el('div', { class: 'redo-actions' }, stop,
        confirmButton({ label: 'Put it back', confirmLabel: 'Put it back', message: 'Drop this redo and its code? The problem stays in your queue.', onConfirm: () => { storage.remove(codeStore(codeKey(run))); run = null; save(); top(); } })),
    ].filter(Boolean);
  }

  function compare(p) {
    const now = storage.get(codeStore(codeKey(run))), before = earlierCode(run);
    const meta = chapterById.get(run.chapter);
    const attempt = () => progress.attempt(run.chapter, run.problem);
    const next = attempt()?.next;
    const stopped = whatStopped({ attempt, note: (patch) => progress.noteAttempt(run.chapter, run.problem, patch) });
    const when = el('p', { class: 'practice-line', 'aria-live': 'polite' });
    const done = el('button', { class: 'btn btn-primary', type: 'button' }, icon('check'), 'Save');
    const sync = () => {
      const h = run.help;
      stopped.show(h === 'hints' || h === 'solution');
      done.disabled = !h;
      const gap = GAPS[stepAfter(progress.redo(run.chapter, run.problem)?.step ?? 0, h)];
      when.textContent = !h ? 'Choose a result to save this redo.' : gap ? `It comes back in ${gap} days.` : 'That was the last gap. This problem now rests.';
    };
    done.addEventListener('click', () => {
      progress.recordRedo(run.chapter, run.problem, run.help, { hints: run.hints });
      run = null;
      save();
      top();
    });
    const nodes = [
      el('h2', {}, ...inline(p.title)),
      el('p', { class: 'problem-source' }, 'From ', el('a', { href: `#${run.chapter}` }, `${meta.num}. ${meta.title}`), p.patterns?.length ? `. ${p.patterns.length > 1 ? 'Patterns' : 'Pattern'}: ${p.patterns.map(patternTitle).join(', ')}.` : ''),
      next ? el('p', {}, el('strong', {}, 'Your note from last time: '), `Next time I will… ${next}`) : null,
      el('div', { class: 'redo-compare' },
        typeof now === 'string' ? codePanel(now, { title: 'Today' }) : el('p', { class: 'muted-p' }, 'You wrote no code this time.'),
        before ? codePanel(before.code, { title: before.title }) : el('p', { class: 'muted-p' }, 'No earlier code of yours is saved in this browser.')),
      ...solutions(p),
      el('div', { class: 'problem-foot' },
        el('div', { class: 'foot-row' }, el('span', { class: 'label' }, 'How did it go?'),
          segmented({ label: `Result for ${p.title}`, value: run.help, options: RESULTS, onChange: (v) => { run.help = v; save(); sync(); } })),
        stopped.node),
      when,
      el('div', { class: 'redo-actions' }, done),
    ].filter(Boolean);
    sync();
    return nodes;
  }

  draw();
  return [body];
}
