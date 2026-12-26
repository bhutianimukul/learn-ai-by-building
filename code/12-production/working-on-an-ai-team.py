"""Working on an AI team: owners, stages, the next fix, and twelve simulated weeks.

    python3 code/12-production/working-on-an-ai-team.py

A SIMULATION with invented numbers (code/_lib/team_weeks.py). No model runs, no network, no key.
The script checks the numbers of the lesson.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
import team_weeks
from team_weeks import ABOUT, GATES, JOBS, TEAM, by_gain, by_noise, new_week, simulate, start, work

print("1. The work nobody owns")
plan = {JOBS[0]: ["product manager"], JOBS[3]: ["AI engineer"], JOBS[4]: ["AI engineer", "data scientist"],
        JOBS[5]: ["platform engineer"], JOBS[6]: ["product manager"]}
gaps = [f"nobody: {j}" for j in JOBS if not plan.get(j)] + [f"shared: {j}" for j in JOBS if len(plan.get(j, [])) > 1]
print("  ", *gaps, sep="\n   ")
assert len(gaps) == 3

print("\n2. The real stage")
ours = {"one user and one task", "a number that should move", "a rule to stop",
        "the score on the same examples", "a few real users", "traces are kept"}
name, missing = next((n, m) for n, needed in GATES if (m := [x for x in needed if x not in ours]))
print(f"   says pilot, is in {name}: missing {missing}")
assert name == "baseline" and len(missing) == 3

print("\n3. The order of the first list")
rates = start()["known"]
order = sorted(rates, key=lambda n: by_gain(n, rates[n]), reverse=True)
for n in order:
    print(f"   {n:17} {by_gain(n, rates[n])[1]:5.1f} replies in 1,000 per day{'   unsafe' if ABOUT[n]['unsafe'] else ''}")
assert order[:3] == ["bad brake advice", "reply cut off", "old prices"]
assert [round(by_gain(n, rates[n])[1], 1) for n in order[1:3]] == [27.0, 14.7]

print("\n4. Twelve weeks")
runs = {"every week": simulate(), "only once": simulate(reading=False), "most complaints": simulate(rule=by_noise)}
for label, rows in runs.items():
    print(f"   {label:16}", *[r["good"] for r in rows], f"  not on the list: {rows[-1]['unseen']}")
every, once, loud = ([r["good"] for r in rows] for rows in runs.values())
assert (every[0], every[7], every[12]) == (630, 774, 903) and (once[7], once[8], once[12]) == (805, 814, 814)
assert runs["only once"][12]["unseen"] == 105 and 1000 - once[12] == 186 and loud[12] == 903
assert [round(sum(x[1:]) / 120, 1) for x in (every, loud)] == [77.8, 76.8]
fixed = {label: next(r["week"] for r in rows if "bad brake advice" in r["finished"]) for label, rows in runs.items()}
print("   brakes fixed in week", fixed)
assert fixed["every week"] == 2 and fixed["most complaints"] == 11
flat = sum(a == b for a, b in zip(every, every[1:]))
print("   weeks in which the reading team's number did not move:", flat)

print("\n5. The ceiling")
def ceiling(rates, team):
    return round(1000 - sum(rates.values()) + sum(r * ABOUT[n]["removes"] for n, r in rates.items() if ABOUT[n]["needs"] in team))
tops = {who: ceiling(rates, [t for t in TEAM if t != who]) for who in TEAM}
ends = {who: simulate(team=[t for t in TEAM if t != who])[-1]["good"] for who in TEAM}
print("   full team", ceiling(rates, TEAM), "  without:", tops)
print("   after 12 weeks without:", ends)
assert ceiling(rates, TEAM) == 919 and tops["domain expert"] == 813 == min(tops.values())
assert ends["domain expert"] == 749 == min(ends.values())

print("\n6. The calendar")
def calendar(steps, wait, together=()):
    moves = zip(steps, steps[1:])
    return sum(d for _, d in steps) + wait * sum(a != b and not (a in together and b in together) for (a, _), (b, _) in moves)
steps = [("AI engineer", 1), ("domain expert", 1), ("data engineer", 2), ("AI engineer", 1), ("domain expert", 1)]
three = [calendar(steps, 3), calendar(steps, 3, {"AI engineer", "domain expert"}), calendar(steps, 3, set(TEAM))]
print("  ", three)
assert three == [18, 12, 6] and round(0.98 ** 15, 2) == 0.74

print("\n7. Harder exercises")
def every_second(weeks=12):
    state = start()
    for week in range(weeks):
        new_week(state)
        if week % 2 == 0:
            state["known"] = dict(state["truth"])
        work(state, 4 if week % 2 == 0 else 5)
    return team_weeks.good(state["truth"])
print("   reading every second week:", every_second())
team_weeks.E_BIKE_WEEK, team_weeks.MADE_BY = 99, {}
calm = {r: [x["good"] for x in simulate(reading=r)] for r in (True, False)}
print("   a world without surprises:", *(f"{'reading' if r else 'once'} {v}" for r, v in calm.items()), sep="\n      ")
assert flat == 4
print("\nAll numbers of the lesson hold.")
