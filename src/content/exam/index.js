// The final exam. A paper is loaded only when it is started or reviewed (views never import a
// form directly), so nobody downloads the answers by opening the page.
export const FORMS = ['a', 'b'];
export const PAPERS = {
  written: { id: 'written', title: 'Written paper', minutes: 70 },
  coding: { id: 'coding', title: 'Coding paper', minutes: 75 },
};
export const loadForm = async (form) => (form === 'b' ? await import('./form-b.js') : await import('./form-a.js')).default;
