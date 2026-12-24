// Quiz items: mcq, truefalse, short, trace and complexity. The reader commits to an answer,
// then sees why each option is right or wrong. Answers are locked once checked and saved to
// progress, so a returning reader sees what they answered. (Retakes reset the whole set.)
import { el } from '../core/dom.js';
import { inline } from '../render/inline.js';
import { renderBlocks } from '../render/blocks.js';
import { codePanel, disclosure } from '../ui/kit.js';
import { progress } from '../core/progress.js';

const KIND = { mcq: 'Multiple choice', truefalse: 'True or false', short: 'Short answer', trace: 'Trace the code', complexity: 'Complexity' };
const norm = (s) => String(s).trim().toLowerCase().replace(/\s+/g, ' ').replace(/\s*([,()[\]=:])\s*/g, '$1').replace(/\.$/, '');

/**
 * Display order for n options: shuffled, but always the same for a given question. Chapter data
 * lists the correct option first, so the authored order must never be shown.
 * @param {number} n @param {string} key @returns {number[]} authored indices in display order
 */
export function optionOrder(n, key) {
  let h = 2166136261;                                   // FNV-1a hash of the key seeds the shuffle
  for (const ch of key) h = Math.imul(h ^ ch.codePointAt(0), 16777619);
  const order = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 15), 2246822519) + 0x9e3779b9 | 0;
    const j = ((h ^ (h >>> 13)) >>> 0) % (i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

const accepted = (item) => (item.type === 'trace' ? [item.answer] : item.accept);

/** Is this choice right? A choice is an authored option index, or the typed text. */
export function isCorrect(item, choice) {
  if (item.type === 'truefalse') return choice === (item.answer ? 0 : 1);
  if (item.options) return !!item.options[choice]?.correct;
  return typeof choice === 'string' && accepted(item).some((a) => norm(a) === norm(choice));
}

/**
 * By default an answer is checked at once and saved to progress. An exam passes `onChoose`
 * instead: nothing is checked, and every change is reported. To show a marked exam it passes
 * `review`: the choice made then, or null for a question left open.
 * @param {import('../content/schema.js').QuizItem} item
 * @param {{ chapterId: string, number: number, onAnswer?: () => void, onChoose?: (choice: number|string) => void,
 *   chosen?: number|string, review?: number|string|null }} opts
 */
export function renderQuizItem(item, { chapterId, number, onAnswer, onChoose, chosen: pending, review }) {
  const reviewing = review !== undefined;
  const saved = onChoose || reviewing ? null : progress.answerFor(chapterId, item.id);
  const wrap = el('div', { class: 'quiz-item', id: `q-${item.id}` });
  const head = el('div', { class: 'quiz-head' }, el('span', { class: 'quiz-num mono' }, String(number)), el('span', { class: 'label' }, KIND[item.type] ?? 'Question'));
  const feedback = el('div', { class: 'quiz-feedback', 'aria-live': 'polite' });
  wrap.append(head, el('div', { class: 'quiz-prompt' }, renderBlocks(item.prompt, 4)));
  if (item.code) wrap.append(codePanel(item.code, { title: item.type === 'trace' ? 'Trace this' : 'Code' }));

  const record = (ok, choice) => {
    progress.answer(chapterId, item.id, ok, choice);
    onAnswer?.();
  };
  const setResult = (ok) => { wrap.classList.add('is-answered', ok ? 'is-right' : 'is-wrong'); };

  if (item.type === 'mcq' || item.type === 'complexity' || item.type === 'truefalse') {
    const options = item.type === 'truefalse'
      ? [{ text: 'True', correct: item.answer === true, why: item.why }, { text: 'False', correct: item.answer === false, why: item.why }]
      : item.options;
    const name = `opt-${item.id}`;
    const order = item.type === 'truefalse' ? [0, 1] : optionOrder(options.length, `${chapterId}/${item.id}`);
    // i is the authored index (saved in progress); pos is where the option is shown.
    const rows = order.map((i, pos) => {
      const o = options[i];
      const input = el('input', { type: 'radio', name, value: String(i), class: 'sr-only', id: `${name}-${i}` });
      const why = el('div', { class: 'opt-why', hidden: true }, ...inline(o.why));
      const row = el('label', { class: 'quiz-option', for: `${name}-${i}` }, input,
        el('span', { class: 'opt-key mono', 'aria-hidden': 'true' }, item.type === 'truefalse' ? (i ? 'F' : 'T') : String.fromCharCode(65 + pos)),
        el('span', { class: 'opt-body' }, el('span', { class: 'opt-text' }, ...inline(o.text)), why));
      return { row, input, why, o, i };
    });
    const check = onChoose ? null : el('button', { class: 'btn btn-primary', type: 'submit', disabled: true }, 'Check');
    const form = el('form', { class: 'quiz-form' }, el('div', { class: 'quiz-options', role: 'radiogroup', 'aria-label': 'Answer options' }, rows.map((r) => r.row)), check && el('div', { class: 'quiz-actions' }, check), feedback);
    form.addEventListener('change', () => { if (onChoose) onChoose(rows.find((r) => r.input.checked).i); else check.disabled = false; });
    if (onChoose) for (const r of rows) r.input.checked = r.i === pending;
    const reveal = (chosen) => {
      const ok = !!options[chosen]?.correct;
      rows.forEach((r) => {
        const { i } = r;
        r.input.disabled = true;
        r.input.checked = i === chosen;
        if (r.o.correct) r.row.classList.add('is-correct');
        if (i === chosen && !ok) r.row.classList.add('is-chosen-wrong');
        // Show the explanation for the chosen and the correct option; true/false has one shared "why".
        const show = item.type === 'truefalse' ? r.o.correct : (i === chosen || r.o.correct);
        r.why.hidden = !show;
      });
      check.remove();
      const others = item.type === 'truefalse' ? [] : rows.filter((r) => r.why.hidden);
      feedback.replaceChildren(
        el('p', { class: 'verdict' }, ok ? 'Correct.' : `${chosen == null ? 'Not answered.' : 'Not quite.'} The correct answer is marked.`),
        others.length ? disclosure({ summary: 'Why the other options are wrong', body: others.map((r) => el('p', {}, el('strong', {}, ...inline(r.o.text)), el('br'), ...inline(r.o.why))) }) : null);
      setResult(ok);
      return ok;
    };
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (onChoose) return;
      const chosen = rows.find((r) => r.input.checked)?.i;
      if (chosen === undefined) return;
      record(reveal(chosen), chosen);
    });
    wrap.append(form);
    if (reviewing) reveal(review);
    else if (saved && Number.isInteger(saved.choice)) reveal(saved.choice);
    return wrap;
  }

  // short + trace: typed answers
  const accept = accepted(item);
  const id = `in-${item.id}`;
  const input = el('input', { id, class: 'predict-input mono', autocomplete: 'off', spellcheck: 'false', placeholder: item.type === 'trace' ? 'What does it print?' : 'Your answer' });
  const check = onChoose ? null : el('button', { class: 'btn btn-primary', type: 'submit' }, 'Check');
  const reveal = (value) => {
    const ok = isCorrect(item, value);
    input.value = value ?? '';
    input.disabled = true;
    check.remove();
    feedback.replaceChildren(
      el('p', { class: 'verdict' }, ok ? 'Correct.' : value ? 'Not quite.' : 'Not answered.', ok ? null : el('span', {}, ' Expected: ', el('code', {}, accept[0]))),
      el('p', {}, ...inline(item.why)));
    setResult(ok);
    return ok;
  };
  const form = el('form', { class: 'quiz-form' },
    el('label', { for: id, class: 'sr-only' }, 'Your answer'),
    el('div', { class: 'predict-row' }, input, check), feedback);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (onChoose) return;
    if (!input.value.trim()) { input.focus(); return; }
    const v = input.value;
    record(reveal(v), v);
  });
  wrap.append(form);
  if (onChoose) {
    input.value = pending ?? '';
    input.addEventListener('input', () => onChoose(input.value));
  }
  if (reviewing) reveal(review);
  else if (saved && typeof saved.choice === 'string') reveal(saved.choice);
  return wrap;
}
