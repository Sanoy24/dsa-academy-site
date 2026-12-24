// DiagramSpec → DOM. Linear structures are HTML (crisp at any size, wrap-free, readable by
// screen readers); trees and graphs are SVG. Colors come from tokens via classes only.
// Labels sit on the diagram (pointer names under cells), never in a separate legend.
import { el, svg } from '../core/dom.js';

/** @param {import('../content/schema.js').DiagramSpec} d */
export function renderDiagram(d) {
  try {
    switch (d.kind) {
      case 'array': return arrayDiagram(d);
      case 'linked-list': return linkedList(d);
      case 'stack': return stackDiagram(d);
      case 'queue': return queueDiagram(d);
      case 'grid': return gridDiagram(d);
      case 'tree': return treeDiagram(d);
      case 'graph': return graphDiagram(d);
      default: return el('p', { class: 'block-error' }, `Unknown diagram "${d.kind}"`);
    }
  } catch (e) {
    console.error(e);
    return el('p', { class: 'block-error' }, `Diagram "${d.kind}" could not be drawn.`);
  }
}

const pointerMap = (pointers = {}) => {
  const at = new Map();
  for (const [name, i] of Object.entries(pointers)) at.set(i, [...(at.get(i) ?? []), name]);
  return at;
};
// Cell sizing: a cell is never narrower than its longest word (else the figure scrolls) and grows
// to fit the whole label on one line when there is room.
const chars = (s) => [...String(s)].length * 8.4 + 4;
const cellVars = (values, n) => `--n:${Math.max(n, 1)};--cell-min:${Math.ceil(Math.max(0, ...values.flatMap((v) => String(v).split(' ')).map(chars)))}px;--cell-max:${Math.ceil(Math.max(64, ...values.map(chars)))}px`;
const pointerRow = (labels) => el('div', { class: 'dg-ptrs' }, labels.map((t) => el('div', { class: 'dg-ptr' }, t)));
const scroll = (node) => el('div', { class: 'dg-scroll' }, node);
const describe = (d) => `${d.kind}: ${(d.values ?? []).join(', ')}`;

function arrayDiagram(d) {
  const hl = new Set(d.highlight ?? []);
  const ptr = pointerMap(d.pointers);
  const n = d.values.length;
  return scroll(el('div', { class: 'dg dg-array', style: cellVars(d.values, n), role: 'img', 'aria-label': describe(d) + (d.pointers ? `; ${Object.entries(d.pointers).map(([k, v]) => `${k} at ${v}`).join(', ')}` : '') },
    el('div', { class: 'dg-cells' }, d.values.map((v, i) => el('div', { class: `dg-cell${hl.has(i) ? ' is-hl' : ''}` }, el('span', { class: 'v' }, String(v)), el('span', { class: 'i' }, String(i))))),
    d.pointers ? pointerRow(d.values.map((_, i) => (ptr.get(i) ?? []).join('\n'))) : null));
}

function linkedList(d) {
  const ptr = pointerMap(d.pointers);
  const kids = [];
  d.values.forEach((v, i) => {
    kids.push(el('div', { class: 'dg-node-wrap' },
      el('div', { class: 'dg-node' }, el('span', { class: 'v' }, String(v))),
      el('div', { class: 'dg-ptr' }, ptr.has(i) ? ptr.get(i).join(' ') : '')));
    kids.push(el('span', { class: 'dg-link', 'aria-hidden': 'true' }, d.doubly ? '⇄' : '→'));
  });
  kids.push(el('span', { class: 'dg-null mono' }, 'None'));
  return el('div', { class: 'dg dg-list', role: 'img', 'aria-label': describe(d) }, kids);
}

function stackDiagram(d) {
  const top = d.values.length - 1;
  return el('div', { class: 'dg dg-stack', style: cellVars(d.values, 1), role: 'img', 'aria-label': `stack, bottom to top: ${d.values.join(', ')}` },
    [...d.values].reverse().map((v, j) => el('div', { class: 'dg-row' },
      el('div', { class: `dg-cell${j === 0 ? ' is-hl' : ''}` }, el('span', { class: 'v' }, String(v))),
      el('span', { class: 'dg-ptr' }, j === 0 ? '← top' : top - j === 0 ? '← bottom' : ''))),
    d.values.length ? null : el('div', { class: 'dg-empty' }, 'empty'));
}

function queueDiagram(d) {
  const n = d.values.length;
  return scroll(el('div', { class: 'dg dg-array', style: cellVars(d.values, n), role: 'img', 'aria-label': `queue, front to back: ${d.values.join(', ')}` },
    el('div', { class: 'dg-cells' }, n ? d.values.map((v, i) => el('div', { class: `dg-cell${i === 0 ? ' is-hl' : ''}` }, el('span', { class: 'v' }, String(v)))) : el('div', { class: 'dg-empty' }, 'empty')),
    pointerRow(d.values.map((_, i) => (i === 0 && i === n - 1 ? 'front\nback' : i === 0 ? 'front' : i === n - 1 ? 'back' : '')))));
}

function gridDiagram(d) {
  const hl = new Set((d.highlight ?? []).map(([r, c]) => `${r},${c}`));
  const cols = Math.max(...d.cells.map((r) => r.length), 1);
  return scroll(el('div', { class: 'dg dg-grid', style: cellVars(d.cells.flat(), cols), role: 'img', 'aria-label': `grid of ${d.cells.length} rows and ${cols} columns` },
    d.cells.flatMap((row, r) => row.map((v, c) => el('div', { class: `dg-cell${hl.has(`${r},${c}`) ? ' is-hl' : ''}` }, el('span', { class: 'v' }, String(v)))))));
}

function treeDiagram(d) {
  const byId = new Map(d.nodes.map((n) => [n.id, n]));
  const hl = new Set(d.highlight ?? []);
  // Red-black colouring: with `red` given, listed nodes are red and every other node is drawn black.
  const red = d.red ? new Set(d.red) : null;
  const tone = (id) => (red ? (red.has(id) ? ' is-red' : ' is-black') : '');
  const pos = new Map();
  let nextX = 0, maxDepth = 0;
  // Leaves get consecutive x slots; a parent sits centred over its children.
  const place = (id, depth) => {
    const n = byId.get(id);
    if (!n) return 0;
    maxDepth = Math.max(maxDepth, depth);
    const all = n.children ?? [];
    const real = all.filter((k) => k && byId.has(k));
    // A `null` child keeps an empty slot, so a lone child of a binary tree is drawn on its own side.
    const xs = real.length ? all.map((k) => (k && byId.has(k) ? place(k, depth + 1) : k === null ? nextX++ : null)).filter((v) => v != null) : [];
    const x = xs.length ? xs.reduce((a, b) => a + b) / xs.length : nextX++;
    pos.set(id, { x, y: depth });
    return x;
  };
  place(d.root, 0);
  const W = 56, H = 64, R = 18, pad = 24;
  const width = Math.max(1, nextX) * W + pad, height = maxDepth * H + 2 * pad + R;
  const P = (p) => ({ cx: pad / 2 + W / 2 + p.x * W, cy: pad + R / 2 + p.y * H });
  const reds = red ? d.nodes.filter((n) => red.has(n.id)).map((n) => n.label) : [];
  const label = `tree with root ${byId.get(d.root)?.label}` + (red ? `; red nodes: ${reds.join(', ') || 'none'}; all others black` : '');
  const g = svg('svg', { class: 'dg dg-svg', viewBox: `0 0 ${width} ${height}`, style: `max-width:${width}px`, role: 'img', 'aria-label': label });
  for (const n of d.nodes) for (const k of n.children ?? []) {
    if (!pos.has(n.id) || !pos.has(k)) continue;
    const a = P(pos.get(n.id)), b = P(pos.get(k));
    g.append(svg('line', { x1: a.cx, y1: a.cy, x2: b.cx, y2: b.cy, class: `dg-edge${red?.has(k) ? ' is-red' : ''}` }));
  }
  for (const [id, p] of pos) {
    const { cx, cy } = P(p);
    g.append(svg('circle', { cx, cy, r: R, 'data-id': id, class: `dg-vertex${tone(id)}${hl.has(id) ? ' is-hl' : ''}` }),
      svg('text', { x: cx, y: cy, class: `dg-label${tone(id)}`, 'text-anchor': 'middle', 'dominant-baseline': 'central' }, byId.get(id).label));
  }
  return el('div', { class: 'dg-scroll' }, g);
}

function graphDiagram(d) {
  const n = d.nodes.length, R = 18, size = Math.max(200, 60 * n), c = size / 2, ring = c - R - 14;
  const hl = new Set(d.highlight ?? []);
  const at = new Map(d.nodes.map((id, i) => [id, { x: c + ring * Math.sin((2 * Math.PI * i) / n), y: c - ring * Math.cos((2 * Math.PI * i) / n) }]));
  const id = `ah-${Math.random().toString(36).slice(2, 7)}`;
  const g = svg('svg', { class: 'dg dg-svg', viewBox: `0 0 ${size} ${size}`, style: `max-width:${Math.min(size, 420)}px`, role: 'img', 'aria-label': `${d.directed ? 'directed ' : ''}graph with nodes ${d.nodes.join(', ')}` },
    svg('defs', {}, svg('marker', { id, viewBox: '0 0 10 10', refX: 10, refY: 5, markerUnits: 'userSpaceOnUse', markerWidth: 10.5, markerHeight: 10.5, orient: 'auto-start-reverse' }, svg('path', { d: 'M0 0 10 5 0 10z', class: 'dg-arrow' }))));
  const pairs = new Set(d.edges.map(([u, v]) => `${u}\n${v}`));
  const arrow = d.directed ? `url(#${id})` : null;
  const weight = (x, y, w) => { if (w != null) g.append(svg('text', { x, y, class: 'dg-weight', 'text-anchor': 'middle', 'dominant-baseline': 'central' }, String(w))); };
  for (const [u, v, w] of d.edges) {
    const a = at.get(u), b = at.get(v);
    if (!a || !b) continue;
    if (u === v) { // self-loop: a small arc on the outer side of the ring
      const t = Math.atan2(a.y - c, a.x - c), at2 = (r, o) => `${a.x + r * Math.cos(t + o)} ${a.y + r * Math.sin(t + o)}`;
      g.append(svg('path', { d: `M${at2(R, -0.5)} C${at2(R + 30, -0.55)} ${at2(R + 30, 0.55)} ${at2(R + 2, 0.5)}`, class: 'dg-edge', 'marker-end': arrow }));
      weight(a.x - Math.cos(t) * (R + 10), a.y - Math.sin(t) * (R + 10), w);
      continue;
    }
    const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len;
    // Distance from an edge at which a label of this width no longer touches it.
    const clear = (t) => 4 + Math.abs(uy) * String(t ?? '').length * 3.4 + Math.abs(ux) * 6;
    if (d.directed && pairs.has(`${v}\n${u}`)) { // edges both ways: bend each to its own side
      const q = { x: (a.x + b.x) / 2 - uy * 28, y: (a.y + b.y) / 2 + ux * 28 };
      const from = (p, r) => { const l = Math.hypot(q.x - p.x, q.y - p.y); return `${p.x + ((q.x - p.x) / l) * r} ${p.y + ((q.y - p.y) / l) * r}`; };
      g.append(svg('path', { d: `M${from(a, R)} Q${q.x} ${q.y} ${from(b, R + 2)}`, class: 'dg-edge', 'marker-end': arrow }));
      const off = 14 + clear(w);
      weight((a.x + b.x) / 2 - uy * off, (a.y + b.y) / 2 + ux * off, w);
      continue;
    }
    g.append(svg('line', { x1: a.x + ux * R, y1: a.y + uy * R, x2: b.x - ux * (R + 2), y2: b.y - uy * (R + 2), class: 'dg-edge', 'marker-end': arrow }));
    const off = Math.max(10, clear(w));
    weight((a.x + b.x) / 2 - uy * off, (a.y + b.y) / 2 + ux * off, w);
  }
  for (const [name, p] of at) g.append(svg('circle', { cx: p.x, cy: p.y, r: R, class: `dg-vertex${hl.has(name) ? ' is-hl' : ''}` }), svg('text', { x: p.x, y: p.y, class: 'dg-label', 'text-anchor': 'middle', 'dominant-baseline': 'central' }, name));
  return el('div', { class: 'dg-scroll' }, g);
}
