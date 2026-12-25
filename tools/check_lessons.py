"""CI: runs every cell and every script, and checks every lesson's structure.

    python tools/check_lessons.py                 all lessons, catch-up cards and code/<module>/*.py
    python tools/check_lessons.py path/to/x.md    only these lesson files

Standard library only. The cells themselves may need NumPy.
A cell runs in the same order as in the browser (see prelude() in js/components/py-cell.js):
uses, setup, needed cells, the cell's own code, check.
"""
import datetime
import html
import json
import os
import re
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LIB = ROOT / "code" / "_lib"
CELL_TIMEOUT, SCRIPT_TIMEOUT = 60, 120
HEADINGS = ["Predict", "Play", "The idea", "Code along", "Break it", "In real models",
            "Go deeper", "Summary note", "Recall", "Resources"]
FRONT = ["id", "title", "build", "minutes", "checked", "review_after", "needs", "sources"]

ATTR = r"""\s+([\w-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'))?"""
CELL = re.compile(rf"<py-cell((?:{ATTR})*)\s*>(.*?)</py-cell>", re.S)
SCRIPT = re.compile(r"<script\b([^>]*)>(.*?)</script\s*>", re.S)
# A script, a fenced block or inline code, whichever starts first.
CODE = re.compile(r"(?P<script><script\b.*?</script\s*>)|^ {0,3}(?P<fence>`{3,}|~{3,}).*?^ {0,3}(?P=fence)[`~]*[ \t]*$"
                  r"|(?<!`)(?P<tick>`+)(?!`)(?:(?!\n[ \t]*\n).)*?(?<!`)(?P=tick)(?!`)", re.S | re.M)

# Each part is compiled under its own name, so errors name the part and use its line numbers.
DRIVER = """
import json, linecache, sys
scope = {"__name__": "__main__"}
with open(sys.argv[1], encoding="utf-8") as f:
    parts = json.load(f)
for name, source in parts:
    linecache.cache[name] = (len(source), None, source.splitlines(True), name)
    exec(compile(source, name, "exec", dont_inherit=True), scope)
"""


def attributes(text):
    return {m[1]: html.unescape(m[2] or m[3] or "") for m in re.finditer(ATTR, text)}


def without_code(text, keep_scripts=False):
    """Removes code that only looks like tags or headings."""
    return CODE.sub(lambda m: m[0] if keep_scripts and m["script"] else "", text)


def names(value):
    return [n.strip() for n in (value or "").split(",") if n.strip()]


def read_cells(text):
    cells = []
    for m in CELL.finditer(without_code(text, keep_scripts=True)):
        attrs, parts = attributes(m[1]), {}
        for s in SCRIPT.finditer(m[m.lastindex]):
            part = attributes(s[1]).get("data-part")
            if part:
                parts[part] = re.sub(r"\A[ \t]*\r?\n", "", s[2]).rstrip()
        cells.append({"id": attrs.get("id", ""), "attrs": attrs, "parts": parts})
    return cells


def prelude(cell, by_id, seen):
    """Everything that runs before the cell's own code, as [name, source] pairs."""
    out = []
    for name in (["llm"] if "llm" in cell["attrs"] else []) + names(cell["attrs"].get("uses")):
        if f"lib {name}" in seen:
            continue
        seen.add(f"lib {name}")
        path = LIB / f"{name}.py"
        if not path.is_file():
            raise LookupError(f'uses="{name}" but code/_lib/{name}.py does not exist')
        out.append([f"code/_lib/{name}.py", path.read_text(encoding="utf-8")])
    if cell["parts"].get("setup"):
        out.append([f"setup of {cell['id']}", cell["parts"]["setup"]])
    for other in names(cell["attrs"].get("needs")):
        if other in seen:
            continue
        seen.add(other)
        if other not in by_id:
            raise LookupError(f'needs="{other}" but this page has no cell with that id')
        need = by_id[other]
        out += prelude(need, by_id, seen)
        out.append([f"cell {other}", need["parts"].get("solution") or need["parts"].get("starter", "")])
    return out


def execute(command, timeout):
    """Returns (status, last lines of output); status is 'ok', 'error' or 'timeout'."""
    env = {**os.environ, "PYTHONIOENCODING": "utf-8", "PYTHONUTF8": "1", "PYTHONUNBUFFERED": "1"}
    # Cells run in parallel and several write the same file name to the temp folder, so each gets its own.
    with tempfile.TemporaryDirectory() as temp:
        env.update(TMPDIR=temp, TEMP=temp, TMP=temp)
        try:
            done = subprocess.run(command, cwd=ROOT, env=env, stdin=subprocess.DEVNULL, timeout=timeout,
                                  stdout=subprocess.PIPE, stderr=subprocess.STDOUT, encoding="utf-8", errors="replace")
        except subprocess.TimeoutExpired:
            return "timeout", f"still running after {timeout} s"
    return ("ok" if done.returncode == 0 else "error"), "\n".join(done.stdout.strip().splitlines()[-12:])


def run_parts(parts):
    with tempfile.TemporaryDirectory() as folder:
        path = Path(folder) / "parts.json"
        path.write_text(json.dumps(parts), encoding="utf-8")
        return execute([sys.executable, "-c", DRIVER, str(path)], CELL_TIMEOUT)


def check_cell(cell, by_id):
    """Returns a list of problems."""
    parts, attrs = cell["parts"], cell["attrs"]
    starter = ["the code", parts.get("starter", "")]
    if not cell["id"]:
        return ["the cell has no id"]
    if "starter" not in parts:
        return ['the cell has no data-part="starter"']
    try:
        before = prelude(cell, by_id, {cell["id"]})
    except LookupError as e:
        return [str(e)]

    problems = []
    if parts.get("check"):
        if not parts.get("solution"):
            return ["the cell has a check but no solution"]
        check = ["the check", parts["check"]]
        status, output = run_parts([*before, ["the solution", parts["solution"]], check])
        if status != "ok":
            problems.append(f"the solution does not pass ({status}):\n{output}")
        status, output = run_parts([*before, starter, check])
        if status == "ok":
            problems.append("the starter already passes the check, so there is nothing to do")
        elif status == "timeout":
            problems.append(f"the starter does not fail, it hangs: {output}")
    else:
        status, output = run_parts([*before, starter])
        if "expect-error" in attrs:
            if status == "ok":
                problems.append("the cell says expect-error but runs without one")
        elif status != "ok":
            problems.append(f"the example fails ({status}):\n{output}")
    return problems


def front_matter(text):
    m = re.match(r"---\r?\n(.*?)\r?\n---\r?\n", text, re.S)
    if not m:
        return None
    meta, key = {}, None
    for line in m[1].splitlines():
        item = re.match(r"\s+-\s+(.*)", line)
        pair = re.match(r"([\w-]+):\s*(.*)", line)
        if item and key:
            if not isinstance(meta[key], list):
                meta[key] = []
            meta[key].append(item[1].strip())
        elif pair:
            key = pair[1]
            meta[key] = pair[2].strip()
    return meta


def is_date(value):
    try:
        datetime.date.fromisoformat(value)
        return True
    except (TypeError, ValueError):
        return False


def check_structure(path, text):
    meta = front_matter(text)
    if meta is None:
        return ["no front matter between --- lines at the top"]
    problems = [f"front matter has no {key}" for key in FRONT if meta.get(key) in (None, "")]
    lessons = ROOT / "lessons"
    if path.is_relative_to(lessons):
        want = path.relative_to(lessons).with_suffix("").as_posix()
        if meta.get("id") and meta["id"] != want:
            problems.append(f"id is {meta['id']} but the file is {want}")
    if meta.get("minutes") and not meta["minutes"].isdigit():
        problems.append("minutes is not a whole number")
    for key in ("checked", "review_after"):
        if meta.get(key) and not is_date(meta[key]):
            problems.append(f"{key} is not a YYYY-MM-DD date")
    if meta.get("needs"):
        try:
            if not isinstance(json.loads(meta["needs"]), list):
                raise ValueError
        except (TypeError, ValueError):
            problems.append('needs is not a JSON array such as ["dot-product"] or []')
    for source in meta["sources"] if isinstance(meta.get("sources"), list) else []:
        if len(source.split(" | ")) != 3:
            problems.append(f"source is not 'label | url | date': {source}")

    prose = without_code(text)
    found = [h.strip() for h in re.findall(r"^## +(.+?)\s*$", prose, re.M)]
    if found != HEADINGS:
        missing = [h for h in HEADINGS if h not in found]
        extra = [h for h in found if h not in HEADINGS]
        twice = sorted({h for h in found if found.count(h) > 1})
        detail = "; ".join(f"{label}: {', '.join(items)}" for label, items in
                           (("missing", missing), ("not allowed", extra), ("repeated", twice)) if items)
        problems.append(f"the ## headings are not the ten sections in order ({detail or 'wrong order'})")
    return problems


def report(name, problems, detail=""):
    print(f"{'FAIL' if problems else 'ok  '}  {name}{f'  ({detail})' if detail else ''}")
    for p in problems:
        print("        " + p.replace("\n", "\n          "))
    sys.stdout.flush()
    return len(problems)


def check_page(path, pool, structure=True):
    text = path.read_text(encoding="utf-8")
    problems = check_structure(path, text) if structure else []
    cells = read_cells(text)
    if len(cells) != len(re.findall(r"<py-cell\b", without_code(text))):
        problems.append("a <py-cell> tag could not be read; is one not closed, or an attribute not quoted?")
    ids = [c["id"] for c in cells]
    problems += [f"two cells share the id {i}" for i in sorted({i for i in ids if ids.count(i) > 1})]
    by_id = {c["id"]: c for c in cells}
    for cell, found in zip(cells, pool.map(lambda c: check_cell(c, by_id), cells)):
        problems += [f"cell {cell['id'] or '?'}: {p}" for p in found]
    checked = sum(1 for c in cells if c["parts"].get("check"))
    name = path.relative_to(ROOT) if path.is_relative_to(ROOT) else path.name
    return report(name, problems, f"{len(cells)} cells, {checked} with a check")


def main():
    chosen = [Path(a).resolve() for a in sys.argv[1:]]
    failures = 0
    with ThreadPoolExecutor(max_workers=os.cpu_count() or 2) as pool:
        if chosen:
            for path in chosen:
                failures += check_page(path, pool)
        else:
            lessons = [p for p in sorted((ROOT / "lessons").glob("**/*.md"))
                       if p.relative_to(ROOT / "lessons").parts[0] != "dev"]
            print(f"Lessons: {len(lessons)}")
            for path in lessons:
                failures += check_page(path, pool)
            cards = [p for p in sorted((ROOT / "content" / "catchups").glob("*.md")) if "<py-cell" in p.read_text(encoding="utf-8")]
            print(f"\nCatch-up cards with a cell: {len(cards)}")
            for path in cards:
                failures += check_page(path, pool, structure=False)
            scripts = [p for p in sorted((ROOT / "code").glob("*/*.py")) if p.parent.name != "_lib"]
            print(f"\nScripts: {len(scripts)}")
            for path, (status, output) in zip(scripts, pool.map(lambda p: execute([sys.executable, str(p)], SCRIPT_TIMEOUT), scripts)):
                failures += report(path.relative_to(ROOT), [] if status == "ok" else [f"{status}:\n{output}"])
    print(f"\n{failures} problem{'' if failures == 1 else 's'} found." if failures else "\nEverything passes.")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
