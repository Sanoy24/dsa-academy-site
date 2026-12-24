// Practice problem: statement → examples → constraints → hints one at a time → brute force →
// optimized → why it works. Solutions sit behind disclosures so the reader tries first.
// The reader records their own status; solved problems feed the dashboard's problem stats.
import { el } from '../core/dom.js';
import { inline } from '../render/inline.js';
import { renderBlocks } from '../render/blocks.js';
import { codePanel, disclosure, levelBadge, segmented, statusIcon } from '../ui/kit.js';
import { progress } from '../core/progress.js';
import { PATTERNS } from '../data/curriculum.js';
import { playground } from '../playground/playground.js';

const patternTitle = (id) => PATTERNS.find((p) => p.id === id)?.title ?? id;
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
    mark.replaceChildren(s === 'solved' ? statusIcon('mastered', 1, 'Solved') : s ? statusIcon('started', s === 'review' ? 0.25 : 0.5, s === 'review' ? 'Marked for review' : 'Attempted') : statusIcon('none', 0, 'Not started'));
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
 *           source?: Node|null, codeKey?: string }} opts
 */
export function renderProblem(p, { chapterId, challenge = false, open = false, onStatus, source = null, codeKey = p.id }) {
  const { summary, sync: syncMark } = problemHead(p, chapterId);

  const statusControl = segmented({
    label: `Status for ${p.title}`,
    options: STATUS,
    value: progress.problem(chapterId, p.id) ?? '',
    onChange: (v) => setStatus(v || null),
  });
  function setStatus(v) {
    progress.setProblem(chapterId, p.id, { level: p.level, title: p.title }, v);
    statusControl.setValue(v ?? '');
    syncMark();
    onStatus?.();
  }
  // Running edited code counts as an attempt; "solved" stays the reader's own call.
  const runner = p.tests?.length ? playground({
    key: codeKey,
    summary: 'Write and run your solution',
    starter: async () => (await import('../playground/starters.js')).default[p.id] ?? '',
    tests: p.tests,
    onRun: ({ edited }) => { if (edited && !progress.problem(chapterId, p.id)) setStatus('attempted'); },
  }) : null;

  const body = el('div', { class: 'problem-body' },
    source,
    el('div', { class: 'problem-statement' }, renderBlocks(p.statement, 4)),
    examples(p.examples),
    p.constraints?.length ? el('div', { class: 'problem-part' }, el('span', { class: 'label' }, 'Constraints'), el('ul', { class: 'constraints' }, p.constraints.map((c) => el('li', {}, ...inline(c))))) : null,
    hints(p.hints),
    el('p', { class: 'try-first' }, 'Try it yourself before opening the solutions. Writing the brute force first is part of the method.'),
    runner,
    approach('Brute force', p.bruteForce),
    approach('Optimized', p.optimized),
    disclosure({ summary: 'Why it works', className: 'solution', body: renderBlocks(p.whyItWorks, 4) }),
    el('div', { class: 'problem-foot' },
      el('span', { class: 'label' }, 'Your status'),
      statusControl));

  const d = disclosure({ summary, body, open, className: `problem${challenge ? ' is-challenge' : ''}` });
  d.id = `pr-${p.id.replace(/\//g, '-')}`;
  return d;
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

/** Hints are revealed one at a time, so the reader takes only as much help as they need. */
function hints(list = []) {
  if (!list.length) return null;
  const ol = el('ol', { class: 'hints' });
  let shown = 0;
  const btn = el('button', { class: 'btn btn-sm', type: 'button' });
  const sync = () => {
    btn.hidden = shown >= list.length;
    btn.textContent = shown ? `Show hint ${shown + 1} of ${list.length}` : `Show a hint (${list.length} available)`;
  };
  btn.addEventListener('click', () => {
    const li = el('li', { tabindex: -1 }, ...inline(list[shown++]));
    ol.append(li);
    li.focus({ preventScroll: true });
    sync();
  });
  sync();
  return el('div', { class: 'problem-part' }, el('span', { class: 'label' }, 'Hints'), ol, btn);
}

function approach(name, a) {
  if (!a) return null;
  return disclosure({
    className: 'solution',
    summary: el('span', { class: 'approach-sum' }, el('span', {}, name), el('span', { class: 'cost mono' }, el('span', {}, 'time ', ...inline(a.time)), el('span', {}, 'space ', ...inline(a.space)))),
    body: [el('p', {}, ...inline(a.idea)), codePanel(a.code, { title: name })],
  });
}

