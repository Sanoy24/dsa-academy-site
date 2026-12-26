# DSA Mastery Academy

A data structures and algorithms course that runs in your browser. 100 chapters in Python, from how memory works to full mock interviews.

**[Open the course](https://sanoy24.github.io/dsa-academy-site/)** · [Roadmap](https://sanoy24.github.io/dsa-academy-site/roadmap/) · [Practice problems](https://sanoy24.github.io/dsa-academy-site/practice/)

<p><picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/visualizer-dark.png">
  <img src="docs/visualizer-light.png" alt="Stepping through Container With Most Water: the bars, every pair ruled out so far, the reason for this move, and the current line of code">
</picture></p>

Above: one step of Container With Most Water. The dashed cells are the pairs this move rules out, and the caption says why none of them can win.

Each chapter starts from first principles, justifies every complexity it claims, and uses counterexamples to show why the tempting wrong answer fails.

## What's in it

| Part | Chapters | Covers |
| --- | ---: | --- |
| [Foundations](https://sanoy24.github.io/dsa-academy-site/roadmap/#foundations) | 11 | Memory, Big O, invariants, recursion |
| [Data structures](https://sanoy24.github.io/dsa-academy-site/roadmap/#data-structures) | 16 | Arrays, hash tables, trees, heaps, tries |
| [Core algorithms and patterns](https://sanoy24.github.io/dsa-academy-site/roadmap/#algorithms) | 22 | Sorting, binary search, two pointers, sliding window |
| [Graphs](https://sanoy24.github.io/dsa-academy-site/roadmap/#graphs) | 14 | BFS, DFS, shortest paths, spanning trees |
| [Dynamic programming](https://sanoy24.github.io/dsa-academy-site/roadmap/#dynamic-programming) | 17 | States, knapsack, string DP, optimizations |
| [Advanced topics](https://sanoy24.github.io/dsa-academy-site/roadmap/#advanced) | 11 | Number theory, segment trees, string algorithms |
| [Interview mastery](https://sanoy24.github.io/dsa-academy-site/roadmap/#interview) | 9 | Clarifying, optimizing, communicating, mock rounds |

After the lessons there is a pattern drill, mixed and timed problem sets, a final exam and a readiness report.

- **650 problems.** Each has hints that open one at a time, a brute force, an optimized solution and an argument for why it works.
- **15 interactive figures.** Step forwards and backwards, and on most of them type your own input.
- **A roadmap that plans itself.** [Pick a goal](https://sanoy24.github.io/dsa-academy-site/roadmap/?to=dijkstra), and a breadth-first search finds every chapter it builds on and puts them in order.
- **Runnable code.** Edit and run the Python in a lesson without installing anything.
- **Review.** Flashcards come back on a spaced schedule, and weak topics are picked out from your own answers.

<p><picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/editor-dark.png">
  <img src="docs/editor-light.png" width="640" alt="A lesson's code block being run: find_max on all negative numbers wrongly returns 0">
</picture></p>

There is no account. Progress is saved in your browser, and **Progress → Backup** moves it to another device. The site counts visits anonymously with [GoatCounter](https://www.goatcounter.com), without cookies, and the Progress page has a switch to turn that off.

## Run it locally

There is nothing to install or build. You need any static file server, for example Python's:

```sh
git clone --depth 1 https://github.com/Sanoy24/dsa-academy-site.git
cd dsa-academy-site
python -m http.server 8000
```

Then open <http://localhost:8000>.

## How it works

Plain JavaScript modules, CSS and HTML, with no framework and no bundler. The only things loaded from elsewhere are Pyodide and the web fonts.

```
src/
  content/       chapters as data: text, code, diagrams, problems, questions
  data/          the curriculum: order, prerequisites, patterns
  render/        turns that data into the page
  visualizers/   interactive figures
  playground/    the editor and the Python worker
  practice/ quiz/ revision/ mastery/
                 problems, questions, flashcards, exams
  core/          routing, progress, storage
  layout/ ui/ views/ home/ styles/
```

- **Chapters are data, not markup.** A chapter never contains HTML, so all 100 share one design and one set of checks.
- **Visualizers are generators.** Most algorithms yield their steps to one shared player, which keeps them all, so you can step backwards as easily as forwards.
- **Python runs in a Web Worker** through [Pyodide](https://pyodide.org). An endless loop is stopped after 15 seconds and never freezes the page.
- **Every page is readable before any script loads.** The published HTML already holds the full lesson, and the app takes over in place.

`main` holds the source. The published site is generated from it and lives on the [`gh-pages`](https://github.com/Sanoy24/dsa-academy-site/tree/gh-pages) branch.

## Support

The course is free, with no ads and nothing locked. If it helped you, you can [sponsor it on GitHub](https://github.com/sponsors/Sanoy24), once or monthly. Starring the repository and reporting mistakes help too.

## Contributing

Found a mistake, an unclear explanation or a bug? [Open an issue](https://github.com/Sanoy24/dsa-academy-site/issues/new/choose). Corrections to the lessons are especially welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) for what helps.

## License

- **Code:** [MIT](LICENSE). This covers the app and the Python examples and solutions inside the lessons, so you can use them in your own projects.
- **Lessons:** [CC BY-NC-SA 4.0](LICENSE-CONTENT). This covers the written material in `src/content/` (explanations, problems, questions, flashcards and diagrams), wherever it also appears in this repository or on the site. You can share and adapt it if you credit DSA Mastery Academy with a link, don't use it commercially, and keep the same license.
- **Pyodide**, in `src/vendor/pyodide/`, is a separate project under the [Mozilla Public License 2.0](https://github.com/pyodide/pyodide/blob/main/LICENSE).
