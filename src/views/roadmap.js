// The roadmap: pick a goal, and a breadth-first search walks back through
// everything it builds on, then the chapters it found are numbered in the order to learn them.
// On the public site the same article is also the ready-made page (tools/site/build.mjs), so its folded
// chapter list can be read without scripts.
import { el, svg, icon, prefersReducedMotion } from '../core/dom.js';
import { site } from '../core/links.js';
import { progress } from '../core/progress.js';
import { countOnce } from '../core/stats.js';
import { CHAPTERS, PARTS, chapterById } from '../data/curriculum.js';
import { ACROSS, CORE, LESSONS, LEVEL, LEVELS, byId, pathTo } from '../roadmap/path.js';

const WAVE = 420, STEP = 45;
const PICKS = [['core', 'Interview essentials'], ['sliding-window', 'Sliding window'], ['dijkstra', 'Dijkstra'], ['knapsack', 'Knapsack'], ['mock-interviews', 'Mock interviews']];
const goalsOf = (goal) => (goal === 'core' ? CORE : [goal]);
const nameOf = (goal) => (goal === 'core' ? 'the interview essentials' : byId.get(goal).title);
const chapters = (n) => `${n} chapter${n === 1 ? '' : 's'}`;
const mastered = (id) => progress.status(id) === 'mastered';

/** The page without its map, which needs a running app. */
export function roadmapArticle() {
  return el('article', { class: 'article road-page' },
    el('header', { class: 'page-head' }, el('span', { class: 'label kicker' }, 'Roadmap'), el('h1', { class: 'page-title' }, 'The DSA roadmap'), el('p', { class: 'dek' }, 'Pick a goal. See exactly what to learn first.')),
    el('div', { id: 'road' }, el('div', { class: 'road-stage' })),
    el('div', { class: 'road-list prose' }, PARTS.map((p) => {
      const inPart = CHAPTERS.filter((c) => c.part === p.id), lessons = inPart.filter((c) => c.kind === 'lesson').length;
      return el('details', { id: p.id },
        el('summary', {}, el('h2', {}, p.title), el('span', {}, lessons ? chapters(lessons) : 'tests and exam')),
        el('p', {}, p.blurb),
        el('ol', { start: chapterById.get(inPart[0].id).num }, inPart.map((c) => el('li', {}, el('a', { href: `#${c.id}` }, c.title), ` – ${c.blurb}`))));
    })));
}

/** @returns {{ node: HTMLElement, destroy: () => void }} */
export function renderRoadmap() {
  const node = roadmapArticle(), stop = start(node.querySelector('#road'));
  // A link to a part ("roadmap/#graphs") opens that part of the list.
  const reveal = () => { const part = site() && location.hash.length > 1 && [...node.querySelectorAll('details')].find((d) => d.id === location.hash.slice(1)); if (part) { part.open = true; part.scrollIntoView(); } };
  addEventListener('hashchange', reveal);
  requestAnimationFrame(reveal);
  return { node, destroy() { stop(); removeEventListener('hashchange', reveal); } };
}

/** Draws the map and its controls into `host`. @returns {() => void} stops it */
function start(host) {
  const small = matchMedia('(max-width: 760px)');
  let goal = null, timers = [], nodes, lines, points, size;

  const stage = el('div', { class: 'road-stage', 'aria-hidden': 'true' });
  const tip = el('div', { class: 'road-tip', hidden: true });
  const say = el('p', { class: 'road-say', role: 'status' });
  const picks = PICKS.map(([id, label]) => el('button', { class: 'btn road-pick', type: 'button', 'aria-pressed': 'false', 'data-goal': id, onclick: () => choose(id) }, label));
  const any = el('select', { class: 'field-input road-any', 'aria-label': 'Any chapter as the goal', onchange: () => any.value && choose(any.value) },
    el('option', { value: '' }, 'Any chapter…'),
    PARTS.map((p) => [p, LESSONS.filter((c) => c.part === p.id)]).filter(([, cs]) => cs.length).map(([p, cs]) => el('optgroup', { label: p.title }, cs.map((c) => el('option', { value: c.id }, c.title)))));
  const result = el('div', { class: 'road-result' });
  host.replaceChildren(el('div', { class: 'road-picks', role: 'group', 'aria-label': 'Pick a goal' }, picks, any), say, stage, result);

  const later = (ms, fn) => { timers.push(setTimeout(fn, ms)); };
  const stop = () => { timers.forEach(clearTimeout); timers = []; };

  /* ── Drawing. Levels run left to right, or top to bottom on a phone. */
  function draw() {
    const down = small.matches;
    size = down ? { w: 360, h: 700 } : { w: 1120, h: 590 };
    points = new Map(LESSONS.map((c) => {
      const along = (LEVEL.get(c.id) + 0.5) / LEVELS, across = ACROSS.get(c.id);
      return [c.id, down ? { x: 4 + across * (size.w - 8), y: along * size.h } : { x: along * size.w, y: across * size.h }];
    }));
    lines = LESSONS.flatMap((c) => c.prereqs.map((p) => {
      const a = points.get(c.id), b = points.get(p);   // drawn from the chapter back to what it needs, the way the search walks
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      return { from: c.id, to: p, node: svg('path', { class: 'road-line', pathLength: 1, d: down ? `M${a.x} ${a.y}C${a.x} ${my} ${b.x} ${my} ${b.x} ${b.y}` : `M${a.x} ${a.y}C${mx} ${a.y} ${mx} ${b.y} ${b.x} ${b.y}` }) };
    }));
    nodes = new Map(LESSONS.map((c) => {
      const { x, y } = points.get(c.id), num = svg('text', { y: 4 });
      const node = svg('g', { class: `road-node${c.label === 'advanced' ? ' is-advanced' : ''}${mastered(c.id) ? ' is-done' : ''}`, transform: `translate(${x} ${y})`, style: `--level:${LEVEL.get(c.id)}` }, svg('g', { class: 'road-dot' }, svg('circle', { r: down ? 9.5 : 12 }), num));
      return [c.id, Object.assign(node, { num })];
    }));
    const faint = lines.map((l) => { const n = l.node.cloneNode(); n.setAttribute('class', 'road-faint'); return n; });
    stage.replaceChildren(svg('svg', { viewBox: `0 0 ${size.w} ${size.h}` }, svg('g', {}, faint), svg('g', {}, lines.map((l) => l.node)), svg('g', {}, [...nodes.values()])), tip);
  }

  /* ── The search, then the path */
  function choose(next, { quick = false } = {}) {
    stop();
    goal = next;
    hover(null);
    const goals = goalsOf(goal), { waves, order } = pathTo(goals), fast = quick || prefersReducedMotion();
    picks.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.goal === goal)));
    any.value = goal === 'core' || PICKS.some(([id]) => id === goal) ? '' : goal;
    if (site()) history.replaceState(null, '', `?to=${goal}`);   // a link to this path
    stage.classList.add('is-searching');
    stage.classList.remove('is-path');
    nodes.forEach((n) => { n.classList.remove('is-found', 'is-goal', 'is-step'); n.num.textContent = ''; });
    lines.forEach((l) => l.node.classList.remove('is-on'));
    goals.forEach((id) => nodes.get(id).classList.add('is-goal'));
    result.replaceChildren();

    let found = 0;
    const wave = (k) => {
      waves[k].forEach((id) => nodes.get(id).classList.add('is-found'));
      found += waves[k].length;
      const here = new Set(waves[k]);
      lines.forEach((l) => { if (here.has(l.from)) l.node.classList.add('is-on'); });
      if (!fast) say.textContent = k ? `${k} link${k === 1 ? '' : 's'} back: ${chapters(found)} found` : `Searching back from ${nameOf(goal)}…`;
    };
    const number = (id, i) => { const n = nodes.get(id); n.num.textContent = i + 1; n.classList.add('is-step'); };
    const finish = () => {
      stage.classList.add('is-path');
      const before = order.length - goals.length;
      say.textContent = !before ? `${nameOf(goal)} needs nothing first. Start right here.` : goal === 'core' ? `${chapters(order.length)} cover ${nameOf(goal)} and all they build on.` : `${nameOf(goal)} builds on ${chapters(before)}. This is your path.`;
      showPath(order);
    };
    if (fast) { waves.forEach((_, k) => wave(k)); order.forEach(number); finish(); return; }
    say.setAttribute('aria-live', 'off');   // the running count is for the eye; only the result is announced
    waves.forEach((_, k) => later(k * WAVE, () => wave(k)));
    const t = waves.length * WAVE + 150;
    later(t, () => stage.classList.add('is-path'));
    order.forEach((id, i) => later(t + i * STEP, () => number(id, i)));
    later(t + order.length * STEP + 100, () => { say.removeAttribute('aria-live'); finish(); });
  }

  function showPath(order) {
    const done = order.filter(mastered).length, first = order.find((id) => !mastered(id));
    result.replaceChildren(
      el('div', { class: 'road-actions' },
        first ? el('a', { class: 'btn btn-primary', href: `#${first}` }, done ? 'Continue: ' : 'Start: ', byId.get(first).title, icon('arrow')) : el('span', { class: 'road-done' }, 'You have mastered this whole path.'),
        el('button', { class: 'btn btn-quiet', type: 'button', onclick: () => choose(goal) }, icon('retry'), 'Replay'),
        done && first ? el('span', { class: 'road-done' }, `${done} of ${order.length} mastered`) : null),
      el('ol', { class: 'road-path' }, order.map((id, i) => el('li', { class: mastered(id) ? 'is-done' : null, onpointerenter: () => hover(id), onpointerleave: () => hover(null) },
        el('a', { href: `#${id}` }, el('span', { class: 'mono' }, String(i + 1)), el('span', {}, byId.get(id).title), mastered(id) ? icon('check') : null)))),
      el('p', { class: 'road-how' }, 'How the map did it: a ', el('a', { href: '#bfs' }, 'breadth-first search'), ' back from the goal, then a ', el('a', { href: '#topological-sort' }, 'topological order'), '. You will build both in this course.'));
  }

  /* ── Pointing at a chapter names it; a click makes it the goal */
  let over = null;
  function hover(id) {
    if (over === id) return;
    nodes.get(over)?.classList.remove('is-over');
    over = id;
    tip.hidden = !id;
    stage.classList.toggle('is-over', !!id);
    if (!id) return;
    nodes.get(id).classList.add('is-over');
    const { x, y } = points.get(id), needs = pathTo([id]).order.length - 1, scale = stage.clientWidth / size.w;
    tip.replaceChildren(byId.get(id).title, el('span', {}, needs ? `builds on ${chapters(needs)}` : 'needs nothing first'));
    const half = tip.offsetWidth / 2, px = Math.min(stage.clientWidth - half, Math.max(half, x * scale));
    tip.style.transform = `translate(${px}px, ${y * scale}px) translate(-50%, ${y < 90 ? '20px' : 'calc(-100% - 18px)'})`;
  }
  const nearest = (e) => {
    const box = stage.getBoundingClientRect(), k = size.w / box.width, x = (e.clientX - box.left) * k, y = (e.clientY - box.top) * k;
    let best = null, d = 26;
    for (const [id, p] of points) { const far = Math.hypot(p.x - x, p.y - y); if (far < d) { d = far; best = id; } }
    return best;
  };
  stage.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') hover(nearest(e)); });
  stage.addEventListener('pointerleave', () => hover(null));
  stage.addEventListener('click', (e) => { const id = nearest(e); if (id) choose(id); });
  host.addEventListener('click', (e) => { if (e.target.closest('.road-picks button, .road-stage')) countOnce('used-figure'); });
  any.addEventListener('change', () => countOnce('used-figure'));
  const onSize = () => { stop(); draw(); if (goal) choose(goal, { quick: true }); };
  small.addEventListener('change', onSize);

  draw();
  const asked = site() && new URLSearchParams(location.search).get('to');
  if (asked === 'core' || byId.has(asked)) choose(asked);
  else {
    say.textContent = `Every dot is a chapter, joined to what it builds on. ${small.matches ? 'Tap' : 'Pick'} one, or choose a goal above.`;
    stage.classList.add('is-arriving');
  }
  return () => { stop(); small.removeEventListener('change', onSize); };
}
