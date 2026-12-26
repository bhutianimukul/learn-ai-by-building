"""Quality monitoring and drift: a daily judged sample, an input drift number and a dashboard that combines them.

    python3 code/12-production/quality-monitoring-and-drift.py

SIMULATED traffic (code/_lib/quality_watch.py). No model runs, no network, no key. The script checks the lesson's numbers.
"""
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from quality_watch import (DAYS, EVENT_DAY, STORIES, TOPICS, baseline, count_topics, dashboard, day_rows, judge, pick,
                           psi, score, wilson)

AFTER = range(EVENT_DAY, DAYS + 1)          # days 15 to 28

print("1. The mix alone can move the score")
good = {"orders": 0.95, "delivery": 0.90, "invoices": 0.60}
old = {"orders": 0.60, "delivery": 0.30, "invoices": 0.10}
new = {"orders": 0.40, "delivery": 0.20, "invoices": 0.40}
before, after = (sum(mix[t] * good[t] for t in good) for mix in (old, new))
print(f"   {before:.0%} -> {after:.0%}, and no topic got worse")
assert round(before, 9) == 0.90 and round(after, 9) == 0.80

print("\n2. Four months, 100 judged a day")
first = {}
for story in ("calm", "hard", "easy", "broken"):
    lines = dashboard(story)
    low, moved = [x["day"] for x in lines if x["low_quality"]], [x["day"] for x in lines if x["drifted"]]
    truth = sum(judge(r) for d in AFTER for r in day_rows(story, d)) / (1000 * len(AFTER))
    first[story] = (len(low), len(moved), low[0] if low else None, round(truth, 3))
    print(f"   {story:7} quality flagged on {len(low):2} days, drift on {len(moved):2}, truly good from day 15: {truth:.1%}")
assert first == {"calm": (1, 0, 18, 0.897), "hard": (12, 14, 15, 0.793), "easy": (0, 14, None, 0.929), "broken": (13, 0, 16, 0.792)}
low, high = wilson(82, 100)
print(f"   the false alarm, day 18 of the calm month: 82 of 100, range {low:.1%} to {high:.1%}, target {baseline('calm')[1]:.1%};"
      f" of all 1,000 answers {sum(map(judge, day_rows('calm', 18)))} were good")
assert (round(low, 3), round(high, 3)) == (0.733, 0.883) and sum(map(judge, day_rows("calm", 18))) == 878


def two_in_a_row(story):
    lines = dashboard(story)
    return next((b["day"] for a, b in zip(lines, lines[1:]) if a["low_quality"] and b["low_quality"]), None)


print("   first alarm if two days in a row are needed:", {s: two_in_a_row(s) for s in ("calm", "hard", "easy", "broken")})
assert [two_in_a_row(s) for s in ("calm", "hard", "easy", "broken")] == [None, 16, None, 17]

print("\n3. Experiment 1: judge the first 100 answers of each day")
_, target = baseline("broken")
results = {}
for name, sampler in (("by hash", lambda rows: pick(rows, 100)), ("first 100", lambda rows: rows[:100])):
    scores = [score(sampler(day_rows("broken", d)), target) for d in AFTER]
    results[name] = (sum(s["low_quality"] for s in scores), round(sum(s["rate"] for s in scores) / len(scores), 3))
    print(f"   {name:10} flagged {results[name][0]:2} of 14 days, average score {results[name][1]:.1%}")
assert results == {"by hash": (13, 0.79), "first 100": (0, 0.902)}

print("\n4. Experiment 2: a slow change, against the first week and against yesterday")
base, _ = baseline("slow")
fixed = {d: psi(base, count_topics(day_rows("slow", d))) for d in range(8, DAYS + 1)}
daily = {d: psi(count_topics(day_rows("slow", d - 1)), count_topics(day_rows("slow", d))) for d in range(8, DAYS + 1)}
crossed = next(d for d, v in fixed.items() if v > 0.1)
print(f"   first week: over 0.1 from day {crossed}, {fixed[28]:.3f} on day 28.  yesterday: never above {max(daily.values()):.3f}")
assert crossed == 17 and round(fixed[28], 3) == 0.392 and round(max(daily.values()), 3) == 0.021

print("\n5. Where a drop comes from")


def by_topic(rows):
    out = {}
    for topic in TOPICS:
        marks = [judge(r) for r in rows if r["topic"] == topic]
        out[topic] = (len(marks) / len(rows), sum(marks) / len(marks))
    return out


def explain(then, now):
    mix = sum((now[t][0] - then[t][0]) * then[t][1] for t in TOPICS)
    answers = sum(now[t][0] * (now[t][1] - then[t][1]) for t in TOPICS)
    return mix, answers


split = {}
for story in ("hard", "broken"):
    then = by_topic([r for d in range(1, 8) for r in day_rows(story, d)])
    now = by_topic([r for d in AFTER for r in pick(day_rows(story, d), 100)])
    split[story] = tuple(round(100 * x, 1) for x in explain(then, now))
    print(f"   {story:7} from the mix {split[story][0]:+.1f} points, from the answers {split[story][1]:+.1f} points")
assert split == {"hard": (-9.2, -2.1), "broken": (0.6, -11.4)}

print("\n6. Drift that is only luck")
usual, _ = baseline("calm")
total, dice, false_alarms = sum(usual.values()), random.Random(1), {}
for n in (30, 50, 100, 200, 1000):
    values = []
    for _ in range(300):
        counts = dict.fromkeys(TOPICS, 0)
        for topic in dice.choices(TOPICS, [usual[t] for t in TOPICS], k=n):
            counts[topic] += 1
        values.append(psi(usual, counts))
    false_alarms[n] = sum(v > 0.1 for v in values)
    print(f"   {n:5} requests: average {sum(values) / 300:.3f}, formula {4 * (1 / n + 1 / total):.3f}, over 0.1 on {false_alarms[n]:3} of 300 quiet days")
assert false_alarms == {30: 191, 50: 121, 100: 15, 200: 0, 1000: 0}
assert set(STORIES) == {"calm", "hard", "easy", "broken", "slow"}
