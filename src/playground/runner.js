// One shared Python worker. Runs queue up; a run that takes too long, or crashes the
// interpreter, terminates the worker and the next run starts a fresh one.
// The first load downloads about 12 MB, which can take many minutes on a slow connection, so it
// has no total limit. The worker retries and resumes by itself (download.js); this is the backstop
// for when the worker reports nothing at all for this long.
const STALL_LIMIT = 240_000;
const RUN_LIMIT = 15_000;

let worker = null;
let loaded = false;
let seq = 0;
let queue = Promise.resolve();

export const pythonLoaded = () => loaded;

/** The public site serves these files from a CDN, and a worker must come from the page's own origin:
 *  there, a tiny local script loads the real one. */
function startWorker() {
  const url = new URL('./py-worker.js', import.meta.url);
  if (url.origin === location.origin) return new Worker(url);
  const src = `self.dsaWorkerUrl = ${JSON.stringify(url.href)}; importScripts(self.dsaWorkerUrl);`;
  return new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
}

function stop() {
  worker?.terminate();
  worker = null;
  loaded = false;
}

/**
 * @param {{ code: string, tests?: {input: string, expected: string}[], call?: string, echo?: boolean }} job  echo: return the value of a last line that is an expression, as Python's prompt does
 * @param {(phase: 'loading'|'retrying'|'running', fraction?: number, bytes?: number) => void} [onPhase]
 * @returns {Promise<{ error: string|null, out: string, tests: {ok: boolean, got: string}[], call: string|null, callError: boolean, value: string|null }>}
 *   rejects with an Error whose message can be shown to the reader.
 */
export function runPython(job, onPhase) {
  const next = queue.then(() => exec(job, onPhase));
  queue = next.catch(() => {});
  return next;
}

function exec(job, onPhase) {
  return new Promise((resolve, reject) => {
    const id = ++seq;
    let timer;
    const fail = (message) => { clearTimeout(timer); stop(); reject(new Error(message)); };
    try { worker ??= startWorker(); } catch (e) { fail(`Python cannot start here (${e.message}). Copy the code and run it on your computer.`); return; }
    onPhase?.(loaded ? 'running' : 'loading');
    const tooLong = () => fail('Stopped after 15 seconds. Look for a loop that never ends.');
    const stalled = () => fail('The Python download stopped. Check your connection and run again, or copy the code and run it on your computer.');
    timer = setTimeout(loaded ? tooLong : stalled, loaded ? RUN_LIMIT : STALL_LIMIT);
    worker.onerror = (e) => fail(`Python cannot run here (${e.message || 'the worker failed to load'}). Copy the code and run it on your computer.`);
    worker.onmessage = ({ data }) => {
      if (data.id !== id) return;
      if (data.download) return fail(`The Python download stopped (${data.fatal}). ${data.kept ? 'What arrived is saved, so running again continues from there.' : 'Check your connection and run again.'}`);
      if (data.fatal) return fail(loaded ? `The interpreter crashed: ${data.fatal}. Very deep recursion is the usual cause.` : `Python cannot run here (${data.fatal}). Copy the code and run it on your computer.`);
      if (data.progress != null) {
        clearTimeout(timer);
        timer = setTimeout(stalled, STALL_LIMIT);
        onPhase?.(data.retrying ? 'retrying' : 'loading', data.progress, data.total);
        return;
      }
      if (data.ready) {
        loaded = true;
        clearTimeout(timer);
        timer = setTimeout(tooLong, RUN_LIMIT);
        onPhase?.('running');
        return;
      }
      clearTimeout(timer);
      resolve(data.result);
    };
    worker.postMessage({ id, ...job });
  });
}
