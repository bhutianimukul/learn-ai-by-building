"""Routing between cheap and strong models: a router and an escalation rule, scored on quality kept and money saved.

Run:  python routing-cheap-and-strong.py
      python routing-cheap-and-strong.py --cheap 0.10,0.50 --strong 2,10 --catch 80 --alarm 10 --sight 60

      --cheap, --strong   dollars per million tokens: input, output
      --catch             of 100 wrong cheap answers, how many the checker rejects
      --alarm             of 100 right cheap answers, how many it rejects
      --sight             how much of the router's guess is true difficulty, 0 to 100

No key needed, nothing is sent anywhere. Needs only the Python standard library, and
code/_lib/router_desk.py from this repository.

What is real and what is not. The requests, answers and verdicts come from a SIMULATION whose settings are at
the top of router_desk.py. No model was run. The default prices are two price points that vendors listed on
2026-12-26. Prices change: pass today's.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, and the rest in Go deeper:
  1. run a policy: which models are called, what it costs, how often the answer is right
  2. quality kept and money saved
  3. route on a guess, before any model has answered
  4. escalate on a check, after the cheap model has answered
  5. a coin as a router
  6. a checker that goes easy
  7. the break-even, a threshold tuned on too few requests, both rules together, and the price of a failure
"""
import argparse
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from router_desk import make_requests, price

PRICES = {"cheap": (0.10, 0.50), "strong": (2.00, 10.00)}
THRESHOLDS = [i / 20 for i in range(21)]


# ----- 1. run a policy -------------------------------------------------------------------------

def run(rows, policy, prices=PRICES):
    """policy(row) returns the models to call, in order. The last one gives the answer."""
    right = dollars = twice = 0
    for row in rows:
        calls = policy(row)
        right += row[calls[-1] + "_ok"]
        dollars += sum(price(row, model, prices) for model in calls)
        twice += len(calls) > 1
    n = len(rows)
    return {"right": right / n, "cost": dollars / n, "twice": twice / n}


def always_cheap(row):
    return ["cheap"]


def always_strong(row):
    return ["strong"]


# ----- 2. the two scores -----------------------------------------------------------------------

def score(rows, policy, prices=PRICES):
    low, high, mine = (run(rows, p, prices) for p in (always_cheap, always_strong, policy))
    return {**mine, "kept": (mine["right"] - low["right"]) / (high["right"] - low["right"]),
            "saved": 1 - mine["cost"] / high["cost"]}


# ----- 3 and 4. two policies -------------------------------------------------------------------

def router(threshold):
    return lambda row: ["strong"] if row["guess"] > threshold else ["cheap"]


def cheapest_that_keeps(rows, floor, prices=PRICES):
    fits = [(score(rows, router(t), prices)["saved"], t) for t in THRESHOLDS
            if score(rows, router(t), prices)["kept"] >= floor]
    return max(fits)[1]


def escalate(row):
    return ["cheap"] if row["accepted"] else ["cheap", "strong"]


# ----- 7. go deeper ----------------------------------------------------------------------------

def break_even(row, prices):
    """The share of escalations at which `escalate` costs as much as always asking the strong model."""
    return 1 - price(row, "cheap", prices) / price(row, "strong", prices)


def both(threshold):
    return lambda row: ["strong"] if row["guess"] > threshold else escalate(row)


def missed_floor(n, aim, floor=0.80, tries=40):
    """Tune the threshold on n requests, then score it on fresh ones. How often is the floor missed?"""
    fresh = make_requests(4000, seed=9000)
    kept = {t: score(fresh, router(t))["kept"] for t in THRESHOLDS}
    return sum(kept[cheapest_that_keeps(make_requests(n, seed=100 + s), aim)] < floor for s in range(tries)) / tries


def line(name, s):
    return f"   {name:28} right {s['right']:6.1%}  ${1000 * s['cost']:5.2f} per 1,000  kept {s['kept']:7.1%}  saved {s['saved']:6.1%}  twice {s['twice']:5.1%}"


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--cheap", default="0.10,0.50")
    parser.add_argument("--strong", default="2,10")
    parser.add_argument("--catch", type=float, default=80)
    parser.add_argument("--alarm", type=float, default=10)
    parser.add_argument("--sight", type=float, default=60)
    args = parser.parse_args()
    prices = {"cheap": tuple(map(float, args.cheap.split(","))), "strong": tuple(map(float, args.strong.split(",")))}
    rows = make_requests(sight=args.sight, catch=args.catch, alarm=args.alarm)
    default = len(sys.argv) == 1

    print("2,000 simulated requests. Pass rates are settings, not measurements of any model.\n\n1 to 4.")
    shown = {}
    for name, policy in [("always cheap", always_cheap), ("always strong", always_strong), ("router, threshold 0.35", router(0.35)),
                         ("router, threshold 0.50", router(0.50)), ("escalate", escalate), ("both, threshold 0.60", both(0.60))]:
        shown[name] = score(rows, policy, prices)
        print(line(name, shown[name]))
    if not default:
        print(f"   break-even: escalation saves money while fewer than {break_even(rows[0], prices):.0%} are escalated")
        return

    near = lambda x, y, d=0.0006: abs(x - y) < d
    assert near(shown["always cheap"]["right"], 0.715) and near(shown["always strong"]["right"], 0.934, 0.0011)
    assert near(1000 * shown["always cheap"]["cost"], 0.35, 0.005) and near(1000 * shown["always strong"]["cost"], 6.91, 0.006)
    assert near(shown["router, threshold 0.35"]["kept"], 0.801) and near(shown["router, threshold 0.35"]["saved"], 0.409)
    assert near(shown["escalate"]["kept"], 0.916) and near(shown["escalate"]["saved"], 0.658) and near(shown["escalate"]["twice"], 0.291)
    assert near(shown["both, threshold 0.60"]["kept"], 0.991) and near(shown["both, threshold 0.60"]["saved"], 0.560)
    assert cheapest_that_keeps(rows, 0.80) == 0.35 and cheapest_that_keeps(rows, 0.90) == 0.25

    print("\n5. A router that knows nothing, and one that knows something, at the same number of strong calls")
    for sight in (0, 30, 60, 100):
        some = make_requests(sight=sight)
        cut = sorted((r["guess"] for r in some), reverse=True)[len(some) // 2]
        s = score(some, router(cut))
        print(f"   sight {sight:3}: kept {s['kept']:.1%}, saved {s['saved']:.1%}")
    blind = make_requests(sight=0)
    cut = sorted((r["guess"] for r in blind), reverse=True)[1000]
    assert near(score(blind, router(cut))["kept"], 0.509, 0.001) and near(score(blind, router(cut))["saved"], 0.474, 0.001)

    print("\n6. The checker goes easy")
    easy = score(make_requests(catch=20), escalate)
    print(line("catches 20 instead of 80", easy))
    assert near(easy["right"], 0.7665) and near(easy["twice"], 0.1275) and near(1000 * easy["cost"], 1.23, 0.006)

    print("\n7. Go deeper")
    for pair in [((0.10, 0.50), (2, 10)), ((0.10, 0.50), (1, 5)), ((1, 5), (2, 10))]:
        p = dict(zip(("cheap", "strong"), pair))
        print(f"   break-even at {pair}: {break_even(rows[0], p):.0%}. Escalate saves {score(rows, escalate, p)['saved']:.0%}")
    dear = {"cheap": (1, 5), "strong": (2, 10)}
    nervous = score(make_requests(alarm=60), escalate, dear)
    print(line("nervous checker, 2x prices", nervous))
    assert nervous["saved"] < -0.15 and near(nervous["twice"], 0.6565)
    misses = [missed_floor(200, aim) for aim in (0.80, 0.95)]
    print(f"   tuned on 200 requests to keep 80%: below 80% on fresh ones in {misses[0]:.0%} of 40 tries. Aiming at 95%: {misses[1]:.0%}")
    assert misses == [31 / 40, 4 / 40]
    unlucky, fresh = make_requests(200, seed=101), make_requests(4000, seed=9000)
    t = cheapest_that_keeps(unlucky, 0.80)
    assert t == 0.55 and near(score(unlucky, router(t))["kept"], 0.811) and near(score(fresh, router(t))["kept"], 0.479)
    print("   a wrong answer costs a person:   $0.01    $0.05    $0.50   (dollars per 1,000 requests, all in)")
    for name, policy in [("always cheap", always_cheap), ("always strong", always_strong), ("escalate", escalate), ("both", both(0.6))]:
        s = run(rows, policy)
        print(f"   {name:30}" + "".join(f"{1000 * (s['cost'] + (1 - s['right']) * person):9.2f}" for person in (0.01, 0.05, 0.50)))


if __name__ == "__main__":
    main()
