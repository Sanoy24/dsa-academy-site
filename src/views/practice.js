// Practice: every problem in the course, filtered by level, topic, pattern and the reader's own
// status. The list comes from a generated index; a chapter file loads only when one of its
// problems is opened. Solutions stay hidden behind the problem's own disclosures.
import { el, icon } from '../core/dom.js';
import { disclosure, levelName, LEVELS, segmented, selectField, sectionHead } from '../ui/kit.js';
import { problemHead, renderProblem } from '../practice/problem.js';
import { loadChapter } from '../core/loader.js';
import { progress } from '../core/progress.js';
import { PARTS, CHAPTERS, PATTERNS, chapterById } from '../data/curriculum.js';
import INDEX from '../data/problem-index.js';

export const PROBLEMS = INDEX.map(([chapter, slug, title, level, patterns, hasTests, challenge], order) =>
  ({ chapter, id: `${chapter}/${slug}`, title, level, patterns, hasTests: !!hasTests, challenge: !!challenge, order }));

const PAGE = 30;
const filters = { level: '', topic: '', pattern: '', status: '', sort: 'course', text: '' };   // kept while the app is open
/* The controls a phone keeps behind the "Filters" button, with their untouched values. */
const HIDDEN = { topic: '', pattern: '', status: '', sort: 'course' };

const record = (p) => progress.state.chapters[p.chapter]?.problems[p.id] ?? null;

function matches(p) {
  const f = filters;
  if (f.level && p.level !== f.level) return false;
  if (f.topic && (f.topic.startsWith('part:') ? chapterById.get(p.chapter).part !== f.topic.slice(5) : p.chapter !== f.topic)) return false;
  if (f.pattern && !p.patterns.includes(f.pattern)) return false;
  if (f.status) {
    const s = record(p)?.status ?? 'none';
    if (f.status === 'history' ? s === 'none' : s !== f.status) return false;
  }
  return !f.text || `${p.title} ${chapterById.get(p.chapter).title}`.toLowerCase().includes(f.text.toLowerCase());
}

const SORTS = {
  course: (a, b) => a.order - b.order,
  easy: (a, b) => LEVELS.indexOf(a.level) - LEVELS.indexOf(b.level) || a.order - b.order,
  hard: (a, b) => LEVELS.indexOf(b.level) - LEVELS.indexOf(a.level) || a.order - b.order,
  recent: (a, b) => (record(b)?.at ?? 0) - (record(a)?.at ?? 0) || a.order - b.order,
};

/** One row: collapsed until opened, then replaced by the full problem. */
function row(p) {
  const meta = chapterById.get(p.chapter);
  const head = problemHead(p, p.chapter, `${meta.num}. ${meta.title}`);
  const body = el('p', { class: 'muted-p', role: 'status' }, 'Loading the problem…');
  const d = disclosure({ summary: head.summary, body, className: 'problem' });
  let loading = false, current = d;
  d.addEventListener('toggle', async () => {
    if (!d.open || loading) return;
    loading = true;
    try {
      const { chapter } = await loadChapter(p.chapter);
      const full = [...chapter.problems, chapter.assessment.masteryChallenge].find((x) => x.id === p.id);
      const source = el('p', { class: 'problem-source' }, 'From ', el('a', { href: `#${p.chapter}` }, `${meta.num}. ${meta.title}`), p.challenge ? ' (its mastery challenge)' : '');
      current = renderProblem(full, { chapterId: p.chapter, open: true, source, challenge: p.challenge });
      const focused = d.contains(document.activeElement);
      d.replaceWith(current);
      if (focused) current.querySelector('summary').focus({ preventScroll: true });
    } catch (e) {
      console.error(e);
      loading = false;
      body.textContent = 'This problem could not load. Close it and open it again.';
    }
  });
  return { node: d, sync: () => { if (current === d) head.sync(); } };
}

/** @returns {{ node: HTMLElement, destroy: () => void }} */
export function renderPractice() {
  let limit = PAGE, rows = [];
  const count = el('p', { class: 'practice-line', 'aria-live': 'polite' });
  const list = el('div', { class: 'problem-list' });
  const more = el('button', { class: 'btn', type: 'button', onclick: () => { limit += PAGE; draw(false); } }, 'Show more');

  const summarize = () => {
    const found = PROBLEMS.filter(matches);
    const solved = found.filter((p) => record(p)?.status === 'solved').length;
    count.replaceChildren(`${found.length} ${found.length === 1 ? 'problem' : 'problems'}. `, el('strong', {}, `${solved} solved.`));
    return found;
  };
  function draw(reset = true) {
    if (reset) { limit = PAGE; rows = []; }
    const found = summarize().sort(SORTS[filters.sort]);
    const next = found.slice(rows.length, limit).map(row);
    rows.push(...next);
    if (reset) list.replaceChildren(...next.map((r) => r.node));
    else list.append(...next.map((r) => r.node));
    if (!found.length) list.replaceChildren(el('p', { class: 'empty-note' }, filters.status === 'history' ? 'No history yet. Set a problem\'s status, or run code on it, and it appears here.' : 'No problem matches these filters.'));
    more.hidden = rows.length >= found.length;
  }

  const set = (key) => (value) => { filters[key] = value; draw(); syncTools(); };
  const written = CHAPTERS.filter((c) => PROBLEMS.some((p) => p.chapter === c.id));
  const topic = selectField({
    label: 'Topic', value: filters.topic, onChange: set('topic'),
    options: [{ value: '', label: 'All topics' }, ...PARTS.map((part) => ({ group: part.title, options: written.filter((c) => c.part === part.id).map((c) => ({ value: c.id, label: c.title })) })).filter((g) => g.options.length)
      .map((g) => ({ ...g, options: [{ value: `part:${PARTS.find((x) => x.title === g.group).id}`, label: `All of ${g.group}` }, ...g.options] }))],
  });
  const used = PATTERNS.filter((x) => PROBLEMS.some((p) => p.patterns.includes(x.id))).sort((a, b) => a.title.localeCompare(b.title));
  const pattern = selectField({ label: 'Pattern', value: filters.pattern, onChange: set('pattern'), options: [{ value: '', label: 'All patterns' }, ...used.map((x) => ({ value: x.id, label: x.title }))] });
  const status = selectField({
    label: 'Status', value: filters.status,
    onChange: (v) => { if (v === 'history') { filters.sort = 'recent'; sort.select.value = 'recent'; } set('status')(v); },
    options: [{ value: '', label: 'Any status' }, { value: 'history', label: 'History (all tried)' }, { value: 'none', label: 'Not started' }, { value: 'attempted', label: 'Attempted' }, { value: 'solved', label: 'Solved' }, { value: 'review', label: 'Review later' }],
  });
  const sort = selectField({ label: 'Order', value: filters.sort, onChange: set('sort'), options: [{ value: 'course', label: 'Course order' }, { value: 'easy', label: 'Easiest first' }, { value: 'hard', label: 'Hardest first' }, { value: 'recent', label: 'Recently worked' }] });
  const search = el('input', { class: 'field-input', type: 'search', placeholder: 'Title or chapter', value: filters.text });
  search.addEventListener('input', () => set('text')(search.value.trim()));
  // Level: a row of buttons, and on phones (where six don't fit) a select. CSS shows one of them.
  const levels = [{ value: '', label: 'All levels' }, ...LEVELS.map((l) => ({ value: l, label: levelName(l) }))];
  const level = segmented({ label: 'Level', value: filters.level, onChange: (v) => { levelPick.select.value = v; set('level')(v); }, options: levels });
  const levelPick = selectField({ label: 'Level', value: filters.level, onChange: (v) => { level.setValue(v); set('level')(v); }, options: levels });
  levelPick.classList.add('filter-level');

  const extra = el('div', { class: 'filter-more', id: 'filter-more' }, topic, pattern, status, sort);
  const toggle = el('button', { class: 'btn', type: 'button', 'aria-expanded': 'false', 'aria-controls': 'filter-more' });
  const clear = el('button', { class: 'btn btn-quiet', type: 'button' }, 'Clear');
  const syncTools = () => {
    const active = Object.keys(HIDDEN).filter((k) => filters[k] !== HIDDEN[k]).length;
    toggle.textContent = active ? `Filters (${active})` : 'Filters';
    toggle.setAttribute('aria-label', active ? `Filters, ${active} active` : 'Filters');
    clear.hidden = !active;
  };
  toggle.addEventListener('click', () => toggle.setAttribute('aria-expanded', String(extra.classList.toggle('is-open'))));
  clear.addEventListener('click', () => {
    Object.assign(filters, HIDDEN);
    for (const [key, field] of Object.entries({ topic, pattern, status, sort })) field.select.value = HIDDEN[key];
    draw();
    syncTools();
    toggle.focus();
  });

  draw();
  syncTools();
  const unsub = progress.subscribe(() => { rows.forEach((r) => r.sync()); summarize(); });

  const node = el('article', { class: 'article app-page' },
    el('header', { class: 'page-head' },
      el('span', { class: 'label kicker' }, 'Practice'),
      el('h1', { class: 'page-title' }, 'Solve problems'),
      el('p', { class: 'dek' }, 'Every problem in the course. Hints come one at a time and solutions stay closed until you open them.'),
      el('p', { class: 'page-aside' }, el('a', { href: '#interview' }, 'Or practise against the clock', icon('arrow')))),
    el('section', { class: 'dash-section', 'aria-label': 'Filters and problems' },
      sectionHead(null, 'Problems'),
      el('div', { class: 'filters' }, level, el('div', { class: 'filter-row' }, el('label', { class: 'field' }, el('span', { class: 'label' }, 'Search'), search), levelPick, el('div', { class: 'filter-tools' }, toggle, clear), extra)),
      count, list, el('div', { class: 'more-row' }, more)));
  return { node, destroy: unsub };
}
