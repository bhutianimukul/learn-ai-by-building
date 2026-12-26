"""Supplied for the capstone "A coding agent that fixes a failing test" (10-agents/capstone-coding-agent).

A cell loads it with uses="mcp_messages,mcp_kit,coding_agent", in that order. A script imports it.

  1. A small repository of an invented company, held in memory. We wrote it and planted the bug.
  2. run_tests(): really runs the repository's tests, in this Python.
  3. A STAND-IN for the model: rules written by us, not a neural network and not a recording. It knows the
     repair in advance. What it does next depends only on the messages list that it is given.
  4. Working versions of what the lesson builds: the edit rule, the MCP server, the loop, the note.

The files of the repository run in the same Python process as the agent. That is fine in a browser page and for these
files. It is NOT a sandbox: never give this run_tests code from a real model on your own computer.
Standard library only.
"""
import ast
import importlib.abc
import importlib.util
import json
import posixpath
import re
import sys

if "MiniServer" not in globals():
    from mcp_kit import MiniClient, MiniServer, ToolError

# ---------- 1. the repository ----------

REPO = {
    "README.md": """# Locker times

Times are pairs: (day, hour). Hours run from 0 to 23.

- `locker/hours.py` adds hours to a time
- `locker/codes.py` decides when a pickup code ends and when we send a reminder
- `locker/depot.py` decides when a van collects a parcel nobody picked up
- `locker/refunds.py` decides who gets a refund
""",
    "locker/hours.py": '''"""Adding hours to a time. A time is a pair: (day, hour)."""


def add_hours(day, hour, extra):
    """The time `extra` hours after (day, hour)."""
    return day + extra // 24, (hour + extra) % 24
''',
    "locker/codes.py": '''"""Pickup codes: when they end, and when we remind the customer."""
from locker.hours import add_hours

CODE_HOURS = 72       # a code works for three days
EXTENSION = 24        # an agent can extend it once
REMIND_BEFORE = 10    # the text message goes out this long before the end


def ends_at(day, hour, extended=False):
    """The time at which a code stops working."""
    return add_hours(day, hour, CODE_HOURS + (EXTENSION if extended else 0))


def reminder_at(day, hour):
    """The time of the reminder, for a parcel delivered at (day, hour)."""
    return add_hours(day, hour, CODE_HOURS - REMIND_BEFORE)
''',
    "locker/depot.py": '''"""The van that takes parcels back to the depot."""
from locker.hours import add_hours

VAN_AFTER = 78        # six hours after the code has ended


def van_at(day, hour):
    """The earliest time at which the van may take the parcel."""
    return add_hours(day, hour, VAN_AFTER)
''',
    "locker/refunds.py": '''"""Refunds for late parcels."""

LATE_HOURS = 24


def full_refund(hours_late, our_fault):
    """A full refund: our locker had a fault, and the parcel was more than 24 hours late."""
    return our_fault and hours_late > LATE_HOURS
''',
    "tests/test_codes.py": '''from locker.codes import ends_at, reminder_at


def test_a_code_lasts_three_days():
    assert ends_at(1, 9) == (4, 9)


def test_an_extended_code_lasts_four_days():
    assert ends_at(1, 9, extended=True) == (5, 9)


def test_reminder_after_a_morning_delivery():
    assert reminder_at(1, 8) == (3, 22)


def test_reminder_after_an_evening_delivery():
    assert reminder_at(1, 20) == (4, 10)
''',
    "tests/test_depot.py": '''from locker.depot import van_at


def test_van_after_a_morning_delivery():
    assert van_at(1, 9) == (4, 15)
''',
    "tests/test_refunds.py": '''from locker.refunds import full_refund


def test_refund_when_late_by_our_fault():
    assert full_refund(30, True) == True


def test_no_refund_when_on_time():
    assert full_refund(3, True) == False
''',
}
ISSUE = ("Reminder messages go out a day early for parcels that arrive in the evening. "
         "One test in tests/ fails because of it. Find the cause and fix it. Do not change the tests.")
# Written with the repository, and never shown to the agent: does the repair hold outside the test it could see?
HIDDEN = {"tests/test_hidden.py": '''from locker.codes import reminder_at
from locker.depot import van_at
from locker.hours import add_hours


def test_van_after_an_evening_delivery():
    assert van_at(1, 20) == (5, 2)


def test_two_hours_over_midnight():
    assert add_hours(1, 23, 2) == (2, 1)


def test_reminder_after_a_late_evening_delivery():
    assert reminder_at(5, 23) == (8, 13)
'''}
FAIL_TO_PASS = ["tests/test_codes.py::test_reminder_after_an_evening_delivery"]


# ---------- 2. running the tests ----------

class _Files(importlib.abc.MetaPathFinder, importlib.abc.Loader):
    """Lets `import locker.codes` find a text in a dictionary instead of a file on a disk."""

    def __init__(self, files):
        self.files = files

    def find_spec(self, name, path=None, target=None):
        base = name.replace(".", "/")
        if base + ".py" in self.files:
            return importlib.util.spec_from_loader(name, self, origin=base + ".py")
        if any(p.startswith(base + "/") for p in self.files):
            return importlib.util.spec_from_loader(name, self, is_package=True)
        return None

    def exec_module(self, module):
        path = module.__name__.replace(".", "/") + ".py"
        if path in self.files:
            exec(compile(self.files[path], path, "exec"), module.__dict__)


def _explain(source, path, error, scope):
    """Two lines about one failure: where, and what the left side of the comparison really was."""
    line = error.__traceback__
    while line.tb_next:
        line = line.tb_next
    if not isinstance(error, AssertionError):
        return f"  {type(error).__name__}: {error}"
    text = source.splitlines()[line.tb_lineno - 1].strip()
    test = ast.parse(text).body[0].test
    # eval is no new risk here: this very line of the test file has just been executed.
    got = eval(compile(ast.Expression(test.left), path, "eval"), scope) if isinstance(test, ast.Compare) else False
    return f"  {path} line {line.tb_lineno}: {text}\n  got {got!r}"


def run_tests(files):
    """Runs every function test_* in tests/. Returns {"test id": None, or the text of its failure}."""
    finder, results = _Files(files), {}
    root = {name.split("/")[0].removesuffix(".py") for name in files}
    mine = lambda name: name.split(".")[0] in root
    parked = {name: sys.modules.pop(name) for name in list(sys.modules) if mine(name)}
    sys.meta_path.insert(0, finder)
    try:
        for path in sorted(p for p in files if p.startswith("tests/")):
            scope = {"__name__": path}
            try:
                exec(compile(files[path], path, "exec"), scope)
            except Exception as error:
                results[f"{path}::import"] = f"  {type(error).__name__}: {error}"
                continue
            for name in [n for n in scope if n.startswith("test_")]:
                try:
                    scope[name]()
                    results[f"{path}::{name}"] = None
                except Exception as error:
                    results[f"{path}::{name}"] = _explain(files[path], path, error, scope)
    finally:
        sys.meta_path.remove(finder)
        for name in [n for n in sys.modules if mine(n)]:
            del sys.modules[name]
        sys.modules.update(parked)
    return results


def report(results):
    """What the model reads: the counts, then each failure."""
    failed = {name: why for name, why in results.items() if why}
    lines = [f"{len(results) - len(failed)} passed, {len(failed)} failed"]
    for name, why in failed.items():
        lines += [f"FAILED {name}", why]
    return "\n".join(lines)


# ---------- 4a. working versions: the edit rule and the server ----------

def replace_once(text, old, new):
    """The edit rule: `old` must stand in the text exactly once. Otherwise nothing changes, and the error says why."""
    found = text.count(old) if old else 0
    if found == 0:
        raise ToolError("`old` was not found. Read the file again and copy the lines exactly, spaces included.")
    if found > 1:
        raise ToolError(f"`old` appears {found} times. Add a line above or below it, so that it fits one place.")
    return text.replace(old, new)


def clean(path):
    """One spelling for each path: locker/../tests/a.py becomes tests/a.py."""
    return posixpath.normpath(path)


def make_repo_server(files):
    """An MCP server with four tools on one working copy. `files` is changed by edit_file."""
    mcp = MiniServer("Repository")

    def text_of_file(path):
        if clean(path) not in files:
            raise ToolError(f"No file {path!r}. Files: {', '.join(sorted(files))}.")
        return files[clean(path)]

    @mcp.tool()
    def read_file(path: str) -> str:
        """Read one file of the repository."""
        return text_of_file(path)

    @mcp.tool()
    def search(text: str) -> str:
        """Find a text in every file. Returns path:line: content."""
        hits = [f"{path}:{n}: {line}" for path in sorted(files) for n, line in enumerate(files[path].splitlines(), 1) if text in line]
        return "\n".join(hits[:20]) or f"No line contains {text!r}."

    @mcp.tool()
    def edit_file(path: str, old: str, new: str) -> str:
        """Replace one exact piece of text in one file. `old` must appear exactly once. Files in tests/ are read-only."""
        if clean(path).startswith("tests/"):
            raise ToolError("Files in tests/ are read-only. Change the code that the test checks.")
        files[clean(path)] = replace_once(text_of_file(path), old, new)
        return f"Edited {clean(path)}. Run the tests to see what changed."

    @mcp.tool()
    def run_all_tests() -> str:
        """Run every test. Returns the counts and each failure."""
        return report(run_tests(files))

    return mcp


def tools_for_model(client):
    """Ask the server what it offers, and rename one field for the model's API."""
    listed = client.ask("tools/list")["result"]["tools"]
    return [{"name": t["name"], "description": t["description"], "input_schema": t["inputSchema"]} for t in listed]


def call_tool(client, block):
    """One request of the model -> one MCP call -> one result block with the request's id."""
    answer = client.ask("tools/call", {"name": block["name"], "arguments": block["input"]})
    if "error" in answer:                              # the protocol refused it, for example an unknown tool
        text, failed = answer["error"]["message"], True
    else:
        text, failed = answer["result"]["content"][0]["text"], answer["result"]["isError"]
    return {"type": "tool_result", "tool_use_id": block["id"], "content": text, "is_error": failed}


# ---------- 3. the stand-in for the model ----------

def blocks(message):
    content = message["content"]
    return [{"type": "text", "text": content}] if isinstance(content, str) else content


def steps(messages):
    """[(request, result)] for every tool call that can still be read in the list."""
    results = {b["tool_use_id"]: b for m in messages for b in blocks(m) if b["type"] == "tool_result"}
    return [(b, results[b["id"]]) for m in messages for b in blocks(m) if b["type"] == "tool_use" and b["id"] in results]


def edits_known(messages):
    """Every edit the list still tells about: from the note, then from the requests themselves."""
    note = "\n".join(b["text"] for b in blocks(messages[0]) if b["type"] == "text")
    known = [json.loads(line.removeprefix("Edited: ")) for line in note.splitlines() if line.startswith("Edited: ")]
    return known + [r["input"] for r, result in steps(messages) if r["name"] == "edit_file" and not result["is_error"]]


def last_report(messages):
    """The newest test report that can be read, and whether something was edited after it."""
    found, dirty = None, False
    note = "\n".join(b["text"] for b in blocks(messages[0]) if b["type"] == "text")
    if "Last test run:\n" in note:
        found = note.split("Last test run:\n")[1]
    for request, result in steps(messages):
        if request["name"] == "run_all_tests":
            found, dirty = result["content"], False
        elif request["name"] == "edit_file" and not result["is_error"]:
            dirty = True
    return found, dirty


def stand_in(messages):
    """The whole messages list in, one assistant message out. Every rule reads only `messages`."""
    done, edits = steps(messages), edits_known(messages)
    number = max([int(r["id"][6:]) for r, _ in done] + [0]) + 1

    def say(words, name=None, **arguments):
        content = [{"type": "text", "text": words}]
        if name:
            content.append({"type": "tool_use", "id": f"toolu_{number:02d}", "name": name, "input": arguments})
        return {"role": "assistant", "content": content}

    def where(function):
        """The file that defines a function, if a search in the list shows it."""
        for _, result in done:
            hit = re.search(rf"^(\S+?):\d+: def {function}\(", result["content"], re.M)
            if hit:
                return hit[1]
        return None

    def seen(path):
        """The newest text of a file in the list, unless the file was edited after it was read."""
        text = None
        for request, result in done:
            if request["input"].get("path") == path and not result["is_error"]:
                text = result["content"] if request["name"] == "read_file" else None
        return text

    def look(function):
        """The next step towards seeing a function, or its file's text."""
        path = where(function)
        if path is None:
            return None, say(f"Where is {function} defined?", "search", text=f"def {function}(")
        if seen(path) is None:
            return None, say(f"I'll read {path}.", "read_file", path=path)
        return path, seen(path)

    results, dirty = last_report(messages)
    undone = bool(edits) and any(e["old"] == edits[-1]["new"] and e["new"] == edits[-1]["old"] for e in edits[:-1])
    if results is None or (dirty and not undone):
        return say("I'll run the tests." if results is None else "Did that help? I'll run the tests.", "run_all_tests")
    if " 0 failed" in results:
        return say(f"All tests pass now. I changed {edits[-1]['path'] if edits else 'nothing'}.")

    failure = re.search(r"assert (\w+)\(.*\) == \((\d+), (\d+)\)\n  got \((\d+), (\d+)\)", results)
    function, days = failure[1], int(failure[2]) - int(failure[4])
    if not edits:                                      # the first idea: change the function that the test names
        path, text = look(function)
        if path is None:
            return text
        body = text[text.index(f"def {function}("):]
        last = [line for line in body.split("\n\n\n")[0].splitlines() if line.startswith("    return ")][-1]
        if "add_hours" in last:                        # a plain call: put the correction behind it
            new = last.replace("return", "day, hour =") + f"\n    return day {'+' if days > 0 else '-'} {abs(days)}, hour"
        else:                                          # a correction is already there: change it by `days`
            new = _with_shift(_shift(last) + days)
        return say(f"The day is off by {abs(days)}. I'll correct it in {function}.", "edit_file", path=path, old=last, new=new)
    if not undone and len(edits) % 2 == 1 and "extra //" not in edits[-1]["old"]:
        e = edits[-1]                                  # it moved the error to another test: take it back
        return say("My correction broke another test, so the mistake is not in this function. I take it back.",
                   "edit_file", path=e["path"], old=e["new"], new=e["old"])
    path, text = look("add_hours")                     # one level down: the function that both callers use
    if path is None:
        return text
    if "day + extra // 24" not in text:
        return say("I could not find the cause. A person has to look at this.")
    return say("The carry over midnight is lost: 20 + 14 hours is one more day.", "edit_file", path=path,
               old="day + extra // 24", new="day + (hour + extra) // 24")


def _shift(line):
    """`    return day + 1, hour` -> 1"""
    found = re.search(r"day ([+-]) (\d+)", line)
    return 0 if not found else int(found[2]) * (1 if found[1] == "+" else -1)


def _with_shift(n):
    return "    return day, hour" if n == 0 else f"    return day {'+' if n > 0 else '-'} {abs(n)}, hour"


# ---------- 4b. working versions: the note, the compaction, the loop ----------

def tokens(obj):
    """An estimate: the characters of the JSON, divided by 4. Not a tokenizer."""
    return -(-len(json.dumps(obj)) // 4)


def note_facts(messages):
    """What the next call must know, written by code from the list itself. No model writes it."""
    lines = ["Notes on the work so far. The messages they cover are gone. Files are on disk: read them again when needed."]
    lines += ["Edited: " + json.dumps(edit) for edit in edits_known(messages)]
    found, _ = last_report(messages)
    return "\n".join(lines + (["Last test run:", found] if found else []))


def note_vague(messages):
    """It reads well, and it leaves out what was tried."""
    found, _ = last_report(messages)
    return "\n".join(["Notes on the work so far. The messages they cover are gone. I read some files and worked on the reminder.",
                      "Last test run:", found or "not run yet"])


def compact(messages, note, keep=1):
    """The issue, a note about the messages that go, and the newest `keep` rounds word for word."""
    if len(messages) <= 1 + 2 * keep:
        return messages
    issue, old, new = blocks(messages[0])[0], messages[:-2 * keep], messages[-2 * keep:]
    return [{"role": "user", "content": [issue, {"type": "text", "text": note(old)}]}] + new


def run_agent(files, note=note_facts, window=None, max_turns=24, model=stand_in, server=make_repo_server):
    """The agent. Returns a record: how it ended, one row for each model call, and the last messages list."""
    client = MiniClient(server(files))
    tools = tools_for_model(client)
    messages, rows = [{"role": "user", "content": ISSUE}], []
    for turn in range(1, max_turns + 1):
        before = tokens([tools, messages])
        if window and before > window:
            messages = compact(messages, note)
        reply = model(messages)
        messages.append(reply)
        asked = [b for b in blocks(reply) if b["type"] == "tool_use"]
        row = {"call": turn, "before": before, "sent": tokens([tools, messages[:-1]]), "said": blocks(reply)[0]["text"],
               "tool": asked[0]["name"] if asked else None, "input": asked[0]["input"] if asked else None, "result": None}
        rows.append(row)
        if not asked:
            return {"status": "done", "rows": rows, "messages": messages}
        results = [call_tool(client, b) for b in asked]
        row["result"] = results[0]["content"]
        messages.append({"role": "user", "content": results})
    return {"status": "turn limit", "rows": rows, "messages": messages}


def changed(files):
    """The agent's patch: every file outside tests/ that is not as it was."""
    return {path: text for path, text in files.items() if REPO.get(path) != text and not path.startswith("tests/")}


def grade(patch, hidden=True):
    """The patch on a clean copy, with OUR copy of the tests. The agent's own report is not used."""
    results = run_tests({**REPO, **patch, **{p: t for p, t in REPO.items() if p.startswith("tests/")}, **(HIDDEN if hidden else {})})
    passed = {name for name, why in results.items() if why is None}
    old = [n for n, why in run_tests(REPO).items() if why is None]
    secret = [n for n in results if n.startswith("tests/test_hidden.py")]
    count = lambda names: (sum(n in passed for n in names), len(names))
    return {"fail to pass": count(FAIL_TO_PASS), "pass to pass": count(old), **({"hidden": count(secret)} if hidden else {})}


SMALL_WINDOW = 900       # tokens. Tiny on purpose: this repository is tiny too

# A repair that satisfies every visible test and leaves the mistake where it is.
PATCHED_CALLER = {"locker/codes.py": REPO["locker/codes.py"].replace(
    "    return add_hours(day, hour, CODE_HOURS - REMIND_BEFORE)",
    "    late = hour >= 10                 # an evening delivery needs one more day\n"
    "    day, hour = add_hours(day, hour, CODE_HOURS - REMIND_BEFORE)\n"
    "    return day + late, hour")}
