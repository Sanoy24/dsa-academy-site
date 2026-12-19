// Binary search visualizer.
// steps() is pure algorithm logic (a step generator); render() only draws a step.
// Stage 4 builds the shared player around this same split.
import { el } from '../core/dom.js';

export const CODE = `def binary_search(a, target):
    lo, hi = 0, len(a) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if a[mid] == target:
            return mid
        if a[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1`;

const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

/**
 * @param {number[]} a sorted array
 * @param {number} target
 * @yields {{ line: number, lo: number, hi: number, mid: number|null, comps: number, found?: number, missing?: boolean, msg: string }}
 */
export function* steps(a, target) {
  let lo = 0, hi = a.length - 1, comps = 0;
  yield { line: 2, lo, hi, mid: null, comps, msg: `Start with the whole array: lo = 0, hi = ${hi}. ${target} could be anywhere.` };
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    yield { line: 4, lo, hi, mid, comps, msg: `mid = (${lo} + ${hi}) // 2 = ${mid}. Look at a[${mid}], which is ${a[mid]}.` };
    comps++;
    if (a[mid] === target) {
      yield { line: 6, lo, hi, mid, comps, found: mid, msg: `a[${mid}] is ${target}. Found it with ${plural(comps, 'comparison')}.` };
      return;
    }
    if (a[mid] < target) {
      const gone = mid - lo + 1; lo = mid + 1;
      yield { line: 8, lo, hi, mid, comps, msg: `${a[mid]} < ${target}, so ${target} can only be to the right. Move lo to ${lo}: ${plural(gone, 'item')} ruled out at once.` };
    } else {
      const gone = hi - mid + 1; hi = mid - 1;
      yield { line: 10, lo, hi, mid, comps, msg: `${a[mid]} > ${target}, so ${target} can only be to the left. Move hi to ${hi}: ${plural(gone, 'item')} ruled out at once.` };
    }
  }
  yield { line: 11, lo, hi, mid: null, comps, missing: true, msg: `lo (${lo}) has passed hi (${hi}), so nothing is left to search: ${target} is not in the array. ${plural(comps, 'comparison')}.` };
}

/** Array cells plus a pointer row. Returns { node, render(step) }. */
export function createArrayView(a) {
  const cells = a.map((v, i) => el('div', { class: 'cell', role: 'listitem', 'aria-label': `index ${i}, value ${v}` }, el('span', { class: 'v' }, String(v)), el('span', { class: 'i' }, String(i))));
  const ptrs = a.map(() => el('div', { class: 'ptr' }));
  const node = el('div', { class: 'bs-array', style: `--n:${a.length}` },
    el('div', { class: 'cells', role: 'list' }, cells),
    el('div', { class: 'ptrs', 'aria-hidden': 'true' }, ptrs));
  return {
    node,
    render(s) {
      cells.forEach((c, i) => {
        c.classList.toggle('out', i < s.lo || i > s.hi || s.missing === true);
        c.classList.toggle('mid', i === s.mid && s.found == null);
        c.classList.toggle('hit', i === s.found);
      });
      ptrs.forEach((p, i) => {
        const names = [];
        if (!s.missing && i === s.lo) names.push('lo');
        if (i === s.mid) names.push('mid');
        if (!s.missing && i === s.hi) names.push('hi');
        p.textContent = names.join(' ');
        p.classList.toggle('show', names.length > 0);
        p.classList.toggle('is-mid', names.includes('mid'));
      });
    },
  };
}

/** A sorted array of n distinct values in [2, 99], and a target that is present ~80% of the time. */
export function randomCase(n = 16) {
  const set = new Set();
  while (set.size < n) set.add(2 + Math.floor(Math.random() * 98));
  const a = [...set].sort((x, y) => x - y);
  let target = a[Math.floor(Math.random() * n)];
  if (Math.random() < 0.2) { do target = 2 + Math.floor(Math.random() * 98); while (set.has(target)); }
  return { a, target };
}
