"""Supplied for the lesson 8-building/is-this-worth-building: three invented product ideas
and the small calculator the lesson builds.

A cell loads this file with uses="worth". A script imports it. Standard library only.

EVERY NUMBER IN THIS FILE IS INVENTED. No company, team or product is described. The three
ideas were written for this lesson so that a different thing decides each one:

  drafts     a draft reply for every support ticket. A person already reads every answer,
             and that is what makes it pay.
  refunds    a chat bot that decides refunds alone. It looks best on a slide. The cost of
             one wrong answer sinks it.
  contracts  a checker that flags risky clauses for the legal team. Every answer is worth a
             lot, there are few of them, and the cost of building it is never paid back.

One idea is a dict. The keys:

  volume       requests a month
  p_right      share of answers the feature gets right (0 to 1)
  value_right  dollars one right answer is worth
  cost_wrong   dollars one wrong answer costs when it reaches the user
  checked      True if a person reads every answer before it is used
  review_cost  dollars for a person to check one answer (used only if checked)
  catch_rate   share of the wrong answers the person stops (used only if checked)
  run_cost     dollars to produce one answer (the model, the servers)
  build_cost   dollars to build it, paid once
  examples     how many past cases with a known right answer exist today
  known        for each assumption: "measured" (read from a log or an invoice) or "guess"
  worst, best  for each assumption nobody has measured: a bad value and a good value that
               the team would still find believable
  milestone    the smallest test that could end the idea: what, its cost, and the result
               that ends it
"""
import math

IDEAS = {
    "drafts": {
        "name": "Reply drafts",
        "what": "Write a draft reply for every support ticket. The agent edits it and sends it.",
        "volume": 6000, "p_right": 0.70, "value_right": 1.50, "cost_wrong": 4.00,
        "checked": True, "review_cost": 0.25, "catch_rate": 0.95,
        "run_cost": 0.02, "build_cost": 30000, "examples": 5000,
        "known": {"volume": "measured", "p_right": "guess", "value_right": "guess", "cost_wrong": "guess",
                  "review_cost": "guess", "catch_rate": "guess", "run_cost": "measured", "build_cost": "guess"},
        "worst": {"p_right": 0.50, "value_right": 0.60, "review_cost": 0.50, "catch_rate": 0.80},
        "best": {"p_right": 0.80, "value_right": 2.00, "review_cost": 0.15, "catch_rate": 0.98},
        "milestone": {"what": "Draft replies for 50 old tickets. Three agents answer 25 with a draft and 25 without, on a timer.",
                      "cost": 1500, "ends_it": "a draft saves less than 1 minute a ticket"},
    },
    "refunds": {
        "name": "Refund bot",
        "what": "A chat bot reads the refund request and decides it. No person is involved.",
        "volume": 20000, "p_right": 0.92, "value_right": 3.00, "cost_wrong": 40.00,
        "checked": False, "review_cost": 2.50, "catch_rate": 0.90,
        "run_cost": 0.05, "build_cost": 60000, "examples": 400,
        "known": {"volume": "measured", "p_right": "guess", "value_right": "measured", "cost_wrong": "guess",
                  "review_cost": "measured", "catch_rate": "guess", "run_cost": "guess", "build_cost": "guess"},
        "worst": {"p_right": 0.88, "cost_wrong": 60.00, "run_cost": 0.10},
        "best": {"p_right": 0.95, "cost_wrong": 25.00, "run_cost": 0.03},
        "milestone": {"what": "Run a prompt over the 400 refund decisions that were audited last year. Count the wrong ones and price each.",
                      "cost": 2000, "ends_it": "fewer than 382 of the 400 are right"},
    },
    "contracts": {
        "name": "Contract checker",
        "what": "Flag the risky clauses in each supplier contract. A lawyer reads the flags.",
        "volume": 40, "p_right": 0.85, "value_right": 120.00, "cost_wrong": 500.00,
        "checked": True, "review_cost": 30.00, "catch_rate": 0.90,
        "run_cost": 0.50, "build_cost": 80000, "examples": 0,
        "known": {"volume": "guess", "p_right": "guess", "value_right": "measured", "cost_wrong": "guess",
                  "review_cost": "measured", "catch_rate": "guess", "run_cost": "guess", "build_cost": "guess"},
        "worst": {"volume": 15, "p_right": 0.70, "cost_wrong": 1500.00},
        "best": {"volume": 50, "p_right": 0.92, "cost_wrong": 300.00},
        "milestone": {"what": "A lawyer marks the risky clauses in 20 old contracts. Try a plain prompt on a model you rent.",
                      "cost": 1200, "ends_it": "the prompt finds fewer than 14 of the 20, or the year's contracts turn out to be mostly renewals"},
    },
}

# The example from the top of the lesson: nobody checks, and running it costs nothing.
TOY = {"name": "Toy", "volume": 100, "p_right": 0.90, "value_right": 2.00, "cost_wrong": 18.00,
       "checked": False, "review_cost": 0.0, "catch_rate": 0.0, "run_cost": 0.0, "build_cost": 0, "examples": 0,
       "known": {}, "worst": {}, "best": {}}


def per_request(idea):
    """Dollars one request earns on average. Negative means every request loses money."""
    p = idea["p_right"]
    wrong = 1 - p                                   # share of all answers that are wrong
    if idea["checked"]:                             # a person reads every answer first
        wrong = wrong * (1 - idea["catch_rate"])    # only the ones they miss get through
        review = idea["review_cost"]
    else:
        review = 0
    gain = p * idea["value_right"]                  # right answers earn
    harm = wrong * idea["cost_wrong"]               # wrong answers that get through cost
    return gain - harm - review - idea["run_cost"]


def monthly_net(idea):
    """Dollars a month, before the build cost."""
    return idea["volume"] * per_request(idea)


def payback_months(idea):
    """Months until the build cost is earned back. Infinity if the idea loses money every month."""
    net = monthly_net(idea)
    return idea["build_cost"] / net if net > 0 else math.inf


def break_even(idea):
    """The share of right answers at which one request earns exactly nothing."""
    value = idea["value_right"]
    if idea["checked"]:
        loss = (1 - idea["catch_rate"]) * idea["cost_wrong"]    # what one wrong answer costs, on average
        fixed = idea["review_cost"] + idea["run_cost"]          # paid on every request, right or wrong
    else:
        loss = idea["cost_wrong"]
        fixed = idea["run_cost"]
    return (loss + fixed) / (value + loss)


def rests_on(idea):
    """Move each unmeasured assumption to its bad value, one at a time.
    Returns (the assumption that hurts most, {assumption: monthly net with that one moved})."""
    results = {}
    for name, bad in idea["worst"].items():
        trial = {**idea, name: bad}                 # a copy with ONE assumption changed
        results[name] = monthly_net(trial)
    weakest = min(results, key=results.get)
    return weakest, results


def examples_needed(idea):
    """Roughly how many examples with a known answer it takes to tell the assumed quality
    from the break-even quality. A rule of thumb (two standard errors), not a guarantee."""
    p = idea["p_right"]
    margin = abs(p - break_even(idea))
    n = 4 * p * (1 - p) / margin ** 2
    return math.ceil(round(n, 6))                   # round first: 63.99999999 must not become 64 by luck


def money(x):
    """-9800.0 -> '-$9,800'. For printing."""
    if x == math.inf:
        return "never"
    return ("-" if x < 0 else "") + "$" + format(abs(round(x)), ",")
