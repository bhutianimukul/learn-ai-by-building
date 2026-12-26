"""Other harnesses: four small rules ported from public source, and one repair through two loops.

Run:  python other-harnesses.py        prints the lesson's results and checks every number

Needs only the Python standard library, and code/_lib/harness_parts.py from this repository.
No coding agent and no model runs here. The rules are ports, read at the commits named in
harness_parts.py. The replies of "the model" are SCRIPTED, so the counts say nothing about quality.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from harness_parts import (BUG, FIX, SENTINEL, TEXT_REPLIES, TOOL_REPLIES, compact_at, edit_first, edit_once,
                           edit_tools, read_blocks, repeats, should_stop)

HARNESSES = ("Gemini CLI", "OpenCode", "mini-SWE-agent", "Aider")


def test(source):
    scope = {}
    exec(source, scope)
    return "ok" if scope["pages"](4, 2) == 2 else "FAILED"


def tool_loop(replies):
    source, sent = BUG, 0
    for reply in replies:
        sent += 1
        if should_stop("OpenCode", reply):
            break
        for name, args in reply["calls"]:
            if name == "edit":
                source = edit_once(source, args["old"], args["new"])
    return sent, source


def text_loop(replies):
    source, sent, reflections = BUG, 0, 0
    for reply in replies:
        sent += 1
        error = None
        try:
            for _, old, new in read_blocks(reply):
                source = edit_first(source, old, new)
        except ValueError as problem:
            error = str(problem)
        if should_stop("Aider", {"error": error, "reflections": reflections}):
            break
        reflections += 1
    return sent, source


print("Where the history is shortened by default:")
for window in (64_000, 200_000):
    for name in HARNESSES:
        at = compact_at(name, window)
        print(f"  window {window:>7,}   {name:15} {at:>7,}   {at / window:.0%}")
assert [compact_at(n, 64_000) for n in HARNESSES] == [32_000, 48_000, 57_600, 4_000]
assert [compact_at(n, 200_000) for n in HARNESSES] == [100_000, 170_000, 180_000, 8_192]
assert [n for n in HARNESSES if 110_000 >= compact_at(n, 200_000)] == ["Gemini CLI", "Aider"]

assert test(BUG) == "FAILED"
tools, text, stuck = tool_loop(TOOL_REPLIES), text_loop(TEXT_REPLIES), text_loop([TEXT_REPLIES[0]] * 9)
print(f"\nOne scripted repair: tool loop {tools[0]} requests, text loop {text[0]}, a block that never fits {stuck[0]}.")
assert tools == (5, FIX) and text == (2, FIX) and stuck == (4, BUG)

print("\nDoes this output end mini-SWE-agent's run?")
outputs = {"echo the stop word": SENTINEL + "\n", "cat NOTES.md": SENTINEL + "\nis the word that ends a run.\n",
           "test && echo it": "ok\n" + SENTINEL + "\n"}
ends = [should_stop("mini-SWE-agent", {"output": o, "code": 0}) for o in outputs.values()]
for command, end in zip(outputs, ends):
    print(f"  {command:20} {end}")
assert ends == [True, True, False]

SHOP = "def price(kg):\n    return 900\n\ndef refund(kg):\n    return 900\n"
wrong = edit_first(SHOP, "    return 900\n", "    return 450\n")
assert wrong.index("450") < wrong.index("refund")               # the price changed, not the refund
try:
    edit_once(SHOP, "    return 900\n", "    return 450\n")
    raise AssertionError("edit_once must refuse")
except ValueError as error:
    print(f"\nThe same line twice: first match changes price(), exactly once says: {error}")

assert (repeats(["a"] * 5), repeats(["a", "b"] * 5), repeats(["a", "b"] * 4)) == (1, 2, 0)
assert edit_tools("gpt-6-luna") == ["patch"]
assert all(edit_tools(m) == ["edit", "write"] for m in ("gpt-oss-120b", "gpt-4o", "claude-haiku-5-5", "team-coder"))
print("\nEvery number in the lesson checks out.")
