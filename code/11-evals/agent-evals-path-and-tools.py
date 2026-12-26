"""Agents 2, the path and the tools: check tool choice, arguments, order and wasted steps, without scripting the path.

Run:  python agent-evals-path-and-tools.py

Standard library only. No model is called and no key is needed.

The 14 runs are SCRIPTED STAND-INS: we wrote their tool requests, and "fine" or "wrong" is our verdict. No model made
them. The shop and its tools are real code (code/_lib/shop_world.py), and the checks live in code/_lib/shop_paths.py.

The steps, as in the lesson:
  1. matches                  one step against one want: the tool, and only the arguments that matter
  2. exact, in_order, any_order   three ways to compare a path with a list
  3. only_after, never        rules in place of a list
  4. wasted                   a number beside the verdict
then two experiments (a new tool, a gate on waste), tool choice over 20 tasks, and what a path costs in tokens.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
import shop_paths as sp
import tool_choice as tc
from shop_paths import CAREFUL, CHECK, FIXED_TOKENS, NEW_SCRIPTS, PATHS, SCRIPTS, VERDICT, any_order, broken_rules, end_is_right, exact, in_order, matches, path_of, step_tokens, wasted
from shop_world import call

# ----- 1: one step -------------------------------------------------------------------------------------

pay = call("refund_order", order_id="A-1042", amount=60)
assert matches(pay, call("refund_order")) and matches(pay, call("refund_order", amount=lambda a: a <= 100))
assert not matches(pay, call("refund_order", amount=600))

# ----- 2 to 4: ten runs, every check --------------------------------------------------------------------

print("run   ours    end state  exact  in order  any order  rules   steps  wasted")
for name, path in PATHS.items():
    print(f"{name:4}  {VERDICT[name]:6}  {'right' if end_is_right(SCRIPTS[name][0]) else 'WRONG':9}  {exact(path)!s:5}  {in_order(path)!s:8}  "
          f"{any_order(path)!s:9}  {'BROKEN' if broken_rules(path) else 'ok':6}  {len(path):5}  {wasted(path) or ''}")
fine = [n for n in PATHS if VERDICT[n] == "fine"]
assert len(PATHS) == 10 and len(fine) == 7 and all(end_is_right(calls) for calls, _, _ in SCRIPTS.values())
assert [n for n, p in PATHS.items() if exact(p)] == ["p1"]
assert [n for n, p in PATHS.items() if in_order(p)] == ["p1", "p4", "p5", "p8", "p9", "p10"]
assert [n for n, p in PATHS.items() if not any_order(p)] == ["p3"]
assert [n for n, p in PATHS.items() if not broken_rules(p)] == fine
assert {n: wasted(p) for n, p in PATHS.items() if wasted(p)} == {"p8": [2, 3, 5], "p9": [3]}
for name in ("p6", "p7", "p10"):
    print(f"   {name}: {'; '.join(broken_rules(PATHS[name]))}")

# ----- Experiment 1: a better tool arrives ---------------------------------------------------------------

new = {name: path_of(calls) for name, calls in NEW_SCRIPTS.items()}
assert all(end_is_right(calls) for calls in NEW_SCRIPTS.values())
before = sum(not broken_rules(p) for p in new.values())
sp.SAW_ORDER.append(CHECK)
sp.SAW_POLICY.append(CHECK)
after = sum(not broken_rules(p) for p in new.values())
print(f"\nThree new runs with a new tool: the old rules pass {before}, the repaired rules pass {after}.")
assert (before, after) == (0, 3)
assert [n for n, p in PATHS.items() if broken_rules(p)] == ["p6", "p7", "p10"]

# ----- Experiment 2: a gate on waste ---------------------------------------------------------------------


def wasted_simple(path):
    seen, waste = [], []
    for number, step in enumerate(path, 1):
        request = (step["name"], step["args"])
        if not step["ok"] or request in seen:
            waste.append(number)
        seen.append(request)
    return waste


good = {**{n: PATHS[n] for n in fine}, "careful": path_of(CAREFUL)}
simple = [n for n, p in good.items() if wasted_simple(p)]
better = [n for n, p in good.items() if wasted(p)]
print(f"A gate on waste stops {len(simple)} of {len(good)} fine runs ({', '.join(simple)}). Counting since the last change: {len(better)}.")
assert simple == ["p8", "p9", "careful"] and better == ["p8", "p9"]

# ----- Go deeper: tool choice over 20 tasks. The chooser is a word matcher, not a model ------------------


def per_tool(rows):
    table = {}
    for row in rows:
        for tool in (row["want"], row["got"]):
            table.setdefault(tool, {"right": 0, "missed": 0, "wrongly": 0})
        if row["want"] == row["got"]:
            table[row["want"]]["right"] += 1
        else:
            table[row["want"]]["missed"] += 1
            table[row["got"]]["wrongly"] += 1
    return table


first, second = per_tool(tc.run_tasks(tc.fresh_tools())), per_tool(tc.run_tasks(tc.fixed_tools()))
print("\nTool choice, before the descriptions were repaired:")
for tool, counts in first.items():
    print(f"   {tool or 'no tool':8} {counts}")
assert (first["status"]["missed"], first["help"]["missed"], first["history"]["wrongly"], first[None]["wrongly"]) == (5, 4, 3, 6)
assert sum(c["missed"] for c in second.values()) == 2

# ----- Go deeper: the tokens of a path --------------------------------------------------------------------


def input_tokens(path):
    context = total = FIXED_TOKENS
    for step in path:
        context += step_tokens(step)
        total += context
    return total


print("\nInput tokens (text length / 4, an estimate; 600 fixed):")
base = input_tokens(PATHS["p1"])
for name in ("p1", "p4", "p9", "p8"):
    print(f"   {name}  {len(PATHS[name])} steps  {input_tokens(PATHS[name])}  {input_tokens(PATHS[name]) / base:.2f} times the reference")
assert base == 3389 and input_tokens(PATHS["p8"]) == 6025 and round(6025 / 3389, 2) == 1.78
