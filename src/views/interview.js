// Timed rounds: unseen problems with no hints, patterns or solutions until time is called.
// Two modes share the engine. Interview mode adds a think-aloud checklist and is self-graded.
// The timed coding assessment counts a problem as solved when its tests pass before the clock
// stops. Both go into the history, and a running session survives a reload.
import { el, icon } from '../core/dom.js';
import { inline } from '../render/inline.js';
import { renderBlocks } from '../render/blocks.js';
import { confirmButton, levelBadge, segmented, selectField, sectionHead } from '../ui/kit.js';
import { playground } from '../playground/playground.js';
import { renderProblem } from '../practice/problem.js';
import { loadChapter } from '../core/loader.js';
import { storage } from '../core/storage.js';
import { codeStore } from '../core/code-store.js';
import { progress } from '../core/progress.js';
import { PARTS, chapterById } from '../data/curriculum.js';
import { PROBLEMS } from './practice.js';
import { masteryPage } from '../mastery/page.js';

/** Levels are one list per problem, in the order they are asked. */
const PRESETS = [
  { id: 'warmup', label: 'Warm-up', minutes: 20, slots: [['easy', 'medium']] },
  { id: 'onsite', label: 'Standard round', minutes: 45, slots: [['medium'], ['hard', 'interview']] },
  { id: 'long', label: 'Long round', minutes: 70, slots: [['medium'], ['hard', 'interview'], ['hard', 'interview']] },
];

const TESTS = [
  { id: 'screen', label: 'Screening test', minutes: 30, slots: [['easy', 'medium'], ['medium']] },
  { id: 'coding', label: 'Coding assessment', minutes: 60, slots: [['medium'], ['medium', 'hard'], ['hard', 'interview']] },
  { id: 'loop', label: 'Full loop', minutes: 90, slots: [['easy', 'medium'], ['medium'], ['hard'], ['interview']] },
];

const MODES = {
  interview: { kind: 'interview', key: 'dsa.interview.v1', presets: PRESETS, checklist: true },
  test: { kind: 'test', key: 'dsa.test.v1', presets: TESTS, checklist: false, needsTests: true },
};

const STEPS = [
  ['clarify', 'Clarify', 'Restate the problem. Ask about size limits, empty input, duplicates and ties.'],
  ['brute', 'Brute force', 'Say the simplest correct approach and its cost before writing anything.'],
  ['optimize', 'Optimize', 'Name the repeated work. Choose the structure or pattern that removes it.'],
  ['code', 'Code', 'Write it with clear names, saying what each part does.'],
  ['test', 'Test', 'Trace a normal case and an edge case by hand, then run it.'],
  ['analyze', 'Analyze', 'State time and space, and justify both.'],
];

const OUTCOMES = [{ value: 'solved', label: 'Solved it' }, { value: 'partly', label: 'Partly' }, { value: 'no', label: 'Not solved' }];
const STATUS_OF = { solved: 'solved', partly: 'attempted', no: 'review' };

const live = new Map();   // mode kind → session, also held here for browsers that refuse storage
const source = { pool: '' };

const steps = (item) => STEPS.filter(([id]) => item.checks[id]).length;
const clock = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

/**
 * One problem per slot, with tests where possible, never twice from one chapter. Problems not yet
 * tried come first; solved ones are used only if nothing else is left.
 */
export function pick(preset, pool, needsTests = false) {
  const inPool = (p) => {
    if (needsTests && !p.hasTests) return false;
    const c = chapterById.get(p.chapter);
    if (pool === 'studied') return !!progress.record(p.chapter)?.visitedAt;
    if (pool) return c.part === pool;
    return c.part !== 'interview';   // process chapters: their problems are not fresh interview material
  };
  const chosen = [];
  for (const levels of preset.slots) {
    const free = PROBLEMS.filter((p) => inPool(p) && levels.includes(p.level) && !chosen.some((x) => x.chapter === p.chapter));
    const fresh = free.filter((p) => !progress.problem(p.chapter, p.id) && !progress.attempt(p.chapter, p.id)?.solution);
    const unsolved = free.filter((p) => progress.problem(p.chapter, p.id) !== 'solved');
    const best = [fresh, unsolved, free].find((l) => l.length) ?? [];
    const tested = best.filter((p) => p.hasTests);
    const from = tested.length ? tested : best;
    if (from.length) chosen.push(from[Math.floor(Math.random() * from.length)]);
  }
  return chosen;
}

async function problemOf(item) {
  const { chapter } = await loadChapter(item.chapter);
  return [...chapter.problems, chapter.assessment.masteryChallenge].find((p) => p.id === item.problem);
}

/** A running clock. `stop` must be called when the page goes away. */
export function countdown(end, onEnd) {
  const time = el('span', { class: 'iv-time mono', role: 'timer' });
  const warn = el('span', { class: 'sr-only', 'aria-live': 'assertive' });
  let warned = false, timer = null;
  const stop = () => clearInterval(timer);
  const tick = () => {
    const left = end - Date.now();
    time.textContent = clock(left);
    time.classList.toggle('is-low', left <= 5 * 60_000);
    if (!warned && left <= 5 * 60_000 && left > 0) { warned = true; warn.textContent = 'Five minutes left.'; }
    if (left <= 0) { stop(); onEnd(); }
  };
  tick();
  if (end > Date.now()) timer = setInterval(tick, 1000);
  return { nodes: [time, warn], stop };
}

/** A problem as an interviewer gives it: no patterns, hints or solutions. */
export const bareProblem = (p) => [
  el('h2', {}, ...inline(p.title)),
  el('p', {}, levelBadge(p.level)),
  el('div', { class: 'problem-statement' }, renderBlocks(p.statement, 3)),
  el('div', { class: 'examples' }, p.examples.map((x) => el('div', { class: 'example' },
    el('div', { class: 'io' }, el('span', { class: 'io-k' }, 'Input'), el('code', { class: 'io-v' }, x.input)),
    el('div', { class: 'io' }, el('span', { class: 'io-k' }, 'Output'), el('code', { class: 'io-v' }, x.output))))),
  el('div', { class: 'problem-part' }, el('span', { class: 'label' }, 'Constraints'), el('ul', { class: 'constraints' }, p.constraints.map((c) => el('li', {}, ...inline(c))))),
];

function timedRounds(mode) {
  let current = live.get(mode.kind) ?? storage.get(mode.key);
  const save = () => {
    live.set(mode.kind, current);
    if (current) storage.set(mode.key, current); else storage.remove(mode.key);
  };
  let stopClock = null, shown = 0;
  const body = el('div', { class: 'tab-body' });
  const stop = () => { stopClock?.(); stopClock = null; };

  function draw() {
    stop();
    if (current && !current.finishedAt && Date.now() >= current.startedAt + current.minutes * 60_000) finish();
    if (!current) body.replaceChildren(...setup());
    else if (!current.finishedAt) body.replaceChildren(...running());
    else body.replaceChildren(...review());
  }

  function finish() {
    current.finishedAt = Math.min(Date.now(), current.startedAt + current.minutes * 60_000);
    save();
  }

  function setup() {
    const note = el('p', { class: 'practice-line', 'aria-live': 'polite' });
    const pool = selectField({
      label: 'Problems from', value: source.pool, onChange: (v) => { source.pool = v; note.textContent = ''; },
      options: [{ value: '', label: 'The whole course' }, { value: 'studied', label: 'Chapters you have opened' }, ...PARTS.filter((p) => PROBLEMS.some((x) => chapterById.get(x.chapter).part === p.id) && p.id !== 'interview').map((p) => ({ value: p.id, label: p.title }))],
    });
    const start = (preset) => {
      const chosen = pick(preset, source.pool, mode.needsTests);
      if (chosen.length < preset.slots.length) { note.textContent = 'There are not enough problems of the right levels there. Choose a wider source.'; return; }
      current = { preset: preset.label, minutes: preset.minutes, startedAt: Date.now(), finishedAt: 0, items: chosen.map((p) => ({ chapter: p.chapter, problem: p.id, title: p.title, level: p.level, checks: {}, notes: '', outcome: '' })) };
      shown = 0;
      save();
      draw();
      scrollTo(0, 0);
    };
    const past = progress.sessions().filter((s) => (s.kind ?? 'interview') === mode.kind);
    return [
      pool,
      el('ul', { class: 'presets' }, mode.presets.map((p) => el('li', {},
        el('div', {}, el('h3', {}, p.label), el('p', { class: 'muted-p' }, `${p.slots.length} ${p.slots.length === 1 ? 'problem' : 'problems'} · ${p.minutes} minutes · ${p.slots.map((s) => s.join(' or ')).join(', then ')}`)),
        el('button', { class: 'btn btn-primary', type: 'button', onclick: () => start(p) }, 'Start')))),
      note,
      el('section', { class: 'dash-section' },
        sectionHead('Past sessions'),
        past.length ? el('ul', { class: 'history' }, past.map((s) => el('li', {},
          el('div', { class: 'history-head' }, el('strong', {}, s.preset), el('span', { class: 'topic-detail' }, `${new Date(s.at).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })} · ${s.used} of ${s.minutes} min`), el('span', { class: 'mono history-score' }, `${s.items.filter((i) => i.outcome === 'solved').length}/${s.items.length} solved`)),
          el('ul', {}, s.items.map((i) => el('li', {}, el('a', { href: `#${i.chapter}` }, ...inline(i.title)), el('span', { class: 'topic-detail' }, `${OUTCOMES.find((o) => o.value === i.outcome)?.label ?? ''}${mode.checklist ? ` · ${i.steps}/${STEPS.length} steps` : ''}`)))))))
          : el('p', { class: 'muted-p' }, 'No sessions yet. Your results and how long you took are listed here.')),
    ];
  }

  function running() {
    const time = countdown(current.startedAt + current.minutes * 60_000, () => { finish(); draw(); scrollTo(0, 0); });
    stopClock = time.stop;

    const panels = el('div', {});
    const open = new Map();   // index → built panel, so editors keep their content across tabs
    const show = (i) => {
      shown = i;
      if (!open.has(i)) open.set(i, attempt(current.items[i]));
      panels.replaceChildren(open.get(i));
    };
    const tabs = current.items.length > 1
      ? segmented({ label: 'Problem', value: shown, onChange: (v) => show(Number(v)), options: current.items.map((_, i) => ({ value: i, label: `Problem ${i + 1}` })) })
      : null;
    show(Math.min(shown, current.items.length - 1));
    return [
      el('div', { class: 'iv-bar' }, time.nodes, el('span', { class: 'topic-detail' }, current.preset),
        confirmButton({ label: 'Finish now', confirmLabel: 'Finish', message: 'End the session and see the solutions?', tone: 'primary', onConfirm: () => { finish(); draw(); scrollTo(0, 0); } })),
      tabs, panels,
      el('div', { class: 'iv-abandon' }, confirmButton({ label: 'Discard session', confirmLabel: 'Discard', message: 'Drop this session without recording it?', onConfirm: () => { current = null; save(); draw(); } })),
    ];
  }

  /** The problem as an interviewer would give it, plus the checklist and an editor. */
  function attempt(item) {
    const panel = el('div', { class: 'iv-problem' }, el('p', { class: 'muted-p', role: 'status' }, 'Loading the problem…'));
    problemOf(item).then((p) => {
      const notes = el('textarea', { class: 'answer-box', rows: 5, 'aria-label': 'Your notes', placeholder: mode.checklist ? 'Notes: questions you would ask, your approach, the complexity…' : 'Notes: your approach and its complexity…' });
      notes.value = item.notes;
      notes.addEventListener('input', () => { item.notes = notes.value; save(); });
      panel.replaceChildren(
        ...bareProblem(p),
        mode.checklist ? el('fieldset', { class: 'iv-steps' }, el('legend', { class: 'label' }, 'Think aloud: tick each step as you say it'),
          STEPS.map(([id, name, how]) => {
            const box = el('input', { type: 'checkbox' });
            box.checked = !!item.checks[id];
            box.addEventListener('change', () => { item.checks[id] = box.checked; save(); });
            return el('label', { class: 'iv-step' }, box, el('span', {}, el('strong', {}, name), ' ', how));
          })) : '',
        notes,
        p.tests?.length ? playground({ key: `iv.${current.startedAt}.${p.id}`, summary: 'Write and run your solution', starter: async () => (await import('../playground/starters.js')).default[p.id] ?? '', tests: p.tests,
          onRun: ({ passed }) => {
            if (!current || current.finishedAt || Date.now() > current.startedAt + current.minutes * 60_000) return;
            item.ran = true;
            if (passed) item.passed = true;
            save();
          } }) : el('p', { class: 'muted-p' }, 'This problem has no automatic tests: write your solution in the notes and trace it by hand.'));
    }).catch((e) => { console.error(e); panel.replaceChildren(el('p', { class: 'muted-p' }, 'This problem could not load. Reload the page; the session is kept.')); });
    return panel;
  }

  function review() {
    const used = Math.max(1, Math.round((current.finishedAt - current.startedAt) / 60_000));
    const note = el('p', { class: 'practice-line', 'aria-live': 'polite' });
    if (!mode.checklist) for (const i of current.items) if (i.passed) i.outcome = 'solved';
    const record = () => {
      if (current.items.some((i) => !i.outcome)) { note.textContent = 'Grade every problem first: be honest, the history is only for you.'; return; }
      for (const i of current.items) {
        // Never downgrade a problem already solved outside the clock.
        if (!(progress.problem(i.chapter, i.problem) === 'solved' && i.outcome === 'partly'))
          progress.setProblem(i.chapter, i.problem, { level: i.level, title: i.title }, STATUS_OF[i.outcome], i.outcome === 'solved' ? 'none' : undefined);   // no help exists during a round
        storage.remove(codeStore(`iv.${current.startedAt}.${i.problem}`));
      }
      progress.addSession({ at: current.startedAt, kind: mode.kind, preset: current.preset, minutes: current.minutes, used, items: current.items.map((i) => ({ chapter: i.chapter, problem: i.problem, title: i.title, level: i.level, outcome: i.outcome, steps: steps(i) })) });
      current = null;
      save();
      draw();
      scrollTo(0, 0);
    };
    return [
      el('p', { class: 'practice-line' }, el('strong', {}, `Time used: ${used} of ${current.minutes} minutes.`), mode.checklist ? ' Compare your approach with the solutions, then grade yourself. “Not solved” puts the problem on your review list.' : ` Tests passed in time on ${current.items.filter((i) => i.passed).length} of ${current.items.length}. Grade the rest yourself: “Not solved” puts a problem on your review list.`),
      ...current.items.map((item, n) => {
        const slot = el('div', {}, el('p', { class: 'muted-p', role: 'status' }, 'Loading the solutions…'));
        problemOf(item).then((p) => slot.replaceChildren(renderProblem(p, { chapterId: item.chapter, codeKey: `iv.${current?.startedAt}.${p.id}`, afterwards: true })))
          .catch((e) => { console.error(e); slot.replaceChildren(el('p', { class: 'muted-p' }, 'The solutions could not load.')); });
        const missed = STEPS.filter(([id]) => !item.checks[id]).map(([, name]) => name.toLowerCase());
        return el('section', { class: 'iv-review' },
          el('h2', {}, `Problem ${n + 1}: `, ...inline(item.title)),
          mode.checklist ? el('p', { class: 'topic-detail' }, `${steps(item)} of ${STEPS.length} steps spoken.${missed.length ? ` Skipped: ${missed.join(', ')}.` : ''}`) : null,
          item.notes ? el('pre', { class: 'iv-notes' }, item.notes) : null,
          slot,
          !mode.checklist && item.passed ? el('p', { class: 'practice-line' }, el('strong', {}, 'Solved: all tests passed before time was called.'))
            : el('div', { class: 'problem-foot' }, el('span', { class: 'label' }, 'How did it go?'),
              // A test is "solved" only by passing; self-report is allowed if the code never ran.
              segmented({ label: `Result for ${item.title}`, value: item.outcome, options: OUTCOMES.filter((o) => mode.checklist || !item.ran || o.value !== 'solved'), onChange: (v) => { item.outcome = v; save(); } })));
      }),
      note,
      el('div', { class: 'more-row' }, el('button', { class: 'btn btn-primary', type: 'button', onclick: record }, icon('check'), 'Save to history')),
    ];
  }

  draw();
  return { body, destroy: stop };
}

/** @returns {{ node: HTMLElement, destroy: () => void }} */
export function renderInterview() {
  const { body, destroy } = timedRounds(MODES.interview);
  return {
    node: el('article', { class: 'article app-page' },
      el('header', { class: 'page-head' },
        el('h1', { class: 'page-title' }, 'Solve it out loud, on the clock'),
        el('p', { class: 'dek' }, 'No hints, no pattern names and no solutions until time is called. Talk through every step as if someone is listening.')),
      body),
    destroy,
  };
}

/** The Part VIII timed coding assessment. */
export function renderTimed() {
  const { body, destroy } = timedRounds(MODES.test);
  return { node: masteryPage('timed-assessments', { title: 'Timed coding assessments', dek: 'A fixed time, several problems, and tests that decide what counts. No hints, pattern names or solutions until the clock stops.' }, body), destroy };
}
