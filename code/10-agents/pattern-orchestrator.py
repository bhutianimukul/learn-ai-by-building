"""Orchestrator and workers: split a question, run workers together, merge what they found.

Run:  python pattern-orchestrator.py        no key needed, nothing is sent anywhere

Needs only the Python standard library and code/_lib/lead_workers.py.

The lead, the workers and the writer are stand-ins made of rules. No model was called. Tokens are
estimated as characters / 4, and the seconds are settings of ours, run at a hundredth of their
length. To use this with a real model, replace ask_lead(), worker() and write_answer() in
lead_workers.py. The plan check, the time limit, the merge and the counting stay.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, 7 to 9 in Go deeper:
  1. check the plan
  2. run the workers together, with a time limit for each
  3. merge: one value per fact, and every disagreement
  4. the whole run and its bill
  5. gather without return_exceptions
  6. a shared dictionary
  7. a limited number of places
  8. a second round for the tasks that failed
  9. many workers, many chances to fail
"""

import asyncio
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from lead_workers import (CALLS, DOWN, FINISHED, HANGS, LEAD, LIMIT, ONCE, PAGES, QUESTION, SCALE, SECONDS, USUAL, WRITER,
                          ask_lead, one_call, reset, total, worker, write_answer)


def check_plan(plan, most=5):
    keep, dropped, seen = [], [], {}
    for task in plan:
        page, topic = task["page"], task["topic"]
        if page not in PAGES:
            dropped.append((topic, f"no page called {page}"))
        elif page in seen:
            dropped.append((topic, f"same page as {seen[page]}"))
        elif len(keep) == most:
            dropped.append((topic, f"more than {most} tasks"))
        else:
            seen[page] = topic
            keep.append(task)
    return keep, dropped


async def run_workers(tasks, limit=LIMIT):
    """One outcome per task, in the order of the tasks."""
    jobs = [asyncio.wait_for(worker(task), limit * SCALE) for task in tasks]
    results = await asyncio.gather(*jobs, return_exceptions=True)
    return [{"task": t, "error": f"{type(r).__name__}: {r}"} if isinstance(r, Exception) else {"task": t, "facts": r}
            for t, r in zip(tasks, results)]


def merge(outcomes):
    claims = {}
    for outcome in outcomes:
        for claim in outcome.get("facts", []):
            claims.setdefault(claim["fact"], []).append(claim)
    return {"facts": {fact: max(found, key=lambda c: c["date"]) for fact, found in claims.items()},
            "conflicts": [{"fact": f, "claims": found} for f, found in claims.items() if len({c["value"] for c in found}) > 1],
            "missing": [[o["task"]["topic"], o["error"]] for o in outcomes if "error" in o]}


def orchestrate(question):
    tasks, dropped = check_plan(ask_lead(question))
    merged = merge(asyncio.run(run_workers(tasks)))
    merged["missing"] += [[topic, why] for topic, why in dropped if not why.startswith("same page")]
    seconds = LEAD + max(SECONDS[task["page"]] for task in tasks) + WRITER
    return write_answer(question, merged), seconds


async def careless(tasks):
    """gather with its default: the first error is raised, the others go on."""
    results, at_error = [], None
    try:
        results = await asyncio.gather(*(worker(t) for t in tasks))
    except ConnectionError:
        at_error = list(FINISHED)
    await asyncio.sleep(4 * SCALE)
    return results, at_error


async def shared_run(tasks):
    """Every worker writes into one dictionary when it is done."""
    shared = {}

    async def work(task):
        for claim in await worker(task):
            shared[claim["fact"]] = claim["value"]
    await asyncio.gather(*(work(t) for t in tasks))
    return shared


def finish_time(seconds, width):
    free = [0] * width
    for s in seconds:
        free[free.index(min(free))] += s
    return max(free)


async def two_rounds(tasks):
    outcomes = await run_workers(tasks)
    second = iter(await run_workers([o["task"] for o in outcomes if "error" in o]))
    return [next(second) if "error" in o else o for o in outcomes]


def main():
    print("1. The plan")
    reset()
    plan = ask_lead(QUESTION)
    tasks, dropped = check_plan(plan)
    print(f"   {len(plan)} tasks, {len(tasks)} run, dropped: {dropped}")
    assert (len(plan), len(tasks)) == (6, 4)
    assert dropped == [("monthly cost", "same page as price"), ("security", "no page called security-page")]

    print("\n2. Two workers fail")
    DOWN.add("status-page")
    HANGS.add("support-page")
    outcomes = asyncio.run(run_workers(tasks))
    for o in outcomes:
        print(f"   {o['task']['topic']:8} {o.get('error') or [f['fact'] for f in o['facts']]}")
    assert ["error" in o for o in outcomes] == [False, False, True, True]

    print("\n3. Merge")
    merged = merge(outcomes)
    print("   conflicts:", [(c["fact"], [x["value"] for x in c["claims"]]) for c in merged["conflicts"]])
    assert merged["facts"]["storage limit"]["value"] == "4 TB" and len(merged["conflicts"]) == 1 and len(merged["missing"]) == 2

    print("\n4. The whole run")
    reset()
    answer, seconds = orchestrate(QUESTION)
    print("   " + answer.replace("\n", "\n   "))
    together, alone, row = total(CALLS), one_call(QUESTION, answer), LEAD + sum(USUAL.values()) + WRITER
    print(f"   {seconds} s, one after another {row} s. {together} against {alone}")
    assert (seconds, row) == (9, 18)
    assert together == {"calls": 6, "input": 887, "output": 469} and alone == {"calls": 1, "input": 358, "output": 126}
    by = {c["who"]: c["input"] for c in CALLS}
    assert (by.pop("lead"), by.pop("writer"), sum(by.values())) == (84, 336, 467)

    print("\n5. gather without return_exceptions")
    reset()
    DOWN.add("status-page")
    results, at_error = asyncio.run(careless(tasks))
    print(f"   results: {len(results)}, finished at the error: {at_error}, later: {FINISHED}, bill: {total(CALLS)}")
    assert results == [] and len(at_error) == 2 and len(FINISHED) == 4 and total(CALLS)["input"] == 467

    print("\n6. A shared dictionary")
    limits = []
    for s in (5, 1):
        reset()
        SECONDS["docs-limits"] = s
        limits.append(asyncio.run(shared_run(tasks))["storage limit"])
    print("  ", limits)
    assert limits == ["2 TB", "4 TB"]

    print("\n7. Places")
    times = {w: finish_time([2, 5, 3, 4], w) for w in (1, 2, 3, 4, 8)}
    print("  ", times, "longest first:", finish_time([5, 4, 3, 2], 2))
    assert times == {1: 14, 2: 9, 3: 6, 4: 5, 8: 5} and finish_time([5, 4, 3, 2], 2) == 7

    print("\n8. A second round")
    reset()
    ONCE.add("status-page")
    DOWN.add("support-page")
    outcomes = asyncio.run(two_rounds(tasks))
    print(f"   {len(CALLS)} calls, still missing: {[o['task']['topic'] for o in outcomes if 'error' in o]}")
    assert len(CALLS) == 6 and ["error" in o for o in outcomes] == [False, False, False, True]

    print("\n9. At least one of n fails, at 2% each")
    odds = {n: (round(1 - 0.98 ** n, 3), round(1 - (1 - 0.02 ** 2) ** n, 4)) for n in (1, 4, 10, 50)}
    print("  ", odds)
    assert odds[10] == (0.183, 0.004)
    print("\nAll numbers match the lesson.")


if __name__ == "__main__":
    main()
