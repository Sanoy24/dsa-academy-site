// Anonymous visit counts, on the public site only (never the artifact, a local copy or a test browser).
// Sends four things to GoatCounter: a page was opened; and, once per page view, the reader ran code,
// used a figure, or reached the summary after at least a minute. Plus clicks on the support button.
// No cookies, no ids, nothing the reader typed or answered. The small request below replaces
// GoatCounter's own script, so no outside code runs here.
import { site } from './links.js';
import { storage } from './storage.js';

const HOST = 'sanoy24.github.io';
const COUNTER = 'https://sanoy24.goatcounter.com/count';
const OFF_KEY = 'dsa.stats.off';

export const statsHere = () => !!site() && location.hostname === HOST;
export const statsOn = () => storage.get(OFF_KEY, false) !== true;
export const setStats = (on) => storage.set(OFF_KEY, !on);
const allowed = () => statsHere() && statsOn() && !navigator.webdriver && !navigator.globalPrivacyControl;

let page = '', opened = 0, first = true;
let sent = new Set();

function send(path, title, extra = {}) {
  const q = new URLSearchParams({ p: path, t: title, s: String(screen.width), rnd: Math.random().toString(36).slice(2, 7), ...extra });
  try { navigator.sendBeacon(`${COUNTER}?${q}`); } catch { /* counting must never break the page */ }
}

/** A page was opened. The site that sent the reader is known only for the first one. */
export function countPage(id, title) {
  page = id; opened = Date.now(); sent = new Set();
  document.addEventListener('click', onClick);   // adding the same listener again does nothing
  if (!allowed()) return;
  send(location.pathname, title, first && document.referrer && !document.referrer.startsWith(location.origin) ? { r: document.referrer } : {});
  first = false;
}

/** Something the reader did, at most once per page view. */
export function countOnce(what) {
  if (sent.has(what) || !allowed()) return;
  sent.add(what);
  send(`${what}/${page}`, what, { e: 'true' });
}

export const countSummary = () => { if (Date.now() - opened >= 60000) countOnce('reached-summary'); };

function onClick(e) {
  const on = (selector) => e.target.closest?.(selector);
  if (on('.btn-love')) countOnce('support-click');
  else if (on('.block-viz button')) countOnce('used-figure');
}
