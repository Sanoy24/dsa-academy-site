// App shell: a quiet top bar (course menu, brand, current page, progress, theme) with a
// reading-progress hairline, and a slide-in course drawer (course map + diagnostics).
import { el, svg, icon } from '../core/dom.js';
import { courseMap, filterCourseMap, courseCounts } from './sidebar.js';
import { progress } from '../core/progress.js';

function logo() {
  return svg('svg', { viewBox: '0 0 24 24', class: 'logo', 'aria-hidden': 'true' },
    svg('path', { d: 'M12 5.5 6.5 17.5M12 5.5l5.5 12', stroke: 'currentColor', 'stroke-width': 1.6, fill: 'none' }),
    svg('circle', { cx: 12, cy: 5.5, r: 3, fill: 'var(--mark)', stroke: 'currentColor', 'stroke-width': 1.6 }),
    svg('circle', { cx: 6.5, cy: 18, r: 2.6, fill: 'var(--bg)', stroke: 'currentColor', 'stroke-width': 1.6 }),
    svg('circle', { cx: 17.5, cy: 18, r: 2.6, fill: 'var(--bg)', stroke: 'currentColor', 'stroke-width': 1.6 }));
}

/** The study modes: in the top bar on wide screens, at the head of the course drawer otherwise. */
const MODES = [['practice', 'Practice'], ['revision', 'Revise'], ['interview', 'Interview']];

export function createShell({ themeButton, diagnostics }) {
  const modeLinks = () => MODES.map(([id, label]) => el('a', { class: 'btn btn-quiet bar-link', href: `#${id}`, 'data-page': id }, label));
  const barModes = el('nav', { class: 'bar-modes', 'aria-label': 'Study modes' }, modeLinks());
  const drawerModes = el('nav', { class: 'drawer-modes', 'aria-label': 'Study modes' }, modeLinks());
  const crumb = el('span', { class: 'crumb' });
  const bar_progress = el('span');
  const menuBtn = el('button', { class: 'btn btn-quiet bar-menu', type: 'button', 'aria-label': 'Course', 'aria-expanded': 'false', 'aria-controls': 'drawer' }, icon('menu'), el('span', {}, 'Course'));
  const progressLink = el('a', { class: 'btn btn-quiet bar-link', href: '#dashboard', 'data-page': 'dashboard', 'aria-label': 'Progress' }, icon('chart'), el('span', {}, 'Progress'));
  const bar = el('header', { class: 'bar' },
    el('div', { class: 'bar-row' },
      menuBtn,
      el('a', { class: 'brand', href: '#prologue', 'aria-label': 'DSA Mastery Academy, prologue' }, logo(), el('span', { class: 'brand-name' }, 'DSA Mastery')),
      crumb,
      barModes,
      progressLink,
      themeButton),
    el('div', { class: 'bar-progress', 'aria-hidden': 'true' }, bar_progress));

  const search = el('input', { id: 'course-search', class: 'dl-search', type: 'search', placeholder: 'Search chapters', 'aria-label': 'Search chapters' });
  const listHost = el('div', { class: 'dl-host' });
  const sub = el('span', { class: 'drawer-sub' });
  const closeBtn = el('button', { class: 'btn btn-quiet btn-icon', type: 'button', 'aria-label': 'Close course menu' }, icon('close'));
  const panel = el('div', { class: 'drawer-panel', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Course' },
    el('div', { class: 'drawer-head' }, el('span', { class: 'drawer-title' }, 'Course'), sub, closeBtn),
    drawerModes,
    el('label', { class: 'dl-search-wrap' }, icon('search'), search),
    listHost,
    el('details', { class: 'diag' }, el('summary', {}, 'Diagnostics'), el('p', {}, 'Checks what this viewer supports.'), diagnostics));
  const drawer = el('div', { class: 'drawer', id: 'drawer', hidden: true }, el('div', { class: 'drawer-scrim' }), panel);
  const main = el('main', { class: 'page', id: 'main' });

  let currentId = 'prologue';
  const renderMap = () => {
    const { lessons, written, mastered } = courseCounts();
    sub.textContent = `${written} of ${lessons} chapters written · ${mastered} mastered`;
    listHost.replaceChildren(courseMap(currentId));
    if (search.value) filterCourseMap(listHost, search.value);
  };

  let lastFocus = null;
  const open = () => {
    lastFocus = document.activeElement;
    renderMap();
    drawer.hidden = false;
    requestAnimationFrame(() => drawer.classList.add('open'));
    menuBtn.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
    panel.querySelector('[aria-current="page"]')?.scrollIntoView({ block: 'center' });
    search.focus({ preventScroll: true });
  };
  const close = () => {
    drawer.classList.remove('open');
    menuBtn.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
    setTimeout(() => { drawer.hidden = true; }, 220);
    lastFocus?.focus?.({ preventScroll: true });
  };
  menuBtn.addEventListener('click', open);
  closeBtn.addEventListener('click', close);
  drawer.querySelector('.drawer-scrim').addEventListener('click', close);
  drawer.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') close();
    if (e.key === 'Tab') {   // keep focus inside the open dialog
      const f = [...panel.querySelectorAll('a[href], button, input, summary')].filter((x) => x.offsetParent !== null);
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  });
  panel.addEventListener('click', (e) => { if (e.target.closest('a.dl-link, a[data-page]')) close(); });
  search.addEventListener('input', () => filterCourseMap(listHost, search.value));
  progress.subscribe(() => { if (!drawer.hidden) renderMap(); });

  const onScroll = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    bar_progress.style.transform = `scaleX(${max > 0 ? Math.min(1, scrollY / max) : 0})`;
    const title = main.querySelector('.page-title');
    crumb.classList.toggle('show', !!title && title.getBoundingClientRect().bottom < 60);
  };
  addEventListener('scroll', onScroll, { passive: true });

  return {
    node: el('div', { class: 'app' }, bar, main, drawer),
    main,
    open,
    setPage({ id, crumbText }) {
      currentId = id;
      crumb.textContent = crumbText;
      search.value = '';
      for (const a of [progressLink, ...barModes.children, ...drawerModes.children]) {
        if (a.dataset.page === id) a.setAttribute('aria-current', 'page');
        else a.removeAttribute('aria-current');
      }
      renderMap();
      onScroll();
    },
  };
}
