// Home: one full-screen scene of 1,023 points, driven by scrolling. Tree → merge sort → binary
// search → the map of the course. The drawing is in home/field.js; this file is the words around it.
import { el, icon } from '../core/dom.js';
import { progress } from '../core/progress.js';
import { pageHref } from '../core/links.js';
import { continueOnClick } from '../core/position.js';
import { CHAPTERS, chapterById } from '../data/curriculum.js';
import { createField } from '../home/field.js';

/** Where "continue" goes: the last open chapter, else the first lesson not mastered yet. */
function nextUp() {
  const last = progress.last && chapterById.get(progress.last);
  if (last && progress.status(last.id) !== 'mastered') return last;
  return chapterById.get((CHAPTERS.find((c) => c.kind === 'lesson' && progress.status(c.id) !== 'mastered') ?? CHAPTERS[0]).id);
}

function actions(openCourse) {
  const next = nextUp(), started = Object.keys(progress.state.chapters).length > 0;
  return el('div', { class: 'home-actions' },
    el('a', { class: 'btn btn-primary home-go', href: `#${next.id}`, onclick: continueOnClick(next.id) }, started ? `Continue: ${next.title}` : 'Start learning', icon('arrow')),
    el('button', { class: 'btn btn-quiet', type: 'button', onclick: openCourse }, 'See all chapters'));
}

const number = (n) => n.toLocaleString('en-US');

/** @param {{ openCourse: () => void }} shell */
export function renderHome({ openCourse }) {
  document.documentElement.setAttribute('data-home', '');
  const canvas = el('canvas', { class: 'home-canvas', 'aria-hidden': 'true' });
  const compared = el('b', {}, '0'), look = el('b', {}, '1'), left = el('b', {}, '1,023');
  const stat = (value, label) => el('div', { class: 'home-stat' }, value, el('span', {}, label));
  const spot = el('a', { class: 'home-spot', hidden: true });

  // Words stay put and cross-fade; only the empty sections behind them scroll.
  const scene = (id, ...kids) => el('section', { class: `home-words is-${id}` }, ...kids);
  const words = [
    scene('tree',
      el('h1', {}, 'Learn algorithms by watching them think.'),
      el('p', {}, '100 interactive chapters, from first principles to interview ready.'),
      actions(openCourse)),
    scene('sort',
      el('h2', {}, 'Scroll to sort.'),
      el('p', {}, 'Merge sort, on 1,023 shuffled values.'),
      el('div', { class: 'home-stats' }, stat(compared, 'comparisons so far'), stat(el('b', { class: 'is-dim' }, number((1023 * 1022) / 2)), 'if you compared every pair'))),
    scene('search',
      el('h2', {}, 'Now find one.'),
      el('p', {}, 'Every look throws away half. A billion values would take 30.'),
      el('div', { class: 'home-stats' }, stat(look, 'of 10 looks'), stat(left, 'still possible'))),
    scene('map',
      el('h2', {}, 'This is the whole course.'),
      el('p', {}, 'Every point is a chapter, joined to the ones it builds on. Pick any.'),
      actions(openCourse)),
  ];
  const sections = ['tree', 'sort', 'search', 'map'].map((id) => el('div', { class: `home-scene is-${id}`, 'data-scene': id }));
  const cue = el('div', { class: 'home-cue', 'aria-hidden': 'true' }, el('i'), 'Scroll');
  const node = el('article', { class: 'home' }, el('div', { class: 'home-stage' }, canvas, words, cue, spot), el('div', { class: 'home-scenes' }, sections));

  let active = null;
  const read = () => {
    const vh = canvas.clientHeight || innerHeight;
    let now = sections[0], box = now.getBoundingClientRect();
    for (const s of sections) { const b = s.getBoundingClientRect(); if (b.top < vh * 0.55) { now = s; box = b; } }
    if (now !== active) { words.forEach((t, i) => t.classList.toggle('is-on', sections[i] === now)); active = now; cue.classList.toggle('is-off', now !== sections[0]); }
    return { scene: now.dataset.scene, p: Math.min(1, Math.max(0, -box.top / Math.max(1, box.height - vh))), clear: words[sections.indexOf(now)].lastElementChild.getBoundingClientRect().bottom };
  };

  let shown = -1;
  const stop = createField(canvas, {
    read,
    onSort: (n) => { compared.textContent = number(n); },
    onSearch: (k, n) => { look.textContent = k; left.textContent = number(n); },
    onChapter: (at) => {
      spot.hidden = !at;
      if (!at) return;
      if (at.index !== shown) {
        shown = at.index;
        const c = chapterById.get(CHAPTERS[at.index].id);
        spot.href = pageHref(c.id);
        spot.replaceChildren(el('span', {}, c.kind === 'assessment' ? 'Assessment' : `Chapter ${c.num}`), c.title);
      }
      const half = spot.offsetWidth / 2 + 8;
      spot.style.transform = `translate(${Math.min(canvas.clientWidth - half, Math.max(half, at.x))}px, ${at.y}px) translate(-50%, ${at.y < 130 ? '18px' : 'calc(-100% - 16px)'})`;
    },
  });
  return { node, destroy() { stop(); document.documentElement.removeAttribute('data-home'); } };
}
