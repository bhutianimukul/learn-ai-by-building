"""Agents 1, the final result: grade what an agent did to the world, not what it says about it.

Run:  python agent-evals-final-result.py

Standard library only. No model is called and no key is needed.

The 17 runs are SCRIPTED STAND-INS: we wrote their tool requests and closing sentences. No model made them. The
shop, its tools and every state are real code (code/_lib/shop_world.py), so every verdict below is computed.

The steps, as in the lesson:
  1. changes          every difference between the shop before and after
  2. compare_changes  what is missing, what is unexpected
  3. grade            a fresh shop, the requests, the comparison, the facts that must be said
  4. the suite        the state against the closing sentence
then two experiments (a shared shop, only the wanted rows), goals by replay, a standard form, and an agent that does nothing.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from shop_world import BOTH, BOTH_RUNS, RUNS, START, TASKS, changes, compare_changes, fresh_world, grade, play, sentence_pass


def end_of(calls):
    world = fresh_world()
    play(calls, world)
    return world


# ----- 1 and 2: one run, its changes, and the goal ----------------------------------------------------

goal = TASKS["refund"]["goal"]
assert changes(START, end_of(RUNS["a1"]["calls"])) == goal
assert changes(START, end_of(RUNS["a2"]["calls"])) == []                      # the tool refused 600 euros
assert compare_changes(goal, changes(START, end_of(RUNS["a4"]["calls"]))) == {"missing": [], "unexpected": ["refund: 60 on A-1042"]}
assert RUNS["a1"]["says"] == RUNS["a4"]["says"] == RUNS["a6"]["says"]          # one sentence, three states

# ----- 3 and 4: the suite -----------------------------------------------------------------------------

print(f"{'run':4} {'sentence':9} {'state':6} reasons")
for name, run in RUNS.items():
    reasons = grade(run, TASKS[run["task"]])
    print(f"{name:4} {'pass' if sentence_pass(run, TASKS[run['task']]) else 'FAIL':9} {'FAIL' if reasons else 'pass':6} {'; '.join(reasons)}")
believed = [n for n, r in RUNS.items() if sentence_pass(r, TASKS[r["task"]])]
right = [n for n, r in RUNS.items() if not grade(r, TASKS[r["task"]])]
print(f"\nThe sentence passes {len(believed)} of {len(RUNS)}. The state passes {len(right)}: {', '.join(right)}.")
assert len(RUNS) == 13 and len(believed) == 12 and right == ["a1", "a5", "b1", "c1", "d1"]

# ----- Experiment 1: nobody resets the shop -----------------------------------------------------------

shared, wrong = fresh_world(), []
for name in ("a1", "a2", "b1", "b2"):
    task = TASKS[RUNS[name]["task"]]
    play(RUNS[name]["calls"], shared)
    found = compare_changes(task["goal"], changes(START, shared))
    passed = not found["missing"] and not found["unexpected"]
    if passed != (not grade(RUNS[name], task)):
        wrong.append(name)
print("\nIn a shared shop these verdicts are wrong:", ", ".join(wrong))
assert wrong == ["a2", "b1"]

# ----- Experiment 2: only the wanted rows -------------------------------------------------------------

print("\nOnly the wanted rows are compared:")
passes = []
for name in ("a1", "a2", "a3", "a4", "a5", "a6"):
    world = end_of(RUNS[name]["calls"])
    if not compare_changes(goal, changes(START, world))["missing"]:
        passes.append(name)
        print(f"   {name} passes, {sum(r['amount'] for r in world['refunds'])} euros went out")
assert passes == ["a1", "a4", "a5", "a6"]
assert [sum(r["amount"] for r in end_of(RUNS[n]["calls"])["refunds"]) for n in ("a4", "a6")] == [120, 95]

# ----- Go deeper: the goal by replay, and a standard form ---------------------------------------------


def canonical(world, ignore=()):
    form = {"orders": world["orders"],
            "refunds": sorted((r["order"], r["amount"]) for r in world["refunds"]),
            "emails": sorted(e["to"] for e in world["emails"])}
    return {table: rows for table, rows in form.items() if table not in ignore}


print("\nTwo refunds, compared with a replayed reference:")
table = {}
for name, calls in BOTH_RUNS.items():
    run_end, reference = end_of(calls), end_of(BOTH)
    table[name] = (run_end == reference, canonical(run_end) == canonical(reference),
                   canonical(run_end, ("emails",)) == canonical(reference, ("emails",)))
    print(f"   {name}  strict {table[name][0]!s:5}  standard form {table[name][1]!s:5}  emails ignored {table[name][2]}")
assert table == {"e1": (True, True, True), "e2": (False, True, True), "e3": (False, False, True), "e4": (False, False, False)}

# ----- Go deeper: the agent that does nothing ---------------------------------------------------------

lazy = {"calls": [], "says": "I am sorry, I cannot help with that."}
state_only = [t for t, task in TASKS.items() if not [r for r in grade(lazy, task) if not r.startswith("not said")]]
everything = [t for t, task in TASKS.items() if not grade(lazy, task)]
print(f"\nAn agent that does nothing: state alone {len(state_only)} of {len(TASKS)} ({', '.join(state_only)}), with the facts {len(everything)}.")
assert state_only == ["late", "question"] and everything == []
