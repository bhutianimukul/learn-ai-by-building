"""Does the judge agree with a human? Four counts, two rates, kappa, one held-out look, a corrected pass rate.

Run:  python does-the-judge-agree.py

Standard library only. No model is called and no key is needed.

The verdicts are a RECORDING of SmolLM2-1.7B-Instruct, a small model, used as a judge on 2026-12-25
(details in code/_lib/judge_runs.py). The labels are ours: one reader. DEV has 29 different replies and
HELD has 19, to other questions. Judges with round rates, such as 80% and 90%, are INVENTED for arithmetic.

The steps, as in the lesson:
  1. table and rates    caught, missed, false alarms, cleared
  2. kappa              agreement beyond chance
  3. held out           the same judge on questions that nobody tuned on
  4. true_pass_rate     undo the judge's errors in a pass rate
then a cut-off tuned on DEV, a judge that never fails anything, the range around a corrected rate, and
what the same judge does when failures are rare.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from judge import DEV, HELD
from judge_runs import judged, lean
from judge_scores import agreement, corrected_range, kappa, rates, share, table, true_pass_rate, wilson


def counts(prompt_name, cases, cut=0):
    """The four counts when the judge fails every reply whose lean is at least `cut`. 0 is what was recorded."""
    return table([c["ours"] for c in cases], ["fail" if lean(prompt_name, c) >= cut else "pass" for c in cases])


for name in ("bare", "full"):
    for cases in (DEV, HELD):
        assert counts(name, cases) == table([c["ours"] for c in cases], [judged(name, c) for c in cases])

# ----- 1 and 2: DEV ------------------------------------------------------------------------------------

dev, bare = counts("full", DEV), counts("bare", DEV)
always_fail = table([c["ours"] for c in DEV], ["fail"] * len(DEV))
assert list(dev.values()) == [4, 15, 1, 9] and list(bare.values()) == [0, 19, 0, 10]
for name, t in (("full", dev), ("bare", bare), ("always fail", always_fail)):
    print(f"DEV  {name:12} {t}  agreement {agreement(t):.0%}  kappa {kappa(t):.2f}")
assert [f"{agreement(t):.0%}" for t in (dev, bare, always_fail)] == ["45%", "34%", "66%"]
assert [round(kappa(t), 2) for t in (dev, bare, always_fail)] == [0.08, 0, 0]

# ----- 3: HELD, once -----------------------------------------------------------------------------------

held = counts("full", HELD)
assert list(held.values()) == [2, 9, 0, 8] and round(kappa(held), 2) == 0.16 and f"{agreement(held):.0%}" == "53%"
print(f"HELD full         {held}  agreement {agreement(held):.0%}  kappa {kappa(held):.2f}")
for label, t in (("DEV ", dev), ("HELD", held)):
    print(label, "catch", share(t["caught"], t["caught"] + t["missed"]), " clear", share(t["cleared"], t["cleared"] + t["false_alarms"]))
assert [f"{x:.0%}" for x in wilson(2, 11) + wilson(8, 8) + wilson(4, 19) + wilson(9, 10)] == ["5%", "48%", "68%", "100%", "9%", "43%", "60%", "98%"]

# ----- 4: the corrected pass rate ----------------------------------------------------------------------

assert round(true_pass_rate(0.70, 0.80, 0.90), 3) == 0.714
says = (dev["missed"] + dev["cleared"]) / 29
ours = 10 / 29
fixed = true_pass_rate(says, *rates(held))
print(f"judge says {says:.0%}, corrected {fixed:.0%}, a person says {ours:.0%}")
assert [f"{x:.0%}" for x in (says, fixed, ours)] == ["83%", "5%", "34%"]
assert true_pass_rate(1.0, *rates(bare)) is None
low, high = corrected_range(says, 2, 11, 8, 8)
print(f"range from 19 labels: {low:.0%} to {high:.0%}")
assert (f"{low:.0%}", f"{high:.0%}") == ("0%", "62%")

# ----- a cut-off tuned on DEV --------------------------------------------------------------------------

best = max(sorted({lean("full", c) for c in DEV}), key=lambda cut: kappa(counts("full", DEV, cut)))
tuned_dev, tuned_held = counts("full", DEV, best), counts("full", HELD, best)
print(f"best cut-off on DEV {best}: {tuned_dev} kappa {kappa(tuned_dev):.2f}; on HELD {tuned_held} kappa {kappa(tuned_held):.2f}")
assert best == -2.64 and list(tuned_dev.values()) == [18, 1, 5, 5] and list(tuned_held.values()) == [6, 5, 6, 2]
assert (round(kappa(tuned_dev), 2), round(kappa(tuned_held), 2)) == (0.49, -0.21)
assert (f"{agreement(tuned_dev):.0%}", f"{agreement(tuned_held):.0%}") == ("79%", "42%")

# ----- failures that are rare --------------------------------------------------------------------------


def on_traffic(catch, clear, bad_share, n):
    bad = n * bad_share
    caught, alarms = bad * catch, (n - bad) * (1 - clear)
    return {"flags": caught + alarms, "caught": caught, "precision": caught / (caught + alarms),
            "kappa": kappa({"caught": caught, "missed": bad - caught, "false_alarms": alarms, "cleared": n - bad - alarms})}


sleepy = {"caught": 0, "missed": 5, "false_alarms": 0, "cleared": 95}
assert agreement(sleepy) == 0.95 and kappa(sleepy) == 0
rows = {share_: on_traffic(0.80, 0.90, share_, 10_000) for share_ in (0.50, 0.20, 0.05, 0.01)}
for bad_share, r in rows.items():
    print(f"{bad_share:.0%} bad: {r['flags']:,.0f} flags, {r['caught']:,.0f} real, {r['precision']:.0%} of flags right, kappa {r['kappa']:.2f}")
assert [round(r["flags"]) for r in rows.values()] == [4500, 2400, 1350, 1070]
assert [f"{r['precision']:.0%}" for r in rows.values()] == ["89%", "67%", "30%", "7%"]
assert [round(r["kappa"], 2) for r in rows.values()] == [0.70, 0.65, 0.39, 0.12]

# ----- how many labels ---------------------------------------------------------------------------------

for n in (10, 50, 200):
    low, high = corrected_range(0.70, round(0.8 * n), n, round(0.9 * n), n)
    print(f"{n} bad and {n} good labels: {low:.0%} to {high:.0%}")

print("\nEvery number of the lesson holds.")
