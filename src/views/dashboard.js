// Dashboard ("Your progress"): summary first, then detail. Where to continue → headline
// figures → the course map by part → chapters in progress / mastered / needing review →
// problem stats by level → backup (export, import, reset).
import { el, icon } from '../core/dom.js';
import { confirmButton, copyButton, levelBadge, LEVELS, meter, sectionHead, statusIcon, toast } from '../ui/kit.js';
import { progress, MASTERY_THRESHOLD } from '../core/progress.js';
import { clearPositions, continueOnClick, getPosition } from '../core/position.js';
import { syncStatus, onSyncStatus } from '../core/sync.js';
import { replaceCode } from '../core/code-store.js';
import { setStats, statsHere, statsOn } from '../core/stats.js';
import { PARTS, CHAPTERS, chapterById } from '../data/curriculum.js';

const lessons = CHAPTERS.filter((c) => c.kind === 'lesson');
const meta = (id) => chapterById.get(id);
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

/** @returns {{ node: HTMLElement, destroy: () => void }} */
export function renderDashboard() {
  const node = el('article', { class: 'article dashboard' });
  const saveArea = backup();   // built once, so an import's message and choices survive the redraw
  const visits = statsHere() ? privacy() : null;
  const draw = () => node.replaceChildren(...[...build(), saveArea, visits].filter(Boolean));
  draw();
  const unsub = progress.subscribe(() => {
    // Keep a focused field (import box) intact; redraw only the figures when typing.
    if (node.contains(document.activeElement) && document.activeElement.matches('textarea, input')) return;
    draw();
  });
  const unsync = onSyncStatus(() => node.querySelector('.sync-note')?.replaceChildren(syncText()));
  return { node, destroy: () => { unsub(); unsync(); } };
}

const syncText = () => ({
  local: 'Progress is saved in this browser only. Clearing site data or switching devices loses it, so export a backup now and then.',
  connecting: 'Progress is saved in this browser. Connecting to sync it across your devices…',
  synced: 'Progress is saved in this browser and synced privately to your account, so it follows you across devices.',
  error: 'Sync is not working right now, so new progress is saved in this browser only. It will retry; a backup is a safe extra.',
}[syncStatus()]);

function collect() {
  const st = progress.state;
  const ids = Object.keys(st.chapters).filter((id) => chapterById.get(id)?.kind === 'lesson');
  const started = ids.filter((id) => progress.status(id) === 'started');
  const mastered = ids.filter((id) => progress.status(id) === 'mastered');
  const weak = ids.filter((id) => progress.isWeak(id));
  let answered = 0, correct = 0;
  ids.forEach((id) => { const s = progress.quizScore(id); answered += s.answered; correct += s.correct; });
  const problems = ids.flatMap((id) => Object.values(st.chapters[id].problems));
  return { st, ids, started, mastered, weak, answered, correct, problems, streak: progress.streak() };
}

function build() {
  const d = collect();
  const hasAny = d.ids.length > 0 || d.st.last;
  return [
    el('header', { class: 'page-head' },
      el('span', { class: 'label kicker' }, 'Dashboard'),
      el('h1', { class: 'page-title' }, 'Your progress'),
      el('p', { class: 'dek' }, hasAny
        ? `${plural(d.mastered.length, 'chapter')} mastered of ${lessons.length}, ${d.started.length} in progress.${d.streak.current ? ` A ${d.streak.current}-day streak.` : ''}`
        : 'Nothing recorded yet. Progress appears here as you read, answer questions and solve problems.'),
      progress.persistent ? null : el('p', { class: 'warn-line', role: 'note' }, 'This browser is not saving data for this page, so progress lasts only until you close it. Export a backup below before you leave.')),
    continueCard(d),
    figures(d),
    courseMapSection(),
    topics(d),
    problemStats(d),
  ];
}

function continueCard(d) {
  const last = d.st.last && d.st.last !== 'dashboard' ? d.st.last : null;
  const firstOpen = lessons.find((c) => c.content && progress.status(c.id) !== 'mastered');
  const target = chapterById.has(last) && progress.status(last) !== 'mastered' ? last : firstOpen?.id ?? 'final-exam';
  const m = meta(target);
  const read = progress.readFraction(target);
  const place = getPosition(target);
  return el('a', { class: 'continue', href: `#${target}`, onclick: continueOnClick(target) },
    el('span', { class: 'label' }, place ? 'Where you left off' : d.ids.length ? 'Continue' : 'Start here'),
    el('span', { class: 'continue-title' }, `${m.num}. ${m.title}`),
    place ? el('span', { class: 'continue-place' }, 'Continue at ', el('em', {}, place.title)) : null,
    el('span', { class: 'continue-meta' }, read ? `${Math.round(read * 100)}% read · ${progress.quizScore(target).correct} of ${progress.quizScore(target).total} questions correct` : m.blurb),
    read ? meter(read, { label: 'Share of chapter read' }) : null,
    el('span', { class: 'continue-arrow', 'aria-hidden': 'true' }, icon('arrow')));
}

function figures(d) {
  const acc = d.answered ? Math.round((d.correct / d.answered) * 100) : null;
  const solved = d.problems.filter((p) => p.status === 'solved').length;
  const fig = (value, label, note) => el('div', { class: 'figure-stat' }, el('span', { class: 'fig-value mono' }, value), el('span', { class: 'fig-label' }, label), note ? el('span', { class: 'fig-note' }, note) : null);
  return el('section', { class: 'dash-section figures', 'aria-label': 'Summary figures' },
    fig(`${d.mastered.length}`, 'chapters mastered', `of ${lessons.length}`),
    fig(acc == null ? '–' : `${acc}%`, 'questions correct', d.answered ? `${d.correct} of ${d.answered} answered` : 'none answered yet'),
    fig(`${solved}`, 'problems solved', d.problems.length ? `${d.problems.length} tracked` : 'none tracked yet'),
    el('div', { class: 'figure-stat' },
      el('span', { class: 'fig-value mono' }, String(d.streak.current)),
      el('span', { class: 'fig-label' }, 'day streak'),
      el('span', { class: 'streak-days', role: 'img', 'aria-label': `Active on ${d.streak.recent.filter((x) => x.count).length} of the last 14 days` },
        d.streak.recent.map((x, i) => el('i', { class: x.count ? 'on' : '', title: `${x.day}: ${x.count ? plural(x.count, 'activity') : 'no activity'}`, 'data-today': i === 13 ? '' : null })))));
}

function courseMapSection() {
  const cell = (c) => {
    const s = c.content ? progress.status(c.id) : 'unwritten';
    const label = `${c.num}. ${c.title}: ${{ unwritten: 'not written yet', none: 'not started', started: 'in progress', mastered: 'mastered' }[s]}`;
    return el('a', { class: `map-cell is-${s}`, href: `#${c.id}`, title: label, 'aria-label': label });
  };
  const numbered = CHAPTERS.map((c, i) => ({ ...c, num: i + 1 }));
  return el('section', { class: 'dash-section' },
    sectionHead('Course map', 'Every chapter, by part'),
    el('div', { class: 'course-map' }, PARTS.map((p) => {
      const chs = numbered.filter((c) => c.part === p.id);
      const done = chs.filter((c) => progress.status(c.id) === 'mastered').length;
      return el('div', { class: 'map-row' },
        el('span', { class: 'map-part' }, el('span', { class: 'dl-roman' }, p.num), el('span', { class: 'map-part-title' }, p.title)),
        el('span', { class: 'map-cells' }, chs.map(cell)),
        el('span', { class: 'map-count mono' }, p.id === 'mastery' ? '' : `${done}/${chs.length}`));
    })),
    el('p', { class: 'map-key' },
      el('span', {}, el('i', { class: 'map-cell is-mastered' }), 'Mastered'),
      el('span', {}, el('i', { class: 'map-cell is-started' }), 'In progress'),
      el('span', {}, el('i', { class: 'map-cell is-none' }), 'Not started'),
      el('span', {}, el('i', { class: 'map-cell is-unwritten' }), 'Not written yet')));
}

function topics(d) {
  const item = (id, detail) => {
    const m = meta(id);
    return el('li', {}, statusIcon(progress.status(id), progress.readFraction(id)),
      el('a', { href: `#${id}` }, `${m.num}. ${m.title}`), el('span', { class: 'topic-detail' }, detail));
  };
  const score = (id) => { const s = progress.quizScore(id); return `${s.correct} of ${s.total} correct`; };
  const weakWhy = (id) => {
    const s = progress.quizScore(id);
    const review = Object.values(progress.record(id).problems).filter((p) => p.status === 'review').length;
    return [s.answered && s.correct / s.answered < 0.6 ? `${s.correct} of ${s.answered} answers correct` : null, review ? `${plural(review, 'problem')} marked for review` : null].filter(Boolean).join(' · ');
  };
  const col = (title, ids, render, emptyText) => el('div', { class: 'topic-col' },
    el('h3', {}, title, el('span', { class: 'topic-count mono' }, String(ids.length))),
    ids.length ? el('ul', { class: 'topic-list' }, ids.map(render)) : el('p', { class: 'muted-p' }, emptyText));
  return el('section', { class: 'dash-section' },
    sectionHead('Topics', 'Where you stand'),
    el('p', { class: 'section-note' }, `A chapter is mastered when every question in its mastery check is answered, at least ${Math.round(MASTERY_THRESHOLD * 100)}% correctly, and its mastery challenge is solved. Reading alone never counts.`),
    el('div', { class: 'topic-cols' },
      col('In progress', d.started, (id) => item(id, `${Math.round(progress.readFraction(id) * 100)}% read · ${score(id)}`), 'No chapter in progress.'),
      col('Mastered', d.mastered, (id) => item(id, score(id)), 'None yet. Finish a mastery check to see a chapter here.'),
      col('Needs review', d.weak, (id) => item(id, weakWhy(id)), 'Nothing flagged. Chapters appear here when answers fall under 60% correct or you mark a problem for review.')),
    el('p', { class: 'page-aside' }, el('a', { href: '#readiness-report' }, 'Full weakness analysis', icon('arrow'))));
}

function problemStats(d) {
  const by = (level, status) => d.problems.filter((p) => p.level === level && p.status === status).length;
  const total = (status) => d.problems.filter((p) => p.status === status).length;
  return el('section', { class: 'dash-section' },
    sectionHead('Practice', 'Problems by level'),
    d.problems.length ? null : el('p', { class: 'section-note' }, 'Each chapter has problems at five levels. Set a problem\'s status as you work on it and it is counted here.'),
    el('div', { class: 'table-wrap' }, el('table', { class: 'stats-table' },
      el('thead', {}, el('tr', {}, el('th', { scope: 'col' }, 'Level'), el('th', { scope: 'col' }, 'Solved'), el('th', { scope: 'col' }, 'Attempted'), el('th', { scope: 'col' }, 'Review later'))),
      el('tbody', {}, LEVELS.map((l) => el('tr', {}, el('th', { scope: 'row' }, levelBadge(l)), ...['solved', 'attempted', 'review'].map((s) => el('td', { class: 'mono' }, String(by(l, s))))))),
      el('tfoot', {}, el('tr', {}, el('th', { scope: 'row' }, 'All levels'), ...['solved', 'attempted', 'review'].map((s) => el('td', { class: 'mono' }, String(total(s)))))))));
}

/** What the public site counts, and the switch to stop it. */
function privacy() {
  const text = () => (statsOn() ? 'Do not count my visits' : 'Count my visits again');
  const button = el('button', { class: 'btn', type: 'button', onclick: () => {
    if (!setStats(!statsOn())) return toast('This browser is not saving settings for this site.', { tone: 'bad' });
    button.textContent = text();
    toast(statsOn() ? 'Visits from this browser are counted.' : 'Visits from this browser are no longer counted.');
  } }, text());
  return el('section', { class: 'dash-section' },
    sectionHead('Privacy', 'What this site counts'),
    el('p', { class: 'section-note' }, 'To learn which chapters help, the site counts page visits, the site or shared link you came from, and whether someone ran code, used a figure, reached a summary or clicked the support button. The counting service, GoatCounter, also notes the browser, system, country and screen width. It sets no cookies and does not store your IP address. Your code, answers and progress are never sent to it.'),
    el('div', { class: 'backup-row' }, button));
}

/* ── Backup: export (download when the viewer allows it, copy always), import (file or paste), reset */
let downloads;   // resolved once: the downloads namespace, or null
const downloadsReady = (async () => { try { downloads = (await window.claude?.use?.('downloads')) ?? null; } catch { downloads = null; } return downloads; })();

function backup() {
  const status = el('p', { class: 'backup-status', 'aria-live': 'polite' });
  const say = (msg, tone = '') => { status.textContent = msg; status.className = `backup-status ${tone}`; };
  const fileName = () => `dsa-progress-${new Date().toISOString().slice(0, 10)}.json`;

  const dl = el('button', { class: 'btn btn-primary', type: 'button', hidden: !downloads }, icon('download'), 'Download backup');
  downloadsReady.then((d) => { dl.hidden = !d; });
  dl.addEventListener('click', async () => {
    try { await downloads.save({ filename: fileName(), data: progress.export() }); say('Backup saved.', 'good'); }
    catch (e) {
      const code = e?.code;
      if (code === 'declined') say('Download cancelled. Your progress is unchanged.');
      else if (code === 'rate_limited') say('A save prompt is already open. Finish it, then try again.');
      else { dl.hidden = true; say('Downloads are not available here. Use Copy backup instead and save the text in a file.'); }
    }
  });
  const copy = copyButton(() => progress.export(), 'Copy backup');
  copy.classList.remove('btn-quiet', 'btn-sm');

  const paste = el('textarea', { id: 'import-box', class: 'answer-box mono', rows: 4, placeholder: 'Paste a backup here, or choose a file' });
  const file = el('input', { id: 'import-file', type: 'file', accept: '.json,application/json', class: 'sr-only' });
  const choice = el('div', { class: 'backup-row' });
  const offer = (conflicts) => choice.replaceChildren(confirmButton({
    label: 'Use the code from the backup', confirmLabel: 'Replace my code',
    message: `Replace your code for ${plural(conflicts.length, 'exercise')} with the backup's? The code here will be lost.`,
    onConfirm: () => {
      const failed = replaceCode(conflicts);
      choice.replaceChildren();
      say(failed ? 'Some code could not be saved: browser storage is full or blocked.' : 'The code from the backup is now in your editors.', failed ? 'bad' : 'good');
    },
  }));
  const doImport = (text) => {
    choice.replaceChildren();
    const r = progress.import(text);
    if (r.conflicts?.length) offer(r.conflicts);
    say(r.message, r.ok ? 'good' : 'bad');
    if (r.ok) { paste.value = ''; toast(r.message, { tone: 'good' }); }
  };
  file.addEventListener('change', () => {
    const f = file.files?.[0];
    if (!f) return;
    f.text().then(doImport, () => say('That file could not be read.', 'bad'));
    file.value = '';
  });

  return el('section', { class: 'dash-section backup copy-host' },
    sectionHead('Backup', 'Keep your progress'),
    el('p', { class: 'section-note sync-note', 'aria-live': 'polite' }, syncText()),
    el('p', { class: 'section-note' }, 'A backup holds your progress and the code you wrote in the editors. Importing merges it with what is here: the more recent answer and status win, and your code is never replaced without asking.'),
    el('div', { class: 'backup-row' }, dl, copy),
    el('div', { class: 'backup-import' },
      el('label', { for: 'import-box', class: 'label' }, 'Import'),
      paste,
      el('div', { class: 'backup-row' },
        el('button', { class: 'btn', type: 'button', onclick: () => paste.value.trim() ? doImport(paste.value) : (say('Paste a backup first.'), paste.focus()) }, 'Import pasted backup'),
        el('label', { class: 'btn btn-quiet', for: 'import-file' }, icon('upload'), 'Choose file…'), file),
      status, choice),
    el('div', { class: 'backup-reset' },
      confirmButton({ label: 'Reset all progress', confirmLabel: 'Erase progress', message: 'Erase all progress, here and on your synced devices? Code you wrote in the editors is kept. Export a backup first if you may want your progress back.', onConfirm: () => { clearPositions(); progress.reset(); toast('All progress erased.'); } })));
}
