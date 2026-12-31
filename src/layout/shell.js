// App shell: a quiet top bar (course menu, brand, current page, progress, GitHub stars, theme) with a
// reading-progress hairline, a slide-in course drawer (course map) and, on chapter pages, a
// contents panel once the chapter's own Contents list has scrolled away.
import { el, svg, icon } from '../core/dom.js';
import { courseMap, filterCourseMap, courseCounts } from './sidebar.js';
import { progress } from '../core/progress.js';
import { createDrawer } from './drawer.js';
import { starLink } from './star.js';
import { createScratchpad } from '../playground/scratchpad.js';

function logo() {
  return svg('svg', { viewBox: '0 0 24 24', class: 'logo', 'aria-hidden': 'true' },
    svg('path', { d: 'M12 5.5 6.5 17.5M12 5.5l5.5 12', stroke: 'currentColor', 'stroke-width': 1.6, fill: 'none' }),
    svg('circle', { cx: 12, cy: 5.5, r: 3, fill: 'var(--mark)', stroke: 'currentColor', 'stroke-width': 1.6 }),
    svg('circle', { cx: 6.5, cy: 18, r: 2.6, fill: 'var(--bg)', stroke: 'currentColor', 'stroke-width': 1.6 }),
    svg('circle', { cx: 17.5, cy: 18, r: 2.6, fill: 'var(--bg)', stroke: 'currentColor', 'stroke-width': 1.6 }));
}

/** The roadmap and the study modes: in the top bar on wide screens, at the head of the course drawer otherwise. */
const MODES = [['roadmap', 'Roadmap'], ['practice', 'Practice'], ['revision', 'Revise'], ['interview', 'Interview']];

export function createShell({ themeButton }) {
  const modeLinks = () => MODES.map(([id, label]) => el('a', { class: 'btn btn-quiet bar-link', href: `#${id}`, 'data-page': id }, label));
  const barModes = el('nav', { class: 'bar-modes', 'aria-label': 'Study modes' }, modeLinks());
  const drawerModes = el('nav', { class: 'drawer-modes', 'aria-label': 'Study modes' }, modeLinks());
  const crumb = el('span', { class: 'crumb' });
  const bar_progress = el('span');
  const menuBtn = el('button', { class: 'btn btn-quiet bar-menu', type: 'button', 'aria-label': 'Course' }, icon('menu'), el('span', {}, 'Course'));
  const progressLink = el('a', { class: 'btn btn-quiet bar-link', href: '#dashboard', 'data-page': 'dashboard', 'aria-label': 'Progress' }, icon('chart'), el('span', {}, 'Progress'));
  const contentsBtn = el('button', { class: 'btn btn-quiet bar-link bar-contents', type: 'button', 'aria-label': 'Contents', hidden: true }, icon('toc'), el('span', {}, 'Contents'));
  const scratch = createScratchpad();
  const bar = el('header', { class: 'bar' },
    el('div', { class: 'bar-row' },
      menuBtn,
      el('a', { class: 'brand', href: '#home', 'aria-label': 'DSA Mastery Academy, home' }, logo(), el('span', { class: 'brand-name' }, 'DSA Mastery')),
      crumb,
      barModes,
      contentsBtn,
      scratch.button,
      progressLink,
      starLink(),
      themeButton),
    el('div', { class: 'bar-progress', 'aria-hidden': 'true' }, bar_progress));

  const search = el('input', { id: 'course-search', class: 'dl-search', type: 'search', placeholder: 'Search chapters', 'aria-label': 'Search chapters' });
  const listHost = el('div', { class: 'dl-host' });
  const sub = el('span', { class: 'drawer-sub' });
  const closeBtn = el('button', { class: 'btn btn-quiet btn-icon', type: 'button', 'aria-label': 'Close course menu' }, icon('close'));
  const panel = el('div', { class: 'drawer-panel', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Course' },
    el('div', { class: 'drawer-head' }, el('span', { class: 'drawer-title' }, 'Course'), sub, starLink(), closeBtn),
    drawerModes,
    el('label', { class: 'dl-search-wrap' }, icon('search'), search),
    listHost);
  const drawer = createDrawer({ id: 'drawer', panel, trigger: menuBtn });

  // Contents panel: the open chapter supplies its list and read count.
  const tocTitle = el('div', { class: 'drawer-head' });
  const tocHost = el('div', { class: 'toc-host' });
  const tocClose = el('button', { class: 'btn btn-quiet btn-icon', type: 'button', 'aria-label': 'Close contents' }, icon('close'));
  const tocPanel = el('div', { class: 'drawer-panel toc-panel', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Contents' }, tocTitle, tocHost);
  const tocDrawer = createDrawer({ id: 'contents', panel: tocPanel, trigger: contentsBtn, side: 'right' });
  /** @type {{ list: HTMLElement, count: HTMLElement, anchor: HTMLElement, jump: (id: string) => void } | null} */
  let contents = null;
  const main = el('main', { class: 'page', id: 'main' });

  let currentId = 'home';
  const renderMap = () => {
    const { lessons, written, mastered } = courseCounts();
    sub.textContent = `${written} of ${lessons} chapters written · ${mastered} mastered`;
    listHost.replaceChildren(courseMap(currentId));
    if (search.value) filterCourseMap(listHost, search.value);
  };

  const open = () => {
    drawer.open();
    renderMap();
    panel.querySelector('[aria-current="page"]')?.scrollIntoView({ block: 'center' });
    search.focus({ preventScroll: true });
  };
  menuBtn.addEventListener('click', open);
  closeBtn.addEventListener('click', () => drawer.close());
  contentsBtn.addEventListener('click', () => {
    tocDrawer.open();
    const at = tocHost.querySelector('[aria-current]') ?? tocHost.querySelector('.toc-link');
    at?.scrollIntoView({ block: 'center' });
    at?.focus({ preventScroll: true });
  });
  tocClose.addEventListener('click', () => tocDrawer.close());
  tocPanel.addEventListener('click', (e) => {
    const link = e.target.closest('.toc-link');
    if (!link) return;
    tocDrawer.close({ restore: false });   // the jump moves focus to the section's heading
    contents.jump(link.dataset.target);
  });
  panel.addEventListener('click', (e) => { if (e.target.closest('a.dl-link, a[data-page]')) drawer.close(); });
  search.addEventListener('input', () => filterCourseMap(listHost, search.value));
  progress.subscribe(() => { if (!drawer.node.hidden) renderMap(); });

  const onScroll = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    bar_progress.style.transform = `scaleX(${max > 0 ? Math.min(1, scrollY / max) : 0})`;
    const title = main.querySelector('.page-title');
    crumb.classList.toggle('show', !!title && title.getBoundingClientRect().bottom < 60);
    contentsBtn.hidden = !contents || contents.anchor.getBoundingClientRect().bottom >= 60;
  };
  addEventListener('scroll', onScroll, { passive: true });

  return {
    node: el('div', { class: 'app' }, bar, main, drawer.node, tocDrawer.node, scratch.node),
    main,
    open,
    setPage({ id, crumbText, contents: next = null }) {
      tocDrawer.close({ restore: false });
      scratch.pageChanged();
      contents = next;
      tocTitle.replaceChildren(...(next ? [el('span', { class: 'drawer-title' }, 'Contents'), next.count, tocClose] : []));
      tocHost.replaceChildren(...(next ? [next.list] : []));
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
