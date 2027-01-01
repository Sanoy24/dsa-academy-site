"""How many slow solutions pass their own problem's tests? The number on the "Both programs are correct" page.
Counts the problems whose brute force has a different stated time from the optimized solution, and runs
the brute force on every test, with 8 seconds in all per problem.
Usage: python -I tools/verify/slow-passes.py [workers]"""
import concurrent.futures as cf, contextlib, io, json, os, re, subprocess, sys, tempfile, time

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
LIMIT = 8
DUMP = """
import { CHAPTERS } from './src/data/curriculum.js';
const out = [];
for (const c of CHAPTERS.filter((x) => x.kind === 'lesson')) {
  const ch = (await import(`./src/content/chapters/${c.id}.js`)).default;
  for (const p of [...ch.problems, ch.assessment.masteryChallenge]) out.push({ id: p.id, tests: p.tests, slow: p.bruteForce, fast: p.optimized });
}
process.stdout.write(JSON.stringify(out));
"""

def same_cost(p):
    clean = lambda s: re.sub(r"\s+", "", s)
    return clean(p["slow"]["time"]) == clean(p["fast"]["time"])

def run_all(path):
    """In its own process, so that a solution that never ends can be stopped."""
    p = json.load(open(path, encoding="utf-8"))
    sys.setrecursionlimit(5000)
    ns = {"__name__": "x"}
    with contextlib.redirect_stdout(io.StringIO()):
        exec(p["slow"]["code"], ns)
        for t in p["tests"]:
            v = eval(t["input"], ns)
            if repr(v) != t["expected"] and eval(t["expected"], dict(ns)) != v:
                sys.exit(1)

def check(p):
    fd, path = tempfile.mkstemp(suffix=".json")
    with os.fdopen(fd, "w", encoding="utf-8") as f:
        json.dump(p, f)
    try:
        r = subprocess.run([sys.executable, "-I", os.path.abspath(__file__), "--one", path], capture_output=True, timeout=LIMIT)
        return p["id"], "passes" if r.returncode == 0 else "fails"
    except subprocess.TimeoutExpired:
        return p["id"], "too slow"
    finally:
        os.unlink(path)

if __name__ == "__main__":
    if sys.argv[1:2] == ["--one"]:
        run_all(sys.argv[2])
        sys.exit(0)
    start = time.time()
    raw = subprocess.run(["node", "--input-type=module", "-e", DUMP], cwd=ROOT, capture_output=True, check=True).stdout
    problems = json.loads(raw)
    differ = [p for p in problems if p.get("tests") and not same_cost(p)]
    workers = int(sys.argv[1]) if len(sys.argv) > 1 else max(2, (os.cpu_count() or 4) // 2)
    with cf.ThreadPoolExecutor(workers) as pool:
        results = list(pool.map(check, differ))
    passed = sum(r == "passes" for _, r in results)
    print(f"{len(problems)} problems, {len(differ)} with a slower brute force, {passed} of those pass every test ({time.time() - start:.0f} s)")
    for name, r in results:
        if r != "passes":
            print("  ", r, name)
