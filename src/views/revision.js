// Revision: spaced-repetition review of chapter flashcards (SM-2), what needs attention, solved
// problems to redo (revision/redo-view.js), the summary sheets, and a reference of complexity tables and code templates.
import { el, icon } from '../core/dom.js';
import { inline } from '../render/inline.js';
import { codePanel, segmented, selectField, sectionHead, statusIcon } from '../ui/kit.js';
import { progress, WEAK_THRESHOLD } from '../core/progress.js';
import { loadChapter } from '../core/loader.js';
import { complexityTable, summary } from './chapter-sections.js';
import { GRADES, intervalLabel, isDue, schedule } from '../revision/srs.js';
import { redoTab } from '../revision/redo-view.js';
import { PARTS, CHAPTERS, chapterById } from '../data/curriculum.js';

const NEW_PER_SESSION = 10;
const written = CHAPTERS.filter((c) => c.content && c.kind === 'lesson');
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const view = { tab: 'review', deck: '', chapter: '', part: written[0]?.part, ref: 'complexity' };   // kept while the app is open

/** Chapter options grouped by part. */
const chapterOptions = () => PARTS.map((p) => ({ group: p.title, options: written.filter((c) => c.part === p.id).map((c) => ({ value: c.id, label: `${chapterById.get(c.id).num}. ${c.title}` })) })).filter((g) => g.options.length);

const studied = () => written.filter((c) => progress.record(c.id)?.visitedAt);
const scheduled = () => Object.entries(progress.state.chapters).flatMap(([chapter, r]) => Object.entries(r.cards ?? {}).map(([id, card]) => ({ chapter, id, card })));

/**
 * The cards for one session: everything due (longest overdue first), then up to NEW_PER_SESSION
 * unseen cards from the studied chapters, or from the one chosen deck.
 */
async function buildQueue(deck) {
  const due = scheduled().filter((x) => (!deck || x.chapter === deck) && isDue(x.card) && chapterById.get(x.chapter)?.content).sort((a, b) => a.card.due - b.card.due);
  const loaded = new Map();
  const load = async (id) => loaded.get(id) ?? loaded.set(id, (await loadChapter(id)).chapter).get(id);
  const queue = [];
  for (const x of due) {
    const card = (await load(x.chapter)).flashcards.find((f) => f.id === x.id);
    if (card) queue.push({ chapter: x.chapter, card });
  }
  let fresh = 0;
  for (const c of deck ? [chapterById.get(deck)] : studied()) {
    if (fresh >= NEW_PER_SESSION) break;
    for (const card of (await load(c.id)).flashcards) {
      if (fresh >= NEW_PER_SESSION) break;
      if (!progress.card(c.id, card.id)) { queue.push({ chapter: c.id, card, fresh: true }); fresh++; }
    }
  }
  return queue;
}

/** The review session itself. `done` is called when the reader leaves or finishes. */
function session(queue, done) {
  let i = 0, flipped = false, rated = 0, lapsed = 0;
  const relearn = new Set();   // cards graded Again, asked once more without being rescheduled
  const host = el('div', { class: 'flashcards review' });

  function draw(focus = true) {
    if (i >= queue.length) {
      host.replaceChildren(
        el('div', { class: 'fc-card', role: 'status' },
          el('p', { class: 'fc-front' }, 'Session complete'),
          el('p', { class: 'fc-back' }, `${plural(rated, 'card')} scheduled${lapsed ? `, ${lapsed} to see again tomorrow` : ''}.`)),
        el('div', { class: 'fc-controls' }, el('button', { class: 'btn btn-primary', type: 'button', onclick: done }, 'Back to revision')));
      return;
    }
    const { chapter, card, fresh } = queue[i];
    const again = relearn.has(card);
    const face = el('div', { class: `fc-card${flipped ? ' is-flipped' : ''}`, 'aria-live': 'polite' },
      el('p', { class: 'fc-from label' }, chapterById.get(chapter).title, again ? ' · once more' : fresh ? ' · new' : ''),
      el('p', { class: 'fc-front' }, ...inline(card.front)),
      flipped ? el('p', { class: 'fc-back' }, ...inline(card.back)) : null);
    let controls;
    if (!flipped) {
      controls = [el('button', { class: 'btn btn-primary', type: 'button', 'data-main': '', onclick: () => { flipped = true; draw(); } }, icon('flip'), 'Show answer')];
    } else if (again) {
      controls = [el('button', { class: 'btn btn-primary', type: 'button', 'data-main': '', onclick: next }, 'Next')];
    } else {
      controls = GRADES.map((g, n) => {
        const to = schedule(progress.card(chapter, card.id), g.q);
        return el('button', { class: `btn grade grade-${g.id}`, type: 'button', 'data-grade': n + 1, 'data-main': g.id === 'good' ? '' : null, onclick: () => grade(g) },
          el('span', {}, g.label), el('span', { class: 'grade-when' }, g.id === 'again' ? 'repeat now' : intervalLabel(to.interval)));
      });
    }
    host.replaceChildren(face, el('div', { class: 'fc-controls' }, controls),
      el('div', { class: 'review-foot' },
        el('span', { class: 'mono fc-count' }, `${i + 1} / ${queue.length}`),
        el('span', { class: 'fc-keys' }, flipped && !again ? 'Keys 1–4 grade' : 'Enter continues'),
        el('button', { class: 'btn btn-quiet btn-sm', type: 'button', onclick: done }, 'End session')));
    if (focus) host.querySelector('[data-main]')?.focus({ preventScroll: true });
  }
  function next() { i++; flipped = false; draw(); }
  function grade(g) {
    const { chapter, card } = queue[i];
    progress.rateCard(chapter, card.id, schedule(progress.card(chapter, card.id), g.q));
    rated++;
    if (g.id === 'again') { lapsed++; relearn.add(card); queue.push(queue[i]); }
    next();
  }
  host.addEventListener('keydown', (e) => host.querySelector(`[data-grade="${e.key}"]`)?.click());
  draw(false);
  return { node: host, focus: () => host.querySelector('[data-main]')?.focus({ preventScroll: true }) };
}

function reviewTab(root) {
  const start = el('button', { class: 'btn btn-primary', type: 'button' }, 'Start review');
  const line = el('p', { class: 'practice-line', 'aria-live': 'polite' });
  const count = () => {
    const mine = scheduled().filter((x) => !view.deck || x.chapter === view.deck);
    const due = mine.filter((x) => isDue(x.card)).length;
    const decks = view.deck ? 1 : studied().length;
    const next = mine.filter((x) => !isDue(x.card)).sort((a, b) => a.card.due - b.card.due)[0];
    line.replaceChildren(el('strong', {}, `${plural(due, 'card')} due.`), ` ${plural(mine.length, 'card')} on your schedule.`,
      decks ? ` Up to ${NEW_PER_SESSION} new ones join each session.` : ' Read a chapter, or pick one below, to get your first cards.',
      !due && next ? ` Next review: ${new Date(next.card.due).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}.` : '');
    start.disabled = !due && !decks;
  };
  count();
  start.addEventListener('click', async () => {
    start.disabled = true;
    try {
      const queue = await buildQueue(view.deck);
      if (!queue.length) { line.textContent = 'Nothing to review here today: every card is scheduled for later.'; return; }
      const s = session(queue, () => root.redraw());
      root.body.replaceChildren(s.node);
      s.focus();
    } catch (e) {
      console.error(e);
      line.textContent = 'The cards could not load. Try again.';
      start.disabled = false;
    }
  });
  const deck = selectField({ label: 'Deck', value: view.deck, onChange: (v) => { view.deck = v; count(); }, options: [{ value: '', label: 'Every chapter you have opened' }, ...chapterOptions()] });
  return [
    el('div', { class: 'review-start' }, deck, start),
    line,
    attention(),
  ];
}

/** Weak chapters, each with the specific thing to do about it. */
function attention() {
  const weak = written.filter((c) => progress.isWeak(c.id));
  return el('section', { class: 'dash-section' },
    sectionHead('What to review next'),
    weak.length ? el('ul', { class: 'topic-list attention' }, weak.map((c) => {
      const s = progress.quizScore(c.id);
      const flagged = Object.values(progress.record(c.id).problems).filter((p) => p.status === 'review');
      const low = s.answered && s.correct / s.answered < WEAK_THRESHOLD;
      return el('li', {},
        statusIcon(progress.status(c.id), progress.readFraction(c.id)),
        el('div', {},
          el('a', { href: `#${c.id}` }, `${chapterById.get(c.id).num}. ${c.title}`),
          low ? el('span', { class: 'topic-detail' }, `${s.correct} of ${s.answered} answers correct. Reread the summary sheet, then retake the mastery check.`) : null,
          flagged.length ? el('span', { class: 'topic-detail' }, `Re-solve without looking: ${flagged.map((p) => p.title).filter(Boolean).join(', ') || plural(flagged.length, 'problem')}.`) : null),
        el('button', { class: 'btn btn-sm', type: 'button', onclick: () => { view.tab = 'summaries'; view.chapter = c.id; document.querySelector('.revision-tabs [data-value="summaries"]').click(); } }, 'Summary'));
    })) : el('p', { class: 'muted-p' }, 'Nothing flagged. A chapter appears here when its answers fall under 60% correct or you mark one of its problems for review.'));
}

function summariesTab() {
  view.chapter ||= studied()[0]?.id ?? written[0].id;
  const out = el('div', { class: 'ref-out' });
  let token = 0;
  async function draw() {
    const mine = ++token, id = view.chapter;
    out.replaceChildren(el('p', { class: 'muted-p', role: 'status' }, 'Loading…'));
    try {
      const { chapter } = await loadChapter(id);
      if (mine !== token) return;
      out.replaceChildren(summary(chapter.summary),
        el('p', { class: 'page-aside' }, el('a', { href: `#${id}` }, 'Open the chapter and its quick checks', icon('arrow'))));
    } catch (e) { console.error(e); if (mine === token) out.replaceChildren(el('p', { class: 'muted-p' }, 'The summary could not load. Choose the chapter again.')); }
  }
  draw();
  return [selectField({ label: 'Chapter', value: view.chapter, onChange: (v) => { view.chapter = v; draw(); }, options: chapterOptions() }), out];
}

function referenceTab() {
  const out = el('div', { class: 'ref-out' });
  let token = 0;
  async function draw() {
    const mine = ++token;
    out.replaceChildren(el('p', { class: 'muted-p', role: 'status' }, 'Loading…'));
    const chapters = written.filter((c) => c.part === view.part);
    const results = await Promise.allSettled(chapters.map((c) => loadChapter(c.id)));
    if (mine !== token) return;
    const blocks = chapters.flatMap((c, i) => {
      if (results[i].status !== 'fulfilled') return [el('p', { class: 'muted-p' }, `${c.title} could not load.`)];
      const s = results[i].value.chapter.summary;
      const content = view.ref === 'complexity'
        ? (s.complexity?.length ? [complexityTable(s.complexity)] : [])
        : (s.templates ?? []).map((t) => el('figure', { class: 'listing' }, codePanel(t.code, { lang: t.lang ?? 'python', title: t.title })));
      return content.length ? [el('section', { class: 'ref-block' }, el('h3', {}, el('a', { href: `#${c.id}` }, c.title)), content)] : [];
    });
    out.replaceChildren(...(blocks.length ? blocks : [el('p', { class: 'muted-p' }, view.ref === 'complexity' ? 'This part has no complexity tables.' : 'This part has no code templates.')]));
  }
  draw();
  return [
    el('div', { class: 'review-start' },
      selectField({ label: 'Part', value: view.part, onChange: (v) => { view.part = v; draw(); }, options: PARTS.filter((p) => written.some((c) => c.part === p.id)).map((p) => ({ value: p.id, label: p.title })) }),
      segmented({ label: 'Show', value: view.ref, onChange: (v) => { view.ref = v; draw(); }, options: [{ value: 'complexity', label: 'Complexity' }, { value: 'templates', label: 'Code templates' }] })),
    out,
  ];
}

const TABS = { review: reviewTab, redo: redoTab, summaries: summariesTab, reference: referenceTab };

/** For links to one tab: call it on click, before the page opens. */
export const openTab = (tab) => { view.tab = tab; };

/** @returns {{ node: HTMLElement }} */
export function renderRevision() {
  const root = { body: el('div', { class: 'tab-body' }), redraw: () => root.body.replaceChildren(...TABS[view.tab](root)) };
  const tabs = segmented({
    label: 'Revision', value: view.tab,
    onChange: (v) => { view.tab = v; root.redraw(); },
    options: [{ value: 'review', label: 'Flashcard review' }, { value: 'redo', label: 'Redo problems' }, { value: 'summaries', label: 'Summary sheets' }, { value: 'reference', label: 'Cheat sheet' }],
  });
  tabs.classList.add('revision-tabs');
  root.redraw();
  return {
    node: el('article', { class: 'article app-page' },
      el('header', { class: 'page-head' },
        el('h1', { class: 'page-title' }, 'Keep what you learned'),
        el('p', { class: 'dek' }, 'Answer from memory first. Each result sets when a card or a problem returns: sooner if it was hard, later each time it is easy.')),
      tabs, root.body),
  };
}
