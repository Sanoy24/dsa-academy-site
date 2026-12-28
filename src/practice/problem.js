// Practice problem: statement → examples → constraints → hints one at a time → brute force →
// optimized → why it works. Solutions sit behind disclosures so the reader tries first.
// The reader's status, the help used before their code passed and what stopped them are recorded
// (core/attempts.js); solved problems feed the dashboard and the readiness report.
import { el } from '../core/dom.js';
import { inline } from '../render/inline.js';
import { renderBlocks } from '../render/blocks.js';
import { codePanel, disclosure, levelBadge, segmented, statusIcon } from '../ui/kit.js';
import { progress } from '../core/progress.js';
import { PATTERNS } from '../data/curriculum.js';
import { playground } from '../playground/playground.js';
import { FRESH_DAYS, HELP, helpLabel, helpOf, isBetter, isOver, newAttempt, NUDGE_MINUTES, REASONS } from '../core/attempts.js';
import { timeWork } from './work-clock.js';

export const patternTitle = (id) => PATTERNS.find((p) => p.id === id)?.title ?? id;
const sentence = (s) => s[0].toUpperCase() + s.slice(1);
const STATUS = [
  { value: '', label: 'Not started' },
  { value: 'attempted', label: 'Attempted' },
  { value: 'solved', label: 'Solved' },
  { value: 'review', label: 'Review later' },
];

/**
 * The collapsed row of a problem: title, level, patterns and the reader's status mark.
 * Also used by the practice list, which only knows these fields until a problem is opened.
 * @param {{ id: string, title: string, level: string, patterns?: string[] }} p
 * @param {string} chapterId
 * @param {string} [from]  chapter name, shown where problems of many chapters are mixed
 */
export function problemHead(p, chapterId, from) {
  const mark = el('span', { class: 'problem-status' });
  const sync = () => {
    const s = progress.problem(chapterId, p.id);
    mark.replaceChildren(s === 'solved' ? statusIcon('mastered', 1, sentence(helpLabel(progress.problemHelp(chapterId, p.id)))) : s ? statusIcon('started', s === 'review' ? 0.25 : 0.5, s === 'review' ? 'Marked for review' : 'Attempted') : statusIcon('none', 0, 'Not started'));
  };
  sync();
  const summary = el('span', { class: 'problem-summary' },
    el('span', { class: 'problem-title' }, ...inline(p.title)),
    el('span', { class: 'problem-meta' }, levelBadge(p.level), ...(p.patterns ?? []).map((id) => el('span', { class: 'chip' }, patternTitle(id))), from ? el('span', { class: 'problem-from' }, from) : null),
    mark);
  return { summary, sync };
}

/**
 * @param {import('../content/schema.js').Problem} p
 * @param {{ chapterId: string, challenge?: boolean, open?: boolean, onStatus?: () => void,
 *           source?: Node|null, codeKey?: string, afterwards?: boolean }} opts  afterwards: shown once a
 *           timed round is over, which records the result itself
 */
export function renderProblem(p, { chapterId, challenge = false, open = false, onStatus, source = null, codeKey = p.id, afterwards = false }) {
  const { summary, sync: syncMark } = problemHead(p, chapterId);

  const hasTests = !!p.tests?.length;
  const status = () => progress.problem(chapterId, p.id);
  const help = () => progress.problemHelp(chapterId, p.id);
  const attempt = () => progress.attempt(chapterId, p.id);
  const note = (patch) => progress.noteAttempt(chapterId, p.id, patch);
  /** Still being worked on: unsolved, or solved with help and tried again. */
  const isOpen = () => !attempt()?.passed && (status() !== 'solved' || ['hints', 'solution'].includes(help()));

  const statusControl = segmented({
    label: `Status for ${p.title}`,
    options: STATUS,
    value: status() ?? '',
    onChange: (v) => {
      asked = !!v;
      setStatus(v || null, v === 'solved' && status() !== 'solved' ? helpOf(attempt(), hasTests) : undefined);
    },
  });
  const helpControl = segmented({ label: `How you solved ${p.title}`, options: HELP, value: '', onChange: (v) => setStatus('solved', v) });
  const helpRow = el('div', { class: 'foot-row' }, el('span', { class: 'label' }, 'How you solved it'), helpControl);
  const stopped = whatStopped({ attempt, note });
  let asked = false;   // the reader set a status on this visit: a good moment to ask what stopped them

  function setStatus(v, how) {
    progress.setProblem(chapterId, p.id, { level: p.level, title: p.title }, v, how);
    after.replaceChildren();
    syncFoot();
    syncMark();
    onStatus?.();
  }
  function syncFoot() {
    const s = status(), h = help();
    statusControl.setValue(s ?? '');
    helpRow.hidden = s !== 'solved';
    helpControl.setValue(h ?? '');
    const a = attempt();
    const helped = s === 'solved' ? h === 'hints' || h === 'solution' : s === 'review' || (s === 'attempted' && asked) || (hasTests && !!a?.solution && !a.passed);
    stopped.show(helped);
  }

  // Messages under the editor: the result to save once the tests pass, or one suggestion after a long try.
  const after = el('div', { class: 'attempt-note', 'aria-live': 'polite' });
  function offer() {
    const a = attempt(), how = helpOf(a, hasTests);
    const used = a.solution ? 'You opened a solution first.' : a.hints ? `You opened ${a.hints} ${a.hints === 1 ? 'hint' : 'hints'} first.` : 'You used no hints and no solution.';
    const save = el('button', { class: 'btn btn-primary btn-sm', type: 'button' }, `Mark as ${helpLabel(how)}`);
    save.addEventListener('click', () => {
      setStatus('solved', how);
      const done = el('p', { tabindex: -1 }, `Saved as ${helpLabel(how)}. If that is not right, change it at the end of the problem.`);
      after.replaceChildren(done);
      done.focus({ preventScroll: true });
    });
    after.replaceChildren(el('p', {}, el('strong', {}, 'All tests pass. '), used, a.minutes ? ` Time on this problem: about ${a.minutes} ${a.minutes === 1 ? 'minute' : 'minutes'}.` : ''), save);
  }
  function nudge() {
    if (!hintList?.left()) return;
    const show = el('button', { class: 'btn btn-sm', type: 'button' }, 'Show the next hint');
    show.addEventListener('click', () => { after.replaceChildren(); hintList.reveal(true); });
    after.replaceChildren(el('p', {}, `You have worked on this for about ${NUDGE_MINUTES} minutes. If you are stuck, one hint is a better use of time than the solution.`), show);
    note({ nudged: true });
  }

  // Running edited code counts as an attempt; "solved" stays the reader's own call.
  const runner = hasTests ? playground({
    key: codeKey,
    summary: 'Write and run your solution',
    starter: async () => (await import('../playground/starters.js')).default[p.id] ?? '',
    tests: p.tests,
    onRun: ({ edited, passed }) => {
      if (!edited || afterwards) return;
      if (!status()) setStatus('attempted');
      if (!passed) return;
      if (!attempt()?.passed) note({ passed: true });
      if (status() !== 'solved' || isBetter(helpOf(attempt()), help())) offer();
    },
  }) : null;

  const hintList = hints(p.hints, (n) => { if (isOpen()) note({ hints: Math.max(n, attempt()?.hints ?? 0) }); });
  const answers = solutions(p);
  for (const s of answers) {
    s.addEventListener('toggle', () => { if (s.open && isOpen() && !attempt()?.solution) { note({ solution: true }); syncFoot(); } });
  }

  const body = el('div', { class: 'problem-body' },
    source,
    el('div', { class: 'problem-statement' }, renderBlocks(p.statement, 4)),
    examples(p.examples),
    p.constraints?.length ? el('div', { class: 'problem-part' }, el('span', { class: 'label' }, 'Constraints'), el('ul', { class: 'constraints' }, p.constraints.map((c) => el('li', {}, ...inline(c))))) : null,
    hintList?.node,
    el('p', { class: 'try-first' }, 'Try it yourself before opening the solutions. Writing the brute force first is part of the method.',
      afterwards ? null : ` Help you open before your code passes is noted for your own record, and forgotten after ${FRESH_DAYS} days.`),
    runner, after,
    answers,
    el('div', { class: 'problem-foot' },
      el('div', { class: 'foot-row' }, el('span', { class: 'label' }, 'Your status'), statusControl),
      helpRow, stopped.node));
  syncFoot();

  const d = disclosure({ summary, body, open, className: `problem${challenge ? ' is-challenge' : ''}` });
  d.id = `pr-${p.id.replace(/\//g, '-')}`;
  d.addEventListener('toggle', () => {
    if (d.open && isOver(attempt())) { note({ ...newAttempt(), nudged: false }); syncFoot(); }
  });
  if (!afterwards) {
    timeWork(d, () => {
      if (!isOpen()) return;
      const minutes = (attempt()?.minutes ?? 0) + 1;
      note({ minutes });
      if (minutes >= NUDGE_MINUTES && !attempt().nudged && !attempt().solution) nudge();
    });
  }
  return d;
}

/** One question after a helped or failed attempt, and one optional line. Both are saved as they are given. */
export function whatStopped({ attempt, note }) {
  const why = segmented({ label: 'What stopped you?', options: REASONS, value: '', onChange: (v) => note({ why: v }) });
  const next = el('input', { class: 'field-input', type: 'text', maxlength: 200, autocomplete: 'off', placeholder: 'for example: check what happens when the array is empty' });
  let timer = null;
  const save = () => { clearTimeout(timer); timer = null; note({ next: next.value.trim() }); };
  next.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(save, 500); });
  next.addEventListener('change', () => { if (timer) save(); });
  const node = el('div', { class: 'stopped' },
    el('div', { class: 'foot-row' }, el('span', { class: 'label' }, 'What stopped you?'), why),
    el('label', { class: 'field' }, el('span', { class: 'label' }, 'Next time I will… (optional)'), next));
  return {
    node,
    show(on) {
      node.hidden = !on;
      why.setValue(attempt()?.why ?? '');
      if (document.activeElement !== next) next.value = attempt()?.next ?? '';
    },
  };
}

function examples(list = []) {
  if (!list.length) return null;
  return el('div', { class: 'problem-part' },
    el('span', { class: 'label' }, list.length > 1 ? 'Examples' : 'Example'),
    el('div', { class: 'examples' }, list.map((x) => el('div', { class: 'example' },
      el('div', { class: 'io' }, el('span', { class: 'io-k' }, 'Input'), el('code', { class: 'io-v' }, x.input)),
      el('div', { class: 'io' }, el('span', { class: 'io-k' }, 'Output'), el('code', { class: 'io-v' }, x.output)),
      x.explanation ? el('p', { class: 'io-why' }, ...inline(x.explanation)) : null))));
}

/**
 * Hints are revealed one at a time, so the reader takes only as much help as they need.
 * @param {(shown: number) => void} onShow
 */
export function hints(list = [], onShow) {
  if (!list.length) return null;
  const ol = el('ol', { class: 'hints' });
  let shown = 0;
  const btn = el('button', { class: 'btn btn-sm', type: 'button' });
  const sync = () => {
    btn.hidden = shown >= list.length;
    btn.textContent = shown ? `Show hint ${shown + 1} of ${list.length}` : `Show a hint (${list.length} available)`;
  };
  const reveal = (scroll = false) => {
    const li = el('li', { tabindex: -1 }, ...inline(list[shown++]));
    ol.append(li);
    li.focus({ preventScroll: true });
    if (scroll) li.scrollIntoView({ block: 'center' });
    sync();
    onShow(shown);
  };
  btn.addEventListener('click', () => reveal());
  sync();
  return { node: el('div', { class: 'problem-part' }, el('span', { class: 'label' }, 'Hints'), ol, btn), left: () => list.length - shown, reveal };
}

/** The course's own answers, each closed until opened. */
export const solutions = (p) => [
  approach('Brute force', p.bruteForce),
  approach('Optimized', p.optimized),
  disclosure({ summary: 'Why it works', className: 'solution', body: renderBlocks(p.whyItWorks, 4) }),
].filter(Boolean);

function approach(name, a) {
  if (!a) return null;
  return disclosure({
    className: 'solution',
    summary: el('span', { class: 'approach-sum' }, el('span', {}, name), el('span', { class: 'cost mono' }, el('span', {}, 'time ', ...inline(a.time)), el('span', {}, 'space ', ...inline(a.space)))),
    body: [el('p', {}, ...inline(a.idea)), codePanel(a.code, { title: name })],
  });
}

