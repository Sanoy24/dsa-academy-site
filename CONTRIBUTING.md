# Contributing

The most useful thing you can send is a mistake you found: a wrong claim, a proof with a gap, code that fails on some input, or an explanation that lost you.

## Reporting a problem

[Open an issue](https://github.com/Sanoy24/dsa-academy-site/issues/new/choose) and pick the form that fits. Two things make a report quick to act on:

- **The address of the page**, and the section or problem title.
- **Something concrete.** For code, the input that fails and what it should return. For an explanation, the sentence where you got lost.

"I didn't understand this" is a valid report. If one reader is stuck, others are too.

## Sending a fix

Send pull requests to `main`. Never change `gh-pages`: it is generated.

| To change | Edit |
| --- | --- |
| A lesson | `src/content/chapters/<name>.js`, where the name is the last part of the page address |
| The order of chapters | `src/data/curriculum.js` |
| An interactive figure | `src/visualizers/` |
| Colors, spacing or type | `src/styles/` |

Releases are made from a separate working copy and replace the files here. An accepted pull request is therefore applied by hand and closed, not merged with the button. Keep it small, and open an issue first for anything larger than a fix.

If you'd rather not write code, put the fix in an issue instead.

### Try your change

1. Run `python -m http.server 8000` in the repository and open <http://localhost:8000>.
2. Run `node tools/check.mjs` (Node 24). It checks the curriculum and the structure of every lesson.
3. If you changed Python in a lesson, run it. The output must match what the lesson says.
4. If you changed a practice problem, also run `node tools/build-index.mjs` and `python -I tools/build-starters.py`.

[AGENTS.md](AGENTS.md) has the full set of rules, for people and coding agents alike.

## Suggesting something new

Open an issue before writing anything long. The order of chapters is deliberate, since each one uses only what came before it, so say where the topic would fit and what it builds on.

## License of contributions

Fixes you send are published under the same terms as the rest: [MIT](LICENSE) for code, [CC BY-NC-SA 4.0](LICENSE-CONTENT) for lesson text.

Everyone here follows the [code of conduct](CODE_OF_CONDUCT.md).
