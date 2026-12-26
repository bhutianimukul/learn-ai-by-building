"""CI/CD, canary release and rollback: give a change to a few users, compare, and take it back without a person.

Run:  python cicd-canary-and-rollback.py

No key needed, nothing is sent anywhere. Needs only the Python standard library.

Everything here is a SIMULATION. No model runs. code/_lib/canary.py makes the traffic from chances that we
invented and lists at its top. The rollout code sees only counts, as a real one would.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, and 7 and 8 in Go deeper:
  1. add up the two versions apart from each other
  2. how long until the canary can show a drop
  3. decide: roll back, go on, or wait
  4. a whole release, and 100 of each kind
  5. compare with yesterday, or with now
  6. a smaller first share: who is protected from what
  7. looking every hour, and a stricter bar for rolling back
  8. adding up two stages
"""
import math
import sys
from pathlib import Path

HERE = Path(__file__).resolve()
sys.path.insert(0, str(HERE.parents[1] / "_lib"))
from canary import (LIMIT, RELEASES, STEP, add_up, change_range, clock, decide, how_many, release, right_rate,
                    rng, ten_minutes)


def middle(values):
    return sorted(values)[len(values) // 2]


# ----- 2. how long ------------------------------------------------------------------------------

def answers_needed(right_if_bad, drop):
    """Judged canary answers that show this drop in 4 of 5 cases. The stable side is large, so only the canary's
    own noise counts. 2.8 is 1.96 + 0.84, as in the lesson on sample size."""
    return math.ceil(2.8 ** 2 * right_if_bad * (1 - right_if_bad) / drop ** 2)


def hours_needed(drop, share, judged=0.25, an_hour=2400):
    return answers_needed(0.90 - drop, drop) / (an_hour * share / 100 * judged)


# ----- 4. a whole release, written out as in the lesson -------------------------------------------

def run_release(change, seed, stages=(5, 25, 50), look=60, rule=decide):
    draw, minute = rng(seed), 540
    for share in stages:
        rows, verdict = [], "wait"                              # new counts for every stage
        while verdict == "wait":
            for _ in range(look // STEP):
                rows.append(ten_minutes(minute, share, change, draw))
                minute += STEP
            verdict, why = rule(add_up(rows, "stable"), add_up(rows, "canary"))
            if verdict == "wait" and len(rows) * STEP >= LIMIT:
                verdict = "ask a person"
        if verdict != "go on":
            return verdict, share, minute - 540
    return "everybody", 100, minute - 540


# ----- 5. yesterday or now -----------------------------------------------------------------------

def two_comparisons(change, start, releases=100):
    """How many of 100 releases are rolled back after 6 hours, compared with before and compared with now."""
    count = {"before": 0, "now": 0}
    for seed in range(releases):
        draw = rng(seed)
        before = [ten_minutes(start - 240 + STEP * i, 0, change, draw) for i in range(24)]
        after = [ten_minutes(start + STEP * i, 5, change, draw) for i in range(36)]
        count["before"] += decide(add_up(before, "stable"), add_up(after, "canary"))[0] == "roll back"
        count["now"] += decide(add_up(after, "stable"), add_up(after, "canary"))[0] == "roll back"
    return count


# ----- 6. the first share ------------------------------------------------------------------------

def first_stage(kind, share, releases=100):
    """Among the releases that are rolled back: how many, after how long, and how many questions the canary got."""
    runs = [release(RELEASES[kind], seed, stages=[share, 100], look=10) for seed in range(releases)]
    back = [r for r in runs if r["end"] == "roll back"]
    return len(back), sum(r["minutes"] for r in back) / len(back), sum(r["exposed"] for r in back) / len(back)


# ----- 7. a stricter bar --------------------------------------------------------------------------

def patient(stable, canary):
    """As decide, but a rollback needs 3 standard errors. Going on still needs 1.96."""
    if canary["requests"] >= 40:
        low, _ = change_range(stable["errors"], stable["requests"], canary["errors"], canary["requests"], 3)
        if low > 0.02:
            return "roll back", "errors"
    if canary["judged"] < 50:
        return "wait", "too few judged answers"
    numbers = (stable["right"], stable["judged"], canary["right"], canary["judged"])
    if change_range(*numbers, 3)[1] < 0:
        return "roll back", "answers are worse"
    if change_range(*numbers, 1.96)[0] > -0.05:
        return "go on", "at most a small drop"
    return "wait", "could still be either"


# ----- 8. two stages ------------------------------------------------------------------------------

def difference(rows):
    return add_up(rows, "canary")["right_rate"] - add_up(rows, "stable")["right_rate"]


def stage_by_stage(stages):
    """The average of the stages' own differences, weighted by the canary's judged answers."""
    weights = [add_up(rows, "canary")["judged"] for rows in stages]
    return sum(w * difference(rows) for w, rows in zip(weights, stages)) / sum(weights)


def main():
    print("1. Four hours of the release called 'worse', from 09:00, 5 users in 100")
    draw = rng(1)
    rows = [ten_minutes(540 + STEP * i, 5, RELEASES["worse"], draw) for i in range(24)]
    stable, canary = add_up(rows, "stable"), add_up(rows, "canary")
    for name, t in (("stable", stable), ("canary", canary)):
        print(f"   {name}: {t['requests']:5} questions, errors {t['error_rate']:.1%}, right {t['right']} of {t['judged']} = {t['right_rate']:.1%}")
    whole = (stable["right"] + canary["right"]) / (stable["judged"] + canary["judged"])
    print(f"   everything together: {whole:.1%} right")
    assert (stable["right"], stable["judged"], canary["right"], canary["judged"]) == (1840, 2247, 87, 118)
    assert (canary["requests"], canary["errors"], stable["requests"], stable["errors"]) == (480, 2, 9120, 107)
    assert round(whole, 3) == 0.815
    assert round(0.95 * 90 + 0.05 * 70, 6) == 89                       # the question in Predict

    print("\n2. How long until the canary can show it (2,400 questions an hour, 1 answer in 4 judged)")
    print("   a drop of   judged answers   at 5%   at 25%   at 5%, all judged")
    for drop in (0.20, 0.10, 0.05, 0.02):
        print(f"   {100 * drop:4.0f} points {answers_needed(0.9 - drop, drop):12} {hours_needed(drop, 5):9.1f} h {hours_needed(drop, 25):6.1f} h {hours_needed(drop, 5, judged=1):9.1f} h")
    assert [answers_needed(0.9 - d, d) for d in (0.2, 0.1, 0.05, 0.02)] == [42, 126, 400, 2070]
    assert [round(hours_needed(d, 5), 1) for d in (0.2, 0.1, 0.05, 0.02)] == [1.4, 4.2, 13.3, 69.0]
    assert round(hours_needed(0.1, 25), 1) == 0.8 and round(hours_needed(0.1, 5, 1), 2) == 1.05

    print("\n3. The verdict on step 1:", decide(stable, canary))
    low, high = change_range(stable["right"], stable["judged"], canary["right"], canary["judged"])
    print(f"   the change is between {100 * low:+.1f} and {100 * high:+.1f} points")
    assert decide(stable, canary)[0] == "roll back" and (round(100 * low, 1), round(100 * high, 1)) == (-16.3, -0.1)

    print("\n4. 100 releases of each kind, one look an hour")
    print("   release          rolled back   everybody   a person   hours (middle)   canary questions (middle)")
    table = {}
    for kind, change in RELEASES.items():
        runs = [release(change, seed) for seed in range(100)]
        for seed in range(0, 100, 7):                                    # the lesson's own loop does the same
            assert run_release(change, seed)[::2] == (runs[seed]["end"], runs[seed]["minutes"])
        ends = [r["end"] for r in runs]
        table[kind] = (ends.count("roll back"), ends.count("everybody"), ends.count("ask a person"),
                       middle([r["minutes"] for r in runs]) / 60, middle([r["exposed"] for r in runs]))
        print(f"   {kind:15} {table[kind][0]:10} {table[kind][1]:12} {table[kind][2]:10} {table[kind][3]:14.0f} {table[kind][4]:18}")
    assert table == {"harmless": (17, 83, 0, 11, 3960), "worse": (100, 0, 0, 3, 360), "slightly worse": (100, 0, 0, 8, 1200),
                     "better": (0, 100, 0, 5, 2520), "broken": (100, 0, 0, 1, 120)}

    print("\n5. Rolled back out of 100, after 6 hours at 5%")
    morning, evening = two_comparisons(RELEASES["harmless"], 540), two_comparisons(RELEASES["worse"], 1020)
    print(f"   harmless, released {clock(540)}: compared with before {morning['before']}, with now {morning['now']}")
    print(f"   worse,    released {clock(1020)}: compared with before {evening['before']}, with now {evening['now']}")
    assert morning == {"before": 85, "now": 4} and evening == {"before": 10, "now": 94}

    print("\n6. The first share, a look every 10 minutes")
    shares = {}
    for kind in ("worse", "broken"):
        for share in (1, 5, 25, 50):
            shares[kind, share] = first_stage(kind, share)
            found, minutes, exposed = shares[kind, share]
            print(f"   {kind:7} at {share:2}%: rolled back {found:3} of 100, after {minutes / 60:5.1f} h, canary questions {exposed:4.0f}")
    assert [round(shares["worse", s][2]) for s in (1, 5, 25, 50)] == [309, 366, 542, 774]
    assert [round(shares["worse", s][1] / 60, 1) for s in (1, 5, 25, 50)] == [12.9, 3.1, 0.9, 0.6]
    assert [round(shares["broken", s][2]) for s in (1, 5, 25, 50)] == [40, 40, 100, 200]
    assert [shares["worse", s][0] for s in (1, 5, 25, 50)] == [98, 100, 99, 99]

    print("\n7. The harmless release, 400 times: rolled back by mistake")
    for look in (10, 60, 240):
        wrong = [sum(release(RELEASES["harmless"], s, look=look, rule=r)["end"] == "roll back" for s in range(400)) / 400
                 for r in (decide, patient)]
        print(f"   a look every {look:3} minutes: 1.96 standard errors {wrong[0]:.1%}, 3 standard errors {wrong[1]:.1%}")
        assert [round(100 * w, 2) for w in wrong] == {10: [22.75, 1.25], 60: [15.75, 0.5], 240: [9.75, 0.75]}[look]
    print("   100 releases of each kind with the stricter bar")
    strict = {}
    for kind, change in RELEASES.items():
        runs = [release(change, s, rule=patient) for s in range(100)]
        strict[kind] = (sum(r["end"] == "roll back" for r in runs), middle([r["minutes"] for r in runs]) / 60)
        print(f"   {kind:15} rolled back {strict[kind][0]:3}, middle {strict[kind][1]:.0f} h")
    assert strict == {"harmless": (0, 12), "worse": (100, 6), "slightly worse": (99, 21), "better": (0, 5), "broken": (100, 1)}

    print("\n8. A harmless release: 5% at night, then 50% in the working day")
    draw = rng(0)
    night = [ten_minutes(180 + STEP * i, 5, RELEASES["harmless"], draw) for i in range(36)]
    day = [ten_minutes(540 + STEP * i, 50, RELEASES["harmless"], draw) for i in range(36)]
    print(f"   night {100 * difference(night):+.1f} points, day {100 * difference(day):+.1f} points, both added up {100 * difference(night + day):+.1f} points")
    print(f"   verdict on everything added up: {decide(add_up(night + day, 'stable'), add_up(night + day, 'canary'))[0]}")
    print(f"   stage by stage: {100 * stage_by_stage([night, day]):+.1f} points")
    assert [round(100 * difference(r), 1) for r in (night, day, night + day)] == [-0.8, 1.4, -4.3], [100 * difference(r) for r in (night, day, night + day)]
    assert decide(add_up(night + day, "stable"), add_up(night + day, "canary"))[0] == "roll back"
    assert round(100 * stage_by_stage([night, day]), 1) == 1.2, stage_by_stage([night, day])

    # the counter of rare events agrees with the plain chances
    assert how_many(4, 0.5, 0.0624) == 0 and how_many(4, 0.5, 0.0626) == 1 and how_many(4, 0.5, 0.95) == 4
    assert (right_rate(539), right_rate(540), right_rate(1019), right_rate(1020)) == (90, 82, 82, 90)
    print("\nall numbers of the lesson check out")


if __name__ == "__main__":
    main()
