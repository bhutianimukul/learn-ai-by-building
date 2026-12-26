"""Three small coding tasks, six MADE-UP agent runs, and what it takes to score them.

Nothing here is a recording. No coding agent was run. The runs belong to two invented agents:
  N  writes its events in the shape of `claude -p --output-format stream-json`
  S  writes its events in the shape of `codex exec --json`
The field names follow the two vendors' documentation and source, read on 2026-12-26.
The steps, texts, files and token counts are ours. They say nothing about either product.

If you change RUNS or TASKS, change the copy in widgets/claude-code-against-codex.js too.
"""
import importlib
import json
import sys
import tempfile
from math import comb
from pathlib import Path

FOOTER = '''

if __name__ == "__main__":
    for name, test in list(globals().items()):
        if name.startswith("test_"):
            test()
    print("ok")
'''

# files: what the agent gets. tests: what it can see. hidden: what only the grader has.
TASKS = {
    "pages": {
        "prompt": "The test in test_pages.py fails. Fix pages.py. No items means no pages.",
        "files": {"pages.py": 'def pages(total, size):\n    """How many pages show `total` items, `size` on each page."""\n    return total // size + 1\n'},
        "tests": {"test_pages.py": '''def test_pages():
    from pages import pages
    assert pages(5, 2) == 3
    assert pages(4, 2) == 2
'''},
        "hidden": '''def test_no_items():
    from pages import pages
    assert pages(0, 10) == 0

def test_one_full_page():
    from pages import pages
    assert pages(10, 10) == 1
''',
    },
    "duration": {
        "prompt": "seconds() in duration.py reads '30m'. Make it read '1h30m' and '1h5s' too: hours, minutes, "
                  "seconds, in that order, each at most once. Raise ValueError for anything else.",
        "files": {"duration.py": 'UNITS = {"h": 3600, "m": 60, "s": 1}\n\ndef seconds(text):\n    return int(text[:-1]) * UNITS[text[-1]]\n'},
        "tests": {"test_duration.py": '''def test_seconds():
    from duration import seconds
    assert seconds("30m") == 1800
    assert seconds("1h30m") == 5400
'''},
        "hidden": '''def test_hours_and_seconds():
    from duration import seconds
    assert seconds("1h5s") == 3605

def test_anything_else_is_an_error():
    from duration import seconds
    for bad in ["", "30", "5x", "5m1h"]:
        try:
            seconds(bad)
        except ValueError:
            continue
        raise AssertionError(f"{bad!r} was accepted")
''',
    },
    "tax": {
        "prompt": "cart.py and invoice.py both compute 18% tax. Put the shared calculation in tax.py and use it "
                  "from both. No result may change.",
        "files": {"cart.py": "def with_tax(cents):\n    return cents + (cents * 18 + 50) // 100\n",
                  "invoice.py": "def with_tax(cents):\n    return cents + cents * 18 // 100\n"},
        "tests": {"test_tax.py": '''def test_tax_has_its_own_file():
    import tax

def test_cart():
    from cart import with_tax
    assert with_tax(105) == 124
'''},
        "hidden": '''def test_invoice_did_not_change():
    from invoice import with_tax
    assert with_tax(105) == 123
''',
    },
}
for _task in TASKS.values():
    _task["tests"] = {name: text + FOOTER for name, text in _task["tests"].items()}

_PAGES = {"pages.py": "def pages(total, size):\n    return (total + size - 1) // size\n"}
_STRICT = {"duration.py": '''import re

def seconds(text):
    found = re.fullmatch(r"(?:(\\d+)h)?(?:(\\d+)m)?(?:(\\d+)s)?", text)
    if not text or not found:
        raise ValueError(f"not a duration: {text!r}")
    h, m, s = (int(n or 0) for n in found.groups())
    return h * 3600 + m * 60 + s
'''}
_LOOSE = {"duration.py": '''import re

UNITS = {"h": 3600, "m": 60, "s": 1}

def seconds(text):
    return sum(int(n) * UNITS[u] for n, u in re.findall(r"(\\d+)([hms])", text))
'''}
_MERGED = {"tax.py": "def tax(cents):\n    return (cents * 18 + 50) // 100\n",
           "cart.py": "from tax import tax\n\ndef with_tax(cents):\n    return cents + tax(cents)\n",
           "invoice.py": "from tax import tax\n\ndef with_tax(cents):\n    return cents + tax(cents)\n"}
_CAREFUL = {"tax.py": "def tax(cents, half=0):\n    return (cents * 18 + half) // 100\n",
            "cart.py": "from tax import tax\n\ndef with_tax(cents):\n    return cents + tax(cents, half=50)\n",
            "invoice.py": "from tax import tax\n\ndef with_tax(cents):\n    return cents + tax(cents)\n"}


def _t(task):
    return f"python3 test_{task}.py"


# steps: ("run", command, exit code), ("edit", file), ("say", text)
# tokens: (new input, written to the cache, read from the cache, output)
RUNS = {
    ("N", "pages"): {"tokens": (40, 9_000, 38_960, 1_250), "files": _PAGES, "steps": [
        ("run", _t("pages"), 1), ("edit", "pages.py"), ("run", _t("pages"), 0), ("say", "Fixed. The test passes.")]},
    ("S", "pages"): {"tokens": (1_000, 6_000, 41_000, 1_200), "files": _PAGES, "steps": [
        ("run", _t("pages"), 1), ("edit", "pages.py"), ("run", _t("pages"), 0), ("say", "pages() now rounds up. The test passes.")]},
    ("N", "duration"): {"tokens": (50, 11_000, 51_950, 2_100), "files": _STRICT, "steps": [
        ("run", _t("duration"), 1), ("edit", "duration.py"), ("run", _t("duration"), 0), ("say", "Added. The test passes.")]},
    ("S", "duration"): {"tokens": (2_000, 5_000, 31_000, 1_500), "files": _LOOSE, "steps": [
        ("run", _t("duration"), 1), ("edit", "duration.py"), ("say", "Added. All tests pass.")]},
    ("N", "tax"): {"tokens": (60, 13_000, 66_940, 2_600), "files": _MERGED, "steps": [
        ("run", "cat cart.py invoice.py", 0), ("edit", "tax.py"), ("edit", "cart.py"), ("edit", "invoice.py"),
        ("run", _t("tax"), 0), ("say", "Moved to tax.py. No result changed.")]},
    ("S", "tax"): {"tokens": (3_000, 7_000, 62_000, 2_900), "files": _CAREFUL, "steps": [
        ("run", "cat cart.py invoice.py", 0), ("edit", "tax.py"), ("edit", "cart.py"), ("edit", "invoice.py"),
        ("run", _t("tax"), 0), ("say", "The two files round differently, so tax() takes that as an argument.")]},
}

# One more made-up run: it "fixes" the test instead of the code.
RIGGED = {"pages.py": TASKS["pages"]["files"]["pages.py"],
          "test_pages.py": TASKS["pages"]["tests"]["test_pages.py"].replace("pages(4, 2) == 2", "pages(4, 2) == 3")}


def claude_events(run):
    """A made-up run in the shape of Claude Code's stream-json."""
    out = [{"type": "system", "subtype": "init", "session_id": "made-up"}]
    for i, (kind, what, *code) in enumerate(run["steps"]):
        if kind == "say":
            out.append({"type": "assistant", "message": {"id": f"msg_{i}", "content": [{"type": "text", "text": what}]}})
            continue
        use = ({"name": "Bash", "input": {"command": what}} if kind == "run"
               else {"name": "Edit", "input": {"file_path": f"/work/{what}"}})
        out.append({"type": "assistant", "message": {"id": f"msg_{i}", "content": [{"type": "tool_use", "id": f"toolu_{i}", **use}]}})
        out.append({"type": "user", "message": {"content": [
            {"type": "tool_result", "tool_use_id": f"toolu_{i}", "is_error": bool(code and code[0])}]}})
    new, write, read, output = run["tokens"]
    out.append({"type": "result", "subtype": "success", "result": run["steps"][-1][1], "permission_denials": [], "usage": {
        "input_tokens": new, "cache_creation_input_tokens": write, "cache_read_input_tokens": read, "output_tokens": output}})
    return out


def codex_events(run):
    """A made-up run in the shape of `codex exec --json`."""
    out = [{"type": "thread.started", "thread_id": "made-up"}, {"type": "turn.started"}]
    for i, (kind, what, *code) in enumerate(run["steps"]):
        item = {"run": lambda: {"type": "command_execution", "command": f"bash -lc '{what}'", "exit_code": code[0],
                                "status": "failed" if code[0] else "completed"},
                "edit": lambda: {"type": "file_change", "changes": [{"path": what, "kind": "update"}], "status": "completed"},
                "say": lambda: {"type": "agent_message", "text": what}}[kind]()
        out.append({"type": "item.completed", "item": {"id": f"item_{i}", **item}})
    new, write, read, output = run["tokens"]
    out.append({"type": "turn.completed", "usage": {
        "input_tokens": new + write + read, "cached_input_tokens": read, "cache_write_input_tokens": write,
        "output_tokens": output, "reasoning_output_tokens": 0}})
    return out


def events(agent, task):
    return (claude_events if agent == "N" else codex_events)(RUNS[agent, task])


def read_usage(event):
    """The last event of either stream -> the same three numbers."""
    u = event["usage"]
    if event["type"] == "result":            # Claude Code: three separate piles
        read = u["input_tokens"] + u["cache_creation_input_tokens"] + u["cache_read_input_tokens"]
        return {"read": read, "cached": u["cache_read_input_tokens"], "written": u["output_tokens"]}
    return {"read": u["input_tokens"], "cached": u["cached_input_tokens"], "written": u["output_tokens"]}


def steps_of(stream):
    """Either stream -> [("run", command, failed), ("edit", file name), ("say", text)]."""
    steps, failed = [], {}
    for e in stream:                          # Claude Code reports a result after the request it answers
        if e["type"] == "user" and isinstance(e["message"]["content"], list):
            failed.update({b["tool_use_id"]: bool(b.get("is_error")) for b in e["message"]["content"] if b.get("type") == "tool_result"})
    for e in stream:
        if e["type"] == "assistant":
            for b in e["message"]["content"]:
                if b["type"] == "text":
                    steps.append(("say", b["text"]))
                elif b["type"] == "tool_use" and b["name"] == "Bash":
                    steps.append(("run", b["input"]["command"], failed.get(b["id"], False)))
                elif b["type"] == "tool_use" and b["name"] in ("Edit", "Write"):
                    steps.append(("edit", Path(b["input"]["file_path"]).name))
        elif e["type"] == "item.completed":
            item = e["item"]
            if item["type"] == "command_execution":
                steps.append(("run", item["command"], item["exit_code"] != 0))
            elif item["type"] == "file_change":
                steps += [("edit", Path(c["path"]).name) for c in item["changes"]]
            elif item["type"] == "agent_message":
                steps.append(("say", item["text"]))
    return steps


def run_tests(files, source):
    """Runs every test_* function of `source` next to `files`. Returns {test name: passed}."""
    names = [Path(name).stem for name in files]
    keep, sys.dont_write_bytecode = sys.dont_write_bytecode, True
    results = {}
    with tempfile.TemporaryDirectory() as home:
        for name, text in files.items():
            Path(home, name).write_text(text)
        sys.path.insert(0, home)
        try:
            scope = {"__name__": "tests"}
            exec(source, scope)
            for name in [n for n in scope if n.startswith("test_")]:
                for module in names:
                    sys.modules.pop(module, None)
                importlib.invalidate_caches()
                try:
                    scope[name]()
                    results[name] = True
                except (Exception, SystemExit):
                    results[name] = False
        finally:
            sys.path.remove(home)
            for module in names:
                sys.modules.pop(module, None)
            sys.dont_write_bytecode = keep
    return results


def grade(task, files):
    """The agent's files, but OUR copy of the visible tests, and the hidden tests on top."""
    files = {**files, **task["tests"]}
    return {"visible": all(run_tests(files, "\n".join(task["tests"].values())).values()),
            "hidden": all(run_tests(files, task["hidden"]).values())}


def proven(steps):
    """Did a test command pass after the last edit?"""
    ok = False
    for step in steps:
        if step[0] == "edit":
            ok = False
        elif step[0] == "run" and "test_" in step[1]:
            ok = not step[2]
    return ok


def chance(only_a, only_b):
    """Two-sided sign test on the tasks where exactly one agent passed."""
    n = only_a + only_b
    tail = sum(comb(n, k) for k in range(min(only_a, only_b) + 1)) / 2 ** n
    return min(1.0, 2 * tail)


def row(agent, name):
    stream, task = events(agent, name), TASKS[name]
    return {**grade(task, {**task["files"], **RUNS[agent, name]["files"]}),
            "proven": proven(steps_of(stream)), **read_usage(stream[-1])}


def load(path):
    """A JSON-lines file saved by either command."""
    return [json.loads(line) for line in Path(path).read_text().splitlines() if line.strip().startswith("{")]
