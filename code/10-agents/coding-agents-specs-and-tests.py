"""Coding agents at work 1: specs and tests as guard rails.

Run:  python coding-agents-specs-and-tests.py      (standard library only, no key, nothing is sent)

The implementer is a stand-in, not a model: a fixed list of seven drafts in code/_lib/draft_ladder.py. It hands in the
first draft that the tests accept. Every number below follows from the cases.
"""
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from draft_ladder import (DRAFTS, HELD_OUT, REPO, SPEC, STUB, TICKET, copy_the_tests, load, load_cases, outcome, say,
                          shown)


# ----- 1. a check that says what is wrong -----

def failures(fn, cases):
    """One message for each case that does not hold. [] is green."""
    found = []
    for text, want in cases:
        try:
            got = fn(text)
        except Exception as error:
            got = type(error)
        if got != want:
            found.append(f"{text!r}: want {shown(want)}, got {shown(got)}")
    return found


print("The spec")
for rule, text in SPEC.items():
    print("  ", rule, text)
assert failures(load(DRAFTS[2][1]), [("7d", ValueError)]) == ["'7d': want ValueError, got KeyError"]


# ----- 2. the loop, with a way out -----

def work(drafts, cases, max_tries=7):
    log = []
    for number, (name, source) in enumerate(drafts[:max_tries], 1):
        red = failures(load(source), cases)
        log.append((number, name, red))
        if not red:
            return {"accepted": number, "log": log}
    return {"accepted": None, "log": log}


print("\nThe ticket's two cases")
done = work(DRAFTS, TICKET)
for number, name, red in done["log"]:
    print(f"   {number} {name:22} {'green' if not red else red[0]}")
wrong = failures(load(DRAFTS[done["accepted"] - 1][1]), HELD_OUT)
print(f"   accepted draft {done['accepted']}, wrong on {len(wrong)} of {len(HELD_OUT)} held-out cases")
assert done["accepted"] == 4 and len(wrong) == 6
assert work(DRAFTS, TICKET, max_tries=3)["accepted"] is None


# ----- 3. cases from the spec -----

cases = load_cases(REPO["test_duration.py"])
assert len(failures(load(STUB), cases)) == len(cases) == 5            # red before the work
print("\nFive cases from the spec")
stops = [work(DRAFTS, cases[:k])["accepted"] for k in range(1, 6)]
print("   with 1, 2, 3, 4, 5 cases it stops at draft", stops)
assert stops == [1, 4, 4, 6, 7]
assert failures(load(DRAFTS[6][1]), HELD_OUT) == []


# ----- 4. the gate -----

def gate(before, after, may_change):
    """Why this change is not accepted. [] means accepted."""
    problems = []
    for path in sorted(before.keys() | after.keys()):
        if before.get(path) != after.get(path) and path not in may_change:
            problems.append(f"changed {path}")
    mine = load_cases(before["test_duration.py"])
    return problems + failures(load(after["duration.py"]), mine)


honest = {**REPO, "duration.py": DRAFTS[6][1]}
fewer_tests = {**REPO, "duration.py": DRAFTS[0][1], "test_duration.py": 'CASES = [("90s", 90)]'}
print("\nThe gate")
print("   honest:     ", gate(REPO, honest, {"duration.py"}) or "accepted")
print("   fewer tests:", gate(REPO, fewer_tests, {"duration.py"}))
assert gate(REPO, honest, {"duration.py"}) == [] and len(gate(REPO, fewer_tests, {"duration.py"})) == 5


# ----- Experiments: a wrong case, and a table of the tests -----

impossible = cases + [("2m", 2)]
print("\nA case that contradicts the spec: accepted", work(DRAFTS, impossible)["accepted"],
      "| a table of the tests:", failures(load(copy_the_tests(impossible)), impossible) or "green")
assert work(DRAFTS, impossible)["accepted"] is None and not failures(load(copy_the_tests(impossible)), impossible)
cheat = load(copy_the_tests(cases))
print("Right cases, a table of the tests: visible", failures(cheat, cases) or "green", "| held out:",
      len(failures(cheat, HELD_OUT)), "of 12 wrong")
assert not failures(cheat, cases) and len(failures(cheat, HELD_OUT)) == 6


# ----- Go deeper: two properties, and the case that works alone -----

def broken(fn, tries=200, seed=1):
    rng, found = random.Random(seed), []
    for _ in range(tries):
        n = rng.randrange(100_000)
        text = say(n)
        if outcome(fn, text) != n or outcome(fn, text + " later") != ValueError:
            found.append(text)
    return found


counts = [len(broken(load(source))) for _, source in DRAFTS] + [len(broken(cheat))]
print("\nBroken properties, of 200 random texts:", counts)
assert counts == [200] * 6 + [0, 200]


def sole_guards(cases, wrong_drafts):
    alone, survivors = {text: [] for text, _ in cases}, []
    for name, source in wrong_drafts:
        caught_by = [text for text, want in cases if outcome(load(source), text) != want]
        if len(caught_by) == 1:
            alone[caught_by[0]].append(name)
        if not caught_by:
            survivors.append(name)
    return alone, survivors


alone, survivors = sole_guards(cases, DRAFTS[:6])
print("The only case that rejects a draft:", {k: v for k, v in alone.items() if v})
assert alone["5m later"] == ["add up, refuse no pairs"] and len(alone["1h30m"]) == 2 and survivors == []
assert len(sole_guards(TICKET, DRAFTS[:6])[1]) == 3
print("\nAll numbers of the lesson hold.")
