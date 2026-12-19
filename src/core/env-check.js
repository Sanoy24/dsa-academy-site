// Environment check: tests each platform feature the app depends on.
// Results go to the UI and to window.__envResults (read by tools / Playwright).
const withTimeout = (p, ms, label) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error(`${label} timed out after ${ms / 1000}s`)), ms))]);

const CHECKS = [
  ['JavaScript modules from own files', async () => 'main.js and its imports loaded'],
  ['Stylesheet from own files', async () => {
    const v = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();
    if (!v) throw new Error('tokens.css did not apply');
    return 'tokens.css applied';
  }],
  ['Lazy chapter loading (dynamic import)', async () => {
    const m = await import('../content/probe-chapter.js');
    if (!m.default?.probe) throw new Error('module loaded without its data');
    return 'chapter modules can load on demand';
  }],
  ['Fetching own data files', async () => {
    const r = await fetch(new URL('../data/probe.json', import.meta.url));
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const j = await r.json();
    if (!j.probe) throw new Error('unexpected body');
    return 'JSON files can be fetched';
  }],
  ['Web Worker from own file', async () => {
    const w = new Worker(new URL('./probe-worker.js', import.meta.url));
    const reply = await withTimeout(new Promise((res, rej) => { w.onmessage = (e) => res(e.data); w.onerror = (e) => rej(new Error(e.message || 'worker error')); w.postMessage(21); }), 5000, 'worker');
    w.terminate();
    if (reply !== 42) throw new Error('wrong reply');
    return 'Python can run off the main thread';
  }],
  ['WebAssembly (needed by Pyodide)', async () => {
    const bytes = new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0]);
    await WebAssembly.instantiate(await WebAssembly.compile(bytes));
    return 'compiling wasm is allowed';
  }],
  ['Browser storage', async () => {
    localStorage.setItem('__dsa_probe', '1');
    const ok = localStorage.getItem('__dsa_probe') === '1';
    localStorage.removeItem('__dsa_probe');
    if (!ok) throw new Error('read-back failed');
    return 'local progress cache works';
  }],
  ['Synced progress (artifact database)', async () => {
    if (!window.claude?.use) throw new Error('not running inside the claude.ai viewer');
    const db = await withTimeout(window.claude.use('db'), 20000, 'db');
    if (!db) throw new Error('unavailable here (signed out or not granted); browser storage will be used');
    return 'progress can sync across devices';
  }],
  ['Viewer identity', async () => {
    if (!window.claude?.use) throw new Error('not running inside the claude.ai viewer');
    const user = await withTimeout(window.claude.use('user'), 20000, 'user');
    if (!user) throw new Error('unavailable here');
    const id = await user.id();
    if (!id) throw new Error('no id');
    return 'a private per-person progress record is possible';
  }],
];

export async function runEnvChecks(addRow) {
  const results = (window.__envResults = {});
  await Promise.all(CHECKS.map(async ([name, fn]) => {
    const set = addRow(name);
    try { const msg = await fn(); results[name] = { ok: true, msg }; set('ok', msg); }
    catch (e) { const msg = e?.message || String(e); results[name] = { ok: false, msg }; set('fail', msg); }
  }));
  window.__envDone = true;
  return results;
}
