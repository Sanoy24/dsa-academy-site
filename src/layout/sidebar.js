// Course map for the drawer: parts → chapters. Parts expand and collapse (remembered per
// browser); search filters titles and opens every part with a match. Each chapter shows its
// status: not written yet, not started, in progress (ring fills as you read) or mastered.
import { el, icon } from '../core/dom.js';
import { statusIcon, supportNote } from '../ui/kit.js';
import { storage } from '../core/storage.js';
import { progress } from '../core/progress.js';
import { PARTS, CHAPTERS } from '../data/curriculum.js';
import { site } from '../core/links.js';

const OPEN_KEY = 'dsa.parts.open';
const numbered = CHAPTERS.map((c, i) => ({ ...c, num: i + 1 }));

function mark(c) {
  if (!c.content) return statusIcon('unwritten');
  return statusIcon(progress.status(c.id), progress.readFraction(c.id));
}

function row(c, currentId) {
  const current = c.id === currentId;
  return el('li', { 'data-q': `${c.num} ${c.title} ${c.blurb}`.toLowerCase() },
    el('a', { href: `#${c.id}`, class: `dl-link${c.content ? '' : ' is-unwritten'}`, 'aria-current': current ? 'page' : null },
      el('span', { class: 'dl-num mono' }, String(c.num)),
      el('span', { class: 'dl-title' }, c.title),
      c.kind === 'assessment' ? el('span', { class: 'badge assessment' }, 'Test') : c.label === 'advanced' ? el('span', { class: 'badge advanced', title: 'Advanced/Optional' }, 'Adv') : null,
      mark(c)));
}

/**
 * @param {string} currentId
 * @returns {HTMLElement}
 */
export function courseMap(currentId) {
  const saved = storage.get(OPEN_KEY, null);
  const currentPart = numbered.find((c) => c.id === currentId)?.part ?? PARTS[0].id;
  const openSet = new Set(Array.isArray(saved) ? saved : []);
  openSet.add(currentPart);

  const parts = PARTS.map((p) => {
    const chs = numbered.filter((c) => c.part === p.id);
    const lessons = chs.filter((c) => c.kind === 'lesson');
    const written = lessons.filter((c) => c.content);
    const mastered = chs.filter((c) => progress.status(c.id) === 'mastered').length;
    const listId = `dl-${p.id}`;
    const open = openSet.has(p.id);
    const btn = el('button', { class: 'dl-part-btn', type: 'button', 'aria-expanded': String(open), 'aria-controls': listId },
      el('span', { class: 'dl-roman' }, p.num),
      el('span', { class: 'dl-part-title' }, p.title),
      el('span', { class: 'dl-part-count mono', title: `${mastered} mastered of ${lessons.length}` }, written.length ? `${mastered}/${lessons.length}` : ''),
      el('span', { class: 'dl-chev', 'aria-hidden': 'true' }, icon('chev')));
    const list = el('ol', { id: listId, hidden: !open }, chs.map((c) => row(c, currentId)));
    btn.addEventListener('click', () => {
      const now = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', String(now));
      list.hidden = !now;
      if (now) openSet.add(p.id); else openSet.delete(p.id);
      storage.set(OPEN_KEY, [...openSet]);
    });
    return el('section', { class: 'dl-part', 'data-part': p.id }, el('h3', {}, btn), list);
  });

  return el('nav', { class: 'dl', 'aria-label': 'Course chapters' },
    el('ol', { class: 'dl-top' },
      el('li', { 'data-q': 'your progress dashboard' }, el('a', { href: '#dashboard', class: 'dl-link is-view', 'aria-current': currentId === 'dashboard' ? 'page' : null }, el('span', { class: 'dl-num' }, icon('chart')), el('span', { class: 'dl-title' }, 'Your progress'))),
      // A page of the public site only (tools/site/build.mjs).
      site() ? el('li', { 'data-q': 'roadmap syllabus' }, el('a', { href: `${site().base}roadmap/`, class: 'dl-link is-view' }, el('span', { class: 'dl-num' }, icon('toc')), el('span', { class: 'dl-title' }, 'Roadmap'))) : null),
    parts,
    supportNote());
}

/** Filter rows by query; while searching, every part with a match is shown open. */
export function filterCourseMap(root, query) {
  const q = query.trim().toLowerCase();
  root.querySelectorAll('li[data-q]').forEach((li) => { li.hidden = !!q && !li.dataset.q.includes(q); });
  root.querySelectorAll('.dl-part').forEach((s) => {
    const list = s.querySelector('ol');
    const btn = s.querySelector('.dl-part-btn');
    const any = [...list.children].some((li) => !li.hidden);
    s.hidden = !!q && !any;
    list.hidden = q ? false : btn.getAttribute('aria-expanded') !== 'true';
  });
  root.querySelector('.support').hidden = !!q;
  const none = root.querySelector('.dl-empty');
  const empty = !!q && ![...root.querySelectorAll('li[data-q]')].some((li) => !li.hidden);
  if (empty && !none) root.append(el('p', { class: 'dl-empty' }, 'No chapter matches. Try a shorter word, such as “tree” or “sort”.'));
  if (!empty) none?.remove();
}

export const courseCounts = () => ({
  lessons: CHAPTERS.filter((c) => c.kind === 'lesson').length,
  written: CHAPTERS.filter((c) => c.content && c.kind === 'lesson').length,
  mastered: CHAPTERS.filter((c) => progress.status(c.id) === 'mastered').length,
});
