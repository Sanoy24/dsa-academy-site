// Classic worker that runs Python with the Pyodide runtime. Off the main thread, so
// the page stays responsive and an infinite loop can be stopped by terminating the worker.
const VERSION = '0.28.3';
// The same files from two places. The public CDN is far faster; the copy shipped with the course is
// used where the CDN is blocked (a strict content policy) or cannot be reached.
// This file's own address. Started from another origin, it runs inside a blob: (see runner.js).
const HERE = self.dsaWorkerUrl ?? self.location.href;
const CDN = `https://cdn.jsdelivr.net/pyodide/v${VERSION}/full/`;
const LOCAL = new URL(`../vendor/pyodide/${VERSION}/`, HERE).href;

// Runs the reader's code, then each test in the same namespace (as tools/verify/run.py does).
const HARNESS = `
import ast, io, json, sys, traceback
from contextlib import redirect_stdout, redirect_stderr

class _Out(io.StringIO):
    def write(self, s):
        room = 20000 - self.tell()
        if room > 0:
            super().write(s[:room])
            if len(s) > room:
                super().write("\\n... output cut off")
        return len(s)

def _error(e):
    if isinstance(e, SyntaxError):
        return "".join(traceback.format_exception_only(type(e), e)).strip()
    frames = [f for f in traceback.extract_tb(e.__traceback__) if f.filename == "solution.py"]
    lines = [f"line {f.lineno}, in {f.name}" for f in frames[-4:]]
    return "\\n".join(lines + ["".join(traceback.format_exception_only(type(e), e)).strip()])

def _short(v):
    s = repr(v)
    return s if len(s) <= 400 else s[:400] + " ..."

def _run(payload):
    req = json.loads(payload)
    sys.setrecursionlimit(3000)
    out, ns = _Out(), {"__name__": "__main__"}
    res = {"error": None, "tests": [], "call": None, "callError": False, "value": None}
    with redirect_stdout(out), redirect_stderr(out):
        try:
            tree, last = ast.parse(req["code"], "solution.py"), None
            if req.get("echo") and tree.body and isinstance(tree.body[-1], ast.Expr):
                last = compile(ast.Expression(tree.body.pop().value), "solution.py", "eval")
            exec(compile(tree, "solution.py", "exec"), ns)
            if last:
                v = eval(last, ns)
                if v is not None:
                    res["value"] = _short(v)
        except BaseException as e:
            res["error"] = _error(e)
        else:
            for t in req.get("tests") or []:
                try:
                    v = eval(t["input"], ns)
                    ok = repr(v) == t["expected"] or bool(eval(t["expected"], dict(ns)) == v)
                    res["tests"].append({"ok": ok, "got": _short(v)})
                except BaseException as e:
                    res["tests"].append({"ok": False, "got": _error(e)})
            if req.get("call"):
                try:
                    res["call"] = _short(eval(req["call"], ns))
                except BaseException as e:
                    res["call"], res["callError"] = _error(e), True
    res["out"] = out.getvalue()
    return json.dumps(res)
`;

// The large files are downloaded here first (resumable, kept in the Cache API: see download.js), so
// the page can show how far it is, and then handed to Pyodide from memory. Sizes are those of VERSION.
const FILES = [
  ['pyodide.asm.wasm', 8645967, 'application/wasm'],
  ['python_stdlib.zip', 2416866, 'application/zip'],
  ['pyodide-lock.json', 109732, 'application/json'],
];
const TOTAL = FILES.reduce((n, [, size]) => n + size, 0);
const CACHE = `dsa-pyodide-${VERSION}`;

async function openCache() {
  try {
    for (const name of await caches.keys()) if (name.startsWith('dsa-pyodide-') && name !== CACHE) await caches.delete(name);
    return await caches.open(CACHE);
  } catch {
    return null; // no storage here: the download still retries, but is not kept
  }
}

async function download(base, tries, onProgress, onRetry) {
  const cache = await openCache();
  let got = 0;
  const held = new Map();
  for (const [name, size, type] of FILES) {
    try {
      const pieces = await self.resumableDownload(base + name, size, {
        cache,
        tries,
        onBytes: (n) => { got += n; onProgress(got / TOTAL, TOTAL); },
        onRetry,
      });
      held.set(base + name, new Blob(pieces, { type }));
    } catch (e) {
      throw Object.assign(e, { download: true, kept: cache != null });
    }
  }
  const realFetch = self.fetch.bind(self);
  self.fetch = (input, init) => {
    const blob = held.get(new URL(input.url ?? input, HERE).href);
    return blob ? Promise.resolve(new Response(blob, { headers: { 'Content-Type': blob.type } })) : realFetch(input, init);
  };
}

let ready = null;
function load(onProgress, onRetry) {
  ready ??= (async () => {
    importScripts(new URL('./download.js', HERE).href);
    let base = CDN;
    try {
      await download(CDN, 3, onProgress, onRetry);
    } catch (e) {
      console.warn(`CDN download failed, using the course's own copy (${e.message})`);
      base = LOCAL;
      await download(LOCAL, undefined, onProgress, onRetry);
    }
    // Outside the try below: failing to fetch this script says nothing about the saved pieces.
    importScripts(`${base}pyodide.js`);
    try {
      const py = await self.loadPyodide({ indexURL: base });
      py.runPython(HARNESS);
      return py;
    } catch (e) {
      // In case a saved piece is damaged, the next run downloads afresh.
      try { await caches.delete(CACHE); } catch { /* nothing saved */ }
      throw e;
    }
  })();
  return ready;
}

self.onmessage = async ({ data }) => {
  const { id, code, tests, call, echo } = data;
  try {
    let last = 0;
    let fraction = 0;
    const py = await load((done, total) => {
      fraction = done;
      if (Date.now() - last < 300 && done < 1) return;
      last = Date.now();
      self.postMessage({ id, progress: done, total });
    }, () => self.postMessage({ id, progress: fraction, total: TOTAL, retrying: true }));
    self.postMessage({ id, ready: true });
    const run = py.globals.get('_run');
    const json = run(JSON.stringify({ code, tests, call, echo }));
    run.destroy();
    self.postMessage({ id, result: JSON.parse(json) });
  } catch (e) {
    // A load failure, or a crash that leaves the interpreter unusable (stack overflow, memory).
    self.postMessage({ id, fatal: String(e?.message || e), download: e?.download, kept: e?.kept });
  }
};
