// The home page scene: N points on one canvas. Each scene only says where every point should be;
// the points then ease there, so any scroll position (and any jump) gives a smooth change of shape.
import { N, random, buildTree, recordMergeSort, recordSearch } from './algorithms.js';
import { navigate } from '../core/router.js';
import { CHAPTERS } from '../data/curriculum.js';

const TARGET = 706;          // a leaf, so finding it takes all 10 looks
const TINTS = 32;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));

/** A soft round light (or, on paper, a drop of ink), drawn once per colour and then stamped. */
function glow(rgb, core, halo) {
  const c = document.createElement('canvas');
  c.width = c.height = 48;
  const g = c.getContext('2d'), r = g.createRadialGradient(24, 24, 0, 24, 24, 24);
  r.addColorStop(0, `rgba(${core}, 1)`); r.addColorStop(0.14, `rgba(${rgb}, 1)`);
  r.addColorStop(0.3, `rgba(${rgb}, ${halo})`); r.addColorStop(1, `rgba(${rgb}, 0)`);
  g.fillStyle = r; g.fillRect(0, 0, 48, 48);
  return c;
}

/** Value colours from low to high, the highlight, and how overlapping points add up. */
function palette({ low, middle, high, amber, white, halo, blend, ink }) {
  const colour = Array.from({ length: TINTS }, (_, i) => { const t = i / (TINTS - 1); return (t < 0.5 ? mix(low, middle, t * 2) : mix(middle, high, t * 2 - 1)).join(', '); });
  const make = (rgb) => glow(rgb, white ?? rgb, halo);
  return { colour, sprite: colour.map(make), amber, amberSprite: make(amber), haze: make(low.join(', ')), blend, ink };
}
const NIGHT = { low: [112, 156, 255], middle: [226, 230, 255], high: [255, 184, 70], amber: '255, 201, 104', white: '255, 255, 255', halo: 0.28, blend: 'lighter', ink: 1 };
const DAY = { low: [36, 86, 211], middle: [122, 104, 176], high: [214, 118, 8], amber: '205, 112, 0', white: null, halo: 0.16, blend: 'multiply', ink: 1.7 };

/**
 * @param {HTMLCanvasElement} canvas
 * @param {{ read: () => { scene: 'tree'|'sort'|'search'|'map', p: number, clear: number },   clear: where the words end
 *           onSort: (compared: number, done: boolean) => void, onSearch: (look: number, left: number) => void,
 *           onChapter: (spot: { index: number, x: number, y: number }|null) => void }} hooks
 */
export function createField(canvas, { read, onSort, onSearch, onChapter }) {
  const ctx = canvas.getContext('2d');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const tree = buildTree(), sort = recordMergeSort(), looks = recordSearch(TARGET), rnd = random(11);
  // The page's own theme decides; both palettes are kept once made.
  const made = {}, system = matchMedia('(prefers-color-scheme: dark)');
  let look;
  const setLook = () => { const day = getComputedStyle(document.documentElement).colorScheme !== 'dark'; look = made[day] ??= palette(day ? DAY : NIGHT); };
  setLook();
  const themed = new MutationObserver(setLook);
  themed.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  system.addEventListener('change', setLook);
  const tintOf = (i) => Math.min(TINTS - 1, Math.floor((i / N) * TINTS));

  // Current state of each point, and the state its scene asks for.
  const x = new Float32Array(N), y = new Float32Array(N), s = new Float32Array(N), a = new Float32Array(N);
  const tx = new Float32Array(N), ty = new Float32Array(N), ts = new Float32Array(N), ta = new Float32Array(N);
  const pace = Float32Array.from({ length: N }, () => 0.65 + rnd() * 0.7);

  // The map: chapters on a spiral from the first (centre) to the last (rim); other points are dust.
  const count = CHAPTERS.length, indexOf = new Map(CHAPTERS.map((c, j) => [c.id, j]));
  const pointOf = CHAPTERS.map((_, j) => Math.floor(((j + 0.5) * N) / count));
  const chapterAt = new Int16Array(N).fill(-1);
  pointOf.forEach((i, j) => { chapterAt[i] = j; });
  const prereqs = CHAPTERS.map((c) => c.prereqs.map((id) => indexOf.get(id)));
  const disc = Array.from({ length: N }, (_, i) => {
    const j = chapterAt[i];
    if (j >= 0) return [0.1 + 0.9 * Math.sqrt(j / (count - 1)), j * 0.42, (rnd() - 0.5) * 0.16];
    // Dust gathers along two arms, thicker near the centre.
    const r = 0.04 + 1.45 * rnd() ** 1.15, off = (rnd() + rnd() + rnd() - 1.5) * 0.95;
    return [r, (i % 2) * Math.PI + 1.1 + r * 3.4 + off, ((rnd() - 0.5) * 0.34) / (0.5 + 2 * r)];
  });

  let w = 0, h = 0, phone = false;
  let clock = 0, last = 0, raf = 0, spin = 0, mapSpin = 0;
  let treeInk = 0, barInk = 0, mapInk = 0, beam = -1, found = 0, clear = 0;
  let scene = '', since = 0, flow = 0; // the scene on show, seconds in it, and its eased scroll position
  const mouse = { x: 0, y: 0, ex: 0, ey: 0, px: -1, py: -1, on: false };
  let foundNow = false;
  let hovered = -1, tour = 40, tourAt = 0, chain = new Set();

  function resize() {
    w = canvas.clientWidth; h = canvas.clientHeight; phone = w < 760;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  /** Rotate about the vertical axis, tip towards the viewer, then project. */
  function project(px, py, pz, turn, tip, R, cx, cy) {
    const cs = Math.cos(turn), sn = Math.sin(turn), ct = Math.cos(tip), st = Math.sin(tip);
    const X = px * cs + pz * sn, Z = pz * cs - px * sn, Y = py * ct - Z * st, D = py * st + Z * ct;
    const k = 2.6 / (2.6 + D);
    return [cx + X * R * k, cy + Y * R * k, k];
  }

  /** Where the bars stand, and how tall they may be without touching the words above them. */
  const ground = () => ({ base: h * 0.93, tall: Math.max(h * 0.2, Math.min(h * 0.56, h * 0.93 - clear - 28)) });

  const scenes = {
    tree() {
      const R = phone ? Math.min(w * 0.44, h * 0.27) : Math.min(w * 0.235, (h - 130) / 2.2);
      const cx = phone ? w * 0.5 : w * 0.745, cy = phone ? 64 + h * 0.28 : 40 + h / 2;
      for (let i = 0; i < N; i++) {
        const [X, Y, k] = project(tree.pos[3 * i], tree.pos[3 * i + 1], tree.pos[3 * i + 2], spin + mouse.ex * 0.5, 0.35 + mouse.ey * 0.35, R, cx, cy);
        const d = tree.depth[i];
        tx[i] = X; ty[i] = Y; ts[i] = (d === 9 ? 7 : 7 + (9 - d) * 1.8) * k * k * (R / 330); ta[i] = clamp(1.25 * k - 0.45, 0.16, 1);
      }
    },
    sort(p) {
      const q = clamp(p * 1.12) * sort.passes, pass = Math.min(sort.passes - 1, Math.floor(q)), front = (q - pass) * N;
      const from = sort.slots[pass], to = sort.slots[pass + 1], pad = phone ? 12 : w * 0.05;
      const { base, tall } = ground(), moving = q > 0 && q < sort.passes;
      for (let i = 0; i < N; i++) {
        const slot = to[i] < front ? to[i] : from[i], near = moving && Math.abs(to[i] - front) < 14;
        tx[i] = pad + ((slot + 0.5) / N) * (w - 2 * pad); ty[i] = base - ((i + 1) / N) * tall;
        // Values still waiting under the already merged part show as dots only, so bars never pile up.
        const waiting = to[i] >= front && from[i] < front;
        ts[i] = near ? 15 : 5; ta[i] = near ? 1 : waiting ? 0.3 : 0.8;
      }
      onSort(sort.compared[pass + 1][Math.min(N, Math.floor(front))], q >= sort.passes);
    },
    search(p) {
      const k = Math.min(looks.length - 1, Math.floor(clamp(p * 1.08) * looks.length)), { lo, hi, mid } = looks[k], left = hi - lo + 1;
      const pad = phone ? 12 : w * 0.05, { base, tall } = ground(), grow = k / (looks.length - 1);
      for (let i = 0; i < N; i++) {
        const inside = i >= lo && i <= hi;
        tx[i] = clamp(pad + ((i - lo + 0.5) / left) * (w - 2 * pad), -w * 0.4, w * 1.4);
        ty[i] = base - ((i + 1) / N) * tall + (inside ? 0 : h * 0.22);
        ts[i] = i === mid ? 26 + 50 * grow * grow : 5 + 22 * grow; ta[i] = inside ? 1 : 0;
      }
      beam = mid;
      foundNow = left === 1;
      onSearch(k + 1, left);
    },
    map() {
      const R = phone ? w * 0.5 : Math.min(w * 0.31, h * 0.52), cx = phone ? w * 0.5 : w * 0.7, cy = phone ? h * 0.7 : h * 0.54;
      for (let i = 0; i < N; i++) {
        const [r, t, lift] = disc[i], j = chapterAt[i];
        const [X, Y, k] = project(Math.cos(t) * r, lift, Math.sin(t) * r, mapSpin + mouse.ex * 0.12, -0.72 + mouse.ey * 0.15, R, cx, cy);
        tx[i] = X; ty[i] = Y;
        if (j < 0) { ts[i] = (5 + (i % 7)) * k; ta[i] = 0.55; } else { ts[i] = (chain.has(j) ? 32 : 19) * k; ta[i] = 1; }
        if (!phone) ta[i] *= clamp((X - w * 0.36) / (w * 0.12), j < 0 ? 0 : 0.25); // keep the words clear
      }
    },
  };

  /** A chapter and everything it rests on, directly or not. */
  function chainOf(j) {
    const seen = new Set([j]), todo = [j];
    while (todo.length) for (const q of prereqs[todo.pop()]) if (!seen.has(q)) { seen.add(q); todo.push(q); }
    return seen;
  }

  function enter(next, p) {
    // The map bursts out of the one value the search found.
    if (next === 'map') for (let i = 0; i < N; i++) if (a[i] < 0.06) { x[i] = x[TARGET]; y[i] = y[TARGET]; }
    scene = next; since = 0; flow = p;
  }

  function pickChapter() {
    let best = -1, near = phone ? 30 : 24;
    if (mouse.on) for (let j = 0; j < count; j++) {
      const d = Math.hypot(x[pointOf[j]] - mouse.px, y[pointOf[j]] - mouse.py);
      if (d < near) { near = d; best = j; }
    }
    hovered = best;
    if (!calm.matches && best < 0 && clock - tourAt > 3) { tourAt = clock; tour = 12 + Math.floor(Math.random() * (count - 12)); }
    if (best >= 0) tourAt = clock;
    const j = best >= 0 ? (tour = best) : tour;
    chain = chainOf(j);
    canvas.style.cursor = best >= 0 ? 'pointer' : '';
    onChapter({ index: j, x: x[pointOf[j]], y: y[pointOf[j]] });
  }

  function drawTree() {
    // Lines grouped by colour and nearness: 1,022 edges, a few dozen strokes.
    const groups = new Map();
    for (let i = 0; i < N; i++) {
      const p = tree.parent[i];
      if (p < 0) continue;
      const key = (tintOf(i) >> 2) * 8 + Math.floor(clamp(a[i]) * 7.99);
      let path = groups.get(key);
      if (!path) groups.set(key, (path = new Path2D()));
      path.moveTo(x[p], y[p]); path.lineTo(x[i], y[i]);
    }
    ctx.lineWidth = 0.8;
    for (const [key, path] of groups) {
      ctx.strokeStyle = `rgba(${look.colour[Math.min(TINTS - 1, (key >> 3) * 4 + 2)]}, ${(0.1 + 0.065 * (key & 7)) * treeInk})`;
      ctx.stroke(path);
    }
  }

  /** A search running from the root to a random leaf, one level at a time. */
  let trip = { leaf: TARGET, start: 1.6 };
  function drawTrip() {
    const t = clock - trip.start;
    if (t > 3.4) trip = { leaf: 2 * Math.floor(Math.random() * 512), start: clock };
    if (t < 0) return;
    const path = [];
    for (let i = trip.leaf; i >= 0; i = tree.parent[i]) path.unshift(i);
    const at = Math.min(9, t * 6), fade = clamp((3.4 - t) / 0.9) * treeInk;
    ctx.strokeStyle = `rgba(${look.amber}, ${0.95 * fade})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x[path[0]], y[path[0]]);
    for (let d = 1; d <= Math.ceil(at); d++) {
      const f = clamp(at - d + 1), i = path[d], p = path[d - 1];
      ctx.lineTo(x[p] + (x[i] - x[p]) * f, y[p] + (y[i] - y[p]) * f);
    }
    ctx.stroke();
    for (let d = 0; d <= at; d++) stamp(look.amberSprite, x[path[d]], y[path[d]], d === 9 ? 62 : 24, fade);
  }

  function drawBars() {
    const base = h * 0.93;
    ctx.lineWidth = clamp((w * 0.55) / N, 0.35, 1.4);
    for (let c = 0; c < TINTS; c++) {
      ctx.strokeStyle = `rgba(${look.colour[c]}, ${0.75 * barInk})`;
      ctx.beginPath();
      for (let i = Math.ceil((c * N) / TINTS); i < N && tintOf(i) === c; i++) if (a[i] > 0.35) { ctx.moveTo(x[i], y[i]); ctx.lineTo(x[i], base); }
      ctx.stroke();
    }
    if (beam >= 0) {
      const g = ctx.createLinearGradient(0, y[beam] - h * 0.3, 0, base);
      g.addColorStop(0, `rgba(${look.amber}, 0)`); g.addColorStop(1, `rgba(${look.amber}, ${0.9 * barInk})`);
      ctx.fillStyle = g;
      if (found > 0) for (let r = 0; r < 3; r++) { // found: rings spread from the last value
        const t = calm.matches ? (r + 1) / 4 : (found * 0.45 + r / 3) % 1;
        ctx.strokeStyle = `rgba(${look.amber}, ${0.55 * (1 - t) * barInk * clamp(found)})`; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(x[beam], y[beam], 14 + t * Math.min(w, h) * 0.3, 0, 2 * Math.PI); ctx.stroke();
      }
      ctx.fillRect(x[beam] - 1, y[beam] - h * 0.3, 2, base - y[beam] + h * 0.3);
    }
  }

  function drawMap() {
    const core = pointOf[0];
    stamp(look.haze, x[core], y[core], Math.min(w, h) * 1.1, (0.3 / look.ink ** 2) * mapInk);
    const line = (j, q) => {
      const A = pointOf[j], B = pointOf[q], mx = (x[A] + x[B]) / 2, my = (y[A] + y[B]) / 2;
      ctx.moveTo(x[A], y[A]); ctx.quadraticCurveTo(mx, my - Math.abs(x[A] - x[B]) * 0.12, x[B], y[B]);
    };
    for (const lit of [false, true]) {
      ctx.strokeStyle = lit ? `rgba(${look.amber}, ${0.8 * mapInk})` : `rgba(${look.colour[8]}, ${0.13 * look.ink * mapInk})`;
      ctx.lineWidth = lit ? 1.5 : 0.8;
      ctx.beginPath();
      for (let j = 0; j < count; j++) if (chain.has(j) === lit) for (const q of prereqs[j]) line(j, q);
      ctx.stroke();
    }
  }

  function stamp(img, cx, cy, size, alpha) {
    ctx.globalAlpha = clamp(alpha);
    ctx.drawImage(img, cx - size / 2, cy - size / 2, size, size);
    ctx.globalAlpha = 1;
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now; clock += dt;
    if (!w || !h) return;
    const still = calm.matches, ease = (rate) => (still ? 1 : 1 - Math.exp(-dt * rate));
    if (!still) { spin += dt * 0.16; if (hovered < 0) mapSpin += dt * 0.035; }
    mouse.ex += (mouse.x - mouse.ex) * ease(4); mouse.ey += (mouse.y - mouse.ey) * ease(4);

    const view = read();
    clear = view.clear;
    if (view.scene !== scene) enter(view.scene, view.p);
    since += dt;
    flow += (view.p - flow) * ease(7); // wheel steps become one continuous movement
    beam = -1; foundNow = false;
    scenes[scene](flow);
    found = foundNow ? found + dt : 0;
    const rate = scene === 'tree' || scene === 'map' ? 4.2 : 8;
    for (let i = 0; i < N; i++) {
      const k = ease(rate * pace[i]);
      x[i] += (tx[i] - x[i]) * k; y[i] += (ty[i] - y[i]) * k; s[i] += (ts[i] - s[i]) * k; a[i] += (ta[i] - a[i]) * k;
    }
    const ink = (v, on) => v + ((on ? 1 : 0) - v) * ease(on ? 2.2 : 14);
    treeInk = ink(treeInk, scene === 'tree'); barInk = ink(barInk, scene === 'sort' || scene === 'search'); mapInk = ink(mapInk, scene === 'map' && (since > 0.7 || still));

    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = look.blend;
    if (treeInk > 0.02) drawTree();
    if (barInk > 0.02) drawBars();
    if (mapInk > 0.02) drawMap();
    for (let i = 0; i < N; i++) if (a[i] > 0.02 && s[i] > 0.3) stamp(chapterAt[i] >= 0 && mapInk > 0.4 && chain.has(chapterAt[i]) ? look.amberSprite : look.sprite[tintOf(i)], x[i], y[i], s[i], a[i]);
    if (treeInk > 0.05 && !still) drawTrip();
    if (scene === 'map' && mapInk > 0.5) pickChapter(); else { hovered = -1; canvas.style.cursor = ''; onChapter(null); }
  }

  const point = (e) => { const r = canvas.getBoundingClientRect(); mouse.px = e.clientX - r.left; mouse.py = e.clientY - r.top; mouse.on = true; };
  const onMove = (e) => {
    if (e.pointerType !== 'mouse') return; // a scrolling finger is not pointing at anything
    point(e);
    mouse.x = (mouse.px / w) * 2 - 1; mouse.y = (mouse.py / h) * 2 - 1;
  };
  const onLeave = () => { mouse.on = false; mouse.x = mouse.y = 0; };
  const onClick = (e) => {
    if (scene !== 'map') return;
    const hovering = mouse.on;
    point(e); pickChapter(); mouse.on = hovering;
    if (hovered >= 0) navigate(CHAPTERS[hovered].id);
  };
  addEventListener('pointermove', onMove, { passive: true });
  document.documentElement.addEventListener('pointerleave', onLeave);
  canvas.addEventListener('click', onClick);
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);

  resize();
  // The first frame: points scattered in the dark, about to gather into the tree.
  for (let i = 0; i < N; i++) {
    const t = rnd() * 2 * Math.PI, r = (0.4 + rnd()) * Math.max(innerWidth, innerHeight);
    x[i] = innerWidth / 2 + Math.cos(t) * r; y[i] = innerHeight / 2 + Math.sin(t) * r;
  }
  raf = requestAnimationFrame((t) => { last = t; frame(t); });

  return () => {
    cancelAnimationFrame(raf); ro.disconnect(); themed.disconnect(); system.removeEventListener('change', setLook);
    removeEventListener('pointermove', onMove);
    document.documentElement.removeEventListener('pointerleave', onLeave);
  };
}
