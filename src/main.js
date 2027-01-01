// Entry: theme → shell → router → view (home, dashboard, chapter or "being written").
import { el } from './core/dom.js';
import { initTheme } from './layout/theme.js';
import { createShell } from './layout/shell.js';
import { onRoute } from './core/router.js';
import { pageHref, site } from './core/links.js';
import { hasStatic, mount } from './core/takeover.js';
import { loadChapter } from './core/loader.js';
import { renderStub, renderLoading, renderLoadError } from './views/reader.js';
import { renderChapter } from './views/chapter.js';
import { renderHome } from './views/home.js';
import { renderRoadmap } from './views/roadmap.js';
import { renderDashboard } from './views/dashboard.js';
import { renderPractice } from './views/practice.js';
import { renderRevision } from './views/revision.js';
import { renderInterview } from './views/interview.js';
import { renderBothCorrect } from './views/both-correct.js';
import { MASTERY_VIEWS } from './mastery/index.js';
import { progress } from './core/progress.js';
import { takeContinue } from './core/position.js';
import { startSync } from './core/sync.js';
import { countPage } from './core/stats.js';
import { chapterById } from './data/curriculum.js';

window.__dsaBooted = true;

const shell = createShell({ themeButton: initTheme() });

const PAGE_VIEWS = {
  home: ['', () => renderHome({ openCourse: shell.open })],
  roadmap: ['Roadmap', renderRoadmap],
  dashboard: ['Your progress', renderDashboard],
  practice: ['Practice', renderPractice],
  revision: ['Revision', renderRevision],
  interview: ['Interview', renderInterview],
  'both-correct': ['Both programs are correct', renderBothCorrect],
};

let teardown = null;
let token = 0;   // ignores a slow chapter load that finishes after the reader moved on

function show(node, { id, crumbText, contents }, destroy) {
  teardown?.();
  teardown = destroy ?? null;
  // The home page and the roadmap keep their own type and corners (tokens.css, [data-scene]).
  const scene = id === 'home' || id === 'roadmap';
  if (scene) document.documentElement.setAttribute('data-scene', id); else document.documentElement.removeAttribute('data-scene');
  const settle = mount(shell.node);
  shell.main.replaceChildren(node);
  shell.setPage({ id, crumbText, contents });
  window.scrollTo(0, 0);
  if (settle) settle(); else if (site()) nameTab(id, crumbText);
}

/** On the public site the first page's own title and address tags are already right; later ones follow the reader. */
function nameTab(id, title) {
  document.title = title ? `${title} | DSA Mastery Academy` : 'DSA Mastery Academy';
  const canonical = document.querySelector('link[rel="canonical"]');
  if (canonical) canonical.href = new URL(pageHref(id), location.origin).href;
}

async function openChapter(id, { resume = false } = {}) {
  const meta = chapterById.get(id);
  const mine = ++token;
  if (!meta.content) return show(renderStub(id), { id, crumbText: meta.title });
  if (id in MASTERY_VIEWS) {
    const page = MASTERY_VIEWS[id]();
    return show(page.node, { id, crumbText: meta.title }, page.destroy);
  }
  if (!hasStatic(id)) show(renderLoading(id), { id, crumbText: meta.title });
  try {
    const { chapter, problems } = await loadChapter(id);
    if (mine !== token) return;
    if (problems.length) console.warn(`Chapter ${id}:`, problems);
    const view = renderChapter(meta, chapter, problems);
    show(view.node, { id, crumbText: meta.title, contents: view.contents }, view.destroy);
    if (resume) view.resume();
  } catch (e) {
    console.error(e);
    if (mine === token && !hasStatic(id)) show(renderLoadError(id, e, () => openChapter(id, { resume })), { id, crumbText: meta.title });
  }
}

onRoute(({ view, id }) => {
  countPage(id, view === 'chapter' ? chapterById.get(id).title : PAGE_VIEWS[view][0] || 'Home');
  const resume = takeContinue(id);
  if (view === 'chapter') return openChapter(id, { resume });
  token++;
  const [crumbText, render] = PAGE_VIEWS[view];
  const page = render();
  show(page.node, { id: view, crumbText }, page.destroy);
});
startSync(progress);
