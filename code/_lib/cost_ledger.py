# Supplied for the lesson "Cost per successful task" (12-production/cost-per-successful-task).
#
# A SIMULATION of a feature that answers support tickets. No model runs here. Everything below is
# an assumption we chose:
#
#   one task      one ticket. Your code asks a model and checks the reply's format. If the format is
#                 broken, or the request times out, it asks again, up to 3 replies
#   input         1,500 tokens of instructions that never change, plus the ticket: 500 tokens and an
#                 exponential part with a mean of 1,200. Most tickets are short, a few are very long
#   cache         the instructions are read from the cache on 80 in 100 requests
#   output        100 to 500 tokens
#   refused       3 in 100 requests are refused with a 429. They use no tokens and cost nothing
#   timed out     2 in 100. Your code hung up, the reply was finished anyway, and it is billed
#   bad format    `bad_pct` in 100 replies
#   the verdict   an eval later looks at each answer. `pass_pct` in 100 answers are right
#
# PASS RATES AND FORMAT RATES ARE INVENTED. They say nothing about any vendor's model. Prices are
# always passed in by the caller: this file holds none.
#
# The same seed gives the same tickets to every route, so two routes can be compared ticket by ticket.
# Standard library only.
import math

_M = 0xFFFFFFFF


def rng(seed):
    """mulberry32: a small random generator. Returns a function that gives numbers from 0 up to 1."""
    state = seed & _M

    def draw():
        nonlocal state
        state = (state + 0x6D2B79F5) & _M
        t = state
        t = ((t ^ (t >> 15)) * (t | 1)) & _M
        t ^= (t + (((t ^ (t >> 7)) * (t | 61)) & _M)) & _M
        return ((t ^ (t >> 14)) & _M) / 4294967296
    return draw


def simulate(n=500, seed=186, model="small", pass_pct=62, bad_pct=15, ticket_scale=1.0):
    """Returns (rows, verdicts). One row per request, in order. verdicts: {task: True or False},
    with no entry for a task that never got an answer."""
    rows, verdicts = [], {}
    for task in range(n):
        draw = rng(seed * 100_003 + task)                 # each task has its own draws
        ticket = 500 + int(-1200 * math.log(1 - draw()))
        ticket = int(ticket * ticket_scale)
        verdict = draw() * 100 < pass_pct
        replies = 0
        for attempt in range(1, 13):
            u = [draw() for _ in range(5)]
            hit = u[0] < 0.80
            row = {"task": task, "attempt": attempt, "model": model, "outcome": "ok",
                   "fresh": ticket + (0 if hit else 1500), "cached": 1500 if hit else 0, "output": 100 + int(401 * u[1])}
            if u[2] * 100 < 3:
                row.update(outcome="refused", fresh=0, cached=0, output=0)
            elif u[3] * 100 < 2:
                row["outcome"] = "timeout"
            elif u[4] * 100 < bad_pct:
                row["outcome"] = "bad format"
            rows.append(row)
            replies += row["outcome"] != "refused"
            if row["outcome"] == "ok":
                verdicts[task] = verdict
                break
            if replies == 3:
                break
    return rows, verdicts


# ---------- working versions of what the lesson builds ----------

def price_row(row, prices):
    """US dollars for one request. prices: {model: {"fresh", "cached", "output"}}, dollars per million tokens."""
    p = prices[row["model"]]
    return (row["fresh"] * p["fresh"] + row["cached"] * p["cached"] + row["output"] * p["output"]) / 1_000_000


def cost_by_task(rows, prices):
    costs = {}
    for row in rows:
        costs[row["task"]] = costs.get(row["task"], 0) + price_row(row, prices)
    return costs


def report(costs, verdicts, person_cost=0.0):
    spend = sum(costs.values())
    passed = sum(verdicts.get(task, False) for task in costs)
    failed = len(costs) - passed
    return {"tasks": len(costs), "passed": passed, "per_task": spend / len(costs),
            "per_success": spend / passed if passed else None,
            "all_in": (spend + failed * person_cost) / len(costs)}
