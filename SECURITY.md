# Security

The site is static. It has no server of its own and no accounts, and it keeps progress only in the browser. It counts visits anonymously with GoatCounter, without cookies. Python runs in the reader's own browser, inside a Web Worker.

Problems worth reporting include a way to run script on the page (for example through an imported progress file), a way for code in the editor to reach outside its worker, and a vulnerable file in `src/vendor/`.

Please use the [private report form](https://github.com/Sanoy24/dsa-academy-site/security/advisories/new) and not a public issue. Only the latest version of the site is supported.
