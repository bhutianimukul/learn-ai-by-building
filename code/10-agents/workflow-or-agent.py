"""The same refund desk as a plain workflow, as an agent, and as a router that uses both.

Run:  python workflow-or-agent.py        no key needed, nothing is sent anywhere

Needs only the Python standard library and code/_lib/two_desks.py from this repository.

The idea: count the decisions a model makes on the way to one result. A workflow makes few, because
code picks the steps. An agent makes one per turn. If each can go wrong with chance e, all n go right
with chance (1 - e) ** n. Then measure: success, cost, and how much both move between runs.

The model is a STAND-IN with an error rate that we chose. These numbers show how to compare two
designs. They are not a finding about real models.
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from two_desks import StandIn, TICKETS, agent, grade, make_tickets, many_runs, router, summary, workflow

SYSTEMS = [workflow, agent, router]


def table(tickets, error=0.04, runs=20):
    print(f"{'':10}{'right of 40':>12}{'low-high':>10}{'wrong':>7}{'person':>8}{'calls each':>12}{'$ per 1,000':>13}")
    out = {}
    for system in SYSTEMS:
        s = out[system.__name__] = summary(many_runs(system, tickets, runs, error))
        print(f"{system.__name__:10}{s['right']:12.2f}{s['low']:>7}-{s['high']}{s['wrong']:7.2f}{s['person']:8.2f}{s['calls']:12.2f}{s['per_1000']:13.3f}")
    return out


# ---------- 1. three designs, 20 runs ----------
print("6 of 40 messages are unusual, error rate 4% per decision")
usual = table(TICKETS)
assert [round(usual[s.__name__]["right"], 2) for s in SYSTEMS] == [33.45, 34.8, 38.0]
assert [round(usual[s.__name__]["wrong"], 2) for s in SYSTEMS] == [0.55, 5.2, 2.0]
assert (usual["agent"]["low"], usual["agent"]["high"]) == (31, 38)
assert [round(usual[s.__name__]["per_1000"], 3) for s in SYSTEMS] == [0.034, 0.451, 0.135]

# ---------- 2. experiment 1: the traffic changes ----------
print("\n24 of 40 messages are unusual")
changed = table(make_tickets(24))
assert [round(changed[s.__name__]["right"], 2) for s in SYSTEMS] == [15.7, 33.9, 35.55]
make_tickets()                                        # the usual orders again

# ---------- 3. experiment 2: one run of each ----------
workflows = [r["right"] for r in many_runs(workflow, TICKETS)]
agents = [r["right"] for r in many_runs(agent, TICKETS)]
misled = sum(w >= a for w in workflows for a in agents)
print(f"\none run each: the agent does not come out ahead in {misled} of 400 pairs")
assert misled == 127

# ---------- 4. go deeper: the same numbers from a formula ----------
TURNS = {"usual": 3, "no number": 4, "two orders": 5}
expected = sum(0.96 ** TURNS[t["kind"]] for t in TICKETS)
long_run = summary(many_runs(agent, TICKETS, 2000))["right"]
print(f"agent, by formula: {expected:.2f} right of 40, by 2,000 runs: {long_run:.2f}")
assert abs(expected - long_run) < 0.1
for turns in (1, 3, 10, 30):
    print(f"  {turns:2} decisions, 95% wanted: each may fail {1 - 0.95 ** (1 / turns):.2%} of the time")

# ---------- 5. go deeper: people and mistakes cost money too ----------
print("\ncost per message, with $3 for a person's time")
for mistake in (5, 10, 20, 40):
    totals = {name: s["per_1000"] / 1000 + s["person"] / 40 * 3 + s["wrong"] / 40 * mistake for name, s in usual.items()}
    print(f"  a wrong action costs ${mistake:<3}", {k: round(v, 2) for k, v in totals.items()}, "cheapest:", min(totals, key=totals.get))
assert min(totals, key=totals.get) == "workflow"

# ---------- 6. go deeper: right every time ----------
for system in (workflow, agent):
    always = sum(all(grade(t, system(t, StandIn(0.04, seed * 1000 + t["n"]))) == "right" for seed in range(8)) for t in TICKETS)
    print(f"{system.__name__:10} right in 8 of 8 runs on {always} of 40 messages")
    assert always == {"workflow": 31, "agent": 12}[system.__name__]
