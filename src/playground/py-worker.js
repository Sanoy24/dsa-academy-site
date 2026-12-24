// Classic worker that runs Python with the self-hosted Pyodide runtime. Off the main thread, so
// the page stays responsive and an infinite loop can be stopped by terminating the worker.
const VERSION = '0.28.3';
const BASE = new URL(`../vendor/pyodide/${VERSION}/`, self.location.href).href;

// Runs the reader's code, then each test in the same namespace (as tools/verify/run.py does).
const HARNESS = `
import io, json, sys, traceback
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
    res = {"error": None, "tests": [], "call": None}
    with redirect_stdout(out), redirect_stderr(out):
        try:
            exec(compile(req["code"], "solution.py", "exec"), ns)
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
                    res["call"] = _error(e)
    res["out"] = out.getvalue()
    return json.dumps(res)
`;

// The large files are fetched here first, so the page can show how far the download is, and then
// handed to Pyodide from memory so nothing is downloaded twice. Sizes are those of VERSION.
const FILES = [
  ['pyodide.asm.wasm', 8645967, 'application/wasm'],
  ['python_stdlib.zip', 2416866, 'application/zip'],
  ['pyodide-lock.json', 109732, 'application/json'],
];
const TOTAL = FILES.reduce((n, [, size]) => n + size, 0);

async function download(onProgress) {
  let got = 0;
  const realFetch = self.fetch.bind(self);
  const held = new Map();
  for (const [name, , type] of FILES) {
    const res = await realFetch(BASE + name);
    if (!res.ok) throw new Error(`${name}: HTTP ${res.status}`);
    const reader = res.body.getReader();
    const parts = [];
    for (let chunk = await reader.read(); !chunk.done; chunk = await reader.read()) {
      parts.push(chunk.value);
      got += chunk.value.length;
      onProgress(Math.min(got / TOTAL, 1), TOTAL);
    }
    held.set(BASE + name, new Blob(parts, { type }));
  }
  self.fetch = (input, init) => {
    const blob = held.get(new URL(input.url ?? input, self.location.href).href);
    return blob ? Promise.resolve(new Response(blob, { headers: { 'Content-Type': blob.type } })) : realFetch(input, init);
  };
}

let ready = null;
function load(onProgress) {
  ready ??= (async () => {
    await download(onProgress);
    importScripts(`${BASE}pyodide.js`);
    const py = await self.loadPyodide({ indexURL: BASE });
    py.runPython(HARNESS);
    return py;
  })();
  return ready;
}

self.onmessage = async ({ data }) => {
  const { id, code, tests, call } = data;
  try {
    let last = 0;
    const py = await load((done, total) => {
      if (Date.now() - last < 300 && done < 1) return;
      last = Date.now();
      self.postMessage({ id, progress: done, total });
    });
    self.postMessage({ id, ready: true });
    const run = py.globals.get('_run');
    const json = run(JSON.stringify({ code, tests, call }));
    run.destroy();
    self.postMessage({ id, result: JSON.parse(json) });
  } catch (e) {
    // A load failure, or a crash that leaves the interpreter unusable (stack overflow, memory).
    self.postMessage({ id, fatal: String(e?.message || e) });
  }
};
