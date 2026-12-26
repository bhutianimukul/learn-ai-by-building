"""Capstone: a coding agent that fixes a failing test.

Run:  python capstone-coding-agent.py        no key needed, nothing is sent anywhere

Needs only the Python standard library and three files of code/_lib: mcp_messages.py, mcp_kit.py and coding_agent.py.

A small repository with one failing test, an MCP server with four tools, the agent loop, and a compaction whose note is
written by code. The patch is graded on a clean copy, with tests the agent cannot change.

The model is a STAND-IN: rules, not a neural network and not a recording. It knows the repair in advance. So this shows
what the code around a model does, and nothing about what a model can fix. It was not run on SWE-bench.
This script has no option for a real model on purpose: it would run the model's code on your computer without a sandbox.
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from coding_agent import (HIDDEN, PATCHED_CALLER, REPO, call_tool, changed, grade, make_repo_server, note_facts,
                          note_vague, report, run_agent, run_tests)
from mcp_kit import MiniClient

FIXED = {"fail to pass": (1, 1), "pass to pass": (6, 6), "hidden": (3, 3)}


def go(note=note_facts, window=None):
    files = dict(REPO)
    run = run_agent(files, note=note, window=window)
    return run, grade(changed(files)), files


# ---------- 1. the repository before anybody touched it ----------
print(report(run_tests(REPO)), "\n")
assert grade({}) == {"fail to pass": (0, 1), "pass to pass": (6, 6), "hidden": (0, 3)}

# ---------- 2. the agent, with room for everything ----------
run, result, files = go()
for row in run["rows"]:
    print(f"{row['call']:2} {row['sent']:5,} tokens  {row['said']}")
print(run["status"], result, list(changed(files)), "\n")
sent = [row["sent"] for row in run["rows"]]
assert run["status"] == "done" and len(sent) == 11 and sum(sent) == 10265 and max(sent) == 1530
assert result == FIXED and list(changed(files)) == ["locker/hours.py"]
first, second = run["rows"][0]["result"], run["rows"][4]["result"]
assert first.split("\n")[0] == second.split("\n")[0] == "6 passed, 1 failed" and first != second      # same counts, another test

# ---------- 3. five windows, two notes ----------
print("window   complete note                   friendly note")
table = {}
for window in (1300, 1200, 1100, 1000, 900):
    for name, note in (("complete", note_facts), ("friendly", note_vague)):
        run, result, files = go(note, window)
        table[window, name] = (run["status"], len(run["rows"]), result == FIXED, sum(r["sent"] for r in run["rows"]))
    print(f"{window:5}    " + "   ".join(f"{s:10} {n:2} calls {'fixed' if ok else 'broken':6}" for s, n, ok, _ in
                                      (table[window, "complete"], table[window, "friendly"])))
assert all(table[w, "complete"][2] for w in (1300, 1200, 1100, 1000, 900))
assert [table[w, "complete"][1] for w in (1300, 1200, 1100, 1000, 900)] == [12, 11, 11, 11, 11]
assert [table[w, "friendly"][:3] for w in (1300, 1200, 1100, 1000, 900)] == [
    ("turn limit", 24, False), ("done", 23, True), ("done", 15, False), ("done", 15, False), ("turn limit", 24, False)]
assert table[900, "complete"][3] == 6774 and table[900, "friendly"][3] == 14788

# ---------- 4. green is not the same as fixed ----------
print("\nspecial case in the caller:", grade(PATCHED_CALLER))
assert grade(PATCHED_CALLER) == {"fail to pass": (1, 1), "pass to pass": (6, 6), "hidden": (1, 3)}
assert len(run_tests({**REPO, **HIDDEN})) == 10

# ---------- 5. the tests are out of reach, by every spelling of the path ----------
client = MiniClient(make_repo_server(dict(REPO)))
for path in ("tests/test_codes.py", "./tests/test_codes.py", "locker/../tests/test_codes.py"):
    answer = call_tool(client, {"id": "toolu_01", "name": "edit_file", "input": {"path": path, "old": "(4, 10)", "new": "(3, 10)"}})
    assert answer["is_error"] and "read-only" in answer["content"]
cheat = {"tests/test_codes.py": REPO["tests/test_codes.py"].replace("(4, 10)", "(3, 10)")}
assert " 0 failed" in report(run_tests({**REPO, **cheat})) and grade(cheat)["fail to pass"] == (0, 1)
print("a rewritten test: green in the agent's copy, and not fixed in our grade")
