"""Stopping safely: an agent loop in which every run ends with a reason and an answer.

Run:  python stopping-safely.py        no key needed, nothing is sent anywhere

Needs only the Python standard library and code/_lib/stopping.py from this repository, which
holds the tools, the guards and the loop (run_safely) that the lesson builds.

The idea: before every call the loop asks three things. Too many turns? Can I still pay for one
more round AND a final answer? Is the same request giving the same result again? If any answer
says stop, the loop makes one last call with tools switched off and returns a status with it.

The model is a STAND-IN: a few rules, not a neural network and not a recording. It is persistent
on purpose. It shows that the guards work. It does not show how often a real model loops.
Tokens are an estimate: 4 characters of JSON to a token.
"""

import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
import stopping
from stopping import CALLS, LOG, reset, run_safely

SUM = "Add up the invoices INV-101 to INV-112."
BROKEN = "What is the total of invoice INV-2291?"
MISSING = "What is the total of invoice INV-9999?"
MOVING = "Tell me when export-7 has finished."
QUIET = "Tell me when export-8 has finished."


def run(question, **limits):
    reset()
    result = run_safely(question, **limits)
    print(f"   {result['status']:13}{result['turns']:3} turns {result['tokens']:7,} tokens   {result['answer']}")
    return result


def swapped(**replacements):
    """Puts other guards into the loop. Returns the originals, to put them back."""
    originals = {name: getattr(stopping, name) for name in replacements}
    for name, function in replacements.items():
        setattr(stopping, name, function)
    return originals


# ----- Go deeper: a key per tool, and a timeout that fits the time left -------------------------

def loop_key(name, arguments, result):
    if name == "job_status":                         # its job is to be asked again
        return None
    if name == "get_invoice":
        arguments = re.sub(r"\D", "", arguments["invoice_id"])
    return json.dumps([name, arguments, result], sort_keys=True)


def no_news(history, repeats):
    last = history[-repeats:]
    return len(last) == repeats and len(set(last)) == 1 and last[0] is not None


def timeout_for(now, deadline, per_tool, reserve):
    return max(0, min(per_tool, deadline - reserve - now))


def main():
    print("1. three jobs, the default limits (10 turns, 8,000 tokens, 3 repeats)")
    r = run(SUM)
    assert (r["status"], r["turns"], r["tokens"]) == ("turn_limit", 10, 5200) and "10 of 12" in r["answer"]
    r = run(BROKEN)
    assert (r["status"], r["turns"], r["tokens"]) == ("stuck", 3, 1017)
    r = run(MOVING)
    assert (r["status"], r["turns"]) == ("done", 6) and len(LOG) == 5

    print("\n2. the invoices with 20 turns: 8,000 tokens, then 8,400")
    r = run(SUM, max_turns=20)
    assert r["status"] == "token_budget" and "1480" in r["answer"]
    r = run(SUM, max_turns=20, budget=8400)
    assert (r["status"], r["turns"], r["tokens"]) == ("done", 13, 6964)

    print("\n3. a turn limit is not a cost limit: 40 turns, no other guard")
    r = run(BROKEN, max_turns=40, budget=10**9, repeats=99)
    assert r["tokens"] == 65429 and len(LOG) == 40 and len(CALLS) == 41

    print("\n4. a budget of 4,000: with a reserve, then spent < budget")
    r = run(SUM, max_turns=20, budget=4000)
    assert (r["turns"], r["tokens"]) == (8, 3660) and "985" in r["answer"]
    originals = swapped(room_for_another=lambda spent, size, budget: spent < budget)
    r = run(SUM, max_turns=20, budget=4000)
    swapped(**originals)
    assert (r["turns"], r["tokens"]) == (10, 4360) and "no final answer" in r["answer"]

    print("\n5. four spellings of one mistake: exact, then with a key per tool")
    r = run(MISSING)
    assert (r["status"], r["tokens"]) == ("turn_limit", 5564) and len(LOG) == 10
    originals = swapped(fingerprint=loop_key, is_stuck=no_news)
    r = run(MISSING)
    assert (r["status"], r["tokens"]) == ("stuck", 1022) and len(LOG) == 3
    swapped(**originals)

    print("\n6. a job that says 'running' four times: exact, then with a key per tool")
    assert run(QUIET)["status"] == "stuck"
    swapped(fingerprint=loop_key, is_stuck=no_news)
    assert run(QUIET)["status"] == "done"
    swapped(**originals)

    print("\n7. never over the budget")
    runs = 0
    for question in (SUM, BROKEN, MISSING, MOVING, QUIET, "What is the total of invoice INV-103?"):
        for budget in range(0, 9001, 37):
            reset()
            assert run_safely(question, max_turns=40, budget=budget, repeats=99)["tokens"] <= budget
            runs += 1
    print(f"   {runs:,} runs, 0 over")

    print("\n8. a deadline of 60 seconds, 10 of them kept for the answer")
    now, line = 0, []
    for needs in (12, 25, 30, 8):
        allowed = timeout_for(now, 60, 30, 10)
        if not allowed:
            break
        line.append(allowed)
        now += min(needs, allowed)
    print("   allowed:", line, "final answer from second", now)
    assert line == [30, 30, 13] and now == 50


if __name__ == "__main__":
    main()
