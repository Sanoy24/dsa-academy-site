// "Find the card": the reader discovers binary search by playing it.
// Sorted face-down cards; each flip costs a look; the sorted order lets one flip rule out a whole side.
import { el, icon } from '../core/dom.js';

const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

function deal(n) {
  const set = new Set();
  while (set.size < n) set.add(1 + Math.floor(Math.random() * 99));
  const values = [...set].sort((a, b) => a - b);
  return { values, target: values[Math.floor(Math.random() * n)] };
}

export function mount({ n = 15 } = {}) {
  const best = Math.floor(Math.log2(n)) + 1;
  const targetEl = el('b', { class: 'fg-target mono' });
  const looksEl = el('b', { class: 'mono' });
  const cardsRow = el('div', { class: 'fg-cards', role: 'group', 'aria-label': 'Sorted face-down cards' });
  const range = el('div', { class: 'fg-range', 'aria-hidden': 'true' }, el('span', {}, 'still possible'));
  const message = el('p', { class: 'fg-msg', 'aria-live': 'polite' });
  const again = el('button', { class: 'btn btn-quiet', type: 'button' }, icon('shuffle'), 'New cards');

  let s;
  function reset() {
    const { values, target } = deal(n);
    s = { values, target, lo: 0, hi: n - 1, looks: 0, done: false, flipped: new Set() };
    targetEl.textContent = String(target);
    cardsRow.replaceChildren(...values.map((_, i) => el('button', { class: 'fg-card', type: 'button', onclick: () => flip(i) }, el('span', { class: 'face' }, '?'), el('span', { class: 'idx mono' }, String(i)))));
    message.replaceChildren('Tap any card to turn it over. Every card costs one look, so spend them wisely.');
    render();
  }

  function flip(i) {
    if (s.done || i < s.lo || i > s.hi || s.flipped.has(i)) return;
    const v = s.values[i];
    const mids = [Math.floor((s.lo + s.hi) / 2), Math.ceil((s.lo + s.hi) / 2)];
    const wasMiddle = mids.includes(i);
    s.flipped.add(i);
    s.looks++;
    if (v === s.target) {
      s.done = true;
      const verdict = s.looks <= best
        ? `That is as good as it gets: with ${n} cards, always turning the middle card never needs more than ${best} looks.`
        : `Always turning the middle card never needs more than ${best} looks for ${n} cards. Try again and aim for the middle every time.`;
      message.replaceChildren(el('strong', {}, `Found ${s.target} in ${plural(s.looks, 'look')}. `), verdict);
    } else {
      const smaller = v < s.target;
      const gone = smaller ? i - s.lo + 1 : s.hi - i + 1;
      if (smaller) s.lo = i + 1; else s.hi = i - 1;
      const side = smaller ? 'left' : 'right';
      const why = `${v} is ${smaller ? 'smaller' : 'bigger'} than ${s.target}, and the cards are sorted, so every card to its ${side} is ${smaller ? 'smaller' : 'bigger'} too: `;
      const tail = wasMiddle
        ? `${plural(gone, 'card')} ruled out with one look.`
        : `${plural(gone, 'card')} ruled out. Turning the middle of what is left would rule out more, whichever way it went.`;
      message.replaceChildren(why, el('strong', {}, tail));
    }
    render();
  }

  function render() {
    looksEl.textContent = String(s.looks);
    [...cardsRow.children].forEach((c, i) => {
      const flipped = s.flipped.has(i);
      const out = i < s.lo || i > s.hi || (s.done && s.values[i] !== s.target);
      c.classList.toggle('flipped', flipped);
      c.classList.toggle('out', out && !flipped);
      c.classList.toggle('hit', s.done && s.values[i] === s.target);
      c.disabled = s.done || out || flipped;
      c.firstChild.textContent = flipped ? String(s.values[i]) : out ? '' : '?';
      c.setAttribute('aria-label', flipped ? `Card ${i}: ${s.values[i]}` : out ? `Card ${i}: ruled out` : `Card ${i}: face down`);
    });
    const live = !s.done && s.lo <= s.hi;
    range.hidden = !live;
    if (live) range.style.gridColumn = `${s.lo + 1} / ${s.hi + 2}`;
  }

  again.addEventListener('click', reset);
  const node = el('div', { class: 'fg', style: `--n:${n}` },
    el('div', { class: 'fg-head' },
      el('span', {}, 'Find ', targetEl),
      el('span', { class: 'fg-looks' }, 'Looks ', looksEl),
      again),
    el('div', { class: 'fg-board' }, cardsRow, el('div', { class: 'fg-range-row' }, range)),
    message);
  reset();
  return node;
}
