// Chapter page: header → "before you start" → learning sections → summary → practice →
// mastery check → flashcards → previous/next. A contents rail (wide screens) or a contents
// disclosure (narrow) tracks where the reader is and which sections they have read.
import { el, icon } from '../core/dom.js';
import { inline } from '../render/inline.js';
import { renderBlocks, placeNotes } from '../render/blocks.js';
import { labelBadge, statusIcon } from '../ui/kit.js';
import { renderAssessment } from '../quiz/assessment.js';
import { progress } from '../core/progress.js';
import { PARTS } from '../data/curriculum.js';
import * as S from './chapter-sections.js';
import { chapterNav } from './reader.js';

const words = (x) => JSON.stringify(x).split(/\s+/).length;

/**
 * @param {import('../data/curriculum.js').ChapterMeta & { num: number }} meta
 * @param {import('../content/schema.js').Chapter} ch
 * @param {string[]} problems  schema validation messages (shown to authors only when present)
 * @returns {{ node: HTMLElement, destroy: () => void }}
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

  // ── Contents (same list, two placements)
  const tocList = () => el('ol', { class: 'toc-list' }, defs.map((d, i) => el('li', {},
    d.group === 'apply' && defs[i - 1]?.group === 'learn' ? el('span', { class: 'toc-divider label' }, 'Apply it') : null,
    el('button', { type: 'button', class: 'toc-link', 'data-target': d.id },
      el('span', { class: 'toc-tick', 'aria-hidden': 'true' }),
      el('span', { class: 'toc-text' }, d.title.replace(/[*`]/g, ''))))));
  const rail = el('nav', { class: 'toc', 'aria-label': 'On this page' }, el('span', { class: 'label toc-label' }, 'On this page'), tocList());
  const inlineToc = el('details', { class: 'toc-inline' }, el('summary', {}, icon('menu'), el('span', {}, 'Contents'), el('span', { class: 'toc-count' })), tocList());

  const minutes = Math.max(5, Math.round(words([ch.intro, ch.deep, ch.code, ch.workedExamples, ch.pitfalls, ch.summary]) / 200));
  const statusLine = el('p', { class: 'ch-status' });
  const header = el('header', { class: 'page-head' },
    el('span', { class: 'label kicker' }, `Part ${part.num} · ${part.title} · Chapter ${meta.num}`),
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

  const article = el('article', { class: 'article chapter' }, header, banner, inlineToc, sections, el('footer', { class: 'page-foot' }, chapterNav(ch.id)));
  const node = el('div', { class: 'chapter-layout' }, el('aside', { class: 'toc-rail' }, rail), article);

  // ── Behaviour: contents navigation, scrollspy, read tracking, status line
  node.addEventListener('click', (e) => {
    const b = e.target.closest('.toc-link');
    if (!b) return;
    const target = node.querySelector(`#s-${b.dataset.target}`);
    inlineToc.open = false;
    target?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    target?.querySelector('h2')?.focus?.({ preventScroll: true });
  });
  sections.forEach((s) => s.querySelector('h2').setAttribute('tabindex', '-1'));

  const syncProgress = () => {
    const rec = progress.record(ch.id);
    const seen = new Set(rec?.sections.seen ?? []);
    node.querySelectorAll('.toc-link').forEach((b) => b.classList.toggle('is-seen', seen.has(b.dataset.target)));
    inlineToc.querySelector('.toc-count').textContent = `${seen.size} of ${defs.length} read`;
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
    for (const e of entries) if (e.isIntersecting) { progress.seeSection(ch.id, e.target.dataset.section); io.unobserve(e.target); }
  }, { rootMargin: '0px 0px -10% 0px' });
  node.querySelectorAll('.section-end').forEach((s) => io.observe(s));

  // Scrollspy: the current section is the last one whose top has passed a line near the top of the screen.
  let raf = 0;
  const spy = () => {
    raf = 0;
    const line = innerHeight * 0.3;
    let current = defs[0].id;
    for (const s of sections) if (s.getBoundingClientRect().top < line) current = s.dataset.section;
    node.querySelectorAll('.toc-link').forEach((b) => { const on = b.dataset.target === current; b.classList.toggle('is-current', on); if (on) b.setAttribute('aria-current', 'location'); else b.removeAttribute('aria-current'); });
  };
  const onScroll = () => { if (!raf) raf = requestAnimationFrame(spy); };
  addEventListener('scroll', onScroll, { passive: true });
  requestAnimationFrame(spy);

  return {
    node,
    destroy() { unsub(); io.disconnect(); removeEventListener('scroll', onScroll); cancelAnimationFrame(raf); },
  };
}
