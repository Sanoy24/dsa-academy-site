<div align="center">

<a href="https://sanoy24.github.io/dsa-academy-site/"><img src="favicon.svg" width="88" alt="DSA Mastery Academy logo"></a>

# DSA Mastery Academy

**Learn algorithms by watching them think.**<br>
A free, interactive data structures and algorithms course in Python, from how memory works to full mock interviews.

[![Check](https://github.com/Sanoy24/dsa-academy-site/actions/workflows/check.yml/badge.svg)](https://github.com/Sanoy24/dsa-academy-site/actions/workflows/check.yml)
[![Chapters](https://img.shields.io/badge/chapters-100-f0b34a)](#whats-in-it)
[![Code: MIT](https://img.shields.io/badge/code-MIT-6fc59d)](LICENSE)
[![Text: CC BY-NC-SA 4.0](https://img.shields.io/badge/text-CC%20BY--NC--SA%204.0-6fc59d)](LICENSE-CONTENT)
[![Corrections welcome](https://img.shields.io/badge/corrections-welcome-8fc6ea)](CONTRIBUTING.md)

**[Start the course](https://sanoy24.github.io/dsa-academy-site/intro-to-dsa/)** · [Roadmap](https://sanoy24.github.io/dsa-academy-site/roadmap/) · [Practice problems](https://sanoy24.github.io/dsa-academy-site/practice/) · [Report a mistake](https://github.com/Sanoy24/dsa-academy-site/issues/new/choose)

<a href="https://sanoy24.github.io/dsa-academy-site/two-pointers/"><picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/visualizer-dark.png">
  <img src="docs/visualizer-light.png" alt="Stepping through Container With Most Water: the bars, every pair ruled out so far, the reason for this move, and the current line of code">
</picture></a>

</div>

One step of Container With Most Water. The dashed cells are the pairs this move rules out, and the caption says why none of them can win.

## Why this course

Each chapter starts from first principles, justifies every complexity it claims, and uses counterexamples to show why the tempting wrong answer fails.

There is no account, nothing to install and nothing to pay.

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

## Where to start

- **New to algorithms:** begin with [What DSA Is and How to Learn It](https://sanoy24.github.io/dsa-academy-site/intro-to-dsa/) and go in order. You only need basic Python.
- **You have one goal:** pick it on the [roadmap](https://sanoy24.github.io/dsa-academy-site/roadmap/), and it shows what to read first.
- **You have an interview soon:** follow the [core path](https://sanoy24.github.io/dsa-academy-site/roadmap/?to=core), then try a [timed mock interview](https://sanoy24.github.io/dsa-academy-site/interview/).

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
tools/           checks, and scripts that rebuild the generated files
```

- **Chapters are data, not markup.** A chapter never contains HTML, so all 100 share one design and one set of checks.
- **Visualizers are generators.** Most algorithms yield their steps to one shared player, which keeps them all, so you can step backwards as easily as forwards.
- **Python runs in a Web Worker** through [Pyodide](https://pyodide.org). An endless loop is stopped after 15 seconds and never freezes the page.
- **Every page is readable before any script loads.** The published HTML already holds the full lesson, and the app takes over in place.

`main` holds the source. The published site is generated from it and lives on the [`gh-pages`](https://github.com/Sanoy24/dsa-academy-site/tree/gh-pages) branch.

## For AI assistants and scripts

[`llms.txt`](https://sanoy24.github.io/dsa-academy-site/llms.txt) explains the course and lists every lesson. Add `index.md` to a lesson's address to get it as Markdown, for example [`/two-pointers/index.md`](https://sanoy24.github.io/dsa-academy-site/two-pointers/index.md). It includes each problem's hints, solutions and proof.

| | |
| --- | --- |
| [`course.json`](https://sanoy24.github.io/dsa-academy-site/course.json) | Every lesson with its prerequisites, and every pattern with the signal that suggests it |
| [`problems.json`](https://sanoy24.github.io/dsa-academy-site/problems.json) | All 650 problems with level, patterns and address |

To work on the code with an agent, see [AGENTS.md](AGENTS.md).

## Privacy

Progress is saved in your browser, and **Progress → Backup** moves it to another device. The site counts visits anonymously with [GoatCounter](https://www.goatcounter.com), without cookies. [`src/core/stats.js`](src/core/stats.js) holds everything that is sent, and the [Progress page](https://sanoy24.github.io/dsa-academy-site/dashboard/) has a switch to turn it off.

## Support

The course is free, with no ads and nothing locked. If it helped you, you can [sponsor it on GitHub](https://github.com/sponsors/Sanoy24), once or monthly. Starring the repository and reporting mistakes help too.

## Contributing

Found a mistake, an unclear explanation or a bug? [Open an issue](https://github.com/Sanoy24/dsa-academy-site/issues/new/choose). Corrections to the lessons are especially welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) for how to send one, and please follow the [code of conduct](CODE_OF_CONDUCT.md). Report security problems [privately](SECURITY.md).

## License

- **Code:** [MIT](LICENSE). This covers the app and the Python examples and solutions inside the lessons, so you can use them in your own projects.
- **Lessons:** [CC BY-NC-SA 4.0](LICENSE-CONTENT). This covers the written material in `src/content/` (explanations, problems, questions, flashcards and diagrams), wherever it also appears in this repository or on the site. You can share and adapt it if you credit DSA Mastery Academy with a link, don't use it commercially, and keep the same license.
- **Pyodide**, in `src/vendor/pyodide/`, is a separate project under the [Mozilla Public License 2.0](https://github.com/pyodide/pyodide/blob/main/LICENSE).

To cite the course, use "Cite this repository" at the top of this page.
