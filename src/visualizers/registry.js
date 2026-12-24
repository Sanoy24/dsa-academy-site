// Visualizer registry: chapters embed interactive pieces by id ({ t: 'viz', id, state }).
// Each module exports mount(state) → HTMLElement. Algorithm logic lives in step generators
// (e.g. binary-search.js steps()); mount functions only render and handle input.
import { el } from '../core/dom.js';
import { mount as findGame } from './find-game.js';
import { mount as halvingScale } from './halving-scale.js';
import { mount as bsStepper } from './bs-stepper.js';
import { mount as growthPlot } from './growth-plot.js';
import { mount as slidingWindow } from './sliding-window.js';
import { mount as sorting } from './sorting.js';
import { mount as graphSearch } from './graph-search.js';
import { mount as linkedList } from './linked-list.js';
import { mount as dpTable } from './dp-table.js';
import { mount as heap } from './heap.js';
import { mount as dijkstra } from './dijkstra.js';
import { mount as bst } from './bst.js';
import { mount as hashTable } from './hash-table.js';
import { mount as stackQueue } from './stack-queue.js';
import { mount as arrayPointers } from './array-pointers.js';

const REGISTRY = {
  'find-game': findGame,
  'halving-scale': halvingScale,
  'bs-stepper': bsStepper,
  'growth-plot': growthPlot,
  'sliding-window': slidingWindow,
  sorting,
  'graph-search': graphSearch,
  'linked-list': linkedList,
  'dp-table': dpTable,
  heap,
  dijkstra,
  bst,
  'hash-table': hashTable,
  'stack-queue': stackQueue,
  'array-pointers': arrayPointers,
};

export function mountViz(id, state) {
  const fn = REGISTRY[id];
  if (!fn) return el('div', { class: 'viz-missing' }, `Interactive "${id}" is not available.`);
  try { return fn(state); }
  catch (e) { console.error(e); return el('div', { class: 'viz-missing' }, `Interactive "${id}" failed to load.`); }
}
