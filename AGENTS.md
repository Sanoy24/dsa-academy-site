# Instructions for coding agents

This is the source of [DSA Mastery Academy](https://sanoy24.github.io/dsa-academy-site/), a course that runs in the browser. To read or teach from the course, use [llms.txt](https://sanoy24.github.io/dsa-academy-site/llms.txt) and not this repository.

## Commands

```sh
python -m http.server 8000            # run the app at http://localhost:8000
node tools/check.mjs                  # check the curriculum and every lesson (Node 24)
node tools/build-index.mjs            # after changing problems: rebuild src/data/problem-index.js
python -I tools/build-starters.py     # after changing problems: rebuild src/playground/starters.js
```

There is nothing to install and no build step. Always run `node tools/check.mjs` before you finish.

## Rules

- Plain JavaScript modules only. No framework, bundler, TypeScript or package.json. Types are JSDoc.
- Lessons are data. `src/content/schema.js` defines the shape of `src/content/chapters/<id>.js`. Never put HTML in a lesson.
- Inline text supports `` `code` ``, `**bold**`, `*emphasis*`, `$math$` and `[text](#chapter-id)`. There is no TeX: write `log₂ n`, not `\log_2 n`.
- `src/data/curriculum.js` holds the order and prerequisites. Never rename a chapter id: it is an address and a key in readers' saved progress.
- Never edit generated files by hand: `src/data/problem-index.js` and `src/playground/starters.js`.
- Colors, spacing and type come from the tokens in `src/styles/tokens.css`. Reuse `src/ui/kit.js` before adding a component. Check both themes and a 360px wide screen.
- Reads and writes of `localStorage` must not break the app when storage is unavailable.

## Lesson content

- A lesson uses only what its prerequisites taught.
- Justify every complexity claim, and argue why a subtle algorithm is correct.
- Run every Python change. The output must match what the lesson says.
- In a question, the text of an option must not refer to its position ("option B"), because options are shuffled.

## Pull requests

Send them to `main`. `gh-pages` is generated. Accepted changes are applied by hand from a separate working copy, so keep each one small.
