// Pattern recognition drill: a problem with its title and tags hidden; the reader names the
// pattern, then sees the signal they should have caught. The latest answer per problem is
// saved in the 'pattern-drill' record, so it syncs and feeds the weakness report.
import { el, icon } from '../core/dom.js';
import { inline } from '../render/inline.js';
import { renderBlocks } from '../render/blocks.js';
import { segmented, sectionHead } from '../ui/kit.js';
import { loadChapter } from '../core/loader.js';
import { progress } from '../core/progress.js';
import { PROBLEMS } from '../views/practice.js';
import { PATTERNS, chapterById } from '../data/curriculum.js';
import { patternStats } from './analysis.js';
import { masteryPage } from './page.js';

const ID = 'pattern-drill';
const ROUND = 10;
const patternById = new Map(PATTERNS.map((p) => [p.id, p]));

/** Patterns that are commonly mistaken for one another: they make the better wrong options. */
const CONFUSABLE = {
  'two-pointers': ['sliding-window', 'fast-slow', 'binary-search'],
  'sliding-window': ['two-pointers', 'prefix-sum', 'monotonic-queue'],
  'prefix-sum': ['sliding-window', 'difference-array', 'hash-counting'],
  'difference-array': ['prefix-sum', 'intervals'],
  'hash-counting': ['sorting', 'two-pointers', 'prefix-sum'],
  'binary-search': ['two-pointers', 'binary-search-answer'],
  'binary-search-answer': ['binary-search', 'greedy', 'dp-1d'],
  greedy: ['dp-1d', 'sorting', 'intervals'],
  'dp-1d': ['greedy', 'backtracking', 'knapsack'],
  'dp-2d': ['dp-1d', 'bfs', 'dp-subsequence'],
  backtracking: ['dp-1d', 'dfs', 'dp-bitmask'],
  bfs: ['dfs', 'shortest-path', 'dp-2d'],
  dfs: ['bfs', 'union-find', 'backtracking'],
  'union-find': ['dfs', 'bfs', 'topological-sort'],
  'shortest-path': ['bfs', 'dp-2d', 'greedy'],
  'top-k': ['sorting', 'two-heaps', 'k-way-merge'],
  'monotonic-stack': ['stack', 'monotonic-queue', 'two-pointers'],
  'monotonic-queue': ['sliding-window', 'top-k', 'monotonic-stack'],
  knapsack: ['dp-1d', 'backtracking', 'greedy'],
};

const source = { from: '' };   // kept while the app is open

const shuffle = (list) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

/**
 * A round that spreads across patterns: each pattern gives one problem before any gives two.
 * Inside a pattern, problems last answered wrong come first, then unseen ones.
 */
export function pickRound(pool, answers, size = ROUND) {
  const rank = (p) => answers[p.id] ? (answers[p.id].ok ? 2 : 0) : 1;
  const groups = new Map();
  for (const p of shuffle(pool)) (groups.get(p.patterns[0]) ?? groups.set(p.patterns[0], []).get(p.patterns[0])).push(p);
  const lists = shuffle([...groups.values()]).map((l) => l.sort((a, b) => rank(a) - rank(b)));
  const round = [];
  for (let i = 0; round.length < size && lists.some((l) => l[i]); i++) {
    for (const l of lists) if (l[i] && round.length < size) round.push(l[i]);
  }
  return shuffle(round);
}

/** The right pattern plus three wrong ones, confusable ones first; never another of the problem's own. */
export function choicesFor(problem) {
  const own = new Set(problem.patterns);
  const near = shuffle(CONFUSABLE[problem.patterns[0]] ?? []).filter((id) => !own.has(id)).slice(0, 2);
  const rest = shuffle(PATTERNS.map((p) => p.id).filter((id) => !own.has(id) && !near.includes(id))).slice(0, 3 - near.length);
  return shuffle([problem.patterns[0], ...near, ...rest]);
}

export function renderDrill() {
  const body = el('div', { class: 'tab-body' });

  function setup() {
    const line = el('p', { class: 'practice-line', 'aria-live': 'polite' });
    const pool = () => PROBLEMS.filter((p) => p.patterns.length && (source.from !== 'studied' || progress.record(patternById.get(p.patterns[0]).chapter)?.visitedAt));
    const start = el('button', { class: 'btn btn-primary', type: 'button' }, 'Start a round');
    const sync = () => {
      const n = pool().length;
      start.disabled = !n;
      line.textContent = n ? `${Math.min(ROUND, n)} problems, spread across patterns. Ones you got wrong come back first.` : 'Open a pattern chapter first, or drill all patterns.';
    };
    start.addEventListener('click', () => run(pickRound(pool(), progress.record(ID)?.quiz.answers ?? {})));
    sync();
    const from = segmented({ label: 'Patterns', value: source.from, onChange: (v) => { source.from = v; sync(); }, options: [{ value: '', label: 'All patterns' }, { value: 'studied', label: 'Patterns you have studied' }] });
    body.replaceChildren(from, line, el('div', {}, start), results());
  }

  function results() {
    const rows = patternStats(progress.state, PROBLEMS).filter((s) => s.drilled).sort((a, b) => a.right / a.drilled - b.right / b.drilled || b.drilled - a.drilled);
    return el('section', { class: 'dash-section' },
      sectionHead('Your record', 'Recognition by pattern'),
      rows.length ? el('div', { class: 'table-wrap' }, el('table', { class: 'stats-table' },
        el('thead', {}, el('tr', {}, el('th', { scope: 'col' }, 'Pattern'), el('th', { scope: 'col' }, 'Recognised'), el('th', { scope: 'col' }, 'Problems drilled'))),
        el('tbody', {}, rows.map((s) => el('tr', {}, el('th', { scope: 'row' }, el('a', { href: `#${patternById.get(s.id).chapter}` }, patternById.get(s.id).title)), el('td', { class: 'mono' }, `${Math.round((s.right / s.drilled) * 100)}%`), el('td', { class: 'mono' }, String(s.drilled)))))))
        : el('p', { class: 'muted-p' }, 'No answers yet. After a round, your accuracy for each pattern is listed here, weakest first.'));
  }

  function run(round) {
    let at = 0;
    const log = [];
    const card = el('div', { class: 'drill' });
    body.replaceChildren(card);

    async function show() {
      if (at >= round.length) return summary();
      const meta = round[at];
      card.replaceChildren(el('p', { class: 'muted-p', role: 'status' }, 'Loading the problem…'));
      scrollTo(0, 0);
      let p;
      try {
        const { chapter } = await loadChapter(meta.chapter);
        p = [...chapter.problems, chapter.assessment.masteryChallenge].find((x) => x.id === meta.id);
      } catch (e) {
        console.error(e);
        card.replaceChildren(el('p', { class: 'muted-p' }, 'This problem could not load.'), el('button', { class: 'btn', type: 'button', onclick: show }, icon('retry'), 'Try again'));
        return;
      }
      if (!card.isConnected) return;
      const feedback = el('div', { class: 'drill-feedback', 'aria-live': 'polite' });
      const options = el('div', { class: 'drill-options', role: 'group', 'aria-label': 'Which pattern solves it?' },
        choicesFor(meta).map((id) => el('button', { class: 'btn drill-option', type: 'button', 'data-id': id, onclick: () => answer(id) }, patternById.get(id).title)));
      card.replaceChildren(
        el('p', { class: 'label' }, `Problem ${at + 1} of ${round.length}`),
        el('div', { class: 'problem-statement' }, renderBlocks(p.statement, 3)),
        el('div', { class: 'examples' }, p.examples.map((x) => el('div', { class: 'example' },
          el('div', { class: 'io' }, el('span', { class: 'io-k' }, 'Input'), el('code', { class: 'io-v' }, x.input)),
          el('div', { class: 'io' }, el('span', { class: 'io-k' }, 'Output'), el('code', { class: 'io-v' }, x.output))))),
        el('div', { class: 'problem-part' }, el('span', { class: 'label' }, 'Constraints'), el('ul', { class: 'constraints' }, p.constraints.map((c) => el('li', {}, ...inline(c))))),
        el('h3', {}, 'Which pattern solves it?'),
        options, feedback);

      function answer(chosen) {
        const right = meta.patterns.includes(chosen);
        progress.answer(ID, meta.id, right, chosen);
        log.push({ meta, chosen, right });
        for (const b of options.children) {
          b.disabled = true;
          if (meta.patterns.includes(b.dataset.id)) b.classList.add('is-correct');
          else if (b.dataset.id === chosen) b.classList.add('is-wrong');
        }
        const key = patternById.get(meta.patterns[0]);
        const next = el('button', { class: 'btn btn-primary', type: 'button', onclick: () => { at++; show(); } }, at + 1 < round.length ? 'Next problem' : 'See the result', icon('arrow'));
        feedback.replaceChildren(
          el('p', {}, el('strong', {}, right ? 'Correct. ' : 'Not this one. '), `The problem was “`, ...inline(p.title), '” from ', el('a', { href: `#${meta.chapter}` }, chapterById.get(meta.chapter).title), '.'),
          el('p', {}, el('strong', {}, `${key.title} is cued by: `), key.signal),
          right ? null : el('p', {}, el('strong', {}, `${patternById.get(chosen).title} `), 'is cued differently: ', patternById.get(chosen).signal),
          el('p', {}, el('strong', {}, 'How it applies here: '), ...inline(p.optimized.idea), ' Time ', ...inline(p.optimized.time), ', space ', ...inline(p.optimized.space), '.'),
          el('div', {}, next));
        next.focus({ preventScroll: true });
      }
    }

    function summary() {
      const right = log.filter((x) => x.right).length;
      const missed = log.filter((x) => !x.right);
      card.replaceChildren(
        el('h2', {}, `${right} of ${log.length} recognised`),
        missed.length ? el('ul', { class: 'topic-list attention' }, missed.map((x) => el('li', {}, el('span', {}), el('div', {},
          el('a', { href: `#${patternById.get(x.meta.patterns[0]).chapter}` }, patternById.get(x.meta.patterns[0]).title),
          el('span', { class: 'topic-detail' }, `You chose ${patternById.get(x.chosen).title} for “${x.meta.title}”.`)))))
          : el('p', { class: 'muted-p' }, 'Every pattern recognised.'),
        el('div', {}, el('button', { class: 'btn btn-primary', type: 'button', onclick: setup }, 'Done')));
      scrollTo(0, 0);
    }
    show();
  }

  setup();
  return { node: masteryPage(ID, { title: 'Name the pattern', dek: 'Read the statement, look at the constraints and decide before any code. Recognising the technique is the first thing an interview tests.' }, body) };
}
