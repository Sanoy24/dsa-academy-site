// Shared frame of the Part VIII assessment pages: header, body, previous/next.
import { el } from '../core/dom.js';
import { labelBadge } from '../ui/kit.js';
import { progress } from '../core/progress.js';
import { chapterNav } from '../views/reader.js';
import { chapterById } from '../data/curriculum.js';

export function masteryPage(id, { title, dek }, ...body) {
  const meta = chapterById.get(id);
  progress.visit(id);
  return el('article', { class: 'article app-page' },
    el('header', { class: 'page-head' },
      el('span', { class: 'label kicker' }, `Assessment · ${meta.title}`),
      el('h1', { class: 'page-title' }, title),
      el('p', { class: 'dek' }, dek),
      el('div', { class: 'byline' }, labelBadge(meta.label))),
    body,
    el('footer', { class: 'page-foot' }, chapterNav(id)));
}
