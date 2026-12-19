// Scanning vs halving at scale. Bars use a linear scale on purpose: the halving bar
// becoming a sliver *is* the lesson.
import { el } from '../core/dom.js';

const fmt = new Intl.NumberFormat('en');
const halvingLooks = (n) => Math.floor(Math.log2(n)) + 1;

export function mount({ exp = 6 } = {}) {
  const nEl = el('output', { class: 'hs-n mono', for: 'hs-slider' });
  const slider = el('input', { id: 'hs-slider', type: 'range', min: 1, max: 9, step: 0.01, value: exp, 'aria-label': 'Number of sorted items' });
  const row = (name) => {
    const count = el('b', { class: 'mono' });
    const fill = el('span', { class: 'hs-fill' });
    return { count, fill, node: el('div', { class: 'hs-row' }, el('div', { class: 'hs-row-head' }, el('span', {}, name), el('span', {}, count, ' looks')), el('div', { class: 'hs-bar' }, fill)) };
  };
  const scan = row('Checking one by one, worst case');
  const halve = row('Halving each time, worst case');
  halve.node.classList.add('is-halve');
  const ratio = el('p', { class: 'hs-ratio' });

  function update() {
    const n = Math.round(10 ** Number(slider.value));
    const h = halvingLooks(n);
    nEl.textContent = fmt.format(n);
    slider.setAttribute('aria-valuetext', `${fmt.format(n)} items`);
    scan.count.textContent = fmt.format(n);
    halve.count.textContent = String(h);
    scan.fill.style.width = '100%';
    halve.fill.style.width = `max(3px, ${(h / n) * 100}%)`;
    ratio.replaceChildren('Halving needs ', el('strong', {}, `${fmt.format(Math.round(n / h))}× fewer looks`), '. Double the items and it needs just one more.');
  }
  slider.addEventListener('input', update);
  update();
  return el('div', { class: 'hs' },
    el('label', { class: 'hs-label', for: 'hs-slider' }, el('span', { class: 'label' }, 'Sorted items'), nEl),
    slider, scan.node, halve.node, ratio);
}
