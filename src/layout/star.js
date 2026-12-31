// The GitHub button: the course's public repository and its star count. Starring needs a GitHub
// account and happens there; this only links to it. The count comes from GitHub's public API, on the
// public site only, and is kept for an hour. Without a count the button is just the link.
import { el, icon } from '../core/dom.js';
import { site } from '../core/links.js';
import { storage } from '../core/storage.js';

const REPO = 'Sanoy24/dsa-academy-site';
const KEY = 'dsa.stars', HOUR = 3_600_000;

/** 1, 999, 1.2k, 12k: rounded down, so it never claims more stars than there are. */
export const shortCount = (n) => (n < 1000 ? String(n) : `${n < 10_000 ? Math.floor(n / 100) / 10 : Math.floor(n / 1000)}k`);

const isCount = (n) => Number.isInteger(n) && n >= 0;

/** @type {Promise<number | null> | null} one request, shared by every button */
let request = null;
async function fetchStars() {
  const kept = storage.get(KEY, null);
  if (isCount(kept?.n) && Date.now() - kept.at < HOUR) return kept.n;
  try {
    const res = await fetch(`https://api.github.com/repos/${REPO}`, { referrerPolicy: 'no-referrer', credentials: 'omit' });
    const n = res.ok ? (await res.json()).stargazers_count : null;
    if (isCount(n)) { storage.set(KEY, { n, at: Date.now() }); return n; }
  } catch { /* offline, blocked or over GitHub's limit */ }
  return isCount(kept?.n) ? kept.n : null;
}

export function starLink() {
  const count = el('span', { class: 'star-count', hidden: true });
  const link = el('a', { class: 'btn btn-quiet star-link', href: `https://github.com/${REPO}`, target: '_blank', rel: 'noopener noreferrer', title: 'Star this course on GitHub', 'aria-label': 'Star this course on GitHub' },
    icon('github'), icon('star'), count);
  if (site()) (request ??= fetchStars()).then((n) => {
    if (n == null) return;
    count.textContent = shortCount(n);
    count.hidden = false;
    link.setAttribute('aria-label', `Star this course on GitHub, ${n} ${n === 1 ? 'star' : 'stars'}`);
  });
  return link;
}
