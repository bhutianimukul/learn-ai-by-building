"""The tools of a coding agent: two tool lists, and two ways to edit a file.

Run:  python3 code/13-inside-claude-codex/tools-of-a-coding-agent.py      (standard library only, under a second)

What is real:      the files, the edits and the edited functions, which run. The tool names, read on 26 December 2026.
What is a port:    apply_patch, from the Rust source of openai/codex at commit f8cc658.
What is ours:      the exact replacement, written after the rules in Claude Code's docs.
What did not run:  any model, Claude Code, Codex.

1. the two lists     2. a repeated line     3. missing spaces     4. two files, one mistake     5. size of an edit
"""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from two_edits import FILES, JOBS, SHOP, TOOLS, apply_patch, attempt, call, changed, look_for, patch_for, replace_once

print("1. Which jobs go through the shell?")
in_shell = {agent: [job for job in JOBS if job not in tools] for agent, tools in TOOLS.items()}
for agent, jobs in in_shell.items():
    print(f"{agent:12} {', '.join(jobs)}")
assert set(in_shell["Claude Code"]) ^ set(in_shell["Codex"]) == {"read a file", "delete a file"}

print("\n2. The gift fee: the line is in the file twice")
old, new, heading = "    fee = 2", "    fee = 3", "def gift_price(total):"
error = attempt(replace_once, SHOP, old, new)[1]
print("Edit:               ", error)
assert "Found 2 matches" in error
prices = {}
for name, context in (("patch, no heading:", None), ("patch, with heading:", heading)):
    after = apply_patch(FILES, patch_for("shop.py", old, new, context))["shop.py"]
    prices[name] = (call(after, "guest_price(100)"), call(after, "gift_price(100)"))
    print(f"{name:20} line {changed(SHOP, after)[0][0]}, guest {prices[name][0]}, gift {prices[name][1]}")
assert list(prices.values()) == [(103, 107), (102, 108)]
after = replace_once(SHOP, f"{heading}\n{old}", f"{heading}\n{new}")
assert (call(after, "guest_price(100)"), call(after, "gift_price(100)")) == (102, 108)

print("\n3. The discount, written with four spaces instead of eight")
old, new = "    shipping = 0\n    total = total - 10", "    shipping = 0\n    total = total - 20"
print("Edit: ", attempt(replace_once, SHOP, old, new)[1])
place, look = look_for(SHOP.splitlines(), old.splitlines())
print(f"patch: found at line {place + 1}, {look}")
after = apply_patch(FILES, patch_for("shop.py", old, new))["shop.py"]
got = [(call(SHOP, f"order_price(100, {m})"), call(after, f"order_price(100, {m})")) for m in (False, True)]
print(f"       guest {got[0][0]} -> {got[0][1]}, member {got[1][0]} -> {got[1][1]}")
assert (place + 1, look, got) == (4, "ignoring spaces on both sides", [(105, 85), (90, 80)])

print("\n4. Two files, one mistake")
patch = patch_for("README.md", "Members save 10.", "Members save 20.").replace(
    "\n*** End Patch", "\n*** Update File: shop.py\n@@\n-        total = total - 15\n+        total = total - 20\n*** End Patch")
files, error = attempt(apply_patch, FILES, patch)
print("patch:", error.splitlines()[0], "| files changed: 0")
assert files is None and "Members save 10." in FILES["README.md"]

print("\n5. The gift fee as output, in characters")
sizes = {
    "patch": len(patch_for("shop.py", "    fee = 2", "    fee = 3", heading)),
    "Edit": len(json.dumps({"file_path": "shop.py", "old_string": f"{heading}\n    fee = 2", "new_string": f"{heading}\n    fee = 3"})),
    "Write": len(json.dumps({"file_path": "shop.py", "content": SHOP})),
}
print(sizes)
assert sizes == {"patch": 106, "Edit": 130, "Write": 320} and len(SHOP.splitlines()) == 16

# The example patch from Codex's own prompt: it adds, moves with a change, and deletes.
example = """*** Begin Patch
*** Add File: hello.txt
+Hello world
*** Update File: src/app.py
*** Move to: src/main.py
@@ def greet():
-print("Hi")
+print("Hello, world!")
*** Delete File: obsolete.txt
*** End Patch"""
before = {"src/app.py": 'def greet():\nprint("Hi")\n', "obsolete.txt": "x\n"}
assert apply_patch(before, example) == {"hello.txt": "Hello world\n", "src/main.py": 'def greet():\nprint("Hello, world!")\n'}
print("\nAll numbers as in the lesson.")
