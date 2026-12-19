// Big-O / Big-Ω witness explorer: f(n) = 3n² + 10n + 5 against c·g(n).
// The reader picks the bound (O or Ω), g, c and n₀. Every integer n from n₀ up to LIMIT
// is checked and the first counterexample is reported. A finite check is evidence, not
// proof; Chapter 7 gives the proofs the plot suggests.
import { el, svg } from '../core/dom.js';

const f = (n) => 3 * n * n + 10 * n + 5;
const G = {
  n: { label: 'n', fn: (n) => n },
  n2: { label: 'n²', fn: (n) => n * n },
  n3: { label: 'n³', fn: (n) => n * n * n },
};
const N = 40, LIMIT = 100000, W = 600, H = 300;
const PAD = { l: 46, r: 14, t: 14, b: 30 };
const Y_MAX = f(N) * 1.15;
const fmt = new Intl.NumberFormat('en');
const num = (x) => fmt.format(Math.round(x * 100) / 100);
let uid = 0;

const xOf = (n) => PAD.l + (n / N) * (W - PAD.l - PAD.r);
const yOf = (v) => H - PAD.b - (Math.min(v, Y_MAX) / Y_MAX) * (H - PAD.t - PAD.b);

/** Polyline points for fn on [0, N], stopping where the curve leaves the top of the plot. */
function curve(fn) {
  const pts = [];
  for (let n = 0; n <= N; n += 0.25) {
    const v = fn(n);
    pts.push(`${xOf(n).toFixed(1)},${yOf(v).toFixed(1)}`);
    if (v > Y_MAX) break;
  }
  return pts.join(' ');
}

export function mount({ bound = 'O', g = 'n2', c = 2, n0 = 1 } = {}) {
  const id = ++uid;
  const st = { bound, g, c, n0 };
  const holds = (n) => {
    const cg = st.c * G[st.g].fn(n);
    return st.bound === 'O' ? f(n) <= cg : f(n) >= cg;
  };
  const firstFailure = () => { for (let n = st.n0; n <= LIMIT; n++) if (!holds(n)) return n; return null; };

  const seg = (label, key, items) => {
    const btns = items.map(([v, text]) => el('button', {
      class: 'seg', type: 'button', 'aria-pressed': String(st[key] === v),
      onclick: () => { st[key] = v; btns.forEach((b, i) => b.setAttribute('aria-pressed', String(items[i][0] === v))); update(); },
    }, text));
    return el('div', { class: 'seg-group', role: 'group', 'aria-label': label }, btns);
  };
  const slider = (key, label, min, max, step) => {
    const inputId = `gp-${key}-${id}`;
    const out = el('output', { class: 'gp-val mono', for: inputId });
    const input = el('input', { id: inputId, type: 'range', min, max, step, value: st[key] });
    input.addEventListener('input', () => { st[key] = Number(input.value); update(); });
    return { out, node: el('div', { class: 'gp-slider' }, el('label', { class: 'gp-label', for: inputId }, el('span', {}, label), out), input) };
  };

  const cSlider = slider('c', 'Constant c', 0.5, 30, 0.5);
  const nSlider = slider('n0', 'Threshold n₀', 1, N, 1);
  const legendG = el('span', { class: 'gp-key is-g' });
  const plot = svg('svg', { class: 'gp-plot', viewBox: `0 0 ${W} ${H}`, role: 'img' });
  const msg = el('p', { class: 'gp-msg', 'aria-live': 'polite' });

  function axes() {
    const kids = [];
    kids.push(svg('line', { class: 'gp-axis', x1: PAD.l, y1: H - PAD.b, x2: W - PAD.r, y2: H - PAD.b }));
    kids.push(svg('line', { class: 'gp-axis', x1: PAD.l, y1: PAD.t, x2: PAD.l, y2: H - PAD.b }));
    for (let n = 0; n <= N; n += 10) kids.push(svg('text', { class: 'gp-tick', x: xOf(n), y: H - PAD.b + 18, 'text-anchor': 'middle' }, String(n)));
    for (let v = 0; v <= Y_MAX; v += 2000) kids.push(svg('text', { class: 'gp-tick', x: PAD.l - 8, y: yOf(v) + 4, 'text-anchor': 'end' }, fmt.format(v)));
    kids.push(svg('text', { class: 'gp-tick', x: W - PAD.r, y: H - PAD.b - 8, 'text-anchor': 'end' }, 'n'));
    return kids;
  }

  function update() {
    const gl = G[st.g].label;
    const rel = st.bound === 'O' ? '≤' : '≥';
    cSlider.out.textContent = num(st.c);
    nSlider.out.textContent = String(st.n0);
    legendG.textContent = `${num(st.c)} · ${gl}`;

    const bad = [];
    for (let n = st.n0; n <= N; n++) if (!holds(n)) bad.push(n);
    plot.replaceChildren(
      svg('rect', { class: 'gp-zone', x: xOf(st.n0), y: PAD.t, width: xOf(N) - xOf(st.n0), height: H - PAD.t - PAD.b }),
      ...axes(),
      svg('line', { class: 'gp-n0', x1: xOf(st.n0), y1: PAD.t, x2: xOf(st.n0), y2: H - PAD.b }),
      svg('text', { class: 'gp-tick gp-n0-label', x: xOf(st.n0) + 6, y: PAD.t + 12 }, 'n₀'),
      svg('polyline', { class: 'gp-g', points: curve((n) => st.c * G[st.g].fn(n)) }),
      svg('polyline', { class: 'gp-f', points: curve(f) }),
      ...bad.map((n) => svg('circle', { class: 'gp-bad', cx: xOf(n), cy: yOf(f(n)), r: 3.5 })),
    );

    const fail = firstFailure();
    const claim = `3n² + 10n + 5 ${rel} ${num(st.c)} · ${gl} for every n ≥ ${st.n0}`;
    plot.setAttribute('aria-label', `Plot of f(n) = 3n² + 10n + 5 and ${num(st.c)} · ${gl} for n from 0 to ${N}. ${fail === null ? 'The inequality holds' : `It fails first at n = ${fail}`}.`);
    msg.className = `gp-msg ${fail === null ? 'ok' : 'no'}`;
    if (fail === null) {
      msg.replaceChildren(el('strong', {}, 'Witness found. '), `${claim} (checked up to ${fmt.format(LIMIT)}). So f ∈ ${st.bound === 'O' ? 'O' : 'Ω'}(${gl}).`);
      return;
    }
    const cg = st.c * G[st.g].fn(fail);
    let hint = st.bound === 'O' ? ' Raise c or n₀.' : ' Lower c or raise n₀.';
    if (st.bound === 'O' && st.g === 'n') hint = ' No choice works: f(n)/n = 3n + 10 + 5/n grows without limit, so f ∉ O(n).';
    if (st.bound === 'Ω' && st.g === 'n3') hint = ' No choice works: f(n)/n³ shrinks towards 0, so f ∉ Ω(n³).';
    if (st.bound === 'O' && st.g === 'n2' && st.c <= 3) hint = ' With c ≤ 3, c·n² never catches up: f(n) − 3n² = 10n + 5 is always positive. Try c above 3.';
    msg.replaceChildren(el('strong', {}, `Fails at n = ${fmt.format(fail)}: `), `f(${fmt.format(fail)}) = ${fmt.format(f(fail))} ${st.bound === 'O' ? '>' : '<'} ${num(cg)}.${hint}`);
  }

  update();
  return el('div', { class: 'gp' },
    el('div', { class: 'gp-segs' },
      seg('Kind of bound', 'bound', [['O', 'Upper bound O'], ['Ω', 'Lower bound Ω']]),
      seg('Comparison function g', 'g', [['n', 'g = n'], ['n2', 'g = n²'], ['n3', 'g = n³']])),
    el('div', { class: 'gp-controls' }, cSlider.node, nSlider.node),
    el('div', { class: 'gp-legend' }, el('span', { class: 'gp-key is-f' }, 'f(n) = 3n² + 10n + 5'), legendG, el('span', { class: 'gp-key is-bad' }, 'inequality fails')),
    plot,
    msg);
}
