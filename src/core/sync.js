// Syncs progress across devices through the artifact's `db` capability, in the viewer's private
// subtree data/users/<id>/: one document per chapter plus `profile`. localStorage stays the cache
// and the whole fallback: outside claude.ai, or signed out, nothing here runs.
// Each document holds its record as a JSON string, so ids never become database field names.

const WAIT = 1500;       // batch quick changes into one write
const RETRY = 30_000;

let status = 'local';    // 'local' | 'connecting' | 'synced' | 'error'
const listeners = new Set();
export const syncStatus = () => status;
export function onSyncStatus(fn) { listeners.add(fn); return () => listeners.delete(fn); }
function setStatus(s) { if (s !== status) { status = s; listeners.forEach((fn) => fn(s)); } }

/**
 * @param {{ snapshot: () => object, applyRemote: (s: object) => void, subscribe: (fn: () => void) => void }} store
 */
export async function startSync(store) {
  if (!window.claude?.use) return;
  setStatus('connecting');
  let col;
  try {
    const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
    const uid = db && user ? await user.id() : null;
    if (!uid) return setStatus('local');
    col = db.collection(`data/users/${uid}`);
  } catch (e) { console.warn('sync unavailable', e); return setStatus('local'); }

  const remote = new Map();   // document id → JSON string last seen or written
  let ready = false, timer = null, pushing = false, again = false;

  const documents = () => {
    const { chapters, days, sessions, last, updatedAt, resetAt } = store.snapshot();
    const docs = new Map(Object.entries(chapters).map(([id, rec]) => [`ch-${id}`, stable(rec)]));
    docs.set('profile', stable({ days, sessions, last, updatedAt, resetAt }));
    return docs;
  };

  const schedule = (ms = WAIT) => { clearTimeout(timer); timer = setTimeout(push, ms); };

  async function push() {
    if (!ready) return;
    if (pushing) { again = true; return; }
    pushing = true;
    try {
      const docs = documents();
      for (const [id, json] of docs) {
        if (remote.get(id) === json) continue;
        await col.doc(id).set({ json });
        remote.set(id, json);
      }
      for (const id of [...remote.keys()]) {
        if (docs.has(id)) continue;   // gone locally: only a reset removes a chapter
        await col.doc(id).delete();
        remote.delete(id);
      }
      setStatus('synced');
    } catch (e) {
      console.warn('sync write failed', e);
      setStatus('error');
      schedule(RETRY);
    }
    pushing = false;
    if (again) { again = false; schedule(); }
  }

  col.limit(1000).onSnapshot((snap) => {
    if (snap.metadata.fromCache) return;   // wait for the server before writing anything
    const incoming = { v: 1, chapters: {}, days: {}, sessions: {}, last: null, updatedAt: 0, resetAt: 0 };
    remote.clear();
    for (const d of snap.docs) {
      try {
        const { json } = d.data();
        const value = JSON.parse(json);
        remote.set(d.id, stable(value));
        if (d.id === 'profile') Object.assign(incoming, value);
        else if (d.id.startsWith('ch-')) incoming.chapters[d.id.slice(3)] = value;
      } catch (e) { console.warn('skipped a damaged progress document', d.id, e); }
    }
    ready = true;
    setStatus('synced');
    store.applyRemote(incoming);
    schedule();
  }, (e) => { console.warn('sync read failed', e); setStatus('error'); });

  store.subscribe(() => schedule());
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && timer) { clearTimeout(timer); push(); } });
}

/** JSON with sorted keys, so equal records compare equal whatever order they were built in. */
function stable(value) {
  return JSON.stringify(value, (_, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v));
}
