// Local integrity check (Node, no dependencies): `node tools/check.mjs`
// Verifies curriculum.js and every chapter file against schema.js. Cheaper than opening a browser.
import { readdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { CHAPTERS, PATTERNS, VISUALIZERS, VIEW_IDS, RESERVED_HASHES } from '../src/data/curriculum.js';
import { validateChapter } from '../src/content/schema.js';
import { readFile } from 'node:fs/promises';
import { buildIndex } from './build-index.mjs';

const errs = [];
const ids = CHAPTERS.map((c) => c.id);
const pos = new Map(ids.map((id, i) => [id, i]));
const chapterIds = new Set(ids);
const patternIds = new Set(PATTERNS.map((p) => p.id));

ids.forEach((id, i) => { if (ids.indexOf(id) !== i) errs.push(`duplicate chapter id ${id}`); });
for (const c of CHAPTERS) {
  if (!/^[a-z0-9-]+$/.test(c.id)) errs.push(`${c.id}: id must be [a-z0-9-]`);
  if ([...VIEW_IDS, ...RESERVED_HASHES].includes(c.id) || c.id.startsWith('comment-')) errs.push(`${c.id}: collides with a view or reserved hash`);
  for (const p of c.prereqs) {
    if (!chapterIds.has(p)) errs.push(`${c.id}: unknown prereq ${p}`);
    else if (pos.get(p) >= pos.get(c.id)) errs.push(`${c.id}: prereq ${p} comes later in the order`);
  }
  for (const v of c.viz ?? []) if (!VISUALIZERS.includes(v)) errs.push(`${c.id}: unknown visualizer ${v}`);
}
for (const p of PATTERNS) if (!chapterIds.has(p.chapter)) errs.push(`pattern ${p.id}: unknown chapter ${p.chapter}`);

const dir = new URL('../src/content/chapters/', import.meta.url);
let files = [];
try { files = (await readdir(dir)).filter((f) => f.endsWith('.js')); } catch {}
for (const f of files) {
  const ch = (await import(pathToFileURL(new URL(f, dir).pathname.replace(/^\/([A-Za-z]:)/, '$1')).href)).default;
  const meta = CHAPTERS.find((c) => c.id === ch?.id);
  if (f !== `${ch?.id}.js`) errs.push(`${f}: file name must equal chapter id`);
  if (meta && !meta.content) errs.push(`${f}: exists but curriculum content is null`);
  for (const e of validateChapter(ch, { chapterIds, patternIds, prereqs: meta?.prereqs })) errs.push(`${f}: ${e}`);
}
// Every practice problem with tests needs starting code for the editor.
const { default: starters } = await import('../src/playground/starters.js');
for (const f of files) {
  const ch = (await import(pathToFileURL(new URL(f, dir).pathname.replace(/^\/([A-Za-z]:)/, '$1')).href)).default;
  for (const p of [...ch.problems, ch.assessment.masteryChallenge]) {
    if (p.tests?.length && !starters[p.id]) errs.push(`${p.id}: no starter code (run python -I tools/build-starters.py)`);
  }
}
// Final exam: shape, balance and starters.
for (const form of ['a', 'b']) {
  const { questions, problems } = (await import(`../src/content/exam/form-${form}.js`)).default;
  const where = `exam form ${form}`;
  const lesson = (q) => CHAPTERS.find((c) => c.id === q.chapter && c.kind === 'lesson');
  if (new Set(questions.map((q) => q.id)).size !== questions.length) errs.push(`${where}: duplicate question ids`);
  for (const q of questions) {
    if (!lesson(q)) errs.push(`${where} ${q.id}: unknown lesson ${q.chapter}`);
    if (q.options ? q.options.filter((o) => o.correct).length !== 1 || q.options.some((o) => !o.why) : !q.why || !(q.answer ?? q.accept?.length)) errs.push(`${where} ${q.id}: incomplete answer`);
  }
  const core = questions.filter((q) => lesson(q)?.label === 'essential');
  if (questions.length !== 42 || core.length !== 36) errs.push(`${where}: expected 36 essential + 6 advanced questions, found ${core.length} of ${questions.length}`);
  for (const part of new Set(CHAPTERS.filter((c) => c.kind === 'lesson').map((c) => c.part))) if (questions.filter((q) => lesson(q)?.part === part).length !== 6) errs.push(`${where}: part ${part} does not have 6 questions`);
  for (const p of problems) if (!p.tests.length || !starters[p.id]) errs.push(`${p.id}: no tests or no starter code (run python -I tools/build-starters.py)`);
}
for (const c of CHAPTERS) if (c.kind === 'lesson' && c.content && !files.includes(`${c.id}.js`)) errs.push(`${c.id}: marked ${c.content} but has no file`);

const written = await readFile(new URL('../src/data/problem-index.js', import.meta.url), 'utf8').catch(() => '');
if (written.replace(/\r/g, '') !== await buildIndex()) errs.push('problem-index.js is out of date (run node tools/build-index.mjs)');

const lessons = CHAPTERS.filter((c) => c.kind === 'lesson');
console.log(`${lessons.length} lessons + ${CHAPTERS.length - lessons.length} assessments · ${PATTERNS.length} patterns · ${files.length} chapter files`);
if (errs.length) { console.error(errs.map((e) => '✗ ' + e).join('\n')); process.exit(1); }
console.log('✓ all checks pass');
