// Entry: theme → shell → router → view (home, prologue, dashboard, chapter or "being written").
import { el } from './core/dom.js';
import { initTheme } from './layout/theme.js';
import { createShell } from './layout/shell.js';
import { onRoute } from './core/router.js';
import { loadChapter } from './core/loader.js';
import { renderPage, renderStub, renderLoading, renderLoadError } from './views/reader.js';
import { renderChapter } from './views/chapter.js';
import { renderHome } from './views/home.js';
import { renderDashboard } from './views/dashboard.js';
import { renderPractice } from './views/practice.js';
import { renderRevision } from './views/revision.js';
import { renderInterview } from './views/interview.js';
import { MASTERY_VIEWS } from './mastery/index.js';
import { runEnvChecks } from './core/env-check.js';
import { progress } from './core/progress.js';
import { startSync } from './core/sync.js';
import { chapterById } from './data/curriculum.js';
import prologue from './content/prologue.js';

window.__dsaBooted = true;

const diagnostics = el('ul', { class: 'checks' });
const addCheckRow = (name) => {
  const dot = el('span', { class: 'dot wait' });
  const detail = el('span', { class: 'detail' }, 'checking…');
  diagnostics.append(el('li', {}, dot, el('span', {}, name, detail)));
  return (status, msg) => { dot.className = `dot ${status}`; detail.textContent = msg; };
};

const shell = createShell({ themeButton: initTheme(), diagnostics });
document.getElementById('app').replaceChildren(shell.node);

const PAGE_VIEWS = {
  home: ['', renderHome],
  dashboard: ['Your progress', renderDashboard],
  practice: ['Practice', renderPractice],
  revision: ['Revision', renderRevision],
  interview: ['Interview', renderInterview],
};

let teardown = null;
let token = 0;   // ignores a slow chapter load that finishes after the reader moved on

function show(node, { id, crumbText }, destroy) {
  teardown?.();
  teardown = destroy ?? null;
  shell.main.replaceChildren(node);
  shell.setPage({ id, crumbText });
  window.scrollTo(0, 0);
}

async function openChapter(id) {
  const meta = chapterById.get(id);
  const mine = ++token;
  if (!meta.content) return show(renderStub(id), { id, crumbText: meta.title });
  if (id in MASTERY_VIEWS) {
    const page = MASTERY_VIEWS[id]();
    return show(page.node, { id, crumbText: meta.title }, page.destroy);
  }
  show(renderLoading(id), { id, crumbText: meta.title });
  try {
    const { chapter, problems } = await loadChapter(id);
    if (mine !== token) return;
    if (problems.length) console.warn(`Chapter ${id}:`, problems);
    const view = renderChapter(meta, chapter, problems);
    show(view.node, { id, crumbText: meta.title }, view.destroy);
  } catch (e) {
    console.error(e);
    if (mine === token) show(renderLoadError(id, e, () => openChapter(id)), { id, crumbText: meta.title });
  }
}

onRoute(({ view, id }) => {
  if (view === 'chapter') return openChapter(id);
  token++;
  if (view in PAGE_VIEWS) {
    const [crumbText, render] = PAGE_VIEWS[view];
    const page = render();
    return show(page.node, { id: view, crumbText }, page.destroy);
  }
  show(renderPage(prologue), { id: 'prologue', crumbText: prologue.title });
});
runEnvChecks(addCheckRow);
startSync(progress);
