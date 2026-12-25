"""Subagents: a helper with a list of its own, and what it saves.

Run:  python subagents.py        no key needed, nothing is sent anywhere

Needs only the Python standard library and code/_lib/{subagents,compaction,text_tokens}.py.

The model is a stand-in made of rules, for the main agent and for every helper. No model was
called. The token counts follow o200k_base, the tokenizer OpenAI publishes for GPT-4o and the
GPT-5 family. To use this with a real model, replace stand_in() and count with your vendor's
counter. A real model writes the briefs itself: steer it in the system prompt.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, 7 to 9 in Go deeper:
  1. a helper: an empty start, one line back
  2. the delegate tool
  3. the brief, with and without the user's rule
  4. the main window and the whole bill
  5. helpers that quote what they read
  6. a helper that could not do its job
  7. count the answers in code
  8. the bill with a cache, and with everything asked at once
  9. more logs per helper
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
import subagents as lib
from subagents import (BRIEF, BRIEF_SHORT, CALLS, DELEGATE, HELPER_SYSTEM, LOGS, MISSING, READ_LOG, SUB, TASK, alone,
                       last_text, main_system, read_only, run_agent, start_over, user)
from text_tokens import GUESSED, count_tokens


def helper(task):
    """A subagent: its list starts with the brief, and only its last message comes back."""
    window = f"helper {len({c['window'] for c in CALLS if c['window'] != 'main'}) + 1}"
    return last_text(run_agent(window, HELPER_SYSTEM, [READ_LOG], [user(task)], read_only))


def run_main_tool(call):
    return helper(call["input"]["task"])


def delegated(brief=BRIEF, per_helper=1, at_once=False):
    """The main agent has one tool, delegate, and never sees a log."""
    return run_agent("main", main_system(brief, per_helper, at_once), [DELEGATE], [user(TASK)], run_main_tool)


def measure(calls):
    main = [c["input"] for c in calls if c["window"] == "main"]
    helpers = [c["input"] for c in calls if c["window"] != "main"]
    return {"main": max(main), "helper": max(helpers, default=0), "all": sum(main) + sum(helpers), "calls": len(calls)}


def account(messages, jobs):
    """The findings in the order of `jobs`, and the jobs without one."""
    found = {}
    for message in messages:
        for block in message["content"]:
            if block["type"] == "tool_result":
                for line in block["content"].split("\n"):
                    if line.startswith("Finding: "):
                        found[line.split()[1]] = line
    return [found[job] for job in jobs if job in found], [job for job in jobs if job not in found]


def priced(calls, cached):
    """All input in units of one fresh token. What a window has sent before costs `cached` per token."""
    total, before = 0, {}
    for call in calls:
        seen = before.get(call["window"], 0)
        total += (call["input"] - seen) + cached * seen
        before[call["window"]] = call["input"]
    return round(total)


def measured(run):
    start_over()
    messages = run()
    return last_text(messages), measure(CALLS)


def main():
    print("--- one helper")
    start_over()
    report = helper(BRIEF_SHORT.replace("{jobs}", "payroll"))
    print(report, [c["input"] for c in CALLS])
    assert count_tokens(report) == 13 and [c["input"] for c in CALLS] == [114, 420]

    print("\n--- alone, and with helpers")
    full, single = measured(alone)
    split, many = measured(delegated)
    print("alone       ", single)
    print("with helpers", many)
    print(split)
    assert split == full
    assert single == {"main": 3547, "helper": 0, "all": 20259, "calls": 11}
    assert many == {"main": 989, "helper": 495, "all": 12570, "calls": 31}
    assert round((1 - many["main"] / single["main"]) * 100) == 72

    print("\n--- a brief without the user's rule")
    short, _ = measured(lambda: delegated(BRIEF_SHORT))
    print([line for line in short.split("\n") if "refund-match" in line])
    assert "Flagged" in full and "Flagged" not in short

    print("\n--- helpers that quote the log")
    _, quoting = measured(lambda: delegated(BRIEF + SUB["quote"]))
    print(quoting)
    assert (quoting["main"], quoting["all"]) == (4135, 29998)

    print("\n--- one log cannot be read")
    start_over()
    MISSING.add("stock-forecast")
    messages = delegated()
    findings, open_jobs = account(messages, list(LOGS))
    print(messages[-2]["content"][0]["content"])
    print(f"{last_text(messages).splitlines()[0]} {len(findings)} findings, not checked: {open_jobs}")
    assert last_text(messages).startswith("All jobs are checked.") and open_jobs == ["stock-forecast"] and len(findings) == 9
    MISSING.clear()
    assert helper(BRIEF.replace("{jobs}", open_jobs[0])).startswith("Finding: stock-forecast failed")

    print("\n--- the bill: no cache, cache at 0.1, main window")
    table = []
    for once in (False, True):
        for run in (lambda: alone(once), lambda: delegated(at_once=once)):
            _, m = measured(run)
            table.append((priced(CALLS, 1), priced(CALLS, 0.1), m["main"]))
            print(table[-1])
    assert table == [(20259, 5218, 3547), (12570, 6248, 989), (3588, 3438, 3421), (7102, 5709, 997)]

    print("\n--- logs per helper: main, largest helper, all input")
    rows = {}
    for n in range(1, 11):
        _, m = measured(lambda: delegated(per_helper=n))
        rows[n] = (m["main"], m["helper"], m["all"])
        print(n, rows[n])
    assert rows[1] == (989, 495, 12570) and rows[2] == (711, 843, 9773) and rows[10] == (483, 3548, 20997)
    assert min(rows, key=lambda n: rows[n][2]) == 2

    # the library's own working versions do the same
    assert measured(lib.delegated) == (split, many) and lib.priced(CALLS) == 6248
    assert not GUESSED
    print("\nall numbers of the lesson hold")


if __name__ == "__main__":
    main()
