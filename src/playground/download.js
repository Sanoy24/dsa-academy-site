// Resumable download for the Python runtime. Each file is read in pieces with range requests and
// every finished piece is saved in the Cache API, so a dropped or stalled connection, or a closed
// tab, continues where it stopped. A classic script (the worker loads it with importScripts).
(() => {
  const PIECE = 512 * 1024;

  const join = (arrays, length) => {
    const all = new Uint8Array(length);
    let at = 0;
    for (const a of arrays) { all.set(a, at); at += a.length; }
    return all;
  };

  /**
   * @param {string} url
   * @param {number} size exact size of the file in bytes
   * @param {{ cache?: Cache|null, onBytes: (n: number) => void, onRetry?: () => void,
   *           stallMs?: number, tries?: number, pause?: (failures: number) => Promise<void>, piece?: number }} opts
   *   It gives up after `tries` attempts in a row that bring no new bytes.
   * @returns {Promise<Uint8Array[]>} the file as consecutive pieces
   */
  async function resumableDownload(url, size, {
    cache = null, onBytes, onRetry, stallMs = 30_000, tries = 6, piece = PIECE,
    pause = (n) => new Promise((done) => setTimeout(done, 1000 * 2 ** (n - 1))),
  }) {
    const pieces = [];
    const key = (i) => `${url}?piece=${i}`;
    const endOfPiece = () => Math.min((pieces.length + 1) * piece, size);
    let have = 0;

    // What an earlier visit saved.
    while (cache && have < size) {
      let saved;
      try { saved = await (await cache.match(key(pieces.length)))?.arrayBuffer(); } catch { break; }
      if (saved?.byteLength !== endOfPiece() - have) break;
      pieces.push(new Uint8Array(saved));
      have += saved.byteLength;
      onBytes(saved.byteLength);
    }

    // Bytes of the unfinished piece stay here between attempts.
    let part = [];
    let partLength = 0;
    async function accept(bytes) {
      while (bytes.length && have < size) {
        const take = Math.min(bytes.length, endOfPiece() - have);
        part.push(bytes.subarray(0, take));
        partLength += take;
        have += take;
        onBytes(take);
        bytes = bytes.subarray(take);
        if (have < endOfPiece()) continue;
        const whole = join(part, partLength);
        const index = pieces.push(whole) - 1;
        part = [];
        partLength = 0;
        // Saving is a bonus: a full or blocked cache must not stop the download.
        try { await cache?.put(key(index), new Response(whole)); } catch { /* not saved */ }
      }
    }

    let failures = 0;
    while (have < size) {
      const before = have;
      const abort = new AbortController();
      let timer;
      const watch = () => { clearTimeout(timer); timer = setTimeout(() => abort.abort(), stallMs); };
      let problem = null;
      try {
        watch();
        const res = await fetch(url, { headers: { Range: `bytes=${have}-${endOfPiece() - 1}` }, cache: 'no-store', signal: abort.signal });
        if (res.status !== 206 && res.status !== 200) throw new Error(`HTTP ${res.status}`);
        // A server that ignores Range sends the whole file: skip what is already here.
        let skip = res.status === 200 ? have : 0;
        const reader = res.body.getReader();
        for (let chunk = await reader.read(); !chunk.done; chunk = await reader.read()) {
          watch();
          const skipped = Math.min(skip, chunk.value.length);
          skip -= skipped;
          await accept(chunk.value.subarray(skipped));
        }
      } catch (e) {
        problem = e;
      }
      clearTimeout(timer);
      if (have >= size) break;
      if (have > before && !problem) { failures = 0; continue; }
      failures = have > before ? 1 : failures + 1;
      if (failures >= tries) throw new Error(`${url.split('/').pop()}: ${problem?.name === 'AbortError' ? 'the connection stalled' : problem?.message ?? 'no data arrived'}`);
      onRetry?.();
      await pause(failures);
    }
    return pieces;
  }

  self.resumableDownload = resumableDownload;
})();
