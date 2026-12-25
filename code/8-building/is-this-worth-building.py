"""Is this worth building? A calculator for three invented product ideas.

Run:  python is-this-worth-building.py

Needs only the Python standard library and code/_lib/worth.py from this repository.
Nothing is sent anywhere and no model is called.

EVERY NUMBER HERE IS INVENTED. The three ideas describe no real company or product. They were
written so that a different thing decides each one. What the script teaches is the method:

  1. per_request, monthly_net   what one request earns on average, and what a month earns
  2. break_even                 the share of right answers at which a request earns nothing
  3. rests_on                   move one assumption at a time to its bad value: which one hurts most?
  4. examples_needed            how many checked examples it takes to tell "good enough" from "not"
  5. the scorecard              all of it side by side, with the smallest test that could end each idea
  6. two ways it breaks         take the person away; move one assumption by two points
  7. from Go deeper             the flip point of any assumption, checking only the doubtful answers,
                                and ranges in place of single numbers

The functions are written out here, as the lesson builds them, so the file can be read top to bottom.
"""

import math
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from worth import IDEAS, TOY, money

DRAFTS, REFUNDS, CONTRACTS = IDEAS["drafts"], IDEAS["refunds"], IDEAS["contracts"]


def close(a, b, tol=1e-6):
    """Money is floats here, so compare with a tolerance, never with ==."""
    return abs(a - b) <= tol


# ---------------------------------------------------------------- 1. what a request earns

def per_request(idea):
    """Dollars one request earns on average: an expected value.
    Each outcome is weighted by how often it happens."""
    p = idea["p_right"]
    wrong = 1 - p                                   # share of all answers that are wrong
    if idea["checked"]:                             # a person reads every answer first
        wrong = wrong * (1 - idea["catch_rate"])    # only the ones they miss get through
        review = idea["review_cost"]
    else:
        review = 0                                  # nobody checks, so checking costs nothing
    gain = p * idea["value_right"]                  # right answers earn
    harm = wrong * idea["cost_wrong"]               # wrong answers that get through cost
    return gain - harm - review - idea["run_cost"]


def monthly_net(idea):
    """Dollars a month, before the build cost."""
    return idea["volume"] * per_request(idea)


def payback_months(idea):
    """Months until the build cost is earned back. Infinity if every month loses money."""
    net = monthly_net(idea)
    return idea["build_cost"] / net if net > 0 else math.inf


# ---------------------------------------------------------------- 2. break-even quality

def break_even(idea):
    """Set per_request to zero and solve for p:
        p * value - (1 - p) * loss - fixed = 0   gives   p = (loss + fixed) / (value + loss)
    loss is what one wrong answer costs on average, after any checking.
    fixed is what every request costs, right or wrong."""
    value = idea["value_right"]
    if idea["checked"]:
        loss = (1 - idea["catch_rate"]) * idea["cost_wrong"]
        fixed = idea["review_cost"] + idea["run_cost"]
    else:
        loss = idea["cost_wrong"]
        fixed = idea["run_cost"]
    return (loss + fixed) / (value + loss)


# ---------------------------------------------------------------- 3. the assumption the case rests on

def rests_on(idea):
    """One at a time: each unmeasured assumption goes to its bad value while the others stay put.
    The copy matters. Changing the idea itself would let each trial inherit the bad values
    of the trials before it, and the last row would be all of them at once."""
    results = {}
    for name, bad in idea["worst"].items():
        trial = {**idea, name: bad}
        results[name] = monthly_net(trial)
    weakest = min(results, key=results.get)
    return weakest, results


# ---------------------------------------------------------------- 4. is there data to test it?

def examples_needed(idea):
    """A measured share wobbles. On n examples, a true share p is measured within about
    2 * sqrt(p * (1 - p) / n) of itself, 19 times in 20. To tell p from the break-even share,
    that wobble must be smaller than the gap between them:
        n = 4 * p * (1 - p) / gap ** 2
    A rule of thumb. It is poor for a handful of examples and for shares close to 0 or 1."""
    p = idea["p_right"]
    gap = abs(p - break_even(idea))
    n = 4 * p * (1 - p) / gap ** 2
    return math.ceil(round(n, 6))                   # round first, so float dust cannot add an example


# ---------------------------------------------------------------- 7. from Go deeper

def flip_point(idea, name, lo, hi, steps=60):
    """The value of one assumption at which the month earns exactly nothing, found by bisection.
    Returns None when the sign is the same at both ends: that assumption cannot flip the case."""
    f = lambda x: monthly_net({**idea, name: x})
    if f(lo) * f(hi) > 0:
        return None
    for _ in range(steps):
        mid = (lo + hi) / 2
        if f(lo) * f(mid) <= 0:
            hi = mid
        else:
            lo = mid
    return (lo + hi) / 2


def per_request_targeted(idea, share_checked, errors_inside):
    """A person checks only a share of the answers: the ones the system marks as doubtful.
    errors_inside is the share of all wrong answers that sit among the checked ones.
    With share_checked = 1 and errors_inside = 1 this is per_request with checked = True."""
    p = idea["p_right"]
    gets_through = (1 - p) * (1 - errors_inside * idea["catch_rate"])
    return (p * idea["value_right"] - gets_through * idea["cost_wrong"]
            - share_checked * idea["review_cost"] - idea["run_cost"])


def chance_positive(idea, draws=2000, seed=0):
    """Draw every unmeasured assumption between its bad and its good value, all at once, many times.
    Returns the share of draws in which the month earns money. The ranges are guesses too:
    this turns guesses into a share, it does not turn them into knowledge."""
    rng = random.Random(seed)
    positive = 0
    for _ in range(draws):
        trial = dict(idea)
        for name, bad in idea["worst"].items():
            trial[name] = rng.uniform(bad, idea["best"][name])
        positive += monthly_net(trial) > 0
    return positive / draws


# ---------------------------------------------------------------- run it

def main():
    print("Every number below is invented for the lesson.\n")

    print("1. The example from the top: 90% right, $2 for a right answer, $18 for a wrong one")
    print(f"   one request earns {per_request(TOY):.2f}, so 100 requests earn {money(monthly_net(TOY))}")
    assert close(per_request(TOY), 0.0)

    print("\n   the slide (volume x value) against the ledger (every term)")
    for idea in IDEAS.values():
        slide = idea["volume"] * idea["value_right"]
        print(f"   {idea['name']:<17} slide {money(slide):>8} a month    ledger {money(monthly_net(idea)):>8} a month")
    assert close(per_request(DRAFTS), 0.72) and close(monthly_net(DRAFTS), 4320)
    assert close(per_request(REFUNDS), -0.49) and close(monthly_net(REFUNDS), -9800)
    assert close(per_request(CONTRACTS), 64.0) and close(monthly_net(CONTRACTS), 2560)

    print("\n2. Break-even quality: the share of right answers at which a request earns nothing")
    for idea in IDEAS.values():
        print(f"   {idea['name']:<17} assumed {idea['p_right']:.0%}   break-even {break_even(idea):.1%}")
    assert close(break_even(TOY), 0.9)
    assert close(break_even(REFUNDS), 40.05 / 43) and close(break_even(DRAFTS), 0.47 / 1.70)
    for idea in list(IDEAS.values()) + [TOY]:       # at the break-even share, a request must earn zero
        assert close(per_request({**idea, "p_right": break_even(idea)}), 0.0)

    print("\n3. One assumption at a time, moved to its bad value")
    for idea in IDEAS.values():
        before = dict(idea)
        weakest, results = rests_on(idea)
        assert idea == before, "rests_on must not change the idea"
        row = ", ".join(f"{name} {money(net)}" for name, net in results.items())
        print(f"   {idea['name']:<17} rests on {weakest:<12} ({row})")
    assert rests_on(DRAFTS)[0] == "value_right" and close(rests_on(DRAFTS)[1]["value_right"], 540)
    assert rests_on(REFUNDS)[0] == "p_right" and close(rests_on(REFUNDS)[1]["p_right"], -44200)
    assert rests_on(CONTRACTS)[0] == "volume" and close(rests_on(CONTRACTS)[1]["volume"], 960)

    print("\n4. Examples needed to tell the assumed quality from break-even, and examples that exist")
    for idea in IDEAS.values():
        print(f"   {idea['name']:<17} needs about {examples_needed(idea):>5,}   has {idea['examples']:>5,}")
    hand = {**TOY, "p_right": 0.8, "value_right": 3.0, "cost_wrong": 7.0}      # break-even 70%, gap 10 points
    assert close(break_even(hand), 0.7) and examples_needed(hand) == 64
    assert examples_needed(REFUNDS) == 2268 and examples_needed(DRAFTS) == 5 and examples_needed(CONTRACTS) == 4

    print("\n5. The scorecard")
    print(f"   {'':<17} {'a month':>8} {'payback':>8} {'right':>6} {'b-even':>7}  {'rests on':<12} {'examples: has / needs':>21}")
    for idea in IDEAS.values():
        months = payback_months(idea)
        payback = "never" if months == math.inf else f"{months:.1f} mo"
        examples = f"{idea['examples']:,} / {examples_needed(idea):,}"
        print(f"   {idea['name']:<17} {money(monthly_net(idea)):>8} {payback:>8} {idea['p_right']:>6.0%} "
              f"{break_even(idea):>7.1%}  {rests_on(idea)[0]:<12} {examples:>21}")
    for idea in IDEAS.values():
        m = idea["milestone"]
        print(f"   {idea['name']}: first, for {money(m['cost'])}: {m['what']} Stop if {m['ends_it']}.")
    assert close(payback_months(DRAFTS), 30000 / 4320) and payback_months(REFUNDS) == math.inf
    assert close(payback_months(CONTRACTS), 31.25)

    print("\n6. Two ways it breaks")
    alone = {**DRAFTS, "checked": False}
    print(f"   Reply drafts with nobody checking: {money(monthly_net(alone))} a month "
          f"(break-even moves from {break_even(DRAFTS):.1%} to {break_even(alone):.1%})")
    watched = {**REFUNDS, "checked": True}
    print(f"   Refund bot with a person checking every decision: {money(monthly_net(watched))} a month")
    assert close(monthly_net(alone), -1020) and close(monthly_net(watched), -2200)
    for p in (0.92, 0.94):
        trial = {**REFUNDS, "p_right": p}
        print(f"   Refund bot at {p:.0%} right: {money(monthly_net(trial))} a month")
    assert close(monthly_net({**REFUNDS, "p_right": 0.94}), 7400)
    narrow = {**REFUNDS, "volume": 12000, "cost_wrong": 10.0}      # only refunds under a small amount
    print(f"   Refund bot, small refunds only: {money(monthly_net(narrow))} a month, break-even {break_even(narrow):.1%}, "
          f"needs about {examples_needed(narrow)} examples, payback {payback_months(narrow):.1f} months")
    assert close(monthly_net(narrow), 22920) and examples_needed(narrow) == 14

    print("\n7. From Go deeper")
    v = flip_point(DRAFTS, "value_right", 0, 5)
    c = flip_point(REFUNDS, "cost_wrong", 0, 100)
    print(f"   Reply drafts earn nothing when a right draft is worth ${v:.2f} (assumed $1.50)")
    print(f"   The refund bot earns nothing when a wrong decision costs ${c:.2f} (assumed $40.00)")
    print(f"   Contract checker and volume: {flip_point(CONTRACTS, 'volume', 1, 1000)} (volume cannot change the sign)")
    assert close(v, 0.33 / 0.7, 1e-4) and close(c, 2.71 / 0.08, 1e-4)
    assert flip_point(CONTRACTS, "volume", 1, 1000) is None

    full = per_request_targeted(REFUNDS, 1.0, 1.0)
    part = per_request_targeted(REFUNDS, 0.2, 0.7)
    print(f"   Refund bot, a person checks all: {full:.2f} a request. Checks the doubtful fifth, "
          f"which holds 70% of the errors: {part:.3f} a request, {money(REFUNDS['volume'] * part)} a month")
    assert close(full, per_request({**REFUNDS, "checked": True})) and close(part, 1.026)
    assert close(per_request_targeted(REFUNDS, 0.0, 0.0), per_request(REFUNDS))

    for idea in IDEAS.values():
        print(f"   {idea['name']:<17} earns money in {chance_positive(idea):.0%} of 2,000 draws from its ranges")
    assert chance_positive(DRAFTS) == chance_positive(DRAFTS), "the same seed must give the same share"

    print("\nAll checks passed.")


if __name__ == "__main__":
    main()
