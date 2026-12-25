// Chapter content schema for DSA Mastery Academy.
// Plain JS + JSDoc: no build step. Every chapter file in src/content/chapters/<id>.js
// does `export default { ...Chapter }` and must pass validateChapter().
// Bump SCHEMA_VERSION on any breaking change and record it in STATE.md.

export const SCHEMA_VERSION = 1;

/* ───────────────────────── Shared primitives ───────────────────────── */

/**
 * Inline text. A tiny, safe markup subset rendered by src/render/inline.js
 * (escaped first, then converted — never raw HTML):
 *   `code`  **bold**  *emphasis*  [link text](#chapter-id)  [link](https://…)
 *   $…$ for a short inline formula shown in the math face (no TeX engine).
 * @typedef {string} Inline
 */

/** @typedef {'essential' | 'advanced'} Label  — renders as [Essential] / [Advanced/Optional] */

/**
 * A content block. `t` is the discriminant.
 * Python `code` blocks get "Run or change this code" unless `run` is false (fragments, check
 * questions); `call` pre-fills the "Try your own call" box.
 * @typedef {(
 *   { t: 'p', text: Inline } |
 *   { t: 'h', text: Inline, label?: Label } |
 *   { t: 'list', items: Inline[], ordered?: boolean } |
 *   { t: 'code', code: string, lang?: 'python'|'typescript'|'go'|'text', caption?: Inline, highlight?: number[], run?: false, call?: string } |
 *   { t: 'table', head: Inline[], rows: Inline[][], caption?: Inline } |
 *   { t: 'formula', text: string, caption?: Inline } |
 *   { t: 'callout', tone: 'note'|'tip'|'warning'|'proof'|'interview'|'counterexample', title?: Inline, blocks: Block[] } |
 *   { t: 'figure', diagram: DiagramSpec, caption?: Inline } |
 *   { t: 'viz', id: string, state?: object, caption?: Inline, wide?: boolean } |
 *   { t: 'note', text: Inline } |              // margin note beside the paragraph before it (or after, if none)
 *   { t: 'predict', prompt: Inline, accept: string[], explain: Inline, numeric?: boolean, placeholder?: string }  // reader answers before seeing
 * )} Block
 */

/**
 * Static diagram drawn by src/render/diagrams.js (SVG, theme tokens).
 * @typedef {(
 *   { kind: 'array', values: (string|number)[], pointers?: Record<string, number>, highlight?: number[] } |
 *   { kind: 'linked-list', values: (string|number)[], doubly?: boolean, pointers?: Record<string, number> } |
 *   { kind: 'tree', nodes: { id: string, label: string, children?: (string|null)[] }[], root: string, highlight?: string[], red?: string[] } |   // red: red-black colouring (listed ids red, all others black)
 *   { kind: 'graph', nodes: string[], edges: [string, string, (string|number)?][], directed?: boolean, highlight?: string[] } |
 *   { kind: 'grid', cells: (string|number)[][], highlight?: [number, number][] } |
 *   { kind: 'stack' | 'queue', values: (string|number)[] }
 * )} DiagramSpec
 */

/**
 * @typedef {Object} CodeListing
 * @property {string} id                 unique within the chapter
 * @property {Inline} title
 * @property {'python'|'typescript'|'go'|'text'} [lang]   default 'python'; 'text' for outlines that are not code
 * @property {string} code               complete, runnable as written
 * @property {{ lines: [number, number], text: Inline }[]} [walkthrough]  line-by-line explanation (1-based, inclusive)
 * @property {{ input: string, expected: string }[]} [tests]  for the playground
 */

/**
 * @typedef {Object} ComplexityRow
 * @property {Inline} operation
 * @property {Inline} [best]
 * @property {Inline} [average]
 * @property {Inline} [worst]
 * @property {Inline} [space]
 * @property {Inline} why                justification is mandatory
 */

/* ───────────────────────── Problems ───────────────────────── */

/** @typedef {'beginner'|'easy'|'medium'|'hard'|'interview'} Level */

/**
 * @typedef {Object} Approach
 * @property {Inline} idea
 * @property {string} code
 * @property {Inline} time
 * @property {Inline} space
 */

/**
 * @typedef {Object} Problem
 * @property {string} id                 globally unique: '<chapter-id>/<slug>'
 * @property {Inline} title
 * @property {Level} level
 * @property {string[]} patterns         pattern ids from curriculum.js PATTERNS
 * @property {Block[]} statement
 * @property {{ input: string, output: string, explanation?: Inline }[]} examples
 * @property {Inline[]} constraints
 * @property {Inline[]} hints            progressive: revealed one at a time
 * @property {Approach} bruteForce
 * @property {Approach} optimized
 * @property {Block[]} whyItWorks        correctness argument
 * @property {{ input: string, expected: string }[]} [tests]
 */

/* ───────────────────────── Assessment ───────────────────────── */

/**
 * Every wrong option carries its own explanation (why it is tempting, why it fails).
 * @typedef {(
 *   { type: 'mcq', id: string, prompt: Block[], options: { text: Inline, correct: boolean, why: Inline }[] } |
 *   { type: 'truefalse', id: string, prompt: Block[], answer: boolean, why: Inline } |
 *   { type: 'short', id: string, prompt: Block[], accept: string[], why: Inline } |
 *   { type: 'trace', id: string, prompt: Block[], code: string, answer: string, why: Inline } |
 *   { type: 'complexity', id: string, prompt: Block[], code?: string, options: { text: Inline, correct: boolean, why: Inline }[] }
 * )} QuizItem
 */

/**
 * @typedef {Object} Assessment
 * @property {QuizItem[]} knowledgeChecks   short checks placed after reading
 * @property {QuizItem[]} mcqs
 * @property {{ id: string, question: Inline, modelAnswer: Block[], rubric: Inline[] }[]} conceptual
 * @property {{ id: string, prompt: Block[], starterCode: string, solution: string, tests: { input: string, expected: string }[] }[]} codingExercises
 * @property {Problem} masteryChallenge
 */

/** @typedef {{ id: string, front: Inline, back: Inline, tags?: string[] }} Flashcard */

/* ───────────────────────── Chapter (sections A–M) ───────────────────────── */

/**
 * @typedef {Object} Chapter
 * @property {number} schemaVersion
 * @property {string} id                                   must match curriculum.js
 * @property {Inline[]} objectives                         A
 * @property {Record<string, Inline>} [prerequisiteNotes]  B — ids come from curriculum.js; notes say what is needed from each
 * @property {Block[]} intro                               C — analogy / real-world hook
 * @property {{ id: string, title: Inline, label: Label, blocks: Block[] }[]} deep  D — what, why, internals, implementation, strengths/weaknesses, when (not) to use, alternatives, real uses
 * @property {{ viz?: string, state?: object, diagram?: DiagramSpec, caption: Inline }[]} visuals  E
 * @property {CodeListing[]} code                          F
 * @property {{ rows: ComplexityRow[], notes?: Block[] }} complexity  G
 * @property {{ title: Inline, level: Level, problem: Block[], steps: { text: Inline, state?: DiagramSpec }[], takeaway: Inline }[]} workedExamples  H — at least 2, simple → hard
 * @property {{ kind: 'mistake'|'misconception'|'edge-case'|'interview-pitfall', title: Inline, blocks: Block[] }[]} pitfalls  I
 * @property {{ pattern: string, note: Inline }[]} patterns  J — ids from curriculum.js PATTERNS
 * @property {Problem[]} problems                          K — covers all five levels
 * @property {Assessment} assessment                       L
 * @property {{ keyIdeas: Inline[], complexity?: ComplexityRow[], templates?: CodeListing[] }} summary  M
 * @property {Flashcard[]} flashcards
 */

/* ───────────────────────── Validator ───────────────────────── */

const LEVELS = ['beginner', 'easy', 'medium', 'hard', 'interview'];
const BLOCK_TYPES = ['p', 'h', 'list', 'code', 'table', 'formula', 'callout', 'figure', 'viz', 'note', 'predict'];
const QUIZ_TYPES = ['mcq', 'truefalse', 'short', 'trace', 'complexity'];

/**
 * Structural check. Returns a list of problems (empty = valid). Runs in the
 * browser (dev banner) and in tools/check.mjs (Node), so it uses no DOM.
 * @param {Chapter} ch
 * @param {{ chapterIds: Set<string>, patternIds: Set<string>, prereqs?: string[] }} ctx
 * @returns {string[]}
 */
export function validateChapter(ch, ctx) {
  const errs = [];
  const need = (cond, msg) => { if (!cond) errs.push(msg); };
  const arr = (v) => Array.isArray(v);

  need(ch && typeof ch === 'object', 'chapter is not an object');
  if (!ch || typeof ch !== 'object') return errs;
  need(ch.schemaVersion === SCHEMA_VERSION, `schemaVersion ${ch.schemaVersion} ≠ ${SCHEMA_VERSION}`);
  need(ctx.chapterIds.has(ch.id), `unknown chapter id "${ch.id}"`);

  const blocks = (bs, where) => {
    if (!arr(bs)) return errs.push(`${where}: expected Block[]`);
    bs.forEach((b, i) => {
      if (!BLOCK_TYPES.includes(b?.t)) return errs.push(`${where}[${i}]: unknown block type "${b?.t}"`);
      if (b.t === 'callout') blocks(b.blocks, `${where}[${i}].blocks`);
      if (b.t === 'table') b.rows.forEach((r, j) => need(r.length === b.head.length, `${where}[${i}] row ${j} has ${r.length} cells, head has ${b.head.length}`));
    });
  };

  // A–C
  need(arr(ch.objectives) && ch.objectives.length > 0, 'A objectives: empty');
  if (ch.prerequisiteNotes) for (const id of Object.keys(ch.prerequisiteNotes))
    need((ctx.prereqs ?? []).includes(id), `B prerequisiteNotes: "${id}" is not a prerequisite in curriculum.js`);
  blocks(ch.intro, 'C intro');
  // D
  need(arr(ch.deep) && ch.deep.length > 0, 'D deep: empty');
  (ch.deep ?? []).forEach((s, i) => { need(['essential', 'advanced'].includes(s.label), `D deep[${i}]: missing label`); blocks(s.blocks, `D deep[${i}]`); });
  // E–G
  need(arr(ch.visuals), 'E visuals: missing');
  need(arr(ch.code) && ch.code.length > 0, 'F code: empty');
  need(ch.complexity && arr(ch.complexity.rows) && ch.complexity.rows.length > 0, 'G complexity: no rows');
  (ch.complexity?.rows ?? []).forEach((r, i) => need(r.why, `G complexity row ${i}: missing "why"`));
  // H–J
  need(arr(ch.workedExamples) && ch.workedExamples.length >= 2, 'H workedExamples: need at least 2');
  need(arr(ch.pitfalls) && ch.pitfalls.length > 0, 'I pitfalls: empty');
  need(arr(ch.patterns), 'J patterns: missing');
  (ch.patterns ?? []).forEach((p) => need(ctx.patternIds.has(p.pattern), `J unknown pattern "${p.pattern}"`));
  // K
  need(arr(ch.problems), 'K problems: missing');
  const levels = new Set((ch.problems ?? []).map((p) => p.level));
  LEVELS.forEach((l) => need(levels.has(l), `K problems: no "${l}" problem`));
  const problem = (p, where) => {
    need(p.id?.startsWith(ch.id + '/'), `${where}: id must start with "${ch.id}/"`);
    need(LEVELS.includes(p.level), `${where}: bad level`);
    ['statement', 'examples', 'constraints', 'hints', 'whyItWorks'].forEach((k) => need(arr(p[k]) && p[k].length > 0, `${where}: ${k} empty`));
    ['bruteForce', 'optimized'].forEach((k) => need(p[k]?.code && p[k]?.time && p[k]?.space, `${where}: ${k} incomplete`));
    (p.patterns ?? []).forEach((id) => need(ctx.patternIds.has(id), `${where}: unknown pattern "${id}"`));
  };
  (ch.problems ?? []).forEach((p, i) => problem(p, `K problems[${i}]`));
  // L
  const a = ch.assessment ?? {};
  ['knowledgeChecks', 'mcqs', 'conceptual', 'codingExercises'].forEach((k) => need(arr(a[k]) && a[k].length > 0, `L assessment.${k}: empty`));
  [...(a.knowledgeChecks ?? []), ...(a.mcqs ?? [])].forEach((q, i) => {
    need(QUIZ_TYPES.includes(q.type), `L quiz item ${q.id ?? i}: bad type`);
    if (q.options) {
      need(q.options.filter((o) => o.correct).length === 1, `L ${q.id}: needs exactly one correct option`);
      q.options.forEach((o, j) => need(o.why, `L ${q.id} option ${j}: missing "why"`));
    }
  });
  if (a.masteryChallenge) problem(a.masteryChallenge, 'L masteryChallenge'); else errs.push('L masteryChallenge: missing');
  // M + flashcards
  need(arr(ch.summary?.keyIdeas) && ch.summary.keyIdeas.length > 0, 'M summary.keyIdeas: empty');
  need(arr(ch.flashcards) && ch.flashcards.length > 0, 'flashcards: empty');

  // ids unique within chapter
  const ids = [...(ch.code ?? []), ...(ch.problems ?? []), ...(a.knowledgeChecks ?? []), ...(a.mcqs ?? []), ...(a.conceptual ?? []), ...(a.codingExercises ?? []), ...(ch.flashcards ?? [])].map((x) => x.id);
  const dup = ids.filter((id, i) => ids.indexOf(id) !== i);
  need(dup.length === 0, `duplicate ids: ${[...new Set(dup)].join(', ')}`);
  return errs;
}
