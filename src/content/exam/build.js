// Small builders that keep the exam forms readable. Every item is an ordinary QuizItem (schema.js)
// plus `chapter`: the lesson it tests, which gives its part and its Essential/Advanced label.
// The correct option is written first; options are shuffled when shown.
const base = (type, id, chapter, prompt) => ({ type, id, chapter, prompt: [{ t: 'p', text: prompt }] });
const options = (list) => list.map(([text, why], i) => ({ text, why, correct: i === 0 }));

export const mcq = (id, chapter, prompt, list, code) => ({ ...base('mcq', id, chapter, prompt), options: options(list), ...(code ? { code } : {}) });
export const cost = (id, chapter, prompt, list, code) => ({ ...mcq(id, chapter, prompt, list, code), type: 'complexity' });
export const short = (id, chapter, prompt, accept, why) => ({ ...base('short', id, chapter, prompt), accept, why });
export const trace = (id, chapter, code, answer, why) => ({ ...base('trace', id, chapter, 'What does this program print?'), code, answer, why });
