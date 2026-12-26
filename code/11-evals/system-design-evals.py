"""System design: an eval pipeline.

Run:  python system-design-evals.py
      python system-design-evals.py minutes=15 dollars=800      your own limits

No key needed, nothing is sent anywhere. Needs only the Python standard library.

Quillmere, a company that rents out holiday homes, is invented and so is every number about it. No model runs. The
rates in code/_lib/eval_desk.py are guesses of the kind you write down before anything is built.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, 7 and 8 in Go deeper:
  1. a place for every check                 5. the judge changes, the product does not
  2. how many answers a judge must read      6. labels from one pile only
  3. the cheapest design that keeps 7 limits 7. two piles, with weights
  4. which two scores may be compared        8. what must run again after a change
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from eval_desk import (ANSWER, CHEAP, CHECKS, GRID, JUDGES, NEEDS, WISH, broken_limits, cheapest, dollars, month, needed,
                       place, seen, smallest_drop, why_not)

INPUTS = {"answers": {"app", "cases"}, "verdicts": {"app", "cases", "judge", "rubric"},
          "report": {"app", "cases", "judge", "rubric", "allowed"}}
PRICE = {"answers": ANSWER, "verdicts": JUDGES["large"]["dollars"], "report": 0}


def in_all(pile):
    return pile["wrong"] / pile["read"] * pile["size"]


def to_run(changed):
    return [stage for stage, inputs in INPUTS.items() if changed & inputs]


def lesson():
    print("1. PLACES")
    for check in CHECKS:
        print(f"   {check['name']:36} {place(check)}")
    assert [place(c) for c in CHECKS] == ["every answer"] * 2 + ["before release"] * 2 + ["live sample"] * 2 + ["weekly sample"]

    print("\n2. THROUGH THE EYES OF A JUDGE")
    for name, judge in {"perfect": {"catch": 100, "clear": 100}, **JUDGES}.items():
        n = needed(judge)
        print(f"   {name:8} {seen(90, judge):.1%} -> {seen(85, judge):.1%}   read {n:,}" + (f", ${n * judge['dollars']:.2f}" if "dollars" in judge else ""))
    assert (needed({"catch": 100, "clear": 100}), needed("large"), needed("small")) == (683, 1063, 3411)
    assert needed({"catch": 0, "clear": 100}) is None                      # a judge that passes everything

    print("\n3. THE BILL")
    best = cheapest(NEEDS)
    assert best == {"full": "merge", "cases": 400, "live": 400, "judge": "large", "labels": 80} and len(GRID) == 1512
    for name, d, bill in (("wish", WISH, 7267.5), ("cheap", CHEAP, 115.88), ("best", best, 517.5), ("on every push", {**best, "full": "push"}, 1237.5)):
        print(f"   {name:14} ${dollars(d):>8,.2f}   {', '.join(broken_limits(d)) or 'keeps every limit'}")
        assert abs(dollars(d) - bill) < 0.01
    small = {**best, "judge": "small"}
    print(f"   400 examples show {smallest_drop(best):.1f} points, 300 show {smallest_drop({**best, 'cases': 300}):.1f}, the small judge {smallest_drop(small):.1f}")
    assert broken_limits(small) == ["small falls", "days"] and month({**best, "cases": 600})["minutes"] == 15

    print("\n4. RECEIPTS")
    november = {"app": "prompt-41", "cases": "7c98", "judge": "large-1", "rubric": "r3"}
    december = {**november, "app": "prompt-44", "judge": "large-2"}
    print("   november, december:", why_not(november, december))
    assert why_not(november, december) == ["judge"] and why_not(december, {**december, "app": "prompt-45"}) == []

    print("\n5. A NEW JUDGE AT NIGHT")
    old, new = {"catch": 90, "clear": 96}, {"catch": 75, "clear": 99}
    print(f"   {seen(90, old):.1%} -> {seen(90, new):.1%}, and the product did not change")
    assert abs(seen(90, old) - 0.874) < 1e-9 and abs(seen(90, new) - 0.916) < 1e-9

    print("\n6 AND 7. PILES")
    failed, passed = {"size": 150, "read": 75, "wrong": 30}, {"size": 850, "read": 85, "wrong": 4}
    caught, missed = in_all(failed), in_all(passed)
    print(f"   failed pile only: catch rate 60 of 60 = 100%. Both piles, weighted: {caught / (caught + missed):.0%}, wrong {(caught + missed) / 1000:.0%}")
    assert abs(caught - 60) < 1e-9 and abs(missed - 40) < 1e-9

    print("\n8. WHAT RUNS AGAIN")
    for part in ("app", "cases", "judge", "rubric", "allowed"):
        stages = to_run({part})
        print(f"   {part:8} {', '.join(stages):28} ${400 * sum(PRICE[s] for s in stages):.2f}")
    assert to_run({"rubric"}) == ["verdicts", "report"] and to_run({"allowed"}) == ["report"]
    print("\nAll checks passed.")


if __name__ == "__main__":
    if len(sys.argv) > 1:
        needs = {**NEEDS, **{k: float(v) for k, v in (a.split("=") for a in sys.argv[1:])}}
        design = cheapest(needs)
        print(f"{design}\n${dollars(design):,.2f} a month" if design else "No design of the grid keeps all of these limits.")
    else:
        lesson()
