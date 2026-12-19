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
 * @param {import('../content/schema.js').QuizItem} item
 * @param {{ chapterId: string, number: number, onAnswer?: () => void }} opts
 */
export function renderQuizItem(item, { chapterId, number, onAnswer }) {
  const saved = progress.answerFor(chapterId, item.id);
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
    const rows = options.map((o, i) => {
      const input = el('input', { type: 'radio', name, value: String(i), class: 'sr-only', id: `${name}-${i}` });
      const why = el('div', { class: 'opt-why', hidden: true }, ...inline(o.why));
      const row = el('label', { class: 'quiz-option', for: `${name}-${i}` }, input,
        el('span', { class: 'opt-key mono', 'aria-hidden': 'true' }, item.type === 'truefalse' ? (i ? 'F' : 'T') : String.fromCharCode(65 + i)),
        el('span', { class: 'opt-body' }, el('span', { class: 'opt-text' }, ...inline(o.text)), why));
      return { row, input, why, o };
    });
    const check = el('button', { class: 'btn btn-primary', type: 'submit', disabled: true }, 'Check');
    const form = el('form', { class: 'quiz-form' }, el('div', { class: 'quiz-options', role: 'radiogroup', 'aria-label': 'Answer options' }, rows.map((r) => r.row)), el('div', { class: 'quiz-actions' }, check), feedback);
    form.addEventListener('change', () => { check.disabled = false; });
    const reveal = (chosen) => {
      const ok = !!options[chosen]?.correct;
      rows.forEach((r, i) => {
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
        el('p', { class: 'verdict' }, ok ? 'Correct.' : 'Not quite. The correct answer is marked.'),
        others.length ? disclosure({ summary: 'Why the other options are wrong', body: others.map((r) => el('p', {}, el('strong', {}, ...inline(r.o.text)), el('br'), ...inline(r.o.why))) }) : null);
      setResult(ok);
      return ok;
    };
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const chosen = rows.findIndex((r) => r.input.checked);
      if (chosen < 0) return;
      record(reveal(chosen), chosen);
    });
    wrap.append(form);
    if (saved && Number.isInteger(saved.choice)) reveal(saved.choice);
    return wrap;
  }

  // short + trace: typed answers
  const accept = item.type === 'trace' ? [item.answer] : item.accept;
  const id = `in-${item.id}`;
  const input = el('input', { id, class: 'predict-input mono', autocomplete: 'off', spellcheck: 'false', placeholder: item.type === 'trace' ? 'What does it print?' : 'Your answer' });
  const check = el('button', { class: 'btn btn-primary', type: 'submit' }, 'Check');
  const reveal = (value) => {
    const ok = accept.some((a) => norm(a) === norm(value));
    input.value = value;
    input.disabled = true;
    check.remove();
    feedback.replaceChildren(
      el('p', { class: 'verdict' }, ok ? 'Correct.' : 'Not quite.', ok ? null : el('span', {}, ' Expected: ', el('code', {}, accept[0]))),
      el('p', {}, ...inline(item.why)));
    setResult(ok);
    return ok;
  };
  const form = el('form', { class: 'quiz-form' },
    el('label', { for: id, class: 'sr-only' }, 'Your answer'),
    el('div', { class: 'predict-row' }, input, check), feedback);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!input.value.trim()) { input.focus(); return; }
    const v = input.value;
    record(reveal(v), v);
  });
  wrap.append(form);
  if (saved && typeof saved.choice === 'string') reveal(saved.choice);
  return wrap;
}
