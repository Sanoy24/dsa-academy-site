// Reader pages that are not full chapters: the "being written" state for chapters without
// content, loading and error states, and the Previous/Next navigation shared with chapter pages.
import { el, icon } from '../core/dom.js';
import { labelBadge, statusIcon } from '../ui/kit.js';
import { progress } from '../core/progress.js';
import { PARTS, CHAPTERS, chapterById } from '../data/curriculum.js';

const partOf = (c) => PARTS.find((p) => p.id === c.part);
const ORDER = CHAPTERS.map((c) => c.id);
const titleOf = (id) => chapterById.get(id).title;
const numOf = (id) => chapterById.get(id).kind === 'assessment' ? 'Assessment' : `Chapter ${chapterById.get(id).num}`;

/** Previous / next in course order. */
export function chapterNav(id) {
  const i = ORDER.indexOf(id);
  const prev = ORDER[i - 1], next = ORDER[i + 1];
  const card = (to, dir) => el('a', { class: `nav-card is-${dir}`, href: `#${to}`, rel: dir },
    el('span', { class: 'label' }, dir === 'prev' ? 'Previous' : 'Next', ' · ', numOf(to)),
    el('span', { class: 'nav-title' }, titleOf(to)),
    dir === 'next' ? el('span', { class: 'nav-blurb' }, chapterById.get(to).blurb) : null,
    el('span', { class: 'nav-arrow', 'aria-hidden': 'true' }, icon(dir === 'prev' ? 'back' : 'arrow')));
  return el('nav', { class: 'chapter-nav', 'aria-label': 'Chapter navigation' },
    prev ? card(prev, 'prev') : el('span'),
    next ? card(next, 'next') : el('span'));
}

function head(c, extra) {
  const part = partOf(c);
  return el('header', { class: 'page-head' },
    el('span', { class: 'label kicker' }, `Part\u00a0${part.num} · ${part.title}${c.kind === 'assessment' ? '' : ` · Chapter\u00a0${c.num}`}`),
    el('h1', { class: 'page-title' }, c.title),
    el('p', { class: 'dek' }, c.blurb),
    el('div', { class: 'byline' }, c.kind === 'assessment' ? el('span', { class: 'badge assessment' }, 'Assessment') : labelBadge(c.label)),
    extra ?? null);
}

export function renderStub(id) {
  const c = chapterById.get(id);
  const prereqs = c.prereqs.map((p) => chapterById.get(p));
  const written = CHAPTERS.filter((x) => x.content && x.kind === 'lesson').map((x) => chapterById.get(x.id));
  return el('article', { class: 'article' },
    head(c),
    el('div', { class: 'prose' },
      el('div', { class: 'stub' },
        el('span', { class: 'stub-dot', 'aria-hidden': 'true' }),
        el('div', {},
          el('p', { class: 'stub-title' }, c.kind === 'assessment' ? 'This exam is not open yet.' : 'This chapter is being written.'),
          el('p', {}, c.kind === 'assessment'
            ? ['Meanwhile, test yourself with the ', el('a', { href: '#mixed-challenges' }, 'mixed challenge sets'), ' and the ', el('a', { href: '#timed-assessments' }, 'timed assessments'), '.']
            : 'Chapters are added a few at a time, each with explanations, code you can step through, worked examples, practice problems and a mastery check.'),
          c.kind !== 'assessment' && written.length ? el('p', {}, 'Ready now: ', written.map((w, i) => [i ? ', ' : '', el('a', { href: `#${w.id}` }, `${w.num}. ${w.title}`)]), '.') : null)),
      prereqs.length ? el('div', { class: 'stub-prereqs' },
        el('span', { class: 'label' }, 'Builds on'),
        el('ul', {}, prereqs.map((p) => el('li', {}, statusIcon(p.content ? progress.status(p.id) : 'unwritten', progress.readFraction(p.id)), el('a', { href: `#${p.id}` }, `${p.num}. ${p.title}`))))) : null),
    el('footer', { class: 'page-foot' }, chapterNav(id)));
}

export function renderLoading(id) {
  const c = chapterById.get(id);
  return el('article', { class: 'article', 'aria-busy': 'true' }, head(c), el('div', { class: 'skeleton', 'aria-label': 'Loading chapter' }, [80, 95, 70, 88, 60].map((w) => el('span', { style: `width:${w}%` }))));
}

export function renderLoadError(id, err, retry) {
  const c = chapterById.get(id);
  return el('article', { class: 'article' }, head(c),
    el('div', { class: 'stub is-error', role: 'alert' },
      el('span', { class: 'stub-dot', 'aria-hidden': 'true' }),
      el('div', {},
        el('p', { class: 'stub-title' }, 'This chapter did not load.'),
        el('p', {}, 'The connection may have dropped. Try again; if it keeps failing, reload the page.'),
        el('p', { class: 'mono detail' }, String(err?.message ?? err)),
        el('button', { class: 'btn', type: 'button', onclick: retry }, icon('retry'), 'Try again'))));
}
