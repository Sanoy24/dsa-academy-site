// "Both programs are correct": one page, one idea, for people who have never seen the course.
// Two programs give the same answers and pass the same tests, but on a long list one needs hours.
// The code shown is the code that runs: the worker below is made from the same text.
import { el, svg, icon } from '../core/dom.js';
import { pageHref, site } from '../core/links.js';
import { countOnce } from '../core/stats.js';
import { codeBlock } from '../render/code.js';
import { copyButton, segmented } from '../ui/kit.js';

const SLOW = `function hasDuplicate(items) {
  const n = items.length;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (items[i] === items[j]) {
        return true;
      }
    }
  }
  return false;
}`;
const FAST = `function hasDuplicate(items) {
  const seen = new Set();
  for (const item of items) {
    if (seen.has(item)) {
      return true;
    }
    seen.add(item);
  }
  return false;
}`;
const SLOW_PY = `def has_duplicate(items):
    n = len(items)
    for i in range(n):
        for j in range(i + 1, n):
            if items[i] == items[j]:
                return True
    return False`;
const FAST_PY = `def has_duplicate(items):
    seen = set()
    for item in items:
        if item in seen:
            return True
        seen.add(item)
    return False`;
const TESTS = [[[], false], [[7], false], [[3, 1, 3], true], [[1, 2, 3, 4], false], [[5, 9, 2, 9], true]];

// The count behind this page: python -I tools/verify/slow-passes.py
const COUNT = { problems: 650, slower: 617, pass: 602 };

const LENGTHS = [1000, 10_000, 100_000, 1_000_000, 10_000_000];
const TARGET = LENGTHS.at(-1), MEASURED_SLOW = 10_000, MEASURED_FAST = 1_000_000;
const GUESSES = ['Seconds', 'Minutes', 'Hours'];

/** Runs in a worker, so the page stays usable. The list has no duplicates: the longest case for both. */
const WORKER = `
const slow = (() => { ${SLOW}; return hasDuplicate; })();
const fast = (() => { ${FAST}; return hasDuplicate; })();
function list(n) {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
  return a;
}
// The fastest of at least three tries: other work on the device only ever adds time. Very short runs
// are grouped until the clock can see them.
function time(f, a) {
  let best = Infinity, tries = 0, group = 1;
  const begin = performance.now();
  while (tries < 3 || performance.now() - begin < 25) {
    const start = performance.now();
    for (let i = 0; i < group; i++) if (f(a)) throw new Error('wrong answer');
    const took = performance.now() - start;
    if (took < 2) { group *= 4; continue; }
    best = Math.min(best, took / group);
    tries++;
  }
  return best;
}
onmessage = ({ data }) => {
  try {
    if (data.tests) { postMessage({ answers: data.tests.map((a) => [slow(a), fast(a)]) }); return; }
    const warm = list(2000);   // the browser speeds code up after it has run a little
    time(slow, warm); time(fast, warm);
    for (const n of [1000, 10000, 100000, 1000000]) {
      const a = list(n);
      if (n <= 10000) postMessage({ who: 'slow', n, ms: time(slow, a) });
      postMessage({ who: 'fast', n, ms: time(fast, a) });
    }
    const n = 30000;
    postMessage({ who: 'slow', n, ms: time(slow, list(n)) });
    postMessage({ done: true });
  } catch (e) { postMessage({ error: String(e && e.message || e) }); }
};
`;

/** One job in its own worker. @returns {() => void} stops it */
function work(job, onMessage, onFail) {
  let worker = null, url = null;
  const stop = () => { worker?.terminate(); worker = null; if (url) URL.revokeObjectURL(url); url = null; };
  const fail = (why) => { stop(); onFail(why); };
  try {
    url = URL.createObjectURL(new Blob([WORKER], { type: 'text/javascript' }));
    worker = new Worker(url);
    worker.onerror = (e) => fail(e.message || 'the browser blocked them');
    worker.onmessage = ({ data }) => { if (data.error) fail(data.error); else { if (data.done || data.answers) stop(); onMessage(data); } };
    worker.postMessage(job);
  } catch (e) { fail(e.message); }
  return stop;
}

const round = (x) => (x < 10 ? Math.round(x * 10) / 10 : Math.round(x));
const unit = (x, name) => `${x} ${name}${x === 1 ? '' : 's'}`;

/** A measured time. @param {number} ms */
export function measured(ms) {
  if (ms < 1) return 'under 1 ms';
  return ms < 1000 ? `${Math.round(ms)} ms` : unit(round(ms / 1000), 'second');
}

/** An estimate, no more exact than it deserves. @param {number} ms */
export function estimated(ms) {
  const s = ms / 1000;
  if (s < 1) return 'under a second';
  if (s < 90) return `about ${unit(Math.round(s), 'second')}`;
  if (s < 5400) return `about ${unit(Math.round(s / 60), 'minute')}`;
  return s < 172_800 ? `about ${unit(Math.round(s / 3600), 'hour')}` : `about ${unit(Math.round(s / 86_400), 'day')}`;
}

/** Program B on the full list. Long lists leave the processor's fast memory, so it slows down by up to
 *  about double: words, not a number that would look exact. @param {number} ms  for a million items */
export function fastGuess(ms) {
  const s = (ms * 10 * 2) / 1000;
  return s < 15 ? 'a few seconds' : s < 60 ? 'under a minute' : `about ${unit(Math.round(s / 60), 'minute')}`;
}

/* ───────── The page without its running parts; also the ready-made page on the public site ───────── */

const panel = (name, code, lang = 'typescript', note = 'JavaScript') => el('figure', { class: 'code-panel' },
  el('div', { class: 'code-head' }, el('span', { class: 'code-title' }, name), el('span', { class: 'bc-lang' }, note)),
  codeBlock(code, { lang, label: name }).node);

const section = (title, ...kids) => el('section', { class: 'bc-part prose' }, el('h2', {}, title), kids);

export function bothCorrectArticle() {
  const { problems, slower, pass } = COUNT;
  return el('article', { class: 'article bc' },
    el('header', { class: 'page-head' },
      el('h1', { class: 'page-title' }, 'Both programs are correct'),
      el('p', { class: 'dek' }, 'They look for duplicates in a list. They give the same answers and pass the same tests. Ask an AI for one and you could get either.')),
    el('div', { id: 'bc-lang', class: 'bc-switch' }),
    el('div', { class: 'bc-pair', 'data-lang': 'js' }, panel('Program A', SLOW), panel('Program B', FAST)),
    el('div', { class: 'bc-pair', 'data-lang': 'py', hidden: true }, panel('Program A', SLOW_PY, 'python', 'Python'), panel('Program B', FAST_PY, 'python', 'Python'),
      el('p', { class: 'bc-note' }, 'The same two programs in Python. Below, your browser runs the JavaScript version, because Python would be a 12 MB download first. In Python a shorter list is enough: on our laptop, one million items took Program B about half a second or less, and Program A would need 7 to 16 hours, depending on the run.')),
    section('First, the tests', el('div', { id: 'bc-tests' }, el('p', {}, 'Five short lists, and five right answers from each program.'))),
    section('Now give them a long list',
      el('p', {}, 'Tests use short lists. Say you have 10 million accounts, and you want to know whether two of them share a number.'),
      el('div', { id: 'bc-run' }, el('p', {}, 'On our laptop, 10 million items took Program B about 7 seconds. Program A would need more than 10 hours.'))),
    section('Why one of them never gets there',
      el('p', {}, 'Program A compares every item with every item after it. Program B remembers what it has seen, so it looks at each item once.'),
      el('div', { id: 'bc-why' }),
      el('p', {}, 'Make the list 10 times longer, and Program B has 10 times more to do. Program A has 100 times more.')),
    section('The tests never noticed',
      el('p', {}, `This page belongs to a free course with ${problems} practice problems. For ${slower} of them it has a slow solution and a faster one. We ran every slow solution against its problem's tests.`),
      el('figure', { class: 'bc-count' },
        el('div', { class: 'bc-dots', 'aria-hidden': 'true' }, Array.from({ length: slower }, (_, i) => el('i', i < pass ? {} : { class: 'is-caught' }))),
        el('figcaption', {}, el('strong', {}, `${pass} of ${slower}`), ' slow solutions passed every test. The blue squares are the ', String(slower - pass), ' that did not.')),
      el('p', {}, 'Our tests check the answer, not the time. Do yours?')),
    section('Three questions before you accept the code',
      el('ol', {},
        el('li', {}, el('strong', {}, 'How often does it look at each item?'), ' A loop inside a loop over the same list is the first thing to look for.'),
        el('li', {}, el('strong', {}, 'What happens with 10 times more data?'), ' Ten times more work is usually fine. A hundred times more is how a page that worked last year stops loading.'),
        el('li', {}, el('strong', {}, 'How long can the real list get?'), ' For 100 items, Program A is fine. Slow code is only a problem when the data is big enough.')),
      el('p', {}, 'You can learn to see this by reading code, without running it. ', el('a', { href: '#time-complexity' }, 'Start with how to count steps'), ', one of 100 free lessons. No account needed.')),
    el('div', { class: 'bc-notes' },
      el('details', {}, el('summary', {}, 'How the times are worked out'),
        el('p', {}, 'Your browser runs exactly the JavaScript shown above on shuffled lists with no duplicates, which is the longest case for both programs. Program A is timed up to 30,000 items and Program B up to 1 million, and the fastest of several runs counts. Times marked “about” are worked out from those runs: 10 times more items means 100 times more comparisons for Program A. Very long lists run a little slower than that, so Program A would probably take longer than it says here.'),
        el('p', {}, `The count of ${pass} gives each slow solution 8 seconds for all its tests. The script that counts them is public, with the rest of the course's code. Your own times stay in your browser.`))));
}

/* ───────── The running parts ───────── */

function startTests(host) {
  let stop = () => {};
  const show = ({ answers }) => {
    const mark = (ok) => el('td', { class: ok ? 'bc-ok' : 'bc-no' }, ok ? icon('check') : null, ok ? 'pass' : 'fail');
    host.replaceChildren(
      el('div', { class: 'table-wrap' }, el('table', { class: 'bc-table' },
        el('thead', {}, el('tr', {}, ['List', 'Duplicate?', 'Program A', 'Program B'].map((h) => el('th', { scope: 'col' }, h)))),
        el('tbody', {}, TESTS.map(([list, want], i) => el('tr', {}, el('td', { class: 'mono' }, `[${list.join(', ')}]`), el('td', {}, want ? 'yes' : 'no'), answers[i].map((got) => mark(got === want))))))),
      el('p', { role: 'status' }, 'Five out of five, twice. Most of us would accept either one.'));
  };
  const run = () => { stop = work({ tests: TESTS.map(([list]) => list) }, show, (why) => host.replaceChildren(el('p', {}, `The tests could not run here (${why}).`))); };
  host.replaceChildren(el('button', { class: 'btn', type: 'button', onclick: run }, icon('play'), 'Run the tests on both'));
  return () => stop();
}

/** @returns {() => void} stops a run that is still going */
function startRun(host) {
  let stop = () => {};

  const ask = () => host.replaceChildren(
    el('p', { class: 'bc-ask', id: 'bc-ask' }, 'How long will Program A need? Guess, and your browser will run both.'),
    el('div', { class: 'bc-guesses', role: 'group', 'aria-labelledby': 'bc-ask' }, GUESSES.map((g) => el('button', { class: 'btn', type: 'button', onclick: () => run(g) }, g))));

  function run(guess) {
    stop();
    countOnce('ran-code');
    const cells = new Map(LENGTHS.map((n) => [n, { slow: el('td', {}, '…'), fast: el('td', {}, '…') }]));
    const result = el('div', { class: 'bc-result', role: 'status' }, el('p', { class: 'bc-wait' }, 'Running both programs on this device…'));
    host.replaceChildren(
      el('div', { class: 'table-wrap' }, el('table', { class: 'bc-table bc-times' },
        el('thead', {}, el('tr', {}, ['Items', 'Program A', 'Program B'].map((h) => el('th', { scope: 'col' }, h)))),
        el('tbody', {}, LENGTHS.map((n) => el('tr', n === TARGET ? { class: 'is-target' } : {}, el('th', { scope: 'row' }, n.toLocaleString('en-US')), cells.get(n).slow, cells.get(n).fast))))),
      result);
    const fail = (why) => { result.replaceChildren(el('p', {}, `The programs could not run here (${why}).`), el('button', { class: 'btn', type: 'button', onclick: () => run(guess) }, 'Try again')); };

    let perPair = 0, million = 0;
    stop = work({ time: true }, (data) => {
      if (data.who) {
        if (data.who === 'slow') perPair = data.ms / (data.n * data.n); else if (data.n === MEASURED_FAST) million = data.ms;
        const cell = cells.get(data.n)?.[data.who];
        if (cell) cell.textContent = measured(data.ms);
        return;
      }
      const slowAt = (n) => estimated(perPair * n * n);
      for (const n of LENGTHS) if (n > MEASURED_SLOW) cells.get(n).slow.textContent = slowAt(n);
      cells.get(TARGET).fast.textContent = fastGuess(million);
      finish(guess, slowAt(TARGET), fastGuess(million));
    }, fail);

    function finish(said, slow, fast) {
      const right = said.slice(0, -1).toLowerCase(), was = slow.match(/second|minute|hour|day/)[0];
      const device = matchMedia('(pointer: coarse) and (max-width: 900px)').matches ? 'phone' : 'computer';
      const link = new URL(pageHref('both-correct'), location.href);
      if (site()) link.searchParams.set('ref', 'share');   // so the visit counts show what sharing brings
      const words = `Two correct programs, same tests passed. On my ${device}, 10 million items take one of them ${fast} and the other ${slow}.\n\nWhich one did AI write for you?`;
      const copy = copyButton(() => `${words}\n${link.href}`, 'Copy your result');
      if (!navigator.share) copy.className = 'btn btn-primary copy-btn';
      const share = navigator.share ? el('button', { class: 'btn btn-primary', type: 'button', onclick: () => navigator.share({ text: words, url: link.href }).catch(() => {}) }, 'Share your result') : null;
      result.replaceChildren(
        el('p', { class: 'bc-verdict' }, 'On this ', device, ', 10 million items take Program\u00a0B ', el('strong', {}, fast), '. Program\u00a0A needs ', el('strong', { class: 'is-slow' }, slow), '.'),
        el('p', { class: 'bc-said' }, right === was ? `You guessed ${said.toLowerCase()}, and you were right.` : `You guessed ${said.toLowerCase()}.`),
        el('div', { class: 'bc-actions copy-host' }, share, copy, el('button', { class: 'btn btn-quiet btn-sm', type: 'button', onclick: () => run(said) }, icon('retry'), 'Run again')));
    }
  }
  ask();
  return () => stop();
}

/** Every comparison as a dot: a triangle for Program A, one row for Program B. */
function startWhy(host) {
  const MAX = 24, GAP = 10, WIDE = MAX * 1.5;   // room beside the dots keeps the figure low
  const input = el('input', { type: 'range', min: 2, max: MAX, value: 12, id: 'bc-n' });
  const label = el('label', { for: 'bc-n' }), a = el('div', { class: 'bc-work' }), b = el('div', { class: 'bc-work' });
  const dots = (points, rows) => svg('svg', { viewBox: `0 0 ${WIDE * GAP} ${rows * GAP}`, 'aria-hidden': 'true' }, points.map(([x, y]) => svg('circle', { cx: (x + 0.5) * GAP, cy: (y + 0.5) * GAP, r: 3.4 })));
  const draw = () => {
    const n = Number(input.value), pairs = [];
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) pairs.push([j - 1, i]);
    label.textContent = `${n} items`;
    a.replaceChildren(el('p', {}, el('strong', {}, 'Program A: '), `${pairs.length} ${pairs.length === 1 ? 'comparison' : 'comparisons'}`), dots(pairs, MAX - 1));
    b.replaceChildren(el('p', {}, el('strong', {}, 'Program B: '), `${n} lookups`), dots(Array.from({ length: n }, (_, i) => [i, 0]), 1));
  };
  input.addEventListener('input', draw);
  draw();
  host.replaceChildren(el('figure', { class: 'bc-why' }, el('div', { class: 'bc-slide' }, label, input), a, b));
}

/** @returns {{ node: HTMLElement, destroy: () => void }} */
export function renderBothCorrect() {
  const node = bothCorrectArticle(), at = (id) => node.querySelector(`#${id}`);
  const stops = [startTests(at('bc-tests')), startRun(at('bc-run'))];
  startWhy(at('bc-why'));
  const pairs = [...node.querySelectorAll('.bc-pair')];
  at('bc-lang').append(segmented({ label: 'Language of the code', value: 'js', options: [{ value: 'js', label: 'JavaScript' }, { value: 'py', label: 'Python' }], onChange: (lang) => pairs.forEach((p) => { p.hidden = p.dataset.lang !== lang; }) }));
  return { node, destroy: () => stops.forEach((stop) => stop()) };
}
