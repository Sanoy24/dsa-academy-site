// Browser storage adapter. Every access is wrapped: private windows, blocked site data and
// thumbnail capture can make localStorage throw or come back empty, and the app must still work.

let usable = null;

/** True when localStorage can be written and read back (checked once). */
export function storageAvailable() {
  if (usable != null) return usable;
  try {
    localStorage.setItem('__dsa_probe', '1');
    usable = localStorage.getItem('__dsa_probe') === '1';
    localStorage.removeItem('__dsa_probe');
  } catch { usable = false; }
  return usable;
}

export const storage = {
  get(key, fallback = null) {
    try { const v = localStorage.getItem(key); return v == null ? fallback : JSON.parse(v); } catch { return fallback; }
  },
  /** @returns {boolean} whether the write succeeded */
  set(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
  },
  keys() { try { return Object.keys(localStorage); } catch { return []; } },
  remove(key) { try { localStorage.removeItem(key); } catch { /* nothing to do */ } },
};
