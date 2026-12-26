// Chapter page: header → "before you start" → learning sections → summary → practice →
// mastery check → flashcards → previous/next. A contents rail (wide screens) or a contents
// disclosure (narrow) tracks where the reader is and which sections they have read; the shell
// offers the same list in a panel once the disclosure has scrolled away.
import { el, icon } from '../core/dom.js';
import { inline } from '../render/inline.js';
import { renderBlocks, placeNotes } from '../render/blocks.js';
import { labelBadge, statusIcon, supportNote } from '../ui/kit.js';
import { renderAssessment } from '../quiz/assessment.js';
import { progress } from '../core/progress.js';
import { getPosition, setPosition } from '../core/position.js';
import { countSummary } from '../core/stats.js';
import { PARTS } from '../data/curriculum.js';
import * as S from './chapter-sections.js';
import { chapterNav } from './reader.js';

const plain = (title) => title.replace(/[*`]/g, '');
const words = (x) => JSON.stringify(x).split(/\s+/).length;

/**
 * @param {import('../data/curriculum.js').ChapterMeta & { num: number }} meta
 * @param {import('../content/schema.js').Chapter} ch
 * @param {string[]} problems  schema validation messages (shown to authors only when present)
 * @returns {{ node: HTMLElement, contents: { list: HTMLElement, count: HTMLElement, anchor: HTMLElement, jump: (id: string) => void },
 *   resume: () => void, destroy: () => void }}  contents: for the shell's panel; resume: go to where the reader left off
 */
export function renderChapter(meta, ch, problems = []) {
  const part = PARTS.find((p) => p.id === meta.part);
  const a = ch.assessment;

  /** @type {{ id: string, title: string, label?: string, group: 'learn'|'apply', body: () => (Node|Node[])[] | Node }[]} */
  const defs = [
    { id: 'start', title: 'Before you start', group: 'learn', body: () => S.beforeYouStart(meta, ch) },
    { id: 'intro', title: 'Introduction', group: 'learn', body: () => placeNotes(renderBlocks(ch.intro, 3)) },
    ...ch.deep.map((d) => ({ id: `d-${d.id}`, title: d.title, label: d.label, group: 'learn', body: () => placeNotes(renderBlocks(d.blocks, 3)) })),
    ch.visuals.length ? { id: 'visuals', title: 'See it', group: 'learn', body: () => S.visuals(ch.visuals) } : null,
    { id: 'code', title: 'The code', group: 'learn', body: () => S.listings(ch.code, ch.id) },
    { id: 'complexity', title: 'What it costs', group: 'learn', body: () => [S.complexityTable(ch.complexity.rows), ...renderBlocks(ch.complexity.notes, 3)] },
    { id: 'examples', title: 'Worked examples', group: 'learn', body: () => S.workedExamples(ch.workedExamples) },
    { id: 'pitfalls', title: 'Mistakes and edge cases', group: 'learn', body: () => S.pitfalls(ch.pitfalls) },
    ch.patterns.length ? { id: 'patterns', title: 'Patterns', group: 'learn', body: () => S.patterns(ch.patterns, ch.id) } : null,
    { id: 'summary', title: 'Summary sheet', group: 'learn', body: () => S.summary(ch.summary) },
    { id: 'practice', title: 'Practice', group: 'apply', body: () => S.practice(ch) },
    { id: 'check', title: 'Mastery check', group: 'apply', body: () => renderAssessment(ch) },
    ch.flashcards.length ? { id: 'cards', title: 'Flashcards', group: 'apply', body: () => S.flashcards(ch.flashcards) } : null,
  ].filter(Boolean);

  progress.register(ch.id, {
    sections: defs.map((d) => d.id),
    quizIds: [...a.knowledgeChecks, ...a.mcqs].map((q) => q.id),
    challengeId: a.masteryChallenge.id,
  });
  progress.visit(ch.id);

  // ── Sections
  const sections = defs.map((d) => {
    const sentinel = el('div', { class: 'section-end', 'data-section': d.id, 'aria-hidden': 'true' });
    return el('section', { class: `ch-section is-${d.id === 'start' ? 'start' : d.group}`, id: `s-${d.id}`, 'data-section': d.id, 'aria-labelledby': `h-${d.id}` },
      el('h2', { id: `h-${d.id}`, class: 'ch-h' }, ...inline(d.title), d.label ? labelBadge(d.label) : null),
      el('div', { class: 'ch-body prose' }, d.body()),
      sentinel);
  });

  // ── Contents (same list, three placements: rail, inline disclosure, the shell's panel)
  const tocList = () => el('ol', { class: 'toc-list' }, defs.map((d, i) => el('li', {},
    d.group === 'apply' && defs[i - 1]?.group === 'learn' ? el('span', { class: 'toc-divider label' }, 'Apply it') : null,
    el('button', { type: 'button', class: 'toc-link', 'data-target': d.id },
      el('span', { class: 'toc-tick', 'aria-hidden': 'true' }),
      el('span', { class: 'toc-text' }, plain(d.title))))));
  const rail = el('nav', { class: 'toc', 'aria-label': 'On this page' }, el('span', { class: 'label toc-label' }, 'On this page'), tocList());
  const inlineToc = el('details', { class: 'toc-inline' }, el('summary', {}, icon('menu'), el('span', {}, 'Contents'), el('span', { class: 'toc-count' })), tocList());
  const panelList = tocList();
  const panelCount = el('span', { class: 'drawer-sub' });

  const minutes = Math.max(5, Math.round(words([ch.intro, ch.deep, ch.code, ch.workedExamples, ch.pitfalls, ch.summary]) / 200));
  const statusLine = el('p', { class: 'ch-status' });
  const header = el('header', { class: 'page-head' },
    el('span', { class: 'label kicker' }, `Part\u00a0${part.num} · ${part.title} · Chapter\u00a0${meta.num}`),
    el('h1', { class: 'page-title' }, meta.title),
    el('p', { class: 'dek' }, meta.blurb),
    el('div', { class: 'byline' },
      labelBadge(meta.label),
      el('span', {}, `${minutes} min read`),
      el('span', {}, `${ch.problems.length} problems`),
      el('span', {}, `${a.knowledgeChecks.length + a.mcqs.length} questions`)),
    statusLine);

  const banner = problems.length ? el('div', { class: 'author-banner', role: 'note' },
    el('strong', {}, `Schema check: ${problems.length} issue${problems.length > 1 ? 's' : ''} in this chapter file`),
    el('ul', {}, problems.slice(0, 10).map((p) => el('li', { class: 'mono' }, p)))) : null;

  // Where the reader left off on this device. A section the chapter no longer has is forgotten.
  const saved = getPosition(ch.id);
  const place = saved && defs.slice(1).find((d) => d.id === saved.section);
  if (saved && !place) setPosition(ch.id, null);
  const pickUp = place ? el('button', { type: 'button', class: 'btn btn-quiet pick-up', onclick: () => jump(place.id) },
    icon('down'), el('span', {}, 'Pick up at ', el('em', {}, plain(place.title)))) : null;

  const article = el('article', { class: 'article chapter' }, header, banner, pickUp, inlineToc, sections, el('footer', { class: 'page-foot' }, chapterNav(ch.id), supportNote('This course is free. If it helped you, you can help keep it growing.')));
  const node = el('div', { class: 'chapter-layout' }, el('aside', { class: 'toc-rail' }, rail), article);

  // ── Behaviour: contents navigation, scrollspy, read tracking, status line
  node.addEventListener('click', (e) => {
    const b = e.target.closest('.toc-link');
    if (!b) return;
    inlineToc.open = false;
    jump(b.dataset.target);
  });
  function jump(id, { smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches } = {}) {
    const target = node.querySelector(`#s-${id}`);
    target?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
    target?.querySelector('h2').focus({ preventScroll: true });
  }
  sections.forEach((s) => s.querySelector('h2').setAttribute('tabindex', '-1'));
  const tocLinks = [node, panelList].flatMap((root) => [...root.querySelectorAll('.toc-link')]);

  const syncProgress = () => {
    const rec = progress.record(ch.id);
    const seen = new Set(rec?.sections.seen ?? []);
    tocLinks.forEach((b) => b.classList.toggle('is-seen', seen.has(b.dataset.target)));
    panelCount.textContent = inlineToc.querySelector('.toc-count').textContent = `${seen.size} of ${defs.length} read`;
    const status = progress.status(ch.id);
    const { correct, total } = progress.quizScore(ch.id);
    statusLine.replaceChildren(
      statusIcon(status, progress.readFraction(ch.id)),
      el('span', {}, status === 'mastered' ? 'Mastered' : `${Math.round(progress.readFraction(ch.id) * 100)}% read · ${correct} of ${total} questions correct`));
  };
  syncProgress();
  const unsub = progress.subscribe(syncProgress);

  // A section counts as read when its end scrolls into view.
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) {
      progress.seeSection(ch.id, e.target.dataset.section);
      if (e.target.dataset.section === 'summary') countSummary();
      io.unobserve(e.target);
    }
  }, { rootMargin: '0px 0px -10% 0px' });
  node.querySelectorAll('.section-end').forEach((s) => io.observe(s));

  // Scrollspy: the current section is the last one whose top has passed a line near the top of the screen.
  // Where scrolling settles is saved as the reader's place, except in the first section: going back
  // to the top, or only opening the chapter, keeps the place saved before.
  let raf = 0, settle = 0, current = defs[0].id;
  const savePlace = () => {
    clearTimeout(settle);
    settle = 0;
    if (current !== defs[0].id) setPosition(ch.id, { section: current, title: plain(defs.find((d) => d.id === current).title) });
  };
  const spy = () => {
    raf = 0;
    const line = innerHeight * 0.3;
    current = defs[0].id;
    for (const s of sections) if (s.getBoundingClientRect().top < line) current = s.dataset.section;
    tocLinks.forEach((b) => { const on = b.dataset.target === current; b.classList.toggle('is-current', on); if (on) b.setAttribute('aria-current', 'location'); else b.removeAttribute('aria-current'); });
  };
  const onScroll = () => { if (!raf) raf = requestAnimationFrame(spy); clearTimeout(settle); settle = setTimeout(savePlace, 400); };
  addEventListener('scroll', onScroll, { passive: true });
  requestAnimationFrame(spy);

  return {
    node,
    contents: { list: panelList, count: panelCount, anchor: inlineToc, jump },
    resume() {
      if (!place) return;
      pickUp.remove();
      jump(place.id, { smooth: false });
      // A font that arrives late can move the text; line the heading up again unless the reader has scrolled.
      const landed = scrollY;
      document.fonts?.ready.then(() => { if (node.isConnected && scrollY === landed) jump(place.id, { smooth: false }); });
    },
    destroy() { if (settle) savePlace(); unsub(); io.disconnect(); removeEventListener('scroll', onScroll); cancelAnimationFrame(raf); },
  };
}
