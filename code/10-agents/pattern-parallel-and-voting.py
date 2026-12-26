"""Parallel calls, and a vote of several prompts on every item.

Run:  python pattern-parallel-and-voting.py        no key needed, nothing is sent anywhere

Needs only the Python standard library, code/_lib/votes.py and code/_lib/example_runs.py.

The labels are recorded replies of SmolLM2-1.7B-Instruct, one per prompt and commit. The seconds are a
made-up rule in votes.py. To use this with a real model, replace ask() there.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, 7 to 9 in Go deeper:
  1. forty calls at once
  2. count the votes
  3. the vote against its best voter
  4. accept only what all agree on
  5. one prompt, three votes
  6. seven voters
  7. what unrelated mistakes would give
  8. stop when the vote is decided
  9. how many votes raise a flag
"""

import asyncio
import sys
from itertools import combinations, product
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from example_runs import DEV, HELD, HELD_RUNS, RUNS, TOKENS_IN_40
from votes import BILL, NAMES, OPEN, TRIO, ask, labels, report, reset, seconds, vote


async def label_all(name, count):
    return await asyncio.gather(*[ask(name, i) for i in range(count)])


def tokens(names):
    return sum(TOKENS_IN_40[name] for name in names)


def accepted(count):
    return count["right"] / (count["right"] + count["wrong"])


def at_least(chances, need):
    """The chance that at least `need` voters are right, if their mistakes are independent."""
    total = 0
    for pattern in product([True, False], repeat=len(chances)):
        p = 1
        for right, chance in zip(pattern, chances):
            p *= chance if right else 1 - chance
        if sum(pattern) >= need:
            total += p
    return total


def early(i):
    """The winner for commit i, the calls made and the seconds waited."""
    first, second, third = TRIO
    said = labels([first, second], i)
    wait = max(seconds(first, i), seconds(second, i))
    if said[0] == said[1]:
        return said[0], 2, wait
    said += labels([third], i)
    return vote(said, 2), 3, wait + seconds(third, i)


def alarm(label, need):
    """(caught, false alarms) when a commit is flagged with at least `need` votes."""
    flagged = [item["label"] for i, item in enumerate(DEV) if labels(TRIO, i).count(label) >= need]
    return flagged.count(label), len(flagged) - flagged.count(label)


def main():
    print("1. forty calls at once")
    reset()
    replies = asyncio.run(label_all("policy_k8", 40))
    times = [call["seconds"] for call in BILL]
    print(f"   one by one {sum(times):.1f} s, together {max(times):.1f} s, open at once {OPEN['most']}")
    assert list(replies) == RUNS["policy_k8"] and OPEN["most"] == 40
    assert (round(sum(times), 1), max(times)) == (44.0, 3.8)

    print("2. count the votes")
    for i in (2, 10, 11, 22):
        print("  ", vote(labels(TRIO, i), 2), labels(TRIO, i), DEV[i]["label"], DEV[i]["text"])
    assert [vote(labels(TRIO, i), 2) for i in (2, 10, 11, 22)] == ["docs", "docs", None, "feat"]

    print("3. the vote against its best voter")
    alone = [report([name], 1)["right"] for name in TRIO]
    print("   alone", alone, " vote", report(TRIO, 2), " tokens", tokens(TRIO), "against", tokens(["policy_k8"]))
    assert alone == [30, 33, 36] and report(TRIO, 2) == {"right": 34, "wrong": 5, "person": 1}
    assert (tokens(TRIO), tokens(["policy_k8"])) == (32365, 12655) and round(32365 / 12655, 1) == 2.6
    best = [labels(["policy_k8"], i)[0] == DEV[i]["label"] for i in range(40)]
    voted = [vote(labels(TRIO, i), 2) == DEV[i]["label"] for i in range(40)]
    assert sum(b and not v for b, v in zip(best, voted)) == 2 and sum(v and not b for b, v in zip(best, voted)) == 0
    gains = {}
    for title, items, runs in (("dev", DEV, RUNS), ("held", HELD, HELD_RUNS)):
        gains[title] = [report(t, 2, items, runs)["right"] - max(report([n], 1, items, runs)["right"] for n in t)
                        for t in combinations(NAMES, 3)]
        print(f"   {title}: of {len(gains[title])} trios, {sum(g > 0 for g in gains[title])} beat their best member, "
              f"{sum(g == 0 for g in gains[title])} draw")
    assert len(gains["dev"]) == 35 and max(gains["dev"]) < 0
    assert sum(g > 0 for g in gains["held"]) == 1 and sum(g == 0 for g in gains["held"]) == 3

    print("4. accept only what all agree on")
    dev, held = report(TRIO, 3), report(TRIO, 3, HELD, HELD_RUNS)
    print("  ", dev, f"{accepted(dev):.0%}", held, f"{accepted(held):.0%}")
    assert dev == {"right": 28, "wrong": 2, "person": 10} and held == {"right": 15, "wrong": 2, "person": 7}
    split = [i for i in range(40) if vote(labels(TRIO, i), 3) is None]
    assert sum(best[i] for i in split) == 8

    print("5. one prompt, three votes")
    print("  ", report(["policy_k8"] * 3, 3))
    assert report(["policy_k8"] * 3, 3) == {"right": 36, "wrong": 4, "person": 0}

    print("6. seven voters")
    each = {name: report([name], 1)["right"] for name in NAMES}
    print("  ", each, report(NAMES, 4))
    assert [each[n] for n in ("k0", "policy", "k8", "k4")] == [15, 16, 25, 26]
    assert report(NAMES, 4)["right"] == 28 and sum(v > 28 for v in each.values()) == 3

    print("7. what unrelated mistakes would give")
    chances = [n / 40 for n in alone]
    all_wrong = [DEV[i]["text"] for i in range(40) if DEV[i]["label"] not in labels(TRIO, i)]
    print(f"   expected {40 * at_least(chances, 2):.1f} right, all wrong {40 * (1 - at_least(chances, 1)):.1f}; recorded 34 and {len(all_wrong)}")
    assert round(at_least(chances, 2), 4) == 0.9225 and round(40 * (1 - at_least(chances, 1)), 1) == 0.2 and len(all_wrong) == 3
    assert sum(set(labels(TRIO, i)) == {"feat"} and DEV[i]["label"] != "feat" for i in range(40)) == 2
    assert round(at_least([0.4] * 3, 2), 3) == 0.352

    print("8. stop when the vote is decided")
    runs = [early(i) for i in range(40)]
    everyone = [max(seconds(n, i) for n in TRIO) for i in range(40)]
    print("   calls", sum(r[1] for r in runs), " longest wait", round(max(r[2] for r in runs), 1), "against", max(everyone))
    assert [r[0] for r in runs] == [vote(labels(TRIO, i), 2) for i in range(40)] and sum(r[1] for r in runs) == 88
    assert round(max(r[2] for r in runs), 1) == 5.7 and max(everyone) == 4.4
    assert [sum(seconds(n, i) > 3 for i in range(40)) for n in TRIO] == [2, 2, 2] and sum(t > 3 for t in everyone) == 6

    print("9. how many votes raise a flag")
    for label in ("docs", "fix"):
        print("  ", label, [alarm(label, need) for need in (1, 2, 3)])
    assert [alarm("docs", n) for n in (1, 2, 3)] == [(10, 1), (8, 0), (5, 0)] and alarm("fix", 1) == (10, 3)


if __name__ == "__main__":
    main()
