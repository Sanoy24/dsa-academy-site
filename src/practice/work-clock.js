// Minutes spent on a problem. Only one problem is timed: the last one opened or touched. Time counts
// while it is on screen in a visible tab, and stops after ten quiet minutes, so a page left open
// overnight does not count but thinking on paper does.
const TICK = 10_000, QUIET = 10 * 60_000;

let current = null;   // { node, seconds, onMinute }
let timer = null, touched = 0;
const touch = () => { touched = Date.now(); };

function tick() {
  if (!current?.node.isConnected) { stop(); return; }
  if (document.hidden || !current.node.open || Date.now() - touched > QUIET) return;
  const box = current.node.getBoundingClientRect();
  if (box.bottom < 0 || box.top > innerHeight) return;
  current.seconds += TICK / 1000;
  if (current.seconds >= 60) { current.seconds -= 60; current.onMinute(); }
}

function stop() {
  clearInterval(timer);
  timer = null; current = null;
  for (const e of ['pointerdown', 'keydown', 'scroll']) removeEventListener(e, touch, true);
}

/** @param {HTMLDetailsElement} node  @param {() => void} onMinute  called for each full minute */
export function timeWork(node, onMinute) {
  const mine = { node, seconds: 0, onMinute };
  const start = () => {
    touch();
    if (!node.open) return;
    current = mine;
    if (timer) return;
    timer = setInterval(tick, TICK);
    for (const e of ['pointerdown', 'keydown', 'scroll']) addEventListener(e, touch, { capture: true, passive: true });
  };
  for (const e of ['toggle', 'pointerdown', 'focusin']) node.addEventListener(e, start);
}
