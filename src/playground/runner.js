// One shared Python worker. Runs queue up; a run that takes too long, or crashes the
// interpreter, terminates the worker and the next run starts a fresh one.
const LOAD_LIMIT = 120_000;   // first load downloads about 12 MB
const RUN_LIMIT = 15_000;

let worker = null;
let loaded = false;
let seq = 0;
let queue = Promise.resolve();

export const pythonLoaded = () => loaded;

function stop() {
  worker?.terminate();
  worker = null;
  loaded = false;
}

/**
 * @param {{ code: string, tests?: {input: string, expected: string}[], call?: string }} job
 * @param {(phase: 'loading'|'running') => void} [onPhase]
 * @returns {Promise<{ error: string|null, out: string, tests: {ok: boolean, got: string}[], call: string|null }>}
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
    try { worker ??= new Worker(new URL('./py-worker.js', import.meta.url)); } catch (e) { fail(`Python cannot start here (${e.message}). Copy the code and run it on your computer.`); return; }
    onPhase?.(loaded ? 'running' : 'loading');
    timer = setTimeout(() => fail(loaded ? 'Stopped: the run took too long. Look for a loop that never ends.' : 'Python did not finish loading. Check your connection and try again, or copy the code and run it on your computer.'), loaded ? RUN_LIMIT : LOAD_LIMIT);
    worker.onerror = (e) => fail(`Python cannot run here (${e.message || 'the worker failed to load'}). Copy the code and run it on your computer.`);
    worker.onmessage = ({ data }) => {
      if (data.id !== id) return;
      if (data.fatal) return fail(loaded ? `The interpreter crashed: ${data.fatal}. Very deep recursion is the usual cause.` : `Python cannot run here (${data.fatal}). Copy the code and run it on your computer.`);
      if (data.ready) {
        loaded = true;
        clearTimeout(timer);
        timer = setTimeout(() => fail('Stopped after 15 seconds. Look for a loop that never ends.'), RUN_LIMIT);
        onPhase?.('running');
        return;
      }
      clearTimeout(timer);
      resolve(data.result);
    };
    worker.postMessage({ id, ...job });
  });
}
