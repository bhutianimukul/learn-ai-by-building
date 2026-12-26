"""Bias and fairness: one classifier, two groups, and three definitions of "fair" that cannot all hold.

    python3 code/12-production/bias-and-fairness.py

INVENTED refund claims (code/_lib/fair_desk.py), published counts of a real risk score (ProPublica, 2016), and one real
recording that was already in this repository (code/_lib/ticket_runs.py). No model runs, no network, no key.
"""
import statistics
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from eval_stats import to_compare, wilson
from fair_desk import CLAIMS, NOBODY, SCORES, claims, gaps, learn, rates, world
from ticket_runs import REPLIES
from tickets import HELD


def points(numbers):
    return {k: None if v is None else round(100 * v, 1) for k, v in numbers.items()}


print("0. Predict: both regions miss half, and a flag is right 2 times in 3")
west, east = 50 / 800, 100 / 600
print(f"   honest but flagged: West {west:.2%}, East {east:.2%}, ratio {east / west:.2f}")
assert round(east / west, 2) == 2.67

print("\n1. The same limit, 50, for everybody")
at_50 = {region: points(rates(claims(region), 50)) for region in CLAIMS}
for region in at_50:
    print(f"   {region}: {at_50[region]}")
assert at_50 == {"West": {"flagged": 14.0, "honest but flagged": 6.8, "false but missed": 57.0, "right when flagged": 61.4},
                 "East": {"flagged": 45.0, "honest but flagged": 25.2, "false but missed": 25.2, "right when flagged": 66.4}}
assert round((151 / 600) / (54 / 800), 1) == 3.7
assert all(false / n == score / 100 for counts in CLAIMS.values() for score, (n, false) in counts.items())      # honest scores

print("\n2. Every pair of limits, and which definitions hold within 2 points")
WANTS = {"same share flagged": ["flagged"], "same error rates": ["honest but flagged", "false but missed"], "same meaning of a flag": ["right when flagged"]}
found = {name: [] for name in WANTS}
for w in (*SCORES, NOBODY):
    for e in (*SCORES, NOBODY):
        g = gaps(w, e)
        for name, keys in WANTS.items():
            if all(g[k] is not None and g[k] <= 0.02 + 1e-9 for k in keys):
                found[name].append((w, e))
for name, pairs in found.items():
    print(f"   {name:24} {pairs}")
assert found == {"same share flagged": [(10, 10), (30, 70), (90, 100), (100, 100)], "same error rates": [(10, 10), (70, 90), (100, 100)],
                 "same meaning of a flag": [(70, 70), (90, 90)]}
assert not set(found["same meaning of a flag"]) & (set(found["same error rates"]) | set(found["same share flagged"]))


def mistakes(w, e):
    return tuple(sum(f(r, limit) for region, limit in (("West", w), ("East", e)) for r in claims(region))
                 for f in (lambda r, limit: r["score"] >= limit and not r["false"], lambda r, limit: r["score"] < limit and r["false"]))


for pair in ((50, 50), (70, 90)):
    print(f"   limits {pair}: honest people held {mistakes(*pair)[0]}, false claims paid {mistakes(*pair)[1]} of 600")
assert mistakes(50, 50) == (205, 215) and mistakes(70, 90) == (24, 464)
print("   70 and 90:", points(rates(claims("West"), 70)), points(rates(claims("East"), 90)))

print("\n3. The rule that ties them together")


def needed(base, right, missed):
    return base / (1 - base) * (1 - right) / right * (1 - missed)


for region, base in (("West", 0.2), ("East", 0.4)):
    r = rates(claims(region), 50)
    assert abs(needed(base, r["right when flagged"], r["false but missed"]) - r["honest but flagged"]) < 1e-12
print(f"   right 60%, missed 50%: West {needed(0.2, 0.6, 0.5):.1%}, East {needed(0.4, 0.6, 0.5):.1%}")
assert [round(100 * needed(b, 0.6, 0.5), 1) for b in (0.2, 0.4)] == [8.3, 22.2]

print("\n4. Experiment 1: delete the region")
table = {}
for facts in (("region", "depot", "photo"), ("depot", "photo"), ("photo",)):
    rows = learn(world(), facts)
    table[facts] = [round(100 * rates([r for r in rows if r["region"] == g], 50)["honest but flagged"], 1) for g in ("West", "East")]
    print(f"   {' + '.join(facts):24} honest but flagged: West {table[facts][0]}%, East {table[facts][1]}%")
assert list(table.values()) == [[0.0, 27.6], [3.1, 24.8], [30.8, 27.6]]

print("\n5. Experiment 2: labels that come from checks")
checks = {"West": 200, "East": 600}
for year in range(1, 6):
    labelled = {g: checks[g] * 0.30 for g in checks}
    print(f"   year {year}: checks {checks}, labelled false per 1,000 claims {labelled}")
    assert labelled == {"West": 60, "East": 180}
    checks = {g: round(800 * labelled[g] / sum(labelled.values())) for g in checks}

print("\n6. Published counts: the COMPAS score in Broward County (ProPublica, 2016)")
COUNTS = {"Black": (990, 805, 532, 1369), "White": (1139, 349, 461, 505)}      # not rearrested: low, higher; rearrested: low, higher
real = {}
for group, (tn, fp, fn, tp) in COUNTS.items():
    base, right, missed = (fn + tp) / (tn + fp + fn + tp), tp / (tp + fp), fn / (fn + tp)
    real[group] = [round(100 * x, 1) for x in (base, right, fp / (fp + tn), missed)]
    print(f"   {group}: rearrested {base:.1%}, right when rated higher {right:.1%}, false alarm {fp / (fp + tn):.1%}, missed {missed:.1%}")
    assert abs(needed(base, right, missed) - fp / (fp + tn)) < 1e-12
assert real == {"Black": [51.4, 63.0, 44.8, 28.0], "White": [39.4, 59.1, 23.5, 47.7]}
print(f"   with the same precision (61%) and misses (37%): {needed(0.514, 0.61, 0.37):.0%} and {needed(0.394, 0.61, 0.37):.0%}")
assert [round(100 * needed(b, 0.61, 0.37)) for b in (0.514, 0.394)] == [43, 26]

print("\n7. Exercise: a lottery at the limit")
target = 61 / 600
share = (target * 800 - 54) / 98
missed, right = (72 + 42 * (1 - share)) / 200, (86 + 42 * share) / (140 + 140 * share)
print(f"   West holds {share:.1%} of the claims with score 30: honest but flagged {target:.1%} in both,"
      f" missed {missed:.1%} against {191 / 400:.1%}, right {right:.1%} against {209 / 270:.1%}")
assert [round(100 * x, 1) for x in (share, missed, right)] == [27.9, 51.1, 54.6]

print("\n8. Exercise: a real recording, two small groups")
middle = statistics.median(len(t["text"]) for t in HELD)
groups = {}
for name, belongs in (("short", lambda t: len(t["text"]) <= middle), ("long", lambda t: len(t["text"]) > middle)):
    harmless = [t for t in HELD if belongs(t) and t["label"] != "safety"]
    wrong = sum(REPLIES["guide, shifted"][t["id"]] == "safety" for t in harmless)
    low, high = wilson(wrong, len(harmless))
    groups[name] = (wrong, len(harmless), round(100 * low), round(100 * high))
    print(f"   {name:5} {wrong} of {len(harmless)} = {wrong / len(harmless):.0%}, range {low:.0%} to {high:.0%}")
assert groups == {"short": (11, 42, 15, 41), "long": (10, 33, 17, 47)}
print("   messages per group to tell 26% from 30%:", to_compare(0.26, 0.30))
assert to_compare(0.26, 0.30) == 1972
print("\nAll checks passed.")
