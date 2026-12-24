// The reader's editor code, one localStorage entry per exercise. It travels in the backup file
// but not in progress state, so it is never synced.
import { storage } from './storage.js';

const PREFIX = 'dsa.code.';
const MAX_LENGTH = 200_000;   // far above any real solution; anything longer is a damaged backup

export const codeStore = (key) => PREFIX + key;

/** @returns {Record<string, string>} every saved edit, by exercise key */
export function savedCode() {
  const out = {};
  for (const k of storage.keys().filter((k) => k.startsWith(PREFIX)).sort()) {
    const code = storage.get(k);
    if (typeof code === 'string') out[k.slice(PREFIX.length)] = code;
  }
  return out;
}

/**
 * Add the backup's code where this browser has none. Different code already here is kept and
 * returned as a conflict, for the reader to decide. Malformed entries are skipped.
 * @param {unknown} incoming  the backup's `code` field (absent in old backups)
 * @returns {{ added: number, failed: number, conflicts: [string, string][] }}
 */
export function restoreCode(incoming) {
  const out = { added: 0, failed: 0, conflicts: [] };
  if (!incoming || typeof incoming !== 'object' || Array.isArray(incoming)) return out;
  for (const [key, code] of Object.entries(incoming)) {
    if (!key || typeof code !== 'string' || code.length > MAX_LENGTH) continue;
    const here = storage.get(codeStore(key));
    if (typeof here === 'string') { if (here !== code) out.conflicts.push([key, code]); }
    else if (storage.set(codeStore(key), code)) out.added++;
    else out.failed++;
  }
  return out;
}

/** The reader chose the backup's version. @returns {number} how many could not be written */
export function replaceCode(entries) {
  return entries.filter(([key, code]) => !storage.set(codeStore(key), code)).length;
}
