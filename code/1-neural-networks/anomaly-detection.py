"""Anomaly detection: z-scores and an isolation forest on a stream of metrics.

Run:  python anomaly-detection.py          no key, no network, a few seconds

Needs only the Python standard library, and code/_lib/metric_stream.py from this repository.
All data is made up: two weeks of hourly traffic and latency, with three planted faults.

  1. a plain z-score, and why it finds one fault of three
  2. compared with the same hour: all three
  3. an isolation forest, on raw numbers and on differences
  4. nine readings and one million
  5. a forest that must flag something
  6. a detector that knows only the past
  7. how many false alarms a day
"""
import math
import sys
from pathlib import Path
from statistics import mean, median, stdev

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from metric_stream import (CLEAN_LATENCY, CLEAN_TRAFFIC, FAULTS, LATENCY, TRAFFIC, against_same_hour, average_path,
                           clock, forest_scores, place, robust_z, top, z_scores)


def past_only(values, days=7, limit=5.0, skip=True, floor=5.0):
    """Alarms of a detector that compares each hour with the same hour of the days before it."""
    history, alarms = {h: [] for h in range(24)}, []
    for i, v in enumerate(values):
        seen = history[i % 24][-days:]
        odd = False
        if len(seen) >= 5:
            m = median(seen)
            spread = max(floor, median(abs(x - m) for x in seen) / 0.6745)
            odd = abs(v - m) / spread > limit
        if odd:
            alarms.append(i)
        if not (odd and skip):
            history[i % 24].append(v)
    return alarms


def chance_beyond(z):
    """The share of a bell curve further than z standard deviations from the middle, both sides."""
    return math.erfc(z / math.sqrt(2))


if __name__ == "__main__":
    print("1. z-scores of latency: mean", round(mean(LATENCY), 1), "ms, standard deviation", round(stdev(LATENCY), 1))
    z = z_scores(LATENCY)
    for h, name in FAULTS.items():
        print(f"   {name:16} {clock(h)}  traffic {TRAFFIC[h]:3}  latency {LATENCY[h]:3}  z {z[h]:5.1f}")
    print("   beyond 3:", [i for i, v in enumerate(z) if abs(v) > 3])
    assert [round(z[h], 1) for h in FAULTS] == [6.3, 1.0, -1.2]

    print("2. against the same hour")
    diff = against_same_hour(LATENCY)
    r = robust_z(diff)
    for h, name in FAULTS.items():
        print(f"   {name:16} usual {LATENCY[h] - diff[h]:.0f}, difference {diff[h]:+.0f}, robust z {r[h]:5.1f}")
    for limit in (3, 3.5, 4):
        print(f"   beyond {limit}:", [(i, round(r[i], 1)) for i in range(len(r)) if abs(r[i]) > limit])
    print("   plain z of the differences:", [round(z_scores(diff)[h], 1) for h in FAULTS])

    print("3. forests: place of each fault among 336 hours, and its score")
    raw = list(zip(TRAFFIC, LATENCY))
    differences = list(zip(against_same_hour(TRAFFIC), diff))
    for label, rows in [("latency alone", [(v,) for v in LATENCY]), ("traffic and latency", raw), ("differences", differences)]:
        s = forest_scores(rows)
        print(f"   {label:20}", {name: (place(s, h), round(s[h], 2)) for h, name in FAULTS.items()},
              " median score", round(median(s), 2), " top 5:", top(s, 5))
    print("   places over seeds 1 to 10, traffic and latency:",
          [[place(forest_scores(raw, seed=k), h) for h in FAULTS] for k in range(1, 11)])
    print("   places over seeds 1 to 10, differences:",
          [[place(forest_scores(differences, seed=k), h) for h in FAULTS] for k in range(1, 11)])
    timed = [(t, v, i % 24) for i, (t, v) in enumerate(raw)]
    print("   with the hour of the day as a third column, seeds 1 to 4:",
          [[place(forest_scores(timed, seed=k), h) for h in FAULTS] for k in range(1, 5)])
    print("   c(256) =", round(average_path(256), 2))
    assert top(forest_scores(differences), 3) == [278, 190, 219]

    print("4. nine readings")
    for last in (30, 1000, 1_000_000):
        readings = [10, 11, 9, 10, 10, 11, 9, 10, last]
        print(f"   last one {last}: z {z_scores(readings)[-1]:.2f}  robust z {robust_z(readings)[-1]:.1f}")
    both = [10, 11, 9, 10, 10, 11, 9, 10, 30, 1_000_000]
    print(f"   30 next to a million: z {z_scores(both)[-2]:.2f}  robust z {robust_z(both)[-2]:.1f}")
    print("   the ceiling (n - 1) / sqrt(n):", round(8 / 3, 2), " first n above 3:", next(n for n in range(2, 99) if (n - 1) / n ** 0.5 > 3))

    print("5. a clean stream")
    clean = list(zip(against_same_hour(CLEAN_TRAFFIC), against_same_hour(CLEAN_LATENCY)))
    s = forest_scores(clean)
    print("   top 3 scores:", [(clock(i), round(s[i], 2)) for i in top(s, 3)], " above 0.5:", sum(v > 0.5 for v in s), " above 0.6:", sum(v > 0.6 for v in s))
    s2 = forest_scores(differences)
    print("   with faults, above 0.5:", sum(v > 0.5 for v in s2), " above 0.6:", sum(v > 0.6 for v in s2))
    rc = robust_z(against_same_hour(CLEAN_LATENCY))
    print("   largest robust z in the clean stream:", round(max(abs(v) for v in rc), 1))

    print("6. only the past")
    print("   ", [clock(i) for i in past_only(LATENCY)], " clean:", past_only(CLEAN_LATENCY))
    lasting = [v + (60 if i >= 10 * 24 else 0) for i, v in enumerate(CLEAN_LATENCY)]
    for skip in (True, False):
        a = past_only(lasting, skip=skip)
        print("   60 ms slower from day 10 on, alarms kept out:", skip, " alarms", len(a), " of 96, by day", [sum(i // 24 == d for i in a) for d in range(10, 14)])

    print("7. false alarms on a perfect bell curve")
    for limit in (3, 4, 5):
        p = chance_beyond(limit)
        print(f"   beyond {limit}: {p:.2g}  one metric a day: {1440 * p:.3f}  200 metrics: {200 * 1440 * p:.1f}  twice in a row: {200 * 1440 * p * p:.4f}")
