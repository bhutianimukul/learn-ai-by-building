"""Planning: write the whole plan first, run it, and plan the rest again when a step fails.

Run:  python pattern-planning.py        no key needed, nothing is sent anywhere

Needs only the Python standard library and code/_lib/plan_desk.py.

The planner is a stand-in made of rules, and the office with its tools is made up. No model was
called. Tokens are estimated as characters / 4. To use this with a real model, replace
ask_planner() and ask_writer() in plan_desk.py. The check, the runner and the loop stay.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, 7 to 9 in Go deeper:
  1. check a plan before anything runs
  2. fill the placeholders, run, stop at the first failure
  3. plan again for the rest
  4. the same planner, one step at a time
  5. start again from nothing: four lunches
  6. a result that is wrong without being an error
  7. tests on results
  8. the order of the steps
  9. what can run at the same time
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from plan_desk import BUDGET, CALLS, SECONDS, TOOLS, ToolError, World, ask_planner, ask_writer, bill, reset


def check_plan(plan, done=()):
    problems, known = [], {s["id"] for s in done}
    for step in plan:
        if step["tool"] not in TOOLS:
            problems.append(f"{step['id']}: no tool named {step['tool']}")
        else:
            for name in TOOLS[step["tool"]]["needs"]:
                if name not in step["input"]:
                    problems.append(f"{step['id']}: {name} is missing")
        for value in step["input"].values():
            if isinstance(value, str) and value.startswith("$") and value[1:] not in known:
                problems.append(f"{step['id']}: {value} is not known yet")
        known.add(step["id"])
    return problems


def fill(args, done):
    results = {"$" + s["id"]: s["result"] for s in done}
    return {name: results.get(value, value) if isinstance(value, str) else value for name, value in args.items()}


def execute(world, plan, done, expect=None):
    for step in plan:
        args = fill(step["input"], done)
        try:
            result = world.use(step["tool"], args)
        except ToolError as error:
            return {"tool": step["tool"], "input": args, "error": str(error)}
        done.append({"id": step["id"], "tool": step["tool"], "input": args, "result": result})
        problem = expect(step, result) if expect else None
        if problem:                              # the step is done AND it failed the test
            return {"tool": step["tool"], "input": args, "error": problem}
    return None


def plan_and_run(world, max_plans=4, expect=None, lunch_last=False):
    done, failures = [], []
    for _ in range(max_plans):
        plan = ask_planner(done, failures, lunch_last=lunch_last)
        if check_plan(plan, done):
            return "stopped: the plan was not valid"
        failed = execute(world, plan, done, expect)
        if failed is None:
            return ask_writer(done)
        failures.append(failed)
    return f"stopped: {failures[-1]['error']}"


def step_by_step(world, max_steps=20):
    done, failures = [], []
    for _ in range(max_steps):
        steps = ask_planner(done, failures, first_only=True)
        if not steps:
            return "done"
        failed = execute(world, steps, done)
        if failed:
            failures.append(failed)
    return "stopped: too many steps"


def start_again(world, max_plans=4):
    failures = []
    for _ in range(max_plans):
        done = []                                # the bug of experiment 1
        failed = execute(world, ask_planner(done, failures), done)
        if failed is None:
            return ask_writer(done)
        failures.append(failed)
    return "stopped"


def too_dear(step, result):
    if step["tool"] == "order_lunch":
        euros = int(result.split()[2])
        if euros > BUDGET:
            return f"lunch costs {euros} euros and may cost {BUDGET}"
    return None


def finish_times(plan, seconds):
    ready = {}
    for step in plan:
        waits_for = [ready[v[1:]] for v in step["input"].values() if isinstance(v, str) and v.startswith("$")]
        ready[step["id"]] = max(waits_for, default=0) + seconds[step["tool"]]
    return ready


def run(way, office, **options):
    reset()
    world = World(office)
    end = way(world, **options)
    return end, len(CALLS), bill()["input"], world


def main():
    print("1. Check a plan")
    bad = [{"id": "s1", "tool": "book_room", "input": {"room": "$s2", "day": "Tue"}},
           {"id": "s2", "tool": "find_room", "input": {"day": "Tue", "seats": 8}},
           {"id": "s3", "tool": "hire_band", "input": {}}]
    print("  ", check_plan(ask_planner()), check_plan(bad))
    assert check_plan(ask_planner()) == []
    assert check_plan(bad) == ["s1: $s2 is not known yet", "s2: not_rooms is missing", "s3: no tool named hire_band"]

    print("\n2. Run until something fails")
    world, done = World("taken"), []
    failed = execute(world, ask_planner(), done)
    print("  ", failed)
    assert len(done) == 3 and failed["input"] == {"room": "Birch", "day": "Tue"} and not world.invites

    print("\n3 and 4. Plan first, and one step at a time")
    want = {"calm": (6, 1710, 2, 573, 5), "taken": (8, 2508, 3, 930, 7), "full": (12, 4385, 4, 1360, 11)}
    for office, numbers in want.items():
        _, calls1, tokens1, world1 = run(step_by_step, office)
        end, calls2, tokens2, world2 = run(plan_and_run, office)
        print(f"   {office:6} step by step {calls1:2} calls {tokens1:5} tokens, plan first {calls2} calls {tokens2:5} tokens. {end}")
        assert (calls1, tokens1, calls2, tokens2, len(world2.log)) == numbers and world1.log == world2.log

    print("\n5. Start again from nothing")
    end, _, _, world = run(start_again, "taken")
    print("  ", end, world.state())
    assert end == "stopped" and len(world.lunches) == 4 and sum(v["euros"] for v in world.lunches.values()) == 640 and not world.bookings

    print("\n6. A dear lunch")
    _, calls1, _, world1 = run(plan_and_run, "dear")
    _, calls2, _, world2 = run(step_by_step, "dear")
    print("  ", calls1, world1.state()["lunches"], calls2, world2.state()["lunches"])
    assert (calls1, world1.state()["lunches"], calls2, world2.state()["lunches"]) == (2, ["L-1 Tue 240"], 8, ["L-2 Tue 96"])

    print("\n7. With a test on the result")
    _, calls, _, world = run(plan_and_run, "dear", expect=too_dear)
    print("  ", calls, world.state()["lunches"])
    assert calls == 3 and world.state()["lunches"] == ["L-2 Tue 96"]

    print("\n8. Lunch before or after the booking")
    for office, actions in {"full": (11, 9), "hopeless": (12, 9)}.items():
        first, last = run(plan_and_run, office)[3], run(plan_and_run, office, lunch_last=True)[3]
        print(f"   {office:9}", len(first.log), first.state()["lunches"], len(last.log), last.state()["lunches"])
        assert (len(first.log), len(last.log)) == actions
        if office == "hopeless":
            assert first.state()["lunches"] == ["L-2 Thu 160"] and last.state()["lunches"] == []

    print("\n9. At the same time")
    plan = ask_planner()
    times = finish_times(plan, SECONDS)
    print("  ", times, "one after another:", sum(SECONDS[s["tool"]] for s in plan))
    assert times == {"s1": 4, "s2": 6, "s3": 8, "s4": 9, "s5": 7} and sum(SECONDS[s["tool"]] for s in plan) == 14
    print("\nAll numbers match the lesson.")


if __name__ == "__main__":
    main()
