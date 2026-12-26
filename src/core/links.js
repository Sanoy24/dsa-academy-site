// Addresses. Content and views always write links as "#<page>". On the public site each page has
// its own address, so search engines can index it: there `window.dsaSite` is set by the page
// (tools/site/build.mjs) and "#two-pointers" becomes "<base>two-pointers/". Anywhere else (the
// artifact, the local server) the hash is the address.

/** @returns {{ base: string, page: string } | null} */
export const site = () => globalThis.dsaSite ?? null;

/** @param {string} id  a route: "home", "practice" or a chapter id */
export const pageHref = (id) => { const s = site(); return s ? s.base + (id === 'home' ? '' : `${id}/`) : `#${id}`; };

/** Every link passes through here (core/dom.js). Places inside a page (#s-…, #pr-…) stay as they are. */
export const toHref = (href) => (site() && /^#(?!s-|pr-)[\w-]+$/.test(href) ? pageHref(href.slice(1)) : href);
