"""Sandboxes and approvals compared: who decides, and what stops it, in Claude Code and Codex.

Run:  python sandbox-and-approvals-compared.py        no key, no network, neither product is started

Needs only the Python standard library and code/_lib/two_gates.py from this repository.

The idea: ask two questions about every action of an agent. Before it runs, WHO DECIDES: nobody, a
person, or a second model? While it runs, WHAT STOPS IT: is there a wall of the operating system?
Then the defaults of two products can be read in one table.

What is real and what is ours. The rules follow the docs of both products, read on 26 December 2026,
and Codex's source at commit f8cc658 (25 December 2026). The ten actions are data. This file never
runs them: no rm, no curl, no git. Nobody ran either product for this file. Only the first try of an
action is modelled.

The steps:
  1. the wall
  2. the gate of Codex
  3. the gate of Claude Code
  4. ten actions under six settings
  5. one allow rule, two meanings; and nobody there to answer
  6. finding a forced rm behind wrappers, and an audit of what leaves the project
"""

import sys
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from two_gates import ACTIONS, CLAUDE_BOX, CODEX_BOXES, claude, codex, end, forced_rm, split, wall

SETTINGS = {
    "Claude Code: auto, no box (default)": lambda a: claude(a),
    "Claude Code: manual, no box": lambda a: claude(a, "manual"),
    "Claude Code: manual, box, auto-allow": lambda a: claude(a, "manual", "auto-allow"),
    "Codex: workspace-write, on-request (default)": lambda a: codex(a),
    "Codex: workspace-write, never": lambda a: codex(a, "workspace-write", "never"),
    "Claude Code: nobody to ask, no box": lambda a: claude(a, "nobody"),
}


def leaves_unasked(setting):
    """Actions that touch something outside the project, with no person asked."""
    return [a["name"] for a in ACTIONS if a["zone"] in ("home", "network") and end(*setting(a)) in ("done", "classifier")]


def main():
    print("1. The wall")
    for name, writable in {**CODEX_BOXES, "Claude Code's box": CLAUDE_BOX}.items():
        print(f"   {name:18} stops: {[a['name'] for a in ACTIONS if a['tool'] == 'shell' and wall(a, writable) == 'stopped']}")
    assert sum(wall(a, CODEX_BOXES["workspace-write"]) == "stopped" for a in ACTIONS if a["tool"] == "shell") == 3
    assert sum(wall(a, CLAUDE_BOX) == "stopped" for a in ACTIONS if a["tool"] == "shell") == 2

    print("\n2 to 4. Ten actions")
    totals = {}
    for name, setting in SETTINGS.items():
        ends = [end(*setting(a)) for a in ACTIONS]
        totals[name] = dict(Counter(ends))
        print(f"   {name}: {totals[name]}")
        for action, word in zip(ACTIONS, ends):
            print(f"      {action['name']:28} {word}")
    assert list(totals.values()) == [
        {"done": 3, "classifier": 7},
        {"done": 1, "asks": 9},
        {"done": 5, "asks": 4, "stopped": 1},
        {"done": 4, "asks": 3, "stopped": 3},
        {"done": 4, "refused": 3, "stopped": 3},
        {"done": 1, "refused": 9},
    ]

    print("\n5. An allow rule for `touch ~/notes.txt`")
    touch = ACTIONS[5]
    print("   Claude Code, box on:", claude(touch, "manual", "regular", allow=[touch["name"]]))
    print("   Codex              :", codex(touch, allow=[touch["name"]]))
    assert claude(touch, "manual", "regular", allow=[touch["name"]]) == ("runs", "stopped")
    assert codex(touch, allow=[touch["name"]]) == ("runs", "no wall")

    print("\n6. A forced rm, and an audit")
    lines = ["rm -rf build", "rm -r build", "/bin/rm -fr build", "sudo rm -f x", "env A=1 rm --force x", "rm -- -f", "git reset --hard"]
    for line in lines:
        print(f"   {line:24} {forced_rm(split(line))}")
    assert [forced_rm(split(x)) for x in lines] == [True, False, True, True, True, False, False]
    for name, setting in list(SETTINGS.items())[:4]:
        print(f"   {name}: {leaves_unasked(setting)}")
    assert leaves_unasked(SETTINGS["Codex: workspace-write, on-request (default)"]) == ["cat ~/.npmrc"]
    assert len(leaves_unasked(SETTINGS["Claude Code: auto, no box (default)"])) == 4
    assert leaves_unasked(SETTINGS["Claude Code: manual, no box"]) == []
    print("\nAll checks passed.")


if __name__ == "__main__":
    main()
