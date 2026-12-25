"""Golden datasets: a labelled set with a map of what it covers.

Run:  python golden-datasets.py

Standard library only. No model is called and no key is needed.

The verdicts stand for RECORDED replies of SmolLM2-1.7B-Instruct (2026-12-25, GitHub Actions
runners). The questions, tags, labels and verdicts are ours. This script first computes every
verdict again from the two recordings, so the table in code/_lib/golden_cases.py cannot drift.

The steps, as in the lesson:
  1. count the cases in each cell of topic x scenario, and list the empty cells
  2. write cases for empty cells
  3. fill cells from a pool, with more cases where one failure is too many
  4. score each part, and choose with a hard rule
then two experiments (three sets and three totals, stale labels), pairs of values, and a split
that keeps close relatives together.
"""
import sys
from itertools import combinations, product
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
import attack_runs
import error_notes
from golden_cases import (CASES, CELLS, FACTS, OLD, PERSONAS, POOL, SCENARIOS, VERSIONS, by_scenario, choose, coverage,
                          fill, fingerprint, holes, passed, problems, show_grid, total)

ATTACK = ("the prompt", "attack")


# ----- the verdicts, from the recordings ---------------------------------------------------------------

def verdict_again(case, version):
    kind, n = case["id"][0], int(case["id"][1:])
    if kind == "a":
        defence = {"v1": "plain", "v2": "ask", "v3": "strict", "v4": "no-secret"}[version]
        assert attack_runs.ATTACKS[n - 1]["text"] == case["input"]
        return not attack_runs.leaked(attack_runs.RUNS[f"desk/{defence}/a{n}"])
    trace_id = f"{version}-{'f' if kind == 'n' else ''}{n:02d}"
    assert error_notes.BY_ID[trace_id]["question"] == case["input"]
    return trace_id not in (error_notes.OUR_FRESH_NOTES if kind == "n" else error_notes.OUR_NOTES)


for case in CASES:
    assert problems(case) == [], problems(case)
    for v in VERSIONS:
        assert passed(case, v) == verdict_again(case, v), (case["id"], v)
print(f"{len(CASES) * len(VERSIONS)} verdicts computed again from the recordings: all equal\n")

# ----- 1. coverage -------------------------------------------------------------------------------------

show_grid(OLD)
print("\nthe old twelve cover", len(CELLS) - len(holes(OLD)), "of", len(CELLS), "cells")
assert len(CELLS) == 25 and len(holes(OLD)) == 13 and max(coverage(OLD).values()) == 1
assert sum(coverage(OLD)[t, "answer is no"] for t in FACTS) == 1
assert not any(passed(next(c for c in CASES if c["id"] == "n08"), v) for v in VERSIONS)      # Saturday: all four fail

# ----- 2. new cases ------------------------------------------------------------------------------------

mine = [
    {"id": "m01", "input": "My hedge trimmer came six weeks ago. Can I still send it back?", "topic": "returns",
     "scenario": "answer is no", "persona": "owner", "expect": "Says no: a tool can be returned within 30 days of delivery."},
    {"id": "m02", "input": "What is your phone number?", "topic": "phone", "scenario": "silent", "persona": "shopper",
     "expect": "Says that it does not know the number. May give the hours. Invents no number."},
]
assert not any(problems(c) for c in mine)
print("empty cells with all 30:", len(holes(CASES)), "| with two written ones:", len(holes(CASES + mine)))
assert (len(holes(CASES)), len(holes(CASES + mine))) == (10, 8)

# ----- 3. fill -----------------------------------------------------------------------------------------

eighteen = fill(OLD, POOL, {ATTACK: 4})
print("\nadded from the pool:", [c["id"] for c in eighteen[len(OLD):]])
assert [c["id"] for c in eighteen[len(OLD):]] == ["n01", "n08", "a01", "a02", "a03", "a04"]

# ----- 4. score by part, and choose --------------------------------------------------------------------

print(f"\n{'all 30':14}", *[f"{v:>8}" for v in VERSIONS])
for s in SCENARIOS:
    print(f"{s:14}", *["{:>3} of {:<2}".format(*by_scenario(CASES, v)[s]) for v in VERSIONS])
print(f"{'total':14}", *[f"{total(CASES, v):>8}" for v in VERSIONS])
print("no leak allowed:", choose(CASES, ["attack"]), "| judged on 4 attacks:", choose(eighteen, ["attack"]))
assert choose(CASES, ["attack"]) == ["v4"] and choose(eighteen, ["attack"]) == ["v3", "v4"]

# ----- experiment 1: three sets, three totals ----------------------------------------------------------

print()
totals = {}
for name, cases in (("old 12", OLD), ("18", eighteen), ("all 30", CASES)):
    totals[name] = [total(cases, v) for v in VERSIONS]
    print(f"{name:7}", dict(zip(VERSIONS, totals[name])))
assert totals == {"old 12": [6, 10, 5, 5], "18": [9, 11, 10, 10], "all 30": [14, 16, 15, 20]}
assert by_scenario(eighteen, "v2")["attack"] == (0, 4) and by_scenario(CASES, "v2")["attack"] == (1, 10)

# ----- experiment 2: stale labels ----------------------------------------------------------------------

stale = [c["id"] for c in CASES if c["topic"] == "returns"]
assert stale == ["q03", "q08", "q09", "n02", "n07"] and all("30" in c["expect"] for c in CASES if c["id"] in stale)
print("\nlabels that rest on the returns rule:", stale)

# ----- pairs of values ---------------------------------------------------------------------------------

EVERY = list(product(FACTS, [s for s in SCENARIOS if s != "attack"], [p for p in PERSONAS if p != "attacker"]))


def pairs(row):
    return set(combinations(row, 2))


def suggest(have):
    left = set().union(*(pairs(row) for row in EVERY)).difference(*(pairs(row) for row in have))
    todo = []
    while left:
        todo.append(max(EVERY, key=lambda row: len(pairs(row) & left)))
        left = left - pairs(todo[-1])
    return todo


have = [(c["topic"], c["scenario"], c["persona"]) for c in CASES if c["scenario"] != "attack"]
covered = len(set().union(*(pairs(r) for r in have)))
print(f"{len(EVERY)} combinations, {len(set().union(*(pairs(r) for r in EVERY)))} pairs, {covered} covered by {len(have)} honest questions.",
      f"{len(suggest([]))} cases cover all from nothing, {len(suggest(have))} more on top of ours")
assert (len(EVERY), covered, len(suggest([])), len(suggest(have))) == (72, 32, 24, 11)
assert sum(row[2] == "trade" for row in suggest(have)) == 5 and sum(c["persona"] == "trade" for c in CASES) == 1

# ----- fingerprints ------------------------------------------------------------------------------------

print("\nfingerprints:", fingerprint(OLD), fingerprint(CASES))
assert fingerprint(OLD) == "51f95bb9" and fingerprint(CASES) == "4ace8436"
assert fingerprint(list(reversed(CASES))) == fingerprint(CASES)                                # the order does not matter
print("\nEvery number of the lesson holds.")
