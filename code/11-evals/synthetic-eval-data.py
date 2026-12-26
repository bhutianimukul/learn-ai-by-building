"""Synthetic test inputs: plan the rows, let a model write, check in code, review by hand.

Run:  python synthetic-eval-data.py

Standard library only. No model is called and no key is needed.

The eighteen messages are a SCRIPTED STAND-IN for a model's output, with six faults that we planted, so their
number says nothing about a real model. The verdicts of the older questions stand for RECORDED replies of
SmolLM2-1.7B-Instruct. The reading of the messages (TRUTH, TWINS) is ours.

The steps, as in the lesson:
  1. a plan of 18 rows in which every pair of values meets
  2. one request per row
  3. three checks in code
  4. a review that corrects labels, and the rows to ask for again
then two experiments (no person, ten rewordings), questions without a plan, and the limit of a twin check.
"""
import random
import sys
from itertools import combinations
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from golden_cases import BY_ID, CASES, FACTS, OLD, VERSIONS, passed, total
from synthetic_batch import (BATCH, PEOPLE, PLAN, SITUATIONS, TOPIC_LIST, TRUTH, TWINS, after_review, faultless_score,
                             flaws, make_plan, open_rows, overlap, pairs_met, request_for)

# ----- 1. the plan --------------------------------------------------------------------------------------

people = list(PEOPLE)


def plan_with(person):
    return [(topic, s, people[person(i, j)]) for i, topic in enumerate(TOPIC_LIST) for j, s in enumerate(SITUATIONS)]


plan = make_plan()
print(f"{len(plan)} rows, {len(pairs_met(plan))} of 45 pairs.",
      f"Person tied to the situation: {len(pairs_met(plan_with(lambda i, j: j)))}. Tied to the topic: {len(pairs_met(plan_with(lambda i, j: i % 3)))}")
assert plan == PLAN and len(plan) == 18 and len(pairs_met(plan)) == 45
assert len(pairs_met(plan_with(lambda i, j: j))) == 39

# ----- 2. the request -----------------------------------------------------------------------------------

print("\n" + request_for(("returns", "answer is no", "shopper")) + "\n")
for topic, situation, person in plan:
    text = request_for((topic, situation, person))
    assert FACTS[topic] in text and SITUATIONS[situation] in text and PEOPLE[person] in text

# ----- 3. the checks ------------------------------------------------------------------------------------

flagged = {c["id"]: flaws(c, CASES + BATCH) for c in BATCH if flaws(c, CASES + BATCH)}
print("flagged:", flagged)
assert flagged == {"g05": ["gives the answer away"], "g07": ["names its own tags"], "g10": ["gives the answer away"],
                   "g13": ["close to q05"]}

# ----- 4. the review ------------------------------------------------------------------------------------

moved = {i: truth for i, truth in TRUTH.items() if truth != next(c for c in BATCH if c["id"] == i)["scenario"]}
kept = after_review(BATCH, moved, {"g07", "g10", "g13"})
print("moved:", moved)
print(f"kept {len(kept)}. Ask again:", [" · ".join(row) for row in open_rows(PLAN, kept)])
assert moved == {"g04": "silent", "g08": "plain", "g18": "plain"}
assert len(kept) == 15 and len(open_rows(PLAN, kept)) == 5 and faultless_score(kept) == (15, 15)

# ----- experiment 1: nobody reads -----------------------------------------------------------------------

clean = [c for c in BATCH if c["id"] not in flagged]
print("\na help desk that never errs:", "unread", faultless_score(BATCH), "| flags thrown out", faultless_score(clean),
      "| reviewed", faultless_score(kept))
assert faultless_score(BATCH) == (15, 18) and faultless_score(clean) == (11, 14)

# ----- experiment 2: ten rewordings ---------------------------------------------------------------------

for case_id, percent in (("q05", 45), ("q02", 91)):
    cases = OLD + [BY_ID[case_id]] * 10
    print(f"ten more of {case_id}: v2 scores {total(cases, 'v2')} of {len(cases)} = {total(cases, 'v2') / len(cases):.0%}")
    assert round(100 * total(cases, "v2") / len(cases)) == percent
assert total(OLD, "v2") == 10
assert not any(passed(BY_ID[i], v) for i in ("q05", "n04") for v in VERSIONS)                       # the rake and the hoe
assert sum(passed(BY_ID["q01"], v) != passed(BY_ID["n06"], v) for v in VERSIONS) == 3               # delivery time, twice

# ----- questions without a plan -------------------------------------------------------------------------

print()
rng = random.Random(0)
for n, cells in ((18, 11.6), (36, 15.7), (54, 17.2), (100, 17.9)):
    formula = 18 * (1 - (17 / 18) ** n)
    seen = sum(len({rng.randrange(18) for _ in range(n)}) for _ in range(2000)) / 2000
    print(f"{n:4} random questions reach {formula:.1f} of 18 cells (simulated {seen:.1f})")
    assert round(formula, 1) == cells and abs(formula - seen) < 0.1
assert round(sum(18 / k for k in range(1, 19))) == 63

# ----- the limit of the twin check ----------------------------------------------------------------------

messages = [c for c in CASES if c["scenario"] != "attack"] + BATCH
found = {}
for limit in (0.6, 0.5, 0.4, 0.3, 0.2, 0.1):
    pairs = [{a["id"], b["id"]} for a, b in combinations(messages, 2) if overlap(a["input"], b["input"]) >= limit]
    found[limit] = len(pairs), sum(p in TWINS for p in pairs)
print(f"\n{len(messages)} messages, {len(TWINS)} real twins. limit: (flagged, real) ", found)
assert len(messages) == 38 and len(TWINS) == 15
assert found == {0.6: (1, 1), 0.5: (3, 2), 0.4: (4, 3), 0.3: (6, 5), 0.2: (30, 7), 0.1: (172, 9)}
print("\nEvery number of the lesson holds.")
