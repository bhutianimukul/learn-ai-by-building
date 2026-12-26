# Supplied for the lesson "Patterns 2: parallel calls and voting" (10-agents/pattern-parallel-and-voting).
#
# A cell loads it with uses="example_runs,votes", in that order. A script imports it.
#
#   RECORDED   every label. They are the replies of example_runs.py: SmolLM2-1.7B-Instruct, one reply per
#              prompt and commit, greedy. Nothing here calls a model.
#   A SETTING  how long each call takes. seconds() is a made-up rule, because the recording kept no times.
#
# Calls really wait at the same time, with asyncio. One second of the story is SCALE seconds of real
# waiting. widgets/pattern-parallel-and-voting.js holds a copy of this logic. Standard library only.
import asyncio
from collections import Counter

try:
    DEV, HELD, HELD_RUNS, RUNS, TOKENS_IN_40, read_label                        # a cell loaded example_runs.py first
except NameError:
    from example_runs import DEV, HELD, HELD_RUNS, RUNS, TOKENS_IN_40, read_label     # a script

# The seven prompts that were recorded on both sets of commits.
NAMES = ["k0", "k4", "k8", "fix_last", "chore_last", "policy", "policy_k8"]
TRIO = ["fix_last", "chore_last", "policy_k8"]

SCALE = 0.01                                 # one second of the story takes this long for real
BILL = []                                    # one entry per call: {"name", "i", "seconds"}
OPEN = {"now": 0, "most": 0}                 # calls that are waiting now, and the most at any moment


def reset():
    BILL.clear()
    OPEN.update(now=0, most=0)


def seconds(name, i):
    """How long the call with prompt `name` on commit number i takes. Our rule: 0.5 to 1.4 s, and now and then 3 s more."""
    k = NAMES.index(name)
    return round(0.5 + (7 * i + 3 * k) % 10 / 10 + (3 if (i + 4 * k) % 17 == 5 else 0), 1)


async def ask(name, i):
    """One call: waits, then gives the recorded reply of prompt `name` to commit i of DEV."""
    BILL.append({"name": name, "i": i, "seconds": seconds(name, i)})
    OPEN["now"] += 1
    OPEN["most"] = max(OPEN["most"], OPEN["now"])
    try:
        await asyncio.sleep(seconds(name, i) * SCALE)
    finally:
        OPEN["now"] -= 1
    return RUNS[name][i]


def labels(names, i, runs=RUNS):
    """What each of these prompts said about commit i, as a list of labels."""
    return [read_label(runs[name][i]) for name in names]


# ---------- working versions of what the lesson builds ----------

def vote(said, need):
    """The label with the most votes, if it has at least `need` of them and no rival has as many. Else None."""
    ranked = Counter(said).most_common()
    label, votes = ranked[0]
    tie = len(ranked) > 1 and ranked[1][1] == votes
    return None if votes < need or tie else label


def report(names, need, items=DEV, runs=RUNS):
    """How many commits got the right label, the wrong one, or went to a person."""
    count = {"right": 0, "wrong": 0, "person": 0}
    for i, item in enumerate(items):
        winner = vote(labels(names, i, runs), need)
        count["person" if winner is None else "right" if winner == item["label"] else "wrong"] += 1
    return count
