"""Generates src/playground/starters.js: the editor's starting code for every practice problem
with tests. Run after chapter problems change:  python -I tools/build-starters.py

The starter keeps the top-level code that the brute force and the optimized solution share (test
helpers, node classes, given routines) and replaces what the reader has to write with stubs.
Each starter is checked: alone it fails the tests, and completed with the reference it passes."""
import ast, builtins, contextlib, io, json, pathlib, subprocess, sys, tempfile

root = pathlib.Path(__file__).resolve().parent.parent
DUMP = """
import { readdirSync, writeFileSync } from 'node:fs'; import { pathToFileURL } from 'node:url'; import { join } from 'node:path';
const dir = process.argv[1], out = [];
for (const f of readdirSync(dir).sort()) {
  const c = (await import(pathToFileURL(join(dir, f)).href)).default;
  out.push(...c.problems, c.assessment.masteryChallenge);
}
for (const f of ['form-a.js', 'form-b.js']) out.push(...(await import(pathToFileURL(join(dir, '../exam', f)).href)).default.problems);
writeFileSync(process.argv[2], JSON.stringify(out));
"""


def problems():
    with tempfile.TemporaryDirectory() as tmp:
        out = pathlib.Path(tmp) / "p.json"
        subprocess.run(["node", "--input-type=module", "-e", DUMP, str(root / "src/content/chapters"), str(out)], check=True)
        return json.loads(out.read_text(encoding="utf-8"))


def names_of(node):
    if isinstance(node, (ast.FunctionDef, ast.ClassDef)):
        return [node.name]
    if isinstance(node, (ast.Assign, ast.AnnAssign)):
        targets = node.targets if isinstance(node, ast.Assign) else [node.target]
        return [n.id for t in targets for n in ast.walk(t) if isinstance(n, ast.Name)]
    if isinstance(node, (ast.Import, ast.ImportFrom)):
        return [(a.asname or a.name).split(".")[0] for a in node.names]
    return []


def used(node):
    """Free names an expression or statement reads (lambda parameters and walrus targets excluded)."""
    bound = {a.arg for n in ast.walk(node) if isinstance(n, ast.arguments) for a in n.args}
    bound |= {n.id for n in ast.walk(node) if isinstance(n, ast.Name) and isinstance(n.ctx, ast.Store)}
    return {n.id for n in ast.walk(node) if isinstance(n, ast.Name) and isinstance(n.ctx, ast.Load)} - bound - set(dir(builtins))


def first_line(node):
    return min([node.lineno] + [d.lineno for d in getattr(node, "decorator_list", [])])


def segment(lines, node):
    start = first_line(node) - 1
    while start > 0 and lines[start - 1].startswith("#"):
        start -= 1
    return "\n".join(lines[start:node.end_lineno])


def header(lines, fn):
    return "\n".join(lines[first_line(fn) - 1:first_line(fn.body[0]) - 1]).rstrip() or lines[fn.lineno - 1].split(":")[0] + ":"


def stub(lines, node):
    if isinstance(node, ast.FunctionDef):
        pad = " " * (node.col_offset + 4)
        return f"{header(lines, node)}\n{pad}pass  # your code here"
    methods = [n for n in node.body if isinstance(n, ast.FunctionDef) and (n.name == "__init__" or not n.name.startswith("_"))]
    body = "\n\n".join(stub(lines, m) for m in methods) or "    pass  # your code here"
    return f"{lines[node.lineno - 1]}\n{body}"


def passes(code, tests):
    ns = {"__name__": "__main__"}
    with contextlib.redirect_stdout(io.StringIO()):
        try:
            exec(code, ns)
            for t in tests:
                v = eval(t["input"], ns)
                if not (repr(v) == t["expected"] or eval(t["expected"], dict(ns)) == v):
                    return False
        except BaseException:
            return False
    return True


def starter(p, fail):
    code = p["optimized"]["code"]
    lines = code.split("\n")
    body = ast.parse(code).body
    brute = {ast.dump(n) for n in ast.parse(p["bruteForce"]["code"]).body}
    defined = {name: n for n in body for name in names_of(n)}
    shared = [n for n in body if ast.dump(n) in brute and names_of(n)]
    wanted = set().union(*(used(ast.parse(t["input"], mode="eval")) for t in p["tests"])) & set(defined)
    for n in shared:
        wanted |= used(n) & set(defined)
    shared_names = {name for n in shared for name in names_of(n)}
    targets = [n for n in body if isinstance(n, (ast.FunctionDef, ast.ClassDef)) and set(names_of(n)) & (wanted - shared_names)]
    if not targets:  # both solutions share the function under test: stub the last one the tests call
        calls = [n for n in shared if isinstance(n, (ast.FunctionDef, ast.ClassDef)) and set(names_of(n)) & wanted]
        targets = calls[-1:]
        shared = [n for n in shared if n not in targets]
    keep = [(n, segment(lines, n)) for n in shared] + [(n, stub(lines, n)) for n in targets]
    text = "\n\n".join(s for _, s in sorted(keep, key=lambda x: x[0].lineno)) + "\n"
    rest = "\n\n".join(segment(lines, n) for n in body if n not in shared and names_of(n))
    if not targets:
        fail(p["id"], "no target to stub")
    if passes(text, p["tests"]):
        fail(p["id"], "the stub already passes")
    if not passes(text + "\n" + rest, p["tests"]):
        fail(p["id"], "completed starter does not pass")
    return text


def main():
    sys.setrecursionlimit(5000)
    out, bad = {}, []
    for p in problems():
        if p.get("tests"):
            out[p["id"]] = starter(p, lambda i, why: bad.append(f"{i}: {why}"))
    if bad:
        print("\n".join(bad))
        sys.exit(f"{len(bad)} problem starters are wrong")
    js = ("// Generated by tools/build-starters.py. Do not edit by hand.\nexport default "
          + json.dumps(out, ensure_ascii=False, indent=0) + ";\n")
    (root / "src/playground/starters.js").write_text(js, encoding="utf-8", newline="\n")
    print(f"{len(out)} starters written")


main()
