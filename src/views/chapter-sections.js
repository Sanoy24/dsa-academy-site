// Builders for each part of a chapter (schema sections A–M). Each returns DOM nodes for the
// body of one section; views/chapter.js adds the heading, contents entry and read tracking.
import { el, icon } from '../core/dom.js';
import { inline } from '../render/inline.js';
import { renderBlocks } from '../render/blocks.js';
import { renderDiagram } from '../render/diagrams.js';
import { mountViz } from '../visualizers/registry.js';
import { codePanel, levelBadge, statusIcon, LEVELS } from '../ui/kit.js';
import { runnable } from '../playground/playground.js';
import { renderProblem } from '../practice/problem.js';
import { progress } from '../core/progress.js';
import { chapterById, PATTERNS } from '../data/curriculum.js';

/** A: objectives · B: prerequisites with the reader's status on each. */
export function beforeYouStart(meta, ch) {
  const notes = ch.prerequisiteNotes ?? {};
  // Advice only, never a lock. Silent for a reader with no history, who may be jumping in to look.
  const shaky = Object.keys(progress.state.chapters).length
    ? meta.prereqs.filter((id) => chapterById.get(id).content && (progress.status(id) === 'none' || progress.isWeak(id)))
    : [];
  return el('div', { class: 'start' },
    el('div', { class: 'start-col' },
      el('span', { class: 'label' }, 'You will be able to'),
      el('ul', { class: 'objectives' }, ch.objectives.map((o) => el('li', {}, icon('check'), el('span', {}, ...inline(o)))))),
    el('div', { class: 'start-col' },
      el('span', { class: 'label' }, 'Builds on'),
      meta.prereqs.length
        ? el('ul', { class: 'prereqs' }, meta.prereqs.map((id) => {
          const p = chapterById.get(id);
          return el('li', {},
            statusIcon(p.content ? progress.status(id) : 'unwritten', progress.readFraction(id)),
            el('span', {}, el('a', { href: `#${id}` }, `${p.num}. ${p.title}`), notes[id] ? el('span', { class: 'prereq-note' }, ...inline(notes[id])) : null));
        }))
        : el('p', { class: 'muted-p' }, 'Nothing. This chapter is a starting point; basic Python is enough.'),
      shaky.length ? el('p', { class: 'prereq-warn', role: 'note' }, `${shaky.length === 1 ? 'One prerequisite is' : `${shaky.length} prerequisites are`} not started or marked weak: `, ...shaky.flatMap((id, i) => [i ? ', ' : '', el('a', { href: `#${id}` }, chapterById.get(id).title)]), '. You can read on; go back if something here feels unfamiliar.') : null));
}

/** E: figures and interactive visuals. */
export function visuals(list) {
  return list.map((v) => el('figure', { class: v.viz ? 'block-viz wide' : 'block-figure' },
    v.viz ? mountViz(v.viz, v.state ?? {}) : el('div', { class: 'figure-surface' }, renderDiagram(v.diagram)),
    el('figcaption', {}, ...inline(v.caption))));
}

/** Lessons refer to listings by number ("listing 3"), so every place that shows one uses this title. */
export const listingTitle = (c, i) => `Listing ${i + 1}: ${c.title}`;

/** F: code listings. Hovering or focusing a walkthrough note lights up the lines it explains. */
export function listings(list, chapterId) {
  return list.map((c, i) => {
    const title = listingTitle(c, i);
    const panel = (c.lang ?? 'python') === 'python'
      ? runnable({ key: `${chapterId}/code/${c.id}`, code: c.code, title, tests: c.tests })
      : codePanel(c.code, { lang: c.lang, title });
    if (!c.walkthrough?.length) return el('figure', { class: 'listing' }, panel);
    const walk = el('ol', { class: 'walk' }, c.walkthrough.map((w) => {
      const [a, b] = w.lines;
      const li = el('li', { tabindex: 0 },
        el('span', { class: 'walk-lines mono' }, a === b ? `Line ${a}` : `Lines ${a}–${b}`),
        el('span', {}, ...inline(w.text)));
      const on = () => panel.code.setRange(a, b), off = () => panel.code.setRange(null);
      li.addEventListener('mouseenter', on); li.addEventListener('focus', on);
      li.addEventListener('mouseleave', off); li.addEventListener('blur', off);
      return li;
    }));
    return el('figure', { class: 'listing has-walk' },
      el('div', { class: 'listing-code' }, panel),
      el('div', { class: 'listing-walk' }, el('span', { class: 'label' }, 'Walkthrough'), el('p', { class: 'walk-hint' }, 'Point at a note to highlight its lines.'), walk));
  });
}

/** G (and the summary sheet): a complexity table that shows only the columns in use. Every row says why,
 *  on a full-width line of its own: as a column, the sentence gets squeezed or pushed out of view. */
export function complexityTable(rows, caption) {
  const cols = ['best', 'average', 'worst', 'space'].filter((k) => rows.some((r) => r[k]));
  const name = { best: 'Best', average: 'Average', worst: 'Worst', space: 'Extra space' };
  return el('div', { class: 'table-wrap' }, el('table', { class: 'cx-table stack' },
    caption ? el('caption', {}, ...inline(caption)) : null,
    el('thead', {}, el('tr', {}, el('th', { scope: 'col' }, 'Operation'), cols.map((k) => el('th', { scope: 'col' }, name[k])))),
    rows.map((r) => el('tbody', {},
      el('tr', { class: 'cx-top' },
        el('th', { scope: 'row' }, ...inline(r.operation)),
        cols.map((k) => el('td', { class: `mono cx${r[k]?.length > 12 ? ' is-wrap' : ''}${r[k] ? '' : ' is-none'}`, 'data-label': name[k] }, r[k] ? inline(r[k]) : '—'))),
      el('tr', {}, el('td', { class: 'cx-why', colspan: cols.length + 1 }, ...inline(r.why)))))));
}

/** H: worked examples. Steps are revealed one at a time (predict the next move), or all at once. */
export function workedExamples(list) {
  return list.map((w, n) => {
    const steps = w.steps.map((s, i) => el('li', { class: 'step', hidden: i > 0, tabindex: -1 },
      el('span', { class: 'step-n mono' }, String(i + 1)),
      el('div', { class: 'step-body' }, el('p', {}, ...inline(s.text)), s.state ? el('div', { class: 'step-fig' }, renderDiagram(s.state)) : null)));
    const takeaway = el('div', { class: 'takeaway', hidden: steps.length > 1 }, el('span', { class: 'label' }, 'Takeaway'), el('p', {}, ...inline(w.takeaway)));
    let shown = 1;
    const count = el('span', { class: 'step-count' });
    const next = el('button', { class: 'btn btn-primary btn-sm', type: 'button' }, 'Next step', icon('arrow'));
    const all = el('button', { class: 'btn btn-quiet btn-sm', type: 'button' }, 'Show all');
    const controls = el('div', { class: 'step-controls' }, next, all, count);
    const sync = () => {
      steps.forEach((s, i) => { s.hidden = i >= shown; });
      const done = shown >= steps.length;
      takeaway.hidden = !done;
      controls.hidden = done;
      count.textContent = `${shown} of ${steps.length} steps`;
    };
    next.addEventListener('click', () => { shown++; sync(); steps[shown - 1]?.focus({ preventScroll: true }); });
    all.addEventListener('click', () => { shown = steps.length; sync(); });
    sync();
    return el('div', { class: 'worked' },
      el('div', { class: 'worked-head' }, el('span', { class: 'label' }, `Example ${n + 1}`), levelBadge(w.level)),
      el('h3', {}, ...inline(w.title)),
      el('div', { class: 'worked-problem' }, renderBlocks(w.problem, 4)),
      el('ol', { class: 'steps' }, steps),
      controls, takeaway);
  });
}

/** I: mistakes, misconceptions, edge cases and interview pitfalls. */
const PITFALL = { mistake: 'Mistake', misconception: 'Misconception', 'edge-case': 'Edge case', 'interview-pitfall': 'Interview pitfall' };
export function pitfalls(list) {
  return el('div', { class: 'pitfalls' }, list.map((p) => el('div', { class: `pitfall kind-${p.kind}` },
    el('span', { class: 'pitfall-kind label' }, PITFALL[p.kind] ?? p.kind),
    el('h3', {}, ...inline(p.title)),
    renderBlocks(p.blocks, 4))));
}

/** J: patterns this chapter introduces or uses, with the signal that gives each away. */
export function patterns(list, chapterId) {
  return el('ul', { class: 'patterns' }, list.map(({ pattern, note }) => {
    const p = PATTERNS.find((x) => x.id === pattern);
    const home = chapterById.get(p.chapter);
    return el('li', {},
      el('div', { class: 'pattern-name' }, el('strong', {}, p.title), home && home.id !== chapterId ? el('a', { class: 'pattern-home', href: `#${home.id}` }, `Chapter ${home.num}`) : null),
      el('p', { class: 'pattern-signal' }, el('span', { class: 'label' }, 'Signal'), ' ', p.signal),
      el('p', {}, ...inline(note)));
  }));
}

/** M: the one-page summary sheet (also what later chapters point back to). */
export function summary(s) {
  return el('div', { class: 'summary-sheet' },
    el('ol', { class: 'key-ideas' }, s.keyIdeas.map((k) => el('li', {}, el('span', {}, ...inline(k))))),
    s.complexity?.length ? complexityTable(s.complexity) : null,
    (s.templates ?? []).map((t) => el('figure', { class: 'listing' }, codePanel(t.code, { lang: t.lang ?? 'python', title: t.title }))));
}

/** K: practice problems, ordered beginner → interview. */
export function practice(ch, onChange) {
  const order = (p) => LEVELS.indexOf(p.level);
  const list = [...ch.problems].sort((a, b) => order(a) - order(b));
  const line = el('p', { class: 'practice-line' });
  const sync = () => {
    const solved = list.filter((p) => progress.problem(ch.id, p.id) === 'solved').length;
    line.replaceChildren(`${list.length} problems, from first steps to interview level. `, el('strong', {}, `${solved} solved.`));
  };
  sync();
  return [line, el('div', { class: 'problem-list' }, list.map((p) => renderProblem(p, { chapterId: ch.id, onStatus: () => { sync(); onChange?.(); } })))];
}

/** Flashcards: one card at a time, flipped by the reader. Spaced review lives on the revision page. */
export function flashcards(cards) {
  let i = 0, flipped = false;
  const front = el('p', { class: 'fc-front' });
  const back = el('p', { class: 'fc-back' });
  const face = el('div', { class: 'fc-card', 'aria-live': 'polite' }, front, back);
  const count = el('span', { class: 'mono fc-count' });
  const flip = el('button', { class: 'btn btn-primary btn-sm', type: 'button' }, icon('flip'), 'Show answer');
  const prev = el('button', { class: 'btn btn-quiet btn-icon', type: 'button', 'aria-label': 'Previous card' }, icon('back'));
  const next = el('button', { class: 'btn btn-quiet btn-icon', type: 'button', 'aria-label': 'Next card' }, icon('arrow'));
  const sync = () => {
    front.replaceChildren(...inline(cards[i].front));
    back.replaceChildren(...inline(cards[i].back));
    back.hidden = !flipped;
    face.classList.toggle('is-flipped', flipped);
    flip.lastChild.textContent = flipped ? 'Hide answer' : 'Show answer';
    count.textContent = `${i + 1} / ${cards.length}`;
    prev.disabled = i === 0; next.disabled = i === cards.length - 1;
  };
  flip.addEventListener('click', () => { flipped = !flipped; sync(); });
  prev.addEventListener('click', () => { i--; flipped = false; sync(); });
  next.addEventListener('click', () => { i++; flipped = false; sync(); });
  sync();
  return el('div', { class: 'flashcards' }, face, el('div', { class: 'fc-controls' }, prev, flip, next, count),
    el('p', { class: 'fc-note' }, el('a', { href: '#revision' }, 'Review these on a spaced schedule'), ' so they stay.'));
}

